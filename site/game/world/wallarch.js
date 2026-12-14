/* ------------------------------------------------------------------
   WALL ARCH — the first room of the Lamp Well's west wing, where a
   shadow on a wall is a door; and the small cell behind that wall.

   A room with a blank back wall. Before the wall an arch of cut stone
   stands free, and in line with it a ring is let into the floor.
   Beside the blank stretch of wall is a real door, shut: it has no
   handle on this side. Carry the lantern about and the arch's shadow
   swings over the wall, faint. Set the lantern down in the ring and
   the shadow stands still: the opening of the arch lies on the wall
   as a doorway, dark, with the lantern's pale blue round it. Click it
   or walk into it and the wanderer goes through the wall.

   Behind it is a cell with a light of its own (two slits high in its
   back wall), so the dark does not close in there although the
   lantern has stayed behind. The real door is here too, seen from
   inside: the way from it bends round into the cell's east wall, and
   a bar lies across it. Click the bar and the wanderer lifts it, for
   good. From then on the real door is the way between the room and
   the cell, and the lantern can be fetched and carried through. The
   pale blue patch on the cell's floor is the way back through the
   shadow, for as long as the lantern stands in its ring. A doorway in
   the cell's back wall leads on (world/wallfigure.js).

   The rules are in scene.js, "the Lamp Well"; the arch and its shadow
   are made by lampkit.js. This file draws the room and the cell,
   which are two places of one part (as the well's galleries are), and
   lifts the bar.

   Once the Great Lamp burns (world/lampwell.js) the doorway of
   shadow is on the wall for good, in the lamp's warm light.

   The pale patch on the room's floor is the way back to the well's
   lower gallery. It follows the well.
------------------------------------------------------------------- */
import * as THREE from "three";
import { vault } from "./lampworks.js";
import { STONE, WAY, DOORWAY, makeLampKit } from "./lampkit.js";

/* tweak freely */
const AWAY = { east: 0, north: 36 };   // where the room lies from the doorway that leads to it: its middle this far east, and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 14, deep: 13, tall: 8, apron: 30 };   // the room: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the way back
const RING_AT = { x: -3, far: 3.2 };                 // the ring in the floor: across from the middle, and how far north of the open side
const WAKE = { x: -1.1, z: 0.6 };                    // where the wanderer wakes beside the lantern in that ring: this far to its side and toward you
const ARCH_AT = { x: -3, far: 9.5 };                 // the arch: across from the middle (in line with the ring), and how far north of the open side (so far that the shadow of its opening is as big as a doorway)
const REAL = { x: 3, step: 0.9, bands: [1.1, 2.4] };   // the real door in the back wall: across from the middle, how far before it the wanderer stands to go through, and how high the two bands across its leaf are
// the cell behind the wall: how far north of the room's back wall its open side lies (the rock between is not drawn), its
// width, its depth and the height of its walls
const CELL = { north: 36, wide: 11, deep: 8, tall: 7 };
// the real door as the cell has it, in its east wall: how far north of the cell's open side its middle is, how far before it
// the wanderer stands to go through, and how far inside it the wanderer is when it comes in through it
const INSIDE = { far: 3.4, step: 0.9, in: 0.3 };
// the bar across it: how long it is, its thickness, how high it lies, the size of the two brackets it rests in, how far it
// swings up when it is lifted (radians), the seconds that takes, how far before the door the wanderer stands to lift it, and
// how near that spot it must have come
const BAR = { long: 3.1, thick: 0.22, y: 1.35, bracket: 0.34, up: 1.4, time: 1.3, stand: 1.3, near: 0.8 };
// the cell's own light: the colour of its two slits by day and by night, where they are in the back wall (across from the
// middle), their width, from how high to how high they reach, and how strongly their light lies on the floor
const SLITS = { color: "light-dark(#dfe7ee, #5a6aa0)", at: [-3.6, 3.6], wide: 0.34, y: [3.6, 5.6], floor: 0.1 };
const SHADE_WAY = { strength: 0.3 };                 // the way back through the shadow, on the cell's floor: how strongly its pale blue patch lies there
const DOOR = { x: 0, step: 0.9 };                    // the doorway in the cell's back wall: how far across from the middle it stands, and how far before it the wanderer stands to go through

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeWallArch = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, exitLight, editable, editing, reduceMotion, progress, sounds, door, lantern } = kit;
  const { quad, seamInk, courses, doorFill, doorSegs, ring: floorRing, standingArch, archPiers, archShadow, nearWall, lampLit, ringFlame } = makeLampKit(kit);
  const g = new THREE.Group(), room = new THREE.Group(), cell = new THREE.Group();   // the whole part; the room with the arch; the cell behind its wall
  g.add(room, cell);
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, f = 0.02;
  editable({ id: "wall-arch", label: "Lamp Well, west wing: the arch, and the cell behind its wall (it follows the quarry)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor
  const both = { side: THREE.DoubleSide }, floor = flat(STONE.floor, both), side = flat(STONE.side, both), dark = flat(STONE.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const seams = seamInk(), firmInk = inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.6 });
  // a room's shell: its floor, its back wall and its two side walls, and the joints of their blocks. Returns the joints (to add to)
  const shell = (into, x, z0, z1, wide, tall) => {
    const w = wide / 2, near = z0 + (editing ? 0 : ROOM.apron);
    into.add(quad([[x - w, 0, near], [x + w, 0, near], [x + w, 0, z1], [x - w, 0, z1]], floor));
    into.add(quad([[x - w, 0, z1], [x + w, 0, z1], [x + w, tall, z1], [x - w, tall, z1]], flat(STONE.back, both)));
    const joints = [x - w, f, z1 + f, x + w, f, z1 + f, ...courses([x - w, z1], [x + w, z1], tall, { out: [0, f] })];
    for (const s of [-1, 1]) {
      into.add(quad([[x + s * w, 0, near], [x + s * w, 0, z1], [x + s * w, tall, z1], [x + s * w, tall, near]], side));
      joints.push(x + s * w, f, z0, x + s * w, f, z1, x + s * w, 0, z1 + f, x + s * w, tall, z1 + f, ...courses([x + s * w, z0], [x + s * w, z1], tall, { out: [-s * f, 0], seed: 2 }));
    }
    vault(kit, into, x, z1, z0, w, tall, "west");
    return joints;
  };
  // a doorway in a wall that faces south, with the middle of its foot at x, z: its fill (what a click hits) and its outline
  const doorway = (into, x, z, mat) => {
    const way = new THREE.Group(), fill = doorFill(mat), outline = lines(doorSegs(1), inkLine(STONE.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 }));
    way.position.set(x, 0, z + f * 2);
    outline.position.z = f;
    way.add(fill, outline);
    into.add(way);
    return { way, fill };
  };

  /* ---------- the room: its shell, the ring, the arch, and the real door in the back wall ---------- */
  const joints = shell(room, cx, south, north, ROOM.wide, H);
  const ringX = cx + RING_AT.x, ringZ = south - RING_AT.far, ring = floorRing([ringX, ringZ], 0);
  room.add(ring.group);
  const ax = cx + ARCH_AT.x, az = south - ARCH_AT.far, arch = standingArch(), piers = archPiers();
  arch.group.position.set(ax, 0, az);
  piers.stand(ax, az);
  room.add(arch.group);
  // the real door: a leaf of stone with two bands across it until its bar has been lifted in the cell, then an open doorway
  const realX = cx + REAL.x, real = doorway(room, realX, north, dark), w = DOORWAY.wide / 2;
  real.fill.userData.to = "cell";   // click it to go through (once it is open)
  const leaf = new THREE.Group(), leafFill = doorFill(flat(STONE.block, { polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  leaf.add(leafFill, lines([0, 0, f, 0, DOORWAY.tall + DOORWAY.peak, f, ...REAL.bands.flatMap(y => [-w, y, f, w, y, f])], inkLine(STONE.carve, 1.6, { over: 0, wob: 0.5, opacity: 0.55 })));
  leaf.position.z = f;
  real.way.add(leaf);
  let unbarred = !!(progress.well && progress.well.bar), lifted = unbarred ? 1 : 0, lifting = false;   // the bar has been lifted; how far it has swung up (0..1); it is on its way
  let standing = false;   // the lantern stands in this room's ring just now
  // the shadow of the arch on the back wall: a doorway while the lantern stands in the ring
  const shadow = archShadow(room, { wall: north, from: cx - hw, to: cx + hw });
  shadow.hole.userData.to = "shade";   // click it to go through the wall
  // once the Great Lamp burns, that doorway of shadow is there for good, in its warm light: as if the lantern stood in the ring
  const lampShade = archShadow(room, { wall: north, from: cx - hw, to: cx + hw, warm: true }), lampAt = ringFlame(new THREE.Vector3(ringX, 0, ringZ));
  lampShade.hole.userData.to = "shade";
  const doorNow = () => shadow.door() || lampShade.door();   // the doorway of shadow that is there just now, the lantern's or the Great Lamp's
  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  room.add(exit.group);
  room.add(nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors: [cx], tall: H, apron: editing ? 0 : ROOM.apron }));   // where the wall on your side stands
  room.add(lines(joints, seams.ink));

  /* ---------- the cell behind the wall: its shell, its slits of light, the two ways back, the bar, and the doorway on ---------- */
  const C = CELL, cs = north - C.north, cn = cs - C.deep, cw = C.wide / 2;
  const cellJoints = shell(cell, cx, cs, cn, C.wide, C.tall), cellFirm = [];
  // the slits, and the light they lay on the floor
  const L = SLITS, light = flat(L.color, { ...both, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), beam = flat(L.color, { ...both, transparent: true, opacity: L.floor, depthWrite: false, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  for (const x of L.at) {
    cell.add(quad([[cx + x - L.wide / 2, L.y[0], cn + f * 2], [cx + x + L.wide / 2, L.y[0], cn + f * 2], [cx + x + L.wide / 2, L.y[1], cn + f * 2], [cx + x - L.wide / 2, L.y[1], cn + f * 2]], light));
    cell.add(quad([[cx + x - L.wide, 0.02, cn + 0.6], [cx + x + L.wide, 0.02, cn + 0.6], [cx + x + L.wide * 3, 0.02, cn + C.deep * 0.8], [cx + x - L.wide * 3, 0.02, cn + C.deep * 0.8]], beam, -0.77));
  }
  // the real door from inside, in the east wall: its leaf of stone until the bar is up, then an open doorway
  const xe = cx + cw, zd = cs - INSIDE.far, inner = doorway(cell, 0, 0, dark);
  inner.way.position.set(xe - f * 2, 0, zd);
  inner.way.rotation.y = -Math.PI / 2;   // it faces west, into the cell
  inner.fill.userData.to = "room";   // click it to go back through the real door (once it is open)
  const innerLeaf = new THREE.Group();
  innerLeaf.add(doorFill(flat(STONE.block, { polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), lines([0, 0, f, 0, DOORWAY.tall + DOORWAY.peak, f, ...REAL.bands.flatMap(y => [-w, y, f, w, y, f])], inkLine(STONE.carve, 1.6, { over: 0, wob: 0.5, opacity: 0.55 })));
  innerLeaf.position.z = f;
  inner.way.add(innerLeaf);
  // its bar: a beam in two brackets across the leaf, hinged at its north end
  const B = BAR, stoneMat = flat(STONE.block), hinge = new THREE.Group(), barInk = inkLine(STONE.drawn, 1.7, { over: 0, wob: 0.4, opacity: 0.85 }), brackets = [];
  for (const s of [-1, 1]) {
    const x = s * (B.long / 2 - 0.25), bracket = new THREE.Mesh(new THREE.BoxGeometry(B.bracket, B.bracket, B.bracket), stoneMat);
    bracket.position.set(x, B.y - B.thick / 2 - B.bracket / 2, B.bracket / 2);
    inner.way.add(bracket);
    brackets.push(...boxEdges(x - B.bracket / 2, x + B.bracket / 2, B.y - B.thick / 2 - B.bracket, B.y - B.thick / 2, 0, B.bracket));
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(B.long, B.thick, B.thick), stoneMat);
  bar.position.x = B.long / 2;
  bar.userData.bar = true;   // click it to lift it
  hinge.add(bar, lines(boxEdges(0, B.long, -B.thick / 2, B.thick / 2, -B.thick / 2, B.thick / 2), barInk));
  hinge.position.set(-B.long / 2, B.y, B.bracket / 2);
  inner.way.add(hinge, lines(brackets, firmInk));
  // the way back through the shadow: a patch of the lantern's pale blue, there for as long as the lantern stands in its ring
  const shadeWay = exitLight({ cx: ax, z: cs - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: STONE.drawn, strength: SHADE_WAY.strength });
  shadeWay.mesh.userData.to = "back";   // click it to go back through the wall
  cell.add(shadeWay.group);
  // where the wall on your side stands: whole, and with a doorway only while the arch's shadow is one
  const cellFront = (doors) => nearWall({ x0: cx - cw, x1: cx + cw, z: cs - 0.3, doors, tall: C.tall, apron: editing ? 0 : ROOM.apron });
  const frontShut = cellFront([]), frontOpen = cellFront([ax]);
  cell.add(frontShut, frontOpen);
  // the doorway on, in the back wall
  const onX = cx + DOOR.x, on = doorway(cell, onX, cn, dark);
  on.fill.userData.to = "figure";   // click it to go on
  cell.add(lines(cellJoints, seams.ink), lines(cellFirm, firmInk));
  const showBar = () => {
    hinge.rotation.z = smooth(lifted) * B.up;
    leaf.visible = innerLeaf.visible = !(unbarred && lifted >= 1);   // the leaf is gone once the bar is all the way up
    inner.fill.userData.off = !(unbarred && lifted >= 1);
    bar.userData.off = unbarred;
  };
  showBar();

  return {
    group: g,
    meshes: [exit.mesh, ring.hit, shadow.hole, lampShade.hole, real.fill],   // what can be clicked here: the way back, the ring, the doorway of shadow (the lantern's, and the Great Lamp's), and the real door
    obstacles: piers.piers,
    dark: true,                      // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    // the ring that takes the lantern's staff: where it is, that the lantern hangs on its north side (toward the arch), and
    // where the wanderer wakes beside it
    rings: [{ at: new THREE.Vector3(ringX, 0, ringZ), north: true, wake: new THREE.Vector3(ringX + WAKE.x, 0, ringZ + WAKE.z) }],
    // the doorway of shadow on the back wall, while there is one: the middle of its foot, where the wanderer stands before
    // it, and half its width
    shade: {
      isOpen: () => !!doorNow(),
      at: () => new THREE.Vector3(doorNow() ? doorNow().x : ax, 0, north),
      step: () => new THREE.Vector3(doorNow() ? doorNow().x : ax, 0, north + REAL.step),
      half: () => (doorNow() ? doorNow().half : w),
    },
    // the real door beside it: open once its bar has been lifted
    real: { at: new THREE.Vector3(realX, 0, north), step: new THREE.Vector3(realX, 0, north + REAL.step), half: w, isOpen: () => unbarred && lifted >= 1 },
    // the cell behind the wall, as a place of its own (scene.js draws this same part for it). It has no pale patch of the
    // usual kind: its two ways back are the shadow and the real door, each with a way of its own (scene.js)
    cell: {
      group: g,
      meshes: [shadeWay.mesh, bar, inner.fill, on.fill],   // what can be clicked there: the way back through the shadow, the bar, the real door, and the doorway on
      obstacles: [],
      dark: true,
      box: { minX: cx - cw + KEEP.side, maxX: cx + cw - KEEP.side, minZ: cn + KEEP.back, maxZ: cs - KEEP.front },
      entry: new THREE.Vector3(ax, 0, cs - 2),
      wings: new THREE.Vector3(ax, 0, cs + 1.5),
      wide: WAY.wide / 2,
      shut: () => true,
      // the real door in its east wall: the middle of its foot, where the wanderer stands before it, where it is when it
      // has just come in through it, and half its width
      real: { at: new THREE.Vector3(xe, 0, zd), step: new THREE.Vector3(xe - INSIDE.step, 0, zd), in: new THREE.Vector3(xe - INSIDE.in, 0, zd), half: w },
      // where the wanderer comes in through the shadow (and goes back out through it): where it stops in the cell, where it
      // stands to go back, and the spot out of sight it comes from and goes to
      // (it is there for as long as the lantern stands in the room's ring, and for good once the Great Lamp burns)
      shade: { entry: new THREE.Vector3(ax, 0, cs - 2), step: new THREE.Vector3(ax, 0, cs - KEEP.front), wings: new THREE.Vector3(ax, 0, cs + 1.5), half: WAY.wide / 2, isOpen: () => standing || lampLit() },
      // the bar: where the wanderer stands to lift it, how near that spot it must have come, and the lifting itself
      bar: {
        stand: new THREE.Vector3(xe - B.stand, 0, zd), near: B.near,
        lift: () => { if (unbarred) return; unbarred = lifting = true; progress.well = { ...progress.well, bar: true }; sounds.grind(); },
      },
      // the doorway on, into the room of the figure
      on: { at: new THREE.Vector3(onX, 0, cn), step: new THREE.Vector3(onX, 0, cn + DOOR.step), half: w },
    },
    // every frame. which: the place the wanderer is in ("arch": the room, "cell": the cell behind its wall)
    frame: (dt, t, which) => {
      if (!g.visible) return;
      const inCell = which === "cell", s = lantern.planted(), set = !!s && s.in === "arch", here = !inCell && (lantern.held() || set);
      standing = set;
      room.visible = !inCell;
      cell.visible = inCell;
      exit.frame(t);
      shadeWay.frame(t);
      seams.lit(inCell ? 1 : here ? lantern.light().power : 0);   // the cell has a light of its own
      ring.frame(t, here && !set);
      shadow.cast(here ? lantern.lamps[0].at : null, set, ax, az);
      shadow.hole.userData.off = !shadow.door();   // a shadow that swings about is no door
      lampShade.cast(lampLit() ? lampAt : null, true, ax, az);
      lampShade.hole.userData.off = !lampShade.door();
      // the way back through the shadow is there while the lantern stands in its ring, and for good once the Great Lamp burns
      const through = set || lampLit();
      shadeWay.group.visible = frontOpen.visible = through;
      frontShut.visible = !through;
      shadeWay.mesh.userData.off = !through;
      // the bar swings up (at once, for those who asked for less motion)
      if (lifting) { lifted = reduceMotion ? 1 : Math.min(1, lifted + dt / B.time); if (lifted >= 1) lifting = false; showBar(); }
    },
  };
};
