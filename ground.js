/* ------------------------------------------------------------------
   GROUND — the plain itself.

   A flat ochre ground with the far mesas (both follow you, so the
   plain never ends), the long lines that run to the horizon, and the
   small things a pen leaves on a desert floor: pebble marks, stones
   with a shadow, cracks, dry tufts and the low lines of dunes.

   The small things are not stored anywhere. The plain is cut into
   tiles; only the tiles around you are drawn, each from a fixed
   pattern, so every spot looks the same whenever you come back.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const TILE = 80, TILE_R = 3;          // small things: size of a tile and how many tiles are drawn around you
const MARKS = 12;                     // pebble marks per tile
const ROCKS = 1.6, TUFTS = 1.3, CRACKS = 0.9;   // on average per tile
const DUNE_TILE = 240, DUNE_R = 3;    // dune lines are long and seen from far: bigger tiles, drawn further out
const DUNES = 2.4;                    // per dune tile
const GROUND_LINE_W = 1.1, MARK_W = 1.2;   // the faintest lines of the plain

export const makeGround = (kit) => {
  const { scene, pen, flat, inkLine, lines, hash, WORLD, AVENUE, avenueEnd } = kit;
  const ROCK_MAX = Math.ceil(ROCKS) * (2 * TILE_R + 1) ** 2;

  /* ---------- the ground and the distant mesas (they follow the camera = feel endless) ---------- */
  const far = new THREE.Group();
  scene.add(far);
  // the ground is drawn first and never hides anything, so shadows and lines on it can't flicker
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), flat("ochre", { polygonOffset: false, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.renderOrder = -1;
  far.add(ground);

  const MESA_Z = -1500;
  const mesa = [[-4200, 0], [-4200, 40], [-2600, 40], [-2520, 70], [-1980, 70], [-1900, 40], [-1150, 40], [-1100, 58], [-760, 58], [-720, 40],
    [-260, 40], [-230, 52], [120, 52], [150, 40], [520, 40], [560, 62], [900, 62], [940, 40], [1500, 40], [1580, 82], [2150, 82], [2220, 40], [4200, 40], [4200, 0]];
  const mesaShape = new THREE.Shape(mesa.map(([x, y]) => new THREE.Vector2(x, y - 4)));
  const mesaMesh = new THREE.Mesh(new THREE.ShapeGeometry(mesaShape), flat("lav"));
  mesaMesh.position.z = MESA_Z;
  far.add(mesaMesh);
  const mesaSegs = [];
  for (let i = 1; i < mesa.length - 2; i++) mesaSegs.push(mesa[i][0], mesa[i][1] - 4, MESA_Z + 0.5, mesa[i + 1][0], mesa[i + 1][1] - 4, MESA_Z + 0.5);
  // far lines are divided coarsely: they are small on the page, and a waver every few pixels would fray them
  far.add(lines(mesaSegs, inkLine("ink", 1.3, { over: 0, wob: 0.7, breaks: 0.15, opacity: 0.85 }), { sub: 0.03 }));

  // the converging lines on the ground are world-fixed. They lead away from you, so they are laid in short pieces:
  // a long piece that runs from your feet into the distance cannot keep an even weight
  const groundSegs = [];
  for (const x of [-210, -84, -38, -7, 7, 38, 84, 210]) for (let z = WORLD + 60; z > -WORLD - 200; z -= 80) groundSegs.push(x, 0.01, z, x, 0.01, Math.max(z - 80, -WORLD - 200));
  scene.add(lines(groundSegs, inkLine("ink", GROUND_LINE_W, { over: 0, wob: 0, opacity: 0.4 }), { sub: 0.15 }));

  /* ---------- the small things ---------- */
  // the avenue itself stays clean, and so does the ground you first see when you arrive (south: how far toward you)
  const onAvenue = (x0, x1, z, south = 60) => x1 > -AVENUE - 6 && x0 < AVENUE + 6 && z < south && z > avenueEnd - 20;
  // how many of a thing a tile holds, when the average is not a whole number
  const count = (n, gx, gz, c) => Math.floor(n) + (hash(gx, gz, c) < n % 1 ? 1 : 0);

  // a set of strokes that is rebuilt whenever you step onto another tile
  const layer = (mesh, tile, radius, fill, done) => {
    let key = null;
    scene.add(mesh);
    return (cx, cz) => {
      const tx = Math.floor(cx / tile), tz = Math.floor(cz / tile), k = tx + "," + tz;
      if (k === key) return;
      key = k;
      const segs = [];
      for (let i = -radius; i <= radius; i++) for (let j = -radius; j <= radius; j++) fill(tx + i, tz + j, segs);
      pen.setSegs(mesh, segs);
      if (done) done();
    };
  };

  // the stones on the plain are small flat cut-outs facing you, all in one shape that is refilled with the strokes
  const rockPos = new Float32Array(ROCK_MAX * 27);
  const rocks = new THREE.Mesh(new THREE.BufferGeometry(), flat("lav-lt"));
  rocks.geometry.setAttribute("position", new THREE.BufferAttribute(rockPos, 3));
  rocks.frustumCulled = false;
  // what stands up from the ground sinks into it as the lens comes close (like the big stones, pen.js PEN_SINK): right before the lens it would be huge
  rocks.material.onBeforeCompile = (sh) => {
    sh.uniforms.uPenCut = pen.shared.uPenCut;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uPenCut;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat gone = clamp((position.z - uPenCut) / 2.5 + 1.0, 0.0, 1.0); transformed.y *= 1.0 - gone * gone * (3.0 - 2.0 * gone);");
  };
  scene.add(rocks);
  let rockN = 0;

  const small = lines([], inkLine("ink", MARK_W, { over: 0, wob: 0.5, opacity: 0.7 }), { byPlace: true });
  small.material.depthWrite = false;   // most of them lie flat on the ground: two marks close together must not cut pieces out of each other
  // the strokes of a thing that stands up (a stone's outline and its dash of shadow, the blades of a tuft) are a set of their own:
  // each carries the place of its thing and sinks with it
  const tall = lines([], inkLine("ink", MARK_W, { over: 0, wob: 0.5, opacity: 0.7, whole: true }), { byPlace: true });
  tall.material.depthWrite = false;
  scene.add(tall);
  const tallSegs = [], tallFronts = [];
  const drawSmall = layer(small, TILE, TILE_R, (gx, gz, segs) => {
    const spot = (c) => [(gx + hash(gx, gz, c)) * TILE, (gz + hash(gx, gz, c + 1)) * TILE];
    const path = (pts) => { for (let i = 0; i + 1 < pts.length; i++) segs.push(...pts[i], ...pts[i + 1]); };
    const up = (pts, front) => { for (let i = 0; i + 1 < pts.length; i++) { tallSegs.push(...pts[i], ...pts[i + 1]); tallFronts.push(front); } };
    // pebble marks: a short dash, sometimes two
    for (let m = 0; m < MARKS; m++) {
      const [x, z] = spot(m * 3);
      const r = hash(gx, gz, m * 3 + 2), len = 0.5 + r * 1.4;
      if (onAvenue(x, x, z, 12)) continue;
      segs.push(x, 0.02, z, x + len, 0.02, z);
      if (r > 0.6) segs.push(x + len * 0.3, 0.02, z + 0.35, x + len * 0.9, 0.02, z + 0.35);
    }
    // stones: a low rounded outline standing up from the ground, and a dash of shadow to its right
    for (let m = 0, n = count(ROCKS, gx, gz, 100); m < n; m++) {
      const [x, z] = spot(101 + m * 7), r = (c) => hash(gx, gz, 103 + m * 7 + c);
      const w = 0.5 + r(0) * 0.8, h = w * (0.4 + r(1) * 0.3), sk = (r(2) - 0.5) * 0.3;
      if (onAvenue(x - w, x + w + 1, z)) continue;
      const shape = [[x - w / 2, 0, z], [x - w * (0.38 - sk), h * 0.78, z], [x + w * sk, h, z], [x + w * (0.34 + sk), h * 0.7, z], [x + w / 2, 0, z]];
      up(shape, z);
      if (rockN < ROCK_MAX) { for (let i = 1; i < 4; i++) rockPos.set([...shape[0], ...shape[i + 1], ...shape[i]], rockN * 27 + (i - 1) * 9); rockN++; }
      up([[x + w * 0.55, 0.02, z + 0.06], [x + w * 0.55 + h * 1.5, 0.02, z + 0.06 + h * 0.5]], z);   // its dash of shadow goes down with it
      if (r(3) > 0.5) up([[x + w * 0.05, h * 0.3, z + 0.01], [x + w * 0.2, h * 0.62, z + 0.01]], z);   // a crease on its shade side
    }
    // dry tufts: a few stiff blades fanning out of one root
    for (let m = 0, n = count(TUFTS, gx, gz, 200); m < n; m++) {
      const [x, z] = spot(201 + m * 9), r = (c) => hash(gx, gz, 203 + m * 9 + c);
      if (onAvenue(x - 1, x + 1, z)) continue;
      const blades = 4 + Math.floor(r(0) * 3);
      for (let b = 0; b < blades; b++) {
        const a = (b / (blades - 1) - 0.5) * 1.5 + (r(1 + b) - 0.5) * 0.25, len = 0.35 + r(8 + b) * 0.5, bx = x + (b / (blades - 1) - 0.5) * 0.22;
        up([[bx, 0, z], [bx + Math.sin(a) * len * 0.5, Math.cos(a) * len * 0.55, z], [bx + Math.sin(a * 1.35) * len, Math.cos(a * 1.35) * len, z]], z);
      }
    }
    // cracks in the dry ground: a crooked line with a short branch
    for (let m = 0, n = count(CRACKS, gx, gz, 300); m < n; m++) {
      const [x, z] = spot(301 + m * 11), r = (c) => hash(gx, gz, 303 + m * 11 + c);
      if (onAvenue(x - 4, x + 4, z)) continue;
      const pts = [[x, 0.02, z]];
      let dir = (r(0) - 0.5) * 1.2;
      for (let s = 0; s < 4; s++) { const p = pts[s], len = 0.7 + r(1 + s) * 1.1; dir += (r(5 + s) - 0.5) * 1.5; pts.push([p[0] + Math.cos(dir) * len, 0.02, p[2] + Math.sin(dir) * len * 0.6]); }
      path(pts);
      const from = pts[2];
      segs.push(...from, from[0] + 0.5 + r(9) * 0.6, 0.02, from[2] + (r(10) < 0.5 ? -0.5 : 0.5));
    }
  }, () => {
    pen.setSegs(tall, tallSegs, tallFronts); tallSegs.length = 0; tallFronts.length = 0;
    rocks.geometry.setDrawRange(0, rockN * 9); rocks.geometry.attributes.position.needsUpdate = true; rockN = 0;
  });

  // dune lines: low, bowed, broken lines across your way; under some of them a second line runs off at a slant, the foot of the drift.
  // Seen flat across the plain they are what gives it depth: they crowd together toward the horizon
  const dunes = lines([], inkLine("ink", GROUND_LINE_W, { over: 0, wob: 0.9, breaks: 0.2, opacity: 0.55 }), { byPlace: true, sub: 0.2 });
  dunes.material.depthWrite = false;
  const drawDunes = layer(dunes, DUNE_TILE, DUNE_R, (gx, gz, segs) => {
    for (let m = 0, n = count(DUNES, gx, gz, 400); m < n; m++) {
      const r = (c) => hash(gx, gz, 401 + m * 13 + c);
      const x = (gx + r(0)) * DUNE_TILE, z = (gz + r(1)) * DUNE_TILE, len = 16 + r(2) * 34, bow = (5 + r(3) * 11) * (r(4) < 0.7 ? 1 : -1), slope = (r(5) - 0.5) * 0.3;
      if (onAvenue(x - 10, x + len + 10, z) || onAvenue(x - 10, x + len + 10, z + len * slope)) continue;
      const at = (t, off = 0) => [x + t * len, 0.015, z + t * len * slope + bow * Math.sin(Math.PI * Math.pow(t, 0.75)) + 0.7 * Math.sin(t * 7 + r(6) * 6) + off];
      const N = 10, gap = 2 + Math.floor(r(11) * 6);   // the pen lifts once along the way
      for (let i = 0; i < N; i++) if (i !== gap) segs.push(...at(i / N), ...at((i + 1) / N));
      if (r(7) < 0.5) { const t0 = 0.1 + r(8) * 0.3, t1 = t0 + 0.3 + r(9) * 0.25, foot = 2.5 + r(10) * 3; for (let i = 0; i < 4; i++) segs.push(...at(t0 + (t1 - t0) * i / 4, foot * i / 4), ...at(t0 + (t1 - t0) * (i + 1) / 4, foot * (i + 1) / 4)); }
    }
  });

  return {
    far, MESA_Z,
    // every frame, with the spot the camera looks at
    update: (cx, cz) => { drawSmall(cx, cz); drawDunes(cx, cz); },
  };
};
