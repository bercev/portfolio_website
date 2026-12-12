/* Reel-17 effects: genie scroll on publication cards + cylinder carousel on projects. */

/* Reel 17 (Charles Liu, 10 effects that don't feel like AI slop):
   #5 genie scroll — publication cards pinch with scroll velocity, snap back at rest
   #9 cylinder carousel — project panels bend around a tilted cylinder while travelling */
(function () {
  var mqRM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  /* Same static-stack condition as the CSS/director: narrow or short
     (landscape phone) — pinch/bend belong to the pinned scenes only. */
  var mqMOB = window.matchMedia && window.matchMedia('(max-width: 640px), (max-height: 500px)');
  /* Live, not load-time: rotating a phone or resizing across 640px used
     to leave pinch/bend stuck on in the mobile stack (or never start
     after rotating to landscape), because this returned early / never
     re-checked. Gate the loop on the current state instead. */
  function gated() { return !!((mqRM && mqRM.matches) || (mqMOB && mqMOB.matches)); }
  var card1 = document.getElementById('card1'), card2 = document.getElementById('card2');
  var panels = Array.prototype.slice.call(document.querySelectorAll('.h-panel'));
  var projEl = document.getElementById('proj');
  [card1, card2].forEach(function (c) {
    if (c) c.style.transition = 'scale .5s cubic-bezier(.2,.9,.25,1.15)';
  });
  var lastY = null, vel = 0, pinch = 1;
  /* Project-section geometry cached on resize: reading its rect every
     frame forced a layout check 60x/s even at rest, far from Projects. */
  var projTop = 0, projH = 0;
  function measureProj() { if (projEl) { projTop = projEl.offsetTop; projH = projEl.offsetHeight; } }
  measureProj(); addEventListener('resize', measureProj);
  /* Pinch and panel bend are pure functions of scroll, so the loop
     runs only while scrolling or while the pinch settles back, then
     stops instead of waking 60x/s at rest. Scroll/resize restart it. */
  var running = false;
  function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  if (mqRM && mqRM.addEventListener) mqRM.addEventListener('change', kick);
  if (mqMOB && mqMOB.addEventListener) mqMOB.addEventListener('change', kick);
  function loop() {
    running = false;
    if (gated()) {
      /* Settled, flat panels for reduced-motion and mobile: clear any
         pinch/bend a wider viewport left behind, then stop. */
      pinch = 1; vel = 0; lastY = null;
      if (card1) card1.style.scale = '';
      if (card2) card2.style.scale = '';
      panels.forEach(function (p) { p.style.transform = ''; });
      return;
    }
    var y = window.scrollY;
    if (y === lastY && Math.abs(pinch - 1) <= 0.0004 && vel < 0.01) return;
    kick();
    var v = lastY === null ? 0 : y - lastY; lastY = y;
    vel += (Math.abs(v) - vel) * 0.35;
    var target = 1 - Math.min(0.03, vel * 0.0016);
    var next = pinch + (target - pinch) * (target < pinch ? 0.5 : 0.12);
    if (Math.abs(next - pinch) > 0.0004) {
      pinch = next;
      var s = '1 ' + pinch.toFixed(4);
      if (card1) card1.style.scale = s;
      if (card2) card2.style.scale = s;
    }
    /* cylinder bend: rotate each panel by its distance from viewport center */
    if (projEl) {
      if (projTop + projH > y - 200 && projTop < y + innerHeight + 200) {
        var vw = window.innerWidth;
        for (var i = 0; i < panels.length; i++) {
          var pr = panels[i].getBoundingClientRect();
          if (pr.width === 0) continue;
          var off = (pr.left + pr.width / 2 - vw / 2) / vw; /* -0.5..0.5 across screen */
          var ry = (-off * 10).toFixed(2);
          var t = 'rotateY(' + ry + 'deg)';
          if (panels[i].style.transform !== t) panels[i].style.transform = t;
        }
      }
    }
  }
  kick();
})();


export {};
