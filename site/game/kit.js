/* ------------------------------------------------------------------
   THE KIT — what every part of the world is built with.

   The renderer and the pen, the colours (each with a day and a night
   value), the materials and lines, small shared helpers, the sun and
   the shadows that follow it, the sounds (sounds.js), and part(): the one way a part of the
   world is built, which is also what lets the local map editor find it.

   scene.js runs the game with all this; the parts of the world
   (world/) get it handed to them as `kit`.
------------------------------------------------------------------- */
import * as THREE from "three";
import { layout } from "./layout.js";
import { progress } from "./progress.js";
import { createPen } from "./pen.js";
import { sounds } from "./sounds.js";

/* layout — tweak freely */
const WORLD = 1750;        // you can walk this far from the start in every direction (~9 min at WALK_SPEED)
const SPACING = 36;        // distance between the pairs of stones at the front (the stones behind them stand further and further apart)
const FIRST_Z = -1;         // z of the front pair
const AVENUE = 18;         // half width of the path between the rows
const STONE_W = 3.2;       // width and depth of a tall stone at the front

const stage = document.getElementById("stage");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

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
const sinks = (group, south, shadows = [], over = 2.5) => { const s = { group, south, shadows, over, y: group.scale.y }; sinking.push(s); return s; };   // the entry is handed back: a thing that is moved after it is built can set its `south` anew, and one that must not sink all the way can say how much of it stands at the least (`least`, 0..1)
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
const daylight = { shown: -1, quick: 0 };   // last wash and the faster blend for ink at dusk
const tint = (mat, name) => {
  const e = { mat, day: new THREE.Color(token(name, "light")), night: new THREE.Color(token(name, "dark")) };
  // ink turns from dark to light at night; blending it slowly would make every line fade out at dusk,
  // so colours that swap from dark to light (or back) change quickly in the middle of the dusk instead
  e.swap = Math.abs(e.day.getHSL({}).l - e.night.getHSL({}).l) > 0.45;
  tinted.push(e);
  // A window or a lantern can light long after dusk has finished.
  mat.color.lerpColors(e.day, e.night, e.swap ? daylight.quick : Math.max(0, daylight.shown));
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

/* under water (the fourth time, world/sea.js) what is far is lost in the water: the fills go over to the water's colour
   (the scene's fog) and the pen's lines grow faint (pen.setMurk). murk(near, far, lines): from how far off that begins, where
   it is complete, and how much of a line it takes away there (0..1); murk(null): the air is clear again. The fog is always
   there, endlessly far away while the air is clear, so that no material has to be built anew when the water comes */
const MURK_OFF = 1e6;       // well beyond the lens, with room for a distinct far edge in single precision
const murkTone = tint({ color: new THREE.Color() }, "sea-far");   // the water's colour far off, by day and by night
scene.fog = new THREE.Fog(0xffffff, MURK_OFF, MURK_OFF + 1);
scene.fog.color = murkTone.color;
const murk = (near, far = 0, lines = 0) => {
  const on = near !== null;
  scene.fog.near = on ? near : MURK_OFF;
  scene.fog.far = on ? far : MURK_OFF + 1;
  pen.setMurk(scene.fog.near, scene.fog.far, on ? lines : 0);
};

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

/* ---------- the wind ----------
   One wind for the whole plain. It always blows from the left, like the light comes from the left, a little toward you,
   and it comes in gusts: calm for a while, then a stronger breath. Everything that moves in the air reads it from here:
   the dust, the fog, the wind's own lines (world/air.js), the dry tufts, the walker's cloak and scarf, the flower.
   wind holds how it blows just now: x, z (which way, one unit long), force (0 = still air .. 1 = the hardest gust) and
   gone (how far it has carried a speck of dust since the game began, in units: dust drifts by this, so it speeds up in a
   gust and never jumps). With reduced motion the air stands still: force holds at WIND.still and gone stays 0. */
const WIND = {
  turn: 14,        // which way it blows, in degrees (0 = straight to the right, more = toward you)
  speed: 3.2,      // how fast the hardest gust carries dust, in units a second
  calm: 0.22,      // how hard it blows between gusts (0..1)
  gusts: [[0.11, 0], [0.047, 1.9], [0.31, 4.1]],   // the gusts are three slow waves laid over each other: how often each comes (per second) and where it starts
  still: 0.3,      // how hard it "blows" for visitors who asked for less motion (things lean this far and hold still)
};
const wind = { x: Math.cos(THREE.MathUtils.degToRad(WIND.turn)), z: Math.sin(THREE.MathUtils.degToRad(WIND.turn)), force: WIND.still, gone: 0 };
// one frame of wind (dt: seconds since the last frame, t: seconds since the page opened)
const setWind = (dt, t) => {
  if (reduceMotion) { pen.setWind(wind.x, wind.z, wind.force, 0); return; }
  const [a, b, c] = WIND.gusts.map(([often, from]) => Math.sin(t * often * Math.PI * 2 + from));
  const gust = smooth((a * 0.6 + b * 0.4 + 0.25) / 0.9) * (0.85 + 0.15 * c);   // most of the time it is calm; now and then a gust swells up and dies down
  wind.force = WIND.calm + (1 - WIND.calm) * gust;
  wind.gone += WIND.speed * wind.force * dt;
  pen.setWind(wind.x, wind.z, wind.force, t);
};

/* a shadow that follows the sun: pts are points of the thing that casts it, [x, y, z] in the world (its foot and its top
   are enough for a block). The shadow is the outline of all of them laid on the ground. The first point is where its pen
   marks are pinned. pad: [x, z], room added around every point that is off the ground (for a crown of leaves);
   still: the shadow grows and pales with the sun but does not turn (the dry tree's, in which Ajal stands);
   flat: [x, z]: the thing is a flat cut-out that faces you and stands at that spot. The lantern throws its shadow as if it
   were round (lanternCast, below). Whatever casts a shadow here is given one by the lantern too, unless it says
   lantern: false (the island in the sky: it hangs far above any lantern) */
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
// put a shadow made with cast() away, or bring it back: while it is away the sun does not lay it out and the lantern throws none
const putAway = (shadow, away) => {
  const c = shadow.userData.cast;
  c.off = away;
  if (c.lit) c.lit.off = away;
  if (!away) lay(c);   // the sun has moved on meanwhile
};
const cast = (pts, { mat = shadowMat, y = 0.02, pad = null, still = false, flat = null, lantern = true } = {}) => {
  const max = pts.length * (pad ? 4 : 1) - 2, o = [pts[0][0], pts[0][2]], g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(max * 9), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(max * 9).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const mesh = new THREE.Mesh(g, mat);
  mesh.position.set(o[0], y, o[1]);
  mesh.frustumCulled = false;   // its outline changes with the sun
  mesh.renderOrder = -0.8;      // under every line
  const c = { pts, mesh, pad, still, max, o };
  if (lantern) c.lit = lanternCast(pts, { flat, shows: () => mesh.visible && mesh.material.opacity > 0.05 });
  mesh.userData.cast = c;   // kept on the shadow for a part that puts some of its things away by itself (the Ring of Hours' three looks): see putAway()
  casters.push(c);
  lay(c);
  return mesh;
};
// the shadow of a figure made of solid parts (the wanderer, the rabbit): every part is drawn once more, laid flat on the
// ground by the pen, so the shadow has the figure's own shape and moves as it moves. home: where the figure stands
// lamp: { at, color } (see "lamps", below): the shadow is then the one that lamp throws, away from it, and as dark as the lamp is near
// lamp: "lantern": the shadow the carried lantern throws, laid down along its rays (pen.js, lantern)
const figureShadow = (solids, home, lamp = null) => {
  if (lamp === "lantern") {
    const mat = pen.hatch(flat("ochre-dk", SHADOW_FILL), { ...SHADOW_PEN, shadow: false, flat: true, home, lantern: true });
    mat.userData.meshes = solids.map(m => {
      const s = new THREE.Mesh(m.geometry, mat);
      s.frustumCulled = false;   // it lies beside the figure, not where the part itself is
      s.renderOrder = -0.74;     // on top of the light on the ground (-0.75)
      s.visible = false;         // until the lantern burns near it (lanternLight)
      m.add(s);
      return s;
    });
    lanternFigures.push({ home, meshes: mat.userData.meshes });
    return mat;
  }
  const mat = pen.hatch(flat("ochre-dk", SHADOW_FILL), { ...SHADOW_PEN, shadow: !lamp, flat: true, home, lamp });
  mat.userData.meshes = solids.map(m => {
    const s = new THREE.Mesh(m.geometry, mat);
    s.frustumCulled = false;   // it lies beside the figure, not where the part itself is
    s.renderOrder = lamp ? -0.74 : -0.8;   // the sun's shadows first, then the light on the ground (-0.75), then a lamp's shadow on top of that light
    m.add(s);
    return s;
  });
  if (!lamp) mat.userData.lantern = figureShadow(solids, home, "lantern");   // whatever the sun gives a shadow, the lantern gives one too
  return mat;
};

/* ---------- the shadows the carried lantern throws ----------
   The lantern is the one light on the plain that throws true shadows: each point of a thing is carried along the line from
   the lantern through it, down to the ground. Figures (the wanderer, the rabbit, the lantern's own staff) are laid down in
   their own shape by the pen (figureShadow, above). Everything else (stones, plants, the house, the trunk) gives a few of
   its points, as it does for the sun, and the outline of those is laid on the ground here, anew every frame, for the few
   things the lantern's light reaches. All of those outlines are one shape (lanternShadows). */
const LANTERN_ROOM = 480;   // how many triangles all the outlines together may take (things beyond that go without)
const LANTERN_FAR = 40;     // a point level with the lantern, or above it, would land endlessly far away: it lands this many times its distance from the lantern instead, far outside the light
const lanternFigures = [], lanternCasters = [];
const lanternShadows = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(LANTERN_ROOM * 9), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(LANTERN_ROOM * 9).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute("penOrigin", new THREE.BufferAttribute(new Float32Array(LANTERN_ROOM * 9), 3));
  const mesh = new THREE.Mesh(g, pen.hatch(flat("ochre-dk", SHADOW_FILL), { ...SHADOW_PEN, shadow: false, lantern: true, origin: true }));
  mesh.frustumCulled = false;   // its outlines change every frame
  mesh.renderOrder = -0.74;     // on top of the light on the ground (-0.75), under every line
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
})();
// where a room stands alone in the dark its floor is all the ground there is: the lantern's shadows end with it, as its light does
// (lantern.cut in world/lantern.js). planes: what is cut away lies behind any one of them; null: nothing is, again. A shadow
// that the lens's near plane already cuts keeps that plane
const lanternShadeCut = (planes, any = true, dark = false) => {
  rockFloor = dark;
  for (const m of new Set([lanternShadows.material, ...lanternFigures.flatMap(f => f.meshes.map(s => s.material))])) {
    if (m.userData.uncut === undefined) m.userData.uncut = m.clippingPlanes;
    m.clippingPlanes = planes ? [...(m.userData.uncut || []), ...planes] : m.userData.uncut;
    m.clipIntersection = !!planes && !any;
    m.needsUpdate = true;
  }
};
/* a thing the lantern throws a shadow of. pts: points of it, [x, y, z] in the world (the same as for cast());
   flat: [x, z]: it is a flat cut-out standing at that spot, facing you. Seen from the lantern such a thing would be a mere
         line whenever the lantern stands beside it, so its points are turned about that spot to face the lantern: its
         shadow is then the one a round thing of that outline would throw;
   front: its side nearest the lens, for a thing that sinks into the ground whole when the lens comes close (the stones, the plants);
   shows(): false while it casts no shadow just now.
   Returns the entry; take it out of lanternCasters when the thing is gone */
const lanternCast = (pts, { flat: root = null, front = null, shows = null } = {}) => {
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[2]), x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2;
  const c = { pts, root, front, shows, x, z, far: Math.max(...pts.map(p => Math.hypot(p[0] - x, p[2] - z))) };
  lanternCasters.push(c);
  return c;
};
// A daytime trip underground still puts a dark shadow on the slate.
const slate = tint({ color: new THREE.Color() }, "rock-dark");
const sand = tint({ color: new THREE.Color() }, "ochre-dk");
let rockFloor = false;
/* every frame, from the lantern (world/lantern.js): at: where its light is; power: how brightly it burns, 0..1 (0 by day, and
   where it throws no shadows); reach: how far its light lies on the ground */
const lanternLight = (at, power, reach) => {
  pen.setLantern(at, power, reach);
  const on = power > 0.01, near = reach * 1.1;
  const shade = rockFloor ? slate.color : sand.color;
  lanternShadows.material.color.copy(shade);
  for (const f of lanternFigures) {
    const shows = on && Math.hypot(f.home.x - at.x, f.home.z - at.z) < near + 3;
    if (shows && f.meshes.length) f.meshes[0].material.color.copy(shade);
    for (const m of f.meshes) m.visible = shows;
  }
  lanternShadows.visible = on;
  if (!on) return;
  const pos = lanternShadows.geometry.attributes.position, org = lanternShadows.geometry.attributes.penOrigin, y = pen.shared.uPenSun.value.y + pen.LANTERN_LIFT, drop = at.y - y;
  let v = 0;
  for (const c of lanternCasters) {
    if (c.away || c.off || Math.hypot(c.x - at.x, c.z - at.z) > near + c.far || (c.shows && !c.shows())) continue;   // away: it belongs to another time than the one you are in (scene.js, "the times"); off: its own part has put it away (the Ring of Hours' three looks)
    // a thing that sinks away before the lens is lower by that much, and so is its shadow
    const gone = c.front === null ? 0 : smooth((c.front - pen.shared.uPenCut.value) / 2.5 + 1);
    if (gone > 0.9) continue;
    let ax = 0, az = 0;
    if (c.root) { const d = Math.hypot(at.x - c.root[0], at.z - c.root[1]) || 1; ax = -(at.z - c.root[1]) / d; az = (at.x - c.root[0]) / d; }   // the line across the lantern's rays, on which a flat thing's points are laid
    const landed = c.pts.map(([px, py, pz]) => {
      if (c.root && py > 0) { const dx = px - c.root[0], dz = pz - c.root[1], off = Math.sign(dx || dz) * Math.hypot(dx, dz); px = c.root[0] + ax * off; pz = c.root[1] + az * off; }
      const under = at.y - py * (1 - gone), k = Math.min(drop / Math.max(under, 1e-6), LANTERN_FAR);
      return py <= y ? [px, pz] : [at.x + (px - at.x) * k, at.z + (pz - at.z) * k];
    });
    const h = hull(landed);
    if (v + (h.length - 2) * 3 > LANTERN_ROOM * 3) break;
    for (let i = 0; i + 2 < h.length; i++) for (const p of [h[0], h[i + 1], h[i + 2]]) { pos.setXYZ(v, p[0], y, p[1]); org.setXYZ(v, c.pts[0][0], 0, c.pts[0][2]); v++; }
  }
  lanternShadows.geometry.setDrawRange(0, v);
  pos.needsUpdate = true; org.needsUpdate = true;
};

/* the times the dial in the rock can be set to (world/room.js; scene.js holds the rules). Each has an address on the dial:
   the mark its short hand points to and the mark its long hand points to (0 = straight up, then clockwise, twelve marks).
   now: the game as everyone finds it, five past twelve, where the pocket watch stopped. new: when the avenue was new.
   ajal: his hour, the hour it really is where the visitor sits, as the hand in his face shows it (world/ajal.js). Its address
   moves on with the visitor's clock, so it is worked out each time it is asked for.
   sea: far ahead, when the sea stands over the whole plain (world/sea.js). Its address has a third number: the mark the
   dial's third hand points to, once that hand is in the dial (the Ring of Hours gives it). A time with two numbers is
   answered wherever the third hand stands; this one needs all three, as the painting in the hour chamber shows them */
const TIMES = { now: [0, 1], new: [7, 4], sea: [5, 1, 9], get ajal() { const d = new Date(); return [d.getHours() % 12, Math.floor(d.getMinutes() / 5)]; } };
// do two hands stand at his hour? His face has only one hand and nobody can read the minutes off it to the mark, so the long hand
// may stand on the mark before or after the minute, and the short one, from half past on, on the next hour as on any watch
const isHisHour = (short, long) => {
  const d = new Date(), h = d.getHours() % 12, m = d.getMinutes() / 5;
  return (short === h || (m >= 6 && short === (h + 1) % 12)) && (long === Math.floor(m) || long === Math.ceil(m) % 12);
};

// where a thing stands: layout.js (written by the local map editor in editor/) may move, turn or resize it
const placed = (id) => ({ dx: 0, dy: 0, dz: 0, rot: 0, sx: 1, sy: 1, sz: 1, ...layout[id] });
// the copies of a thing that were made in the map editor: each is named "<id>~<number>" and its entry in layout.js says what it
// copies (of). A part that can build a thing more than once asks for them, builds each where placed(copy.id) puts it, measured
// from the place the code gives the thing, and lists it with editable({ ..., copies: true }) like the thing itself
const copiesOf = (id) => Object.keys(layout).filter(k => layout[k] && layout[k].of === id).map(k => ({ id: k, n: +k.slice(id.length + 1) || 0 })).sort((a, b) => a.n - b.n);

/* ---------- the way out of a room (room.js, house.js) ----------
   The light that falls in through the door, lying on the floor, so that it reads as the way out: a threshold of a lighter tone
   across the doorway, the light itself, which swells and sinks a little, a rim of short strokes where it ends, rays that fan
   in from the door, and motes of dust that drift out through it toward the door (with reduced motion all of it holds still).
   The threshold lies in the wall itself: exactly in the opening that the wall's foot leaves for the doorway (nearWall, below),
   as deep as the wall is thick and as wide as that opening, so that the two read as one line (the owner asked for this,
   December 2026).
   cx, z: the middle of the doorway (z: the doorway's line, the wall's inner face); wide: the doorway's width; long: how far in the light reaches;
   spread: how much wider it gets on either side; color: its colour (a day and a night pair); strength: how strong it lies.
   Returns its group, the patch of light (what a click on it hits) and what it does each frame */
const EXIT = { sill: 0.14, rays: 6, rim: 9, pulse: [0.15, 0.9], motes: 10, mote: 0.05, drift: 0.55, high: 0.9 };   // the threshold's height (its depth and width are the wall's: NEAR, below); how many rays and rim strokes; how much and how fast the light swells; the motes: how many, their size, how fast they drift out (units a second), how high they float
const NEAR = { thick: 0.5, jamb: 0.25, pen: 1.9, show: 0.85, foot: 0.9, veil: 0.34 };   // the wall on your side of a room (nearWall, below): its thickness, how far its foot stays clear of a doorway's sides, the pen of its lines, how strongly they show, how strongly the foot lies on the floor, and how strong the veil is where a room does not say
const exitLight = ({ cx, z, wide, long, spread, color, strength }) => {
  const g = new THREE.Group(), d = wide / 2, far = z - long, y = 0.015;
  const quad = (pts, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    return new THREE.Mesh(geo, mat);
  };
  const lightMat = flat(color, { transparent: true, opacity: strength, depthWrite: false, side: THREE.DoubleSide });
  const patch = quad([[cx - d, y, z], [cx + d, y, z], [cx + d + spread, y, far], [cx - d - spread, y, far]], lightMat);
  patch.renderOrder = -0.76;   // under every line
  patch.userData.way = true;   // click it to go out
  // the threshold: a low step of a lighter tone across the doorway, with its edges inked
  const sx = d + NEAR.jamb, sill = new THREE.Mesh(new THREE.BoxGeometry(sx * 2, EXIT.sill, NEAR.thick), flat(color));
  sill.position.set(cx, EXIT.sill / 2, z + NEAR.thick / 2);
  // the rim where the light ends, and rays that fan in from the door
  const rim = [], rays = [];
  for (let i = 0; i < EXIT.rim; i++) { const u = (i + 0.3) / EXIT.rim, x0 = cx - d - spread + (2 * d + 2 * spread) * u; rim.push(x0, y, far - 0.15 - (i % 2) * 0.12, x0 + 0.28, y, far - 0.18 - (i % 3) * 0.08); }
  for (let i = 0; i < EXIT.rays; i++) { const u = (i + 0.5) / EXIT.rays - 0.5; rays.push(cx + u * wide * 0.8, y, z - 0.2, cx + u * (wide + 2 * spread) * 0.85, y, far + 0.6 + (i % 2) * 0.5); }
  const rayInk = inkLine(color, 1.6, { over: 0, wob: 0.4, opacity: 0.8 });
  g.add(patch, sill, lines(boxEdges(cx - sx, cx + sx, 0, EXIT.sill, z, z + NEAR.thick), inkLine("ink", 1.4, { over: 0.03, wob: 0.6 })), lines(rim, rayInk), lines(rays, rayInk));
  // the motes: small diamonds of the light's colour, each on a line of its own from deep in the light out to the doorway
  const moteMat = flat(color, { transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const motes = [];
  for (let i = 0; i < EXIT.motes; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(EXIT.mote, EXIT.mote), moteMat.clone());
    m.rotation.z = Math.PI / 4;
    m.userData.lane = { x: cx + (hash(i, 3, 7) - 0.5) * wide, y: 0.15 + hash(i, 5, 1) * EXIT.high, at: hash(i, 9, 2) };
    motes.push(m);
    g.add(m);
  }
  const frame = (t) => {
    lightMat.opacity = strength * (1 + (reduceMotion ? 0 : EXIT.pulse[0] * Math.sin(t * EXIT.pulse[1])));
    for (const m of motes) {
      const L = m.userData.lane, k = reduceMotion ? L.at : (L.at + t * EXIT.drift / long) % 1;
      m.position.set(L.x, L.y + Math.sin(k * 7 + L.at * 9) * 0.06, far + long * k);
      m.material.opacity = 0.9 * Math.sin(Math.PI * k);
      m.material.color.copy(moteMat.color);
    }
  };
  frame(0);
  return { group: g, mesh: patch, frame };
};

/* ---------- the near wall of a room ----------
   A room is drawn with the wall on your side taken away, and its floor, side walls and ceiling run on toward you past it so
   that the picture is full. That floor looks like more room, but nobody can walk there (the owner asked for this to be
   plain to see, December 2026). nearWall shows where the wall stands, the way a builder's drawing shows a wall that is cut
   through: its foot lies on the floor as a dark band with a firm line on either side, open where a doorway is; a firm line
   runs where the wall met the side walls and the ceiling; and everything on your side of it lies under a veil, a step
   darker, so that it reads as outside the room.
   x0, x1: where the wall's foot begins and ends; z: its inner face (the doorways' line); doors: the doorways in it
   ({ x, wide }; the threshold of the way out fills such an opening, exitLight above); sides: where it met the room's walls and ceiling, as runs of points in the wall's own plane ([x, y], from
   the floor up); apron: how far the floor runs on toward you; cut: the colour of the wall's foot and of the veil; ink: the
   colour of its lines (each a day and a night pair); strength: how strong the veil is. Returns the group */
const nearWall = ({ x0, x1, z, doors = [], sides = [], apron = 0, cut = SHADE_INK, ink = "ink", strength = NEAR.veil }) => {
  const g = new THREE.Group(), y = 0.024, zo = z + NEAR.thick, far = z + apron;
  const quad = (pts, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = -0.72;   // over the light and the shadows on the floor (-0.75, -0.74), under every line
    return m;
  };
  const over = { side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  // the wall's foot, in pieces between the doorways
  const gaps = doors.map(d => [d.x - d.wide / 2 - NEAR.jamb, d.x + d.wide / 2 + NEAR.jamb]).sort((a, b) => a[0] - b[0]), firm = [], footMat = flat(cut, { ...over, opacity: NEAR.foot });
  let from = x0;
  const piece = (a, b) => {
    if (b - a < 0.05) return;
    g.add(quad([[a, y, z], [b, y, z], [b, y, zo], [a, y, zo]], footMat));
    firm.push(a, y, z, b, y, z, a, y, zo, b, y, zo);
    if (a > x0) firm.push(a, y, z, a, y, zo);   // its end at a doorway
    if (b < x1) firm.push(b, y, z, b, y, zo);
  };
  for (const [a, b] of gaps) { piece(from, Math.min(a, x1)); from = Math.max(from, b); }
  piece(from, x1);
  // where the wall met the side walls and the ceiling, and the veil over everything on your side of it
  const veil = apron > NEAR.thick ? flat(cut, { ...over, opacity: strength }) : null;
  if (veil) g.add(quad([[x0, y, zo], [x1, y, zo], [x1, y, far], [x0, y, far]], veil));
  for (const run of sides) for (let i = 0; i < run.length - 1; i++) {
    const [ax, ay] = run[i], [bx, by] = run[i + 1];
    firm.push(ax, ay, z, bx, by, z);
    if (veil) g.add(quad([[ax, ay, z], [bx, by, z], [bx, by, far], [ax, ay, far]], veil));
  }
  g.add(lines(firm, inkLine(ink, NEAR.pen, { over: 0.02, wob: 0.5, opacity: NEAR.show })));
  return g;
};

/* ---------- everything the parts of the world share: the scene, the pen, the colours, the helpers above ---------- */
const kit = { scene, camera, stage, pen, token, tint, flat, murk, shaded, hollow, figure, inkLine, lines, clip, nearClip, sinks, hash, hull, groundPoly, cast, putAway, figureShadow, lanternCast, lanternLight, boxEdges, circleSegs, shadowMat, exitLight, nearWall,
  SUN, wind, SHADOW_PEN, SHADOW_FILL, SHADE_INK, OUTLINE, FINE, WORLD, AVENUE, SPACING, FIRST_Z, STONE_W, TIMES, isHisHour, reduceMotion, progress, placed, copiesOf,
  sounds };   // sounds.js: the small noises a part can ask for (a step, a stone grinding into a socket, the torch)

/* ---------- the parts of the world, each in a file of its own ----------
   EVERY part is built through part(name, title, make). That is what keeps the local map editor (editor/) in step with
   the scene without anyone touching the editor: it finds the parts here, and can take one away and build it again.
   A part draws into a group of its own (kit.scene) and is handed two more helpers:

     put(obj, "name", { label, size })   sets obj (already standing at its coded place) where layout.js wants it
                                         (moved, turned, resized) and lists it in the editor. Returns the layout entry.
                                         For a thing that hangs in the air (the island): y says how high its underside
                                         is, so the editor's handle sits there and not on the ground, and lift: true
                                         lets the editor raise and lower it (dy in layout.js).
     editable({ id, label, x, z, rot, size, can })   lists a thing in the editor that reads placed(id) by itself
                                         (the stones do: they are one merged shape, not objects).
                                         slide: true means it only moves east and west (the door in the rock).
                                         copies: true means the part builds copies of it (copiesOf(id)), so the editor offers to copy it.
     editing                             true in the map editor only, for a thing that would otherwise not show there.

   A new thing on the plain: give it a group, set its position, call put(). Then it shows up in the editor, movable,
   and layout.js can hold its place. A part that lists nothing shows in the editor under "not editable yet". */
// The editor imports the whole stage before it can install its camera.
// Identify it during construction too, before showing the title or reading a save.
const editorStage = { frame: document.getElementById("ed-over") ? () => {} : null };
const parts = {};   // name → { title, make, more, group, result, editables, tints, sunk, casts, lit }
const build = (name) => {
  const p = parts[name], t0 = tinted.length, s0 = sinking.length, c0 = casters.length, l0 = lanternCasters.length, again = !!p.result;
  p.group = new THREE.Group();
  p.editables = [];
  scene.add(p.group);
  const editable = (e) => { p.editables.push(Object.defineProperties({ label: e.id, group: p.title, rot: 0, can: "move turn size" }, Object.getOwnPropertyDescriptors(e))); };
  const put = (obj, id, e = {}) => {
    const at = placed(id);
    obj.position.x += at.dx; obj.position.y += at.dy; obj.position.z += at.dz;
    obj.rotation.y += at.rot;
    obj.scale.set(obj.scale.x * at.sx, obj.scale.y * at.sy, obj.scale.z * at.sz);
    obj.updateMatrixWorld(true);
    const entry = { id, x: obj.position.x, z: obj.position.z, rot: obj.rotation.y, ...e };
    if (e.y) entry.y = e.y * at.sy + at.dy;   // a thing that hangs in the air: how high its underside is now
    if (e.size) entry.size = [e.size[0] * at.sx, e.size[1] * at.sy, e.size[2] * at.sz];
    // no size given: the room the thing takes up, measured when the editor first asks (by then it is built)
    else { let size = null; Object.defineProperty(entry, "size", { enumerable: true, get: () => size || (size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3()).toArray().map(v => Math.max(0.6, v))) }); }
    editable(entry);
    return at;
  };
  // in the editor the map is shown as a new visitor finds it, not as your own saved game left it
  const made = p.make({ ...kit, ...(p.more ? p.more() : null), progress: editorStage.frame ? {} : progress, editing: !!editorStage.frame, scene: p.group, put, editable }) || {};
  p.tints = tinted.slice(t0);
  p.sunk = sinking.slice(s0);
  p.casts = casters.slice(c0);
  p.lit = lanternCasters.slice(l0);
  p.result = again ? Object.assign(p.result, made) : made;   // the same object as before: whoever holds it sees the new part
  return p.result;
};
// title: the heading the part's things stand under in the editor; more: what the part needs besides the kit
const part = (name, title, make, more = null) => { parts[name] = { name, title, make, more }; return build(name); };

/* ---------- day and night, for everything built so far ----------
   k runs from 0 (day) to 1 (night). scene.js decides when it changes; this paints it. */
const smooth = k => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const SKY_VARS = ["sky-top", "sky-mid", "sky-low", "ochre", "sea-top", "sea-far", "sea-wash"];   // (the last three: the water that stands where the sky was in the fourth time, styles.css)
const skyDay = SKY_VARS.map(n => token(n, "light")), skyNight = SKY_VARS.map(n => token(n, "dark"));
const setNight = (k) => {
  k = Math.round(k * 200) / 200;          // only repaint when it visibly changes
  if (k === daylight.shown) return;
  daylight.shown = k;
  const quick = daylight.quick = smooth((k - 0.4) / 0.2);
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
const setSun = (x, z, shade) => {
  pen.setSun(x, z, shade);
  if (Math.abs(x - SUN[0]) + Math.abs(z - SUN[1]) < 2e-4) return;
  SUN[0] = x; SUN[1] = z;
  for (const c of casters) if (!c.off) lay(c);
  for (const p of Object.values(parts)) if (p.result.sun) p.result.sun();
};

export { THREE, WORLD, AVENUE, TIMES, isHisHour, stage, reduceMotion, renderer, pen, nearClip, tinted, sinking, casters, lanternCasters, lanternShadeCut, murk, scene, camera, token, tint, flat, inkLine, lines, circleSegs,
  SHADE_INK, SHADOW_FILL, sunAt, figureShadow, placed, kit, editorStage, parts, build, part, smooth, daylight, setNight, setSun, wind, setWind };
