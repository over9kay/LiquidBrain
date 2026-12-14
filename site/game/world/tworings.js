/* ------------------------------------------------------------------
   TWO RINGS — the second room of the Lamp Well's east wing, where the
   place the lantern stands in decides where its shadow falls.

   The floor the wanderer comes in on is cut off twice: by a gap along
   its north side, and by a gap along its east side. Near the corner
   between them stands one square stone, and two rings are let into
   the floor: one south of the stone, one west of it.

   Set down in the south ring, the lantern throws the stone's shadow
   north, over the first gap, onto the far floor. There a slab in the
   floor sends a bridge of stone out, for good; but the doorway beside
   it is shut by bars. Set down in the west ring, the lantern throws
   the stone's shadow east, onto the ledge along the east wall. A slab
   there lets the bars down into the sill, for good. Both rings are
   needed, in either order.

   The rules are in scene.js, "the Lamp Well"; the shadow, the gaps
   and the bridge are made by lampkit.js, as in the first room
   (firstgap.js). This file draws the room and says where its gaps can
   be crossed.

   Once the Great Lamp burns (world/lampwell.js) both shadows lie
   over their gaps for good, in the lamp's warm light.

   The pale patch on the floor is the way back to the first gap.
   It follows the first gap.
------------------------------------------------------------------- */
import * as THREE from "three";
import { vault } from "./lampworks.js";
import { STONE, WAY, DOORWAY, makeLampKit } from "./lampkit.js";

/* tweak freely */
const AWAY = { east: 3, north: 36 };   // where the room lies from the doorway that leads to it: its middle this far east, and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 16, deep: 17, tall: 8, apron: 30 };   // the room: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the way back
const ENTRY = -3;                                    // the way back: how far across from the room's middle it lies (less than 0: to the west)
const GAP_N = { from: 8, to: 12, deep: 7 };          // the gap along the north side: where it begins and ends (how far north of the room's open side), and how far down the walls of both gaps are drawn
const GAP_E = { from: 1.6, to: 5 };                  // the gap along the east side: where it begins and ends, across from the room's middle
const POST = { x: -0.5, far: 5.9, size: 1.2, tall: 2 };   // the square stone whose shadow is the bridge: where it stands (far enough from both gaps to walk round it), its width (both ways), its height (lower than the lantern's flame, or its shadow would have no end)
// the two rings: where each lies, and whether the lantern hangs on its north side (toward the stone; otherwise on its east side)
const RINGS = [{ x: -0.5, far: 3.6, north: true }, { x: -2.8, far: 5.9, north: false }];
const WAKE = { x: -1.1, z: 0.6 };                    // where the wanderer wakes beside the lantern in a ring: this far to its side and toward you
const SLAB_N = { x: -2.2, far: 13.6 };               // the slab on the far floor that sends the stone bridge out: where it lies
const BRIDGE_X = -5.4;                               // the stone bridge: how far across from the middle it comes out
const SLAB_E = { x: 6.5, far: 3.4 };                 // the slab on the east ledge that lets the bars down: where it lies
const DOOR = { x: 4, step: 0.9 };                    // the doorway in the back wall: how far across from the middle it stands, and how far before it the wanderer stands to go through
const BARS = { at: [-0.8, -0.4, 0, 0.4, 0.8], cross: [1.1, 2.3], time: 2.2, pen: 2.4 };   // its bars: where the upright ones stand (across from the doorway's middle), how high the two cross bars are, the seconds they take to go down, and their pen
const LOOK = 0.7;                // how much the lens looks down here (0..1; lookDown in lens.js), so that the gaps lie open in the picture

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// the planes that keep what lies over a box on the ground, and cut away the rest
const over = (b) => [new THREE.Plane(new THREE.Vector3(1, 0, 0), -b.minX), new THREE.Plane(new THREE.Vector3(-1, 0, 0), b.maxX), new THREE.Plane(new THREE.Vector3(0, 0, 1), -b.minZ), new THREE.Plane(new THREE.Vector3(0, 0, -1), b.maxZ)];

export const makeTwoRings = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, exitLight, editable, editing, reduceMotion, progress, sounds, door, lantern } = kit;
  const { quad, seamInk, courses, doorFill, doorSegs, ring: floorRing, shadows, gapBlocks, pressSlab, slabBridge, nearWall, ringFlame, lampShadows } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, D = GAP_N.deep, f = 0.02;
  const zs = south - GAP_N.from, zn = south - GAP_N.to;   // the north gap's near edge and its far edge
  const xw = cx + GAP_E.from, xe = cx + GAP_E.to;         // the east gap's near edge (west) and its far edge (east)
  editable({ id: "two-rings", label: "Lamp Well, east wing: the two rings (it follows the quarry)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor

  /* ---------- the room: three floors with the two gaps between them, the walls, and the joints of the blocks ---------- */
  const near = south + (editing ? 0 : ROOM.apron), both = { side: THREE.DoubleSide }, floor = flat(STONE.floor, both), side = flat(STONE.side, both), deep = flat(STONE.deep, both);
  // the floors, as boxes on the ground: the one the wanderer comes in on, the ledge along the east wall, and the far floor
  const home = { minX: cx - hw, maxX: xw, minZ: zs, maxZ: near }, ledge = { minX: xe, maxX: cx + hw, minZ: zs, maxZ: near }, far = { minX: cx - hw, maxX: cx + hw, minZ: north, maxZ: zn };
  for (const b of [home, ledge, far]) g.add(quad([[b.minX, 0, b.maxZ], [b.maxX, 0, b.maxZ], [b.maxX, 0, b.minZ], [b.minX, 0, b.minZ]], floor));
  g.add(quad([[cx - hw, 0, north], [cx + hw, 0, north], [cx + hw, H, north], [cx - hw, H, north]], flat(STONE.back, both)));
  g.add(quad([[cx - hw, -D, zn], [cx + hw, -D, zn], [cx + hw, 0, zn], [cx - hw, 0, zn]], deep));   // the north gap's far wall, going down
  g.add(quad([[xe, -D, near], [xe, -D, zs], [xe, 0, zs], [xe, 0, near]], deep));                   // the east gap's far wall (the ledge's side)…
  g.add(quad([[xw, -D, near], [xw, -D, zs], [xw, 0, zs], [xw, 0, near]], side));                   // …and its near wall (seen from the ledge)
  for (const s of [-1, 1]) g.add(quad([[cx + s * hw, -D, near], [cx + s * hw, -D, north], [cx + s * hw, H, north], [cx + s * hw, H, near]], side));
  const seams = seamInk(), joints = [cx - hw, f, north + f, cx + hw, f, north + f, ...courses([cx - hw, north], [cx + hw, north], H, { out: [0, f] })], firm = [];
  for (const s of [-1, 1]) {
    joints.push(cx + s * hw, 0, north + f, cx + s * hw, H, north + f, cx + s * hw, f, zn, cx + s * hw, f, north);
    joints.push(...courses([cx + s * hw, south], [cx + s * hw, north], H, { out: [-s * f, 0], seed: 2 }));
    firm.push(cx + s * hw - s * f, 0, zn, cx + s * hw - s * f, -D, zn);
  }
  joints.push(cx - hw, f, south, cx - hw, f, zs, cx + hw, f, south, cx + hw, f, zs);
  joints.push(...courses([cx - hw, zn], [cx + hw, zn], D, { y0: -D, out: [0, f], seed: 3 }), ...courses([xe, south], [xe, zs], D, { y0: -D, out: [-f, 0], seed: 2 }));
  // the edges of the two gaps
  firm.push(cx - hw, f, zs, xw, f, zs, xw, f, zs, xw, f, south, xe, f, south, xe, f, zs, xe, f, zs, cx + hw, f, zs, cx - hw, f, zn, cx + hw, f, zn);
  firm.push(xw, 0, zs, xw, -D, zs, xe, 0, zs, xe, -D, zs, cx - hw + f, 0, zs, cx - hw + f, -D, zs, cx + hw - f, 0, zs, cx + hw - f, -D, zs);

  /* ---------- the doorway in the back wall, and the bars that shut it ---------- */
  const doorX = cx + DOOR.x, way = new THREE.Group(), onward = doorFill(flat(STONE.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  way.position.set(doorX, 0, north + f * 2);
  onward.userData.to = "slab";   // click it to go on (once the bars are down)
  const outline = lines(doorSegs(1), inkLine(STONE.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 }));
  outline.position.z = f;
  // the bars: upright ones that reach up to the doorway's pointed head, and two across. They go down into the sill
  const barSegs = [], head = (x) => DOORWAY.tall + DOORWAY.peak * (1 - Math.abs(x) / (DOORWAY.wide / 2));
  for (const x of BARS.at) barSegs.push(x, 0, 0, x, head(x), 0);
  for (const y of BARS.cross) barSegs.push(-DOORWAY.wide / 2, y, 0, DOORWAY.wide / 2, y, 0);
  const barInk = inkLine(STONE.carve, BARS.pen, { over: 0, wob: 0.2, opacity: 0.9 });
  barInk.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];   // what has gone into the sill is not drawn
  const bars = lines(barSegs, barInk);
  bars.position.z = f * 2;
  way.add(onward, outline, bars);
  g.add(way);
  let down = progress.well && progress.well.bars ? 1 : 0, lowering = false;   // how far the bars are down (0..1), and whether they are on their way
  const slabE = pressSlab([cx + SLAB_E.x, south - SLAB_E.far]);
  g.add(slabE.group);
  const setBars = () => { bars.position.y = -smooth(down) * (DOORWAY.tall + DOORWAY.peak + 0.1); bars.visible = down < 1; slabE.set(down * 6); onward.userData.off = down < 1; };   // a shut door is not clicked
  setBars();

  /* ---------- the rings and the square stone ---------- */
  const rings = RINGS.map((r, i) => {
    const at = new THREE.Vector3(cx + r.x, 0, south - r.far), drawn = floorRing([at.x, at.z], i);
    g.add(drawn.group);
    return { at, north: r.north, wake: new THREE.Vector3(at.x + WAKE.x, 0, at.z + WAKE.z), drawn };
  });
  const P = POST, px = cx + P.x, pz = south - P.far, ph = P.size / 2;
  const post = new THREE.Mesh(new THREE.BoxGeometry(P.size, P.tall, P.size), [flat(STONE.block), flat(STONE.side), flat(STONE.block), flat(STONE.block), flat(STONE.block), flat(STONE.back)]);
  post.position.set(px, P.tall / 2, pz);
  g.add(post);
  firm.push(...boxEdges(px - ph, px + ph, 0, P.tall, pz - ph, pz + ph));
  const corners = [[px - ph, pz - ph], [px + ph, pz - ph], [px + ph, pz + ph], [px - ph, pz + ph]];

  /* ---------- the slab on the far floor and the stone bridge it sends out; the stone's shadow; where the gaps can be crossed ---------- */
  const stone = slabBridge(g, { slab: [cx + SLAB_N.x, south - SLAB_N.far], x: cx + BRIDGE_X, near: zs, far: zn, isOut: !!(progress.well && progress.well.rings), done: () => { progress.well = { ...progress.well, rings: true }; } });
  const gapN = { box: { minX: cx - hw, maxX: cx + hw, minZ: zn, maxZ: zs }, across: "z" }, gapE = { box: { minX: xw, maxX: xe, minZ: zs, maxZ: near }, across: "x" };
  const shadow = shadows(g, { floors: [home, ledge, far], gaps: [gapN, gapE] });
  const blocksN = gapBlocks(gapN, 3), blocksE = gapBlocks(gapE, 2);
  // once the Great Lamp burns, both shadows lie there for good, in its warm light: as if a lantern stood in either ring
  const lampShades = rings.map(r => ({ shade: lampShadows(g, { floors: [home, ledge, far], gaps: [gapN, gapE] }), at: ringFlame(r.at, r.north) }));
  const lay = () => {
    blocksN.lay([shadow.carries[0], ...lampShades.map(l => l.shade.carries[0]), stone.way()].filter(Boolean));   // north: over the shadow, while it carries, over the Great Lamp's, and over the stone bridge, once it is out
    blocksE.lay([shadow.carries[1], ...lampShades.map(l => l.shade.carries[1])].filter(Boolean));                // east: over the shadows only
  };
  lay();

  const ex = cx + ENTRY, exit = exitLight({ cx: ex, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  vault(kit, g, cx, north, south, hw, H, "east");
  g.add(nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors: [ex], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seams.ink), lines(firm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.6 })));

  // the lantern's light lies only on the floor it stands on: none of it over the gaps, or beyond them
  const lights = [home, ledge, far].map(b => ({ box: b, planes: over(b) }));
  let lit = lights[0];

  return {
    group: g,
    meshes: [exit.mesh, ...rings.map(r => r.drawn.hit), onward],   // what can be clicked here: the way back, the rings (the lantern that stands in one is the lantern's own), and the doorway on
    obstacles: [...blocksN.blocks, ...blocksE.blocks, { box: { minX: px - ph, maxX: px + ph, minZ: pz - ph, maxZ: pz + ph } }],
    dark: true,                      // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(ex, 0, south - 2),
    wings: new THREE.Vector3(ex, 0, south + 1.5),
    wide: WAY.wide / 2,
    // where the lantern's light may lie, by where its flame is (p): only over the floor it is on. Over a gap (on the stone
    // bridge) it stays where it was
    litAt: (p) => { lit = lights.find(l => p.x >= l.box.minX && p.x <= l.box.maxX && p.z >= l.box.minZ && p.z <= l.box.maxZ) || lit; return lit.planes; },
    // the rings that take the lantern's staff: where each is, on which side of it the lantern hangs, and where the wanderer
    // wakes beside it
    rings,
    down: () => LOOK,
    // the doorway on into the wing's last room: the middle of its foot, where the wanderer stands before it, half its
    // width, and whether its bars are down
    on: { at: new THREE.Vector3(doorX, 0, north), step: new THREE.Vector3(doorX, 0, north + DOOR.step), half: DOORWAY.wide / 2, isOpen: () => down >= 1 },
    // every frame, while you are in it. here: the lantern is in this room; set: it stands in a ring; walker: where the wanderer is
    frame: (dt, t, here, set, walker) => {
      if (!g.visible) return;
      exit.frame(t);
      seams.lit(here ? lantern.light().power : 0);
      for (const r of rings) r.drawn.frame(t, here && !set);
      shadow.cast(here ? lantern.lamps[0].at : null, set, corners, P.tall);
      for (const l of lampShades) l.shade.cast(l.at, corners, P.tall);
      stone.frame(dt, walker);   // a step on the far floor's slab sends the stone bridge out, for good
      // a step on the ledge's slab lets the bars down, for good
      if (!lowering && down < 1 && slabE.under(walker)) { lowering = true; progress.well = { ...progress.well, bars: true }; sounds.grind(); }
      if (lowering) { down = reduceMotion ? 1 : Math.min(1, down + dt / BARS.time); if (down >= 1) lowering = false; setBars(); }
      lay();
    },
  };
};
