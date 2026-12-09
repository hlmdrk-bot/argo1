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


// --- Gouttes d'eau sur vitre : perles fixes + gouttes qui glissent en laissant une trace
(function () {
  const hero = document.querySelector('.hero');
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas');
  cv.className = 'glass';
  cv.setAttribute('aria-hidden', 'true');
  const scene = hero.querySelector('.scene');
  if (scene) scene.after(cv); else hero.prepend(cv);
  const ctx = cv.getContext('2d');
  const trail = document.createElement('canvas'), tctx = trail.getContext('2d');
  let W = 0, H = 0, dpr = 1, beads = [], runs = [], sprites = {}, target = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Une goutte dessinée une fois puis réutilisée : ombre, corps réfractant, bord, reflet
  function sprite(r) {
    const k = Math.max(0.5, Math.round(r * 2) / 2);
    if (sprites[k]) return sprites[k];
    const s = Math.ceil(k * 2.8 + 6), c = document.createElement('canvas');
    c.width = c.height = Math.ceil(s * dpr);
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const cx = s / 2, cy = s / 2, rx = k, ry = k * 1.06;
    g.beginPath(); g.ellipse(cx + k * 0.12, cy + k * 0.3, rx * 1.02, ry, 0, 0, 7);
    g.fillStyle = 'rgba(0,0,0,0.38)'; g.fill();
    const body = g.createLinearGradient(0, cy - ry, 0, cy + ry);
    body.addColorStop(0, 'rgba(6,12,26,0.75)');
    body.addColorStop(0.45, 'rgba(40,64,112,0.45)');
    body.addColorStop(0.85, 'rgba(170,196,245,0.55)');
    body.addColorStop(1, 'rgba(225,236,255,0.85)');
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fillStyle = body; g.fill();
    g.lineWidth = Math.max(0.5, k * 0.13); g.strokeStyle = 'rgba(190,210,250,0.28)'; g.stroke();
    g.beginPath(); g.ellipse(cx - rx * 0.3, cy - ry * 0.42, rx * 0.3, ry * 0.2, -0.45, 0, 7);
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.fill();
    if (k > 2) { g.beginPath(); g.arc(cx + rx * 0.35, cy + ry * 0.45, k * 0.09, 0, 7); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill(); }
    return (sprites[k] = { c, s });
  }
  const beadR = () => 0.6 + Math.pow(Math.random(), 2.6) * 5.6;
  function newBead(fade) { return { x: rnd(0, W), y: rnd(0, H), r: beadR(), a: fade ? 0 : 1 }; }
  function newRun(top) { return { x: rnd(10, W - 10), y: top ? rnd(-40, -10) : rnd(0, H * 0.5), r: rnd(4, 6.5), v: 0, pause: rnd(0, 2), wob: rnd(0, 6) }; }

  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = hero.clientWidth; H = hero.clientHeight;
    [cv, trail].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sprites = {};
    target = Math.round(W * H / (W < 600 ? 2400 : 1700));
    beads = Array.from({ length: target }, () => newBead(false));
    runs = Array.from({ length: W < 600 ? 3 : 6 }, () => newRun(false));
  }

  let last = performance.now(), on = true;
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    // la trace humide s'efface lentement
    tctx.globalCompositeOperation = 'destination-out';
    tctx.fillStyle = 'rgba(0,0,0,' + (0.25 * dt).toFixed(4) + ')';
    tctx.fillRect(0, 0, W, H);
    tctx.globalCompositeOperation = 'source-over';
    for (const d of runs) {
      if (d.pause > 0) { d.pause -= dt; d.v = 0; continue; }
      d.v = Math.min(70, d.v + 60 * dt);
      const px = d.x, py = d.y;
      d.y += d.v * dt * (0.6 + d.r / 10);
      d.x += Math.sin(d.y * 0.045 + d.wob) * 0.25;
      tctx.strokeStyle = 'rgba(150,182,240,0.16)'; tctx.lineCap = 'round';
      tctx.lineWidth = d.r * 0.55; tctx.beginPath(); tctx.moveTo(px, py); tctx.lineTo(d.x, d.y); tctx.stroke();
      if (Math.random() < dt * 1.6) beads.push({ x: d.x + rnd(-1, 1), y: d.y - d.r * 1.8, r: rnd(0.6, 1.4), a: 1 });
      for (let i = beads.length - 1; i >= 0; i--) {
        const b = beads[i], dx = b.x - d.x, dy = b.y - d.y;
        if (dx * dx + dy * dy < (d.r + b.r) * (d.r + b.r)) { d.r = Math.min(8.5, Math.sqrt(d.r * d.r + b.r * b.r * 0.6)); beads.splice(i, 1); }
      }
      if (Math.random() < dt * 0.45) d.pause = rnd(0.4, 2.2);
      if (d.y > H + 30) Object.assign(d, newRun(true));
    }
    while (beads.length < target && Math.random() < 0.5) beads.push(newBead(true));
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(trail, 0, 0, W, H);
    for (const b of beads) {
      if (b.a < 1) b.a = Math.min(1, b.a + dt * 0.5);
      const sp = sprite(b.r);
      ctx.globalAlpha = b.a;
      ctx.drawImage(sp.c, b.x - sp.s / 2, b.y - sp.s / 2, sp.s, sp.s);
    }
    ctx.globalAlpha = 1;
    for (const d of runs) {
      const sp = sprite(d.r), stretch = d.v > 5 ? 1.32 : 1.12;
      ctx.drawImage(sp.c, d.x - sp.s / 2, d.y - sp.s * stretch / 2, sp.s, sp.s * stretch);
    }
    if (on) requestAnimationFrame(frame);
  }
  size();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(size, 200); });
  const start = () => { if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); } };
  new IntersectionObserver(es => { if (es[0].isIntersecting && !document.hidden) start(); else on = false; }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (document.hidden) on = false; else start(); });
  requestAnimationFrame(frame);
})();

// --- Animations au défilement : parallaxe, compteurs, retour en haut
(function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = document.querySelector('.hero');
  const heroText = hero && hero.querySelector('.wrap'), scene = hero && hero.querySelector('.scene');
  let ticking = false;
  function onScroll() {
    const y = scrollY;
    if (!calm && hero && y < hero.offsetHeight * 1.2) {
      if (heroText) { heroText.style.transform = 'translateY(' + (y * 0.28).toFixed(1) + 'px)'; heroText.style.opacity = Math.max(0, 1 - y / (hero.offsetHeight * 0.75)).toFixed(3); }
      if (scene) scene.style.transform = 'translateY(' + (y * 0.12).toFixed(1) + 'px)';
    }
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  document.querySelectorAll('.totop').forEach(b => b.addEventListener('click', () => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })));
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
