/* ------------------------------------------------------------------
   THE SILL — the first hall of the Tide Halls, where the temple's
   rule is met: the tide.

   A small hall of cut blocks, seen cut open from the south. Along
   its back runs a ledge, twice as high as the wanderer, with a
   doorway in the wall behind it; nothing leads up to it. Before the
   ledge's face a slab of pale pumice lies on the floor between two
   rails: the float. Beside it an iron shaft stands up the face, and
   on it hang three wheels, one over the other: the tide wheel, to be
   reached from the floor, from the float at half water and from the
   ledge.

   A click on a wheel sends the wanderer to it and turns it: the
   water of the hall goes one level on, low, half, high, and back the
   same way (the wedge over each wheel shows which way the next turn
   goes). The float lies on the water and rises and sinks with it.
   Whoever stands on the float when the wheel is turned is carried
   along; at high water the float lies level with the ledge, and the
   wanderer walks off it. Whoever stands on the floor stays there, and
   the water closes over it: nothing harms it, it walks on the floor
   as on the sea's bed. A wheel is in reach from every place, so every
   level can be undone.

   The lens never follows a height, so the hall does: it sinks by as
   much as the wanderer has risen (`frame`), as the stair down does.

   The doorway on the ledge leads on into the Cistern
   (tidecistern.js): click it, or walk into it. The pale patch on the
   floor is the way back to the stair. It is bare: plain shapes and the joints of the stone, to
   judge the place by. With reduced motion the water stands at its
   new level at once, and the float with it.
------------------------------------------------------------------- */
import { makeReef } from "./tidereef.js";
import * as THREE from "three";
import { DOORWAY } from "./lampkit.js";
import { HALL, WAY, TIDE, WHEEL, FLOAT, makeTideKit } from "./tidekit.js";

/* tweak freely */
const AWAY = { east: 0, north: 14 };   // where the hall lies from the doorway that leads to it: this far east, and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 15, deep: 13.5, tall: 9.6, apron: 30 };   // the hall: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6, edge: 0.5 };   // how far the walker keeps from the side walls, from the back wall, from the way back, and from the ledge's face and its edge
const LEDGE = { deep: 4.8, tall: 4 };   // the ledge along the back: how far it stands out from the back wall, and how high it is
// the float: how far east of the hall's middle its own middle lies (less than 0: west), its width, its depth, the gap
// between it and the ledge's face, and how far the walker keeps from its edges while it is off the floor
const PAD = { x: -1.7, wide: 3.2, deep: 2.8, gap: 0.06, keep: 0.4 };
const RAILS = { in: 0.5, wide: 0.14, over: 0.5 };   // the two rails on the ledge's face: how far inside the float's edges they stand, their width, and how far they stand up over the ledge
const SHAFT = { x: 0.75, thick: 0.12, over: 0.8 };   // the shaft the wheels hang on: how far east of the hall's middle it stands, its thickness, and how far it stands up over the top wheel's hub
// where the wanderer stands to turn a wheel, each as [east of the shaft, toward you from the ledge's face]: on the floor
// beside the float, on the float, and up on the ledge (behind the top wheel)
const STAND = { floor: [1, 1], float: [-1.3, 1], ledge: [0.95, -0.9] };
const DOOR = { x: 4.3, step: 0.9 };   // the doorway in the wall behind the ledge: how far east of the hall's middle, and how far before it the wanderer stands to go through it
const SETTLE = 14;             // how quickly the hall follows a small step up or down (onto the float as it lies on the floor, and off it); the higher, the quicker

export const makeTideSill = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, exitLight, editable, editing, reduceMotion, progress, door } = kit;
  const { quad, courses, doorFill, doorSegs, seamInk, firmInk, nearWall, water: makeWater, wheel: makeWheel, float: makeFloat, tide: makeTide } = makeTideKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, L = LEDGE.tall, f = 0.02;
  const x0 = cx - hw, x1 = cx + hw, face = north + LEDGE.deep, zw = south - 0.3, near = south + (editing ? 0 : ROOM.apron);
  editable({ id: "tide-sill", label: "Tide Halls: the Sill (it follows the stair down)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor
  const reef = makeReef(kit, HALL, g, [
    [cx - 3.65, L + 0.62, north, 1.94, 2.45],
    [x0, 1.05, face + 4.1, 2.22, 4.6, 1], [x1, 1.05, face + 4.1, 2.22, 4.6, -1]
  ]);

  /* ---------- the hall: its floor, the ledge along its back, the walls, and the joints of the blocks ---------- */
  const both = { side: THREE.DoubleSide }, floor = flat(HALL.floor, both), side = flat(HALL.side, both), back = flat(HALL.back, both);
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

  // the doorway in the wall behind the ledge: on into the Cistern
  const way = new THREE.Group(), outline = lines(doorSegs(1), inkLine(HALL.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 }));
  const fill = doorFill(flat(HALL.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  fill.userData.to = "cistern";   // click it to go on
  way.position.set(cx + DOOR.x, L, north + f * 2);
  outline.position.z = f;
  way.add(fill, outline);
  g.add(way);

  /* ---------- the tide: the water, the float between its rails, and the shaft with its three wheels ---------- */
  // the water's surface at each of the three levels: none, half way up the ledge, and so high that the float's top lies
  // level with the ledge. The saved game says where it stands, and where the wanderer was (on)
  const saved = progress.tide && progress.tide.sill ? progress.tide.sill : {};
  const tide = makeTide([0, L / 2, L - TIDE.free], saved), pool = makeWater({ x0, x1, north: face, south: zw });
  g.add(pool.group);
  const P = PAD, px = cx + P.x, fx0 = px - P.wide / 2, fx1 = px + P.wide / 2, fz0 = face + P.gap, fz1 = fz0 + P.deep, pad = makeFloat({ wide: P.wide, deep: P.deep });
  g.add(pad);
  const iron = flat(HALL.iron), ironInk = inkLine(HALL.carve, 1.4, { over: 0, wob: 0.3, opacity: 0.6 }), ironEdges = [];
  const bar = (x, wide, tall, thick) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(wide, tall, thick), iron);
    m.position.set(x, tall / 2, face + thick / 2);
    ironEdges.push(...boxEdges(x - wide / 2, x + wide / 2, 0, tall, face, face + thick));
    return m;
  };
  for (const x of [fx0 + RAILS.in, fx1 - RAILS.in]) g.add(bar(x, RAILS.wide, L + RAILS.over, 0.05));
  // the wheels hang where a hand reaches them: over the floor, over the float at half water, and over the ledge
  const floatTop = (y) => Math.max(FLOAT.thick, y + TIDE.free), shaftX = cx + SHAFT.x;
  const hubs = [0, floatTop(L / 2), L].map(y => y + WHEEL.high), wheels = hubs.map((y, i) => { const w = makeWheel(i); w.group.position.set(shaftX, y, face + SHAFT.thick + 0.06); g.add(w.group); return w; });
  g.add(bar(shaftX, SHAFT.thick, hubs[2] + SHAFT.over, SHAFT.thick));
  g.add(lines(ironEdges, ironInk));

  /* ---------- where the wanderer can walk: on the floor, on the float, or up on the ledge ---------- */
  // the float off the floor is all the ground there is for whoever stands on it; level with the ledge, float and ledge
  // are one ground, and two blocks stand for the drop to either side of the float
  // (a game that was left in here is picked up where the wanderer stood; whoever comes in afresh stands on the floor)
  const left = progress.inside === "sill" && progress.walker ? progress.walker : null;
  let on = !left ? "floor" : saved.on === "ledge" && left.z < face ? "ledge" : saved.on === "float" && left.x > fx0 && left.x < fx1 && left.z > face && left.z < fz1 ? "float" : "floor", stood = 0;
  const box = {}, sides = [{ box: {} }, { box: {} }], K = KEEP;
  const onFloor = { minX: x0 + K.side, maxX: x1 - K.side, minZ: face + K.edge, maxZ: south - K.front };
  const onPad = { minX: fx0 + P.keep, maxX: fx1 - P.keep, minZ: fz0 + P.keep, maxZ: fz1 - P.keep };
  const onLedge = { minX: x0 + K.side, maxX: x1 - K.side, minZ: north + K.back, maxZ: face - K.edge };
  const top = () => floatTop(tide.at());
  const down = () => top() <= FLOAT.thick + 0.001, up = () => !tide.moving() && top() >= L - 0.001;   // the float lies on the floor; it lies level with the ledge
  const lay = () => {
    const level = up() && on !== "floor";
    Object.assign(box, on === "floor" || (on === "float" && down()) ? onFloor : level ? { ...onLedge, maxZ: onPad.maxZ } : on === "float" ? onPad : onLedge);
    // (the walker keeps a little off every block by itself: these end just outside the float's edges)
    Object.assign(sides[0].box, level ? { minX: x0 - 1, maxX: fx0 - 0.05, minZ: face - K.edge + 0.45, maxZ: south } : { minX: x0 - 1, maxX: x0 - 1, minZ: south + 900, maxZ: south + 900 });
    Object.assign(sides[1].box, level ? { minX: fx1 + 0.05, maxX: x1 + 1, minZ: face - K.edge + 0.45, maxZ: south } : { minX: x0 - 1, maxX: x0 - 1, minZ: south + 900, maxZ: south + 900 });
  };
  const height = () => (on === "ledge" ? L : on === "float" ? top() : 0);   // how high over the hall's floor the wanderer stands
  const show = () => {
    const y = tide.at(), k = tide.turned();
    pool.set(y);
    pad.position.set(px, top() - FLOAT.thick, (fz0 + fz1) / 2);
    for (const w of wheels) { w.turn(k); w.next(tide.up()); }
    g.position.y = -stood;
  };
  stood = height();
  lay();
  show();

  const exit = exitLight({ cx, z: zw, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  g.add(nearWall({ x0, x1, z: zw, doors: [cx], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seamInk()), lines(firm, firmInk()));

  const spot = ([east, toward]) => new THREE.Vector3(shaftX + east, 0, face + toward);
  return {
    group: g,
    meshes: [exit.mesh, fill, ...wheels.map(w => w.hit)],   // what can be clicked here: the way back, the doorway on the ledge, and the wheels
    obstacles: sides,
    dark: true,                      // under the sea's bed: the rock's dark behind the picture, whatever the hour (scene.js)
    box,
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    shut: () => !(on === "floor" || (on === "float" && down())),   // the way back is on the floor: not from the float in the air, nor from the ledge
    // the doorway on the ledge: where the wanderer stands before it, the middle of its foot, half its width, and whether
    // the wanderer is up there to go through it
    ledgeDoor: { step: new THREE.Vector3(cx + DOOR.x, 0, north + DOOR.step), at: new THREE.Vector3(cx + DOOR.x, 0, north), half: DOORWAY.wide / 2, isOpen: () => on === "ledge" },
    // the wanderer comes in: through the doorway on the ledge (from the Cistern) it stands on the ledge, from the stair on the floor
    arrive: (ledge) => { on = ledge ? "ledge" : "floor"; stood = height(); lay(); show(); },
    // the tide wheel: where the wanderer stands to turn it from where it is, how near that place it must come, and the
    // turn itself (false while the water is still moving)
    wheel: { stand: () => spot(STAND[on]), near: WHEEL.near, turn: () => tide.turn() },
    // what the saved game keeps of it: the water's level, which way the wheel last sent it, and where the wanderer stands
    saved: () => ({ level: tide.level(), dir: tide.dir(), on }),
    state: () => ({ level: tide.level(), up: tide.up(), moving: tide.moving(), water: +tide.at().toFixed(2), on, high: +stood.toFixed(2) }),   // for the debug window and the checks
    // every frame, while you are in it (walker: where the wanderer is)
    frame: (dt, t, walker) => {
      if (!g.visible) return;
      tide.frame(dt);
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
      const high = height();
      stood = reduceMotion || (on === "float" && !down()) || Math.abs(high - stood) > 1 ? high : stood + (high - stood) * (1 - Math.exp(-dt * SETTLE));
      show();
      pool.frame(t);
      reef(t);
      exit.frame(t);
    },
  };
};
