/* ------------------------------------------------------------------
   MOUNTAIN — the wall at the north end, its gate and its torch.

   Far beyond the last stones stands a mountain: a long band of cliffs
   across the whole north, in the middle a tower of rock with a stepped
   massif behind it, and behind that the peak itself: three flat layers,
   one behind the other. From the start it is a pale shape with a dark
   cleft at the end of the avenue; follow the stones north and it grows
   and gains colour until the wall fills the whole view.

   At the foot of the cleft, between two carved posts and above three
   worn steps, a blue torch burns. Its light is drawn: a pale patch on
   the rock and on the ground, a rim of dashes, a few short rays. By
   night it shows from far away as a small blue spark. Close up, words
   in strange letters drift out of the flame.

   In the recess beside the steps there is a door with no handle: a
   piece of the wall itself, which nobody can see while it is shut.
   It opens for the wanderer's copy when he arrives (world/copy.js), and
   then stands open on the dark behind it.

   Further west along the wall, out of sight from the torch, a slab is
   set into the rock in a plain frame: a door with no handle, shut, with
   a sill before it and an empty niche for a lamp beside it. Nothing on
   this side opens it. It is the Lamp Well's way out: a slab in the
   floor at the head of the long stair behind it opens it, for good
   (world/longstair.js), and from then on it stands open on the dark
   and is a way in.

   Once the Great Lamp burns in the Lamp Well (world/lampwell.js), a
   warm light burns on the peak, by day and by night: a small warm star
   over the blue one of the torch, seen from the start of the avenue.

   All the rock is one shape in three flat tones (lit, shade, and the
   dark of the cleft) and the lines are four sets of pen strokes that
   come in one after the other as you get closer.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const WALL_BACK = 6;            // the wall stands this far north of the last step you can take
const WALL_HALF = 8000;         // how far the cliffs run to either side: they must still be there when you look north from the far corners of the plain
const CLIFF = 46;               // height of the long band of cliffs, give or take
const SLOPE = 0.2;              // how much the side of a block leans (0 = upright)
/* the massif in the middle: two rows of blocks [from x, to x, height], west to east. The gate is cut into the tall block of the tower */
const TOWER = [[-206, -152, 76], [-152, -120, 116], [-120, -56, 98], [-56, 66, 156], [66, 102, 132], [102, 170, 94], [170, 214, 70]];   // in the wall itself
const MASSIF = [[-664, -584, 56], [-584, -544, 98], [-544, -468, 72], [-468, -432, 130], [-432, -338, 152], [-338, -296, 196], [-296, -150, 216], [-150, -70, 176], [-70, 84, 188],
  [84, 122, 204], [122, 212, 162], [212, 238, 118], [238, 332, 138], [332, 424, 82], [424, 458, 108], [458, 540, 52]];                 // behind it: its bulk lies to the west of the gate
/* and behind that the peak: its skyline point by point [x, height], from its west foot to its east foot */
const PEAK = [[-730, 0], [-650, 66], [-606, 92], [-560, 100], [-516, 152], [-468, 178], [-436, 236], [-412, 244], [-388, 226], [-334, 292], [-290, 326], [-252, 352], [-226, 342],
  [-192, 300], [-160, 264], [-112, 252], [-58, 230], [-18, 240], [12, 244], [52, 206], [92, 180], [150, 170], [204, 130], [262, 110], [330, 58], [404, 0]];
const BEHIND = [0, 46, 130];    // how far behind the wall each of the three rows stands
const GATE = { half: 2.2, tall: 118, alcove: 13, alcoveTall: 124 };   // the dark cleft (half its width at the foot, its height) and the shaded recess around it
const DOOR = { x: -10.75, wide: 2.5, tall: 4.6, thick: 0.45, swing: 1.35, time: 6, ajar: 0.45 };   // the hidden door: its middle (west of the steps), its size, how far it swings out (radians), the seconds that takes, and how far open the map editor shows it (0..1)
const SLAB = { x: -34, wide: 3.2, tall: 5.2, frame: 0.55, sill: [0.28, 0.9], niche: { aside: 3.3, y: 2.5, wide: 1, tall: 1.5 }, clear: 1.6, leaf: 0.3 };   // the shut slab west of the torch: its middle, its size, the width of the frame round it, its sill (height, how far out it reaches); the lamp niche beside it (how far east of the slab's middle, how high its floor, its size); how much room the wall's small marks leave round all of it; and how wide the edge of the slab shows in the opening once it has swung in
const TORCH_Y = 7.3;            // height of the torch's bowl; the flame stands on it
const POSTS = { apart: 4.12, half: 0.41, depth: 0.76, base: 0.72, cap: 0.35, ledge: 0.19, above: 1.85 };   // in the new avenue: distance either side of the torch, shaft half-width and depth, foot and cap heights, overhang, height above the bowl
const STEPS = [[8.2, 3.6, 0.5], [6.6, 2.4, 1], [5, 1.2, 1.5]];   // the three worn steps up to the threshold, lowest first: half the width of each, how far out from the wall it reaches, how high its tread is
const STEP_UP = 0.5;            // whoever walks up or down them rises or sinks over this much of the way before each edge, so the body is lifted onto the next tread with the stride, not in one jump
/* the colours of the rock by day and by night: the lit tone, the shade tone, the dark of the cleft,
   the haze the mountain pales into with distance, and the torch's light where it falls on rock and ground */
const ROCK = { lit: "light-dark(#b3c7d8,#3a4672)", shade: "light-dark(#8fa7c2,#2c365e)", dark: "light-dark(#46527c,#151a36)", haze: "light-dark(#eef1ee,#6f6594)", light: "light-dark(#e4edff,#8fb0ff)" };
const AIR = { near: 260, far: 1900, most: 0.3, back: 0.5 };   // from `far` away the mountain has paled by `most` (0–1); nearer than `near` not at all; the rows behind pale more (back)
const TORCH_REACH = 30;      // from how far the torch lights whoever walks up to it
const TORCH_BY_DAY = 0.35;   // how much of that light is left by day (1 = as at night)
const LIGHT = { wall: 12.5, ground: [12.5, 5.2], day: 0.32, night: 0.74, breath: 0.045, seen: 900 };   // the torch's light: its reach on the rock and on the ground, its strength by day and by night, how much it breathes, from how far it is drawn
const SPARK = { day: 2.4, night: 5.5 };   // from far away the flame is drawn as a spark at least this big (CSS pixels from its middle to a tip)
// the warm light on the peak once the Great Lamp burns: its colour by day and by night, how big it is drawn by day and by
// night (CSS pixels from its middle to a tip, like the torch's spark), how strongly it shows by day and by night, and how
// far over the summit it stands
const PEAK_LIGHT = { color: "light-dark(#d18a1c,#ffc24d)", day: 3.8, night: 6, shows: [0.9, 1], over: 3 };
const BEDS = [6.5, 15, 25.5, 38];   // heights of the lines between the beds of rock, low on the wall where you see them from close by
const NEAR_HALF = 2160;         // the small things of the face are only made this far to either side of the gate: a little further than you can walk and see
const HEAR = 120;               // the whispers begin this close to the wall
const HEAR_FULL = 45;           // and from this close they, and the flame's hush, are as loud as they get (sounds.js)
const LEAN = { far: 40, full: 10, most: 0.38, reach: 0.3, side: 0.5, ease: 2.5 };   // the flame leans toward a cold lantern carried by day: from this far away it begins, from this near it leans all it can; how far it leans then (radians), how much taller it reaches; which way it leans when the lantern is straight before it (to the right, where the lantern is carried); and how quickly it follows (per second)
const LINES = { contour: [1500, 300], structure: [1500, 500], built: [900, 300], fine: [300, 110] };   // each set of lines comes in between these two distances (the contour is always there, and only gains weight)

const smooth = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

export const makeMountain = (kit) => {
  const { scene, camera, stage, pen, token, tint, inkLine, lines, hash, circleSegs, boxEdges, reduceMotion, WORLD, progress, placed, editable, editing, sounds } = kit;
  const v3 = new THREE.Vector3();
  const WALL_Z = -WORLD - WALL_BACK;
  const FLAME = { x: 0, y: TORCH_Y + 1.2, z: WALL_Z + 0.75 };   // the middle of the flame: the light is drawn around it
  const slabX = SLAB.x + placed("lamp-slab").dx;   // layout.js may have slid it along the wall (east or west only: it is part of the wall)
  // does a stretch of the wall (from x0 to x1) come too near the slab and its niche? The wall's small marks keep off them
  const bySlab = (x0, x1 = x0) => Math.max(x0, x1) > slabX - SLAB.wide / 2 - SLAB.frame - SLAB.clear && Math.min(x0, x1) < slabX + SLAB.niche.aside + SLAB.niche.wide / 2 + SLAB.clear;

  /* ---------- the rock: every flat shape goes into one mesh, each corner with its tone ---------- */
  const LIT = 0, SHADE = 1, DARK = 2, GROUND = 3;
  const pos = [], info = [], out = [];
  // glow: how much of the torch's light falls here; back: 0–2, the row it belongs to;
  // grow: the point the shape breathes away from (the rim of the light), or a rule that gives that point for each corner
  const corner = (x, y, z, tone, glow, back, grow) => {
    pos.push(x, y, z); info.push(tone, glow, back);
    if (typeof grow === "function") grow = grow(x, y);
    if (grow) out.push(x - grow[0], y - grow[1], z - grow[2]); else out.push(0, 0, 0);
  };
  // a flat shape standing in the wall at depth z, given as its outline [x, y]
  const shape = (pts, z, tone, { glow = 0, back = 0, grow = null } = {}) => {
    for (const f of THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), [])) for (const i of f) corner(pts[i][0], pts[i][1], z, tone, glow, back, grow);
  };
  // four corners anywhere in space
  const quad = (a, b, c, d, tone, glow = 0) => { for (const p of [a, b, c, a, c, d]) corner(p[0], p[1], p[2], tone, glow, 0, null); };

  const contour = [], structure = [], built = [];   // the lines that never change, by weight
  const OVER = 0.06;   // lines lie this far before the face they are drawn on
  const path = (set, pts, z) => { for (let i = 0; i + 1 < pts.length; i++) set.push(pts[i][0], pts[i][1], z + OVER, pts[i + 1][0], pts[i + 1][1], z + OVER); };

  /* ---------- rows of blocks ---------- */
  // the long band of cliffs to either side of the tower: blocks of uneven width and height, lower toward the far ends
  const cliffs = (from, to, seed) => {
    const row = [];
    let x = from, i = 0;
    while (x < to - 40) {
      const r = (c) => hash(seed, i, c);
      let w = 56 + r(0) * r(1) * 230, k = 0.78 + r(2) * 0.42;
      if (r(3) < 0.12) { w = 30 + r(4) * 22; k = 1.3 + r(5) * 0.2; }        // now and then a pinnacle…
      else if (r(3) < 0.2) { w = 34 + r(4) * 30; k = 0.55; }                // …or a notch
      const x1 = x + w > to - 40 ? to : x + w, mid = (x + x1) / 2, a = Math.abs(mid);
      const lie = a < 2300 ? 1 + 0.2 * Math.sin(mid / 310 + 1.3) + 0.13 * Math.sin(mid / 127 + 4) : 1 - 0.62 * smooth((a - 2300) / (WALL_HALF - 2300));
      row.push([x, x1, Math.round(CLIFF * lie * k)]);
      x = x1; i++;
    }
    return row;
  };
  // the rock lies in beds: the height of the line between two of them at x. It rises and falls a little along the wall
  const bed = (c, x) => BEDS[c] + 1.1 * Math.sin(x * 0.027 + c * 2.1) + 0.6 * Math.sin(x * 0.071 + c);
  // one row of blocks: its skyline, shade down the east side of every block that stands above its neighbour,
  // a line of shade under its cap, and the long lines between the blocks
  const row = (blocks, z, back, seed, ledges) => {
    const sky = [];
    // no top is a ruled line: each block's east corner sits a little higher or lower than its west one,
    // and many tops are two slabs with a small step between them (kind 1: the east one lies lower; -1: the west one)
    const tops = blocks.map(([x0, x1, h], i) => {
      const r = (c) => hash(seed, i, c), hr = h * (1 + (r(6) - 0.5) * 0.026);
      const kind = (ledges && x0 < 0 && x1 > 0) || x1 - x0 < 44 ? 0 : r(9) < 0.32 ? 1 : r(9) < 0.58 ? -1 : 0;   // the gate's own block stays whole
      const s = kind ? Math.min(13, Math.max(2.5, h * (0.035 + r(11) * 0.035))) : 0;
      return { h, hr, kind, s, at: 0.28 + r(12) * 0.44, w: h - (kind < 0 ? s : 0), e: hr - (kind > 0 ? s : 0) };
    });
    // how far the side between two blocks leans over: no two sides alike, some nearly upright
    const run = (a, b, i) => Math.min(Math.abs(a - b) * SLOPE * (0.3 + hash(seed, i, 8) * 1.4), 14);
    blocks.forEach(([x0, x1], i) => {
      const prev = blocks[i - 1], next = blocks[i + 1], r = (c) => hash(seed, i, c), T = tops[i], h = T.w, hr = T.e;
      const hp = prev ? tops[i - 1].e : 0, hn = next ? tops[i + 1].w : 0, rl = run(hp, h, i), rr = run(hr, hn, i + 1);
      const left = x0 + (prev ? rl / 2 : 0), right = x1 - (next ? rr / 2 : 0), foot = x1 + (next ? rr / 2 : rr);
      const top = [[left, h]], mid = left + (right - left) * T.at;
      if (T.kind) { const hm = T.h + (T.hr - T.h) * T.at - (T.kind < 0 ? T.s : 0); top.push([mid, hm], [mid + T.s * 0.25, hm - T.kind * T.s]); }
      top.push([right, hr]);
      const topAt = (x) => {
        let j = 0;
        while (j < top.length - 2 && x > top[j + 1][0]) j++;
        return top[j][1] + (top[j + 1][1] - top[j][1]) * Math.min(1, Math.max(0, (x - top[j][0]) / (top[j + 1][0] - top[j][0])));
      };
      if (!prev) sky.push([x0 - rl, 0]);
      sky.push(...top);
      if (!next) sky.push([foot, 0]);
      // the leaning side between two blocks belongs to the higher one
      shape([...(!prev ? [[x0 - rl, 0]] : hp < h ? [[x0 - rl / 2, 0], [x0 - rl / 2, hp]] : [[left, 0]]), ...top, ...(!next ? [[foot, 0]] : hn < hr ? [[foot, hn], [foot, 0]] : [[right, 0]])], z, LIT, { back });
      const t = Math.min(34, Math.max(5, (x1 - x0) * (0.1 + r(13) * 0.09))), cap = Math.min(12, Math.max(3, T.h * (0.05 + r(7) * 0.05))), thin = Math.min(1.7, Math.max(0.7, T.h * 0.012));
      let end = right - 1;
      if (hr > hn) {
        // its east side is turned from the light: a strip of shade whose inner edge wanders, as the rock does
        const in0 = right - t, in1 = Math.min(in0 + SLOPE * hr, foot - 2), at = (k, c) => Math.min(in0 + (in1 - in0) * k + (r(c) - 0.5) * t * 0.5, foot - 2);
        shape([[in0, topAt(in0)], ...top.filter((q) => q[0] > in0 && q[0] < right), [right, hr], [foot, hn], ...(hn > 0 ? [[foot, 0]] : []), [in1, 0], [at(0.62, 14), hr * 0.3], [at(0.3, 15), hr * 0.64]], z, SHADE, { back });
        end = in0 + (at(0.3, 15) - in0) * (cap / (hr * 0.36));
        if (next) path(structure, [[foot, hn], [foot + (r(1) - 0.5) * 2, hn * 0.5], [foot, 2 + r(2) * 5]], z);
      } else {
        // the west side of the higher block next to it runs on down as a crack, and stops short of the ground
        const y1 = hr * (0.3 + r(2) * 0.3);
        path(structure, [[right, hr], [right - SLOPE * hr * 0.3, hr * 0.7 + (r(1) - 0.5) * 3], [right - SLOPE * (hr - y1) * 0.8, y1]], z);
      }
      // the shadow under the cap rock: a thin band, the pen lifted once (at the step, where the top has one)
      const a = left + 1.5 + (h > hp ? 0 : 3), gap = T.kind ? mid - 2 : a + (end - a) * (0.25 + r(3) * 0.5), lift = T.kind ? 4 + T.s * 0.25 : 2 + r(4) * 7;
      for (const [u, v] of [[a, gap], [gap + lift, end]]) if (v - u > 6) shape([[u, topAt(u) - cap], [v, topAt(v) - cap], [v - 1.2, topAt(v) - cap - thin], [u + 2.5, topAt(u) - cap - thin]], z, SHADE, { back });
      // a few cracks run down from under the cap, none like the other
      for (let c = 0, n = Math.floor((x1 - x0) / 70 + r(5) * 1.3); c < n; c++) {
        const cx = a + (end - a) * (c + 0.15 + r(10 + c) * 0.7) / n, len = (T.h - cap) * (0.1 + r(20 + c) * r(25 + c) * 0.7), y = topAt(cx) - cap - thin;
        if (ledges && Math.abs(cx) < GATE.alcove + 4) continue;   // none across the gate
        path(structure, [[cx, y], [cx + (r(30 + c) - 0.5) * 2.4, y - len * 0.5], [cx + (r(40 + c) - 0.5) * 1.6, y - len]], z);
      }
      if (!ledges) return;
      // ledges: a broken line across part of the block, and the thin shadow it throws on the rock below
      for (let c = 0; c < 2; c++) {
        const y = c === 0 ? 4 + r(50) * 7 : 15 + r(51) * 16, u = a + (end - a) * r(52 + c) * 0.5, v = Math.min(end - 2, u + 10 + r(54 + c) * 36), d = 0.4 + r(56 + c) * 0.4;
        if (y > Math.min(h, hr) - cap - 6 || v - u < 10 || (u < GATE.alcove + 3 && v > -GATE.alcove - 3) || bySlab(u, v)) continue;
        const sag = (r(58 + c) - 0.5) * 1.2;
        shape([[u, y], [v, y + sag], [v - 1.5, y + sag - d], [u + 3, y - d * 0.8]], z, SHADE);
        path(structure, [[u - 1, y], [(u + v) / 2, y + sag * 0.5 + 0.15], [v + 0.5, y + sag]], z);
      }
    });
    path(contour, sky, z);
  };
  // a row that is a ridge of peaks, its skyline given point by point: from every summit a crooked ridge runs down toward you,
  // and the face east of it, down to the next saddle, lies in shade
  const ridge = (pts, z, back, seed) => {
    shape(pts, z, LIT, { back });
    path(contour, pts, z);
    for (let p = 1; p + 1 < pts.length; p++) {
      if (pts[p][1] <= pts[p - 1][1] || pts[p][1] < pts[p + 1][1]) continue;   // not a summit
      let e = p;
      while (e + 1 < pts.length && pts[e + 1][1] < pts[e][1]) e++;
      const [ax, ay] = pts[p], ex = pts[e][0], r = (c) => hash(seed, p, c), fx = ax + (ex - ax) * (0.3 + r(0) * 0.15);
      const down = [[ax + (fx - ax) * 0.25 + (r(1) - 0.2) * ay * 0.05, ay * 0.72], [ax + (fx - ax) * 0.5 - r(2) * ay * 0.04, ay * 0.46], [ax + (fx - ax) * 0.8 + r(3) * ay * 0.03, ay * 0.2], [fx, 0]];
      shape([...pts.slice(p, e + 1), ...(pts[e][1] > 0 ? [[ex, 0]] : []), ...down.slice().reverse()], z, SHADE, { back });
      path(structure, [pts[p], down[0], down[1], down[2]], z);
    }
  };
  const front = [...cliffs(-WALL_HALF, TOWER[0][0], 5), ...TOWER, ...cliffs(TOWER[TOWER.length - 1][1], WALL_HALF, 6)];
  row(front, WALL_Z, 0, 21, true);
  row(MASSIF, WALL_Z - BEHIND[1], 1, 22, false);
  ridge(PEAK, WALL_Z - BEHIND[2], 2, 23);
  // how much face the wall has at x, from the ground to under its cap: nothing may be drawn on it higher than this
  const face = (x) => {
    let a = 0, b = front.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (front[m][1] < x) a = m + 1; else b = m; }
    return front[a][2] * 0.84 - 4;
  };
  // along the part of the wall you can walk up to: small overhangs with a wedge of shadow under each, and a broken line where rock meets ground
  for (let i = -NEAR_HALF / 22; i < NEAR_HALF / 22; i++) {
    const r = (c) => hash(i, 31, c), x = (i + r(0)) * 22, y = 1.6 + r(1) * r(2) * 30, len = 2.5 + r(3) * 7, d = 0.3 + r(4) * 0.45, sag = (r(5) - 0.5) * 0.7;
    if (Math.abs(x + len / 2) < GATE.alcove + len || y > Math.min(face(x), face(x + len)) || (y < SLAB.tall + 4 && bySlab(x, x + len))) continue;
    shape([[x, y], [x + len, y + sag], [x + len - 0.7, y + sag - d], [x + 1.1, y - d * 0.7]], WALL_Z, SHADE);
    path(structure, [[x - 0.6, y], [x + len * 0.5, y + sag * 0.5 + 0.08], [x + len + 0.4, y + sag]], WALL_Z);
  }
  // here and there a bed hangs over the one below it: a long thin wedge of shade under its line, cut off at a slant
  for (let i = -NEAR_HALF / 120; i < NEAR_HALF / 120; i++) {
    const r = (c) => hash(i, 33, c), x = (i + r(0) * 0.7) * 120, w = 12 + r(1) * 14, c = 1 + Math.floor(r(2) * (BEDS.length - 1)), deep = (BEDS[c] - BEDS[c - 1]) * (0.07 + r(3) * 0.09);
    if (Math.abs(x + w / 2) < GATE.alcove + w || BEDS[c] + 2 > Math.min(face(x), face(x + w)) || (c === 1 && bySlab(x, x + w))) continue;
    const hang = [[x, bed(c, x)], [x + w, bed(c, x + w)], [x + w - 1 - r(4) * 2, bed(c, x + w) - deep * 0.7], [x + w * (0.2 + r(5) * 0.2), bed(c, x) - deep]];
    shape(hang, WALL_Z, SHADE);
    path(structure, [hang[0], hang[1]], WALL_Z);
  }
  for (let i = -NEAR_HALF / 16; i < NEAR_HALF / 16; i++) {
    const x = (i + hash(i, 32, 0) * 0.5) * 16, len = 5 + hash(i, 32, 1) * 12;
    if (hash(i, 32, 2) < 0.62 && (x > GATE.alcove || x + len < -GATE.alcove) && !bySlab(x, x + len)) structure.push(x, 0.02, WALL_Z + OVER, x + len, 0.02, WALL_Z + OVER);
  }

  // a round that is not quite round: the edge of a patch of light
  const round = (rx, ry, seed, n = 56) => Array.from({ length: n }, (_, j) => {
    const a = (j / n) * Math.PI * 2, p = (c) => hash(seed, c, 61) * 6.28;
    const k = 1 + 0.022 * Math.sin(3 * a + p(1)) + 0.016 * Math.sin(5 * a + p(2)) + 0.012 * Math.sin(9 * a + p(3));
    return [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
  });

  /* ---------- the gate: a shaded recess, the light on its wall, the dark cleft between two carved jambs, three steps ---------- */
  {
    const z = WALL_Z, A = GATE.alcove, T = GATE.alcoveTall, hw = GATE.half, H = GATE.tall, step = 1.5;
    // the recess closes in three steps, like a vault laid stone on stone
    const alcove = [[-A, 0], [-A, T * 0.78], [-A * 0.66, T * 0.78], [-A * 0.66, T * 0.9], [-A * 0.33, T * 0.9], [-A * 0.33, T], [A * 0.33, T], [A * 0.33, T * 0.9], [A * 0.66, T * 0.9], [A * 0.66, T * 0.78], [A, T * 0.78], [A, 0]];
    shape(alcove, z, SHADE);
    path(contour, alcove, z);
    // its east side catches the light
    const sliver = [[A - 2.2, 0], [A, 0], [A, T * 0.64], [A - 2.2, T * 0.68]];
    shape(sliver, z, LIT);
    path(structure, [sliver[3], sliver[0]], z);

    // the torch's light on the rock: two rounds drawn by an unsteady hand, one inside the other, cut off by the ground.
    // The outer one reaches past the recess onto the sunlit face, so it is laid twice: whole on the lit tone, and the part inside the recess on the shade tone.
    // (Where a round is cut off, by the ground or by the edge of the recess, its corners only slide along the cut as the light breathes)
    const inL = -A, inR = A - 2.2;
    const grow = (x, y) => [x === inL || x === inR ? x : FLAME.x, y <= 0 ? y : FLAME.y, z];
    const lightOn = (r, seed) => round(r, r, seed).map(([x, y]) => [FLAME.x + x, Math.max(0, FLAME.y + y)]);
    // what is left of an outline on one side of an upright line
    const cut = (pts, x0, east) => pts.flatMap((p, i) => {
      const q = pts[(i + 1) % pts.length], pin = east ? p[0] >= x0 : p[0] <= x0, qin = east ? q[0] >= x0 : q[0] <= x0;
      return [...(pin ? [p] : []), ...(pin !== qin ? [[x0, p[1] + (q[1] - p[1]) * (x0 - p[0]) / (q[0] - p[0])]] : [])];
    });
    const wide = lightOn(LIGHT.wall, 1);
    shape(wide, z, LIT, { glow: 0.5, grow });
    shape(cut(cut(wide, inL, true), inR, false), z, SHADE, { glow: 0.5, grow });
    shape(cut(cut(lightOn(LIGHT.wall * 0.6, 2), inL, true), inR, false), z, SHADE, { glow: 1, grow });

    // the cleft: a narrow gate at the foot, wider above it, then a crooked crack that closes high up in the recess
    const side = [[1, step], [1, 0.11], [0.8, 0.135], [1.3, 0.25], [1.6, 0.44], [1.35, 0.6], [0.9, 0.75], [0.6, 0.88]];
    const cleft = [...side.map(([k, y], i) => [-hw * k, i ? H * y : y]), [0.3, H], ...side.map(([k, y], i) => [hw * (k - (i > 2 ? 0.15 : 0)), i ? H * (y + (i > 2 ? 0.025 : 0)) : y]).reverse()];
    shape(cleft, z, DARK);
    path(contour, cleft, z);
    // two slender jambs carved out of the rock, each under a small cap, and a ring cut into the wall beside each like the rings on the stones
    const top = H * 0.11 - 0.9;
    for (const s of [-1, 1]) {
      const jamb = [[s * hw, step], [s * (hw + 0.95), step], [s * (hw + 0.95), top], [s * (hw + 1.25), top], [s * (hw + 1.25), top + 0.75], [s * (hw - 0.1), top + 0.75], [s * (hw - 0.1), top], [s * hw, top]];
      shape(jamb, z, LIT, { glow: 1 });
      path(built, jamb.slice(1), z);
      path(built, [jamb[2], jamb[7]], z);
      const ring = circleSegs(0.6, 0.6, 24);
      for (let i = 0; i < ring.length; i += 3) built.push(ring[i] + s * (hw + 3.4), ring[i + 1] + 9.6, z + OVER);
      built.push(s * (hw + 2.9), 7.9, z + OVER, s * (hw + 3.9), 7.9, z + OVER);
    }

    // three worn steps up to the threshold: treads in the light, risers in the shade
    const steps = STEPS;
    steps.forEach(([w, d, y], i) => {
      const y0 = i ? steps[i - 1][2] : 0, zf = z + d, zb = i < 2 ? z + steps[i + 1][1] : z, lz = zf + 0.03, ly = y + 0.01;
      quad([-w, y, zf], [w, y, zf], [w, y, z], [-w, y, z], LIT, 0.85);
      quad([-w, y0, zf], [w, y0, zf], [w, y, zf], [-w, y, zf], SHADE, 0.45);
      quad([w, 0, zf], [w, 0, z], [w, y, z], [w, y, zf], SHADE, 0.3);
      quad([-w, 0, zf], [-w, 0, z], [-w, y, z], [-w, y, zf], LIT, 0.3);
      built.push(-w, ly, lz, w, ly, lz, -w, y0, lz, -w, ly, lz, w, y0, lz, w, ly, lz);
      if (!i) built.push(-w, 0.01, lz, w, 0.01, lz);
      built.push(-w, ly, lz, -w, ly, zb, w, ly, lz, w, ly, zb);
    });

    // the pool of light on the ground before the steps, again two rounds
    const [rx, rz] = LIGHT.ground, pc = [0, 0.02, z + 0.5 + rz];
    for (const [k, glow, seed] of [[1, 0.5, 3], [0.6, 1, 4]]) {
      const rim = round(rx * k, rz * k, seed);
      // (the inner one lies a hair higher: two flat things at the very same height would flicker)
      for (const f of THREE.ShapeUtils.triangulateShape(rim.map(p => new THREE.Vector2(p[0], p[1])), [])) for (const i of f) corner(pc[0] + rim[i][0], pc[1] + (1 - k) * 0.04, pc[2] - (1 - k) * rz * 0.5 + rim[i][1], GROUND, glow, 0, pc);
    }

    // the torch: an iron stand on the threshold, a collar half way up, and a bowl for the flame
    const Y = TORCH_Y, tz = FLAME.z - 0.05;
    for (const part of [
      [[-0.55, step], [0.55, step], [0.16, step + 0.5], [-0.16, step + 0.5]],
      [[-0.075, step + 0.5], [0.075, step + 0.5], [0.075, Y - 0.8], [-0.075, Y - 0.8]],
      [[-0.2, 4.2], [0.2, 4.2], [0.2, 4.5], [-0.2, 4.5]],
      [[-0.28, Y - 0.8], [0.28, Y - 0.8], [0.86, Y], [-0.86, Y]],
    ]) { shape(part, tz, SHADE, { glow: 0.25 }); path(built, [...part, part[0]], tz); }
  }

  /* ---------- the shut slab west of the torch: a frame cut into the rock, the slab in it, a sill, and a lamp niche beside it ---------- */
  {
    const z = WALL_Z, hw = SLAB.wide / 2, H = SLAB.tall, f = SLAB.frame, [sillH, sillOut] = SLAB.sill, N = SLAB.niche, nx = slabX + N.aside, nw = N.wide / 2;
    // the frame lies in shade, a step back from the face; the slab in it catches the light, and its east edge does not
    const frame = [[slabX - hw - f, 0], [slabX - hw - f, H + f], [slabX + hw + f, H + f], [slabX + hw + f, 0]];
    const slab = [[slabX - hw, sillH], [slabX - hw, H], [slabX + hw, H], [slabX + hw, sillH]];
    shape(frame, z, SHADE);
    shape(slab, z, LIT);
    shape([[slabX + hw - 0.3, sillH], [slabX + hw - 0.3, H], [slabX + hw, H], [slabX + hw, sillH]], z, SHADE);
    path(built, frame, z);
    path(built, [...slab, slab[0]], z);
    // one joint across the slab, a third of the way up: it is two stones, and there is no handle and no ring on it
    path(built, [[slabX - hw + 0.25, H * 0.36], [slabX + hw - 0.5, H * 0.36]], z);
    // the sill: one low stone before it
    const zf = z + sillOut, w = hw + f;
    quad([slabX - w, sillH, zf], [slabX + w, sillH, zf], [slabX + w, sillH, z], [slabX - w, sillH, z], LIT);
    quad([slabX - w, 0, zf], [slabX + w, 0, zf], [slabX + w, sillH, zf], [slabX - w, sillH, zf], SHADE);
    quad([slabX + w, 0, zf], [slabX + w, 0, z], [slabX + w, sillH, z], [slabX + w, sillH, zf], SHADE);
    quad([slabX - w, 0, zf], [slabX - w, 0, z], [slabX - w, sillH, z], [slabX - w, sillH, zf], LIT);
    built.push(slabX - w, sillH + 0.01, zf + 0.03, slabX + w, sillH + 0.01, zf + 0.03, slabX - w, 0.01, zf + 0.03, slabX + w, 0.01, zf + 0.03,
      slabX - w, 0, zf + 0.03, slabX - w, sillH, zf + 0.03, slabX + w, 0, zf + 0.03, slabX + w, sillH, zf + 0.03,
      slabX - w, sillH + 0.01, zf, slabX - w, sillH + 0.01, z, slabX + w, sillH + 0.01, zf, slabX + w, sillH + 0.01, z);
    // the niche: a small dark hollow with a rounded top, a ledge under it, empty
    const arch = [[-nw, 0], [-nw, N.tall * 0.62], [-nw * 0.7, N.tall * 0.88], [0, N.tall], [nw * 0.7, N.tall * 0.88], [nw, N.tall * 0.62], [nw, 0]].map(([x, y]) => [nx + x, N.y + y]);
    shape(arch, z, DARK);
    path(built, [...arch, arch[0]], z);
    const ledge = [[nx - nw - 0.2, N.y - 0.18], [nx - nw - 0.2, N.y], [nx + nw + 0.2, N.y], [nx + nw + 0.2, N.y - 0.18]];
    shape(ledge, z, LIT);
    path(built, [...ledge, ledge[0]], z);
  }

  // the colours are worked out here, not by the scene's tint(): the mountain pales with distance and lights up by the torch
  const tones = Object.fromEntries(Object.entries({ ...ROCK, ground: "ochre" }).map(([k, c]) => [k, { day: new THREE.Color(token(c, "light")), night: new THREE.Color(token(c, "dark")), now: new THREE.Color() }]));
  const U = { uLit: { value: tones.lit.now }, uShade: { value: tones.shade.now }, uDark: { value: tones.dark.now }, uGround: { value: tones.ground.now }, uHaze: { value: tones.haze.now }, uLight: { value: tones.light.now },
    uAir: { value: 0 }, uBack: { value: AIR.back }, uGlow: { value: 0 }, uBreath: { value: 0 },
    // the scene's own fading into the far (kit.murk: the water of the fourth time); three.js fills these in by itself
    fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 }, fogDensity: { value: 0 } };
  const rockGeo = new THREE.BufferGeometry();
  rockGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  rockGeo.setAttribute("aInfo", new THREE.Float32BufferAttribute(info, 3));
  rockGeo.setAttribute("aOut", new THREE.Float32BufferAttribute(out, 3));
  const rock = new THREE.Mesh(rockGeo, new THREE.ShaderMaterial({
    uniforms: U, fog: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4,
    // shapes that lie in the same layer are simply painted one over the other, in the order they were made
    vertexShader: `
      attribute vec3 aInfo, aOut;
      uniform vec3 uLit, uShade, uDark, uGround, uHaze, uLight;
      uniform float uAir, uBack, uGlow, uBreath;
      varying vec3 vCol;
      #include <fog_pars_vertex>
      void main() {
        vec3 c = aInfo.x < 0.5 ? uLit : aInfo.x < 1.5 ? uShade : aInfo.x < 2.5 ? uDark : uGround;
        if (aInfo.x < 2.5) c = mix(c, uHaze, clamp(uAir * (1.0 + uBack * aInfo.z) * (aInfo.x > 1.5 ? 0.55 : 1.0), 0.0, 1.0));
        vCol = mix(c, uLight, clamp(aInfo.y * uGlow, 0.0, 1.0));
        // worked out step by step exactly as the pen does for its strokes, so a line on a face lies at the very same depth
        vec4 mv = modelViewMatrix * vec4(position + aOut * uBreath, 1.0);
        gl_Position = projectionMatrix * mv;
        vec4 mvPosition = mv;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec3 vCol;
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4(vCol, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }));
  rock.frustumCulled = false;
  scene.add(rock);

  // the skylines and the edges of the gate are firm lines that show from the start; what is on the faces is finer and comes in as you get closer.
  // Long far lines are divided coarsely: they are small on the page, and a waver every few pixels would fray them
  const sets = {
    contour: lines(contour, inkLine("ink", 2.1, { over: 0, wob: 0.8, breaks: 0.08 }), { sub: 0.1 }),
    structure: lines(structure, inkLine("ink", 1.5, { over: 0.02, wob: 0.8, breaks: 0.3 }), { sub: 0.25 }),
    built: lines(built, inkLine("ink", 1.8, { over: 0.05, wob: 0.8 }), { sub: 0.8 }),
    // the small marks of the face are only laid around where you stand, like the small things of the plain
    fine: lines([], inkLine("ink", 1.3, { over: 0.02, wob: 0.6, breaks: 0.3 }), { byPlace: true, sub: 0.6 }),
  };
  for (const m of Object.values(sets)) scene.add(m);
  // When the avenue was new two square posts stood on the top tread. Leave the torch's
  // way through the middle clear, with the narrow face of each shaft catching the blue light.
  const posts = new THREE.Group(), postEdges = [];
  posts.visible = false;
  scene.add(posts);
  const P = POSTS, base = STEPS[STEPS.length - 1][2], top = TORCH_Y + P.above;
  const stone = kit.flat("lav-lt"), shade = kit.shaded("lav"), band = kit.flat("peach"), blue = kit.flat(ROCK.light);
  for (const s of [-1, 1]) {
    const x = FLAME.x + s * P.apart, z = FLAME.z;
    const block = (lo, hi, width, face) => {
      const depth = P.depth + width - P.half;
      const b = new THREE.Mesh(new THREE.BoxGeometry(width * 2, hi - lo, depth), [s < 0 ? blue : shade, s > 0 ? blue : stone, stone, shade, face, shade]);
      b.position.set(x, (lo + hi) / 2, z);
      posts.add(b);
      postEdges.push(...boxEdges(x - width, x + width, lo, hi, z - depth / 2, z + depth / 2));
    };
    block(base, base + P.base, P.half + P.ledge, stone);
    block(base + P.base, top - P.cap * 2, P.half, stone);
    block(top - P.cap * 2, top - P.cap, P.half, band);
    block(top - P.cap, top, P.half + P.ledge, stone);
  }
  const young = (yes) => {
    if (posts.visible === yes) return;
    posts.visible = yes;
    pen.setSegs(sets.built, yes ? [...built, ...postEdges] : built);
  };
  /* ---------- the hidden door: a slab of the wall, hung on its west edge, and the dark it opens on ---------- */
  const paint = (tone) => { const m = new THREE.MeshBasicMaterial(); m.color = tones[tone].now; return m; };   // the rock's own colours, as they stand just now
  const doorX = DOOR.x + placed("rock-door").dx;   // layout.js may have slid it along the wall (east or west only: it is part of the wall)
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.wide, DOOR.tall), paint("dark"));
  doorway.position.set(doorX, DOOR.tall / 2, WALL_Z + 0.03);
  const doorHinge = new THREE.Group();
  doorHinge.position.set(doorX - DOOR.wide / 2, 0, WALL_Z + 0.05);
  // faces: +x (its free edge), -x, top, bottom, front, back (the side that was inside the rock)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(DOOR.wide, DOOR.tall, DOOR.thick), [paint("lit"), paint("shade"), paint("lit"), paint("shade"), paint("shade"), paint("lit")]);
  slab.position.set(DOOR.wide / 2, DOOR.tall / 2, DOOR.thick / 2);
  doorHinge.add(slab, lines(boxEdges(0, DOOR.wide, 0, DOOR.tall, 0, DOOR.thick), inkLine("ink", 1.7, { over: 0.03, wob: 0.8 })));
  const doorFrame = lines([-DOOR.wide / 2, 0, 0, -DOOR.wide / 2, DOOR.tall, 0, -DOOR.wide / 2, DOOR.tall, 0, DOOR.wide / 2, DOOR.tall, 0, DOOR.wide / 2, DOOR.tall, 0, DOOR.wide / 2, 0, 0], inkLine("ink", 1.8, { over: 0.04, wob: 0.8 }));
  doorFrame.position.set(doorX, 0, WALL_Z + 0.04);
  scene.add(doorway, doorHinge, doorFrame);
  // in the map editor it stands ajar, so that there is something to see while it is moved
  let doorAim = editing ? DOOR.ajar : progress.gate ? 1 : 0, doorK = doorAim, doorT = null;   // where it is heading (0 shut, 1 open), how far it is, when it last moved
  const setDoor = () => {
    doorway.visible = doorHinge.visible = doorFrame.visible = doorK > 0;   // shut, it is wall like any other: nothing shows
    doorHinge.rotation.y = -DOOR.swing * smooth(doorK);
  };
  setDoor();
  editable({ id: "rock-door", label: "Door in the rock (along the wall)", x: doorX, z: WALL_Z, rot: 0, size: [DOOR.wide, DOOR.tall, DOOR.thick], can: "move", slide: true });   // lists it in the local map editor
  editable({ id: "lamp-slab", label: "Slab west of the torch, with a lamp niche (along the wall)", x: slabX, z: WALL_Z, rot: 0, size: [SLAB.wide + SLAB.frame * 2, SLAB.tall + SLAB.frame, SLAB.sill[1]], can: "move", slide: true });
  // the slab west of the torch, once it has been opened from inside (world/longstair.js): it has swung in, out of sight,
  // and what shows is the dark it opens on, with its lower stone's edge standing in the opening's west side
  const slabGone = new THREE.Group(), slabTall = SLAB.tall - SLAB.sill[0];
  const slabDark = new THREE.Mesh(new THREE.PlaneGeometry(SLAB.wide, slabTall), paint("dark")), slabEdge = new THREE.Mesh(new THREE.PlaneGeometry(SLAB.leaf, slabTall), paint("shade"));
  slabDark.position.set(slabX, SLAB.sill[0] + slabTall / 2, WALL_Z + 0.03);
  slabEdge.position.set(slabX - SLAB.wide / 2 + SLAB.leaf / 2, SLAB.sill[0] + slabTall / 2, WALL_Z + 0.04);
  slabDark.userData.slabway = true;   // click it to go in
  slabGone.add(slabDark, slabEdge, lines([slabX - SLAB.wide / 2 + SLAB.leaf, SLAB.sill[0], WALL_Z + 0.05, slabX - SLAB.wide / 2 + SLAB.leaf, SLAB.tall, WALL_Z + 0.05], inkLine("ink", 1.6, { over: 0.03, wob: 0.8 })));
  scene.add(slabGone);
  const slabOpen = () => !!(progress.well && progress.well.out);
  slabGone.visible = slabOpen();
  slabDark.userData.off = !slabGone.visible;
  const door = {
    at: new THREE.Vector3(doorX, 0, WALL_Z),   // the middle of its threshold
    open: () => { doorAim = 1; },
    opened: () => doorK,                         // 0 shut .. 1 open
    isOpen: () => doorAim === 1,
  };

  const FINE_TILE = 90, FINE_R = 4;
  let fineKey = null;
  const drawFine = (cx) => {
    const tx = Math.floor(cx / FINE_TILE);
    if (tx === fineKey) return;
    fineKey = tx;
    const segs = [], z = WALL_Z + OVER;
    for (let g = tx - FINE_R; g <= tx + FINE_R; g++) {
      const r = (c) => hash(g, 77, c), clear = (x, y) => (Math.abs(x) < LIGHT.wall + 2 && y < 24) || y > face(x) || (y < SLAB.tall + 3 && bySlab(x));   // none on the gate and in its light, none above the wall, none on the slab
      // the lines between the beds of rock, drawn in pulls with the pen lifted in between, and upright joints from one bed to the next
      for (let c = 0; c < BEDS.length; c++) {
        for (let k = 0, x = g * FINE_TILE; x < (g + 1) * FINE_TILE; k++) {
          const len = 9 + r(300 + c * 40 + k * 2) * 26, x1 = Math.min(x + len, (g + 1) * FINE_TILE);
          const d = (x1 - x) / Math.ceil((x1 - x) / 5);
          if (!(x < GATE.alcove && x1 > -GATE.alcove) && !(c === 0 && bySlab(x, x1)) && BEDS[c] + 2 < Math.min(face(x), face(x1))) for (let u = x; u < x1 - 0.01; u += d) segs.push(u, bed(c, u), z, Math.min(x1, u + d), bed(c, Math.min(x1, u + d)), z);
          x = x1 + 3 + r(301 + c * 40 + k * 2) * 11;
        }
        for (let k = 0; k < 2; k++) {
          const x = (g + r(500 + c * 20 + k * 3)) * FINE_TILE, top = bed(c, x), low = c ? bed(c - 1, x) : 0, part = 0.55 + r(501 + c * 20 + k * 3) * 0.45, lean = (r(502 + c * 20 + k * 3) - 0.5) * 1.4;
          if (Math.abs(x) < GATE.alcove + 1 || BEDS[c] + 2 > face(x) || (c < 2 && bySlab(x))) continue;
          segs.push(x, top, z, x + lean * 0.4, top - (top - low) * part * 0.5, z, x + lean * 0.4, top - (top - low) * part * 0.5, z, x + lean, top - (top - low) * part, z);
        }
      }
      // strata: short level strokes, more of them low down; some with a second one under it
      for (let k = 0; k < 9; k++) {
        const x = (g + r(k * 5)) * FINE_TILE, y = 0.9 + r(k * 5 + 1) * r(k * 5 + 2) * 44, len = 2 + r(k * 5 + 3) * 6, tilt = (r(k * 5 + 4) - 0.5) * 0.5;
        if (clear(x, y) || clear(x + len, y)) continue;
        segs.push(x, y, z, x + len, y + tilt, z);
        if (r(k * 5 + 4) > 0.62) segs.push(x + len * 0.25, y - 0.6, z, x + len * 0.8, y - 0.6 + tilt * 0.5, z);
      }
      // pits: three or four ticks close together
      for (let k = 0; k < 7; k++) {
        const x = (g + r(200 + k * 9)) * FINE_TILE, y = 1 + r(201 + k * 9) * 15;
        if (clear(x, y)) continue;
        for (let m = 0, n = 3 + Math.floor(r(202 + k * 9) * 2); m < n; m++) {
          const px = x + (r(203 + k * 9 + m) - 0.5) * 2.4, py = y + (m - 1.5) * 0.42, l = 0.35 + r(207 + k * 9 + m) * 0.5;
          segs.push(px, py, z, px + l, py + 0.03, z);
        }
      }
    }
    pen.setSegs(sets.fine, segs);
  };

  /* ---------- the torch's flame, the dashes and rays of its light, and the spark it is from far away ---------- */
  const BLUE = "light-dark(#6f8fd6,#8fb0ff)", PALE = "light-dark(#e6eeff,#eef3ff)";
  const drop = (w, h) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, h); sh.bezierCurveTo(w * 0.4, h * 0.55, w, h * 0.3, w * 0.55, 0.02);
    sh.quadraticCurveTo(0, -0.12, -w * 0.55, 0.02); sh.bezierCurveTo(-w, h * 0.3, -w * 0.4, h * 0.55, 0, h);
    return new THREE.ShapeGeometry(sh, 12);
  };
  const outer = new THREE.Mesh(drop(0.97, 2.4), tint(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), BLUE));
  const inner = new THREE.Mesh(drop(0.46, 1.27), tint(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), PALE));
  const flame = new THREE.Group();
  inner.position.z = 0.02;
  outer.renderOrder = inner.renderOrder = -0.3;   // after the lines
  flame.add(outer, inner);
  flame.position.set(FLAME.x, TORCH_Y - 0.04, FLAME.z);
  scene.add(flame);

  const lightInk = inkLine("light-dark(#6f8fd6,#b9ceff)", 1.6, { over: 0, wob: 0.4 });
  const raySegs = [], poolSegs = [];
  // a crown of short rays around the flame, none downward where the stand is…
  for (let j = 0; j < 9; j++) {
    const a = -0.5 + (j / 8) * (Math.PI + 1), r0 = 2.1 + (j % 2) * 0.2, r1 = r0 + (j % 2 ? 0.5 : 0.95);
    raySegs.push(Math.cos(a) * r0, Math.sin(a) * r0 * 1.12 + 0.3, 0.1, Math.cos(a) * r1, Math.sin(a) * r1 * 1.12 + 0.3, 0.1);
  }
  // …a rim of dashes around the light on the rock, where there is rock to carry them…
  for (let j = 0; j < 34; j++) {
    const a = ((j + 0.5) / 34) * Math.PI * 2, d0 = LIGHT.wall * (1.1 + hash(j, 5, 63) * 0.05), d1 = d0 + LIGHT.wall * (0.07 + hash(j, 5, 64) * 0.07);
    const x = Math.cos(a) * d0, y = Math.sin(a) * d0;
    if (FLAME.y + Math.min(y, Math.sin(a) * d1) < 2.2 || Math.abs(x) < GATE.half * 1.4 + 1.2) continue;
    raySegs.push(x, y, -0.7, Math.cos(a) * d1, Math.sin(a) * d1, -0.7);
  }
  const rays = lines(raySegs, lightInk);
  rays.position.set(FLAME.x, FLAME.y, FLAME.z);
  // …and around the pool on the ground
  for (let j = 0; j < 30; j++) {
    const a = ((j + 0.5) / 30) * Math.PI * 2, d0 = 1.1 + hash(j, 6, 63) * 0.05, d1 = d0 + 0.07 + hash(j, 6, 64) * 0.08, [rx, rz] = LIGHT.ground;
    if (Math.sin(a) < -0.35) continue;   // not under the steps
    poolSegs.push(Math.cos(a) * rx * d0, 0, Math.sin(a) * rz * d0, Math.cos(a) * rx * d1, 0, Math.sin(a) * rz * d1);
  }
  const poolRim = lines(poolSegs, lightInk);
  poolRim.position.set(0, 0.03, WALL_Z + 0.5 + LIGHT.ground[1]);
  scene.add(rays, poolRim);

  // the spark: a small four-pointed star that keeps its size on the page however far away you are
  const star = new THREE.Shape();
  for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2, r = j % 2 ? 0.26 : j % 4 ? 0.72 : 1; star[j ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r); }
  const spark = new THREE.Mesh(new THREE.ShapeGeometry(star), tint(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), "light-dark(#5f82d8,#cfe0ff)"));
  spark.position.set(FLAME.x, FLAME.y, WALL_Z + 4.5);
  spark.renderOrder = -0.3;
  scene.add(spark);
  // the light on the peak: the same star in a warm colour, over the highest point of the peak's skyline
  const summit = PEAK.reduce((a, b) => (b[1] > a[1] ? b : a));
  const peakLight = new THREE.Mesh(new THREE.ShapeGeometry(star), tint(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), PEAK_LIGHT.color));
  peakLight.position.set(summit[0], summit[1] + PEAK_LIGHT.over, WALL_Z - BEHIND[2] + 1);
  peakLight.renderOrder = -0.3;
  scene.add(peakLight);

  /* ---------- the whispers: words in strange letters drift out of the flame and fade ---------- */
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
  let nextWhisper = 0, whisperSide = 1, atGate = false;
  // half: how much of the wall the picture shows to either side of the flame
  const whisper = (half) => {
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
    // each word comes out of the flame and drifts up and away, one to the left, the next to the right (held by the end that is nearer the flame),
    // so the words don't lie on the flame or on each other; where nothing may move it stands still a little way off and only fades
    // On a narrow screen there is no room beside the flame: there a word rises over it, held by its middle, and drifts up
    whisperSide = -whisperSide;
    const narrow = half < 14, out = narrow ? 0.15 * half : Math.max(2.5, Math.min(8.5, 0.75 * half - 8));
    const from = narrow ? new THREE.Vector3(FLAME.x + whisperSide * Math.random() * 0.6, FLAME.y + 1.6 + Math.random() * 1.6, FLAME.z) : new THREE.Vector3(FLAME.x + whisperSide * Math.random() * 0.8, FLAME.y - 0.4 + Math.random() * 1.2, FLAME.z);
    const drift = new THREE.Vector3(whisperSide * (narrow ? Math.random() * out : 2.5 + Math.random() * (out - 2.5)), (narrow ? 2.5 : 1.5) + Math.random() * 6, 0);
    if (reduceMotion) { from.addScaledVector(drift, 0.3 + Math.random() * 0.7); drift.set(0, 0, 0); }
    whispers.push({ el, born: performance.now(), life: 3200 + Math.random() * 1800, from, drift, hold: narrow ? "-50%" : whisperSide < 0 ? "-100%" : "0" });
  };

  let nightK = 0;
  // like the ground and the stones, the rock goes from its pale day colours to its dark night ones quickly, in the middle of the dusk
  // (the scene works that out and hands it to the pen); blended slowly it would stand pale on a ground that is already dark
  const night = (k) => {
    nightK = k;
    const quick = pen.shared.uPenQuick.value;
    for (const t of Object.values(tones)) t.now.lerpColors(t.day, t.night, quick);
  };
  night(0);
  const fade = ([far, near], d) => smooth((far - d) / (far - near));
  const FADED = [["structure", 0.62], ["built", 1], ["fine", 0.5]];   // the sets that come in with nearness, and how strong each gets
  const HEARD = [HEAR, HEAR_FULL];
  const LIGHT_SEEN = [LIGHT.seen, LIGHT.seen * 0.5], LIGHT_BY_DAY = [LIGHT.seen * 0.7, LIGHT.seen * 0.25];
  // the cold lantern the flame leans toward ({ x, z }), or null: none is near, or it is night, or it burns already
  let leanTo = null, leanK = 0, leanSide = 1, leanT = null;
  const lean = (at) => { leanTo = at; };
  const frame = (t, now, hush = false) => {
    const camDist = camera.position.z - WALL_Z, W = stage.clientWidth, H = stage.clientHeight;
    // the air between you and the mountain: pale from far away, its full colour close up; its lines come in one set after the other
    U.uAir.value = AIR.most * (smooth((camDist - AIR.near) / (AIR.far - AIR.near)) + 0.25 * smooth((camDist - AIR.far) / 1700));
    sets.contour.material.opacity = 0.62 + 0.38 * fade(LINES.contour, camDist) - 0.2 * smooth((camDist - 1900) / 1600);
    for (const [k, most] of FADED) {
      const o = fade(LINES[k], camDist);
      sets[k].visible = o > 0.01;
      sets[k].material.opacity = o * most;
    }
    if (sets.fine.visible) drawFine(camera.position.x);
    // the hidden door swings open, slowly (at once for those who asked for less motion)
    if (doorK !== doorAim) { doorK = reduceMotion ? doorAim : Math.min(doorAim, doorK + Math.max(0, t - (doorT ?? t)) / DOOR.time); setDoor(); }
    doorT = t;
    // flame: a restless, uneven flicker; where nothing may move it stands still
    const f = 0.5 + 0.25 * Math.sin(t * 13.1) + 0.15 * Math.sin(t * 23.7 + 1.3) + 0.1 * Math.sin(t * 41.3 + 0.4);
    const still = reduceMotion ? 0.5 : f, breath = reduceMotion ? 0.5 : 0.5 + 0.3 * Math.sin(t * 5.1) + 0.2 * Math.sin(t * 8.3 + 2);
    // it leans toward a cold lantern that is carried up to it by day, and reaches for it: the way it could be lit
    const want = leanTo ? smooth((LEAN.far - Math.hypot(leanTo.x - FLAME.x, leanTo.z - FLAME.z)) / (LEAN.far - LEAN.full)) : 0;
    if (leanTo && Math.abs(leanTo.x - FLAME.x) > LEAN.side) leanSide = Math.sign(leanTo.x - FLAME.x);
    leanK = reduceMotion ? want : leanK + (want - leanK) * Math.min(1, LEAN.ease * Math.max(0, t - (leanT ?? t)));
    leanT = t;
    flame.scale.set(0.9 + still * 0.2, (0.8 + still * 0.45) * (1 + LEAN.reach * leanK), 1);
    flame.rotation.z = (reduceMotion ? 0 : Math.sin(t * 7.3) * 0.06 * (1 - leanK * 0.5)) - leanSide * LEAN.most * leanK;
    inner.scale.set(1, 0.85 + still * 0.3, 1);
    // its light: modest by day, strong by night, breathing a little with the flame
    const seen = fade(LIGHT_SEEN, camDist), grow = LIGHT.breath * (breath - 0.5) * 2;
    // (by day it only shows from close by: from far away a pale patch on the rock would be a speck of nothing)
    U.uGlow.value = (LIGHT.day * fade(LIGHT_BY_DAY, camDist) * (1 - nightK) + LIGHT.night * nightK) * (0.86 + 0.14 * breath);
    U.uBreath.value = grow;
    rays.visible = poolRim.visible = seen > 0.01;
    lightInk.opacity = seen * (0.45 + 0.3 * nightK + 0.2 * breath);
    rays.scale.setScalar(1 + grow);
    poolRim.scale.setScalar(1 + grow);
    // from far away the flame is a spark of a fixed size on the page; close up the flame itself takes over
    const px = (SPARK.day + (SPARK.night - SPARK.day) * nightK) * (camDist + 4.5) * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / H;
    const far = smooth((px - 1.1) / 0.8);
    spark.visible = far > 0.01;
    spark.scale.setScalar(px * (reduceMotion ? 1 : 0.92 + 0.16 * still));
    spark.material.opacity = far * (0.75 + 0.25 * nightK);
    // the light on the peak, once the Great Lamp burns: a star of a fixed size on the page too, from wherever it is seen
    peakLight.visible = !!(progress.well && progress.well.lamp);
    if (peakLight.visible) {
      const P = PEAK_LIGHT, size = (P.day + (P.night - P.day) * nightK) * (camDist + BEHIND[2]) * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / H;
      peakLight.scale.setScalar(size * (reduceMotion ? 1 : 0.92 + 0.16 * still));
      peakLight.material.opacity = P.shows[0] + (P.shows[1] - P.shows[0]) * nightK;
    }
    slabGone.visible = slabOpen();   // the slab west of the torch stands open once it has been opened from inside
    slabDark.userData.off = !slabGone.visible;   // shut, it is not a way in: a click on it means nothing
    // whispers only when you are close enough to hear them, and louder the closer you are; under them the flame's own hush
    const near = hush ? 0 : fade(HEARD, camDist);
    sounds.torch(near);
    // close to the gate the dark cleft rises behind the title and the menu: the page gives those words a pale edge there (styles.css)
    if ((camDist < 90) !== atGate) { atGate = camDist < 90; document.documentElement.classList.toggle("at-gate", atGate); }
    if (camDist < HEAR && now > nextWhisper && !hush) {
      whisper(camDist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
      sounds.whisper(near, whisperSide);   // heard from the side it drifts to
      nextWhisper = now + (reduceMotion ? 2600 : 700 + Math.random() * 1300);
    }
    for (let i = whispers.length - 1; i >= 0; i--) {
      const w = whispers[i], k = (now - w.born) / w.life;
      if (k >= 1 || camDist >= HEAR + 40 || hush) { w.el.remove(); whispers.splice(i, 1); continue; }
      v3.copy(w.from).addScaledVector(w.drift, k).project(camera);
      w.el.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px, ${((1 - v3.y) / 2 * H).toFixed(1)}px) translate(${w.hold}, -50%)`;
      w.el.style.opacity = (Math.min(1, k * 4, (1 - k) * 2.5) * 0.9).toFixed(2);
    }
  };

  // every frame: the air, the lines, the flame, its light and the whispers (t: seconds, now: the clock in ms; hush: no whispers, for one who is inside the rock); night(k) whenever the night value changes;
  // lean(at): the cold lantern the flame should lean toward, or null
  // the torch as a lamp for whoever stands before it: it lights their near side and throws their shadow away from it
  const lamps = [{ at: new THREE.Vector3(FLAME.x, FLAME.y, FLAME.z), reach: TORCH_REACH, color: new THREE.Color(token(ROCK.light, "dark")), power: () => TORCH_BY_DAY + (1 - TORCH_BY_DAY) * nightK }];
  // only the map editor builds a part a second time: the box for the gate's whisper is on the page, not in the scene
  const dispose = () => whisperBox.remove();
  const gate = new THREE.Vector3(FLAME.x, 0, WALL_Z);   // the foot of the cleft, where the passage behind the torch begins (world/passage.js)
  // how high whoever walks on the steps before the torch stands at a spot: on the plain 0, on a tread its height, and in
  // between, near an edge, on the way up from the one to the other (behind the steps, in the cleft, on the threshold)
  const onSteps = (at) => {
    let y = 0;
    STEPS.forEach(([w, d, h], i) => {
      if (Math.abs(at.x - FLAME.x) > w) return;
      const below = i ? STEPS[i - 1][2] : 0, k = THREE.MathUtils.smoothstep(WALL_Z + d + STEP_UP - at.z, 0, STEP_UP);
      y += (h - below) * k;   // each edge lifts it by the height of its riser
    });
    return y;
  };
  // the torch: where its stand meets the threshold (x, z) and how high that is (y), how high its bowl's rim is, and half its width there
  const torch = { foot: new THREE.Vector3(FLAME.x, STEPS[STEPS.length - 1][2], FLAME.z - 0.05), rim: TORCH_Y, wide: 0.86 };
  const slabAt = new THREE.Vector3(slabX, 0, WALL_Z);   // the middle of the shut slab's sill
  return { frame, night, lamps, door, gate, slab: slabAt, slabway: slabDark, lean, onSteps, torch, young, dispose };
};
