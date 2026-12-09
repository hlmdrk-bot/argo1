/* Argo landing page: standalone interactions (no framework). */
(function () {
  'use strict';
  var ACCENT = '#2f6bff', ACCENT2 = '#6aa0ff', BG = '#04060b', FG = '#eef2f8', GREY = '#838b99';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- word-by-word headings ---------- */
  $$('[data-words]').forEach(function (el) {
    var text = el.getAttribute('data-words'), words = text.split(' ');
    el.setAttribute('aria-label', text);
    el.style.setProperty('--n', words.length);
    el.innerHTML = words.map(function (w, i) {
      return '<span aria-hidden="true"><span class="w" style="--i:' + i + '">' + w + '</span>' + (i < words.length - 1 ? ' ' : '') + '</span>';
    }).join('');
  });

  /* ---------- hero glyphs ---------- */
  var glyphs = $('.hero-glyphs');
  if (glyphs) {
    var g = '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 12c0-1 1-1.6 1.8-1.2 1.4.6 1.2 2.7-.2 3.4-2 1-4.3-.4-4.4-2.6-.2-3 3-4.9 5.7-3.9 3.7 1.4 4.3 6.4 1.4 8.9-3.4 2.9-9 1.4-10.2-3.1"></path></svg>';
    var html = '';
    for (var i = 0; i < 40; i++) html += '<span style="animation-delay:' + ((i % 13) * 0.31).toFixed(2) + 's">' + g + '</span>';
    glyphs.innerHTML = html;
  }

  /* ---------- hero ship: fade in, gentle bob and scroll parallax ---------- */
  var ship = $('.hero-ship');
  if (ship) {
    ship.style.transition = 'opacity 1.2s ease-out';
    requestAnimationFrame(function () { ship.style.opacity = '1'; });
    if (!reduce) (function bob(t) {
      var y = Math.sin(t / 1600) * 6 + window.scrollY * 0.18, r = Math.sin(t / 2100) * 1.2;
      ship.style.transform = 'translateY(' + y.toFixed(1) + 'px) rotate(' + r.toFixed(2) + 'deg)';
      requestAnimationFrame(bob);
    })(0);
  }

  /* ---------- marquee ---------- */
  var mq = $('#marquee');
  if (mq) {
    var items = ['<b>SCREEN</b> incoming projects', '<b>LAUNCH</b> on the app', '<b>TRACK</b> every live project', '<b>COLLECT</b> launch fees and gains', '<b>REINVEST</b> 100% into new projects', '<b>0%</b> kept by the team'];
    var s = items.map(function (t) { return '<span>' + t + '</span>'; }).join('');
    mq.innerHTML = s + s;
  }

  /* ---------- reveal on view ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- scroll-driven CSS vars (--en, --sp, --vel) ---------- */
  var spEls = $$('[data-sp]'), lastY = window.scrollY, vel = 0, ticking = false;
  function onScroll() {
    var vh = window.innerHeight;
    spEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (el.getAttribute('data-sp') === 'vel') { el.style.setProperty('--vel', vel.toFixed(2)); return; }
      var en = clamp((vh - r.top) / (vh * 0.65), 0, 1);
      var sp = clamp((vh - r.top) / (vh + r.height), 0, 1);
      el.style.setProperty('--en', en.toFixed(3));
      el.style.setProperty('--sp', sp.toFixed(3));
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    var y = window.scrollY; vel = clamp((y - lastY) * 0.3, -20, 20); lastY = y;
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  setInterval(function () { if (Math.abs(vel) > 0.05) { vel *= 0.8; onScroll(); } }, 60);

  /* ---------- card hover light ---------- */
  $$('.card, .lcard, .logo-cell').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- mobile menu ---------- */
  var burger = $('.hdr-burger');
  if (burger) burger.addEventListener('click', function () {
    var sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.innerHTML = '<div class="sheet-top"><span><span class="hdr-name">Argo</span><span class="chip-soft">beta</span></span>' +
      '<button class="hdr-burger" style="display:grid;color:' + BG + '" aria-label="Close menu">✕</button></div>' +
      '<div class="sheet-group">' + $$('.hdr-nav .hdr-link').map(function (a) { return '<a href="' + a.getAttribute('href') + '">' + a.textContent + '</a>'; }).join('') + '</div>';
    document.body.appendChild(sheet);
    var close = function () { sheet.remove(); };
    sheet.querySelector('button').addEventListener('click', close);
    $$('a', sheet).forEach(function (a) { a.addEventListener('click', close); });
  });

  /* ---------- canvas helper ---------- */
  function fit(cv) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
    cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr);
    var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: r.width, h: r.height };
  }

  /* ---------- hero background: currents ---------- */
  var hc = $('.hero-canvas');
  if (hc && !reduce) {
    var H = fit(hc), dots = [];
    for (var k = 0; k < 90; k++) dots.push({ x: Math.random(), y: Math.random(), s: 0.2 + Math.random() * 0.8, p: Math.random() * 6.28 });
    window.addEventListener('resize', function () { H = fit(hc); });
    (function draw(t) {
      var c = H.ctx; c.clearRect(0, 0, H.w, H.h);
      dots.forEach(function (d) {
        d.x += 0.00025 * d.s; if (d.x > 1.02) d.x = -0.02;
        var x = d.x * H.w, y = d.y * H.h + Math.sin(t / 1400 + d.p + d.x * 6) * 14;
        c.globalAlpha = 0.12 + 0.25 * d.s;
        c.fillStyle = ACCENT;
        c.fillRect(x, y, 18 * d.s, 1.2);
      });
      c.globalAlpha = 1;
      requestAnimationFrame(draw);
    })(0);
  }

  /* ---------- rolling counters ---------- */
  function setRoll(el, str) {
    if (el._v === str) return;
    el._v = str;
    var digits = str.split('');
    if (!el._built || el._len !== digits.length) {
      el._len = digits.length; el._built = true;
      el.innerHTML = '<span aria-label="' + str + '">' + digits.map(function (d, i) {
        if (d === '.') return '<span class="roll-static" aria-hidden="true">.</span>';
        return '<span class="roll" aria-hidden="true"><span class="roll-col" style="transition-delay:' + ((digits.length - i) * 25) + 'ms">' +
          '<span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span></span></span>';
      }).join('') + '</span>';
      void el.offsetWidth;
    }
    el.firstChild.setAttribute('aria-label', str);
    var cols = $$('.roll-col', el), ci = 0;
    digits.forEach(function (d) {
      if (d === '.') return;
      cols[ci++].style.transform = 'translateY(' + (-1.1 * Number(d)) + 'em)';
    });
  }
  $$('[data-roll]').forEach(function (el) { setRoll(el, el.getAttribute('data-roll')); });

  /* ---------- reinvestment simulation ---------- */
  var sec = $('#reinvest');
  if (!sec) return;
  var NAMES = ['NOVA', 'ORBIT', 'KELP', 'LUMEN', 'TIDE', 'ATLAS', 'PRISM', 'EMBER', 'HALO', 'QUILL', 'DRIFT', 'MESA',
    'FERN', 'ONYX', 'PULSE', 'RIVET', 'SABLE', 'TERRA', 'VELA', 'WREN', 'ZEPH', 'CORAL', 'BASIL', 'IRIS'];
  var meter = $('#meter'), meterPct = $('#meterPct'), queue = $('#queue'), tape = $('#tape'), vStatus = $('#vStatus');
  var cLaunch = $('#cLaunch'), cFunded = $('#cFunded'), cPct = $('#cPct');
  var cells = [];
  for (var m = 0; m < 24; m++) {
    var sp = document.createElement('span'); sp.innerHTML = '<b style="--f:0"></b>';
    meter.appendChild(sp); cells.push(sp);
  }

  var state;
  function reset() {
    state = { next: 0, launches: 0, fill: new Array(24).fill(0), funded: 0, pool: 0, queue: [] };
    cells.forEach(function (c) { c.firstChild.style.setProperty('--f', 0); c.className = ''; });
    meterPct.textContent = '0%';
    tape.innerHTML = '<div class="copy">waiting for the first launch</div>';
    setRoll(cLaunch, '0'); setRoll(cFunded, '0'); setRoll(cPct, '0.00');
    for (var i = 0; i < 6; i++) pushQueue();
    renderQueue();
  }
  function pushQueue() {
    var i = state.next++ % NAMES.length;
    state.queue.push({ name: NAMES[i], idx: i, score: 60 + Math.floor(Math.random() * 39), st: 'queued' });
  }
  function renderQueue() {
    queue.innerHTML = state.queue.map(function (q, i) {
      return '<div class="q-row' + (q.st === 'live' ? ' live hit' : '') + '"><span>' + q.name + '</span><span class="sc">score ' + q.score + '</span><span class="st">' + q.st + '</span></div>';
    }).join('') + '<div class="book-mid" style="margin-top:8px"><span>pool</span><span style="color:var(--grey)">$' + Math.round(state.pool).toLocaleString('en-US') + '</span></div>';
  }
  function clock() {
    var d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (n) { return String(n).padStart(2, '0'); }).join(':');
  }
  function addTape(name, amt) {
    if (tape.firstChild && tape.firstChild.className === 'copy') tape.innerHTML = '';
    var row = document.createElement('div');
    row.className = 'tape-row ours';
    row.innerHTML = '<span style="color:var(--grey)">' + clock() + '</span><span class="tacct">' + name + '</span><span class="amt">+$' + amt.toLocaleString('en-US') + '</span>';
    tape.insertBefore(row, tape.firstChild);
    while (tape.children.length > 14) tape.removeChild(tape.lastChild);
  }

  var phase = 0;
  function step() {
    var q = state.queue[0];
    if (phase === 0) { q.st = 'screening'; vStatus.textContent = 'agent screening ' + q.name; }
    else if (phase === 1) { q.st = 'launching'; vStatus.textContent = 'agent launching ' + q.name; }
    else if (phase === 2) {
      q.st = 'live';
      state.launches++; setRoll(cLaunch, String(state.launches));
      var profit = 4000 + Math.floor(Math.random() * 9000);
      state.pool += profit;
      vStatus.textContent = q.name + ' live, +$' + profit.toLocaleString('en-US') + ' to the pool';
      burst(false);
    } else {
      // reinvest 100% of the pool into one or two projects
      var targets = [q.idx];
      if (Math.random() < 0.5) targets.push(Math.floor(Math.random() * 24));
      var share = Math.floor(state.pool / targets.length);
      targets.forEach(function (t) {
        if (state.fill[t] === 0) state.funded++;
        state.fill[t] = Math.min(1, state.fill[t] + 0.45 + Math.random() * 0.4);
        var c = cells[t]; c.firstChild.style.setProperty('--f', state.fill[t].toFixed(2));
        c.className = ''; void c.offsetWidth; c.className = 'hit';
        addTape(NAMES[t], share);
        burst(true);
      });
      state.pool = 0;
      vStatus.textContent = 'profits reinvested, pool back to $0';
      setRoll(cFunded, String(state.funded));
      setRoll(cPct, '100.00');
      meterPct.textContent = Math.round(state.funded / 24 * 100) + '%';
      state.queue.shift(); pushQueue();
    }
    renderQueue();
    phase = (phase + 1) % 4;
    if (state.funded >= 24 && phase === 0) { setTimeout(function () { reset(); }, 2500); return 2600; }
    return phase === 0 ? 700 : 900;
  }

  /* vortex canvas */
  var vc = $('#vortex'), V = null, parts = [], shots = [];
  for (var p = 0; p < 160; p++) parts.push({ a: Math.random() * 6.28, r: Math.random(), s: 0.4 + Math.random() });
  function burst(out) {
    for (var b = 0; b < (out ? 10 : 18); b++) shots.push({ a: Math.random() * 6.28, r: out ? 0.05 : 1, out: out, life: 1 });
  }
  function drawVortex(t) {
    if (!V) V = fit(vc);
    var c = V.ctx, w = V.w, h = V.h, cx = w / 2, cy = h / 2 - 10, R = Math.min(w, h) * 0.42;
    c.clearRect(0, 0, w, h);
    // rings
    c.strokeStyle = 'rgba(47,107,255,0.18)'; c.lineWidth = 1;
    [1, 0.7, 0.42].forEach(function (k) { c.beginPath(); c.arc(cx, cy, R * k, 0, 6.283); c.stroke(); });
    // inflow particles
    parts.forEach(function (q) {
      q.a += 0.006 * q.s / Math.max(q.r, 0.15); q.r -= 0.0018 * q.s;
      if (q.r < 0.06) { q.r = 1; q.a = Math.random() * 6.28; }
      var x = cx + Math.cos(q.a) * q.r * R, y = cy + Math.sin(q.a) * q.r * R * 0.9;
      c.globalAlpha = 0.25 + 0.6 * (1 - q.r);
      c.fillStyle = q.s > 1.2 ? ACCENT2 : ACCENT;
      c.beginPath(); c.arc(x, y, 1.2 + q.s, 0, 6.283); c.fill();
    });
    // shots: profits in (to center) / investments out (to edge)
    shots = shots.filter(function (s) { return s.life > 0; });
    shots.forEach(function (s) {
      s.r += s.out ? 0.02 : -0.02; s.life -= 0.02;
      var x = cx + Math.cos(s.a) * s.r * R * 1.15, y = cy + Math.sin(s.a) * s.r * R * 1.05;
      c.globalAlpha = Math.max(0, s.life);
      c.fillStyle = s.out ? FG : ACCENT2;
      c.beginPath(); c.arc(x, y, s.out ? 3 : 2.2, 0, 6.283); c.fill();
    });
    // core
    c.globalAlpha = 1;
    var gr = c.createRadialGradient(cx, cy, 0, cx, cy, R * 0.28);
    gr.addColorStop(0, 'rgba(47,107,255,0.55)'); gr.addColorStop(1, 'rgba(47,107,255,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, R * 0.28, 0, 6.283); c.fill();
    c.fillStyle = FG; c.font = '12px "Fragment Mono", monospace'; c.textAlign = 'center';
    c.fillText('profit pool', cx, cy + 4);
    c.fillStyle = GREY; c.fillText('in: launch profits   out: 100% to projects', cx, 24);
    if (running) requestAnimationFrame(drawVortex);
  }
  window.addEventListener('resize', function () { V = null; });

  var running = false, timer = null;
  function loop() { timer = setTimeout(function () { loop(); }, step()); }
  reset();
  var sio = new IntersectionObserver(function (ents) {
    ents.forEach(function (e) {
      if (e.isIntersecting && !running) { running = true; V = null; requestAnimationFrame(drawVortex); timer = setTimeout(loop, 600); }
      else if (!e.isIntersecting && running) { running = false; clearTimeout(timer); }
    });
  }, { threshold: 0.2 });
  sio.observe(sec);
})();
