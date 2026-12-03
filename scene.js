/* ------------------------------------------------------------------
   HOMEPAGE SCENE — the inked plain at dusk, as a place you can walk.
   Click the ground to walk there. Each monolith is a project from
   projects.js: gold ones open their page, the rest are placeholders.
------------------------------------------------------------------- */
import * as THREE from "three";
import { projects } from "./projects.js";
import { progress, returning, save, reset } from "./progress.js";
import { createPen } from "./pen.js";
import { makeWanderer, makeRabbit } from "./characters.js";

/* layout — tweak freely */
const WORLD = 1750;        // you can walk this far from the start in every direction (~5 min at WALK_SPEED)
const PAIRS = Math.floor((WORLD - 20) / 36) + 1; // monoliths per side: the rows run all the way to the mountain in the north
const SPACING = 36;        // distance between pairs
const FIRST_Z = -1;         // z of the front pair
const AVENUE = 18;         // half width of the path between the rows
const STONE_W = 3.2;       // stone width/depth
const WALK_SPEED = 5.5;    // units per second
const CAM_Y = 4.2;
let camBack = 32;          // set in resize(): further back on tall phone screens
const HORIZON = 0.6;     // where the horizon sits, from the top of the screen (0–1)
const GOLD = "#f2cf7a";

const stage = document.getElementById("stage");
const tag = document.getElementById("tag");
const hint = document.getElementById("hint");
const veil = document.getElementById("veil");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(pointer: coarse)").matches;
if (touch) hint.textContent = "Tap the ground to walk. Golden stones open a project.";
if (returning) hint.classList.add("gone"); // you have been here before

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch (e) {
  document.body.classList.add("no-gl");
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
// the pen (pen.js): every outline is a stroke of its own, shade sides and shadows carry hand hatching
const pen = createPen(renderer);
// near clip, like a game engine's: solid things (stones, the trunk, the cottage) closer to the lens
// than NEAR_CLIP are cut away, so nothing you walk past can block the view of the walker.
// The camera always looks straight north, so one plane facing north does it; the ground isn't clipped.
renderer.localClippingEnabled = true;
const nearClip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
const clipped = [];
const clip = (obj) => { obj.traverse(o => { if (o.material) for (const m of [].concat(o.material)) { m.clippingPlanes = [nearClip]; clipped.push(m); } }); return obj; };
stage.prepend(renderer.domElement);

/* ---------- colours come from the site's CSS tokens (light + dark) ---------- */
const probe = document.createElement("i");
probe.style.display = "none";
document.body.append(probe);
// every colour is read twice: once as the light (day) palette, once as the dark (night) one
const tinted = [];
const token = (name, scheme = "light") => {
  probe.style.colorScheme = scheme;
  probe.style.color = name.startsWith("#") || name.includes("(") ? name : `var(--${name})`;
  return getComputedStyle(probe).color;
};
const tint = (mat, name) => {
  const e = { mat, day: new THREE.Color(token(name, "light")), night: new THREE.Color(token(name, "dark")) };
  // ink turns from dark to light at night; blending it slowly would make every line fade out at dusk,
  // so colours that swap from dark to light (or back) change quickly in the middle of the dusk instead
  e.swap = Math.abs(e.day.getHSL({}).l - e.night.getHSL({}).l) > 0.45;
  tinted.push(e);
  mat.color.copy(e.day);
  return mat;
};

const flat = (name, extra = {}) => tint(new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...extra }), name);
// a face that is hatched where the light (from the left) doesn't reach it
const shaded = (name, extra) => pen.hatch(flat(name, extra));
// a dark opening (a doorway, a hollow): the one place the hatching crosses
const hollow = (name, extra) => pen.hatch(flat(name, extra), { tone: 0.9, scale: 1.4 });
// round figures: two flat tones and no marks
const figure = (name, extra = {}) => pen.hatch(flat(name, { polygonOffset: false, ...extra }), { marks: false, round: true });
// ink for marks that mean shade: it stays dark at night
const SHADE_INK = "light-dark(#2b2521, #141c3a)";
/* lines: width is in CSS pixels at full weight (things further away are drawn finer).
   OUTLINE is the firm line around solid things, FINE the thin broken one for surface detail. */
const OUTLINE = { over: 0.09, wob: 1.2 }, FINE = { over: 0.02, wob: 0.7, breaks: 0.35 };
const inkLine = (name, width = 1.9, extra = OUTLINE) => tint(pen.strokeMat({ width, ...extra }), name);
const lines = (segs, mat, opts) => pen.strokes(segs, mat, opts);
// the faintest lines of the plain: its converging lines and the pebble marks
const GROUND_LINE_W = 1.1, MARK_W = 1.2;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 1, 6000); // near 1, not 0.1: much finer depth, so close lines don't flicker
scene.add(camera);

/* ---------- ground, avenue lines, distant mesas (follow the camera = feel endless) ---------- */
const far = new THREE.Group();
scene.add(far);
// the ground is drawn first and never hides anything, so shadows and lines on it can't flicker
const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), flat("ochre", { polygonOffset: false, depthWrite: false }));
ground.rotation.x = -Math.PI / 2;
ground.renderOrder = -1;
far.add(ground);

const MESA_Z = -1500;
const mesa = [[-4200, 0], [-4200, 40], [-2600, 40], [-2520, 70], [-1980, 70], [-1900, 40], [-1150, 40], [-1100, 58], [-760, 58], [-720, 40],
  [-260, 40], [-230, 52], [120, 52], [150, 40], [520, 40], [560, 62], [900, 62], [940, 40], [1500, 40], [1580, 82], [2150, 82], [2220, 40], [4200, 40], [4200, 0]];
const mesaShape = new THREE.Shape(mesa.map(([x, y]) => new THREE.Vector2(x, y - 4)));
const mesaMesh = new THREE.Mesh(new THREE.ShapeGeometry(mesaShape), flat("lav"));
mesaMesh.position.z = MESA_Z;
far.add(mesaMesh);
const mesaSegs = [];
for (let i = 1; i < mesa.length - 2; i++) mesaSegs.push(mesa[i][0], mesa[i][1] - 4, MESA_Z + 0.5, mesa[i + 1][0], mesa[i + 1][1] - 4, MESA_Z + 0.5);
// far lines are divided coarsely: they are small on the page, and a waver every few pixels would fray them
far.add(lines(mesaSegs, inkLine("ink", 1.3, { over: 0, wob: 0.7, breaks: 0.15, opacity: 0.85 }), { sub: 0.03 }));

// the converging lines on the ground are world-fixed. They lead away from you, so they are laid in short pieces:
// a long piece that runs from your feet into the distance cannot keep an even weight
const groundSegs = [];
for (const x of [-210, -84, -38, -7, 7, 38, 84, 210]) for (let z = WORLD + 60; z > -WORLD - 200; z -= 80) groundSegs.push(x, 0.01, z, x, 0.01, Math.max(z - 80, -WORLD - 200));
scene.add(lines(groundSegs, inkLine("ink", GROUND_LINE_W, { over: 0, wob: 0, opacity: 0.4 }), { sub: 0.15 }));

// little ink marks (pebbles, cracks) scattered over the plain. Only the tiles around the camera
// are built, from a fixed pattern, so the plain looks the same each time you pass.
const TILE = 80, TILE_R = 3, MARKS_PER_TILE = 12;
const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const marks = lines([], inkLine("ink", MARK_W, { over: 0, wob: 0.5, opacity: 0.7 }), { byPlace: true });
marks.material.depthWrite = false;   // they lie flat on the ground: two marks close together must not cut pieces out of each other
scene.add(marks);
let markTile = null;
const buildMarks = (cx, cz) => {
  const tx = Math.floor(cx / TILE), tz = Math.floor(cz / TILE), key = tx + "," + tz;
  if (key === markTile) return;
  markTile = key;
  const segs = [];
  for (let i = -TILE_R; i <= TILE_R; i++) for (let j = -TILE_R; j <= TILE_R; j++) {
    const gx = tx + i, gz = tz + j;
    for (let m = 0; m < MARKS_PER_TILE; m++) {
      const x = (gx + hash(gx, gz, m * 3)) * TILE, z = (gz + hash(gx, gz, m * 3 + 1)) * TILE;
      if (Math.abs(x) < AVENUE + 6 && z < 12 && z > FIRST_Z - PAIRS * SPACING - 10) continue; // keep the avenue clean
      const r = hash(gx, gz, m * 3 + 2), len = 0.5 + r * 1.4;
      segs.push(x, 0.02, z, x + len, 0.02, z);
      if (r > 0.6) segs.push(x + len * 0.3, 0.02, z + 0.35, x + len * 0.9, 0.02, z + 0.35);
    }
  }
  pen.setSegs(marks, segs);
};

/* ---------- sky: planet, ring, wisps — fixed to the view like a painted backdrop ---------- */
const sky = new THREE.Group();
camera.add(sky);
const circleSegs = (rx, ry, n = 96, rot = 0, oy = 0) => {
  const s = [], c = Math.cos(rot), si = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
    const p = t => { const x = Math.cos(t) * rx, y = Math.sin(t) * ry; return [x * c - y * si, x * si + y * c + oy, 0]; };
    s.push(...p(a), ...p(b));
  }
  return s;
};
// in-place updates for lines that move every frame (keeps the segment count fixed)
const setSegs = (l, arr) => pen.setSegs(l, arr);
// the sky is a backdrop: its lines keep one weight, and hold their place exactly
const SKY = { fixed: true, over: 0, wob: 0 };

const TILT = -0.14; // the planet's axis and ring lean the same way, as in the drawing
const planet = new THREE.Group();
// the planet's face is painted by a tiny shader: as it turns, belts and a storm spot slide across
const planetU = { uBase: { value: new THREE.Color() }, uBand: { value: new THREE.Color() }, uTurn: { value: 0 }, uTilt: { value: TILT } };
tint({ color: planetU.uBase.value }, "peach");
tint({ color: planetU.uBand.value }, "rose");
const planetFace = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShaderMaterial({
  uniforms: planetU,
  polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform vec3 uBase, uBand; uniform float uTurn, uTilt; varying vec2 vP;
    float edge(float d, float w){ return 1.0 - smoothstep(w - 0.006, w + 0.006, d); }
    void main(){
      float c = cos(-uTilt), s = sin(-uTilt);
      vec2 q = vec2(c * vP.x - s * vP.y, s * vP.x + c * vP.y);
      float z = sqrt(max(0.0, 1.0 - dot(q, q)));
      float lat = q.y, lon = atan(q.x, z) + uTurn;
      float k = 0.0;
      k = max(k, (1.0 - smoothstep(-0.006, 0.006, lat)) * 0.7);                                    // darker southern half
      k = max(k, edge(abs(lat - 0.36 - 0.035 * sin(lon * 3.0)), 0.035) * 0.55);                      // northern belt
      k = max(k, edge(abs(lat - 0.62 - 0.03 * sin(lon * 2.0 + 1.3)), 0.018) * 0.4);                 // thin high belt
      k = max(k, edge(abs(lat + 0.42 - 0.04 * sin(lon * 2.0 + 0.4)), 0.03) * 1.0);                   // southern belt
      float dl = mod(lon + 3.14159, 6.28318) - 3.14159;
      k = max(k, edge(length(vec2(dl / 0.32, (lat - 0.18) / 0.1)), 1.0) * 0.85);                    // storm spot
      gl_FragColor = vec4(mix(uBase, uBand, k), 1.0);
      #include <colorspace_fragment>
    }`,
}));
planet.add(planetFace);
planet.add(lines(circleSegs(1, 1), inkLine("ink", 1.9, SKY)));
// ring: a solid outer ellipse and an inner row of dashes that orbit; the far half tucks behind the planet
const RING_N = 128, DASH_N = 26;
const ringPoint = (a, rx, ry, tilt) => {
  const x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(tilt), s = Math.sin(tilt);
  return [x * c - y * s, x * s + y * c + 0.06, -Math.sin(a) * 0.3];
};
const ring = lines([], inkLine("ink", 1.6, SKY), { sub: 0 });
const dashes = lines([], inkLine("ink", 1.5, SKY), { sub: 0 });
planet.add(ring, dashes);
const ringArr = new Float32Array(RING_N * 6), dashArr = new Float32Array(DASH_N * 6);
// the outer ellipse is drawn once and the whole line leans; only the dashes are re-set as they orbit
for (let i = 0; i < RING_N; i++) {
  ringArr.set(ringPoint((i / RING_N) * Math.PI * 2, 1.95, 0.27, 0), i * 6);
  ringArr.set(ringPoint(((i + 1) / RING_N) * Math.PI * 2, 1.95, 0.27, 0), i * 6 + 3);
}
for (let i = 1; i < ringArr.length; i += 3) ringArr[i] -= 0.06;   // the line itself carries ringPoint's lift
setSegs(ring, ringArr);
ring.position.y = 0.06;
const turnRing = (spin, tilt) => {
  ring.rotation.z = tilt;
  for (let i = 0; i < DASH_N; i++) {
    const a = (i / DASH_N) * Math.PI * 2 + spin;
    dashArr.set(ringPoint(a, 1.7, 0.235, tilt), i * 6);
    dashArr.set(ringPoint(a + 0.09, 1.7, 0.235, tilt), i * 6 + 3);
  }
  setSegs(dashes, dashArr);
};
turnRing(0, TILT);
sky.add(planet);

// wisps of wind: short ink strokes that blow in now and then — each one fades in,
// drifts across the sky for a few seconds, fades out, rests, then returns somewhere else.
// Tweak WIND to change the feel (x is in sky units: the visible sky is about -1.4..1.4 wide).
const WIND = {
  count: 3,            // strokes in play (not all are visible at once)
  speed: [0.18, 0.3],  // sky units per second
  life: [4, 7],        // seconds a stroke is visible, fades included
  rest: [1.2, 4.5],    // seconds hidden before it blows in again
  fade: 1.1,           // seconds to fade in, and to fade out
  y: [0.64, 0.84],     // height band in the sky
  len: [0.16, 0.3],
};
const rr = ([a, b]) => a + Math.random() * (b - a);
const WISPS = Array.from({ length: WIND.count }, () => ({ wave: 0.004 + Math.random() * 0.002, phase: Math.random() * 2 }));
const gust = (w, t, first) => {
  w.y = rr(WIND.y); w.len = rr(WIND.len); w.speed = rr(WIND.speed); w.life = rr(WIND.life);
  w.x = rr([-1.25, 0.55]);
  w.born = first ? (reduceMotion ? -w.life / 2 : t + Math.random() * 2.5) : t + rr(WIND.rest);
};
const WISP_SEGS = 8;
const wisps = new THREE.Group();
for (const w of WISPS) {
  w.line = lines([], inkLine("ink", 1.4, { ...SKY, opacity: 0 }), { sub: 0 });
  w.arr = new Float32Array(WISP_SEGS * 6);
  wisps.add(w.line);
}
const blowWisps = (t) => {
  for (const w of WISPS) {
    if (w.born === undefined) gust(w, t, true);
    let age = t - w.born;
    if (age > w.life) { gust(w, t, false); age = t - w.born; }
    if (age < 0) { w.line.visible = false; continue; }
    w.line.visible = true;
    const x0 = w.x + age * w.speed;
    const len = w.len * (0.75 + 0.25 * Math.sin(t * 0.9 + w.phase * 5));
    for (let i = 0; i < WISP_SEGS; i++) {
      const pt = j => {
        const f = j / WISP_SEGS, x = x0 + f * len;
        return [x, w.y + Math.sin(x * 9 - t * 1.8 + w.phase * 4) * w.wave * f, 0];
      };
      w.arr.set(pt(i), i * 6);
      w.arr.set(pt(i + 1), i * 6 + 3);
    }
    setSegs(w.line, w.arr);
    const k = Math.max(0, Math.min(1, age / WIND.fade, (w.life - age) / WIND.fade));
    w.line.material.opacity = k * k * (3 - 2 * k); // smooth fade in and out
  }
};
blowWisps(0);
sky.add(wisps);

/* stars for the night: small fixed dots in the upper sky, faded in by setNight() */
const stars = new THREE.Group();
const starMat = tint(new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }), "light-dark(#fdfcfa, #f4eedf)");
{
  const pos = [];
  for (let i = 0; i < 90; i++) pos.push(hash(i, 7, 1) * 2 - 1, 0.12 + Math.pow(hash(i, 3, 2), 0.7) * 0.9, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, starMat);
  pts.frustumCulled = false;
  stars.add(pts);
}
stars.visible = false;
sky.add(stars);

/* ---------- monoliths ---------- */
const stones = [];          // { mesh, box, project, side, top }
const stoneMats = {
  right: [shaded("lav"), flat("lav-lt"), flat("lav-lt"), flat("lav"), flat("peach"), flat("peach")],
  left: [shaded("lav"), flat("lav"), flat("lav-lt"), flat("lav"), flat("lav-lt"), flat("lav-lt")],
};
const slots = new Array(PAIRS * 2).fill(null);
for (const p of projects.filter(p => p.stone)) if (p.stone >= 1 && p.stone <= slots.length && !slots[p.stone - 1]) slots[p.stone - 1] = p;
for (const p of projects.filter(p => !slots.includes(p))) { const i = slots.indexOf(null); if (i >= 0) slots[i] = p; }

const inkSegs = [], fineSegs = [], dotSegs = [], goldSegs = [];
const boxEdges = (x0, x1, y0, y1, z0, z1) => {
  const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  return [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].flatMap(([a, b]) => [...c[a], ...c[b]]);
};
// cast shadows: a flat darker shape raked with pen strokes
const SHADOW_PEN = { tone: 0.44, angle: -1.02, scale: 1.7 };
const shadowMat = pen.hatch(flat("ochre-dk", { side: THREE.DoubleSide, forceSinglePass: true, transparent: true, opacity: 0.75, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }), SHADOW_PEN);
const hull = pts => {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
const groundPoly = (pts, mat, y = 0.02) => {
  // pts are [x, z]; shape lives in x/-z so it lies flat after rotating. The shape is built around its
  // first point and the mesh placed there, so each shadow has a place of its own (its hatching is pinned to it)
  const [ox, oz] = pts[0];
  const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x - ox, -(z - oz))))), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(ox, y, oz);
  m.renderOrder = -0.8;   // under every line
  return m;
};
const SUN = [0.6, 0.3]; // shadow direction per unit of height (x, z)

const glowTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const glows = [];

// a project's stone grows with its age (from `started`) and its `size`; empty stones stay low
const YEAR = 365.25 * 24 * 3600 * 1000;
const stoneHeight = (project, k, side) => {
  if (!project) return 5.2 + ((k * 7 + (side > 0 ? 3 : 0)) % 5) * 0.45;
  const started = Date.parse(project.started || "");
  const age = Number.isFinite(started) ? Math.max(0, (Date.now() - started) / YEAR) : 0;
  const size = THREE.MathUtils.clamp(project.size || 1, 1, 5);
  return 7 + 2 * Math.min(age, 8) + 1.3 * (size - 1);
};

slots.forEach((project, i) => {
  const k = Math.floor(i / 2), side = i % 2 === 0 ? 1 : -1;
  const h = stoneHeight(project, k, side);
  const z = FIRST_Z - k * SPACING + (side < 0 ? -6 : 0);
  const x0 = side > 0 ? AVENUE : -AVENUE - STONE_W, x1 = x0 + STONE_W;
  const z0 = z - STONE_W / 2, z1 = z + STONE_W / 2;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(STONE_W, h, STONE_W), side > 0 ? stoneMats.right : stoneMats.left);
  mesh.position.set((x0 + x1) / 2, h / 2, z);
  scene.add(mesh);
  const active = !!(project && project.url);
  // every edge but the two at the back, top and bottom: you always look north from below a stone's top, so they are never seen
  { const e = boxEdges(x0, x1, 0, h, z0, z1); e.splice(12, 6); e.splice(0, 6); (active ? goldSegs : inkSegs).push(...e); }
  // the little carved notches on the front face
  const nx = x0 + STONE_W * 0.2;
  fineSegs.push(nx, h * 0.82, z1 + 0.01, nx, h * 0.7, z1 + 0.01, nx, h * 0.5, z1 + 0.01, nx, h * 0.45, z1 + 0.01);
  // a few dots of stipple where the shadow leaves the foot of the stone
  for (let d = 0; d < 7; d++) {
    const t = 0.04 + hash(i, d, 11) * 0.22, dx = x0 + hash(i, d, 12) * STONE_W + t * h * SUN[0], dz = z0 + hash(i, d, 13) * STONE_W + t * h * SUN[1];
    if (dx > x1 + 0.1 || dz > z1 + 0.1) dotSegs.push(dx, 0.02, dz, dx + 0.07, 0.02, dz);
  }
  // long shadow falling right
  const base = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  scene.add(groundPoly(hull([...base, ...base.map(([x, zz]) => [x + h * SUN[0], zz + h * SUN[1]])]), shadowMat));
  const stone = { mesh, project, side, h, active, box: { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }, top: new THREE.Vector3((x0 + x1) / 2, h, z) };
  mesh.userData.stone = stone;
  stones.push(stone);
  if (active) {
    const halo = new THREE.Sprite(tint(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.35, depthWrite: false }), GOLD));
    halo.scale.set(STONE_W * 2.8, h * 1.35, 1);
    halo.position.set(mesh.position.x, h / 2, z);
    scene.add(halo);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), tint(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), GOLD));
    pool.rotation.x = -Math.PI / 2;
    pool.scale.set(STONE_W * 3.2, STONE_W * 3.2, 1);
    pool.position.set(mesh.position.x - side * 0.6, 0.03, z);
    scene.add(pool);
    glows.push(halo, pool);
    stone.halo = halo; stone.pool = pool;
  }
});
scene.add(clip(lines(inkSegs, inkLine("ink"))));
scene.add(clip(lines(fineSegs, inkLine("ink", 1.2, FINE))));
scene.add(lines(dotSegs, inkLine(SHADE_INK, 1.7, { over: 0.02, wob: 0, opacity: 0.8 })));
for (const st of stones) clip(st.mesh);
for (const gl of glows) clip(gl);
const goldMat = inkLine(GOLD, 2.3, { over: 0.05, wob: 0.8 });
if (goldSegs.length) scene.add(clip(lines(goldSegs, goldMat)));


/* ---------- the mountain at the north end ----------
   Far beyond the last monoliths stands a mountain wall. From the start it is a
   low shape above the mesas; follow the avenue north and it grows until it fills
   the whole view. In the middle of the wall a blue torch flickers and whispers. */
const WALL_Z = -WORLD - 6;
const ridge = [[-2400, 0], [-2400, 60], [-1500, 60], [-1420, 95], [-900, 95], [-840, 120], [-420, 120], [-380, 150], [-120, 150], [-90, 170],
  [160, 170], [190, 148], [520, 148], [570, 118], [1050, 118], [1110, 88], [1650, 88], [1720, 58], [2400, 58], [2400, 0]];
{
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(ridge.map(([x, y]) => new THREE.Vector2(x, y)))), flat("lav"));
  wall.position.z = WALL_Z;
  scene.add(wall);
  const top = [], segs = [];
  for (let i = 1; i < ridge.length - 2; i++) top.push(ridge[i][0], ridge[i][1], WALL_Z + 0.3, ridge[i + 1][0], ridge[i + 1][1], WALL_Z + 0.3);
  // strata and cracks, so the face still reads as rock when you stand right in front of it
  for (let k = 0; k < 38; k++) {
    const x = (hash(k, 7, 1) - 0.5) * 520, y = 3 + hash(k, 7, 2) * 70, len = 3 + hash(k, 7, 3) * 14;
    segs.push(x, y, WALL_Z + 0.3, x + len, y + (hash(k, 7, 4) - 0.5) * 1.5, WALL_Z + 0.3);
  }
  for (let k = 0; k < 24; k++) {
    const x = (hash(k, 9, 1) - 0.5) * 300, y = hash(k, 9, 2) * 40, l = 2 + hash(k, 9, 3) * 7;
    if (Math.abs(x) < 4) continue;
    segs.push(x, y, WALL_Z + 0.3, x + (hash(k, 9, 4) - 0.5) * 2, y + l, WALL_Z + 0.3);
  }
  // the long contour is divided coarsely (see the mesa); the short marks on the face keep their taper and waver
  const rock = inkLine("ink", 1.5, { over: 0, wob: 0.8, breaks: 0.2, opacity: 0.5 });
  scene.add(lines(top, rock, { sub: 0.03 }), lines(segs, rock));
}

const torch = (() => {
  const z = WALL_Z + 0.4, g = new THREE.Group();
  g.position.set(0, 0.6, z);
  g.scale.setScalar(2.3); // big enough to read above the walker's head
  scene.add(g);
  // an iron bracket on the rock
  g.add(lines([0, 1.6, 0, 0, 2.7, 0, -0.28, 2.7, 0, 0.28, 2.7, 0, -0.28, 2.7, 0, -0.18, 2.95, 0, 0.28, 2.7, 0, 0.18, 2.95, 0, -0.18, 2.95, 0, 0.18, 2.95, 0, -0.2, 1.6, 0, 0.2, 1.6, 0], inkLine("ink", 2.1, { over: 0.03, wob: 0.6 })));
  const drop = (w, h) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, h); sh.bezierCurveTo(w * 0.4, h * 0.55, w, h * 0.3, w * 0.55, 0.02);
    sh.quadraticCurveTo(0, -0.12, -w * 0.55, 0.02); sh.bezierCurveTo(-w, h * 0.3, -w * 0.4, h * 0.55, 0, h);
    return new THREE.ShapeGeometry(sh, 12);
  };
  const outer = new THREE.Mesh(drop(0.42, 1.05), tint(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), "light-dark(#6f8fd6, #8fb0ff)"));
  const inner = new THREE.Mesh(drop(0.2, 0.55), tint(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false }), "light-dark(#e6eeff, #eef3ff)"));
  const flame = new THREE.Group();
  flame.add(outer, inner);
  inner.position.z = 0.01;
  flame.position.set(0, 2.92, 0.05);
  g.add(flame);
  const glow = new THREE.Sprite(tint(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.4, depthWrite: false }), "#8fb0ff"));
  glow.position.set(0, 3.3, 0.1);
  glow.scale.set(7, 7, 1);
  g.add(glow);
  return { g, flame, outer, inner, glow };
})();

// the whispers: words in strange letters drift out of the flame and fade
const whisperBox = document.createElement("div");
whisperBox.className = "whispers";
whisperBox.setAttribute("aria-hidden", "true");
stage.append(whisperBox);
const SCRIPTS = [
  "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ",          // runes
  "ⴰⴱⴳⴷⴹⴻⴼⴽⵀⵃⵄⵅⵇⵉⵊⵍⵎⵏⵓⵔⵕⵖⵙⵚⵛⵜⵟⵡⵢⵣ",     // tifinagh
  "აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ",     // georgian
  "աբգդեզէըթժիլխծկհձղճմյնշոչպջռսվտրցւփքօֆ", // armenian
  "αβγδεζηθικλμνξοπρστυφχψω",               // greek
  "אבגדהוזחטיכלמנסעפצקרשת",                 // hebrew
  "ᚁᚂᚃᚄᚅᚆᚇᚈᚉᚊᚋᚌᚍᚎᚏ",                        // ogham
  "ⰀⰁⰂⰃⰄⰅⰆⰇⰈⰉⰊⰋⰌⰍⰎⰏⰐⰑⰒⰓⰔⰕⰖⰗ",              // glagolitic
  "अआइईउऊएऐओऔकखगघचछजझटठडढणतथदधनपफबभमयरलवशसह", // devanagari
];
const whispers = [];
let nextWhisper = 0;
const whisper = () => {
  const set = [...SCRIPTS[Math.floor(Math.random() * SCRIPTS.length)]];
  let word = "";
  const n = 2 + Math.floor(Math.random() * 3);
  for (let w = 0; w < n; w++) {
    const len = 2 + Math.floor(Math.random() * 5);
    for (let i = 0; i < len; i++) word += set[Math.floor(Math.random() * set.length)];
    word += " ";
  }
  const el = document.createElement("span");
  el.className = "whisper";
  el.textContent = word.trim();
  whisperBox.append(el);
  const a = Math.random() * Math.PI * 2;
  whispers.push({ el, born: performance.now(), life: 3200 + Math.random() * 1800,
    from: new THREE.Vector3(Math.cos(a) * 0.9, 7.8 + Math.random() * 1.2, WALL_Z + 0.6),
    drift: new THREE.Vector3((Math.random() - 0.5) * 12, 2 + Math.random() * 5, 0) });
};
const flicker = (t, now) => {
  const camDist = camera.position.z - WALL_Z;
  // flame: a restless, uneven flicker
  const f = 0.5 + 0.25 * Math.sin(t * 13.1) + 0.15 * Math.sin(t * 23.7 + 1.3) + 0.1 * Math.sin(t * 41.3 + 0.4);
  const still = reduceMotion ? 0.5 : f;
  torch.flame.scale.set(0.9 + still * 0.2, 0.8 + still * 0.45, 1);
  torch.flame.rotation.z = reduceMotion ? 0 : Math.sin(t * 7.3) * 0.06;
  torch.inner.scale.set(1, 0.85 + still * 0.3, 1);
  torch.glow.material.opacity = 0.25 + still * 0.3;
  torch.glow.scale.setScalar(6 + still * 2.2);
  // whispers only when you are close enough to hear them
  const W = stage.clientWidth, H = stage.clientHeight;
  if (camDist < 220 && now > nextWhisper) {
    whisper();
    nextWhisper = now + (reduceMotion ? 2600 : 700 + Math.random() * 1300);
  }
  for (let i = whispers.length - 1; i >= 0; i--) {
    const w = whispers[i], k = (now - w.born) / w.life;
    if (k >= 1 || camDist >= 260) { w.el.remove(); whispers.splice(i, 1); continue; }
    v3.copy(w.from).addScaledVector(w.drift, k).project(camera);
    w.el.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px, ${((1 - v3.y) / 2 * H).toFixed(1)}px) translate(-50%, -50%)`;
    w.el.style.opacity = (Math.min(1, k * 4, (1 - k) * 2.5) * 0.9).toFixed(2);
  }
};


/* ---------- the cottage ----------
   A weathered two-storey wooden house out on the plain, east of the avenue:
   plank walls on a stone base, a rusty tin roof, a chimney, a door up a few
   stone steps, and a broken fence leaning against the side. */
const COTTAGE = { x: 240, z: -160 }; // well off to the right: out of sight when you arrive
const cottage = (() => {
  const g = new THREE.Group();
  g.position.set(COTTAGE.x, 0, COTTAGE.z);
  scene.add(g);
  const W = 6, D = 5, BASE = 1.3, WALL = 6.4, RIDGE = 9.2, x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2;
  // faces: +x, -x, top, bottom, front (+z), back. Light from the left: -x and front are lighter
  const wood = new THREE.Mesh(new THREE.BoxGeometry(W, WALL - BASE, D), [shaded("lav"), flat("lav-lt"), flat("lav-lt"), flat("lav"), flat("peach"), flat("peach")]);
  wood.position.y = BASE + (WALL - BASE) / 2;
  const stone = new THREE.Mesh(new THREE.BoxGeometry(W, BASE, D), [shaded("lav"), flat("lav"), flat("lav"), flat("lav"), flat("lav-lt"), flat("lav-lt")]);
  stone.position.y = BASE / 2;
  // roof: a gable with the ridge running left–right, slopes facing you and away
  const gable = new THREE.Shape([new THREE.Vector2(z0 - 0.35, 0), new THREE.Vector2(z1 + 0.35, 0), new THREE.Vector2(0, RIDGE - WALL)]);
  const roofGeo = new THREE.ExtrudeGeometry(gable, { depth: W + 0.5, bevelEnabled: false });
  const roof = new THREE.Mesh(roofGeo, [shaded("lav-lt"), flat("rose")]);   // the gable end turned from the light is hatched
  roof.rotation.y = -Math.PI / 2;               // shape x → world z, extrusion → world -x
  roof.position.set(x1 + 0.25, WALL, 0);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.7), [shaded("lav"), flat("lav-lt"), flat("lav-lt"), flat("lav"), flat("lav-lt"), flat("lav-lt")]);
  chimney.position.set(0.6, RIDGE + 0.2, -0.3);
  const steps = [];
  for (let i = 0; i < 3; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.6 - i * 0.2, BASE / 3 * (i + 1), 0.55), [shaded("lav"), flat("lav-lt"), flat("lav-lt"), flat("lav"), flat("lav-lt"), flat("lav-lt")]);
    st.position.set(-0.7, (BASE / 3 * (i + 1)) / 2, z1 + 1.55 - i * 0.55);
    steps.push(st);
  }
  g.add(wood, stone, roof, chimney, ...steps);
  for (const m of [wood, stone, roof, chimney, ...steps]) m.userData.cottage = true;

  // front details sit in clear layers so nothing fights for the same depth (that made them flicker):
  // wall at z1, plank lines +0.03, window panes and door +0.06, their frames +0.1
  // three pens: the firm outline (segs), a thin broken one for planks and tin (fine), a steady one for frames (frames)
  const f = z1 + 0.03, fp = z1 + 0.06, fl = z1 + 0.1, segs = [], fine = [], frames = [];
  const box = (a, b, c, d, e, h) => segs.push(...boxEdges(a, b, c, d, e, h));
  const ex0 = x0 - 0.25, ex1 = x1 + 0.25, ez0 = z0 - 0.35, ez1 = z1 + 0.35, ry = RIDGE;
  box(x0, x1, 0, BASE, z0, z1);
  box(x0, x1, BASE, WALL, z0, z1);
  box(0.25, 0.95, RIDGE - 0.6, RIDGE + 1.0, -0.65, 0.05);
  steps.forEach(st => { const p = st.position, sz = st.geometry.parameters; box(p.x - sz.width / 2, p.x + sz.width / 2, 0, sz.height, p.z - sz.depth / 2, p.z + sz.depth / 2); });
  // roof outline: eaves, ridge and gable ends
  segs.push(ex0, WALL, ez1, ex1, WALL, ez1, ex0, WALL, ez0, ex1, WALL, ez0, ex0, ry, 0, ex1, ry, 0);
  for (const ex of [ex0, ex1]) segs.push(ex, WALL, ez1, ex, ry, 0, ex, WALL, ez0, ex, ry, 0, ex, WALL, ez0, ex, WALL, ez1);
  // corrugated tin: lines running down the front slope
  for (let x = ex0 + 0.35; x < ex1; x += 0.42) fine.push(x, ry - 0.04, 0.02, x, WALL + 0.04, ez1 - 0.02);
  // planks on the wooden walls (front and left side)
  for (let y = BASE + 0.42; y < WALL - 0.1; y += 0.42) fine.push(x0, y, f, x1, y, f, x0 - 0.03, y, z0, x0 - 0.03, y, z1);
  // windows: two upstairs, one below, one in the left side; a door up the steps
  const win = (cx, cy, w, h) => {
    frames.push(cx - w / 2, cy - h / 2, fl, cx + w / 2, cy - h / 2, fl, cx + w / 2, cy - h / 2, fl, cx + w / 2, cy + h / 2, fl,
      cx + w / 2, cy + h / 2, fl, cx - w / 2, cy + h / 2, fl, cx - w / 2, cy + h / 2, fl, cx - w / 2, cy - h / 2, fl,
      cx, cy - h / 2, fl, cx, cy + h / 2, fl, cx - w / 2, cy, fl, cx + w / 2, cy, fl);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat("paper", { polygonOffset: false }));
    pane.position.set(cx, cy, fp);
    g.add(pane);
  };
  win(-1.85, 4.3, 1.0, 1.25);
  win(1.4, 4.3, 1.4, 1.25);
  win(1.4, 0.65, 0.9, 0.7);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.9), hollow("lav", { polygonOffset: false }));
  door.position.set(-0.6, BASE + 0.95, fp);
  g.add(door);
  frames.push(-1.025, BASE, fl, -1.025, BASE + 1.9, fl, -1.025, BASE + 1.9, fl, -0.175, BASE + 1.9, fl, -0.175, BASE + 1.9, fl, -0.175, BASE, fl);
  // side window on the left wall
  const sw = x0 - 0.08;
  frames.push(sw, 3.7, -0.5, sw, 3.7, 0.5, sw, 3.7, 0.5, sw, 4.9, 0.5, sw, 4.9, 0.5, sw, 4.9, -0.5, sw, 4.9, -0.5, sw, 3.7, -0.5, sw, 4.3, -0.5, sw, 4.3, 0.5);
  // a broken fence section leaning on the right side
  for (let i = 0; i < 4; i++) segs.push(x1 + 0.3 + i * 0.35, 0, z1 - 0.2 - i * 0.6, x1 + 0.05 + i * 0.35, 1.5, z1 - 0.5 - i * 0.6);
  segs.push(x1 + 0.2, 0.4, z1 - 0.25, x1 + 1.3, 0.4, z1 - 2.1, x1 + 0.15, 1.1, z1 - 0.4, x1 + 1.2, 1.1, z1 - 2.3);
  g.add(lines(segs, inkLine("ink")), lines(fine, inkLine("ink", 0.9, { over: 0.03, wob: 0.8, breaks: 0.45 })), lines(frames, inkLine("ink", 1.5, { over: 0.04, wob: 0.6 })));
  clip(g);
  // long shadow falling right
  const base = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x + COTTAGE.x, z + COTTAGE.z]);
  scene.add(groundPoly(hull([...base, ...base.map(([x, z]) => [x + RIDGE * SUN[0], z + RIDGE * SUN[1]])]), shadowMat));
  return {
    meshes: [wood, stone, roof, chimney, ...steps],
    box: { minX: COTTAGE.x + x0 - 0.3, maxX: COTTAGE.x + x1 + 1.4, minZ: COTTAGE.z + z0, maxZ: COTTAGE.z + z1 + 1.9 },
    top: new THREE.Vector3(COTTAGE.x, RIDGE + 1.6, COTTAGE.z),
    front: new THREE.Vector3(COTTAGE.x - 2.4, 0, COTTAGE.z + z1 + 3.2),
  };
})();

/* ---------- the stranger under the dry tree ----------
   Walk toward the camera (south) for a while and, out of sight until you are
   close, a figure waits in the shadow of a dead desert tree. He is more shadow
   than matter: a cloaked outline full of slowly shifting geometric forms.
   Both are flat cut-outs facing the camera, like the rabbit. */
const DRY = { x: 4, z: 250 };                        // ~45 s walk south of the start
const STRANGER = { x: DRY.x + 3.2, z: DRY.z + 1.5 }; // standing in the tree's shadow
const shapeMesh = (pts, mat, z = 0) => {
  const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))), mat);
  m.position.z = z;
  return m;
};
const loop = (pts, z = 0) => {
  const s = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s.push(a[0], a[1], z, b[0], b[1], z); }
  return s;
};
const chain = (pts, z = 0) => {
  const s = [];
  for (let i = 0; i < pts.length - 1; i++) s.push(pts[i][0], pts[i][1], z, pts[i + 1][0], pts[i + 1][1], z);
  return s;
};

const dryTree = (() => {
  const g = new THREE.Group();
  g.position.set(DRY.x, 0, DRY.z);
  scene.add(g);
  // a twisted trunk splitting into two bare arms
  const trunk = [[-0.6, 0], [-0.32, 0.4], [-0.38, 1.6], [-0.16, 2.6], [-0.42, 3.6], [-0.95, 4.6], [-0.72, 4.8], [-0.08, 3.95], [0.25, 3.55],
    [0.62, 4.5], [1.3, 5.2], [1.45, 5.0], [0.78, 4.1], [0.46, 2.8], [0.36, 1.4], [0.56, 0.3], [0.85, 0]];
  const bark = shapeMesh(trunk, flat("ochre-dk"));
  bark.userData.stranger = true;
  g.add(bark);
  const segs = loop(trunk, 0.02);
  segs.push(...chain([[-0.05, 0.5], [0.05, 1.5], [-0.02, 2.4]], 0.02), ...chain([[0.2, 2.2], [0.15, 3.0]], 0.02));
  g.add(lines(segs, inkLine("ink")));
  // dry branches and twigs
  const BR = [
    [[-0.85, 4.7], [-1.8, 5.8], [-2.7, 6.1]], [[-1.8, 5.8], [-1.95, 6.75]], [[-1.25, 5.25], [-0.95, 6.25]],
    [[1.38, 5.1], [2.4, 6.0], [3.3, 6.2]], [[2.4, 6.0], [2.55, 6.95]], [[1.85, 5.55], [1.6, 6.55]],
    [[0.1, 4.0], [0.3, 5.9], [0.0, 6.7]], [[0.3, 5.9], [0.85, 6.6]],
  ];
  const brSegs = [];
  for (const b of BR) brSegs.push(...chain(b, 0.01));
  g.add(lines(brSegs, inkLine("ink", 2.8, { over: 0.04, wob: 1.2 })));
  // roots
  g.add(lines([-0.6, 0.02, 0.1, -1.3, 0.02, 0.6, 0.85, 0.02, 0.1, 1.6, 0.02, 0.5, 0.2, 0.02, 0.1, 0.4, 0.02, 0.9], inkLine("ink")));
  // leaves, waiting at the branch tips: they only grow if you choose the embrace
  const leafFill = flat("light-dark(#a3b27f, #6f7d5c)"), leafInk = inkLine("ink", 1.5, { over: 0, wob: 0 });
  const leaves = [];
  const tips = [[-2.7, 6.1], [-1.95, 6.75], [-0.95, 6.25], [3.3, 6.2], [2.55, 6.95], [1.6, 6.55], [0.0, 6.7], [0.85, 6.6], [-1.8, 5.8], [2.4, 6.0], [0.3, 5.9], [-2.2, 6.4], [2.9, 6.5], [-0.4, 6.9], [1.2, 7.0]];
  tips.forEach(([x, y], i) => {
    const leaf = new THREE.Group();
    const rx = 0.55 + hash(i, 1, 9) * 0.35, ry = 0.38 + hash(i, 2, 9) * 0.22;
    const shape = new THREE.Shape(); shape.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
    leaf.add(new THREE.Mesh(new THREE.ShapeGeometry(shape, 20), leafFill));
    const l = lines(circleSegs(rx, ry, 24), leafInk); l.position.z = 0.01; leaf.add(l);
    leaf.position.set(x, y, 0.05 + i * 0.003);
    leaf.scale.setScalar(0.001);
    leaf.visible = false;
    leaf.userData.delay = hash(i, 5, 5) * 1.6;
    g.add(leaf);
    leaves.push(leaf);
  });
  // the shadow: the whole tree laid down on the ground by the low sun
  const ground = [];
  for (const [x, y] of [...trunk, ...BR.flat()]) ground.push([DRY.x + x + y * SUN[0], DRY.z + y * SUN[1]]);
  const base = [[-0.6, -0.4], [0.85, -0.4], [0.85, 0.4], [-0.6, 0.4]].map(([x, z]) => [DRY.x + x, DRY.z + z]);
  const sh = groundPoly(hull([...base, ...ground]), shadowMat);
  scene.add(sh);
  // the crown's shadow, which fills in as the leaves come back
  const crownPts = tips.map(([x, y]) => [DRY.x + x + y * SUN[0], DRY.z + y * SUN[1]]);
  const crownShadow = groundPoly(hull(crownPts.flatMap(([x, z]) => [[x - 0.8, z - 0.5], [x + 0.8, z - 0.5], [x + 0.8, z + 0.5], [x - 0.8, z + 0.5]])),
    pen.hatch(flat("ochre-dk", { side: THREE.DoubleSide, forceSinglePass: true, transparent: true, opacity: 0, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }), SHADOW_PEN), 0.025);
  scene.add(crownShadow);
  clip(g);
  return {
    g, leaves, crownShadow, meshes: [bark],
    box: { minX: DRY.x - 0.6, maxX: DRY.x + 0.85, minZ: DRY.z - 0.4, maxZ: DRY.z + 0.4 },
    shadowAt: new THREE.Vector3(DRY.x + 3.4, 0, DRY.z + 1.4),
  };
})();

const stranger = (() => {
  // He is not drawn with ink: he is a standing shadow. A cloaked outline, no face,
  // and inside it triangles, circles and bars drift, turn and trade places,
  // slowly, like light moving through leaves. A shader draws him on a flat card.
  const W = 2.6, H = 3.5;
  const u = {
    uTime: { value: 0 }, uReach: { value: 0 },
    uDark: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLight: { value: new THREE.Color() },
  };
  tint({ color: u.uDark.value }, "light-dark(#0b0a13, #050409)");
  tint({ color: u.uMid.value }, "light-dark(#1e1a2d, #0f0d19)");
  tint({ color: u.uLight.value }, "light-dark(#6a5f9a, #3c3660)");
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true,
    vertexShader: `
      #include <clipping_planes_pars_vertex>
      varying vec2 vP;
      void main() {
        vP = vec2((uv.x - 0.5) * ${W.toFixed(2)}, uv.y * ${H.toFixed(2)});
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        #include <clipping_planes_vertex>
        gl_Position = projectionMatrix * mvPosition;
      }`,
    fragmentShader: `
      #include <clipping_planes_pars_fragment>
      uniform float uTime, uReach; uniform vec3 uDark, uMid, uLight;
      varying vec2 vP;
      float h(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
      float smin(float a, float b, float k) { float r = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, r) - k * r * (1.0 - r); }
      float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
      float sdTri(vec2 p, float r) { const float k = 1.7320508; p.x = abs(p.x) - r; p.y = p.y + r / k;
        if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0; p.x -= clamp(p.x, -2.0 * r, 0.0); return -length(p) * sign(p.y); }
      float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
      // the cloaked outline, its edges always crawling a little
      float body(vec2 p, float t) {
        p.x += 0.035 * sin(p.y * 5.0 + t * 0.7) + 0.02 * sin(p.y * 11.0 - t * 1.1);
        float y = clamp(p.y, 0.0, 2.0);
        float hw = mix(0.62, 0.3, smoothstep(0.0, 1.95, y)) + 0.03 * sin(y * 7.0 + t * 0.5);
        float cloak = max(abs(p.x) - hw, max(p.y - 2.0, -p.y));
        float hood = length((p - vec2(0.02, 2.18)) * vec2(1.0, 0.82)) - 0.25;
        float d = smin(cloak, hood, 0.16);
        // the reaching arm: from the shoulder out toward you
        float a = uReach * 1.3;
        vec2 s = vec2(0.26, 1.72), e = s + vec2(sin(a), -cos(a)) * 0.95;
        d = smin(d, sdSeg(p, s, e) - mix(0.07, 0.045, uReach), 0.1);
        return d;
      }
      void main() {
        #include <clipping_planes_fragment>
        float t = uTime;
        vec2 p = vP;
        float d = body(p, t);
        float edge = 0.025;
        float inside = 1.0 - smoothstep(-edge, edge, d);
        // the hem frays and thins out into the ground like a shadow
        inside *= smoothstep(0.0, 0.45, p.y + 0.06 * sin(p.x * 23.0 + t));
        if (inside < 0.01) discard;
        vec3 col = uMid;
        float lines = 0.0;
        // the shifting forms inside him
        for (int i = 0; i < 11; i++) {
          float f = float(i);
          vec2 c = vec2(mix(-0.5, 0.5, h(f + 1.0)), mix(0.15, 2.25, h(f + 7.0)));
          c += vec2(sin(t * (0.11 + 0.1 * h(f + 3.0)) + f * 2.1), cos(t * (0.09 + 0.08 * h(f + 5.0)) + f * 1.3)) * vec2(0.28, 0.35);
          vec2 q = rot(t * (h(f + 9.0) - 0.5) * 0.35 + f) * (p - c);
          float r = 0.16 + 0.24 * h(f + 11.0);
          float kind = mod(f, 3.0), s;
          if (kind < 0.5) s = length(q) - r;
          else if (kind < 1.5) s = sdBox(q, vec2(r * 1.6, r * 0.22));
          else s = sdTri(q, r);
          float fill = 1.0 - smoothstep(-0.01, 0.01, s);
          float tone = h(f + 13.0);
          // some forms are deeper shadow, some let a little light through
          col = mix(col, tone < 0.55 ? uDark : uLight, fill * (0.7 + 0.3 * sin(t * 0.21 + f) * sin(t * 0.21 + f)));
          lines = max(lines, (1.0 - smoothstep(0.0, 0.012, abs(s))) * step(0.45, tone));
        }
        col = mix(col, uLight, lines * 0.7);   // a few forms catch a thin rim of light
        // darkest at the core, thinner toward the edge
        float core = smoothstep(0.0, -0.12, d);
        float alpha = inside * mix(0.8, 1.0, core);
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }`,
  });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
  card.geometry.translate(0, H / 2, 0);
  card.userData.stranger = true;
  const g = new THREE.Group();
  g.position.set(STRANGER.x, 0, STRANGER.z + 0.05);
  g.scale.setScalar(1.1);
  g.add(card);
  scene.add(g);
  clip(g);
  return {
    g, art: card, uniforms: u, meshes: [card], face: -1, reach: 0,
    box: { minX: STRANGER.x - 0.45, maxX: STRANGER.x + 0.45, minZ: STRANGER.z - 0.3, maxZ: STRANGER.z + 0.3 },
    top: new THREE.Vector3(STRANGER.x, 8.2, STRANGER.z),   // the words hang above the tree's crown
  };
})();

/* ---------- the walker ---------- */
// the wanderer (characters.js): a small cloaked 3D figure in two flat tones. Its outline is an ink shell
// behind each rounded part; the small hard-edged bits (boots, hood tip, scarf tail) are dark enough without.
const wanderer = makeWanderer({ flat: figure, reduceMotion });
const walker = wanderer.group;
scene.add(walker);
const walkerShells = [];
for (const m of wanderer.solids) {
  const type = m.geometry.type;
  if (type === "BoxGeometry" || type === "ConeGeometry") continue;
  if (type === "CapsuleGeometry" && Math.abs(m.rotation.z) > 1) m.position.z = -0.41;   // the bedroll: clear of the cloak, so its outline stays whole
  // a leg's outline is an open tube: the rounded ends of its own shape left a stray speck of ink on the cloak
  if (type === "CapsuleGeometry" && Math.abs(m.rotation.z) < 1) { walkerShells.push(pen.shell(m, new THREE.CylinderGeometry(0.065, 0.065, 0.5, 8, 1, true))); continue; }
  if (type !== "LatheGeometry") { walkerShells.push(pen.shell(m)); continue; }
  // the cloak is open at the bottom, so its shell would leave the hem unlined. Give the shell its own
  // geometry: the same (moving) points, hem normals bent downward, and a cap across the hem ring.
  const g = m.geometry, n = g.parameters.points.length, segs = g.parameters.segments;
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", g.attributes.position);
  const nrm = g.attributes.normal.clone();
  for (let i = 0; i <= segs; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(nrm, i * n);
    v.y -= 1.2; v.normalize();
    nrm.setXYZ(i * n, v.x, v.y, v.z);
  }
  sg.setAttribute("normal", nrm);
  const idx = Array.from(g.index.array);
  for (let i = 1; i < segs - 1; i++) idx.push(0, n * (i + 1), n * i);
  sg.setIndex(idx);
  walkerShells.push(pen.shell(m, sg));
}
const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), flat("ochre-dk", { transparent: true, opacity: 0.75, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.02;
shadow.renderOrder = -0.8;
{
  // a long soft shadow falling the same way as the stones' shadows
  const len = 1.9 * Math.hypot(SUN[0], SUN[1]), ux = SUN[0] / Math.hypot(SUN[0], SUN[1]), uz = SUN[1] / Math.hypot(SUN[0], SUN[1]);
  shadow.scale.set(len + 0.5, 0.62, 1);
  shadow.position.x = (len / 2) * ux;
  shadow.position.z = (len / 2) * uz;
  shadow.rotation.z = -Math.atan2(SUN[1], SUN[0]);
}
walker.add(shadow);
const lastMove = { dx: 0, dz: 0, moved: 0 };   // this frame's step, for the walk animation
walker.position.set(0, 0, -3);
if (progress.walker && Number.isFinite(progress.walker.x) && Number.isFinite(progress.walker.z)) walker.position.set(progress.walker.x, 0, progress.walker.z);
wanderer.update(0, 0, false, 0, 0, 0);

/* ---------- the white rabbit and its tree ----------
   Off to the left of the avenue sits a white rabbit. Come too close and it hops
   a little further toward an old hollow trunk; follow it long enough and it
   slips inside. The trunk always stands in the same place. */
const TREE = { x: -430, z: -380, w: 2.6, h: 3.8 };   // ~95 s walk from where the rabbit sits
const BUNNY_START = { x: -75, z: -12 };
const SHY = 7.5;          // how close you can get before it runs
const HOP_AWAY = 11;      // how far it runs each time
const BUNNY_SPEED = 9;

const tree = (() => {
  const { x, z, w, h } = TREE, x0 = x - w / 2, x1 = x + w / 2, z0 = z - w / 2, z1 = z + w / 2;
  // faces: +x, -x, top, bottom, front (+z), back — lit from the left like the stones
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [shaded("lav"), flat("ochre-dk"), flat("ochre"), flat("lav"), flat("ochre-dk"), flat("ochre-dk")]);
  mesh.position.set(x, h / 2, z);
  scene.add(clip(mesh));
  // the dark hollow at the foot of the trunk, facing you
  const hole = new THREE.Shape();
  hole.moveTo(-0.5, 0); hole.lineTo(-0.5, 0.55); hole.absarc(0, 0.55, 0.5, Math.PI, 0, true); hole.lineTo(0.5, 0); hole.lineTo(-0.5, 0);
  const holeMesh = new THREE.Mesh(new THREE.ShapeGeometry(hole, 16), hollow("lav", { polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  holeMesh.position.set(x + 0.15, 0, z1 + 0.01);
  scene.add(clip(holeMesh));
  const segs = boxEdges(x0, x1, 0, h, z0, z1), bark = [];
  const hp = hole.getPoints(16);
  for (let i = 0; i < hp.length - 1; i++) segs.push(x + 0.15 + hp[i].x, hp[i].y, z1 + 0.02, x + 0.15 + hp[i + 1].x, hp[i + 1].y, z1 + 0.02);
  // bark lines, a broken top and two bare branch stubs
  bark.push(x0 + 0.45, 1.5, z1 + 0.02, x0 + 0.45, 3.2, z1 + 0.02, x1 - 0.4, 1.9, z1 + 0.02, x1 - 0.4, 3.5, z1 + 0.02, x0 + 1.1, 2.3, z1 + 0.02, x0 + 1.1, 3.0, z1 + 0.02);
  segs.push(x0, h, z1, x0 + 0.5, h + 0.45, z1, x0 + 0.5, h + 0.45, z1, x0 + 0.9, h, z1, x0 + 1.4, h, z1, x0 + 1.8, h + 0.3, z1, x0 + 1.8, h + 0.3, z1, x1, h, z1);
  segs.push(x0, h - 0.9, z, x0 - 1.1, h + 0.2, z, x0 - 0.7, h - 0.2, z, x0 - 0.9, h + 0.5, z);
  segs.push(x1, h - 1.4, z, x1 + 0.9, h - 0.5, z, x1 + 0.9, h - 0.5, z, x1 + 1.2, h - 0.6, z);
  // roots spreading on the ground
  segs.push(x0, 0.02, z1, x0 - 0.7, 0.02, z1 + 0.5, x1, 0.02, z1, x1 + 0.6, 0.02, z1 + 0.6, x1, 0.02, z0, x1 + 0.8, 0.02, z0 - 0.3);
  scene.add(clip(lines(segs, inkLine("ink"))), clip(lines(bark, inkLine("ink", 1.2, FINE))));
  const base = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  scene.add(groundPoly(hull([...base, ...base.map(([bx, bz]) => [bx + h * SUN[0], bz + h * SUN[1]])]), shadowMat));
  const obj = { tree: true, mesh, box: { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }, top: new THREE.Vector3(x, h + 0.6, z), door: new THREE.Vector3(x + 0.15, 0, z1 + 0.5) };
  mesh.userData.tree = obj;
  return obj;
})();

const bunny = (() => {
  const rabbit = makeRabbit({ flat: figure, reduceMotion });
  const g = new THREE.Group(), art = rabbit.group;
  g.add(art);
  for (const m of rabbit.solids) if (!(m.geometry.parameters.radius < 0.03)) pen.shell(m);   // every part but the eyes and nose gets an outline
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), flat("ochre-dk", { transparent: true, opacity: 0.7, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.scale.set(1.3, 0.55, 1); sh.position.set(0.12, 0.02, 0.05);
  sh.renderOrder = -0.8;
  g.add(sh);
  g.position.set(BUNNY_START.x, 0, BUNNY_START.z);
  g.scale.setScalar(1.15);
  scene.add(g);
  const b = { g, art, sh, rabbit, target: null, hop: 0, face: 1, state: "sit", gone: 0 };
  // where it was last time: still sitting somewhere on the trail, or already inside the trunk
  if (progress.bunny) {
    if (progress.bunny.state === "gone") { b.state = "gone"; g.visible = false; }
    else if (Number.isFinite(progress.bunny.x) && Number.isFinite(progress.bunny.z)) g.position.set(progress.bunny.x, 0, progress.bunny.z);
  }
  return b;
})();

const moveBunny = (dt, t) => {
  const b = bunny;
  if (b.state === "gone") return;
  const p = b.g.position, toTree = new THREE.Vector3(tree.door.x - p.x, 0, tree.door.z - p.z);
  if (b.state === "sit") {
    // idle: a small twitch now and then
    b.art.position.y = 0;
    b.rabbit.update(dt, t, false, 0, 0, b.hop);
    const near = Math.hypot(walker.position.x - p.x, walker.position.z - p.z) < SHY;
    if (near) {
      const d = toTree.length();
      b.target = d <= HOP_AWAY + 1.5 ? tree.door.clone() : p.clone().addScaledVector(toTree.normalize(), HOP_AWAY);
      b.state = "run";
    }
    return;
  }
  if (b.state === "run") {
    const dx = b.target.x - p.x, dz = b.target.z - p.z, d = Math.hypot(dx, dz);
    b.rabbit.update(dt, t, true, dx, dz, b.hop);
    const stepLen = Math.min(d, BUNNY_SPEED * dt);
    if (d > 0.02) { p.x += (dx / d) * stepLen; p.z += (dz / d) * stepLen; }
    b.hop += stepLen * 2.4;
    const arc = Math.abs(Math.sin(b.hop));
    b.art.position.y = arc * 0.35;
    b.sh.scale.set(1.3 * (1 - arc * 0.3), 0.55 * (1 - arc * 0.3), 1);
    if (d <= 0.02) {
      b.art.position.y = 0;
      const atDoor = Math.hypot(p.x - tree.door.x, p.z - tree.door.z) < 0.05;
      b.state = atDoor ? "enter" : "sit";
    }
    return;
  }
  if (b.state === "enter") {
    // into the hollow: it shrinks into the dark and is gone
    b.gone += dt / 0.6;
    const k = Math.min(1, b.gone);
    p.z = tree.door.z - k * 0.7;
    b.g.scale.setScalar(1.15 * (1 - k));
    if (k >= 1) { b.state = "gone"; b.g.visible = false; }
  }
};

/* where you clicked: a small inked ring that fades */
// circleSegs gives (x, y, 0); turn it into (x, 0, y) so it lies on the ground
const ringSegs = circleSegs(0.45, 0.45, 40), flatRing = [];
for (let i = 0; i < ringSegs.length; i += 3) flatRing.push(ringSegs[i], 0.03, ringSegs[i + 1]);
const marker = lines(flatRing, inkLine("ink", 1.6, { over: 0, wob: 0, opacity: 0 }));
scene.add(marker);
let markerAge = 9;

/* ---------- moving around ---------- */
const BOUNDS = { minX: -WORLD, maxX: WORLD, minZ: -WORLD, maxZ: WORLD };
const R = 0.45; // walker radius
let path = [], onArrive = null, stuckFor = 0;

const obstacles = [...stones, tree, cottage, dryTree, stranger];
const pushOut = (p) => {
  for (const s of obstacles) {
    const b = s.box;
    if (p.x > b.minX - R && p.x < b.maxX + R && p.z > b.minZ - R && p.z < b.maxZ + R) {
      const pens = [[p.x - (b.minX - R), "x", b.minX - R], [(b.maxX + R) - p.x, "x", b.maxX + R], [p.z - (b.minZ - R), "z", b.minZ - R], [(b.maxZ + R) - p.z, "z", b.maxZ + R]];
      pens.sort((a, c) => a[0] - c[0]);
      p[pens[0][1]] = pens[0][2];
      return s;
    }
  }
  return null;
};
const clampBounds = p => {
  p.x = THREE.MathUtils.clamp(p.x, BOUNDS.minX, BOUNDS.maxX);
  p.z = THREE.MathUtils.clamp(p.z, BOUNDS.minZ, BOUNDS.maxZ);
  return p;
};
const walkTo = (pt, then = null) => {
  const t = clampBounds(new THREE.Vector3(pt.x, 0, pt.z));
  pushOut(t);
  path = [t];
  onArrive = then;
  stuckFor = 0;
};
const detour = (s, target) => {
  const b = s.box, m = R + 0.35;
  const corners = [[b.minX - m, b.minZ - m], [b.maxX + m, b.minZ - m], [b.maxX + m, b.maxZ + m], [b.minX - m, b.maxZ + m]];
  const p = walker.position;
  let best = null, bestD = Infinity;
  for (const [x, z] of corners) {
    const d = Math.hypot(x - p.x, z - p.z) + Math.hypot(target.x - x, target.z - z);
    if (d < bestD) { bestD = d; best = new THREE.Vector3(x, 0, z); }
  }
  path.unshift(best);
};

const step = (dt) => {
  if (!path.length) return false;
  const target = path[0], p = walker.position;
  const dx = target.x - p.x, dz = target.z - p.z, dist = Math.hypot(dx, dz);
  if (dist < 0.06) {
    path.shift();
    if (!path.length && onArrive) { const f = onArrive; onArrive = null; f(); }
    return path.length > 0;
  }
  const want = Math.min(dist, WALK_SPEED * dt);
  const before = p.clone();
  p.x += (dx / dist) * want;
  p.z += (dz / dist) * want;
  const hit = pushOut(p);
  clampBounds(p);
  const moved = p.distanceTo(before);
  progress.distance += moved;
  lastMove.dx = p.x - before.x; lastMove.dz = p.z - before.z; lastMove.moved = moved;
  if (hit && moved < want * 0.35) {
    stuckFor += dt;
    if (stuckFor > 0.12) { detour(hit, path[path.length - 1]); stuckFor = 0; }
  } else stuckFor = 0;
  return true;
};

/* ---------- picking ---------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const meshes = [...stones.map(s => s.mesh), tree.mesh, ...cottage.meshes, ...dryTree.meshes, ...stranger.meshes];
const pick = (e) => {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  // ignore anything the near clip has cut away (it is invisible, so it shouldn't catch clicks)
  const hit = ray.intersectObjects(meshes, false).find(h => h.point.z <= nearClip.constant);
  if (hit) {
    const u = hit.object.userData;
    return u.tree ? { tree: true } : u.cottage ? { cottage: true } : u.stranger ? { stranger: true } : { stone: u.stone };
  }
  const pt = ray.ray.intersectPlane(groundPlane, new THREE.Vector3());
  return pt && pt.distanceTo(camera.position) < 600 ? { ground: pt } : null;
};

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let tagStone = null, tagUntil = 0;
const showTag = (s, ms = 0) => {
  tagStone = s;
  tagUntil = ms ? performance.now() + ms : 0;
  const p = s.project;
  tag.innerHTML = !p
    ? `<b>An empty stone</b><span>Something new will stand here.</span>`
    : `<b>${esc(p.title)}</b>${p.meta ? `<span>${esc(p.meta)}</span>` : ""}${s.active ? `<em>${touch ? "Tap" : "Click"} to visit</em>` : `<span>No page yet</span>`}`;
  tag.classList.toggle("gold", s.active);
  tag.hidden = false;
};
const hideTag = () => { tagStone = null; tag.hidden = true; };
const showNote = (at, html, ms = 3200) => {
  tagStone = at;
  tagUntil = performance.now() + ms;
  tag.innerHTML = html;
  tag.classList.remove("gold");
  tag.hidden = false;
};
const showTreeNote = () => showNote(tree, `<b>An old hollow trunk</b><span>You are not ready to follow yet.</span>`);
const showCottageNote = () => showNote(cottage, `<b>A weathered cottage</b><span>The door is shut. No one answers.</span>`);

let hoverEv = null;
renderer.domElement.addEventListener("pointermove", e => { if (e.pointerType === "mouse") hoverEv = e; });
renderer.domElement.addEventListener("pointerleave", () => { hoverEv = null; if (!tagUntil) hideTag(); renderer.domElement.style.cursor = ""; });

let leaving = false;

/* asking before leaving: "Continue to …?" */
const ask = document.getElementById("ask"), askQ = document.getElementById("ask-q");
const askYes = document.getElementById("ask-yes"), askNo = document.getElementById("ask-no");
const flash = document.getElementById("flash");
let askStone = null;
const showAsk = (s) => {
  askStone = s;
  askQ.textContent = `Continue to ${s.project.title}?`;
  hideTag();
  ask.hidden = false;
  // no auto-focus: a focus ring would put a box back around the floating words
};
const hideAsk = () => { askStone = null; ask.hidden = true; };
askNo.addEventListener("click", () => { hideAsk(); renderer.domElement.focus?.(); });
askYes.addEventListener("click", () => { const s = askStone; hideAsk(); if (s) enter(s); });
addEventListener("keydown", e => { if (e.key === "Escape" && askStone) hideAsk(); });

/* saying yes: the stone lights up, the light floods the screen, then the project opens */
const LIGHT = new THREE.Color("#fff3cf");
let lit = null; // { s, t, mats: [{ m, from }] }
const enter = (s) => {
  leaving = true;
  hint.classList.add("gone");
  const url = new URL(s.project.url, location.href).href;
  if (reduceMotion) {
    veil.classList.add("on");
    setTimeout(() => { location.href = url; }, 350);
    return;
  }
  // give this stone its own copies of the shared materials so only it glows
  s.baseMats = s.mesh.material;
  s.mesh.material = s.baseMats.map(m => pen.rehatch(m.clone(), m));
  lit = { s, t: 0, mats: s.mesh.material.map(m => ({ m, from: m.color.clone() })) };
  // the light starts where the stone stands on screen
  v3.copy(s.mesh.position).project(camera);
  flash.style.setProperty("--fx", `${((v3.x + 1) / 2 * 100).toFixed(1)}%`);
  flash.style.setProperty("--fy", `${((1 - v3.y) / 2 * 100).toFixed(1)}%`);
  setTimeout(() => flash.classList.add("on"), 550);
  setTimeout(() => veil.classList.add("on"), 1350);
  setTimeout(() => { location.href = url; }, 1900);
};
const glowUp = (dt) => {
  if (!lit) return;
  lit.t += dt;
  const k = Math.min(1, lit.t / 0.9), e = k * k * (3 - 2 * k);
  for (const { m, from } of lit.mats) m.color.copy(from).lerp(LIGHT, e);
  const { s } = lit;
  if (s.halo) {
    s.halo.material.opacity = 0.3 + 0.7 * e;
    s.halo.scale.set(STONE_W * 2.8 * (1 + 2.5 * e), s.h * 1.35 * (1 + 1.2 * e), 1);
    s.pool.material.opacity = 0.3 + 0.6 * e;
    s.pool.scale.setScalar(STONE_W * 3.2 * (1 + 2 * e));
  }
  goldMat.opacity = 1;
};

/* hold the mouse (or a finger) down and the walker keeps heading for the pointer */
let held = null; // { id, ev, since, next }
const HOLD_AFTER = 220;   // ms before a press counts as holding
renderer.domElement.addEventListener("pointerdown", e => {
  if (e.button !== 0 || leaving) return;
  held = { id: e.pointerId, ev: e, since: performance.now(), next: 0, used: false };
});
renderer.domElement.addEventListener("pointermove", e => { if (held && e.pointerId === held.id) held.ev = e; });
const letGo = e => { if (held && (!e || e.pointerId === held.id)) { if (held.used) held.suppressUntil = performance.now() + 50; lastHold = held; held = null; } };
let lastHold = null;
addEventListener("pointerup", letGo);
addEventListener("pointercancel", letGo);
const followHold = (now) => {
  if (!held || leaving || now - held.since < HOLD_AFTER || now < held.next) return;
  held.next = now + 90;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((held.ev.clientX - r.left) / r.width) * 2 - 1, -((held.ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const pt = ray.ray.intersectPlane(groundPlane, new THREE.Vector3());
  if (!pt || pt.distanceTo(camera.position) > 600) return;
  held.used = true;
  hint.classList.add("gone");
  walkTo(pt);
};

renderer.domElement.addEventListener("click", e => {
  if (leaving) return;
  // the click that ends a long press only lets go; it shouldn't also open a stone
  if (lastHold && lastHold.used && performance.now() < lastHold.suppressUntil) { lastHold = null; return; }
  const hit = pick(e);
  if (!hit) return;
  hint.classList.add("gone");
  if (askStone && (!hit.stone || hit.stone !== askStone)) hideAsk();
  if (hit.tree) {
    walkTo(new THREE.Vector3(tree.door.x + 1.2, 0, tree.door.z + 1.4));
    showTreeNote();
    return;
  }
  if (hit.stranger) {
    // go and stand before him; he does the rest
    turnedAway = false;
    walkTo(new THREE.Vector3(STRANGER.x + (walker.position.x < STRANGER.x ? -1.6 : 1.6), 0, STRANGER.z + 0.4));
    return;
  }
  if (hit.cottage) {
    walkTo(cottage.front);
    showCottageNote();
    return;
  }
  if (hit.stone) {
    const s = hit.stone, b = s.box;
    const front = new THREE.Vector3(s.side > 0 ? b.minX - R - 0.4 : b.maxX + R + 0.4, 0, (b.minZ + b.maxZ) / 2 + 1.2);
    walkTo(front);
    if (s.active) showAsk(s);
    else showTag(s, 2600);
    return;
  }
  walkTo(hit.ground);
  marker.position.set(path[0].x, 0, path[0].z);
  markerAge = 0;
});
/* meeting the stranger: he reaches out, the words come, and you may take his embrace */
const meet = document.getElementById("meet"), meet1 = document.getElementById("meet-1"), meet2 = document.getElementById("meet-2");
const meetChoice = document.getElementById("meet-choice");
const MEET_NEAR = 6.5, MEET_FAR = 10;
let meeting = null;   // { since } while he is reaching out to you
let turnedAway = false, ending = null;
const showMeet = () => {
  meeting = { since: performance.now() };
  meet1.hidden = false; meet2.hidden = true; meetChoice.hidden = true;
  meet.hidden = false;
};
const hideMeet = () => { meeting = null; meet.hidden = true; };
document.getElementById("meet-no").addEventListener("click", () => { hideMeet(); turnedAway = true; });
document.getElementById("meet-yes").addEventListener("click", () => embrace());
addEventListener("keydown", e => { if (e.key === "Escape" && meeting) { hideMeet(); turnedAway = true; } });

const embrace = () => {
  hideMeet();
  hideAsk(); hideTag();
  leaving = true;               // no more walking: this is the end of this game
  held = null;
  ending = { t: 0, from: null };
  walkTo(new THREE.Vector3(STRANGER.x + stranger.face * 1.25, 0, STRANGER.z + 0.15), () => { ending.from = walker.position.clone(); });
};

const walkerMats = [...wanderer.materials, shadow.material];
const meetFrame = (dt, now) => {
  const s = stranger, p = walker.position;
  const d = Math.hypot(p.x - STRANGER.x, p.z - STRANGER.z);
  // he turns toward you; the forms inside him keep drifting
  if (!ending) s.face = p.x < STRANGER.x ? -1 : 1;
  s.art.scale.x = s.face;
  s.uniforms.uTime.value = reduceMotion ? 20 : now / 1000;
  // close enough: he reaches out, the words come one by one
  if (!ending) {
    if (d > MEET_FAR) turnedAway = false;
    if (!meeting && !turnedAway && d < MEET_NEAR) showMeet();
    if (meeting && d > MEET_FAR) hideMeet();
  }
  const reachTo = meeting || ending ? 1 : 0;
  s.reach += (reachTo - s.reach) * (1 - Math.exp(-dt * 2.2));
  s.uniforms.uReach.value = s.reach;
  if (meeting) {
    const a = (now - meeting.since) / 1000;
    if (a > 2.4 && meet2.hidden) meet2.hidden = false;        // "…final." — a pause — "life is eternal."
    if (a > 4.0 && meetChoice.hidden) meetChoice.hidden = false;
    v3.copy(s.top).project(camera);
    const W = stage.clientWidth, H = stage.clientHeight, mw = meet.offsetWidth / 2;
    meet.style.left = `${THREE.MathUtils.clamp((v3.x + 1) / 2 * W, mw + 12, W - mw - 12)}px`;
    meet.style.top = `${THREE.MathUtils.clamp((1 - v3.y) / 2 * H, meet.offsetHeight + 80, H - 20)}px`;
  }
  // the embrace: you sink into the tree's shadow, the tree leafs out, then everything goes white
  if (ending && ending.from) {
    ending.t += dt;
    const k = smooth(ending.t / 2.4);
    p.lerpVectors(ending.from, dryTree.shadowAt, k * 0.35);
    walker.scale.set(1 + k * 0.6, Math.max(0.02, 1 - k), 1);
    if (ending.t > 1.2 && !ending.unlined) { ending.unlined = true; for (const sh of walkerShells) sh.visible = false; }   // no more outline: only a fading shape
    for (const m of walkerMats) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = (m === shadow.material ? 0.75 : 1) * (1 - smooth((ending.t - 1.2) / 1.4)); }
    const g = ending.t - 2.4;   // leaves come back
    for (const leaf of dryTree.leaves) {
      const lk = smooth((g - leaf.userData.delay) / 1.6);
      leaf.visible = lk > 0;
      leaf.scale.setScalar(Math.max(0.001, lk));
    }
    dryTree.crownShadow.material.opacity = 0.55 * smooth((g - 0.4) / 2.5);
    if (g > 3.8 && !ending.white) {
      ending.white = true;
      whiteout.classList.add("on");
      setTimeout(newGame, 2000);
    }
  }
};
const whiteout = document.getElementById("whiteout");
const newGame = () => { reset(); location.reload(); };

// coming back with the browser's back button: put everything back as it was
addEventListener("pageshow", () => {
  leaving = false;
  veil.classList.remove("on");
  flash.classList.remove("on");
  hideAsk();
  if (lit) {
    const { s } = lit;
    s.mesh.material = s.baseMats;
    if (s.halo) { s.halo.scale.set(STONE_W * 2.8, s.h * 1.35, 1); s.pool.scale.setScalar(STONE_W * 3.2); }
    lit = null;
  }
});

/* ---------- sizing ---------- */
const v3 = new THREE.Vector3();
const resize = () => {
  const w = stage.clientWidth, h = stage.clientHeight, aspect = w / h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));   // follows browser zoom; frame() calls in for a move to another screen
  renderer.setSize(w, h, false);
  pen.setSize(w, h, renderer.getPixelRatio());
  camera.aspect = aspect;
  // keep at least ~62° across on tall phone screens
  camera.fov = Math.min(78, Math.max(50, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(31)) / aspect))));
  // shift the lens instead of tilting the camera, so monoliths stay upright like in the drawing
  camera.setViewOffset(w, h, 0, -(HORIZON - 0.5) * h, w, h);
  camera.updateProjectionMatrix();
  // a wider lens (tall phone screens) draws everything smaller: the pen goes finer with it, part of the way
  pen.shared.uRef.value = 34 * Math.sqrt(Math.tan(THREE.MathUtils.degToRad(25)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  // and the sky's lines follow the size of the planet on screen (117 px across half of it is full weight)
  pen.shared.uSky.value = THREE.MathUtils.clamp(Math.sqrt(Math.min(1, aspect) * (aspect < 1 ? 0.3 : 0.26) * h / 234), 0.6, 1);
  // the backdrop sits at a fixed spot on screen
  const D = 1000, halfH = D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), halfW = halfH * aspect;
  const r = Math.min(halfH, halfW) * (aspect < 1 ? 0.3 : 0.26);
  planet.scale.setScalar(r);
  const lift = 2 * (HORIZON - 0.5) * halfH; // undo the lens shift for things placed by screen position
  planet.position.set((aspect < 1 ? 0.3 : 0.42) * halfW, (aspect < 1 ? 0.62 : 0.66) * halfH + lift, -D);
  wisps.scale.set(halfW, halfH, 1);
  // just behind the planet, so it hides the stars it passes over
  stars.scale.set(halfW * 1.04, halfH * 1.04, 1);
  stars.position.set(0, lift * 1.04, -D * 1.04);
  wisps.position.set(0, lift + (aspect < 1 ? -0.22 * halfH : 0), -D + 5); // just in front of the planet
  camBack = aspect < 0.8 ? 40 : 32;
};
new ResizeObserver(resize).observe(stage);
resize();

/* ---------- day and night ----------
   In-game time runs while the page is open. The first 10 minutes are day
   (the palette as drawn), the next 10 are night (the site's dark palette,
   with stars), and so on. Each change takes DUSK seconds. */
const DAY = 600, DUSK = 40;
const smooth = k => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const nightness = (time) => {
  const p = time % (2 * DAY);
  if (p >= DAY) return smooth((p - DAY) / DUSK);             // day → night
  return time < 2 * DAY ? 0 : 1 - smooth(p / DUSK);         // night → day (not on the very first morning)
};
const SKY_VARS = ["sky-top", "sky-mid", "sky-low", "ochre"];
const skyDay = SKY_VARS.map(n => token(n, "light")), skyNight = SKY_VARS.map(n => token(n, "dark"));
let shownNight = -1;
const setNight = (k) => {
  k = Math.round(k * 200) / 200;          // only repaint when it visibly changes
  if (k === shownNight) return;
  shownNight = k;
  const quick = smooth((k - 0.4) / 0.2);
  for (const e of tinted) e.mat.color.lerpColors(e.day, e.night, e.swap ? quick : k);
  pen.setNight(k);
  // the sky gradient behind the canvas is CSS: blend its colours the same way
  SKY_VARS.forEach((n, i) => stage.style.setProperty(`--${n}`, `color-mix(in srgb, ${skyDay[i]} ${(100 - k * 100).toFixed(1)}%, ${skyNight[i]})`));
  // page text (menu, notes) flips to the dark palette once it is more night than day
  document.documentElement.dataset.theme = k > 0.5 ? "dark" : "light";
  starMat.opacity = smooth((k - 0.4) / 0.6) * 0.9;
  stars.visible = k > 0.4;
};

/* ---------- saving ---------- */
let saveIn = 2;
const store = () => {
  if (ending) return;   // the game is over: a new one starts fresh
  progress.walker = { x: +walker.position.x.toFixed(2), z: +walker.position.z.toFixed(2) };
  const bp = bunny.g.position;
  // a rabbit caught mid-hop is saved where it was heading, sitting
  const at = bunny.state === "run" && bunny.target ? bunny.target : bp;
  progress.bunny = bunny.state === "gone" || bunny.state === "enter" ? { state: "gone" } : { state: "sit", x: +at.x.toFixed(2), z: +at.z.toFixed(2) };
  progress.distance = +progress.distance.toFixed(2);
  progress.playtime = +progress.playtime.toFixed(1);
  save();
};
addEventListener("pagehide", store);
document.addEventListener("visibilitychange", () => { if (document.hidden) store(); });

/* ---------- the pen's own inks follow day and night like every other colour ---------- */
tint({ color: pen.ink }, "ink");
tint({ color: pen.hatchInk }, SHADE_INK);

/* ---------- loop ---------- */
let last = performance.now(), t = 0;
const camTarget = new THREE.Vector3();
const frame = (now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  progress.playtime += dt;
  if (Math.min(devicePixelRatio, 2) !== renderer.getPixelRatio()) resize();   // moved to a screen with another pixel density: no size changes, so nothing else tells us
  setNight(nightness(progress.playtime));
  if ((saveIn -= dt) <= 0) { saveIn = 2; store(); }
  const moving = step(dt);
  if (!moving) lastMove.moved = 0;
  wanderer.update(dt, t, moving, lastMove.dx, lastMove.dz, lastMove.moved);
  moveBunny(dt, t);
  followHold(now);
  meetFrame(dt, now);
  flicker(t, now);

  const wx = walker.position.x, lag = THREE.MathUtils.clamp(wx, -AVENUE * 1.5, AVENUE * 1.5) * 0.45;
  camTarget.set(wx - lag, CAM_Y, walker.position.z + camBack);
  if (!camera.userData.placed) { camera.position.copy(camTarget); camera.userData.placed = true; }
  camera.position.lerp(camTarget, 1 - Math.exp(-dt * 3));
  far.position.set(camera.position.x, 0, camera.position.z);
  nearClip.constant = camera.position.z - camBack * 0.55;
  buildMarks(camera.position.x, camera.position.z - camBack);

  // sky gradient ends where the ground begins
  v3.set(camera.position.x, 0, camera.position.z + MESA_Z).project(camera);
  stage.style.setProperty("--horizon", `${((1 - v3.y) / 2 * 100).toFixed(2)}%`);

  const pulse = reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.6);
  for (const g of glows) g.material.opacity = 0.16 + 0.14 * pulse;
  goldMat.opacity = 0.7 + 0.3 * pulse;
  glowUp(dt);

  // the sky keeps moving slowly: the planet turns, its ring spins and leans, the wind blows
  if (!reduceMotion) {
    planetU.uTurn.value = t * 0.09;
    turnRing(-t * 0.06, TILT + Math.sin(t * 0.12) * 0.025);
    blowWisps(t);
  }

  markerAge += dt;
  marker.material.opacity = Math.max(0, 0.8 - markerAge * 0.9);
  marker.scale.setScalar(1 + markerAge * 0.4);
  marker.visible = markerAge < 0.9;

  if (hoverEv) {
    const hit = pick(hoverEv);
    renderer.domElement.style.cursor = hit ? "pointer" : "";
    if (hit && hit.stone && !askStone) showTag(hit.stone);
    else if (hit && hit.tree) { /* the note only answers a click */ }
    else if (!tagUntil && !leaving) hideTag();
  }
  if (tagUntil && now > tagUntil) { tagUntil = 0; hideTag(); }
  if (askStone) {
    v3.copy(askStone.top).project(camera);
    const W = stage.clientWidth, H = stage.clientHeight, aw = ask.offsetWidth / 2;
    ask.style.left = `${THREE.MathUtils.clamp((v3.x + 1) / 2 * W, aw + 12, W - aw - 12)}px`;
    ask.style.top = `${THREE.MathUtils.clamp((1 - v3.y) / 2 * H, ask.offsetHeight + 80, H - 20)}px`;
  }
  if (tagStone) {
    v3.copy(tagStone.top).project(camera);
    tag.style.left = `${((v3.x + 1) / 2) * stage.clientWidth}px`;
    tag.style.top = `${((1 - v3.y) / 2) * stage.clientHeight}px`;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
document.body.classList.add("gl-ready");
