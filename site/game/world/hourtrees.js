/* The dry trees at the hour shown in the figure's face. At the rock door and all along the
   plain the same bough curls over the same dark shape. Only the one in the south reaches out. */
import * as THREE from "three";
import { BONE, CLOAK, CLOAK_HALF, CLOAK_SHADE } from "./ajal.js";

// The first two stand either side of the door in the rock, measured from its threshold.
// The others stand in loose groups on the plain. Each row gives east, south and scale.
const AT_DOOR = [[-7.5, 5, 0.88], [5, 7, 0.78]];
const TREES = [
  [-36, -1718, 1.1], [10, -1664, 0.94], [-9, -1615, 0.82], [76, -1588, 1.25],
  [-32, -1306, 1.16], [6, -1226, 0.9], [62, -1194, 1.2], [-86, -887, 1.28],
  [-11, -824, 0.84], [29, -802, 1.2], [9, -556, 1.04], [-42, -491, 0.87],
  [42, -295, 1.16], [-7, -250, 1.06], [98, -187, 1.2], [-59, -117, 1.3],
  [8, -90, 0.89], [-12, -48, 1.08], [39, -23, 1.14], [-8, 6, 0.86],
  [28, 62, 1.02], [-50, 93, 1.26], [6, 146, 0.96], [-24, 178, 1.06],
  [41, 195, 1.2], [-106, 324, 1.17], [126, 397, 1.32], [-8, 562, 1.06],
];
const FIGURE = { x: 2.45, z: 1.2, face: 2.9, wide: 0.17, high: 0.24 };   // beneath the bough, with a blank face
const TRUNK = { wide: 0.6, deep: 0.4 };   // half the room a trunk takes up on the ground

export const makeHourTrees = (kit) => {
  const { scene, put, tree, door, flat, lines, inkLine, clip, cast, putAway, sinks } = kit;
  const obstacles = [], shadows = [];
  // These are impressions of him. No clock hand, no sleeve, no leaves and no second embrace.
  const outline = [...CLOAK_HALF, ...CLOAK_HALF.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  const shape = points => new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))));
  const edge = outline.flatMap(([x, y], i) => [x, y, 0.012, ...outline[(i + 1) % outline.length], 0.012]);
  const figure = new THREE.Group();
  const cloak = new THREE.Mesh(shape(outline), flat(CLOAK));
  const side = new THREE.Mesh(shape([...CLOAK_HALF, [0.2, 2.4], [0.32, 0]]), flat(CLOAK_SHADE));
  side.position.z = 0.006;
  const face = new THREE.Mesh(new THREE.CircleGeometry(1, 24), flat(BONE));
  face.scale.set(FIGURE.wide, FIGURE.high, 1);
  face.position.set(0, FIGURE.face, 0.016);
  figure.add(cloak, side, face, lines(edge, inkLine("ink")));
  figure.position.set(FIGURE.x, 0, FIGURE.z);
  clip(figure);

  const atDoor = AT_DOOR.map(([dx, dz, size]) => [door.at.x + dx, door.at.z + dz, size]);
  for (const [i, [x, z, size]] of [...atDoor, ...TREES].entries()) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.set(size, size, size);
    // Share the bare tree's geometry and ink. A distant group outside the picture need not draw even its pen strokes.
    g.add(...tree.bare.map(m => m.clone()), figure.clone());
    g.traverse(o => { if (o.geometry) o.frustumCulled = true; });
    scene.add(g);
    put(g, `hour-tree-${i + 1}`, { label: `Dry tree at his hour ${i + 1}`, size: [7 * size, 7 * size, 2 * size], can: "move size", flat: true });

    const { x: tx, z: tz } = g.position;
    const w = TRUNK.wide * g.scale.x, d = TRUNK.deep * g.scale.z;
    obstacles.push({ box: { minX: tx - w, maxX: tx + w, minZ: tz - d, maxZ: tz + d } });
    // As with the real tree, the shadow stays under the figure through the turn of the sun.
    const crown = [[-3, 5], [-0.5, 7], [3, 5]].map(([u, v]) => [tx + u * g.scale.x, v * g.scale.y, tz]);
    const shadow = cast([[tx - w, 0, tz - d], [tx + w, 0, tz + d], ...crown], { still: true, flat: [tx, tz] });
    scene.add(shadow);
    shadows.push(shadow);
    sinks(g, tz + FIGURE.z * g.scale.z, [shadow]);
  }
  // The sun need only redraw these shadows in the one hour when they can be seen.
  return { obstacles, shadows: shown => shadows.forEach(s => putAway(s, !shown)) };
};
