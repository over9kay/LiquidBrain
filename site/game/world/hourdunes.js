/* ------------------------------------------------------------------
   HOUR DUNES — the Ring of Hours as it lies there now: under sand.

   The sand lies to the window sills. Of the round wall the upper
   part still stands in most places, worn and broken, and where it
   has fallen the sand has gone over it. A round of darker sand, wide
   as a road, lies along it. The gate is choked: sand fills it to the
   top between its two worn posts. Beside it, to the west, a dune has
   gone over the wall, and that is the way in. In the middle stands
   the stump of the tower with sand heaped at its foot, in the faint
   round of the dry pool, and where the young trees stood there are a
   few dead trunks.

   The low dune west of the gate rises over the fallen wall, a way
   into the round even before the wanderer has turned its first dial.
------------------------------------------------------------------- */
import * as THREE from "three";
import { gatePost, sun } from "./hourtrim.js";

/* tweak freely. Directions round the ring are in degrees: 0 east, 90 south (the gate), 180 west, 270 north */
const BAND = 15;   // the width of the darker sand that lies along the wall
// what still stands of the wall: [from, to, how tall it looks out of the sand]. Where nothing is listed the wall has
// fallen and the sand lies over it: there the ruin is walked into
const WALLS = [[-6, 20, 4.2], [20, 30, 2.2], [44, 60, 2.8], [60, 84.6, 4.6], [95.4, 101, 3.6], [101, 104, 1.4], [118, 121, 1.2], [121, 140, 3.4], [140, 150, 5], [163, 190, 2.8], [190, 201, 4.4],
  [214, 250, 4.6], [250, 262, 3], [262, 290, 3.2], [304, 332, 5.4], [332, 346, 2.6]];
// the gate: how thick its two posts are and how tall each still stands (east, west), and the sand that chokes it
// between them: how wide, how deep and how tall that heap is
const GATE = { post: 3.2, tall: [6, 4.4], heap: [9.4, 5, 3.3] };
// the dune west of the gate: direction, width, length across the wall, height at the crest and number of bowed lines.
// Its outer foot stays just inside the rim where the Ring of Hours gives way to the flat plain.
const DUNE = { at: 111, wide: 17, long: 21, high: 2.4, lines: 5 };
// the tower's stump (world/hourtower.js draws it): how wide the sand is heaped round its foot
const STUMP = { heap: 15 };
const CLAY = "light-dark(#d59c76, #7a5067)";   // the worn faces of stone under the sand
const SPLITS = [[-11, 6], [3, 10], [10, -6], [-8, -9]];   // where cracks start in the baked bed of the pool
// the dead trunks where the young trees stood: [x, z, how tall, how far it leans (radians)]
const TRUNKS = [[-8, 28, 3.4, 0.2], [8, 36, 2.6, -0.3], [-8, 44, 3, -0.16], [8, 52, 3.8, 0.24]];
// the low lines of sand inside the round: [where (east, south of the middle), how long, how much it bows]
const DRIFTS = [[-34, -22, 26, 3], [22, -38, 20, -2.4], [-26, 30, 30, -3], [4, 44, 18, 2], [-46, 4, 14, 1.6]];

export const layDunes = (b) => {
  const { kit, plan: P, rad } = b, { flat, shaded } = kit;
  const sand = b.ground("ochre-dk"), stone = [flat("peach"), shaded(CLAY)], faces = [stone[1], stone[1], stone[0], stone[1], stone[0], stone[1]];

  /* ---------- the sand: the darker round along the wall, the heap round the stump, the dune over the wall, and their lines ---------- */
  b.floor(new THREE.RingGeometry(P.r - BAND / 2, P.r + BAND / 2, 96), sand);
  b.floor(new THREE.CircleGeometry(STUMP.heap, 32), sand);
  const a = rad(DUNE.at), dx = Math.cos(a), dz = Math.sin(a), along = DUNE.long / 2, across = DUNE.wide / 2;
  const crest = P.rim - along;
  // Use one smooth rise for the wanderer's feet and for the drawing. It meets level ground on all sides.
  const high = (u, v) => DUNE.high * Math.max(0, 1 - u * u - v * v) ** 2;
  b.height((x, z) => high((x * dx + z * dz - crest) / along, (z * dx - x * dz) / across));
  const over = (u, v, lift) => [dx * (crest + along * u) - dz * across * v, high(u, v) + lift, dz * (crest + along * u) + dx * across * v];
  const dune = new THREE.RingGeometry(0, 1, 48, 16), points = dune.attributes.position;
  for (let i = 0; i < points.count; i++) points.setXYZ(i, ...over(points.getX(i), -points.getY(i), 0.015));
  dune.computeVertexNormals();
  b.group.add(new THREE.Mesh(dune, kit.figure("ochre")));
  const strokes = [...b.round(P.r - BAND / 2, 1), ...b.round(P.r + BAND / 2, 2), ...b.round(STUMP.heap, 3), ...b.round(P.pool, 4).filter((_, i) => i % 2 === 0)];
  for (const [x, z, long, bow] of DRIFTS) for (const row of [0, 1, 2]) {
    strokes.push(Array.from({ length: 9 }, (_, i) => {
      const u = i / 8 - 0.5;
      return [x + (u * (1 - row * 0.21) - row * 0.06) * long, 0.03, z + bow * (1 - 4 * u * u) + row * 0.84];
    }));
  }
  for (const [x, z] of SPLITS) {
    const crack = (u, v) => [x * u - z * v, 0.03, z * u + x * v];
    strokes.push([crack(1, 0), crack(1.22, 0.13), crack(1.3, 0.07), crack(1.53, 0.17)], [crack(1.22, 0.13), crack(1.14, 0.29), crack(1.24, 0.36)]);
  }
  // the dune's lines lie across the wall's line, each bowed the way the wind laid it
  for (let i = 0; i < DUNE.lines; i++) {
    const u = (i / (DUNE.lines - 1) - 0.5) * 1.5, half = 0.86 * Math.sqrt(1 - u * u);
    strokes.push(Array.from({ length: 25 }, (_, j) => { const t = j / 12 - 1; return over(u + 0.09 * (1 - t * t), t * half, 0.045); }));
  }
  b.draw(strokes, b.fine);

  /* ---------- the stones: the wall, the gate's posts with the sand between them, the stump, the dead trunks ---------- */
  for (const [from, to, tall] of WALLS) b.arc(from, to, P.r, P.wall, tall, stone);
  const G = GATE, half = P.gate / 2 + G.post / 2, square = [[-G.post / 2, -G.post / 2], [G.post / 2, -G.post / 2], [G.post / 2, G.post / 2], [-G.post / 2, G.post / 2]];
  [1, -1].forEach((side, i) => {
    const post = b.stand(side * half, P.r, side * 0.05, [[new THREE.BoxGeometry(G.post, G.tall[i], G.post).translate(0, G.tall[i] / 2, 0), faces]], square, G.tall[i]);
    gatePost(b, post, G.post, G.tall[i], true, side);
  });
  // the sand in the gateway: a low heap, drawn as a flat shape with one line over its back
  const [hw, hd, ht] = G.heap, heap = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(hw / 2, ht, hd / 2);
  const choke = b.stand(0, P.r, 0, [[heap, flat("ochre-dk"), false]], [[-hw / 2, -hd / 2], [hw / 2, -hd / 2], [hw / 2, hd / 2], [-hw / 2, hd / 2]], ht * 0.7);
  sun(b, choke, -2.35, 2.38, 1.2, -0.46);
  // Two tilted keystones still stick out of the heap, on the other side of the fallen sun.
  for (const [x, y, angle] of [[1.14, 2.78, -0.21], [2.77, 2.54, -0.6]]) {
    const block = new THREE.BoxGeometry(1.54, 1.62, 2.4).rotateZ(angle).translate(x, y, 0);
    choke.add(new THREE.Mesh(block, stone[0]), kit.lines(b.edges(block), b.firm));
  }
  choke.add(kit.lines(Array.from({ length: 12 }, (_, i) => { const p = (k) => { const t = Math.PI * k / 12; return [-Math.cos(t) * hw / 2, Math.sin(t) * ht, hd * 0.1]; }; return [...p(i), ...p(i + 1)]; }).flat(), b.firm));
  for (const [x, z, tall, lean] of TRUNKS) {
    const geo = new THREE.CylinderGeometry(0.16, 0.3, tall, 6).translate(0, tall / 2, 0).rotateZ(lean);
    const wood = b.stand(x, z, 0, [[geo, stone[1]]], [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]], tall, { small: true });
    const twigs = kit.lines([0, tall * 0.61, 0, -0.92, tall * 0.73, 0, -0.92, tall * 0.73, 0, -1.14, tall, 0, 0, tall * 0.86, 0, 0.84, tall + 0.26, 0], b.firm);
    twigs.rotation.z = lean;
    wood.add(twigs);
  }
};
