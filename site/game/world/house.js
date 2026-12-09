/* ------------------------------------------------------------------
   HOUSE — the inside of the cottage.

   Once its door has been unlocked and the wanderer's copy has come
   out, the cottage can be gone into. Inside is one room on the ground
   floor, drawn like a stage as the room in the rock is: a plank floor,
   a back wall and two side walls, a low ceiling with its beams, open
   toward you. Against the left wall stands an iron stove with its
   pipe, in the back wall a window with a curtain drawn to one side,
   a table with a lamp on it and a chair, a shelf with two jars, a rug
   on the floor, and on the right a flight of stairs that goes up into
   the dark of the floor above (it cannot be climbed).

   By day the window is pale and lays its light on the floor. At night
   the window is dark, the lamp on the table burns and lays a warm
   round on the table and the floor, and the stove's small door glows.
   Whoever lit them is never seen.

   A pale patch on the floor at the front is the light that falls in
   through the door: that is the way out.

   The room lies out of sight, north of the plain's edge behind the
   mountain, where nothing else stands: while you are in it nothing of the plain is drawn (as
   in the room in the rock, scene.js). It follows the cottage (the map
   editor moves that).
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const AWAY = 80;                // how far north of the plain's edge the room lies (behind the mountain): out of the way of everything on the plain. Not south of it: a game picked up in the far south opens with the lens drawn back (lens.js)
const ROOM = { wide: 10, deep: 11, tall: 5, apron: 40 };   // the room: its width, its depth, the height of its ceiling, and how far the floor, walls and ceiling run on toward you past the last step you can take
const KEEP = { side: 0.7, back: 0.7, front: 0.6 };          // how far the walker keeps from the side walls, the back wall and the open side
const PLANK = 0.55;             // the width of a plank, on the floor and on the walls
const BEAMS = 2.4;              // how far apart the beams across the ceiling lie
const GRAIN = 0.45;             // how strongly the lines between the planks show
// the room's things, each a block: [left, right, bottom, top, back, front], across from the room's middle, up from the floor and
// forward from the back wall (units)
const STOVE = [-4.3, -3.2, 0, 1.25, 0.3, 1.3];
const PIPE = { x: -3.75, z: 0.7, wide: 0.28 };              // the stove's pipe, up to the ceiling
const FIRE = { x: -3.75, y: 0.55, wide: 0.42, tall: 0.32 }; // the stove's small door, which glows at night
const TABLE = { x: [-0.1, 2.1], z: [2.1, 3.2], top: 0.95, thick: 0.1, leg: 0.09 };
const CHAIR = { x: [2.35, 2.9], z: [2.35, 2.95], seat: 0.55, back: 1.35 };
const LAMP = { x: 0.55, z: 2.65, wide: 0.2, tall: 0.34, foot: 0.06 };   // the lamp on the table: where it stands on it, the size of its glass, and the dish under it
const SHELF = { x: [0.5, 2.5], y: 2.4, deep: 0.35 };
const JARS = [[0.85, 0.34], [1.35, 0.26], [2.1, 0.4]];      // the jars on the shelf: where across, how tall
const WINDOW = { x: -1.6, y: 1.6, wide: 1.5, tall: 1.3 };   // the window in the back wall: its middle across, its sill, its size
const STAIRS = { x: [3.45, 5], front: 5.6, back: 0.9, steps: 8 };   // the stairs against the right wall: across, where the lowest step begins and where the top one ends (from the back wall); they rise to the ceiling
const HATCH = 2.2;              // the opening in the ceiling over the top of the stairs: how far it reaches forward from the back wall
const RUG = { x: [-2.8, -0.1], z: [3.5, 5.6], fringe: 9 };  // the rug on the floor, and how many threads hang from each of its short ends
const WAY = { wide: 2.2, spread: 1, long: 3, strength: 0.5 };   // the light that falls in through the door (exitLight in kit.js): its width, how much wider it gets, how far it reaches in, how strong it is
// its own colours, with a day and a night value each: the lamp's glass and its light, the glow of the stove, the day's light from the window
const LAMP_GLASS = "light-dark(#fdfcfa, #ffcf75)";
const LAMP_LIGHT = { color: "#ffd27a", floor: 0.55, wall: 0.3, reach: 3.2, lights: 7 };   // the lamp's warm round on the floor and its glow on the wall at night, how far it reaches, and from how far it lights whoever walks up to it
const EMBERS = "light-dark(#4b4a74, #f0a44c)";              // the stove's door: iron by day, embers at night
const DAYLIGHT = 0.45;          // how strong the window's light lies on the floor by day (it has the paper's colour)
const DOOR_LIGHT = "light-dark(#fdfcfa, #5a6aa0)";          // the light that falls in through the door, by day and by night

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeHouse = (kit) => {
  const { scene, flat, shaded, inkLine, lines, boxEdges, exitLight, nearWall, editable, editing, cottage, WORLD, SHADE_INK, FINE } = kit;
  const g = new THREE.Group();
  scene.add(g);
  // the room lies north of the plain, as far east as the cottage's door; its open side faces you
  const door = cottage.way[1];
  const cx = door.x, south = -WORLD - AWAY, north = south - ROOM.deep, hw = ROOM.wide / 2;
  const Z = (z) => north + z;   // forward from the back wall, to a place in the world
  editable({ id: "cottage-inside", label: "Inside the cottage (it follows the cottage)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, ROOM.tall, ROOM.deep], can: "" });   // lists it in the local map editor; it is moved by moving the cottage

  /* ---------- floor, walls and ceiling: flat fills ---------- */
  const quad = (pts, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    return new THREE.Mesh(geo, mat);
  };
  const near = south + (editing ? 0 : ROOM.apron), both = { side: THREE.DoubleSide }, T = ROOM.tall;
  g.add(
    quad([[cx - hw, 0, near], [cx + hw, 0, near], [cx + hw, 0, north], [cx - hw, 0, north]], flat("ochre-dk", both)),
    quad([[cx - hw, 0, north], [cx + hw, 0, north], [cx + hw, T, north], [cx - hw, T, north]], flat("peach", both)),
    quad([[cx - hw, 0, near], [cx - hw, 0, north], [cx - hw, T, north], [cx - hw, T, near]], shaded("peach", both)),   // the left wall is turned from the light
    quad([[cx + hw, 0, north], [cx + hw, 0, near], [cx + hw, T, near], [cx + hw, T, north]], flat("peach", both)),
    quad([[cx - hw, T, north], [cx + hw, T, north], [cx + hw, T, near], [cx - hw, T, near]], shaded("ochre-dk", both)),
  );
  // lines: the firm ones round things (edges), the thin broken ones of planks and grain (grain). Lines that lead toward you
  // are given in short pieces (see pen.js)
  const edges = [], grain = [], f = 0.02;
  const run = (list, x0, y0, z0, x1, y1, z1, n) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; list.push(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, z0 + (z1 - z0) * b); } };
  // where walls, floor and ceiling meet
  run(edges, cx - hw, f, north + f, cx + hw, f, north + f, 6);
  run(edges, cx - hw, T - f, north + f, cx + hw, T - f, north + f, 6);
  for (const s of [-1, 1]) {
    const x = cx + s * (hw - f);
    run(edges, x, 0, north + f, x, T, north + f, 4);
    run(edges, x, f, north, x, f, near, 30);
    run(edges, x, T - f, north, x, T - f, near, 30);
  }
  // the planks: the floor's run toward you, the walls' lie flat
  for (let x = cx - hw + PLANK; x < cx + hw - 0.1; x += PLANK) run(grain, x, 0.01, north, x, 0.01, near, 30);
  for (let y = PLANK; y < T - 0.1; y += PLANK) {
    run(grain, cx - hw, y, north + 0.01, cx + hw, y, north + 0.01, 6);
    for (const s of [-1, 1]) run(grain, cx + s * (hw - 0.01), y, north, cx + s * (hw - 0.01), y, near, 30);
  }
  // the beams across the ceiling
  for (let z = north + BEAMS; z < near; z += BEAMS) { run(grain, cx - hw, T - 0.01, z, cx + hw, T - 0.01, z, 6); run(grain, cx - hw, T - 0.01, z + 0.3, cx + hw, T - 0.01, z + 0.3, 6); }

  /* ---------- the things in it: blocks, pale on the side the light comes from (the left) ---------- */
  const pale = flat("lav-lt"), shade = shaded("lav"), top = flat("lav-lt");
  const block = ([x0, x1, y0, y1, z0, z1], faces = [shade, pale, top, shade, pale, pale]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), faces);
    m.position.set(cx + (x0 + x1) / 2, (y0 + y1) / 2, Z((z0 + z1) / 2));
    g.add(m);
    edges.push(...boxEdges(cx + x0, cx + x1, y0, y1, Z(z0), Z(z1)));
    return m;
  };
  // the stove and its pipe; its small door
  block(STOVE, [shaded("lav"), flat("lav"), flat("lav"), shade, flat("lav"), flat("lav")]);
  block([PIPE.x - PIPE.wide / 2, PIPE.x + PIPE.wide / 2, STOVE[3], T, PIPE.z - PIPE.wide / 2, PIPE.z + PIPE.wide / 2], [shaded("lav"), flat("lav"), flat("lav"), flat("lav"), flat("lav"), flat("lav")]);
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(FIRE.wide, FIRE.tall), flat(EMBERS, { polygonOffset: false }));
  fire.position.set(cx + FIRE.x, FIRE.y, Z(STOVE[5]) + 0.012);
  g.add(fire);
  edges.push(...boxEdges(cx + FIRE.x - FIRE.wide / 2, cx + FIRE.x + FIRE.wide / 2, FIRE.y - FIRE.tall / 2, FIRE.y + FIRE.tall / 2, Z(STOVE[5]) + 0.02, Z(STOVE[5]) + 0.02));
  // the table: a top on four legs
  const [tx0, tx1] = TABLE.x, [tz0, tz1] = TABLE.z, L = TABLE.leg;
  block([tx0, tx1, TABLE.top - TABLE.thick, TABLE.top, tz0, tz1]);
  for (const x of [tx0 + 0.1, tx1 - 0.1 - L]) for (const z of [tz0 + 0.1, tz1 - 0.1 - L]) block([x, x + L, 0, TABLE.top - TABLE.thick, z, z + L]);
  // the chair at its end: a seat on four legs, its back against the far side
  const [cx0, cx1] = CHAIR.x, [cz0, cz1] = CHAIR.z;
  block([cx0, cx1, CHAIR.seat - 0.08, CHAIR.seat, cz0, cz1]);
  for (const x of [cx0 + 0.04, cx1 - 0.04 - L]) for (const z of [cz0 + 0.04, cz1 - 0.04 - L]) block([x, x + L * 0.8, 0, CHAIR.seat - 0.08, z, z + L * 0.8]);
  block([cx1 - 0.08, cx1, CHAIR.seat, CHAIR.back, cz0, cz1]);
  // the shelf and its jars
  block([SHELF.x[0], SHELF.x[1], SHELF.y - 0.06, SHELF.y, 0, SHELF.deep]);
  for (const [x, h] of JARS) block([x - 0.13, x + 0.13, SHELF.y, SHELF.y + h, 0.06, 0.3], [shaded("rose"), flat("rose"), flat("rose"), flat("rose"), flat("rose"), flat("rose")]);
  // the stairs: each step a block from the floor up, rising toward the back until the top one meets the ceiling's dark
  const [sx0, sx1] = STAIRS.x, rise = T / (STAIRS.steps + 1), tread = (STAIRS.front - STAIRS.back) / STAIRS.steps;
  // where they go: a dark opening in the ceiling over the top steps, the way up into the attic (world/attic.js)
  const hatch = quad([[cx + sx0, T - 0.01, Z(STAIRS.back)], [cx + sx1, T - 0.01, Z(STAIRS.back)], [cx + sx1, T - 0.01, Z(STAIRS.back + HATCH)], [cx + sx0, T - 0.01, Z(STAIRS.back + HATCH)]], flat(SHADE_INK, both));
  g.add(hatch);
  edges.push(...boxEdges(cx + sx0, cx + sx1, T - 0.02, T - 0.02, Z(STAIRS.back), Z(STAIRS.back + HATCH)));
  for (let i = 0; i < STAIRS.steps; i++) {
    const z1 = STAIRS.front - i * tread;
    block([sx0, sx1, 0, rise * (i + 1), z1 - tread, z1], [flat("lav-lt"), shade, top, shade, pale, pale]).userData.up = true;   // click them to go up
  }
  // the window in the back wall: the sky in its glass, a cross of bars, and a curtain drawn to its right
  const W = WINDOW, glass = new THREE.Mesh(new THREE.PlaneGeometry(W.wide, W.tall), flat("sky-mid", { polygonOffset: false }));
  glass.position.set(cx + W.x, W.y + W.tall / 2, north + 0.012);
  g.add(glass);
  const wx0 = cx + W.x - W.wide / 2, wx1 = cx + W.x + W.wide / 2, wy0 = W.y, wy1 = W.y + W.tall, wz = north + 0.03;
  const bars = [wx0, wy0, wz, wx1, wy0, wz, wx1, wy0, wz, wx1, wy1, wz, wx1, wy1, wz, wx0, wy1, wz, wx0, wy1, wz, wx0, wy0, wz,
    (wx0 + wx1) / 2, wy0, wz, (wx0 + wx1) / 2, wy1, wz, wx0, (wy0 + wy1) / 2, wz, wx1, (wy0 + wy1) / 2, wz];
  const curtain = new THREE.Shape([[0.55, W.tall + 0.15], [0.95, W.tall + 0.15], [0.9, W.tall * 0.6], [0.75, W.tall * 0.35], [0.62, 0.15], [0.45, -0.05], [0.42, W.tall * 0.4], [0.5, W.tall * 0.8]].map(([x, y]) => new THREE.Vector2(x, y)));
  const drape = new THREE.Mesh(new THREE.ShapeGeometry(curtain), flat("rose", { polygonOffset: false }));
  drape.position.set(cx + W.x, W.y, north + 0.04);
  g.add(drape);
  const cpts = curtain.getPoints();
  for (let i = 0; i < cpts.length; i++) { const a = cpts[i], b = cpts[(i + 1) % cpts.length]; edges.push(cx + W.x + a.x, W.y + a.y, north + 0.05, cx + W.x + b.x, W.y + b.y, north + 0.05); }
  // the rug: a flat rose wash with an ink border and a fringe at both short ends
  const rug = quad([[cx + RUG.x[0], 0.012, Z(RUG.z[1])], [cx + RUG.x[1], 0.012, Z(RUG.z[1])], [cx + RUG.x[1], 0.012, Z(RUG.z[0])], [cx + RUG.x[0], 0.012, Z(RUG.z[0])]], flat("rose", both));
  g.add(rug);
  const rx0 = cx + RUG.x[0], rx1 = cx + RUG.x[1], rz0 = Z(RUG.z[0]), rz1 = Z(RUG.z[1]), ry = 0.02;
  run(edges, rx0, ry, rz0, rx1, ry, rz0, 2); run(edges, rx0, ry, rz1, rx1, ry, rz1, 2);
  run(edges, rx0, ry, rz0, rx0, ry, rz1, 4); run(edges, rx1, ry, rz0, rx1, ry, rz1, 4);
  run(grain, rx0 + 0.25, ry, rz0 + 0.25, rx1 - 0.25, ry, rz0 + 0.25, 2); run(grain, rx0 + 0.25, ry, rz1 - 0.25, rx1 - 0.25, ry, rz1 - 0.25, 2);
  for (let i = 0; i <= RUG.fringe; i++) { const z = rz0 + (rz1 - rz0) * i / RUG.fringe; grain.push(rx0, ry, z, rx0 - 0.2, ry, z, rx1, ry, z, rx1 + 0.2, ry, z); }

  /* ---------- the lamp on the table, and the lights ---------- */
  const lampAt = new THREE.Vector3(cx + LAMP.x, TABLE.top + LAMP.foot + LAMP.tall / 2, Z(LAMP.z));
  block([LAMP.x - LAMP.wide * 0.9, LAMP.x + LAMP.wide * 0.9, TABLE.top, TABLE.top + LAMP.foot, LAMP.z - LAMP.wide * 0.9, LAMP.z + LAMP.wide * 0.9]);
  const lampGlass = new THREE.Mesh(new THREE.BoxGeometry(LAMP.wide, LAMP.tall, LAMP.wide), flat(LAMP_GLASS));
  lampGlass.position.copy(lampAt);
  g.add(lampGlass);
  edges.push(...boxEdges(lampAt.x - LAMP.wide / 2, lampAt.x + LAMP.wide / 2, lampAt.y - LAMP.tall / 2, lampAt.y + LAMP.tall / 2, lampAt.z - LAMP.wide / 2, lampAt.z + LAMP.wide / 2));
  // its warm round on the table and on the floor, and its glow on the back wall: half a round, not quite even
  const warm = (opacity) => new THREE.MeshBasicMaterial({ color: LAMP_LIGHT.color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  const round = (r, n = 28) => { const pts = []; for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, k = 1 + 0.04 * Math.sin(a * 3 + 1.1) + 0.03 * Math.sin(a * 5 + 4); pts.push(new THREE.Vector2(Math.cos(a) * r * k, Math.sin(a) * r * k)); } return new THREE.ShapeGeometry(new THREE.Shape(pts)); };
  const floorGlow = new THREE.Mesh(round(LAMP_LIGHT.reach), warm(0));
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.set(lampAt.x, 0.015, lampAt.z);
  floorGlow.renderOrder = -0.75;   // under every line
  const tableGlow = new THREE.Mesh(round(0.75), warm(0));
  tableGlow.rotation.x = -Math.PI / 2;
  tableGlow.position.set(lampAt.x + 0.25, TABLE.top + 0.004, lampAt.z);
  const wallGlow = new THREE.Mesh(round(LAMP_LIGHT.reach * 0.8), warm(0));
  wallGlow.position.set(lampAt.x, 0, north + 0.008);
  wallGlow.renderOrder = -0.75;
  g.add(floorGlow, tableGlow, wallGlow);
  // the day's light through the window, laid on the floor before the back wall
  const dayMat = flat("paper", { transparent: true, opacity: DAYLIGHT, depthWrite: false, side: THREE.DoubleSide });
  const day = quad([[wx0 + 0.1, 0.014, north + 0.4], [wx1 + 0.1, 0.014, north + 0.4], [wx1 + 0.9, 0.014, north + 2.6], [wx0 + 0.6, 0.014, north + 2.6]], dayMat);
  day.renderOrder = -0.76;
  g.add(day);
  // the light that falls in through the door: click it to go out
  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: DOOR_LIGHT, strength: WAY.strength });
  const way = exit.mesh;
  g.add(exit.group);
  g.add(nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors: [{ x: cx, wide: WAY.wide }], sides: [[[cx - hw, 0], [cx - hw, T], [cx + hw, T], [cx + hw, 0]]], apron: near - south }));   // where the wall the door is in stands

  g.add(lines(edges, inkLine("ink", 1.6, { over: 0.03, wob: 0.7 })), lines(grain, inkLine("ink", 0.9, { ...FINE, opacity: GRAIN })), lines(bars, inkLine(SHADE_INK, 1.5, { over: 0.04, wob: 0.6 })));

  // what can't be walked through: the stove, the table with its chair, the stairs
  const boxOf = ([x0, x1, z0, z1]) => ({ box: { minX: cx + x0, maxX: cx + x1, minZ: Z(z0), maxZ: Z(z1) } });
  const obstacles = [boxOf([STOVE[0], STOVE[1], STOVE[4], STOVE[5]]), boxOf([tx0, CHAIR.x[1], Math.min(tz0, cz0), Math.max(tz1, cz1)]), boxOf([sx0, sx1, STAIRS.back, STAIRS.front])];

  let lit = 0;   // how much the lamp burns: it is lit at night
  const shine = () => {
    floorGlow.material.opacity = LAMP_LIGHT.floor * lit;
    tableGlow.material.opacity = LAMP_LIGHT.floor * lit;
    wallGlow.material.opacity = LAMP_LIGHT.wall * lit;
    floorGlow.visible = tableGlow.visible = wallGlow.visible = lit > 0.01;
    dayMat.opacity = DAYLIGHT * (1 - lit);
    day.visible = lit < 0.99;
  };
  shine();

  return {
    group: g,
    meshes: [way, ...g.children.filter(m => m.userData.up)],   // what can be clicked inside: the way out, and the stairs up
    // the stairs: where the wanderer stands at their foot, where they end under the ceiling, and how high it stands at a spot on them
    stairs: {
      foot: new THREE.Vector3(cx + (sx0 + sx1) / 2, 0, Z(STAIRS.front) + 0.75),
      top: new THREE.Vector3(cx + (sx0 + sx1) / 2, 0, Z(STAIRS.back)),
      rise: (at) => T * THREE.MathUtils.clamp((Z(STAIRS.front) - at.z) / (STAIRS.front - STAIRS.back), 0, 1),
    },
    obstacles,
    // the ground the walker may stand on, where it comes in, and where it steps in from and out to
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 1.8),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    // where a thing lies on the floor: x across from the room's middle, z forward from the back wall
    floor: (x, z) => new THREE.Vector3(cx + x, 0, Z(z)),
    // the lamp on the table, for whoever walks up to it at night
    lamps: [{ at: lampAt, reach: LAMP_LIGHT.lights, color: new THREE.Color(LAMP_LIGHT.color), power: () => lit }],
    night: (k) => { lit = smooth((k - 0.3) / 0.4); shine(); },
    frame: (t) => { if (g.visible) exit.frame(t); },
  };
};
