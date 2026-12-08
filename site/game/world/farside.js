/* ------------------------------------------------------------------
   FAR SIDE — what lies beyond the hall at the end of the dark passage:
   the far side of the mountain, and in it the quarry the avenue's
   stones were cut from.

   Through the tall opening in the hall's far wall the wanderer comes
   out under the open sky, onto the floor of a quarry cut down into
   the rock. Its sides go up in three broad benches, west, north and
   east, their faces scored by the tools that cut them. In its floor
   are the square pits where stones were lifted out, two tall stones
   that were never freed (cut all round but still one with the floor),
   and one that was: it lies on its rollers, ready to go. From it two
   worn grooves run south to the opening it came from: the stones of
   the avenue went through the mountain, by the passage.

   Over the benches lies the land beyond, with its far ranges (the
   plain's own ground and sky, ground.js and sky.js, are drawn here
   too; the mountain is behind you). Day and night go on as outside.

   It is a place like the rooms (scene.js, "the rooms"): the open side
   toward you is the way back, into the dark of the opening. It lies
   north of the hall and follows the passage.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const AWAY = 70;                // how far north of the hall's far wall the quarry begins (the rock between is not drawn)
const QUARRY = { half: 24, deep: 70, apron: 30 };   // its floor: half its width, how far it reaches north, and how far the floor runs on toward you past the way back
const BENCH = { wide: 5, tall: 5, count: 3, north: 1 };   // the benches its sides go up in: how wide each one's top is, how high each one rises, how many there are at the sides, and how many at the north end (fewer: the land beyond shows over them)
const KEEP = { side: 1.2, back: 1.2, front: 0.6 };  // how far the walker keeps from the benches at the sides and at the back, and from the way back
// the pits where stones were lifted out: [across from the middle, how far north of the way back, width, length]
const PITS = [[-12, 18, 5, 3], [-4.5, 33, 3.4, 6], [10, 27, 6, 3.4], [14, 50, 4, 4.2], [-14, 55, 5.2, 3.2], [3, 44, 3.2, 3.2]];
const PIT_LIP = 0.22;           // how wide the shadow along a pit's south lip is
// tall stones cut all round but never freed from the floor: [across, how far north, width, height, thickness]
const HELD = [[-8, 47, 1.8, 5.2, 1.1], [6.5, 60, 1.6, 4.8, 1]];
const CUT = 0.18;               // how wide the groove round their foot is
// the one that was freed: it lies on its rollers, ready to go
const LYING = { x: 3.5, d: 15, long: 5.4, wide: 1.6, thick: 1, lift: 0.36, rollers: [-1.9, 0, 1.9], roller: 0.18 };
const GROOVES = { apart: 1.7, wob: 0.25 };   // the two grooves the stones wore on their way to the opening: how far apart, how much they wander
const MARKS = { rows: 5, per: 26, long: 0.32 };   // the tools' marks on each bench face: how many rows, how many in a row, how long each stroke is
const WEDGES = { count: 9, size: 0.22, gap: 1.1 };   // a row of wedge holes along the edge of the first west bench, where a block was going to be split off
// its own colours, by day and by night: cut stone, paler than the rock of the mountain's south face
const FLOOR = "light-dark(#efe3cf, #5f5a84)";
const TOP = "light-dark(#f6ecdb, #6f6a96)";
const FACE = "light-dark(#e4d2b4, #57527c)";
const PIT = "light-dark(#cbb48c, #3a365a)";
const PIT_WALL = { deep: 0.7 };   // how much of a pit's far wall is seen from the south, as a band along its north edge
const WOOD = "light-dark(#b08b63, #5c4b55)";
const GROOVE = "light-dark(#bba67f, #47436a)";
const WAY_DARK = "light-dark(#46527c, #262b4c)";   // the dark of the opening, falling out onto the floor: the way back
const WAY = { wide: 3.4, spread: 1.2, long: 3.4, strength: 0.55 };   // that dark patch (exitLight in kit.js): its width, how much wider it gets, how far it reaches out, how strong it is

export const makeFarSide = (kit) => {
  const { scene, flat, shaded, inkLine, lines, boxEdges, hash, exitLight, editable, editing, hall } = kit;
  const g = new THREE.Group();
  scene.add(g);
  const cx = hall.x, south = hall.z - AWAY, north = south - QUARRY.deep, hw = QUARRY.half;
  const B = BENCH, outer = hw + B.wide * B.count;
  editable({ id: "far-side", label: "The quarry on the far side of the mountain (it follows the passage)", x: cx, z: (south + north) / 2, rot: 0, size: [outer * 2, B.tall * B.count, QUARRY.deep], can: "" });   // lists it in the local map editor
  const at = (x, d) => [cx + x, south - d];   // a place in the quarry: across from its middle, and how far north of the way back
  const edges = [], fine = [], f = 0.02;

  /* ---------- the floor ---------- */
  const near = south + (editing ? 0 : QUARRY.apron);
  const quad = (pts, mat, order) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.Mesh(geo, mat);
    if (order !== undefined) m.renderOrder = order;
    g.add(m);
    return m;
  };
  const both = { side: THREE.DoubleSide };
  quad([[cx - outer, 0.01, near], [cx + outer, 0.01, near], [cx + outer, 0.01, north - B.wide * B.north], [cx - outer, 0.01, north - B.wide * B.north]], flat(FLOOR, both), -0.8);
  // the faint lines of the blocks cut out of it, a grid that the pits fall into
  for (let x = -hw + 6; x < hw; x += 6) fine.push(cx + x, 0.02, south, cx + x + (hash(x, 1, 3) - 0.5) * 0.3, 0.02, north);
  for (let d = 8; d < QUARRY.deep; d += 8) fine.push(cx - hw, 0.02, south - d, cx + hw, 0.02, south - d - (hash(d, 2, 3) - 0.5) * 0.3);

  /* ---------- the benches, west, north and east ---------- */
  // a box with its own material for each face: [east, west, top, under, south, north]
  const block = (x0, x1, y0, y1, z0, z1, mats) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mats);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    g.add(m);
    edges.push(...boxEdges(x0, x1, y0, y1, z0, z1));
    return m;
  };
  const top = flat(TOP), lit = flat(FACE), shade = shaded(FACE);
  // the tools' marks: short slanting strokes in rows across a face (from a to b along the ground, up to its height)
  const marks = (ax, az, bx, bz, h, seed, out) => {
    const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, s = MARKS.long;
    for (let r = 0; r < MARKS.rows; r++) for (let i = 0; i < MARKS.per; i++) {
      if (hash(seed, r, i) < 0.35) continue;   // not every stroke is there
      const u = (i + hash(seed, i, r + 7) * 0.6) / MARKS.per, y = h * (r + 0.4 + hash(r, seed, i) * 0.3) / MARKS.rows;
      const x = ax + (bx - ax) * u + out[0], z = az + (bz - az) * u + out[1];
      fine.push(x, y, z, x + ux * s * 0.35, y - s, z + uz * s * 0.35);
    }
  };
  for (let i = 0; i < B.count; i++) {
    const y = B.tall * (i + 1), w0 = hw + B.wide * i, w1 = w0 + B.wide, back = north - B.wide * i;
    // west: its face looks east, away from the sun; east: its face looks west, into it; north: its face looks south, toward you
    const end = north - B.wide * B.north;   // the sides end where the north end does
    block(cx - w1, cx - w0, 0, y, end, near, [shade, shade, top, top, lit, lit]);
    block(cx + w0, cx + w1, 0, y, end, near, [lit, lit, top, top, lit, lit]);
    if (i < B.north) block(cx - w0, cx + w0, 0, y, back - B.wide, back, [lit, lit, top, top, lit, lit]);
    marks(cx - w0, south, cx - w0, back, y, 10 + i, [f, 0]);
    marks(cx + w0, back, cx + w0, south, y, 20 + i, [-f, 0]);
    if (i < B.north) marks(cx - w0, back, cx + w0, back, y, 30 + i, [0, f]);
  }
  // wedge holes along the top edge of the first west bench, where a block was going to be split off
  for (let i = 0; i < WEDGES.count; i++) {
    const s = WEDGES.size, x = cx - hw - 1.2, z = south - 12 - i * WEDGES.gap, y = B.tall + f;
    edges.push(x - s, y, z - s, x + s, y, z - s, x + s, y, z - s, x + s, y, z + s, x + s, y, z + s, x - s, y, z + s, x - s, y, z + s, x - s, y, z - s);
  }

  /* ---------- the pits, the stones that were never freed, and the one that was ---------- */
  const pit = flat(PIT, { ...both, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), wall = shaded(FACE, { ...both, polygonOffsetFactor: -2, polygonOffsetUnits: -3 });
  for (const [x, d, w, l] of PITS) {
    const [px, pz] = at(x, d), x0 = px - w / 2, x1 = px + w / 2, z0 = pz + l / 2, z1 = pz - l / 2;
    quad([[x0, 0.025, z0], [x1, 0.025, z0], [x1, 0.025, z1], [x0, 0.025, z1]], pit, -0.78);
    quad([[x0, 0.03, z1 + PIT_WALL.deep], [x1, 0.03, z1 + PIT_WALL.deep], [x1, 0.03, z1], [x0, 0.03, z1]], wall, -0.77);   // its far wall, going down
    edges.push(x0, 0.03, z1 + PIT_WALL.deep, x1, 0.03, z1 + PIT_WALL.deep);
    edges.push(x0, 0.03, z0, x1, 0.03, z0, x1, 0.03, z0, x1, 0.03, z1, x1, 0.03, z1, x0, 0.03, z1, x0, 0.03, z1, x0, 0.03, z0);
    // the shadow under its south lip, where it drops away from you
    for (let k = 0; k < 7; k++) { const u = (k + 0.5) / 7; fine.push(x0 + w * u, 0.03, z1 + PIT_LIP, x0 + w * u + 0.15, 0.03, z1 + 0.04); }
  }
  const obstacles = [];
  for (const [x, d, w, h, t] of HELD) {
    const [px, pz] = at(x, d);
    block(px - w / 2, px + w / 2, 0, h, pz - t / 2, pz + t / 2, [lit, shade, top, top, lit, lit]);
    // the groove cut round its foot, all the way down, but not under it
    edges.push(...boxEdges(px - w / 2 - CUT, px + w / 2 + CUT, 0.03, 0.03, pz - t / 2 - CUT, pz + t / 2 + CUT));
    obstacles.push({ box: { minX: px - w / 2 - CUT, maxX: px + w / 2 + CUT, minZ: pz - t / 2 - CUT, maxZ: pz + t / 2 + CUT } });
  }
  const L = LYING, [lx, lz] = at(L.x, L.d), y0 = L.lift, wood = flat(WOOD);
  block(lx - L.wide / 2, lx + L.wide / 2, y0, y0 + L.thick, lz - L.long / 2, lz + L.long / 2, [lit, shade, top, top, lit, lit]);
  for (const r of L.rollers) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(L.roller, L.roller, L.wide + 0.8, 10), wood);
    log.rotation.z = Math.PI / 2;
    log.position.set(lx, L.roller, lz + r);
    g.add(log);
    edges.push(lx - L.wide / 2 - 0.4, L.roller * 2, lz + r, lx + L.wide / 2 + 0.4, L.roller * 2, lz + r, lx - L.wide / 2 - 0.4, 0.02, lz + r, lx + L.wide / 2 + 0.4, 0.02, lz + r);
  }
  obstacles.push({ box: { minX: lx - L.wide / 2 - 0.4, maxX: lx + L.wide / 2 + 0.4, minZ: lz - L.long / 2, maxZ: lz + L.long / 2 } });
  // the two grooves the stones wore on their way south, from where it lies to the opening
  const grooves = [];
  for (const s of [-1, 1]) {
    let px = lx + s * GROOVES.apart / 2, pz = lz + L.long / 2;
    const steps = 14;
    for (let k = 1; k <= steps; k++) {
      const u = k / steps, x = lx + (cx - lx) * u + s * GROOVES.apart / 2 + (hash(k, s, 5) - 0.5) * GROOVES.wob * (1 - u), z = lz + L.long / 2 + (south - lz - L.long / 2) * u;
      grooves.push(px, 0.03, pz, x, 0.03, z);
      px = x; pz = z;
    }
  }

  g.add(lines(edges, inkLine("ink", 1.4, { over: 0.03, wob: 0.6 })));
  g.add(lines(fine, inkLine("ink", 1, { over: 0.02, wob: 0.8, breaks: 0.3, opacity: 0.3 })));
  g.add(lines(grooves, inkLine(GROOVE, 2.4, { over: 0.02, wob: 0.5 })));

  // the way back: the dark of the opening falling out onto the floor. Click it, or walk into it, to go back into the hall
  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY_DARK, strength: WAY.strength });
  g.add(exit.group);

  return {
    group: g,
    meshes: [exit.mesh],   // what can be clicked here
    obstacles,
    open: true,            // under the open sky: the plain's ground, sky and air are drawn here too, and day and night go on (scene.js)
    // the ground the walker may stand on, where it comes in, and where it steps in from and out to
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    frame: (t) => { if (g.visible) exit.frame(t); },
  };
};
