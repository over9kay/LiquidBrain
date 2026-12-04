/* ------------------------------------------------------------------
   HOMEPAGE SCENE — the inked plain at dusk, as a place you can walk.
   Click the ground to walk there. Stones light up under the pointer,
   the planet in the sky switches between day and night, and a wilted
   flower near the start blooms again when you visit it.

   This file is the stage: the camera, the colours, the helpers every
   part of the world shares (the `kit`), the walker, walking and
   picking, the stranger's question, day and night, the sun that every
   shadow follows, saving and the loop.
   The parts of the world each have a file of their own: sky.js,
   stones.js, ground.js, mountain.js, cottage.js, stranger.js, rabbit.js, flower.js.
------------------------------------------------------------------- */
import * as THREE from "three";
import { layout } from "./layout.js";
import { progress, returning, save, reset } from "./progress.js";
import { createPen } from "./pen.js";
import { makeWanderer } from "./characters.js";
import { makeSky } from "./world/sky.js";
import { makeStones } from "./world/stones.js";
import { makeGround } from "./world/ground.js";
import { makeMountain } from "./world/mountain.js";
import { makeCottage } from "./world/cottage.js";
import { makeStranger } from "./world/stranger.js";
import { makeRabbitAndTree } from "./world/rabbit.js";
import { makeFlower } from "./world/flower.js";

/* layout — tweak freely */
const WORLD = 1750;        // you can walk this far from the start in every direction (~5 min at WALK_SPEED)
const SPACING = 36;        // distance between the pairs of stones at the front (the stones behind them stand further and further apart)
const FIRST_Z = -1;         // z of the front pair
const AVENUE = 18;         // half width of the path between the rows
const STONE_W = 3.2;       // width and depth of a tall stone at the front
const WALK_SPEED = 5.5;    // units per second
/* the lens, for wide screens and for tall ones (phones). It stands close behind the walker, so the walker is the subject;
   near: how far behind, while you stand or walk away from it. far: it draws back while you walk toward it, so you see where you are going.
   y: its height. horizon: where the horizon sits, from the top of the screen (0–1). fov: the widest it opens, top to bottom, in degrees.
   start: where a new game begins (z), far enough south for the front pair of stones to stand in the opening
   picture; a tall screen is narrow, so there the game begins further south. side: out on the plain the lens keeps toward the avenue
   by this share of half the picture; a narrow screen has less to spare, or what you walk up to would stand outside it.
   A tall screen also opens the lens wider (fov), to keep some width in the picture */
const LENS = { wide: { near: 15, far: 29, y: 3.3, horizon: 0.6, fov: 50, start: 26, side: 0.45 }, tall: { near: 19, far: 33, y: 3.5, horizon: 0.6, fov: 66, start: 58, side: 0.2 } };
const LENS_MIX = [0.8, 1.2];   // width / height of the screen: the tall lens up to the first, the wide lens from the second, a mix between
const lens = { ...LENS.wide };   // the lens in use: resize() mixes it from the two, so a window dragged narrower changes the picture little by little
let camBack = 0;           // how far behind the walker it is: set in resize(), eased in frame()

const stage = document.getElementById("stage");
const tag = document.getElementById("tag");
const hint = document.getElementById("hint");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(pointer: coarse)").matches;
if (touch) hint.textContent = "Tap the ground to walk.";
if (returning) hint.classList.add("gone"); // you have been here before

let renderer;
try {
  // stencil: lets the pen darken the ground once where two shadows overlap (pen.js, hatch: shadow)
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, stencil: true });
} catch (e) {
  document.body.classList.add("no-gl");
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
// the pen (pen.js): every outline is a stroke of its own, shade sides and shadows carry hand hatching
const pen = createPen(renderer);
// near clip, like a game engine's: the trunk and the cottage are cut away where they come closer to the lens
// than this plane, so nothing you walk past can block the view of the walker. The stones are not cut:
// they sink into the ground whole as the plane reaches them (pen.setCut, and stones.js).
// The camera always looks straight north, so one plane facing north does it; the ground isn't clipped.
renderer.localClippingEnabled = true;
const nearClip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
const clipped = [];
const clip = (obj) => { obj.traverse(o => { if (o.material) for (const m of [].concat(o.material)) { m.clippingPlanes = [nearClip]; clipped.push(m); } }); return obj; };
// with the lens close behind the walker, a house or a tree that comes between them would be cut into floating strips by that plane.
// So, like the stones, such a thing sinks into the ground whole before the plane reaches it (south: its side nearest the lens;
// over: the last stretch of the way in which it goes down; shadows: what it casts on the ground, which goes with it)
const sinking = [];
const sinks = (group, south, shadows = [], over = 2.5) => { sinking.push({ group, south, shadows, over, y: group.scale.y }); };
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

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 1, 6000); // near 1, not 0.1: much finer depth, so close lines don't flicker
scene.add(camera);

// a fixed scatter: the same three whole numbers always give the same number between 0 and 1
const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// a closed curve as line pieces (x, y, 0): a circle or an ellipse, turned by rot
const circleSegs = (rx, ry, n = 96, rot = 0, oy = 0) => {
  const s = [], c = Math.cos(rot), si = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
    const p = t => { const x = Math.cos(t) * rx, y = Math.sin(t) * ry; return [x * c - y * si, x * si + y * c + oy, 0]; };
    s.push(...p(a), ...p(b));
  }
  return s;
};

/* ---------- things that stand on the plain: shared helpers ---------- */
const boxEdges = (x0, x1, y0, y1, z0, z1) => {
  const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  return [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].flatMap(([a, b]) => [...c[a], ...c[b]]);
};
// cast shadows: a flat darker shape raked with pen strokes
const SHADOW_PEN = { tone: 0.44, angle: -1.02, scale: 1.7, shadow: true };
const SHADOW_FILL = { side: THREE.DoubleSide, forceSinglePass: true, transparent: true, opacity: 0.75, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false };
const shadowMat = pen.hatch(flat("ochre-dk", SHADOW_FILL), SHADOW_PEN);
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

/* ---------- the sun ----------
   One sun for the whole plain. It is never drawn; what shows it is where the shadows fall. During the day it wanders slowly
   to and fro, always on the left of the picture, so shadows turn and grow a little longer and shorter; while day turns to
   night they stretch far across the plain and pale, and the night's own light draws them again.
   SUN holds where it stands just now: how far it carries a shadow per unit of height (x, z). Parts read it when they build,
   and it changes as the game runs: a shadow made with cast() or figureShadow() follows by itself, and a part that draws
   shadows of its own returns a sun() function, which is called whenever the sun has moved. */
const SUN_HOME = { turn: 27, reach: 0.67 };   // where it stands when nothing moves it. turn: which way shadows fall, in degrees (0 = straight to the right, more = toward you); reach: their length per unit of height
const SUN_SWING = [-18, 48];   // during the day shadows turn between these two directions
const SUN_DAY = 320;           // seconds of play for the sun to go all the way there and back
const SUN_LOW = 0.3;           // at either end of its way the sun stands lower: shadows are this much longer there
const DUSK_REACH = 2.3;        // while day turns to night (or night to day) shadows stretch to this many times their length…
const DUSK_SHADE = 0.3;        // …and pale to this share of their darkness
const NIGHT_SHADE = 0.85;      // how dark shadows are at night, measured against the day
const sunDir = (turn) => [Math.cos(THREE.MathUtils.degToRad(turn)), Math.sin(THREE.MathUtils.degToRad(turn))];
const SUN = sunDir(SUN_HOME.turn).map(v => v * SUN_HOME.reach);   // shadow direction per unit of height (x, z), kept up to date by setSun()
pen.setSun(SUN[0], SUN[1], 1);
// where the sun stands after `time` seconds of play, k of the way into the night: [x, z, how dark shadows are]
const sunAt = (time, k) => {
  const mid = (SUN_SWING[0] + SUN_SWING[1]) / 2, half = (SUN_SWING[1] - SUN_SWING[0]) / 2, home = Math.asin((SUN_HOME.turn - mid) / half);
  const turn = reduceMotion ? SUN_HOME.turn : mid + half * Math.sin(home + (time / SUN_DAY) * Math.PI * 2);   // a new game begins at home
  const low = ((turn - mid) / half) ** 2, dusk = Math.sin(Math.PI * k), [x, z] = sunDir(turn);
  const reach = SUN_HOME.reach * (1 + SUN_LOW * low) * (1 + (DUSK_REACH - 1) * dusk);
  return [x * reach, z * reach, THREE.MathUtils.lerp(1, NIGHT_SHADE, k) * (1 - (1 - DUSK_SHADE) * dusk)];
};

/* a shadow that follows the sun: pts are points of the thing that casts it, [x, y, z] in the world (its foot and its top
   are enough for a block). The shadow is the outline of all of them laid on the ground. The first point is where its pen
   marks are pinned. pad: [x, z], room added around every point that is off the ground (for a crown of leaves);
   still: the shadow grows and pales with the sun but does not turn (the dry tree's, in which the stranger stands) */
const casters = [];
const lay = (c) => {
  const reach = Math.hypot(SUN[0], SUN[1]), [hx, hz] = sunDir(SUN_HOME.turn), sx = c.still ? hx * reach : SUN[0], sz = c.still ? hz * reach : SUN[1], pts = [];
  for (const [x, y, z] of c.pts) {
    const px = x + y * sx, pz = z + y * sz;
    if (c.pad && y > 0) pts.push([px - c.pad[0], pz - c.pad[1]], [px + c.pad[0], pz - c.pad[1]], [px + c.pad[0], pz + c.pad[1]], [px - c.pad[0], pz + c.pad[1]]);
    else pts.push([px, pz]);
  }
  // the outline as a fan of triangles; the buffer always holds the most there can be, the rest are left empty
  const h = hull(pts), at = c.mesh.geometry.attributes.position;
  for (let i = 0; i < c.max; i++) {
    const tri = i + 2 < h.length ? [h[0], h[i + 1], h[i + 2]] : [h[0], h[0], h[0]];
    tri.forEach((p, j) => at.setXYZ(i * 3 + j, p[0] - c.o[0], 0, p[1] - c.o[1]));
  }
  at.needsUpdate = true;
};
const cast = (pts, { mat = shadowMat, y = 0.02, pad = null, still = false } = {}) => {
  const max = pts.length * (pad ? 4 : 1) - 2, o = [pts[0][0], pts[0][2]], g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(max * 9), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(max * 9).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const mesh = new THREE.Mesh(g, mat);
  mesh.position.set(o[0], y, o[1]);
  mesh.frustumCulled = false;   // its outline changes with the sun
  mesh.renderOrder = -0.8;      // under every line
  const c = { pts, mesh, pad, still, max, o };
  casters.push(c);
  lay(c);
  return mesh;
};
// the shadow of a figure made of solid parts (the wanderer, the rabbit): every part is drawn once more, laid flat on the
// ground by the pen, so the shadow has the figure's own shape and moves as it moves. home: where the figure stands
// lamp: { at, color } (see "lamps", below): the shadow is then the one that lamp throws, away from it, and as dark as the lamp is near
const figureShadow = (solids, home, lamp = null) => {
  const mat = pen.hatch(flat("ochre-dk", SHADOW_FILL), { ...SHADOW_PEN, shadow: !lamp, flat: true, home, lamp });
  mat.userData.meshes = solids.map(m => {
    const s = new THREE.Mesh(m.geometry, mat);
    s.frustumCulled = false;   // it lies beside the figure, not where the part itself is
    s.renderOrder = lamp ? -0.79 : -0.8;   // the sun's shadows first: where a lamp's shadow falls on one, the ground is not darkened again
    m.add(s);
    return s;
  });
  return mat;
};

// where a thing stands: layout.js (written by the local map editor in editor/) may move, turn or resize it
const placed = (id) => ({ dx: 0, dz: 0, rot: 0, sx: 1, sy: 1, sz: 1, ...layout[id] });

/* ---------- everything the parts of the world share: the scene, the pen, the colours, the helpers above ---------- */
const kit = { scene, camera, stage, pen, token, tint, flat, shaded, hollow, figure, inkLine, lines, clip, sinks, hash, hull, groundPoly, cast, figureShadow, boxEdges, circleSegs, shadowMat,
  SUN, SHADOW_PEN, SHADOW_FILL, SHADE_INK, OUTLINE, FINE, WORLD, AVENUE, SPACING, FIRST_Z, STONE_W, reduceMotion, progress, placed };

/* ---------- the parts of the world, each in a file of its own ----------
   EVERY part is built through part(name, title, make). That is what keeps the local map editor (editor/) in step with
   the scene without anyone touching the editor: it finds the parts here, and can take one away and build it again.
   A part draws into a group of its own (kit.scene) and is handed two more helpers:

     put(obj, "name", { label, size })   sets obj (already standing at its coded place) where layout.js wants it
                                         (moved, turned, resized) and lists it in the editor. Returns the layout entry.
     editable({ id, label, x, z, rot, size, can })   lists a thing in the editor that reads placed(id) by itself
                                         (the stones do: they are one merged shape, not objects).

   A new thing on the plain: give it a group, set its position, call put(). Then it shows up in the editor, movable,
   and layout.js can hold its place. A part that lists nothing shows in the editor under "not editable yet". */
const editorStage = { frame: null };   // filled at the end of this file; the editor sets .frame, the site never does
const parts = {};   // name → { title, make, more, group, result, editables, tints, sunk, casts }
const build = (name) => {
  const p = parts[name], t0 = tinted.length, s0 = sinking.length, c0 = casters.length, again = !!p.result;
  p.group = new THREE.Group();
  p.editables = [];
  scene.add(p.group);
  const editable = (e) => { p.editables.push(Object.defineProperties({ label: e.id, group: p.title, rot: 0, can: "move turn size" }, Object.getOwnPropertyDescriptors(e))); };
  const put = (obj, id, e = {}) => {
    const at = placed(id);
    obj.position.x += at.dx; obj.position.z += at.dz;
    obj.rotation.y += at.rot;
    obj.scale.set(obj.scale.x * at.sx, obj.scale.y * at.sy, obj.scale.z * at.sz);
    obj.updateMatrixWorld(true);
    const entry = { id, x: obj.position.x, z: obj.position.z, rot: obj.rotation.y, ...e };
    if (e.size) entry.size = [e.size[0] * at.sx, e.size[1] * at.sy, e.size[2] * at.sz];
    // no size given: the room the thing takes up, measured when the editor first asks (by then it is built)
    else { let size = null; Object.defineProperty(entry, "size", { enumerable: true, get: () => size || (size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3()).toArray().map(v => Math.max(0.6, v))) }); }
    editable(entry);
    return at;
  };
  // in the editor the map is shown as a new visitor finds it, not as your own saved game left it
  const made = p.make({ ...kit, ...(p.more ? p.more() : null), progress: editorStage.frame ? {} : progress, scene: p.group, put, editable }) || {};
  p.tints = tinted.slice(t0);
  p.sunk = sinking.slice(s0);
  p.casts = casters.slice(c0);
  p.result = again ? Object.assign(p.result, made) : made;   // the same object as before: whoever holds it sees the new part
  return p.result;
};
// title: the heading the part's things stand under in the editor; more: what the part needs besides the kit
const part = (name, title, make, more = null) => { parts[name] = { name, title, make, more }; return build(name); };
const sky = part("sky", "Sky", makeSky);                         // sky.js: the planet, its ring, the clouds, the stars
const avenue = part("stones", "Stones", makeStones);             // stones.js: the avenue of stones
const land = part("ground", "Ground", makeGround, () => ({ avenueEnd: avenue.endZ }));   // ground.js: the plain they stand on
const mountain = part("mountain", "Mountain", makeMountain);     // mountain.js: the mountain in the north, its gate and its torch
const cottage = part("cottage", "Places", makeCottage);          // cottage.js
const { dryTree, stranger, at: STRANGER } = part("stranger", "Places", makeStranger);   // stranger.js: the dry tree in the south and who waits under it

/* ---------- the walker ---------- */
// the wanderer (characters.js): a small cloaked 3D figure in two flat tones. Its outline is an ink shell
// behind each rounded part; the small hard-edged bits (hood tip, scarf tail) are dark enough without,
// and the legs are two bare strokes of ink.
/* lamps: things that give off light the wanderer can walk into (the glowing stones, the torch, the cottage's windows).
   A part lists its own by returning lamps: [{ at (Vector3), reach, color, power() }]; power is 0..1 just now (0 by day
   for a lamp that only burns at night). The nearest one that reaches the wanderer lights the side turned to it and throws
   a second shadow away from it. walkerLamp is what the pen is told: where that lamp is and, in at.w, how strongly it reaches */
const LAMP_SHADE = 0.8;    // how dark the shadow a lamp throws can get, measured against the sun's
const LAMP_TURN = 5;       // how quickly the light comes up and goes down as you walk in and out of it (higher = quicker)
const walkerLamp = { at: new THREE.Vector4(0, 3, 0, 0), color: new THREE.Color("#fff3cf"), from: null };
const wanderer = makeWanderer({ flat: (name, extra = {}) => pen.hatch(flat(name, { polygonOffset: false, ...extra }), { marks: false, round: true, lamp: walkerLamp }), reduceMotion });
const walker = wanderer.group;
scene.add(walker);
const walkerShells = [];
for (const m of wanderer.solids) {
  const type = m.geometry.type;
  if (type === "BoxGeometry" || type === "ConeGeometry" || type === "CylinderGeometry") continue;
  if (type === "CapsuleGeometry" && Math.abs(m.rotation.z) > 1) m.position.z = -0.41;   // the bedroll: clear of the cloak, so its outline stays whole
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
// its shadow: the figure's own shape on the ground, walking as it walks
const walkerShadow = figureShadow(wanderer.solids, walker.position);
// …and the one a lamp throws, when a lamp is near
const walkerLampShadow = figureShadow(wanderer.solids, walker.position, walkerLamp);
const lastMove = { dx: 0, dz: 0, moved: 0 };   // this frame's step, for the walk animation
const fresh = !progress.walker;   // a new game: resize() puts the walker at the lens's start
walker.position.set(0, 0, LENS.wide.start);
if (progress.walker && Number.isFinite(progress.walker.x) && Number.isFinite(progress.walker.z)) walker.position.set(progress.walker.x, 0, progress.walker.z);
wanderer.update(0, 0, false, 0, 0, 0);

/* ---------- the white rabbit and its tree (rabbit.js) ---------- */
const { tree, bunny, move: moveBunny } = part("rabbit", "Places", makeRabbitAndTree);

/* ---------- the wilted flower near the start (flower.js) ---------- */
const flower = part("flower", "Places", makeFlower);
part("start", "Places", () => null);   // nothing to draw: where a new game starts (see settle)
// where a new game starts, and where the flower stands when nobody has been here before: a few steps from the start
const startAt = () => { const at = placed("start"); return { x: at.dx, z: lens.start + at.dz }; };
const flowerHome = () => { const s = startAt(), at = placed("flower"); return { x: +(s.x + 2.4 + at.dx).toFixed(2), z: +(s.z - 3.5 + at.dz).toFixed(2) }; };
// put the walker and the flower in their places (each only if asked), and tell the editor where both are
const settle = (anew) => {
  const s = startAt(), saved = editorStage.frame ? null : progress.flower;
  if (anew.walker) walker.position.set(s.x, 0, s.z);
  if (anew.flower) { const at = saved && Number.isFinite(saved.x) && Number.isFinite(saved.z) ? saved : flowerHome(); flower.place(at.x, at.z); }
  parts.start.editables = [{ id: "start", label: "Where a new game starts", group: "Places", x: s.x, z: s.z, rot: 0, size: [1.2, 2.2, 1.2], can: "move" }];
  parts.flower.editables = [{ id: "flower", label: "Flower", group: "Places", x: flower.at.x, z: flower.at.z, rot: 0, size: [1.2, 1.4, 1.2], can: "move" }];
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
let path = [], onArrive = null, stuckFor = 0, detours = 0;

const obstacles = [...avenue.obstacles, tree, cottage, dryTree, stranger];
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
// a saved place may lie inside something (the boxes change when the stones do): step out of it before the first frame
pushOut(walker.position);
const clampBounds = p => {
  p.x = THREE.MathUtils.clamp(p.x, BOUNDS.minX, BOUNDS.maxX);
  p.z = THREE.MathUtils.clamp(p.z, BOUNDS.minZ, BOUNDS.maxZ);
  return p;
};
const walkTo = (pt, then = null, same = false) => {
  const t = clampBounds(new THREE.Vector3(pt.x, 0, pt.z));
  pushOut(t);
  onArrive = then;
  // the same walk with its goal moved (holding the pointer down): keep the way round and what is known of being stuck
  if (same && path.length) { path[path.length - 1] = t; return; }
  path = [t];
  stuckFor = 0;
  detours = 0;
};
// does the straight way from a to b pass through a box (grown by g)?
const crosses = (b, g, ax, az, bx, bz) => {
  let t0 = 0, t1 = 1;
  for (const [a, d, lo, hi] of [[ax, bx - ax, b.minX - g, b.maxX + g], [az, bz - az, b.minZ - g, b.maxZ + g]]) {
    if (Math.abs(d) < 1e-9) { if (a <= lo || a >= hi) return false; continue; }
    const u = (lo - a) / d, w = (hi - a) / d;
    t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
    if (t0 >= t1) return false;
  }
  return true;
};
const blocked = (x, z, but) => obstacles.some(o => o !== but && x > o.box.minX - R && x < o.box.maxX + R && z > o.box.minZ - R && z < o.box.maxZ + R);
// the way round something that stands in the way: along its corners, in whichever direction is shorter,
// until the goal can be seen. A corner that lies inside another thing is no way round.
const detour = (s, target) => {
  const b = s.box, m = R + 0.35, p = walker.position;
  const corners = [[b.minX - m, b.minZ - m], [b.maxX + m, b.minZ - m], [b.maxX + m, b.maxZ + m], [b.minX - m, b.maxZ + m]];
  let best = null, bestD = Infinity;
  for (let i = 0; i < 4; i++) for (const turn of [1, 3]) {
    if (crosses(b, R - 0.02, p.x, p.z, corners[i][0], corners[i][1])) continue;
    const way = [];
    let d = 0, x = p.x, z = p.z, ok = false;
    for (let n = 0, j = i; n < 4 && !ok; n++, j = (j + turn) % 4) {
      const [cx, cz] = corners[j];
      if (blocked(cx, cz, s)) break;
      way.push(new THREE.Vector3(cx, 0, cz));
      d += Math.hypot(cx - x, cz - z); x = cx; z = cz;
      ok = !crosses(b, R - 0.02, x, z, target.x, target.z);
    }
    d += Math.hypot(target.x - x, target.z - z);
    if (ok && d < bestD) { bestD = d; best = way; }
  }
  // no way round, or still going in circles: stop here, as near as you got
  if (!best || ++detours > 12) { const f = onArrive; path = []; onArrive = null; if (f) f(); return; }
  path = [...best, target];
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
const ray = new THREE.Raycaster(), ray2 = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const meshes = [avenue.mesh, tree.mesh, flower.mesh, ...cottage.meshes, ...dryTree.meshes, ...stranger.meshes];
// how far a block of stone has sunk into the ground (0 = stands, 1 = gone), as pen.js draws it (PEN_SINK)
const sunk = (front) => { const g = THREE.MathUtils.clamp((front - nearClip.constant) / 2.5 + 1, 0, 1); return g * g * (3 - 2 * g); };
// where a word over a thing floats: over its top as drawn (a sinking stone is lower than its shape)
const wordAt = (s) => { v3.copy(s.top); if (s.body) v3.y *= 1 - sunk(s.front); return v3.project(camera); };
const pick = (e) => {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  // ignore anything the near clip has cut away, and every block of stone that is on its way down…
  let hit = ray.intersectObjects(meshes, false).find(h => h.object === avenue.mesh ? sunk(avenue.frontAt(h.faceIndex)) === 0 : h.point.z <= nearClip.constant);
  // …those are tested as they are drawn: squashing a block toward the ground is the same as stretching the ray upward
  for (const front of avenue.fronts) {
    const g = sunk(front);
    if (g === 0 || g > 0.97) continue;
    ray2.ray.copy(ray.ray);
    ray2.ray.origin.y /= 1 - g; ray2.ray.direction.y /= 1 - g; ray2.ray.direction.normalize();
    const q = ray2.intersectObject(avenue.mesh, false).find(q => avenue.frontAt(q.faceIndex) === front);
    if (!q) continue;
    q.point.y *= 1 - g;
    q.distance = q.point.distanceTo(ray.ray.origin);
    if (!hit || q.distance < hit.distance) hit = q;
  }
  if (hit) {
    if (hit.object === avenue.mesh) return { stone: avenue.at(hit.faceIndex) };
    const u = hit.object.userData;
    return u.tree ? { tree: true } : u.cottage ? { cottage: true } : u.flower ? { flower: true } : { stranger: true };
  }
  // the planet hangs in the sky behind everything: the pointer is on it when nothing stands in front
  const pl = sky.planet;
  if (pl && Math.hypot(e.clientX - r.left - pl.x, e.clientY - r.top - pl.y) < pl.r + (touch ? 10 : 2)) return { planet: true };
  const pt = ray.ray.intersectPlane(groundPlane, new THREE.Vector3());
  return pt && pt.distanceTo(camera.position) < 600 ? { ground: pt } : null;
};

let tagStone = null, tagUntil = 0;
const hideTag = () => { tagStone = null; tag.hidden = true; };
const showNote = (at, html, ms = 3200) => {
  tagStone = at;
  tagUntil = performance.now() + ms;
  tag.innerHTML = html;
  tag.hidden = false;
};
const showTreeNote = () => showNote(tree, `<b>An old hollow trunk</b><span>You are not ready to follow yet.</span>`);
const showCottageNote = () => showNote(cottage, `<b>A weathered cottage</b><span>The door is shut. No one answers.</span>`);

let hoverEv = null;
renderer.domElement.addEventListener("pointermove", e => { if (e.pointerType === "mouse") hoverEv = e; });
renderer.domElement.addEventListener("pointerleave", () => { hoverEv = null; if (!tagUntil) hideTag(); renderer.domElement.style.cursor = ""; });

let leaving = false;   // the game is ending (the stranger's embrace): no more walking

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
  walkTo(pt, null, true);
};

const FLOWER_NEAR = 0.95;   // how close the walker comes to the flower
let tapped = null;          // { stone, until }: the stone you clicked last
renderer.domElement.addEventListener("click", e => {
  if (leaving) return;
  // the click that ends a long press only lets go; it shouldn't also count as a click on what lies under it
  if (lastHold && lastHold.used && performance.now() < lastHold.suppressUntil) { lastHold = null; return; }
  const hit = pick(e);
  if (!hit) return;
  hint.classList.add("gone");
  if (hit.planet) { nightAim = nightAim ? 0 : 1; return; }   // the planet turns day into night and night into day
  if (hit.flower) {
    // go and stand by it, facing it; then it comes back to life
    const p = walker.position, dx = p.x - flower.at.x, dz = p.z - flower.at.z, d = Math.hypot(dx, dz);
    if (d < FLOWER_NEAR + 0.3) flower.bloom();
    else walkTo(new THREE.Vector3(flower.at.x + dx / d * FLOWER_NEAR, 0, flower.at.z + dz / d * FLOWER_NEAR), () => flower.bloom());
    return;
  }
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
    tapped = { stone: s, until: performance.now() + 1600 };   // it lights up for a moment (a finger can't hover)
    return;
  }
  walkTo(hit.ground);
  marker.position.set(path[0].x, 0, path[0].z);
  markerAge = 0;
});
/* meeting the stranger: he reaches out, the words come, and you may take his embrace */
// words that float in the sky keep off the planet: a block that would lie on it hangs just below it instead
// (x, top: where the middle of its lower edge would be, 18 px under which the block's anchor sits: see .tag and .ask in styles.css)
const offPlanet = (el, x, top) => {
  const p = sky.planet;
  if (!p) return top;
  const hw = el.offsetWidth / 2, h = el.offsetHeight, nx = THREE.MathUtils.clamp(p.x, x - hw, x + hw), ny = THREE.MathUtils.clamp(p.y, top - 18 - h, top - 18);
  return Math.hypot(nx - p.x, ny - p.y) < p.r + 10 ? p.y + p.r + 14 + h + 18 : top;
};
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
  hideTag();
  leaving = true;               // no more walking: this is the end of this game
  held = null;
  ending = { t: 0, from: null };
  walkTo(new THREE.Vector3(STRANGER.x + stranger.face * 1.25, 0, STRANGER.z + 0.15), () => { ending.from = walker.position.clone(); });
};

const walkerMats = [...wanderer.materials, walkerShadow, walkerLampShadow];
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
    const mx = THREE.MathUtils.clamp((v3.x + 1) / 2 * W, mw + 12, W - mw - 12);
    meet.style.left = `${mx}px`;
    meet.style.top = `${offPlanet(meet, mx, THREE.MathUtils.clamp((1 - v3.y) / 2 * H, meet.offsetHeight + 80, H - 20))}px`;
  }
  // the embrace: you sink into the tree's shadow, the tree leafs out, then everything goes white
  if (ending && ending.from) {
    ending.t += dt;
    const k = smooth(ending.t / 2.4);
    p.lerpVectors(ending.from, dryTree.shadowAt, k * 0.35);
    walker.scale.set(1 + k * 0.6, Math.max(0.02, 1 - k), 1);
    if (ending.t > 1.2 && !ending.unlined) { ending.unlined = true; for (const sh of walkerShells) sh.visible = false; }   // no more outline: only a fading shape
    for (const m of walkerMats) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = (m === walkerShadow || m === walkerLampShadow ? SHADOW_FILL.opacity : 1) * (1 - smooth((ending.t - 1.2) / 1.4)); }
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

/* ---------- sizing ---------- */
const v3 = new THREE.Vector3();
const resize = () => {
  const w = stage.clientWidth, h = stage.clientHeight, aspect = w / h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));   // follows browser zoom; frame() calls in for a move to another screen
  renderer.setSize(w, h, false);
  pen.setSize(w, h, renderer.getPixelRatio());
  camera.aspect = aspect;
  const wide = THREE.MathUtils.smoothstep(aspect, LENS_MIX[0], LENS_MIX[1]), back = camBack ? (camBack - lens.near) / (lens.far - lens.near) : 0;
  for (const key of ["near", "far", "y", "horizon", "fov", "start", "side"]) lens[key] = THREE.MathUtils.lerp(LENS.tall[key], LENS.wide[key], wide);
  // a game that is picked up in the south (where the stranger waits) opens with the lens drawn back, as if you had walked there
  // the flower stands a few steps from where the game began, wherever that was on this screen; from then on it keeps its place
  settle({ walker: fresh && !camBack, flower: !camBack });
  camBack = camBack ? lens.near + back * (lens.far - lens.near) : walker.position.z > lens.start + 60 ? lens.far : lens.near;
  camera.fov = lens.fov;
  // shift the lens instead of tilting the camera, so monoliths stay upright like in the drawing
  camera.setViewOffset(w, h, 0, -(lens.horizon - 0.5) * h, w, h);
  camera.updateProjectionMatrix();
  // a wider lens (tall phone screens) draws everything smaller: the pen goes finer with it, part of the way
  pen.shared.uRef.value = 34 * Math.sqrt(Math.tan(THREE.MathUtils.degToRad(25)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  // and the sky's lines follow the size of the planet on screen (117 px across half of it is full weight)
  pen.shared.uSky.value = THREE.MathUtils.clamp(Math.sqrt(Math.min(1, aspect) * (aspect < 1 ? 0.3 : 0.26) * h / 234), 0.6, 1);
  // the backdrop sits at a fixed spot on screen
  sky.place(lens.horizon);
};
new ResizeObserver(resize).observe(stage);
resize();

/* ---------- day and night ----------
   The world stays as it is until you click the planet in the sky: then day turns
   to night (the site's dark palette, with stars) or night to day, over DUSK seconds.
   Which of the two it is, is saved with the game. */
const DUSK = 3.5;
const smooth = k => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
let nightAim = progress.night ? 1 : 0, nightNow = nightAim;   // where it is heading (0 day, 1 night) and how far along it is
const SKY_VARS = ["sky-top", "sky-mid", "sky-low", "ochre"];
const skyDay = SKY_VARS.map(n => token(n, "light")), skyNight = SKY_VARS.map(n => token(n, "dark"));
let shownNight = -1;
const setNight = (k) => {
  k = Math.round(k * 200) / 200;          // only repaint when it visibly changes
  if (k === shownNight) return;
  shownNight = k;
  const quick = smooth((k - 0.4) / 0.2);
  for (const e of tinted) e.mat.color.lerpColors(e.day, e.night, e.swap ? quick : k);
  pen.setNight(k, quick);
  // the sky gradient behind the canvas is CSS: blend its colours the same way
  SKY_VARS.forEach((n, i) => stage.style.setProperty(`--${n}`, `color-mix(in srgb, ${skyDay[i]} ${(100 - k * 100).toFixed(1)}%, ${skyNight[i]})`));
  // page text (menu, notes) flips to the dark palette once it is more night than day
  document.documentElement.dataset.theme = k > 0.5 ? "dark" : "light";
  // each part of the world may have a night of its own (k: 0 day .. 1 night)
  for (const p of Object.values(parts)) if (p.result.night) p.result.night(k);
};

/* the sun moves on: the pen, every shadow made with cast() and every part that has shadows of its own follow */
let sunTime = 0;   // seconds of play the sun goes by; the map editor leaves it at 0, so there the sun stands at home
const setSun = (x, z, shade) => {
  pen.setSun(x, z, shade);
  if (Math.abs(x - SUN[0]) + Math.abs(z - SUN[1]) < 2e-4) return;
  SUN[0] = x; SUN[1] = z;
  for (const c of casters) lay(c);
  for (const p of Object.values(parts)) if (p.result.sun) p.result.sun();
};

/* which lamp reaches the wanderer just now, and how strongly. One at a time: the light of the last one goes down before the next comes up */
const lampFrame = (dt) => {
  let best = null, most = 0;
  for (const p of Object.values(parts)) for (const l of p.result.lamps || []) {
    const d = Math.hypot(l.at.x - walker.position.x, l.at.z - walker.position.z);
    if (d >= l.reach) continue;
    const k = l.power() * smooth(1 - d / l.reach);
    if (k > most) { most = k; best = l; }
  }
  const L = walkerLamp;
  if (best !== L.from && L.at.w < 0.02) { L.from = best; if (best) { L.at.set(best.at.x, best.at.y, best.at.z, L.at.w); L.color.copy(best.color); } }
  const aim = best && best === L.from ? most * LAMP_SHADE : 0;
  L.at.w = reduceMotion ? aim : L.at.w + (aim - L.at.w) * (1 - Math.exp(-dt * LAMP_TURN));
  const shows = L.at.w > 0.004;
  for (const m of walkerLampShadow.userData.meshes) m.visible = shows;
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
  progress.night = nightAim === 1;
  progress.flower = { x: flower.at.x, z: flower.at.z, bloomed: flower.bloomed() };
  save();
};
addEventListener("pagehide", store);
document.addEventListener("visibilitychange", () => { if (document.hidden) store(); });

/* ---------- the pen's own inks follow day and night like every other colour ---------- */
tint({ color: pen.ink }, "ink");
tint({ color: pen.hatchInk }, SHADE_INK);

/* what the world does by itself, every frame, wherever the lens is: things near the lens sink away, the ground's small things
   are drawn around the spot looked at (look), the sky ends at the horizon, and each part moves in its own way.
   The game and the map editor both run this; a part's new per-frame work belongs in here. */
const look = { x: 0, z: 0 };   // the spot on the ground the lens is looking at
const world = (dt, t, now, quiet) => {
  land.far.position.set(camera.position.x, 0, camera.position.z);
  for (const s of sinking) {
    const gone = smooth(1 - (nearClip.constant - s.south) / s.over);
    s.group.scale.y = s.y * Math.max(0.001, 1 - gone);
    s.group.visible = gone < 0.999;
    for (const sh of s.shadows) sh.visible = gone < 0.5;
  }
  pen.setCut(nearClip.constant);   // the stones are not cut: one that comes this close sinks into the ground whole
  setSun(...sunAt(sunTime, Math.max(0, shownNight)));
  land.update(look.x, look.z);

  // sky gradient ends where the ground begins: far ahead, the way the lens looks (in the game that is always north)
  camera.getWorldDirection(v3); v3.y = 0;
  if (v3.lengthSq() < 1e-4) v3.set(0, 0, -1);
  v3.normalize().multiplyScalar(-land.MESA_Z).add(camera.position).setY(0).project(camera);
  stage.style.setProperty("--horizon", `${THREE.MathUtils.clamp((1 - v3.y) / 2 * 100, 0, 100).toFixed(2)}%`);

  sky.frame(t, quiet);
  avenue.frame(t);
  if (cottage.frame) cottage.frame(t);
  flower.frame(dt, t);
  mountain.frame(t, now);
};

/* ---------- loop ---------- */
let last = performance.now(), t = 0;
let litStone = null, litK = 0;   // the stone that is lit just now, and how far (0..1)
const camTarget = new THREE.Vector3();
const frame = (now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  // the local map editor (editor/) takes the game's place: no walking, no clock, its own camera.
  // What the world does by itself (world(), above) runs for both, so the editor shows the scene as the site draws it
  if (editorStage.frame) { editorStage.frame(dt, t, now); world(dt, t, now, false); renderer.render(scene, camera); requestAnimationFrame(frame); return; }
  progress.playtime += dt;
  sunTime = progress.playtime;
  if (Math.min(devicePixelRatio, 2) !== renderer.getPixelRatio()) resize();   // moved to a screen with another pixel density: no size changes, so nothing else tells us
  nightNow = reduceMotion ? nightAim : THREE.MathUtils.clamp(nightNow + Math.sign(nightAim - nightNow) * dt / DUSK, 0, 1);
  setNight(smooth(nightNow));
  if ((saveIn -= dt) <= 0) { saveIn = 2; store(); }
  const moving = step(dt);
  if (!moving) lastMove.moved = 0;
  wanderer.update(dt, t, moving, lastMove.dx, lastMove.dz, lastMove.moved);
  moveBunny(dt, t, walker.position);
  lampFrame(dt);
  followHold(now);
  meetFrame(dt, now);

  // the lens keeps toward the middle of the avenue: out on the plain the walker stands up to 30% of the way to the side of the picture
  const wx = walker.position.x, half = camBack * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
  const lag = THREE.MathUtils.clamp(wx / (AVENUE * 1.5), -1, 1) * lens.side * half;
  // the lens draws back while you walk toward it and comes close again when you walk away; standing still it stays where it is.
  // It also draws back while the stranger speaks, so he and the words over him stand in clear sky
  const asked = meeting;
  if (asked || (moving && lastMove.moved > 0)) {
    const south = asked ? 1 : smooth((lastMove.dz / lastMove.moved - 0.15) / 0.6);
    camBack += (lens.near + (lens.far - lens.near) * south - camBack) * (1 - Math.exp(-dt * 1.1));
  }
  camTarget.set(wx - lag, lens.y, walker.position.z + camBack);
  if (!camera.userData.placed) { camera.position.copy(camTarget); camera.userData.placed = true; }
  camera.position.lerp(camTarget, 1 - Math.exp(-dt * 3));
  nearClip.constant = camera.position.z - camBack * 0.55;
  look.x = camera.position.x; look.z = camera.position.z - camBack;
  world(dt, t, now, !!(tagStone || meeting));   // while a note or the stranger's words hang in the sky, the clouds' pen lines step back

  markerAge += dt;
  marker.material.opacity = Math.max(0, 0.8 - markerAge * 0.9);
  marker.scale.setScalar(1 + markerAge * 0.4);
  marker.visible = markerAge < 0.9;

  // a stone lights up while the pointer is over it, and for a moment when you click it
  let over = null;
  if (hoverEv) {
    const hit = pick(hoverEv);
    renderer.domElement.style.cursor = hit ? "pointer" : "";
    if (hit && hit.stone) over = hit.stone;
  }
  if (tapped && now > tapped.until) tapped = null;
  if (!over && tapped) over = tapped.stone;
  if (leaving) over = null;
  if (over !== litStone && litK < 0.03) litStone = over;   // one light at a time: the last one goes out first
  litK += ((over && over === litStone ? 1 : 0) - litK) * (1 - Math.exp(-dt * (over === litStone ? 9 : 16)));
  avenue.light(litK > 0.004 ? litStone : null, litK);
  if (tagUntil && now > tagUntil) { tagUntil = 0; hideTag(); }
  if (tagStone) {
    wordAt(tagStone);
    const tw = tag.offsetWidth / 2, keepIn = (x) => THREE.MathUtils.clamp(x, Math.min(tw + 12, stage.clientWidth / 2), Math.max(stage.clientWidth - tw - 12, stage.clientWidth / 2));
    let tx = ((v3.x + 1) / 2) * stage.clientWidth;
    if (tagStone.above && Math.abs(keepIn(tx) - tx) > 6) tx = ((v3.copy(tagStone.above).project(camera).x + 1) / 2) * stage.clientWidth;   // no room beside it: the note goes above
    tx = keepIn(tx);
    const over = ((1 - v3.y) / 2) * stage.clientHeight, th = tag.offsetHeight;
    let top = offPlanet(tag, tx, Math.max(th + 70, over));   // a tall stone's top can be out of the picture: its name stays in
    if (tagStone.body && top - over > 8) {
      // close to a tall stone its name would be pushed down onto the stone itself: there it stands beside the stone, on the avenue's side
      const side = tagStone.top.x > 0 ? -1 : 1, b = tagStone.box;
      const px = (z) => ((v3.set(side < 0 ? b.minX : b.maxX, 0, z).project(camera).x + 1) / 2) * stage.clientWidth;
      const edge = side < 0 ? Math.min(px(b.minZ), px(b.maxZ)) : Math.max(px(b.minZ), px(b.maxZ));   // the stone's outline on that side: its front or its back corner
      tx = keepIn(edge + side * (tw + 16));
      top = offPlanet(tag, tx, Math.max(th + 70, over + th + 24));
    }
    tag.style.left = `${tx}px`;
    tag.style.top = `${top}px`;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
document.body.classList.add("gl-ready");

/* ---------- for the local map editor (editor/). The site itself never uses this ----------
   The editor sets editorStage.frame and then drives the lens (camera, look, nearClip) itself; rebuild(name) builds a part again
   after layout.js changed in memory; night(k) shows the scene by day (0) or by night (1). */
Object.assign(editorStage, { THREE, scene, camera, renderer, pen, kit, parts, layout, walker, nearClip, look,
  rebuild: (name) => {
    const p = parts[name];
    if (p.result.dispose) p.result.dispose();
    scene.remove(p.group);
    for (const e of p.tints) { const i = tinted.indexOf(e); if (i >= 0) tinted.splice(i, 1); }
    for (const e of p.sunk) { const i = sinking.indexOf(e); if (i >= 0) sinking.splice(i, 1); }
    for (const e of p.casts) { const i = casters.indexOf(e); if (i >= 0) casters.splice(i, 1); }
    build(name);
    settle({ walker: true, flower: true });
  },
  night: (k) => { shownNight = -1; setNight(k); } });
export { editorStage };
