/* Liquid glass fallback tier (SVG feDisplacementMap) — used only when both GPU glass engines are unavailable. */

/* ===== Reel 20: liquid-glass refraction engine =====
   For each glass surface, generate a displacement map from a rounded-rect
   SDF at the element's own aspect ratio, wire it into a dedicated SVG
   feDisplacementMap filter, and point the element's backdrop-filter at it.
   The backdrop (particle name, strand, fluid) is sampled live, so the rim
   bends whatever is behind the surface, every frame. Center displacement
   is zero: text stays perfectly sharp. */
(function(){
  var SURFACES = [
    ['header', 95], ['.btn', 60], ['.pub-card', 190], ['.h-panel', 170],
    ['.stat', 110], ['.sk-col', 130], ['.close-links a', 50]
  ];
  var defs = document.getElementById('glassDefs');
  if(!defs) return;
  var NS = 'http://www.w3.org/2000/svg';
  function makeMap(w, h){
    var s = Math.min(1, 512/Math.max(w,h));
    var W = Math.max(8, Math.round(w*s)), H = Math.max(8, Math.round(h*s));
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var cx = cv.getContext('2d'); var img = cx.createImageData(W,H); var d = img.data;
    var a = W/2, b = H/2, rad = Math.min(W,H)*0.18, band = Math.min(W,H)*0.60;
    for(var y=0;y<H;y++){ for(var x=0;x<W;x++){
      var px = x-a+0.5, py = y-b+0.5;
      var qx = Math.abs(px)-(a-rad), qy = Math.abs(py)-(b-rad);
      var ax = Math.max(qx,0), ay = Math.max(qy,0);
      var sdf = Math.sqrt(ax*ax+ay*ay) + Math.min(Math.max(qx,qy),0);
      var depth = Math.min(1, Math.max(0,-sdf)/band);
      var fall = 0.22 + 0.78*Math.pow(1-depth, 1.35);
      var gx = px/(a*a), gy = py/(b*b); var gl = Math.sqrt(gx*gx+gy*gy)||1;
      var i = (y*W+x)*4;
      d[i]   = 128 + (gx/gl)*fall*126;
      d[i+1] = 128 + (gy/gl)*fall*126;
      d[i+2] = 128; d[i+3] = 255;
    }}
    cx.putImageData(img,0,0);
    return { url: cv.toDataURL(), w: W, h: H };
  }
  var jobs = [];
  SURFACES.forEach(function(pair){
    document.querySelectorAll(pair[0]).forEach(function(el){ jobs.push({el: el, scale: pair[1]}); });
  });
  var uid = 0;
  function apply(job){
    var el = job.el, r = el.getBoundingClientRect();
    var w = Math.round(r.width), h = Math.round(r.height);
    if(w < 8 || h < 8) return;
    if(job.w === w && job.h === h && job.filter) return;
    job.w = w; job.h = h;
    var m = makeMap(w, h);
    if(!job.filter){
      var f = document.createElementNS(NS,'filter');
      f.setAttribute('color-interpolation-filters','sRGB');
      f.setAttribute('x','-5%'); f.setAttribute('y','-5%');
      f.setAttribute('width','110%'); f.setAttribute('height','110%');
      var fe = document.createElementNS(NS,'feImage');
      fe.setAttribute('preserveAspectRatio','none');
      fe.setAttribute('result','map');
      var dm = document.createElementNS(NS,'feDisplacementMap');
      dm.setAttribute('in','SourceGraphic'); dm.setAttribute('in2','map');
      dm.setAttribute('xChannelSelector','R'); dm.setAttribute('yChannelSelector','G');
      f.appendChild(fe); f.appendChild(dm);
      defs.appendChild(f);
      job.filter = f; job.fe = fe; job.dm = dm;
      f.id = 'gf' + (uid++);
      el.classList.add('glass-real');
    }
    job.fe.setAttribute('href', m.url);
    job.fe.setAttribute('width', w); job.fe.setAttribute('height', h);
    job.dm.setAttribute('scale', job.scale);
    el.style.backdropFilter = 'url(#' + job.filter.id + ') blur(0.7px) saturate(1.45) brightness(1.05)';
    el.style.webkitBackdropFilter = 'url(#' + job.filter.id + ') blur(0.7px) saturate(1.45) brightness(1.05)';
  }
  function applyAll(){ jobs.forEach(apply); }
  if(document.readyState === 'complete') applyAll();
  else window.addEventListener('load', applyAll);
  var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(applyAll, 220); });
  /* pointer-tracked specular sheen */
  var SEL = 'header, .btn, .pub-card, .h-panel, .stat, .sk-col, .close-links a, .tag';
  document.addEventListener('pointermove', function(e){
    var g = e.target.closest ? e.target.closest(SEL) : null;
    if(!g) return;
    var r = g.getBoundingClientRect();
    g.style.setProperty('--mx', ((e.clientX-r.left)/r.width*100).toFixed(1)+'%');
    g.style.setProperty('--my', ((e.clientY-r.top)/r.height*100).toFixed(1)+'%');
  }, {passive:true});
  window.__glass = jobs;
})();

export {};
