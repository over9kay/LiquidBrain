/* The keeper of the little port above the sea. The throat, mouth and back
   are three curves of one body. The city rides on a low saddle between the
   blowhole and the tail. Its mills turn when the whale wakes. */
import * as THREE from "three";

/* tweak freely */
const BLUE = "light-dark(#57969f, #516797)";     // the whale's back
const DEEP = "light-dark(#3e7083, #303f70)";     // the far fin and the shaded side of the flukes
const CREAM = "light-dark(#faecd1, #8b95b6)";    // the pleated throat and the leading edge of a fin
const FLASH = "light-dark(#b6dace, #96b1c6)";    // the little pale markings, like stars on its skin
const GOLD = "light-dark(#e4ac61, #e6b270)";     // the eye and the brass of the little port
const TILE = "light-dark(#c37561, #814862)";     // the tile roofs on either side of the dome
const GLASS = "light-dark(#385365, #ffe59d)";    // the town's tall windows
const CANVAS = "light-dark(#fff2d6, #e4d7ba)";   // the sails of the windmills
const TAU = Math.PI * 2;
const INK = 0.045;   // how far the pen stands clear of a rounded surface
const SIGHT = 0.1;   // from below, the back's outline lies this far round the oval toward the lens, in radians
const STROKE = { swell: 0.14, fin: 0.095, tail: 0.07, pace: 0.56, mill: 0.19 };   // the slow rise in the air, turns of the fins, beat of the swim and speed of the sails

// From nose to tail: x, heights of the back, lip and belly, then half the breadth.
// Beyond the end of the jaw the pale band tapers away along the flank.
const BODY = [
  [-16, 0.35, 0.35, 0.35, 0], [-15.8, 0.97, 0.21, -0.37, 0.7], [-15.25, 1.53, 0.13, -1.15, 1.32],
  [-13.9, 2.05, 0.04, -2.05, 1.96], [-11.4, 2.65, -0.48, -3.08, 2.47], [-9.2, 3.08, -1.24, -3.57, 2.72],
  [-6, 3.36, -1.8, -3.76, 2.83], [-2.4, 3.4, -2.03, -3.55, 2.74], [1.25, 3.07, -1.99, -3.03, 2.34],
  [4.6, 2.35, -1.59, -2.07, 1.88], [7, 1.57, -1.04, -1.36, 1.33], [9.4, 1.08, -0.24, -0.45, 0.86],
  [11.3, 1.63, 0.74, 0.56, 0.64], [12.42, 2.62, 1.89, 1.77, 0.53], [12.84, 2.56, 2.56, 2.56, 0],
];
const EYE = { at: [-9.64, -0.15, 2.84], radius: 0.44 };   // eye on the near cheek
const PLEATS = 5;   // grooves under the chin
// Each pair gives two opposite edges of a fin, from the shoulder to the tip.
const FLIPPER = [[0, 0, 0.25, 0.45], [0.48, -1.86, 2.5, -0.32], [2.77, -3.55, 4.32, -2.06], [5.36, -4.46, 5.62, -3.46], [7.6, -4.94, 7.6, -4.94]];
const FLUKES = [
  [[-0.3, -0.6, 0.22, -0.18], [-1.6, 0.06, 0.06, 1.18], [-2.43, 1.49, -0.82, 2.25], [-3.35, 2.56, -2.14, 2.72], [-4.18, 3.18, -4.18, 3.18]],
  [[-0.04, -0.36, -0.34, 0.19], [1.15, 0.16, 0.53, 1.14], [2.08, 1.02, 1.64, 1.94], [3.42, 1.91, 3.42, 1.91]],
];
const BERTH = { x: -3.18, y: 3.68, span: 12.8 };    // centre of the deck, its height and length
// Houses from left to right: distance from the deck's middle, size, height to eaves, then the kind of roof.
const PORT = [[-5.06, 0.67, 1.94, "mill"], [-3.35, 0.69, 2.59, "tile"], [-1.95, 0.57, 1.35, "tile"],
  [-0.15, 1.25, 3.26, "dome"], [1.87, 0.55, 2.48, "tile"], [3.18, 0.64, 1.38, "tile"], [4.85, 0.83, 2.56, "mill"]];
const WHEEL = { arms: 4, reach: 2.2, breadth: 0.39 };   // number of windmill sails and their length and width, in tower radii

const steps = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const arc = (x, y, z, w, h, start = 0, end = TAU) => steps(20, k => {
  const a = start + (end - start) * k;
  return [x + w * Math.cos(a), y + h * Math.sin(a), z];
});
const curve = (points) => {
  const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, "catmullrom");
  return t => c.getPoint(t).toArray();
};

// One set of washes and two weights of pen for each independently moving part.
const drawing = (kit, group, pens) => {
  const washes = new Map(), outlines = [], details = [];
  const face = (tone, a, b, c, d) => {
    if (!washes.has(tone)) washes.set(tone, []);
    const fill = washes.get(tone);
    fill.push(...a, ...b, ...c);
    if (d) fill.push(...c, ...d, ...a);
  };
  const line = (points, fine = false) => {
    const ink = fine ? details : outlines;
    for (let i = 1; i < points.length; i++) ink.push(...points[i - 1], ...points[i]);
  };
  const disc = (tone, x, y, z, w, h = w) => {
    const rim = arc(x, y, z, w, h);
    for (let i = 1; i < rim.length; i++) face(tone, [x, y, z], rim[i - 1], rim[i]);
  };
  const finish = () => {
    for (const [tone, list] of washes) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(list, 3));
      group.add(new THREE.Mesh(geo, kit.flat(tone, { side: THREE.DoubleSide })));
    }
    if (outlines.length) group.add(kit.lines(outlines, pens.firm));
    if (details.length) group.add(kit.lines(details, pens.fine));
  };
  return { face, line, disc, finish };
};

const body = (p) => {
  // Every section is an oval seen end on. Split its circumference at the mouth
  // so the line at the lip flows into the boundary of the two colours.
  const outline = curve(BODY.map(([x, top, , bottom]) => [x, top, bottom]));
  const mouth = curve(BODY.map(([, , lip, , width]) => [lip, width, 0]));
  const section = t => {
    const [x, top, bottom] = outline(t), [lip, width] = mouth(t), r = (top - bottom) / 2;
    const split = r ? Math.acos(THREE.MathUtils.clamp((lip - bottom) / r - 1, -1, 1)) : Math.PI / 2;
    return (u, side = 1, ink = 0) => {
      const a = u < 0 ? split * (1 + u) + (ink ? SIGHT : 0) : split + (Math.PI - split) * u;
      return [x, bottom + r * (1 + Math.cos(a)), side * (width * Math.sin(a) + ink)];
    };
  };
  const ribs = steps(98, section);
  for (const side of [-1, 1]) for (let i = 1; i < ribs.length; i++) {
    const before = ribs[i - 1], next = ribs[i];
    for (let j = -10; j < 6; j++) {
      const u = j / (j < 0 ? 10 : 6), v = (j + 1) / (j < 0 ? 10 : 6);
      p.face(j < 0 ? BLUE : CREAM, before(u, side), next(u, side), next(v, side), before(v, side));
    }
  }
  p.line(ribs.map(at => at(-1, 1, INK)));
  p.line(ribs.map(at => at(1, 1, INK)));
  p.line(ribs.slice(0, 39).map(at => at(0, 1, INK)));
  for (let i = 1; i <= PLEATS; i++) {
    const start = 0.061 + i * 0.013, end = 0.58 - i * 0.046;
    p.line(steps(34, k => section(start + k * (end - start))(i * (0.105 + 0.07 * (1 - k)), 1, INK)), true);
  }
  // Pale flecks cluster near the snout and disperse along the thinning tail.
  for (const [t, u, size] of [[0.174, -0.32, 0.12], [0.19, -0.44, 0.07], [0.207, -0.36, 0.09], [0.237, -0.54, 0.12],
    [0.276, -0.46, 0.07], [0.56, -0.3, 0.13], [0.573, -0.37, 0.07], [0.62, -0.47, 0.12], [0.65, -0.34, 0.06], [0.69, -0.41, 0.08]]) {
    p.disc(FLASH, ...section(t)(u, 1, INK), size * 1.45, size);
  }
};

// Each fin has a rounded leading edge and thins to a blade at the tip.
const fin = (p, points, dark = false) => {
  const edge = curve(points.map(([x, y]) => [x, y, 0])), back = curve(points.map(([, , x, y]) => [x, y, 0]));
  const strip = (u, v, side) => {
    const [x, y] = edge(u), [xx, yy] = back(u);
    return [x + (xx - x) * v, y + (yy - y) * v, side * Math.hypot(xx - x, yy - y) * Math.sin(Math.PI * v) * 0.15];
  };
  for (const side of [-1, 1]) for (let i = 0; i < 24; i++) {
    const a = i / 24, b = (i + 1) / 24;
    for (const [lo, hi] of [[0, 0.15], [0.15, 0.5], [0.5, 1]]) {
      p.face(dark ? DEEP : lo === 0 ? CREAM : BLUE, strip(a, lo, side), strip(b, lo, side), strip(b, hi, side), strip(a, hi, side));
    }
  }
  p.line(steps(24, edge));
  p.line(steps(24, back));
};

// Each mill has one axle. The canvas stops short of the hub, leaving the spars bare.
const wheel = (p) => {
  const W = WHEEL;
  for (let i = 0; i < W.arms; i++) {
    const a = i * TAU / W.arms, turn = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), 0];
    const sail = [turn(0.65, 0), turn(W.reach, 0), turn(W.reach, W.breadth), turn(0.65, W.breadth * 0.6)];
    p.face(CANVAS, ...sail);
    p.line([[0, 0, 0], ...sail, sail[0]]);
  }
  p.disc(GOLD, 0, 0, INK, 0.24);
  p.line(arc(0, 0, INK, 0.24, 0.24));
};

const port = (p, mill) => {
  const { x, y, span } = BERTH, half = span / 2;
  // The buildings sit on a little boat-shaped deck that cups the whale's back.
  const board = (l, r, h) => [x - l, y + h, r];
  const saddle = [board(half, 1.48, 0), board(-half, 1.48, 0), board(1 - half, 1.48, -1.05), board(half - 1, 1.48, -1.05)];
  p.face(TILE, ...saddle);
  p.line([...saddle, saddle[0]]);
  p.face("peach", saddle[0], saddle[1], board(0.52 - half, -1.48, 0), board(half - 0.52, -1.48, 0));
  p.line([board(half - 0.43, 1.49, -0.44), board(0.43 - half, 1.49, -0.44)]);
  for (let i = -4; i <= 4; i++) p.disc(GOLD, x + i * 1.13, y - 0.57, 1.52, 0.16);

  for (const [dx, r, h, kind] of PORT) {
    // Turn the wall, cornice and roof like pots on a wheel. Every tier of
    // tile projects a little past the one below it.
    const top = y + h, sides = 16, roof = kind === "dome" ? BLUE : TILE;
    const ring = (size, up) => steps(sides, t => [x + dx - size * r * Math.cos(t * TAU), top + up, size * r * Math.sin(t * TAU)]);
    const layer = (lo, hi, color, shade, ribs = false) => {
      const a = ring(...lo), b = ring(...hi);
      for (let i = 0; i < sides; i++) {
        p.face(i >= 5 && i < 12 ? shade : color, a[i], b[i], b[i + 1], a[i + 1]);
        if (i === 0 || i === sides / 2 || (ribs && i % 2 === 0)) p.line([a[i], b[i]]);
      }
      p.line(a);
    };
    layer([1, -h], [0.9, -0.16], "peach", "rose");
    layer([1.13, -0.16], [1.13, 0], GOLD, TILE);
    const crown = kind === "dome" ? [[1.14, 0], [1.23, 0.63], [1.02, 1.32], [0.38, 1.86], [0, 2.46]]
      : [[1.28, 0], [0.84, 0.48], [0.93, 0.48], [0, 1.68]];
    for (let i = 1; i < crown.length; i++) {
      const tier = k => [crown[k][0], crown[k][1] * r * (kind === "dome" ? 0.82 : 1)];
      layer(tier(i - 1), tier(i), roof, kind === "dome" ? DEEP : "rose", true);
    }
    // The tall, round-headed windows are gold at night.
    const count = kind === "dome" ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const cx = x + dx + (i - (count - 1) / 2) * r * 0.49, z = r + INK;
      const w = r * 0.16, sill = y + h * 0.24, head = top - 0.72;
      p.face(GLASS, [cx - w, sill, z], [cx + w, sill, z], [cx + w, head, z], [cx - w, head, z]);
      p.disc(GLASS, cx, head, z, w);
      p.line([[cx - w, sill, z], ...arc(cx, head, z, w, w, Math.PI, 0), [cx + w, sill, z]], true);
    }
    if (kind === "mill") mill(x + dx, top - 0.14, r, dx < 0);
    if (kind === "dome") {
      const high = top + 2.46 * r * 0.82;
      p.line([[x + dx, high, 0], [x + dx, high + 0.91, 0]]);
      p.disc(GOLD, x + dx, high, INK, 0.19);
      const flag = [[x + dx, high + 0.91, 0], [x + dx + 0.89, high + 0.73, 0], [x + dx + 1.89, high + 0.84, 0], [x + dx, high + 0.43, 0]];
      p.face("rose", ...flag);
      p.line([...flag, flag[0]]);
    }
  }
};

export const makeSkyWhale = (kit) => {
  const group = new THREE.Group(), swim = new THREE.Group(), mills = [];
  group.add(swim);
  const pens = { firm: kit.inkLine("ink", 2.22, { over: 0.01, wob: 0.35 }), fine: kit.inkLine("ink", 1.43, kit.FINE) };
  const piece = (at, draw) => {
    const g = new THREE.Group(), p = drawing(kit, g, pens);
    g.position.set(...at);
    swim.add(g);
    draw(p);
    p.finish();
    return g;
  };
  const p = drawing(kit, swim, pens);
  body(p);
  port(p, (x, y, r, left) => {
    const sails = piece([x, y, r + 0.22], wheel);
    sails.scale.setScalar(r);
    mills.push({ sails, lean: left ? 0.45 : 1.06, speed: left ? 1.2 : 1 });
  });
  p.finish();
  const tail = piece([12.75, 2.36, 0], p => FLUKES.forEach((shape, i) => fin(p, shape, i === 0)));
  const far = piece([-7.6, -1.76, -1.84], p => fin(p, FLIPPER, true));
  far.scale.set(-0.7, 0.65, 1);
  const near = piece([-7.27, -0.89, 2.8], p => fin(p, FLIPPER));
  near.rotation.y = -0.21;
  const r = EYE.radius;
  const sleeping = piece(EYE.at, p => p.line(arc(0, 0.14, 0, r * 1.57, r * 0.79, Math.PI * 1.12, Math.PI * 1.88)));
  const watching = piece(EYE.at, p => {
    p.disc(GOLD, 0, 0, 0, r * 1.32, r);
    p.line(arc(0, 0, INK, r * 1.32, r));
    p.disc("rock-dark", -r * 0.22, -0.02, INK, r * 0.76);
    p.disc(CANVAS, -r * 0.44, r * 0.25, 2 * INK, r * 0.22);
  });
  const frame = (t, awake) => {
    sleeping.visible = !awake;
    watching.visible = !!awake;
    const moving = awake && !kit.reduceMotion, beat = t * STROKE.pace;
    swim.position.y = moving ? STROKE.swell * Math.sin(beat) : 0;
    tail.rotation.z = moving ? STROKE.tail * Math.sin(beat + 1.3) : 0;
    near.rotation.z = moving ? STROKE.fin * Math.sin(beat - 0.4) : 0;
    far.rotation.z = 0.18 - near.rotation.z * 0.74;
    for (const { sails, lean, speed } of mills) sails.rotation.z = lean - (moving ? t * STROKE.mill * speed : 0);
  };
  frame(0, false);
  return { group, frame };
};
