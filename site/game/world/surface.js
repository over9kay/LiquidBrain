/* Above the sea. Three bells on the roof of a drowned building, a sleeping
   harbour in the air. The marks on the cloth are the marks on the bells.
   Turning back through the silver pool never depends on solving the song. */
import * as THREE from "three";
import { makeGangway } from "./gangway.js";
import { makeSkyWhale } from "./skywhale.js";

/* tweak freely */
const PLACE = { x: -420, z: -2170 };   // the landing's own little piece of sky, away from the interiors
const PIER = { x: 9.5, north: -8.5, south: 8.5, edge: 0.6, entry: 5.2, depth: 0.68 }; // half width, ends, margin, arrival, water below
const SEA = { radius: 2200, lines: 260, reach: 170, pace: 0.26, sway: 0.74 };   // sea, reflections, drift
const PORT = { x: -2.3, y: 13.95, z: -44, drift: 2.4, pace: 0.18 };   // a whale a little way out to sea
const DOCK = { x: 1.5, y: 13.72, z: -33.4 };   // the town draws up to the high end of the steps
const BELLS = [[-5.45, -3.6], [0, -6.5], [5.45, -3.6]];   // the three yokes from west to east
const NOTE = { height: 2.78, r: 0.78, wide: 2.75, step: 1.65, beat: 0.76, swing: 0.28 }; // bell, touch area, stand, seconds and angle
export const MELODY = [1, 2, 0];   // painted on the cloth from hoist to tip
const POOL = { x: 0, z: 7.24, r: 1.38 };   // through the roof and down to the sea bed
const BOAT = { x: -10.35, z: -0.22, step: -8.1 };   // the skiff that comes when the town wakes
const MOORING = { in: 2, at: 5.2, shift: 0.31, wide: 0.85 };   // draw back on narrow screens by the western landing
const SUN = "light-dark(#ffcf76, #ffd787)";   // a struck bell
const WATER = "light-dark(#71b6b9, #254567)";   // deep water
const SHALLOW = "light-dark(#91cdca, #36577f)";   // the shallows around the old tower
const TAU = Math.PI * 2;

export const makeSurface = (kit) => {
  const { scene, put, flat, lines, inkLine, boxEdges, circleSegs, hash, reduceMotion, editing } = kit;
  const g = new THREE.Group(), P = PIER, B = NOTE, A = BOAT;
  g.position.set(PLACE.x, 0, PLACE.z);
  scene.add(g);
  const materials = new Map(), edge = inkLine("ink", 1.7, { over: 0, wob: 0.32 }), fine = inkLine("ink", 1.18, { over: 0.01, wob: 0.35, opacity: 0.7 });
  const pale = inkLine("sea-wash", 1.75, { over: 0, wob: 0.3 });
  const coat = (name) => {
    if (!materials.has(name)) materials.set(name, flat(name, { side: THREE.DoubleSide }));
    return materials.get(name);
  };
  const make = (parent, geometry, material, x, y, z) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const block = (parent, x, y, z, w, h, d, sun, dark = "lav") => {
    const a = coat(sun), b = coat(dark);
    const m = make(parent, new THREE.BoxGeometry(w, h, d), [b, a, a, b, a, b], x, y, z);
    m.add(lines(boxEdges(-w / 2, w / 2, -h / 2, h / 2, -d / 2, d / 2), edge));
    return m;
  };
  const sheet = (parent, points, color, z, outline = true) => {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const m = make(parent, new THREE.ShapeGeometry(shape), coat(color), 0, 0, z);
    if (!outline) return m;
    const segs = [];
    for (let i = 0; i < points.length; i++) segs.push(...points[i], 0.014, ...points[(i + 1) % points.length], 0.014);
    m.add(lines(segs, edge));
    return m;
  };
  const pool = (parent, x, y, z, rx, rz, color) => {
    const m = make(parent, new THREE.CircleGeometry(1, 48), coat(color), x, y, z);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(rx, rz, 1);
    return m;
  };
  const lip = (parent, x, y, z, rx, rz, pen) => {
    const rim = lines(circleSegs(rx, rz, 48), pen);
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(x, y, z);
    parent.add(rim);
  };
  const meshes = [];
  const touch = (parent, name, x, y, z, w, h, d) => {
    const m = make(parent, new THREE.BoxGeometry(w, h, d), coat("ink"), x, y, z);
    m.visible = false;
    m.userData.sounder = name;
    meshes.push(m);
    return m;
  };

  /* Far out, only the upper ends of the old avenue show. Rings of foam mark each foot. */
  const water = make(g, new THREE.PlaneGeometry(SEA.radius * 2, SEA.radius * 2), coat(WATER), 0, -P.depth, 0);
  water.rotation.x = -Math.PI / 2;
  pool(g, 0, -P.depth + 0.025, 0, 23, 18, SHALLOW);
  const glints = [];
  for (let i = 0; i < SEA.lines; i++) {
    const z = 18 - SEA.reach * Math.pow(hash(i, 2, 61), 2), x = (2 * hash(i, 3, 61) - 1) * (36 + Math.abs(z));
    const d = 0.6 + hash(i, 4, 61) * (3 + Math.abs(z) * 0.1);
    glints.push(x, 0, z, x + d * 0.64, 0, z - 0.14, x + d * 0.64, 0, z - 0.14, x + d, 0, z);
  }
  const gleam = lines(glints, pale);
  gleam.position.y = -P.depth + 0.076;
  g.add(gleam);
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const x = side * (18 + hash(i, side, 22) * 21), z = -14 - i * 14, h = 2 + hash(i, side, 13) * 7;
    const ruin = new THREE.Group();
    ruin.position.set(x, -P.depth, z);
    ruin.rotation.z = side * (i % 3) * 0.075;
    g.add(ruin);
    block(ruin, 0, h / 2 - 1, 0, 3, h + 2, 2.2, i % 2 ? "lav-lt" : "ochre");
    block(ruin, 0, h - 0.48, 0, 3.26, 0.44, 2.43, "peach");
    if (i % 2) {
      const o = lines(circleSegs(0.7, 0.7, 24), edge);
      o.position.set(0, h - 1.8, 1.12);
      ruin.add(o);
    }
    for (const r of [2.4, 3.2]) lip(g, x, -P.depth + 0.085, z, r, r * 0.87, pale);
  }

  /* An old flat roof. The paving is kept low so the wanderer's own shadow lies on it. */
  block(g, 0, -0.57, 0, P.x * 2, 1.12, P.south - P.north, "ochre");
  const joints = [];
  for (let i = 0; i < 8; i++) {
    const z = P.north + (P.south - P.north) * i / 8;
    joints.push(-P.x, 0.005, z, P.x, 0.005, z);
    for (let x = -P.x + (i % 2 ? 2 : 4); x < P.x; x += 4) joints.push(x, 0.005, z, x, 0.005, z + (P.south - P.north) / 8);
  }
  g.add(lines(joints, inkLine("ochre-dk", 1.3, { over: 0, wob: 0.55, breaks: 0.15 })));
  for (const side of [-1, 1]) {
    block(g, side * (P.x - 0.36), 0.04, 0, 0.68, 0.12, 17, "lav-lt");
    for (const z of [-8, -0.8, 6.7]) {
      block(g, side * 9, 0.62, z, 0.76, 1.26, 0.76, "lav-lt");
      block(g, side * 9, 1.26, z, 0.94, 0.19, 0.94, "peach");
    }
  }

  /* Circle, diamond and sail. Each note has a distinct silhouette, pitch and height. */
  const sign = (parent, i, x, y, z, r) => {
    const shape = i === 0 ? circleSegs(r, r, 20) : circleSegs(r, r, i === 1 ? 4 : 3, Math.PI / 2);
    const symbol = lines(shape, inkLine("ink", 2, { over: 0, wob: 0.12 }));
    symbol.position.set(x, y, z);
    parent.add(symbol);
  };
  const bells = BELLS.map(([x, z], i) => {
    const b = new THREE.Group(), y = B.height + i * 0.34;
    b.position.set(x, 0, z);
    g.add(b);
    for (const s of [-1, 1]) {
      block(b, s * 1.2, (y + 0.6) / 2, 0, 0.27, y + 0.6, 0.31, "lav-lt");
      block(b, s * 1.2, 0.26, 0, 0.47, 0.52, 0.52, "lav");
    }
    block(b, 0, y + 0.67, 0, 3.04, 0.32, 0.56, "lav-lt");
    sheet(b, [[-1.6, y + 0.83], [0, y + 1.52], [1.6, y + 0.83]], "rose", 0.29);
    const bell = new THREE.Group();
    bell.position.y = y + 0.51;
    b.add(bell);
    const path = [[0, 0], [0.24, 0], [0.26, -0.18], [0.65, -0.48], [0.78, -0.83], [0.85, -1.46], [1.12, -1.84], [1.12, -1.98]];
    const metal = make(bell, new THREE.LatheGeometry(path.map(([r, v]) => new THREE.Vector2(r * B.r, v)), 24), coat("peach"), 0, 0, 0);
    const contour = [];
    for (const side of [-1, 1]) for (let j = 1; j < path.length; j++) for (const k of [j - 1, j]) contour.push(side * path[k][0] * B.r, path[k][1], 0.04);
    bell.add(lines(contour, edge));
    for (const [r, v] of [path[3], path[6], path[7]]) lip(bell, 0, v, 0, r * B.r + 0.01, r * B.r + 0.01, edge);
    make(bell, new THREE.SphereGeometry(0.23, 12, 8), coat("ochre-dk"), 0, -2.04, 0);
    sign(bell, i, 0, -1.12, 0.68, 0.31);
    touch(b, i, 0, y - 0.57, 0, B.wide, y + 0.3, 0.92);
    // Each arch casts a long, narrow opening cut out of its own shadow.
    const hatch = [];
    for (const foot of [-1.2, 1.2]) {
      const strip = sheet(b, [[foot - 0.19, 0], [foot + 0.19, 0], [foot + 1.73, 1], [foot + 1.35, 1]], "ochre-dk", 0, false);
      strip.rotation.x = -Math.PI / 2;
      strip.position.y = 0.013;
      for (let j = 0; j < 5; j++) hatch.push(foot + j * 0.3 - 0.1, 0.022, -j * 0.2, foot + j * 0.3 + 0.24, 0.022, -j * 0.2 - 0.09);
    }
    b.add(lines(hatch, fine));
    pool(b, 1.35, 0.018, -0.86, 0.74, 0.27, "ochre-dk");
    return { bell, metal };
  });

  // Cloth stretched between two posts. The free tip shows which way to read.
  const cloth = new THREE.Group();
  cloth.position.set(-2.66, 0, -4.53);
  cloth.scale.set(0.82, 1, 1);
  g.add(cloth);
  for (const x of [-2.24, 2.12]) block(cloth, x, 0.78, 0, 0.12, 1.56, 0.14, "ochre-dk");
  sheet(cloth, [[-2.25, 1.5], [-0.38, 1.44], [2.19, 1.5], [1.75, 0.86], [2.19, 0.21], [-0.38, 0.26], [-2.25, 0.2]], "lav-lt", 0.11);
  cloth.add(lines([-2.14, 1.34, 0.13, -2.14, 0.36, 0.13, -2.02, 1.34, 0.13, -2.02, 0.36, 0.13], fine));
  const beads = MELODY.map((note, i) => {
    const x = -1.39 + i * 1.31;
    const bead = make(cloth, new THREE.CircleGeometry(0.43, 24), coat("ochre"), x, 0.86, 0.14);
    sign(cloth, note, x, 0.86, 0.16, 0.26);
    return bead;
  });
  touch(cloth, "listen", 0, 0.86, 0, 4.65, 1.54, 0.46);

  const gangway = makeGangway(kit, g, touch);
  const whale = makeSkyWhale(kit);
  g.add(whale.group);
  const ear = touch(g, "listen", PORT.x, PORT.y, PORT.z, 29, 11, 4);

  // The return pool and a second route, a little ferry with the mountain door painted on its sail.
  pool(g, POOL.x, 0.04, POOL.z, POOL.r, 1.16, WATER);
  for (const r of [0.64, 0.91, 1.07]) lip(g, POOL.x, 0.052, POOL.z, POOL.r * r, 1.16 * r, pale);
  touch(g, "dive", POOL.x, 0.08, POOL.z, POOL.r * 2.6, 0.54, 2.5);
  const boat = new THREE.Group();
  boat.position.set(A.x, -P.depth, A.z);
  boat.rotation.y = -0.84;
  g.add(boat);
  boat.visible = editing || kit.progress.song === MELODY.length;
  sheet(boat, [[-1.6, 0.6], [1.92, 0.86], [1.17, 0], [-0.86, 0]], "rose", 0);
  block(boat, 0, 2.38, 0, 0.13, 4.75, 0.14, "ochre-dk");
  sheet(boat, [[0.08, 4.61], [2.23, 1.16], [0.08, 0.92]], "ochre", 0.1);
  sheet(boat, [[-0.09, 3.87], [-1.46, 0.91], [-0.09, 0.9]], "peach", 0.1);
  sheet(boat, [[0.52, 1.34], [0.52, 1.97], [0.82, 2.37], [1.12, 1.97], [1.12, 1.34]], "lav", 0.14);
  const ferry = touch(boat, "ferry", 0, 2, 0, 3.48, 4.6, 1);
  ferry.userData.off = !boat.visible;

  put(g, "bell-roof", { label: "The roof of the three bells", size: [P.x * 2, 5, P.south - P.north], can: "move" });
  const point = (x, z) => new THREE.Vector3(g.position.x + x, 0, g.position.z + z);
  const entry = point(0, P.entry), dive = point(POOL.x, POOL.z);
  const box = { minX: g.position.x - P.x + P.edge, maxX: g.position.x + P.x - P.edge, minZ: g.position.z + P.north + P.edge, maxZ: g.position.z + P.south - P.edge };
  const own = BELLS.map(([x, z]) => {
    const at = point(x, z);
    return { box: { minX: at.x - 1.29, maxX: at.x + 1.29, minZ: at.z - 0.37, maxZ: at.z + 0.37 } };
  });
  const post = point(cloth.position.x, cloth.position.z);
  own.push({ box: { minX: post.x - 1.78, maxX: post.x + 1.78, minZ: post.z - 0.08, maxZ: post.z + 0.08 } });
  const berthAt = new THREE.Vector3(DOCK.x, DOCK.y, DOCK.z);
  let played = -1, age = 0;
  const gangplank = gangway.foot.clone().add(g.position);
  return { box, own, meshes, entry, dive, gangway, gangplank, open: true, shut: () => true,
    // On a phone a boat moored just off the west side would be outside the frame.
    downwind: (at) => boat.visible && kit.camera.aspect < MOORING.wide
      ? -MOORING.shift * THREE.MathUtils.smoothstep(g.position.x - at.x, MOORING.in, MOORING.at) : 0,
    step: (i) => i === "ferry" ? point(A.step, A.z) : i === "dive" ? dive : point(BELLS[i][0], BELLS[i][1] + B.step),
    strike: (i) => { played = i; age = 0; },
    frame: (dt, t, count) => {
      if (!scene.visible) return;
      const awake = count === MELODY.length, a = reduceMotion ? 0 : t * PORT.pace;
      gleam.position.x = Math.sin(reduceMotion ? 0 : t * SEA.pace) * SEA.sway;
      whale.group.position.set(PORT.x + Math.sin(a) * PORT.drift, PORT.y + Math.sin(2 * a) * 0.7, PORT.z);
      const berth = gangway.frame(dt, awake || editing);
      whale.group.position.lerp(berthAt, THREE.MathUtils.smoothstep(berth, 0, 0.6));
      ear.position.copy(whale.group.position);
      ear.userData.sounder = awake ? "board" : "listen";
      whale.frame(t, awake);
      boat.visible = editing || awake;
      ferry.userData.off = !boat.visible;
      boat.position.y = -P.depth + (reduceMotion ? 0 : 0.08 * Math.sin(t));
      age += dt;
      for (let i = 0; i < bells.length; i++) {
        const { bell, metal } = bells[i], k = Math.min(1, age / B.beat), struck = played === i && k < 1;
        bell.rotation.z = reduceMotion || !struck ? 0 : Math.sin(k * TAU) * (1 - k) * B.swing;
        metal.material = coat(awake || struck ? SUN : "peach");
        beads[i].material = coat(i < count ? SUN : "ochre");
      }
    },
  };
};
