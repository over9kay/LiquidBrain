/* ------------------------------------------------------------------
   STONES — the avenue of standing stones.

   Every entry in projects.js is a stone at the front of the avenue.
   Behind them the rows run on to the mountain as old, empty stones,
   fewer and further apart the further you go: some stand, some lean,
   some are broken, sunk or fallen.

   All of them are one shape with one material, and their outlines,
   carvings and shadows are one set of strokes each, so the whole
   avenue costs a handful of draw calls however long it is.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const EMPTY_KINDS = ["standing", "leaning", "broken", "standing", "slab", "standing", "fallen", "leaning", "standing", "broken", "standing", "standing",
  "slab", "leaning", "standing", "fallen", "standing", "broken", "leaning", "standing", "slab", "standing", "broken", "standing"];   // the empty stones, front to back
const FAR_ROWS = 15;      // rows behind the last project row; their gaps grow so the last one stands near the mountain
const PAIR_ROWS = 6;      // of those, the first few still hold a stone on both sides; further on only one
const YEAR = 365.25 * 24 * 3600 * 1000;
/* the gold stones' light at night (by day they keep their quiet look) */
const GOLD_FACES = { front: "#dcae86", side: "#b3979a", shade: "#5c5376" };   // their faces by night, warmed by their own light: the faces toward you and away, the top and the lit side, the shade side
const GOLD_LINE_NIGHT = "#ffe19c";   // their outline by night: a paler, brighter gold than by day, so it stands on the warm faces
const POOL_NIGHT = 1.5;       // how much wider the patch of light on the ground lies at night
const POOL_NIGHT_GLOW = 0.62; // how solid it is then (by day about 0.27)
const POOL_CORE = "#ffe7ab";  // the paler light close around the stone's foot at night…
const POOL_CORE_SIZE = 0.56;  // …how far it reaches, as a share of the whole patch…
const POOL_CORE_GLOW = 0.8;   // …and how solid it is, as a share of the patch's own
const RAYS_NIGHT = 1.15;      // how much longer the rays around the top are at night; a second ring of rays grows out between them then
const CROWN_HIGH = [0.36, 0.5];  // close to the lens a gold stone stands tall, and its rays would lie across the planet and the menu: they fade as their tips climb the screen (0 = the middle, 1 = the top edge)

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

export const makeStones = (kit, projects) => {
  const { scene, camera, pen, token, tint, flat, inkLine, hash, hull, SUN, SHADOW_PEN, SHADE_INK, OUTLINE, FINE, GOLD, WORLD, AVENUE, SPACING, FIRST_Z, STONE_W, reduceMotion, placed } = kit;

  /* ---------- where they stand ---------- */
  // projects first: by their `stone` number if they have one, the rest in order (1 = front right, 2 = front left, 3 = the next one back on the right…)
  const MAX_SLOTS = 2 * Math.floor((WORLD - 300) / SPACING);
  const slots = [];
  for (const p of projects.filter(p => p.stone)) if (p.stone >= 1 && p.stone <= MAX_SLOTS && !slots[p.stone - 1]) slots[p.stone - 1] = p;
  for (const p of projects.filter(p => !slots.includes(p))) { let i = 0; while (slots[i]) i++; if (i < MAX_SLOTS) slots[i] = p; }
  // the rows that hold projects (and one more) keep the old even spacing; behind them the gaps grow, row by row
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
  const places = [];   // { i: slot, k: row, side, project }
  rowZ.forEach((z, k) => {
    const far = k - nearRows;   // < 0 for the near rows
    for (const side of [1, -1]) {
      const i = k * 2 + (side > 0 ? 0 : 1), project = slots[i] || null;
      if (!project && far >= PAIR_ROWS && (far % 2 === 0) !== (side > 0)) continue;   // far away: one stone per row, on alternating sides
      places.push({ i, k, side, project });
    }
  });

  /* ---------- colours: every face brings its own, by day and by night ---------- */
  const tone = (name) => {
    const day = new THREE.Color(token(name, "light")), night = new THREE.Color(token(name, "dark"));
    return { day, night, swap: Math.abs(day.getHSL({}).l - night.getHSL({}).l) > 0.45 ? 1 : 0 };
  };
  const LAV = tone("lav"), LT = tone("lav-lt"), PEACH = tone("peach");
  // a gold stone is a lamp at night: the same faces by day, warm ones by night (whichever row it stands in)
  const warm = (t, toYou) => ({ day: t.day, night: new THREE.Color(t === LAV ? GOLD_FACES.shade : toYou ? GOLD_FACES.front : GOLD_FACES.side), swap: 0 });
  const L = pen.shared.uPenL.value;

  /* ---------- one stone ----------
     A stone is a block with four corners on the ground and four on top. The top is narrower (taper), may be
     pushed sideways (lean) and each upright edge may be cut short (cut: 1 = full height), which gives slanted and broken tops. */
  const pos = [], nor = [], org = [], day = [], night = [], info = [], owner = [], faceFront = [];
  const inkSegs = [], inkFronts = [], fineSegs = [], fineFronts = [], dotSegs = [], dotFronts = [];
  const shPos = [], shOrg = [], shCast = [];
  const bodies = [];
  const v = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // at: how layout.js moved, turned or resized this one (kit.placed), if it did
  const body = (f, side, cz, out, stone, gold, at = null) => {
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
    const tri = (a, b, d, n, col, toYou = false) => {
      if (gold) col = warm(col, toYou);
      for (const p of [a, b, d]) { pos.push(...p); nor.push(...n); org.push(...o); day.push(col.day.r, col.day.g, col.day.b); night.push(col.night.r, col.night.g, col.night.b); info.push(front, id, col.swap); }
      owner.push(stone); faceFront.push(front);
    };
    // sides: front, right, back, left. A face turned from the light is the darker tone (the pen hatches it); the others keep the colours of their row
    const lit = side > 0 ? [PEACH, LAV, PEACH, LT] : [LT, LAV, LT, LAV];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, n = unit(cross(sub(base[j], base[i]), sub(top[i], base[i])));
      const col = dot(n, [L.x, L.y, L.z]) < 0 ? LAV : lit[i];
      tri(base[i], base[j], top[j], n, col, i % 2 === 0); tri(base[i], top[j], top[i], n, col, i % 2 === 0);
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
    const own = gold && (stone.gold ||= { segs: [], fronts: [] }), segs = own ? own.segs : inkSegs, fr = own ? own.fronts : inkFronts;
    const edge = (a, b) => { segs.push(...a, ...b); fr.push(front); };
    edge(base[3], base[0]); edge(base[0], base[1]); edge(base[1], base[2]);
    for (let i = 0; i < 4; i++) edge(base[i], top[i]);
    edge(top[3], top[0]); edge(top[0], top[1]); edge(top[1], top[2]); edge(top[2], top[3]);
    if (ridge) edge(top[ridge[0]], top[ridge[1]]);
    // its shadow, falling to the right: the foot and the top laid on the ground. Each point remembers how far the sun
    // carried it, so the shadow can draw in under the stone when that sinks away
    const cast = hull([...base.map(p => [p[0], p[2], 0, 0]), ...top.map(p => [p[0] + p[1] * SUN[0], p[2] + p[1] * SUN[1], p[1] * SUN[0], p[1] * SUN[1]])]);
    for (let i = 1; i + 1 < cast.length; i++) for (const p of [cast[0], cast[i], cast[i + 1]]) { shPos.push(p[0], 0.02, p[1]); shOrg.push(...o); shCast.push(p[2], 0, p[3], front); }
    // a few dots of stipple where the shadow leaves the foot of the stone
    const bx = base.map(p => p[0]), bz = base.map(p => p[2]), x0 = Math.min(...bx), x1 = Math.max(...bx), z0 = Math.min(...bz), z1 = Math.max(...bz), h = Math.max(...top.map(p => p[1]));
    for (let d = 0; d < 7; d++) {
      const t = 0.04 + hash(id, d, 11) * 0.22, dx = x0 + hash(id, d, 12) * (x1 - x0) + t * h * SUN[0], dz = z0 + hash(id, d, 13) * (z1 - z0) + t * h * SUN[1];
      if (dx > x1 + 0.1 || dz > z1 + 0.1) { dotSegs.push(dx, 0.02, dz, dx + 0.07, 0.02, dz); dotFronts.push(front); }
    }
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
    };
  };

  /* ---------- the kinds of stone ---------- */
  const stoneHeight = (project) => {
    // a project's stone grows with its age (from `started`) and its `size`
    const started = Date.parse(project.started || "");
    const age = Number.isFinite(started) ? Math.max(0, (Date.now() - started) / YEAR) : 0;
    const size = THREE.MathUtils.clamp(project.size || 1, 1, 5);
    return 7 + 2 * Math.min(age, 8) + 1.3 * (size - 1);
  };
  const form = (kind, i, project) => {
    const r = (n) => hash(i, n, 71), toward = r(9) < 0.5 ? -1 : 1;
    // a top that tilts with the lean: the side it leans to sits lower
    const tilted = (f, ang, dir) => { const drop = f.w * f.taper * Math.tan(ang) / (2 * f.h); f.lean = [dir * f.h * Math.tan(ang), (r(8) - 0.5) * 0.08 * f.h]; f.cut = [1 - drop * (1 - dir), 1 - drop * (1 + dir), 1 - drop * (1 + dir), 1 - drop * (1 - dir)]; return f; };
    if (kind === "project") return { w: STONE_W, d: STONE_W, h: stoneHeight(project), taper: 0.93, yaw: 0, lean: [0, 0], cut: [1, 1, 1, 1] };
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
  const stones = [], obstacles = [], editables = [];   // editables: what the local map editor can take hold of
  let empties = 0;
  for (const { i, k, side, project } of places) {
    const kind = project ? "project" : EMPTY_KINDS[empties++ % EMPTY_KINDS.length], active = !!(project && project.url);
    const r = (n) => hash(i, n, 73);
    const z = rowZ[k] + (side < 0 ? -6 : 0) + (project ? 0 : (r(1) - 0.5) * 8), out = project ? 0 : r(2) * 3;
    const stone = { project, side, kind, active };
    // its name in layout.js: a project's stone goes by the project, an old stone by its number from the front
    const name = project ? `project:${project.title}` : `old:${empties}`, at = placed(name);
    const b = body(form(kind, i, project), side, z, out, stone, active, at);
    editables.push({ id: name, label: project ? `Stone: ${project.title}` : `Old stone ${empties} (${kind})`, group: "Stones", x: b.at[0], z: b.at[1], rot: b.form.yaw, size: [b.form.w, b.form.h, b.form.d], can: "move turn size" });
    const tx = b.top.reduce((a, p) => a + p[0], 0) / 4, tz = b.top.reduce((a, p) => a + p[2], 0) / 4;
    Object.assign(stone, { id: b.id, h: b.h, front: b.front, box: b.box, top: new THREE.Vector3(tx, b.h, tz), center: new THREE.Vector3(tx, b.h / 2, tz), body: b });
    stones.push(stone);
    obstacles.push(stone);
    // carving: the two notches every upright stone has, a sign of its own on each project stone and on some of the old ones, a crack here and there
    const pen2 = carve(b), upright = kind === "project" || kind === "standing" || kind === "leaning";
    if (upright) pen2.line([[0.2, 0.82], [0.2, 0.7]]), pen2.line([[0.2, 0.5], [0.2, 0.45]]);
    if (kind === "project") pen2.sign(i, 0.58, 0.64, 0.62);
    else if (upright && r(3) < 0.55) pen2.sign(Math.floor(r(4) * 97), 0.56, 0.6, 0.42);
    if (!project && kind !== "fallen" && r(5) < 0.5) { const u = 0.55 + r(6) * 0.3; pen2.line([[u, 1], [u - 0.06, 0.86], [u + 0.03, 0.74], [u - 0.03, 0.63]]); }
    if (kind === "fallen") pen2.line([[0.3 + r(6) * 0.4, 1], [0.34 + r(6) * 0.4, 0.45]]);
    if (kind === "broken") {
      // the piece that broke off lies beside it, outward and a little toward you
      const piece = body(form("piece", i, null), side, z + 1.6 + r(7) * 1.6, out + (b.box.maxX - b.box.minX) + 0.9 + r(8) * 1.2, stone, false, { ...at, rot: 0, sx: 1, sy: 1, sz: 1 });
      obstacles.push({ box: piece.box });
    }
  }

  /* ---------- hand it all to the pen ---------- */
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("penOrigin", new THREE.Float32BufferAttribute(org, 3));
  geo.setAttribute("penDay", new THREE.Float32BufferAttribute(day, 3));
  geo.setAttribute("penNight", new THREE.Float32BufferAttribute(night, 3));
  geo.setAttribute("penInfo", new THREE.Float32BufferAttribute(info, 3));
  const mesh = new THREE.Mesh(geo, pen.hatch(new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), { own: true }));
  mesh.frustumCulled = false;   // the avenue is always in view somewhere
  scene.add(mesh);

  const shGeo = new THREE.BufferGeometry();
  shGeo.setAttribute("position", new THREE.Float32BufferAttribute(shPos, 3));
  shGeo.setAttribute("normal", new THREE.Float32BufferAttribute(shPos.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3));
  shGeo.setAttribute("penOrigin", new THREE.Float32BufferAttribute(shOrg, 3));
  shGeo.setAttribute("penCast", new THREE.Float32BufferAttribute(shCast, 4));
  const shadows = new THREE.Mesh(shGeo, pen.hatch(flat("ochre-dk", { side: THREE.DoubleSide, forceSinglePass: true, transparent: true, opacity: 0.75, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }), { ...SHADOW_PEN, cast: true }));
  shadows.frustumCulled = false;
  shadows.renderOrder = -0.8;   // under every line
  scene.add(shadows);

  scene.add(pen.strokes(inkSegs, inkLine("ink", 1.9, { ...OUTLINE, whole: true }), { fronts: inkFronts }));
  scene.add(pen.strokes(fineSegs, inkLine("ink", 1.2, { ...FINE, whole: true }), { fronts: fineFronts }));
  scene.add(pen.strokes(dotSegs, inkLine(SHADE_INK, 1.7, { over: 0.02, wob: 0, opacity: 0.8, whole: true }), { fronts: dotFronts }));

  /* ---------- the light of the gold stones: drawn, not blurred ----------
     a pale patch on the ground with a rim of short dashes, and a crown of short rays around the top */
  const POOL = "light-dark(#f2cf7a,#ffd27a)";   // the patch of light: by night a brighter gold than the outline's, so it reads as light on dark ground
  const nightK = () => pen.shared.uPenNight.value;
  const mix = THREE.MathUtils.lerp;
  // the second ring of rays, grown out by k (0: drawn in to nothing .. 1: full length)
  const growRing = (r, k) => {
    if (k === r.shown) return;
    r.shown = k;
    r.geo.setDrawRange(0, k > 0 ? Infinity : r.main);   // by day only the first ring is drawn at all
    for (let i = r.from, j = 0; i < r.at.count; i++, j += 3) {
      const back = r.along[i] * Math.abs(r.len[i]) * (1 - k);
      r.at.setXYZ(i, r.full[j] - r.dir[i * 3] * back, r.full[j + 1] - r.dir[i * 3 + 1] * back, r.full[j + 2] - r.dir[i * 3 + 2] * back);
    }
    r.at.needsUpdate = true;
  };
  // how much of the paler light at the foot shows (0..1)
  const showCore = (c, k) => {
    if (k === c.shown) return;
    c.shown = k;
    for (let i = c.from; i < c.tone.count; i++) c.tone.setW(i, k);
    c.tone.needsUpdate = true;
  };
  for (const s of stones.filter(s => s.active)) {
    // each gold stone has its own outline and its own light, so one can flare up while the others go on breathing
    s.lineMat = inkLine(`light-dark(${GOLD},${GOLD_LINE_NIGHT})`, 2.3, { over: 0.05, wob: 0.8, whole: true });
    scene.add(pen.strokes(s.gold.segs, s.lineMat, { fronts: s.gold.fronts }));
    s.rayMat = inkLine(GOLD, 1.7, { over: 0, wob: 0.4 });     // the dashes round the light on the ground
    s.crownMat = inkLine(GOLD, 1.7, { over: 0, wob: 0.4 });   // the rays over the stone: they have an ink of their own, to step back when you stand at the stone
    s.poolMat = tint(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false }), POOL);
    const b = s.body, w = b.box.maxX - b.box.minX, cx = (b.box.minX + b.box.maxX) / 2, cz = (b.box.minZ + b.box.maxZ) / 2;
    const rays = [];
    for (let j = 0; j < 9; j++) {
      const a = 0.1 + (j / 8) * (Math.PI - 0.2), r0 = w * 0.5 + 0.7, r1 = r0 + (j % 2 ? 0.55 : 1.05);
      rays.push(Math.cos(a) * r0 * 1.3, Math.sin(a) * r0 * 0.85, 0, Math.cos(a) * r1 * 1.3, Math.sin(a) * r1 * 0.85, 0);
    }
    // by night a second, wider ring of rays stands between the first
    for (let j = 0; j < 8; j++) {
      const a = 0.1 + ((j + 0.5) / 8) * (Math.PI - 0.2), r0 = w * 0.5 + 1.95, r1 = r0 + (j % 2 ? 0.8 : 0.45);
      rays.push(Math.cos(a) * r0 * 1.3, Math.sin(a) * r0 * 0.85, 0, Math.cos(a) * r1 * 1.3, Math.sin(a) * r1 * 0.85, 0);
    }
    s.rays = pen.strokes(rays, s.crownMat);
    s.reach = (w * 0.5 + 2.75) * 0.85;   // how far above the stone's top the rays end
    s.rays.position.set(s.top.x, s.h + 0.1, b.box.maxZ + 0.05);
    // that ring is part of the same set of strokes, so it costs nothing more to draw: by day it is left out, and at dusk each
    // of its rays grows out from its inner end. The pen's points know where they lie along their stroke
    const ra = s.rays.geometry.attributes;
    let from = ra.aT.count;
    for (let i = 0, strokes = 0; i < from; i += 2) if (ra.aT.getX(i) === 0 && ++strokes > 9) from = i;
    const main = s.rays.geometry.index.array.findIndex(v => v >= from);   // where the second ring begins in the list of what is drawn
    s.ring = { geo: s.rays.geometry, main: main < 0 ? Infinity : main, at: ra.position, from, full: ra.position.array.slice(from * 3), dir: ra.aDir.array, along: ra.aT.array, len: ra.aLen.array, shown: -1 };
    growRing(s.ring, 0);
    const rx = w * 1.85, rz = w * 1.2, rim = [], dashes = [], N = 26;
    for (let j = 0; j < N; j++) {
      const a = (j / N) * Math.PI * 2, k = 1 + (hash(s.id, j, 31) - 0.5) * 0.1;
      rim.push(new THREE.Vector2(Math.cos(a) * rx * k, Math.sin(a) * rz * k));
      const d0 = 1.1 + hash(s.id, j, 32) * 0.05, d1 = d0 + 0.1 + hash(s.id, j, 33) * 0.12, am = a + Math.PI / N;
      dashes.push(Math.cos(am) * rx * d0, 0, -Math.sin(am) * rz * d0, Math.cos(am) * rx * d1, 0, -Math.sin(am) * rz * d1);
    }
    const patch = new THREE.ShapeGeometry(new THREE.Shape(new THREE.CatmullRomCurve3(rim.map(p => new THREE.Vector3(p.x, p.y, 0)), true).getPoints(104).map(p => new THREE.Vector2(p.x, p.y))));
    // by night the light is strongest at the foot of the stone: a second, paler patch inside the first. It is the same shape again,
    // smaller, drawn in toward the stone and turned half round so its edge doesn't echo the other's. Both are one shape to draw
    // (the paler one after the wider): each point carries its tone, and how much of it shows (none of the paler one by day)
    const pp = patch.attributes.position, np = pp.count, ix = Array.from(patch.index.array), at = [], tone = [];
    const paler = new THREE.Color(POOL_CORE), gold = new THREE.Color(token(POOL, "dark"));
    for (let i = 0; i < np; i++) { at.push(pp.getX(i), pp.getY(i), 0); tone.push(1, 1, 1, 1); }
    for (let i = 0; i < np; i++) { at.push(s.side * 0.25 - pp.getX(i) * POOL_CORE_SIZE, 0.2 - pp.getY(i) * POOL_CORE_SIZE, 0); tone.push(paler.r / gold.r, paler.g / gold.g, paler.b / gold.b, 0); }
    const poolGeo = new THREE.BufferGeometry();
    poolGeo.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    poolGeo.setAttribute("color", new THREE.Float32BufferAttribute(tone, 4));
    poolGeo.setIndex([...ix, ...ix.map(i => i + np)]);
    s.core = { tone: poolGeo.attributes.color, from: np, shown: 0 };
    const pool = new THREE.Mesh(poolGeo, s.poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.renderOrder = -0.75;   // on the ground, under every line but over the shadows: by night the light fills the stone's own shadow
    s.pool = new THREE.Group();
    s.pool.add(pool, pen.strokes(dashes, s.rayMat));
    s.pool.position.set(cx - s.side * 0.5, 0.015, cz + 0.4);
    scene.add(s.rays, s.pool);
  }

  let lit = null;
  const TIP = new THREE.Vector3();
  return {
    stones, obstacles, mesh, editables,
    endZ: rowZ[rowZ.length - 1],
    // which stone a hit on the shape belongs to, and the front of the very block that was hit (a stone, or the piece broken off it)
    at: (faceIndex) => owner[faceIndex],
    frontAt: (faceIndex) => faceFront[faceIndex],
    fronts: [...new Set(faceFront)],   // one for every block
    // every frame: the gold stones breathe; `cut` is where the lens begins to look past things;
    // `quiet` is a stone with a word floating over it, which puts its rays away so the word can be read
    frame: (pulse, cut, quiet = null) => {
      const n = nightK();
      for (const s of stones) if (s.rays && s !== lit) {
        // by night the outline burns steadily and the light on the ground is wider and stronger; the breathing is gentler in it
        s.lineMat.opacity = mix(0.7 + 0.3 * pulse, 1, n);
        s.rayMat.opacity = mix(0.5 + 0.4 * pulse, 0.7 + 0.3 * pulse, n);
        // close to the lens a stone stands tall in the picture, and its rays would lie across the planet and the menu: there they fade
        const tip = TIP.set(s.top.x, s.h + 0.1 + s.reach * mix(1, RAYS_NIGHT, n), s.front).project(camera).y;
        s.crownMat.opacity = s.rayMat.opacity * (1 - THREE.MathUtils.smoothstep(tip, CROWN_HIGH[0], CROWN_HIGH[1]));
        growRing(s.ring, THREE.MathUtils.smoothstep(n, 0.3, 0.8));   // the second ring grows out as the plain darkens
        showCore(s.core, n * POOL_CORE_GLOW);
        s.poolMat.opacity = mix(0.2 + 0.14 * pulse, POOL_NIGHT_GLOW + 0.1 * pulse, n);
        // a stone that sinks away (see pen.js, PEN_SINK) takes its light down with it
        let up = THREE.MathUtils.clamp((cut - s.front) / 2.5, 0, 1);
        up = up * up * (3 - 2 * up);
        s.pool.visible = up > 0.001;
        s.rays.visible = s.pool.visible && s !== quiet;
        s.rays.position.y = (s.h + 0.1) * up;
        s.rays.scale.setScalar(up * (reduceMotion ? 1 : 1 + 0.05 * pulse) * mix(1, RAYS_NIGHT, n));
        s.pool.scale.setScalar(up * mix(1, POOL_NIGHT, n));
      }
    },
    // saying yes to a stone: it turns to light (e: 0..1), its rays and its patch of light grow
    glow: (s, e) => {
      lit = s;
      pen.light(s.id, e);
      s.rays.visible = true;
      const n = nightK();
      s.lineMat.opacity = s.rayMat.opacity = s.crownMat.opacity = 1;
      s.poolMat.opacity = Math.min(1, mix(0.34, POOL_NIGHT_GLOW + 0.1, n) + 0.5 * e);
      s.rays.scale.setScalar((1 + 1.6 * e) * mix(1, RAYS_NIGHT, n));
      s.pool.scale.setScalar((1 + 2 * e) * mix(1, POOL_NIGHT, n));
    },
    // and back, when you return with the browser's back button
    unglow: () => {
      if (!lit) return;
      pen.light(-1, 0);
      lit.rays.scale.setScalar(1); lit.pool.scale.setScalar(1);
      lit = null;
    },
  };
};
