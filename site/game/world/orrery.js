/* In the observatory. A blue sphere, a cradle for each of four loose planets,
   and a very small version of a place the wanderer has walked through.
   Lift a planet and choose a second to exchange them. The shape cut in each
   brass foot tells what belongs there, even without colour or sound. */
import * as THREE from "three";
import { makeRabbit } from "../characters.js";

/* tweak freely */
const PLACE = { x: -720, z: -2300 };   // centre of the round floor
const FLOOR = { x: 7.3, north: -1.65, south: 6.1, entry: 4, out: 5.2, r: 11 };   // half width, limits, landings and paving
const DOME = { r: 21, height: 24, ribs: 16, stars: 220 };   // size of the dome, number of ribs and of fixed stars
const GLOBE = { y: 10.1, z: -11.9, r: 4.65, speed: 0.13 };   // centre, radius, sway of the meridian and the little worlds
const RACK = { pitch: 3.17, y: 4.33, z: -5.15, lift: 1.15, step: 0.36 };   // distance between cradles, hover, depth, raised height and approach
const WORLDS = { x: 8.52, upper: 13.17, lower: 7.77, depth: 1.8, drift: 0.21 };   // the four neighbours around the open globe
const CHANGE = { flight: 0.78, open: 1.2, leap: 0.58, sway: 0.07 };   // seconds to swap, unfold and hop, idle bob
const RABBIT = { x: -0.83, y: 3.07, z: -3.2, size: 2.03, turn: -1.16 };   // on the little bridge between cradles
const MIXED = "2031", HOME = "0123";   // initial order, and the sun, ring, moon and star in their own seats
const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const LAYER = 0.016;   // keep the ink slightly above the wash

// The dome's blue enamel and the warm metals of the instrument, by day and night.
const COLOURS = {
  deep: "rock-dark", sky: "light-dark(#233e5d,#151934)", blue: "light-dark(#36627c,#233555)",
  blueGrey: "light-dark(#6593a5,#495d84)", dark: "light-dark(#1c2435,#0d1327)",
  gold: "light-dark(#e4ab65,#c88e59)", brass: "light-dark(#926555,#75506a)",
  straw: "light-dark(#fff0b5,#f5d490)", ivory: "light-dark(#fff9dc,#eceded)",
  amber: "light-dark(#ffcd6c,#eca858)", shell: "light-dark(#ee9980,#cf788f)",
  turquoise: "light-dark(#9cdecd,#6dbfbd)", plume: "light-dark(#c6b6f1,#b7a4e6)",
  sand: "ochre", slope: "ochre-dk", shadow: "lav", snow: "lav-lt",
};
const PLANETS = ["amber", "shell", "turquoise", "plume"];   // their different silhouettes carry the same clue as their colours

const around = (n, fn) => Array.from({ length: n }, (_, i) => fn(i * TAU / n, i));
const arc = (x, y, z, w, h, start = 0, span = TAU, n = 48) => Array.from({ length: n + 1 }, (_, i) => {
  const a = start + i * span / n;
  return [x + w * Math.cos(a), y + h * Math.sin(a), z];
});
const disc = (x, y, z, r, h = r, n = 36) => arc(x, y, z, r, h, 0, TAU, n).slice(0, -1);
const star = (x, y, z, r, rays = 4, waist = 0.36) => around(rays * 2, (a, i) => {
  const d = i % 2 ? r * waist : r;
  return [x + d * Math.cos(a), y + d * Math.sin(a), z];
});
const along = (points, z) => points.map(([x, y]) => [x, y, z]);
const roundFloor = (r, y, n = 80) => around(n, a => [r * Math.cos(a), y, r * Math.sin(a)]);
const socket = i => (i - 1.5) * RACK.pitch;

// Keep all the marks of a single ink together. Only the things that move
// separately need their own sheets, even the stars are one drawing.
const plate = (paint, parent, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group(), fills = new Map(), pens = new Map();
  parent.add(g);
  g.position.set(x, y, z);
  const batch = (map, key) => {
    if (!map.has(key)) map.set(key, []);
    return map.get(key);
  };
  const path = (points, ink = "rim", closed = false) => {
    const segs = batch(pens, ink);
    for (let i = 1; i < points.length; i++) segs.push(...points[i - 1], ...points[i]);
    if (closed) segs.push(...points.at(-1), ...points[0]);
  };
  // A convex face can lie in any plane. A cut-out with re-entrant corners faces south.
  const face = (points, colour, ink, cut = false) => {
    const positions = batch(fills, colour);
    if (cut) {
      const corners = points.map(([u, v]) => new THREE.Vector2(u, v));
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(corners, [])) positions.push(...points[a], ...points[b], ...points[c]);
    } else for (let i = 2; i < points.length; i++) positions.push(...points[0], ...points[i - 1], ...points[i]);
    if (ink) path(points.map(([u, v, w]) => [u, v, w + LAYER]), ink, true);
  };
  const finish = () => {
    for (const [key, positions] of fills) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      g.add(new THREE.Mesh(geometry, paint.fills[key]));
    }
    for (const [key, segments] of pens) g.add(paint.lines(segments, paint.pens[key]));
    return g;
  };
  return { path, face, finish };
};

// A half dome cut away on the visitor's side. Its ribs meet behind the
// instrument. The plumb lines and their beads can be seen through the hoops.
const hall = (paint, parent, hash) => {
  const p = plate(paint, parent), D = DOME;
  p.face(along([[-120, -60], [120, -60], [120, 100], [-120, 100]], -40), "sky");
  for (let i = 0; i < D.stars; i++) {
    const x = (2 * hash(i, 2, 15) - 1) * 44, y = 3 + hash(i, 3, 15) * 38;
    const r = 0.026 + 0.072 * hash(i, 19, 3);
    p.face(i % 12 ? disc(x, y, -30, r, r, 5) : star(x, y, -30, r * 2.8), i % 5 ? "ivory" : "gold", null, !(i % 12));
  }
  for (let i = 0; i <= D.ribs; i++) {
    const a = Math.PI * i / D.ribs;
    const radial = (r, h) => [Math.cos(a) * r, h, -Math.sin(a) * r];
    const rib = arc(0, 0, 0, D.r, D.height, 0, HALF, 24).map(([r, h]) => radial(r, h + 4));
    p.path(rib, "rib");
    p.path(rib.map(([x, y, z]) => [x * 0.987, y - 0.12, z * 0.987]), "draft");
    const drop = 1.2 + hash(i, 7, 91) * 8;
    const [x, y, z] = radial(D.r * 0.83, 16.8 - drop);
    p.path([[x, y + drop, z], [x, y, z]], "draft");
    p.face(star(x, y, z, 0.29), "gold", "thread", true);
    p.face(disc(x, y - 0.56, z, 0.1), "ivory");
  }
  // The brass gallery around the spring of the dome.
  const gallery = (r, h) => arc(0, 0, 0, r, r, 0, Math.PI, 96).map(([x, v]) => [x, h, -v]);
  for (const y of [0.26, 1.15, 3.81, 4.15, 5.96, 6.24, 16.8]) p.path(gallery(y > 10 ? D.r * 0.83 : D.r, y), y === 5.96 ? "glint" : "rib");
  const wall = gallery(D.r, 0);
  for (let i = 0; i < wall.length - 1; i++) {
    const [x, , z] = wall[i], [u, , w] = wall[i + 1];
    p.face([[x, -2, z], [u, -2, w], [u, 3.96, w], [x, 3.96, z]], "deep");
    p.path([[x, 4.12, z], [x, 5.96, z]], i % 3 ? "rib" : "glint");
  }
  p.face(roundFloor(40, -0.12), "deep");
  p.face(roundFloor(FLOOR.r, -0.026), "blue");
  p.face(roundFloor(FLOOR.r - 0.44, -0.019), "blueGrey");
  p.face(roundFloor(FLOOR.r - 0.7, -0.012), "blue");
  p.face(roundFloor(7.7, -0.004), "sand");
  for (const r of [2.4, 6.8, 7.02, 7.7, 9.5, 10.28, 10.55]) p.path(roundFloor(r, 0.003), r < 7.8 ? "rim" : "glint", true);
  for (let i = 0; i < 80; i++) {
    const a = i * TAU / 80, at = r => [Math.cos(a) * r, 0.007, Math.sin(a) * r];
    p.path([at(i % 5 ? 9.92 : 9.5), at(10.27)], "glint");
    if (i % 5 === 0) {
      p.path([at(2.4), at(6.8)], "floor");
      p.path([at(7.7), at(9.5)], "thread");
    }
  }
  // A pair of stargazers, each built from three nesting tubes. The bronze
  // counterweights hang down the other side of their pivots.
  for (const side of [-1, 1]) {
    const x = 10.02 * side, y = 3.74, z = -7.22;
    const at = (u, v, d) => [x + side * u, y + v, z + d];
    for (const s of [-1, 1]) {
      p.face([at(s * 0.13, 0, 0), at(s * 1.07, -y, 0), at(s * 0.75, -y, 0), at(-s * 0.11, 0, 0)], "brass", "rim");
      p.path([at(s * 1.08, -y, 0.09), at(s * 0.22, -0.51, 0.09)], "glint");
    }
    p.face([at(-0.2, 0, 0), at(-0.13, -2.13, 0), at(0.13, -2.13, 0), at(0.2, 0, 0)], "blueGrey", "rim");
    p.face(disc(x, y - 2.24, z + 0.04, 0.31), "gold", "rim");
    const tube = (start, end, r, colour) => {
      const alongTube = (u, v) => at(u * 0.8 - v * 0.6, u * 0.6 + v * 0.8, 0.11);
      p.face([alongTube(start, r), alongTube(end, r), alongTube(end, -r), alongTube(start, -r)], colour, "rim");
      p.path([alongTube(start, 0.5 * r), alongTube(end, 0.5 * r)], "thread");
    };
    tube(-1.82, -1.61, 0.23, "gold");
    tube(-1.61, -1.17, 0.14, "sky");
    tube(-1.17, 0.33, 0.22, "brass");
    tube(0.33, 1.7, 0.33, "gold");
    tube(1.7, 2.36, 0.43, "blueGrey");
    tube(2.36, 2.59, 0.52, "gold");
    p.face(disc(x, y, z + 0.18, 0.49), "gold", "rim");
    p.face(disc(x, y, z + 0.22, 0.29), "deep", "rim");
    p.face(star(x, y, z + 0.24, 0.24), "straw", null, true);
  }
  // Inlaid stars in the walkway. The centre is left unmarked for the visitor.
  for (const s of [-1, 1]) {
    const arrow = (u, v) => [s * u, 0.009, v];
    p.face([arrow(2.4, 0), arrow(4.4, 0.6), arrow(6.8, 0), arrow(4.4, -0.6)], "slope");
    p.path([arrow(2.4, 0), arrow(4.4, 0.6), arrow(6.8, 0), arrow(4.4, -0.6)], "floor", true);
    p.path([arrow(4.4, 0.45), arrow(4.4, -0.45)], "glint");
    p.path([arrow(3.35, 0), arrow(5.56, 0)], "glint");
  }
  // The lit stair back to the open air, descending toward the lens.
  const stair = (z, w, y) => [[-w, y, z], [w, y, z]];
  const z = FLOOR.out - 0.61;
  p.face([...stair(z, 1.38, 0.015), ...stair(z + 3.1, 1.9, 0.015).reverse()], "deep");
  for (let i = 0; i < 6; i++) {
    const d = i * 0.46;
    p.path(stair(z + d, 1.28 + d * 0.17, 0.035), "lit");
  }
  for (const side of [-1, 1]) {
    const u = side * 1.39, h = side * 1.94;
    p.path([[u, 0, z], [u, 0.8, z], [h, 0.24, z + 3], [h, 0, z + 3]], "heavy");
    p.face(disc(u, 0.84, z, 0.13), "amber", "rim");
  }
  p.finish();
};

// A chart on the face of the shutter. A very familiar pair of long ears
// can be made out among the stars, before their owner comes out.
const instrument = (paint, parent) => {
  const B = GLOBE, r = B.r;
  const sky = plate(paint, parent, 0, B.y, B.z);
  sky.face(disc(0, 0, 0, r + 0.6, r + 0.6, 96), "brass", "rim");
  sky.face(disc(0, 0, LAYER, r + 0.39, r + 0.39, 96), "deep", "glint");
  sky.face(disc(0, 0, 2 * LAYER, r + 0.09, r + 0.09, 96), "sky", "lit");
  for (let i = 0; i < 80; i++) {
    const a = i * TAU / 80, spoke = d => [d * Math.cos(a), d * Math.sin(a), 0.08];
    sky.path([spoke(r + (i % 5 ? 0.23 : 0.11)), spoke(r + 0.38)], "glint");
  }
  for (const side of [-1, 1]) {
    const x = side * (r + 1.12);
    sky.face([[x - 0.46, 0, 0], [x + 0.46, 0, 0], [x + 0.68, -B.y, 0], [x - 0.68, -B.y, 0]], "brass", "rim");
    for (const offset of [-0.31, 0.16]) sky.path([[x + offset, 0, 0.04], [x + offset, -B.y, 0.04]], "glint");
    sky.face(disc(x, 0, 0.06, 0.81), "gold", "rim");
    sky.face(disc(x, 0, 0.1, 0.46), "blue", "rim");
    sky.face(star(x, 0, 0.14, 0.36), "straw", null, true);
    for (let i = 0; i < 3; i++) {
      const w = 0.62 + 0.31 * i, y = 2.8 - B.y - i * 0.7;
      sky.face([[x - w, y, 0.06], [x + w, y, 0.06], [x + w, y - 0.68, 0.06], [x - w, y - 0.68, 0.06]], "gold", "rim");
    }
  }
  sky.finish();
  const cover = plate(paint, parent, 0, B.y, B.z + 0.14);
  cover.face(disc(0, 0, 0, r, r, 96), "blue");
  cover.face([...arc(0, 0, 0.03, r, r, -HALF, Math.PI), ...arc(0, 0, 0.03, r * 0.51, r, HALF - 0.02, -Math.PI + 0.04)], "sky", null, true);
  for (const k of [0.37, 0.78]) cover.path(disc(0, 0, 0.05, r * k, r, 72), "draft", true);
  for (let i = -2; i <= 2; i++) {
    const v = i * 1.54;
    cover.path(arc(0, v, 0.06, Math.sqrt(r * r - v * v), 0.54, Math.PI, Math.PI, 40), "draft");
  }
  const hare = [[-3.54, -0.5], [-2.89, -1.02], [-2.83, -0.04], [-1.6, 0.78], [-0.14, 0.55],
    [-1.84, 2.74], [0.85, 1.16], [0.23, 3.65], [1.73, 1.65], [2.67, 1.04], [3.18, 0.04],
    [1.93, -0.38], [1.19, -1.53], [2.37, -2.13], [-0.99, -2.36], [-2.89, -1.02]];
  cover.path(along(hare, 0.09), "thread");
  cover.path(along([hare[3], [-0.9, -0.79], [0.02, -1.38], hare[14]], 0.09), "thread");
  for (const [j, [x, y]] of [...hare.slice(0, -1), [-0.9, -0.79], [0.02, -1.38], [2.24, 0.67]].entries()) {
    cover.face(star(x, y, 0.12, j === 17 ? 0.29 : j % 3 ? 0.14 : 0.22), j === 17 ? "amber" : "ivory", null, true);
  }
  const hoop = plate(paint, parent, 0, B.y, B.z);
  // One side of each arm passes behind the sphere. The front sweeps out
  // a shallow ellipse, with small rivets on the eastward arm.
  for (const [d, k] of [[r + 2.7, 0.39], [r + 3.45, -0.33]]) {
    const ellipse = (a, off = 0) => {
      const u = d * Math.cos(a), v = d * 0.41 * Math.sin(a) + off;
      return [u * Math.cos(k) - v * Math.sin(k), u * Math.sin(k) + v * Math.cos(k), -Math.sin(a) * d * 0.44];
    };
    for (let j = 0; j < 80; j++) {
      const a = j * TAU / 80, b = (j + 1) * TAU / 80;
      hoop.face([ellipse(a), ellipse(b), ellipse(b, 0.14), ellipse(a, 0.14)], "brass");
      if (j % 10 === 0) {
        const [x, y, z] = ellipse(a, 0.07);
        hoop.face(disc(x, y, z + 0.035, 0.115, 0.115, 12), "straw", "rim");
      }
    }
    for (const offset of [0, 0.14]) hoop.path(around(80, a => ellipse(a, offset)), "glint", true);
  }
  return { shutter: cover.finish(), arm: hoop.finish() };
};

// The home world fits on a little oval of sand. Block faces are set separately
// so the avenue narrows as it climbs towards the cleft in the mountain.
const plain = (paint, parent) => {
  const p = plate(paint, parent, 0, GLOBE.y, GLOBE.z + 0.21);
  const relief = (points, z, tint, ink = "rim") => p.face(along(points, z), tint, ink, true);
  p.face(disc(0, 0, 0, GLOBE.r, GLOBE.r, 96), "turquoise");
  p.face(disc(-1.6, 2.31, 0.04, 0.93), "shell", "rim");
  const ring = disc(-1.6, 2.31, 0.09, 1.67, 0.21).map(([x, y, z]) => [x, y + 0.24 * (x + 1.6), z]);
  p.path(ring, "lit", true);
  p.face(disc(0, -1.66, 0.1, 4.12, 1.79), "brass", "rim");
  p.face(disc(0, -1.43, 0.12, 4.14, 1.67), "sand", "rim");
  relief([[-3.29, -0.5], [-2.12, 0.21], [-1.67, 1.14], [-1.08, 1.61], [-0.8, 1.26], [-0.51, 1.97], [0.48, 1.88], [0.93, 1.15], [2.12, 0.76], [2.41, -0.26], [3.67, -0.69]], 0.16, "snow");
  relief([[-0.51, 1.97], [0.48, 1.88], [0.93, 1.15], [2.12, 0.76], [2.41, -0.26], [3.67, -0.69], [0.71, -0.62], [-0.12, 0.06]], 0.19, "shadow");
  relief([[0.08, -0.57], [0.08, -0.08], [0.27, 0.21], [0.5, -0.08], [0.5, -0.57]], 0.24, "sky");
  for (let i = 0; i < 6; i++) {
    const k = i / 5, w = 0.14 + 0.24 * k, y = -0.85 - 1.76 * k, z = 0.31 + i * 0.13;
    for (const side of [-1, 1]) {
      const x = side * (0.42 + k * k * 0.83), h = 0.62 + k * 1.21 - (i % 2 ? 0.16 : 0);
      relief([[x, y], [x + w, y], [x + w + 0.61, y - 0.14], [x + 0.47, y - 0.14]], z, "slope", null);
      relief([[x - w / 2, y], [x - w / 2, y + h], [x + w / 2, y + h], [x + w / 2, y]], z + 0.02, "ivory");
      relief([[x + w / 2, y + h], [x + w, y + h + 0.08], [x + w, y + 0.12], [x + w / 2, y]], z + 0.05, "shadow");
    }
  }
  // The cottage and the small tree with the curling branches.
  relief([[-3.18, -1.33], [-3.18, -0.58], [-2.53, -0.02], [-1.88, -0.58], [-1.88, -1.33]], 0.33, "snow");
  relief([[-3.39, -0.64], [-2.53, 0.19], [-1.68, -0.64]], 0.39, "shell");
  relief([[-2.69, -1.33], [-2.69, -0.91], [-2.39, -0.91], [-2.39, -1.33]], 0.43, "gold");
  p.path(along([[2.71, -1.64], [2.62, -0.83], [2.42, -0.51], [2.52, -0.21]], 0.53), "rim");
  for (const s of [-1, 1]) {
    p.path(along([[2.62, -0.83], [2.62 + s * 0.54, -0.45], [2.62 + s * 0.54, -0.1]], 0.54), "rim");
    p.path(arc(2.62 + s * 0.34, -0.1, 0.54, s * 0.2, 0.19, 0, 4.5, 15), "rim");
  }
  p.face(disc(2.04, -0.18, 0.57, 0.18), "shell", "rim");
  return p.finish();
};

// Worlds carried around the plain. Each has a different horizon.
const companion = (paint, parent, i) => {
  const x = i % 2 ? WORLDS.x : -WORLDS.x, y = i < 2 ? WORLDS.upper : WORLDS.lower;
  const p = plate(paint, parent, x, y, GLOBE.z - WORLDS.depth);
  p.face(disc(0, 0, 0, 2.14), "gold", "rim");
  p.face(disc(0, 0, 0.02, 2.02), ["shell", "sky", "snow", "plume"][i], "rim");
  p.face(disc(-0.74, 0.91, 0.07, 0.53), "straw");
  p.face(disc(0, -0.75, 0.11, 1.75, 0.58), ["sand", "turquoise", "blue", "blueGrey"][i], "rim");
  if (i === 0) {
    // Tall chimneys and slender bridges above a desert.
    for (let j = 0; j < 5; j++) {
      const u = (j - 2) * 0.57, h = 0.48 - 0.15 * j + (j % 2) * 0.73;
      p.face(along([[u - 0.14, -0.85], [u - 0.14, h], [u + 0.14, h], [u + 0.14, -0.85]], 0.2), "ivory", "rim");
      if (j < 4) p.path(arc(u + 0.285, -0.47, 0.24, 0.285, 0.35, 0, Math.PI), "rim");
    }
  } else if (i === 1) {
    // A forest bent by a great wind.
    for (let j = 0; j < 5; j++) {
      const u = (j - 2) * 0.55, h = 1.48 - Math.abs(u) * 0.79;
      p.face(along([[u - 0.3, -0.89], [u - 0.14, h * 0.51], [u + 0.48, h], [u + 0.17, 0.06], [u + 0.19, -0.89]], 0.16 + j * 0.04), j % 2 ? "blueGrey" : "turquoise", "rim", true);
    }
  } else if (i === 2) {
    p.face(along([[-1.42, -0.82], [0.26, 1.38], [1.32, -0.81]], 0.16), "snow", "rim");
    p.face(along([[0.26, 1.38], [1.32, -0.81], [0.51, -0.81], [0.15, 0.51]], 0.19), "blueGrey", "rim");
    for (const u of [-0.62, 1.21]) p.face(disc(u, 0.44, 0.27, 0.56, 0.14), "ivory");
  } else {
    for (let j = 0; j < 3; j++) {
      const u = (j - 1) * 0.89, v = j === 1 ? 0.9 : 0.32;
      p.path([[u, -0.83, 0.16], [u, v, 0.16]], "rim");
      p.face(disc(u, v, 0.19, 0.47), "ivory", "rim");
      p.face(disc(u, v, 0.22, 0.25), "blue", "rim");
    }
  }
  return p.finish();
};

// Keep the silhouettes the same on the engravings, which are cut much smaller.
const emblem = (p, i, r, tint, ink) => {
  const discAt = s => disc(0, 0, 0, r * s);
  if (i === 0) {
    p.face(star(0, 0, 0, r, 9, 0.63), tint, ink, true);
    p.path(disc(0, 0, 0.04, r * 0.43), ink, true);
  }
  if (i === 1) {
    p.face(discAt(0.73), tint, ink);
    const band = disc(0, 0, 0.06, r * 1.2, r * 0.21).map(([x, y, z]) => [x, y - x * 0.31, z]);
    p.path(band, ink, true);
    p.path(band.map(([x, y, z]) => [x, y + 0.08, z]), ink, true);
  }
  if (i === 2) {
    const bow = arc(0, 0, 0, r, r, 0.9, TAU - 1.8);
    const cut = arc(Math.cos(0.9) * r * 2, 0, 0, r, r, Math.PI + 0.9, -1.8);
    p.face([...bow, ...cut.slice(1, -1)], tint, ink, true);
  }
  if (i === 3) {
    p.face(star(0, 0, 0, r, 4, 0.39), tint, ink, true);
    p.path(disc(0, 0, 0.05, r * 0.17, r * 0.17, 12), ink, true);
  }
};

const cradle = (paint, parent, i) => {
  const x = socket(i), z = RACK.z, p = plate(paint, parent, x, 0, z);
  const post = (width, y, height, colour, d) => {
    const a = width / 2;
    p.face([[-a, y, d], [-a, y + height, d], [a, y + height, d], [a, y, d]], colour, "rim");
  };
  post(2.74, 0, 0.23, "gold", 0.32);
  post(2.33, 0.23, 0.31, "brass", 0.26);
  post(1.34, 0.54, 2.16, "gold", 0.13);
  for (const k of [-1, 1]) p.path([[k * 0.48, 0.54, 0.18], [k * 0.48, 1.2, 0.18]], "rim");
  p.face(disc(0, 1.89, 0.23, 1.06), "gold", "rim");
  p.face(disc(0, 1.89, 0.26, 0.91), "deep", "rim");
  post(2.15, 2.89, 0.15, "brass", 0.07);
  p.path(arc(0, RACK.y, 0.05, 1.34, 1.34, Math.PI + 0.35, Math.PI - 0.7), "heavy");
  for (const s of [-1, 1]) p.face(disc(s * 1.26, RACK.y - 0.49, 0.07, 0.106), "straw", "rim");
  p.finish();
  const cut = plate(paint, parent, x, 1.89, z + 0.3);
  emblem(cut, i, 0.67, "blueGrey", "lit");
  cut.finish();
  const lit = plate(paint, parent, x, 1.89, z + 0.43);
  lit.face(disc(0, 0, -0.02, 0.92), "straw", "glint");
  emblem(lit, i, 0.67, PLANETS[i], "rim");
  const rays = plate(paint, parent, x, RACK.y, z);
  for (let j = 0; j < 12; j++) {
    const at = r => [r * Math.sin(j * TAU / 12), r * Math.cos(j * TAU / 12), 0.01];
    rays.path([at(1.16), at(j % 2 ? 1.27 : 1.46)], "lit");
  }
  // Lifting a planet uncovers a pair of opposed arrows on the empty seat.
  for (const side of [-1, 1]) {
    const y = -RACK.lift - 0.26 + 0.15 * side;
    rays.path([[-0.65 * side, y, 0], [0.65 * side, y, 0]], "lit");
    rays.path([[0.38 * side, y - 0.19, 0], [0.65 * side, y, 0], [0.38 * side, y + 0.19, 0]], "lit");
  }
  const planet = plate(paint, parent, x, RACK.y, z + 0.36);
  // A pale rim keeps the ring visible all the way round the little planet.
  if (i === 1) {
    planet.path(disc(0, 0, -0.05, 1.24, 0.27).map(([u, v, d]) => [u, v - u * 0.31, d]), "lit", true);
  }
  emblem(planet, i, 0.99, PLANETS[i], "rim");
  return { lit: lit.finish(), rays: rays.finish(), body: planet.finish() };
};

// The watch-bearer is waiting just above the wanderer's eye level.
// On accepting its gift, the two little cloaks leave a bright impression.
const reward = (paint, parent, rabbit) => {
  const B = RABBIT;
  const bridge = plate(paint, parent, 0, B.y, B.z);
  bridge.face(along([[-2.25, 0], [2.25, 0], [2.16, -0.22], [-2.16, -0.22]], 0.02), "gold", "rim");
  bridge.face(disc(B.x + 0.16, 0, 0.06, 0.79, 0.065), "brass");
  bridge.path(arc(0, -0.87, 0.04, 0.65, 0.69, 0, Math.PI), "glint");
  const plinth = bridge.finish();
  plinth.add(rabbit.group);
  const seal = plate(paint, plinth, 1.01, 0.87, 0.02);
  seal.face(disc(0, 0, 0, 0.92), "sky", "lit");
  for (const x of [-0.28, 0.26]) {
    const y = x < 0 ? -0.14 : 0.07;
    const cloak = along([[x - 0.26, y - 0.4], [x - 0.08, y + 0.06], [x + 0.09, y + 0.06], [x + 0.27, y - 0.4]], 0.07);
    const head = disc(x, y + 0.27, 0.07, 0.17);
    for (const shape of [head, cloak]) {
      if (x < 0) seal.face(shape, "straw");
      seal.path(shape, "lit", true);
    }
  }
  const halo = plate(paint, plinth, 1.01, 0.87, 0.03);
  for (let j = 0; j < 12; j++) {
    const a = j * TAU / 12, at = r => [r * Math.cos(a), r * Math.sin(a), 0.07];
    halo.path([at(1.02), at(j % 3 ? 1.13 : 1.28)], "lit");
  }
  return { plinth, seal: seal.finish(), halo: halo.finish() };
};

export const makeOrrery = (kit) => {
  const { scene, put, flat, inkLine, lines, reduceMotion, editing } = kit;
  const g = new THREE.Group();
  scene.add(g);
  g.position.set(PLACE.x, 0, PLACE.z);
  put(g, "orrery", { label: "The observatory of little worlds", size: [FLOOR.r * 2, DOME.height, FLOOR.r * 2], can: "move" });
  const point = (x, z) => new THREE.Vector3(g.position.x + x, 0, g.position.z + z);
  const box = { minX: g.position.x - FLOOR.x, maxX: g.position.x + FLOOR.x, minZ: g.position.z + FLOOR.north, maxZ: g.position.z + FLOOR.south };
  const entry = point(0, FLOOR.entry);
  const meshes = [];
  const touch = (id, x, y, z, width, height, depth) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), paint.fills.deep);
    m.userData.orrery = id;
    m.position.set(x, y, z);
    m.visible = false;
    meshes.push(m);
    g.add(m);
    return m;
  };
  // Only prepare colours at startup. They need to take on the current hour
  // even if the visitor's first sight of this room is at night.
  const pen = (key, width, opacity = 1) => inkLine(COLOURS[key], width, { over: 0.01, wob: 0.17, opacity });
  const paint = {
    lines,
    fills: Object.fromEntries(Object.entries(COLOURS).map(([k, v]) => [k, flat(v, { side: THREE.DoubleSide })])),
    pens: { rim: pen("dark", 1.64), thread: pen("straw", 1.12), lit: pen("ivory", 2), glint: pen("gold", 1.66),
      rib: pen("blueGrey", 1.76), draft: pen("blueGrey", 1.22, 0.78), floor: pen("brass", 1.1), heavy: pen("gold", 3.1) },
  };
  const rabbit = makeRabbit({ flat: kit.figure, reduceMotion });
  for (const m of rabbit.solids) if (!(m.geometry.parameters.radius < 0.03)) kit.pen.shell(m);
  rabbit.group.scale.setScalar(RABBIT.size);
  // Inside the dome only a short contact mark lies under the traveller.
  const contact = new THREE.Mesh(new THREE.CircleGeometry(0.52, 36), paint.fills.brass);
  contact.rotation.x = -HALF;
  contact.scale.y = 0.56;
  g.add(contact);
  let globe, cradles, worlds, avenue, prize, friend;
  const ensure = () => {
    if (globe) return;
    hall(paint, g, kit.hash);
    globe = instrument(paint, g);
    avenue = plain(paint, g);
    worlds = PLANETS.map((_, i) => companion(paint, g, i));
    cradles = PLANETS.map((_, i) => {
      const holder = cradle(paint, g, i);
      holder.hit = touch("orb" + i, socket(i), 3.35, RACK.z + 0.3, RACK.pitch - 0.08, 6.24, 0.61);
      return holder;
    });
    prize = reward(paint, g, rabbit);
    friend = touch("rabbit", 0, RABBIT.y + 0.87, RABBIT.z, 4.18, 2.45, 1.21);
    touch("exit", 0, 0.15, FLOOR.out, 3.4, 0.44, 1.55);
    return true;
  };

  let held = -1, swap = null, age = Infinity, hop = Infinity;
  const use = (id, state) => {
    if (state.seen) {
      if (id === "rabbit") { hop = 0; return "rabbit"; }
      return;
    }
    const i = PLANETS.findIndex((_, n) => id === "orb" + n);
    if (i < 0 || swap) return;
    if (held === i) { held = -1; return "swap"; }
    if (held < 0) { held = i; return "lift"; }
    const before = state.orbs || MIXED, after = before.split("");
    [after[held], after[i]] = [after[i], after[held]];
    swap = { first: held, before, t: 0 };
    state.orbs = after.join("");
    held = -1;
    if (state.orbs === HOME) {
      state.seen = true;
      age = 0;
      return "reveal";
    }
    return after[i] === String(i) || after[swap.first] === String(swap.first) ? "match" : "swap";
  };
  const frame = (dt, t, state = {}, walker) => {
    if (!scene.visible) { held = -1; swap = null; age = hop = Infinity; return; }
    ensure();
    contact.visible = !!walker && !editing;
    if (walker) contact.position.set(walker.x - g.position.x, 0.026, walker.z - g.position.z);
    const seen = !!state?.seen, layout = seen ? HOME : state?.orbs || MIXED;
    const a = reduceMotion ? 0 : t * GLOBE.speed;
    const still = reduceMotion || editing;
    if (swap && (still || (swap.t += dt) >= CHANGE.flight)) swap = null;
    const blend = swap ? THREE.MathUtils.smoothstep(swap.t, 0, CHANGE.flight) : 1;
    const rise = seen ? still ? 1 : THREE.MathUtils.smoothstep(age += dt, CHANGE.flight, CHANGE.flight + CHANGE.open) : 0;
    for (let i = 0; i < cradles.length; i++) {
      const { hit, lit, body, rays } = cradles[i];
      hit.userData.off = seen || !!swap;
      hit.userData.lifted = held === i;
      lit.visible = (swap ? swap.before : layout)[i] === String(i);
      const slot = layout.indexOf(String(i)), from = swap ? swap.before.indexOf(String(i)) : slot;
      const up = slot === held || (swap && from === swap.first);
      const high = up ? RACK.lift * (swap ? 1 - blend : 1) : 0;
      const bow = swap && from !== slot ? Math.sin(Math.PI * blend) * (up ? 1.5 : -0.18) : 0;
      body.position.x = THREE.MathUtils.lerp(socket(from), socket(slot), blend);
      body.position.y = RACK.y + high + bow + (still ? 0 : Math.sin(7 * a + i) * CHANGE.sway);
      rays.visible = slot === held;
      rays.position.copy(body.position);
      body.visible = rise < 1;
      body.scale.setScalar(1 - rise);
      const world = worlds[i];
      world.visible = rise > 0;
      world.scale.setScalar(rise);
      world.position.y = (i < 2 ? WORLDS.upper : WORLDS.lower) + (still ? 0 : Math.sin(a * 2 + i) * WORLDS.drift);
    }
    // The hoops fall away behind the worlds so the road home is uninterrupted.
    globe.arm.rotation.z = Math.sin(a) * 0.14 + rise * 0.19;
    globe.arm.position.z = GLOBE.z - rise * (GLOBE.r + WORLDS.depth);
    globe.arm.scale.setScalar(1 + rise * 0.25);
    globe.shutter.visible = rise < 1;
    globe.shutter.scale.x = 1 - rise;
    avenue.visible = rise > 0;
    avenue.scale.x = rise;
    prize.plinth.visible = rise > 0;
    prize.plinth.position.y = RABBIT.y - (1 - rise) * 1.1;
    friend.userData.off = !prize.plinth.visible;
    if (!seen) return;
    const jump = still || hop >= CHANGE.leap ? 0 : Math.sin(Math.PI * Math.min(1, (hop += dt) / CHANGE.leap));
    rabbit.group.position.set(RABBIT.x, 0.04 + 0.58 * jump, 0);
    rabbit.group.rotation.y = RABBIT.turn + (state.gift ? -1.73 : 0);
    rabbit.update(dt, t, false, 0, 0, 0);
    prize.halo.visible = !state.gift;
    prize.seal.scale.setScalar(state.gift ? 0.66 : 1);
    prize.seal.position.y = state.gift ? 0.62 : 0.9 + (still ? 0 : Math.sin(9 * a) * CHANGE.sway);
  };
  if (editing) ensure();
  return { box, own: [], entry, meshes, ensure, use, frame, dark: true, shut: () => true,
    step: id => id === "exit" ? point(0, FLOOR.out) : id === "rabbit" ? point(0, 0) : point(socket(Number(id.slice(-1))) * RACK.step, 0),
  };
};
