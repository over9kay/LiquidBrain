/* The Silent Harbour. The square has a fruit stand on one side and a
   fishmonger on the other. Further up the street two tall mills still
   turn. Someone draws back a curtain as the traveller goes by. */
import * as THREE from "three";
import { draw } from "./flora.js";

/* The roofs and sails are the colours of the little port seen from below. */
const TILE = "light-dark(#c37561, #814862)";     // clay roof and striped awning
const GOLD = "light-dark(#e4ac61, #e6b270)";     // brass lintels and weather vanes
const CANVAS = "light-dark(#fff2d6, #acaaca)";   // cloth of the sails
const BLUE = "light-dark(#43868a, #33516b)";     // shutters, gourds and the oldest roofs
const DARK = "light-dark(#365261, #212842)";     // a door or unlit window
const WARM = "light-dark(#ffd570, #ffe59d)";     // light in a room
const LEAF = "light-dark(#a6cb91, #627f7c)";     // sunlit side of a leaf
const SHADE = "lav";                            // cool, shaded side of the wall
const TAU = Math.PI * 2;
const ROWS = [0, -14, -26, -38];   // market, first and second mills, the two watchtowers
const HOUSES = 11.25;             // distance from the middle of the street
const WALL = { half: 2.45, deep: 2.05, jut: 0.28 };   // the rectangular houses, and how far their upper rooms project
const MILL = { radius: 2.34, wings: 4, reach: 4.65, pace: 0.19 };   // the tower, cloth sails, length and speed in radians per second
const LAMPS = { near: 13.2, reach: 8.6, lag: 2.8 };    // how close on the street and how far along it a window comes alight, delay across the street
const WATCH = { street: -14, near: 15, far: 21, hide: 4, seconds: 2.6 };    // where the figure stands, when to flee, reappear and vanish, time to turn the corner
const CUT = { lane: 5.1, side: 8.23, keep: 5.9, start: 0.41, end: -2.13 };    // from the avenue to the alley, extra room on the avenue, when a house folds out of sight
const LIFT = 0.028;   // how far one coat of paint stands clear of another

const arc = (x, y, w, h = w, from = 0, to = TAU, n = 16) => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + (to - from) * i / n;
  return [x + w * Math.cos(a), y + h * Math.sin(a)];
});
const plane = (x, z, turn = 0) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return ([u, y], layer = 0) => [x + c * u + s * layer * LIFT, y, z - s * u + c * layer * LIFT];
};

// One mesh per wash and two weights of pen across an entire row. Separate
// batches for the sails and panes let them turn and catch the light independently.
const drawing = (kit, group, coat, pens) => {
  const washes = new Map(), firm = [], fine = [];
  const face = (tone, pts) => {
    if (!washes.has(tone)) washes.set(tone, []);
    const a = washes.get(tone);
    for (let i = 2; i < pts.length; i++) a.push(...pts[0], ...pts[i - 1], ...pts[i]);
  };
  const line = (pts, detail = false) => {
    const ink = detail ? fine : firm;
    for (let i = 1; i < pts.length; i++) ink.push(...pts[i - 1], ...pts[i]);
  };
  const loop = (pts, detail) => line([...pts, pts[0]], detail);
  const panel = (at) => {
    const path = (pts, k = 1) => pts.map(p => at(p, k));
    return {
      line: (pts, k, detail = true) => line(path(pts, k), detail),
      paint: (tone, pts, k = 1, detail = true) => {
        face(tone, path(pts, k));
        loop(path(pts, k + 0.15), detail);
      },
    };
  };
  // The upper walls can lean out from the lower ones, like a ship at sea.
  const storey = (x, low, high, w, d, tone, lean = 0) => {
    const corners = (a, y) => [[a - w, y, d], [a + w, y, d], [a + w, y, -d], [a - w, y, -d]];
    const base = corners(x, low), top = corners(x + lean, high);
    face(tone, top);
    face(SHADE, base);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face(i === 1 || i === 2 ? SHADE : tone, [base[i], base[j], top[j], top[i]]);
      line([base[i], top[i]]);
    }
    loop(base); loop(top);
  };
  const finish = () => {
    const meshes = new Map();
    for (const [tone, list] of washes) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(list, 3));
      if (tone === SHADE) geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, coat(tone));
      meshes.set(tone, mesh);
      group.add(mesh);
    }
    if (firm.length) group.add(kit.lines(firm, pens.firm));
    if (fine.length) group.add(kit.lines(fine, pens.fine));
    return meshes;
  };
  return { line, face, panel, loop, storey, finish };
};

// Arch-headed doors and windows, with a second narrow brass arch in the fanlight.
const arch = (p, x, y, wide, high, tone, door = false) => {
  const r = wide / 2, h = y + high - r, top = (a) => arc(x, h, a, a, Math.PI, 0, 10);
  const path = a => [[x - a, y], ...top(a), [x + a, y]];
  p.paint(tone, path(r), 1, false);
  p.line(path(r + 0.12));
  p.line([[x - r, h], [x + r, h]], 2);
  if (door) {
    for (const i of [-0.5, 0, 0.5]) p.line([[x + r * i, y], [x + r * i, h]], 2);
    p.paint(GOLD, arc(x + 0.18, y + 1.26, 0.1), 2);
    p.line(top(0.7 * r), 2);
    for (const i of [-1, 1]) p.line([[x, h], [x + 0.62 * r * i, h + 0.69 * r]], 2);
  } else {
    p.line([[x, y], [x, h + r]], 2);
    p.line([[x - r, y + (h - y) * 0.57], [x + r, y + (h - y) * 0.57]], 2);
  }
};

// Tendrils descend from the balconies in two trailing curls. A few new
// leaves poke up past the sill, with red seed cases between them.
const garden = (p, x, y, reach = 1) => {
  const pos = ([u, v]) => [x + u * reach, y + v * reach];
  for (const side of [-1, 1]) {
    const stem = draw.curve([[0, 0], [0.87 * side, 0.35], [1.32 * side, -0.3], [1.1 * side, side > 0 ? -1.32 : -2.13]], 0.15);
    p.line([...stem, ...draw.curl(stem.at(-1), draw.heading(stem, stem.length - 1), 0.35, 1.16, side)].map(pos), 3, false);
    for (let i = 0; i < 6; i++) {
      const n = Math.round((stem.length - 1) * (i + 0.4) / 6), a = draw.heading(stem, n) + (i % 2 ? 1 : -1) * side;
      const len = 1.21 - 0.11 * i;
      p.paint(i % 2 ? BLUE : LEAF, draw.almond(stem[n], a, len, 0.39 * len, side * 0.14).map(pos), 4 + i * 0.25);
    }
    p.paint(TILE, arc(side * 1.23, -0.79, 0.16, 0.24).map(pos), 6);
  }
  p.paint(GOLD, [[-0.8, 0], [0.8, 0], [0.61, -0.51], [-0.61, -0.51]].map(pos), 7, false);
  p.line([[-0.74, -0.15], [0.74, -0.15]].map(pos), 8);
};

// The gable leans one way and the chimney the other. The upper windows
// face the open square, the narrow side windows look along the street.
const house = (p, x, height, sun, glass, shop) => {
  const side = Math.sign(x), { half: w, deep: d, jut: j } = WALL;
  const over = w + j, at = x - side * 0.65, tip = at + side, eave = height + 0.14;
  p.storey(x, 0, 3.58, w, d, sun);
  p.storey(x, 0, 0.31, w + 0.11, d + 0.09, BLUE);
  p.storey(x, 3.48, 3.8, over + 0.08, d + j + 0.08, GOLD);
  p.storey(x, 3.8, height, over, d + j, sun, at - x);
  p.storey(at, height - 0.19, eave, over + 0.14, d + j + 0.14, BLUE);
  const front = p.panel(plane(x, d));
  arch(front, 0, 0.3, 1.66, 2.93, BLUE, true);
  for (const k of [-1, 1]) arch(front, k * 1.69, 1.09, 0.69, 1.63, DARK);
  const wall = p.panel(plane(at, d + j));
  for (const k of [-1, 0, 1]) arch(wall, k * 1.33, 4.4, 0.87, height - 4.95, k === side ? DARK : glass);
  const narrow = p.panel(plane(x - side * w, 0, -side * Math.PI / 2));
  for (const k of [-1, 1]) arch(narrow, k, 1.1, 0.76, 1.85, glass);
  const high = eave + 3.57, ridge = [tip, high, d + j];
  p.face(sun, [[at - over, eave, d + j], [at + over, eave, d + j], ridge]);
  const colour = side < 0 ? TILE : BLUE;
  for (const k of [-1, 1]) {
    const ends = s => [[at + k * (over + 0.49), eave - 0.21, 2.77 * s], [tip, high, 2.77 * s]];
    const roof = [...ends(1), ...ends(-1).reverse()];
    p.face(k > 0 ? SHADE : colour, roof);
    p.loop(roof);
    const [foot, top] = ends(1);
    p.face(colour, [foot, top, [tip, high - 0.26, 2.77], [foot[0], foot[1] - 0.26, 2.77]]);
    p.line([[foot[0], foot[1] - 0.26, 2.77], [tip, high - 0.26, 2.77]]);
    for (const f of [0.15, 0.36, 0.69]) {
      const u = foot[0] + f * (tip - foot[0]), v = foot[1] + f * (high - foot[1]);
      p.line([[u, v, -2.75], [u, v, 2.75]], true);
    }
  }
  wall.paint(BLUE, arc(side * 0.36, eave + 1.09, 0.5));
  wall.paint(glass, arc(side * 0.36, eave + 1.09, 0.35), 2);
  p.storey(at - side * 1.57, eave + 0.12, high + 0.53, 0.38, 0.38, "peach", -0.27 * side);
  p.storey(at - side * 1.84, high + 0.46, high + 0.79, 0.55, 0.52, TILE);
  if (shop) {
    // At the market they hang their colours high. Look for an apple and a fish.
    const sign = p.panel(plane(at, d + j + 0.22));
    sign.line([[-side * (over - 0.31), height - 1.06], [-side * (over + 1.39), height - 1.06]], 1, false);
    sign.line([[-side * (over - 0.46), height - 1.92], [-side * (over + 0.6), height - 1.06]], 1, false);
    const u = -side * (over + 0.86);
    sign.line([[u, height - 1.06], [u, 4.57]]);
    if (side > 0) {
      sign.paint(GOLD, draw.almond([u + 0.75, 4.33], Math.PI, 1.29, 0.62), 2, false);
      sign.paint(GOLD, [[u + 0.71, 4.33], [u + 1.22, 4.77], [u + 1.22, 3.89]], 2, false);
      sign.paint(DARK, arc(u - 0.24, 4.37, 0.055), 3);
    } else {
      sign.paint(TILE, arc(u, 4.26, 0.45), 2, false);
      sign.paint(LEAF, draw.almond([u, 4.69], 0.53, 0.59, 0.25), 3);
    }
    garden(wall, side * 0.92, 4.54, 0.83);
  } else {
    // Two hanging gardens, held out from the wall on brass arms.
    const high = height - 1.21;
    for (const k of [-1, 1]) {
      const centre = k * (over + 0.12), y = high - (k === side ? 1.08 : 2.37);
      wall.line([[k * (over - 0.46), high], [k * (over + 0.71), high]], 1, false);
      for (const d of [-0.39, 0.39]) wall.line([[centre + d, high], [centre + d, y - 0.04]], 1);
      garden(wall, centre, y, k === side ? 0.73 : 1.16);
    }
    const rail = p.panel(plane(at, d + j + 0.82));
    rail.paint(BLUE, [[-2.15, 3.81], [-2.49, 4.27], [2.49, 4.27], [2.15, 3.81]], 1, false);
    for (let k = -5; k <= 5; k++) rail.line([[k * 0.43, 4.27], [k * 0.43, 5.05]]);
    for (const y of [4.88, 5.06]) rail.line([[-2.23, y], [2.23, y]], 1, false);
    for (const k of [-2.15, 2.15]) p.line([[at + k, 5.05, d + j + 0.82], [at + k, 5.05, d + j]]);
    p.face("peach", [[at - 2.49, 4.27, d + j + 0.82], [at + 2.49, 4.27, d + j + 0.82], [at + 2.49, 4.27, d + j], [at - 2.49, 4.27, d + j]]);
  }
};

// Both towers have a base cut like a pot on a wheel. Leave the walls
// flat between the courses so the arches can stand flush against them.
const tower = (p, x, height, glass, mill) => {
  const count = 10, step = TAU / count, r = MILL.radius;
  const ring = (w, y) => Array.from({ length: count }, (_, i) => {
    const a = (i - 0.5) * step;
    return [x + Math.sin(a) * w, y, Math.cos(a) * w];
  });
  const course = (w, y, wide, high, tone, seam = false) => {
    const a = ring(w, y), b = ring(wide, high);
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      p.face(i > 0 && i < count / 2 && high > y ? SHADE : tone, [a[i], a[j], b[j], b[i]]);
      if (seam) p.line([a[i], b[i]], i !== 3 && i !== count - 2);
    }
    p.loop(a);
  };
  const accent = mill || x < 0 ? TILE : BLUE;
  course(r + 0.32, 0, r, 0.53, BLUE);
  course(r, 0.53, r, height, "peach", true);
  for (const y of [3.8, height - 0.84]) {
    course(r, y, r + 0.22, y + 0.25, accent);
    course(r + 0.22, y + 0.25, r + 0.22, y + 0.41, GOLD);
    course(r + 0.22, y + 0.41, r, y + 0.46, GOLD);
  }
  for (let i = -2; i <= 2; i++) {
    const a = step * i, z = r * Math.cos(step / 2);
    const pane = p.panel(plane(x + z * Math.sin(a), z * Math.cos(a), a));
    arch(pane, 0, 0.54, 1.18, 2.98, i === 0 ? BLUE : DARK, i === 0);
    arch(pane, 0, 4.77, 0.83, height - 6.42, i % 2 ? DARK : glass);
  }
  course(r, height, r + 0.74, height + 0.48, GOLD);
  course(r + 0.74, height + 0.48, r + 0.74, height + 0.8, GOLD);
  const point = height + (mill ? 4.7 : 6);
  course(r + 0.74, height + 0.8, r - 0.26, height + 2.1, accent, true);
  course(r - 0.26, height + 2.1, r + 0.08, height + 2.1, accent);
  course(r + 0.08, height + 2.1, 0.09, point, accent, true);
  const top = p.panel(plane(x, 0));
  top.line([[0, point], [0, point + 2.18]], 1, false);
  top.paint(GOLD, arc(0, point, 0.23), 2);
  top.paint("rose", [[0, point + 2.17], [1.25, point + 1.95], [2.63, point + 2.07], [0, point + 1.45]], 2, false);
};

const sails = (p) => {
  const { wings, reach } = MILL;
  for (let i = 0; i < wings; i++) {
    const a = i * TAU / wings;
    const at = (u, v, k = 0) => [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a), k * LIFT];
    const corners = [at(1.09, 0), at(reach, 0), at(reach - 0.18, 1.08), at(1.17, 0.63)];
    p.face(CANVAS, corners);
    p.line([at(0, 0), ...corners, corners[0]]);
    p.face(TILE, [at(reach - 0.3, 0, 1), at(reach - 0.57, 0, 1), at(reach - 0.72, 1.01, 1), at(reach - 0.45, 1.04, 1)]);
    for (let j = 0; j < 5; j++) {
      const u = 1.49 + j * 0.57;
      p.line([at(u, 0), at(u + 0.12, 0.68 + j * 0.07)], true);
    }
  }
  const boss = p.panel(plane(0, 0));
  boss.paint(GOLD, arc(0, 0, 0.5), 1, false);
  boss.paint(BLUE, arc(0, 0, 0.22), 2);
};

// Strips of painted linen over the low tables. The scallops and the rows
// of catch all hang from the same spar. A few have been taken down already.
const market = (p, x, side) => {
  const colour = side < 0 ? TILE : BLUE, w = 2.7;
  const back = 1.86, front = 4.45, roof = 3.14, wall = 4.17, end = p.panel(plane(x, front));
  for (const dir of [-1, 1]) {
    const u = x + dir * (w - 0.23);
    for (const z of [back, front - 0.26]) {
      const reach = z === back ? wall : roof;
      const wood = [[u - 0.08, 0, z], [u + 0.08, 0, z], [u + 0.08, reach + 0.38, z], [u - 0.08, reach + 0.38, z]];
      p.face(GOLD, wood); p.loop(wood);
      p.panel(plane(u, z)).paint(colour, arc(0, reach + 0.38, 0.17));
    }
    p.line([[u, roof, front], [u, wall, back], [u, 1.96, front - 0.25]]);
  }
  for (let i = 0; i < 9; i++) {
    const a = -w + 0.6 * i, u = x + a, cloth = i % 2 ? CANVAS : colour;
    const strip = [[u, roof, front], [u + 0.6, roof, front], [u + 0.6, wall, back], [u, wall, back]];
    p.face(cloth, strip); p.loop(strip, true);
    end.paint(cloth, [[a, roof], [a + 0.6, roof], ...arc(a + 0.3, roof - 0.19, 0.3, 0.28, 0, -Math.PI, 7)]);
  }
  const table = p.panel(plane(x, front - 0.15));
  table.paint("peach", [[-2.37, 0], [2.37, 0], [2.37, 1.06], [-2.37, 1.06]], 1, false);
  p.face(TILE, [[x - 2.37, 1.06, front - 0.15], [x + 2.37, 1.06, front - 0.15], [x + 2.37, 1.06, back], [x - 2.37, 1.06, back]]);
  for (let i = -4; i <= 4; i++) table.line([[i * 0.5, 0.01], [i * 0.5, 1]], 2);
  for (const dir of [-1, 1]) {
    const u = x + 2.37 * dir, plank = [[u, 0, back], [u, 0, front - 0.15], [u, 1.06, front - 0.15], [u, 1.06, back]];
    p.face(dir === 1 ? SHADE : "peach", plank); p.loop(plank);
  }
  table.paint(colour, [[-2.44, 0.91], [2.44, 0.91], [2.44, 1.14], [-2.44, 1.14]], 3);
  const food = p.panel(plane(x, front - 0.35));
  if (side > 0) {
    // Split tails like the little company that led the swimmer up.
    for (const [u, y] of [[-1.64, 1.39], [-1.03, 1.6], [0.27, 1.44], [1.39, 1.28]]) {
      food.line([[u, 2.96], [u, y + 0.82]]);
      food.paint("sea-wash", [[u, y + 0.87], [u - 0.21, y + 0.41], [u, y], [u + 0.21, y + 0.25], [u + 0.23, y + 0.45]]);
      food.paint("sea-wash", [[u, y + 0.83], [u - 0.21, y + 1.1], [u, y + 1.03], [u + 0.21, y + 1.1]]);
      food.paint(DARK, arc(u + 0.06, y + 0.2, 0.04, 0.04, 0, TAU, 6), 2);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const middle = (i - 1) * 1.48;
      for (let j = 0; j < 3; j++) for (let k = 0; k < 3 - j; k++) {
        const a = middle + (k - 1 + j / 2) * 0.41;
        food.paint([LEAF, GOLD, "rose"][i], arc(a, 1.23 + j * 0.34, 0.21, 0.22, 0, TAU, 9), 3 - j);
      }
      food.line([[middle, 2.11], [middle + 0.16, 2.29]]);
      food.paint(BLUE, draw.almond([middle + 0.09, 2.22], 0.37, 0.31, 0.14));
    }
  }
};

// A loose cable, with good spaces between the little flags.
const pennants = (p, height) => {
  const place = u => [u, height + 0.011 * u * u, 2.35];
  p.line(Array.from({ length: 33 }, (_, i) => place((i - 16) * 0.59)));
  for (let i = -6; i <= 6; i++) {
    if (i === 0 || i === -4 || i === 3) continue;
    const x = i * 1.4, corner = place(x);
    const cloth = [place(x - 0.41), place(x + 0.41), [x + 0.51, corner[1] - (i % 3 ? 0.96 : 1.45), 2.22]];
    p.face([TILE, CANVAS, GOLD, BLUE][(i + 8) % 4], cloth);
    p.loop(cloth);
  }
};

// All that can be seen of someone beyond the square: a pair of thin
// shins, a dark cloak and the long point of a cap with a pin of brass.
const passer = p => {
  const panel = p.panel(plane(0, 0));
  for (const x of [-0.16, 0.16]) panel.line([[x, 0.53], [x, 0.05]], 1, false);
  panel.paint("rock-dark", [[-0.64, 0.4], [-0.28, 1.92], [0.2, 1.94], [0.48, 0.49], [0, 0.38]], 1, false);
  panel.paint("rock-dark", arc(0, 1.96, 0.34), 2);
  panel.paint(BLUE, [[-0.5, 2.14], [-0.1, 2.79], [0.5, 2.14]], 3, false);
  panel.paint(GOLD, arc(-0.1, 2.79, 0.08), 4);
  panel.line([[-0.36, 1.61], [0.28, 1.48]], 2);
};

export const makeQuarter = (kit, g, block) => {
  const { flat, inkLine, pen, reduceMotion, editing } = kit;
  const paints = new Map(), rows = [], lamps = [], mills = [];
  const pens = { firm: inkLine("ink", 1.8, { over: 0.014, wob: 0.44 }), fine: inkLine("ink", 1.13, { over: 0, wob: 0.23, breaks: 0.12 }) };
  const coat = tone => {
    if (tone === "west" || tone === "east") tone = DARK;
    if (!paints.has(tone)) {
      const mat = flat(tone, { side: THREE.DoubleSide });
      paints.set(tone, tone === SHADE ? pen.hatch(mat, { tone: 0.28 }) : mat);
    }
    return paints.get(tone);
  };
  const make = group => drawing(kit, group, coat, pens);
  const perch = (parent, x, y, z) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };
  for (const [i, z] of ROWS.entries()) {
    const row = perch(g, 0, 0, z), p = make(row), yard = i === 0;
    rows.push({ row, z });
    for (const side of [-1, 1]) {
      const x = HOUSES * side, glass = side === 1 ? "east" : "west";
      const mill = i === 1 && side < 0 || i === 2 && side > 0;
      const watch = i === 3;
      const h = watch ? 13.2 + side : mill ? 10.1 + side : yard ? 6.28 : 8.15 + side;
      if (mill || watch) {
        tower(p, x, h, glass, mill);
        if (mill) {
          const axle = perch(row, x, h + 0.18, 3.36), cloth = make(axle);
          sails(cloth);
          cloth.finish();
          mills.push({ axle, angle: side < 0 ? 0.48 : 1.03, speed: side === 1 ? 1 : 1.25 });
        }
      } else {
        house(p, x, h, side < 0 ? "lav-lt" : "peach", glass, yard);
        if (yard) market(p, x, side);
      }
      // An entire shop, counter included, is one obstacle. Its roof leaves a
      // lane to the rail. The two sides cast their shadows onto the deck only.
      const w = mill || watch ? MILL.radius + 0.18 : WALL.half + 0.07;
      const back = mill || watch ? w : WALL.deep;
      const front = yard ? 4.26 : back;
      block(x, z + (front - back) / 2, 2 * w, front + back);
      const east = x + w, far = Math.min(east + 4.26, 15.58);
      const shadow = kit.groundPoly([[x - w, front], [east, front], [far, front + 1.31], [far, -back + 0.77], [east, -back], [x - w, -back]], kit.shadowMat);
      row.add(shadow);
    }
    if (yard) pennants(p, 6.62);
    const panes = p.finish();
    for (const side of [-1, 1]) lamps.push({ x: side * HOUSES, z, gap: (side < 0) === (i % 2 === 0) ? 0 : LAMPS.lag, pane: panes.get(side === 1 ? "east" : "west") });
  }
  const silhouette = perch(g, 0, 0, 0), shape = make(silhouette);
  silhouette.add(kit.groundPoly([[-0.22, 0.01], [0.2, 0.11], [1.73, 0.89], [1.34, 1.02], [0.12, 0.36]], kit.shadowMat));
  passer(shape);
  shape.finish();
  let turning = null;
  const frame = (t, x, z) => {
    // Fold down the foreground row as the traveller passes behind it.
    // The row sinks earlier in an alley, where it could hide the walker.
    for (const it of rows) {
      const near = THREE.MathUtils.smoothstep(Math.abs(x), CUT.lane, CUT.side);
      const left = editing ? 1 : THREE.MathUtils.smoothstep(z - it.z + CUT.keep * (1 - near), CUT.end, CUT.start);
      it.row.visible = left > 0;
      it.row.scale.y = left;
    }
    for (const { axle, angle, speed } of mills) axle.rotation.z = angle - (reduceMotion ? 0 : t * MILL.pace * speed);
    for (const lamp of lamps) {
      const close = Math.abs(x - lamp.x) < LAMPS.near && z > lamp.z && z - lamp.z < LAMPS.reach - lamp.gap;
      lamp.pane.material = coat(close ? WARM : DARK);
    }
    const distance = z - WATCH.street;
    if (distance > WATCH.far) turning = null;
    if (turning === null && distance < WATCH.near) turning = t;
    const k = turning === null ? 0 : reduceMotion ? 1 : THREE.MathUtils.smoothstep(t - turning, 0, WATCH.seconds);
    silhouette.visible = distance > WATCH.hide && k < 1;
    silhouette.position.set(4.43 + k * 5.97, 0, WATCH.street - k * 1.63);
  };
  return { frame };
};
