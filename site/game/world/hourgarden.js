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

   In the pool's rim, a little south of west, is the outlet: a gap
   where a runnel leaves for the water house (world/hourwater.js).
   Once the sluice there has been opened the pool is dry, for good,
   and its bed is walked through that gap. At the tower's foot, in
   its south-west side, a low door then stands dry: whoever steps
   into it is taken into the room under the tower (scene.js;
   world/hourunder.js draws that room).

   The glazed arch and the tower share their bronze work. The sun
   over the gate can be found again in the other two hours.
------------------------------------------------------------------- */
import * as THREE from "three";
import { BRIDGE as DRAWBRIDGE } from "./hourtower.js";
import { WARM } from "./lampkit.js";
import { TILE, gatePost, gardenArch, cornice, towerWindows, frond } from "./hourtrim.js";

/* tweak freely. Directions round the ring are in degrees: 0 east, 90 south (the gate), 180 west, 270 north */
// the garden's own colours, by day and by night
export const WATER = "light-dark(#8fc7cc, #2f3d70)";   // water: the sky's teal
export const GREEN = "light-dark(#a9cf9a, #3c5a5e)";   // leaves, fresh
export const EARTH = "light-dark(#b79a7c, #453d52)";   // a bed of wet earth
const WALL = 7;                                 // how tall the round wall stands
// the gate: width and height of each post, then thickness and height of each open leaf
const GATE = { post: 3.4, tall: 9.6, leaf: [0.4, 6.4] };
const AVENUE = { half: 3.5, slab: 4 };           // the paved way to the pool: half its width and the length of a slab
// a lamp in a round-headed niche on either post: sill height, half the opening, height to the arch,
// flame height and how far its light reaches across the paving
const NICHE = { sill: 2.4, half: 0.84, tall: 1.7, flame: 1.14, reach: 3.8 };
const BRIDGES = [0, 90, 180, 270];              // where the ring of water is crossed
const BRIDGE = 7;                               // how wide such a bridge is
export const KERB = { wide: 1, tall: 0.6 };     // the low rim of stone round the pool
// the outlet in that rim, where the runnel to the water house leaves the pool: how far south of the middle it lies
// (the runnel runs due west from it), and how wide the gap in the rim is
export const OUTLET = { z: 5.8, wide: 3 };
const BED = { tone: "lav", rounds: [7.5, 12, 16.5] };   // the pool's bed, bare once the water has gone: its stone, and the radii of the rounds the water has left on it
// the tower: how tall its wall stands, how far its roof stands out past the wall and how tall the roof is, and its
// door (width, height). Its drawbridge is world/hourtower.js
const TOWER = { tall: 30, eave: 1.2, roof: 8, door: [2.4, 4.2], sides: 16 };
// the tower's lowest door, which the pool's water covers: which way that side of the tower faces (degrees), the
// door's width and height; step: how far before it whoever is sent to it stands; near: within how much of it a
// walker is taken in; out: and how far before it whoever comes out again stands
const LOW = { at: 135, size: [1.5, 1.9], step: 1.3, near: 1.5, out: 2.6 };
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
  // the pool: its bed, and the water over it until the sluice in the water house has been opened (world/hourwater.js)
  const full = b.when((state) => !state.dry), bare = b.when((state) => state.dry);
  b.floor(new THREE.CircleGeometry(P.pool, 64), b.ground(BED.tone), 1);
  full.floor(new THREE.CircleGeometry(P.pool, 64), water, 2);
  bare.draw(BED.rounds.flatMap((r, i) => b.round(r, 40 + i)), b.fine);
  for (const [x, z, w, d] of BEDS) b.floor(new THREE.PlaneGeometry(w, d), earth, 1, x, z);
  const strokes = [...b.round(P.rim, 5), ...b.round(C[0], 6), ...b.round(C[1], 7)];
  const start = P.pool + KERB.wide, edge = AVENUE.half;
  for (const side of [-1, 1]) {
    for (const x of [edge, edge + 0.39]) strokes.push([[side * x, 0.03, start], [side * x, 0.03, C[0]]]);
    // Ripples either side of the drawbridge disappear with the water.
    full.draw([[6, 12], [8, 11.6], [12, 4], [11, -7], [5, -12], [8, -14]].map(([x, z]) =>
      [[side * x, 0.03, z], [side * (x + 1.6), 0.03, z - 0.18], [side * (x + 2.4), 0.03, z]]), b.fine);
  }
  for (let z = C[0] - AVENUE.slab; z > start; z -= AVENUE.slab) strokes.push([[-edge, 0.03, z], [edge, 0.03, z]]);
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
  b.arc(90 + gap, 450 - gap, P.r, P.wall, WALL, stone, { trim: flat(TILE) });
  const half = P.gate / 2 + G.post / 2, square = [[-G.post / 2, -G.post / 2], [G.post / 2, -G.post / 2], [G.post / 2, G.post / 2], [-G.post / 2, G.post / 2]];
  const N = NICHE, arch = new THREE.Shape();
  arch.moveTo(-N.half, 0);
  arch.lineTo(-N.half, N.tall);
  arch.absarc(0, N.tall, N.half, Math.PI, 0, true);
  arch.lineTo(N.half, 0);
  const niche = new THREE.ShapeGeometry(arch, 6), dark = hollow("rock-dark");
  const flame = new THREE.Shape();
  flame.moveTo(0, 0);
  flame.bezierCurveTo(-0.54, 0, -0.26, 0.56, 0, 1);
  flame.bezierCurveTo(0.06, 0.65, 0.62, 0.06, 0, 0);
  const fire = new THREE.ShapeGeometry(flame, 8).scale(N.flame, N.flame, 1);
  const bowl = new THREE.CylinderGeometry(N.half * 0.8, N.half * 0.4, 0.3, 10).translate(0, 0.15, 0);
  for (const side of [1, -1]) {
    const post = b.stand(side * half, P.r, 0, [[new THREE.BoxGeometry(G.post, G.tall, G.post).translate(0, G.tall / 2, 0), faces]], square, G.tall);
    gatePost(b, post, G.post, G.tall, false, side);
    const lamp = new THREE.Group(), lit = new THREE.Mesh(fire, flat(WARM.flame)), heart = new THREE.Mesh(fire, flat(WARM.heart));
    lamp.position.set(0, N.sill, G.post / 2 + 0.03);
    lit.position.set(0, 0.3, 0.04);
    heart.position.set(0, 0.3, 0.06);
    heart.scale.setScalar(0.56);
    const rays = [-1, 0, 1].flatMap(k => [k * 0.32, N.tall - 0.12, 0.04, k * 0.53, N.tall + (k ? 0.18 : 0.4), 0.04]);
    lamp.add(new THREE.Mesh(niche, dark), new THREE.Mesh(bowl, stone[1]), lit, heart, kit.lines([...b.edges(niche), ...b.edges(bowl), ...rays], b.firm));
    post.add(lamp);
    const at = b.world(side * half, N.sill + N.flame / 2, P.r + G.post / 2);
    b.lamplight(at, side * half, P.r + G.post / 2, N.reach, 180, 180);
    // its leaf, swung in: it stands along the way, north of the post's inner corner
    const [thick, tall] = G.leaf, long = P.gate / 2;
    b.stand(side * (P.gate / 2 - thick / 2), P.r - G.post / 2 - long / 2, 0, [[new THREE.BoxGeometry(thick, tall, long).translate(0, tall / 2, 0), faces]], [[-thick / 2, -long / 2], [thick / 2, -long / 2], [thick / 2, long / 2], [-thick / 2, long / 2]], tall, { small: true });
  }
  gardenArch(b, G.leaf[1], stone);

  /* ---------- the pool's rim, and the tower in it ---------- */
  // (where the drawbridge comes to lie, the rim is there only while the bridge is still up)
  const rim = P.pool + KERB.wide / 2, lies = THREE.MathUtils.radToDeg(Math.asin((DRAWBRIDGE.wide / 2 + 0.2) / rim));
  // (and at the outlet it is open: a gap that is water while the pool is full, and the way into its bed once it is dry)
  const out = 180 - THREE.MathUtils.radToDeg(Math.asin(OUTLET.z / rim)), slot = THREE.MathUtils.radToDeg(Math.asin(OUTLET.wide / 2 / rim));
  b.arc(90 + lies, out - slot, rim, KERB.wide, KERB.tall, stone, { piece: 60, small: true });
  b.arc(out + slot, 450 - lies, rim, KERB.wide, KERB.tall, stone, { piece: 60, small: true });
  full.block(out - slot, out + slot, rim, KERB.wide);
  b.when((state) => !state.bridge).arc(90 - lies, 90 + lies, P.pool + KERB.wide / 2, KERB.wide, KERB.tall, stone, { small: true });
  const T = TOWER, turn = Math.PI / T.sides;   // (turned so that one flat side faces south: the door is in it)
  const wall = new THREE.CylinderGeometry(P.tower, P.tower, T.tall, T.sides, 1).rotateY(turn).translate(0, T.tall / 2, 0);
  const roof = new THREE.ConeGeometry(P.tower + T.eave, T.roof, T.sides, 1).rotateY(turn).translate(0, T.tall + T.roof / 2, 0);
  // (whoever stands inside the tower sees it cut open instead, and whoever is up in the hour chamber sees it without its roof: world/hourtower.js draws both)
  const tower = b.when((state) => !state.within && !state.up).stand(0, 0, 0, [[wall, [stone[1], stone[0], stone[1]]], [roof, shaded(TILE)]], Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * Math.PI * 2) * P.tower, Math.sin(i / 12 * Math.PI * 2) * P.tower]), T.tall + T.roof, { blocks: false });   // (what stops the walker at its wall, and lets it in at the doorway once the drawbridge is down, is world/hourtower.js too)
  const face = P.tower * Math.cos(turn), door = new THREE.Mesh(new THREE.PlaneGeometry(...T.door), hollow("lav"));
  cornice(b, tower, P.tower, T.tall, T);
  towerWindows(b, tower, face, T.sides);
  door.position.set(0, T.door[1] / 2, face + 0.03);
  tower.add(door);
  // the lowest door, in the side that faces south-west: dark, with its outline; there once the pool is dry
  const la = rad(LOW.at), low = new THREE.Group(), panel = new THREE.PlaneGeometry(...LOW.size).translate(0, LOW.size[1] / 2, 0);
  low.add(new THREE.Mesh(panel, hollow("lav")), kit.lines(b.edges(panel), b.firm));
  low.position.set(Math.cos(la) * (face + 0.03), 0, Math.sin(la) * (face + 0.03));
  low.rotation.y = Math.PI / 2 - la;
  tower.add(low);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(LOW.size[0] * 1.5, LOW.size[1] * 1.3, 0.6).translate(0, LOW.size[1] / 2, 0.2));
  grip.visible = false;
  low.add(grip);
  b.when((state) => state.dry && !state.within && !state.up).hit(grip, "hourlow");
  const before = (far) => b.world(Math.cos(la) * (P.tower + far), 0, Math.sin(la) * (P.tower + far)), sill = before(0);

  /* ---------- the young trees, in two rows beside the way in ---------- */
  const R = TREES, leaf = shaded(GREEN), trunk = new THREE.CylinderGeometry(R.trunk[0] * 0.8, R.trunk[0], R.trunk[1], 6).translate(0, R.trunk[1] / 2, 0);
  const crown = new THREE.ConeGeometry(R.crown[0], R.crown[1], 8).translate(0, R.trunk[1] + R.crown[1] / 2 - 0.3, 0), foot = [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]];
  for (const side of [-1, 1]) for (const z of R.z) {
    const tree = b.stand(side * R.x, z, 0, [[trunk, stone[1]], [crown, leaf]], foot, R.trunk[1] + R.crown[1] - 0.3, { small: true });
    frond(b, tree, 0, R.trunk[1] * 0.77, R.crown[0], side, 0.42);
  }
  return {
    // the tower's lowest door: show(dry) shows it or not; step: where whoever is sent to it stands; is(x, z): whether a
    // spot of the plain lies right before it; out: where whoever comes out of it stands
    low: { show: (dry) => { low.visible = dry; }, step: before(LOW.step), is: (x, z) => Math.hypot(x - sill.x, z - sill.z) < LOW.near, out: before(LOW.out) },
  };
};
