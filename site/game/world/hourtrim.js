/* The Ring of Hours keeps the same motifs in all three times. The bronze sun
   stands over the garden, falls into the drift, and is caught up in a root.
   The plants grow from the same pen curves as those on the plain. All these
   details hang on the thing that carries them and sink out of sight with it. */
import * as THREE from "three";
import { draw } from "./flora.js";

// The garden's glazed roof tiles and its bronze trim by day and night.
export const TILE = "light-dark(#5ca8a3, #245065)";
const BRONZE = "light-dark(#ddaa60, #cd945e)";
const MINT = "light-dark(#c5dfb1, #678989)";   // the sunlit leaves of a curl
const DEEP = "light-dark(#779c8b, #325365)";   // the leaves in its shade
const LAYER = 0.02;   // how far one coat of colour sits in front of another
const SUN = { spokes: 12, size: 1.15, band: 0.14 };   // the finial: marks, radius and breadth of its rim
const ARCH = { depth: 1.75, band: 1.16, stones: 13 };   // from the gate's middle to its face, width of the arch, number of blocks
const WINDOWS = { high: 5.2, half: 0.64, sill: 19.5 };   // the long arched windows under the roof, above the raised bridge

// Outlines and fills on one face. Join the pieces of the same colour so even a tree
// covered in leaves needs only a few drawings. Lift the pen between separate strokes.
const panel = (b, parent, z) => {
  const fills = new Map(), pen = [];
  const line = (path, layer = 0) => {
    const h = z + (layer + 0.4) * LAYER;
    for (let i = 1; i < path.length; i++) pen.push(...path[i - 1], h, ...path[i], h);
  };
  const fill = (colour, points, layer = 0) => {
    if (!fills.has(colour)) fills.set(colour, []);
    const path = points.map(p => new THREE.Vector2(...p)), positions = fills.get(colour);
    for (const triangle of THREE.ShapeUtils.triangulateShape(path, [])) {
      for (const i of triangle) positions.push(path[i].x, path[i].y, z + layer * LAYER);
    }
    line([...points, points[0]], layer);
  };
  const finish = () => {
    for (const [colour, positions] of fills) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      parent.add(new THREE.Mesh(geo, b.kit.flat(colour, { side: THREE.DoubleSide })));
    }
    parent.add(b.kit.lines(pen, b.fine));
  };
  return { line, fill, finish };
};

// A circular arc facing the lens. One end of a broken rim can be buried under the sand.
const bow = (x, y, r, from = 0, to = Math.PI, n = 28) => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + (to - from) * i / n;
  return [x + Math.cos(a) * r, y + Math.sin(a) * r];
});

export const sun = (b, parent, x, y, z, turn = 0) => {
  const g = new THREE.Group(), p = panel(b, g, 0), S = SUN;
  g.position.set(x, y, z);
  g.rotation.z = turn;
  parent.add(g);
  for (const a of [0, Math.PI]) {
    const end = a + Math.PI;
    p.fill(BRONZE, [...bow(0, 0, S.size, a, end), ...bow(0, 0, S.size - S.band, end, a)]);
  }
  // Four long spokes grip the inner disc. The others stop short, like the strokes of a clock.
  for (let i = 0; i < S.spokes; i++) {
    const a = i * Math.PI * 2 / S.spokes, point = k => [Math.cos(a) * k, Math.sin(a) * k];
    p.line([point(S.size - S.band), point(i % 3 ? 0.78 : 0.43)]);
  }
  p.fill("rose", bow(0, 0, 0.45, 0, Math.PI * 2, 24).slice(0, -1), 1);
  p.fill("peach", bow(-0.09, 0.07, 0.23, 0, Math.PI * 2, 16).slice(0, -1), 2);
  p.finish();
};

// Where the leaves swing in there is room above them for an entire arch of glazed blocks.
export const gardenArch = (b, foot, stone) => {
  const r = b.plan.gate / 2, A = ARCH, outer = r + A.band, d = A.depth;
  const shape = new THREE.Shape([...bow(0, foot, outer), ...bow(0, foot, r, Math.PI, 0)].map(p => new THREE.Vector2(...p)));
  const arch = new THREE.ExtrudeGeometry(shape, { depth: 2 * d, bevelEnabled: false }).translate(0, 0, -d);
  const lintel = b.stand(0, b.plan.r, 0, [[arch, stone]], [[-r, -d], [r, -d], [r, d], [-r, d]], outer, { y: foot, blocks: false });
  const p = panel(b, lintel, d + LAYER), point = (a, size) => [Math.cos(a) * size, foot + Math.sin(a) * size];
  p.fill(TILE, [...bow(0, foot, outer - 0.18), ...bow(0, foot, r + 0.25, Math.PI, 0)]);
  for (let i = 0; i < A.stones; i++) {
    const a = i * Math.PI / A.stones;
    p.line([point(a, r), point(a, outer)], 1);
    if (i % 2) continue;
    const mid = a + Math.PI / (2 * A.stones);
    p.fill(BRONZE, [point(mid, r + 0.27), point(mid - 0.05, r + 0.61), point(mid, outer - 0.19), point(mid + 0.05, r + 0.61)], 1);
  }
  p.finish();
  sun(b, lintel, 0, foot + outer + SUN.size - 0.16, 0);
};

// The two posts each wear the same cap and thin bronze fillets. In the sand,
// only a chipped upper edge, a seam through the stone and a trace of tile survive.
export const gatePost = (b, post, w, top, worn, side) => {
  const p = panel(b, post, w / 2 + LAYER), a = w / 2;
  if (worn) {
    p.fill("rose", [[-a, 0.73], [a, 0.73], [a, 0.98], [0.35, 0.98], [0, 0.84], [-0.24, 0.98], [-a, 0.98]]);
    p.fill("ochre-dk", [[-a, top], [-a, top - 0.72], [0.12, top - 0.3], [0.22, top - 0.48], [1.01, top], [0.6, top - 0.06]]);
    p.line([[0.22, top - 0.48], [-0.28, top - 1.45], [0.18, top - 1.7], [-0.72, top - 2.86]]);
    p.line([[-0.28, top - 1.45], [-0.87, top - 1.39], [-a, top - 1.82]]);
    p.line([[a, 1.94], [0.75, 1.94], [0.56, 1.66]]);
  } else {
    for (const y of [0.75, top - 1.36]) {
      p.fill(TILE, [[-a, y], [a, y], [a, y + 0.51], [-a, y + 0.51]]);
      p.line([[-a, y - 0.15], [a, y - 0.15]]);
    }
    const cap = new THREE.BoxGeometry(w + 0.54, 0.42, w + 0.54).translate(0, top, 0);
    const roof = new THREE.ConeGeometry((w + 0.55) / Math.SQRT2, 1.26, 4).rotateY(Math.PI / 4).translate(0, top + 0.84, 0);
    post.add(new THREE.Mesh(cap, b.kit.flat("peach")), new THREE.Mesh(roof, b.kit.shaded(TILE)), b.kit.lines([...b.edges(cap), ...b.edges(roof)], b.firm));
    const x = side * 0.25;
    p.fill(BRONZE, [[x, 5.38], [x + 0.44, 6.42], [x, 7.52], [x - 0.44, 6.42]]);
    for (const k of [-1, 1]) p.line([[x + k * 0.71, 6.15], [x + k * 0.71, 7.44]]);
  }
  p.finish();
};

// The bronze cornice belongs to the roof, even after the great curl lifts it off its tower.
export const cornice = (b, tower, r, height, { sides, eave, roof }) => {
  const lip = new THREE.CylinderGeometry(r + 0.52, r + 0.14, 0.9, sides).rotateY(Math.PI / sides).translate(0, height - 0.45, 0);
  const seams = b.edges(lip);
  for (let k = 0; k < sides; k++) {
    const a = (k * 2 + 1) * Math.PI / sides;
    seams.push(Math.cos(a) * (r + eave), height, Math.sin(a) * (r + eave), 0, height + roof, 0);
  }
  tower.add(new THREE.Mesh(lip, b.kit.shaded(BRONZE)), b.kit.lines(seams, b.firm));
};

export const towerWindows = (b, tower, face, sides) => {
  const W = WINDOWS, top = W.sill + W.high;
  const g = new THREE.Group(), p = panel(b, g, face + LAYER);
  p.fill("rock-dark", [[W.half, W.sill], ...bow(0, top, W.half), [-W.half, W.sill]]);
  p.line([[0, W.sill], [0, top + W.half]], 1);
  p.fill(BRONZE, [[-1, W.sill - 0.32], [1, W.sill - 0.32], [1, W.sill], [-1, W.sill]]);
  p.line(bow(0, top, W.half + 0.27));
  p.finish();
  // The lens always looks north, so the back of the tower needs no windows.
  for (let i = -Math.floor(sides / 4); i <= Math.floor(sides / 4); i++) {
    const window = g.clone();
    window.rotation.y = Math.PI * 2 * i / sides;
    tower.add(window);
  }
};

// The front of the stump keeps the scar of the old gateway. Vines thread through it in the grove.
export const stump = (b, tower, face, grown) => {
  const p = panel(b, tower, face + LAYER);
  p.fill(grown ? DEEP : "ochre-dk", [[-1.04, 0], [-1.04, 3.8], [-0.48, 4.26], [-0.06, 3.98], [0.46, 4.54], [1.04, 4.1], [1.04, 0]]);
  p.line([[-0.06, 3.98], [0.18, 5], [-0.48, 5.38], [0.72, 7]]);
  for (const [x, y] of [[-2.9, 4.4], [-1.7, 3.2], [1.58, 2.82], [2.78, 4.7]]) {
    p.line([[x - 0.44, y], [x, y - 0.08], [x + 0.32, y]]);
  }
  p.finish();
  if (grown) {
    frond(b, tower, 0.08, 2, face + 0.14, 1, 1.17);
    frond(b, tower, -0.5, 1.56, face + 0.1, -1, 0.72);
  }
};

// A curling shoot grows from the root over the gate or from a giant's trunk.
export const frond = (b, tree, x, y, z, side, size) => {
  const g = new THREE.Group(), p = panel(b, g, 0);
  g.position.set(x, y, z);
  g.scale.set(side * size, size, 1);
  tree.add(g);
  const stem = draw.curve([[0, 0], [1.2, 0.66], [2, 1.93], [3.2, 2.54]], 0.22);
  const spine = [...stem, ...draw.curl(stem.at(-1), draw.heading(stem, stem.length - 1), 0.72, 1.2, -1)];
  p.fill(DEEP, draw.limb(spine, 0.3, 0.024));
  for (const [u, lean, length] of [[0.24, 1.18, 1.8], [0.43, -1.32, 2], [0.54, 1.4, 1.4], [0.7, -1.18, 1.2], [0.83, 1.05, 0.88]]) {
    const i = Math.floor(u * stem.length), root = stem[i], a = draw.heading(stem, i) + lean;
    p.fill(lean > 0 ? MINT : DEEP, draw.almond(root, a, length, length * 0.42, 0.23), 1);
    p.line([root, [root[0] + Math.cos(a) * length * 0.64, root[1] + Math.sin(a) * length * 0.64]], 2);
  }
  p.finish();
};
