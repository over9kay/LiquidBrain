/* ------------------------------------------------------------------
   FLAME CLUE — a worn plate by the blue torch, with a picture cut
   into it: how the lantern is lit with the torch's blue flame.

   It lies across the steps from the rune plate (world/runeclues.js),
   on the other side of the torch, tipped back a little. Unlike the
   runes, this picture needs no light to be seen: it is cut deep and
   shows by day, which is when it is meant for. A sun stands over it;
   below, a figure holds a lantern on a staff out to a flame on its
   stand, and a few dashes leap from the flame to the lantern.

   Nothing happens when it is clicked, and there are no words about it.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const PLACE = { id: "flame-clue-torch", label: "Plate by the torch: the lantern lit at the flame", torch: [7.5, 8], seed: 4 };   // where it lies: across from the torch and before the rock, mirroring the rune plate (whose place is [-7.5, 8])
const PLATE = { deep: 0.3, lean: 0.55, size: 1.35 };   // how thick it is, how far it lies back (radians: 0 would stand upright), and how much bigger than the rune plate it is drawn, so its picture can be made out
// its outline, seen from the front: x from its middle, y from its foot
const OUTLINE_OF_IT = [[-0.7, 0], [-0.74, 1.1], [-0.6, 1.8], [-0.2, 2.06], [0.3, 2.02], [0.66, 1.7], [0.74, 0.9], [0.68, 0]];
const CORNERS = [0, 2, 3, 4, 5, 7];   // the points of that outline where an edge runs back through the stone
const CARVE = { pen: 2.2, ink: 0.8 };   // the picture's cut: how thick in pixels at full weight, how strongly it shows

/* the picture, as strokes of [x, y] points on the plate's face (x from its middle, y from its foot) */
const ring = (cx, cy, r, n = 12) => Array.from({ length: n + 1 }, (_, j) => [cx + Math.cos(j / n * Math.PI * 2) * r, cy + Math.sin(j / n * Math.PI * 2) * r]);
const picture = () => {
  const paths = [];
  // the sun, high on the left, with its rays: it is day
  paths.push(ring(-0.36, 1.62, 0.13));
  for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2; paths.push([[-0.36 + Math.cos(a) * 0.19, 1.62 + Math.sin(a) * 0.19], [-0.36 + Math.cos(a) * 0.27, 1.62 + Math.sin(a) * 0.27]]); }
  // the torch on the right: its stand, its bowl, its flame
  paths.push([[0.42, 0.2], [0.42, 0.78]], [[0.32, 0.78], [0.52, 0.78]], [[0.42, 0.8], [0.52, 0.94], [0.47, 1.1], [0.42, 1.26], [0.37, 1.1], [0.32, 0.94], [0.42, 0.8]]);
  // the figure on the left: a cloak and a head, an arm out to the staff
  const x = -0.4, foot = 0.2;
  paths.push([[x - 0.2, foot], [x, foot + 0.62], [x + 0.2, foot], [x - 0.2, foot]], ring(x, foot + 0.74, 0.09, 8), [[x + 0.06, foot + 0.4], [-0.12, foot + 0.52]]);
  // its staff, the arm at its top, and the lantern hanging from it, held out toward the flame
  const sx = -0.12, top = 1.12, lx = 0.12;
  paths.push([[sx, foot], [sx, top]], [[sx, top - 0.04], [lx, top - 0.04]], [[lx, top - 0.04], [lx, top - 0.1]], [[lx - 0.06, top - 0.1], [lx + 0.06, top - 0.1], [lx + 0.06, top - 0.26], [lx - 0.06, top - 0.26], [lx - 0.06, top - 0.1]]);
  // what leaps from the flame to the lantern
  paths.push([[0.36, 1.18], [0.31, 1.2]], [[0.27, 1.19], [0.23, 1.15]], [[0.21, 1.1], [0.2, 1.06]]);
  return paths;
};

export const makeFlameClue = (kit) => {
  const { scene, flat, shaded, inkLine, lines, cast, clip, sinks, hash, put, torch, OUTLINE, FINE } = kit;
  const d = PLATE.deep / 2, f = d + 0.012;   // f: just in front of the face
  const stone = new THREE.ExtrudeGeometry(new THREE.Shape(OUTLINE_OF_IT.map(([x, y]) => new THREE.Vector2(x, y))), { depth: PLATE.deep, bevelEnabled: false });
  stone.translate(0, 0, -d);
  // the plate lies back: every point is carried back by as much as it stands high, so its foot stays flat on the sand
  const back = (x, y, z) => [x, y * Math.cos(PLATE.lean), z - y * Math.sin(PLATE.lean)];
  const lain = (segs) => { const o = []; for (let i = 0; i < segs.length; i += 3) o.push(...back(segs[i], segs[i + 1], segs[i + 2])); return o; };
  { const at = stone.attributes.position; for (let i = 0; i < at.count; i++) at.setXYZ(i, ...back(at.getX(i), at.getY(i), at.getZ(i))); stone.computeVertexNormals(); }
  const edges = [];
  for (const z of [-d, d]) for (let i = 0; i < OUTLINE_OF_IT.length; i++) { const a = OUTLINE_OF_IT[i], b = OUTLINE_OF_IT[(i + 1) % OUTLINE_OF_IT.length]; edges.push(a[0], a[1], z, b[0], b[1], z); }
  for (const i of CORNERS) edges.push(OUTLINE_OF_IT[i][0], OUTLINE_OF_IT[i][1], -d, OUTLINE_OF_IT[i][0], OUTLINE_OF_IT[i][1], d);

  const g = new THREE.Group();
  g.position.set(torch.x + PLACE.torch[0], 0, torch.z + PLACE.torch[1]);
  g.rotation.y = (hash(PLACE.seed, 1, 81) - 0.5) * 0.4;
  scene.add(g);
  put(g, PLACE.id, { label: PLACE.label, size: [2.1, 2.4, 2] });   // the map editor lists it

  const plate = new THREE.Group();
  plate.add(new THREE.Mesh(stone, [flat("lav-lt"), shaded("lav")]), lines(lain(edges), inkLine("ink", 1.9, OUTLINE)));
  // its age: a crack down one side
  plate.add(lines(lain([0.62, 1.4, f, 0.5, 1.32, f, 0.5, 1.32, f, 0.56, 1.1, f]), inkLine("ink", 1.1, FINE)));
  // the picture, cut deep: it shows in any light
  const segs = [];
  for (const path of picture()) for (let j = 0; j < path.length - 1; j++) segs.push(path[j][0], path[j][1], f, path[j + 1][0], path[j + 1][1], f);
  plate.add(lines(lain(segs), inkLine(kit.SHADE_INK, CARVE.pen, { over: 0, wob: 0.5, opacity: CARVE.ink })));
  plate.scale.setScalar(PLATE.size);
  g.add(plate);
  clip(g);
  g.updateWorldMatrix(true, true);

  // its shadow follows the sun; and like every solid thing it sinks away before the lens would cut it
  const world = (c) => new THREE.Vector3(...back(...c)).applyMatrix4(plate.matrixWorld).toArray();
  const corners = OUTLINE_OF_IT.flatMap(([x, y]) => [-d, d].map(z => world([x, y, z])));
  const shadow = cast(corners);
  scene.add(shadow);
  const xs = corners.map(c => c[0]), zs = corners.map(c => c[2]);
  const box = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  sinks(g, box.maxZ, [shadow]);

  return { box, at: { x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2 } };   // the walker goes round it
};
