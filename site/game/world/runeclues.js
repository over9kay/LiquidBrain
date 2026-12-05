/* ------------------------------------------------------------------
   RUNE CLUES — three worn plates of stone with four runes on them.

   Each lies half buried in the sand, tipped up a little: one near the
   blue torch at the mountain's gate, two out on the plain (PLACES).
   By day, and at night without a light, a plate is bare. Carry the
   burning lantern to it and its light shows four runes cut into it,
   one above the other: the word the slots in the front stone wait for
   (world/runes.js), in the order it goes in, top to bottom.

   Nothing happens when a plate is clicked, and there are no words
   about it anywhere: it is for the player to find.
------------------------------------------------------------------- */
import * as THREE from "three";
import { runeSegs } from "./runes.js";

/* tweak freely */
const WORD = ["w", "i", "n", "d"];   // the runes on every plate, top to bottom
// where the plates lie. The first is set down from the torch (across from it, and before the rock); the others from the middle of the plain
const PLACES = [
  { id: "wind-clue-torch", label: "Rune plate by the torch (seen by lantern light)", torch: [-7.5, 8], seed: 1 },
  { id: "wind-clue-east", label: "Rune plate in the east (seen by lantern light)", x: 58, z: 64, seed: 2 },
  { id: "wind-clue-west", label: "Rune plate in the west (seen by lantern light)", x: -72, z: -330, seed: 3 },
];
const PLATE = { deep: 0.3, lean: 0.8 };   // a plate: how thick it is, and how far it lies back (radians: 0 would stand upright)
// its outline, seen from the front: x from its middle, y from its foot
const OUTLINE_OF_IT = [[-0.62, 0], [-0.66, 0.9], [-0.5, 1.72], [-0.12, 1.98], [0.36, 1.9], [0.6, 1.5], [0.68, 0.7], [0.6, 0]];
const CORNERS = [0, 2, 3, 4, 5, 7];   // the points of that outline where an edge runs back through the stone
const CARVE = { size: 0.4, pitch: 0.43, low: 0.3, pen: 2.5, ink: 0.95 };   // the runes: how big each is, how far apart their middles are, how high the lowest one's middle is, how thick the cut is in pixels at full weight, how strongly it shows when fully lit
const EDGE = 1.6;   // the last stretch of the lantern's light over which the runes fade in

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeRuneClues = (kit) => {
  const { scene, flat, shaded, inkLine, lines, cast, clip, sinks, hash, put, lantern, torch, OUTLINE, FINE } = kit;
  const stone = new THREE.ExtrudeGeometry(new THREE.Shape(OUTLINE_OF_IT.map(([x, y]) => new THREE.Vector2(x, y))), { depth: PLATE.deep, bevelEnabled: false });
  const d = PLATE.deep / 2, f = d + 0.012;   // f: just in front of the face
  stone.translate(0, 0, -d);
  // the plate lies back: every point is carried back by as much as it stands high, so its foot stays flat on the sand
  // (turning it instead would push its lower edge under the ground, where it would show through)
  const back = (x, y, z) => [x, y * Math.cos(PLATE.lean), z - y * Math.sin(PLATE.lean)];
  const lain = (segs) => { const o = []; for (let i = 0; i < segs.length; i += 3) o.push(...back(segs[i], segs[i + 1], segs[i + 2])); return o; };
  { const at = stone.attributes.position; for (let i = 0; i < at.count; i++) at.setXYZ(i, ...back(at.getX(i), at.getY(i), at.getZ(i))); stone.computeVertexNormals(); }
  // lit from the left like everything here: the face is the pale one, the sides are hatched where the light does not reach
  const mats = [flat("lav-lt"), shaded("lav")], ink = inkLine("ink", 1.9, OUTLINE), fine = inkLine("ink", 1.1, FINE);
  const edges = [];
  for (const z of [-d, d]) for (let i = 0; i < OUTLINE_OF_IT.length; i++) { const a = OUTLINE_OF_IT[i], b = OUTLINE_OF_IT[(i + 1) % OUTLINE_OF_IT.length]; edges.push(a[0], a[1], z, b[0], b[1], z); }
  for (const i of CORNERS) edges.push(OUTLINE_OF_IT[i][0], OUTLINE_OF_IT[i][1], -d, OUTLINE_OF_IT[i][0], OUTLINE_OF_IT[i][1], d);

  const plates = PLACES.map((place) => {
    const g = new THREE.Group();
    if (place.torch) g.position.set(torch.x + place.torch[0], 0, torch.z + place.torch[1]);
    else g.position.set(place.x, 0, place.z);
    g.rotation.y = (hash(place.seed, 1, 81) - 0.5) * 0.5;
    scene.add(g);
    put(g, place.id, { label: place.label, size: [1.4, 1.5, 1.6] });   // the map editor lists it

    const plate = new THREE.Group();
    plate.add(new THREE.Mesh(stone, mats), lines(lain(edges), ink));
    // its age: a crack and a pit or two on the face, each plate its own
    const r = (n) => hash(place.seed, n, 83), cx = (r(1) - 0.5) * 0.5;
    plate.add(lines(lain([-0.6, 1.2 + r(2) * 0.3, f, -0.42, 1.14 + r(2) * 0.3, f, -0.42, 1.14 + r(2) * 0.3, f, -0.36, 0.98 + r(2) * 0.3, f, 0.42 + cx * 0.2, 0.3, f, 0.52 + cx * 0.2, 0.26, f]), fine));
    // what is cut into it: four runes, one above the other, by an unsteady hand. They only show in the lantern's light
    const cut = inkLine(kit.SHADE_INK, CARVE.pen, { over: 0, wob: 0.5, opacity: 0 });
    const carving = lines(lain(WORD.flatMap((letter, i) => runeSegs(letter, (hash(place.seed, i, 85) - 0.5) * 0.06, CARVE.low + (WORD.length - 1 - i) * CARVE.pitch, CARVE.size / 2, f))), cut);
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
    return { box, at: { x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2 }, carving, cut };
  });

  return {
    obstacles: plates,   // the walker goes round them
    // every frame: the runes show as far as the carried lantern's light lies on each plate
    frame: () => {
      const l = lantern.light();
      for (const p of plates) {
        const k = lantern.held() ? l.power * smooth((l.reach - Math.hypot(p.at.x - l.x, p.at.z - l.z)) / EDGE) : 0;
        p.carving.visible = k > 0.01;
        p.cut.opacity = k * CARVE.ink;
      }
    },
  };
};
