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

   At the north end a broad stair is cut down into the floor and goes
   on under the bench, into the dark. Two giant lamp posts stand on
   either side of it, taller than the benches, never finished and
   still one with the rock: one has its pointed cap, the other is a
   block with the marks of the wedges on it. Down that stair lies the
   Lamp Well (world/lampdoor.js): click the stair, or walk onto it.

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
// the stair cut down into the floor at the north end, under the bench: its width and its length, how many steps are drawn, how
// deep the wanderer has sunk at its far end, the height of the opening it goes into, and how far the walker keeps from its head
const STAIR = { wide: 7, long: 9, steps: 9, deep: 2.4, tall: 3.6, keep: 0.7 };
const STAIR_DARK = 0.92;        // how dark the last step is (the first is the floor's own colour; each one between is a little darker)
// the two lamp posts beside it: how far from the middle each stands, the width and height of its shaft, the width and height of
// its head (where the lamp would have hung), the height of the pointed cap (only the west one has it), and the wedge marks on
// the east one's head: how many, and how big
const POSTS = { aside: 5.7, wide: 1.7, tall: 9.5, head: [2.5, 2.6], cap: 1.6, wedges: 5, wedge: 0.16 };
// its own colours, by day and by night: cut stone, paler than the rock of the mountain's south face
const FLOOR = "light-dark(#efe3cf, #5f5a84)";
const TOP = "light-dark(#f6ecdb, #6f6a96)";
const FACE = "light-dark(#e4d2b4, #57527c)";
const PIT = "light-dark(#cbb48c, #3a365a)";
const PIT_WALL = { deep: 0.7 };   // how much of a pit's far wall is seen from the south, as a band along its north edge
const WOOD = "light-dark(#b08b63, #5c4b55)";
const GROOVE = "light-dark(#bba67f, #47436a)";
const FACE_VEIL = 0.22;          // how strong the veil over what lies on your side of the mountain's face is (nearWall in kit.js): lighter than indoors, it is open air
const WAY_DARK = "light-dark(#46527c, #262b4c)";   // the dark of the opening, falling out onto the floor: the way back
const WAY = { wide: 3.4, spread: 1.2, long: 3.4, strength: 0.55 };   // that dark patch (exitLight in kit.js): its width, how much wider it gets, how far it reaches out, how strong it is

export const makeFarSide = (kit) => {
  const { scene, flat, shaded, cast, inkLine, lines, boxEdges, hash, exitLight, nearWall, editable, editing, hall } = kit;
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
    geo.computeVertexNormals();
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
  const faces = [shade, lit, top, top, lit, shade];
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
  const pit = flat(PIT, { ...both, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  // The recessed face is painted flat on the floor, so its upward normal cannot tell the pen it lies in shade.
  const wall = kit.pen.hatch(flat(FACE, { ...both, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }), { tone: kit.SHADOW_PEN.tone });
  for (const [x, d, w, l] of PITS) {
    const [px, pz] = at(x, d), x0 = px - w / 2, x1 = px + w / 2, z0 = pz + l / 2, z1 = pz - l / 2;
    quad([[x0, 0.025, z0], [x1, 0.025, z0], [x1, 0.025, z1], [x0, 0.025, z1]], pit, -0.78);
    quad([[x0, 0.03, z1 + PIT_WALL.deep], [x1, 0.03, z1 + PIT_WALL.deep], [x1, 0.03, z1], [x0, 0.03, z1]], wall, -0.77);   // its far wall, going down
    edges.push(x0, 0.03, z1 + PIT_WALL.deep, x1, 0.03, z1 + PIT_WALL.deep);
    edges.push(x0, 0.03, z0, x1, 0.03, z0, x1, 0.03, z0, x1, 0.03, z1, x1, 0.03, z1, x0, 0.03, z1, x0, 0.03, z1, x0, 0.03, z0);
    // the shadow under its south lip, where it drops away from you
    for (let k = 0; k < 7; k++) { const u = (k + 0.5) / 7; fine.push(x0 + w * u, 0.03, z0 - PIT_LIP, x0 + w * u + 0.15, 0.03, z0 - 0.04); }
  }
  // Only the three stones out on the floor have room for a moving shadow. The posts straddle the stair.
  const stone = (x0, x1, y0, y1, z0, z1) => {
    block(x0, x1, y0, y1, z0, z1, faces);
    g.add(cast([y0, y1].flatMap(y => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]])));
  };
  const obstacles = [];
  for (const [x, d, w, h, t] of HELD) {
    const [px, pz] = at(x, d);
    stone(px - w / 2, px + w / 2, 0, h, pz - t / 2, pz + t / 2);
    // the groove cut round its foot, all the way down, but not under it
    edges.push(...boxEdges(px - w / 2 - CUT, px + w / 2 + CUT, 0.03, 0.03, pz - t / 2 - CUT, pz + t / 2 + CUT));
    obstacles.push({ box: { minX: px - w / 2 - CUT, maxX: px + w / 2 + CUT, minZ: pz - t / 2 - CUT, maxZ: pz + t / 2 + CUT } });
  }
  const L = LYING, [lx, lz] = at(L.x, L.d), y0 = L.lift, wood = flat(WOOD);
  stone(lx - L.wide / 2, lx + L.wide / 2, y0, y0 + L.thick, lz - L.long / 2, lz + L.long / 2);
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

  /* ---------- the stair into the ground, and the two lamp posts that were never finished ---------- */
  // the stair is drawn flat on the floor, as the pits are: each step a band, darker than the one before, down to the dark of
  // the opening under the bench. Whoever walks down it sinks into the floor as it goes (scene.js, "the Lamp Well")
  const S = STAIR, sw = S.wide / 2, head = north + S.long, run = S.long / S.steps, dark = (k) => flat(WAY_DARK, { ...both, transparent: true, opacity: k, depthWrite: false, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  for (let i = 0; i < S.steps; i++) {
    const z0 = head - i * run, z1 = z0 - run;
    quad([[cx - sw, 0.026, z0], [cx + sw, 0.026, z0], [cx + sw, 0.026, z1], [cx - sw, 0.026, z1]], dark(STAIR_DARK * (i + 1) / S.steps), -0.78);
    edges.push(cx - sw, 0.03, z0, cx + sw, 0.03, z0);
  }
  edges.push(cx - sw, 0.03, head, cx - sw, 0.03, north, cx + sw, 0.03, head, cx + sw, 0.03, north);
  // the opening it goes into, in the face of the north bench
  const mouth = quad([[cx - sw, 0, north + f], [cx + sw, 0, north + f], [cx + sw, S.tall, north + f], [cx - sw, S.tall, north + f]], flat(WAY_DARK, { polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  edges.push(cx - sw, 0, north + f * 2, cx - sw, S.tall, north + f * 2, cx - sw, S.tall, north + f * 2, cx + sw, S.tall, north + f * 2, cx + sw, S.tall, north + f * 2, cx + sw, 0, north + f * 2);
  // what a click on the stair hits: its steps and its opening lead down to the foot of the stair
  const steps = quad([[cx - sw, 0.02, head], [cx + sw, 0.02, head], [cx + sw, 0.02, north], [cx - sw, 0.02, north]], flat(FLOOR, both), -0.79);
  steps.userData.to = mouth.userData.to = "foot";
  // the posts: a shaft against the bench, a wider head, and on the west one the pointed cap; the east one's head is still a block
  const P = POSTS, pw = P.wide / 2, hw2 = P.head[0] / 2, headTop = P.tall + P.head[1];
  for (const s of [-1, 1]) {
    const px = cx + s * P.aside, pz = north + pw;
    block(px - pw, px + pw, 0, P.tall, pz - pw, pz + pw, faces);
    block(px - hw2, px + hw2, P.tall, headTop, pz - hw2, pz + hw2, faces);
    obstacles.push({ box: { minX: px - pw, maxX: px + pw, minZ: pz - pw, maxZ: pz + pw } });
    if (s < 0) {
      // the cap: four faces up to a point, the east one in the shade
      const tip = [px, headTop + P.cap, pz], c = [[px - hw2, headTop, pz + hw2], [px + hw2, headTop, pz + hw2], [px + hw2, headTop, pz - hw2], [px - hw2, headTop, pz - hw2]];
      for (let i = 0; i < 4; i++) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute([...c[i], ...c[(i + 1) % 4], ...tip], 3));
        geo.computeVertexNormals();
        g.add(new THREE.Mesh(geo, i === 1 ? shade : lit));
        edges.push(...c[i], ...tip);
      }
    } else {
      // the marks of the wedges along the top edge of the block that was going to be its cap
      for (let i = 0; i < P.wedges; i++) { const x = px - hw2 + (i + 0.5) * P.head[0] / P.wedges, y = headTop - 0.35, w = P.wedge; edges.push(x - w, y, pz + hw2 + f, x + w, y, pz + hw2 + f, x - w, y, pz + hw2 + f, x, y - w * 2, pz + hw2 + f, x + w, y, pz + hw2 + f, x, y - w * 2, pz + hw2 + f); }
    }
    marks(px - pw, pz + pw, px + pw, pz + pw, P.tall, 40 + s, [0, f]);
  }
  // nobody walks across the drawn steps: the way onto them is from their head, and down
  obstacles.push({ box: { minX: cx - sw, maxX: cx + sw, minZ: north - 1, maxZ: head - S.keep } });

  g.add(lines(edges, inkLine("ink", 1.4, { over: 0.03, wob: 0.6 })));
  g.add(lines(fine, inkLine("ink", 1, { over: 0.02, wob: 0.8, breaks: 0.3, opacity: 0.3 })));
  g.add(lines(grooves, inkLine(GROOVE, 2.4, { over: 0.02, wob: 0.5 })));

  // the way back: the dark of the opening falling out onto the floor. Click it, or walk into it, to go back into the hall
  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY_DARK, strength: WAY.strength });
  g.add(exit.group);
  // where the mountain's face stands, with the opening in it: across the floor and up the benches on either side
  const benchRun = (s) => { const run = [[cx + s * hw, 0]]; for (let i = 0; i < B.count; i++) run.push([cx + s * (hw + B.wide * i), B.tall * (i + 1)], [cx + s * (hw + B.wide * (i + 1)), B.tall * (i + 1)]); return run; };
  g.add(nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors: [{ x: cx, wide: WAY.wide }], sides: [benchRun(-1), benchRun(1)], apron: near - south, strength: FACE_VEIL }));

  return {
    group: g,
    meshes: [exit.mesh, steps, mouth],   // what can be clicked here: the way back, and the stair into the ground
    obstacles,
    open: true,            // under the open sky: the plain's ground, sky and air are drawn here too, and day and night go on (scene.js)
    // the ground the walker may stand on, where it comes in, and where it steps in from and out to
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    // the stair into the ground: its head (where the wanderer steps onto it), its far end under the bench, half the width of
    // its head, and how high the wanderer stands at a spot on it (below the floor: it sinks as it goes down)
    stair: { head: new THREE.Vector3(cx, 0, head), end: new THREE.Vector3(cx, 0, north + 0.4), half: sw - 0.6, rise: (at) => -S.deep * THREE.MathUtils.clamp((head - at.z) / S.long, 0, 1) },
    frame: (t) => { if (g.visible) exit.frame(t); },
  };
};
