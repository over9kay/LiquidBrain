/* The three keepsakes of the echo. Each is a little traveller in its own
   sky. The same gold road runs under all three. Its pearls show which
   other places the wanderer has found. */
import * as THREE from "three";

/* tweak freely */
const RADIUS = 2.7;
const PEARLS = { r: 0.21, pitch: 0.215, distance: 2.54 };   // stone radius, angular spacing, distance from centre
const SWAY = { height: 0.081, tilt: 0.042, pace: 1.38 };    // height, radians, radians per second
const TAU = Math.PI * 2;
const COLOURS = {
  ink: "light-dark(#192637,#11152d)", bronze: "light-dark(#94514a,#8e5260)",
  gold: "light-dark(#efad51,#eca255)", sun: "light-dark(#ffe398,#ffce76)",
  milk: "light-dark(#fffae7,#f3eedb)", coral: "light-dark(#fd7966,#dc6471)",
  sky: "light-dark(#255078,#1a2856)", dusk: "light-dark(#513965,#332552)",
  sea: "light-dark(#14525d,#113744)", blue: "light-dark(#5c9ad6,#497dc0)",
  ice: "light-dark(#b6dfec,#91c4df)", jade: "light-dark(#4eaeac,#408c9d)",
  mint: "light-dark(#ace8ce,#8bdac8)", fire: "light-dark(#4dceff,#46bdff)",
};
const ENAMEL = ["sky", "dusk", "sea"];

const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const star = (x, y, r) => Array.from({ length: 8 }, (_, i) => {
  const [u, v] = polar(i % 2 ? r * 0.32 : r, i * TAU / 8);
  return [x + u * 0.84, y + v];
});

// A sheet of cut paper. Two numbers give the next point. Four give a
// quadratic bend through a control point to the next point. Batch all
// strokes and faces of each colour, keeping their order in the depth.
const outline = ([first, ...rest]) => {
  const points = [first];
  for (const p of rest) {
    if (p.length === 2) { points.push(p); continue; }
    const [x, y] = points.at(-1), [u, v, a, b] = p;
    for (let k = 1; k <= 9; k++) {
      const t = k / 9, f = 1 - t;
      points.push([f * f * x + 2 * t * f * u + t * t * a, f * f * y + 2 * t * f * v + t * t * b]);
    }
  }
  return points;
};

const drawing = kit => {
  const colours = new Map(), pens = new Map();
  const bucket = (map, key, create) => {
    if (!map.has(key)) map.set(key, create());
    return map.get(key);
  };
  return (parent, x, y, z) => {
    const g = new THREE.Group(), fills = new Map(), strokes = new Map();
    g.position.set(x, y, z);
    parent.add(g);
    let depth = 0;
    const path = (points, pen = "ink") => {
      const line = bucket(strokes, pen, () => []), p = outline(points);
      depth += 0.001;
      for (let i = 1; i < p.length; i++) line.push(...p[i - 1], depth, ...p[i], depth);
    };
    const face = (tone, points, edge = "ink") => {
      const fill = bucket(fills, tone, () => []), p = outline(points);
      const corners = p.map(([a, b]) => new THREE.Vector2(a, b));
      depth += 0.001;
      for (const tri of THREE.ShapeUtils.triangulateShape(corners, [])) {
        for (const i of tri) fill.push(...p[i], depth);
      }
      if (edge) path([...p, p[0]], edge);
    };
    const oval = (tone, x, y, w, h = w, edge = null) => {
      const n = w > 2 ? 80 : 24;
      face(tone, Array.from({ length: n }, (_, i) => [x + w * Math.cos(i * TAU / n), y + h * Math.sin(i * TAU / n)]), edge);
    };
    const finish = () => {
      for (const [k, vertices] of fills) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
        g.add(new THREE.Mesh(geometry, bucket(colours, k, () => kit.flat(COLOURS[k], { side: THREE.DoubleSide }))));
      }
      for (const [k, lines] of strokes) {
        const pen = bucket(pens, k, () => kit.inkLine(COLOURS[k], k === "ink" ? 1.63 : 1.4, { wob: 0.17, over: 0 }));
        g.add(kit.lines(lines, pen));
      }
      return g;
    };
    return { path, face, oval, finish };
  };
};

// The chase round the rim, the little compass rose and the road of gold.
const setting = (sheet, parent, index) => {
  const p = sheet(parent, 0, 0, -0.1);
  p.oval("bronze", 0, -0.057, RADIUS, RADIUS, "ink");
  p.oval("gold", 0, 0, 2.65, 2.65, "ink");
  p.oval("bronze", 0, 0, 2.44, 2.44, "sun");
  p.oval(ENAMEL[index], 0, 0, 2.35, 2.35, "ink");
  for (let i = 0; i < 48; i++) {
    const a = i * TAU / 48;
    p.path([polar(2.48, a), polar(i % 3 ? 2.55 : 2.61, a)], i % 3 ? "sun" : "bronze");
  }
  for (const side of [-1, 1]) {
    const x = 2.55 * side;
    p.face("gold", [[x - 0.34, 0], [x, 0.21], [x + 0.34, 0], [x, -0.21]]);
    p.oval("milk", x, 0, 0.081);
  }
  p.face("gold", star(0, 2.52, 0.4));
  p.oval("milk", 0, 2.52, 0.1);
  // From a trail of flecks at the left to the head of the arrow.
  const trail = a => polar(2.02, a * TAU / 360);
  for (let i = 0; i < 5; i++) {
    const [x, y] = trail(211 + i * 7);
    p.oval("sun", x, y, 0.022 + 0.009 * i);
  }
  p.path(Array.from({ length: 22 }, (_, i) => trail(246 + 3.5 * i)), "sun");
  p.face("sun", [trail(332), polar(2.19, 5.51), trail(320), polar(1.82, 5.51)], null);
  const lights = [];
  for (let i = 0; i < 3; i++) {
    const [x, y] = polar(PEARLS.distance, (i - 1) * PEARLS.pitch - TAU / 4);
    p.oval("bronze", x, y, PEARLS.r + 0.042, PEARLS.r + 0.042, "ink");
    p.oval("ink", x, y, PEARLS.r, PEARLS.r, "sun");
    const bead = sheet(parent, x, y, 0.13);
    bead.oval("sun", 0, 0, PEARLS.r - 0.025);
    bead.oval("milk", -0.05, 0.049, 0.093);
    lights.push(bead.finish());
  }
  p.finish();
  return lights;
};

// The first sky. A folded letter with a mast, a flight of geese above it
// and a gust catching the stern. The little flag points against the bow.
const boat = (sheet, parent) => {
  const sky = sheet(parent, 0, 0, 0);
  sky.path([[-0.22, -1.32], [-1.23, -1.18, -1.55, -0.89], [-1.88, -0.52, -1.96, -0.79], [-2.02, -1.05, -1.74, -0.98]], "ice");
  sky.path([[0.56, -1.26], [-0.06, -1.56, -0.97, -1.45]], "ice");
  for (const [x, y, r] of [[-1.6, 0.87, 0.21], [-1.96, 0.28, 0.08], [-0.84, 1.83, 0.086], [1.73, 0.36, 0.097], [1.12, -1.17, 0.165]]) sky.face("sun", star(x, y, r), null);
  sky.finish();
  const flock = sheet(parent, 0, 0, 0.03);
  for (const [x, y, r] of [[0.88, 1.36, 0.49], [1.54, 0.9, 0.27], [0.26, 1.75, 0.23]]) {
    const at = (u, v) => [x + r * u, y + r * v];
    const bend = (u, v, a, b) => [...at(u, v), ...at(a, b)];
    flock.face("milk", [at(-1, 0.44), bend(-0.45, 0.57, 0, 0.07), bend(0.26, 0.71, 0.98, 0.65),
      bend(0.37, 0.49, 0.08, -0.24), at(-0.05, -0.24), bend(-0.47, 0.32, -1, 0.44)], null);
  }
  const birds = flock.finish(), p = sheet(parent, 0, 0, 0.046);
  p.path([[-0.25, -0.54], [-0.25, 1.6]], "gold");
  p.face("coral", [[-0.25, 1.59], [-0.72, 1.37, -1.16, 1.42], [-0.94, 1.31], [-1.18, 1.13], [-0.75, 1.06, -0.25, 1.28]]);
  p.oval("sun", -0.25, 1.61, 0.078);
  // A blue jib and a white mainsail. A fold crosses both pages.
  p.face("ice", [[-0.35, 1.11], [-1.35, -0.28], [-0.35, -0.36]]);
  p.face("milk", [[-0.35, 1.07], [-1.33, -0.26], [-0.59, 0.01]], null);
  p.face("milk", [[-0.14, 1.36], [0.71, 0.87, 1.31, -0.06], [0.5, 0.1, -0.14, -0.33]]);
  p.face("sun", [[-0.13, 1.34], [0.5, 0.57, 0.63, 0], [1.27, -0.04], [0.7, 0.87, -0.13, 1.34]], null);
  p.face("coral", star(0.25, 0.38, 0.245), null);
  // The cut, opening from a dark crease to two bright pleats.
  p.face("blue", [[-1.87, -0.21], [-0.28, -0.43], [1.87, 0], [0.73, -0.86], [-0.83, -1.09]]);
  p.face("milk", [[-1.87, -0.21], [-0.83, -1.09], [0.83, -0.89], [-0.36, -0.61]]);
  p.face("ice", [[-0.89, -1.01], [0.74, -0.91], [-0.35, -0.65]], null);
  p.face("milk", [[-0.83, -1.09], [-0.06, -0.51], [1.87, 0], [0.78, -0.89]]);
  p.face("sun", [[-0.79, -1.06], [1.8, -0.04], [0.77, -0.87]], null);
  const ship = p.finish();
  return turn => {
    birds.position.y = -turn * 0.069;
    ship.position.y = turn * SWAY.height;
    ship.rotation.z = turn * SWAY.tilt;
  };
};

// The second sky. A moth's two long tails frame the lantern. Its wings
// move about the body, while the little cage swings on its own hook.
const moth = (sheet, parent) => {
  const field = sheet(parent, 0, 0, 0);
  for (const s of [-1, 1]) {
    field.face("sun", star(s * 1.19, 1.61, 0.13), null);
    field.face("milk", star(s * 1.77, -0.56, 0.16), null);
    field.oval("milk", s * 0.85, 1.86, 0.047);
    field.oval("sun", s * 0.66, -1.18, 0.056);
  }
  field.face("sun", star(0, 1.75, 0.25), null);
  const insect = new THREE.Group(), wings = [];
  field.finish();
  parent.add(insect);
  for (const s of [-1, 1]) {
    const wing = sheet(insect, 0, 0.41, 0.022);
    // Hindwing, with a pale stripe running all the way down the tail.
    wing.face("jade", [[0.06, 0], [1, 0.11, 1.44, -0.37], [1.73, -0.87, 1.08, -1.07],
      [0.58, -1.28, 1.08, -1.61], [0.72, -1.58, 0.68, -1.16], [0.12, -1.03, 0.06, 0]]);
    wing.path([[0.26, -0.22], [0.47, -0.7, 0.95, -0.9], [0.64, -1.3, 0.94, -1.53]], "mint");
    wing.oval("mint", 0.83, -0.62, 0.215, 0.17, "ink");
    wing.oval("sun", 0.83, -0.62, 0.082);
    // Forewing, with the eye of a peacock feather.
    wing.face("sun", [[0.04, 0.05], [0.56, 0.98, 1.84, 0.81], [2.28, 0.19, 1.64, -0.36],
      [1.42, -0.56, 0.74, -0.31], [0.23, -0.04, 0.04, 0.05]]);
    wing.face("gold", [[0.29, 0.04], [1.16, 0.26, 1.91, 0.65], [2.06, 0.1, 1.63, -0.31],
      [1.42, -0.51, 0.72, -0.26]], null);
    wing.path([[0.22, 0.11], [0.75, 0.59, 1.39, 0.66]], "bronze");
    wing.path([[1.77, 0.64], [1.94, 0.21, 1.59, -0.17]], "milk");
    wing.oval("dusk", 1.26, 0.17, 0.322, 0.304, "ink");
    wing.oval("mint", 1.26, 0.17, 0.228);
    wing.oval("ink", 1.26, 0.17, 0.133);
    wing.oval("milk", 1.19, 0.242, 0.059);
    const leaf = wing.finish();
    leaf.scale.x = s;
    wings.push(leaf);
  }
  const p = sheet(insect, 0, 0, 0.075);
  for (const s of [-1, 1]) {
    p.path([[0, 0.64], [s * 0.18, 1.45, s * 0.56, 1.43], [s * 0.85, 1.4, s * 0.68, 1.18], [s * 0.56, 1.1, s * 0.49, 1.27]], "sun");
    p.oval("sun", s * 0.49, 1.27, 0.059);
  }
  p.oval("bronze", 0, 0.14, 0.155, 0.62, "ink");
  for (const y of [-0.21, -0.045, 0.12, 0.285]) p.path([[-0.124, y], [0, y - 0.084, 0.124, y]], "sun");
  p.oval("milk", 0, 0.61, 0.218, 0.24, "ink");
  for (const s of [-1, 1]) p.oval("ink", s * 0.136, 0.68, 0.06, 0.076);
  p.finish();
  const f = sheet(insect, 0, -0.43, 0.09);
  f.path([[0, 0], [0, -0.22]], "gold");
  f.oval("sky", 0, -0.675, 0.45, 0.476);
  f.face("fire", [[-0.274, -0.38], [0.274, -0.38], [0.22, -0.91], [-0.22, -0.91]], "sun");
  f.face("milk", star(0, -0.64, 0.247), null);
  f.face("gold", [[-0.39, -0.394], [0, -0.14], [0.39, -0.394]]);
  f.face("gold", [[-0.31, -0.91], [0.31, -0.91], [0, -1.08]]);
  const lantern = f.finish();
  return turn => {
    insect.position.y = turn * SWAY.height;
    wings[0].rotation.z = -turn * 0.088;
    wings[1].rotation.z = turn * 0.088;
    lantern.rotation.z = -turn * 0.143;
  };
};

// The third sky. A harbour carried on the back of a whale. The beacon
// stays lit and the bubbles rise and fall out of step with the swimmer.
const whale = (sheet, parent) => {
  const sky = sheet(parent, 0, 0, 0);
  sky.face("sun", [[-0.8, 1.65], [-1.17, 1.23, -0.62, 1.09], [-1.08, 0.81, -1.27, 1.28], [-1.36, 1.66, -0.8, 1.65]], null);
  for (const [x, y, r] of [[-1.6, 0.98, 0.121], [-0.28, 1.86, 0.11], [1.32, 1.44, 0.156], [-1.35, -0.88, 0.181], [0.87, -1.48, 0.103]]) sky.face("sun", star(x, y, r), null);
  sky.path([[-0.62, -1.11], [-0.23, -1.3, 0.26, -1.29]], "jade");
  sky.path([[0.08, -1.49], [0.31, -1.48, 0.52, -1.43]], "jade");
  sky.finish();
  const b = sheet(parent, 0, 0, 0.01);
  for (const [x, y, r] of [[1.66, 0.45, 0.088], [1.84, 0.79, 0.135], [1.43, 0.97, 0.071]]) {
    b.oval("sea", x, y, r, r, "mint");
    b.oval("milk", x - r * 0.24, y + r * 0.27, r * 0.28);
  }
  const bubbles = b.finish(), p = sheet(parent, 0, 0, 0.043);
  // A lighthouse and two houses caught in its light.
  p.face("milk", [[-0.09, 0.08], [0.07, 1.06], [0.41, 1.06], [0.54, 0.08]]);
  p.face("coral", [[-0.01, 0.69], [0.44, 0.78], [0.47, 0.6], [-0.047, 0.49]], null);
  p.face("sun", [[0.08, 0.99], [0.08, 1.35], [0.4, 1.35], [0.4, 0.99]]);
  p.path([[0.24, 1.33], [0.24, 1.02]], "milk");
  p.path([[-0.08, 1.01], [0.56, 1.01]], "ink");
  p.face("coral", [[-0.06, 1.32], [0.24, 1.62], [0.54, 1.32]]);
  p.path([[0.24, 1.62], [0.24, 1.99]], "gold");
  p.face("sun", [[0.24, 1.96], [0.76, 1.83], [0.24, 1.71]], null);
  for (const [x, h] of [[-0.34, 0.53], [0.77, 0.64]]) {
    p.face("sun", [[x - 0.25, 0], [x - 0.25, h], [x + 0.25, h], [x + 0.25, 0]]);
    p.face("coral", [[x - 0.35, h], [x, h + 0.33], [x + 0.35, h]]);
    for (const u of [x - 0.108, x + 0.108]) p.oval("ink", u, h - 0.136, 0.05, 0.081);
  }
  // The tail, the long sweep of the back and the white pleats of the jaw.
  p.face("blue", [[-1.36, -0.24], [-1.44, 0.41, -0.83, 0.65], [-0.84, 0.02, -1.2, -0.1],
    [-0.56, -0.05, 0.15, 0.18], [1.93, 0.53, 1.87, -0.33], [1.84, -1.16, 0.58, -1.13],
    [-0.53, -1.08, -1.44, -0.29], [-2.05, -0.33, -2.13, 0.37], [-1.54, 0.3, -1.36, -0.24]]);
  p.face("ice", [[-1.15, -0.33], [-0.09, -0.87, 0.89, -0.73], [1.56, -0.68, 1.84, -0.34],
    [1.79, -1.11, 0.58, -1.1], [-0.55, -1.03, -1.15, -0.33]], null);
  p.path([[0.69, -0.65], [1.32, -0.9, 1.85, -0.34]], "ink");
  for (const x of [0.39, 0.65, 0.91, 1.17]) p.path([[x, -0.78], [x + 0.13, -0.94, x + 0.32, -1.02 + 0.134 * x]], "milk");
  p.oval("ink", 1.04, -0.3, 0.131);
  p.oval("milk", 1.01, -0.242, 0.046);
  for (let i = 0; i < 4; i++) p.oval("ice", 0.59 - i * 0.235, -0.015 - i * 0.049, 0.073 - i * 0.008, 0.039);
  p.face("sky", [[0.56, -0.58], [0.17, -0.47, -0.53, -1.33], [0.19, -1.22, 0.56, -0.58]]);
  const town = p.finish();
  return turn => {
    bubbles.position.y = -turn * 0.13;
    town.position.y = turn * SWAY.height;
    town.rotation.z = turn * SWAY.tilt;
  };
};

export const makeKeepsake = (kit, parent, index) => {
  const sheet = drawing(kit);
  const lights = setting(sheet, parent, index);
  const move = [boat, moth, whale][index](sheet, parent);
  const frame = t => {
    const found = kit.progress.harbour?.keeps || 0;
    for (let i = 0; i < 3; i++) lights[i].visible = !!(found & (1 << i));
    if (!kit.reduceMotion) move(Math.sin(t * SWAY.pace + index));
  };
  frame(0);
  return { frame };
};
