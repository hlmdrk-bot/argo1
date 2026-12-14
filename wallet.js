// Cyclon — wallet connection (EIP-6963 multi-wallet discovery + EIP-1193 fallback).
// The site never asks for a private key or recovery phrase: the wallet signs by itself.
(function () {
  const CHAINS = { 1: 'Ethereum', 10: 'Optimism', 56: 'BNB Chain', 137: 'Polygon', 8453: 'Base', 42161: 'Arbitrum', 43114: 'Avalanche', 11155111: 'Sepolia (testnet)', 84532: 'Base Sepolia (testnet)', 99901: 'Elysium', 4663: 'Robinhood Chain' };
  const KEY = 'argo-wallet';
  const btn = document.getElementById('wallet');
  const modal = document.getElementById('modal');
  const mList = document.getElementById('mL');
  const state = { address: null, chainId: null, name: null };
  window.argoWallet = state;
  window.argoProvider = () => provider;
  let provider = null, restoring = false;
  const providers = new Map(); // rdns -> { info, provider }

  // ---------- modal
  function openModal(title, body, items) {
    document.getElementById('mT').textContent = title;
    document.getElementById('mB').textContent = body || '';
    mList.innerHTML = '';
    (items || []).forEach(it => {
      const b = document.createElement(it.href ? 'a' : 'button');
      b.className = 'mItem';
      if (it.href) { b.href = it.href; b.target = '_blank'; b.rel = 'noopener'; } else b.type = 'button';
      if (it.icon) { const i = new Image(); i.src = it.icon; i.alt = ''; b.appendChild(i); }
      const t = document.createElement('span'); t.textContent = it.label; b.appendChild(t);
      if (it.onClick) b.addEventListener('click', it.onClick);
      mList.appendChild(b);
    });
    modal.hidden = false;
    (mList.querySelector('.mItem') || document.getElementById('mClose')).focus();
  }
  const closeModal = () => { modal.hidden = true; };
  window.argoModal = openModal;
  document.getElementById('mClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  const short = a => a.slice(0, 6) + '…' + a.slice(-4);
  const chainName = id => CHAINS[id] || ('chain ' + id);

  function render() {
    if (state.address) {
      btn.textContent = short(state.address);
      btn.classList.add('ok');
      btn.title = (state.name ? state.name + ' · ' : '') + chainName(state.chainId);
    } else {
      btn.textContent = 'Connect wallet';
      btn.classList.remove('ok');
      btn.removeAttribute('title');
    }
    document.dispatchEvent(new CustomEvent('argo:wallet', { detail: { ...state, chainName: state.chainId ? chainName(state.chainId) : null } }));
  }

  function listen(p) {
    if (!p || !p.on || p.__argo) return;
    p.__argo = true;
    p.on('accountsChanged', acc => { if (p !== provider) return; state.address = acc && acc[0] ? acc[0] : null; if (!state.address) forget(); render(); });
    p.on('chainChanged', id => { if (p !== provider) return; state.chainId = parseInt(id, 16); render(); });
  }

  async function read(p) {
    const acc = await p.request({ method: 'eth_accounts' });
    state.address = acc && acc[0] ? acc[0] : null;
    state.chainId = state.address ? parseInt(await p.request({ method: 'eth_chainId' }), 16) : null;
  }

  async function connect(entry) {
    closeModal();
    const p = entry.provider;
    btn.textContent = 'Connecting…';
    try {
      const acc = await p.request({ method: 'eth_requestAccounts' });
      provider = p; listen(p);
      state.address = acc && acc[0] ? acc[0] : null;
      state.chainId = parseInt(await p.request({ method: 'eth_chainId' }), 16);
      state.name = entry.info.name;
      try { localStorage.setItem(KEY, entry.info.rdns); } catch (e) {}
      render();
    } catch (e) {
      render();
      if (e && e.code === 4001) openModal('Connection cancelled', 'You declined the request in your wallet.');
      else if (e && e.code === -32002) openModal('Request already open', 'A connection request is already waiting in your wallet. Open your wallet extension to approve it.');
      else openModal('Could not connect', (e && e.message ? e.message + ' ' : '') + 'Unlock your wallet and try again.');
    }
  }

  function forget() { try { localStorage.removeItem(KEY); } catch (e) {} }

  async function disconnect() {
    closeModal();
    const p = provider;
    provider = null; state.address = null; state.chainId = null; state.name = null;
    forget(); render();
    // Wallets that support it (MetaMask, Rabby…) also drop the site permission.
    try { if (p) await p.request({ method: 'wallet_revokePermissions', params: [{ eth_accounts: {} }] }); } catch (e) {}
  }

  function isMobile() { return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent); }

  function choices() {
    const list = [...providers.values()];
    if (!list.length && window.ethereum) list.push({ info: { name: window.ethereum.isMetaMask ? 'MetaMask' : 'Browser wallet', rdns: 'injected', icon: '' }, provider: window.ethereum });
    return list;
  }

  btn.addEventListener('click', () => {
    if (state.address) {
      openModal('Wallet connected', short(state.address) + ' · ' + chainName(state.chainId) + (state.name ? ' · ' + state.name : ''), [
        { label: 'Copy address', onClick: async () => { try { await navigator.clipboard.writeText(state.address); } catch (e) {} closeModal(); } },
        { label: 'Disconnect', onClick: disconnect }
      ]);
      return;
    }
    const list = choices();
    if (list.length === 1) { connect(list[0]); return; }
    if (list.length > 1) {
      openModal('Choose a wallet', 'Several wallets were found in this browser.', list.map(en => ({ label: en.info.name, icon: en.info.icon, onClick: () => connect(en) })));
      return;
    }
    const url = location.host + location.pathname;
    if (isMobile()) {
      openModal('Open in your wallet app', 'Mobile browsers cannot reach wallet apps directly. Open this page inside your wallet app:', [
        { label: 'Open in MetaMask', href: 'https://metamask.app.link/dapp/' + url },
        { label: 'Open in Coinbase Wallet', href: 'https://go.cb-w.com/dapp?cb_url=' + encodeURIComponent(location.href) },
        { label: 'Open in Trust Wallet', href: 'https://link.trustwallet.com/open_url?coin_id=60&url=' + encodeURIComponent(location.href) }
      ]);
    } else {
      openModal('No wallet found', 'Install a browser wallet extension, then reload this page.', [
        { label: 'Get MetaMask', href: 'https://metamask.io/download/' },
        { label: 'Get Rabby', href: 'https://rabby.io/' },
        { label: 'Get Coinbase Wallet', href: 'https://www.coinbase.com/wallet/downloads' }
      ]);
    }
  });

  // EIP-6963: every installed wallet announces itself, so several wallets no longer clash.
  window.addEventListener('eip6963:announceProvider', e => {
    const d = e.detail; if (!d || !d.info || !d.provider) return;
    providers.set(d.info.rdns || d.info.uuid, d);
    restore();
  });
  window.dispatchEvent(new Event('eip6963:requestProvider'));

  // Reconnect silently to the wallet used last time (no popup).
  async function restore() {
    if (provider || restoring) return;
    let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (!saved) return;
    const entry = saved === 'injected' ? (window.ethereum && { info: { name: 'Browser wallet', rdns: 'injected' }, provider: window.ethereum }) : providers.get(saved);
    if (!entry) return;
    restoring = true;
    try { await read(entry.provider); if (state.address) { provider = entry.provider; state.name = entry.info.name; listen(provider); } } catch (e) {}
    restoring = false; render();
  }
  setTimeout(restore, 400);

  render();
  const yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();
})();
