/* THE CONVERSATION strand: driver (coil, About thread, closing re-coil) + renderer with elastic grab and synthesized UI sounds. */

/* scroll16 — ONE signature object, carried through the page: THE CONVERSATION.
   A double strand of dialogue particles (white = human, cyan = AI) from Berat's research:
   coiled into an orb behind the hero name, uncoiling as you dive, flowing through About,
   threading the publication stack, gone for Experience/Projects, re-coiled at the close.
   (The fluid span that once covered Projects -> Skills was removed 2026-12-05.) */
(function () {
  function el(id) { return document.getElementById(id); }
  function clamp01(v) { return Math.min(1, Math.max(0, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  var secs = {};
  function measure() {
    ['s-hero', 'about', 'pubs', 'exp', 'proj', 'stats', 'skills', 'close'].forEach(function (id) {
      var e = el(id); if (e) secs[id] = { top: e.offsetTop, h: e.offsetHeight };
    });
  }
  measure();
  addEventListener('resize', measure);
  /* keyframes: [scrollY, left%, top%, scale, opacity, morph(0 orb -> 1 strand), vert(0 horiz -> 1 vert)] */
  function strandKeys() {
    var vh = innerHeight;
    var hero = secs['s-hero'], about = secs['about'], pubs = secs['pubs'], exp = secs['exp'], close = secs['close'];
    if (!hero || !close) return null;
    /* Narrow screens: the desktop orb (centre 42%, radius ~105px tall)
       lands on the hero role line, cyan particles over cyan text. Lift
       and shrink it into the name stage; same for the closing orb, which
       would sit on the full-width BERAT. block. Short landscape screens
       (844x390) have the same problem worse: 42% of 390px puts the orb
       centre on the role line with rings crossing it, so lift/shrink
       further into the 34dvh name stage. At 360px wide the name spans
       ~260px, so the old 0.72 orb (184px across, centred) covered most
       of BERAT and only B/T read; 0.5 at 63% across keeps the rings
       on the A the way the desktop orb sits inside it (the narrow name
       is left-aligned, so its A is right of viewport centre). */
    var narrow = innerWidth <= 640;
    var short = innerHeight <= 500;
    /* Very narrow (320px / 200% zoom): the hero stack fills the whole
       viewport, so the 35% orb centre landed on the two-line role text
       and its rings crossed the thesis; lift/shrink it into the name.
       Same at the close, where the orb sat on the BERAT. dot. */
    var tiny = innerWidth <= 340;
    var heroX = narrow ? 63 : 50;
    var heroY = short ? 32 : tiny ? 29 : narrow ? 35 : 42, heroS = short ? 0.6 : tiny ? 0.42 : narrow ? 0.5 : 1.0;
    var closeX = narrow ? 78 : 76, closeY = tiny ? 15 : narrow ? 20 : 40, closeS = tiny ? 0.42 : narrow ? 0.55 : 0.8;
    return [
      [0, heroX, heroY, heroS, 1, 0, 0],
      [hero.top + hero.h - vh, heroX, heroY, heroS * 1.3, 0.6, 0.35, 0],
      [about.top + about.h * 0.45, 74, 24, 0.55, 0.55, 1, 0],
      [pubs.top + pubs.h * 0.5, 83, 30, 1.05, 0.6, 1, 1],
      [exp.top - vh * 0.25, 88, 30, 1.05, 0, 1, 1],
      [close.top - vh * 0.95, closeX, closeY, closeS, 0, 0, 0],
      [close.top + close.h * 0.35, closeX, closeY, closeS, 0.5, 0, 0]
    ];
  }
  function sample(keys, y) {
    if (y <= keys[0][0]) return keys[0].slice(1);
    for (var i = 1; i < keys.length; i++) {
      if (y <= keys[i][0]) {
        var a = keys[i - 1], b = keys[i], t = (y - a[0]) / Math.max(1, b[0] - a[0]);
        return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t), lerp(a[4], b[4], t), lerp(a[5], b[5], t), lerp(a[6], b[6], t)];
      }
    }
    return keys[keys.length - 1].slice(1);
  }
  /* The strand state is a pure function of scrollY (and layout, via
     measure on resize), so compute it on scroll/resize instead of
     waking a rAF loop 60x/s to discover nothing changed. */
  function update() {
    var keys = strandKeys();
    if (keys) {
      var st = sample(keys, scrollY);
      window.__strand = { x: st[0] * innerWidth / 100, y: st[1] * innerHeight / 100, s: st[2], o: st[3], m: st[4], vert: st[5] };
    }
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();



/* scroll17 — renders THE CONVERSATION (white = human voice, cyan = AI voice) and gives it
   Bencho-style gestures, mapped onto Berat's own surfaces: grab the strand and pull it —
   it stretches elastically and snaps back with a soft synthesized tick. The black hole is
   gone; every interaction here belongs to his content. Plus the fluid scroll-energy grade. */
(function () {
  var cv = document.getElementById('gpuStrand');
  var mqRM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var RM = !!(mqRM && mqRM.matches);
  var ctx = cv ? cv.getContext('2d') : null;
  var DPR = Math.min(1.5, window.devicePixelRatio || 1);
  var drawn = false, lastDrawY = -1;
  function size() { if (cv) { cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; } drawn = false; }
  size(); addEventListener('resize', size);
  var N = 1500, ps = [], px = new Float32Array(N), py = new Float32Array(N), buckets = [];
  for (var bi = 0; bi < 24; bi++) buckets.push([]);
  for (var i = 0; i < N; i++) {
    var v = i % 2;
    ps.push({ t: Math.random(), v: v, j: (Math.random() - 0.5) * 7, ph: Math.random() * 6.283,
      c: v ? '#00c8ff' : '#e9f4ff', s: (i % 7 === 0) ? 2.6 : 1.9, tw: 0.6 + Math.random() * 0.4 });
  }
  /* --- synthesized UI sounds (WebAudio, no assets — the Bencho sounds idea) --- */
  var AC = null;
  function ensureAudio() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
    if (AC && AC.state === 'suspended') AC.resume();
  }
  window.__pop = function (power) {
    ensureAudio();
    if (!AC) return; var t0 = AC.currentTime;
    var o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(300 + power * 120, t0);
    o.frequency.exponentialRampToValueAtTime(65, t0 + 0.16);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.10 * Math.min(1.2, power), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + 0.24);
  };
  window.__snap = function (k) {
    ensureAudio();
    if (!AC) return; var t0 = AC.currentTime;
    var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(210, t0);
    o.frequency.exponentialRampToValueAtTime(95, t0 + 0.1);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.05 * k + 0.01, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + 0.16);
  };
  /* --- elastic grab: pull the conversation, it snaps back.
     The grab only engages after a deliberate 6px drag inside a tight hitbox
     around the strand itself — plain clicks and text selection pass through,
     and touch pointers never grab (the thumb owns the scroll). --- */
  var pull = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, on: false };
  var pending = null;
  function clampV(v, m) { return Math.max(-m, Math.min(m, v)); }
  window.addEventListener('pointerdown', function (e) {
    if (RM || e.pointerType === 'touch') return;
    if (e.target.closest && e.target.closest('a,button')) return;
    var st = window.__strand; if (!st || st.o < 0.05) return;
    var dx = e.clientX - st.x, dyy = e.clientY - st.y;
    var RX = (st.m > 0.5 ? (st.vert ? 60 : 260) : 130) * st.s + 30;
    var RY = (st.m > 0.5 ? (st.vert ? 260 : 60) : 130) * st.s + 30;
    if (Math.abs(dx) < RX && Math.abs(dyy) < RY) { pending = { x: e.clientX, y: e.clientY, dx: dx, dy: dyy }; }
  });
  window.addEventListener('pointermove', function (e) {
    if (pending && !pull.on) {
      if (Math.hypot(e.clientX - pending.x, e.clientY - pending.y) < 6) return;
      pull.on = true;
      document.body.classList.add('strand-grabbing');
    }
    if (!pull.on) return;
    var st = window.__strand; if (!st) return;
    pull.tx = clampV(e.clientX - st.x, 160); pull.ty = clampV(e.clientY - st.y, 160);
  });
  window.addEventListener('pointerup', function () {
    pending = null;
    if (!pull.on) return;
    pull.on = false;
    document.body.classList.remove('strand-grabbing');
    var mag = Math.hypot(pull.x, pull.y);
    if (mag > 40 && window.__snap) window.__snap(Math.min(1, mag / 140));
  });
  window.addEventListener('pointercancel', function () {
    pending = null;
    if (pull.on) { pull.on = false; document.body.classList.remove('strand-grabbing'); }
  });
  var lastY = scrollY;
  /* The renderer only loops while the strand is visible (twinkle /
     rotation) or a grab is settling. Invisible through Experience ->
     Skills it stops entirely; scroll/resize kick it back to life. */
  var running = false;
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  function frame(t) {
    running = false;
    if (document.hidden) return;
    lastY = scrollY;
    if (pull.on) { pull.x += (pull.tx - pull.x) * 0.35; pull.y += (pull.ty - pull.y) * 0.35; pull.vx = 0; pull.vy = 0; }
    else {
      pull.vx = (pull.vx - pull.x * 0.025) * 0.86; pull.x += pull.vx;
      pull.vy = (pull.vy - pull.y * 0.025) * 0.86; pull.y += pull.vy;
    }
    if (!ctx) return;
    var st = window.__strand;
    /* Invisible through Experience/Projects/Stats/Skills: clearing a
       full-viewport canvas every frame there is pure cost. Clear once
       on the way out, then idle until the strand fades back in. */
    if (!st || st.o < 0.01) {
      if (drawn) { ctx.clearRect(0, 0, cv.width, cv.height); drawn = false; }
      if (pull.on) kick();
      return;
    }
    /* Reduced motion: a still strand that only follows scroll — no
       rotation, twinkle, or redraws at rest. */
    if (RM && drawn && scrollY === lastDrawY && !pull.on) return;
    drawn = true; lastDrawY = scrollY;
    ctx.clearRect(0, 0, cv.width, cv.height);
    var cx = st.x * DPR, cy = st.y * DPR, time = RM ? 0 : t / 1000;
    if (st.m < 0.55) {
      var gr = 190 * st.s * DPR, grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, gr);
      grd.addColorStop(0, 'rgba(0,160,255,' + (0.10 * (1 - st.m) * st.o).toFixed(3) + ')');
      grd.addColorStop(1, 'rgba(0,160,255,0)');
      ctx.fillStyle = grd; ctx.fillRect(cx - gr, cy - gr, gr * 2, gr * 2);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    /* Two colours x twelve twinkle-alpha buckets: fillStyle/globalAlpha
       were set per particle (3,000 state changes a frame for 1,500
       particles). Bucket the computed positions, then draw each
       bucket with one state set — alpha quantised to 1/12 steps,
       invisible under the twinkle. */
    for (var b = 0; b < buckets.length; b++) buckets[b].length = 0;
    for (var i = 0; i < N; i++) {
      var p = ps[i];
      var ang = p.t * 31.4 + time * 0.07 + p.v * 3.14159;
      var rad = st.s * (20 + 108 * p.t) * DPR;
      var ox = Math.cos(ang) * rad, oy = Math.sin(ang) * rad * 0.82;
      var along = (p.t - 0.5) * 760 * st.s * DPR;
      var perp = (Math.sin(p.t * 15.7 - time * 1.4) * 24 + (p.v ? 14 : -14)) * st.s * DPR + p.j * DPR;
      var hx = along, hy = perp;
      var vx = perp, vy = along;
      var sx = hx + (vx - hx) * st.vert, sy = hy + (vy - hy) * st.vert;
      var wgt = st.m > 0.5 ? Math.sin(3.14159 * p.t) : (0.35 + 0.65 * p.t);
      px[i] = cx + ox + (sx - ox) * st.m + pull.x * wgt * DPR;
      py[i] = cy + oy + (sy - oy) * st.m + pull.y * wgt * DPR;
      var a = Math.max(0, Math.min(1, st.o * p.tw * (0.6 + 0.4 * Math.sin(time * 2 + p.ph * 3))));
      buckets[p.v * 12 + Math.min(11, (a * 12) | 0)].push(i);
    }
    for (var v = 0; v < 2; v++) {
      ctx.fillStyle = v ? '#00c8ff' : '#e9f4ff';
      for (var k = 0; k < 12; k++) {
        var bucket = buckets[v * 12 + k];
        if (!bucket.length) continue;
        ctx.globalAlpha = (k + 0.5) / 12;
        for (var j = 0; j < bucket.length; j++) {
          var q = ps[bucket[j]];
          ctx.fillRect(px[bucket[j]], py[bucket[j]], q.s * DPR, q.s * DPR);
        }
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    /* Visible strand keeps animating; a reduced-motion still strand
       draws once per scroll position and stops (scroll kicks it). */
    if (!RM || pull.on) kick();
  }
  /* Follow a mid-session preference toggle like the director does:
     without this the strand kept rotating/twinkling (or stayed
     frozen) until reload. drawn=false forces one still redraw. */
  if (mqRM && mqRM.addEventListener) mqRM.addEventListener('change', function (e) {
    RM = e.matches; drawn = false; kick();
  });
  kick();
})();


export {};
