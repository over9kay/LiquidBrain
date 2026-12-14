/* ------------------------------------------------------------------
   LONG STAIR — the way out of the Lamp Well: a long stair under the
   mountain, from the well's top gallery up to the slab west of the
   blue torch.

   Once the Great Lamp burns, its light throws a doorway on the top
   gallery's near wall (world/lampwell.js). Through it the wanderer
   comes out of a doorway at the stair's foot, in the back wall of a
   long hall; the lamp's warm light falls in after it. The stair
   climbs to the west, step after step, seen from the side.

   The lens never follows a height, so the hall does: as the wanderer
   climbs, the whole hall sinks by as much, and the tread it stands on
   is always the ground (`frame`). The hall sinks evenly; the wanderer
   itself takes the steps (`high`).

   At the stair's head is a landing. The slab that shuts the temple
   from the plain is in the wall on your side there, so it is not
   seen: the wall's foot is whole. A slab in the landing's floor
   gives under a step, and the great slab opens, for good: daylight
   falls in, and the pale patch on the floor is the way out onto the
   plain, before the mountain's wall (world/mountain.js). From then on
   the temple is entered from there too.

   It follows the well.
------------------------------------------------------------------- */
import * as THREE from "three";
import { windingStair } from "./lampworks.js";
import { STONE, DOORWAY, WAY, WARM, NEAR_VEIL, makeLampKit } from "./lampkit.js";

/* tweak freely */
const AWAY = { east: -32 };     // where the hall lies from the doorway on the top gallery that leads to it: the doorway at its foot this far east (less than 0: west, clear of the well; the rock between is not drawn)
// the hall: how deep it is (from its back wall to the wall on your side), how high its walls stand over the stair, how
// long the landings at the stair's foot and at its head are, and how far the floor runs on toward you past the last step
// you can take
const HALL = { deep: 6, tall: 5.4, foot: 7, head: 9, apron: 30 };
// the stair: how many steps, how long a tread is and how high a riser, and over how much of a tread (a share, before its
// edge) the wanderer is lifted onto the next one, so that it climbs with its stride and not in jumps
const STEPS = { count: 28, tread: 1.5, riser: 0.5, lift: 0.45 };
const KEEP = { wall: 0.8, front: 0.6 };   // how far the walker keeps from the walls, and from the wall on your side
const BEDS = { high: 1.5, long: 2.6 };    // the courses of the back wall: their height, and the length of a block
const STEP_AT = 0.9;            // how far before the doorway at the foot the wanderer stands to go through it
// the Great Lamp's light in that doorway and on the landing before it: how strongly it fills the doorway, how far it
// reaches over the floor, and how strong it lies there
const GLOW = { door: 0.5, floor: 3.6, strength: 0.12 };
// the head of the stair: how far from the hall's west end the way out lies, how far east of that the slab in the floor
// is, and how many seconds the great slab takes to open (at once for those who asked for less motion)
const HEAD = { door: 3.4, plate: 3.2, time: 2.4 };
// the slab in the floor there: it lies across the landing, so that nobody comes past it. Its width, how far it stands out
// of the floor until it is stepped on, and how far its ends stay from the walls
const PLATE = { wide: 1.4, rise: 0.07, ends: 0.5 };
const DAY = { color: "light-dark(#dfe7ee, #5a6aa0)", strength: 0.5 };   // the light that falls in from the plain once the slab is open: its colour by day and by night, and how strong it is

export const makeLongStair = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, exitLight, editable, editing, reduceMotion, progress, sounds, door, lantern } = kit;
  const { quad, seamInk, doorFill, doorSegs } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const S = STEPS, T = S.tread, r = S.riser, n = S.count, RISE = n * r, H = HALL.tall, f = 0.02;
  // from east to west: the landing at the foot, the stair, the landing at the head. Level 0 is the foot's landing, level
  // n the head's; level k between them is one tread
  const fx = door.at.x + AWAY.east, south = door.at.z, north = south - HALL.deep, east = fx + HALL.foot / 2, x0 = fx - HALL.foot / 2;
  const x1 = x0 - (n - 1) * T, west = x1 - HALL.head, hx = west + HEAD.door, near = south + (editing ? 0 : HALL.apron);
  editable({ id: "long-stair", label: "Lamp Well: the long stair up to the slab (it follows the quarry)", x: (east + west) / 2, z: (north + south) / 2, rot: 0, size: [east - west, H, HALL.deep], can: "" });   // lists it in the local map editor
  const span = (k) => (k === 0 ? [x0, east] : k === n ? [west, x1] : [x0 - k * T, x0 - (k - 1) * T]);   // from where to where (west, east) level k reaches
  // how high the floor is at x, level by level; how high the wanderer stands there (lifted onto the next tread as it
  // comes to its edge); how far the hall has sunk when the wanderer is there (evenly, a line through the treads'
  // middles); and how high the wall's top is over x
  const levelAt = (x) => THREE.MathUtils.clamp(Math.ceil((x0 - x) / T), 0, n);
  const standAt = (x) => {
    const k = levelAt(x);
    if (k >= n) return RISE;
    const along = (x0 - x) / T - (k - 1), into = (along - (1 - S.lift)) / S.lift;   // how far along its tread (0..1, toward the next riser)
    return k * r + (into > 0 ? r * THREE.MathUtils.smoothstep(into, 0, 1) : 0);
  };
  const sunkAt = (x) => r * THREE.MathUtils.clamp((x0 - x) / T + 0.5, 0, n);
  const topAt = (x) => H + r * THREE.MathUtils.clamp((x0 - x) / T, 0, n);

  /* ---------- the hall: every level's floor, the riser up to it, the back wall behind it, the end walls ---------- */
  const both = { side: THREE.DoubleSide }, floors = [], risers = [], backs = [], joints = [], firm = [];
  const push = (list, a, b, c, d) => list.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let k = 0; k <= n; k++) {
    const [a, b] = span(k), y = k * r;
    push(floors, [a, y, north], [b, y, north], [b, y, near], [a, y, near]);
    push(backs, [a, y, north], [b, y, north], [b, topAt(b), north], [a, topAt(a), north]);
    firm.push(a, y + f, north + f, b, y + f, north + f);   // where the floor meets the back wall
    if (k > 0) {
      push(risers, [b, y - r, north], [b, y - r, near], [b, y, near], [b, y, north]);
      firm.push(b, y - r, north + f, b, y, north + f);                                   // the riser against the back wall
      joints.push(b, y + f, north, b, y + f, south, b + f, y - r + f, north, b + f, y - r + f, south);   // its upper and its lower edge
    }
  }
  firm.push(east, H, north + f, x0, H, north + f, x0, H, north + f, x0 - n * T, RISE + H, north + f, x0 - n * T, RISE + H, north + f, west, RISE + H, north + f);   // where the back wall ends
  const solid = (pos, color) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.Mesh(geo, flat(color, both));
  };
  g.add(solid(floors, STONE.floor), solid(risers, STONE.side), solid(backs, STONE.back));
  g.add(quad([[east, 0, near], [east, 0, north], [east, H, north], [east, H, near]], flat(STONE.side, both)));
  g.add(quad([[west, RISE, near], [west, RISE, north], [west, RISE + H, north], [west, RISE + H, near]], flat(STONE.side, both)));
  firm.push(east, 0, north, east, H, north, west, RISE, north, west, RISE + H, north, east, f, north, east, f, south, west, RISE + f, north, west, RISE + f, south);
  // the courses of the back wall lie level, as in every wall: each joint runs from where the stair has climbed past it
  // to where the wall's top comes down to it, and the blocks of one course are set off against those of the next
  for (let y = BEDS.high, row = 0; y < RISE + H - 0.2; y += BEDS.high, row++) {
    const from = Math.max(west, y >= RISE ? west : x0 - Math.floor(y / r) * T), to = Math.min(east, y <= H ? east : x0 - (y - H) / r * T);
    if (to - from > 0.3) joints.push(from, y, north + f, to, y, north + f);
    for (let x = east - ((row % 2) * 0.5 + 0.5) * BEDS.long; x > west + 0.3; x -= BEDS.long) {
      if (levelAt(x) * r <= y - BEDS.high + 0.01 && topAt(x) >= y) joints.push(x, y - BEDS.high, north + f, x, y, north + f);
    }
  }
  const seams = seamInk();
  windingStair(kit, g, north, x0, STEPS, H);

  /* ---------- the doorway at the foot, in the back wall: the way down to the top gallery, with the Great Lamp's light in it ---------- */
  const way = new THREE.Group();
  way.position.set(fx, 0, north + f * 2);
  const fill = doorFill(flat(STONE.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  fill.userData.to = "descent";   // click it to go down to the top gallery
  const glowMat = (k) => flat(WARM.light, { ...both, transparent: true, opacity: k, depthWrite: false, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const inDoor = doorFill(glowMat(GLOW.door)), outline = lines(doorSegs(1), inkLine(WARM.light, 1.9, { over: 0, wob: 0.5, opacity: 0.9 }));
  inDoor.position.z = f / 2;
  outline.position.z = f;
  way.add(fill, inDoor, outline);
  g.add(way);
  const onFloor = new THREE.Mesh(new THREE.CircleGeometry(GLOW.floor, 32, 0, Math.PI), glowMat(GLOW.strength));
  onFloor.rotation.x = -Math.PI / 2;
  onFloor.rotation.z = Math.PI;   // the half round that lies toward you
  onFloor.scale.x = (HALL.foot / 2 - 0.1) / GLOW.floor;   // no wider than the landing
  onFloor.position.set(fx, 0.016, north + 0.05);
  onFloor.renderOrder = -0.76;   // under every line
  g.add(onFloor);

  /* ---------- the head: the slab in the floor, the way out, and the wall on your side ---------- */
  // everything of the head's landing is built with its floor at 0 and lifted to the landing's height
  const head = new THREE.Group();
  head.position.y = RISE;
  g.add(head);
  const P = PLATE, px = hx + HEAD.plate, pz = [north + P.ends, south - 0.3 - P.ends], plate = new THREE.Group();
  plate.add(new THREE.Mesh(new THREE.BoxGeometry(P.wide, P.rise, pz[1] - pz[0]), flat(STONE.block)), lines(boxEdges(-P.wide / 2, P.wide / 2, -P.rise / 2, P.rise / 2, (pz[0] - pz[1]) / 2, (pz[1] - pz[0]) / 2), inkLine(STONE.drawn, 1.6, { over: 0, wob: 0.4, opacity: 0.7 })));
  const setPlate = (down) => plate.position.set(px, P.rise / 2 * (1 - THREE.MathUtils.clamp(down, 0, 1)) + 0.012, (pz[0] + pz[1]) / 2);
  head.add(plate);
  const exit = exitLight({ cx: hx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: DAY.color, strength: DAY.strength });
  head.add(exit.group);
  // where the wall on your side stands (nearWall in kit.js), level by level: its foot on every tread, with the lines
  // that join one piece to the next; whole at the head until the slab is open
  const cut = { cut: STONE.dark, ink: STONE.carve, strength: NEAR_VEIL }, zw = south - 0.3, apron = near - south;
  const veil = flat(STONE.dark, { ...both, transparent: true, opacity: NEAR_VEIL, depthWrite: false, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), up = [];
  for (let k = 0; k < n; k++) {
    const [a, b] = span(k), piece = kit.nearWall({ x0: a, x1: b, z: zw, sides: k === 0 ? [[[east, 0], [east, H]]] : [], apron, ...cut });
    piece.position.y = k * r;
    g.add(piece);
    // the riser up to the next level: the wall's foot climbs it, and what of it lies on your side is under the veil too
    up.push(a, k * r, zw, a, k * r + r, zw);
    if (apron > 1) { const step = quad([[a + f, k * r, zw], [a + f, k * r, near], [a + f, k * r + r, near], [a + f, k * r + r, zw]], veil); step.renderOrder = -0.72; g.add(step); }
  }
  g.add(lines(up, inkLine(STONE.carve, 1.9, { over: 0.02, wob: 0.5, opacity: 0.85 })));
  const headWall = (doors) => kit.nearWall({ x0: west, x1: x1, z: zw, doors, sides: [[[west, 0], [west, H]]], apron, ...cut });
  const wallShut = headWall([]), wallOpen = headWall([{ x: hx, wide: WAY.wide }]);
  head.add(wallShut, wallOpen);

  g.add(lines(joints, seams.ink), lines(firm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.55 })));

  // the great slab: shut until the slab in the floor is stepped on (the saved game remembers), then open for good
  let open = progress.well && progress.well.out ? 1 : 0, opening = false;
  const show = () => {
    setPlate(open * 6);   // the slab in the floor goes down under the foot
    wallShut.visible = open < 1;
    wallOpen.visible = open >= 1;
    exit.group.visible = open > 0;
    exit.mesh.userData.off = open < 1;
  };
  show();

  const stepAt = new THREE.Vector3(fx, 0, north + STEP_AT);
  return {
    group: g,
    meshes: [exit.mesh, fill],   // what can be clicked here: the way out (once the slab is open), and the doorway down to the top gallery
    obstacles: [],
    dark: true,                  // in the rock: dark whatever the hour (scene.js)
    box: { minX: west + KEEP.wall, maxX: east - KEEP.wall, minZ: north + KEEP.wall, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(hx, 0, south - 2),
    wings: new THREE.Vector3(hx, 0, south + 1.5),
    wide: WAY.wide / 2,
    shut: () => open < 1,        // no way out onto the plain until the slab is open
    isOpen: () => open >= 1,
    // the doorway at the foot: where the wanderer stands before it, the middle of its foot, half its width, and where
    // it comes to a stop when it has come up through it
    foot: { step: stepAt, at: new THREE.Vector3(fx, 0, north), half: DOORWAY.wide / 2, landing: new THREE.Vector3(fx, 0, north + 2.2) },
    // how much higher than the ground the wanderer stands at a spot: the hall sinks evenly, the wanderer takes the steps
    high: (at) => standAt(at.x) - sunkAt(at.x),
    // how far up the stair a spot is (0 at its foot, 1 at its head)
    climbed: (at) => sunkAt(at.x) / RISE,
    // every frame, while you are in it (walker: where the wanderer is)
    frame: (dt, t, walker) => {
      if (!g.visible) return;
      g.position.y = -sunkAt(walker.x);
      seams.lit(lantern.held() ? lantern.light().power : 0);
      // a step on the slab in the floor opens the great slab, for good
      if (!opening && open < 1 && Math.abs(walker.x - px) < P.wide / 2) { opening = true; progress.well = { ...progress.well, out: true }; sounds.grind(); }
      if (opening) { open = reduceMotion ? 1 : Math.min(1, open + dt / HEAD.time); if (open >= 1) opening = false; show(); }
      exit.frame(t);
      exit.mesh.material.opacity *= open;   // the daylight comes as the slab opens
    },
  };
};
