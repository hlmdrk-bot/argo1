// Argo — encoche CA, transitions de page et animations au défilement.
(function () {
  // Adresse du contrat du token : à remplir le jour du lancement (ex. '0x1234…').
  // Tant qu'elle est vide, l'encoche affiche « soon ».
  const CA = '';

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Petit message temporaire
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  let tt;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add('on');
    clearTimeout(tt);
    tt = setTimeout(() => toast.classList.remove('on'), 2200);
  }

  // --- Encoche CA
  document.querySelectorAll('.ca').forEach(el => {
    el.querySelector('.v').textContent = CA ? CA.slice(0, 6) + '…' + CA.slice(-4) : 'soon';
    el.title = CA ? 'Copy the contract address' : 'Contract address coming soon';
    el.addEventListener('click', async () => {
      if (!CA) { say('The contract address will be published at launch.'); return; }
      try { await navigator.clipboard.writeText(CA); el.classList.add('ok'); say('Address copied'); setTimeout(() => el.classList.remove('ok'), 1500); }
      catch (e) { say('Could not copy, select the address manually: ' + CA); }
    });
  });

  // --- Transitions entre les pages
  // Les navigateurs récents utilisent la View Transitions API (voir style.css) ;
  // pour les autres, on fait un fondu de sortie avant de changer de page.
  const native = 'onpagereveal' in window;
  if (!native && !calm) {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(() => { location.href = url.href; }, 220);
    });
    window.addEventListener('pageshow', () => document.body.classList.remove('leaving'));
  }

  // --- Apparition au défilement
  if (!calm && 'IntersectionObserver' in window) {
    const sel = '.hero .ca, .hero h1, .hero .lede, .hero .cta, .top > *, main section > .wrap > h2, main section > .wrap > .lede, .facts > div, .money > *, .ledger > div, .go3 > a, .guards > div, .tl li, .road > div, .faq > *, .ask, .final .wrap > *, .step, .prev';
    const els = [...document.querySelectorAll(sel)];
    const groups = new Map();
    els.forEach(el => {
      const p = el.parentElement;
      const i = groups.get(p) || 0;
      groups.set(p, i + 1);
      el.style.setProperty('--d', Math.min(i, 8) * 70 + 'ms');
      el.classList.add('r');
    });
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(el => io.observe(el));
  }
})();

// --- Gouttes d'eau qui tombent doucement sur l'accueil
(function () {
  const hero = document.querySelector('.hero');
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rain = document.createElement('div');
  rain.className = 'rain';
  rain.setAttribute('aria-hidden', 'true');
  const n = innerWidth < 600 ? 14 : 28;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('span');
    d.className = 'drop';
    const len = 14 + Math.random() * 22;
    d.style.left = (Math.random() * 100).toFixed(2) + '%';
    d.style.height = len.toFixed(0) + 'px';
    d.style.opacity = (0.35 + Math.random() * 0.5).toFixed(2);
    d.style.animationDuration = (7 + Math.random() * 7).toFixed(1) + 's';
    d.style.animationDelay = (-Math.random() * 14).toFixed(1) + 's';
    rain.appendChild(d);
  }
  hero.prepend(rain);
  const size = () => rain.style.setProperty('--h', (hero.offsetHeight + 80) + 'px');
  size();
  addEventListener('resize', size);
})();
