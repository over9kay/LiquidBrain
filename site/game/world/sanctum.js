/* The Sanctum. Two faces of one gate, one at the end of a little court
   and one standing by itself in the sand. The gold seed on the door
   turns up again in the water, the bell and the paving. */
import * as THREE from "three";
import { draw } from "./flora.js";

const HALL = { z: -2600, half: 8.2, north: -6, south: 7.3, door: -7, start: 4, down: 0.33 };   // the court, the waking place and how far the lens looks down
const PLAIN = { z: 30, step: -3, scale: 0.72 };    // where the other side of the door stands and how big it looks from the sand
const SITES = {   // x and z, width and depth on the floor, height to touch and where to stand
  pool: { x: -5.4, z: -1, w: 2.45, d: 1.94, h: 2.52, step: 2 },
  tablets: { x: 0, z: -2, w: 2.64, d: 0.82, h: 1.73, step: 1.48 },
  chime: { x: 5.4, z: -1, w: 2.24, d: 0.86, h: 3.64, step: 1.58 },
};
const ARCH = { bottom: 4.12, radius: 1.98, crown: 2.85, seconds: 1.62 };   // where the arch starts, its width either way and its rise, how long to open
const GARDEN = 43;   // seed for the garden and the chips in the stones
const DUST = { count: 40, drift: 0.26 };   // flecks of sunlight through the broken arch, pace of their drift
const RING = { tilt: 0.45, pace: 5, fall: 1.4 };   // how far and how fast the chime swings and how soon it settles
const TOP = 0.012;   // paving above the sand but below the wanderer's shadow
const PI = Math.PI, TAU = 2 * PI;
const SIDES = [-1, 1];

// Limestone in sun and shadow, sky through the arches and the old brass inlay.
const SUN = "light-dark(#ffeacd, #7d7797)";
const STONE = "light-dark(#eac49c, #645e84)";
const CLAY = "light-dark(#ce886d, #504977)";
const SHADE = "light-dark(#b47b6f, #39395c)";
const FAR = "light-dark(#efbb9d, #554d78)";
const DEEP = "light-dark(#244956, #172439)";
const JADE = "light-dark(#398385, #254360)";
const MINT = "light-dark(#70b6a2, #477586)";
const LEAF = "light-dark(#b9d985, #69977f)";
const BLOOM = "light-dark(#ed8063, #de6179)";
const GOLD = "light-dark(#efb955, #f8b25c)";
const LIGHT = "light-dark(#fff9c6, #ffe89c)";
const WATER = "light-dark(#75dcd2, #49adc4)";

const arc = (x, y, w, h = w, lo = 0, hi = TAU, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
  const a = lo + (hi - lo) * i / n;
  return [x + w * Math.cos(a), y + h * Math.sin(a)];
});
const upright = (pts, z) => pts.map(([x, y]) => [x, y, z]);
const level = (pts, y) => pts.map(([x, z]) => [x, y, z]);
const diamond = (x, y, w, h = w) => [[x, y - h], [x + w, y], [x, y + h], [x - w, y]];
const child = (parent, x, y, z) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};

// Gather all the stones, vines and petals which stay together into a single
// sheet per colour. Only things that move on their own need another sheet.
const paints = (kit) => {
  const mats = new Map(), pens = {
    rim: kit.inkLine("ink", 1.8, { over: 0.04, wob: 0.62 }),
    fine: kit.inkLine("ink", 1.06, { over: 0.015, wob: 0.42, breaks: 0.08, opacity: 0.82 }),
    seam: kit.inkLine(SHADE, 1.12, { over: 0, wob: 0.64, breaks: 0.3 }),
    gilt: kit.inkLine(GOLD, 1.86, { over: 0, wob: 0.35 }),
    shine: kit.inkLine(LIGHT, 2.12, { over: 0, wob: 0.25 }),
  };
  const paint = (tone) => {
    if (!mats.has(tone)) {
      const mat = kit.flat(tone, { side: THREE.DoubleSide });
      mats.set(tone, tone === SHADE ? kit.pen.hatch(mat, { tone: 0.46 }) : mat);
    }
    return mats.get(tone);
  };
  return (g) => {
    const ink = new Map(), washes = new Map();
    const line = (pts, pen = "rim") => {
      if (!ink.has(pen)) ink.set(pen, []);
      const p = ink.get(pen);
      for (let i = 1; i < pts.length; i++) p.push(...pts[i - 1], ...pts[i]);
    };
    const loop = (pts, pen) => line([...pts, pts[0]], pen);
    const face = (tone, pts, pen) => {
      if (!washes.has(tone)) washes.set(tone, []);
      const p = washes.get(tone);
      for (let i = 2; i < pts.length; i++) p.push(...pts[0], ...pts[i - 1], ...pts[i]);
      if (pen) loop(pts, pen);
    };
    const strip = (tone, a, b) => {
      for (let i = 1; i < a.length; i++) face(tone, [a[i - 1], a[i], b[i], b[i - 1]]);
    };
    const mark = (tone, pts, z, pen) => face(tone, upright(pts, z), pen);
    const trace = (pts, z, pen) => line(upright(pts, z), pen);
    const block = (x, y, z, w, h, d, tone, pen = "rim") => {
      const corners = [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]];
      const base = level(corners, y), top = level(corners, y + h);
      face(SUN, top, pen);
      face(SHADE, base, pen);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        face(i === 1 || i === 2 ? SHADE : tone, [base[i], base[j], top[j], top[i]]);
        line([base[i], top[i]], pen);
      }
    };
    const finish = () => {
      for (const [tone, list] of washes) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(list, 3));
        if (tone === SHADE) geo.computeVertexNormals();
        g.add(new THREE.Mesh(geo, paint(tone)));
      }
      for (const [pen, list] of ink) g.add(kit.lines(list, pens[pen]));
    };
    return { line, loop, face, strip, mark, trace, block, finish };
  };
};

// The arches are deep enough to see the undersides of their stones. Leave
// off either end of a course where parts of the high roof have fallen in.
const course = (p, x, y, z, w, h, thick, depth, tone, n, lo = 0, hi = PI) => {
  const rim = (r, dz) => upright(arc(x, y, w + r, h + r, lo, hi, n), z + dz);
  const a = rim(0, 0), b = rim(thick, 0), c = rim(0, -depth), d = rim(thick, -depth);
  p.strip(tone, a, b); p.strip(SHADE, a, c); p.strip(SUN, b, d); p.strip(STONE, c, d);
  p.line(a); p.line(b); p.line(c, "fine");
  for (let i = 0; i <= n; i++) {
    if (!i || i === n) p.face(i ? SHADE : STONE, [a[i], b[i], d[i], c[i]], "rim");
    else if (i % 2 === 0) p.line([b[i], a[i], c[i]], "fine");
  }
};

const pier = (p, x, z, h, w, tone = STONE) => {
  const neck = h - 0.68 * w;
  p.block(x, 0, z, 1.58 * w, 0.4 * w, 1.58 * w, tone);
  p.block(x, 0.4 * w, z, 1.28 * w, 0.24 * w, 1.28 * w, CLAY);
  p.block(x, 0.64 * w, z, w, neck - 0.64 * w, w, tone);
  p.block(x, neck, z, 1.22 * w, 0.38 * w, 1.22 * w, CLAY);
  p.block(x, h - 0.3 * w, z, 1.57 * w, 0.3 * w, 1.57 * w, SUN);
  for (const s of SIDES) {
    const u = x + s * 0.32 * w;
    p.trace([[u, 0.77 * w], [u, neck - 0.14 * w]], z + 0.51 * w, "seam");
  }
  for (let y = w * 1.56; y < neck; y += 1.43 * w) {
    p.line([[x - w / 2, y, z + w / 2], [x + w / 2, y + 0.03, z + w / 2], [x + w / 2, y, z - w / 2]], "fine");
  }
  p.mark(JADE, diamond(x, neck - 0.85 * w, 0.23 * w, 0.65 * w), z + 0.52 * w, "fine");
  p.mark(GOLD, diamond(x, neck - 0.85 * w, 0.11 * w, 0.28 * w), z + 0.54 * w);
};

const seed = (p, x, y, z, r) => {
  p.mark(GOLD, arc(x, y, r), z, "fine");
  p.mark(LIGHT, arc(x - r * 0.15, y + r * 0.14, 0.67 * r), z + 0.02);
  p.mark(JADE, diamond(x, y, 0.21 * r, 0.62 * r), z + 0.04);
};

// The same door frame on the plain and in the court.
const lintel = (p) => {
  const { bottom: y, radius: r, crown: h } = ARCH;
  for (const s of SIDES) {
    pier(p, s * (r + 0.51), 0, y, 0.91, SUN);
    p.block(s * (r + 0.08), 0, 0, 0.32, y, 0.66, JADE);
    for (let i = 1; i < 8; i++) p.mark(GOLD, diamond(s * (r + 0.08), i * y / 8, 0.08, 0.2), 0.35);
  }
  course(p, 0, y, 0.38, r - 0.11, h - 0.11, 0.33, 0.86, JADE, 28);
  course(p, 0, y, 0.57, r + 0.22, h + 0.22, 0.73, 1.14, SUN, 26);
  course(p, 0, y, 0.65, r + 0.95, h + 0.95, 0.19, 1.3, GOLD, 26);
  p.trace(arc(0, y, r + 0.036, h + 0.036, 0, PI), 0.4, "gilt");
  for (let i = 0; i < 13; i++) {
    const a = PI * (i + 0.5) / 13;
    p.mark(i % 2 ? CLAY : JADE, diamond(Math.cos(a) * (r + 0.57), y + Math.sin(a) * (h + 0.57), 0.11, 0.19), 0.59, "fine");
  }
  p.mark(JADE, diamond(0, y + h + 0.55, 0.62, 1.19), 0.7, "rim");
  seed(p, 0, y + h + 0.55, 0.73, 0.37);
};

// The engraved stone slips down into its sill. Through the opening the
// walker sees a little of the other side, whatever hour it is there.
const door = (drawOn, court) => {
  const frame = child(court, 0, 0, HALL.door), p = drawOn(frame);
  lintel(p);
  const { bottom: y, radius: r, crown: h } = ARCH;
  const outline = [[-r, 0], ...arc(0, y, r, h, PI, 0), [r, 0]];
  p.mark("sky-mid", outline, -0.3);
  p.mark(LIGHT, arc(0.5, 3.64, 0.94), -0.28);
  p.trace(arc(0.5, 3.64, 1.17), -0.25, "shine");
  const dune = (ridge, z, tone) => {
    p.strip(tone, upright(ridge, z), upright(ridge.map(([u]) => [u, 0]), z));
    p.trace(ridge, z, "fine");
  };
  dune([[-r, 2.73], [-1.53, 2.78], [-1.39, 3.67], [-1.02, 3.73], [-0.86, 2.9], [0.07, 2.48], [r, 2.69]], -0.21, FAR);
  dune([[-r, 1.42], [-1, 1.79], [0.47, 1.92], [1.32, 2.47], [r, 2.5]], -0.17, "ochre");
  dune([[-r, 1.84], [-1, 1.62], [1, 0.67], [r, 0.46]], -0.14, SUN);
  p.finish();
  const slab = child(frame, 0, 0, 0), back = drawOn(slab);
  back.mark(DEEP, outline, 0, "rim");
  back.mark(JADE, [[-1.6, 0], ...arc(0, y, 1.6, h - 0.48, PI, 0), [1.6, 0]], 0.04, "fine");
  for (const s of SIDES) {
    for (let i = 0; i < 10; i++) back.mark(GOLD, diamond(1.73 * s, 0.25 + 0.42 * i, 0.054, 0.105), 0.09);
    back.trace([[1.49 * s, 0], [1.49 * s, y], ...arc(0, y, s * 1.49, h - 0.65, 0, PI / 2, 14)], 0.06, "gilt");
    back.trace([[0.16 * s, 0.2], [0.16 * s, 1.21], [1.42 * s, 2.6]], 0.07, "gilt");
  }
  const cy = 3.83;
  back.trace([[0, 0], [0, 6.28]], 0.1);
  back.mark(DEEP, arc(0, cy, 1.38), 0.12, "rim");
  for (const a of [0.72, 1.21, 1.32]) back.trace(arc(0, cy, a), 0.14, "gilt");
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16;
    back.mark(i % 2 ? MINT : GOLD, draw.almond([0.49 * Math.cos(a), cy + 0.49 * Math.sin(a)], a, i % 2 ? 0.48 : 0.7, 0.24), 0.17, "fine");
  }
  seed(back, 0, cy, 0.2, 0.53);
  for (const s of SIDES) back.mark(LIGHT, diamond(0, cy + 1.82 * s, 0.12, 0.39), 0.18, "fine");
  back.finish();
  return k => {
    slab.visible = k < 1;
    slab.position.y = -k * (y + h);
  };
};

// The old stone is almost hidden in places. Broad leaves grow from the
// cracks. The stems under the ledges run down and turn back on themselves.
const garden = (p, random) => {
  const leaf = (at, a, l, wide, z, tone, bend = 0) => {
    const blade = draw.almond(at, a, l, wide, bend);
    p.mark(tone, blade, z, "fine");
    if (l > 0.61) p.trace([at, [at[0] + 0.73 * l * Math.cos(a), at[1] + 0.73 * l * Math.sin(a)]], z + 0.005, "fine");
  };
  const flower = (x, y, z, r) => {
    for (let i = 0; i < 5; i++) leaf([x, y], TAU * i / 5 + 0.5, r, r * 0.73, z, BLOOM);
    p.mark(LIGHT, arc(x, y, 0.29 * r, 0.29 * r, 0, TAU, 7), z + 0.014, "fine");
  };
  const tuft = (x, y, z, size, bright) => {
    for (let i = 0; i < 10; i++) {
      const a = 0.18 + (i + random() / 2) * 0.3, l = size * (0.51 + 0.63 * random());
      leaf([x, y], a, l, 0.31 * l, z + i * 0.018, [JADE, MINT, DEEP, LEAF][i % 4], Math.cos(a) * 0.66);
    }
    if (bright) {
      const stem = draw.curve([[x, y], [x + 0.27 * size, y + 0.43 * size], [x - 0.13 * size, y + 0.85 * size]]);
      p.trace(stem, z + 0.2);
      flower(...stem.at(-1), z + 0.23, 0.2 * size);
    }
  };
  const vine = (x, y, z, length, size) => {
    const sign = random() < 0.5 ? -1 : 1;
    const bend = sign * size * 0.54;
    const path = draw.curve([[x, y], [x + bend, y - 0.19 * length], [x - bend, y - 0.67 * length], [x, y - length]], 0.11);
    p.trace([...path, ...draw.curl(path.at(-1), draw.heading(path, path.length - 1), size * 0.32, 1.2, sign)], z);
    const n = Math.ceil(3 * length / size);
    for (let i = 0; i < n; i++) {
      const j = Math.round((path.length - 1) * i / n), a = draw.heading(path, j) + (i % 2 ? 1 : -1) * (0.68 + random() * 0.63);
      const l = size * (1.21 - 0.81 * i / n);
      leaf(path[j], a, l, 0.54 * l, z + 0.014 * (i + 1), [JADE, LEAF, MINT, JADE][i % 4], 0.11);
    }
    if (random() < 0.53) flower(x, y - length, z + 0.3, size * 0.28);
  };
  return { tuft, vine, flower, leaf };
};

// A fig has split the wall on the west. Its biggest root hugs a pillar,
// and the little crooked shoots at the top reach for the open roof.
const fig = (p, plants, random) => {
  const limb = (path, w, tip, z) => {
    const spine = draw.curve(path, 0.21), sides = draw.limb(spine, w, tip);
    const a = upright(sides.slice(0, spine.length), z), b = upright(sides.slice(spine.length).reverse(), z);
    p.strip(CLAY, a, b);
    p.line(a); p.line(b);
    p.trace(spine.slice(1, -3), z + 0.006, "fine");
  };
  limb([[-9.37, 0.01], [-8.71, 2.45], [-9.09, 5.38], [-8.19, 8.82], [-5.59, 10.77], [-3.61, 13.28]], 1.08, 0.07, -4.46);
  limb([[-9.83, 0.08], [-9.62, 1.73], [-8.46, 3.52], [-8.27, 4.77], [-8.89, 6.32]], 0.69, 0.12, -4.38);
  limb([[-8.23, 8.53], [-9.64, 10.22], [-10.19, 11.88], [-11.79, 12.63]], 0.51, 0.06, -4.42);
  limb([[-6.57, 10.29], [-5.11, 10.08], [-3.44, 10.51], [-2.03, 11.6]], 0.27, 0.03, -4.34);
  limb([[-8.98, 6], [-8.09, 6.57], [-7.65, 8.12], [-6.31, 8.46]], 0.32, 0.06, -4.33);
  const crowns = [[-11.33, 12.26], [-9.83, 11.63], [-8.45, 10.16], [-7.56, 9.59], [-6.99, 8.27],
    [-6.23, 10.33], [-5.27, 11.36], [-4.6, 12.43], [-3.93, 13.11], [-3.61, 10.44], [-2.47, 11.16]];
  crowns.forEach(([x, y], i) => {
    const z = -4.26 + 0.06 * i;
    for (let j = 0; j < 8; j++) {
      const a = (j + random()) * TAU / 8, l = 0.67 + random() * 1.26;
      plants.leaf([x, y], a, l, l * 0.38, z + j * 0.018, [JADE, MINT, LEAF, DEEP][j % 4], 0.41);
    }
    if (i % 3 === 1) plants.vine(x, y, z + 0.15, 2.36, 0.39);
    if (i % 2 === 0) plants.flower(x, y, z + 0.18, 0.32);
  });
  plants.tuft(-9.01, 0, -4.16, 1.21, true);
};

// A second, older enclosure beyond the court, seen through the openings.
const ruin = (p, plants, random) => {
  for (const s of SIDES) {
    for (let i = 0; i < 8; i++) {
      const x = s * (6 + i * 4.3), z = -23 - 3 * random(), h = 2.4 + 8.5 * random();
      p.block(x, 0, z, 4.36, h, 3, FAR, "fine");
      p.block(x, h, z, 4.73, 0.4, 3.45, STONE, "fine");
      if (i % 2) p.block(x, h + 0.4, z, 1.57, 3, 1.57, SUN, "fine");
    }
    p.block(s * 11.6, 0, -8.7, 17.4, 2.02, 1.87, CLAY);
    p.block(s * 11.6, 2.02, -8.7, 17.4, 0.29, 2.14, SUN);
    p.block(s * 3.47, 0, -7.74, 1.73, 7.19, 1.45, STONE);
    p.block(s * 3.47, 7.19, -7.74, 2.09, 0.37, 1.78, CLAY);
    pier(p, s * 8.93, -7.55, 6.14, 1.66);
    course(p, s * 6.5, 6.14, -6.86, 2.09, 3.03, 0.8, 1.62, STONE, 18);
    p.trace(arc(s * 6.5, 6.14, 2.43, 3.4, 0, PI), -6.8, "seam");
    for (let i = 0; i < 3; i++) {
      pier(p, s * 13, -11 + i * 8, 8, 1.7);
      pier(p, s * 17, -11 + i * 8, 9.5, 1.7);
    }
    for (let i = 0; i < 5; i++) {
      const x = s * (4.39 + 0.98 * i);
      plants.tuft(x, 2.18, -7.9, random() * 1.46 + 0.59, i % 2 === 0);
      plants.tuft(x, 0.01, -6.97 + random() / 2, random() * 1.17 + 0.39, i === 2);
    }
    for (let i = 0; i < 5; i++) {
      const a = 0.17 + i * 0.61;
      plants.vine(s * (6.5 + 2.68 * Math.cos(a)), 6.26 + 3.52 * Math.sin(a), -6.47 + i * 0.083, 1.45 + random() * 3.28, 0.64);
    }
    plants.tuft(s * 3.5, 7.42, -7.59, 1.52, true);
    plants.vine(s * 3.51, 7.59, -6.03, s > 0 ? 2.41 : 4.83, 0.74);
    plants.tuft(s * 2.93, 0, -6.05, 1.28, true);
  }
  // The missing pieces leave an arc of sky above the keystone.
  for (const s of SIDES) {
    pier(p, s * 4.1, -8.44, 7.4, 1.42, CLAY);
    const a = s < 0 ? PI - 1.29 : 0, b = s < 0 ? PI : 0.76;
    course(p, 0, 7.4, -7.84, 3.51, 4.09, 1.03, 1.55, STONE, 12, a, b);
    course(p, 0, 7.4, -7.66, 3.41, 3.99, 0.24, 1.7, CLAY, 12, a, b);
    plants.tuft(s * 3.62, 9.93, -7.76, 1.07, false);
    plants.vine(s * 3.32, 10.36, -7.31, 2.9, 0.56);
  }
  plants.vine(-1.63, 11.82, -7.27, 2.17, 0.64);
  plants.vine(-1.08, 12.02, -7.44, 1.26, 0.48);
};

// A compass in the paving marks the spot where the traveller awakens.
const pavement = (p, plants, random) => {
  const cx = HALL.start;
  const tile = (a, b, z, d, tone) => p.face(tone, level([[a, z], [b, z], [b, z + d], [a, z + d]], TOP));
  for (let z = -10; z < 16; z += 2) {
    for (let x = -17 + (z % 4 ? 1.5 : 0); x < 17; x += 3) {
      const t = random();
      tile(x, x + 3, z, 2, t < 0.72 ? SUN : STONE);
      p.line(level([[x, z + 2], [x, z], [x + 3, z]], TOP + 0.001), "seam");
      if (random() < 0.27) p.line(level([[x, z + 0.49], [x + 0.42, z + 0.31], [x + 0.27, z + 0.22], [x + 0.88, z]], TOP + 0.001), "seam");
    }
  }
  for (const s of SIDES) {
    tile(8.7 * s, 9.18 * s, -8, 24, CLAY);
    p.block(s * 10.77, 0, 2, 1.76, 1.02, 23, STONE);
    p.block(s * 10.77, 1.02, 2, 2.03, 0.23, 23, SUN);
    for (let i = 0; i < 10; i++) {
      const z = i * 1.62 - 5.61;
      plants.tuft(s * 9.37, 0, z, 0.63 + 1.26 * random(), i % 3 === 0);
    }
    for (let i = 0; i < 15; i++) {
      const z = random() * 14 - 6, x = s * (8.91 - 1.66 * random()), w = 0.16 + random() * 0.42;
      if (Math.abs(z + 4) < 1 || Math.abs(z - 3) < 1) continue;   // leave the places for gifts clear
      p.block(x, TOP, z, w, w / 3, w * 0.58, STONE, "fine");
    }
  }
  const rim = r => level(arc(0, cx, r, r, 0, TAU, 64), TOP + 0.004);
  p.face(STONE, rim(3.21));
  p.strip(JADE, rim(3.23), rim(3.58));
  for (const r of [2.83, 3.12, 3.21, 3.58, 3.77]) p.line(rim(r), "fine");
  for (let i = 0; i < 32; i++) {
    const turn = i * TAU / 32;
    const at = (u, r) => [u * Math.cos(turn) + r * Math.sin(turn), TOP + 0.006, cx + r * Math.cos(turn) - u * Math.sin(turn)];
    p.face(GOLD, [at(0.13, 3.4), at(0, 3.28), at(-0.13, 3.4), at(0, 3.52)]);
    if (!(i % 2)) {
      p.face(i % 4 ? SUN : GOLD, [at(0, i % 4 ? 1.8 : 1.1), at(0.27, 2.31), at(0, 3.04), at(-0.27, 2.31)], "fine");
      p.line([at(0, 2.18), at(0, 2.74)], "seam");
    }
  }
  for (let i = 0; i < 94; i++) {
    const x = (random() - 0.5) * 18, z = random() * 16 - 6.28, a = random() * TAU;
    p.face(i % 3 ? BLOOM : LEAF, level(draw.almond([x, z], a, 0.11 + 0.27 * random(), 0.1), TOP + 0.007));
  }
};

// The sides of the temple survive up to the spring of the vault.
// Each bay stands beyond the walking space, framing the court.
const cloister = (drawOn, g, random) => {
  for (const s of SIDES) {
    const side = child(g, 9.88 * s, 0, 0);
    side.rotation.y = -PI / 2 * s;
    const p = drawOn(side), plants = garden(p, random);
    for (let i = 0; i < 3; i++) {
      const z = -6.73 + i * 6.44;
      pier(p, z * s, 0, 7.84, 1.62, STONE);
      if (i > 0) course(p, (z - 3.22) * s, 7.84, 0.84, 2.41, 2.87, 0.97, 1.5, STONE, 18);
    }
    // Raised wall on the outside, with a second layer of leafy sprays.
    p.block(0, 0, -3.09, 29, 3.61, 1.76, CLAY);
    for (let j = 0; j < 11; j++) {
      plants.tuft(1.91 * j - 9, 3.56, -2.31, random() * 2.36 + 1, j % 3 === 0);
    }
    for (const z of [-3.51, 2.93]) {
      for (let j = 0; j < 5; j++) {
        const a = (j + 0.5) * PI / 5;
        plants.vine(z * s + 2.71 * Math.cos(a), 7.84 + 3.03 * Math.sin(a), 1.07 + 0.09 * j, 2.47 + random() * 4.5, 0.85);
      }
    }
    p.finish();
  }
};

// A broad bowl on a narrow foot, made in courses like a turned pot.
const basin = (p, y, h, r, r2, tone) => {
  const base = level(arc(0, 0, r), y), rim = level(arc(0, 0, r2), y + h);
  p.strip(tone, base.slice(2), rim.slice(2));
  p.strip(SHADE, base.slice(0, 3), rim.slice(0, 3));
  p.face(tone, rim);
  p.line(base, "fine"); p.line(rim);
  for (const i of [0, 12]) p.line([base[i], rim[i]]);
};
const pool = (drawOn, g) => {
  const p = drawOn(g);
  basin(p, 0, 0.21, 1.22, 1.1, STONE);
  basin(p, 0.21, 0.31, 0.84, 0.66, JADE);
  basin(p, 0.52, 0.56, 0.66, 1.29, SUN);
  basin(p, 1.08, 0.11, 1.29, 1.33, GOLD);
  for (let i = 0; i < 9; i++) {
    const a = i * PI / 8;
    const at = (r, y, da) => [r * Math.cos(a + da), y, r * Math.sin(a + da)];
    p.face(MINT, [at(0.71, 0.53, 0), at(1.04, 0.8, 0.16), at(1.29, 1.05, 0), at(1.04, 0.8, -0.16)], "fine");
  }
  p.face(WATER, level(arc(0, 0, 1.2), 1.204), "fine");
  for (let i = 0; i < 4; i++) p.line(level(arc(0, 0, 0.77 + 0.11 * i, 0.77 + 0.11 * i, i * 2, i * 2 + 1.62), 1.22), "shine");
  for (let i = 0; i < 7; i++) {
    const a = i * PI / 8 + PI / 8;
    p.mark(i % 2 ? "peach" : BLOOM, draw.almond([0, 1.22], a, 0.75, 0.32), 0.1 + i * 0.01, "fine");
  }
  p.finish();
  const bud = child(g, 0, 1.74, 0.2), light = drawOn(bud);
  seed(light, 0, 0, 0, 0.32);
  light.trace(arc(0, 0, 0.49), 0.02, "gilt");
  light.finish();
  return k => { bud.position.y = 1.74 + k * 0.72; };
};

const tablets = (drawOn, g) => {
  const p = drawOn(g), stars = child(g, 0, 0, 0.32), sigils = drawOn(stars);
  p.block(0, 0, 0, 2.69, 0.28, 0.9, CLAY);
  for (const s of SIDES) {
    const x = s * 0.68;
    p.block(x, 0.28, 0, 1.17, 1.29, 0.44, SUN);
    p.mark(JADE, [[x - 0.48, 0.39], [x - 0.48, 1.18], [x, 1.49], [x + 0.48, 1.18], [x + 0.48, 0.39]], 0.24, "fine");
    p.trace([[x - 0.25, 0.55], [x + 0.25, 0.55]], 0.26, "gilt");
    p.trace(arc(x, 0.95, 0.26), 0.26, "gilt");
    if (s < 0) p.mark(GOLD, diamond(x, 0.95, 0.1, 0.19), 0.27);
    else p.trace([[x - 0.14, 1], [x, 0.81], [x + 0.14, 1]], 0.27, "gilt");
    sigils.mark(LIGHT, arc(x, 0.95, 0.23), 0);
    sigils.mark(JADE, diamond(x, 0.95, 0.09, 0.19), 0.01);
  }
  p.finish(); sigils.finish();
  return on => { stars.visible = on; };
};

const chime = (drawOn, g) => {
  const p = drawOn(g);
  for (const s of SIDES) pier(p, 0.94 * s, 0, 3.24, 0.32, JADE);
  p.block(0, 3.24, 0, 2.65, 0.23, 0.53, CLAY);
  p.mark(BLOOM, [[0.81, 3.36], [1.01, 3.52], [1.57, 2.11], [1.38, 2.28]], 0.39, "fine");
  p.mark(BLOOM, [[0.85, 3.5], [1.05, 3.56], [1.11, 2.52], [0.89, 2.21]], 0.4, "fine");
  seed(p, 0, 3.52, 0.27, 0.33);
  p.finish();
  const bell = child(g, 0, 3.23, 0), b = drawOn(bell);
  b.trace([[0, 0], [0, -2.53]], 0);
  b.mark(GOLD, arc(0, -1.02, 0.47), 0.01, "rim");
  b.mark(GOLD, [[-0.47, -1.02], [0.47, -1.02], [0.58, -1.49], [-0.58, -1.49]], 0.02);
  for (const s of SIDES) b.trace([[s * 0.47, -1.02], [s * 0.58, -1.49]], 0.03);
  b.mark(JADE, diamond(0, -1.11, 0.18, 0.32), 0.05, "fine");
  b.mark(GOLD, arc(0, -1.54, 0.68, 0.15), 0.04, "rim");
  b.mark(DEEP, arc(0, -1.58, 0.58, 0.09), 0.07);
  seed(b, 0, -1.69, 0.08, 0.19);
  b.mark(BLOOM, diamond(0, -2.31, 0.16, 0.39), 0.03, "fine");
  b.trace(arc(0, -1.04, 0.35, 0.36, PI * 0.63, PI), 0.07, "shine");
  b.finish();
  const sound = child(bell, 0, -1.3, 0.19), rings = drawOn(sound);
  for (const s of SIDES) {
    for (let i = 0; i < 2; i++) rings.trace(arc(0, 0, s * (0.71 + i * 0.11), 0.88, -0.58, 0.63), 0, "shine");
  }
  rings.finish();
  return (on, tilt) => { sound.visible = on; bell.rotation.z = tilt; };
};

// A handful of pale flecks, all carried by the same slow draft.
const pollen = (kit, group, random) => {
  const geo = new THREE.BufferGeometry(), seeds = [], points = new THREE.Float32BufferAttribute(new Float32Array(DUST.count * 18), 3);
  geo.setAttribute("position", points);
  for (let i = 0; i < DUST.count; i++) seeds.push([(random() - 0.5) * 17, random() * 9, (random() - 0.5) * 12, 0.018 + random() * 0.043]);
  const m = new THREE.Mesh(geo, kit.flat(LIGHT, { side: THREE.DoubleSide }));
  m.frustumCulled = false;
  group.add(m);
  const scatter = t => {
    let n = 0;
    for (const [x, y, z, r] of seeds) {
      const u = x + 0.81 * Math.sin(t * DUST.drift + y), v = y + 0.53 * Math.cos(t * DUST.drift + z) + 0.79;
      const shape = diamond(u, v, r, 1.64 * r);
      for (const i of [0, 1, 2, 0, 2, 3]) points.setXYZ(n++, ...shape[i], z);
    }
    points.needsUpdate = true;
  };
  scatter(0);
  return kit.reduceMotion ? () => {} : scatter;
};

const bounds = (g, x, z, w, d) => ({
  minX: g.position.x + x - w / 2, maxX: g.position.x + x + w / 2,
  minZ: g.position.z + z - d / 2, maxZ: g.position.z + z + d / 2,
});
const point = (g, x, z) => new THREE.Vector3(g.position.x + x, 0, g.position.z + z);
const target = (g, id, x, z, w, h, d) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
  m.position.set(x, h / 2, z);
  m.userData.sanctum = id;
  m.visible = false;
  g.add(m);
  return m;
};
const shadow = (kit, g, pts) => {
  const shade = kit.cast(pts.map(([x, y, z]) => [g.position.x + x, y, g.position.z + z]));
  kit.scene.add(shade);
  return shade;
};
const footprint = (x, z, w, d, h) => {
  const corners = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
  return [...level(corners, 0), ...level(corners, h)];
};

export const makeSanctum = (kit) => {
  const g = child(kit.scene, 0, 0, HALL.z), drawOn = paints(kit);
  const depth = HALL.south - HALL.north;
  kit.put(g, "sanctum", { label: "The overgrown Sanctum", size: [HALL.half * 2, 13, depth], can: "move" });
  const random = draw.seeded(GARDEN), p = drawOn(g), plants = garden(p, random);
  pavement(p, plants, random);
  ruin(p, plants, random);
  fig(p, plants, random);
  p.finish();
  cloister(drawOn, g, random);
  const slide = door(drawOn, g), drift = pollen(kit, g, random);
  const box = bounds(g, 0, HALL.north + depth / 2, HALL.half * 2, depth);
  const entry = point(g, 0, HALL.start), fox = point(g, -2.2, HALL.start - 0.35);
  const gate = { at: point(g, 0, HALL.door), step: point(g, 0, HALL.door + 1.3), hit: target(g, "gate", 0, HALL.door, 4.65, 6.84, 0.9) };
  const sites = { gate }, meshes = [gate.hit], obstacles = [], objects = {}, update = {};
  for (const [id, { x, z, w, h, d, step }] of Object.entries(SITES)) {
    const obj = child(g, x, 0, z), hit = target(obj, id, 0, 0, w + 0.26, h, d);
    objects[id] = obj;
    update[id] = { chime, tablets, pool }[id](drawOn, obj);
    sites[id] = { at: point(g, x, z), step: point(g, x, z + step), hit };
    meshes.push(hit);
    obstacles.push({ box: bounds(g, x, z, w, d) });
    if (id === "pool") shadow(kit, g, [...level(arc(x, z, 1.18), 0), ...level(arc(x, z, 1.32), 1.19)]);
    else if (id === "tablets") shadow(kit, g, footprint(x, z, w, d, 1.55));
    else {
      for (const s of SIDES) shadow(kit, g, footprint(x + s * 0.94, z, 0.39, 0.39, 3.42));
      shadow(kit, g, [[x - 1.32, 3.45, z], [x + 1.32, 3.45, z], [x + 0.61, 1.48, z], [x - 0.61, 1.48, z]]);
    }
  }
  for (const s of SIDES) {
    for (let i = 0; i < 3; i++) shadow(kit, g, footprint(s * 9.88, -6.73 + i * 6.44, 1.81, 1.81, 8.29));
    shadow(kit, g, footprint(s * 3.21, HALL.door - 0.22, 1.45, 1.69, 7.72));
  }

  let opened = 0, risen = 0, rang = false, bellTime = 0, first = true;
  const ring = t => { bellTime = t; };
  const frame = (dt, t, state, pos) => {
    const still = kit.reduceMotion || first;
    if (state.chime && !rang) ring(first ? -10 : t);
    rang = state.chime;
    const age = t - bellTime;
    update.chime(rang, still || !rang ? 0 : RING.tilt * Math.sin(age * RING.pace) * Math.exp(-age * RING.fall));
    update.tablets(state.tablets);
    risen = state.pool ? still ? 1 : Math.min(1, risen + dt) : 0;
    update.pool(THREE.MathUtils.smoothstep(risen, 0, 1));
    opened = state.gate ? still ? 1 : Math.min(1, opened + dt / ARCH.seconds) : 0;
    slide(THREE.MathUtils.smoothstep(opened, 0, 1));
    first = false;
    drift(t);
    // Keep a walker behind a shrine in view, even on a narrow screen.
    if (pos && !kit.editing) {
      for (const [id, obj] of Object.entries(objects)) {
        const { x, z } = sites[id].at;
        const behind = THREE.MathUtils.smoothstep(z - pos.z, 0, 1.54);
        const beside = THREE.MathUtils.smoothstep(Math.abs(pos.x - x), 1.02, 2.26);
        obj.scale.y = 1 - behind * (1 - beside) * 0.71;
      }
    }
  };
  return { group: g, entry, fox, meshes, sites, box, own: obstacles, obstacles, open: true, shut: () => true, down: () => HALL.down, frame, ring };
};

// No wall on the plain. Look straight through the aperture from either side.
export const makeThreshold = (kit) => {
  const g = child(kit.scene, 0, 0, PLAIN.z), k = PLAIN.scale;
  kit.put(g, "threshold", { label: "Lone door to the Sanctum", size: [6.8 * k, 8.8 * k, 1.53 * k], can: "move" });
  const arch = child(g, 0, 0, 0), drawOn = paints(kit), p = drawOn(arch), plants = garden(p, draw.seeded(GARDEN));
  arch.scale.setScalar(k);
  lintel(p);
  plants.vine(-2.39, 5.79, 0.69, 2.89, 0.67);
  plants.vine(-1.97, 6.67, 0.71, 1.29, 0.47);
  plants.tuft(-2.56, 0, 0.76, 1.17, true);
  plants.tuft(2.55, 0, 0.79, 0.8, false);
  p.finish();
  const shadows = [], obstacles = [];
  for (const s of SIDES) {
    obstacles.push({ box: bounds(g, s * 2.49 * k, 0, 1.29 * k, 1.28 * k) });
    shadows.push(shadow(kit, g, footprint(s * 2.49 * k, 0, 1.17 * k, 1.2 * k, 4.26 * k)));
    const lo = arc(0, 4.12, s * 1.95, 2.8, 0, PI / 2, 6);
    const hi = arc(0, 4.12, s * 3.13, 3.98, 0, PI / 2, 6);
    shadows.push(shadow(kit, g, [...lo, ...hi].flatMap(([x, y]) => SIDES.map(dir => [x * k, y * k, 0.54 * dir * k]))));
  }
  const at = point(g, 0, 0), step = point(g, 0, PLAIN.step);
  const hit = target(arch, "return", 0, 0, 5.24, 7.79, 1.42);
  kit.sinks(arch, g.position.z + k, shadows);
  return { group: g, meshes: [hit], obstacles, at, step, hit, frame: () => {} };
};
