/* ------------------------------------------------------------------
   HOMEPAGE SCENE — the inked plain at dusk, as a place you can walk.
   Click the ground to walk there. Each monolith is a project from
   projects.js: gold ones open their page, the rest are placeholders.
------------------------------------------------------------------- */
import * as THREE from "three";
import { LineSegments2 } from "./vendor/three/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "./vendor/three/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "./vendor/three/lines/LineMaterial.js";
import { projects } from "./projects.js";

/* layout — tweak freely */
const PAIRS = 14;          // monoliths per side
const SPACING = 13;        // distance between pairs
const FIRST_Z = -1;         // z of the front pair
const AVENUE = 8;          // half width of the path between the rows
const STONE_W = 3.2;       // stone width/depth
const WALK_SPEED = 5.5;    // units per second
const CAM_Y = 4.2;
let camBack = 24;          // set in resize(): further back on tall phone screens
const HORIZON = 0.6;     // where the horizon sits, from the top of the screen (0–1)
const GOLD = "#f2cf7a";

const stage = document.getElementById("stage");
const tag = document.getElementById("tag");
const hint = document.getElementById("hint");
const veil = document.getElementById("veil");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(pointer: coarse)").matches;
if (touch) hint.textContent = "Tap the ground to walk. Golden stones open a project.";

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch (e) {
  document.body.classList.add("no-gl");
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
stage.prepend(renderer.domElement);

/* ---------- colours come from the site's CSS tokens (light + dark) ---------- */
const probe = document.createElement("i");
probe.style.display = "none";
document.body.append(probe);
const tinted = [];
const token = name => { probe.style.color = name.startsWith("#") ? name : `var(--${name})`; return getComputedStyle(probe).color; };
const tint = (mat, name) => { tinted.push([mat, name]); mat.color.set(token(name)); return mat; };
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  for (const [m, n] of tinted) m.color.set(token(n));
});

const flat = (name, extra = {}) => tint(new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...extra }), name);
const lineMats = [];
const inkLine = (name, width = 1.4, extra = {}) => {
  const m = new LineMaterial({ linewidth: width, ...extra });
  lineMats.push(m);
  return tint(m, name);
};
const lines = (segs, mat) => {
  const g = new LineSegmentsGeometry();
  g.setPositions(segs);
  const l = new LineSegments2(g, mat);
  l.computeLineDistances?.();
  return l;
};

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 6000);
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
far.add(lines(mesaSegs, inkLine("ink")));

// the converging lines on the ground are world-fixed
const groundSegs = [];
for (const x of [-120, -48, -22, -4, 4, 22, 48, 120]) groundSegs.push(x, 0.01, 60, x, 0.01, MESA_Z - 200);
scene.add(lines(groundSegs, inkLine("ink", 1, { transparent: true, opacity: 0.4 })));

/* ---------- sky: planet, ring, wisps — fixed to the view like a painted backdrop ---------- */
const sky = new THREE.Group();
camera.add(sky);
const skyMat = (m) => m;
const planet = new THREE.Group();
planet.add(new THREE.Mesh(new THREE.CircleGeometry(1, 64), skyMat(flat("peach"))));
const half = new THREE.Mesh(new THREE.CircleGeometry(1, 64, Math.PI, Math.PI), skyMat(flat("rose", { transparent: true, opacity: 0.7 })));
planet.add(half);
const circleSegs = (rx, ry, n = 96, rot = 0, oy = 0) => {
  const s = [], c = Math.cos(rot), si = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
    const p = t => { const x = Math.cos(t) * rx, y = Math.sin(t) * ry; return [x * c - y * si, x * si + y * c + oy, 0]; };
    s.push(...p(a), ...p(b));
  }
  return s;
};
planet.add(lines(circleSegs(1, 1), skyMat(inkLine("ink"))));
planet.add(lines(circleSegs(1.95, 0.27, 128, -0.14, 0.06), skyMat(inkLine("ink"))));
sky.add(planet);
const wisps = lines([-0.31, 0.85, 0, -0.02, 0.85, 0, -0.22, 0.815, 0, 0.03, 0.815, 0], skyMat(inkLine("ink")));
sky.add(wisps);

/* ---------- monoliths ---------- */
const stones = [];          // { mesh, box, project, side, top }
const stoneMats = {
  right: [flat("lav"), flat("lav-lt"), flat("lav-lt"), flat("lav"), flat("peach"), flat("peach")],
  left: [flat("lav"), flat("lav"), flat("lav-lt"), flat("lav"), flat("lav-lt"), flat("lav-lt")],
};
const slots = new Array(PAIRS * 2).fill(null);
for (const p of projects.filter(p => p.stone)) if (p.stone >= 1 && p.stone <= slots.length && !slots[p.stone - 1]) slots[p.stone - 1] = p;
for (const p of projects.filter(p => !slots.includes(p))) { const i = slots.indexOf(null); if (i >= 0) slots[i] = p; }

const inkSegs = [], goldSegs = [];
const boxEdges = (x0, x1, y0, y1, z0, z1) => {
  const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  return [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].flatMap(([a, b]) => [...c[a], ...c[b]]);
};
const shadowMat = flat("ochre-dk", { side: THREE.DoubleSide, transparent: true, opacity: 0.75, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false });
const hull = pts => {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
const groundPoly = (pts, mat, y = 0.02) => {
  // pts are [x, z]; shape lives in x/-z so it lies flat after rotating
  const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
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

slots.forEach((project, i) => {
  const k = Math.floor(i / 2), side = i % 2 === 0 ? 1 : -1;
  const h = 7.5 + ((k * 7 + (side > 0 ? 3 : 0)) % 5) * 0.55 + (k === 0 && side > 0 ? 1.5 : 0);
  const z = FIRST_Z - k * SPACING + (side < 0 ? -2.5 : 0);
  const x0 = side > 0 ? AVENUE : -AVENUE - STONE_W, x1 = x0 + STONE_W;
  const z0 = z - STONE_W / 2, z1 = z + STONE_W / 2;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(STONE_W, h, STONE_W), side > 0 ? stoneMats.right : stoneMats.left);
  mesh.position.set((x0 + x1) / 2, h / 2, z);
  scene.add(mesh);
  const active = !!(project && project.url);
  (active ? goldSegs : inkSegs).push(...boxEdges(x0, x1, 0, h, z0, z1));
  // the little carved notches on the front face
  const nx = x0 + STONE_W * 0.2;
  inkSegs.push(nx, h * 0.82, z1 + 0.01, nx, h * 0.7, z1 + 0.01, nx, h * 0.5, z1 + 0.01, nx, h * 0.45, z1 + 0.01);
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
  }
});
scene.add(lines(inkSegs, inkLine("ink")));
const goldMat = inkLine(GOLD, 1.8, { transparent: true });
if (goldSegs.length) scene.add(lines(goldSegs, goldMat));

/* ---------- the walker ---------- */
const walker = new THREE.Group();
scene.add(walker);
const bodyMat = inkLine("ink", 1.6);
const body = lines(new Array(6 * 6).fill(0), bodyMat);
walker.add(body);
const head = new THREE.Group();
head.add(new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), flat("paper")));
head.add(lines(circleSegs(0.17, 0.17, 32), bodyMat));
head.position.y = 1.62;
walker.add(head);
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.14), flat("ochre-dk", { polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.02;
walker.add(shadow);
let phase = 0, mirror = 1;
const pose = (moving) => {
  const swing = moving ? Math.sin(phase) * 0.32 : 0, bob = moving ? Math.abs(Math.cos(phase)) * 0.04 : 0;
  const hip = [0, 0.86 + bob], neck = [0, 1.45 + bob], sh = [0, 1.36 + bob];
  const limb = (o, len, a) => [o[0] + Math.sin(a) * len * mirror, o[1] - Math.cos(a) * len];
  const segs = [
    [neck, hip],
    [hip, limb(hip, 0.86, -0.2 + swing)],
    [hip, limb(hip, 0.86, 0.24 - swing)],
    [sh, limb(sh, 0.55, -0.55 - swing * 0.8)],
    [sh, limb(sh, 0.55, 0.5 + swing * 0.8)],
    [[-0.13 * mirror, 1.08 + bob], [-0.17 * mirror, 0.96 + bob]], // the little satchel strap
  ];
  const arr = body.geometry.attributes.instanceStart.data.array;
  segs.forEach(([a, b], i) => arr.set([a[0], a[1], 0, b[0], b[1], 0], i * 6));
  body.geometry.attributes.instanceStart.data.needsUpdate = true;
  head.position.y = 1.62 + bob;
  const len = 1.75 * Math.hypot(SUN[0], SUN[1]);
  shadow.scale.x = len;
  shadow.position.x = (len / 2) * (SUN[0] / Math.hypot(SUN[0], SUN[1]));
  shadow.position.z = (len / 2) * (SUN[1] / Math.hypot(SUN[0], SUN[1]));
  shadow.rotation.z = -Math.atan2(SUN[1], SUN[0]);
};
body.geometry.computeBoundingSphere = function () { this.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2); };
body.frustumCulled = false;
walker.position.set(0, 0, -3);
pose(false);

/* where you clicked: a small inked ring that fades */
// circleSegs gives (x, y, 0); turn it into (x, 0, y) so it lies on the ground
const ringSegs = circleSegs(0.45, 0.45, 40), flatRing = [];
for (let i = 0; i < ringSegs.length; i += 3) flatRing.push(ringSegs[i], 0.03, ringSegs[i + 1]);
const marker = lines(flatRing, inkLine("ink", 1.4, { transparent: true, opacity: 0 }));
scene.add(marker);
let markerAge = 9;

/* ---------- moving around ---------- */
const BOUNDS = { minX: -40, maxX: 40, minZ: FIRST_Z - PAIRS * SPACING - 10, maxZ: 12 };
const R = 0.45; // walker radius
let path = [], onArrive = null, stuckFor = 0;

const pushOut = (p) => {
  for (const s of stones) {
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
  if (Math.abs(dx) > 0.02) mirror = dx > 0 ? 1 : -1;
  phase += moved * 3.4;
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
const meshes = stones.map(s => s.mesh);
const pick = (e) => {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(meshes, false)[0];
  if (hit) return { stone: hit.object.userData.stone };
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
    : `<b>${esc(p.title)}</b>${p.meta ? `<span>${esc(p.meta)}</span>` : ""}${s.active ? `<em>${touch ? "Tap" : "Click"} to open</em>` : `<span>No page yet</span>`}`;
  tag.classList.toggle("gold", s.active);
  tag.hidden = false;
};
const hideTag = () => { tagStone = null; tag.hidden = true; };

let hoverEv = null;
renderer.domElement.addEventListener("pointermove", e => { if (e.pointerType === "mouse") hoverEv = e; });
renderer.domElement.addEventListener("pointerleave", () => { hoverEv = null; if (!tagUntil) hideTag(); renderer.domElement.style.cursor = ""; });

let leaving = false;
renderer.domElement.addEventListener("click", e => {
  if (leaving) return;
  const hit = pick(e);
  if (!hit) return;
  hint.classList.add("gone");
  if (hit.stone) {
    const s = hit.stone, b = s.box;
    const front = new THREE.Vector3(s.side > 0 ? b.minX - R - 0.4 : b.maxX + R + 0.4, 0, (b.minZ + b.maxZ) / 2 + 1.2);
    if (s.active) {
      walkTo(front);
      leaving = true;
      showTag(s);
      veil.classList.add("on");
      setTimeout(() => { location.href = new URL(s.project.url, location.href).href; }, 650);
    } else {
      walkTo(front);
      showTag(s, 2600);
    }
    return;
  }
  walkTo(hit.ground);
  marker.position.set(path[0].x, 0, path[0].z);
  markerAge = 0;
});
// coming back with the browser's back button: lift the veil again
addEventListener("pageshow", () => { leaving = false; veil.classList.remove("on"); });

/* ---------- sizing ---------- */
const v3 = new THREE.Vector3();
const resize = () => {
  const w = stage.clientWidth, h = stage.clientHeight, aspect = w / h;
  renderer.setSize(w, h, false);
  camera.aspect = aspect;
  // keep at least ~62° across on tall phone screens
  camera.fov = Math.min(78, Math.max(50, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(31)) / aspect))));
  // shift the lens instead of tilting the camera, so monoliths stay upright like in the drawing
  camera.setViewOffset(w, h, 0, -(HORIZON - 0.5) * h, w, h);
  camera.updateProjectionMatrix();
  for (const m of lineMats) m.resolution.set(w, h);
  // the backdrop sits at a fixed spot on screen
  const D = 1000, halfH = D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), halfW = halfH * aspect;
  const r = Math.min(halfH, halfW) * (aspect < 1 ? 0.3 : 0.26);
  planet.scale.setScalar(r);
  const lift = 2 * (HORIZON - 0.5) * halfH; // undo the lens shift for things placed by screen position
  planet.position.set((aspect < 1 ? 0.3 : 0.42) * halfW, (aspect < 1 ? 0.62 : 0.66) * halfH + lift, -D);
  wisps.scale.set(halfW, halfH, 1);
  wisps.position.set(aspect < 1 ? -0.3 * halfW : 0, lift + (aspect < 1 ? -0.22 * halfH : 0), -D);
  camBack = aspect < 0.8 ? 30 : 24;
};
new ResizeObserver(resize).observe(stage);
resize();

/* ---------- loop ---------- */
let last = performance.now(), t = 0;
const camTarget = new THREE.Vector3();
const frame = (now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  const moving = step(dt);
  pose(moving);

  camTarget.set(walker.position.x * 0.55, CAM_Y, walker.position.z + camBack);
  if (!camera.userData.placed) { camera.position.copy(camTarget); camera.userData.placed = true; }
  camera.position.lerp(camTarget, 1 - Math.exp(-dt * 3));
  far.position.set(camera.position.x, 0, camera.position.z);

  // sky gradient ends where the ground begins
  v3.set(camera.position.x, 0, camera.position.z + MESA_Z).project(camera);
  stage.style.setProperty("--horizon", `${((1 - v3.y) / 2 * 100).toFixed(2)}%`);

  const pulse = reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.6);
  for (const g of glows) g.material.opacity = 0.16 + 0.14 * pulse;
  goldMat.opacity = 0.7 + 0.3 * pulse;

  markerAge += dt;
  marker.material.opacity = Math.max(0, 0.8 - markerAge * 0.9);
  marker.scale.setScalar(1 + markerAge * 0.4);

  if (hoverEv) {
    const hit = pick(hoverEv);
    renderer.domElement.style.cursor = hit ? "pointer" : "";
    if (hit && hit.stone) showTag(hit.stone);
    else if (!tagUntil && !leaving) hideTag();
  }
  if (tagUntil && now > tagUntil) { tagUntil = 0; hideTag(); }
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
