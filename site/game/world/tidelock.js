/* ------------------------------------------------------------------
   THE LOCK — the east wing of the Tide Halls: two chambers with a
   gate between them, as on a canal.

   A hall of cut blocks, seen cut open from the south, with a ledge
   along its back, twice as high as the wanderer. A wall divides it
   in two. The wanderer comes into the west chamber, which is dry.
   The east chamber, behind the wall, stands full of water up to the
   ledge: it cannot be gone into, only seen.

   In the west chamber a float lies before the ledge's face. West of
   it stands a shaft with three tide wheels, as in the Sill. But
   this chamber's own water rises to half and no higher, and at half
   water the float is not yet level with the ledge. East of the float
   stands a second shaft with two smaller wheels on it: sluice
   wheels, each with a small frame over it that shows a gate. They
   hang high: the lower one is in reach from the float at half water
   only. It lifts the gate in the dividing wall, the water of the
   east chamber runs in, and the west chamber fills to the top: the
   float, and whoever stands on it, is carried up to the ledge. The
   upper sluice wheel, in reach from the ledge and from the float up
   there, shuts the gate again, and the water falls back to where the
   tide wheel left it. While the gate is open the tide wheels do not
   turn: the water is held by the chamber behind.

   The ledge runs on behind the east chamber. At its end a third
   sluice wheel hangs on the back wall, beside a trough cut through
   the ledge. It lifts the slab at the trough's mouth, for good: the
   east chamber's water runs through the trough into the wall. That
   is the spill: it feeds the Cistern, whose water reaches its
   highest level from then on (tidecistern.js; scene.js asks
   `spilled`).

   The lens never follows a height, so the hall does: it sinks by as
   much as the wanderer has risen (`frame`), as the Sill does.

   The pale patch on the floor is the way back onto the Cistern's
   middle gallery. It is bare: plain shapes and the joints of the
   stone, to judge the place by. With reduced motion the water stands
   at its new level at once, and gates and slabs with it.
------------------------------------------------------------------- */
import { makeReef } from "./tidereef.js";
import * as THREE from "three";
import { HALL, WAY, TIDE, WHEEL, FLOAT, makeTideKit } from "./tidekit.js";

/* tweak freely */
const AWAY = { east: 2.5, north: 14 };   // where the hall lies from the doorway that leads to it: its middle this far east, and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 25, deep: 13.5, tall: 9.6, apron: 30 };   // the hall: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6, edge: 0.5 };   // how far the walker keeps from the side walls, from the back wall, from the way back, and from the ledge's face and its edge
const ENTRY = { x: -2.5 };       // the way back to the Cistern: how far east of the hall's middle it lies (less than 0: west)
const LEDGE = { deep: 4.8, tall: 4 };   // the ledge along the back: how far it stands out from the back wall, and how high it is
const WALL = { x: 4, thick: 0.7, over: 1.2 };   // the wall between the two chambers: how far east of the hall's middle it stands, its thickness, and how far it stands up over the ledge
// the float: its width, its depth, the gap between it and the ledge's face, and how far the walker keeps from its edges
// while it is off the floor. It lies between the two shafts
const PAD = { wide: 3.2, deep: 2.8, gap: 0.06, keep: 0.4 };
const RAILS = { in: 0.5, wide: 0.14, over: 0.5 };   // the two rails on the ledge's face: how far inside the float's edges they stand, their width, and how far they stand up over the ledge
// the two shafts: how far the sluice shaft stands from the dividing wall and each shaft from the float's edge, their
// thickness, and how far they stand up over their top wheel's hub
const SHAFT = { wall: 0.8, pad: 0.85, thick: 0.12, over: 0.8 };
// where the wanderer stands to turn a wheel, each as [east of the shaft, toward you from the ledge's face]. The tide
// wheels: on the floor, on the float, on the ledge. The sluice wheels: on the float and on the ledge, and (under) where
// one who clicks them from the floor walks to, without reaching them
const STAND = { tide: { floor: [-1, 1], float: [1.3, 1], ledge: [-1.25, -0.9] }, sluice: { under: [0, 1.3], float: [-1.3, 1], ledge: [-1.25, -0.9] } };
// the gate in the dividing wall: how far toward you from the ledge's face it begins, its width, its height, how thick
// its slab is, and how thick the rod is that runs from the sluice shaft to it (it opens as fast as the water rises)
const GATE = { from: 3.5, wide: 2.2, tall: 1.8, thick: 0.14, rod: 0.07 };
// the spill at the ledge's east end: how far east of the hall's middle its wheel hangs on the back wall, how far east of
// the wheel the trough begins, the trough's width, how far the slab at its mouth stands up over the ledge, how far it
// lifts, the seconds that takes, and where the wanderer stands to turn the wheel ([east of it, toward you from the wall])
const SPILL = { x: 9.2, trough: 1.1, wide: 1, slab: 0.4, lift: 0.7, time: 1.2, stand: [-1.25, 1] };
const JERK = { time: 0.35, far: 0.05 };   // a tide wheel that is held by the open gate: for how long it jerks when it is tried, and how far round (turns)
const SETTLE = 14;             // how quickly the hall follows a small step up or down (onto the float as it lies on the floor, and off it); the higher, the quicker
const TIDES = 3;               // the tide wheels are the first three of the hall's wheels (a click carries a wheel's number): then the two sluice wheels of the gate, then the spill's

export const makeTideLock = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, exitLight, editable, editing, reduceMotion, progress, sounds, door } = kit;
  const { quad, courses, doorFill, seamInk, firmInk, nearWall, water: makeWater, wheel: makeWheel, sluice: makeSluice, float: makeFloat, tide: makeTide, smooth } = makeTideKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, L = LEDGE.tall, f = 0.02;
  const x0 = cx - hw, x1 = cx + hw, face = north + LEDGE.deep, zw = south - 0.3, near = south + (editing ? 0 : ROOM.apron), ex = cx + ENTRY.x;
  // from east to west: the dividing wall, the sluice shaft, the float, the tide shaft
  const wx0 = cx + WALL.x - WALL.thick / 2, wx1 = wx0 + WALL.thick, wallTop = L + WALL.over, sluiceX = wx0 - SHAFT.wall;
  const P = PAD, fx1 = sluiceX - SHAFT.pad, fx0 = fx1 - P.wide, px = (fx0 + fx1) / 2, fz0 = face + P.gap, fz1 = fz0 + P.deep, shaftX = fx0 - SHAFT.pad;
  editable({ id: "tide-lock", label: "Tide Halls: the Lock (it follows the Cistern)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor
  const reef = makeReef(kit, HALL, g, [
    [cx - 8.3, L + 0.6, north, 2.02, 2.4], [cx + 5.85, L + 0.6, north, 1.26, 2.9],
    [x0, 0.8, face + 4, 2.3, 5, 1]
  ]);

  /* ---------- the hall: its floor, the ledge along its back, the walls, the wall between the chambers ---------- */
  const both = { side: THREE.DoubleSide }, floor = flat(HALL.floor, both), side = flat(HALL.side, both), back = flat(HALL.back, both), deep = flat(HALL.deep, both);
  g.add(quad([[x0, 0, near], [x1, 0, near], [x1, 0, face], [x0, 0, face]], floor));
  g.add(quad([[x0, 0, face], [x1, 0, face], [x1, L, face], [x0, L, face]], back));           // the ledge's face
  g.add(quad([[x0, L, face], [x1, L, face], [x1, L, north], [x0, L, north]], floor));        // its top
  g.add(quad([[x0, L, north], [x1, L, north], [x1, H, north], [x0, H, north]], back));       // the wall behind it
  for (const x of [x0, x1]) g.add(quad([[x, 0, near], [x, 0, north], [x, H, north], [x, H, near]], side));
  const joints = [...courses([x0, face], [x1, face], L, { out: [0, f] }), ...courses([x0, north], [x1, north], H - L, { y0: L, out: [0, f], seed: 2 })], firm = [];
  for (const s of [-1, 1]) {
    const x = cx + s * hw;
    joints.push(...courses([x, south], [x, north], H, { out: [-s * f, 0], seed: 3 }));
    firm.push(x, f, south, x, f, face, x, L + f, face, x, L + f, north, x - s * f, 0, face, x - s * f, L, face, x, L, north + f, x, H, north + f);
  }
  firm.push(x0, f, face + f, x1, f, face + f, x0, L, face + f, x1, L, face + f, x0, L + f, north + f, x1, L + f, north + f);   // the foot of the ledge's face, its edge, and where its top meets the wall
  // the wall between the chambers: from the ledge's face toward you, higher than the ledge. It is cut where the wall
  // on your side stands, like the hall itself, so that the water behind it is seen standing beside the dry chamber
  for (const [x, s] of [[wx0, -1], [wx1, 1]]) {
    g.add(quad([[x, 0, zw], [x, 0, face], [x, wallTop, face], [x, wallTop, zw]], side));
    joints.push(...courses([x, zw], [x, face], wallTop, { out: [s * f, 0], seed: 5 + s }));
    firm.push(x + s * f, f, zw, x + s * f, f, face, x + s * f, wallTop, zw, x + s * f, wallTop, face, x + s * f, L, face + f, x + s * f, wallTop, face + f);
  }
  g.add(quad([[wx0, wallTop, zw], [wx1, wallTop, zw], [wx1, wallTop, face], [wx0, wallTop, face]], floor));
  g.add(quad([[wx0, 0, zw], [wx1, 0, zw], [wx1, wallTop, zw], [wx0, wallTop, zw]], flat(HALL.dark, both)));   // its cut end
  firm.push(...boxEdges(wx0, wx1, 0, wallTop, zw + f, zw + f));
  g.add(quad([[wx0, L, face], [wx1, L, face], [wx1, wallTop, face], [wx0, wallTop, face]], back));   // its end over the ledge, seen from behind it
  firm.push(wx0, wallTop, face + f, wx1, wallTop, face + f);

  /* ---------- the tide: the water of both chambers, the float, the two shafts with their wheels, the gate ---------- */
  // the west chamber's own water: none, or half way up the ledge (its tide wheels send it no higher). With the gate open
  // it stands as high as the east chamber's: so high that the float's top lies level with the ledge
  const saved = progress.tide && progress.tide.lock ? progress.tide.lock : {};
  const high = L - TIDE.free, tide = makeTide([0, L / 2, high], saved, () => 1);
  const pool = makeWater({ x0, x1: wx0, north: face, south: zw }), held = makeWater({ x0: wx1, x1, north: face, south: zw });
  held.set(high);   // the east chamber stands full, always: it is fed from the sea
  g.add(pool.group, held.group);
  const pad = makeFloat({ wide: P.wide, deep: P.deep });
  g.add(pad);
  const iron = flat(HALL.iron), ironInk = inkLine(HALL.carve, 1.4, { over: 0, wob: 0.3, opacity: 0.6 }), ironEdges = [];
  const bar = (x, wide, tall, thick) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(wide, tall, thick), iron);
    m.position.set(x, tall / 2, face + thick / 2);
    ironEdges.push(...boxEdges(x - wide / 2, x + wide / 2, 0, tall, face, face + thick));
    return m;
  };
  for (const x of [fx0 + RAILS.in, fx1 - RAILS.in]) g.add(bar(x, RAILS.wide, L + RAILS.over, 0.05));
  // the tide wheels hang where a hand reaches them: over the floor, over the float at half water, and over the ledge
  const floatTop = (y) => Math.max(FLOAT.thick, y + TIDE.free);
  const hubs = [0, floatTop(L / 2), L].map(y => y + WHEEL.high), wheels = hubs.map((y, i) => { const w = makeWheel(i); w.group.position.set(shaftX, y, face + SHAFT.thick + 0.06); g.add(w.group); return w; });
  g.add(bar(shaftX, SHAFT.thick, hubs[2] + SHAFT.over, SHAFT.thick));
  // the sluice wheels of the gate hang higher: over the float at half water, and over the ledge. None is in reach from the floor
  const sluices = hubs.slice(1).map((y, i) => { const w = makeSluice(TIDES + i); w.group.position.set(sluiceX, y, face + SHAFT.thick + 0.06); g.add(w.group); return w; });
  g.add(bar(sluiceX, SHAFT.thick, hubs[2] + SHAFT.over, SHAFT.thick));
  // the gate in the dividing wall: a slab before a dark opening, on the west chamber's side, and the rod that runs from
  // the sluice shaft along the wall to it
  const G = GATE, gz0 = face + G.from, gz1 = gz0 + G.wide, gx = wx0 - f * 2, rodY = hubs[2] + SHAFT.over - 0.2;
  g.add(quad([[gx, 0, gz1], [gx, 0, gz0], [gx, G.tall, gz0], [gx, G.tall, gz1]], flat(HALL.dark, { ...both, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  const slab = new THREE.Group(), slabBox = new THREE.Mesh(new THREE.BoxGeometry(G.thick, G.tall + 0.2, G.wide + 0.3), flat(HALL.block));
  slabBox.position.set(wx0 - G.thick / 2 - f * 3, (G.tall + 0.2) / 2, (gz0 + gz1) / 2);
  slab.add(slabBox, lines(boxEdges(wx0 - G.thick - f * 3, wx0 - f * 3, 0, G.tall + 0.2, gz0 - 0.15, gz1 + 0.15), firmInk(0.75)));
  g.add(slab);
  const rod = (xa, xb, ya, yb, za, zb, still = true) => {
    const r = G.rod / 2, m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(xb - xa) + G.rod, Math.abs(yb - ya) + G.rod, Math.abs(zb - za) + G.rod), iron);
    m.position.set((xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2);
    if (still) ironEdges.push(...boxEdges(Math.min(xa, xb) - r, Math.max(xa, xb) + r, Math.min(ya, yb) - r, Math.max(ya, yb) + r, Math.min(za, zb) - r, Math.max(za, zb) + r));
    return m;
  };
  const rz = face + SHAFT.thick / 2, rx = wx0 - G.rod, gz = (gz0 + gz1) / 2;
  const pull = rod(rx, rx, G.tall + 0.2, rodY, gz, gz, false);   // (the last piece hangs on the slab and goes up with it)
  g.add(rod(sluiceX, rx, rodY, rodY, rz, rz), rod(rx, rx, rodY, rodY, rz, gz));
  slab.add(pull);
  // the water that runs in through the open gate while the chamber fills: a few pale strokes on the floor before it
  const run = [];
  for (let n = 0; n < 5; n++) { const z = gz0 + 0.2 + n * (G.wide - 0.4) / 4, far = 2.2 + (n % 2) * 1.1; run.push(wx0 - 0.3, 0.06, z, wx0 - far, 0.06, z + (n - 2) * 0.35); }
  const stream = lines(run, inkLine(HALL.water, 2, { over: 0.1, wob: 0.8, opacity: 0.8 }));
  g.add(stream);
  g.add(lines(ironEdges, ironInk));

  /* ---------- the spill: a trough through the ledge at its east end, the slab at its mouth, and its wheel ---------- */
  const S = SPILL, spillX = cx + S.x, tx0 = spillX + S.trough, tx1 = tx0 + S.wide;
  g.add(quad([[tx0, L + f, face], [tx1, L + f, face], [tx1, L + f, north], [tx0, L + f, north]], deep));   // the trough, cut into the ledge's top
  for (const x of [tx0, tx1]) firm.push(x, L + f * 2, face, x, L + f * 2, north);
  const mouth = doorFill(flat(HALL.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { wide: S.wide, tall: 0.6, peak: 0.35 });   // where the trough goes into the back wall
  mouth.position.set((tx0 + tx1) / 2, L, north + f * 2);
  g.add(mouth);
  const spillSlab = new THREE.Group(), spillBox = new THREE.Mesh(new THREE.BoxGeometry(S.wide + 0.2, S.slab + 0.5, 0.18), flat(HALL.block));
  spillBox.position.set((tx0 + tx1) / 2, L + S.slab - (S.slab + 0.5) / 2, face + 0.09 + f);
  spillSlab.add(spillBox, lines(boxEdges(tx0 - 0.1, tx1 + 0.1, L - 0.5, L + S.slab, face + f, face + 0.18 + f), firmInk(0.75)));
  g.add(spillSlab);
  // the water in the trough once the slab is up: the water's colour, and a few strokes of light running into the wall
  const flow = new THREE.Group(), flowSegs = [];
  flow.add(quad([[tx0 + 0.06, L + f * 2, face], [tx1 - 0.06, L + f * 2, face], [tx1 - 0.06, L + f * 2, north], [tx0 + 0.06, L + f * 2, north]], flat(HALL.wash, { transparent: true, opacity: 0.75, side: THREE.DoubleSide })));
  for (let n = 0; n < 4; n++) { const x = tx0 + 0.2 + n * (S.wide - 0.4) / 3, z = face - 0.4 - n * 0.9; flowSegs.push(x, L + f * 3, z, x, L + f * 3, z - 1.1); }
  const flowLines = lines(flowSegs, inkLine(HALL.water, 1.6, { over: 0.1, wob: 0.6, opacity: 0.85 }));
  flow.add(flowLines);
  g.add(flow);
  const spillWheel = makeSluice(TIDES + 2);
  spillWheel.group.position.set(spillX, L + WHEEL.high, north + 0.12);
  g.add(spillWheel.group);

  /* ---------- where the wanderer can walk: on the west chamber's floor, on the float, or up on the ledge ---------- */
  // (a game that was left in here is picked up where the wanderer stood; whoever comes in afresh stands on the floor)
  const left = progress.inside === "lock" && progress.walker ? progress.walker : null;
  let on = !left ? "floor" : saved.on === "ledge" && left.z < face ? "ledge" : saved.on === "float" && left.x > fx0 && left.x < fx1 && left.z > face && left.z < fz1 ? "float" : "floor", stood = 0;
  let gate = !!saved.gate, gateK = gate ? 1 : 0, spill = !!saved.spill, spillK = spill ? 1 : 0, jerk = 0;
  const box = {}, sides = [{ box: {} }, { box: {} }], K = KEEP;
  const onFloor = { minX: x0 + K.side, maxX: wx0 - K.side, minZ: face + K.edge, maxZ: south - K.front };
  const onPad = { minX: fx0 + P.keep, maxX: fx1 - P.keep, minZ: fz0 + P.keep, maxZ: fz1 - P.keep };
  const onLedge = { minX: x0 + K.side, maxX: tx0 - K.edge, minZ: north + K.back, maxZ: face - K.edge };   // (the ledge ends at the trough)
  const level = () => tide.at() + (high - tide.at()) * smooth(gateK);   // the west chamber's water just now
  const moving = () => tide.moving() || (gate ? gateK < 1 : gateK > 0);
  const top = () => floatTop(level());
  const down = () => top() <= FLOAT.thick + 0.001, up = () => !moving() && top() >= L - 0.001;   // the float lies on the floor; it lies level with the ledge
  const lay = () => {
    const flush = up() && on !== "floor";
    Object.assign(box, on === "floor" || (on === "float" && down()) ? onFloor : flush ? { ...onLedge, maxZ: onPad.maxZ } : on === "float" ? onPad : onLedge);
    // (the walker keeps a little off every block by itself: these end just outside the float's edges)
    Object.assign(sides[0].box, flush ? { minX: x0 - 1, maxX: fx0 - 0.05, minZ: face - K.edge + 0.45, maxZ: south } : { minX: x0 - 1, maxX: x0 - 1, minZ: south + 900, maxZ: south + 900 });
    Object.assign(sides[1].box, flush ? { minX: fx1 + 0.05, maxX: x1 + 1, minZ: face - K.edge + 0.45, maxZ: south } : { minX: x0 - 1, maxX: x0 - 1, minZ: south + 900, maxZ: south + 900 });
  };
  const height = () => (on === "ledge" ? L : on === "float" ? top() : 0);   // how high over the hall's floor the wanderer stands
  const show = (t = 0) => {
    const k = tide.turned() + (jerk > 0 ? Math.sin(jerk / JERK.time * Math.PI) * JERK.far : 0), open = smooth(gateK), out = smooth(spillK);
    pool.set(level());
    pad.position.set(px, top() - FLOAT.thick, (fz0 + fz1) / 2);
    for (const w of wheels) { w.turn(k); w.next(tide.up()); }
    for (const w of sluices) w.set(open);
    slab.position.y = open * G.tall;
    stream.visible = gate && moving() && !reduceMotion;
    spillWheel.set(out);
    spillSlab.position.y = out * S.lift;
    flow.visible = out > 0.5;
    flowLines.position.z = reduceMotion ? 0 : -((t * 0.9) % 0.9);
    g.position.y = -stood;
  };
  stood = height();
  lay();
  show();

  const exit = exitLight({ cx: ex, z: zw, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  g.add(nearWall({ x0, x1, z: zw, doors: [ex], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seamInk()), lines(firm, firmInk()));

  const spot = (x, [east, toward], from = face) => new THREE.Vector3(x + east, 0, from + toward);
  // which wheels are at hand: the sluice wheels of the gate from the float once it is off the floor and at rest, and from
  // the ledge; the spill's from the ledge
  const atGate = () => on === "ledge" || (on === "float" && !moving() && !down());
  const stand = (i) => (i < TIDES ? spot(shaftX, STAND.tide[on]) : i < TIDES + 2 ? spot(sluiceX, on === "floor" || (on === "float" && down()) ? STAND.sluice.under : STAND.sluice[on]) : on === "ledge" || (on === "float" && up()) ? spot(spillX, S.stand, north) : null);
  const turn = (i) => {
    if (moving()) return false;
    if (i < TIDES) {
      if (gate) { jerk = reduceMotion ? 0 : JERK.time; return false; }   // held: the chamber behind the open gate keeps the water up
      return tide.turn();
    }
    if (i < TIDES + 2) {
      if (!atGate()) return false;
      gate = !gate;
      if (reduceMotion) gateK = gate ? 1 : 0;
      sounds.grind();
      return true;
    }
    if (on !== "ledge" || spill) return false;
    spill = true;   // for good
    if (reduceMotion) spillK = 1;
    sounds.grind();
    return true;
  };
  return {
    group: g,
    meshes: [exit.mesh, ...wheels.map(w => w.hit), ...sluices.map(w => w.hit), spillWheel.hit],   // what can be clicked here: the way back, and the wheels
    obstacles: sides,
    dark: true,                      // under the sea's bed: the rock's dark behind the picture, whatever the hour (scene.js)
    box,
    entry: new THREE.Vector3(ex, 0, south - 2),
    wings: new THREE.Vector3(ex, 0, south + 1.5),
    wide: WAY.wide / 2,
    shut: () => !(on === "floor" || (on === "float" && down())),   // the way back is on the floor: not from the float in the air, nor from the ledge
    // the wheels (i: the number a click on one carries): where the wanderer stands to turn it from where it is (null: it
    // cannot be come near from there), how near that place it must come, and the turn itself (false if nothing came of it)
    wheel: { stand, near: WHEEL.near, turn },
    arrive: () => { on = "floor"; stood = height(); lay(); show(); },   // the wanderer comes in from the Cistern: it stands on the floor
    spilled: () => spill,            // the spill runs: the Cistern's water reaches its highest level
    // what the saved game keeps of it: the chamber's own level and which way its wheel last sent it, whether the gate
    // is open, whether the spill runs, and where the wanderer stands
    saved: () => ({ level: tide.level(), dir: tide.dir(), gate, spill, on }),
    state: () => ({ level: tide.level(), up: tide.up(), gate, spill, moving: moving(), water: +level().toFixed(2), on, high: +stood.toFixed(2) }),   // for the debug window and the checks
    // every frame, while you are in it (walker: where the wanderer is)
    frame: (dt, t, walker) => {
      if (!g.visible) return;
      tide.frame(dt);
      gateK = THREE.MathUtils.clamp(gateK + (gate ? 1 : -1) * dt / TIDE.time, 0, 1);
      spillK = Math.min(1, spillK + (spill ? dt / S.time : 0));
      jerk = Math.max(0, jerk - dt);
      // where the wanderer stands: it steps onto the float where that lies on the floor, off it again there, and from
      // the float onto the ledge and back where the two lie level
      const inPad = walker.x > fx0 && walker.x < fx1 && walker.z < fz1 && walker.z > face;
      if (on === "floor" && down() && inPad) on = "float";
      else if (on === "float" && down() && !inPad) on = "floor";
      else if (on === "float" && up() && walker.z < face) on = "ledge";
      else if (on === "ledge" && up() && walker.z > face) on = "float";
      lay();
      // the hall sinks by as much as the wanderer stands high. Carried by the float it follows at once; a small step
      // (onto the float as it lies on the floor, and off it) it follows quickly
      const tall = height();
      stood = reduceMotion || (on === "float" && !down()) || Math.abs(tall - stood) > 1 ? tall : stood + (tall - stood) * (1 - Math.exp(-dt * SETTLE));
      show(t);
      pool.frame(t);
      held.frame(t);
      reef(t);
      exit.frame(t);
    },
  };
};
