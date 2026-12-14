/* ------------------------------------------------------------------
   THE CISTERN — the heart of the Tide Halls: the tall hall that holds
   the temple's water, and that every way through it comes back to.

   A tall hall of cut blocks, seen cut open from the south. In its
   floor lies a basin, full to the brim. On the back wall two
   galleries stand out, one over the other; the strip of floor under
   them is the lowest of the three. In the basin, against the
   galleries' face, a slab of pale pumice lies between two rails that
   run up past both galleries: the float. Beside it an iron shaft
   stands up the face, with a tide wheel on every gallery.

   A click on a wheel sends the wanderer to it and turns it: the
   water goes one level on (the wedge over each wheel shows which
   way). At low water it stands in the basin only, and the float lies
   level with the floor. At half water it stands under the middle
   gallery, and the float lies level with that. Whoever stands on the
   float when the wheel is turned is carried along and walks off it
   onto the gallery; whoever stands on the floor stays there, and the
   water closes over it: nothing harms it. A wheel is in reach from
   every place, so every level can be undone.

   At first the water reaches half and no higher: the top gallery is
   seen and not reached. The doorway on the middle gallery leads into
   the east wing, the Lock (tidelock.js): click it, or walk into it.
   At the Lock's end is the spill. Once it runs, water falls from an
   opening high in this hall's east wall, and the wheels send the
   water one level higher: the float then lies level with the top
   gallery. The doorway up there leads into the west wing, the Float
   Stair (tidefloats.js). Beside it, in the back wall over the top
   gallery, is the window: a great round opening that looks north
   into the open sea, at the sea's bed falling away and the
   mountain's roots. There is nothing to do at it. It is the view.

   A chain hangs from an iron arm high on the west wall down into the
   basin. It holds the grating in the basin's floor. At the Float
   Stair's end is the windlass that hauls it: from then on the
   grating stands lifted in the basin, and the dark under it is open:
   the way down into the deep chamber (tidedeep.js). It is taken from
   the floor at the basin's west rim, while the water stands low:
   click the opening, or walk into it from the rim, and the wanderer
   climbs down into the basin and into the dark.

   The lens never follows a height, so the hall does: it sinks by as
   much as the wanderer has risen (`frame`), as the Sill does.

   The pale patch on the floor is the way back to the Sill's ledge.
   It is bare: plain shapes and the joints of the stone, to judge the
   place by. With reduced motion the water stands at its new level at
   once, and the float with it.
------------------------------------------------------------------- */
import { makeReef } from "./tidereef.js";
import * as THREE from "three";
import { DOORWAY } from "./lampkit.js";
import { HALL, WAY, TIDE, WHEEL, FLOAT, makeTideKit } from "./tidekit.js";

/* tweak freely */
const AWAY = { east: -2.5, north: 14 };   // where the hall lies from the doorway that leads to it: its middle this far east (less than 0: west), and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 22, deep: 15, tall: 14.4, apron: 30 };   // the hall: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6, edge: 0.5 };   // how far the walker keeps from the side walls, from the back wall, from the way back, and from a gallery's edge
const ENTRY = { x: 2.5 };      // the way back to the Sill: how far east of the hall's middle it lies
const GALLERY = { deep: 3.8, rise: 4.4, thick: 0.45 };   // the galleries on the back wall: how far they stand out from it, how far each lies over the one below, and how thick their slabs are
// the basin in the floor: how far from the west wall it begins, how far past the float's east edge it ends, how far toward
// you it reaches from the galleries' face, and how deep it is drawn (nobody walks in it)
const POOL = { west: 1.8, east: 0.3, deep: 6.4, drawn: 1.2 };
// the float: how far east of the hall's middle its own middle lies (less than 0: west), its width, its depth, the gap
// between it and the galleries' face, and how far the walker keeps from its edges while it is off the floor
const PAD = { x: -3.6, wide: 3.2, deep: 2.8, gap: 0.06, keep: 0.4 };
const RAILS = { in: 0.5, wide: 0.14, over: 1.2 };   // the two rails up the galleries' face: how far inside the float's edges they stand, their width, and how far they stand up over the top gallery
const SHAFT = { east: 0.85, thick: 0.12, over: 0.8 };   // the shaft the wheels hang on: how far east of the float's edge it stands, its thickness, and how far it stands up over the top wheel's hub
// where the wanderer stands to turn a wheel, each as [east of the shaft, toward you from the galleries' face]: on the
// floor or on a gallery (behind the wheel), and on the float
const STAND = { gallery: [1.25, -0.9], float: [-1.3, 1] };
const DOORS = { mid: 7.6, top: -9.2, step: 0.9 };   // the doorways in the back wall, each how far east of the hall's middle: the east wing's on the middle gallery, the west wing's on the top one; and how far before a doorway the wanderer stands to go through it
const REACH = [1, 2];          // the highest level the water reaches (0 low, 1 half, 2 high): before the spill runs, and once it does
// the spill, high in the east wall: how far toward you from the galleries' face its opening lies, how high over the top
// gallery's floor, the opening's width and height, how many strokes of falling water are drawn, and how fast they fall
const SPOUT = { from: 3.4, over: 1.6, wide: 1.6, tall: 0.9, strokes: 7, pace: 5 };
// the grating in the basin's floor and its chain: how far east of the hall's middle the grating's middle lies (less than
// 0: west), how far toward you from the galleries' face it begins, its width (it is square), how many bars it has, how
// thick they are, how far it swings up once the chain is hauled (radians; its hinge is on the side away from you), how
// high over the top gallery's floor the iron arm on the west wall holds the chain, and how thick arm and chain are drawn
const GRATE = { x: -7.1, from: 1.3, wide: 2.4, bars: 5, bar: 0.09, up: 1.35, over: 4.7, arm: 0.16, chain: 0.07 };
// the way down through the opening under the grating: how far west of the basin's rim the wanderer stands to take it,
// how deep it sinks on its way to the opening's middle (out of sight), and how high over the floor a click on the
// opening still counts
const DOWN = { off: 0.5, drop: 3.1, click: 1.1 };
// the window over the top gallery: how far east of the hall's middle its middle lies, how high over the gallery's floor,
// its radius, the width of its rim of stone, how many stones the rim shows, and how finely its view is cut to the round
const WINDOW = { x: 4.6, over: 2.75, r: 2, rim: 0.32, stones: 14, cols: 40 };
// what the window shows, each by day and by night: the open water, the far sea's bed, the bed nearer by, and the
// mountain's roots; and how strongly the shafts of light from above show
const VIEW = { sea: "light-dark(#a6dcd4, #41699f)", far: "light-dark(#86c3bd, #375d93)", bed: "light-dark(#5f9f9c, #2a4c7e)", root: "light-dark(#3c6c70, #1c3359)", light: 0.4 };
const SETTLE = 14;             // how quickly the hall follows a small step up or down; the higher, the quicker
const FLOORS = ["floor", "mid", "top"];   // what the float lies level with at each level of the water: the floor, the middle gallery, the top one

export const makeTideCistern = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, exitLight, editable, editing, reduceMotion, progress, hash, door, spill, chain } = kit;
  const { quad, solid, courses, doorFill, doorSegs, seamInk, firmInk, nearWall, water: makeWater, wheel: makeWheel, float: makeFloat, tide: makeTide } = makeTideKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, G = GALLERY.rise, T = GALLERY.thick, f = 0.02;
  const x0 = cx - hw, x1 = cx + hw, face = north + GALLERY.deep, zw = south - 0.3, near = south + (editing ? 0 : ROOM.apron), ex = cx + ENTRY.x;
  // the float in the basin, and the basin round it
  const P = PAD, px = cx + P.x, fx0 = px - P.wide / 2, fx1 = px + P.wide / 2, fz0 = face + P.gap, fz1 = fz0 + P.deep;
  const bx0 = x0 + POOL.west, bx1 = fx1 + POOL.east, bz1 = face + POOL.deep, B = POOL.drawn;
  editable({ id: "tide-cistern", label: "Tide Halls: the Cistern (it follows the Sill)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor
  const reef = makeReef(kit, HALL, g, [
    [cx + 3.4, 0.48, north, 1.16, 2.1], [cx + 7.5, 0.48, north, 1.16, 2.1],
    [cx - 8.25, G + 0.52, north, 1.22, 2.05],
    [x0, 1.1, face + 4, 2.65, 8.3, 1], [x1, 1.1, face + 7.7, 2.04, 5.8, -1]
  ]);

  /* ---------- the hall: its floor round the basin, the walls, the two galleries, and the joints of the blocks ---------- */
  const both = { side: THREE.DoubleSide }, floor = flat(HALL.floor, both), side = flat(HALL.side, both), back = flat(HALL.back, both), deep = flat(HALL.deep, both);
  for (const [a, b, c, d] of [[x0, bx0, north, near], [bx1, x1, north, near], [bx0, bx1, north, face], [bx0, bx1, bz1, near]]) g.add(quad([[a, 0, d], [b, 0, d], [b, 0, c], [a, 0, c]], floor));
  // the basin: its four sides and its floor
  g.add(quad([[bx0, -B, face], [bx1, -B, face], [bx1, 0, face], [bx0, 0, face]], deep), quad([[bx0, -B, bz1], [bx1, -B, bz1], [bx1, 0, bz1], [bx0, 0, bz1]], deep));
  for (const x of [bx0, bx1]) g.add(quad([[x, -B, bz1], [x, -B, face], [x, 0, face], [x, 0, bz1]], deep));
  g.add(quad([[bx0, -B, bz1], [bx1, -B, bz1], [bx1, -B, face], [bx0, -B, face]], deep));
  g.add(quad([[x0, 0, north], [x1, 0, north], [x1, H, north], [x0, H, north]], back));
  for (const x of [x0, x1]) g.add(quad([[x, 0, near], [x, 0, north], [x, H, north], [x, H, near]], side));
  const joints = [], firm = [];
  for (const s of [-1, 1]) {
    const x = cx + s * hw;
    joints.push(...courses([x, south], [x, north], H, { out: [-s * f, 0], seed: 3 }));
    firm.push(x, f, south, x, f, north, x, 0, north + f, x, H, north + f);
  }
  firm.push(x0, f, north + f, x1, f, north + f, ...[[bx0, face, bx1, face], [bx1, face, bx1, bz1], [bx1, bz1, bx0, bz1], [bx0, bz1, bx0, face]].flatMap(([a, b, c, d]) => [a, f, b, c, f, d]));   // the foot of the back wall, and the basin's rim
  // a gallery: its top, its face and its underside, with the lines of its edges; the wall behind it has its joints from
  // the gallery below up to it
  joints.push(...courses([x0, north], [x1, north], G - T, { out: [0, f], seed: 1 }));
  for (const n of [1, 2]) {
    const y = n * G, tall = n === 2 ? H - y : G - T;
    g.add(quad([[x0, y, face], [x1, y, face], [x1, y, north], [x0, y, north]], floor));
    g.add(quad([[x0, y - T, face], [x1, y - T, face], [x1, y, face], [x0, y, face]], back));
    g.add(quad([[x0, y - T, face], [x1, y - T, face], [x1, y - T, north], [x0, y - T, north]], deep));
    joints.push(...courses([x0, north], [x1, north], tall, { y0: y, out: [0, f], seed: 1 + n }));
    firm.push(x0, y, face + f, x1, y, face + f, x0, y - T, face + f, x1, y - T, face + f, x0, y + f, north + f, x1, y + f, north + f);
    for (const x of [x0 + f, x1 - f]) firm.push(x, y + f, face, x, y + f, north, x, y - T, face, x, y, face);
  }
  // the doorways in the back wall: the east wing's on the middle gallery, which leads into the Lock, and the west wing's
  // on the top one, which leads into the Float Stair
  const fills = [[DOORS.mid, G], [DOORS.top, 2 * G]].map(([x, y]) => {
    const way = new THREE.Group(), outline = lines(doorSegs(1), inkLine(HALL.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 })), fill = doorFill(flat(HALL.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    way.position.set(cx + x, y, north + f * 2);
    outline.position.z = f;
    way.add(fill, outline);
    g.add(way);
    return fill;
  });
  fills[0].userData.to = "lock";   // click it to go on
  fills[1].userData.to = "floats";
  /* the window over the top gallery: a round opening in the back wall, and what is seen through it. The view is flat
     shapes cut to the round, one before the other: the open water, the far sea's bed, the mountain's roots coming down
     from the west, the nearer bed falling away to the east, and a few shafts of light from above */
  {
    const W = WINDOW, r = W.r, win = new THREE.Group(), c = (x) => Math.sqrt(Math.max(0, r * r - x * x));
    // everything between the heights lo(u) and hi(u) (u: -1 at the west edge .. 1 at the east; heights in radii), cut to the round
    const band = (lo, hi, color, z) => {
      const pos = [], at = (x) => { const a = Math.max(lo(x / r) * r, -c(x)); return [a, Math.max(a, Math.min(hi(x / r) * r, c(x)))]; };
      for (let i = 0; i < W.cols; i++) {
        const xa = -r + i * 2 * r / W.cols, xb = xa + 2 * r / W.cols, [la, ha] = at(xa), [lb, hb] = at(xb);
        pos.push(xa, la, z, xb, lb, z, xb, hb, z, xa, la, z, xb, hb, z, xa, ha, z);
      }
      win.add(solid(pos, color));
    };
    const all = () => 2, none = () => -2;
    band(none, all, VIEW.sea, 0);
    band(none, (u) => -0.22 + 0.1 * Math.sin(1.3 * u + 0.5) - 0.1 * u, VIEW.far, f);
    band(none, (u) => 0.9 - 1.15 * (u + 1) + 0.07 * Math.sin(6 * u), VIEW.root, f * 2);
    band(none, (u) => -0.6 - 0.2 * u + 0.05 * Math.sin(4 * u + 1), VIEW.bed, f * 3);
    win.add(lines([[0.2, 0.9, -0.05, 0], [0.5, 0.8, 0.3, -0.15], [0.75, 0.55, 0.6, -0.2]].flatMap(([a, b, c2, d]) => [a * r, b * r, f * 4, c2 * r, d * r, f * 4]), inkLine(HALL.water, 2.6, { over: 0, wob: 0.5, opacity: VIEW.light })));
    // its rim of stone, with the joints between the stones
    const rim = new THREE.Mesh(new THREE.RingGeometry(r, r + W.rim, 48), flat(HALL.block)), drawn = [];
    rim.position.z = f * 5;
    for (const q of [r, r + W.rim]) for (let i = 0; i < 48; i++) { const p = (k) => [Math.cos(k / 48 * Math.PI * 2) * q, Math.sin(k / 48 * Math.PI * 2) * q, f * 6]; drawn.push(...p(i), ...p(i + 1)); }
    for (let i = 0; i < W.stones; i++) { const a = (i + 0.5) / W.stones * Math.PI * 2; drawn.push(Math.cos(a) * r, Math.sin(a) * r, f * 6, Math.cos(a) * (r + W.rim), Math.sin(a) * (r + W.rim), f * 6); }
    win.add(rim, lines(drawn, inkLine(HALL.carve, 1.6, { over: 0, wob: 0.4, opacity: 0.7 })));
    win.position.set(cx + W.x, 2 * G + W.over, north + f * 2);
    g.add(win);
  }
  // the spill: an opening high in the east wall. Once the Lock's spill runs, water falls from it to the floor
  const SP = SPOUT, sz0 = face + SP.from, sz1 = sz0 + SP.wide, sy = 2 * G + SP.over, fall = [];
  g.add(quad([[x1 - f * 2, sy, sz1], [x1 - f * 2, sy, sz0], [x1 - f * 2, sy + SP.tall, sz0], [x1 - f * 2, sy + SP.tall, sz1]], flat(HALL.dark, { side: THREE.DoubleSide, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  firm.push(...[[sy, sz0, sy, sz1], [sy, sz1, sy + SP.tall, sz1], [sy + SP.tall, sz1, sy + SP.tall, sz0], [sy + SP.tall, sz0, sy, sz0]].flatMap(([a, b, c, d]) => [x1 - f * 3, a, b, x1 - f * 3, c, d]));
  // (each stroke is drawn once, one unit long, and slid down the wall again and again: frame)
  for (let n = 0; n < SP.strokes; n++) { const z = sz0 + 0.15 + hash(n, 1, 83) * (SP.wide - 0.3), x = x1 - 0.12 - hash(n, 2, 83) * 0.25; fall.push(x, 0, z, x, -0.7 - hash(n, 3, 83) * 0.8, z); }
  const falls = Array.from({ length: 3 }, () => { const l = lines(fall, inkLine(HALL.water, 1.7, { over: 0.1, wob: 0.5, opacity: 0.8 })); g.add(l); return l; });

  /* ---------- the tide: the water, the float between its rails, and the shaft with a wheel on every gallery ---------- */
  // the water's surface at each level: so that the float's top lies level with the floor, with the middle gallery, with
  // the top one. The saved game says where it stands, and where the wanderer was (on)
  const saved = progress.tide && progress.tide.cistern ? progress.tide.cistern : {};
  const tide = makeTide(FLOORS.map((_, n) => n * G - TIDE.free), saved, () => REACH[spill() ? 1 : 0]);
  // the water in the basin, and the water of the hall over the floor
  const basin = makeWater({ x0: bx0, x1: bx1, north: face, south: bz1 }), pool = makeWater({ x0, x1, north, south: zw });
  basin.group.position.y = -B;
  g.add(basin.group, pool.group);
  const pad = makeFloat({ wide: P.wide, deep: P.deep });
  g.add(pad);
  const iron = flat(HALL.iron), ironInk = inkLine(HALL.carve, 1.4, { over: 0, wob: 0.3, opacity: 0.6 }), ironEdges = [];
  const bar = (x, wide, y0, y1, thick) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(wide, y1 - y0, thick), iron);
    m.position.set(x, (y0 + y1) / 2, face + thick / 2);
    ironEdges.push(...boxEdges(x - wide / 2, x + wide / 2, y0, y1, face, face + thick));
    return m;
  };
  for (const x of [fx0 + RAILS.in, fx1 - RAILS.in]) g.add(bar(x, RAILS.wide, -B, 2 * G + RAILS.over, 0.05));
  // the wheels hang where a hand reaches them: over the floor and over each gallery
  const shaftX = fx1 + SHAFT.east, hubs = FLOORS.map((_, n) => n * G + WHEEL.high);
  const wheels = hubs.map((y, i) => { const w = makeWheel(i); w.group.position.set(shaftX, y, face + SHAFT.thick + 0.06); g.add(w.group); return w; });
  g.add(bar(shaftX, SHAFT.thick, 0, hubs[2] + SHAFT.over, SHAFT.thick));
  /* the grating in the basin's floor, west of the float: a square of iron bars over a dark opening, hinged on the side
     away from you. A chain holds its near edge: it comes out of the west wall high up, runs along an iron arm and
     hangs down from the arm's end. Once the windlass at the Float Stair's end is turned (`chain`), the grating
     stands swung up in the basin */
  const R = GRATE, rx0 = cx + R.x - R.wide / 2, rx1 = rx0 + R.wide, rz0 = face + R.from, rz1 = rz0 + R.wide, armY = 2 * G + R.over;
  g.add(quad([[rx0, -B + f, rz1], [rx1, -B + f, rz1], [rx1, -B + f, rz0], [rx0, -B + f, rz0]], flat(HALL.dark, { side: THREE.DoubleSide, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  const grate = new THREE.Group();
  for (let i = 0; i < R.bars; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(R.bar, R.bar, R.wide), iron); m.position.set(-R.wide / 2 + i * R.wide / (R.bars - 1), 0, R.wide / 2); grate.add(m); }
  for (const z of [0, R.wide / 2, R.wide]) { const m = new THREE.Mesh(new THREE.BoxGeometry(R.wide + R.bar, R.bar, R.bar), iron); m.position.set(0, 0, z); grate.add(m); }
  grate.add(lines(boxEdges(-R.wide / 2, R.wide / 2, 0, 0, 0, R.wide), ironInk));
  grate.position.set((rx0 + rx1) / 2, -B + R.bar, rz0);
  g.add(grate);
  // the arm on the west wall, the dark hole the chain comes out of, and the chain along the arm
  const arm = new THREE.Mesh(new THREE.BoxGeometry((rx0 + rx1) / 2 - x0 + 0.2, R.arm, R.arm), iron), along = new THREE.Mesh(new THREE.BoxGeometry((rx0 + rx1) / 2 - x0, R.chain, R.chain), iron);
  arm.position.set((x0 + (rx0 + rx1) / 2 + 0.2) / 2, armY, rz1);
  along.position.set((x0 + (rx0 + rx1) / 2) / 2, armY + R.arm / 2 + R.chain / 2, rz1);
  g.add(arm, along, quad([[x0 + f * 2, armY - 0.25, rz1 + 0.4], [x0 + f * 2, armY - 0.25, rz1 - 0.4], [x0 + f * 2, armY + 0.55, rz1 - 0.4], [x0 + f * 2, armY + 0.55, rz1 + 0.4]], flat(HALL.dark, { side: THREE.DoubleSide, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  ironEdges.push(...boxEdges(x0, (rx0 + rx1) / 2 + 0.2, armY - R.arm / 2, armY + R.arm / 2, rz1 - R.arm / 2, rz1 + R.arm / 2));
  // the chain that hangs from the arm's end to the grating's near edge: drawn one unit long and laid between the two
  const hung = new THREE.Mesh(new THREE.BoxGeometry(R.chain, 1, R.chain), iron), tip = new THREE.Vector3((rx0 + rx1) / 2, armY, rz1), upright = new THREE.Vector3(0, 1, 0);
  g.add(hung);
  let lifted = null;
  const hang = (is) => {
    if (is === lifted) return;
    lifted = is;
    const swing = is ? R.up : 0, held = new THREE.Vector3(tip.x, -B + R.bar + Math.sin(swing) * R.wide, rz0 + Math.cos(swing) * R.wide), way = tip.clone().sub(held);
    grate.rotation.x = -swing;
    hung.scale.y = way.length();
    hung.position.copy(held).addScaledVector(way, 0.5);
    hung.quaternion.setFromUnitVectors(upright, way.normalize());
  };
  g.add(lines(ironEdges, ironInk));
  // what a click on the opening hits, once the grating is lifted: the room over it (the opening itself lies under the floor)
  const downHit = new THREE.Mesh(new THREE.BoxGeometry(R.wide, B + DOWN.click, R.wide));
  downHit.position.set((rx0 + rx1) / 2, (DOWN.click - B) / 2, (rz0 + rz1) / 2);
  downHit.visible = false;
  downHit.userData.to = "deep";   // click it to go down
  g.add(downHit);

  /* ---------- where the wanderer can walk: on the floor round the basin, on the float, or on a gallery ---------- */
  // (a game that was left in here is picked up where the wanderer stood; whoever comes in afresh stands on the floor)
  const left = progress.inside === "cistern" && progress.walker ? progress.walker : null;
  const inPad = (at) => at.x > fx0 && at.x < fx1 && at.z > face && at.z < fz1;
  let on = !left ? "floor" : (saved.on === "mid" || saved.on === "top") && left.z < face ? saved.on : saved.on === "float" && inPad(left) ? "float" : "floor", stood = 0;
  const box = {}, blocks = [{ box: {} }, { box: {} }, { box: {} }, { box: {} }], K = KEEP, e = 0.05, away = { minX: x0 - 1, maxX: x0 - 1, minZ: south + 900, maxZ: south + 900 };
  const onFloor = { minX: x0 + K.side, maxX: x1 - K.side, minZ: north + K.back, maxZ: south - K.front };
  const onPad = { minX: fx0 + P.keep, maxX: fx1 - P.keep, minZ: fz0 + P.keep, maxZ: fz1 - P.keep };
  const onGallery = { minX: x0 + K.side, maxX: x1 - K.side, minZ: north + K.back, maxZ: face - K.edge };
  const top = () => tide.at() + TIDE.free;                       // the float's top
  const lies = () => (tide.moving() ? -1 : tide.level());       // which floor the float lies level with just now (none while the water moves)
  const lay = () => {
    const at = lies(), low = on === "floor" || (on === "float" && at === 0), level = !low && at > 0 && (on === "float" || on === FLOORS[at]);
    Object.assign(box, low ? onFloor : level ? { ...onGallery, maxZ: onPad.maxZ } : on === "float" ? onPad : onGallery);
    // (the walker keeps a little off every block by itself: these end just outside the float's edges)
    // on the floor the basin is in the way: west of the float, east of it, toward you from it, and where the float lies
    // unless it lies level with the floor. On a gallery with the float level with it, two blocks stand for the drop to
    // either side of the float
    const [a, b, c, d] = low ? [{ minX: bx0, maxX: fx0 - e, minZ: face, maxZ: bz1 }, { minX: fx1 + e, maxX: bx1, minZ: face, maxZ: bz1 }, { minX: fx0 - e, maxX: fx1 + e, minZ: fz1 + e, maxZ: bz1 }, at === 0 ? away : { minX: fx0 - e, maxX: fx1 + e, minZ: face, maxZ: fz1 + e }]
      : level ? [{ minX: x0 - 1, maxX: fx0 - e, minZ: face - K.edge + 0.45, maxZ: south }, { minX: fx1 + e, maxX: x1 + 1, minZ: face - K.edge + 0.45, maxZ: south }, away, away] : [away, away, away, away];
    Object.assign(blocks[0].box, a); Object.assign(blocks[1].box, b); Object.assign(blocks[2].box, c); Object.assign(blocks[3].box, d);
  };
  const height = () => (on === "float" ? top() : FLOORS.indexOf(on) * G);   // how high over the hall's floor the wanderer stands
  const show = (t = 0) => {
    const y = tide.at(), k = tide.turned();
    basin.set(B + Math.min(y, 0), y < 0.02);   // the basin is full; its surface is the water's own until the hall's water stands over it
    pool.set(Math.max(y, 0));
    pad.position.set(px, top() - FLOAT.thick, (fz0 + fz1) / 2);
    for (const w of wheels) { w.turn(k); w.next(tide.up()); }
    // the spill's water falls from its opening down to the hall's water, or to the floor
    const drop = sy - Math.max(y, 0);
    falls.forEach((l, n) => { l.visible = spill(); l.position.y = sy - (reduceMotion ? n / 3 : (t * SPOUT.pace / drop + n / 3) % 1) * drop; });
    hang(chain());
    downHit.userData.off = !chain();
    g.position.y = -stood;
  };
  stood = height();
  lay();
  show();

  const exit = exitLight({ cx: ex, z: zw, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  g.add(nearWall({ x0, x1, z: zw, doors: [ex], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seamInk()), lines(firm, firmInk()));

  const spot = ([east, toward]) => new THREE.Vector3(shaftX + east, 0, face + toward);
  return {
    group: g,
    meshes: [exit.mesh, ...fills, downHit, ...wheels.map(w => w.hit)],   // what can be clicked here: the way back, the doorways into the Lock and into the Float Stair, the opening under the lifted grating, and the wheels
    obstacles: blocks,
    dark: true,                      // under the sea's bed: the rock's dark behind the picture, whatever the hour (scene.js)
    box,
    entry: new THREE.Vector3(ex, 0, south - 2),
    wings: new THREE.Vector3(ex, 0, south + 1.5),
    wide: WAY.wide / 2,
    shut: () => !(on === "floor" || (on === "float" && lies() === 0)),   // the way back is on the floor: not from the float in the air, nor from a gallery
    // the tide wheels: where the wanderer stands to turn the one at its own height, how near that place it must come,
    // and the turn itself (false while the water is still moving)
    wheel: { stand: () => spot(on === "float" ? STAND.float : STAND.gallery), near: WHEEL.near, turn: () => tide.turn() },
    // the doorway on the middle gallery, into the Lock: where the wanderer stands before it, the middle of its foot,
    // half its width, and whether the wanderer is up there to go through it
    midDoor: { step: new THREE.Vector3(cx + DOORS.mid, 0, north + DOORS.step), at: new THREE.Vector3(cx + DOORS.mid, 0, north), half: DOORWAY.wide / 2, isOpen: () => on === "mid" },
    // the doorway on the top gallery, into the Float Stair: the same of it
    topDoor: { step: new THREE.Vector3(cx + DOORS.top, 0, north + DOORS.step), at: new THREE.Vector3(cx + DOORS.top, 0, north), half: DOORWAY.wide / 2, isOpen: () => on === "top" },
    // the way down through the opening under the grating, into the deep chamber: where the wanderer stands at the basin's
    // west rim, the opening's middle, half its width, whether it is open (the grating lifted, the wanderer on the floor,
    // the water low and at rest), and how high the wanderer stands on the way: it sinks into the basin and the opening
    deepDoor: {
      step: new THREE.Vector3(bx0 - DOWN.off, 0, (rz0 + rz1) / 2), at: new THREE.Vector3((rx0 + rx1) / 2, 0, (rz0 + rz1) / 2), half: R.wide / 2,
      isOpen: () => chain() && on === "floor" && lies() === 0,
      rise: (p) => { const k = THREE.MathUtils.clamp((p.x - bx0) / ((rx0 + rx1) / 2 - bx0), 0, 1); return -DOWN.drop * k * k * (3 - 2 * k); },
    },
    // the wanderer comes in (at: "floor", "mid" or "top"): from the Sill and from the deep chamber it stands on the floor, from the Lock on the
    // middle gallery, from the Float Stair on the top one
    arrive: (at) => { on = at; stood = height(); lay(); show(); },
    // what the saved game keeps of it: the water's level, which way the wheel last sent it, and where the wanderer stands
    saved: () => ({ level: tide.level(), dir: tide.dir(), on }),
    state: () => ({ level: tide.level(), up: tide.up(), moving: tide.moving(), water: +tide.at().toFixed(2), on, high: +stood.toFixed(2) }),   // for the debug window and the checks
    // every frame, while you are in it (walker: where the wanderer is)
    frame: (dt, t, walker) => {
      if (!g.visible) return;
      tide.frame(dt);
      // where the wanderer stands: it steps onto the float from the floor or the gallery the float lies level with,
      // and off it again there
      const at = lies();
      if (on === "float" && at >= 0 && walker.z < face) on = FLOORS[at];
      else if (at >= 0 && on === FLOORS[at] && inPad(walker)) on = "float";
      lay();
      // the hall sinks by as much as the wanderer stands high. Carried by the float it follows at once; a small step it
      // follows quickly
      const high = height();
      stood = reduceMotion || (on === "float" && at < 0) || Math.abs(high - stood) > 1 ? high : stood + (high - stood) * (1 - Math.exp(-dt * SETTLE));
      show(t);
      basin.frame(t);
      pool.frame(t);
      reef(t);
      exit.frame(t);
    },
  };
};
