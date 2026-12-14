/* ------------------------------------------------------------------
   FIRST GAP — the first room of the Lamp Well's east wing, where the
   lantern's shadow is first walked on.

   A vaulted room of cut blocks. Across its floor, from wall to wall,
   runs a black gap, too wide to step over. On the near side stands a
   short stone, and a few steps before it a ring is let into the
   floor. A small plate beside the ring shows a staff standing in a
   ring.

   Carried, the lantern throws the stone's shadow wherever its carrier
   goes, and the shadow is only a shadow. Set down in the ring (click
   the ring), the lantern stands still, and the stone's shadow lies
   across the gap as a pale hatched slab with a firm rim: now it
   carries. Walk over it. On the far side a square slab lies in the
   floor; step on it and a bridge of stone slides out across the gap,
   for good. Then the lantern can be fetched (click it) and carried
   over.

   The rules are in scene.js, "the Lamp Well": what a click on a ring
   or on the lantern does, and that nobody leaves a room in which the
   lantern stands. This file draws the room, works out the shadow from
   where the flame is, and says where the gap can be crossed.

   Once the Great Lamp burns (world/lampwell.js) the stone's shadow
   lies over the gap for good, in the lamp's warm light.

   The doorway in the back wall leads on into the wing's next room
   (world/tworings.js). The pale patch on the floor is the way back
   to the well. It follows the well.
------------------------------------------------------------------- */
import * as THREE from "three";
import { vault } from "./lampworks.js";
import { STONE, WAY, DOORWAY, makeLampKit } from "./lampkit.js";

/* tweak freely */
const AWAY = { east: 46, north: 6 };   // where the room lies from the doorway that leads to it: this far east, and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 12, deep: 17, tall: 8, apron: 30 };   // the room: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the way back
const GAP = { from: 7.2, to: 11.2, deep: 7 };        // the gap: where it begins and ends (how far north of the room's open side), and how far down its walls are drawn
const RING_AT = { x: 0, far: 3.4 };                    // the ring in the floor: across from the middle, and how far north of the open side
const WAKE = { x: -1.1, z: 0.6 };                    // where the wanderer wakes beside the lantern in that ring: this far to its side and toward you
const POST = { x: 0, far: 5.6, wide: 1.2, thick: 0.5, tall: 2 };   // the short stone whose shadow is the bridge: where it stands (far enough from the gap to walk round it), its width, its thickness, its height (lower than the lantern's flame, or its shadow would have no end)
const SLAB = { x: -2.9, far: 13.2 };                 // the slab on the far side that sends the stone bridge out: where it lies
const BRIDGE_X = 3.4;                                // the stone bridge: how far across from the middle it comes out
const PLATE = { x: -2.4, far: 2.9, wide: 1.1, tall: 0.95, thick: 0.22 };   // the plate beside the ring: where it stands, and its size
const LOOK = 0.7;                // how much the lens looks down here (0..1; lookDown in lens.js), so that the gap lies open in the picture
// the doorway in the back wall, into the wing's next room: how far across from the middle it stands, and how far before it the wanderer stands to go through
const DOOR = { x: 0, step: 0.9 };

export const makeFirstGap = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, circleSegs, exitLight, editable, editing, progress, door, lantern } = kit;
  const { quad, seamInk, courses, doorFill, doorSegs, ring: floorRing, shadows, gapBlocks, slabBridge, nearWall, ringFlame, lampShadows } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, f = 0.02;
  const zs = south - GAP.from, zn = south - GAP.to;   // the gap's near edge and its far edge
  editable({ id: "first-gap", label: "Lamp Well, east wing: the first gap (it follows the quarry)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor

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

  // the doorway in the back wall: on into the wing's next room (world/tworings.js)
  const doorX = cx + DOOR.x, way = new THREE.Group(), onward = doorFill(flat(STONE.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  way.position.set(doorX, 0, north + f * 2);
  onward.userData.to = "rings";   // click it to go on
  const outline = lines(doorSegs(1), inkLine(STONE.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 }));
  outline.position.z = f;
  way.add(onward, outline);
  g.add(way);

  /* ---------- the ring, the short stone, and the plate that shows what the ring is for ---------- */
  const ringZ = south - RING_AT.far, ring = floorRing([cx + RING_AT.x, ringZ], 0);
  g.add(ring.group);
  const block = [flat(STONE.block), flat(STONE.side), flat(STONE.block), flat(STONE.block), flat(STONE.block), flat(STONE.back)];   // lit all round by a lamp that is carried round it; its far side a step darker
  const P = POST, px = cx + P.x, pz = south - P.far, post = new THREE.Mesh(new THREE.BoxGeometry(P.wide, P.tall, P.thick), block);
  post.position.set(px, P.tall / 2, pz);
  g.add(post);
  firm.push(...boxEdges(px - P.wide / 2, px + P.wide / 2, 0, P.tall, pz - P.thick / 2, pz + P.thick / 2));
  const T = PLATE, tx = cx + T.x, tz = south - T.far, plate = new THREE.Mesh(new THREE.BoxGeometry(T.wide, T.tall, T.thick), block);
  plate.position.set(tx, T.tall / 2, tz);
  g.add(plate);
  firm.push(...boxEdges(tx - T.wide / 2, tx + T.wide / 2, 0, T.tall, tz - T.thick / 2, tz + T.thick / 2));
  // its picture, cut into the face turned toward you: a ring lying on the ground, a staff standing in it, the lantern on its arm
  const picture = [...circleSegs(0.26, 0.08, 14, 0, 0.2), 0, 0.2, 0, 0, 0.78, 0, 0, 0.76, 0, 0.16, 0.76, 0, 0.1, 0.56, 0, 0.22, 0.56, 0, 0.22, 0.56, 0, 0.22, 0.72, 0, 0.22, 0.72, 0, 0.1, 0.72, 0, 0.1, 0.72, 0, 0.1, 0.56, 0, 0.3, 0.72, 0, 0.36, 0.78, 0, 0.32, 0.64, 0, 0.4, 0.64, 0, 0.3, 0.56, 0, 0.36, 0.5, 0];
  const carved = lines(picture, inkLine(STONE.drawn, 1.5, { over: 0, wob: 0.3, opacity: 0.85 }));
  carved.position.set(tx - 0.12, 0, tz + T.thick / 2 + f);
  g.add(carved);

  /* ---------- the slab on the far side, and the stone bridge it sends out ---------- */
  const stone = slabBridge(g, { slab: [cx + SLAB.x, south - SLAB.far], x: cx + BRIDGE_X, near: zs, far: zn, isOut: !!(progress.well && progress.well.gap), done: () => { progress.well = { ...progress.well, gap: true }; } });

  /* ---------- the shadow of the short stone, as the lantern's flame throws it, and where the gap can be crossed ---------- */
  const gap = { box: { minX: cx - hw, maxX: cx + hw, minZ: zn, maxZ: zs }, across: "z" };
  const shadow = shadows(g, { floors: [{ minX: cx - hw, maxX: cx + hw, minZ: zs, maxZ: near }, { minX: cx - hw, maxX: cx + hw, minZ: north, maxZ: zn }], gaps: [gap] });
  const corners = [-1, 1].flatMap(sx => [-1, 1].map(sz => [px + sx * P.wide / 2, pz + sz * P.thick / 2]));   // the short stone's corners on the floor
  const blocks = gapBlocks(gap, 3);
  // once the Great Lamp burns, the same shadow lies there for good, in its warm light: as if the lantern stood in the ring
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
    meshes: [exit.mesh, ring.hit, onward],   // what can be clicked here: the way back, the ring (the lantern that stands in it is the lantern's own), and the doorway on
    obstacles: [...blocks.blocks, { box: { minX: px - P.wide / 2, maxX: px + P.wide / 2, minZ: pz - P.thick / 2, maxZ: pz + P.thick / 2 } }],   // the gap, and the short stone
    dark: true,                      // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    // the lantern's light lies only where there is a floor: none of it over the gap
    cut: [new THREE.Plane(new THREE.Vector3(0, 0, 1), -zs), new THREE.Plane(new THREE.Vector3(0, 0, -1), zn)],
    // the rings that take the lantern's staff: where each is, that the lantern hangs on its north side (toward the stone),
    // and where the wanderer wakes beside it
    rings: [{ at: new THREE.Vector3(cx + RING_AT.x, 0, ringZ), north: true, wake: new THREE.Vector3(cx + RING_AT.x + WAKE.x, 0, ringZ + WAKE.z) }],
    down: () => LOOK,
    // the doorway on into the wing's next room: the middle of its foot, where the wanderer stands before it, and half its width
    on: { at: new THREE.Vector3(doorX, 0, north), step: new THREE.Vector3(doorX, 0, north + DOOR.step), half: DOORWAY.wide / 2 },
    // every frame, while you are in it. here: the lantern is in this room; set: it stands in the ring; walker: where the wanderer is
    frame: (dt, t, here, set, walker) => {
      if (!g.visible) return;
      exit.frame(t);
      seams.lit(here ? lantern.light().power : 0);
      ring.frame(t, here && !set);
      shadow.cast(here ? lantern.lamps[0].at : null, set, corners, P.tall);
      lampShade.cast(lampAt, corners, P.tall);
      stone.frame(dt, walker);   // a step on the slab sends the stone bridge out, for good
      lay();
    },
  };
};
