/* ------------------------------------------------------------------
   THE DEEP CHAMBER — the last hall of the Tide Halls, under the
   Cistern's floor: what the temple gives, the picture that points
   on, and the short way back out.

   Whoever goes down through the grating in the Cistern's basin (once
   the windlass at the Float Stair's end has lifted it, and while the
   Cistern's water stands low) comes in here on the pale patch, the
   way back up. It is a low hall of cut blocks, seen cut open from
   the south.

   Before the back wall stands a plinth, and on it a runestone: the
   S. A click takes it (world/runes.js, which draws it), and it hangs
   on the bedroll with the others. On the wall behind it is the
   picture: four runes one above the other, S, A, I and L; beside
   them the water with a figure rising through it, its cloak spread;
   and over the water's line a blank round, where something should
   stand.

   East of it a float lies between two rails, under a shaft that
   goes up through the rock to the foot of the stair down
   (tidestair.js). Beside it hangs a tide wheel. Turn it from the
   floor, and the water rises and takes the float up without anyone
   on it (or brings it back down). Turn it standing on the float, and
   the float carries the wanderer up the shaft: the picture goes dark
   near its top, and it comes out of the floor at the stair's foot,
   a few steps from the way out (the scene changes the place: "the
   float in the shaft" in scene.js). From then on the float goes both
   ways: the wheel at the stair's foot is free.

   The lens never follows a height, so the hall does: it sinks by as
   much as the wanderer has risen (`frame`), as the Sill does.

   It is bare: plain shapes and the joints of the stone, to judge the
   place by. With reduced motion the water stands at its new level at
   once, and the float with it.
------------------------------------------------------------------- */
import { makeReef } from "./tidereef.js";
import * as THREE from "three";
import { HALL, WAY, TIDE, WHEEL, FLOAT, makeTideKit } from "./tidekit.js";
import { runeSegs } from "./runes.js";

/* tweak freely */
// where the hall lies. The rock between it and the Cistern over it is not drawn, so it lies where nothing else does:
// its middle this far east of the mountain's gate, and its open side this far north of it (north of all the other halls)
const PLACE = { east: 412, north: 252 };
const ROOM = { wide: 16, deep: 8.5, tall: 6.2, apron: 30 };   // the hall: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the way back
const ENTRY = { x: -5.4 };     // the way back up to the Cistern: how far east of the hall's middle it lies (less than 0: west)
// the plinth with the runestone: how far east of the hall's middle it stands (less than 0: west), how far toward you from
// the back wall its middle lies, and its width, height and depth
const PLINTH = { x: -2.4, from: 2.3, size: [1.7, 0.8, 1.1] };
// the picture on the back wall, behind the plinth: how far east of the hall's middle its middle lies, how high over the
// floor it begins, its width and height, how far in from its left edge the runes stand, how big a rune is (half its
// height) and how far one stands over the next, how high in the picture the water's line runs (a share of its height),
// how big the figure and the blank round are, and the pen it is cut with
const PICTURE = { x: -2.4, low: 1.3, wide: 5.6, tall: 4.5, runes: 0.8, rune: 0.36, pitch: 0.98, surface: 0.7, figure: 2.3, round: 0.42, pen: 2 };
const WORD = ["s", "a", "i", "l"];   // the runes of the picture, top to bottom
// the float: how far east of the hall's middle its own middle lies, its width, its depth, the gap between it and the
// back wall, and how far the walker keeps from its edges while it is off the floor
const PAD = { x: 5.1, wide: 2.6, deep: 2.4, gap: 0.06, keep: 0.4 };
const RAILS = { in: 0.5, wide: 0.14 };   // the two rails up the back wall: how far inside the float's edges they stand, and their width
// the shaft over the float: how far its sides stand outside the float's edges, how far up over the hall's walls it is
// drawn, and how far over the walls the float's top comes to rest at high water (the picture is dark by then)
const SHAFT = { cheek: 0.3, drawn: 6, top: 2.6 };
const POST = { west: 0.85, thick: 0.12, over: 0.8 };   // the iron post the wheel hangs on: how far west of the float's edge it stands, its thickness, and how far it stands up over the wheel's hub
// where the wanderer stands to turn the wheel, each as [east of the post, toward you from the back wall]: on the floor
// (west of the post), and on the float
const STAND = { floor: [-1, 1], float: [1.3, 1] };
const SETTLE = 14;             // how quickly the hall follows a small step up or down (onto the float as it lies on the floor, and off it); the higher, the quicker

// the figure of the picture, as strokes of [x, y] points round its own middle (one unit is the size given in PICTURE):
// a head, a cloak that spreads wide toward its hem, and two short strokes under it (as on the bowl by the three tall
// stones, world/cluebowl.js)
const FIGURE = [
  Array.from({ length: 9 }, (_, j) => [Math.cos(j / 8 * Math.PI * 2) * 0.075, 0.36 + Math.sin(j / 8 * Math.PI * 2) * 0.075]),
  [[-0.05, 0.28], [-0.2, 0.12], [-0.4, -0.06], [-0.2, -0.02], [0, 0.03], [0.2, -0.02], [0.4, -0.06], [0.2, 0.12], [0.05, 0.28]],
  [[-0.07, -0.02], [-0.07, -0.12]], [[0.07, -0.02], [0.07, -0.12]],
];

export const makeTideDeep = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, exitLight, editable, editing, reduceMotion, progress, gate, ride } = kit;
  const { quad, courses, seamInk, firmInk, nearWall, water: makeWater, wheel: makeWheel, float: makeFloat, tide: makeTide } = makeTideKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = gate.x + PLACE.east, south = gate.z - PLACE.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, f = 0.02;
  const x0 = cx - hw, x1 = cx + hw, zw = south - 0.3, near = south + (editing ? 0 : ROOM.apron), ex = cx + ENTRY.x;
  editable({ id: "tide-deep", label: "Tide Halls: the deep chamber (under the Cistern)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor
  const reef = makeReef(kit, HALL, g, [
    [x0, 0.56, north + 4.1, 1.8, 3.12, 1], [x1, 0.56, north + 4.1, 1.8, 3.12, -1]
  ]);

  /* ---------- the hall: its floor, its walls, and the joints of the blocks ---------- */
  const both = { side: THREE.DoubleSide }, floor = flat(HALL.floor, both), side = flat(HALL.side, both), back = flat(HALL.back, both), deep = flat(HALL.deep, both);
  g.add(quad([[x0, 0, near], [x1, 0, near], [x1, 0, north], [x0, 0, north]], floor));
  g.add(quad([[x0, 0, north], [x1, 0, north], [x1, H, north], [x0, H, north]], back));
  for (const x of [x0, x1]) g.add(quad([[x, 0, near], [x, 0, north], [x, H, north], [x, H, near]], side));
  const joints = [...courses([x0, north], [x1, north], H, { out: [0, f] })], firm = [x0, f, north + f, x1, f, north + f];
  for (const s of [-1, 1]) {
    const x = cx + s * hw;
    joints.push(...courses([x, south], [x, north], H, { out: [-s * f, 0], seed: 3 }));
    firm.push(x, f, south, x, f, north, x, 0, north + f, x, H, north + f);
  }

  /* ---------- the plinth, and the picture on the wall behind it ---------- */
  const [pw, ph, pd] = PLINTH.size, px = cx + PLINTH.x, pz = north + PLINTH.from, lit = flat(HALL.block), dim = flat(HALL.side);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), [dim, dim, lit, dim, lit, dim]);
  plinth.position.set(px, ph / 2, pz);
  g.add(plinth, lines(boxEdges(px - pw / 2, px + pw / 2, 0, ph, pz - pd / 2, pz + pd / 2), firmInk(0.75)));
  {
    const P = PICTURE, w = P.wide / 2, top = P.low + P.tall, drawn = [], sy = P.low + P.tall * P.surface, z = f * 2;
    const stroke = (path) => { for (let i = 0; i + 1 < path.length; i++) drawn.push(path[i][0], path[i][1], z, path[i + 1][0], path[i + 1][1], z); };
    const pic = new THREE.Group();
    // the field it is cut into: a little darker than the wall, with a line round it
    pic.add(quad([[-w, P.low, f], [w, P.low, f], [w, top, f], [-w, top, f]], flat(HALL.deep, { polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
    stroke([[-w, P.low], [w, P.low], [w, top], [-w, top], [-w, P.low]]);
    // the four runes, one above the other, on the left
    const rx = -w + P.runes;
    WORD.forEach((letter, i) => drawn.push(...runeSegs(letter, rx, top - 0.75 - i * P.pitch, P.rune, z)));
    // the water's line, right of the runes: a few shallow waves from side to side
    const wx0 = rx + 0.85, wx1 = w - 0.3, waves = 7;
    stroke(Array.from({ length: waves * 2 + 1 }, (_, j) => [wx0 + (wx1 - wx0) * j / (waves * 2), sy + (j % 2 ? 0.09 : 0)]));
    // the figure that rises through it, its cloak spread, and under it the short strokes of its way up
    const fx = (wx0 + wx1) / 2 + 0.2, fy = P.low + P.tall * 0.36;
    for (const path of FIGURE) stroke(path.map(([x, y]) => [fx + x * P.figure, fy + y * P.figure]));
    for (const [x, y, long] of [[-0.5, -0.62, 0.34], [0, -0.74, 0.42], [0.5, -0.62, 0.34]]) stroke([[fx + x, fy + y], [fx + x, fy + y - long]]);
    // over the water's line, straight over the figure: a blank round, where something should stand
    stroke(Array.from({ length: 21 }, (_, j) => [fx + Math.cos(j / 20 * Math.PI * 2) * P.round, sy + 0.2 + P.round + Math.sin(j / 20 * Math.PI * 2) * P.round]));
    pic.add(lines(drawn, inkLine(HALL.carve, P.pen, { over: 0, wob: 0.4, opacity: 0.9 })));
    pic.position.set(cx + P.x, 0, north);
    g.add(pic);
  }

  /* ---------- the tide: the water, the float between its rails under its shaft, and the wheel on its post ---------- */
  // the water's surface at its two levels: none, and so high that the float lies in the shaft over the hall. The saved
  // game says where it stands, where the wanderer was (on), and whether the float has ever carried it up (risen)
  const saved = progress.tide && progress.tide.deep ? progress.tide.deep : {};
  const P = PAD, fx0 = cx + P.x - P.wide / 2, fx1 = fx0 + P.wide, fz0 = north + P.gap, fz1 = fz0 + P.deep, TOP = H + SHAFT.top;
  const tide = makeTide([0, TOP - TIDE.free], saved);
  // the shaft, cut open like the hall: its back and its two sides, from the top of the hall's walls up
  const sx0 = fx0 - SHAFT.cheek, sx1 = fx1 + SHAFT.cheek, sz = fz1 + P.gap, sh = H + SHAFT.drawn;
  g.add(quad([[sx0, H, north], [sx1, H, north], [sx1, sh, north], [sx0, sh, north]], deep));
  for (const x of [sx0, sx1]) g.add(quad([[x, H, sz], [x, H, north], [x, sh, north], [x, sh, sz]], side));
  joints.push(...courses([sx0, north], [sx1, north], SHAFT.drawn, { y0: H, out: [0, f], seed: 5 }));
  for (const x of [sx0, sx1]) firm.push(x, H, north + f, x, sh, north + f, x, H, sz, x, sh, sz, x, H, north, x, H, sz);
  firm.push(x0, H, north + f, sx0, H, north + f, sx1, H, north + f, x1, H, north + f);   // the top of the back wall, to either side of the shaft
  // the water of the hall, and (over the walls' top) the water in the shaft
  const pool = makeWater({ x0, x1, north, south: zw }), well = makeWater({ x0: sx0, x1: sx1, north, south: sz, floor: false });
  well.group.position.y = H;
  g.add(pool.group, well.group);
  const pad = makeFloat({ wide: P.wide, deep: P.deep });
  g.add(pad);
  const iron = flat(HALL.iron), ironInk = inkLine(HALL.carve, 1.4, { over: 0, wob: 0.3, opacity: 0.6 }), ironEdges = [];
  const bar = (x, wide, tall, thick) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(wide, tall, thick), iron);
    m.position.set(x, tall / 2, north + thick / 2);
    ironEdges.push(...boxEdges(x - wide / 2, x + wide / 2, 0, tall, north, north + thick));
    return m;
  };
  for (const x of [fx0 + RAILS.in, fx1 - RAILS.in]) g.add(bar(x, RAILS.wide, sh, 0.05));
  const postX = fx0 - POST.west, wheel = makeWheel(0);
  wheel.group.position.set(postX, WHEEL.high, north + POST.thick + 0.06);
  g.add(wheel.group, bar(postX, POST.thick, WHEEL.high + POST.over, POST.thick), lines(ironEdges, ironInk));

  /* ---------- where the wanderer can walk: on the floor, or on the float ---------- */
  // (a game that was left in here is picked up where the wanderer stood; whoever comes in afresh stands on the floor.
  // One who left while the float was carrying it up the shaft is picked up on the floor too, under the float: up
  // there no wheel is in reach, and from the floor the wheel brings the float back down)
  const left = progress.inside === "deep" && progress.walker ? progress.walker : null;
  const inPad = (at) => at.x > fx0 && at.x < fx1 && at.z > north && at.z < fz1;
  let on = left && saved.on === "float" && inPad(left) && tide.level() === 0 ? "float" : "floor", stood = 0, risen = !!saved.risen;
  const box = {}, K = KEEP;
  const onFloor = { minX: x0 + K.side, maxX: x1 - K.side, minZ: north + K.back, maxZ: south - K.front };
  const onPad = { minX: fx0 + P.keep, maxX: fx1 - P.keep, minZ: fz0 + P.keep, maxZ: fz1 - P.keep };
  const top = () => Math.max(FLOAT.thick, tide.at() + TIDE.free);   // the float's top
  const down = () => top() <= FLOAT.thick + 0.001;                 // the float lies on the floor
  const lay = () => Object.assign(box, on === "float" && !down() ? onPad : onFloor);
  const height = () => (on === "float" ? top() : 0);   // how high over the hall's floor the wanderer stands
  const show = () => {
    const y = tide.at();
    pool.set(Math.min(y, H), y < H);   // (over the walls' top the hall is full, and the water's surface is in the shaft)
    well.set(Math.max(0, y - H));
    pad.position.set(cx + P.x, top() - FLOAT.thick, (fz0 + fz1) / 2);
    wheel.turn(tide.turned());
    wheel.next(tide.up());
    g.position.y = -stood;
  };
  stood = height();
  lay();
  show();

  const exit = exitLight({ cx: ex, z: zw, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  g.add(nearWall({ x0, x1, z: zw, doors: [ex], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seamInk()), lines(firm, firmInk()));

  const spot = ([east, toward]) => new THREE.Vector3(postX + east, 0, north + toward);
  return {
    group: g,
    meshes: [exit.mesh, wheel.hit],   // what can be clicked here: the way back up, and the wheel (the runestone is the runes' own, world/runes.js)
    obstacles: [{ box: { minX: px - pw / 2, maxX: px + pw / 2, minZ: pz - pd / 2, maxZ: pz + pd / 2 } }],   // the plinth
    dark: true,                      // under the sea's bed: the rock's dark behind the picture, whatever the hour (scene.js)
    box,
    entry: new THREE.Vector3(ex, 0, south - 2),
    wings: new THREE.Vector3(ex, 0, south + 1.5),
    wide: WAY.wide / 2,
    shut: () => !(on === "floor" || down()),   // the way back is on the floor: not from the float in the air
    // the plinth's top, where the runestone stands (runes.js): its middle, and how high it is just now (the hall may have sunk)
    plinth: { x: px, z: pz, y: () => ph - stood },
    // the wanderer comes in: down through the grating it stands on the floor; carried down the shaft from the stair's
    // foot it stands on the float, which still lies at the shaft's top
    arrive: (onFloat) => { on = onFloat ? "float" : "floor"; stood = height(); lay(); show(); },
    // the tide wheel: where the wanderer stands to turn it from where it is, how near that place it must come, and the
    // turn itself (false while the water is still moving). Turned from the float as it lies on the floor, the float
    // carries the wanderer up its shaft, and the scene takes it from there (ride)
    wheel: { stand: () => spot(STAND[on]), near: WHEEL.near, turn: () => { const carried = on === "float"; if (!tide.turn()) return false; if (carried && tide.level() === 1) ride(true); return true; } },
    // the float in its shaft, for the stair's foot where the shaft comes up (tidestair.js) and for the ride between the
    // two (scene.js): is it up there (at rest), is it on its way, how far up it is (0 on the hall's floor .. 1 at the
    // top), how far round the wheels stand and which way the next turn goes, whether it has ever carried the wanderer up
    // (rose: it just has), the turn of a wheel from up there, and the middle of the float, where one who rides it stands
    lift: {
      up: () => tide.level() === 1 && !tide.moving(), moving: () => tide.moving(), k: () => (top() - FLOAT.thick) / (TOP - FLOAT.thick),
      turned: () => tide.turned(), next: () => tide.up(), risen: () => risen, rose: () => { risen = true; }, turn: () => tide.turn(),
      middle: new THREE.Vector3(cx + P.x, 0, (fz0 + fz1) / 2),
    },
    // what the saved game keeps of it: the water's level, which way the wheel last sent it, whether the float has ever
    // carried the wanderer up, and where the wanderer stands
    saved: () => ({ level: tide.level(), dir: tide.dir(), risen, on }),
    state: () => ({ level: tide.level(), up: tide.up(), moving: tide.moving(), water: +tide.at().toFixed(2), risen, on, high: +stood.toFixed(2) }),   // for the debug window and the checks
    // every frame (walker: where the wanderer is). The water moves whether anyone is here or not: the float may have
    // been called from the stair's foot
    frame: (dt, t, walker) => {
      tide.frame(dt);
      if (!g.visible) return;
      // where the wanderer stands: it steps onto the float where that lies on the floor, and off it again there
      if (on === "floor" && down() && inPad(walker)) on = "float";
      else if (on === "float" && down() && !inPad(walker)) on = "floor";
      lay();
      // the hall sinks by as much as the wanderer stands high. Carried by the float it follows at once; a small step
      // (onto the float as it lies on the floor, and off it) it follows quickly
      const high = height();
      stood = reduceMotion || (on === "float" && !down()) || Math.abs(high - stood) > 1 ? high : stood + (high - stood) * (1 - Math.exp(-dt * SETTLE));
      show();
      pool.frame(t);
      well.frame(t);
      reef(t);
      exit.frame(t);
    },
  };
};
