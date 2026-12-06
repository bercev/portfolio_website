/* The hero glass lens: spring-follow, drag, idle drift home. */

/* ===== The hero lens: spring-follow + drag (scroll26) ===== */
(function(){
  var el = document.getElementById('glassLens');
  var hero = document.getElementById('s-hero');
  if(!el || !hero) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var pos = null, vel = { x: 0, y: 0 }, target = null, dragging = false, dragOff = { x: 0, y: 0 };
  var ptr = { x: -9999, y: -9999 }, lastAct = 0;
  var op = el.offsetParent || hero;
  function opBox(){ return op.getBoundingClientRect(); }
  function scaleF(){ var r = opBox(); return op.offsetWidth ? (r.width / op.offsetWidth) : 1; }
  function homePos(){
    var sr = document.getElementById('stage').getBoundingClientRect();
    var r = opBox(), sc = scaleF();
    if (COARSE){
      /* touch: park the lens in the empty band above the name, clear of every letterform */
      return { x: (sr.left + sr.width * 0.5 - el.offsetWidth / 2 - r.left) / sc, y: (sr.top - el.offsetHeight - 22 - r.top) / sc };
    }
    return { x: (sr.left + sr.width * 0.52 - r.left) / sc, y: (sr.top + sr.height * 0.30 - r.top) / sc };
  }
  function clampPos(p){
    var r = opBox(), sc = scaleF(), w = el.offsetWidth, h = el.offsetHeight;
    p.x = Math.max(-30, Math.min(r.width / sc - w + 30, p.x));
    p.y = Math.max(-14, Math.min(r.height / sc - h + 14, p.y));
    return p;
  }
  function place(){ el.style.transform = 'translate(' + pos.x.toFixed(1) + 'px,' + pos.y.toFixed(1) + 'px)'; }
  function init(){ pos = homePos(); place(); }
  init();
  addEventListener('resize', function(){ if(pos) clampPos(pos); });
  addEventListener('pointermove', function(e){
    if (COARSE) return;
    ptr.x = e.clientX; ptr.y = e.clientY;
    if(dragging) return;
    var hr = hero.getBoundingClientRect();
    if(e.clientX >= hr.left && e.clientX <= hr.right && e.clientY >= hr.top && e.clientY <= hr.bottom){
      var r = opBox(), sc = scaleF();
      target = clampPos({ x: (e.clientX - r.left) / sc - el.offsetWidth / 2, y: (e.clientY - r.top) / sc - el.offsetHeight / 2 });
      lastAct = performance.now();
    }
  }, { passive: true });
  el.addEventListener('pointerdown', function(e){
    if (COARSE) return;
    dragging = true; lastAct = performance.now();
    var r = opBox(), sc = scaleF();
    dragOff.x = (e.clientX - r.left) / sc - pos.x; dragOff.y = (e.clientY - r.top) / sc - pos.y;
    try { el.setPointerCapture(e.pointerId); } catch(err) {}
    e.preventDefault();
  });
  el.addEventListener('pointermove', function(e){
    if(!dragging) return;
    var r = opBox(), sc = scaleF();
    target = clampPos({ x: (e.clientX - r.left) / sc - dragOff.x, y: (e.clientY - r.top) / sc - dragOff.y });
    lastAct = performance.now();
  });
  function endDrag(){ dragging = false; lastAct = performance.now(); }
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);
  if(!reduce){
    (function loop(){
      requestAnimationFrame(loop);
      if(!pos) return;
      if(!dragging && performance.now() - lastAct > 2600) target = homePos();
      if(!target) target = homePos();
      var k = dragging ? 0.075 : 0.016, damp = dragging ? 0.68 : 0.815;
      vel.x = (vel.x + (target.x - pos.x) * k) * damp;
      vel.y = (vel.y + (target.y - pos.y) * k) * damp;
      pos.x += vel.x; pos.y += vel.y;
      place();
    })();
  }
  window.__lens = el;
})();

export {};
