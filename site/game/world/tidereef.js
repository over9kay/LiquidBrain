/* The Tide Halls look into a drowned city. Each arched light is cut into
   the wall of its own hall, so it travels with the hall in the editor.
   The long bells outside the glass and little pilot fish in the pools
   share the same forked tail. All of them rest for reduced motion. */
import * as THREE from "three";

/* tweak freely */
const ARCH = { rim: 0.16, stones: 13, lip: 0.09, offset: 0.065 }; // fractions of the opening's radius, then clearance from wall
const BELL = { fringe: 7, arms: 5, drift: 0.085, pace: 0.38 }; // scallops, trailing threads and the slow rise of a bell
const PILOTS = { deep: 1.12, speed: 0.26, count: 5, length: 0.72 }; // water to swim in, speed, shoal size and largest fish
const TOWERS = [[-0.8, 0.48], [-0.46, 0.32], [0.26, 0.26], [0.64, 0.56], [0.86, 0.39]]; // sideways and height in a window
const TAU = Math.PI * 2;

// Keep the washes of one drawing together, and all its pen strokes of a colour in a single stroke mesh.
const drawing = ({ flat, inkLine, lines }) => {
  const fills = new Map(), pens = new Map();
  const bucket = (map, color) => {
    if (!map.has(color)) map.set(color, []);
    return map.get(color);
  };
  const wash = (color, z, points) => {
    const list = bucket(fills, color);
    const triangles = THREE.ShapeUtils.triangulateShape(points.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const tri of triangles) for (const i of tri) list.push(...points[i], z);
  };
  const pen = (color, z, points) => {
    const list = bucket(pens, color);
    for (let i = 1; i < points.length; i++) list.push(...points[i - 1], z, ...points[i], z);
  };
  const finish = () => {
    const g = new THREE.Group();
    for (const [color, data] of fills) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(data, 3));
      g.add(new THREE.Mesh(geo, flat(color, { side: THREE.DoubleSide })));
    }
    for (const [color, data] of pens) g.add(lines(data, inkLine(color, 1.35, { over: 0, wob: 0.32, opacity: 0.9 })));
    return g;
  };
  return { wash, pen, finish };
};

const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const round = (x, y, r) => steps(12, t => [x + r * Math.cos(t * TAU), y + r * Math.sin(t * TAU)]);

const bell = (kit, h) => {
  const { wash, pen, finish } = drawing(kit);
  // A ribbed cap like a paper parasol, with a second smaller one visible inside it.
  const crown = (r) => steps(28, t => [-r * Math.cos(t * Math.PI), r * Math.sin(t * Math.PI) * 0.92]);
  const hem = steps(BELL.fringe * 6, t => [1 - 2 * t, -0.13 * Math.abs(Math.sin(t * BELL.fringe * Math.PI))]);
  wash("peach", 0, [...crown(1), ...hem.slice(1)]);
  wash("rose", 0.012, [...crown(0.7), [0, -0.09]]);
  pen(h.dark, 0.03, [...crown(1), ...hem.slice(1)]);
  for (const lean of [-0.7, -0.34, 0.28, 0.68]) {
    pen(h.dark, 0.032, steps(12, t => [lean * Math.sin(t * Math.PI / 2), 0.92 * Math.cos(t * Math.PI / 2)]));
  }
  for (let i = 0; i < BELL.arms; i++) {
    const a = i / (BELL.arms - 1) - 0.5;
    const thread = steps(24, t => [a * 1.46 + t * (0.38 + Math.sin(t * 7 + i) * 0.3), -0.08 - (2.24 - Math.abs(a) * 1.9) * t]);
    pen(i % 2 ? h.dark : h.pumice, 0.02, thread);
    wash("peach", 0.04, round(...thread.at(-1), 0.06));
  }
  for (const x of [-0.19, 0.13]) wash(h.dark, 0.04, round(x, 0.2, 0.058));
  return finish();
};

// x, y and z are at the foot of the opening. The crown springs from y + rise.
// The masonry, city and bell share local coordinates, even on the side walls.
export const makeReef = (kit, h, parent, bays) => {
  const bells = [];
  let specimen;
  for (const [index, [x, y, z, r, rise, side = 0]] of bays.entries()) {
    const seed = Math.round(x + z);
    const faded = (index + 1) % 3 === 0;
    const occupied = index === 0 || (index === bays.length - 1 && bays.length >= 4);
    const { wash, pen, finish } = drawing(kit);
    const top = rise / r, rim = ARCH.rim;
    const arch = (scale) => steps(ARCH.stones, t => [-scale * Math.cos(Math.PI * t), top + scale * Math.sin(Math.PI * t)]);
    const outline = s => [[-s, 0], ...arch(s), [s, 0]];
    const outside = arch(1 + rim), inside = arch(1);
    wash(h.deep, 0, outline(1 + rim));
    wash("sea-far", 0.02, outline(1));
    wash(faded ? "sea-far" : "sea-top", 0.032, [[-1, top * 0.32], ...inside, [1, top * 0.7], [0.68, top * 0.55], [0, top * 0.45]]);
    for (const [cx, height] of TOWERS) {
      if (kit.hash(seed, cx, 40) < 0.26) continue;
      const b = (top + 1) * height * (0.72 + kit.hash(seed, cx, 41) * 0.62), a = cx - 0.095, c = cx + 0.095;
      wash(h.side, 0.045, [[a, 0], [a, b], [cx, b + 0.18], [c, b], [c, 0]]);
      wash(h.dark, 0.056, [[cx, 0], [cx, b + 0.18], [c, b], [c, 0]]);
      pen(h.carve, 0.062, [[a + 0.04, b - 0.22], [a + 0.04, b - 0.05]]);
    }
    wash(h.iron, 0.07, [[-1, 0], [-1, 0.47], [-0.6, 0.31], [-0.21, 0.32], [0.33, 0.12], [0.84, 0.25], [1, 0.58], [1, 0]]);
    // The bands of the opening are picked out in pale stone on the light side.
    for (let i = 0; i < ARCH.stones; i++) {
      const face = [inside[i], outside[i], outside[i + 1], inside[i + 1]];
      wash(i === (ARCH.stones - 1) / 2 ? "peach" : i < ARCH.stones / 2 ? h.block : h.side, 0.08, face);
      pen(h.dark, 0.09, face.slice(0, 2));
    }
    for (const s of [-1, 1]) {
      const a = s * (1 + rim), b = s * (1 + rim + ARCH.lip);
      wash(h.block, 0.08, [[a, 0], [a, top], [s * 1.07, top], [s * 1.07, 0]]);
      for (const base of [top - 0.16, 0]) {
        const cap = [[b, base], [s, base], [s, base + 0.15], [b, base + 0.15]];
        wash(h.block, 0.094, cap);
        pen(h.dark, 0.102, [...cap, cap[0]]);
      }
      pen(h.water, 0.094, [[s * 0.59, top + 0.32], [s * 0.59 - 0.22, top - 0.42]]);
      // A branching red fan grows from the sill.
      if (s === 1 && index % 2 || s === -1 && index % 3 === 2) continue;
      for (let i = 0; i < 6; i++) {
        const branch = steps(9, t => [s * (0.77 + t * (i * 0.116 - 0.44) + 0.035 * Math.sin(7 * t)), 0.05 + t * (0.92 - 0.08 * Math.abs(i - 3))]);
        pen("rose", 0.098, branch);
        wash("peach", 0.103, round(...branch.at(-1), 0.025));
      }
    }
    // Some views catch only a crossing shoal. Its split tail repeats on the living fish in the hall.
    if (!occupied) for (let i = 0; i < 7; i++) {
      const fx = -0.65 + kit.hash(i, seed, 29) * 1.3, fy = (top + 1) * (0.55 + kit.hash(i, seed, 30) * 0.26);
      const d = (index % 2 ? 1 : -1) * (0.04 + kit.hash(i, seed, 32) * 0.055);
      wash(i ? h.iron : "peach", 0.074, [[fx - d, fy], [fx, fy + d * 0.46], [fx + d, fy], [fx + 1.7 * d, fy + 0.6 * d], [fx + 1.7 * d, fy - 0.6 * d], [fx + d, fy - 0.08 * d], [fx, fy - d * 0.46]]);
    }
    pen(h.carve, 0.105, outline(1 + rim));
    pen(h.dark, 0.105, outline(1));
    wash(h.block, 0.11, [[-1.28, 0], [1.28, 0], [1.12, -0.15], [-1.12, -0.15]]);
    pen(h.carve, 0.114, [[-1.28, 0], [1.28, 0]]);
    const bay = finish();
    bay.position.set(x + side * ARCH.offset, y, z + (side ? 0 : ARCH.offset));
    bay.rotation.y = side * Math.PI / 2;
    bay.scale.setScalar(r);
    parent.add(bay);
    if (!occupied) continue;
    specimen ??= bell(kit, h);
    const swimmer = specimen.clone(), height = 0.68 * top + 0.42;
    swimmer.scale.setScalar(Math.min(index ? 0.34 : 0.52, (height - 0.35) / 2.24));
    swimmer.position.set(index ? 0.19 : -0.09, height, 0.14);
    bay.add(swimmer);
    bells.push({ swimmer, height });
  }
  return (time) => {
    if (kit.reduceMotion) return;
    for (const [i, { swimmer, height }] of bells.entries()) {
      const a = time * BELL.pace + i;
      swimmer.position.y = height + BELL.drift * Math.sin(a);
      swimmer.rotation.z = Math.cos(a) * BELL.drift;
    }
  };
};

// Fish keep to the outer side of a pool so the float and wheel are always easy to see.
export const pilots = (kit, h, pool, x0, x1, z) => {
  const { wash, pen, finish } = drawing(kit);
  const mid = (x0 + x1) / 2, reach = (x1 - x0) * 0.5 - 2;
  for (let i = 0; i < PILOTS.count; i++) {
    const x = (i % 3) * 0.92 - 1.2, y = 0.23 * (i % 3) - Math.floor(i / 3) * 0.5;
    const p = (a, b) => [x + a * PILOTS.length, y + b * PILOTS.length];
    const fish = [p(0, 0), p(0.26, 0.16), p(0.52, 0.11), p(0.65, 0.33), p(0.59, 0.08), p(0.8, 0), p(1.13, 0.22), p(1, 0), p(1.17, -0.23), p(0.8, -0.04), p(0.38, -0.16)];
    wash(i ? h.pumice : "peach", 0, fish);
    pen(h.dark, 0.02, [...fish, fish[0]]);
    wash(h.dark, 0.025, round(...p(0.22, 0.015), 0.032));
  }
  const shoal = finish();
  pool.add(shoal);
  return (y, t) => {
    shoal.visible = y >= PILOTS.deep;
    if (!shoal.visible) return;
    const a = kit.reduceMotion ? 0.68 : t * PILOTS.speed;
    shoal.position.set(mid - Math.sin(a) * reach, y * 0.54 + 0.1 * Math.sin(3 * a), z + 0.38 * Math.sin(a));
    shoal.rotation.y = a;
  };
};
