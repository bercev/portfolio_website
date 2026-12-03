/* Interactive fluid (vgpu Navier-Stokes port): one continuous undercurrent behind Projects, Stats, Skills. */

/* vgpu REAL ASSET #5: Interactive Fluid (vercel-labs/vgpu) — compute-storage sim on WebGPU (verbatim WGSL),
   texture-based port of the identical math on WebGL2. Reel 17 effect #1: liquid cursor reveal.
   Drives #gpuFlow behind the projects panels: real pointer stirs it, scrolling stirs it, idle emitters keep it alive. */
(function () {
  const S = {"fl_advvel": "struct Grid {\n  size: vec2u,\n  dye_size: vec2u,\n}\n\nstruct Input {\n  step: u32,\n  pointer_active: f32,\n  pointer_from: vec2f,\n  pointer_to: vec2f,\n  pointer_velocity: vec2f,\n  pointer_color: vec4f,\n  idle_a: vec4f,\n  idle_b: vec4f,\n}\n\nfn index_of(p: vec2i, size: vec2u) -> u32 {\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\n  return u32(q.y) * size.x + u32(q.x);\n}\n\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\n  return (vec2f(p) + 0.5) / vec2f(size);\n}\n\nfn segment_weight(\n  p: vec2f,\n  a: vec2f,\n  b: vec2f,\n  radius_squared: f32,\n  aspect: f32,\n) -> f32 {\n  let scale = vec2f(aspect, 1.0);\n  let point = p * scale;\n  let origin = a * scale;\n  let delta = (b - a) * scale;\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\n  let d = point - (origin + t * delta);\n  return exp(-dot(d, d) / radius_squared);\n}\n\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\n}\n\n@group(0) @binding(0) var<uniform> grid: Grid;\n@group(0) @binding(1) var<uniform> input: Input;\n@group(0) @binding(2) var<storage, read> src: array<vec2f>;\n@group(0) @binding(3) var<storage, read_write> dst: array<vec2f>;\n\nfn sample_velocity(p: vec2f) -> vec2f {\n  let coord = clamp(p * vec2f(grid.size) - 0.5, vec2f(0), vec2f(grid.size) - 1.0);\n  let cell = vec2i(floor(coord));\n  let f = fract(coord);\n  let bottom = mix(src[index_of(cell, grid.size)], src[index_of(cell + vec2i(1, 0), grid.size)], f.x);\n  let top = mix(src[index_of(cell + vec2i(0, 1), grid.size)], src[index_of(cell + vec2i(1, 1), grid.size)], f.x);\n  return mix(bottom, top, f.y);\n}\n\n@compute @workgroup_size(8, 8)\nfn main(@builtin(global_invocation_id) id: vec3u) {\n  if (any(id.xy >= grid.size)) { return; }\n  let cell = vec2i(id.xy);\n  let p = cell_uv(cell, grid.size);\n  let aspect = f32(grid.size.x) / f32(grid.size.y);\n  let dt = 1.0 / 60.0;\n  let source_velocity = src[index_of(cell, grid.size)];\n  let backtrace = clamp(p - dt * source_velocity, 0.5 / vec2f(grid.size), 1.0 - 0.5 / vec2f(grid.size));\n  var velocity = 0.98 * sample_velocity(backtrace);\n\n  let weight_a = emitter_weight(p, input.idle_a, aspect);\n  let weight_b = emitter_weight(p, input.idle_b, aspect);\n  let time = f32(input.step) / 60.0;\n  let tangent_a = vec2f(0.28 * 0.73 * cos(0.73 * time), 0.22 * 1.09 * cos(1.09 * time + 0.4));\n  let tangent_b = vec2f(0.26 * 0.61 * cos(0.61 * time + 3.14159265), 0.24 * 0.97 * cos(0.97 * time + 2.1));\n  velocity += dt * (weight_a * (2.6 * tangent_a + 2.0 * vec2f(-tangent_a.y, tangent_a.x))\n                  + weight_b * (2.6 * tangent_b - 2.0 * vec2f(-tangent_b.y, tangent_b.x)));\n\n  if (input.pointer_active > 0.0) {\n    let weight = segment_weight(p, input.pointer_from, input.pointer_to, 0.002, aspect);\n    velocity += weight * input.pointer_velocity * 0.8;\n  }\n\n  let speed = length(velocity);\n  if (speed > 2.5) { velocity *= 2.5 / speed; }\n  dst[index_of(cell, grid.size)] = velocity;\n}\n", "fl_curl": "struct Grid {\n  size: vec2u,\n  dye_size: vec2u,\n}\n\nstruct Input {\n  step: u32,\n  pointer_active: f32,\n  pointer_from: vec2f,\n  pointer_to: vec2f,\n  pointer_velocity: vec2f,\n  pointer_color: vec4f,\n  idle_a: vec4f,\n  idle_b: vec4f,\n}\n\nfn index_of(p: vec2i, size: vec2u) -> u32 {\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\n  return u32(q.y) * size.x + u32(q.x);\n}\n\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\n  return (vec2f(p) + 0.5) / vec2f(size);\n}\n\nfn segment_weight(\n  p: vec2f,\n  a: vec2f,\n  b: vec2f,\n  radius_squared: f32,\n  aspect: f32,\n) -> f32 {\n  let scale = vec2f(aspect, 1.0);\n  let point = p * scale;\n  let origin = a * scale;\n  let delta = (b - a) * scale;\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\n  let d = point - (origin + t * delta);\n  return exp(-dot(d, d) / radius_squared);\n}\n\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\n}\n\n@group(0) @binding(0) var<uniform> grid: Grid;\n@group(0) @binding(1) var<storage, read> velocity: array<vec2f>;\n@group(0) @binding(2) var<storage, read_write> curl: array<f32>;\n\n@compute @workgroup_size(8, 8)\nfn main(@builtin(global_invocation_id) id: vec3u) {\n  if (any(id.xy >= grid.size)) { return; }\n  let p = vec2i(id.xy);\n  let left = velocity[index_of(p - vec2i(1, 0), grid.size)].y;\n  let right = velocity[index_of(p + vec2i(1, 0), grid.size)].y;\n  let top = velocity[index_of(p + vec2i(0, 1), grid.size)].x;\n  let bottom = velocity[index_of(p - vec2i(0, 1), grid.size)].x;\n  curl[index_of(p, grid.size)] = 0.5 * (right - left - top + bottom);\n}\n", "fl_vort": "struct Grid {\n  size: vec2u,\n  dye_size: vec2u,\n}\n\nstruct Input {\n  step: u32,\n  pointer_active: f32,\n  pointer_from: vec2f,\n  pointer_to: vec2f,\n  pointer_velocity: vec2f,\n  pointer_color: vec4f,\n  idle_a: vec4f,\n  idle_b: vec4f,\n}\n\nfn index_of(p: vec2i, size: vec2u) -> u32 {\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\n  return u32(q.y) * size.x + u32(q.x);\n}\n\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\n  return (vec2f(p) + 0.5) / vec2f(size);\n}\n\nfn segment_weight(\n  p: vec2f,\n  a: vec2f,\n  b: vec2f,\n  radius_squared: f32,\n  aspect: f32,\n) -> f32 {\n  let scale = vec2f(aspect, 1.0);\n  let point = p * scale;\n  let origin = a * scale;\n  let delta = (b - a) * scale;\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\n  let d = point - (origin + t * delta);\n  return exp(-dot(d, d) / radius_squared);\n}\n\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\n}\n\n@group(0) @binding(0) var<uniform> grid: Grid;\n@group(0) @binding(1) var<storage, read> src: array<vec2f>;\n@group(0) @binding(2) var<storage, read> curl: array<f32>;\n@group(0) @binding(3) var<storage, read_write> dst: array<vec2f>;\n\n@compute @workgroup_size(8, 8)\nfn main(@builtin(global_invocation_id) id: vec3u) {\n  if (any(id.xy >= grid.size)) { return; }\n  let p = vec2i(id.xy);\n  let left = abs(curl[index_of(p - vec2i(1, 0), grid.size)]);\n  let right = abs(curl[index_of(p + vec2i(1, 0), grid.size)]);\n  let top = abs(curl[index_of(p + vec2i(0, 1), grid.size)]);\n  let bottom = abs(curl[index_of(p - vec2i(0, 1), grid.size)]);\n  let center = curl[index_of(p, grid.size)];\n\n  var force = 0.5 * vec2f(top - bottom, right - left);\n  force /= length(force) + 0.0001;\n  force *= 20.0 * center;\n  force.y *= -1.0;\n\n  var velocity = src[index_of(p, grid.size)] + force / 60.0;\n  let speed = length(velocity);\n  if (speed > 2.5) { velocity *= 2.5 / speed; }\n  dst[index_of(p, grid.size)] = velocity;\n}\n", "fl_div": "struct Grid {\n  size: vec2u,\n  dye_size: vec2u,\n}\n\nstruct Input {\n  step: u32,\n  pointer_active: f32,\n  pointer_from: vec2f,\n  pointer_to: vec2f,\n  pointer_velocity: vec2f,\n  pointer_color: vec4f,\n  idle_a: vec4f,\n  idle_b: vec4f,\n}\n\nfn index_of(p: vec2i, size: vec2u) -> u32 {\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\n  return u32(q.y) * size.x + u32(q.x);\n}\n\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\n  return (vec2f(p) + 0.5) / vec2f(size);\n}\n\nfn segment_weight(\n  p: vec2f,\n  a: vec2f,\n  b: vec2f,\n  radius_squared: f32,\n  aspect: f32,\n) -> f32 {\n  let scale = vec2f(aspect, 1.0);\n  let point = p * scale;\n  let origin = a * scale;\n  let delta = (b - a) * scale;\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\n  let d = point - (origin + t * delta);\n  return exp(-dot(d, d) / radius_squared);\n}\n\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\n}\n\n@group(0) @binding(0) var<uniform> grid: Grid;\n@group(0) @binding(1) var<storage, read> velocity: array<vec2f>;\n@group(0) @binding(2) var<storage, read_write> divergence: array<f32>;\n\n@compute @workgroup_size(8, 8)\nfn main(@builtin(global_invocation_id) id: vec3u) {\n  if (any(id.xy >= grid.size)) { return; }\n  let p = vec2i(id.xy);\n  let last = vec2i(grid.size) - 1;\n  let l = select(velocity[index_of(p - vec2i(1, 0), grid.size)].x, 0.0, p.x == 0);\n  let r = select(velocity[index_of(p + vec2i(1, 0), grid.size)].x, 0.0, p.x == last.x);\n  let b = select(velocity[index_of(p - vec2i(0, 1), grid.size)].y, 0.0, p.y == 0);\n  let t = select(velocity[index_of(p + vec2i(0, 1), grid.size)].y, 0.0, p.y == last.y);\n  divergence[index_of(p, grid.size)] =\n    (r - l)*.5*f32(grid.size.x) + (t - b)*.5*f32(grid.size.y);\n}\n", "fl_pres": "struct Grid {\n  size: vec2u,\n  dye_size: vec2u,\n}\n\nstruct Input {\n  step: u32,\n  pointer_active: f32,\n  pointer_from: vec2f,\n  pointer_to: vec2f,\n  pointer_velocity: vec2f,\n  pointer_color: vec4f,\n  idle_a: vec4f,\n  idle_b: vec4f,\n}\n\nfn index_of(p: vec2i, size: vec2u) -> u32 {\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\n  return u32(q.y) * size.x + u32(q.x);\n}\n\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\n  return (vec2f(p) + 0.5) / vec2f(size);\n}\n\nfn segment_weight(\n  p: vec2f,\n  a: vec2f,\n  b: vec2f,\n  radius_squared: f32,\n  aspect: f32,\n) -> f32 {\n  let scale = vec2f(aspect, 1.0);\n  let point = p * scale;\n  let origin = a * scale;\n  let delta = (b - a) * scale;\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\n  let d = point - (origin + t * delta);\n  return exp(-dot(d, d) / radius_squared);\n}\n\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\n}\n\nstruct PressureParams {\n  decay: f32,\n}\n@group(0) @binding(0) var<uniform> grid: Grid;\n@group(0) @binding(1) var<uniform> params: PressureParams;\n@group(0) @binding(2) var<storage, read> src: array<f32>;\n@group(0) @binding(3) var<storage, read> divergence: array<f32>;\n@group(0) @binding(4) var<storage, read_write> dst: array<f32>;\n\n@compute @workgroup_size(8, 8)\nfn main(@builtin(global_invocation_id) id: vec3u) {\n  if (any(id.xy >= grid.size)) { return; }\n  let p = vec2i(id.xy);\n  let i = index_of(p, grid.size);\n  let center = src[i];\n  let last = vec2i(grid.size) - 1;\n  let left = select(src[index_of(p - vec2i(1, 0), grid.size)], center, p.x == 0) * params.decay;\n  let right = select(src[index_of(p + vec2i(1, 0), grid.size)], center, p.x == last.x) * params.decay;\n  let bottom = select(src[index_of(p - vec2i(0, 1), grid.size)], center, p.y == 0) * params.decay;\n  let top = select(src[index_of(p + vec2i(0, 1), grid.size)], center, p.y == last.y) * params.decay;\n  let wx = f32(grid.size.x * grid.size.x);\n  let wy = f32(grid.size.y * grid.size.y);\n  dst[i] = ((left + right) * wx + (bottom + top) * wy - divergence[i]) / (2.0 * wx + 2.0 * wy);\n}\n", "fl_proj": "struct Grid {\n  size: vec2u,\n  dye_size: vec2u,\n}\n\nstruct Input {\n  step: u32,\n  pointer_active: f32,\n  pointer_from: vec2f,\n  pointer_to: vec2f,\n  pointer_velocity: vec2f,\n  pointer_color: vec4f,\n  idle_a: vec4f,\n  idle_b: vec4f,\n}\n\nfn index_of(p: vec2i, size: vec2u) -> u32 {\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\n  return u32(q.y) * size.x + u32(q.x);\n}\n\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\n  return (vec2f(p) + 0.5) / vec2f(size);\n}\n\nfn segment_weight(\n  p: vec2f,\n  a: vec2f,\n  b: vec2f,\n  radius_squared: f32,\n  aspect: f32,\n) -> f32 {\n  let scale = vec2f(aspect, 1.0);\n  let point = p * scale;\n  let origin = a * scale;\n  let delta = (b - a) * scale;\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\n  let d = point - (origin + t * delta);\n  return exp(-dot(d, d) / radius_squared);\n}\n\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\n}\n\n@group(0) @binding(0) var<uniform> grid: Grid;\n@group(0) @binding(1) var<storage, read> src: array<vec2f>;\n@group(0) @binding(2) var<storage, read> pressure: array<f32>;\n@group(0) @binding(3) var<storage, read_write> dst: array<vec2f>;\n\n@compute @workgroup_size(8, 8)\nfn main(@builtin(global_invocation_id) id: vec3u) {\n  if (any(id.xy >= grid.size)) { return; }\n  let p = vec2i(id.xy);\n  let last = vec2i(grid.size) - 1;\n  let c = pressure[index_of(p, grid.size)];\n  let l = select(pressure[index_of(p - vec2i(1, 0), grid.size)], c, p.x == 0);\n  let r = select(pressure[index_of(p + vec2i(1, 0), grid.size)], c, p.x == last.x);\n  let b = select(pressure[index_of(p - vec2i(0, 1), grid.size)], c, p.y == 0);\n  let t = select(pressure[index_of(p + vec2i(0, 1), grid.size)], c, p.y == last.y);\n  var u = src[index_of(p, grid.size)] - vec2f(\n    (r - l)*.5*f32(grid.size.x),\n    (t - b)*.5*f32(grid.size.y),\n  );\n  if (p.x == 0 && u.x < 0.0) { u.x = 0.0; }\n  if (p.x == last.x && u.x > 0.0) { u.x = 0.0; }\n  if (p.y == 0 && u.y < 0.0) { u.y = 0.0; }\n  if (p.y == last.y && u.y > 0.0) { u.y = 0.0; }\n  let s = length(u);\n  if (s > 2.5) { u *= 2.5 / s; }\n  dst[index_of(p, grid.size)] = u;\n}\n", "fl_advdye": "struct Grid {\n  size: vec2u,\n  dye_size: vec2u,\n}\n\nstruct Input {\n  step: u32,\n  pointer_active: f32,\n  pointer_from: vec2f,\n  pointer_to: vec2f,\n  pointer_velocity: vec2f,\n  pointer_color: vec4f,\n  idle_a: vec4f,\n  idle_b: vec4f,\n}\n\nfn index_of(p: vec2i, size: vec2u) -> u32 {\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\n  return u32(q.y) * size.x + u32(q.x);\n}\n\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\n  return (vec2f(p) + 0.5) / vec2f(size);\n}\n\nfn segment_weight(\n  p: vec2f,\n  a: vec2f,\n  b: vec2f,\n  radius_squared: f32,\n  aspect: f32,\n) -> f32 {\n  let scale = vec2f(aspect, 1.0);\n  let point = p * scale;\n  let origin = a * scale;\n  let delta = (b - a) * scale;\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\n  let d = point - (origin + t * delta);\n  return exp(-dot(d, d) / radius_squared);\n}\n\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\n}\n\n@group(0) @binding(0) var<uniform> grid: Grid;\n@group(0) @binding(1) var<uniform> input: Input;\n@group(0) @binding(2) var<storage, read> src: array<vec4f>;\n@group(0) @binding(3) var<storage, read> velocity: array<vec2f>;\n@group(0) @binding(4) var<storage, read_write> dst: array<vec4f>;\n\nfn sample_dye(p: vec2f) -> vec4f {\n  let coord = clamp(p * vec2f(grid.dye_size) - 0.5, vec2f(0), vec2f(grid.dye_size) - 1.0);\n  let cell = vec2i(floor(coord));\n  let f = fract(coord);\n  let bottom = mix(src[index_of(cell, grid.dye_size)], src[index_of(cell + vec2i(1, 0), grid.dye_size)], f.x);\n  let top = mix(\n    src[index_of(cell + vec2i(0, 1), grid.dye_size)],\n    src[index_of(cell + vec2i(1, 1), grid.dye_size)],\n    f.x,\n  );\n  return mix(bottom, top, f.y);\n}\n\nfn sample_velocity(p: vec2f) -> vec2f {\n  let coord = clamp(p * vec2f(grid.size) - 0.5, vec2f(0), vec2f(grid.size) - 1.0);\n  let cell = vec2i(floor(coord));\n  let f = fract(coord);\n  let bottom = mix(velocity[index_of(cell, grid.size)], velocity[index_of(cell + vec2i(1, 0), grid.size)], f.x);\n  let top = mix(\n    velocity[index_of(cell + vec2i(0, 1), grid.size)],\n    velocity[index_of(cell + vec2i(1, 1), grid.size)],\n    f.x,\n  );\n  return mix(bottom, top, f.y);\n}\n\n@compute @workgroup_size(8, 8)\nfn main(@builtin(global_invocation_id) id: vec3u) {\n  if (any(id.xy >= grid.dye_size)) { return; }\n  let cell = vec2i(id.xy);\n  let p = cell_uv(cell, grid.dye_size);\n  let aspect = f32(grid.size.x) / f32(grid.size.y);\n  let backtrace = clamp(p - sample_velocity(p) / 60.0, 0.5 / vec2f(grid.dye_size), 1.0 - 0.5 / vec2f(grid.dye_size));\n  var color = 0.97 * sample_dye(backtrace);\n\n  color += vec4f(0.05, 0.48, 1.0, 1.0) * emitter_weight(p, input.idle_a, aspect) * 0.10;\n  color += vec4f(0.45, 0.2, 1.0, 1.0) * emitter_weight(p, input.idle_b, aspect) * 0.095;\n  if (input.pointer_active > 0.0) {\n    let weight = segment_weight(p, input.pointer_from, input.pointer_to, 0.002, aspect);\n    color += input.pointer_color * weight * 0.30;\n  }\n\n  dst[index_of(cell, grid.dye_size)] = clamp(color, vec4f(0), vec4f(4));\n}\n", "fl_disp": "struct Grid {\n  size: vec2u,\n  dye_size: vec2u,\n}\n\nstruct Input {\n  step: u32,\n  pointer_active: f32,\n  pointer_from: vec2f,\n  pointer_to: vec2f,\n  pointer_velocity: vec2f,\n  pointer_color: vec4f,\n  idle_a: vec4f,\n  idle_b: vec4f,\n}\n\nfn index_of(p: vec2i, size: vec2u) -> u32 {\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\n  return u32(q.y) * size.x + u32(q.x);\n}\n\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\n  return (vec2f(p) + 0.5) / vec2f(size);\n}\n\nfn segment_weight(\n  p: vec2f,\n  a: vec2f,\n  b: vec2f,\n  radius_squared: f32,\n  aspect: f32,\n) -> f32 {\n  let scale = vec2f(aspect, 1.0);\n  let point = p * scale;\n  let origin = a * scale;\n  let delta = (b - a) * scale;\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\n  let d = point - (origin + t * delta);\n  return exp(-dot(d, d) / radius_squared);\n}\n\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\n}\n\nstruct DisplayConfig {\n  output_size: vec2f,\n}\nconst DYE_SIZE = vec2u(512, 288);\n@group(0) @binding(0) var<uniform> config: DisplayConfig;\n@group(0) @binding(1) var<storage, read> dye: array<vec4f>;\n\nfn sample_dye(p: vec2f) -> vec3f {\n  let grid = clamp(p * vec2f(DYE_SIZE) - 0.5, vec2f(0), vec2f(DYE_SIZE) - 1.0);\n  let cell = vec2i(floor(grid));\n  let f = fract(grid);\n  let bottom = mix(dye[index_of(cell, DYE_SIZE)].rgb, dye[index_of(cell + vec2i(1, 0), DYE_SIZE)].rgb, f.x);\n  let top = mix(dye[index_of(cell + vec2i(0, 1), DYE_SIZE)].rgb, dye[index_of(cell + vec2i(1, 1), DYE_SIZE)].rgb, f.x);\n  return mix(bottom, top, f.y);\n}\n\n@fragment\nfn fragment_main(@builtin(position) position: vec4f) -> @location(0) vec4f {\n  var uv = position.xy / config.output_size;\n  uv.y = 1.0 - uv.y; // WebGPU fragment coordinates start at the top; the solver's +Y points up.\n  let density = sample_dye(uv);\n  let color = 1.0 - exp(-density * 1.35);\n  let vignette = 0.68 + 0.32 * pow(max(0.0, 1.0 - dot(uv - 0.5, uv - 0.5) * 1.9), 1.5);\n  return vec4f((vec3f(0.003, 0.005, 0.014) + color) * vignette, 1.0);\n}\n"};
  const cv = document.getElementById('gpuFlow');
  if (!cv || !S) return;
  const projEl = document.getElementById('proj');
  window.__gpuErrors = window.__gpuErrors || [];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false;
  const __spanCheck = () => { visible = ['proj', 'stats', 'skills'].some((i) => { const e = document.getElementById(i); if (!e) return false; const r = e.getBoundingClientRect(); return r.bottom > -120 && r.top < innerHeight + 120; }); };
  addEventListener('scroll', __spanCheck, { passive: true }); __spanCheck();

  /* ---- shared input driver: replicates simulation.ts inputUniforms + pointer/scroll stirring ---- */
  let step = 0, lastInputStep = -1000;
  const ptr = { active: false, from: [0.5, 0.5], to: [0.5, 0.5], vel: [0, 0], lastMove: -10 };
  let lastJp = -1, vFrom = null, vTo = null, vVel = [0, 0], vActive = false;
  function uvFromEvent(e) {
    const r = cv.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height))];
  }
  projEl.addEventListener('pointermove', (e) => {
    const uv = uvFromEvent(e);
    if (performance.now() - ptr.lastMove < 900) { ptr.vel = [(uv[0] - ptr.to[0]), (uv[1] - ptr.to[1])]; ptr.from = ptr.to; }
    else { ptr.from = uv; ptr.vel = [0, 0]; }
    ptr.to = uv; ptr.active = true; ptr.lastMove = performance.now();
  }, { passive: true });
  function idleEmitters(st) {
    const t = st / 60;
    return [
      [0.5 + 0.28 * Math.sin(0.73 * t), 0.5 + 0.22 * Math.sin(1.09 * t + 0.4)],
      [0.5 + 0.26 * Math.sin(0.61 * t + Math.PI), 0.5 + 0.24 * Math.sin(0.97 * t + 2.1)]];
  }
  function computeInput(jp) {
    /* scroll-stir: a virtual pointer sweeping with project progress */
    vActive = false;
    if (jp >= 0 && lastJp >= 0 && Math.abs(jp - lastJp) > 0.0004) {
      const pos = [0.12 + 0.76 * jp, 0.42 + 0.25 * Math.sin(jp * 5.0)];
      if (vTo) { vFrom = vTo; vVel = [pos[0] - vTo[0], pos[1] - vTo[1]]; }
      vTo = pos; vActive = true;
    }
    if (jp >= 0) lastJp = jp;
    const realRecent = performance.now() - ptr.lastMove < 600;
    const usePtr = realRecent ? ptr : (vActive ? { active: true, from: vFrom || vTo, to: vTo, vel: vVel } : null);
    if (usePtr && usePtr.active) lastInputStep = step;
    const time = step / 60;
    const [a, b] = idleEmitters(step);
    const sinceInput = step - lastInputStep;
    const idle = sinceInput < 90 ? 0.15 : 0.15 + 0.85 * Math.min(1, (sinceInput - 90) / 60);
    const ramp = Math.min(1, (step + 1) / 24);
    let pv = usePtr ? usePtr.vel : [0, 0];
    if (usePtr && Math.hypot(pv[0], pv[1]) < 0.02) pv = [0.16 * Math.cos(time * 5), 0.16 * Math.sin(time * 5)];
    const speed = Math.hypot(pv[0], pv[1]);
    const dir = speed > 1e-4 ? [pv[0] / speed, pv[1] / speed] : [0, 0];
    return {
      step, active: usePtr ? 1 : 0,
      from: usePtr ? usePtr.from : [0.5, 0.5], to: usePtr ? usePtr.to : [0.5, 0.5],
      vel: pv, color: [0.5 + 0.5 * dir[0], 0.5 + 0.5 * dir[1], 1, 1],
      idleA: [a[0], a[1], ramp * idle, 0.006], idleB: [b[0], b[1], ramp * idle, 0.0055]
    };
  }
  function sizeCanvas(scale) {
    const w = Math.max(2, Math.round(cv.clientWidth * scale)), h = Math.max(2, Math.round(cv.clientHeight * scale));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; }
    return false;
  }

  /* ================= WebGPU: verbatim compute WGSL ================= */
  const VS_POS = `@vertex fn vs_main(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  return vec4f(p[i], 0.0, 1.0); }`;
  async function bootGPU() {
    const gpu = await navigator.gpu.requestAdapter();
    if (!gpu) throw new Error('no adapter');
    const dev = await gpu.requestDevice();
    dev.lost.then(() => window.__gpuErrors.push('fluid device lost'));
    const ctx = cv.getContext('webgpu');
    const FMT = navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({ device: dev, format: FMT, alphaMode: 'opaque' });
    const CELLS = 128 * 72, DCELLS = 512 * 288;
    const sbuf = (bytes, rw) => dev.createBuffer({ size: bytes, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
    const vel = [sbuf(CELLS * 8), sbuf(CELLS * 8)], dye = [sbuf(DCELLS * 16), sbuf(DCELLS * 16)], pres = [sbuf(CELLS * 4), sbuf(CELLS * 4)];
    const divB = sbuf(CELLS * 4), curlB = sbuf(CELLS * 4);
    let vi = 0, di = 0, pi = 0;
    const ubuf = (n) => dev.createBuffer({ size: n, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const gridUB = ubuf(16), inputUB = ubuf(80), decayUB = ubuf(16), dispUB = ubuf(16);
    dev.queue.writeBuffer(gridUB, 0, new Uint32Array([128, 72, 512, 288]));
    const cpipe = (wgsl) => dev.createComputePipeline({ layout: 'auto', compute: { module: dev.createShaderModule({ code: wgsl }), entryPoint: 'main' } });
    const P = { advvel: cpipe(S.fl_advvel), curl: cpipe(S.fl_curl), vort: cpipe(S.fl_vort), div: cpipe(S.fl_div),
                pres: cpipe(S.fl_pres), proj: cpipe(S.fl_proj), advdye: cpipe(S.fl_advdye) };
    const pDisp = dev.createRenderPipeline({ layout: 'auto',
      vertex: { module: dev.createShaderModule({ code: VS_POS }), entryPoint: 'vs_main' },
      fragment: { module: dev.createShaderModule({ code: S.fl_disp }), entryPoint: 'fragment_main', targets: [{ format: FMT }] },
      primitive: { topology: 'triangle-list' } });
    const bg = (pipe, entries) => dev.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries });
    const B = (i, buf) => ({ binding: i, resource: { buffer: buf } });
    function writeInput(inp) {
      const f = new Float32Array(20), u = new Uint32Array(f.buffer);
      u[0] = inp.step; f[1] = inp.active;
      f[2] = inp.from[0]; f[3] = inp.from[1]; f[4] = inp.to[0]; f[5] = inp.to[1];
      f[6] = inp.vel[0]; f[7] = inp.vel[1];
      f[8] = inp.color[0]; f[9] = inp.color[1]; f[10] = inp.color[2]; f[11] = inp.color[3];
      f[12] = inp.idleA[0]; f[13] = inp.idleA[1]; f[14] = inp.idleA[2]; f[15] = inp.idleA[3];
      f[16] = inp.idleB[0]; f[17] = inp.idleB[1]; f[18] = inp.idleB[2]; f[19] = inp.idleB[3];
      dev.queue.writeBuffer(inputUB, 0, f);
    }
    function stepSim(inp) {
      writeInput(inp);
      const enc = dev.createCommandEncoder();
      const run = (pipe, entries, dx, dy) => {
        const p = enc.beginComputePass();
        p.setPipeline(pipe); p.setBindGroup(0, bg(pipe, entries)); p.dispatchWorkgroups(dx, dy); p.end();
      };
      run(P.advvel, [B(0, gridUB), B(1, inputUB), B(2, vel[vi]), B(3, vel[1 - vi])], 16, 9); vi = 1 - vi;
      run(P.curl, [B(0, gridUB), B(1, vel[vi]), B(2, curlB)], 16, 9);
      run(P.vort, [B(0, gridUB), B(1, vel[vi]), B(2, curlB), B(3, vel[1 - vi])], 16, 9); vi = 1 - vi;
      run(P.div, [B(0, gridUB), B(1, vel[vi]), B(2, divB)], 16, 9);
      for (let i = 0; i < 3; i++) {
        dev.queue.writeBuffer(decayUB, 0, new Float32Array([i === 0 ? 0.8 : 1.0]));
        run(P.pres, [B(0, gridUB), B(1, decayUB), B(2, pres[pi]), B(3, divB), B(4, pres[1 - pi])], 16, 9); pi = 1 - pi;
      }
      run(P.proj, [B(0, gridUB), B(1, vel[vi]), B(2, pres[pi]), B(3, vel[1 - vi])], 16, 9); vi = 1 - vi;
      run(P.advdye, [B(0, gridUB), B(1, inputUB), B(2, dye[di]), B(3, vel[vi]), B(4, dye[1 - di])], 64, 36); di = 1 - di;
      dev.queue.writeBuffer(dispUB, 0, new Float32Array([cv.width, cv.height]));
      const rp = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', clearValue: { r: 0, g: 0, b: 0, a: 1 }, storeOp: 'store' }] });
      rp.setPipeline(pDisp);
      rp.setBindGroup(0, bg(pDisp, [B(0, dispUB), B(1, dye[di])]));
      rp.draw(3); rp.end();
      dev.queue.submit([enc.finish()]);
      step++;
    }
    sizeCanvas(0.6);
    cv.dataset.engine = 'webgpu-fluid';
    return stepSim;
  }

  /* ================= WebGL2: texture port of the identical math ================= */
  const VS_GLSL = `#version 300 es
out vec2 vUv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
  const HELP = `
const vec2 GS = vec2(128.0, 72.0);
const vec2 DS = vec2(512.0, 288.0);
vec4 tx(sampler2D t, ivec2 p, ivec2 sz) { return texelFetch(t, clamp(p, ivec2(0), sz - 1), 0); }
vec2 sampleVel(sampler2D t, vec2 p) {
  vec2 coord = clamp(p * GS - 0.5, vec2(0.0), GS - 1.0);
  ivec2 cell = ivec2(floor(coord)); vec2 f = fract(coord);
  vec2 b = mix(tx(t, cell, ivec2(GS)).xy, tx(t, cell + ivec2(1, 0), ivec2(GS)).xy, f.x);
  vec2 tp = mix(tx(t, cell + ivec2(0, 1), ivec2(GS)).xy, tx(t, cell + ivec2(1, 1), ivec2(GS)).xy, f.x);
  return mix(b, tp, f.y);
}
float segW(vec2 p, vec2 a, vec2 b, float r2, float aspect) {
  vec2 sc = vec2(aspect, 1.0); vec2 pt = p * sc; vec2 o = a * sc; vec2 d = (b - a) * sc;
  float t = clamp(dot(pt - o, d) / max(dot(d, d), 1e-7), 0.0, 1.0);
  vec2 dd = pt - (o + t * d);
  return exp(-dot(dd, dd) / r2);
}
float emitW(vec2 p, vec4 e, float aspect) {
  vec2 d = (p - e.xy) * vec2(aspect, 1.0);
  return exp(-dot(d, d) / e.w) * e.z;
}`;
  const IN_UNIFORMS = `
uniform float uStep; uniform float uActive; uniform vec2 uFrom; uniform vec2 uTo;
uniform vec2 uVel; uniform vec4 uColor; uniform vec4 uIdleA; uniform vec4 uIdleB;`;
  const FS_ADVVEL = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uSrc; ${IN_UNIFORMS}
out vec4 O; ${HELP}
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec2 p = (vec2(cell) + 0.5) / GS;
  float aspect = GS.x / GS.y; float dt = 1.0 / 60.0;
  vec2 sv = tx(uSrc, cell, ivec2(GS)).xy;
  vec2 bt = clamp(p - dt * sv, 0.5 / GS, 1.0 - 0.5 / GS);
  vec2 vel = 0.98 * sampleVel(uSrc, bt);
  float wa = emitW(p, uIdleA, aspect); float wb = emitW(p, uIdleB, aspect);
  float time = uStep / 60.0;
  vec2 ta = vec2(0.28 * 0.73 * cos(0.73 * time), 0.22 * 1.09 * cos(1.09 * time + 0.4));
  vec2 tb = vec2(0.26 * 0.61 * cos(0.61 * time + 3.14159265), 0.24 * 0.97 * cos(0.97 * time + 2.1));
  vel += dt * (wa * (2.6 * ta + 2.0 * vec2(-ta.y, ta.x)) + wb * (2.6 * tb - 2.0 * vec2(-tb.y, tb.x)));
  if (uActive > 0.0) { vel += segW(p, uFrom, uTo, 0.002, aspect) * uVel * 0.8; }
  float sp = length(vel); if (sp > 2.5) vel *= 2.5 / sp;
  O = vec4(vel, 0.0, 1.0);
}`;
  const FS_CURL = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uVel; out vec4 O; ${HELP}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec2 sz = ivec2(GS);
  float l = tx(uVel, p - ivec2(1, 0), sz).y;
  float r = tx(uVel, p + ivec2(1, 0), sz).y;
  float t = tx(uVel, p + ivec2(0, 1), sz).x;
  float b = tx(uVel, p - ivec2(0, 1), sz).x;
  O = vec4(0.5 * (r - l - t + b), 0.0, 0.0, 1.0);
}`;
  const FS_VORT = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uSrc; uniform sampler2D uCurl; out vec4 O; ${HELP}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec2 sz = ivec2(GS);
  float l = abs(tx(uCurl, p - ivec2(1, 0), sz).x);
  float r = abs(tx(uCurl, p + ivec2(1, 0), sz).x);
  float t = abs(tx(uCurl, p + ivec2(0, 1), sz).x);
  float b = abs(tx(uCurl, p - ivec2(0, 1), sz).x);
  float c = tx(uCurl, p, sz).x;
  vec2 force = 0.5 * vec2(t - b, r - l);
  force /= length(force) + 0.0001;
  force *= 20.0 * c; force.y *= -1.0;
  vec2 vel = tx(uSrc, p, sz).xy + force / 60.0;
  float sp = length(vel); if (sp > 2.5) vel *= 2.5 / sp;
  O = vec4(vel, 0.0, 1.0);
}`;
  const FS_DIV = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uVel; out vec4 O; ${HELP}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec2 sz = ivec2(GS); ivec2 last = sz - 1;
  float l = p.x == 0 ? 0.0 : tx(uVel, p - ivec2(1, 0), sz).x;
  float r = p.x == last.x ? 0.0 : tx(uVel, p + ivec2(1, 0), sz).x;
  float b = p.y == 0 ? 0.0 : tx(uVel, p - ivec2(0, 1), sz).y;
  float t = p.y == last.y ? 0.0 : tx(uVel, p + ivec2(0, 1), sz).y;
  O = vec4((r - l) * 0.5 * GS.x + (t - b) * 0.5 * GS.y, 0.0, 0.0, 1.0);
}`;
  const FS_PRES = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uSrc; uniform sampler2D uDiv; uniform float uDecay; out vec4 O; ${HELP}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec2 sz = ivec2(GS); ivec2 last = sz - 1;
  float c = tx(uSrc, p, sz).x;
  float l = (p.x == 0 ? c : tx(uSrc, p - ivec2(1, 0), sz).x) * uDecay;
  float r = (p.x == last.x ? c : tx(uSrc, p + ivec2(1, 0), sz).x) * uDecay;
  float b = (p.y == 0 ? c : tx(uSrc, p - ivec2(0, 1), sz).x) * uDecay;
  float t = (p.y == last.y ? c : tx(uSrc, p + ivec2(0, 1), sz).x) * uDecay;
  float wx = GS.x * GS.x; float wy = GS.y * GS.y;
  float v = ((l + r) * wx + (b + t) * wy - tx(uDiv, p, sz).x) / (2.0 * wx + 2.0 * wy);
  O = vec4(v, 0.0, 0.0, 1.0);
}`;
  const FS_PROJ = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uSrc; uniform sampler2D uPres; out vec4 O; ${HELP}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec2 sz = ivec2(GS); ivec2 last = sz - 1;
  float c = tx(uPres, p, sz).x;
  float l = p.x == 0 ? c : tx(uPres, p - ivec2(1, 0), sz).x;
  float r = p.x == last.x ? c : tx(uPres, p + ivec2(1, 0), sz).x;
  float b = p.y == 0 ? c : tx(uPres, p - ivec2(0, 1), sz).x;
  float t = p.y == last.y ? c : tx(uPres, p + ivec2(0, 1), sz).x;
  vec2 u = tx(uSrc, p, sz).xy - vec2((r - l) * 0.5 * GS.x, (t - b) * 0.5 * GS.y);
  if (p.x == 0 && u.x < 0.0) u.x = 0.0;
  if (p.x == last.x && u.x > 0.0) u.x = 0.0;
  if (p.y == 0 && u.y < 0.0) u.y = 0.0;
  if (p.y == last.y && u.y > 0.0) u.y = 0.0;
  float s = length(u); if (s > 2.5) u *= 2.5 / s;
  O = vec4(u, 0.0, 1.0);
}`;
  const FS_ADVDYE = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uSrc; uniform sampler2D uVelT; ${IN_UNIFORMS}
out vec4 O; ${HELP}
vec4 sampleDye(sampler2D t, vec2 p) {
  vec2 coord = clamp(p * DS - 0.5, vec2(0.0), DS - 1.0);
  ivec2 cell = ivec2(floor(coord)); vec2 f = fract(coord);
  vec4 b = mix(tx(t, cell, ivec2(DS)), tx(t, cell + ivec2(1, 0), ivec2(DS)), f.x);
  vec4 tp = mix(tx(t, cell + ivec2(0, 1), ivec2(DS)), tx(t, cell + ivec2(1, 1), ivec2(DS)), f.x);
  return mix(b, tp, f.y);
}
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec2 p = (vec2(cell) + 0.5) / DS;
  float aspect = GS.x / GS.y;
  vec2 bt = clamp(p - sampleVel(uVelT, p) / 60.0, 0.5 / DS, 1.0 - 0.5 / DS);
  vec4 col = 0.97 * sampleDye(uSrc, bt);
  col += vec4(0.05, 0.48, 1.0, 1.0) * emitW(p, uIdleA, aspect) * 0.10;
  col += vec4(0.45, 0.2, 1.0, 1.0) * emitW(p, uIdleB, aspect) * 0.095;
  if (uActive > 0.0) { col += uColor * segW(p, uFrom, uTo, 0.002, aspect) * 0.30; }
  O = clamp(col, vec4(0.0), vec4(4.0));
}`;
  const FS_DISP = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uDye; uniform vec2 uOut; out vec4 O; ${HELP}
vec3 sampleDyeD(sampler2D t, vec2 p) {
  vec2 coord = clamp(p * DS - 0.5, vec2(0.0), DS - 1.0);
  ivec2 cell = ivec2(floor(coord)); vec2 f = fract(coord);
  vec3 b = mix(tx(t, cell, ivec2(DS)).rgb, tx(t, cell + ivec2(1, 0), ivec2(DS)).rgb, f.x);
  vec3 tp = mix(tx(t, cell + ivec2(0, 1), ivec2(DS)).rgb, tx(t, cell + ivec2(1, 1), ivec2(DS)).rgb, f.x);
  return mix(b, tp, f.y);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uOut;
  uv.y = 1.0 - uv.y;
  vec3 density = sampleDyeD(uDye, uv);
  vec3 color = 1.0 - exp(-density * 1.35);
  float vig = 0.68 + 0.32 * pow(max(0.0, 1.0 - dot(uv - 0.5, uv - 0.5) * 1.9), 1.5);
  O = vec4((vec3(0.003, 0.005, 0.014) + color) * vig, 1.0);
}`;
  function bootGL() {
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('no webgl2');
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float RT');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { window.__gpuErrors.push('fluid glsl: ' + gl.getShaderInfoLog(s)); throw new Error('compile'); } return s; };
    const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS_GLSL)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { window.__gpuErrors.push('fluid link: ' + gl.getProgramInfoLog(p)); throw new Error('link'); } return p; };
    const P = { advvel: prog(FS_ADVVEL), curl: prog(FS_CURL), vort: prog(FS_VORT), div: prog(FS_DIV),
                pres: prog(FS_PRES), proj: prog(FS_PROJ), advdye: prog(FS_ADVDYE), disp: prog(FS_DISP) };
    const mkT = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { t, f, w, h }; };
    const dbl = (w, h) => { const a = mkT(w, h), b = mkT(w, h); return { read: a, write: b, swap() { const t = this.read; this.read = this.write; this.write = t; } }; };
    const vel = dbl(128, 72), dye = dbl(512, 288), pres = dbl(128, 72);
    const divT = mkT(128, 72), curlT = mkT(128, 72);
    sizeCanvas(0.6);
    cv.dataset.engine = 'webgl2-fluid';
    const bind = (p, name, tex, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(gl.getUniformLocation(p, name), unit); };
    const setInput = (p, inp) => {
      gl.uniform1f(gl.getUniformLocation(p, 'uStep'), inp.step);
      gl.uniform1f(gl.getUniformLocation(p, 'uActive'), inp.active);
      gl.uniform2f(gl.getUniformLocation(p, 'uFrom'), inp.from[0], inp.from[1]);
      gl.uniform2f(gl.getUniformLocation(p, 'uTo'), inp.to[0], inp.to[1]);
      gl.uniform2f(gl.getUniformLocation(p, 'uVel'), inp.vel[0], inp.vel[1]);
      gl.uniform4f(gl.getUniformLocation(p, 'uColor'), inp.color[0], inp.color[1], inp.color[2], inp.color[3]);
      gl.uniform4f(gl.getUniformLocation(p, 'uIdleA'), inp.idleA[0], inp.idleA[1], inp.idleA[2], inp.idleA[3]);
      gl.uniform4f(gl.getUniformLocation(p, 'uIdleB'), inp.idleB[0], inp.idleB[1], inp.idleB[2], inp.idleB[3]);
    };
    const draw = (p, target, setup) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
      gl.viewport(0, 0, target ? target.w : cv.width, target ? target.h : cv.height);
      gl.useProgram(p); if (setup) setup(p); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    function stepSim(inp) {
      draw(P.advvel, vel.write, (p) => { bind(p, 'uSrc', vel.read.t, 0); setInput(p, inp); }); vel.swap();
      draw(P.curl, curlT, (p) => bind(p, 'uVel', vel.read.t, 0));
      draw(P.vort, vel.write, (p) => { bind(p, 'uSrc', vel.read.t, 0); bind(p, 'uCurl', curlT.t, 1); }); vel.swap();
      draw(P.div, divT, (p) => bind(p, 'uVel', vel.read.t, 0));
      for (let i = 0; i < 3; i++) {
        draw(P.pres, pres.write, (p) => { bind(p, 'uSrc', pres.read.t, 0); bind(p, 'uDiv', divT.t, 1);
          gl.uniform1f(gl.getUniformLocation(p, 'uDecay'), i === 0 ? 0.8 : 1.0); });
        pres.swap();
      }
      draw(P.proj, vel.write, (p) => { bind(p, 'uSrc', vel.read.t, 0); bind(p, 'uPres', pres.read.t, 1); }); vel.swap();
      draw(P.advdye, dye.write, (p) => { bind(p, 'uSrc', dye.read.t, 0); bind(p, 'uVelT', vel.read.t, 1); setInput(p, inp); }); dye.swap();
      draw(P.disp, null, (p) => { bind(p, 'uDye', dye.read.t, 0);
        gl.uniform2f(gl.getUniformLocation(p, 'uOut'), cv.width, cv.height); });
      step++;
    }
    return stepSim;
  }

  /* ================= boot + loop ================= */
  (async () => {
    let stepSim = null;
    try { if (navigator.gpu) { stepSim = await bootGPU(); } } catch (e) { stepSim = null; }
    if (!stepSim) { try { stepSim = bootGL(); } catch (e2) { cv.dataset.engine = 'failed'; window.__gpuErrors.push('fluid: ' + e2.message); return; } }
    const jpOf = () => (window.__gpuU && typeof window.__gpuU.proj === 'number') ? window.__gpuU.proj : -1;
    if (RM) { for (let i = 0; i < 55; i++) stepSim(computeInput(-1)); return; }
    (function loop() {
      requestAnimationFrame(loop);
      if (!visible) return;
      sizeCanvas(0.6);
      stepSim(computeInput(jpOf()));
    })();
  })();
})();


export {};
