/* ------------------------------------------------------------------
   GROUND — the plain itself.

   A flat ochre ground and, behind everything, three far ranges of
   mesas, buttes and peaks that pale toward the sky (all of it follows
   you, so the plain never ends), the long lines that run to the
   horizon, and the small things a pen leaves on a desert floor: pebble
   marks, stones with a shadow, cracks, dry tufts and the low lines of
   dunes.

   The small things are not stored anywhere. The plain is cut into
   tiles; only the tiles around you are drawn, each from a fixed
   pattern, so every spot looks the same whenever you come back.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const TILE = 80, TILE_R = 3;          // small things: size of a tile and how many tiles are drawn around you
const MARKS = 12;                     // pebble marks per tile
const ROCKS = 1.6, TUFTS = 1.3, CRACKS = 0.9;   // on average per tile
const TUFT_SWAY = 0.55;   // how far the wind bends a tuft's blades (0 = they stand stiff)
const ROCK_SHADE = 1.6;   // a small rock's dash of shadow: this many times as long as the rock is high
const DUNE_TILE = 240, DUNE_R = 3;    // dune lines are long and seen from far: bigger tiles, drawn further out
const DUNES = 2.4;                    // per dune tile
const GROUND_LINE_W = 1.1, MARK_W = 1.2;   // the faintest lines of the plain
/* the far ranges behind everything, from the nearest to the farthest.
   far: how far away it lies (it follows you, so this only sets the order and must stay under the camera's reach of 6000);
   tall: how high its tallest shapes stand, as a share of that distance (0.05 = 5 up for every 100 away); floor: the low land between the shapes, as a share of tall;
   pale: how far its colour has gone over to the sky's at the horizon (0 = RANGE_TONE, 1 = sky);
   slide: how much it shifts against the others as you walk east or west (0 = not at all);
   line: its top contour: width, strength, how often the pen lifts;
   shapes: how many of each kind (table mesas, buttes, needles, far peaks); gap: the room between two shapes (least, and what chance adds), in units of its height;
   seed: any whole number: another one gives another skyline */
const RANGES = [
  { far: 4300, tall: 0.058, floor: 0, pale: 0.14, slide: 0.00011, line: [1.5, 0.6, 0.15], shapes: [2, 3, 2, 0], gap: [2, 9], seed: 11 },
  { far: 4700, tall: 0.072, floor: 0.16, pale: 0.42, slide: 0.00007, line: [1.3, 0.42, 0.25], shapes: [5, 2, 0, 0], gap: [1, 5], seed: 23 },
  { far: 5100, tall: 0.09, floor: 0.2, pale: 0.68, slide: 0.00004, line: [1.1, 0.28, 0.35], shapes: [2, 0, 0, 4], gap: [0.5, 4], seed: 37 },
];
const RANGE_TONE = "light-dark(#dfeaf0,#565b8e)";   // the colour a range would have with no air in between, by day and by night
const RANGE_HALF = 9500, RANGE_FOOT = -80;   // how far a range reaches to either side, and how deep its foot is sunk under the horizon
const GROUND = 9000;                          // the ground is a square this wide that follows you

export const makeGround = (kit) => {
  const { scene, pen, token, flat, inkLine, lines, hash, SUN, WORLD, AVENUE, avenueEnd } = kit;
  const ROCK_MAX = Math.ceil(ROCKS) * (2 * TILE_R + 1) ** 2;

  /* ---------- the ground and the far ranges (they follow the camera = feel endless) ---------- */
  const far = new THREE.Group();
  scene.add(far);
  // the ground is drawn first and never hides anything, so shadows and lines on it can't flicker
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GROUND, GROUND), flat("ochre", { polygonOffset: false, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.renderOrder = -1;
  far.add(ground);

  /* the far ranges: mesas, buttes and far peaks that lie behind everything. They follow you like the ground does, so you never
     reach them; each one is paler than the one before it and slides a little less as you walk east or west */
  // a colour as the page's stylesheet counts it (red, green, blue, 0–1), by day or by night
  const css = (name, scheme) => new THREE.Color(token(name, scheme)).getRGB({}, THREE.SRGBColorSpace);
  const between = (a, b, k) => ({ r: a.r + (b.r - a.r) * k, g: a.g + (b.g - a.g) * k, b: a.b + (b.b - a.b) * k });
  const ranges = RANGES.map((r, n) => {
    // a skyline drawn from west to east, one shape after another out of the fixed scatter: the same range every time
    const H = r.tall * r.far, floor = r.floor * H, pts = [[-RANGE_HALF, floor]];
    let x = -RANGE_HALF, i = 0;
    const to = (px, py) => pts.push([px, Math.max(py, 0)]);
    while (x < RANGE_HALF) {
      const rnd = (c) => hash(r.seed, i, c);
      x += H * (r.gap[0] + rnd(1) * r.gap[1]);
      to(x, floor + (rnd(2) - 0.5) * floor * 0.5);
      let pick = rnd(0) * r.shapes.reduce((a, b) => a + b, 0), kind = 0;
      while (pick > r.shapes[kind]) pick -= r.shapes[kind++];
      const h = H * (0.45 + 0.55 * rnd(3)), lean = 0.94 + rnd(5) * 0.06;
      if (kind === 0) {
        // a table mesa: a skirt of fallen rock, steep sides, a flat top that tilts a little, and often a lower shoulder on one side
        const w = h * (2.4 + rnd(6) * 3.2), s = h * (0.08 + rnd(7) * 0.1), sh = rnd(8), shW = w * (0.16 + rnd(9) * 0.14), shH = h * (0.5 + rnd(10) * 0.2);
        const skirt = h * (0.22 + rnd(14) * 0.2), foot = h * (0.2 + rnd(15) * 0.14);
        to(x + skirt, floor + foot);
        if (sh < 0.36) { to(x + skirt + s * 0.6, shH); to(x + skirt + shW, shH * lean); to(x + skirt + shW + s * 0.5, h); } else to(x + skirt + s, h);
        if (sh >= 0.36 && sh <= 0.6 && rnd(11) < 0.5) { const nx = x + w * (0.4 + rnd(12) * 0.2); to(nx, h * 0.99); to(nx + s * 0.3, h * 0.9); to(nx + s * 0.3 + h * 0.3, h * 0.9); }
        if (sh > 0.6) { to(x + w - skirt - shW - s * 0.5, h * lean); to(x + w - skirt - shW, shH); to(x + w - skirt - s * 0.6, shH * lean); } else to(x + w - skirt - s, h * lean);
        to(x + w - skirt, floor + foot * (0.8 + rnd(16) * 0.4));
        x += w;
      } else if (kind === 1) {
        // a butte: a block on a skirt of fallen rock
        const w = h * (1.0 + rnd(6) * 0.9), k = 0.3 + rnd(7) * 0.14;
        to(x + w * 0.27, h * k); to(x + w * 0.33, h); to(x + w * 0.66, h * lean); to(x + w * 0.72, h * k * 0.9);
        x += w;
      } else if (kind === 2) {
        // a needle
        const w = h * (0.5 + rnd(6) * 0.3);
        to(x + w * 0.36, h * 0.3); to(x + w * 0.45, h); to(x + w * 0.56, h * 0.95); to(x + w * 0.66, h * 0.26);
        x += w;
      } else {
        // a far peak: a long back, a summit and a shoulder
        const w = h * (2.6 + rnd(6) * 2.4), top = 0.36 + rnd(7) * 0.3;
        to(x + w * top * 0.45, h * 0.42); to(x + w * top * 0.6, h * 0.5); to(x + w * top, h); to(x + w * (top + 0.07), h * 0.84);
        to(x + w * (top + 0.2), h * 0.6); to(x + w * (top + 0.3), h * 0.55);
        x += w;
      }
      to(x, floor + (rnd(13) - 0.5) * floor * 0.5);
      i++;
    }
    const tri = [], segs = [], z = -r.far;
    for (let j = 0; j + 1 < pts.length; j++) {
      const [ax, ay] = pts[j], [bx, by] = pts[j + 1];
      tri.push(ax, RANGE_FOOT, z, bx, by, z, ax, ay, z, ax, RANGE_FOOT, z, bx, RANGE_FOOT, z, bx, by, z);
      if (ay > 0.01 || by > 0.01) segs.push(ax, ay, z + 6, bx, by, z + 6);   // no line along the horizon itself
    }
    const g = new THREE.Group(), geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3));
    // its colour is not handed to the scene's tint(): it is blended below exactly as the page blends the sky behind it
    const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
    fill.frustumCulled = false;
    fill.renderOrder = -1.1 - 0.05 * n;   // before the ground, which then covers their feet
    // far lines are divided coarsely: they are small on the page, and a waver every few pixels would fray them
    g.add(fill, lines(segs, inkLine("ink", r.line[0], { over: 0, wob: 0.5, breaks: r.line[2], opacity: r.line[1] }), { sub: 0.012 }));
    far.add(g);
    return { g, fill, slide: r.slide * r.far, day: between(css(RANGE_TONE, "light"), css("sky-low", "light"), r.pale), night: between(css(RANGE_TONE, "dark"), css("sky-low", "dark"), r.pale) };
  });
  // the scene turns most pale things dark quickly in the middle of the dusk; the sky itself goes over slowly and evenly.
  // The ranges belong to the sky: they go with it, so each stays as near to the sky's colour as it is by day
  const night = (k) => { for (const r of ranges) { const c = between(r.day, r.night, k); r.fill.material.color.setRGB(c.r, c.g, c.b, THREE.SRGBColorSpace); } };
  night(0);
  // scene.js ends the sky's colours where the land begins: at the far edge of the ground
  const MESA_Z = -GROUND / 2;

  // the converging lines on the ground are world-fixed. They lead away from you, so they are laid in short pieces:
  // a long piece that runs from your feet into the distance cannot keep an even weight
  const groundSegs = [];
  for (const x of [-210, -84, -38, -7, 7, 38, 84, 210]) for (let z = WORLD + 60; z > -WORLD - 200; z -= 80) groundSegs.push(x, 0.01, z, x, 0.01, Math.max(z - 80, -WORLD - 200));
  scene.add(lines(groundSegs, inkLine("ink", GROUND_LINE_W, { over: 0, wob: 0, opacity: 0.4 }), { sub: 0.15 }));

  /* ---------- the small things ---------- */
  // the avenue itself stays clean, and so does the ground you first see when you arrive (south: how far toward you)
  const onAvenue = (x0, x1, z, south = 90) => x1 > -AVENUE - 6 && x0 < AVENUE + 6 && z < south && z > avenueEnd - 20;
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
  // the blades of the tufts are one more set like it, and this one bends with the wind (pen.js, sway)
  const blades = lines([], inkLine("ink", MARK_W, { over: 0, wob: 0.5, opacity: 0.7, whole: true, sway: TUFT_SWAY }), { byPlace: true });
  blades.material.depthWrite = false;
  scene.add(blades);
  const tallSegs = [], tallFronts = [], bladeSegs = [], bladeFronts = [];
  const drawSmall = layer(small, TILE, TILE_R, (gx, gz, segs) => {
    const spot = (c) => [(gx + hash(gx, gz, c)) * TILE, (gz + hash(gx, gz, c + 1)) * TILE];
    const path = (pts) => { for (let i = 0; i + 1 < pts.length; i++) segs.push(...pts[i], ...pts[i + 1]); };
    const up = (pts, front) => { for (let i = 0; i + 1 < pts.length; i++) { tallSegs.push(...pts[i], ...pts[i + 1]); tallFronts.push(front); } };
    // pebble marks: a short dash, sometimes two
    for (let m = 0; m < MARKS; m++) {
      const [x, z] = spot(m * 3);
      const r = hash(gx, gz, m * 3 + 2), len = 0.5 + r * 1.4;
      if (onAvenue(x, x, z, 80)) continue;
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
      { const far = h * ROCK_SHADE / Math.hypot(SUN[0], SUN[1]); up([[x + w * 0.55, 0.02, z + 0.06], [x + w * 0.55 + far * SUN[0], 0.02, z + 0.06 + far * SUN[1]]], z); }   // its dash of shadow, the way the sun stood when this stretch of ground was drawn; it goes down with the rock
      if (r(3) > 0.5) up([[x + w * 0.05, h * 0.3, z + 0.01], [x + w * 0.2, h * 0.62, z + 0.01]], z);   // a crease on its shade side
    }
    // dry tufts: a few stiff blades fanning out of one root
    for (let m = 0, n = count(TUFTS, gx, gz, 200); m < n; m++) {
      const [x, z] = spot(201 + m * 9), r = (c) => hash(gx, gz, 203 + m * 9 + c);
      if (onAvenue(x - 1, x + 1, z)) continue;
      const blades = 4 + Math.floor(r(0) * 3);
      for (let b = 0; b < blades; b++) {
        const a = (b / (blades - 1) - 0.5) * 1.5 + (r(1 + b) - 0.5) * 0.25, len = 0.35 + r(8 + b) * 0.5, bx = x + (b / (blades - 1) - 0.5) * 0.22;
        const blade = [[bx, 0, z], [bx + Math.sin(a) * len * 0.5, Math.cos(a) * len * 0.55, z], [bx + Math.sin(a * 1.35) * len, Math.cos(a * 1.35) * len, z]];
        for (let i = 0; i + 1 < blade.length; i++) { bladeSegs.push(...blade[i], ...blade[i + 1]); bladeFronts.push(z); }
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
    pen.setSegs(blades, bladeSegs, bladeFronts); bladeSegs.length = 0; bladeFronts.length = 0;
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
    far, MESA_Z, night,
    // every frame, with the spot the camera looks at
    update: (cx, cz) => {
      drawSmall(cx, cz); drawDunes(cx, cz);
      for (const r of ranges) r.g.position.x = -far.position.x * r.slide;   // the nearer a range, the more it slides
    },
  };
};
