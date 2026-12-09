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
    const sel = '.doc h1, .doc .intro, .doc section > *, .side, .hero .ca, .hero h1, .hero .lede, .hero .cta, .top > *, main section > .wrap > h2, main section > .wrap > .lede, .facts > div, .money > *, .ledger > div, .go3 > a, .guards > div, .tl li, .road > div, .faq > *, .ask, .final .wrap > *, .step, .prev';
    const els = [...document.querySelectorAll(sel)];
    const groups = new Map();
    els.forEach(el => {
      const p = el.parentElement;
      const i = groups.get(p) || 0;
      groups.set(p, i + 1);
      el.style.setProperty('--d', Math.min(i, 8) * 70 + 'ms');
      el.classList.add('r');
      if (el.matches('h2, .money > div:first-child, .tl li')) el.classList.add('rl');
      else if (el.matches('.ledger > div, .money > .ledger')) el.classList.add('rr');
      else if (el.matches('.go3 > a, .guards > div, .road > div, .facts > div, .step, .prev')) el.classList.add('rs');
    });
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(el => io.observe(el));
  }
})();


// --- Gouttes d'eau réalistes : forme de larme, accélération, ronds dans l'eau
(function () {
  const hero = document.querySelector('.hero');
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const scene = hero.querySelector('.scene');
  const rain = document.createElement('div');
  rain.className = 'rain';
  rain.setAttribute('aria-hidden', 'true');
  hero.prepend(rain);
  const n = innerWidth < 600 ? 12 : 24;
  const drops = [];
  for (let i = 0; i < n; i++) {
    const w = document.createElement('span');
    w.className = 'dw';
    const d = document.createElement('i'); d.className = 'drop';
    const r = document.createElement('b'); r.className = 'ripple';
    const s = 0.7 + Math.random() * 0.7;
    const dur = (7 + Math.random() * 6).toFixed(1) + 's', del = (-Math.random() * 13).toFixed(1) + 's';
    w.style.left = (Math.random() * 100).toFixed(2) + '%';
    w.style.setProperty('--s', s.toFixed(2));
    [d, r].forEach(el => { el.style.animationDuration = dur; el.style.animationDelay = del; });
    w.append(d, r); rain.appendChild(w); drops.push(w);
  }
  function place() {
    const hr = hero.getBoundingClientRect(), sr = scene ? scene.getBoundingClientRect() : null;
    const top = sr ? sr.top - hr.top : hero.offsetHeight * 0.4, h = sr ? sr.height : hero.offsetHeight * 0.6;
    drops.forEach(w => {
      const y = top + h * (0.72 + Math.random() * 0.24);
      w.style.setProperty('--y', y.toFixed(0) + 'px');
    });
  }
  place(); addEventListener('resize', place);
})();

// --- Animations au défilement : barre de progression, parallaxe, compteurs
(function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bar = document.createElement('div'); bar.className = 'progress'; document.body.appendChild(bar);
  const hero = document.querySelector('.hero');
  const heroText = hero && hero.querySelector('.wrap'), scene = hero && hero.querySelector('.scene');
  let ticking = false;
  function onScroll() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (!calm && hero && y < hero.offsetHeight * 1.2) {
      if (heroText) { heroText.style.transform = 'translateY(' + (y * 0.28).toFixed(1) + 'px)'; heroText.style.opacity = Math.max(0, 1 - y / (hero.offsetHeight * 0.75)).toFixed(3); }
      if (scene) scene.style.transform = 'translateY(' + (y * 0.12).toFixed(1) + 'px)';
    }
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  // Compteurs (ex. 100%) qui montent quand ils apparaissent
  if (calm || !('IntersectionObserver' in window)) return;
  const nums = [...document.querySelectorAll('.facts b, .ledger .big b')].filter(b => /\d/.test(b.textContent));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const el = e.target.querySelector('em') || e.target, txt = el.textContent, m = txt.match(/\d+/);
    if (!m) return; const end = +m[0], t0 = performance.now(), D = 1400;
    (function step(t) { const k = Math.min(1, (t - t0) / D), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
      el.textContent = txt.replace(m[0], v); if (k < 1) requestAnimationFrame(step); })(t0);
  }), { threshold: 0.6 });
  nums.forEach(n => io.observe(n));
})();
