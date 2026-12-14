/* ------------------------------------------------------------------
   TWO HANDS — the second room of the Lamp Well's north wing, where
   the bridge has to be waited for.

   One long gap from wall to wall, and one ring. Before the gap a
   stone stands on a pivot, in two pieces on one axle: a low slab, and
   over it a small plate that hangs clear of the floor. A clockwork
   turns them, each at its own pace, like the two hands of a dial.

   With the lantern in the ring each piece throws a shadow of its own.
   The low slab's is short: it begins at the stone's foot and ends in
   the middle of the gap. The plate's begins there, because the plate
   hangs high, and reaches the far side. Each is wide only while its
   piece stands broadside to the flame, and a narrow shadow carries
   nobody. So the gap can be crossed only while the two shadows lie in
   one line, each wide enough: wait for it, then cross. Whoever stands
   on a shadow that turns away under it is caught by the dark, and
   wakes beside the lantern.

   On the far side a slab in the floor sends a bridge of stone out,
   for good, as in the east wing. Behind it a stair goes down through
   a doorway in the back wall: to the floor of the well
   (world/lampwell.js).

   The rules are in scene.js, "the Lamp Well"; the shadows, the gap
   and the bridge are made by lampkit.js. This file draws the room,
   turns the two pieces, and says where the gap can be crossed.

   Once the Great Lamp burns (world/lampwell.js) the clockwork stands
   still, both pieces broadside, and their two shadows lie in one
   line for good, in the lamp's warm light.

   The pale patch on the floor is the way back to the turning beam.
   It follows the room of the turning beam.
------------------------------------------------------------------- */
import * as THREE from "three";
import { vault } from "./lampworks.js";
import { STONE, WAY, DOORWAY, makeLampKit } from "./lampkit.js";

/* tweak freely */
const AWAY = { east: 0, north: 36 };   // where the room lies from the doorway that leads to it: its middle this far east, and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 12, deep: 21.5, tall: 8, apron: 30 };   // the room: its width, its depth (deep enough that whoever steps off the shadow on the far side does not walk straight onto the stair), the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the way back
// the gap: where it begins, where the low slab's shadow ends and the plate's begins, and where it ends (each: how far north
// of the room's open side), and how far down its walls are drawn. The middle follows from the two pieces' heights: change
// those, and it has to move
const GAP = { from: 8.8, mid: 11.8, to: 14.9, deep: 7 };
const RING_AT = { x: 0, far: 3 };                    // the ring in the floor: across from the middle, and how far north of the open side
const WAKE = { x: -1.1, z: 0.6 };                    // where the wanderer wakes beside the lantern in that ring: this far to its side and toward you
// the stone on its pivot: where it stands (far enough from the gap to walk round it), the size of the round it turns on,
// and how much of it is in the walker's way (half a square's side)
const PIVOT = { x: 0, far: 6.6, round: 0.95, keep: 0.7 };
// its two pieces. The low slab: its width, its thickness, its height, and the seconds it takes to go half round. The plate
// over it: its width, its thickness, how high over the floor its underside and its top are (the top lower than the
// lantern's flame), the seconds it takes to go half round, and how many seconds after the slab it comes to stand
// broadside. The plate's underside must not be higher than the slab's top: a gap between them is a gap between their
// shadows, in the middle of the bridge. The plate takes twice as long as the slab, and comes broadside a little after
// it: so every time the two shadows lie in one line there is time to cross both, the slab's first, and in between the
// slab's shadow comes once alone
const LOW = { wide: 1.3, thick: 0.3, tall: 1.6, time: 7 };
const HIGH = { wide: 0.9, thick: 0.15, from: 1.6, to: 2.3, time: 14, late: 1.2 };
const TICK = Math.PI / 8;        // for those who asked for less motion the pieces do not glide: they go on by this much at a time
const SLAB = { x: -3, far: 16.2 };                   // the slab on the far side that sends the stone bridge out: where it lies
const BRIDGE_X = 3.6;                                // the stone bridge: how far across from the middle it comes out
// the stair down in the back wall: across from the middle, how long it is (toward you, from the wall), how many steps are
// drawn, how far the wanderer sinks on it, how dark its last step is, and how far it keeps from its sides
const STAIR = { x: 0, long: 3.4, steps: 5, deep: 1.7, dark: 0.9, keep: 0.5 };
const LOOK = 0.75;               // how much the lens looks down here (0..1; lookDown in lens.js), so that the gap lies open in the picture
const LOST = { rim: 0.6, side: 0.12 };   // the wanderer has lost its footing once it stands this far inside the gap from either rim (nearer than that, a last step still saves it), and this far off every way over it (units)

export const makeTwoHands = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, exitLight, editable, editing, reduceMotion, progress, door, lantern } = kit;
  const { quad, seamInk, courses, doorFill, doorSegs, ring: floorRing, shadows, gapBlocks, slabBridge, nearWall, lampLit, ringFlame, lampShadows } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, f = 0.02;
  const zs = south - GAP.from, zm = south - GAP.mid, zn = south - GAP.to;   // the gap's near edge, its middle, and its far edge
  editable({ id: "two-hands", label: "Lamp Well, north wing: the two hands (it follows the quarry)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor

  /* ---------- the room: two floors with the gap between them, the walls, and the joints of the blocks ---------- */
  const near = south + (editing ? 0 : ROOM.apron), both = { side: THREE.DoubleSide }, floor = flat(STONE.floor, both), side = flat(STONE.side, both);
  g.add(quad([[cx - hw, 0, near], [cx + hw, 0, near], [cx + hw, 0, zs], [cx - hw, 0, zs]], floor));
  g.add(quad([[cx - hw, 0, zn], [cx + hw, 0, zn], [cx + hw, 0, north], [cx - hw, 0, north]], floor));
  g.add(quad([[cx - hw, 0, north], [cx + hw, 0, north], [cx + hw, H, north], [cx - hw, H, north]], flat(STONE.back, both)));
  g.add(quad([[cx - hw, -GAP.deep, zn], [cx + hw, -GAP.deep, zn], [cx + hw, 0, zn], [cx - hw, 0, zn]], flat(STONE.deep, both)));   // the gap's far wall, going down
  for (const s of [-1, 1]) g.add(quad([[cx + s * hw, -GAP.deep, near], [cx + s * hw, -GAP.deep, north], [cx + s * hw, H, north], [cx + s * hw, H, near]], side));
  const seams = seamInk(), joints = [cx - hw, f, north + f, cx + hw, f, north + f, ...courses([cx - hw, north], [cx + hw, north], H, { out: [0, f] })], firm = [];
  for (const s of [-1, 1]) {
    joints.push(cx + s * hw, f, south, cx + s * hw, f, zs, cx + s * hw, f, zn, cx + s * hw, f, north, cx + s * hw, 0, north + f, cx + s * hw, H, north + f);
    joints.push(...courses([cx + s * hw, south], [cx + s * hw, north], H, { out: [-s * f, 0], seed: 2 }));
    firm.push(cx + s * hw - s * f, 0, zs, cx + s * hw - s * f, -GAP.deep, zs, cx + s * hw - s * f, 0, zn, cx + s * hw - s * f, -GAP.deep, zn);
  }
  joints.push(...courses([cx - hw, zn], [cx + hw, zn], GAP.deep, { y0: -GAP.deep, out: [0, f], seed: 3 }));
  firm.push(cx - hw, f, zs, cx + hw, f, zs, cx - hw, f, zn, cx + hw, f, zn);   // the gap's two edges

  /* ---------- the stair down, through the doorway in the back wall ---------- */
  // drawn flat on the floor, as the stair in the quarry is: each step a band, darker than the one before, down to the dark of
  // the doorway. Whoever walks down it sinks into the floor as it goes
  const T = STAIR, sx = cx + T.x, sw = DOORWAY.wide / 2, top = north + T.long, run = T.long / T.steps;
  for (let i = 0; i < T.steps; i++) {
    const z0 = top - i * run, z1 = z0 - run;
    g.add(quad([[sx - sw, 0.026, z0], [sx + sw, 0.026, z0], [sx + sw, 0.026, z1], [sx - sw, 0.026, z1]], flat(STONE.dark, { ...both, transparent: true, opacity: T.dark * (i + 1) / T.steps, depthWrite: false, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), -0.78));
    firm.push(sx - sw, 0.03, z0, sx + sw, 0.03, z0);
  }
  firm.push(sx - sw, 0.03, top, sx - sw, 0.03, north, sx + sw, 0.03, top, sx + sw, 0.03, north);
  const way = new THREE.Group(), mouth = doorFill(flat(STONE.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  way.position.set(sx, 0, north + f * 2);
  const outline = lines(doorSegs(1), inkLine(STONE.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 }));
  outline.position.z = f;
  way.add(mouth, outline);
  g.add(way);
  // what a click on the stair hits: its steps and the doorway lead down to the floor of the well
  const steps = quad([[sx - sw, 0.02, top], [sx + sw, 0.02, top], [sx + sw, 0.02, north], [sx - sw, 0.02, north]], floor, -0.79);
  g.add(steps);
  steps.userData.to = mouth.userData.to = "floor";

  /* ---------- the ring, and the stone on its pivot: a low slab and a plate over it, on one axle ---------- */
  const ringZ = south - RING_AT.far, ring = floorRing([cx + RING_AT.x, ringZ], 0);
  g.add(ring.group);
  const P = PIVOT, px = cx + P.x, pz = south - P.far, carve = () => inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.6 });
  const stone = [flat(STONE.block), flat(STONE.side), flat(STONE.block), flat(STONE.block), flat(STONE.block), flat(STONE.back)];
  // a piece: a block of this width and thickness from y0 up to y1, turning about the axle
  const piece = (S, y0, y1) => {
    const turning = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BoxGeometry(S.wide, y1 - y0, S.thick), stone);
    mesh.position.y = (y0 + y1) / 2;
    turning.add(mesh, lines(boxEdges(-S.wide / 2, S.wide / 2, y0, y1, -S.thick / 2, S.thick / 2), carve()));
    turning.position.set(px, 0, pz);
    g.add(turning);
    // its corners on the floor, as it stands just now (angle 0: broadside to the ring)
    const corners = [[0, 0], [0, 0], [0, 0], [0, 0]];
    const stand = (angle) => {
      turning.rotation.y = angle;
      const c = Math.cos(angle), s = Math.sin(angle);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], i) => { const x = u * S.wide / 2, z = v * S.thick / 2; corners[i][0] = px + x * c + z * s; corners[i][1] = pz - x * s + z * c; });
    };
    return { corners, stand };
  };
  const low = piece(LOW, 0, LOW.tall), high = piece(HIGH, HIGH.from, HIGH.to);
  g.add(lines([px, LOW.tall, pz, px, HIGH.to + 0.25, pz], inkLine(STONE.carve, 1.9, { over: 0, wob: 0.3, opacity: 0.85 })));   // the axle
  // the round the stone turns on: a circle in the floor, drawn in the pale blue of the things the lantern has to do with, and eight marks, as on a dial
  const round = [];
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, b = ((i + 1) / 32) * Math.PI * 2; round.push(px + Math.cos(a) * P.round, 0.03, pz + Math.sin(a) * P.round, px + Math.cos(b) * P.round, 0.03, pz + Math.sin(b) * P.round); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); round.push(px + c * P.round * 1.08, 0.03, pz + s * P.round * 1.08, px + c * P.round * (i % 2 ? 1.2 : 1.32), 0.03, pz + s * P.round * (i % 2 ? 1.2 : 1.32)); }
  g.add(lines(round, inkLine(STONE.drawn, 1.7, { over: 0, wob: 0.3, opacity: 0.55 })));
  // how far each piece has turned (0, and every half turn after it: broadside to the ring)
  let turnedLow = 0, turnedHigh = -HIGH.late / HIGH.time * Math.PI;
  const shown = (a) => (reduceMotion ? Math.round(a / TICK) * TICK : a);
  const stand = () => { low.stand(shown(turnedLow)); high.stand(shown(turnedHigh)); };
  stand();

  /* ---------- the slab on the far side and the stone bridge it sends out; the two shadows; where the gap can be crossed ---------- */
  const bridge = slabBridge(g, { slab: [cx + SLAB.x, south - SLAB.far], x: cx + BRIDGE_X, near: zs, far: zn, isOut: !!(progress.well && progress.well.hands), done: () => { progress.well = { ...progress.well, hands: true }; } });
  // the gap is two halves, one behind the other: the slab's shadow has to carry over the first, the plate's over the second
  const halves = [{ box: { minX: cx - hw, maxX: cx + hw, minZ: zm, maxZ: zs }, across: "z" }, { box: { minX: cx - hw, maxX: cx + hw, minZ: zn, maxZ: zm }, across: "z" }];
  const floors = [{ minX: cx - hw, maxX: cx + hw, minZ: zs, maxZ: near }, { minX: cx - hw, maxX: cx + hw, minZ: north, maxZ: zn }];
  const shades = [shadows(g, { floors, gaps: halves }), shadows(g, { floors, gaps: halves })];   // the slab's, and the plate's
  const blocks = halves.map(h => gapBlocks(h, 3));
  // once the Great Lamp burns, the clockwork stands still with both pieces broadside, and their two shadows lie in one
  // line for good, in its warm light: as if the lantern stood in the ring
  const lampShades = [lampShadows(g, { floors, gaps: halves }), lampShadows(g, { floors, gaps: halves })], lampAt = ringFlame(new THREE.Vector3(cx + RING_AT.x, 0, ringZ));
  // the ways over each half: the shadow that belongs to it, while it carries, the Great Lamp's, and the stone bridge, once it is out
  const ways = (i) => [shades[i].carries[i], lampShades[i].carries[i], bridge.way()].filter(Boolean);
  const lay = () => blocks.forEach((b, i) => b.lay(ways(i)));
  lay();
  // the wanderer stands in the gap, and on nothing: the shadow it stood on has turned away
  const lost = (p) => {
    if (!p || p.z > zs - LOST.rim || p.z < zn + LOST.rim) return false;
    return !ways(p.z > zm ? 0 : 1).some(w => p.x > w[0] - LOST.side && p.x < w[1] + LOST.side);
  };

  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  vault(kit, g, cx, north, south, hw, H, "north");
  g.add(nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors: [cx], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seams.ink), lines(firm, carve()));

  return {
    group: g,
    meshes: [exit.mesh, ring.hit, steps, mouth],   // what can be clicked here: the way back, the ring, and the stair down
    obstacles: [...blocks.flatMap(b => b.blocks), { box: { minX: px - P.keep, maxX: px + P.keep, minZ: pz - P.keep, maxZ: pz + P.keep } }],   // the gap, and the stone on its pivot
    dark: true,                      // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    // the lantern's light lies only where there is a floor: none of it over the gap
    cut: [new THREE.Plane(new THREE.Vector3(0, 0, 1), -zs), new THREE.Plane(new THREE.Vector3(0, 0, -1), zn)],
    // the ring that takes the lantern's staff: where it is, that the lantern hangs on its north side (toward the stone), and
    // where the wanderer wakes beside it
    rings: [{ at: new THREE.Vector3(cx + RING_AT.x, 0, ringZ), north: true, wake: new THREE.Vector3(cx + RING_AT.x + WAKE.x, 0, ringZ + WAKE.z) }],
    down: () => LOOK,
    // the stair down to the floor of the well: its head (where the wanderer steps onto it), its far end in the doorway,
    // half the width that can be walked, and how far down the wanderer is at a spot on it
    stair: { head: new THREE.Vector3(sx, 0, top), end: new THREE.Vector3(sx, 0, north + 0.3), half: sw - T.keep, rise: (at) => -T.deep * THREE.MathUtils.clamp((top - at.z) / T.long, 0, 1) },
    // every frame, while you are in it. here: the lantern is in this room; set: it stands in the ring; walker: where the
    // wanderer is. It answers true while the wanderer has lost its footing over the gap
    frame: (dt, t, here, set, walker) => {
      if (!g.visible) return false;
      exit.frame(t);
      seams.lit(here ? lantern.light().power : 0);
      ring.frame(t, here && !set);
      // the clockwork: each piece goes round at its own pace (until the Great Lamp burns: then both stand broadside, for good)
      if (lampLit()) turnedLow = turnedHigh = 0;
      else { turnedLow += dt / LOW.time * Math.PI; turnedHigh += dt / HIGH.time * Math.PI; }
      stand();
      const F = here ? lantern.lamps[0].at : null;
      shades[0].cast(F, set, low.corners, LOW.tall);
      shades[1].cast(F, set, high.corners, HIGH.to, HIGH.from);
      lampShades[0].cast(lampAt, low.corners, LOW.tall);
      lampShades[1].cast(lampAt, high.corners, HIGH.to, HIGH.from);
      bridge.frame(dt, walker);   // a step on the slab in the floor sends the stone bridge out, for good
      lay();
      return set && lost(walker);
    },
  };
};
