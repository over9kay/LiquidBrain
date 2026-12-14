/* The Wind Ruins' hanging gardens. The wind works a mill above the gate.
   Out beyond the crossings its sisters hang in the air with their stairs
   curling away underneath. Everything here belongs to the island's drawing.
   Its floors, the walker’s way and the two great vanes stay in island.js. */
import * as THREE from "three";

// The mill above the lintel. Its sails quicken with the same gusts as the wind plates.
const MILL = { radius: 7.3, height: 18.1, sails: 7, turn: 48, gust: 2.8 };
// The other mills, [east, south, height above the court, radius, turn toward the wind].
// The near two hang over the two stray stones north of the crossings.
const OUTLYING = [[-84, -62, 28, 17, -0.5], [98, -52, 23, 16, -0.65], [-174, -84, 11, 12, -0.42], [173, -90, 8, 13, -0.45]];
// The stairs wrap around empty air. A flight has a break where its far side fell away.
const STAIR = { count: 29, arc: 1.24, radius: 0.94, rise: 0.103, width: 0.27, thick: 0.064 };
const ABOVE = 0.24;   // how far up the warm air the gardens come into view, under the island's overhang
// The garden beds on either side of the mill, [angle on the drum in degrees, height, size].
const BEDS = [[-57, 20, 1.22], [-28, 13, 1], [29, 15, 1.14], [56, 9.5, 0.86]];
// The gardens' palette. Verdigris on the leaves, bronze on the metal,
// and the deep blue of the stone seen through the openings.
const LEAF = "light-dark(#74b3a5,#28676d)";
const PALE = "light-dark(#bbd895,#518d86)";
const METAL = "light-dark(#dfad61,#bb8853)";
const DEEP = "light-dark(#54758e,#212745)";
const BED = { spread: 0.94, fronds: 9, drop: [5, 9, 6] };   // the crown and the length of its three trails
const SHELL = { x: 11.2, y: 11.6, z: -10.9, size: 0.92, hang: 5.2 };   // the basket above the dial, relative to the terrace
const TURN = Math.PI * 2;
const round = (count, point) => Array.from({ length: count }, (_, i) => point(TURN * i / count, i));

export const makeWindGardens = ({ kit, high, top, dome, columns, slabs, stair, pieces, arch, plan }) => {
  const { flat, inkLine, lines, hash, reduceMotion } = kit;
  const ink = inkLine("ink", 1.6, { over: 0.02, wob: 0.55 });
  const materials = new Map();
  // One mesh per wash and one drawing of lines, even for hundreds of leaves.
  const drawing = () => {
    const strokes = [], faces = new Map();
    const line = (points) => {
      for (let i = 1; i < points.length; i++) strokes.push(...points[i - 1], ...points[i]);
    };
    const face = (color, points, rim = true) => {
      if (!faces.has(color)) faces.set(color, []);
      const positions = faces.get(color);
      for (let i = 2; i < points.length; i++) positions.push(...points[0], ...points[i - 1], ...points[i]);
      if (rim) line([...points, points[0]]);
    };
    const finish = (group) => {
      for (const [color, positions] of faces) {
        if (!materials.has(color)) materials.set(color, flat(color, { side: THREE.DoubleSide }));
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        group.add(new THREE.Mesh(geo, materials.get(color)));
      }
      const pen = lines(strokes, ink, { sub: 0.22 });
      pen.frustumCulled = true;
      group.add(pen);
    };
    return { line, face, finish };
  };
  const { line, face, finish } = drawing();
  const garden = new THREE.Group();
  high.add(garden);

  // Almond leaves grow in pairs on long, drooping stems. Seed pods
  // trail downwind of the basket and give a little warmth at night.
  const foliage = (x, y, z, size) => {
    const leaf = ([a, b, c], dx, dy, wide, color) => {
      const at = (u, w) => [a + size * (dx * u - dy * w), b + size * (dy * u + dx * w), c + size * u * 0.22];
      face(color, [at(0, 0), at(0.35, wide), at(0.7, wide * 0.84), at(1, 0), at(0.64, -wide), at(0.28, -wide * 0.78)]);
    };
    for (let i = 0; i < BED.fronds; i++) {
      const s = 2 * i / (BED.fronds - 1) - 1, high = 1 - s * s;
      leaf([x + s * size * BED.spread, y, z + size * i * 0.055], 0.84 + s * 2.2, 0.44 + high * (1.1 + hash(i, x, 12) * 2), 0.18, i % 3 ? LEAF : PALE);
    }
    for (const [j, leaves] of BED.drop.entries()) {
      const count = leaves - Math.floor(hash(j, x, 32) * 3);
      const stem = [[x, y, z]];
      for (let i = 0; i <= count; i++) {
        const s = i / count, bend = Math.sin(i * 0.83 + j * 2.3);
        const p = [x + size * ((j - 1) * 1.36 + s * s * 1.7 + bend * 0.31), y - i * size * 0.72, z + size * (0.62 + 0.12 * j + s * 0.44)];
        stem.push(p);
        const length = 1.3 - s * 0.74;
        if (i < count) leaf(p, length * (i % 2 ? 1 : -0.72), -length * 0.76, 0.22, i % 3 === 1 ? PALE : LEAF);
        else leaf(p, 0.26, -0.8, 0.28, "rose");
      }
      line(stem);
    }
  };
  // A stone cornice with a bronze rib. The ribs of the towers are
  // separate rings, so they read as solid even from the walk far below.
  const ledge = (x, y, z, radius, depth, sides = 12) => {
    const rim = (r, h) => round(sides, a => [x + r * Math.cos(a), y - h, z + r * Math.sin(a)]);
    const upper = rim(radius, 0), lip = rim(radius, depth * 0.22), low = rim(radius * 0.68, depth);
    face("lav-lt", upper);
    face("lav", low);
    line([...lip, lip[0]]);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      face(METAL, [upper[i], upper[j], lip[j], lip[i]], false);
      face(i < sides / 4 || i > sides * 0.75 ? "lav" : "lav-lt", [lip[i], lip[j], low[j], low[i]], false);
    }
  };
  const plant = (x, y, z, size) => {
    ledge(x, y, z, size * 2.65, size * 1.65);
    foliage(x, y, z + size * 2.15, size);
  };

  // Folded cloth stretched between a spar and its stay. One drawing of
  // the mill is shared by all the moving parts, on their own axles.
  const sails = drawing(), rotor = new THREE.Group();
  for (let i = 0; i < MILL.sails; i++) {
    const a = i * TURN / MILL.sails;
    const out = (r, across, z = 0) => [r * Math.cos(a) - across * Math.sin(a), r * Math.sin(a) + across * Math.cos(a), z];
    sails.face(METAL, [out(0, -0.016), out(1, -0.016), out(1, 0.016), out(0, 0.016)]);
    sails.face("rose", [out(0.24, 0), out(0.98, 0), out(0.8, 0.4, -0.08), out(0.48, 0.26, -0.12)]);
    sails.face("peach", [out(0.24, 0, 0.01), out(0.98, 0, 0.01), out(0.8, 0.4, -0.072)]);
    sails.line([out(0.88, 0), out(0.75, 0.35, -0.055)]);
    sails.line([out(0.8, 0.4, -0.08), out(0.9 * Math.cos(TURN / MILL.sails), 0.9 * Math.sin(TURN / MILL.sails))]);
  }
  for (const [r, z, color] of [[0.185, 0.02, METAL], [0.12, 0.04, DEEP], [0.07, 0.06, "peach"]]) {
    sails.face(color, round(20, a => [r * Math.cos(a), r * Math.sin(a), z]));
  }
  sails.finish(rotor);
  const wheels = [];
  const mill = (x, y, z, r, turn) => {
    const spindle = new THREE.Group(), wheel = rotor.clone();
    spindle.position.set(x, y, z);
    spindle.rotation.y = turn;
    spindle.scale.setScalar(r);
    spindle.add(wheel);
    garden.add(spindle);
    wheel.rotation.z = x * 0.1;
    wheels.push({ wheel, pace: MILL.radius / r });
  };
  const cx = dome.x, front = dome.z + dome.r, height = top + MILL.height;
  // A deep round window over the gate, with a double surround of stone.
  for (const [r, z, color] of [[1.14, 0.3, "lav-lt"], [1.085, 0.34, METAL], [1.04, 0.38, DEEP]]) {
    face(color, round(48, a => [cx + MILL.radius * r * Math.cos(a), height + MILL.radius * r * Math.sin(a), front + z]));
  }
  mill(cx, height, front + 1.5, MILL.radius, 0);
  // String courses and deep vertical reveals follow the fourteen faces of the drum.
  const around = (angle, h, out) => {
    const r = dome.r * (1.04 - h / dome.drum * 0.04) + out;
    return [cx + Math.sin(angle) * r, top + h, dome.z + Math.cos(angle) * r];
  };
  for (let i = -7; i < 7; i++) {
    const a = (i - 0.5) * TURN / 14, b = a + TURN / 14;
    const at = (u, h, out = 0.09) => around(a, h, out).map((v, j) => v * (1 - u) + around(b, h, out)[j] * u);
    for (const [h, thick, color] of [[0.44, 0.38, "lav"], [dome.drum - 2, 1.25, "lav-lt"], [dome.drum - 1.5, 0.3, METAL]]) {
      const d = color === METAL ? 0.18 : 0.11;
      face(color, [at(0, h, d), at(1, h, d), at(1, h + thick, d), at(0, h + thick, d)]);
    }
    if (i === 0) continue;
    for (const u of [0.26, 0.5, 0.74]) {
      if (Math.abs(i) === 1 && Math.abs(i + u - 0.5) < 1) continue;
      const w = 0.055;
      face(DEEP, [at(u - w, 4), at(u + w, 4), at(u + w, 21), at(u, 22.8), at(u - w, 21)]);
      line([at(u - w * 1.6, 3.6), at(u - w * 1.6, 21.3), at(u, 23.8), at(u + w * 1.6, 21.3), at(u + w * 1.6, 3.6)]);
    }
  }
  for (const [a, h, size] of BEDS) {
    const [x, y, z] = around(THREE.MathUtils.degToRad(a), h, 0.95);
    plant(x, y, z, size);
    for (const side of [-1, 1]) line([[x + side * size * 2.2, y, z], [x, top + dome.drum - 1.4, z]]);
  }
  {
    const x = cx + SHELL.x, y = top + dome.drum + SHELL.y, z = dome.z + SHELL.z;
    plant(x, y, z, SHELL.size);
    for (const side of [-1, 1]) line([[x + side * SHELL.size * 2.4, y, z], [x, y + SHELL.hang, z]]);
  }

  // Two long curls of broken stairs above the strays. The undersides of
  // the treads catch the shade, their top edges catch the light.
  for (const [x, z, h, r, turn] of OUTLYING) {
    const y = top + h, floor = y - r * 1.12;
    mill(x, y, z, r, turn);
    ledge(x, floor, z - r * 0.3, r * 0.46, r * 0.26);
    const back = z - r * 0.42;
    face("lav-lt", [[x - r * 0.11, floor, back], [x + r * 0.11, floor, back], [x + r * 0.046, y, back], [x - r * 0.046, y, back]]);
    line([[x, y, back], [x, y, z]]);
    foliage(x, floor, z + r * 0.15, r * 0.2);
    const S = STAIR, da = S.arc * TURN / S.count;
    for (let i = 0; i < S.count; i++) {
      if (i === 11 || i === 12 || i === 24) continue;
      const radius = S.radius - 0.54 * i / S.count;
      const step = (a, offset) => [x + (radius + offset) * r * Math.cos(a), floor + (i - S.count) * r * S.rise, z + (radius + offset) * r * Math.sin(a)];
      const a = i * da, b = a + da;
      const above = [step(a, 0), step(a, S.width), step(b, S.width), step(b, 0)];
      const below = above.map(([u, v, w]) => [u, v - S.thick * r, w]);
      face("lav-lt", above);
      face("lav", below);
      for (let j = 0; j < 4; j++) {
        const next = (j + 1) % 4;
        face(j === 1 ? "lav-lt" : "lav", [above[j], above[next], below[next], below[j]], false);
      }
    }
  }

  // The beam and the broken columns support the gardens at the landing.
  columns.forEach(([x, z, h], i) => {
    const y = top + h - 0.48;
    ledge(x, y, z, 2.25, 0.9, 8);
    ledge(x, top + 0.95, z, 1.94, 0.88, 8);
    if (i > 1) foliage(x, y + 0.46, z + 1.65, i === 5 ? 0.74 : 1.42);
  });
  const [[xa, za, ha], [xb, zb]] = columns;
  const pot = [(xa + xb) * 0.5, top + ha - 6, (za + zb) * 0.5];
  plant(...pot, 1.28);
  for (const s of [-1, 1]) line([[pot[0] + s * 2.9, pot[1], pot[2]], [pot[0] + s * 4, top + ha, pot[2]]]);
  foliage(xa, top + ha + 2, za + 2.45, 1.35);
  for (const s of [-1, 1]) {
    const x = arch.x + s * arch.half, y = top + arch.post;
    ledge(x, y, arch.z, arch.thick, 0.9, 8);
    foliage(x, y, arch.z + arch.thick, 0.88);
  }
  // A few cascades over the lip; none pass in front of the hanging stair.
  for (const i of [7, 8, 10, 11]) {
    const [x, z] = plan[i];
    foliage(x, top, z + 0.38, 1.38);
  }
  for (const piece of pieces) {
    if (piece.z !== 2 || piece.vane) continue;
    const [x, z] = piece.plan.reduce((a, b) => a[1] > b[1] ? a : b);
    foliage(piece.x + x, piece.top - 0.34, piece.z + z, 0.41);
  }
  // Bronze nosings on the stair, and a small sun cut into each riser.
  for (const slab of slabs) {
    const z = slab.z + stair.deep / 2 + 0.02, x = slab.x, y = slab.top;
    const half = stair.wide / 2;
    face(METAL, [[x - half, y, z], [x + half, y, z], [x + half, y - 0.16, z], [x - half, y - 0.16, z]]);
    face("peach", round(14, a => [x + 0.21 * Math.cos(a), y - 0.58 + 0.21 * Math.sin(a), z]));
    for (const s of [-1, 1]) line([[x + s * 0.4, y - 0.58, z], [x + s * (half - 0.4), y - 0.58, z]]);
  }
  finish(garden);
  return (dt, gust, eye) => {
    // At ground level keep the silhouette against the planet simple.
    garden.visible = eye.y > top * ABOVE;
    if (!garden.visible || reduceMotion) return;
    const angle = TURN / MILL.turn * (1 + gust * MILL.gust) * dt;
    for (const { wheel, pace } of wheels) wheel.rotation.z -= angle * pace;
  };
};
