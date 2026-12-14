/* ------------------------------------------------------------------
   LAMP KIT — what the rooms of the Lamp Well share.

   The Lamp Well is a temple of cut stone under the quarry: many rooms,
   all in the rock's dark. This file holds what every one of them is
   made of, so that they look like one building: the colours of their
   stone, the pale line of their seams, the doorway with its pointed
   head, and the ring in the floor that takes the lantern's staff.

   It also holds what the rooms of the east wing do alike: the shadow
   a standing stone throws from the lantern's flame, cut into what
   lies on a floor and what lies over a gap (and whether that part
   carries); the blocks that stand for a gap in the walker's way; and
   the slab in the floor that sends a bridge of stone out for good.

   And what the rooms of the west wing do alike: the arch that stands
   free in a room, and the shadow it throws on the room's back wall,
   which is a doorway while the lantern stands still.

   And what burns warm in the temple: the shape of a flame (in the
   hearth's niche, in the bowl on the well's floor), the spark that
   carries a flame from one thing to another, and the word of whether
   the Great Lamp has been lit. Once it has, its light lies in every
   room: the seams show as in the lantern's light, and the shadows
   the rooms' stones throw from it are warm, and stay.

   It draws nothing by itself. The rooms are parts of their own
   (lampdoor.js, lampwell.js, firstgap.js, tworings.js, turnslab.js,
   wallarch.js, wallfigure.js, longwall.js, turnbeam.js, twohands.js,
   hearth.js); each asks here for its pieces. The rules of the place
   are in scene.js, "the Lamp Well".
------------------------------------------------------------------- */
import * as THREE from "three";
import { FLAME_OUT, FLAME_HIGH } from "./lantern.js";

/* tweak freely */
// the temple's own colours. It is as dark by day as by night, so the two values of each pair are close (as in the passage)
export const STONE = {
  floor: "light-dark(#363b56, #282e4e)",    // a floor
  back: "light-dark(#30354f, #242a49)",     // a wall that faces you
  side: "light-dark(#2a2f49, #1e2342)",     // a wall seen from the side, and everything further down
  deep: "light-dark(#22263e, #191d38)",     // what lies deepest: a pit's far wall, the shaft's own wall
  block: "light-dark(#3d4361, #2f3557)",    // a block that stands in a room: its lit faces
  dark: "light-dark(#171a2c, #101427)",     // the dark in a doorway
  carve: "light-dark(#c9cde0, #b9bfdc)",    // the pale line of the seams, as light catches them
  drawn: "light-dark(#a9bdf2, #a9c0ff)",    // what the lantern's light draws: the blue flame's own pale blue
  shadow: "light-dark(#9aa6d4, #8e9dd6)",   // a shadow that lies over a gap: pale, the plain's dark shadow turned over
};
export const SEAMS = { pen: 1.5, dark: 0.1, lit: 0.17 };   // the seams: their pen, how much shows in the dark, how much more when the lantern is in the room
export const DOORWAY = { wide: 2.3, tall: 3.3, peak: 0.95 };   // a doorway: its width, the height of its sides, and how much higher its pointed head reaches
// a ring in the floor: its size, the size of the socket in its middle, how many short marks stand around it, how much room a
// click on it has, how close the wanderer comes to set the lantern in it, how strongly its line shows, and how much and how
// fast it swells while the lantern is carried (so that it reads as something to use; with reduced motion it only shows more strongly)
export const RING = { size: 0.42, socket: 0.13, marks: 8, hit: 0.95, near: 0.95, ink: 0.55, pulse: [0.3, 2.4] };
export const NEAR_VEIL = 0.5;   // how strong the veil over what lies on your side of a room's near wall is here (nearWall in kit.js): these rooms are dark already, so it takes more to show
export const WAY = { color: "light-dark(#5f6a98, #4c5888)", wide: 2.5, spread: 1.1, long: 3.4, strength: 0.4 };   // the way back out of a room: the paler patch on its floor (exitLight in kit.js)

// a shadow thrown by the lantern: how far from the flame it is drawn at most (units), how wide the part over a gap must be to
// carry (units), how strongly it lies on a floor, how strongly the slab over a gap shows while it carries, and while it does not
// (the lantern is carried, or the shadow is too thin or too short)
export const SHADOW = { reach: 12, carries: 1.4, floor: 0.5, firm: 0.95, loose: 0.3 };
const CROSSING = { pitch: 0.42, inset: 0.14, size: 0.13 };   // the paired hatch along the walkable part of a shadow: spacing, distance from either edge and stroke size
export const PRESS = { size: 1.4, rise: 0.07, near: 0.8 };   // a slab in the floor that gives under a step: its size, how far it stands out of the floor until then, and how near its middle a step counts
export const BRIDGE = { wide: 2.1, thick: 0.4, over: 0.3, time: 2.8 };   // a bridge of stone that such a slab sends out: its width, its thickness, how far it rests on the near side, and the seconds it takes to slide out
// an arch that stands free in a room: the width of its opening, the height of the opening's sides and how much higher its
// pointed head reaches (it is taller than the lantern's flame hangs, so that its shadow on a wall is taller still), the width
// of each of its two piers, how thick it is, and how much stone lies over its head
export const ARCH = { wide: 1.44, tall: 3.04, peak: 0.6, pier: 0.42, deep: 0.5, over: 0.5 };
// The cut of the keystone above the opening. The last room of the west wing has its exact impression in a frame.
export const keyCut = (z) => {
  const h = ARCH.tall + ARCH.peak, w = 0.12, rise = 0.18;
  const points = [[0, h, z], [-w, h + rise, z], [0, h + 2 * rise, z], [w, h + rise, z]];
  return points.flatMap((p, i) => [...p, ...points[(i + 1) % points.length]]);
};
// the shadow it throws on a wall: how strongly it shows while the lantern is carried (the stone's shadow and the opening in
// it), how strongly the stone's shadow shows once the lantern stands still (the opening is then a doorway, quite dark), its
// outline's pen, and how much wider or narrower than a doorway (DOORWAY) the opening's shadow may be and still be one
export const ARCH_SHADE = { loose: [0.22, 0.12], firm: 0.5, pen: 2, fits: [0.7, 1.5] };

// what burns warm in the temple (the hearth's flame, the bowl on the well's floor, the Great Lamp): the flame itself, its
// pale heart, the light it lays on stone, and the shadow that lies over a gap in that light (as SHADOW's pale one in the lantern's)
export const WARM = { flame: "light-dark(#f2b84a, #ffc24d)", heart: "light-dark(#fff0c4, #fff3cf)", light: "light-dark(#f2c14e, #ffc24d)", shadow: "light-dark(#d9b56c, #dcb970)" };
// a flame: how much it sways and stretches as it burns (shares of its size), how fast, and how many short rays stand round it
export const FLAME = { sway: 0.07, stretch: 0.1, pace: 5.3, rays: 5 };
// the spark that carries a flame over: the seconds it takes, how far it bows upward on the way (units), and its size
export const SPARK = { time: 0.8, bow: 0.5, size: 0.3 };

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// the part of a flat shape ([x, z] corners, in order) that lies on one side of a straight line across the floor. axis: 0 for a
// line that runs north and south (at this x), 1 for one that runs east and west (at this z); keep: 1 for the side of the greater
// numbers, -1 for the other
const cutFlat = (poly, axis, at, keep) => {
  const out = [], inside = (p) => (keep > 0 ? p[axis] >= at : p[axis] <= at);
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) { const k = (at - a[axis]) / (b[axis] - a[axis]), p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; p[axis] = at; out.push(p); }
  }
  return out;
};
// …and the part of it that lies inside a box on the ground
const inBox = (poly, b) => cutFlat(cutFlat(cutFlat(cutFlat(poly, 0, b.minX, 1), 0, b.maxX, -1), 1, b.minZ, 1), 1, b.maxZ, -1);

export const makeLampKit = (kit) => {
  const { flat, shaded, inkLine, lines, boxEdges, circleSegs, hull, pen, sounds, reduceMotion, progress } = kit;
  // the Great Lamp has been lit (the saved game says so): from then on its light lies in every room of the temple
  const lampLit = () => !!(progress.well && progress.well.lamp);

  // a flat piece from its four corners, each [x, y, z]
  const quad = (pts, mat, order) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.Mesh(geo, mat);
    if (order !== undefined) m.renderOrder = order;
    return m;
  };
  // the ink of a room's seams: it shows more while the lantern is in the room (lit)
  const seamInk = () => {
    const ink = inkLine(STONE.carve, SEAMS.pen, { over: 0.02, wob: 0.8, breaks: 0.25, opacity: SEAMS.dark });
    return { ink, lit: (k) => { ink.opacity = SEAMS.dark + SEAMS.lit * (lampLit() ? 1 : k); } };   // (under the Great Lamp's light they show everywhere)
  };
  // the courses of cut blocks on a wall that runs from a to b along the ground ([x, z] each) and stands `tall`: the joints
  // between the courses, and the joints between the blocks, each course set off against the one below. out: [x, z], a hair
  // off the wall, toward the room
  const courses = (a, b, tall, { high = 1.5, long = 2.6, y0 = 0, out = [0, 0], seed = 1 } = {}) => {
    const segs = [], len = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (u, y) => [a[0] + (b[0] - a[0]) * u + out[0], y, a[1] + (b[1] - a[1]) * u + out[1]];
    for (let y = y0 + high, row = 0; y < y0 + tall + 0.01; y += high, row++) {
      if (y < y0 + tall - 0.2) segs.push(...at(0, y), ...at(1, y));
      for (let d = ((row + seed) % 2) * long / 2 + long / 2; d < len - 0.3; d += long) segs.push(...at(d / len, y - high), ...at(d / len, Math.min(y, y0 + tall)));
    }
    return segs;
  };
  // a doorway with a pointed head, standing in a wall that faces south: its shape (to fill) and its outline (to ink), both
  // with the middle of its foot at 0, 0
  const doorPoints = (D = DOORWAY) => [[-D.wide / 2, 0], [-D.wide / 2, D.tall], [0, D.tall + D.peak], [D.wide / 2, D.tall], [D.wide / 2, 0]];
  const doorFill = (mat, D = DOORWAY) => new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(doorPoints(D).map(([x, y]) => new THREE.Vector2(x, y)))), mat);
  // the door's outline as pieces of line, from the left foot over the head to the right foot; only the first `share` of the
  // way (0..1) if asked, so that a door can draw itself
  const doorSegs = (share = 1, D = DOORWAY) => {
    const pts = doorPoints(D), segs = [];
    let all = 0, left;
    for (let i = 1; i < pts.length; i++) all += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    left = all * share;
    for (let i = 1; i < pts.length && left > 1e-3; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = Math.hypot(x1 - x0, y1 - y0), k = Math.min(1, left / d);
      segs.push(x0, y0, 0, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 0);
      left -= d;
    }
    return segs;
  };
  // a ring in the floor that takes the lantern's staff: an iron ring let into the stone round a socket, with short marks
  // around it. at: where ([x, z]); index: which of the room's rings it is. Returns its group, what a click on it hits,
  // and frame(t, carried): it swells a little while the lantern is carried and could be set in it
  const ring = (at, index) => {
    const g = new THREE.Group(), R = RING, segs = [];
    const flatRound = (r, n) => { const c = circleSegs(r, r, n); for (let i = 0; i < c.length; i += 3) segs.push(c[i], 0.03, c[i + 1]); };
    flatRound(R.size, 28);
    flatRound(R.size * 0.72, 22);
    flatRound(R.socket, 12);
    for (let i = 0; i < R.marks; i++) { const a = (i / R.marks) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); segs.push(c * R.size * 1.2, 0.03, s * R.size * 1.2, c * R.size * 1.5, 0.03, s * R.size * 1.5); }
    const ink = inkLine(STONE.drawn, 1.7, { over: 0, wob: 0.3, opacity: R.ink });
    const socket = new THREE.Mesh(new THREE.CircleGeometry(R.socket, 12), flat(STONE.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    socket.rotation.x = -Math.PI / 2;
    socket.position.y = 0.02;
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(R.hit, R.hit, 0.5, 10));
    hit.position.y = 0.25;
    hit.visible = false;   // only there to be clicked: the ring itself is too thin to hit
    hit.userData.ring = index;
    g.add(lines(segs, ink), socket, hit);
    g.position.set(at[0], 0, at[1]);
    return {
      group: g, hit,
      frame: (t, carried) => { ink.opacity = R.ink + (carried ? (reduceMotion ? R.pulse[0] : R.pulse[0] * (0.5 + 0.5 * Math.sin(t * R.pulse[1]))) : 0); },
    };
  };

  /* ---------- the shadow of a standing stone, the gap it lies over, and the bridge of stone that follows it ---------- */
  // The shadow a stone throws from the lantern's flame, drawn as flat pieces that are made anew whenever something has moved:
  // dark where it lies on a floor, pale and hatched where it lies over a gap. floors: the boxes of the room's floors; gaps:
  // the room's gaps, each { box, across }: across "z" if it is crossed going north or south, "x" if going east or west.
  // cast(F, set, corners, tall, base) works it out: F the flame (null: no lantern here), set: the lantern stands in a ring,
  // corners: the stone's corners on the floor ([x, z] each), tall: its height, base: how high over the floor its underside
  // is (a piece that hangs in the air throws a shadow that begins further out). carries[i] then says where the shadow
  // carries over gap i: [from, to] along the gap, or null. It carries only while the lantern stands still, and only if it
  // reaches all the way over and is wide enough
  // warm: it is the Great Lamp's light that throws it, not the lantern's: the part over a gap is drawn in that light's colour
  const shadows = (g, { floors, gaps, warm = false }) => {
    const piece = (mat, y) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.position.y = y; m.renderOrder = -0.7; m.visible = false; g.add(m); return m; };
    const onFloor = { transparent: true, opacity: SHADOW.floor, depthWrite: false, side: THREE.DoubleSide, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
    const lying = floors.map(() => piece(flat(STONE.dark, onFloor), 0.024));
    const over = gaps.map(() => {
      const mat = shaded(warm ? WARM.shadow : STONE.shadow, { transparent: true, opacity: SHADOW.loose, depthWrite: false, side: THREE.DoubleSide, polygonOffset: false });
      const ink = inkLine(warm ? WARM.light : STONE.drawn, 2.2, { over: 0, wob: 0.4, opacity: 0 }), rim = lines([0, 0, 0, 0.1, 0, 0], ink, { sub: 0 });
      rim.position.y = 0.02;
      g.add(rim);
      return { mesh: piece(mat, 0.004), mat, ink, rim };
    });
    const fill = (m, poly) => {
      m.visible = poly.length >= 3;
      if (!m.visible) return;
      const pos = [], index = [];
      for (const [x, z] of poly) pos.push(x, 0, z);
      for (let i = 1; i < poly.length - 1; i++) index.push(0, i + 1, i);
      m.geometry.dispose();
      m.geometry = new THREE.BufferGeometry();
      m.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      m.geometry.setIndex(index);
    };
    const carries = gaps.map(() => null);
    let last = "";           // what the shadow was last worked out for: the flame's place, and the stone's
    const cast = (F, set, corners, tall, base = 0) => {
      const key = F ? `${F.x.toFixed(2)} ${F.y.toFixed(2)} ${F.z.toFixed(2)} ${set} ${corners.map(c => `${c[0].toFixed(2)} ${c[1].toFixed(2)}`).join(" ")}` : "";
      if (key === last) return;
      last = key;
      carries.fill(null);
      if (!F || F.y < 0.3) { for (const m of lying) m.visible = false; for (const o of over) { o.mesh.visible = false; o.ink.opacity = 0; } return; }
      // every corner of the stone's top, and of its underside, carried along the flame's ray down to the floor (never further
      // than the shadow reaches)
      const pts = [];
      for (const k of [F.y / Math.max(0.08, F.y - tall), F.y / Math.max(0.08, F.y - base)]) {
        for (const [x, z] of corners) {
          let dx = (x - F.x) * k, dz = (z - F.z) * k;
          const d = Math.hypot(dx, dz);
          if (d > SHADOW.reach) { dx *= SHADOW.reach / d; dz *= SHADOW.reach / d; }
          pts.push([F.x + dx, F.z + dz]);
        }
      }
      const whole = hull(pts);
      floors.forEach((b, i) => fill(lying[i], inBox(whole, b)));
      gaps.forEach((gap, i) => {
        const o = over[i], b = gap.box, poly = inBox(whole, b), a = gap.across === "x" ? 0 : 1;   // a: the way across (0: along x, 1: along z)
        fill(o.mesh, poly);
        // where the shadow touches each of the gap's two edges; what both have in common is a straight way over
        const at = (edge) => { const v = poly.filter(p => Math.abs(p[a] - edge) < 1e-6).map(p => p[1 - a]); return v.length >= 2 ? [Math.min(...v), Math.max(...v)] : null; };
        const p = a ? at(b.minZ) : at(b.minX), q = a ? at(b.maxZ) : at(b.maxX);
        if (set && p && q && Math.min(p[1], q[1]) - Math.max(p[0], q[0]) >= SHADOW.carries) carries[i] = [Math.max(p[0], q[0]), Math.min(p[1], q[1])];
        o.mat.opacity = carries[i] ? SHADOW.firm : SHADOW.loose;
        o.ink.opacity = carries[i] ? 0.95 : 0;
        if (carries[i]) {
          const segs = [], C = CROSSING;
          poly.forEach((c, j) => { const d = poly[(j + 1) % poly.length]; segs.push(c[0], 0, c[1], d[0], 0, d[1]); });
          // Two rows of short strokes run straight onto the far bank, clear of the parts too narrow to carry.
          const start = a ? b.minZ : b.minX, end = a ? b.maxZ : b.maxX;
          const at = (u, v) => a ? [v, 0, u] : [u, 0, v];
          for (const sign of [-1, 1]) {
            const v = carries[i][sign < 0 ? 0 : 1] - sign * C.inset;
            for (let u = start + C.inset; u < end - C.size; u += C.pitch) segs.push(...at(u, v), ...at(u + C.size, v - sign * C.size));
          }
          pen.setSegs(o.rim, segs);
        }
      });
    };
    return { cast, carries };
  };
  // where the lantern's flame hangs when its staff stands in a ring (at: the ring; north: it hangs on the staff's north
  // side, otherwise on its east side; deep: how far the staff has gone down into the ring)
  const ringFlame = (at, north = true, deep = 0) => new THREE.Vector3(at.x + (north ? 0 : FLAME_OUT), FLAME_HIGH - deep, at.z - (north ? FLAME_OUT : 0));
  // The shadows the Great Lamp's light throws in a room, once it burns: the very shadows the lantern throws from a ring
  // of that room, but for good and in warm light (the lamp does not move, so they stay). floors, gaps: as for shadows(),
  // above. cast(flame, corners, tall, base): flame: where the lantern's flame hangs in that ring (ringFlame); the rest
  // as above. carries: as above. Until the lamp is lit there is nothing of it
  const lampShadows = (g, { floors, gaps }) => {
    const s = shadows(g, { floors, gaps, warm: true });
    return { carries: s.carries, cast: (flame, corners, tall, base = 0) => s.cast(lampLit() ? flame : null, true, corners, tall, base) };
  };
  // A gap is blocks in the walker's way (walking.js): what is left of it beside the ways over it. gap: { box, across } as
  // above; most: how many ways over it there can be at once. lay(ways) sets the blocks, each way [from, to] along the gap
  const gapBlocks = (gap, most = 2) => {
    const blocks = Array.from({ length: most + 1 }, () => ({ box: {} })), b = gap.box, x = gap.across === "x";
    const lay = (ways) => {
      let from = (x ? b.minZ : b.minX) - 1, i = 0;
      for (const [w0, w1] of [...ways].sort((p, q) => p[0] - q[0]).concat([[(x ? b.maxZ : b.maxX) + 1, 0]])) {
        if (w0 > from && i < blocks.length) Object.assign(blocks[i++].box, x ? { minX: b.minX, maxX: b.maxX, minZ: from, maxZ: w0 } : { minX: from, maxX: w0, minZ: b.minZ, maxZ: b.maxZ });
        from = Math.max(from, w1);
      }
      for (; i < blocks.length; i++) Object.assign(blocks[i].box, { minX: b.minX, maxX: b.minX, minZ: b.maxZ + 900, maxZ: b.maxZ + 900 });   // not needed: set aside, far from every way
    };
    lay([]);
    return { blocks, lay };
  };
  // a slab in the floor that gives under a step. at: where ([x, z]). set(down): how far it has gone down (0..1); under(p): a
  // step at p is on it
  const pressSlab = (at, S = PRESS) => {
    const group = new THREE.Group(), h = S.size / 2;
    group.add(new THREE.Mesh(new THREE.BoxGeometry(S.size, S.rise, S.size), flat(STONE.block)), lines(boxEdges(-h, h, -S.rise / 2, S.rise / 2, -h, h), inkLine(STONE.drawn, 1.6, { over: 0, wob: 0.4, opacity: 0.7 })));
    const set = (down) => group.position.set(at[0], S.rise / 2 * (1 - THREE.MathUtils.clamp(down, 0, 1)) + 0.012, at[1]);
    set(0);
    return { group, set, under: (p) => !!p && Math.hypot(p.x - at[0], p.z - at[1]) < S.near };
  };
  // a bridge of stone over a gap that is crossed going north: across from x, it comes out of the gap's far wall (at z = far),
  // just under the floor, until it rests on the near edge (z = near). set(out): how far it is out (0..1); way: where it
  // can be walked, [from, to] along the gap
  const stoneBridge = (x, near, far, B = BRIDGE) => {
    const long = near - far + B.over, group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(B.wide, B.thick, long), [flat(STONE.side), flat(STONE.side), flat(STONE.block), flat(STONE.side), flat(STONE.back), flat(STONE.back)]));
    group.add(lines(boxEdges(-B.wide / 2, B.wide / 2, -B.thick / 2, B.thick / 2, -long / 2, long / 2), inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.7 })));
    // what of it is still in the far wall is not drawn: only what has come out over the gap
    const outOnly = [new THREE.Plane(new THREE.Vector3(0, 0, 1), -far)];
    group.traverse(o => { for (const m of [].concat(o.material || [])) m.clippingPlanes = outOnly; });
    const set = (out) => group.position.set(x, -B.thick / 2 - 0.012, far - long / 2 + smooth(out) * long - 0.02);
    set(0);
    return { group, set, way: [x - B.wide / 2, x + B.wide / 2] };
  };
  // the two together, put into a room's group g: step on the slab (at slab: [x, z]) and the bridge slides out, for good.
  // isOut: it is out already (the saved game says so); done(): called once, as the slab is stepped on (to save it).
  // way(): where the bridge can be walked once it is out (null before); frame(dt, walker) every frame
  const slabBridge = (g, { slab: at, x, near, far, isOut, done }) => {
    const slab = pressSlab(at), bridge = stoneBridge(x, near, far);
    g.add(slab.group, bridge.group);
    let out = isOut ? 1 : 0, sliding = false;   // how far the bridge is out (0..1), and whether it is on its way
    const show = () => { bridge.set(out); slab.set(out * 6); };   // the slab goes down under the foot
    show();
    return {
      way: () => (out >= 1 ? bridge.way : null),
      frame: (dt, walker) => {
        if (!sliding && out < 1 && slab.under(walker)) { sliding = true; done(); sounds.grind(); }
        if (sliding) { out = reduceMotion ? 1 : Math.min(1, out + dt / BRIDGE.time); if (out >= 1) sliding = false; show(); }
      },
    };
  };


  /* ---------- the arch that stands free in a room, and the doorway its shadow is on the wall behind it ---------- */
  // the arch's two outlines, seen from the south with the middle of its foot at 0, 0: the stone, and the opening in it
  const archOuter = () => { const w = ARCH.wide / 2 + ARCH.pier, A = ARCH; return [[-w, 0], [-w, A.tall + 0.1], [0, A.tall + A.peak + A.over], [w, A.tall + 0.1], [w, 0]]; };
  const archInner = () => { const w = ARCH.wide / 2, A = ARCH; return [[-w, 0], [-w, A.tall], [0, A.tall + A.peak], [w, A.tall], [w, 0]]; };
  const outlineSegs = (pts, z = 0) => { const segs = []; for (let i = 1; i < pts.length; i++) segs.push(pts[i - 1][0], pts[i - 1][1], z, pts[i][0], pts[i][1], z); return segs; };
  // The cut of the keystone and the pairs of joints under it repeat in the shadow when it opens.
  const archCuts = (z) => {
    const w = ARCH.wide / 2, segs = keyCut(z);
    for (const s of [-1, 1]) for (const y of [ARCH.tall - 0.1, ARCH.tall - 0.23, 0.42, 0.29]) segs.push(s * w, y, z, s * (w + ARCH.pier), y, z);
    return segs;
  };
  const shapeOf = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  // the arch itself: cut stone, its opening toward you. Returns its group (the middle of its foot at the group's own 0, 0, 0)
  // and what a click on it hits
  const standingArch = () => {
    const group = new THREE.Group(), stone = shapeOf(archOuter());
    stone.holes.push(new THREE.Path(archInner().map(([x, y]) => new THREE.Vector2(x, y))));
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(stone, { depth: ARCH.deep, bevelEnabled: false }), [flat(STONE.block), flat(STONE.side)]);
    body.position.z = -ARCH.deep / 2;
    const front = ARCH.deep / 2 + 0.02;
    group.add(body, lines([...outlineSegs(archOuter(), front), ...outlineSegs(archInner(), front), ...archCuts(front)], inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.6 })));
    return { group, body };
  };
  // where the arch is in the walker's way: its two piers (the opening between them can be walked through). at: [x, z]
  const archPiers = () => {
    const piers = [{ box: {} }, { box: {} }];
    const stand = (x, z) => piers.forEach((p, i) => { const s = i ? 1 : -1, x0 = x + s * ARCH.wide / 2, x1 = x0 + s * ARCH.pier; Object.assign(p.box, { minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: z - ARCH.deep / 2, maxZ: z + ARCH.deep / 2 }); });
    return { piers, stand };
  };
  // The shadow the arch throws from the lantern's flame on a wall that faces south (at z = wall, from x = from to x = to),
  // put into a room's group g. It is the arch's own shape, grown about the flame: the stone's shadow, and in it the opening.
  // cast(F, set, x, z): F the flame (null: no lantern here), set: the lantern stands in a ring, x, z: where the arch stands.
  // While the lantern stands still and the opening's shadow is about as big as a doorway and lies on the wall whole, it is a
  // doorway: door() then says where ({ x: its middle, half: half its width }), otherwise null
  // warm: it is the Great Lamp's light that throws it (lampShadows, above): its line is drawn in that light's colour
  const archShadow = (g, { wall, from, to, warm = false }) => {
    const keep = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Plane(new THREE.Vector3(1, 0, 0), -from), new THREE.Plane(new THREE.Vector3(-1, 0, 0), to)];   // nothing of it under the floor or past the wall's ends
    const onWall = { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffsetFactor: -2, polygonOffsetUnits: -2, clippingPlanes: keep };
    const stoneMat = flat(STONE.dark, { ...onWall, opacity: 0 }), holeMat = flat(STONE.dark, { ...onWall, opacity: 0 });
    const stone = shapeOf(archOuter());
    stone.holes.push(new THREE.Path(archInner().map(([x, y]) => new THREE.Vector2(x, y))));
    const group = new THREE.Group(), hole = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(archInner())), holeMat);
    const ink = inkLine(warm ? WARM.light : STONE.drawn, ARCH_SHADE.pen, { over: 0, wob: 0.4, opacity: 0 });
    ink.clippingPlanes = keep;
    const rim = lines([...outlineSegs(archInner(), 0.01), ...archCuts(0.01)], ink);
    hole.userData.past = true;   // clicked even where the lantern stands before it ("pick" in scene.js)
    group.add(new THREE.Mesh(new THREE.ShapeGeometry(stone), stoneMat), hole, rim);
    group.visible = false;
    g.add(group);
    let door = null, last = "";
    const cast = (F, set, x, z) => {
      const key = F ? `${F.x.toFixed(2)} ${F.y.toFixed(2)} ${F.z.toFixed(2)} ${set} ${x.toFixed(2)} ${z.toFixed(2)}` : "";
      if (key === last) return;
      last = key;
      door = null;
      group.visible = !!F && F.y > 0.3 && F.z > z + 0.6;   // the flame is before the arch, on your side of it
      if (!group.visible) return;
      // everything of the arch is carried along the flame's ray to the wall: it grows by m about the flame
      const m = (F.z - wall) / (F.z - z), mid = F.x + (x - F.x) * m, half = ARCH.wide / 2 * m, fit = half / (DOORWAY.wide / 2);
      group.position.set(mid, F.y * (1 - m), wall + 0.03);
      group.scale.set(m, m, 1);
      if (set && fit >= ARCH_SHADE.fits[0] && fit <= ARCH_SHADE.fits[1] && mid - half * 1.4 > from && mid + half * 1.4 < to) door = { x: mid, half };
      stoneMat.opacity = door ? ARCH_SHADE.firm : ARCH_SHADE.loose[0];
      holeMat.opacity = door ? 1 : ARCH_SHADE.loose[1];
      ink.opacity = door ? 0.95 : 0;
    };
    return { cast, door: () => door, hole };
  };

  /* ---------- what burns warm: a flame, and the spark that carries one over ---------- */
  // a flame, `tall` high, standing on its foot at the group's own 0, 0, 0 and facing south (the lens always looks north):
  // the flame, its pale heart, and a few short rays round it. frame(t, k): k says how much it burns (0: out .. 1). It
  // sways and stretches as it burns; for those who asked for less motion it stands still
  const flame = (tall, seed = 0) => {
    const group = new THREE.Group(), w = tall * 0.3;
    const drop = (h, half) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(half * 1.7, h * 0.12, half * 0.9, h * 0.6, 0, h); s.bezierCurveTo(-half * 0.9, h * 0.6, -half * 1.7, h * 0.12, 0, 0); return new THREE.ShapeGeometry(s, 8); };
    const side = { side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: false };
    const outerMat = flat(WARM.flame, side), heartMat = flat(WARM.heart, side), rayInk = inkLine(WARM.light, 1.5, { over: 0, wob: 0.4, opacity: 0 });
    const outer = new THREE.Mesh(drop(tall, w), outerMat), heart = new THREE.Mesh(drop(tall * 0.55, w * 0.5), heartMat), rays = [];
    heart.position.set(0, tall * 0.04, 0.01);
    for (let i = 0; i < FLAME.rays; i++) { const a = -0.5 + (i / (FLAME.rays - 1)) * (Math.PI + 1), r0 = tall * (0.75 + (i % 2) * 0.08), r1 = r0 + tall * (i % 2 ? 0.2 : 0.34); rays.push(Math.cos(a) * r0, tall * 0.4 + Math.sin(a) * r0, 0, Math.cos(a) * r1, tall * 0.4 + Math.sin(a) * r1, 0); }
    group.add(outer, heart, lines(rays, rayInk));
    outer.renderOrder = heart.renderOrder = 2;   // over what stands behind it, as light is
    return {
      group,
      frame: (t, k = 1) => {
        group.visible = k > 0.01;
        outerMat.opacity = heartMat.opacity = Math.min(1, k * 1.4);
        rayInk.opacity = 0.8 * k;
        const a = t * FLAME.pace + seed, live = reduceMotion ? 0 : 1;
        outer.scale.set(k * (1 - FLAME.stretch * 0.5 * live * Math.sin(a * 1.3)), k * (1 + FLAME.stretch * live * Math.sin(a * 1.3)), 1);
        outer.rotation.z = FLAME.sway * live * Math.sin(a * 0.7) + FLAME.sway * 0.5 * live * Math.sin(a * 1.9 + 1);
        heart.scale.copy(outer.scale);
        heart.rotation.z = outer.rotation.z * 0.6;
      },
    };
  };
  // the spark that carries a flame over: a small warm star that flies in a low bow from one place to another. It is put
  // into `into` (a group that may itself be moved about: the places are given as they lie in the world). fly(from, to,
  // done): send it; done is called as it arrives (at once, for those who asked for less motion). frame(dt) every frame
  const spark = (into) => {
    const S = SPARK.size, star = lines([-S, 0, 0, S, 0, 0, 0, -S, 0, 0, S, 0, -S * 0.5, -S * 0.5, 0, S * 0.5, S * 0.5, 0, -S * 0.5, S * 0.5, 0, S * 0.5, -S * 0.5, 0], inkLine(WARM.light, 1.8, { over: 0, wob: 0.2 }));
    star.add(new THREE.Mesh(new THREE.CircleGeometry(S * 0.4, 10), flat(WARM.heart, { polygonOffset: false })));
    star.visible = false;
    star.renderOrder = 3;
    into.add(star);
    let flying = null;   // { t, from, to, done } while it is on its way
    return {
      busy: () => !!flying,
      fly: (from, to, done) => { if (flying) return; if (reduceMotion) { done(); return; } flying = { t: 0, from: from.clone(), to: to.clone(), done }; },
      frame: (dt) => {
        if (!flying) return;
        const k = Math.min(1, (flying.t += dt) / SPARK.time), e = smooth(k);
        star.visible = true;
        star.position.lerpVectors(flying.from, flying.to, e);
        star.position.y += Math.sin(k * Math.PI) * SPARK.bow;
        into.worldToLocal(star.position);
        star.rotation.z += dt * 5;
        star.scale.setScalar(1 - 0.4 * e);
        if (k >= 1) { const done = flying.done; flying = null; star.visible = false; done(); }
      },
    };
  };

  // the wall on your side of a room, shown cut through (nearWall in kit.js), in this stone: from x0 to x1 at z, its doorways
  // at the given places across (or { x, wide } for one of another width), the side walls `tall` high (these rooms have no ceiling), the floor running on by `apron`
  const nearWall = ({ x0, x1, z, doors, tall, apron }) => kit.nearWall({ x0, x1, z, doors: doors.map(d => typeof d === "number" ? { x: d, wide: WAY.wide } : d), sides: [[[x0, 0], [x0, tall]], [[x1, 0], [x1, tall]]], apron, cut: STONE.dark, ink: STONE.carve, strength: NEAR_VEIL });

  return { quad, seamInk, courses, doorFill, doorSegs, ring, shadows, gapBlocks, pressSlab, stoneBridge, slabBridge, standingArch, archPiers, archShadow, nearWall, lampLit, ringFlame, lampShadows, flame, spark };
};
