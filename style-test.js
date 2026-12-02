/* ------------------------------------------------------------------
   STYLE TEST — one corner of the plain drawn with a pen.

   A trial of the drawing method proposed for the homepage. Nothing here
   is found pixel by pixel on the screen (no post-processing):

   - OUTLINES are real strokes. Every hard edge of a solid becomes a thin
     ribbon with its own width: it swells and tapers, overshoots a corner
     a little, wavers like a hand, and is heavier near and finer far.
     Round figures (the wanderer) get their outline from a slightly larger
     ink-coloured shell behind them.
   - HATCHING is hand marks. A sheet of pen strokes is drawn once at load
     in three densities (sparse, doubled, crossed). It is fixed to each
     object's surfaces, so it never swims when the camera moves, and it
     only appears on sides turned away from the light.
   - Everything else is flat colour and empty paper.

   The lines hold still. "Lines: redrawn" swaps between three hand
   variants twice a second, as a hand-animated film would.
------------------------------------------------------------------- */
import * as THREE from "three";
import { makeWanderer } from "./characters.js";

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const FOV = 50, HORIZON = 0.57;
const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 3000);
const CAM = new THREE.Vector3(0, 3.3, 17);
camera.position.copy(CAM);

/* ---------- shared drawing state ---------- */
const shared = {
  uNightK: { value: 0 },
  uRes: { value: new THREE.Vector2(1, 1) },
  uDpr: { value: 1 },
  uBoil: { value: 0 },
  uInkDay: { value: new THREE.Color("#2b2521") },
  uInkNight: { value: new THREE.Color("#ece6dc") },
  uL: { value: new THREE.Vector3(-0.62, 0.62, 0.48).normalize() },   // the light comes from the upper left
  tHatch: { value: null },
};

/* ---------- the sheet of hand marks ----------
   Three nested layers in one texture: red = sparse strokes, green = the
   same with a second row between, blue = green plus strokes across. */
const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const makeHatch = () => {
  const S = 512, rnd = mulberry(11);
  const sheet = () => { const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, S, S); g.fillStyle = "#fff"; return { c, g }; };
  // one pen stroke: a thin shape that swells in the middle, tapers at both ends and bends slightly
  const stroke = (g, x, y, len, ang, w) => {
    const n = 16, up = [], down = [], bend = (rnd() - 0.5) * 0.05 * len, lift = 0.75 + rnd() * 0.5;
    for (let i = 0; i <= n; i++) {
      const t = i / n, px = t * len, py = bend * Math.sin(Math.PI * t) + (rnd() - 0.5) * 0.35;
      const hw = w * lift * (0.12 + 0.88 * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * t)), 0.5));
      up.push([px, py - hw]); down.push([px, py + hw]);
    }
    const c = Math.cos(ang), s = Math.sin(ang);
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      g.beginPath();
      [...up, ...down.reverse()].forEach(([px, py], i) => { const X = x + ox + px * c - py * s, Y = y + oy + px * s + py * c; i ? g.lineTo(X, Y) : g.moveTo(X, Y); });
      down.reverse();
      g.fill();
    }
  };
  // rows of strokes butted end to end with small gaps, like long hatch lines made in several pulls
  const rows = (g, spacing, offset, w, fill) => {
    for (let y = offset; y < S; y += spacing) {
      let x = -rnd() * 120;
      while (x < S) {
        const len = 46 + rnd() * 150;
        if (rnd() < fill) stroke(g, x, y + (rnd() - 0.5) * spacing * 0.22, len, (rnd() - 0.5) * 0.045, w);
        x += len + 5 + rnd() * 34;
      }
    }
  };
  const a = sheet(), b = sheet(), c = sheet(), x = sheet();
  rows(a.g, 32, 8, 1.55, 0.86);
  b.g.drawImage(a.c, 0, 0); rows(b.g, 32, 24, 1.4, 0.9);
  rows(x.g, 32, 16, 1.4, 0.88);
  c.g.drawImage(b.c, 0, 0);
  c.g.globalCompositeOperation = "lighter";
  c.g.translate(S / 2, S / 2); c.g.rotate(Math.PI / 2 - 0.12); c.g.translate(-S / 2, -S / 2);
  for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) c.g.drawImage(x.c, ox, oy);
  const out = sheet(), img = out.g.getImageData(0, 0, S, S);
  const da = a.g.getImageData(0, 0, S, S).data, db = b.g.getImageData(0, 0, S, S).data, dc = c.g.getImageData(0, 0, S, S).data;
  for (let i = 0; i < img.data.length; i += 4) { img.data[i] = da[i]; img.data[i + 1] = db[i]; img.data[i + 2] = dc[i]; img.data[i + 3] = 255; }
  out.g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(out.c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
};
shared.tHatch.value = makeHatch();

/* ---------- fills: flat colour, a cooler flat on the shadow side, hand hatching on top ---------- */
const pair = (spec) => {
  if (Array.isArray(spec)) return spec;
  const m = /light-dark\(\s*([^,]+),\s*([^)]+)\)/.exec(spec);
  return m ? [m[1].trim(), m[2].trim()] : [spec, spec];
};
const fills = [];
const FILL_VERT = `
  varying vec3 vOP, vON, vWN, vWP;
  void main() {
    vOP = position; vON = normal;
    vWN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWP = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const FILL_FRAG = `
  uniform vec3 uDay, uNight, uInkDay, uInkNight, uL, uOrigin;
  uniform float uNightK, uScale, uTone, uBill, uAngle, uFade, uShade;
  uniform sampler2D tHatch;
  varying vec3 vOP, vON, vWN, vWP;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  void main() {
    vec3 wn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0);
    float lit = dot(wn, uL);
    float shade = smoothstep(0.08, -0.12, lit);
    vec3 col = mix(uDay, uNight, uNightK);
    col = mix(col, col * mix(vec3(0.80, 0.87, 0.94), vec3(0.72, 0.74, 0.86), uNightK), shade * uShade);
    // how dark this spot should be drawn: shadow sides, darker toward the ground, with a ragged edge
    float d = uTone;
    if (d < 0.0) {
      float low = 1.0 - smoothstep(0.0, max(uFade, 0.001), vWP.y);
      d = shade * (0.40 + 0.34 * low) + (noise(vOP * 1.3) - 0.5) * 0.16 * shade;
    }
    vec2 uv;
    if (uBill > 0.5) uv = vWP.xy - uOrigin.xy;               // small figures: fixed to the figure, facing the page
    else {
      vec3 an = abs(vON);
      uv = an.x > an.y && an.x > an.z ? vOP.zy : (an.y > an.z ? vOP.xz : vOP.xy);
    }
    float c = cos(uAngle), s = sin(uAngle);
    uv = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y) * uScale;
    vec3 h = smoothstep(0.30, 0.62, texture2D(tHatch, uv).rgb);   // keep the pen marks crisp
    float ink = max(max(smoothstep(0.26, 0.34, d) * h.r, smoothstep(0.50, 0.58, d) * h.g), smoothstep(0.74, 0.82, d) * h.b);
    col = mix(col, mix(uInkDay, uInkNight, uNightK), ink * 0.9);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;
/* opts: tone (fixed darkness 0..1, or -1 = from the light), bill (fixed to a figure), angle of the strokes,
   fade (height over which the hatching thins out), dist (how far the thing is: sets the stroke size) */
const flat = (spec, { tone = -1, bill = false, origin = null, angle = 0.95, fade = 3, dist = 20, shade = 1, ...extra } = {}) => {
  const [day, night] = pair(spec);
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uDay: { value: new THREE.Color(day) }, uNight: { value: new THREE.Color(night) },
      uScale: { value: 1 }, uTone: { value: tone }, uBill: { value: bill ? 1 : 0 }, uAngle: { value: angle },
      uFade: { value: fade }, uShade: { value: shade }, uOrigin: { value: origin || new THREE.Vector3() },
    },
    vertexShader: FILL_VERT, fragmentShader: FILL_FRAG,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...extra,
  });
  m.userData.dist = dist;
  fills.push(m);
  return m;
};

/* ---------- strokes: every line is a ribbon with a width of its own ---------- */
const STROKE_VERT = `
  attribute vec3 aA, aB;
  attribute float aT, aSide, aSeed, aLen;
  uniform vec2 uRes;
  uniform float uWidth, uDpr, uBoil, uOver, uWob;
  varying float vD, vW, vAlong, vSeed;
  float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
  void main() {
    float seed = aSeed + uBoil * 7.31;
    vec3 dir3 = normalize(aB - aA);
    // the pen runs a little past each end, never by the same amount twice
    vec3 A = aA - dir3 * uOver * (0.3 + 1.4 * h1(seed)), B = aB + dir3 * uOver * (0.3 + 1.4 * h1(seed + 3.0));
    vec4 ca = projectionMatrix * modelViewMatrix * vec4(A, 1.0), cb = projectionMatrix * modelViewMatrix * vec4(B, 1.0);
    vec2 sa = ca.xy / ca.w * uRes * 0.5, sb = cb.xy / cb.w * uRes * 0.5;
    vec2 dir = normalize(sb - sa + vec2(1e-4)), n = vec2(-dir.y, dir.x);
    vec4 c = mix(ca, cb, aT);
    float near = clamp(22.0 / c.w, 0.42, 1.5);                        // heavier near, finer far
    float breathe = 0.74 + 0.52 * n1(seed * 13.0 + aT * aLen * 0.6);   // the line swells and thins along its way
    float ends = smoothstep(0.0, 0.08, aT) * smoothstep(0.0, 0.08, 1.0 - aT);
    float w = uWidth * near * uDpr * breathe * (0.3 + 0.7 * ends);
    float wob = (n1(seed * 29.0 + aT * aLen * 0.4) - 0.5) * 2.0 * uWob * uDpr * near * sin(3.14159 * aT);
    c.xy += n * (aSide * (w + 1.0) + wob) / (uRes * 0.5) * c.w;
    gl_Position = c;
    vD = aSide * (w + 1.0); vW = w; vAlong = aT * aLen; vSeed = seed;
  }`;
const STROKE_FRAG = `
  uniform vec3 uInkDay, uInkNight; uniform float uNightK, uBreak, uOpacity;
  varying float vD, vW, vAlong, vSeed;
  float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
  void main() {
    float a = clamp(vW + 0.5 - abs(vD), 0.0, 1.0);                     // a soft edge half a pixel wide
    a *= 1.0 - uBreak * smoothstep(0.70, 0.78, n1(vSeed * 5.0 + vAlong * 0.9));   // the pen lifts now and then
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uInkDay, uInkNight, uNightK), a * uOpacity);
    #include <colorspace_fragment>
  }`;
const strokeMats = new Map();
const strokeMat = ({ width = 0.85, breaks = 0, over = 0.07, wob = 1.1, opacity = 1 } = {}) => {
  const key = [width, breaks, over, wob, opacity].join();
  if (!strokeMats.has(key)) strokeMats.set(key, new THREE.ShaderMaterial({
    uniforms: { ...shared, uWidth: { value: width }, uBreak: { value: breaks }, uOver: { value: over }, uWob: { value: wob }, uOpacity: { value: opacity } },
    vertexShader: STROKE_VERT, fragmentShader: STROKE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  return strokeMats.get(key);
};
let strokeSeed = 1;
/* segs: flat list of pairs of points [ax, ay, az, bx, by, bz, …] */
const strokes = (segs, opts) => {
  const A = [], B = [], T = [], side = [], seed = [], len = [], index = [];
  let v = 0;
  for (let i = 0; i < segs.length; i += 6) {
    const a = segs.slice(i, i + 3), b = segs.slice(i + 3, i + 6), L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (L < 1e-5) continue;
    const n = Math.max(4, Math.min(64, Math.ceil(L * 2.5))), sd = (strokeSeed += 0.618);
    for (let k = 0; k <= n; k++) for (const s of [-1, 1]) { A.push(...a); B.push(...b); T.push(k / n); side.push(s); seed.push(sd); len.push(L); }
    for (let k = 0; k < n; k++) { const o = v + k * 2; index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    v += (n + 1) * 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(A, 3));   // unused by the shader; keeps three's bounds happy
  g.setAttribute("aA", new THREE.Float32BufferAttribute(A, 3));
  g.setAttribute("aB", new THREE.Float32BufferAttribute(B, 3));
  for (const [name, arr] of [["aT", T], ["aSide", side], ["aSeed", seed], ["aLen", len]]) g.setAttribute(name, new THREE.Float32BufferAttribute(arr, 1));
  g.setIndex(index);
  const m = new THREE.Mesh(g, strokeMat(opts));
  m.frustumCulled = false;
  return m;
};
// the hard edges of a solid, as strokes that travel with it
const outline = (mesh, opts) => {
  const e = new THREE.EdgesGeometry(mesh.geometry, 20);
  mesh.add(strokes(Array.from(e.attributes.position.array), opts));
  return mesh;
};
const chain = (pts) => { const s = []; for (let i = 0; i < pts.length - 1; i++) s.push(...pts[i], ...pts[i + 1]); return s; };

/* round figures: a slightly larger ink shell behind the form draws its outline */
const shellMat = new THREE.ShaderMaterial({
  uniforms: { ...shared, uWidth: { value: 1.7 } },
  side: THREE.BackSide,
  vertexShader: `
    uniform vec2 uRes; uniform float uWidth, uDpr;
    float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    void main() {
      vec4 c = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      vec3 nv = normalMatrix * normal;
      vec2 n = normalize(nv.xy + vec2(1e-5));
      float near = clamp(22.0 / c.w, 0.42, 1.5);
      float w = uWidth * near * uDpr * (0.85 + 0.3 * sin(position.y * 9.0 + position.x * 7.0));
      c.xy += n * w / (uRes * 0.5) * c.w;
      gl_Position = c;
    }`,
  fragmentShader: `
    uniform vec3 uInkDay, uInkNight; uniform float uNightK;
    void main() {
      gl_FragColor = vec4(mix(uInkDay, uInkNight, uNightK), 1.0);
      #include <colorspace_fragment>
    }`,
});
const shell = (mesh) => { const s = new THREE.Mesh(mesh.geometry, shellMat); s.frustumCulled = false; mesh.add(s); };

/* ---------- the ground and the far country ---------- */
const SUN = [0.62, 0.3];   // where a shadow falls, per unit of height (x, z)
const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), flat(["#f1e4c6", "#3a3956"], { tone: 0, polygonOffset: false, depthWrite: false }));
ground.rotation.x = -Math.PI / 2;
ground.renderOrder = -3;
scene.add(ground);

const hull = pts => {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
// a cast shadow: a flat darker shape on the ground, hatched along the light
const shadowOf = (footprint, h, dist) => {
  const pts = hull([...footprint, ...footprint.map(([x, z]) => [x + h * SUN[0], z + h * SUN[1]])]);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))),
    flat(["#dccba6", "#2b2a44"], { tone: 0.44, angle: 1.22, dist: dist * 0.4, polygonOffset: false, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.01;
  m.renderOrder = -2;
  scene.add(m);
  return m;
};

// two ranges of mesas, the farther one paler: depth by colour, not by blur
const range = (pts, z, colours, lineOpts) => {
  const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))), flat(colours, { tone: 0, shade: 0 }));
  m.position.z = z;
  m.add(strokes(chain(pts.slice(1, -1).map(([x, y]) => [x, y, 0.5])), lineOpts));
  scene.add(m);
};
range([[-900, 0], [-900, 30], [-640, 30], [-600, 52], [-380, 52], [-350, 38], [-120, 38], [-90, 64], [150, 64], [185, 44], [420, 44], [450, 26], [900, 26], [900, 0]],
  -620, ["#cfe0e2", "#46528a"], { width: 1.1, over: 0, wob: 0.8, breaks: 0 });
range([[-700, 0], [-700, 16], [-430, 16], [-400, 34], [-250, 34], [-225, 22], [60, 22], [95, 46], [260, 46], [290, 30], [520, 30], [545, 14], [700, 14], [700, 0]],
  -400, ["#a9c0d2", "#39446f"], { width: 1.5, over: 0, wob: 0.9, breaks: 0 });

/* ---------- a standing stone: tapered, leaning, older than it looks ---------- */
const standingStone = ({ x, z, w, d, h, lean = 0, taper = 0.84, turn = 0, marks = true }) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > h * 0.5) { p.setX(i, p.getX(i) * taper + lean); p.setZ(i, p.getZ(i) * (taper + 0.04)); }
  g.computeVertexNormals();
  const dist = Math.hypot(x - CAM.x, z - CAM.z);
  const mesh = new THREE.Mesh(g, flat(["#e4edf1", "#5a66a0"], { dist, fade: h * 0.55 }));
  mesh.position.set(x, 0, z);
  mesh.rotation.y = turn;
  outline(mesh, { width: 0.95, over: 0.09, wob: 1.2 });
  if (marks) {
    // carved notches and a crack on the face turned to us: thinner, broken lines
    const f = d / 2 + 0.02, s = [];
    s.push(-w * 0.26, h * 0.80, f * 0.9, -w * 0.26, h * 0.66, f * 0.92, -w * 0.26, h * 0.5, f * 0.95, -w * 0.26, h * 0.44, f * 0.96);
    s.push(...chain([[w * 0.16, h * 0.30, f * 0.97], [w * 0.22, h * 0.22, f * 0.98], [w * 0.14, h * 0.13, f * 0.99], [w * 0.2, h * 0.04, f]]));
    mesh.add(strokes(s, { width: 0.6, over: 0.02, wob: 0.7, breaks: 0.3 }));
  }
  scene.add(mesh);
  const c = Math.cos(turn), sn = Math.sin(turn);
  const foot = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [x + a * c + b * sn, z - a * sn + b * c]);
  shadowOf(foot, h * 0.94, dist);
  return mesh;
};
standingStone({ x: -6.6, z: -5.5, w: 2.7, d: 2.3, h: 8.6, lean: 0.22, turn: -0.42 });
standingStone({ x: -10.5, z: -30, w: 2.6, d: 2.2, h: 6.2, lean: -0.15, taper: 0.9, turn: -0.08, marks: false });
standingStone({ x: 5.5, z: -52, w: 2.6, d: 2.2, h: 7.4, lean: 0.1, turn: 0.05, marks: false });
// a fallen piece, half sunk in the sand
{
  const g = new THREE.BoxGeometry(2.4, 0.9, 1.3);
  const mesh = new THREE.Mesh(g, flat(["#e4edf1", "#5a66a0"], { dist: 20, fade: 0.8 }));
  mesh.position.set(-2.6, 0.22, -3.4);
  mesh.rotation.set(0.05, 0.5, -0.16);
  outline(mesh, { width: 0.9, over: 0.06, wob: 1 });
  scene.add(mesh);
  shadowOf([[-3.7, -4.2], [-1.4, -3.3], [-1.6, -2.7], [-3.8, -3.6]], 0.7, 20);
}

/* ---------- the cottage ---------- */
{
  const X = 7.2, Z = -8.5, TURN = -0.5, dist = Math.hypot(X - CAM.x, Z - CAM.z);
  const g = new THREE.Group();
  g.position.set(X, 0, Z);
  g.rotation.y = TURN;
  scene.add(g);
  const W = 5.4, D = 4.4, BASE = 1.1, WALL = 5.6, RIDGE = 8.1, x0 = -W / 2, x1 = W / 2, z1 = D / 2;
  const wall = { width: 0.95, over: 0.08, wob: 1.1 }, fine = { width: 0.55, over: 0.03, wob: 0.8, breaks: 0.35 };
  const stone = outline(new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, BASE, D + 0.2), flat(["#dfeaf0", "#5a66a0"], { dist, fade: 1.2 })), wall);
  stone.position.y = BASE / 2;
  const wood = outline(new THREE.Mesh(new THREE.BoxGeometry(W, WALL - BASE, D), flat(["#f8dcbb", "#b88d8f"], { dist, fade: 4.5 })), wall);
  wood.position.y = BASE + (WALL - BASE) / 2;
  const gable = new THREE.Shape([new THREE.Vector2(-D / 2 - 0.4, 0), new THREE.Vector2(D / 2 + 0.4, 0), new THREE.Vector2(0, RIDGE - WALL)]);
  const roof = outline(new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: W + 0.7, bevelEnabled: false }), flat(["#ec9d86", "#8f5f86"], { dist, fade: 0, angle: 0.2 })), wall);
  roof.rotation.y = -Math.PI / 2;
  roof.position.set(x1 + 0.35, WALL, 0);
  const chimney = outline(new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.7, 0.7), flat(["#dfeaf0", "#5a66a0"], { dist, fade: 0 })), { ...wall, over: 0.04 });
  chimney.position.set(0.9, RIDGE - 0.1, -0.5);
  g.add(stone, wood, roof, chimney);
  for (let i = 0; i < 2; i++) {
    const st = outline(new THREE.Mesh(new THREE.BoxGeometry(1.5 - i * 0.25, BASE / 2 * (i + 1), 0.5), flat(["#dfeaf0", "#5a66a0"], { dist, fade: 1 })), { ...wall, over: 0.03 });
    st.position.set(-0.9, BASE / 4 * (i + 1), z1 + 1.0 - i * 0.5);
    g.add(st);
  }
  // planks, tin roof lines, window and door frames: the thin pen
  const f = z1 + 0.02, s = [];
  for (let y = BASE + 0.5; y < WALL - 0.2; y += 0.5) s.push(x0 + 0.05, y, f, x1 - 0.05, y, f);
  const slope = (t) => [RIDGE - 0.03 - t * (RIDGE - WALL), 0.03 + t * (D / 2 + 0.37)];   // a point down the front slope: [y, z]
  for (let x = x0 - 0.1; x < x1 + 0.3; x += 0.45) { const [ya, za] = slope(0.04), [yb, zb] = slope(0.97); s.push(x, ya, za, x, yb, zb); }
  g.add(strokes(s, fine));
  const frames = [], panes = [];
  const pane = (cx, cy, w, h, colours) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(colours, { tone: 0, shade: 0, polygonOffset: false, dist }));
    m.position.set(cx, cy, z1 + 0.04);
    g.add(m);
    panes.push(m);
    const a = cx - w / 2, b = cx + w / 2, c = cy - h / 2, d = cy + h / 2, z = z1 + 0.07;
    frames.push(a, c, z, b, c, z, b, c, z, b, d, z, b, d, z, a, d, z, a, d, z, a, c, z);
    return [a, b, c, d, z];
  };
  for (const [cx, cy, w, h] of [[-1.5, 4.0, 1.0, 1.2], [1.3, 4.0, 1.3, 1.2], [1.3, 2.1, 1.3, 1.1]]) {
    const [a, b, c, d, z] = pane(cx, cy, w, h, ["#fdfcfa", "#f6d98a"]);   // lit from inside at night
    frames.push(cx, c, z, cx, d, z, a, cy, z, b, cy, z);
  }
  pane(-0.9, BASE + 1.0, 0.95, 2.0, ["#c3d4df", "#39446f"]);
  panes[panes.length - 1].material.userData.dist *= 1.7;        // finer marks in the small doorway
  panes[panes.length - 1].material.uniforms.uTone.value = 0.9;   // the dark doorway: the one place the hatching crosses
  g.add(strokes(frames, { width: 0.75, over: 0.04, wob: 0.6 }));
  const c = Math.cos(TURN), sn = Math.sin(TURN);
  shadowOf([[x0, -D / 2], [x1, -D / 2], [x1, D / 2], [x0, D / 2]].map(([a, b]) => [X + a * c + b * sn, Z - a * sn + b * c]), RIDGE * 0.9, dist);
}

/* ---------- the wanderer ---------- */
const origin = new THREE.Vector3();
const wanderer = makeWanderer({ flat: (spec) => flat(spec, { bill: true, origin, dist: 17, angle: 1.05, fade: 0.01 }), reduceMotion });
for (const m of wanderer.solids) shell(m);
scene.add(wanderer.group);
{
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 28), flat(["#dccba6", "#2b2a44"], { tone: 0.44, angle: 1.22, dist: 7, polygonOffset: false, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2;
  sh.rotation.z = -Math.atan2(SUN[1], SUN[0]);
  sh.scale.set(1.9, 0.6, 1);
  sh.position.set(0.62, 0.012, 0.3);
  sh.renderOrder = -2;
  wanderer.group.add(sh);
}

/* ---------- the pen on the sand: flecks, pebbles, a few dots near the things that stand there ---------- */
{
  const rnd = mulberry(5), s = [], dots = [];
  const fleck = (x, z) => { const l = 0.25 + rnd() * 0.9; s.push(x, 0.02, z, x + l, 0.02, z + (rnd() - 0.5) * 0.04); if (rnd() > 0.6) s.push(x + l * 0.3, 0.02, z + 0.22, x + l * 0.85, 0.02, z + 0.22); };
  for (let i = 0; i < 150; i++) { const z = 8 - Math.pow(rnd(), 1.6) * 150; fleck((rnd() - 0.5) * (50 - z * 1.2), z); }
  // stipple gathers at the foot of things, on their shadow side
  const cluster = (cx, cz, r, n) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, q = Math.pow(rnd(), 0.7) * r, x = cx + Math.cos(a) * q * 1.6, z = cz + Math.sin(a) * q * 0.7; dots.push(x, 0.02, z, x + 0.05, 0.02, z); } };
  cluster(-4.2, -4.6, 1.8, 34); cluster(11.5, -7.5, 2.2, 36); cluster(-1.4, -2.6, 0.9, 14); cluster(1.5, 1.2, 1.3, 12);
  scene.add(strokes(s, { width: 0.6, over: 0, wob: 0.5, opacity: 0.55 }));
  scene.add(strokes(dots, { width: 0.8, over: 0.02, wob: 0, opacity: 0.8 }));
  // a pebble or two: small closed shapes with a shadow dash
  for (const [x, z, r] of [[2.8, 3.2, 0.22], [-3.2, 4.6, 0.16], [4.4, -1.5, 0.2], [-8.5, 1.5, 0.26]]) {
    const pts = []; for (let i = 0; i <= 7; i++) { const a = i / 7 * 6.283; pts.push([x + Math.cos(a) * r * (0.8 + rnd() * 0.4), 0.02, z + Math.sin(a) * r * 0.45]); }
    scene.add(strokes([...chain(pts), x + r * 0.9, 0.02, z + r * 0.35, x + r * 2.2, 0.02, z + r * 0.5], { width: 0.6, over: 0.01, wob: 0.3 }));
  }
}

/* ---------- sizing ---------- */
const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const resize = () => {
  const w = innerWidth, h = innerHeight, dpr = renderer.getPixelRatio();
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = Math.min(74, Math.max(FOV, THREE.MathUtils.radToDeg(2 * Math.atan(tanHalf * 1.25 / camera.aspect))));
  camera.setViewOffset(w, h, 0, -(HORIZON - 0.5) * h, w, h);   // shift the lens, don't tilt: uprights stay upright
  camera.updateProjectionMatrix();
  shared.uRes.value.set(w * dpr, h * dpr);
  shared.uDpr.value = dpr;
  // keep the hand marks the same size on the page, however far away the thing is
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  for (const m of fills) m.uniforms.uScale.value = 2.1 * h / (1024 * t * m.userData.dist);
};
addEventListener("resize", resize);
resize();

/* ---------- the switches ---------- */
let night = false, boil = false, drift = !reduceMotion, walking = !reduceMotion;
const btn = (id, fn) => document.getElementById(id).addEventListener("click", e => { e.currentTarget.textContent = fn(); });
btn("b-night", () => { night = !night; document.body.classList.toggle("night", night); return night ? "Day" : "Night"; });
btn("b-boil", () => { boil = !boil; return boil ? "Lines: redrawn" : "Lines: still"; });
btn("b-drift", () => { drift = !drift; return drift ? "Camera: drifting" : "Camera: still"; });
btn("b-walk", () => { walking = !walking; return walking ? "Wanderer: walking" : "Wanderer: standing"; });
document.getElementById("b-drift").textContent = drift ? "Camera: drifting" : "Camera: still";
document.getElementById("b-walk").textContent = walking ? "Wanderer: walking" : "Wanderer: standing";
const q = new URLSearchParams(location.search);   // ?night, ?still: for taking pictures
if (q.has("night")) document.getElementById("b-night").click();
if (q.has("still")) { drift = false; walking = false; }

/* ---------- loop ---------- */
let last = performance.now(), t = 0, camT = 0, walkT = 0;
const pos = wanderer.group.position;
pos.set(0.4, 0, 0.5);
wanderer.setHeading(-0.6);
const frame = (now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now; t += dt;
  shared.uNightK.value += ((night ? 1 : 0) - shared.uNightK.value) * (1 - Math.exp(-dt * 2.2));
  shared.uBoil.value = boil ? Math.floor(t * 2) % 3 : 0;
  if (drift) camT += dt;
  camera.position.set(CAM.x + Math.sin(camT * 0.22) * 3.2, CAM.y, CAM.z + Math.cos(camT * 0.17) * 1.6 - 1.6);
  // the wanderer strolls a slow loop in front of the stone
  let dx = 0, dz = 0, moved = 0;
  if (walking) {
    walkT += dt;
    const a = walkT * 0.42, nx = 0.4 + Math.sin(a) * 3.4, nz = 0.5 + Math.sin(a * 2) * 1.5;
    dx = nx - pos.x; dz = nz - pos.z; moved = Math.hypot(dx, dz);
    pos.x = nx; pos.z = nz;
  }
  origin.copy(pos);
  wanderer.update(dt, t, walking && moved > 1e-5, dx, dz, moved);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
