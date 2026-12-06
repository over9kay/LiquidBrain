/* ------------------------------------------------------------------
   KEY PLATE — a worn plate of stone that says what the key is for.

   It lies half buried in the sand a little south of where a game
   starts, behind the lens: nobody sees it who does not turn round and
   walk that way. The key stands beside it (world/key.js).
   By day, and at night without a light, the plate is bare. Carry the
   burning lantern to it and its light shows what is cut into it: the
   gable of a house with its door, and under it a key.

   Nothing happens when it is clicked, and there are no words about it
   anywhere: it is for the player to find.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const HOME = { x: -6.6, z: 83.4 };   // where it lies: south of the start (a game starts at z 26 on a wide screen and at 58 on a tall one), beside the key
const TURN = 0.22;                   // how far it is turned toward the key, in radians
const PLATE = { deep: 0.3, lean: 0.8 };   // the plate: how thick it is, and how far it lies back (radians: 0 would stand upright)
// its outline, seen from the front: x from its middle, y from its foot
const OUTLINE_OF_IT = [[-0.7, 0], [-0.74, 0.86], [-0.6, 1.6], [-0.2, 1.94], [0.3, 1.98], [0.62, 1.62], [0.74, 0.8], [0.66, 0]];
const CORNERS = [0, 2, 3, 4, 5, 7];   // the points of that outline where an edge runs back through the stone
const CARVE = { pen: 2.5, ink: 0.95, shake: 0.035 };   // the carving: how thick the cut is in pixels at full weight, how strongly it shows when fully lit, how unsteady the carver's hand was
// what is cut into it, as pen strokes on the plate's face (x from its middle, y from its foot).
// The house: its walls, the gable on them, the door
const HOUSE = [
  [[-0.38, 1.02], [-0.38, 1.42], [0.38, 1.42], [0.38, 1.02], [-0.38, 1.02]],
  [[-0.47, 1.4], [0, 1.78], [0.47, 1.4]],
  [[-0.09, 1.02], [-0.09, 1.26], [0.09, 1.26], [0.09, 1.02]],
];
// the key under it, lying on its side: its ring (and the hole in it), its shaft, two teeth
const KEY = [
  [[-0.2, 0.52], [-0.26, 0.61], [-0.36, 0.63], [-0.44, 0.56], [-0.44, 0.46], [-0.36, 0.39], [-0.26, 0.41], [-0.2, 0.5], [-0.2, 0.52]],
  [[-0.3, 0.51], [-0.34, 0.54], [-0.37, 0.51], [-0.34, 0.48], [-0.3, 0.51]],
  [[-0.2, 0.51], [0.42, 0.51]],
  [[0.26, 0.51], [0.26, 0.38]],
  [[0.38, 0.51], [0.38, 0.36]],
];
const EDGE = 1.6;   // the last stretch of the lantern's light over which the carving fades in

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeKeyPlate = (kit) => {
  const { scene, flat, shaded, inkLine, lines, cast, clip, sinks, hash, put, lantern, OUTLINE, FINE } = kit;
  const g = new THREE.Group();
  g.position.set(HOME.x, 0, HOME.z);
  g.rotation.y = TURN;
  scene.add(g);
  put(g, "key-plate", { label: "Plate with the house and the key (seen by lantern light)", size: [1.5, 1.5, 1.6] });   // the map editor lists it

  const stone = new THREE.ExtrudeGeometry(new THREE.Shape(OUTLINE_OF_IT.map(([x, y]) => new THREE.Vector2(x, y))), { depth: PLATE.deep, bevelEnabled: false });
  const d = PLATE.deep / 2, f = d + 0.012;   // f: just in front of the face
  stone.translate(0, 0, -d);
  // the plate lies back: every point is carried back by as much as it stands high, so its foot stays flat on the sand
  // (turning it instead would push its lower edge under the ground, where it would show through)
  const back = (x, y, z) => [x, y * Math.cos(PLATE.lean), z - y * Math.sin(PLATE.lean)];
  const lain = (segs) => { const o = []; for (let i = 0; i < segs.length; i += 3) o.push(...back(segs[i], segs[i + 1], segs[i + 2])); return o; };
  { const at = stone.attributes.position; for (let i = 0; i < at.count; i++) at.setXYZ(i, ...back(at.getX(i), at.getY(i), at.getZ(i))); stone.computeVertexNormals(); }
  // lit from the left like everything here: the face is the pale one, the sides are hatched where the light does not reach
  const edges = [];
  for (const z of [-d, d]) for (let i = 0; i < OUTLINE_OF_IT.length; i++) { const a = OUTLINE_OF_IT[i], b = OUTLINE_OF_IT[(i + 1) % OUTLINE_OF_IT.length]; edges.push(a[0], a[1], z, b[0], b[1], z); }
  for (const i of CORNERS) edges.push(OUTLINE_OF_IT[i][0], OUTLINE_OF_IT[i][1], -d, OUTLINE_OF_IT[i][0], OUTLINE_OF_IT[i][1], d);
  const plate = new THREE.Group();
  plate.add(new THREE.Mesh(stone, [flat("lav-lt"), shaded("lav")]), lines(lain(edges), inkLine("ink", 1.9, OUTLINE)));
  // its age: a crack and a pit or two on the face, in the thin broken line
  plate.add(lines(lain([0.62, 1.5, f, 0.46, 1.44, f, 0.46, 1.44, f, 0.4, 1.3, f, -0.62, 0.3, f, -0.5, 0.26, f, 0.5, 0.2, f, 0.58, 0.17, f]), inkLine("ink", 1.1, FINE)));
  // what is cut into it, by an unsteady hand: every point is set a little off its place, always the same way.
  // It only shows in the lantern's light
  const cut = inkLine(kit.SHADE_INK, CARVE.pen, { over: 0, wob: 0.5, opacity: 0 });
  const chain = (pts, id) => {
    const p = pts.map(([x, y], i) => [x + (hash(i, id, 91) - 0.5) * CARVE.shake, y + (hash(i, id, 97) - 0.5) * CARVE.shake]), s = [];
    for (let i = 0; i < p.length - 1; i++) s.push(p[i][0], p[i][1], f, p[i + 1][0], p[i + 1][1], f);
    return s;
  };
  const carving = lines(lain([...HOUSE, ...KEY].flatMap(chain)), cut);
  plate.add(carving);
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
  const at = { x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2 };

  return {
    box,   // the walker goes round it
    // every frame: the carving shows as far as the carried lantern's light lies on the plate
    frame: () => {
      const l = lantern.light();
      const k = lantern.held() ? l.power * smooth((l.reach - Math.hypot(at.x - l.x, at.z - l.z)) / EDGE) : 0;
      carving.visible = k > 0.01;
      cut.opacity = k * CARVE.ink;
    },
  };
};
