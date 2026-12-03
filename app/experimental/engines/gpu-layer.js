/* Scroll-progress hub (defines window.__gpuU) + legacy vgpu shader layer; hole/lava/tunnel sub-engines are canvas-guarded no-ops since scroll13/16 (their canvases no longer exist). */

/* ============ vgpu-style shader layer (WebGPU-first, WebGL fallback) ============
   Effects modeled on the vgpu examples gallery: Black Hole (hero), Lava (close),
   Holographic Card (publications). Same WGSL runs through raw WebGPU here;
   the production build uses the vgpu package (vercel-labs, MIT). */
(function(){
  var U = { hero: 0, close: 0, tunnel: 0, proj: 0 };
  window.__gpuU = U;
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var NOISE_WGSL = [
    'fn hash(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }',
    'fn noise(p: vec2f) -> f32 { let i = floor(p); let f = fract(p); let s = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2f(1, 0)), s.x), mix(hash(i + vec2f(0, 1)), hash(i + vec2f(1, 1)), s.x), s.y); }',
    'fn fbm(p: vec2f) -> f32 { var v = 0.0; var a = 0.5; var q = p;',
    '  for (var i = 0; i < 5; i++) { v += a * noise(q); q *= 2.03; a *= 0.55; } return v; }'
  ].join('\n');
  var HEAD_WGSL = 'struct U { time: f32, prog: f32, res: vec2f, center: vec2f };\n@group(0) @binding(0) var<uniform> u: U;\n' + NOISE_WGSL + '\n@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { var p = array<vec2f, 3>(vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 3)); return vec4f(p[i], 0, 1); }\n';

  var WGSL_HOLE = HEAD_WGSL + [
    '@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {',
    '  var uv = (fc.xy * 2.0 - u.res) / u.res.y;',
    '  let c = (u.center * 2.0 - u.res) / u.res.y;',
    '  uv -= c; uv *= 2.05 * (1.0 - 0.45 * u.prog);',
    '  let r = length(uv); let ang = atan2(uv.y, uv.x);',
    '  let swirl = 0.5 / (r + 0.22) + u.prog * 1.6;',
    '  let a = ang + swirl + u.time * 0.05;',
    '  let sp = vec2f(cos(a), sin(a)) * r;',
    '  let streak = fbm(vec2f(cos(a), sin(a)) * 2.5 + vec2f(r * 6.0 - u.time * 0.3));',
    '  let turb = fbm(sp * 3.0 + vec2f(u.time * 0.06, -u.time * 0.04));',
    '  let band = exp(-abs(r - 0.46) * 5.5);',
    '  var disk = band * (0.25 + 0.75 * streak) * (0.5 + 0.6 * turb);',
    '  disk *= smoothstep(0.10, 0.30, r);',
    '  let dop = 1.0 + 0.55 * cos(a - 1.1) * smoothstep(0.15, 0.45, r) * (1.0 - smoothstep(0.5, 0.85, r));',
    '  disk *= dop;',
    '  let ring = exp(-abs(r - 0.185) * 42.0) * 0.8;',
    '  let glow = 0.05 / (r + 0.06);',
    '  var col = vec3f(0.0);',
    '  col += vec3f(0.05, 0.35, 0.65) * disk * 0.45;',
    '  col += vec3f(0.22, 0.72, 0.98) * disk * disk * 0.8;',
    '  col += vec3f(0.95, 0.99, 1.0) * ring * (0.5 + 0.5 * streak);',
    '  col += vec3f(0.10, 0.45, 0.80) * glow * band * 0.5;',
    '  col *= smoothstep(0.115, 0.165, r);',
    '  let cell = vec2f(a * 6.366, r * 30.0 - u.prog * 26.0 - u.time * 0.25);',
    '  let star = step(0.992, hash(floor(cell))) * (0.35 + 0.65 * u.prog) * smoothstep(0.95, 0.35, r) * smoothstep(0.06, 0.2, r);',
    '  col += vec3f(0.8, 0.9, 1.0) * star * 0.85;',
    '  col += vec3f(0.031, 0.039, 0.063);',
    '  return vec4f(col, 1.0); }'
  ].join('\n');

  var WGSL_LAVA = HEAD_WGSL + [
    '@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {',
    '  let uv = fc.xy / u.res;',
    '  var p = uv * vec2f(3.0, 2.0);',
    '  let t = u.time * 0.05;',
    '  p.y -= t * (0.6 + u.prog * 0.8);',
    '  let q = fbm(p + vec2f(0.0, t * 0.7));',
    '  let r2 = fbm(p + q * 1.7 + vec2f(1.7, 9.2) + vec2f(0.0, t));',
    '  var col = mix(vec3f(0.016, 0.023, 0.043), vec3f(0.03, 0.16, 0.30), clamp(r2 * 1.2, 0.0, 1.0));',
    '  col = mix(col, vec3f(0.10, 0.45, 0.75), smoothstep(0.45, 0.75, r2));',
    '  col = mix(col, vec3f(0.55, 0.85, 1.0), smoothstep(0.72, 0.95, r2));',
    '  let vein = smoothstep(0.48, 0.50, r2) * (1.0 - smoothstep(0.50, 0.54, r2));',
    '  col += vec3f(0.6, 0.9, 1.0) * vein * 0.35;',
    '  let vig = 1.0 - 0.35 * length(uv - vec2f(0.5));',
    '  return vec4f(col * vig * 0.34, 1.0); }'
  ].join('\n');

  var NOISE_GLSL = [
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); vec2 s = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1, 0)), s.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), s.x), s.y); }',
    'float fbm(vec2 p){ float v = 0.0; float a = 0.5; for(int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.03; a *= 0.55; } return v; }'
  ].join('\n');
  var HEAD_GLSL = 'precision highp float;\nuniform float u_time; uniform float u_prog; uniform vec2 u_res; uniform vec2 u_center;\n' + NOISE_GLSL + '\n';

  var GLSL_HOLE = HEAD_GLSL + [
    'void main(){',
    '  vec2 fc = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);',
    '  vec2 uv = (fc * 2.0 - u_res) / u_res.y;',
    '  vec2 c = (u_center * 2.0 - u_res) / u_res.y;',
    '  uv -= c; uv *= 2.05 * (1.0 - 0.45 * u_prog);',
    '  float r = length(uv); float ang = atan(uv.y, uv.x);',
    '  float swirl = 0.5 / (r + 0.22) + u_prog * 1.6;',
    '  float a = ang + swirl + u_time * 0.05;',
    '  vec2 sp = vec2(cos(a), sin(a)) * r;',
    '  float streak = fbm(vec2(cos(a), sin(a)) * 2.5 + vec2(r * 6.0 - u_time * 0.3));',
    '  float turb = fbm(sp * 3.0 + vec2(u_time * 0.06, -u_time * 0.04));',
    '  float band = exp(-abs(r - 0.46) * 5.5);',
    '  float disk = band * (0.25 + 0.75 * streak) * (0.5 + 0.6 * turb);',
    '  disk *= smoothstep(0.10, 0.30, r);',
    '  float dop = 1.0 + 0.55 * cos(a - 1.1) * smoothstep(0.15, 0.45, r) * (1.0 - smoothstep(0.5, 0.85, r));',
    '  disk *= dop;',
    '  float ring = exp(-abs(r - 0.185) * 42.0) * 0.8;',
    '  float glow = 0.05 / (r + 0.06);',
    '  vec3 col = vec3(0.0);',
    '  col += vec3(0.05, 0.35, 0.65) * disk * 0.45;',
    '  col += vec3(0.22, 0.72, 0.98) * disk * disk * 0.8;',
    '  col += vec3(0.95, 0.99, 1.0) * ring * (0.5 + 0.5 * streak);',
    '  col += vec3(0.10, 0.45, 0.80) * glow * band * 0.5;',
    '  col *= smoothstep(0.115, 0.165, r);',
    '  vec2 cell = vec2(a * 6.366, r * 30.0 - u_prog * 26.0 - u_time * 0.25);',
    '  float star = step(0.992, hash(floor(cell))) * (0.35 + 0.65 * u_prog) * smoothstep(0.95, 0.35, r) * smoothstep(0.06, 0.2, r);',
    '  col += vec3(0.8, 0.9, 1.0) * star * 0.85;',
    '  col += vec3(0.031, 0.039, 0.063);',
    '  gl_FragColor = vec4(col, 1.0); }'
  ].join('\n');

  var GLSL_LAVA = HEAD_GLSL + [
    'void main(){',
    '  vec2 fc = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);',
    '  vec2 uv = fc / u_res;',
    '  vec2 p = uv * vec2(3.0, 2.0);',
    '  float t = u_time * 0.05;',
    '  p.y -= t * (0.6 + u_prog * 0.8);',
    '  float q = fbm(p + vec2(0.0, t * 0.7));',
    '  float r2 = fbm(p + q * 1.7 + vec2(1.7, 9.2) + vec2(0.0, t));',
    '  vec3 col = mix(vec3(0.016, 0.023, 0.043), vec3(0.03, 0.16, 0.30), clamp(r2 * 1.2, 0.0, 1.0));',
    '  col = mix(col, vec3(0.10, 0.45, 0.75), smoothstep(0.45, 0.75, r2));',
    '  col = mix(col, vec3(0.55, 0.85, 1.0), smoothstep(0.72, 0.95, r2));',
    '  float vein = smoothstep(0.48, 0.50, r2) * (1.0 - smoothstep(0.50, 0.54, r2));',
    '  col += vec3(0.6, 0.9, 1.0) * vein * 0.35;',
    '  float vig = 1.0 - 0.35 * length(uv - vec2(0.5));',
    '  gl_FragColor = vec4(col * vig * 0.34, 1.0); }'
  ].join('\n');

  function watchVis(canvas, setRunning){
    new IntersectionObserver(function(en){ setRunning(en[0].isIntersecting); }).observe(canvas);
  }

  async function webgpu(canvas, wgsl, getProg, centerFn){
    if (!navigator.gpu) return false;
    try {
      var adapter = await navigator.gpu.requestAdapter();
      if (!adapter) return false;
      var device = await adapter.requestDevice();
      var ctx = canvas.getContext('webgpu');
      if (!ctx) return false;
      var fmt = navigator.gpu.getPreferredCanvasFormat();
      function size(){
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(2, Math.round(canvas.clientWidth * dpr * 0.55));
        canvas.height = Math.max(2, Math.round(canvas.clientHeight * dpr * 0.55));
        ctx.configure({ device: device, format: fmt, alphaMode: 'opaque' });
      }
      size();
      var module = device.createShaderModule({ code: wgsl });
      var info = await module.getCompilationInfo();
      if (info.messages.some(function(m){ return m.type === 'error'; })) return false;
      var pipe = device.createRenderPipeline({ layout: 'auto',
        vertex: { module: module, entryPoint: 'vs' },
        fragment: { module: module, entryPoint: 'fs', targets: [{ format: fmt }] },
        primitive: { topology: 'triangle-list' } });
      var ubuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      var bind = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ubuf } }] });
      var data = new Float32Array(8);
      var t0 = performance.now(), running = true;
      function frame(){
        if (!running) return;
        var t = RM ? 0 : (performance.now() - t0) / 1000;
        var ctr = centerFn(canvas), k = canvas.width / Math.max(1, canvas.clientWidth);
        data[0] = t; data[1] = getProg(); data[2] = canvas.width; data[3] = canvas.height; data[4] = ctr.x * k; data[5] = ctr.y * k;
        device.queue.writeBuffer(ubuf, 0, data);
        var enc = device.createCommandEncoder();
        var pass = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', clearValue: { r: 0, g: 0, b: 0, a: 1 }, storeOp: 'store' }] });
        pass.setPipeline(pipe); pass.setBindGroup(0, bind); pass.draw(3); pass.end();
        device.queue.submit([enc.finish()]);
        if (!RM) requestAnimationFrame(frame);
      }
      watchVis(canvas, function(v){ if (v && !running){ running = true; requestAnimationFrame(frame); } else if (!v) running = false; });
      window.addEventListener('resize', size);
      requestAnimationFrame(frame);
      canvas.dataset.engine = 'webgpu';
      return true;
    } catch (e) { return false; }
  }

  function webgl(canvas, glsl, getProg, centerFn){
    var gl = canvas.getContext('webgl', { antialias: false });
    if (!gl) return false;
    function sh(type, src){ var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var vs = sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }');
    var fs = sh(gl.FRAGMENT_SHADER, glsl);
    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) return false;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uT = gl.getUniformLocation(prog, 'u_time'), uP = gl.getUniformLocation(prog, 'u_prog'),
        uR = gl.getUniformLocation(prog, 'u_res'), uC = gl.getUniformLocation(prog, 'u_center');
    function size(){
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(2, Math.round(canvas.clientWidth * dpr * 0.55));
      canvas.height = Math.max(2, Math.round(canvas.clientHeight * dpr * 0.55));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    size(); window.addEventListener('resize', size);
    var t0 = performance.now(), running = true;
    function frame(){
      if (!running) return;
      var t = RM ? 0 : (performance.now() - t0) / 1000;
      var ctr = centerFn(canvas), k = canvas.width / Math.max(1, canvas.clientWidth);
      gl.uniform1f(uT, t); gl.uniform1f(uP, getProg());
      gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform2f(uC, ctr.x * k, ctr.y * k);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!RM) requestAnimationFrame(frame);
    }
    watchVis(canvas, function(v){ if (v && !running){ running = true; requestAnimationFrame(frame); } else if (!v) running = false; });
    requestAnimationFrame(frame);
    canvas.dataset.engine = 'webgl';
    return true;
  }

  var WGSL_TUNNEL = HEAD_WGSL + [
    '@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {',
    '  var uv = (fc.xy * 2.0 - u.res) / u.res.y;',
    '  let r = length(uv); let a = atan2(uv.y, uv.x);',
    '  let depth = 1.0 / (r + 0.14);',
    '  let z = depth * 0.8 + u.prog * 9.0 + u.time * 0.4;',
    '  let wall = fbm(vec2f(a * 2.2, z * 1.4));',
    '  let wall2 = fbm(vec2f(a * 4.5 + 7.0, z * 3.0 - u.time * 0.2));',
    '  let rings = 0.5 + 0.5 * sin(z * 14.0);',
    '  var col = vec3f(0.02, 0.05, 0.10);',
    '  let seam = 1.0 - 0.75 * smoothstep(2.6, 3.13, abs(a));',
    '  col += vec3f(0.05, 0.35, 0.65) * wall * 0.95 * seam;',
    '  col += vec3f(0.22, 0.72, 0.98) * wall2 * wall * 0.75 * seam;',
    '  col += vec3f(0.55, 0.85, 1.0) * pow(rings, 6.0) * wall * 0.8 * seam;',
    '  col += vec3f(0.35, 0.75, 1.0) * exp(-r * 2.6) * (0.5 + 0.5 * wall2);',
    '  col *= smoothstep(1.6, 0.55, r);',
    '  col += vec3f(0.012, 0.016, 0.027);',
    '  return vec4f(col, 1.0); }'
  ].join('\n');

  var GLSL_TUNNEL = HEAD_GLSL + [
    'void main(){',
    '  vec2 fc = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);',
    '  vec2 uv = (fc * 2.0 - u_res) / u_res.y;',
    '  float r = length(uv); float a = atan(uv.y, uv.x);',
    '  float depth = 1.0 / (r + 0.14);',
    '  float z = depth * 0.8 + u_prog * 9.0 + u_time * 0.4;',
    '  float wall = fbm(vec2(a * 2.2, z * 1.4));',
    '  float wall2 = fbm(vec2(a * 4.5 + 7.0, z * 3.0 - u_time * 0.2));',
    '  float rings = 0.5 + 0.5 * sin(z * 14.0);',
    '  vec3 col = vec3(0.02, 0.05, 0.10);',
    '  float seam = 1.0 - 0.75 * smoothstep(2.6, 3.13, abs(a));',
    '  col += vec3(0.05, 0.35, 0.65) * wall * 0.95 * seam;',
    '  col += vec3(0.22, 0.72, 0.98) * wall2 * wall * 0.75 * seam;',
    '  col += vec3(0.55, 0.85, 1.0) * pow(rings, 6.0) * wall * 0.8 * seam;',
    '  col += vec3(0.35, 0.75, 1.0) * exp(-r * 2.6) * (0.5 + 0.5 * wall2);',
    '  col *= smoothstep(1.6, 0.55, r);',
    '  col += vec3(0.012, 0.016, 0.027);',
    '  gl_FragColor = vec4(col, 1.0); }'
  ].join('\n');

  var WGSL_FLOW = HEAD_WGSL + [
    '@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {',
    '  let uv = fc.xy / u.res;',
    '  var p = uv * vec2f(5.5, 3.2);',
    '  let f = fbm(p + vec2f(-u.time * 0.07 - u.prog * 2.4, u.time * 0.03));',
    '  let f2 = fbm(p * 2.1 + vec2f(-u.time * 0.12 - u.prog * 4.0, 3.7));',
    '  var col = vec3f(0.043, 0.055, 0.078);',
    '  col += vec3f(0.05, 0.30, 0.55) * smoothstep(0.42, 0.78, f) * 0.32;',
    '  col += vec3f(0.30, 0.75, 1.0) * smoothstep(0.62, 0.92, f2) * 0.18;',
    '  return vec4f(col, 1.0); }'
  ].join('\n');

  var GLSL_FLOW = HEAD_GLSL + [
    'void main(){',
    '  vec2 fc = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);',
    '  vec2 uv = fc / u_res;',
    '  vec2 p = uv * vec2(5.5, 3.2);',
    '  float f = fbm(p + vec2(-u_time * 0.07 - u_prog * 2.4, u_time * 0.03));',
    '  float f2 = fbm(p * 2.1 + vec2(-u_time * 0.12 - u_prog * 4.0, 3.7));',
    '  vec3 col = vec3(0.043, 0.055, 0.078);',
    '  col += vec3(0.05, 0.30, 0.55) * smoothstep(0.42, 0.78, f) * 0.32;',
    '  col += vec3(0.30, 0.75, 1.0) * smoothstep(0.62, 0.92, f2) * 0.18;',
    '  gl_FragColor = vec4(col, 1.0); }'
  ].join('\n');

  var heroCenter = function(cv){
    var w = cv.clientWidth, h = cv.clientHeight;
    return { x: Math.max(24, (w - 1080) / 2 + 24) + Math.min(w * 0.30, 300), y: h * 0.37 };
  };
  var origin = function(){ return { x: 0, y: 0 }; };

  (async function(){
    var tunC = document.getElementById('gpuTunnel');
    if (tunC) {
      var okT = await webgpu(tunC, WGSL_TUNNEL, function(){ return U.tunnel; }, origin);
      if (!okT) webgl(tunC, GLSL_TUNNEL, function(){ return U.tunnel; }, origin);
    }
    /* scroll12: #gpuFlow is owned by the vgpu fluid engine (engine12) */
  })();

  var tunEl = document.getElementById('tunnel'), tunText = document.getElementById('tunnelText'), projElG = document.getElementById('proj');
  function spOf(el){ var r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, (window.innerHeight - r.top) / el.offsetHeight)); }
  function gpuScroll(){
    if (tunEl) {
      var tp = spOf(tunEl);
      U.tunnel = tp;
      if (tunText) {
        var fadeIn = Math.max(0, Math.min(1, (tp - 0.05) / 0.18));
        var fadeOut = 1 - Math.max(0, Math.min(1, (tp - 0.80) / 0.16));
        tunText.style.opacity = fadeIn * fadeOut;
        tunText.style.transform = 'scale(' + (0.92 + tp * 0.14) + ')';
      }
    }
    if (projElG) U.proj = spOf(projElG);
  }
  window.addEventListener('scroll', gpuScroll, { passive: true });
  gpuScroll();
})();

export {};
