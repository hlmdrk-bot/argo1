// Argo — connexion réelle à un wallet du navigateur (MetaMask, Rabby, Coinbase Wallet…) via EIP-1193.
// Aucune clé ni phrase de récupération n'est jamais demandée : le wallet signe lui-même.
(function () {
  const CHAINS = { 1: 'Ethereum', 10: 'Optimism', 56: 'BNB Chain', 137: 'Polygon', 8453: 'Base', 42161: 'Arbitrum', 11155111: 'Sepolia (test)', 84532: 'Base Sepolia (test)' };
  const btn = document.getElementById('wallet');
  const modal = document.getElementById('modal');
  const state = { address: null, chainId: null };
  window.argoWallet = state;

  function openModal(title, body) {
    document.getElementById('mT').textContent = title;
    document.getElementById('mB').textContent = body;
    modal.hidden = false;
    document.getElementById('mClose').focus();
  }
  window.argoModal = openModal;
  document.getElementById('mClose').addEventListener('click', () => (modal.hidden = true));
  modal.addEventListener('click', e => { if (e.target === modal) modal.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') modal.hidden = true; });

  const short = a => a.slice(0, 6) + '…' + a.slice(-4);
  const chainName = id => CHAINS[id] || ('réseau ' + id);

  function render() {
    if (state.address) {
      btn.textContent = short(state.address);
      btn.classList.add('ok');
      btn.title = 'Connecté sur ' + chainName(state.chainId);
    } else {
      btn.textContent = 'Connecter le wallet';
      btn.classList.remove('ok');
      btn.removeAttribute('title');
    }
    document.dispatchEvent(new CustomEvent('argo:wallet', { detail: { ...state, chainName: state.chainId ? chainName(state.chainId) : null } }));
  }

  async function refresh(eth) {
    try {
      const accounts = await eth.request({ method: 'eth_accounts' });
      state.address = accounts[0] || null;
      state.chainId = state.address ? parseInt(await eth.request({ method: 'eth_chainId' }), 16) : null;
    } catch (e) { state.address = null; state.chainId = null; }
    render();
  }

  btn.addEventListener('click', async () => {
    const eth = window.ethereum;
    if (!eth) {
      openModal('Aucun wallet détecté', "Installez une extension de wallet (MetaMask, Rabby, Coinbase Wallet…) ou ouvrez ce site dans le navigateur de votre wallet mobile, puis réessayez.");
      return;
    }
    if (state.address) {
      openModal('Wallet connecté', short(state.address) + ' sur ' + chainName(state.chainId) + '. Pour vous déconnecter, utilisez votre extension de wallet.');
      return;
    }
    try {
      await eth.request({ method: 'eth_requestAccounts' });
      await refresh(eth);
    } catch (e) {
      openModal('Connexion annulée', e && e.code === 4001 ? 'Vous avez refusé la connexion dans votre wallet.' : 'Le wallet n\'a pas pu se connecter. Réessayez.');
    }
  });

  if (window.ethereum) {
    refresh(window.ethereum);
    window.ethereum.on && window.ethereum.on('accountsChanged', () => refresh(window.ethereum));
    window.ethereum.on && window.ethereum.on('chainChanged', () => refresh(window.ethereum));
  }
  render();
  const yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();
})();
