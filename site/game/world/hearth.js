/* ------------------------------------------------------------------
   HEARTH — the low round room under the floor of the Lamp Well, and
   the one flame in the temple that never went out.

   At the foot of the well's back wall a short stair goes down
   (world/lampwell.js). It ends in a small round room with a low wall.
   In a niche in that wall, straight ahead, burns a small warm flame:
   it is what glints at the very bottom when one looks down the shaft
   from the top gallery.

   Carry the lantern to it and the wanderer holds it up to the niche;
   a spark goes over, and from then on the lantern burns with a blue
   heart and a warm rim (world/lantern.js). Click the niche, or just
   walk up to it. With that flame the bowl on the well's floor can be
   lit (scene.js, "the Lamp Well").

   The pale patch on the floor is the way back up to the well's floor.
   It follows the well.
------------------------------------------------------------------- */
import * as THREE from "three";
import { sanctuary } from "./lampworks.js";
import { STONE, WAY, WARM, makeLampKit } from "./lampkit.js";

/* tweak freely */
const AWAY = { east: -100, north: 10 };   // where the room lies from the foot of the stair that leads to it: its middle this far east (less than 0: west, clear of the west wing), and its open side this far north (the rock between is not drawn)
// the room: its radius, how far south of its middle the wall on your side stands, the height of its wall (low), how many
// flat pieces its round wall is made of (an odd number, so that one of them faces you squarely: the niche is in it), and
// how far the floor and walls run on toward you past the last step you can take
const ROOM = { r: 6.4, front: 4.6, tall: 4.3, sides: 15, apron: 30 };
const KEEP = { wall: 0.8, front: 0.6 };   // how far the walker keeps from the round wall, and from the way back
const BEDS = 1.45;              // the joints between the beds of stone in the wall: one every so many units
const PAVING = { rings: 2.1, spokes: 10 };   // the floor's paving: how far apart its rings are, and how many spokes it has
// the niche: how high over the floor its sill is, its width, the height of its sides and how much higher its pointed head
// reaches, and how far the sill stands out of the wall
const NICHE = { high: 2.75, wide: 1, tall: 0.75, peak: 0.45, sill: 0.16 };
// the flame in it: its height, the size of the glow it lays on the wall round the niche (across and up: no wider than the
// one flat piece of wall the niche is in) and on the floor before it, how strong those are, and how much they breathe (a
// share; they hold still for those who asked for less motion)
const FIRE = { tall: 0.62, wall: [0.98, 1.5], floor: 3.4, strength: [0.16, 0.1], breath: 0.25 };
// lighting the lantern at it: where the wanderer stands (how far to the side of the niche, more than 0: east, so that the
// lantern it carries comes before the niche; and how far before the wall), how near that spot it must have come
// after a click, and how near the niche a lantern that has not caught the flame yet must be carried for the wanderer to go
// and hold it up by itself
const HOLD = { aside: 0.6, before: 1.15, near: 0.7, draws: 3.6 };
const LOOK = 0.12;              // how much the lens looks down here (0..1; lookDown in lens.js): a little, so that the low wall does not hide the floor

export const makeHearth = (kit) => {
  const { scene, flat, inkLine, lines, exitLight, editable, editing, reduceMotion, door, lantern } = kit;
  const { quad, seamInk, doorFill, doorSegs, nearWall, flame: makeFlame } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const R = ROOM.r, H = ROOM.tall, n = ROOM.sides, f = 0.02;
  // the room's open side lies toward you; its middle is north of that
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, cz = south - ROOM.front, half = Math.sqrt(R * R - ROOM.front * ROOM.front);
  editable({ id: "hearth", label: "Lamp Well: the hearth under the well's floor (it follows the quarry)", x: cx, z: cz + (ROOM.front - R) / 2, rot: 0, size: [R * 2, H, R + ROOM.front], can: "" });   // lists it in the local map editor
  // a place on the round wall (or nearer the middle: r), a radians round from the north
  const round = (a, y, r = R) => [cx + Math.sin(a) * r, y, cz - Math.cos(a) * r];

  /* ---------- the room: its round wall from one end of the open side round the north to the other, its floor, and the joints ---------- */
  const open = Math.acos(-ROOM.front / R), both = { side: THREE.DoubleSide }, near = south + (editing ? 0 : ROOM.apron), wall = [], paving = [], joints = [], firm = [];
  const push = (list, a, b, c, d) => list.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < n; i++) {
    const a0 = -open + (i / n) * open * 2, a1 = -open + ((i + 1) / n) * open * 2;
    push(wall, round(a0, 0), round(a1, 0), round(a1, H), round(a0, H));
    paving.push(cx, 0, cz, ...round(a0, 0), ...round(a1, 0));
    firm.push(...round(a0, f, R - f), ...round(a1, f, R - f), ...round(a0, H, R - f), ...round(a1, H, R - f));   // where the wall stands on the floor, and where it ends: it is low
    for (let y = BEDS, row = 0; y < H - 0.2; y += BEDS, row++) {
      joints.push(...round(a0, y, R - f), ...round(a1, y, R - f));
      if ((i + row) % 2 === 0) joints.push(...round(a0, y - BEDS, R - f), ...round(a0, y, R - f));
    }
  }
  paving.push(cx, 0, cz, ...round(open, 0), ...round(-open, 0));
  push(paving, [cx - half, 0, south], [cx + half, 0, south], [cx + half, 0, near], [cx - half, 0, near]);
  const solid = (pos, color) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.Mesh(geo, flat(color, both));
  };
  g.add(solid(wall, STONE.back), solid(paving, STONE.floor));
  for (const s of [-1, 1]) g.add(quad([[cx + s * half, 0, near], [cx + s * half, 0, south], [cx + s * half, H, south], [cx + s * half, H, near]], flat(STONE.side, both)));
  for (let r = PAVING.rings; r < R; r += PAVING.rings) for (let i = 0; i < 40; i++) {
    const a = round((i / 40) * Math.PI * 2, f, r), b = round(((i + 1) / 40) * Math.PI * 2, f, r);
    if (a[2] < south && b[2] < south) joints.push(...a, ...b);
  }
  for (let i = 0; i < PAVING.spokes; i++) { const a = -open + ((i + 0.5) / PAVING.spokes) * open * 2; joints.push(...round(a, f, PAVING.rings), ...round(a, f, R - f)); }
  const seams = seamInk();

  /* ---------- the niche in the wall straight ahead, and the flame in it ---------- */
  // the wall's middle piece faces you squarely: the niche is cut into it
  const N = NICHE, back = cz - R * Math.cos(open / n), shape = { wide: N.wide, tall: N.tall, peak: N.peak }, carve = inkLine(STONE.carve, 1.7, { over: 0, wob: 0.4, opacity: 0.8 });
  const niche = new THREE.Group(), hollow = doorFill(flat(STONE.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), shape);
  niche.position.set(cx, N.high, back + f * 2);
  const outline = lines([...doorSegs(1, shape), -N.wide / 2 - 0.12, 0, 0, N.wide / 2 + 0.12, 0, 0, -N.wide / 2 - 0.12, 0, 0, -N.wide / 2 - 0.12, -N.sill, 0, N.wide / 2 + 0.12, 0, 0, N.wide / 2 + 0.12, -N.sill, 0, -N.wide / 2 - 0.12, -N.sill, 0, N.wide / 2 + 0.12, -N.sill, 0], carve);
  outline.position.z = f;
  niche.add(hollow, outline);
  g.add(niche);
  sanctuary(kit, g, round, ROOM, open, cx, back, N);
  const fire = makeFlame(FIRE.tall);
  fire.group.position.set(cx, N.high + 0.03, back + 0.08);
  g.add(fire.group);
  // its light: a warm round on the wall about the niche, and one on the floor before it
  const glowMat = (k) => flat(WARM.light, { ...both, transparent: true, opacity: k, depthWrite: false, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const onWall = new THREE.Mesh(new THREE.CircleGeometry(1, 28), glowMat(FIRE.strength[0])), onFloor = new THREE.Mesh(new THREE.CircleGeometry(FIRE.floor, 32, 0, Math.PI), glowMat(FIRE.strength[1]));
  onWall.scale.set(FIRE.wall[0], FIRE.wall[1], 1);
  onWall.position.set(cx, N.high + N.tall * 0.5, back + f);
  onFloor.rotation.x = -Math.PI / 2;
  onFloor.rotation.z = Math.PI;   // the half round that lies toward you
  onFloor.position.set(cx, 0.016, back + 0.05);
  onWall.renderOrder = onFloor.renderOrder = -0.76;   // under every line
  g.add(onWall, onFloor);
  // what a click on the niche hits: more room than the small niche itself, not drawn
  const hit = new THREE.Mesh(new THREE.BoxGeometry(N.wide + 1.2, N.tall + N.peak + 1.4, 0.6));
  hit.position.set(cx, N.high + (N.tall + N.peak) / 2, back + 0.3);
  hit.visible = false;
  hit.userData.hearth = true;   // click it to go and hold the lantern up to the flame
  g.add(hit);

  // the way back: up the stair to the well's floor
  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  g.add(nearWall({ x0: cx - half, x1: cx + half, z: south - 0.3, doors: [cx], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seams.ink), lines(firm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.55 })));

  // in the walker's way: what the round wall cuts off the square that can be walked (boxes, as walking.js wants them: three
  // at either corner beyond the middle, two at either corner on your side). Each: from where across, and from where to
  // where toward you, all from the room's middle and as shares of the radius that can be walked; it reaches from there to the wall
  const W = R - KEEP.wall, far = R + 2, cornerAt = [[0.865, -2, -0.5], [0.705, -2, -0.705], [0.5, -2, -0.865], [0.87, 0.5, 2], [0.72, 0.68, 2]];
  const inWay = [-1, 1].flatMap(sx => cornerAt.map(([x, z0, z1]) => ({ box: { minX: sx > 0 ? cx + x * W : cx - far, maxX: sx > 0 ? cx + far : cx - x * W, minZ: cz + Math.max(z0 * W, -far), maxZ: Math.min(cz + z1 * W, south) } })));

  const stand = new THREE.Vector3(cx + HOLD.aside, 0, back + HOLD.before);
  return {
    group: g,
    meshes: [exit.mesh, hit],    // what can be clicked here: the way back, and the niche
    obstacles: inWay,
    dark: true,                  // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - W, maxX: cx + W, minZ: cz - W, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    down: () => LOOK,
    // the flame in the niche: where it burns, where the wanderer stands to hold the lantern up to it, how near that spot
    // it must have come after a click, and how near a lantern without that flame draws the wanderer to it
    flame: { at: new THREE.Vector3(cx, N.high + FIRE.tall * 0.5, back + 0.1), stand, near: HOLD.near, draws: HOLD.draws },
    // every frame, while you are in it
    frame: (t) => {
      if (!g.visible) return;
      exit.frame(t);
      seams.lit(lantern.held() ? lantern.light().power : 0);
      fire.frame(t, 1);
      const breath = reduceMotion ? 1 : 1 - FIRE.breath * (0.5 + 0.5 * Math.sin(t * 3.1) * Math.sin(t * 1.7));
      onWall.material.opacity = FIRE.strength[0] * breath;
      onFloor.material.opacity = FIRE.strength[1] * breath;
    },
  };
};
