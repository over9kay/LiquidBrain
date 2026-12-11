/* ------------------------------------------------------------------
   HOUR GARDEN — the Ring of Hours long ago: the garden.

   Everything is whole. The round wall stands at its full height and
   the gate in its south side stands open, its two leaves swung in.
   The ground is paved. Inside the wall a ring of water runs all the
   way round, crossed by four flat bridges: behind the gate, and in
   the east, the north and the west. Beds of wet earth lie beside the
   way in, and young trees stand along it in two rows. In the middle
   lies the round pool, full, and in it the tower, whole, under its
   pointed roof. Its drawbridge is up at first, and nobody walks into
   it; let down from inside, it lies over the pool for good
   (world/hourtower.js draws the bridge, and the tower cut open for
   whoever stands inside it).

   Built bare (world/hourring.js gives the tools): plain shapes, to
   judge the layout by. Water stops the wanderer.
------------------------------------------------------------------- */
import * as THREE from "three";
import { BRIDGE as DRAWBRIDGE } from "./hourtower.js";

/* tweak freely. Directions round the ring are in degrees: 0 east, 90 south (the gate), 180 west, 270 north */
// the garden's own colours, by day and by night
const WATER = "light-dark(#8fc7cc, #2f3d70)";   // water: the sky's teal
export const GREEN = "light-dark(#a9cf9a, #3c5a5e)";   // leaves, fresh
export const EARTH = "light-dark(#b79a7c, #453d52)";   // a bed of wet earth
const WALL = 7;                                 // how tall the round wall stands
// the gate: how thick its two posts are and how tall, how thick and how tall the beam over the gateway is, and the
// two leaves that stand open: how thick and how tall
const GATE = { post: 3.4, tall: 9.6, beam: [2.6, 1.8], leaf: [0.4, 6.4] };
const BRIDGES = [0, 90, 180, 270];              // where the ring of water is crossed
const BRIDGE = 7;                               // how wide such a bridge is
const KERB = { wide: 1, tall: 0.6 };            // the low rim of stone round the pool
// the tower: how tall its wall stands, how far its roof stands out past the wall and how tall the roof is, and its
// door (width, height). Its drawbridge is world/hourtower.js
const TOWER = { tall: 30, eave: 1.2, roof: 8, door: [2.4, 4.2], sides: 16 };
// the beds of wet earth: [x, z of the middle, how wide (east to west), how long]
// (in the east lies the orchard, world/hourorchard.js, and by the pool's east rim the bed a seed is set into, world/hourseed.js)
const BEDS = [[-19, 40, 12, 24], [19, 40, 12, 24], [-40, -8, 22, 12]];
// the young trees: in two rows beside the way from the gate to the pool. x: how far each row stands from the way's
// middle; z: where the trees of a row stand; then a tree's trunk (thickness, height) and its crown (width, height)
const TREES = { x: 8, z: [28, 36, 44, 52], trunk: [0.2, 1.3], crown: [1.05, 2.5] };

export const layGarden = (b) => {
  const { kit, plan: P, rad } = b, { flat, shaded, hollow } = kit;
  const stone = [flat("lav-lt"), shaded("lav")], faces = [stone[1], stone[1], stone[0], stone[1], stone[0], stone[1]];
  const water = b.ground(WATER), paving = b.ground("paper"), earth = b.ground(EARTH);
  const C = P.canal, mid = (C[0] + C[1]) / 2, wide = C[1] - C[0];

  /* ---------- the ground: paving, the ring of water with its bridges, the pool, the beds ---------- */
  b.floor(new THREE.CircleGeometry(P.rim, 96), paving);
  b.floor(new THREE.RingGeometry(C[0], C[1], 96), water, 1);
  b.floor(new THREE.CircleGeometry(P.pool, 64), water, 1);
  for (const [x, z, w, d] of BEDS) b.floor(new THREE.PlaneGeometry(w, d), earth, 1, x, z);
  const strokes = [...b.round(P.rim, 5), ...b.round(C[0], 6), ...b.round(C[1], 7)];
  const open = THREE.MathUtils.radToDeg(Math.asin((BRIDGE / 2 + 1) / mid));   // half the stretch of water a bridge takes, in degrees
  for (const at of BRIDGES) {
    const a = rad(at), dx = Math.cos(a), dz = Math.sin(a);
    b.floor(new THREE.PlaneGeometry(wide + 0.6, BRIDGE), paving, 2, dx * mid, dz * mid, -a);
    for (const side of [-1, 1]) strokes.push([[dx * C[0] - dz * side * BRIDGE / 2, 0.03, dz * C[0] + dx * side * BRIDGE / 2], [dx * C[1] - dz * side * BRIDGE / 2, 0.03, dz * C[1] + dx * side * BRIDGE / 2]]);
    b.block(at + open, at + 90 - open, mid, wide);   // the water between this bridge and the next
  }
  for (const [x, z, w, d] of BEDS) strokes.push([[x - w / 2, 0.03, z - d / 2], [x + w / 2, 0.03, z - d / 2], [x + w / 2, 0.03, z + d / 2], [x - w / 2, 0.03, z + d / 2], [x - w / 2, 0.03, z - d / 2]]);
  b.draw(strokes, b.fine);

  /* ---------- the wall and the gate, open ---------- */
  const G = GATE, gap = THREE.MathUtils.radToDeg(Math.asin((P.gate / 2 + G.post) / P.r));   // the wall ends at the gate's posts
  b.arc(90 + gap, 450 - gap, P.r, P.wall, WALL, stone);
  const half = P.gate / 2 + G.post / 2, square = [[-G.post / 2, -G.post / 2], [G.post / 2, -G.post / 2], [G.post / 2, G.post / 2], [-G.post / 2, G.post / 2]];
  for (const side of [1, -1]) {
    b.stand(side * half, P.r, 0, [[new THREE.BoxGeometry(G.post, G.tall, G.post).translate(0, G.tall / 2, 0), faces]], square, G.tall);
    // its leaf, swung in: it stands along the way, north of the post's inner corner
    const [thick, tall] = G.leaf, long = P.gate / 2;
    b.stand(side * (P.gate / 2 - thick / 2), P.r - G.post / 2 - long / 2, 0, [[new THREE.BoxGeometry(thick, tall, long).translate(0, tall / 2, 0), faces]], [[-thick / 2, -long / 2], [thick / 2, -long / 2], [thick / 2, long / 2], [-thick / 2, long / 2]], tall, { small: true });
  }
  const [deep, thick] = G.beam, under = G.tall - thick - 0.4;
  b.stand(0, P.r, 0, [[new THREE.BoxGeometry(P.gate, thick, deep).translate(0, under + thick / 2, 0), faces]], [[-P.gate / 2, -deep / 2], [P.gate / 2, -deep / 2], [P.gate / 2, deep / 2], [-P.gate / 2, deep / 2]], thick, { y: under, blocks: false });

  /* ---------- the pool's rim, and the tower in it ---------- */
  // (where the drawbridge comes to lie, the rim is there only while the bridge is still up)
  const lies = THREE.MathUtils.radToDeg(Math.asin((DRAWBRIDGE.wide / 2 + 0.2) / (P.pool + KERB.wide / 2)));
  b.arc(90 + lies, 450 - lies, P.pool + KERB.wide / 2, KERB.wide, KERB.tall, stone, { piece: 60, small: true });
  b.when((state) => !state.bridge).arc(90 - lies, 90 + lies, P.pool + KERB.wide / 2, KERB.wide, KERB.tall, stone, { small: true });
  const T = TOWER, turn = Math.PI / T.sides;   // (turned so that one flat side faces south: the door is in it)
  const wall = new THREE.CylinderGeometry(P.tower, P.tower, T.tall, T.sides, 1).rotateY(turn).translate(0, T.tall / 2, 0);
  const roof = new THREE.ConeGeometry(P.tower + T.eave, T.roof, T.sides, 1).rotateY(turn).translate(0, T.tall + T.roof / 2, 0);
  // (whoever stands inside the tower sees it cut open instead, and whoever is up in the hour chamber sees it without its roof: world/hourtower.js draws both)
  const tower = b.when((state) => !state.within && !state.up).stand(0, 0, 0, [[wall, [stone[1], stone[0], stone[1]]], [roof, stone[1]]], Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * Math.PI * 2) * P.tower, Math.sin(i / 12 * Math.PI * 2) * P.tower]), T.tall + T.roof, { blocks: false });   // (what stops the walker at its wall, and lets it in at the doorway once the drawbridge is down, is world/hourtower.js too)
  const face = P.tower * Math.cos(turn), door = new THREE.Mesh(new THREE.PlaneGeometry(...T.door), hollow("lav"));
  door.position.set(0, T.door[1] / 2, face + 0.03);
  tower.add(door);

  /* ---------- the young trees, in two rows beside the way in ---------- */
  const R = TREES, leaf = shaded(GREEN), trunk = new THREE.CylinderGeometry(R.trunk[0] * 0.8, R.trunk[0], R.trunk[1], 6).translate(0, R.trunk[1] / 2, 0);
  const crown = new THREE.ConeGeometry(R.crown[0], R.crown[1], 8).translate(0, R.trunk[1] + R.crown[1] / 2 - 0.3, 0), foot = [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]];
  for (const side of [-1, 1]) for (const z of R.z) b.stand(side * R.x, z, 0, [[trunk, stone[1]], [crown, leaf]], foot, R.trunk[1] + R.crown[1] - 0.3, { small: true });
};
