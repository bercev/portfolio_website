/* Scroll director + BERAT particle-name engine (wake physics, hold-to-charge blast). */

(function(){
  /* Scroll-progress hub the particle tick reads (hero dive progress).
     Was defined by the retired vgpu shader layer; the director is its
     only writer and reader now. */
  window.__gpuU = window.__gpuU || { hero: 0, close: 0, holo: 0 };
  var $ = function(s, c){ return (c||document).querySelector(s); };
  var $$ = function(s, c){ return Array.prototype.slice.call((c||document).querySelectorAll(s)); };
  var clamp = function(v,a,b){ return Math.max(a, Math.min(b, v)); };
  var mqRM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var RM = !!(mqRM && mqRM.matches);
  /* Static-stack layout, matching the CSS: narrow OR short viewports
     (landscape phones) lay publications/projects out as a plain stack,
     so the pinned-scene transforms must not run there either. Width
     alone left the director scrubbing the stack in landscape — the
     dissolve overlay sat at ~0.48 opacity over the first card. */
  var mqStatic = window.matchMedia && window.matchMedia('(max-width: 640px), (max-height: 500px)');
  var MOBILE = !!(mqStatic && mqStatic.matches);
  window.addEventListener('resize', function(){ MOBILE = !!(mqStatic && mqStatic.matches); });
  /* ---------- dither (ordered Bayer) ---------- */
  var BAYER = [[0,32,8,40,2,34,10,42],[48,16,56,24,50,18,58,26],[12,44,4,36,14,46,6,38],[60,28,52,20,62,30,54,22],[3,35,11,43,1,33,9,41],[51,19,59,27,49,17,57,25],[15,47,7,39,13,45,5,37],[63,31,55,23,61,29,53,21]];
  function bayer(x, y){ return BAYER[y % 8][x % 8] / 64; }
  /* seam: dot density fades top -> bottom */
  (function(){
    var c = document.createElement('canvas'); c.width = 160; c.height = 26;
    var g = c.getContext('2d'); g.fillStyle = '#41618a';
    for (var y = 0; y < 26; y += 4) for (var x = 0; x < 160; x += 4){
      var density = 1 - (y / 26);
      if (bayer(x/4, y/4) < density * 0.9){ g.beginPath(); g.arc(x + 2, y + 2, 1.6, 0, 7); g.fill(); }
    }
    var url = 'url(' + c.toDataURL() + ')';
    $$('.seam').forEach(function(s){ s.style.backgroundImage = url; });
  })();
  /* dissolve tile: uniform dot field in the section's bg color */
  (function(){
    var c = document.createElement('canvas'); c.width = 120; c.height = 120;
    var g = c.getContext('2d'); g.fillStyle = '#0a0d14';
    for (var y = 0; y < 120; y += 5) for (var x = 0; x < 120; x += 5){
      if (bayer(x/5, y/5) < 0.62){ g.beginPath(); g.arc(x + 2.5, y + 2.5, 2.1, 0, 7); g.fill(); }
    }
    var d = $('#dissolve1'); if (d) d.style.backgroundImage = 'url(' + c.toDataURL() + ')';
  })();
  /* closing wordmark: dither-dot fill via background-clip:text */
  (function(){
    var c = document.createElement('canvas'); c.width = 7; c.height = 7;
    var g = c.getContext('2d'); g.fillStyle = '#eef4fa';
    g.beginPath(); g.arc(3.5, 3.5, 2.3, 0, 7); g.fill();
    var n = $('#closeName');
    n.style.backgroundImage = 'url(' + c.toDataURL() + ')';
    n.classList.add('dithered');
  })();
  /* hero halftone field: dot size falls off from the name */
  var dField = $('#ditherField'), dCtx = dField.getContext('2d');
  /* Backing store at device pixels (capped 2x, like the strand): at 1x
     the hero name and halftone field were upscaled and soft on every
     retina screen. All drawing stays in CSS-pixel coordinates. */
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  function drawDitherField(){
    var stage = $('#heroStage');
    var w = stage.clientWidth, h = stage.clientHeight;
    dField.width = Math.round(w * DPR); dField.height = Math.round(h * DPR);
    dCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    dCtx.clearRect(0, 0, w, h);
    var cx = Math.max(24, (w - 1080) / 2 + 24) + Math.min(w * 0.30, 300), cy = h * 0.40;
    var maxD = Math.max(w, h) * 0.40, step = 7;
    for (var y = 0; y < h; y += step) for (var x = 0; x < w; x += step){
      var dx = x - cx, dy = y - cy, dist = Math.sqrt(dx*dx + dy*dy);
      var base = clamp(1 - dist / maxD, 0, 1);
      base *= clamp(1 - Math.abs(y - cy) / (h * 0.32), 0, 1);
      var r = base * 2.4 * (0.55 + bayer(x/step, y/step) * 0.7);
      if (r > 0.4){
        dCtx.fillStyle = 'rgba(110,195,255,' + (base * 0.5) + ')';
        dCtx.beginPath(); dCtx.arc(x, y, r, 0, 7); dCtx.fill();
      }
    }
  }
  drawDitherField();

  /* ---------- particles (hero name) ---------- */
  var canvas = $('#stage'), ctx = canvas.getContext('2d');
  var W, H, parts = [], mouse = {x:-9999, y:-9999};
  function buildParticles(){
    var w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    W = w; H = h;
    var off = document.createElement('canvas'); off.width = w; off.height = h;
    var o = off.getContext('2d');
    /* Cap by height too: landscape phones get a 34dvh stage, and the
       width-only size drew letters taller than the canvas, clipping
       their tops behind the nav. */
    var fs = Math.min(w * 0.235, 245, h * 1.15);
    o.fillStyle = '#fff'; o.font = '800 ' + fs + 'px "Bricolage Grotesque", Arial, sans-serif';
    o.textAlign = 'left'; o.textBaseline = 'middle';
    var leftPad = Math.max(24, (w - 1080) / 2 + 24);
    o.fillText('BERAT', leftPad, h/2 + fs*0.04);
    var data = o.getImageData(0, 0, w, h).data;
    var gap = w < 640 ? 4 : 3, targets = [];
    for (var y = 0; y < h; y += gap) for (var x = 0; x < w; x += gap)
      if (data[(y*w + x)*4 + 3] > 128) targets.push([x, y]);
    parts = targets.map(function(t, i){
      var ph = Math.random() * 6.283;
      return { hx:t[0], hy:t[1], x:Math.random()*w, y:Math.random()*h, vx:0, vy:0,
        c:(i % 5 === 0) ? '#00c8ff' : '#e9f4ff', s:(i % 7 === 0) ? 2.1 : 1.5, k:0.02 + Math.random() * 0.012, ph:ph,
        /* Drift trig precomputed per particle: the tick used to call
           sin+cos for every particle in every physics substep
           (~15.6k trig calls/frame at desktop size, up to 8x that on
           janky frames). Angle-addition with these four constants
           reduces it to four trig calls per frame. */
        ps:Math.sin(ph), pc:Math.cos(ph), qs:Math.sin(ph * 1.7), qc:Math.cos(ph * 1.7), dvx:0, dvy:0 };
    });
  }
  var pmx = -9999, pmy = -9999;
  var blasts = [];
  var charge = null;
  var heroVisible = true;
  /* Two particle colors only: draw in two passes so fillStyle is set
     twice per frame instead of once per particle (~thousands). */
  function drawParts(){
    ctx.fillStyle = '#e9f4ff';
    for (var i = 0; i < parts.length; i++){ var p = parts[i]; if (p.c !== '#00c8ff') ctx.fillRect(p.x, p.y, p.s, p.s); }
    ctx.fillStyle = '#00c8ff';
    for (var j = 0; j < parts.length; j++){ var q = parts[j]; if (q.c === '#00c8ff') ctx.fillRect(q.x, q.y, q.s, q.s); }
  }
  function drawStaticName(){
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < parts.length; i++){ parts[i].x = parts[i].hx; parts[i].y = parts[i].hy; }
    drawParts();
  }
  /* The loop stops outright when the hero is off-screen (most of the
     page) instead of waking 60x/s to check; the IntersectionObserver
     below restarts it when the hero returns. */
  var partsRunning = false;
  function startParticles(){
    if (partsRunning || RM) return;
    partsRunning = true;
    tickParticles.last = performance.now();
    requestAnimationFrame(tickParticles);
  }
  function tickParticles(){
    if (RM){ partsRunning = false; drawStaticName(); return; }
    if (!heroVisible || document.hidden){ partsRunning = false; return; }
    ctx.clearRect(0, 0, W, H);
    if (mouse.v) mouse.v *= 0.93;
    if (pmx < -1000 && mouse.x > -1000){ pmx = mouse.x; pmy = mouse.y; }
    var mvx = mouse.x - pmx, mvy = mouse.y - pmy;
    if (mouse.x < -1000){ mvx = 0; mvy = 0; }
    var spd = Math.min(40, Math.hypot(mvx, mvy));
    var T = performance.now() / 1000;
    var hp = (window.__gpuU && window.__gpuU.hero) || 0;
    var vtx = clamp((hp - 0.2) / 0.8, 0, 1);
    var hcx = W * 0.5, hcy = H * 0.42;
    var nowMs = performance.now();
    var subN = Math.min(8, Math.max(1, Math.round((nowMs - (tickParticles.last || nowMs)) / 16.7)));
    tickParticles.last = nowMs;
    /* Mouse segment + charge strength are frame constants; they were
       recomputed (incl. a performance.now()) for every particle. */
    var abx = mouse.x - pmx, aby = mouse.y - pmy;
    var abDen = abx * abx + aby * aby || 1;
    var chargeCl = charge ? Math.min(1, (nowMs - charge.t0) / 900) : 0;
    /* Ambient drift is a pure function of (T, phase) — compute it once
       per frame via angle-addition, not per particle per substep. */
    var s13 = Math.sin(T * 1.3), c13 = Math.cos(T * 1.3), s11 = Math.sin(T * 1.1), c11 = Math.cos(T * 1.1);
    for (var di = 0; di < parts.length; di++){
      var dp = parts[di];
      dp.dvx = (s13 * dp.pc + c13 * dp.ps) * 0.006;
      dp.dvy = (c11 * dp.qc - s11 * dp.qs) * 0.006;
    }
    for (var sub = 0; sub < subN; sub++){
    for (var i = 0; i < parts.length; i++){
      var p = parts[i];
      if (mouse.x > -1000){
        var tt = ((p.x - pmx) * abx + (p.y - pmy) * aby) / abDen;
        tt = Math.max(0, Math.min(1, tt));
        var cx = pmx + abx * tt, cy = pmy + aby * tt;
        var dx = p.x - cx, dy = p.y - cy, d2 = dx * dx + dy * dy, R = 170;
        if (d2 < R * R){
          var d = Math.sqrt(d2) || 1, wgt = 1 - d / R;
          var push = wgt * wgt * (2.6 + spd * 0.12);
          p.vx += dx / d * push; p.vy += dy / d * push;
          p.vx += mvx * wgt * 0.16; p.vy += mvy * wgt * 0.16;
          p.vx += (-dy / d) * wgt * spd * 0.045; p.vy += (dx / d) * wgt * spd * 0.045;
        }
      }
      if (charge){
        var cdx = charge.x - p.x, cdy = charge.y - p.y, cd2 = cdx * cdx + cdy * cdy;
        if (cd2 < 90000){ var cd = Math.sqrt(cd2) || 1;
          p.vx += cdx / cd * chargeCl * 0.35 + (Math.random() - 0.5) * chargeCl * 1.4;
          p.vy += cdy / cd * chargeCl * 0.35 + (Math.random() - 0.5) * chargeCl * 1.4; }
      }
      for (var b = 0; b < blasts.length; b++){
        var bl = blasts[b], brad = bl.age * 13, bdx = p.x - bl.x, bdy = p.y - bl.y, bd = Math.sqrt(bdx * bdx + bdy * bdy) || 1;
        var bw = 1 - Math.abs(bd - brad) / 52;
        if (bw > 0){ var bf = bw * bw * 1.5 * (1 - bl.age / 30) * (bl.power || 1); p.vx += bdx / bd * bf; p.vy += bdy / bd * bf; }
      }
      if (vtx > 0){
        var gx = p.x - hcx, gy = p.y - hcy, gd = Math.sqrt(gx * gx + gy * gy) || 1;
        var gf = vtx * Math.max(0, 1 - gd / (W * 0.62)) * 1.5;
        p.vx += (-gy / gd) * gf + (gx / gd) * gf * 0.35;
        p.vy += (gx / gd) * gf + (gy / gd) * gf * 0.35;
      }
      p.vx += p.dvx;
      p.vy += p.dvy;
      var hdx = p.hx - p.x, hdy = p.hy - p.y, hd = Math.sqrt(hdx * hdx + hdy * hdy);
      var kk = p.k * (1 + Math.min(2.0, hd / 120));
      p.vx += hdx * kk; p.vy += hdy * kk;
      var damp = hd > 120 ? 0.84 : 0.87;
      p.vx *= damp; p.vy *= damp;
      var pv2 = p.vx * p.vx + p.vy * p.vy;
      if (pv2 > 676){ var pv = Math.sqrt(pv2); p.vx *= 26 / pv; p.vy *= 26 / pv; }
      p.x += p.vx; p.y += p.vy;
    }
    }
    /* Draw once, after the physics substeps: drawing inside the substep
       loop repainted every particle up to 8x on a janky frame (and left
       intermediate-position smears), exactly when frames were scarce. */
    drawParts();
    if (charge){ var cl2 = Math.min(1, (performance.now() - charge.t0) / 900);
      ctx.beginPath(); ctx.arc(charge.x, charge.y, 24 + cl2 * 85, 0, 6.283);
      ctx.strokeStyle = 'rgba(0,200,255,' + (0.25 + cl2 * 0.55) + ')'; ctx.lineWidth = 1.5; ctx.stroke(); }
    for (var b2 = blasts.length - 1; b2 >= 0; b2--){ blasts[b2].age++; if (blasts[b2].age > 30) blasts.splice(b2, 1); }
    pmx = mouse.x; pmy = mouse.y;
    requestAnimationFrame(tickParticles);
  }
  Object.defineProperty(window, '__parts', { get: function(){ return parts; } });
  canvas.addEventListener('mousemove', function(e){ var r = canvas.getBoundingClientRect(); var nx = e.clientX - r.left, ny = e.clientY - r.top; if (mouse.x > -1000){ var md = Math.hypot(nx - mouse.x, ny - mouse.y); mouse.v = Math.min(30, (mouse.v || 0) * 0.5 + md * 0.5); } mouse.x = nx; mouse.y = ny; });
  canvas.addEventListener('mouseleave', function(){ mouse.x = -9999; mouse.y = -9999; });
  canvas.addEventListener('touchmove', function(e){ var r = canvas.getBoundingClientRect(), t = e.touches[0]; mouse.x = t.clientX - r.left; mouse.y = t.clientY - r.top; }, {passive:true});
  function fireBlast(bx, by, power){
    var R = 260 * (0.7 + power * 0.5);
    for (var i = 0; i < parts.length; i++){ var p = parts[i]; var dx = p.x - bx, dy = p.y - by, d2 = dx * dx + dy * dy;
      if (d2 < R * R){ var d = Math.sqrt(d2) || 1, f = (R - d) / R * 13 * power; p.vx += dx / d * f; p.vy += dy / d * f; } }
    blasts.push({ x: bx, y: by, age: 0, power: power });
    if (window.__pop) window.__pop(power);
  }
  canvas.addEventListener('pointerdown', function(e){ var r = canvas.getBoundingClientRect(); charge = { x: e.clientX - r.left, y: e.clientY - r.top, t0: performance.now() }; });
  canvas.addEventListener('pointerup', function(){ if (!charge) return; var held = performance.now() - charge.t0;
    fireBlast(charge.x, charge.y, Math.min(1.6, 0.55 + held / 900)); charge = null; });
  canvas.addEventListener('pointerleave', function(){ charge = null; });
  canvas.addEventListener('pointercancel', function(){ charge = null; });
  buildParticles(); if (RM) drawStaticName(); else startParticles();
  if (document.fonts && document.fonts.load){
    document.fonts.load('800 100px "Bricolage Grotesque"').then(function(){ buildParticles(); if (RM) drawStaticName(); }).catch(function(){});
  }
  var heroIO = new IntersectionObserver(function(es){
    es.forEach(function(en){ heroVisible = en.isIntersecting; if (heroVisible) startParticles(); });
  }, {threshold: 0.02});
  heroIO.observe($('#s-hero'));
  document.addEventListener('visibilitychange', function(){ if (!document.hidden && heroVisible) startParticles(); });
  var prt; window.addEventListener('resize', function(){ clearTimeout(prt); prt = setTimeout(function(){ buildParticles(); drawDitherField(); if (RM) drawStaticName(); }, 200); });

  var heroZoomEl = $('#heroZoom'), heroSub = $('#heroSub'), heroScene = $('#s-hero'), cue = $('.scrollcue'), heroLand = $('#heroLand');
  var zoomStart = null, arrivalZoom = 1, arrivalDone = false;
  /* Largest centre-origin scale that keeps the content column's left
     inset >= 16px. The column sits 24px from the edge below the
     1080px max, so uncapped zooms pushed left-aligned content flush
     to (or past) the edge in the ~640-1150px band: hero role/CTA at
     4.5px at 1024px wide, the Experience heading clipped off-screen
     for most of its zoom-out. Phones (short lever arm) and wide
     screens keep their full zoom. */
  function zoomCap(){
    var vw = window.innerWidth;
    var inset = Math.max(24, (vw - 1080) / 2 + 24);
    return 1 + Math.max(0, inset - 16) / Math.max(1, vw / 2 - inset);
  }
  function zoomTick(ts){
    /* Preference switched on mid-arrival: stop, don't keep zooming. */
    if (RM){ arrivalDone = true; if (window.scrollY === 0) heroZoomEl.style.transform = 'none'; return; }
    if (!zoomStart) zoomStart = ts;
    var t = clamp((ts - zoomStart) / 9000, 0, 1);
    arrivalZoom = Math.min(1 + 0.04 * (1 - Math.pow(1 - t, 3)), zoomCap());
    /* Apply it, don't just record it: onScroll is the only other writer
       of the hero transform and it doesn't run at rest, so the arrival
       zoom never rendered — then landed as a 4% jump on first scroll.
       Only while the hero is unscrolled; once scrolling, onScroll owns
       the transform (dive = arrivalZoom + hp * 2.3). */
    if (window.scrollY === 0) heroZoomEl.style.transform = 'scale(' + arrivalZoom + ')';
    if (t < 1) requestAnimationFrame(zoomTick); else arrivalDone = true;
  }
  /* Reduced motion: no arrival zoom, and no 9s rAF loop computing one. */
  if (RM) arrivalDone = true; else requestAnimationFrame(zoomTick);

  var aboutEl = $('#about'), focusCol = $('#focusCol');
  var flines = $$('.fline'), lineCenters = [], focusTy = 0;
  function measureLines(){
    var colTop = focusCol.offsetTop;
    lineCenters = flines.map(function(l){ return (l.offsetTop - colTop) + l.offsetHeight / 2; });
  }
  measureLines();
  var pubsEl = $('#pubs'), card1 = $('#card1'), card2 = $('#card2'), pubHead = $('#pubHead');
  var projEl = $('#proj'), hTrack = $('#hTrack');
  var closeEl = $('#close'), closeInner = $('#closeInner');
  var expEl = $('#exp'), expZoom = $('#expZoom');
  var dissolveEl = $('#dissolve1'), tlEl = $('#tl'), tlFillEl = $('#tlFill'), hProgFillEl = $('#hProgFill');
  /* Entering the static stack (rotate/resize from a pinned layout)
     must drop the scene styles the pinned layout wrote: CSS overrides
     the card/track transforms there, but not card1's brightness filter
     or the dissolve overlay, which stayed dimming/speckling the first
     card. Once per entry; desktop writes re-arm it. */
  var staticCleared = false;
  function clearStaticScenes(){
    if (staticCleared) return;
    staticCleared = true;
    card1.style.transform = ''; card1.style.filter = '';
    card2.style.transform = ''; card2.style.filter = '';
    if (dissolveEl) dissolveEl.style.opacity = '';
    pubHead.style.opacity = ''; pubHead.style.transform = '';
    hTrack.style.transform = '';
  }

  /* Scene geometry cached on resize/font-load: onScroll used to read
     offsetTop/offsetHeight/scrollHeight/scrollWidth plus several
     getBoundingClientRect()s on every scroll frame, forcing layout
     checks even for scenes far off-screen. Layout here only changes
     with viewport or font swap, so measure then and derive rects
     from scrollY. Transforms don't affect offsetTop, so the cached
     document tops stay valid while scenes animate. */
  var geo = {}, docH = 1, trackMax = 0, focusColTop = 0, expZoomTop = 0, tlInZoom = 0, tlH = 1;
  function docTop(el){ var t = 0; while (el){ t += el.offsetTop; el = el.offsetParent; } return t; }
  function measureGeo(){
    [['hero', heroScene], ['about', aboutEl], ['pubs', pubsEl], ['exp', expEl],
     ['proj', projEl], ['stats', $('#stats')], ['skills', $('#skills')], ['edu', $('#edu')], ['close', closeEl]
    ].forEach(function(pair){
      if (pair[1]) geo[pair[0]] = { top: docTop(pair[1]), h: pair[1].offsetHeight };
    });
    docH = document.documentElement.scrollHeight;
    trackMax = Math.max(0, hTrack.scrollWidth - window.innerWidth * 0.94);
    focusColTop = docTop(focusCol);
    expZoomTop = docTop(expZoom);
    tlInZoom = tlEl ? docTop(tlEl) - expZoomTop : 0;
    tlH = tlEl ? tlEl.offsetHeight : 1;
    measureLines();
    lastP = {};
  }
  function progress(key, vh){
    var g = geo[key];
    return g ? clamp((window.scrollY - g.top) / Math.max(1, g.h - vh), 0, 1) : 0;
  }
  /* Last applied progress per scene: a scene clamped at 0/1 while the
     reader is elsewhere needs no style writes at all. */
  var lastP = {};
  function changed(key, p){
    if (lastP[key] === p) return false;
    lastP[key] = p; return true;
  }

  var spyCur = undefined, progEl = null;
  function updateChrome(vh){
    var maxS = Math.max(1, docH - vh);
    if (!progEl) progEl = $('#scrollProg');
    if (progEl) progEl.style.transform = 'scaleX(' + clamp(window.scrollY / maxS, 0, 1) + ')';
    var cur = null, y = window.scrollY + vh * 0.45;
    /* stats/close have no nav link: including them clears the highlight
       there instead of leaving Projects/Education lit through sections
       the reader has already passed. */
    ['about', 'pubs', 'exp', 'proj', 'stats', 'skills', 'edu', 'close'].forEach(function(id){
      if (geo[id] && geo[id].top <= y) cur = id;
    });
    /* Only touch classes when the current section actually changes.
       Query fresh each change (rare): the mobile menu mounts/unmounts,
       so a cached list held detached menu links and the live menu
       never showed the active section. */
    if (cur !== spyCur){
      spyCur = cur;
      $$('header nav a, .m-menu a').forEach(function(a){
        a.classList.toggle('active', !!cur && a.getAttribute('href') === '#' + cur);
      });
    }
  }
  function onScroll(){
    var vh = window.innerHeight;
    updateChrome(vh);
    if (RM){
      if (!changed('rm', MOBILE ? 1 : 0)) return;
      /* reduced motion: every scene at its settled, legible end-state */
      heroZoomEl.style.transform = 'none'; heroZoomEl.style.filter = 'none'; heroZoomEl.style.opacity = 1;
      heroSub.style.opacity = 1; heroLand.style.opacity = 0;
      if (cue) cue.style.opacity = 0;
      focusCol.style.transform = 'none';
      flines.forEach(function(l){ l.style.opacity = 1; l.style.filter = 'none'; l.style.transform = 'none'; });
      if (!MOBILE){
        staticCleared = false;
        card1.style.transform = 'translate(calc(-50% - 4vw), calc(-50% - 3.5vh)) scale(0.93)';
        card1.style.filter = 'none';
        card2.style.transform = 'translate(-50%, -50%)';
        if (dissolveEl) dissolveEl.style.opacity = 0;
        pubHead.style.opacity = 1; pubHead.style.transform = 'none';
      } else clearStaticScenes();
      expZoom.style.transform = 'none'; expZoom.style.filter = 'none';
      if (!MOBILE) hTrack.style.transform = 'none';
      closeInner.style.transform = 'none'; closeInner.style.opacity = 1;
      if (window.__gpuU){ window.__gpuU.hero = 0; window.__gpuU.holo = 1; window.__gpuU.close = 1; }
      return;
    }
    /* 1 — HERO — dive IN: scale grows hard, sub fades early, blur capped at the end */
    var hp = progress('hero', vh);
    if (arrivalDone && !changed('hero', hp)) { /* settled: skip writes */ }
    else {
    lastP.hero = hp;
    var dive = arrivalZoom + hp * 2.3;
    heroZoomEl.style.transform = 'scale(' + dive + ')';
    heroZoomEl.style.filter = hp > 0.55 ? 'blur(' + Math.min(5, (hp - 0.55) * 20) + 'px)' : 'none';
    heroZoomEl.style.opacity = 1 - clamp((hp - 0.8) / 0.2, 0, 1) * 0.85;
    heroSub.style.opacity = 1 - clamp(hp / 0.28, 0, 1);
    var landT = clamp((hp - 0.6) / 0.28, 0, 1);
    heroLand.style.opacity = landT;
    if (window.__gpuU) window.__gpuU.hero = hp;
    heroLand.style.transform = 'scale(' + (1.14 - landT * 0.14) + ')';
    if (cue) cue.style.opacity = 1 - clamp(hp * 3, 0, 1);
    }
    /* 2 — ABOUT — focus scroll: gentle opacity falloff only, credentials always legible */
    var ap = progress('about', vh);
    /* The focus column counter-scrolls, so its transform depends on
       scrollY itself while the scene is anywhere near the viewport —
       only skip when the scene is fully out of range. */
    var aboutNear = geo.about && window.scrollY > geo.about.top - vh &&
      window.scrollY < geo.about.top + geo.about.h;
    if (aboutNear) lastP.about = ap;
    if (lineCenters.length && (aboutNear || changed('about', ap))){
      var travel = lineCenters[lineCenters.length - 1] - lineCenters[0];
      var colTopZero = focusColTop - window.scrollY;
      var want = vh / 2 - colTopZero - lineCenters[0] - ap * travel;
      focusTy = want;
      focusCol.style.transform = 'translateY(' + want + 'px)';
      flines.forEach(function(l, i){
        if (l.classList.contains('small')){ l.style.opacity = 1; l.style.filter = 'none'; l.style.transform = 'none'; return; }
        var center = colTopZero + focusTy + lineCenters[i];
        var d = clamp(Math.abs(center - vh / 2) / (vh * 0.52), 0, 1);
        l.style.opacity = 1 - d * 0.38;
        l.style.filter = 'none';
        l.style.transform = 'scale(' + (1 - d * 0.03) + ')';
      });
    }
    /* 3 — PUBLICATIONS — diagonal arrival + stack (desktop; mobile is a static list) */
    var pp = progress('pubs', vh);
    if (MOBILE) clearStaticScenes();
    if (!MOBILE && changed('pubs', pp)){
      staticCleared = false;
      var t = clamp((pp - 0.05) / 0.5, 0, 1);
      var e = 1 - Math.pow(1 - t, 2);
      card1.style.transform = 'translate(calc(-50% - ' + (e * 4) + 'vw), calc(-50% - ' + (e * 3.5) + 'vh)) scale(' + (1 - e * 0.07) + ')';
      card1.style.filter = 'brightness(' + (1 - e * 0.5) + ')';
      card2.style.transform = 'translate(calc(-50% + ' + ((1 - e) * 30) + 'vw), calc(-50% + ' + ((1 - e) * 34) + 'vh)) rotate(' + ((1 - e) * -5) + 'deg)';
      if (dissolveEl) dissolveEl.style.opacity = e * 0.5;
      if (window.__gpuU) window.__gpuU.holo = e;
      pubHead.style.transform = 'translateX(' + (-(1 - clamp(pp / 0.3, 0, 1)) * 12) + 'vw)';
      /* Fade completes by pp=0.1, where nav anchors land (scroll-margin
         in experimental.css) — at the old /0.15 the heading was still
         translucent on arrival. */
      pubHead.style.opacity = clamp((pp + 0.02) / 0.12, 0, 1) * (1 - clamp((pp - 0.55) / 0.2, 0, 1));
    }
    /* 4 — EXPERIENCE — gentle zoom OUT as the section passes */
    var expTop = geo.exp ? geo.exp.top - window.scrollY : vh;
    var ep = clamp((vh * 0.92 - expTop) / Math.max(1, (geo.exp ? geo.exp.h : 1) * 0.95), 0, 1);
    if (changed('exp', ep)){
      var expScale = Math.min(1.14 - ep * 0.14, zoomCap());
      expZoom.style.transform = 'scale(' + expScale + ')';
      expZoom.style.filter = 'none';
      if (tlEl && tlFillEl){
        /* Timeline rect derived from cached geometry + the zoom scale
           (transform-origin is the section top), no layout read. */
        var tlTop = expZoomTop - window.scrollY + tlInZoom * expScale;
        var fp = clamp((vh * 0.78 - tlTop) / Math.max(1, tlH * expScale), 0, 1);
        tlFillEl.style.transform = 'scaleY(' + fp + ')';
      }
    }
    /* 5 — PROJECTS — sideways (desktop; mobile swipes natively) */
    if (!MOBILE){
      var jp = progress('proj', vh);
      if (changed('proj', jp)){
        hTrack.style.transform = 'translateX(' + (-jp * trackMax) + 'px)';
        if (hProgFillEl) hProgFillEl.style.transform = 'scaleX(' + jp + ')';
      }
    }
    /* 9 — CLOSING — starts large, settles OUT to fit */
    var cp = progress('close', vh);
    if (changed('close', cp)){
      var cs = clamp(cp / 0.6, 0, 1);
      closeInner.style.transform = 'scale(' + (1.35 - cs * 0.35) + ')';
      closeInner.style.opacity = clamp(0.55 + cp * 0.9, 0, 1);
      if (window.__gpuU) window.__gpuU.close = cp;
    }
  }
  var ticking = false;
  window.addEventListener('scroll', function(){
    if (!ticking){ ticking = true; requestAnimationFrame(function(){ onScroll(); ticking = false; }); }
  }, {passive:true});
  /* lastP cleared: progress values can survive a resize unchanged
     while width-dependent writes (zoom caps, mobile gates) go stale. */
  window.addEventListener('resize', function(){ lastP = {}; measureGeo(); onScroll(); });
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(function(){ measureGeo(); onScroll(); }).catch(function(){});
  window.addEventListener('load', function(){ measureGeo(); onScroll(); });
  measureGeo();
  onScroll();

  /* Reduced motion was captured once at load (fx already re-checks
     live): toggling the OS setting mid-session left the particle
     name and every pinned scene animating. Follow the preference:
     on -> settled scenes + static name (the particle tick also
     self-stops on RM); off -> scenes recompute from scroll and the
     name resumes. Clearing lastP forces both transitions to write. */
  if (mqRM && mqRM.addEventListener) mqRM.addEventListener('change', function(e){
    RM = e.matches;
    lastP = {};
    if (RM) drawStaticName(); else startParticles();
    onScroll();
  });

  /* timeline items: alternating slide-in (skipped under reduced
     motion — items just light up in place) */
  var items = $$('.tl-item');
  if (!RM) items.forEach(function(it, i){
    it.style.transform = 'translateX(' + (i % 2 ? 30 : -30) + 'px)';
    it.style.transition = 'transform .65s cubic-bezier(.2,.7,.2,1)';
  });
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){
      if (e.isIntersecting){
        e.target.style.transform = 'translateX(0)';
        e.target.classList.add('lit'); io.unobserve(e.target);
      }
    });
  }, {threshold: 0.35});
  items.forEach(function(it){ io.observe(it); });

  /* counters */
  function countUp(el){
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var pre = el.getAttribute('data-prefix') || '', suf = el.getAttribute('data-suffix') || '';
    /* Reduced motion: the server HTML already carries the final
       value; don't rewind it to 0 and animate back up. */
    if (RM){ el.innerHTML = pre + target.toFixed(dec) + '<i>' + suf + '</i>'; return; }
    var t0 = null;
    function step(ts){
      if (!t0) t0 = ts;
      var t = clamp((ts - t0) / 1500, 0, 1);
      var v = target * (1 - Math.pow(1 - t, 3));
      el.innerHTML = pre + v.toFixed(dec) + '<i>' + suf + '</i>';
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var io2 = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting){ countUp(e.target); io2.unobserve(e.target); } });
  }, {threshold: 0.6});
  $$('[data-count]').forEach(function(el){ io2.observe(el); });

  /* stats grow + skills cascade */
  var io3 = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('in'); io3.unobserve(e.target); } });
  }, {threshold: 0.3});
  io3.observe($('#skillsGrid'));
  io3.observe($('#statsGrid'));

})();

export {};
