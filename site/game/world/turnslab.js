/* ------------------------------------------------------------------
   TURNING SLAB — the last room of the Lamp Well's east wing, where a
   stone can be turned, and its shadow with it.

   One gap again, from wall to wall, and one ring. But the stone that
   stands before the gap is a thin slab on a pivot, and it stands edge
   on to the ring: its shadow is no more than a line, and a line
   carries nobody. Click the slab and the wanderer goes and pushes it
   a quarter round. Broadside, its shadow is a wide deck. (Pushed
   again, it stands edge on once more.)

   On the far side a slab in the floor sends a bridge of stone out,
   for good, as in the rooms before. Behind it a stair goes down
   through a doorway in the back wall: to the well again, one gallery
   lower (world/lampwell.js).

   The rules are in scene.js, "the Lamp Well"; the shadow, the gap and
   the bridge are made by lampkit.js. This file draws the room, turns
   the slab, and says where the gap can be crossed.

   Once the Great Lamp burns (world/lampwell.js) the slab's shadow
   lies there for good, in the lamp's warm light: over the gap while
   the slab stands broadside.

   The pale patch on the floor is the way back to the two rings.
   It follows the room of the two rings.
------------------------------------------------------------------- */
import * as THREE from "three";
import { vault } from "./lampworks.js";
import { STONE, WAY, DOORWAY, makeLampKit } from "./lampkit.js";

/* tweak freely */
const AWAY = { east: 0, north: 36 };   // where the room lies from the doorway that leads to it: its middle this far east, and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 12, deep: 18, tall: 8, apron: 30 };   // the room: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the way back
const GAP = { from: 8, to: 12, deep: 7 };            // the gap: where it begins and ends (how far north of the room's open side), and how far down its walls are drawn
const RING_AT = { x: 0, far: 3 };                  // the ring in the floor: across from the middle, and how far north of the open side
const WAKE = { x: -1.1, z: 0.6 };                    // where the wanderer wakes beside the lantern in that ring: this far to its side and toward you
// the slab on its pivot: where it stands, its width, its thickness, its height (lower than the lantern's flame), the size of the
// round it turns on, where the wanderer stands to push it (from its middle: to the side, and toward you), how near that
// spot it must have come, and the seconds a quarter turn takes
const PIVOT = { x: 0, far: 6.4, wide: 2.2, thick: 0.3, tall: 2, round: 1.3, stand: [-1.9, 0.5], near: 0.8, time: 1.6 };
const SLAB = { x: -3, far: 13.4 };                   // the slab on the far side that sends the stone bridge out: where it lies
const BRIDGE_X = 3.6;                                // the stone bridge: how far across from the middle it comes out
// the stair down in the back wall: across from the middle, how long it is (toward you, from the wall), how many steps are
// drawn, how far the wanderer sinks on it, how dark its last step is, and how far it keeps from its sides
const STAIR = { x: 0, long: 3.6, steps: 5, deep: 1.7, dark: 0.9, keep: 0.5 };
const LOOK = 0.7;                // how much the lens looks down here (0..1; lookDown in lens.js), so that the gap lies open in the picture

export const makeTurnSlab = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, exitLight, editable, editing, reduceMotion, progress, sounds, door, lantern } = kit;
  const { quad, seamInk, courses, doorFill, doorSegs, ring: floorRing, shadows, gapBlocks, slabBridge, nearWall, ringFlame, lampShadows } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, f = 0.02;
  const zs = south - GAP.from, zn = south - GAP.to;   // the gap's near edge and its far edge
  editable({ id: "turning-slab", label: "Lamp Well, east wing: the turning slab (it follows the quarry)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor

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
  // what a click on the stair hits: its steps and the doorway lead down to the well's lower gallery
  const steps = quad([[sx - sw, 0.02, top], [sx + sw, 0.02, top], [sx + sw, 0.02, north], [sx - sw, 0.02, north]], floor, -0.79);
  g.add(steps);
  steps.userData.to = mouth.userData.to = "mid";

  /* ---------- the ring, and the slab on its pivot ---------- */
  const ringZ = south - RING_AT.far, ring = floorRing([cx + RING_AT.x, ringZ], 0);
  g.add(ring.group);
  const P = PIVOT, px = cx + P.x, pz = south - P.far, turning = new THREE.Group();
  turning.position.set(px, 0, pz);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(P.thick, P.tall, P.wide), [flat(STONE.block), flat(STONE.side), flat(STONE.block), flat(STONE.block), flat(STONE.block), flat(STONE.back)]);
  slab.position.y = P.tall / 2;
  slab.userData.turn = true;   // click it to push it a quarter round
  turning.add(slab, lines(boxEdges(-P.thick / 2, P.thick / 2, 0, P.tall, -P.wide / 2, P.wide / 2), inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.6 })));
  g.add(turning);
  // the round it turns on: a circle in the floor, drawn in the pale blue of the things the lantern has to do with, and four marks
  const round = [];
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, b = ((i + 1) / 32) * Math.PI * 2; round.push(px + Math.cos(a) * P.round, 0.03, pz + Math.sin(a) * P.round, px + Math.cos(b) * P.round, 0.03, pz + Math.sin(b) * P.round); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); round.push(px + c * P.round * 1.08, 0.03, pz + s * P.round * 1.08, px + c * P.round * 1.3, 0.03, pz + s * P.round * 1.3); }
  g.add(lines(round, inkLine(STONE.drawn, 1.7, { over: 0, wob: 0.3, opacity: 0.55 })));
  // how it stands: quarters it has been pushed round (even: edge on to the ring, odd: broadside), and where it is on its way there
  let quarters = progress.well && progress.well.turned ? 1 : 0, angle = quarters * Math.PI / 2;
  const corners = [[0, 0], [0, 0], [0, 0], [0, 0]], bulk = { box: {} };   // its corners on the floor, and the block it is in the walker's way
  const stand = () => {
    turning.rotation.y = angle;
    const c = Math.cos(angle), s = Math.sin(angle);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], i) => { const x = u * P.thick / 2, z = v * P.wide / 2; corners[i][0] = px + x * c + z * s; corners[i][1] = pz - x * s + z * c; });
    const xs = corners.map(p => p[0]), zz = corners.map(p => p[1]);
    Object.assign(bulk.box, { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zz), maxZ: Math.max(...zz) });
  };
  stand();

  /* ---------- the slab on the far side and the stone bridge it sends out; the shadow; where the gap can be crossed ---------- */
  const stone = slabBridge(g, { slab: [cx + SLAB.x, south - SLAB.far], x: cx + BRIDGE_X, near: zs, far: zn, isOut: !!(progress.well && progress.well.slab), done: () => { progress.well = { ...progress.well, slab: true }; } });
  const gap = { box: { minX: cx - hw, maxX: cx + hw, minZ: zn, maxZ: zs }, across: "z" };
  const shadow = shadows(g, { floors: [{ minX: cx - hw, maxX: cx + hw, minZ: zs, maxZ: near }, { minX: cx - hw, maxX: cx + hw, minZ: north, maxZ: zn }], gaps: [gap] });
  const blocks = gapBlocks(gap, 3);
  // once the Great Lamp burns, the slab's shadow lies there for good, in its warm light: as if the lantern stood in the
  // ring (it is still the slab's shadow: turned edge on, it carries nobody)
  const lampShade = lampShadows(g, { floors: [{ minX: cx - hw, maxX: cx + hw, minZ: zs, maxZ: near }, { minX: cx - hw, maxX: cx + hw, minZ: north, maxZ: zn }], gaps: [gap] }), lampAt = ringFlame(new THREE.Vector3(cx + RING_AT.x, 0, ringZ));
  // the ways over: the shadow, while it carries, the Great Lamp's, and the stone bridge, once it is out
  const lay = () => blocks.lay([shadow.carries[0], lampShade.carries[0], stone.way()].filter(Boolean));
  lay();

  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  vault(kit, g, cx, north, south, hw, H, "east");
  g.add(nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors: [cx], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seams.ink), lines(firm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.6 })));

  return {
    group: g,
    meshes: [exit.mesh, ring.hit, slab, steps, mouth],   // what can be clicked here: the way back, the ring, the slab on its pivot, and the stair down
    obstacles: [...blocks.blocks, bulk],
    dark: true,                      // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    // the lantern's light lies only where there is a floor: none of it over the gap
    cut: [new THREE.Plane(new THREE.Vector3(0, 0, 1), -zs), new THREE.Plane(new THREE.Vector3(0, 0, -1), zn)],
    // the ring that takes the lantern's staff: where it is, that the lantern hangs on its north side (toward the slab), and
    // where the wanderer wakes beside it
    rings: [{ at: new THREE.Vector3(cx + RING_AT.x, 0, ringZ), north: true, wake: new THREE.Vector3(cx + RING_AT.x + WAKE.x, 0, ringZ + WAKE.z) }],
    down: () => LOOK,
    // the slab on its pivot: where the wanderer stands to push it, how near that spot it must have come, and the push
    // itself: a quarter round (not while it is still turning)
    pivot: {
      stand: new THREE.Vector3(px + P.stand[0], 0, pz + P.stand[1]), near: P.near,
      push: () => { if (angle < quarters * Math.PI / 2) return; quarters++; progress.well = { ...progress.well, turned: quarters % 2 === 1 }; sounds.grind(); },
    },
    // the stair down to the well's lower gallery: its head (where the wanderer steps onto it), its far end in the doorway,
    // half the width that can be walked, and how far down the wanderer is at a spot on it
    stair: { head: new THREE.Vector3(sx, 0, top), end: new THREE.Vector3(sx, 0, north + 0.3), half: sw - T.keep, rise: (at) => -T.deep * THREE.MathUtils.clamp((top - at.z) / T.long, 0, 1) },
    // every frame, while you are in it. here: the lantern is in this room; set: it stands in the ring; walker: where the wanderer is
    frame: (dt, t, here, set, walker) => {
      if (!g.visible) return;
      exit.frame(t);
      seams.lit(here ? lantern.light().power : 0);
      ring.frame(t, here && !set);
      // the slab comes round to where it was pushed (at once, for those who asked for less motion)
      const aim = quarters * Math.PI / 2;
      if (angle < aim) { angle = reduceMotion ? aim : Math.min(aim, angle + dt / P.time * Math.PI / 2); stand(); }
      shadow.cast(here ? lantern.lamps[0].at : null, set, corners, P.tall);
      lampShade.cast(angle >= aim ? lampAt : null, corners, P.tall);   // (not while the slab turns: a shadow that sweeps carries nobody)
      stone.frame(dt, walker);   // a step on the slab in the floor sends the stone bridge out, for good
      lay();
    },
  };
};
