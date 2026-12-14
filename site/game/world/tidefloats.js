/* ------------------------------------------------------------------
   THE FLOAT STAIR — the west wing of the Tide Halls: a row of floats
   on chains of different lengths, which lie as a stair at one level
   of the water only.

   A long hall of cut blocks, seen cut open from the south. The
   wanderer comes in at its east end. A low wall, the weir, divides
   the hall in two chambers, each with water of its own.

   The first chamber is the lift. A float lies in it against the
   weir, and a tide wheel hangs on a shaft beside it. Its water goes
   between low and half: at half the float lies level with the weir's
   top, and whoever stood on it walks off onto the weir.

   Over the weir two tide wheels hang on the back wall. The east one
   turns the first chamber's water again, from up there. The west one
   turns the water of the second chamber, where four floats lie in a
   row, each held to the floor by a chain, each chain a little longer
   than the one before it. At low water they lie on the floor. At
   half water they lie level with the weir, a flat way that leads to
   nothing. At high water every float is held under by its chain, and
   the four of them lie as a stair from the weir up to the landing at
   the hall's west end. The wanderer walks up it under water: nothing
   harms it.

   At the top of the stair hangs the gate: a block of stone on a
   chain that runs over two pulleys to the float of the first
   chamber. While that float is up, the block stands on the landing's
   edge and bars the way. Only when the first chamber's water is let
   down again, from the weir, the float sinks and draws the block up.
   The way back is gone for as long: the same wheel brings it back.

   On the landing a windlass hangs on the back wall, a sluice wheel
   with a chain that goes down through the floor. Turned, for good,
   it hauls the chain that hangs in the Cistern and lifts the grating
   in the basin there (tidecistern.js; scene.js asks `chained`).

   The lens never follows a height, so the hall does: it sinks by as
   much as the wanderer has risen (`frame`), as the Sill does.

   The pale patch on the floor is the way back onto the Cistern's top
   gallery. It is bare: plain shapes and the joints of the stone, to
   judge the place by. With reduced motion the water stands at its
   new level at once, and floats, block and chains with it.
------------------------------------------------------------------- */
import { makeReef } from "./tidereef.js";
import * as THREE from "three";
import { HALL, WAY, TIDE, WHEEL, FLOAT, makeTideKit } from "./tidekit.js";

/* tweak freely */
const AWAY = { east: -12, north: 14 };   // where the hall lies from the doorway that leads to it: its middle this far east (less than 0: west), and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 30, deep: 9.5, tall: 11.6, apron: 30 };   // the hall: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6, edge: 0.5 };   // how far the walker keeps from the side walls, from the back wall, from the way back, and from an edge it could fall from
const ENTRY = { x: 12 };       // the way back to the Cistern: how far east of the hall's middle it lies
const WEIR = { x: 2.2, wide: 3.6, tall: 2.8 };   // the low wall between the two chambers: how far east of the hall's middle its own middle stands, its width (one walks on it), and its height
// the float of the first chamber, the lift: its width, its depth, the gap between it and the walls it lies against, and
// how far the walker keeps from its edges while it is off the floor
const PAD = { wide: 3.2, deep: 2.8, gap: 0.06, keep: 0.4 };
const RAILS = { in: 0.5, wide: 0.14, over: 0.5 };   // the two rails of the lift on the back wall: how far inside the float's edges they stand, their width, and how far they stand up over the weir's height
const SHAFT = { east: 0.85, thick: 0.12, over: 0.8 };   // the shaft of the first chamber's wheels: how far east of the lift it stands, its thickness, and how far it stands up over its rod
// the stair: how many floats, the width of each, how much higher each is held than the one before (the first that much
// over the weir, the landing that much over the last), and how thick their chains are drawn
const STAIR = { floats: 4, wide: 1.5, rise: 0.5, chain: 0.06 };
const REACH = 0.55;            // the highest step the wanderer takes from one thing onto the next
const LANDING = { deep: 4.8 };   // the landing at the west end: how far it stands out from the back wall (its height comes from the stair)
// the gate at the top of the stair: a block on a chain. thick: how wide it is along the way; in: how far from the
// landing's edge it stands; over: how far past the stair's depth it reaches toward you; pulley: the size of the two
// pulleys, and how far over the block's highest place they hang; chain: how thick the chain is drawn
const GATE = { thick: 0.9, in: 0.2, over: 0.2, pulley: [0.22, 0.4], chain: 0.07 };
// the wheels over the weir: how far to either side of its middle they hang (the first chamber's to the east, the
// stair's to the west), where the wanderer stands to turn either: this far toward you from the back wall, and how far in
// from the lift's edge at the weir it stands to turn the first chamber's from the lift, to be carried down
const OVER = { apart: 1, stand: 1, lift: 0.5 };
// where the wanderer stands to turn the first chamber's lower wheel, each as [east of the shaft, toward you from the
// back wall]: on the floor, and on the float as it lies on the floor
const STAND = { floor: [1, 1], float: [-1.3, 1] };
// the windlass on the landing: how far east of the hall's middle it hangs (less than 0: west), where the wanderer stands
// to turn it ([east of it, toward you from the wall]), how far west of it its chain goes down through the floor, the size
// of the hole there, and the seconds the hauling takes
const WINDLASS = { x: -10.4, stand: [1.25, 1], hole: 1.5, size: 0.5, time: 1.6 };
const SETTLE = 14;             // how quickly the hall follows a step up or down; the higher, the quicker
// the hall's wheels, by the number a click on one carries: the first chamber's lower wheel, its wheel over the weir, the
// stair's wheel over the weir, the windlass
const LOW = 0, LIFT = 1, STEPS = 2, HAUL = 3;

export const makeTideFloats = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, exitLight, editable, editing, reduceMotion, progress, sounds, door } = kit;
  const { quad, courses, seamInk, firmInk, nearWall, water: makeWater, wheel: makeWheel, sluice: makeSluice, float: makeFloat, tide: makeTide, smooth } = makeTideKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, W = WEIR.tall, f = 0.02;
  const x0 = cx - hw, x1 = cx + hw, zw = south - 0.3, near = south + (editing ? 0 : ROOM.apron), ex = cx + ENTRY.x;
  // from east to west: the shaft, the lift, the weir, the floats of the stair, the landing
  const P = PAD, S = STAIR, wex = cx + WEIR.x + WEIR.wide / 2, wwx = wex - WEIR.wide, wmid = (wex + wwx) / 2;
  const ax0 = wex + P.gap, ax1 = ax0 + P.wide, apx = (ax0 + ax1) / 2, fz0 = north + P.gap, fzs = fz0 + P.deep, zc = (fz0 + fzs) / 2, shaftX = ax1 + SHAFT.east;
  const pitch = S.wide + P.gap, lex = wwx - S.floats * pitch, face = north + LANDING.deep, LAND = W + (S.floats + 1) * S.rise;
  const caps = Array.from({ length: S.floats }, (_, k) => W + (k + 1) * S.rise);   // how high the top of each float is held, from the weir on
  editable({ id: "tide-floats", label: "Tide Halls: the Float Stair (it follows the Cistern)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor
  const reef = makeReef(kit, HALL, g, [
    ...[-10.8, -4.95, 1, 7.35, 12.42].map((off, i) => [cx + off, i ? 5.88 : 6, north, 1.76, i ? 2.94 : 2.4])
  ]);

  /* ---------- the hall: its floor, the walls, the weir between the chambers, the landing at the west end ---------- */
  const both = { side: THREE.DoubleSide }, floor = flat(HALL.floor, both), side = flat(HALL.side, both), back = flat(HALL.back, both);
  g.add(quad([[x0, 0, near], [x1, 0, near], [x1, 0, north], [x0, 0, north]], floor));
  g.add(quad([[x0, 0, north], [x1, 0, north], [x1, H, north], [x0, H, north]], back));
  for (const x of [x0, x1]) g.add(quad([[x, 0, near], [x, 0, north], [x, H, north], [x, H, near]], side));
  const joints = [...courses([x0, north], [x1, north], H, { out: [0, f], seed: 2 })], firm = [x0, f, north + f, x1, f, north + f];
  for (const s of [-1, 1]) {
    const x = cx + s * hw;
    joints.push(...courses([x, south], [x, north], H, { out: [-s * f, 0], seed: 3 }));
    firm.push(x, f, south, x, f, north, x, 0, north + f, x, H, north + f);
  }
  // the weir: from the back wall toward you, cut where the wall on your side stands, like the hall itself
  for (const [x, s] of [[wwx, -1], [wex, 1]]) {
    g.add(quad([[x, 0, zw], [x, 0, north], [x, W, north], [x, W, zw]], side));
    joints.push(...courses([x, zw], [x, north], W, { out: [s * f, 0], seed: 5 + s }));
    firm.push(x + s * f, f, zw, x + s * f, f, north, x + s * f, W, zw, x + s * f, W, north);
  }
  g.add(quad([[wwx, W, zw], [wex, W, zw], [wex, W, north], [wwx, W, north]], floor));
  g.add(quad([[wwx, 0, zw], [wex, 0, zw], [wex, W, zw], [wwx, W, zw]], flat(HALL.dark, both)));   // its cut end
  firm.push(...boxEdges(wwx, wex, 0, W, zw + f, zw + f), wwx, W + f, north + f, wex, W + f, north + f);
  // the landing: a ledge on the back wall at the west end, as high as the stair leads
  g.add(quad([[x0, 0, face], [lex, 0, face], [lex, LAND, face], [x0, LAND, face]], back));
  g.add(quad([[x0, LAND, face], [lex, LAND, face], [lex, LAND, north], [x0, LAND, north]], floor));
  g.add(quad([[lex, 0, face], [lex, 0, north], [lex, LAND, north], [lex, LAND, face]], side));
  joints.push(...courses([x0, face], [lex, face], LAND, { out: [0, f], seed: 7 }), ...courses([lex, face], [lex, north], LAND, { out: [f, 0], seed: 8 }));
  firm.push(x0, f, face + f, lex, f, face + f, x0, LAND, face + f, lex, LAND, face + f, lex + f, 0, face + f, lex + f, LAND, face + f, lex + f, LAND, face, lex + f, LAND, north, lex + f, f, face, lex + f, f, north, x0, LAND + f, north + f, lex, LAND + f, north + f);

  /* ---------- the tide: the water of both chambers, the lift, the floats on their chains, the wheels ---------- */
  // the first chamber's water goes between low and half (the lift's top then lies level with the weir). The second
  // chamber's has three levels: low, level with the weir, and so high that the last float is held by its chain
  const saved = progress.tide && progress.tide.floats ? progress.tide.floats : {};
  const tideA = makeTide([0, W - TIDE.free], saved.lift), tideB = makeTide([0, W - TIDE.free, caps[S.floats - 1] - TIDE.free], saved.stair);
  const poolA = makeWater({ x0: wex, x1, north, south: zw }), poolB = makeWater({ x0, x1: wwx, north, south: zw });
  g.add(poolA.group, poolB.group);
  const iron = flat(HALL.iron), ironInk = inkLine(HALL.carve, 1.4, { over: 0, wob: 0.3, opacity: 0.6 }), ironEdges = [];
  // a piece of iron on the back wall, from xa to xb and from ya to yb
  const bar = (xa, xb, ya, yb, thick = SHAFT.thick) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(xb - xa, yb - ya, thick), iron);
    m.position.set((xa + xb) / 2, (ya + yb) / 2, north + thick / 2);
    ironEdges.push(...boxEdges(xa, xb, ya, yb, north, north + thick));
    g.add(m);
  };
  // a length of chain, hung upright: drawn one unit long from its upper end down, and stretched to its length (set)
  const chain = (x, z, thick) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(thick, 1, thick), iron);
    g.add(m);
    return { set: (y0, y1) => { m.visible = y1 - y0 > 0.04; m.scale.y = Math.max(y1 - y0, 0.001); m.position.set(x, (y0 + y1) / 2, z); } };
  };
  const lift = makeFloat({ wide: P.wide, deep: P.deep });
  g.add(lift);
  for (const x of [ax0 + RAILS.in, ax1 - RAILS.in]) bar(x - RAILS.wide / 2, x + RAILS.wide / 2, 0, W + RAILS.over, 0.05);
  // the first chamber's wheels: one over the floor beside the lift, one over the weir, on one shaft and its rod
  const hubUp = W + WHEEL.high, t = SHAFT.thick / 2, wheelZ = north + SHAFT.thick + 0.06;
  const wheels = [[shaftX, WHEEL.high], [wmid + OVER.apart, hubUp], [wmid - OVER.apart, hubUp]].map(([x, y], i) => { const w = makeWheel(i); w.group.position.set(x, y, wheelZ); g.add(w.group); return w; });
  bar(shaftX - t, shaftX + t, 0, hubUp + SHAFT.over);
  bar(wmid + OVER.apart, shaftX, hubUp - t, hubUp + t);
  // the stair's wheel, over the weir: its rod runs on to the second chamber and down its back wall
  const downX = wwx - 0.3;
  bar(downX, wmid - OVER.apart, hubUp - t, hubUp + t);
  bar(downX - t, downX + t, 0, hubUp);
  // the floats of the stair, each with its ring in the floor and its chain
  const steps = caps.map((cap, k) => {
    const pad = makeFloat({ wide: S.wide, deep: P.deep }), x = wwx - P.gap - S.wide / 2 - k * pitch, z = fzs - 0.35;
    g.add(pad);
    ironEdges.push(...boxEdges(x - 0.12, x + 0.12, 0, 0.08, z - 0.12, z + 0.12));
    return { pad, x, cap, chain: chain(x, z, S.chain) };
  });
  // the gate: the block at the landing's edge, and the chain from it over two pulleys to the lift
  const G = GATE, travel = W - FLOAT.thick, gx1 = lex - G.in, gx0 = gx1 - G.thick, gxm = (gx0 + gx1) / 2, gz1 = fzs + G.over, pulleyY = LAND + 2 * travel + 0.1 + G.pulley[1];
  const block = new THREE.Group(), blockBox = new THREE.Mesh(new THREE.BoxGeometry(G.thick, travel + 0.1, gz1 - north - f), flat(HALL.block));
  blockBox.position.set(gxm, (travel + 0.1) / 2, (north + f + gz1) / 2);
  block.add(blockBox, lines(boxEdges(gx0, gx1, 0, travel + 0.1, north + f, gz1), firmInk(0.75)));
  g.add(block);
  for (const x of [gxm, apx]) {
    const round = new THREE.Mesh(new THREE.TorusGeometry(G.pulley[0], 0.05, 6, 14), iron), arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, zc - north), iron);
    round.position.set(x, pulleyY, zc);
    arm.position.set(x, pulleyY, (north + zc) / 2);
    g.add(round, arm);
  }
  const along = new THREE.Mesh(new THREE.BoxGeometry(apx - gxm, G.chain, G.chain), iron);
  along.position.set((apx + gxm) / 2, pulleyY + G.pulley[0], zc);
  g.add(along);
  const overLift = chain(apx, zc, G.chain), overGate = chain(gxm, zc, G.chain);
  // the windlass on the landing, and its chain: a short way along the wall, over a pulley and down through the floor
  const N = WINDLASS, windX = cx + N.x, holeX = windX - N.hole, windlass = makeSluice(HAUL);
  windlass.group.position.set(windX, LAND + WHEEL.high, wheelZ);
  g.add(windlass.group);
  bar(holeX, windX, LAND + WHEEL.high - 0.035, LAND + WHEEL.high + 0.035, 0.07);
  bar(holeX - 0.035, holeX + 0.035, LAND, LAND + WHEEL.high, 0.07);
  g.add(quad([[holeX - N.size / 2, LAND + f, north + N.size], [holeX + N.size / 2, LAND + f, north + N.size], [holeX + N.size / 2, LAND + f, north + f], [holeX - N.size / 2, LAND + f, north + f]], flat(HALL.dark, both)));
  g.add(lines(ironEdges, ironInk));

  /* ---------- where the wanderer can walk: on the first chamber's floor, on the lift, on the weir, on the floats of
     the stair, on the landing ---------- */
  // (a game that was left in here is picked up where the wanderer stood; whoever comes in afresh stands on the floor)
  const left = progress.inside === "floats" && progress.walker ? progress.walker : null;
  const inLift = (at) => at.x > ax0 && at.x < ax1 && at.z > north && at.z < fzs, inWay = (at) => at.z < fzs;
  let on = !left ? "floor"
    : saved.on === "land" && left.x < lex ? "land"
    : saved.on === "row" && left.x > lex && left.x < wwx && inWay(left) && tideB.level() > 0 ? "row"
    : saved.on === "weir" && left.x > wwx && left.x < wex && inWay(left) ? "weir"
    : saved.on === "float" && inLift(left) ? "float" : "floor";
  let stood = 0, hauled = !!saved.chain, hauledK = hauled ? 1 : 0, wx = left ? left.x : ex;
  const box = {}, edge = { box: {} }, K = KEEP, away = { minX: x0 - 1, maxX: x0 - 1, minZ: south + 900, maxZ: south + 900 };
  const onFloor = { minX: wex + K.edge, maxX: x1 - K.side, minZ: north + K.back, maxZ: south - K.front };
  const onLift = { minX: ax0 + P.keep, maxX: ax1 - P.keep, minZ: fz0 + P.keep, maxZ: fzs - P.keep };
  const way = { minZ: north + K.back, maxZ: fzs - P.keep };   // the strip along the back wall in which the lift, the weir and the stair lie
  const onLand = { minX: x0 + K.side, maxX: lex - K.edge, minZ: north + K.back, maxZ: face - K.edge };
  const liftTop = () => Math.max(FLOAT.thick, tideA.at() + TIDE.free);
  const stepTop = (k) => Math.min(caps[k], Math.max(FLOAT.thick, tideB.at() + TIDE.free));
  const under = () => THREE.MathUtils.clamp(Math.floor((wwx - P.gap - wx) / pitch), 0, S.floats - 1);   // which float of the stair the wanderer is over
  const down = () => liftTop() <= FLOAT.thick + 0.001, up = () => !tideA.moving() && tideA.level() === 1;   // the lift lies on the floor; it lies level with the weir
  const joined = () => Math.abs(stepTop(0) - W) <= REACH;   // the first float of the stair is a step from the weir
  // the stair leads onto the landing: its last float is a step below it, and the gate's block is drawn all the way up
  const through = () => !tideB.moving() && LAND - stepTop(S.floats - 1) <= REACH && down() && !tideA.moving();
  const moving = () => tideA.moving() || tideB.moving();
  const lay = () => {
    const low = on === "floor" || (on === "float" && down()), east = up() ? ax1 - P.keep : wex - K.edge, west = !joined() ? wwx + K.edge : through() ? onLand.minX : lex + P.keep;
    Object.assign(box, low ? onFloor
      : on === "float" && !up() ? onLift
      : on === "land" ? { ...onLand, maxX: through() ? east : onLand.maxX }
      : on === "row" && !joined() ? { minX: lex + P.keep, maxX: wwx - P.gap - P.keep, ...way }
      : { minX: west, maxX: east, ...way });
    // from the landing the way down the stair is only as deep as the floats: east of the landing's edge a block stands
    // for the drop beside them (the walker keeps a little off every block by itself: it ends just outside their edge)
    Object.assign(edge.box, on === "land" && through() ? { minX: lex - K.edge + 0.45, maxX: x1 + 1, minZ: fzs + 0.05, maxZ: south + 1 } : away);
  };
  const height = () => (on === "land" ? LAND : on === "row" ? stepTop(under()) : on === "weir" ? W : on === "float" ? liftTop() : 0);   // how high over the hall's floor the wanderer stands
  const show = () => {
    const a = liftTop(), blockY = LAND + travel - (a - FLOAT.thick);   // the block comes down by as much as the lift goes up
    poolA.set(tideA.at());
    poolB.set(tideB.at());
    lift.position.set(apx, a - FLOAT.thick, zc);
    steps.forEach((s, k) => { const y = stepTop(k) - FLOAT.thick; s.pad.position.set(s.x, y, zc); s.chain.set(0, y); });
    block.position.y = blockY;
    overLift.set(a, pulleyY);
    overGate.set(blockY + travel + 0.1, pulleyY);
    wheels.forEach((w, i) => { const tide = i === STEPS ? tideB : tideA; w.turn(tide.turned()); w.next(tide.up()); });
    windlass.set(smooth(hauledK));
    g.position.y = -stood;
  };
  stood = height();
  lay();
  show();

  const exit = exitLight({ cx: ex, z: zw, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  g.add(nearWall({ x0, x1, z: zw, doors: [ex], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seamInk()), lines(firm, firmInk()));

  const spot = (x, toward) => new THREE.Vector3(x, 0, north + toward);
  // which wheels are at hand: the lower one from the first chamber's floor and from the lift as it lies there; the two
  // over the weir from wherever the weir can be walked to (the first chamber's also from the lift as it lies level with
  // the weir: whoever turns it from there is carried down); the windlass from the landing
  const atWeir = () => on === "weir" || (on === "float" && up()) || (on === "row" && joined()) || (on === "land" && through());
  const stand = (i) => (i === LOW ? (on === "floor" ? spot(shaftX + STAND.floor[0], STAND.floor[1]) : on === "float" && down() ? spot(shaftX + STAND.float[0], STAND.float[1]) : null)
    : i === HAUL ? (on === "land" || ((on === "row" || on === "weir") && through()) ? spot(windX + N.stand[0], N.stand[1]) : null)
    : i === LIFT && on === "float" && up() ? spot(ax0 + OVER.lift, OVER.stand)
    : atWeir() ? spot(wmid, OVER.stand) : null);
  const turn = (i) => {
    if (moving()) return false;
    if (i === LOW) return (on === "floor" || (on === "float" && down())) && tideA.turn();
    if (i === LIFT) return (on === "weir" || (on === "float" && up())) && tideA.turn();
    if (i === STEPS) return on === "weir" && tideB.turn();
    if (on !== "land" || hauled) return false;
    hauled = true;   // for good
    if (reduceMotion) hauledK = 1;
    sounds.grind();
    return true;
  };
  return {
    group: g,
    meshes: [exit.mesh, ...wheels.map(w => w.hit), windlass.hit],   // what can be clicked here: the way back, the wheels, the windlass
    obstacles: [edge],
    dark: true,                      // under the sea's bed: the rock's dark behind the picture, whatever the hour (scene.js)
    box,
    entry: new THREE.Vector3(ex, 0, south - 2),
    wings: new THREE.Vector3(ex, 0, south + 1.5),
    wide: WAY.wide / 2,
    shut: () => !(on === "floor" || (on === "float" && down())),   // the way back is on the first chamber's floor
    // the wheels (i: the number a click on one carries): where the wanderer stands to turn it from where it is (null: it
    // cannot be come near from there), how near that place it must come, and the turn itself (false if nothing came of it)
    wheel: { stand, near: WHEEL.near, turn },
    arrive: () => { on = "floor"; wx = ex; stood = height(); lay(); show(); },   // the wanderer comes in from the Cistern: it stands on the floor
    chained: () => hauled,           // the windlass is turned: the grating in the Cistern's basin stands lifted
    // what the saved game keeps of it: each chamber's level and which way its wheel last sent it, whether the chain is
    // hauled, and where the wanderer stands
    saved: () => ({ lift: { level: tideA.level(), dir: tideA.dir() }, stair: { level: tideB.level(), dir: tideB.dir() }, chain: hauled, on }),
    state: () => ({ lift: tideA.level(), stair: tideB.level(), chain: hauled, moving: moving(), gate: +(liftTop() - FLOAT.thick).toFixed(2), on, high: +stood.toFixed(2) }),   // for the debug window and the checks
    // every frame, while you are in it (walker: where the wanderer is)
    frame: (dt, time, walker) => {
      if (!g.visible) return;
      tideA.frame(dt);
      tideB.frame(dt);
      hauledK = Math.min(1, hauledK + (hauled ? dt / N.time : 0));
      wx = walker.x;
      // where the wanderer stands: it steps onto the lift where that lies on the floor, and off it again there; from
      // the lift onto the weir where the two lie level; from the weir onto the stair's first float, and from its last
      // onto the landing, and back
      if (on === "floor" && down() && inLift(walker)) on = "float";
      else if (on === "float" && down() && !inLift(walker)) on = "floor";
      else if (on === "float" && up() && walker.x < wex) on = "weir";
      else if (on === "weir" && walker.x > wex) on = "float";
      else if (on === "weir" && walker.x < wwx) on = "row";
      else if (on === "row" && walker.x > wwx) on = "weir";
      else if (on === "row" && walker.x < lex) on = "land";
      else if (on === "land" && walker.x > lex) on = "row";
      lay();
      // the hall sinks by as much as the wanderer stands high. Carried by the lift it follows at once; a step it follows
      // quickly
      const tall = height();
      stood = reduceMotion || (on === "float" && !down()) || Math.abs(tall - stood) > 1 ? tall : stood + (tall - stood) * (1 - Math.exp(-dt * SETTLE));
      show();
      poolA.frame(time);
      poolB.frame(time);
      reef(time);
      exit.frame(time);
    },
  };
};
