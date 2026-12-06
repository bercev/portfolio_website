/* Reel-17 effects: genie scroll on publication cards + cylinder carousel on projects. */

/* Reel 17 (Charles Liu, 10 effects that don't feel like AI slop):
   #5 genie scroll — publication cards pinch with scroll velocity, snap back at rest
   #9 cylinder carousel — project panels bend around a tilted cylinder while travelling */
(function () {
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var MOB = !!(window.matchMedia && window.matchMedia('(max-width: 640px)').matches);
  if (RM || MOB) return; /* settled, flat panels for reduced-motion and mobile */
  var card1 = document.getElementById('card1'), card2 = document.getElementById('card2');
  var panels = Array.prototype.slice.call(document.querySelectorAll('.h-panel'));
  var projEl = document.getElementById('proj');
  [card1, card2].forEach(function (c) {
    if (c) c.style.transition = 'scale .5s cubic-bezier(.2,.9,.25,1.15)';
  });
  var lastY = window.scrollY, vel = 0, pinch = 1;
  function loop() {
    requestAnimationFrame(loop);
    var y = window.scrollY, v = y - lastY; lastY = y;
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
      var r = projEl.getBoundingClientRect();
      if (r.bottom > -200 && r.top < innerHeight + 200) {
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
  requestAnimationFrame(loop);
})();


export {};
