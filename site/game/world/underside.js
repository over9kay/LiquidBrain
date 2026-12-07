/* ------------------------------------------------------------------
   UNDERSIDE — what is overhead on the plain underneath, and the
   stairs that lead down to it.

   Below the door in the ground (world/trapdoor.js) lies a second
   plain: the same plain turned over. There is no sky there. Overhead
   is the underside of the plain above (CEILING): in it the feet of
   the avenue's stones show as they stand up there, worn and broken,
   and where the dry tree stands above, its roots hang down (ROOTS).

   A flight of steps comes down out of the ceiling where the door in
   the ground lies above (STAIRS). It is the only way down and the
   only way back up: click it and the wanderer goes to its foot and
   climbs out of the picture (scene.js, "the plain underneath").

   All of this is drawn only down there. The colours of the plain
   underneath are not set here: the whole picture is turned over at
   once (styles.css, .below).
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const CEILING = { y: 15, wide: 5000, color: "lav", pen: 1.5 };   // the underside of the plain above: how high it hangs, how far it reaches, its colour (as it is before the picture is turned over) and the pen for what shows in it
const FEET = { hatch: 3 };          // each stone's foot in the ceiling: its outline, and this many strokes across it
const ROOTS = { count: 9, reach: 3.2, long: [3.5, 8.5], pen: 2.4, sway: 0.5 };   // the dry tree's roots: how many hang down, how far around the trunk's place they start, how long they are (the shortest, the longest), their pen, and how far a root wanders sideways on its way down
const STAIRS = { steps: 20, run: 0.62, wide: 1.9, stand: 1.1 };   // the stairs: how many steps reach from the ground to the ceiling, how deep each is, how wide the flight is, and how far before the lowest step the wanderer stands to go up
const STONE = "paper";              // the steps' treads
const STONE_DARK = "peach";         // their fronts and the flight's sides

export const makeUnderside = (kit) => {
  const { scene, flat, shaded, inkLine, lines, hash, editable, avenue, door, tree, OUTLINE, FINE } = kit;
  const H = CEILING.y;

  /* ---------- the ceiling: one great flat shape, seen from below ---------- */
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(CEILING.wide, CEILING.wide), flat(CEILING.color, { side: THREE.DoubleSide }));
  lid.rotation.x = Math.PI / 2;
  lid.position.y = H;
  lid.frustumCulled = false;
  scene.add(lid);

  // the feet of the stones that stand above: the outline of each foot and a few strokes across it
  const feet = [], y = H - 0.03;
  for (const stone of avenue.stones) {
    const b = stone.body.base;
    for (let i = 0; i < 4; i++) { const p = b[i], q = b[(i + 1) % 4]; feet.push(p[0], y, p[2], q[0], y, q[2]); }
    for (let n = 1; n <= FEET.hatch; n++) {
      const k = n / (FEET.hatch + 1), a = [b[0][0] + (b[3][0] - b[0][0]) * k, b[0][2] + (b[3][2] - b[0][2]) * k], c = [b[1][0] + (b[2][0] - b[1][0]) * k, b[1][2] + (b[2][2] - b[1][2]) * k];
      feet.push(a[0], y, a[1], c[0], y, c[1]);
    }
  }
  const footLines = lines(feet, inkLine("ink", CEILING.pen, FINE));
  scene.add(footLines);

  // the roots of the dry tree: each starts near the trunk's place, wanders a little and thins out as it hangs down
  const rootSegs = [];
  for (let r = 0; r < ROOTS.count; r++) {
    const a = hash(r, 1, 95) * Math.PI * 2, d = hash(r, 2, 95) * ROOTS.reach, long = ROOTS.long[0] + hash(r, 3, 95) * (ROOTS.long[1] - ROOTS.long[0]);
    let x = tree.x + Math.cos(a) * d, z = tree.z + Math.sin(a) * d * 0.4, at = H;
    for (let s = 0; s < 7; s++) {
      const nx = x + (hash(r, s, 96) - 0.5) * ROOTS.sway, ny = at - long / 7;
      rootSegs.push(x, at, z, nx, ny, z);
      // here and there a thin side root leaves it
      if (s > 0 && hash(r, s, 97) < 0.4) rootSegs.push(x, at, z, x + (hash(r, s, 98) - 0.5) * 1.4, at - 0.7, z);
      x = nx; at = ny;
    }
  }
  scene.add(lines(rootSegs, inkLine("ink", ROOTS.pen, { ...OUTLINE, wob: 0.8 })));

  /* ---------- the stairs: they come down out of the ceiling under the door in the ground, toward you ---------- */
  const S = STAIRS, rise = H / S.steps, w = S.wide / 2, g = new THREE.Group();
  // the top step lies under the door's middle; the flight runs south from there, so that its foot is nearest the lens
  g.position.set(door.x, 0, door.z);
  scene.add(g);
  editable({ id: "stairs-below", label: "Stairs on the plain underneath (they follow the door in the ground)", x: door.x, z: door.z + S.steps * S.run / 2, rot: 0, size: [S.wide, H, S.steps * S.run], can: "" });   // lists it in the local map editor; it is moved by moving the door
  const tread = flat(STONE, { side: THREE.DoubleSide }), front = shaded(STONE_DARK, { side: THREE.DoubleSide }), edges = [];
  const quad = (pts, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  };
  for (let i = 0; i < S.steps; i++) {
    // step i, counted from the ground: its front stands at z0 and its tread runs back to z1
    const z0 = (S.steps - i) * S.run, z1 = z0 - S.run, y0 = i * rise, y1 = y0 + rise;
    g.add(quad([[-w, y0, z0], [w, y0, z0], [w, y1, z0], [-w, y1, z0]], front), quad([[-w, y1, z0], [w, y1, z0], [w, y1, z1], [-w, y1, z1]], tread));
    edges.push(-w, y1, z0, w, y1, z0);
    for (const s of [-1, 1]) edges.push(s * w, y0, z0, s * w, y1, z0, s * w, y1, z0, s * w, y1, z1);
  }
  // its two sides, closed down to the ground, so that nobody sees under the steps
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(S.steps * S.run, 0), ...Array.from({ length: S.steps }, (_, i) => [new THREE.Vector2((S.steps - i) * S.run, (i + 1) * rise), new THREE.Vector2((S.steps - i - 1) * S.run, (i + 1) * rise)]).flat()]);
    const side = new THREE.Mesh(new THREE.ShapeGeometry(shape), front);
    side.rotation.y = -Math.PI / 2;
    side.position.x = s * w;
    g.add(side);
    edges.push(s * w, 0, 0, s * w, 0, S.steps * S.run);
  }
  g.add(lines(edges, inkLine("ink", 1.7, OUTLINE)));
  // what the pointer hits: the whole flight
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(S.wide, H, S.steps * S.run));
  mesh.position.set(0, H / 2, S.steps * S.run / 2);
  mesh.visible = false;
  mesh.userData.stairs = true;
  g.add(mesh);
  g.updateWorldMatrix(true, true);

  const far = door.z + S.steps * S.run;
  return {
    mesh,
    // the ceiling, for the map editor: it hides it while its lens looks down from above (y: how high it hangs)
    overhead: { y: H, objects: [lid, footLines] },
    // the walker goes round the flight; foot: where it stands to go up, and where it arrives when it comes down
    box: { minX: door.x - w, maxX: door.x + w, minZ: door.z - 0.5, maxZ: far },
    foot: new THREE.Vector3(door.x, 0, far + S.stand),
    // the lowest steps: where it walks to as it starts to climb
    onto: new THREE.Vector3(door.x, 0, far - S.run * 2),
  };
};
