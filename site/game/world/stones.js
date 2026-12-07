/* ------------------------------------------------------------------
   STONES — the avenue of standing stones.

   A few tall stones stand at the front of the avenue (FRONT). Behind
   them the rows run on to the mountain, fewer and further apart the
   further you go: some stand, some lean, and the old ones are broken,
   sunk or fallen.

   A stone lights up while the pointer is over it (or when you tap it):
   clearly if it still stands, very faintly if it is an old, worn one.

   The front right stone shows the small cloaked figure holding a staff
   with the lantern at its top (CARRIER), for whoever walked past the
   lantern. The other front stone of that pair holds the slots for the
   runestones (world/runes.js draws those). One row further down the
   road, on the right, a stone shows the planet in the sky and the
   figure lifting an arm to it (PLANET): a picture of what a click on
   the planet does.

   Each tall stone at the front can be looked at from close by: it
   knows where the wanderer stands for that and what the lens comes
   close to (VIEW; scene.js does the walking and the looking).

   All of them are one shape with one material, and their outlines,
   carvings and shadows are one set of strokes each, so the whole
   avenue costs a handful of draw calls however long it is.

   The avenue is built twice (scene.js): as it stands now, and whole,
   as it was when it was new: every stone upright, square and unbroken,
   each with its sign (NEW). The second one is drawn only in that time;
   its stones stand where the worn ones stand, and the tall stones at
   the front are the same stones in both.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const EMPTY_KINDS = ["standing", "leaning", "broken", "standing", "slab", "standing", "fallen", "leaning", "standing", "broken", "standing", "standing",
  "slab", "leaning", "standing", "fallen", "standing", "broken", "leaning", "standing", "slab", "standing", "broken", "standing"];   // the empty stones, front to back
const FAR_ROWS = 15;      // rows behind the tall stones at the front; their gaps grow so the last one stands near the mountain
const PAIR_ROWS = 6;      // of those, the first few still hold a stone on both sides; further on only one
const FRONT = [7.1, 10.6, 8.8];   // the tall stones at the front, by height: 1 = front right, 2 = front left, 3 = the next one back on the right…
const OLD = ["broken", "slab", "fallen"];   // the worn-down kinds: their light is very weak
/* the stones' own light. A stone glows by itself, faintly by day and clearly at night; the worn-down kinds hardly at all (LIGHT) */
const GLOW = { day: 0.16, night: 0.75, breath: 0.07, pace: 0.8 };   // how far its faces turn to light by day and by night (times LIGHT), how much the glow swells and sinks, and how fast
/* an upright stone also throws light on the ground: two rounds, one inside the other, a rim of dashes and a few short rays */
const POOL = { reach: 3.4, inner: 0.58, day: 0.07, night: 0.28, rim: [0.12, 0.6], dashes: 22, rays: 7 };   // reach: how far beyond the stone's foot; inner: the inner round's share of it; day, night: how strong each round is; rim: the ink of dashes and rays by day and by night
const POOL_COLOR = "light-dark(#fff8e0, #ffe6a8)";   // the light on the ground and its ink
const UPRIGHT = ["tall", "standing", "leaning", "new"];     // the kinds that throw light on the ground and on you
const LAMP = { y: 4, reach: 12 };           // for whoever walks by: how high a stone's light sits, and from how far it reaches you
const SHADOW_TRIS = 6;                      // room for a block's shadow: the outline of eight points is at most six triangles
const LIGHT = { stone: 0.62, old: 0.1 };    // how far a stone turns to light under the pointer (0..1)
/* the picture of the planet on one of the front stones: the ringed planet, bright on its left and dark on its right (day and
   night), and under it a small cloaked figure that lifts an arm to it, with a few dashes between hand and planet */
const PLANET = { stone: 2, at: [0.5, 0.68], size: 0.85, globe: 0.5, ring: [1, 0.26], tilt: -0.3, figure: -2.55 };   // stone: which front stone (2 = the next one back on the right, further down the road); at: where on its face (across, up; 0..1); size: world units per unit of the drawing; globe: its radius; ring: half its width and height; tilt: how the ring leans (radians); figure: how far under the planet the figure stands
const NEW = { w: [2.6, 0.8], d: [2.4, 0.6], h: [7.2, 2.4], taper: 0.9, gate: [5, 40], aside: 8 };   // a stone when the avenue was new: its width, depth and height (the least, and how much more it may be) and how much narrower its top is. The avenue then ran on to the mountain: gate: how far before the rock its last two pairs stood; aside: how much further apart those stood than the rest, to leave the way to the door free
/* the picture of the lantern on the front right stone, the first one the wanderer comes to: the same small cloaked figure, and beside it, held in its hand, a staff
   taller than itself with a lantern hanging from the arm at its top, rays all around the lantern */
const CARRIER = { stone: 0, at: [0.36, 0.56], size: 1, staff: 0.5, tall: 1.15, arm: 0.42, cage: [0.36, 0.44], rays: 7 };   // stone: which front stone (0 = front right); at: where on its face (across, up; 0..1); size: world units per unit of the drawing; staff: how far right of the picture's middle the staff stands; tall: how high it reaches above the middle; arm: how far the arm at its top reaches out; cage: the lantern's width and height; rays: how many rays stand around it
const VIEW = { beside: 3.1, before: 1.0 };   // where the wanderer stands to look at a tall front stone from close by: this far beside its middle (left or right, whichever side it comes from) and before its foot

/* small carved signs, as lists of pen paths in a square from -1 to 1 */
const arc = (r, a0, a1, n, cx = 0, cy = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const SIGNS = [
  [arc(0.62, 0, Math.PI * 2, 14)],                                                        // a ring
  [arc(0.46, 0, Math.PI * 2, 12, 0, 0.4), [[-0.6, -0.5], [0.6, -0.5]]],                   // a ring over a bar
  [[[-0.7, 0.5], [0.7, 0.5]], [[-0.5, 0], [0.5, 0]], [[-0.3, -0.5], [0.3, -0.5]]],        // three bars, each shorter
  [arc(0.6, 0, Math.PI, 8), [[0, 0], [0, -0.75]]],                                        // a half ring on a stem
  [[[-0.55, 0.55], [0.55, 0.55], [0.55, -0.55], [-0.55, -0.55], [-0.55, 0.05], [0.1, 0.05]]],   // a squared coil
  [[[-0.6, -0.2], [0, 0.6]], [[0, 0.6], [0.6, -0.2]], [[-0.35, -0.65], [0.35, -0.65]]],   // a peak over a bar
];
// the planet's picture, as pen paths around the planet's middle (one unit is PLANET.size)
const planetSign = () => {
  const P = PLANET, c = Math.cos(P.tilt), si = Math.sin(P.tilt), paths = [arc(P.globe, 0, Math.PI * 2, 18)];
  // the ring: all of it but the stretch that runs behind the globe
  let run = [];
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI + (i / 40) * Math.PI * 2, x = Math.cos(a) * P.ring[0], y = Math.sin(a) * P.ring[1], p = [x * c - y * si, x * si + y * c];
    if (Math.sin(a) > 0 && Math.hypot(...p) < P.globe * 1.04) { if (run.length > 1) paths.push(run); run = []; } else run.push(p);
  }
  if (run.length > 1) paths.push(run);
  // its right half lies in the dark: a few upright pen lines; its left half shines: short rays; two small stars on the dark side
  for (const x of [0.14, 0.27, 0.39]) { const y = Math.sqrt(P.globe * P.globe - x * x) * 0.82; paths.push([[x, y], [x, -y]]); }
  for (const a of [2.1, 2.55, 3.75, 4.2]) paths.push([[Math.cos(a) * 0.66, Math.sin(a) * 0.66], [Math.cos(a) * 0.84, Math.sin(a) * 0.84]]);
  for (const [x, y] of [[0.74, 0.62], [1.02, 0.3]]) paths.push([[x - 0.07, y], [x + 0.07, y]], [[x, y - 0.07], [x, y + 0.07]]);
  // the figure: a cloak, a head, an arm lifted to the planet, and three dashes that lead from the hand up to it
  const f = P.figure;
  paths.push([[-0.3, f - 0.5], [0, f + 0.24], [0.3, f - 0.5], [-0.3, f - 0.5]], arc(0.13, 0, Math.PI * 2, 8, 0, f + 0.38), [[0.09, f + 0.08], [0.3, f + 0.6]]);
  for (const k of [0.2, 0.5, 0.8]) { const y = f + 0.72 + k * (-P.globe - 0.3 - f - 0.72); paths.push([[0.32 - k * 0.16, y], [0.3 - k * 0.16, y + 0.16]]); }
  return paths;
};

// the lantern's picture, as pen paths around the picture's middle (one unit is CARRIER.size)
const carrierSign = () => {
  const C = CARRIER, foot = -1.5, x = -0.25;   // foot: where figure and staff stand; x: the figure's middle
  // the figure, as on the planet's stone: a cloak and a head; an arm that reaches out of the cloak to the staff
  const paths = [[[x - 0.36, foot], [x, foot + 0.9], [x + 0.36, foot], [x - 0.36, foot]], arc(0.16, 0, Math.PI * 2, 8, x, foot + 1.07), [[x + 0.11, foot + 0.6], [C.staff, foot + 0.78]]];
  // the staff, the arm at its top, and the lantern that hangs from the arm's end: a cage with a small roof and a flame in it
  const lx = C.staff + C.arm, top = C.tall - 0.22, [w, h] = C.cage, ly = top - h / 2;
  paths.push([[C.staff, foot], [C.staff, C.tall]], [[C.staff, C.tall - 0.08], [lx, C.tall - 0.08]], [[lx, C.tall - 0.08], [lx, top + 0.08]]);
  paths.push([[lx - w / 2, top], [lx, top + 0.1], [lx + w / 2, top], [lx + w / 2, top - h], [lx - w / 2, top - h], [lx - w / 2, top]], [[lx, ly - 0.1], [lx, ly + 0.08]]);
  // its light: short rays all around the lantern, but for the one that would run into the staff
  for (let j = 0; j < C.rays; j++) { const a = Math.PI * (-0.78 + j * 1.56 / (C.rays - 1)); paths.push([[lx + Math.cos(a) * 0.42, ly + Math.sin(a) * 0.42], [lx + Math.cos(a) * 0.62, ly + Math.sin(a) * 0.62]]); }
  return paths;
};

export const makeStones = (kit) => {
  const { scene, pen, token, flat, inkLine, hash, hull, reduceMotion, SUN, SHADOW_PEN, SHADE_INK, OUTLINE, FINE, WORLD, AVENUE, SPACING, FIRST_Z, STONE_W, placed, copiesOf, editable, lanternCast, whole = false, like = null } = kit;   // whole: build the avenue as it was when it was new; like: the avenue of now, whose tall stones it shares

  /* ---------- where they stand ---------- */
  const slots = FRONT.slice();
  // the rows that hold the tall stones (and one more) keep the old even spacing; behind them the gaps grow, row by row
  const nearRows = Math.ceil(slots.length / 2) + 1, rowZ = [];
  for (let k = 0; k < nearRows; k++) rowZ.push(FIRST_Z - k * SPACING);
  const room = (WORLD - 90) + rowZ[nearRows - 1], farRows = Math.max(0, Math.min(FAR_ROWS, Math.floor(room / SPACING)));
  {
    const reach = (r) => { let s = 0, g = SPACING; for (let j = 0; j < farRows; j++) { g *= r; s += g; } return s; };
    let lo = 1, hi = 3;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (reach(mid) < room) lo = mid; else hi = mid; }
    let z = rowZ[nearRows - 1], g = SPACING;
    for (let j = 0; j < farRows; j++) { g *= lo; z -= g; rowZ.push(z); }
  }
  const places = [];   // { i: slot, k: row, side, tall: its height if it is one of the tall stones at the front }
  rowZ.forEach((z, k) => {
    const far = k - nearRows;   // < 0 for the near rows
    for (const side of [1, -1]) {
      const i = k * 2 + (side > 0 ? 0 : 1), tall = slots[i] || null;
      const lone = !tall && far >= PAIR_ROWS && (far % 2 === 0) !== (side > 0);   // far away: one stone per row, on alternating sides…
      if (lone && !whole) continue;   // …but when the avenue was new every row was a pair
      places.push({ i, k, side, tall, extra: lone });
    }
  });
  // and the new avenue's last pairs, before the mountain
  if (whole) NEW.gate.forEach((before, n) => { for (const side of [1, -1]) places.push({ i: 1000 + n * 2 + (side > 0 ? 0 : 1), z: -WORLD + before, side, tall: null, extra: true, gate: true }); });

  /* ---------- colours: every face brings its own, by day and by night ---------- */
  const tone = (name) => {
    const day = new THREE.Color(token(name, "light")), night = new THREE.Color(token(name, "dark"));
    return { day, night, swap: Math.abs(day.getHSL({}).l - night.getHSL({}).l) > 0.45 ? 1 : 0 };
  };
  const LAV = tone("lav"), LT = tone("lav-lt"), PEACH = tone("peach");
  const L = pen.shared.uPenL.value;

  /* ---------- one stone ----------
     A stone is a block with four corners on the ground and four on top. The top is narrower (taper), may be
     pushed sideways (lean) and each upright edge may be cut short (cut: 1 = full height), which gives slanted and broken tops. */
  const pos = [], nor = [], org = [], day = [], night = [], info = [], glow = [], owner = [], faceFront = [];
  const inkSegs = [], inkFronts = [], fineSegs = [], fineFronts = [];
  const shOrg = [], shFront = [], casts = [];   // casts: what each block needs to lay its shadow anew when the sun moves
  const bodies = [];
  const v = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // at: how layout.js moved, turned or resized this one (kit.placed), if it did
  const body = (f, side, cz, out, stone, at = null) => {
    const id = bodies.length;
    // corners: 0 front left, 1 front right, 2 back right, 3 back left (front = toward you, +z)
    const SIGN = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    const foot = (w, d, yaw, y = 0, taper = 1, lean = [0, 0]) => { const c = Math.cos(yaw), s = Math.sin(yaw); return SIGN.map(([sx, sz]) => { const x = sx * w / 2 * taper + lean[0], z = sz * d / 2 * taper + lean[1]; return [x * c + z * s, y, -x * s + z * c]; }); };
    // set it down so its inner foot stands `out` beyond the edge of the avenue (measured on the stone as the code made it:
    // turning or resizing it by hand must not make it wander)
    const xs = foot(f.w, f.d, f.yaw).map(p => p[0]);
    let cx = side > 0 ? AVENUE + out - Math.min(...xs) : -AVENUE - out - Math.max(...xs);
    if (at) { f = { ...f, w: f.w * at.sx, d: f.d * at.sz, h: f.h * at.sy, yaw: f.yaw + at.rot, lean: [f.lean[0] * at.sy, f.lean[1] * at.sy] }; cx += at.dx; cz += at.dz; }
    let base = foot(f.w, f.d, f.yaw);
    let full = foot(f.w, f.d, f.yaw, f.h, f.taper, f.lean);
    base = base.map(p => [p[0] + cx, 0, p[2] + cz]);
    full = full.map(p => [p[0] + cx, p[1], p[2] + cz]);
    const top = base.map((b, i) => v(b, full[i], f.cut[i]));
    const o = [cx, 0, cz], front = Math.max(...base.map(p => p[2]), ...top.map(p => p[2])) + 0.05;
    const tri = (a, b, d, n, col) => {
      for (const p of [a, b, d]) { pos.push(...p); nor.push(...n); org.push(...o); day.push(col.day.r, col.day.g, col.day.b); night.push(col.night.r, col.night.g, col.night.b); info.push(front, id, col.swap); glow.push(stone.light); }
      owner.push(stone); faceFront.push(front);
    };
    // sides: front, right, back, left. A face turned from the light is the darker tone (the pen hatches it); the others keep the colours of their row
    const lit = side > 0 ? [PEACH, LAV, PEACH, LT] : [LT, LAV, LT, LAV];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, n = unit(cross(sub(base[j], base[i]), sub(top[i], base[i])));
      const col = dot(n, [L.x, L.y, L.z]) < 0 ? LAV : lit[i];
      tri(base[i], base[j], top[j], n, col); tri(base[i], top[j], top[i], n, col);
    }
    // the top: flat if its four corners lie in one plane, otherwise folded along the higher diagonal (a broken top)
    const tn = unit(cross(sub(top[1], top[0]), sub(top[3], top[0]))), bent = Math.abs(dot(sub(top[2], top[0]), tn)) > 0.04;
    let ridge = null;
    if (!bent) { tri(top[0], top[1], top[2], tn, LT); tri(top[0], top[2], top[3], tn, LT); }
    else {
      const fold = top[0][1] + top[2][1] >= top[1][1] + top[3][1] ? [[0, 1, 2], [0, 2, 3], [0, 2]] : [[0, 1, 3], [1, 2, 3], [1, 3]];
      for (const [a, b, d] of fold.slice(0, 2)) { const n = unit(cross(sub(top[b], top[a]), sub(top[d], top[a]))); tri(top[a], top[b], top[d], n, dot(n, [L.x, L.y, L.z]) < 0 ? LAV : LT); }
      ridge = fold[2];
    }
    // outline: every edge but the one along the ground at the back. (The top's back edge is hidden by the stone itself
    // while that stands taller than you; it has to be there for a low stone, a leaning one, and any stone that sinks.)
    const edge = (a, b) => { inkSegs.push(...a, ...b); inkFronts.push(front); };
    edge(base[3], base[0]); edge(base[0], base[1]); edge(base[1], base[2]);
    for (let i = 0; i < 4; i++) edge(base[i], top[i]);
    edge(top[3], top[0]); edge(top[0], top[1]); edge(top[1], top[2]); edge(top[2], top[3]);
    if (ridge) edge(top[ridge[0]], top[ridge[1]]);
    // its shadow and the stipple at its foot are laid by sun(), below, and again whenever the sun moves
    const bx = base.map(p => p[0]), bz = base.map(p => p[2]), h = Math.max(...top.map(p => p[1]));
    casts.push({ id, base, top, front, h, x0: Math.min(...bx), x1: Math.max(...bx), z0: Math.min(...bz), z1: Math.max(...bz) });
    for (let i = 0; i < SHADOW_TRIS * 3; i++) { shOrg.push(...o); shFront.push(front); }
    lanternCast([...base, ...top], { front });   // and the lantern throws one of its own, where its light falls on the stone
    // what you can't walk through: the foot, and as far as the stone hangs over it up to the height of your head
    const reach = base.map((p, i) => v(p, top[i], Math.min(1, 2.1 / Math.max(top[i][1], 0.01)))), ax = [...bx, ...reach.map(p => p[0])], az = [...bz, ...reach.map(p => p[2])];
    const b = { id, base, top, front, h, at: [cx, cz], form: f, box: { minX: Math.min(...ax), maxX: Math.max(...ax), minZ: Math.min(...az), maxZ: Math.max(...az) } };
    bodies.push(b);
    return b;
  };

  // carving on the front face: u runs across it, w up it (0..1); sizes are in world units
  const carve = (b) => {
    const [b0, b1] = b.base, [t0, t1] = b.top;
    const right = unit(sub(b1, b0)), up = unit(sub(v(t0, t1, 0.5), v(b0, b1, 0.5))), n = unit(cross(right, up));
    const at = (u, w) => v(v(b0, b1, u), v(t0, t1, u), w);
    const put = (p, dx = 0, dy = 0) => [p[0] + right[0] * dx + up[0] * dy + n[0] * 0.02, p[1] + right[1] * dx + up[1] * dy + n[1] * 0.02, p[2] + right[2] * dx + up[2] * dy + n[2] * 0.02];
    const path = (pts) => { for (let i = 0; i + 1 < pts.length; i++) { fineSegs.push(...pts[i], ...pts[i + 1]); fineFronts.push(b.front); } };
    return {
      line: (pts) => path(pts.map(([u, w]) => put(at(u, w)))),
      sign: (k, u, w, size) => { const o = at(u, w); for (const p of SIGNS[k % SIGNS.length]) path(p.map(([x, y]) => put(o, x * size, y * size))); },
      draw: (paths, u, w, size) => { const o = at(u, w); for (const p of paths) path(p.map(([x, y]) => put(o, x * size, y * size))); },
    };
  };

  /* ---------- the kinds of stone ---------- */
  const form = (kind, i, tall) => {
    const r = (n) => hash(i, n, 71), toward = r(9) < 0.5 ? -1 : 1;
    // a top that tilts with the lean: the side it leans to sits lower
    const tilted = (f, ang, dir) => { const drop = f.w * f.taper * Math.tan(ang) / (2 * f.h); f.lean = [dir * f.h * Math.tan(ang), (r(8) - 0.5) * 0.08 * f.h]; f.cut = [1 - drop * (1 - dir), 1 - drop * (1 + dir), 1 - drop * (1 + dir), 1 - drop * (1 - dir)]; return f; };
    if (kind === "tall") return { w: STONE_W, d: STONE_W, h: tall, taper: 0.93, yaw: 0, lean: [0, 0], cut: [1, 1, 1, 1] };
    if (kind === "new") return { w: NEW.w[0] + r(1) * NEW.w[1], d: NEW.d[0] + r(2) * NEW.d[1], h: NEW.h[0] + r(3) * NEW.h[1], taper: NEW.taper, yaw: 0, lean: [0, 0], cut: [1, 1, 1, 1] };   // as it was set up: square to the avenue, upright, whole
    if (kind === "standing") {
      const f = { w: 2.3 + r(1) * 1.1, d: 2.2 + r(2) * 0.9, h: 4.8 + r(3) * 2.6, taper: 0.78 + r(4) * 0.16, yaw: (r(5) - 0.5) * 0.5 };
      return tilted(f, r(6) < 0.5 ? 0 : 0.03 + r(7) * 0.05, toward);   // half of them stand true, the rest a few degrees off
    }
    if (kind === "leaning") return tilted({ w: 2.4 + r(1) * 0.9, d: 2.1 + r(2) * 0.7, h: 4.6 + r(3) * 2.0, taper: 0.8 + r(4) * 0.12, yaw: (r(5) - 0.5) * 0.5 }, 0.15 + r(7) * 0.11, toward);
    if (kind === "broken") {
      const at = 0.3 + r(6) * 0.22, hi = Math.floor(r(7) * 4) % 2, cut = [0, 1, 2, 3].map(j => at + (j === hi ? 0.24 : j === (hi + 2) % 4 ? -0.07 : (hash(i, j, 72) - 0.5) * 0.08));
      return { w: 2.5 + r(1) * 0.9, d: 2.3 + r(2) * 0.8, h: 5.5 + r(3) * 2, taper: 0.84, yaw: (r(5) - 0.5) * 0.5, lean: [0, 0], cut };
    }
    if (kind === "slab") return tilted({ w: 3.0 + r(1) * 1.2, d: 1.1 + r(2) * 0.5, h: 2.5 + r(3) * 1.1, taper: 0.9, yaw: (r(5) - 0.5) * 0.7 }, 0.4 + r(7) * 0.16, toward);   // half sunk, tipped far over
    if (kind === "fallen") { const e = r(6) * 0.14; return { w: 5.2 + r(1) * 2, d: 2.0 + r(2) * 0.6, h: 1.3 + r(3) * 0.5, taper: 0.93, yaw: (r(5) - 0.5) * 0.9, lean: [0, 0], cut: [1 - e, 1, 1, 1 - e] }; }
    // a piece that broke off and lies beside its stone
    const e = r(16) * 0.3;
    return { w: 1.5 + r(11) * 0.9, d: 1.1 + r(12) * 0.5, h: 0.8 + r(13) * 0.5, taper: 0.84, yaw: (r(15) - 0.5) * 1.6, lean: [0, 0], cut: [1, 1 - e, 1 - e * 0.5, 1] };
  };

  /* ---------- build them all ---------- */
  const stones = [], obstacles = [];
  let empties = 0;
  // one stone where the code puts it, or a copy of it that the map editor made. A copy is the same
  // stone, carvings and all, standing where layout.js puts it, measured from the place of the stone it copies
  const raise = ({ i, k, side, tall, gate, z: setZ }, kind, name, label) => {
    const r = (n) => hash(i, n, 73);
    const z = gate ? setZ : rowZ[k] + (side < 0 ? -6 : 0) + (tall ? 0 : (r(1) - 0.5) * 8), out = tall ? 0 : gate ? NEW.aside : r(2) * 3, at = placed(name);
    // in the new avenue a tall stone at the front is the very stone of now: what is known of the one (where to stand to look at it) holds for the other
    const twin = whole && tall ? like.stones.find(s => s.name === name) : null;
    const stone = twin || { side, kind, light: OLD.includes(kind) ? LIGHT.old : LIGHT.stone };
    const b = body(form(kind, i, tall), side, z, out, stone, at);
    if (!whole) editable({ id: name, label, x: b.at[0], z: b.at[1], rot: b.form.yaw, size: [b.form.w, b.form.h, b.form.d], can: "move turn size", copies: true });
    const tx = b.top.reduce((a, p) => a + p[0], 0) / 4, tz = b.top.reduce((a, p) => a + p[2], 0) / 4;
    Object.assign(stone, { id: b.id, name, h: b.h, front: b.front, box: b.box, top: new THREE.Vector3(tx, b.h, tz), center: new THREE.Vector3(tx, b.h / 2, tz), body: b });
    // a tall stone can be looked at from close by: where the wanderer stands for that, and the foot of its face, which the lens comes close to
    if (tall) { const fx = (b.base[0][0] + b.base[1][0]) / 2, fz = (b.base[0][2] + b.base[1][2]) / 2; Object.assign(stone, { stands: [-1, 1].map(to => new THREE.Vector3(fx + to * VIEW.beside, 0, fz + VIEW.before)), view: { x: fx, z: fz } }); stone.stand = stone.stands[side > 0 ? 0 : 1]; }   // stands: the place at its left and the one at its right; stand: the one on the avenue's side
    stones.push(stone);
    obstacles.push(stone);
    // carving: the two notches every upright stone has, a sign of its own on each tall stone at the front and on some of the others, a crack here and there
    const pen2 = carve(b), upright = UPRIGHT.includes(kind);
    const planet = tall && i === PLANET.stone;   // this one shows the planet instead of the notches and a sign
    const carrier = tall && i === CARRIER.stone;   // and this one the figure with the lantern
    if (upright && !planet && !carrier) pen2.line([[0.2, 0.82], [0.2, 0.7]]), pen2.line([[0.2, 0.5], [0.2, 0.45]]);
    if (planet) pen2.draw(planetSign(), PLANET.at[0], PLANET.at[1], PLANET.size);
    else if (carrier) pen2.draw(carrierSign(), CARRIER.at[0], CARRIER.at[1], CARRIER.size);
    else if (kind === "tall") pen2.sign(i, 0.58, 0.64, 0.62);
    else if (upright && (whole || r(3) < 0.55)) pen2.sign(Math.floor(r(4) * 97), 0.56, 0.6, 0.42);
    if (!tall && !whole && kind !== "fallen" && r(5) < 0.5) { const u = 0.55 + r(6) * 0.3; pen2.line([[u, 1], [u - 0.06, 0.86], [u + 0.03, 0.74], [u - 0.03, 0.63]]); }
    if (kind === "fallen") pen2.line([[0.3 + r(6) * 0.4, 1], [0.34 + r(6) * 0.4, 0.45]]);
    if (kind === "broken") {
      // the piece that broke off lies beside it, outward and a little toward you
      const piece = body(form("piece", i, null), side, z + 1.6 + r(7) * 1.6, out + (b.box.maxX - b.box.minX) + 0.9 + r(8) * 1.2, stone, { ...at, rot: 0, sx: 1, sy: 1, sz: 1 });
      obstacles.push({ box: piece.box });
    }
  };
  for (const place of places) {
    // extra: a stone only the new avenue has: it takes no turn in the list of the worn ones, so those keep their numbers
    const worn = place.tall || place.extra ? null : EMPTY_KINDS[empties++ % EMPTY_KINDS.length], kind = place.tall ? "tall" : whole ? "new" : worn;
    // its name in layout.js: a tall stone at the front goes by its place there, the others by their number from the front
    const name = place.tall ? `front:${place.i + 1}` : place.extra ? `new:${place.i}` : `old:${empties}`, label = place.tall ? `Front stone ${place.i + 1}` : `Stone ${empties} (${kind})`;
    raise(place, kind, name, label);
    for (const c of copiesOf(name)) raise(place, kind, c.id, `${label}, copy ${c.n}`);
  }

  // the new avenue is not moved by hand: it follows the stones of now. This lists it in the local map editor all the same
  if (whole) editable({ id: "new-avenue", label: "The avenue when it was new (it follows the stones)", x: 0, z: rowZ[rowZ.length - 1], rot: 0, size: [1, 1, 1], can: "" });

  /* ---------- hand it all to the pen ---------- */
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("penOrigin", new THREE.Float32BufferAttribute(org, 3));
  geo.setAttribute("penDay", new THREE.Float32BufferAttribute(day, 3));
  geo.setAttribute("penNight", new THREE.Float32BufferAttribute(night, 3));
  geo.setAttribute("penInfo", new THREE.Float32BufferAttribute(info, 3));
  geo.setAttribute("penGlow", new THREE.Float32BufferAttribute(glow, 1));
  const mesh = new THREE.Mesh(geo, pen.hatch(new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), { own: true }));
  mesh.frustumCulled = false;   // the avenue is always in view somewhere
  scene.add(mesh);

  const shGeo = new THREE.BufferGeometry();
  shGeo.setAttribute("position", new THREE.Float32BufferAttribute(shOrg.length, 3));
  shGeo.setAttribute("normal", new THREE.Float32BufferAttribute(shOrg.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3));
  shGeo.setAttribute("penOrigin", new THREE.Float32BufferAttribute(shOrg, 3));
  shGeo.setAttribute("penCast", new THREE.Float32BufferAttribute(shFront.length * 4, 4));
  const shadows = new THREE.Mesh(shGeo, pen.hatch(flat("ochre-dk", { side: THREE.DoubleSide, forceSinglePass: true, transparent: true, opacity: 0.75, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }), { ...SHADOW_PEN, cast: true }));
  shadows.frustumCulled = false;
  shadows.renderOrder = -0.8;   // under every line
  scene.add(shadows);

  scene.add(pen.strokes(inkSegs, inkLine("ink", 1.9, { ...OUTLINE, whole: true }), { fronts: inkFronts }));
  scene.add(pen.strokes(fineSegs, inkLine("ink", 1.2, { ...FINE, whole: true }), { fronts: fineFronts }));
  const dots = pen.strokes([], inkLine(SHADE_INK, 1.7, { over: 0.02, wob: 0, opacity: 0.8, whole: true }), { fronts: [] });
  scene.add(dots);

  /* ---------- the shadows follow the sun ----------
     A block's shadow is the outline of its foot and of its top laid on the ground where the sun carries it. Each point
     remembers how far the sun carried it, so the shadow can draw in under the stone when that sinks away (pen.js, cast). */
  const sun = () => {
    const at = shGeo.attributes.position, carry = shGeo.attributes.penCast, dotSegs = [], dotFronts = [];
    casts.forEach((c, n) => {
      const outline = hull([...c.base.map(p => [p[0], p[2], 0, 0]), ...c.top.map(p => [p[0] + p[1] * SUN[0], p[2] + p[1] * SUN[1], p[1] * SUN[0], p[1] * SUN[1]])]);
      // a fan of triangles; a block always has room for the most there can be, the rest stay empty
      for (let i = 0; i < SHADOW_TRIS; i++) {
        const tri = i + 2 < outline.length ? [outline[0], outline[i + 1], outline[i + 2]] : [outline[0], outline[0], outline[0]];
        tri.forEach((p, j) => { const v = (n * SHADOW_TRIS + i) * 3 + j; at.setXYZ(v, p[0], 0.02, p[1]); carry.setXYZW(v, p[2], 0, p[3], c.front); });
      }
      // a few dots of stipple where the shadow leaves the foot of the stone
      for (let d = 0; d < 7; d++) {
        const t = 0.04 + hash(c.id, d, 11) * 0.22, dx = c.x0 + hash(c.id, d, 12) * (c.x1 - c.x0) + t * c.h * SUN[0], dz = c.z0 + hash(c.id, d, 13) * (c.z1 - c.z0) + t * c.h * SUN[1];
        if (dx > c.x1 + 0.1 || dx < c.x0 - 0.1 || dz > c.z1 + 0.1 || dz < c.z0 - 0.1) { dotSegs.push(dx, 0.02, dz, dx + 0.07, 0.02, dz); dotFronts.push(c.front); }
      }
    });
    at.needsUpdate = true; carry.needsUpdate = true;
    pen.setSegs(dots, dotSegs, dotFronts);
  };
  sun();

  /* ---------- the light the upright stones throw on the ground ----------
     All of it is one shape and two sets of strokes. Each point remembers how far it lies from its stone, so the light draws
     in under the stone when that sinks away before the lens, like its shadow. */
  const poolPos = [], poolOrg = [], poolCast = [], rimSegs = [], rimFronts = [], lamps = [];
  let glowK = 0;   // how far into the night: 0 day .. 1 night
  for (const st of stones) {
    if (!UPRIGHT.includes(st.kind)) continue;
    const b = st.body, [cx, cz] = b.at, foot = Math.max(...b.base.map(p => Math.hypot(p[0] - cx, p[2] - cz))), R = foot + POOL.reach;
    // a round that is not quite round, drawn by an unsteady hand
    const edge = (a, r) => { const w = 1 + (hash(b.id, Math.round(a * 7), 31) - 0.5) * 0.1; return [Math.cos(a) * r * w, Math.sin(a) * r * w]; };
    for (const r of [R, foot + POOL.reach * POOL.inner]) {
      for (let j = 0; j < 28; j++) {
        const p = edge((j / 28) * Math.PI * 2, r), q = edge(((j + 1) % 28 / 28) * Math.PI * 2, r);
        for (const [x, z] of [[0, 0], p, q]) { poolPos.push(cx + x, 0.021, cz + z); poolOrg.push(cx, 0, cz); poolCast.push(x, 0, z, b.front); }
      }
    }
    const stroke = (a, r0, r1) => { rimSegs.push(cx + Math.cos(a) * r0, 0.03, cz + Math.sin(a) * r0, cx + Math.cos(a) * r1, 0.03, cz + Math.sin(a) * r1); rimFronts.push(b.front); };
    // the rim: dashes along the edge of the light…
    for (let j = 0; j < POOL.dashes; j++) {
      const a = ((j + hash(b.id, j, 32) * 0.5) / POOL.dashes) * Math.PI * 2, len = 0.16 + hash(b.id, j, 33) * 0.14;
      rimSegs.push(cx + Math.cos(a) * R * 1.05, 0.03, cz + Math.sin(a) * R * 1.05, cx + Math.cos(a + len) * R * 1.05, 0.03, cz + Math.sin(a + len) * R * 1.05); rimFronts.push(b.front);
    }
    // …and a few short rays beyond it
    for (let j = 0; j < POOL.rays; j++) { const a = ((j + 0.2 + hash(b.id, j, 34) * 0.6) / POOL.rays) * Math.PI * 2; stroke(a, R * 1.13, R * (1.2 + hash(b.id, j, 35) * 0.1)); }
    lamps.push({ at: new THREE.Vector3(cx, LAMP.y, cz), reach: foot + LAMP.reach, color: new THREE.Color(token(POOL_COLOR, "dark")), power: () => glowK });
  }
  const poolGeo = new THREE.BufferGeometry();
  poolGeo.setAttribute("position", new THREE.Float32BufferAttribute(poolPos, 3));
  poolGeo.setAttribute("normal", new THREE.Float32BufferAttribute(poolPos.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3));
  poolGeo.setAttribute("penOrigin", new THREE.Float32BufferAttribute(poolOrg, 3));
  poolGeo.setAttribute("penCast", new THREE.Float32BufferAttribute(poolCast, 4));
  const poolMat = pen.hatch(flat(POOL_COLOR, { side: THREE.DoubleSide, forceSinglePass: true, transparent: true, opacity: 0, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }), { marks: false, cast: true });
  const pools = new THREE.Mesh(poolGeo, poolMat);
  pools.frustumCulled = false;
  pools.renderOrder = -0.75;   // the light fills the shadows it falls in; it lies under every line
  scene.add(pools);
  const rimMat = inkLine(POOL_COLOR, 1.6, { over: 0, wob: 0.4, opacity: 0, whole: true });
  scene.add(pen.strokes(rimSegs, rimMat, { fronts: rimFronts }));

  // every frame: the glow swells and sinks a little (it holds still for those who asked for less motion)
  const frame = (t) => {
    const breath = reduceMotion ? 1 : 1 + GLOW.breath * Math.sin(t * GLOW.pace), mix = (a, b) => (a + (b - a) * glowK) * breath;
    pen.setGlow(mix(GLOW.day, GLOW.night));
    poolMat.opacity = mix(POOL.day, POOL.night);
    rimMat.opacity = mix(POOL.rim[0], POOL.rim[1]);
  };

  return {
    stones, obstacles, mesh, sun, frame, lamps,
    night: (k) => { glowK = k; },
    endZ: rowZ[rowZ.length - 1],
    // which stone a hit on the shape belongs to, and the front of the very block that was hit (a stone, or the piece broken off it)
    at: (faceIndex) => owner[faceIndex],
    frontAt: (faceIndex) => faceFront[faceIndex],
    fronts: [...new Set(faceFront)],   // one for every block
    // a stone turns to light by k (0..1): the pointer is over it. null puts the light out
    light: (stone, k) => pen.light(stone ? stone.id : -1, stone ? k * stone.light : 0),
  };
};
