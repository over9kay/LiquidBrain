/* ------------------------------------------------------------------
   LAMP DOOR — the foot of the stair in the quarry, and the door that
   only the lantern's light can draw.

   The stair that is cut into the quarry's floor (world/farside.js)
   comes down into a vaulted chamber of cut blocks. In the middle of
   its back wall is bare stone. But carry the lantern toward it
   and a door draws itself on the wall in the lantern's light, line by
   line, from its left foot over its pointed head to its right foot;
   and when the line is whole, the stone inside it is gone and the
   doorway stands open. Step back and it is a wall again. Through it
   lies the Lamp Well (world/lampwell.js): click the doorway, or walk
   into it.

   The pale patch on the floor is the day (or the night) falling down
   the stair: that is the way back up into the quarry.

   It lies north of the quarry and follows it. While you are in it
   nothing else is drawn (scene.js, "the rooms").
------------------------------------------------------------------- */
import * as THREE from "three";
import { vault } from "./lampworks.js";
import { STONE, DOORWAY, makeLampKit } from "./lampkit.js";

/* tweak freely */
const BEHIND = 40;              // how far north of the stair's far end the chamber begins (the rock between is not drawn)
const ROOM = { wide: 11, deep: 9.5, tall: 9, apron: 30 };   // the chamber: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the way back
// the door draws itself as the lantern's light comes nearer to the wall than `far`, and is whole at `near` (units); from `open`
// of the way on (0..1) the doorway can be gone through; pen: the pen of its line
const SHOWS = { far: 8.5, near: 4, open: 0.9, pen: 2.2 };
const STEP = 0.9;               // how far before the door the wanderer stands to go through it
const UP = { color: "light-dark(#e9e3d2, #5a6aa0)", wide: 3.4, spread: 1.2, long: 3.6, strength: 0.4 };   // the day falling down the stair: the way back up (exitLight in kit.js)

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeLampDoor = (kit) => {
  const { scene, flat, inkLine, lines, exitLight, editable, editing, pen, stair, lantern } = kit;
  const { quad, seamInk, courses, doorFill, doorSegs, nearWall } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = stair.end.x, south = stair.end.z - BEHIND, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall;
  editable({ id: "lamp-door", label: "Foot of the stair, with the door the lantern draws (it follows the quarry)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor

  /* ---------- the chamber: floor, back wall, side walls, and the joints of its blocks ---------- */
  const near = south + (editing ? 0 : ROOM.apron), both = { side: THREE.DoubleSide };
  g.add(quad([[cx - hw, 0, near], [cx + hw, 0, near], [cx + hw, 0, north], [cx - hw, 0, north]], flat(STONE.floor, both)));
  g.add(quad([[cx - hw, 0, north], [cx + hw, 0, north], [cx + hw, H, north], [cx - hw, H, north]], flat(STONE.back, both)));
  for (const s of [-1, 1]) g.add(quad([[cx + s * hw, 0, near], [cx + s * hw, 0, north], [cx + s * hw, H, north], [cx + s * hw, H, near]], flat(STONE.side, both)));
  const seams = seamInk(), f = 0.02;
  const joints = [cx - hw, f, north + f, cx + hw, f, north + f, ...courses([cx - hw, north], [cx + hw, north], H, { out: [0, f] })];
  for (const s of [-1, 1]) joints.push(cx + s * hw, f, south, cx + s * hw, f, north, cx + s * hw, 0, north + f, cx + s * hw, H, north + f, ...courses([cx + s * hw, south], [cx + s * hw, north], H, { out: [-s * f, 0], seed: 2 }));
  g.add(lines(joints, seams.ink));

  /* ---------- the door the lantern's light draws ---------- */
  const door = new THREE.Group();
  door.position.set(cx, 0, north + f * 2);
  const dark = flat(STONE.dark, { transparent: true, opacity: 0, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const fill = doorFill(dark);
  fill.userData.to = "well";   // click it to go through
  fill.userData.off = true;    // not while it is still a wall
  const line = lines(doorSegs(0.001), inkLine(STONE.drawn, SHOWS.pen, { over: 0, wob: 0.5 }), { sub: 0 });
  line.position.z = f;
  door.add(fill, line);
  g.add(door);
  let shown = -1;   // how much of the door is drawn (0..1); -1: not set yet

  // the way back: the day falling down the stair. Click it, or walk into it, to go back up into the quarry
  const exit = exitLight({ cx, z: south - 0.3, wide: UP.wide, long: UP.long, spread: UP.spread, color: UP.color, strength: UP.strength });
  g.add(exit.group);
  vault(kit, g, cx, north, south, hw, H, "entrance");
  g.add(nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors: [{ x: cx, wide: UP.wide }], tall: H, apron: near - south }));   // where the wall on your side stands

  return {
    group: g,
    meshes: [exit.mesh, fill],   // what can be clicked here: the way back up, and the doorway once it is there
    obstacles: [],
    dark: true,                  // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: UP.wide / 2,
    // the door in the back wall: the middle of its foot, where the wanderer stands before it, half its width, and whether it stands open just now
    door: { at: new THREE.Vector3(cx, 0, north), step: new THREE.Vector3(cx, 0, north + STEP), half: DOORWAY.wide / 2, isOpen: () => shown >= SHOWS.open },
    // every frame, while you are in it: the nearer the lantern's light is to the wall, the more of the door is drawn
    frame: (t) => {
      if (!g.visible) return;
      exit.frame(t);
      const l = lantern.light(), here = lantern.held() ? l.power : 0;
      seams.lit(here);
      const k = editing ? 1 : here * smooth((SHOWS.far - Math.hypot(l.x - cx, l.z - north)) / (SHOWS.far - SHOWS.near));
      if (Math.abs(k - shown) < 0.004) return;
      shown = k;
      pen.setSegs(line, doorSegs(Math.max(0.001, k)));
      line.visible = k > 0.002;
      // the stone inside the line goes only when the line is whole
      dark.opacity = smooth((k - 0.75) / 0.25);
      fill.userData.off = k < SHOWS.open;
    },
  };
};
