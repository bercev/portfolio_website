/* Liquid glass, Apple-faithful core (Kyant lens port): WebGPU engine + WebGL2 fallback, 7-band dispersion, motion-gated aberration. */

/* ===== Liquid glass, Apple-faithful core — WebGPU engine (scroll26) ===== */
window.__startWebGPUGlass = async function(){
  if(!navigator.gpu) return false;
  var adapter = await navigator.gpu.requestAdapter();
  if(!adapter) return false;
  var device = await adapter.requestDevice();
  var canvas = document.getElementById('glassGL');
  var ctx = canvas.getContext('webgpu');
  if(!ctx) return false;
  var format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device: device, format: format, alphaMode: 'premultiplied' });
  
  var SURFACES = [
    ['#glassLens',    { height: 34, amount: 44, ca: 1.25, gain: 1.3, tint: [0.03,0.06,0.10], ta: 0.10 }],
    ['header',        { height: 24, amount: 18, ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }],
    ['.btn-primary',  { height: 14, amount: 12, ca: 0.70, tint: [0.00,0.36,0.55], ta: 0.16 }],
    ['.btn',          { height: 14, amount: 12, ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }],
    ['.pub-card',     { height: 30, amount: 30, ca: 0.90, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.h-panel',      { height: 28, amount: 28, ca: 0.90, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.stat',         { height: 18, amount: 18, ca: 0.80, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.sk-col',       { height: 24, amount: 24, ca: 0.80, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.close-links a',{ height: 10, amount: 9,  ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }]
  ];
  function collectJobs(){
    var jobs = [];
    SURFACES.forEach(function(pair){
      document.querySelectorAll(pair[0]).forEach(function(el){
        if(jobs.some(function(j){ return j.el === el; })) return;
        var cs = getComputedStyle(el);
        jobs.push({ el: el, cfg: pair[1], rad: parseFloat(cs.borderTopLeftRadius) || 16 });
      });
    });
    return jobs;
  }
  function composite(cx, BG, S, W, H){
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalAlpha = 1; cx.filter = 'none';
    cx.fillStyle = '#080a10'; cx.fillRect(0, 0, W, H);
    for(var i = 0; i < BG.length; i++){
      var c = BG[i], r = c.getBoundingClientRect();
      if(r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || r.width < 2) continue;
      var cs = getComputedStyle(c);
      cx.globalAlpha = parseFloat(cs.opacity);
      cx.filter = (cs.filter && cs.filter !== 'none') ? cs.filter : 'none';
      try { cx.drawImage(c, r.left * S, r.top * S, r.width * S, r.height * S); } catch(err) {}
    }
    cx.globalAlpha = 1; cx.filter = 'none';
  }
  function makeMotion(light){
    var st = { m: 0, pt: 0, sy: window.scrollY, lx: light.x, ly: light.y };
    return function(){
      var now = performance.now();
      if(!st.pt){ st.pt = now; return 0; }
      var sv = Math.abs(window.scrollY - st.sy); st.sy = window.scrollY;
      var pv = Math.hypot(light.x - st.lx, light.y - st.ly); st.lx = light.x; st.ly = light.y;
      var target = Math.min(1.3, sv * 0.055 + pv * 0.010);
      st.m += (target - st.m) * 0.30;
      st.m *= 0.94;
      return st.m;
    };
  }

  var jobs = collectJobs();
  if(!jobs.length) return false;

  var WGSL = [
    'struct U {',
    '  rect: vec4f, shape: vec4f, res: vec2f, tint: vec3f, rad: f32,',
    '  height: f32, amount: f32, ca: f32, ta: f32, motion: f32, gain: f32,',
    '};',
    '@group(0) @binding(0) var<uniform> u: U;',
    '@group(0) @binding(1) var tex: texture_2d<f32>;',
    '@group(0) @binding(2) var samp: sampler;',
    '@vertex fn vs(@location(0) pos: vec2f) -> @builtin(position) vec4f {',
    '  let p = u.rect.xy + (pos * 0.5 + 0.5) * u.rect.zw;',
    '  return vec4f(p.x / u.res.x * 2.0 - 1.0, 1.0 - p.y / u.res.y * 2.0, 0.0, 1.0);',
    '}',
    'fn sdRB(p: vec2f, b: vec2f, r: f32) -> f32 {',
    '  let q = abs(p) - b + r;',
    '  return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;',
    '}',
    'fn gradRB(p: vec2f, b: vec2f, r: f32) -> vec2f {',
    '  let q = abs(p) - (b - vec2f(r));',
    '  var g: vec2f;',
    '  if (q.x > 0.0 && q.y > 0.0) { g = normalize(q); }',
    '  else if (q.x > q.y) { g = vec2f(1.0, 0.0); }',
    '  else { g = vec2f(0.0, 1.0); }',
    '  return g * sign(p);',
    '}',
    'fn circleMap(x: f32) -> f32 { return 1.0 - sqrt(max(1.0 - x * x, 0.0)); }',
    '@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {',
    '  let frag = fc.xy;',
    '  let c = u.shape.xy + u.shape.zw * 0.5;',
    '  let p = frag - c;',
    '  let b = u.shape.zw * 0.5;',
    '  let d = sdRB(p, b, u.rad);',
    '  let shR = 26.0;',
    '  let grad = gradRB(p, b, u.rad);',
    '  let t = clamp(-d / u.height, 0.0, 1.0);',
    '  let disp = circleMap(1.0 - t) * (-u.amount);',
    '  var base = frag + disp * grad;',
    '  base += -p * 0.015 * t;',
    '  let uv = base / u.res;',
    '  let r2 = clamp(length(p / max(b, vec2f(1.0))), 0.0, 1.0);',
    '  let caI = u.ca * (0.30 + 0.70 * r2 * r2) * (0.22 + u.motion);',
    '  let dcu = disp * grad * caI / u.res;',
    '  var col = vec3f(0.0);',
    '  col.r += textureSample(tex, samp, uv + dcu).r / 3.5;',
    '  var s = textureSample(tex, samp, uv + dcu * 0.6667); col.r += s.r / 3.5; col.g += s.g * 0.5 / 3.5;',
    '  s = textureSample(tex, samp, uv + dcu * 0.3333); col.r += s.r / 3.5; col.g += s.g / 3.5;',
    '  s = textureSample(tex, samp, uv); col.g += s.g / 3.5;',
    '  s = textureSample(tex, samp, uv - dcu * 0.3333); col.g += s.g / 3.5; col.b += s.b / 3.5;',
    '  s = textureSample(tex, samp, uv - dcu * 0.6667); col.b += s.b * 1.5 / 3.5;',
    '  s = textureSample(tex, samp, uv - dcu); col.r += s.r * 0.5 / 3.5; col.b += s.b / 3.5;',
    '  let lum = dot(col, vec3f(0.299, 0.587, 0.114));',
    '  col = mix(vec3f(lum), col, 1.5);',
    '  col = mix(col, u.tint, u.ta);',
    '  col *= u.gain;',
    '  let ish = pow(clamp(1.0 - (-d) / 9.0, 0.0, 1.0), 2.0) * (0.25 + 0.75 * max(-grad.y, 0.0));',
    '  col *= 1.0 - ish * 0.15;',
    '  let hl = 0.25 + 0.75 * max(dot(grad, normalize(vec2f(-0.7071, -0.7071))), 0.0);',
    '  let hw = exp(-pow((-d - 0.4) / 0.7, 2.0));',
    '  col += hw * hl * 0.30 * vec3f(0.95, 0.98, 1.0);',
    '  if (d > shR) { return vec4f(0.0); }',
    '  if (d > 0.0) { let sh = 1.0 - d / shR; return vec4f(0.0, 0.0, 0.0, 0.36 * sh * sh); }',
    '  return vec4f(col, 0.97);',
    '}'
  ].join('\n');
  var module = device.createShaderModule({ code: WGSL });
  var info = await module.getCompilationInfo();
  var errs = info.messages.filter(function(m){ return m.type === 'error'; });
  if(errs.length){ window.__wgslErrors = errs.map(function(m){ return m.message; }); return false; }

  var STRIDE = 256;
  var ubuf = device.createBuffer({ size: STRIDE * jobs.length, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  var sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  var tex = null;
  function makeTex(w, h){
    return device.createTexture({ size: [w, h], format: 'rgba8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
  }
  var bindGroups = [];
  function makeBindGroups(){
    bindGroups = jobs.map(function(job, j){
      return device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: ubuf, offset: j * STRIDE, size: 96 } },
          { binding: 1, resource: tex.createView() },
          { binding: 2, resource: sampler }
        ]
      });
    });
  }
  var vbuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(vbuf, 0, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]));
  var pipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: module, entryPoint: 'vs', buffers: [{ arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }] }] },
    fragment: { module: module, entryPoint: 'fs', targets: [{ format: format, blend: {
      color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
      alpha: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' }
    } }] },
    primitive: { topology: 'triangle-strip' }
  });

  var comp = document.createElement('canvas');
  var cx = comp.getContext('2d');
  var BG = ['gpuFlow', 'gpuStrand', 'ditherField', 'stage'].map(function(id){ return document.getElementById(id); }).filter(Boolean);
  var S = 0.8, W = 0, H = 0;
  function resize(){
    W = Math.round(innerWidth * S); H = Math.round(innerHeight * S);
    canvas.width = W; canvas.height = H; comp.width = W; comp.height = H;
    if(tex) tex.destroy();
    tex = makeTex(W, H);
    makeBindGroups();
  }
  resize();
  addEventListener('resize', resize);
  var light = { x: innerWidth / 2, y: 120 };
  addEventListener('pointermove', function(e){ light.x = e.clientX; light.y = e.clientY; }, { passive: true });
  var motion = makeMotion(light);

  var SHADOW = 26;
  var udata = new Float32Array(24);
  function frame(){
    requestAnimationFrame(frame);
    var mv = motion();
    composite(cx, BG, S, W, H);
    device.queue.copyExternalImageToTexture({ source: comp }, { texture: tex }, [W, H]);
    var visible = [];
    for(var j = 0; j < jobs.length; j++){
      var job = jobs[j], el = job.el;
      var r = el.getBoundingClientRect();
      if(r.bottom < -30 || r.top > innerHeight + 30 || r.width < 8 || r.height < 8) continue;
      var ecs = getComputedStyle(el);
      if(parseFloat(ecs.opacity) < 0.05 || ecs.visibility === 'hidden') continue;
      visible.push({ idx: j, job: job, r: r });
    }
    for(var k = 0; k < visible.length; k++){
      var v = visible[k], cfg = v.job.cfg, rr = v.r;
      var sx = rr.left * S, sy = rr.top * S, sw = rr.width * S, shgt = rr.height * S;
      udata[0] = sx - SHADOW; udata[1] = sy - SHADOW; udata[2] = sw + SHADOW * 2; udata[3] = shgt + SHADOW * 2;
      udata[4] = sx; udata[5] = sy; udata[6] = sw; udata[7] = shgt;
      udata[8] = W; udata[9] = H;
      udata[10] = 0; udata[11] = 0;
      udata[12] = cfg.tint[0]; udata[13] = cfg.tint[1]; udata[14] = cfg.tint[2];
      udata[15] = Math.min(v.job.rad * S, shgt / 2);
      udata[16] = cfg.height * S; udata[17] = cfg.amount * S; udata[18] = cfg.ca; udata[19] = cfg.ta; udata[20] = mv; udata[21] = cfg.gain || 1.0;
      device.queue.writeBuffer(ubuf, v.idx * STRIDE, udata);
    }
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({
      colorAttachments: [{ view: ctx.getCurrentTexture().createView(),
        clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' }]
    });
    pass.setPipeline(pipeline);
    pass.setVertexBuffer(0, vbuf);
    for(var m = 0; m < visible.length; m++){
      pass.setBindGroup(0, bindGroups[visible[m].idx]);
      pass.draw(4);
    }
    pass.end();
    device.queue.submit([encoder.finish()]);
  }
  requestAnimationFrame(frame);
  document.documentElement.classList.add('gl-on');
  window.__glassGPU = jobs;
  return true;
};


/* ===== Liquid glass, Apple-faithful core — WebGL2 fallback (scroll26) ===== */
window.__startWebGLGlass = function(){
  var canvas = document.getElementById('glassGL');
  var gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false });
  if(!gl){ return; }
  
  var SURFACES = [
    ['#glassLens',    { height: 34, amount: 44, ca: 1.25, gain: 1.3, tint: [0.03,0.06,0.10], ta: 0.10 }],
    ['header',        { height: 24, amount: 18, ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }],
    ['.btn-primary',  { height: 14, amount: 12, ca: 0.70, tint: [0.00,0.36,0.55], ta: 0.16 }],
    ['.btn',          { height: 14, amount: 12, ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }],
    ['.pub-card',     { height: 30, amount: 30, ca: 0.90, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.h-panel',      { height: 28, amount: 28, ca: 0.90, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.stat',         { height: 18, amount: 18, ca: 0.80, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.sk-col',       { height: 24, amount: 24, ca: 0.80, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.close-links a',{ height: 10, amount: 9,  ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }]
  ];
  function collectJobs(){
    var jobs = [];
    SURFACES.forEach(function(pair){
      document.querySelectorAll(pair[0]).forEach(function(el){
        if(jobs.some(function(j){ return j.el === el; })) return;
        var cs = getComputedStyle(el);
        jobs.push({ el: el, cfg: pair[1], rad: parseFloat(cs.borderTopLeftRadius) || 16 });
      });
    });
    return jobs;
  }
  function composite(cx, BG, S, W, H){
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalAlpha = 1; cx.filter = 'none';
    cx.fillStyle = '#080a10'; cx.fillRect(0, 0, W, H);
    for(var i = 0; i < BG.length; i++){
      var c = BG[i], r = c.getBoundingClientRect();
      if(r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || r.width < 2) continue;
      var cs = getComputedStyle(c);
      cx.globalAlpha = parseFloat(cs.opacity);
      cx.filter = (cs.filter && cs.filter !== 'none') ? cs.filter : 'none';
      try { cx.drawImage(c, r.left * S, r.top * S, r.width * S, r.height * S); } catch(err) {}
    }
    cx.globalAlpha = 1; cx.filter = 'none';
  }
  function makeMotion(light){
    var st = { m: 0, pt: 0, sy: window.scrollY, lx: light.x, ly: light.y };
    return function(){
      var now = performance.now();
      if(!st.pt){ st.pt = now; return 0; }
      var sv = Math.abs(window.scrollY - st.sy); st.sy = window.scrollY;
      var pv = Math.hypot(light.x - st.lx, light.y - st.ly); st.lx = light.x; st.ly = light.y;
      var target = Math.min(1.3, sv * 0.055 + pv * 0.010);
      st.m += (target - st.m) * 0.30;
      st.m *= 0.94;
      return st.m;
    };
  }

  var jobs = collectJobs();
  if(!jobs.length) return;

  var VS = '#version 300 es\n' +
    'layout(location=0) in vec2 a_pos;\n' +
    'uniform vec4 u_rect; uniform vec2 u_res;\n' +
    'void main(){ vec2 p = u_rect.xy + (a_pos * 0.5 + 0.5) * u_rect.zw;\n' +
    '  gl_Position = vec4(p / u_res * 2.0 - 1.0, 0.0, 1.0); }';
  var FS = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform sampler2D u_tex; uniform vec2 u_res;\n' +
    'uniform vec4 u_rect; uniform vec4 u_shape; uniform float u_rad;\n' +
    'uniform float u_height; uniform float u_amount; uniform float u_ca;\n' +
    'uniform vec3 u_tint; uniform float u_ta; uniform float u_motion; uniform float u_gain;\n' +
    'out vec4 o;\n' +
    'float sdRB(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r;\n' +
    '  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }\n' +
    'vec2 gradRB(vec2 p, vec2 b, float r){\n' +
    '  vec2 q = abs(p) - (b - vec2(r)); vec2 g;\n' +
    '  if(q.x > 0.0 && q.y > 0.0) g = normalize(q);\n' +
    '  else if(q.x > q.y) g = vec2(1.0, 0.0);\n' +
    '  else g = vec2(0.0, 1.0);\n' +
    '  return g * sign(p); }\n' +
    'float circleMap(float x){ return 1.0 - sqrt(max(1.0 - x * x, 0.0)); }\n' +
    'void main(){\n' +
    '  vec2 frag = gl_FragCoord.xy;\n' +
    '  vec2 c = u_shape.xy + u_shape.zw * 0.5;\n' +
    '  vec2 p = frag - c; vec2 b = u_shape.zw * 0.5;\n' +
    '  float d = sdRB(p, b, u_rad);\n' +
    '  float shR = 26.0;\n' +
    '  if(d > shR) discard;\n' +
    '  if(d > 0.0){ float s = 1.0 - d / shR; o = vec4(0.0, 0.0, 0.0, 0.36 * s * s); return; }\n' +
    '  vec2 grad = gradRB(p, b, u_rad);\n' +
    '  float t = clamp(-d / u_height, 0.0, 1.0);\n' +
    '  float disp = circleMap(1.0 - t) * (-u_amount);\n' +
    '  vec2 base = frag + disp * grad;\n' +
    '  base += -p * 0.015 * t;\n' +
    '  vec2 uv = base / u_res;\n' +
    '  float r2 = clamp(length(p / max(b, vec2(1.0))), 0.0, 1.0);\n' +
    '  float caI = u_ca * (0.30 + 0.70 * r2 * r2) * (0.22 + u_motion);\n' +
    '  vec2 dcu = disp * grad * caI / u_res;\n' +
    '  vec3 col = vec3(0.0); vec3 s;\n' +
    '  col.r += texture(u_tex, uv + dcu).r / 3.5;\n' +
    '  s = texture(u_tex, uv + dcu * 0.6667).rgb; col.r += s.r / 3.5; col.g += s.g * 0.5 / 3.5;\n' +
    '  s = texture(u_tex, uv + dcu * 0.3333).rgb; col.r += s.r / 3.5; col.g += s.g / 3.5;\n' +
    '  s = texture(u_tex, uv).rgb; col.g += s.g / 3.5;\n' +
    '  s = texture(u_tex, uv - dcu * 0.3333).rgb; col.g += s.g / 3.5; col.b += s.b / 3.5;\n' +
    '  s = texture(u_tex, uv - dcu * 0.6667).rgb; col.b += s.b * 1.5 / 3.5;\n' +
    '  s = texture(u_tex, uv - dcu).rgb; col.r += s.r * 0.5 / 3.5; col.b += s.b / 3.5;\n' +
    '  float lum = dot(col, vec3(0.299, 0.587, 0.114));\n' +
    '  col = mix(vec3(lum), col, 1.5);\n' +
    '  col = mix(col, u_tint, u_ta);\n' +
    '  col *= u_gain;\n' +
    '  float ish = pow(clamp(1.0 - (-d) / 9.0, 0.0, 1.0), 2.0) * (0.25 + 0.75 * max(grad.y, 0.0));\n' +
    '  col *= 1.0 - ish * 0.15;\n' +
    '  float hl = 0.25 + 0.75 * max(dot(grad, normalize(vec2(-0.7071, 0.7071))), 0.0);\n' +
    '  float hw = exp(-pow((-d - 0.4) / 0.7, 2.0));\n' +
    '  col += hw * hl * 0.30 * vec3(0.95, 0.98, 1.0);\n' +
    '  o = vec4(col, 0.97);\n' +
    '}';
  function sh(type, src){ var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog, gl.LINK_STATUS)){ return; }
  gl.useProgram(prog);
  var quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  var U = {};
  ['u_tex','u_res','u_rect','u_shape','u_rad','u_height','u_amount','u_ca','u_tint','u_ta','u_motion','u_gain'].forEach(function(name){ U[name] = gl.getUniformLocation(prog, name); });

  var tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  var comp = document.createElement('canvas');
  var cx = comp.getContext('2d');
  var BG = ['gpuFlow', 'gpuStrand', 'ditherField', 'stage'].map(function(id){ return document.getElementById(id); }).filter(Boolean);
  var S = 0.8, W = 0, H = 0;
  function resize(){
    W = Math.round(innerWidth * S); H = Math.round(innerHeight * S);
    canvas.width = W; canvas.height = H; comp.width = W; comp.height = H;
    gl.viewport(0, 0, W, H);
  }
  resize();
  addEventListener('resize', resize);
  var light = { x: innerWidth / 2, y: 120 };
  addEventListener('pointermove', function(e){ light.x = e.clientX; light.y = e.clientY; }, { passive: true });
  var motion = makeMotion(light);

  var SHADOW = 26;
  function frame(){
    requestAnimationFrame(frame);
    var mv = motion();
    composite(cx, BG, S, W, H);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, comp);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(U.u_tex, 0);
    gl.uniform2f(U.u_res, W, H);
    gl.uniform1f(U.u_motion, mv);
    for(var j = 0; j < jobs.length; j++){
      var job = jobs[j], el = job.el, cfg = job.cfg;
      var r = el.getBoundingClientRect();
      if(r.bottom < -30 || r.top > innerHeight + 30 || r.width < 8 || r.height < 8) continue;
      var ecs = getComputedStyle(el);
      if(parseFloat(ecs.opacity) < 0.05 || ecs.visibility === 'hidden') continue;
      var sx = r.left * S, syGL = H - (r.top * S + r.height * S);
      var sw = r.width * S, shgt = r.height * S;
      gl.uniform4f(U.u_shape, sx, syGL, sw, shgt);
      gl.uniform4f(U.u_rect, sx - SHADOW, syGL - SHADOW, sw + SHADOW * 2, shgt + SHADOW * 2);
      gl.uniform1f(U.u_rad, Math.min(job.rad * S, shgt / 2));
      gl.uniform1f(U.u_height, cfg.height * S);
      gl.uniform1f(U.u_amount, cfg.amount * S);
      gl.uniform1f(U.u_ca, cfg.ca);
      gl.uniform3f(U.u_tint, cfg.tint[0], cfg.tint[1], cfg.tint[2]);
      gl.uniform1f(U.u_ta, cfg.ta);
      gl.uniform1f(U.u_gain, cfg.gain || 1.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  requestAnimationFrame(frame);
  document.documentElement.classList.add('gl-on');
  window.__glassGL = jobs;
};


export {};
