/* ------------------------------------------------------------------
   CLUE — an old stone on the way to the dry tree, with a name on it.

   By day, and at night without a light, it is a bare, weathered slab,
   leaning a little, with a crack or two. Carry the lantern to it at
   night and its light shows what was cut into the stone long ago:
   three letters in an old script, अजल (Ajal, the name of the figure
   under the dry tree, which the game never says anywhere else), and
   beside them a skull, scratched crudely with a few strokes.

   The letters are drawn here as pen strokes, traced by hand: nothing
   is loaded for them, and no font of the visitor's is needed.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const HOME = { x: -36, z: 184 };   // where it stands: a little way before the dry tree, for one who comes from the start
const SLAB = { deep: 0.5, lean: 0.09, tip: -0.04, sunk: 0.1 };   // the stone: how thick it is, how far it leans back and to the side (radians), how deep it sits in the sand
// its outline, seen from the front: x from its middle, y from its foot
const OUTLINE_OF_IT = [[-1.42, 0], [-1.4, 0.62], [-1.24, 1.2], [-0.86, 1.52], [-0.2, 1.7], [0.42, 1.62], [0.72, 1.36], [1.06, 1.28], [1.3, 0.82], [1.44, 0]];
const CORNERS = [0, 3, 5, 6, 7, 8, 9];   // the points of that outline where an edge runs back through the stone
const CARVE = { size: 0.52, pen: 2.2, ink: 0.9 };   // the carving: how big the letters are (the height of one, about), how thick the cut is in pixels at full weight, how strongly it shows when fully lit
const SKULL = { size: 0.62, x: -0.86, y: 0.82 };     // the scratched skull: how big, and where on the stone's face (from its middle, from its foot)
const NAME = { x: -0.42, y: 0.6 };                 // where the name begins on the stone's face (its left end, the foot of its letters)
const EDGE = 1.6;                  // the last stretch of the lantern's light over which the carving fades in

// अजल, as pen strokes. One unit is the height of a letter; x runs right, y up from the foot of the letters.
const LETTERS = [
  // अ: a shape like a 3, a short bar, the upright
  [[0.05, 0.765], [0.19, 0.85], [0.35, 0.83], [0.44, 0.71], [0.38, 0.56], [0.23, 0.49], [0.39, 0.44], [0.46, 0.3], [0.4, 0.16], [0.23, 0.105], [0.06, 0.21], [-0.04, 0.41]],
  [[0.45, 0.39], [0.725, 0.39]],
  [[0.725, 0.85], [0.725, 0]],
  // ज: a bowl hanging from a bar, the upright
  [[1.01, 0.54], [1.07, 0.31], [1.24, 0.13], [1.44, 0.14], [1.56, 0.29], [1.585, 0.59]],
  [[1.25, 0.59], [1.735, 0.59]],
  [[1.735, 0.85], [1.735, 0]],
  // ल: a small hook, a long curve that ends in a tail, the upright
  [[2.465, 0.3], [2.48, 0.6]],
  [[2.725, 0.6], [2.4, 0.61], [2.22, 0.56], [2.11, 0.41], [2.15, 0.21], [2.35, 0]],
  [[2.725, 0.85], [2.725, 0]],
  // the line that runs along the top of the word
  [[0.525, 0.85], [2.94, 0.85]],
];
// the skull, scratched by an unpractised hand: a lopsided round, a jaw, two crosses for eyes, a nose, two teeth. One unit is its height.
const SCRATCH = [
  [[-0.2, -0.12], [-0.36, 0.02], [-0.4, 0.24], [-0.3, 0.44], [-0.06, 0.52], [0.2, 0.47], [0.37, 0.3], [0.38, 0.06], [0.22, -0.1]],
  [[-0.2, -0.12], [-0.22, -0.4], [0.2, -0.42], [0.22, -0.1]],
  [[-0.22, 0.26], [-0.1, 0.12]], [[-0.1, 0.27], [-0.21, 0.12]],
  [[0.1, 0.26], [0.22, 0.12]], [[0.22, 0.27], [0.11, 0.12]],
  [[0.0, 0.02], [0.0, -0.08]],
  [[-0.08, -0.22], [-0.08, -0.41]], [[0.07, -0.22], [0.07, -0.42]],
];

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeClue = (kit) => {
  const { scene, flat, shaded, inkLine, lines, cast, clip, sinks, hash, put, lantern, OUTLINE, FINE } = kit;
  const g = new THREE.Group();
  g.position.set(HOME.x, 0, HOME.z);
  scene.add(g);
  put(g, "old-stone", { label: "Old stone with the name (seen by lantern light)", size: [2.9, 1.7, SLAB.deep] });   // the map editor lists it

  // the slab: an uneven outline, worn round at the top with a piece broken off its right shoulder, given some thickness;
  // it leans back and a little to one side, and sits sunk in the sand
  const d = SLAB.deep / 2;
  const slab = new THREE.Group();
  slab.rotation.set(-SLAB.lean, 0, SLAB.tip);
  slab.position.y = -SLAB.sunk;
  const stone = new THREE.ExtrudeGeometry(new THREE.Shape(OUTLINE_OF_IT.map(([x, y]) => new THREE.Vector2(x, y))), { depth: SLAB.deep, bevelEnabled: false });
  stone.translate(0, 0, -d);
  // lit from the left like everything here: its face is the pale one, its sides are hatched where the light does not reach
  slab.add(new THREE.Mesh(stone, [flat("lav-lt"), shaded("lav")]));
  const edges = [];
  for (const z of [-d, d]) for (let i = 0; i < OUTLINE_OF_IT.length; i++) { const a = OUTLINE_OF_IT[i], b = OUTLINE_OF_IT[(i + 1) % OUTLINE_OF_IT.length]; edges.push(a[0], a[1], z, b[0], b[1], z); }
  for (const i of CORNERS) edges.push(OUTLINE_OF_IT[i][0], OUTLINE_OF_IT[i][1], -d, OUTLINE_OF_IT[i][0], OUTLINE_OF_IT[i][1], d);
  slab.add(lines(edges, inkLine("ink", 1.9, OUTLINE)));
  // its age: two cracks and a few pits on the face, in the thin broken line
  const f = d + 0.012;   // just in front of the face
  const worn = [[[0.6, 1.4], [0.5, 1.2], [0.62, 1.06]], [[-1.3, 0.5], [-1.08, 0.42], [-0.98, 0.24]], [[0.3, 0.34], [0.42, 0.3]], [[-0.6, 1.4], [-0.5, 1.37]], [[1.05, 0.5], [1.12, 0.44]]];
  const chain = (pts, ox = 0, oy = 0, k = 1) => { const s = []; for (let i = 0; i < pts.length - 1; i++) s.push(ox + pts[i][0] * k, oy + pts[i][1] * k, f, ox + pts[i + 1][0] * k, oy + pts[i + 1][1] * k, f); return s; };
  slab.add(lines(worn.flatMap(c => chain(c)), inkLine("ink", 1.1, FINE)));

  // what is cut into it: the name and the skull, in dark ink that only shows in the lantern's light. A carver's hand is not
  // steady: every point is set a little off its place, always the same way
  const cut = inkLine(kit.SHADE_INK, CARVE.pen, { over: 0, wob: 0.5, opacity: 0 });
  const shaky = (pts, id, by) => pts.map(([x, y], i) => [x + (hash(i, id, 61) - 0.5) * by, y + (hash(i, id, 67) - 0.5) * by]);
  const carving = lines([
    ...LETTERS.flatMap((s, i) => chain(shaky(s, i, 0.03), NAME.x, NAME.y, CARVE.size)),
    ...SCRATCH.flatMap((s, i) => chain(shaky(s, i + 20, 0.05), SKULL.x, SKULL.y, SKULL.size)),
  ], cut);
  slab.add(carving);
  g.add(slab);
  clip(g);
  g.updateWorldMatrix(true, true);

  // its shadow follows the sun; and like every solid thing it sinks away before the lens would cut it
  const world = (c) => new THREE.Vector3(...c).applyMatrix4(slab.matrixWorld).toArray();
  const corners = OUTLINE_OF_IT.flatMap(([x, y]) => [-d, d].map(z => world([x, y, z])));
  const shadow = cast(corners.map(([x, y, z]) => [x, Math.max(0, y), z]));
  const xs = corners.map(c => c[0]), zs = corners.map(c => c[2]);
  const room = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  sinks(g, room.maxZ, [shadow]);
  const at = { x: (room.minX + room.maxX) / 2, z: room.maxZ };   // the middle of its face, on the ground

  return {
    box: room,   // the walker goes round it
    // every frame: the carving shows as far as the carried lantern's light lies on the stone
    frame: () => {
      const l = lantern.light();
      const k = lantern.held() ? l.power * smooth((l.reach - Math.hypot(at.x - l.x, at.z - l.z)) / EDGE) : 0;
      carving.visible = k > 0.01;
      cut.opacity = k * CARVE.ink;
    },
  };
};
