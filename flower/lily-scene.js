/* GENERATED from lily-cluster.original.html (github.com/klint-droid/flower-online).
   Colours, butterflies, shaders and drawing code are the creator's, unchanged. The points
   come from lily-geometry.js. No globals, no window listeners, no animation loop of its own.
   createLilyCluster(canvas, points, { maxDpr, pointScale, antialias }) */
window.createLilyCluster = function (cv, data, opt = {}) {
const gl = cv.getContext('webgl', { antialias: opt.antialias !== false, alpha: false });
if (!gl) throw new Error('WebGL unavailable');
const TAU = Math.PI * 2;
let _s = 20261214;
function rand() { _s = (_s * 1664525 + 1013904223) >>> 0; return _s / 4294967296; }
const rnd = (a, b) => a + rand() * (b - a);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const LIGHT1 = norm([-0.35, 0.68, 0.64]);
const LIGHT2 = norm([ 0.42, 0.62,-0.66]);
function shade360(n) {
  const d1 = Math.max(0, n[0] * LIGHT1[0] + n[1] * LIGHT1[1] + n[2] * LIGHT1[2]);
  const d2 = Math.max(0, n[0] * LIGHT2[0] + n[1] * LIGHT2[1] + n[2] * LIGHT2[2]);
  const top = Math.max(0, n[1]) * 0.22;
  return 0.36 + 0.64 * Math.max(d1, d2) + 0.24 * Math.min(d1, d2) + top;
}
const BUTTERFLIES = [
  { scale: 0.33, speed: 0.30, phase: 0.65, flapHz: 3.0, flapPh: 0.2, tint: [1.00, 0.96, 1.00],
    pos: s => [ 2.10 * Math.sin(s),                1.28 + 0.52 * Math.cos(s * 1.6),  2.10 * Math.cos(s) ] },
  { scale: 0.31, speed: 0.28, phase: 2.05, flapHz: 3.4, flapPh: 1.6, tint: [1.00, 0.86, 0.95],
    pos: s => [ 2.15 * Math.cos(s),                0.22 + 0.85 * Math.sin(s * 1.5),  2.15 * Math.sin(s) ] },
  { scale: 0.29, speed: 0.34, phase: 3.60, flapHz: 3.7, flapPh: 3.1, tint: [1.00, 1.00, 1.00],
    pos: s => [ 1.65 * Math.sin(s * 1.1),          1.92 + 0.30 * Math.sin(s * 2.1),  1.65 * Math.cos(s * 1.1) ] },
  { scale: 0.30, speed: 0.27, phase: 1.15, flapHz: 3.2, flapPh: 4.4, tint: [0.98, 0.82, 0.94],
    pos: s => [-2.12 * Math.cos(s * 0.95),        -0.95 + 0.62 * Math.cos(s * 1.4),  2.12 * Math.sin(s * 0.95) ] },
  { scale: 0.28, speed: 0.31, phase: 4.95, flapHz: 3.9, flapPh: 0.9, tint: [1.00, 0.90, 0.98],
    pos: s => [ 2.18 * Math.cos(s * 0.9),         -0.38 + 1.00 * Math.sin(s * 1.3), -2.18 * Math.sin(s * 0.9) ] },
  { scale: 0.27, speed: 0.26, phase: 2.75, flapHz: 3.5, flapPh: 2.3, tint: [1.00, 0.78, 0.92],
    pos: s => [-2.02 * Math.sin(s * 1.05),         0.78 + 0.90 * Math.sin(s * 1.7), -2.02 * Math.cos(s * 1.05) ] },
];

const VS = `
attribute vec3 aPos, aCol, aVec; attribute vec2 aSF;
uniform mat3 uR; uniform float uT, uF, uAsp, uPs, uAlpha, uBias, uHair;
varying vec4 vC;
vec3 flow(vec3 p, float t){
  return vec3(
    sin(p.y*1.8 + t*0.52) + 0.6*sin(p.z*2.9 + p.x*1.2 + t*0.35),
    sin(p.x*2.1 + t*0.45 + 1.7) + 0.6*sin(p.z*2.6 - t*0.39 + p.y*0.85),
    sin(p.x*2.7 + p.y*1.05 + t*0.41) + 0.6*sin(p.y*2.4 - t*0.49));
}
void main(){
  float s = aSF.x, tip = aSF.y;
  vec3 p = aPos;
  p += 0.042 * flow(p, uT);
  p += 0.011 * flow(p*3.6 + 4.0, uT*1.85);
  p += 0.0032 * vec3(sin(uT*2.3 + s*90.0), cos(uT*2.9 + s*70.0), sin(uT*1.7 + s*50.0));
  vec3 hv = aVec * uHair * (0.72 + 0.48*sin(uT*1.4 + s*40.0));
  hv += length(aVec) * 0.38 * vec3(sin(uT*2.1 + s*61.0), cos(uT*1.7 + s*47.0), sin(uT*1.3 + s*29.0));
  p += tip * hv;
  vec3 q = uR * p;
  float w = 8.0 - q.z;
  gl_Position = vec4(q.x*uF/uAsp, (q.y + 0.18)*uF, (-q.z*0.12 - uBias)*w, w);
  gl_PointSize = uPs * 8.0 / w;
  vC = vec4(aCol, uAlpha * (1.0 - 0.45*tip));
}`;
const VS_BF = `
attribute vec3 aPos, aCol, aVec; attribute vec2 aSF, aWing;
uniform mat3 uR, uBMat;
uniform vec3 uBPos, uTint;
uniform float uT, uF, uAsp, uPs, uAlpha, uBias, uHair, uBScale, uFlap, uFlapVel;
varying vec4 vC;
void main(){
  float s = aSF.x, tip = aSF.y;
  float side = aWing.x, span = aWing.y;
  vec3 p = aPos;
  vec3 hv = aVec * uHair * (0.75 + 0.45*sin(uT*1.8 + s*40.0));
  hv += length(aVec) * 0.32 * vec3(sin(uT*2.5 + s*61.0), cos(uT*2.1 + s*47.0), sin(uT*1.9 + s*29.0));
  p += tip * hv;
  if (abs(side) > 0.5) {
    float ang = side * (uFlap - 0.22 * span * uFlapVel);
    float ca = cos(ang), sa = sin(ang);
    p.xy = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
  }
  vec3 wp = uBPos + uBMat * (p * uBScale);
  wp += 0.004 * vec3(sin(uT*3.1 + s*80.0), cos(uT*3.7 + s*65.0), sin(uT*2.7 + s*55.0));
  vec3 q = uR * wp;
  float w = 8.0 - q.z;
  gl_Position = vec4(q.x*uF/uAsp, (q.y + 0.18)*uF, (-q.z*0.12 - uBias)*w, w);
  gl_PointSize = uPs * 8.0 / w;
  vC = vec4(min(vec3(1.0), aCol * uTint), uAlpha * (1.0 - 0.45*tip));
}`;
const FS = `precision mediump float; varying vec4 vC; void main(){ gl_FragColor = vC; }`;

// Deep Midnight Plum radial vignette background shader (with filmic dither to prevent banding)
const VS_BG = `
attribute vec2 aQuad;
varying vec2 vUV;
void main(){
  vUV = aQuad * 0.5 + 0.5;
  gl_Position = vec4(aQuad, 0.999, 1.0);
}`;
const FS_BG = `
precision mediump float;
varying vec2 vUV;
uniform float uAsp, uT;
void main(){
  vec2 p = (vUV - vec2(0.5, 0.52)) * vec2(max(1.0, uAsp), max(1.0, 1.0 / uAsp));
  float r = length(p);
  float breathe = 0.94 + 0.06 * sin(uT * 0.45);
  float core = exp(-r * r * 3.1) * breathe;
  float halo = exp(-r * r * 1.15);
  vec3 edgeCol = vec3(0.012, 0.004, 0.022);
  vec3 midCol  = vec3(0.065, 0.018, 0.072);
  vec3 coreCol = vec3(0.145, 0.036, 0.118);
  vec3 col = mix(edgeCol, midCol, halo);
  col = mix(col, coreCol, core * 0.85);
  float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(col + dither, 1.0);
}`;

// Floating glowing pink & warm-gold pollen dust motes in 3D space
const VS_DUST = `
attribute vec3 aPos, aCol; attribute vec2 aDS;
uniform mat3 uR; uniform float uT, uF, uAsp, uPs;
varying vec4 vC;
void main(){
  float seed = aDS.x, sz = aDS.y;
  float yWrap = mod(aPos.y + uT * (0.045 + 0.065 * seed) + 3.0, 6.0) - 3.0;
  vec3 p = vec3(
    aPos.x + 0.22 * sin(uT * 0.32 + seed * 40.0 + yWrap * 0.8),
    yWrap,
    aPos.z + 0.22 * cos(uT * 0.27 + seed * 31.0 - yWrap * 0.7)
  );
  vec3 q = uR * p;
  float w = 8.0 - q.z;
  float fadeY = smoothstep(-3.0, -2.1, yWrap) * (1.0 - smoothstep(2.1, 3.0, yWrap));
  float twinkle = 0.45 + 0.55 * sin(uT * (1.1 + 1.4 * seed) + seed * 90.0);
  gl_Position = vec4(q.x*uF/uAsp, (q.y + 0.18)*uF, (-q.z*0.12)*w, w);
  gl_PointSize = clamp(uPs * 2.1 * sz * 8.0 / w, 1.5, 18.0);
  vC = vec4(aCol, (0.28 + 0.42 * twinkle) * fadeY);
}`;
const VS_GLOW = `
attribute vec3 aPos, aCol; attribute vec2 aDS;
uniform mat3 uR; uniform float uT, uF, uAsp, uPs;
varying vec4 vC;
vec3 flow(vec3 p, float t){
  return vec3(
    sin(p.y*1.8 + t*0.52) + 0.6*sin(p.z*2.9 + p.x*1.2 + t*0.35),
    sin(p.x*2.1 + t*0.45 + 1.7) + 0.6*sin(p.z*2.6 - t*0.39 + p.y*0.85),
    sin(p.x*2.7 + p.y*1.05 + t*0.41) + 0.6*sin(p.y*2.4 - t*0.49));
}
void main(){
  float seed = aDS.x, sz = aDS.y;
  vec3 p = aPos + 0.042 * flow(aPos, uT);
  vec3 q = uR * p;
  float w = 8.0 - q.z;
  float pulse = 0.78 + 0.22 * sin(uT * (1.3 + 0.9 * fract(seed * 7.3)) + seed * 42.0);
  gl_Position = vec4(q.x*uF/uAsp, (q.y + 0.18)*uF, (-q.z*0.12 - 0.008)*w, w);
  gl_PointSize = clamp(uPs * 17.5 * sz * pulse * 8.0 / w, 10.0, 120.0);
  vC = vec4(aCol, (sz > 1.3 ? 0.42 : 0.74) * pulse);
}`;
const FS_DUST = `
precision mediump float;
varying vec4 vC;
void main(){
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d) * 2.0;
  float glow = exp(-r * r * 3.4) * smoothstep(1.0, 0.15, r);
  gl_FragColor = vec4(vC.rgb, vC.a * glow);
}`;

function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
const fsShader = sh(gl.FRAGMENT_SHADER, FS);
const prog = gl.createProgram();
gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, fsShader);
['aPos', 'aCol', 'aVec', 'aSF'].forEach((n, i) => gl.bindAttribLocation(prog, i, n));
gl.linkProgram(prog);
const loc = { aPos: 0, aCol: 1, aVec: 2, aSF: 3 };
const U = {}; for (const n of ['uR', 'uT', 'uF', 'uAsp', 'uPs', 'uAlpha', 'uBias', 'uHair']) U[n] = gl.getUniformLocation(prog, n);

const bfProg = gl.createProgram();
gl.attachShader(bfProg, sh(gl.VERTEX_SHADER, VS_BF)); gl.attachShader(bfProg, fsShader);
['aPos', 'aCol', 'aVec', 'aSF', 'aWing'].forEach((n, i) => gl.bindAttribLocation(bfProg, i, n));
gl.linkProgram(bfProg);
const bfLoc = { aPos: 0, aCol: 1, aVec: 2, aSF: 3, aWing: 4 };
const bfU = {}; for (const n of ['uR', 'uBMat', 'uBPos', 'uTint', 'uT', 'uF', 'uAsp', 'uPs', 'uAlpha', 'uBias', 'uHair', 'uBScale', 'uFlap', 'uFlapVel']) bfU[n] = gl.getUniformLocation(bfProg, n);

const bgProg = gl.createProgram();
gl.attachShader(bgProg, sh(gl.VERTEX_SHADER, VS_BG)); gl.attachShader(bgProg, sh(gl.FRAGMENT_SHADER, FS_BG));
gl.bindAttribLocation(bgProg, 0, 'aQuad');
gl.linkProgram(bgProg);
const bgU = { uAsp: gl.getUniformLocation(bgProg, 'uAsp'), uT: gl.getUniformLocation(bgProg, 'uT') };

const dustProg = gl.createProgram();
gl.attachShader(dustProg, sh(gl.VERTEX_SHADER, VS_DUST)); gl.attachShader(dustProg, sh(gl.FRAGMENT_SHADER, FS_DUST));
['aPos', 'aCol', 'aDS'].forEach((n, i) => gl.bindAttribLocation(dustProg, i, n));
gl.linkProgram(dustProg);
const dustU = {}; for (const n of ['uR', 'uT', 'uF', 'uAsp', 'uPs']) dustU[n] = gl.getUniformLocation(dustProg, n);

const glowProg = gl.createProgram();
gl.attachShader(glowProg, sh(gl.VERTEX_SHADER, VS_GLOW)); gl.attachShader(glowProg, sh(gl.FRAGMENT_SHADER, FS_DUST));
['aPos', 'aCol', 'aDS'].forEach((n, i) => gl.bindAttribLocation(glowProg, i, n));
gl.linkProgram(glowProg);
const glowU = {}; for (const n of ['uR', 'uT', 'uF', 'uAsp', 'uPs']) glowU[n] = gl.getUniformLocation(glowProg, n);

function buf(arr, stride = 11) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); return { b, n: arr.length / stride }; }
const B = {
  pts: buf(data.pts), hair: buf(data.hair), bfPts: buf(data.bfPts, 13), bfHair: buf(data.bfHair, 13),
  bg: buf([-1, -1, 1, -1, -1, 1, 1, 1], 2),
  dust: buf(data.dust, 8),
  glow: buf(data.glow, 8),
};
function bindBG() {
  for (let i = 1; i <= 4; i++) gl.disableVertexAttribArray(i);
  gl.bindBuffer(gl.ARRAY_BUFFER, B.bg.b);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
}
function bindDust(o = B.dust) {
  for (let i = 3; i <= 4; i++) gl.disableVertexAttribArray(i);
  gl.bindBuffer(gl.ARRAY_BUFFER, o.b); const S = 32;
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, S, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, S, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, S, 24);
}
function bind(o) {
  gl.bindBuffer(gl.ARRAY_BUFFER, o.b); const S = 44;
  gl.disableVertexAttribArray(4);
  gl.enableVertexAttribArray(loc.aPos); gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, S, 0);
  gl.enableVertexAttribArray(loc.aCol); gl.vertexAttribPointer(loc.aCol, 3, gl.FLOAT, false, S, 12);
  gl.enableVertexAttribArray(loc.aVec); gl.vertexAttribPointer(loc.aVec, 3, gl.FLOAT, false, S, 24);
  gl.enableVertexAttribArray(loc.aSF); gl.vertexAttribPointer(loc.aSF, 2, gl.FLOAT, false, S, 36);
}
function bindBF(o) {
  gl.bindBuffer(gl.ARRAY_BUFFER, o.b); const S = 52;
  gl.enableVertexAttribArray(bfLoc.aPos); gl.vertexAttribPointer(bfLoc.aPos, 3, gl.FLOAT, false, S, 0);
  gl.enableVertexAttribArray(bfLoc.aCol); gl.vertexAttribPointer(bfLoc.aCol, 3, gl.FLOAT, false, S, 12);
  gl.enableVertexAttribArray(bfLoc.aVec); gl.vertexAttribPointer(bfLoc.aVec, 3, gl.FLOAT, false, S, 24);
  gl.enableVertexAttribArray(bfLoc.aSF); gl.vertexAttribPointer(bfLoc.aSF, 2, gl.FLOAT, false, S, 36);
  gl.enableVertexAttribArray(bfLoc.aWing); gl.vertexAttribPointer(bfLoc.aWing, 2, gl.FLOAT, false, S, 44);
}

for (const p of [prog, bfProg, bgProg, dustProg, glowProg]) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
}
const points = B.pts.n;

let W = 1, H = 1, maxDpr = opt.maxDpr || 2;
function resize(dprCap) {
  if (dprCap) maxDpr = dprCap;
  const DPR = Math.min(window.devicePixelRatio || 1, maxDpr);
  W = cv.clientWidth || 1; H = cv.clientHeight || 1;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  gl.viewport(0, 0, cv.width, cv.height);
}
resize();

const mouse = { x: 0, y: 0, tx: 0, ty: 0, dragX: 0, dragY: 0, tDragX: 0, tDragY: 0 };
let t = 0;
function hover(x, y) { mouse.tx = x; mouse.ty = y; }          // -1 .. 1 across the scene
function drag(dx, dy) {                                       // movement in CSS pixels
  mouse.tDragX += dx / Math.min(W, H) * 5.2;
  mouse.tDragY = clamp(mouse.tDragY + dy / Math.min(W, H) * 3.8, -1.25, 1.25);
}

function butterflyState(bf, time) {
  const s = time * bf.speed + bf.phase;
  const eps = 0.03;
  const p = bf.pos(s), pPrev = bf.pos(s - eps), pNext = bf.pos(s + eps);
  const fwd = norm([pNext[0] - pPrev[0], pNext[1] - pPrev[1], pNext[2] - pPrev[2]]);
  const acc = [pNext[0] - 2 * p[0] + pPrev[0], pNext[1] - 2 * p[1] + pPrev[1], pNext[2] - 2 * p[2] + pPrev[2]];
  // Wingbeat cycle with natural upstroke/downstroke asymmetry + gentle bob
  const ph = time * bf.flapHz * TAU + bf.flapPh;
  const flap = 0.16 + 0.92 * Math.sin(ph) + 0.14 * Math.sin(2.0 * ph);
  const flapVel = Math.cos(ph) + 0.28 * Math.cos(2.0 * ph);
  const bob = -0.045 * Math.sin(ph - 0.5);
  const pos = [p[0], p[1] + bob, p[2]];
  // Build graceful hovering/fluttering orientation: body pitched nose-up so broad dorsal wings showcase clearly
  let upHint = norm([acc[0] * 14, 0.72 + acc[1] * 6, 0.68 + acc[2] * 12]);
  let right = cross(upHint, fwd);
  if (Math.hypot(...right) < 1e-3) right = [1, 0, 0];
  right = norm(right);
  const baseUp = cross(fwd, right);
  // Natural butterfly flight pitch (~34 deg nose-up)
  const cp = Math.cos(0.58), sp = Math.sin(0.58);
  const pFwd = [fwd[0] * cp + baseUp[0] * sp, fwd[1] * cp + baseUp[1] * sp, fwd[2] * cp + baseUp[2] * sp];
  const pUp  = [baseUp[0] * cp - fwd[0] * sp, baseUp[1] * cp - fwd[1] * sp, baseUp[2] * cp - fwd[2] * sp];
  // Column-major 3x3: columns are right (+X), up (+Y), fwd (+Z)
  const mat = [
    right[0], right[1], right[2],
    pUp[0],   pUp[1],   pUp[2],
    pFwd[0],  pFwd[1],  pFwd[2],
  ];
  return { pos, mat, flap, flapVel };
}

function render(dt) {
  t += dt;
  mouse.x += (mouse.tx - mouse.x) * 0.14; mouse.y += (mouse.ty - mouse.y) * 0.14;
  mouse.dragX += (mouse.tDragX - mouse.dragX) * 0.16; mouse.dragY += (mouse.tDragY - mouse.dragY) * 0.16;
  const ay = Math.sin(t * 0.23) * 0.10 + mouse.x * 1.35 + mouse.dragX;
  const ax = clamp(0.14 + Math.sin(t * 0.17 + 1) * 0.04 + mouse.y * 0.65 + mouse.dragY, -1.35, 1.35);
  const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
  const R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
  const asp = cv.width / cv.height;
  const uFVal = Math.min(8.0 / 3.00, 8.0 * asp / 3.00);
  const uPsVal = Math.max(1.7, Math.min(cv.height, cv.width * 1.2) / 900 * 2.68) * (opt.pointScale || 1);
  const uHairVal = 1.0 + 0.42 * Math.sin(t * 0.55);
  if (opt.onFrame) opt.onFrame(R, t, uFVal, asp);

  gl.depthMask(true);
  gl.clearColor(0.012, 0.004, 0.022, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // 0) Draw deep midnight plum radial vignette background
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false);
  gl.useProgram(bgProg);
  gl.uniform1f(bgU.uAsp, asp); gl.uniform1f(bgU.uT, t);
  bindBG(); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);

  // 1) Draw lily cluster points
  gl.useProgram(prog);
  gl.uniformMatrix3fv(U.uR, false, R);
  gl.uniform1f(U.uT, t); gl.uniform1f(U.uAsp, asp);
  gl.uniform1f(U.uF, uFVal); gl.uniform1f(U.uPs, uPsVal); gl.uniform1f(U.uHair, uHairVal);
  gl.disable(gl.BLEND); gl.depthMask(true);
  gl.uniform1f(U.uAlpha, 1); gl.uniform1f(U.uBias, 0);
  bind(B.pts); gl.drawArrays(gl.POINTS, 0, B.pts.n);

  // 2) Draw pink butterfly points (opaque depth-tested)
  const bfStates = BUTTERFLIES.map(bf => butterflyState(bf, t));
  gl.useProgram(bfProg);
  gl.uniformMatrix3fv(bfU.uR, false, R);
  gl.uniform1f(bfU.uT, t); gl.uniform1f(bfU.uAsp, asp);
  gl.uniform1f(bfU.uF, uFVal); gl.uniform1f(bfU.uPs, uPsVal * 0.96); gl.uniform1f(bfU.uHair, uHairVal);
  gl.uniform1f(bfU.uAlpha, 1); gl.uniform1f(bfU.uBias, 0);
  bindBF(B.bfPts);
  for (let i = 0; i < BUTTERFLIES.length; i++) {
    const bf = BUTTERFLIES[i], st = bfStates[i];
    gl.uniformMatrix3fv(bfU.uBMat, false, st.mat);
    gl.uniform3fv(bfU.uBPos, st.pos);
    gl.uniform3fv(bfU.uTint, bf.tint);
    gl.uniform1f(bfU.uBScale, bf.scale);
    gl.uniform1f(bfU.uFlap, st.flap);
    gl.uniform1f(bfU.uFlapVel, st.flapVel);
    gl.drawArrays(gl.POINTS, 0, B.bfPts.n);
  }

  // 3) Draw lily edge hairs + butterfly edge hairs (blended)
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  gl.useProgram(prog);
  gl.uniform1f(U.uAlpha, 0.68); gl.uniform1f(U.uBias, 0.004);
  bind(B.hair); gl.drawArrays(gl.LINES, 0, B.hair.n);

  gl.useProgram(bfProg);
  gl.uniform1f(bfU.uAlpha, 0.72); gl.uniform1f(bfU.uBias, 0.004);
  bindBF(B.bfHair);
  for (let i = 0; i < BUTTERFLIES.length; i++) {
    const bf = BUTTERFLIES[i], st = bfStates[i];
    gl.uniformMatrix3fv(bfU.uBMat, false, st.mat);
    gl.uniform3fv(bfU.uBPos, st.pos);
    gl.uniform3fv(bfU.uTint, bf.tint);
    gl.uniform1f(bfU.uBScale, bf.scale);
    gl.uniform1f(bfU.uFlap, st.flap);
    gl.uniform1f(bfU.uFlapVel, st.flapVel);
    gl.drawArrays(gl.LINES, 0, B.bfHair.n);
  }

  // 4) Draw glowing miniature lily halos + floating pink/gold pollen dust (additive depth-tested glow)
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
  gl.useProgram(glowProg);
  gl.uniformMatrix3fv(glowU.uR, false, R);
  gl.uniform1f(glowU.uT, t); gl.uniform1f(glowU.uAsp, asp);
  gl.uniform1f(glowU.uF, uFVal); gl.uniform1f(glowU.uPs, uPsVal);
  bindDust(B.glow); gl.drawArrays(gl.POINTS, 0, B.glow.n);

  gl.useProgram(dustProg);
  gl.uniformMatrix3fv(dustU.uR, false, R);
  gl.uniform1f(dustU.uT, t); gl.uniform1f(dustU.uAsp, asp);
  gl.uniform1f(dustU.uF, uFVal); gl.uniform1f(dustU.uPs, uPsVal);
  bindDust(B.dust); gl.drawArrays(gl.POINTS, 0, B.dust.n);

}

/* jump straight to the dragged angle, without advancing the animation */
function settle() { mouse.dragX = mouse.tDragX; mouse.dragY = mouse.tDragY; render(0); }

function destroy() {
  for (const k in B) gl.deleteBuffer(B[k].b);
  for (const p of [prog, bfProg, bgProg, dustProg, glowProg]) {
    for (const s of gl.getAttachedShaders(p) || []) gl.deleteShader(s);
    gl.deleteProgram(p);
  }
  const lose = gl.getExtension('WEBGL_lose_context');
  if (lose) lose.loseContext();
}

return { render, settle, resize, hover, drag, destroy, points };
};
