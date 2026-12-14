/* ------------------------------------------------------------------
   HOUR ORCHARD — the orchard of the Ring of Hours: a walled yard in
   the east of the round, in its three times.

   Long ago it is whole: four walls, small trees on a floor of earth,
   one tall tree that carries seed pods, and in the west wall a
   grille, latched from inside. Along the inside of its south wall
   lies a terrace, as high as a wanderer and a half, with a low wall
   along its edge. A stair leads down into the yard: it runs along
   the terrace's face, from a landing at its east end down toward the
   west. On the terrace stands the orchard's own sundial
   (world/hourdial.js).

   Now the walls are worn and the grille is choked with sand, but the
   terrace still stands, and a dune has gone over the south wall: it
   is climbed from outside and comes down on the terrace, at the
   sundial. That is the way in: the dial is turned there to long ago,
   and whoever does so stands inside the locked orchard.

   Far ahead roots have split the walls. Of the terrace only the
   piece under the sundial is left, carried on trunks: nobody climbs
   it, and whoever turns the time up there can only turn it back.

   The ground is not flat here: on the terrace, on the stair and on
   the dune the wanderer stands higher (scene.js lowers the world by
   as much, as it does up on the island). Built bare, with the tools
   of world/hourring.js.
------------------------------------------------------------------- */
import * as THREE from "three";
import { EARTH, GREEN } from "./hourgarden.js";
import { TRUNK } from "./hourgrove.js";

/* tweak freely. Places are measured from the middle of the round (x east, z south) */
// the yard: where the middle lines of its west, east, north and south wall run, how thick a wall is, and how tall it
// stands long ago (the south wall is lower: see TERRACE.kerb; the stretches of it listed below are low too)
const YARD = { west: 31, east: 51, north: -18, south: 14, wall: 1.2, tall: 5 };
const PIECE = 8;   // a wall that runs north to south is built in pieces of at most this length: each sinks away by itself before the lens would cut it
// the grille in the west wall: from where to where (z), how tall its opening is, how many bars it has, and how tall
// the heap of sand is that chokes it now
const GRILLE = { z: [-8.6, -5.4], tall: 3.5, bars: 7, heap: 2.7 };
// the terrace along the inside of the south wall: where its north edge lies (z), how high its floor is, the low wall
// along that edge (thickness, height), and how far the south wall behind it stands over its floor (a kerb: any more
// would hide whoever stands up there from the lens)
const TERRACE = { z: 3.6, tall: 3, rail: [0.3, 0.9], kerb: 0.3 };
// the stair along the terrace's north face: how wide it is, how long its flight of steps is, how many steps, and how
// long the landing at its top is, against the east wall (from there one steps onto the terrace)
const STAIR = { wide: 3, long: 7, steps: 10, land: 3 };
const DIAL = [40, 8.3];   // where the sundial stands on the terrace
// what still stands of the walls now, out of the sand, and far ahead, between the roots: for each side the stretches
// [from, to, how tall] (north and south: along x; east and west: along z)
const NOW = {
  north: [[30.4, 38, 3.6], [38, 44, 2.2], [44, 51.6, 4.2]],
  east: [[-17.4, -9.7, 4], [-9.7, -2, 3], [-2, 5.7, 4.4], [5.7, 13.4, 4.6]],
  south: [[30.4, 35.5, 3.6], [46.5, 51.6, 3.4]],   // between them the dune lies over it
  west: [[-17.4, -8.6, 3.8], [-5.4, 3.6, 4.4], [3.6, 13.4, 4]],
};
const AHEAD = {
  north: [[30.4, 36, 4], [40, 46, 3]],
  east: [[-17.4, -11, 3.6], [-4, 3, 4.6], [6, 13.4, 3]],
  south: [[30.4, 33.2, 3.2], [33.5, 46.5, 3.3], [47.5, 51.6, 2.6]],
  west: [[-17.4, -12, 4.4], [-4, 2, 2.4], [5.5, 13.4, 3.8]],
};
// the dune that lies against the south wall now: x: where its middle lies; half: how far to either side it is at its
// full height (so wide is the stretch of wall it has buried); skirt: over how much more it falls away at its sides;
// long: how far out to the south it reaches; over: how much higher than the terrace its crest lies, over the wall;
// in: over how much of the terrace it comes down; lines: how many bowed lines are drawn across its slope
const DUNE = { x: 41, half: 5.5, skirt: 4.5, long: 19, over: 0.5, in: 1.8, lines: 3 };
const MOUND = 0.8;   // the dune is drawn as a surface with one corner for every so many units
// far ahead: what is left of the terrace, from where to where (x), how thick that slab is, and the trunks that carry
// it: [x, z, how thick]
const STUB = { x: [33.5, 46.5], thick: 0.8, trunks: [[35.6, 6, 0.7], [44.4, 6.4, 0.8], [40, 11.6, 0.9]] };
// the small trees long ago: where they stand, a tree's trunk (thickness, height) and its crown (width, height)
const TREES = { at: [[35.5, -15], [41.5, -15.5], [47, -14.5], [46.5, -8.5], [35, -1.5], [44.5, -4.5]], trunk: [0.22, 1.5], crown: [1.2, 2.4] };
// the one tall tree: where it stands, its trunk (thickness, height), its crown (width, height), the seed pods that
// hang under the crown (how many, how far out, how big), and where the wanderer stands to take one (from the trunk: east, south)
const TALL = { at: [38.5, -9.5], trunk: [0.55, 6.6], crown: [3.4, 3.1], pods: [5, 2.3, 0.2], stand: [0.3, 2.1] };
export const POD = "light-dark(#c9743a, #dc9150)";   // a seed pod, by day and by night: the same as on the wanderer's bedroll (characters.js)
// what is left of the trees now: [x, z, how tall, how far it leans (radians)]; the first is the tall tree
const DEAD = [[38.5, -9.5, 5.6, 0.14], [35.5, -15, 1.6, -0.3], [46.5, -8.5, 2.1, 0.25], [44.5, -4.5, 1.3, -0.2]];
const LATCH = [1.4, 0.9];   // where the wanderer stands at the grille, on either side: how far from the wall's middle line, and (inside) how close to there it must come for the latch to be lifted

export const layOrchard = (looks, makeHourDial) => {
  const { kit } = looks.always, { flat, shaded, figure } = kit;
  const Y = YARD, T = TERRACE.tall, w = Y.wall / 2;
  const stone = [flat("lav-lt"), shaded("lav")], faces = [stone[1], stone[1], stone[0], stone[1], stone[0], stone[1]];
  const inner = { west: Y.west + w, east: Y.east - w, north: Y.north + w, south: Y.south - w };   // the walls' inner faces
  // a block of stone from one corner to the other, so tall
  const box = (b, x0, z0, x1, z1, tall, more) => {
    const dx = (x1 - x0) / 2, dz = (z1 - z0) / 2;
    return b.stand((x0 + x1) / 2, (z0 + z1) / 2, 0, [[new THREE.BoxGeometry(dx * 2, tall, dz * 2).translate(0, tall / 2 + (more && more.y || 0), 0), faces]], [[-dx, -dz], [dx, -dz], [dx, dz], [-dx, dz]], tall, more);
  };
  // a stretch of one of the yard's walls
  const wall = (b, side, from, to, tall) => {
    if (side === "north" || side === "south") { box(b, from, Y[side] - w, to, Y[side] + w, tall); return; }
    const n = Math.ceil((to - from) / PIECE);
    for (let i = 0; i < n; i++) box(b, Y[side] - w, from + (to - from) * i / n, Y[side] + w, from + (to - from) * (i + 1) / n, tall);
  };
  // a slab that stands east to west, cut to an outline of [x, y] points: how thick (north to south), and where its north face lies
  const slab = (outline, thick, north) => new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth: thick, bevelEnabled: false }).translate(0, 0, north);
  const cut = [stone[1], stone[0]];   // such a slab's two faces are shaded, its edge (treads, tops) pale

  /* ---------- the terrace with its low wall and its stair: there long ago and now ---------- */
  const standing = looks.always.when((state) => state.look !== "ahead"), floor = { south: inner.south, top: T };   // (the terrace and what stands on it sink away before the lens together)
  const [thick, low] = TERRACE.rail, landing = inner.east - STAIR.land, foot = landing - STAIR.long, north = TERRACE.z - STAIR.wide;
  box(standing, inner.west, TERRACE.z, inner.east, inner.south, T, { blocks: false, floor });
  box(standing, inner.west, TERRACE.z, landing, TERRACE.z + thick, low, { on: T, floor });
  const steps = [[foot, 0]];
  for (let i = 0; i < STAIR.steps; i++) steps.push([foot + STAIR.long * i / STAIR.steps, T * (i + 1) / STAIR.steps], [foot + STAIR.long * (i + 1) / STAIR.steps, T * (i + 1) / STAIR.steps]);
  steps.push([inner.east, T], [inner.east, 0]);
  standing.stand(0, 0, 0, [[slab(steps, STAIR.wide, north), cut]], [[foot, north], [inner.east, north], [inner.east, TERRACE.z], [foot, TERRACE.z]], T, { blocks: false });
  // the stair's own low wall, on its open side: it rises with the steps
  standing.stand(0, 0, 0, [[slab([[foot, 0], [inner.east, 0], [inner.east, T + low], [landing, T + low], [foot, low]], thick, north - thick), cut]],
    [[foot, north - thick], [inner.east, north - thick], [inner.east, north], [foot, north]], T + low);
  standing.height((x, z) => x >= inner.west && x <= inner.east && z >= TERRACE.z && z <= inner.south ? T
    : x >= foot && x <= inner.east && z >= north && z < TERRACE.z ? T * Math.min(1, (x - foot) / STAIR.long) : 0);

  /* ---------- its sundial, on the terrace in every time ---------- */
  const dial = makeHourDial(looks.always, DIAL, { name: "orchard", on: T, floor });

  /* ---------- long ago: the walls whole, the grille, the floor of earth, the trees ---------- */
  const then = looks.then, G = GRILLE;
  wall(then, "north", Y.west - w, Y.east + w, Y.tall);
  wall(then, "south", Y.west - w, Y.east + w, T + TERRACE.kerb);
  wall(then, "east", inner.north, inner.south, Y.tall);
  wall(then, "west", inner.north, G.z[0], Y.tall);
  wall(then, "west", G.z[1], inner.south, Y.tall);
  box(then, Y.west - w, G.z[0], Y.west + w, G.z[1], Y.tall - G.tall, { y: G.tall, blocks: false });   // the wall goes on over the grille
  then.floor(new THREE.PlaneGeometry(inner.east - inner.west, TERRACE.z - inner.north), then.ground(EARTH), 1, (inner.west + inner.east) / 2, (inner.north + TERRACE.z) / 2);
  // the grille: its bars stand in the opening while it is shut; opened, it stands swung into the yard on its north post
  const bars = (along) => Array.from({ length: G.bars }, (_, i) => { const u = (i + 0.5) / G.bars; return [along(u, 0.05), along(u, G.tall - 0.1)]; })
    .concat([[along(0, G.tall * 0.5), along(1, G.tall * 0.5)], [along(0, G.tall - 0.1), along(1, G.tall - 0.1)]]);
  const shut = then.when((state) => !state.grille), open = then.when((state) => state.grille), wide = G.z[1] - G.z[0];
  shut.draw(bars((u, y) => [Y.west, y, G.z[0] + wide * u]), shut.firm);
  shut.shut(Y.west - w, G.z[0], Y.west + w, G.z[1]);
  open.draw(bars((u, y) => [Y.west + w + wide * u, y, G.z[0] + 0.1]), open.firm);
  const gap = new THREE.Mesh(new THREE.BoxGeometry(Y.wall + 0.6, G.tall, wide).translate(Y.west, G.tall / 2, (G.z[0] + G.z[1]) / 2));
  gap.visible = false;
  then.hit(gap, "hourgrille");
  // the trees: small ones, and the tall one with its pods
  const R = TREES, leaf = shaded(GREEN), trunk = new THREE.CylinderGeometry(R.trunk[0] * 0.8, R.trunk[0], R.trunk[1], 6).translate(0, R.trunk[1] / 2, 0);
  const crown = new THREE.ConeGeometry(R.crown[0], R.crown[1], 8).translate(0, R.trunk[1] + R.crown[1] / 2 - 0.3, 0), small = [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]];
  for (const [x, z] of R.at) then.stand(x, z, 0, [[trunk, stone[1]], [crown, leaf]], small, R.trunk[1] + R.crown[1] - 0.3, { small: true });
  const L = TALL, [tx, tz] = L.at, top = L.trunk[1] + L.crown[1] * 0.5, f = L.trunk[0] + 0.15;
  const tall = then.stand(tx, tz, 0, [
    [new THREE.CylinderGeometry(L.trunk[0] * 0.7, L.trunk[0], L.trunk[1], 8).translate(0, L.trunk[1] / 2, 0), stone[1]],
    [new THREE.SphereGeometry(1, 12, 8).scale(L.crown[0], L.crown[1], L.crown[0]).translate(0, top, 0), figure(GREEN), false],
  ], [[-f, -f], [f, -f], [f, f], [-f, f]], top + L.crown[1]);
  const [pods, out, big] = L.pods, pod = new THREE.SphereGeometry(1, 8, 6).scale(big, big * 2, big), ripe = flat(POD), stems = [];
  for (let i = 0; i < pods; i++) {
    const a = (i + 0.3) / pods * Math.PI * 2, x = Math.cos(a) * out, z = Math.sin(a) * out, y = top - L.crown[1] * 0.75 - kit.hash(i, 5, 81) * 0.5;
    const m = new THREE.Mesh(pod, ripe);
    m.position.set(x, y, z);
    tall.add(m);
    stems.push(x, y + big * 2, z, x, y + big * 2 + 0.5, z);
  }
  tall.add(kit.lines(stems, then.fine));
  const reach = new THREE.Mesh(new THREE.CylinderGeometry(L.crown[0] * 0.8, L.trunk[0] * 2, top, 8).translate(tx, top / 2, tz));
  reach.visible = false;
  then.hit(reach, "hourpod");

  /* ---------- now: the worn walls, the choked grille, the dead trees, and the dune over the south wall ---------- */
  const now = looks.now, D = DUNE;
  for (const side of Object.keys(NOW)) for (const [from, to, high] of NOW[side]) wall(now, side, from, to, high);
  const heap = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(Y.wall * 1.6, G.heap, wide / 2 + 0.3);
  now.stand(Y.west, (G.z[0] + G.z[1]) / 2, 0, [[heap, flat("ochre-dk"), false]], [[-w, -wide / 2], [w, -wide / 2], [w, wide / 2], [-w, wide / 2]], G.heap * 0.7);
  for (const [x, z, high, lean] of DEAD) {
    const thick = high > 4 ? L.trunk[0] : 0.2;
    now.stand(x, z, 0, [[new THREE.CylinderGeometry(thick * 0.6, thick, high, 6).translate(0, high / 2, 0).rotateZ(lean), stone[1]]], [[-thick, -thick], [thick, -thick], [thick, thick], [-thick, thick]], high, { small: true });
  }
  // how high the dune lies at a spot: its crest lies over the buried wall, from there it falls away to the south, and
  // on the terrace's side it comes down to the terrace's floor
  const ease = (k) => { const c = THREE.MathUtils.clamp(k, 0, 1); return c * c * (3 - 2 * c); };
  const crest = Y.south, dune = (x, z) => {
    const across = 1 - ease((Math.abs(x - D.x) - D.half) / D.skirt);
    if (z >= crest) return (T + D.over) * across * ease(1 - (z - crest) / D.long);
    return z >= crest - D.in ? (T + D.over * ease((z - (crest - D.in)) / D.in)) * across : 0;
  };
  now.height(dune);
  const x0 = D.x - D.half - D.skirt, x1 = D.x + D.half + D.skirt, z0 = crest - D.in, z1 = crest + D.long, nx = Math.ceil((x1 - x0) / MOUND), nz = Math.ceil((z1 - z0) / MOUND);
  const mound = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), at = mound.attributes.position;
  for (let i = 0; i < at.count; i++) at.setY(i, dune(at.getX(i), at.getZ(i)));
  mound.computeVertexNormals();
  now.group.add(new THREE.Mesh(mound, figure("ochre")));
  const over = (x, z) => [x, dune(x, z) + 0.05, z], strokes = [Array.from({ length: 25 }, (_, i) => over(x0 + (x1 - x0) * i / 24, crest))];
  for (let i = 0; i < D.lines; i++) {
    const z = crest + D.long * (i + 1) / (D.lines + 1.4), half = (D.half + D.skirt) * (0.9 - i * 0.14);
    strokes.push(Array.from({ length: 17 }, (_, j) => { const u = j / 8 - 1; return over(D.x + u * half, z + 1.8 * (1 - u * u)); }));
  }
  now.draw(strokes, now.fine);

  /* ---------- far ahead: the split walls, and the piece of terrace that is left under the sundial ---------- */
  const ahead = looks.ahead, S = STUB;
  for (const side of Object.keys(AHEAD)) for (const [from, to, high] of AHEAD[side]) wall(ahead, side, from, to, high);
  box(ahead, S.x[0], TERRACE.z, S.x[1], inner.south, S.thick, { y: T - S.thick, blocks: false, floor });
  const bark = figure(TRUNK);
  for (const [x, z, r] of S.trunks) ahead.stand(x, z, 0, [[new THREE.CylinderGeometry(r * 0.8, r, T - S.thick, 8).translate(0, (T - S.thick) / 2, 0), bark, false]], [[-r, -r], [r, -r], [r, r], [-r, r]], T - S.thick, { blocks: false, floor });
  box(ahead, S.x[0] + 1.5, TERRACE.z, S.x[0] + 5, TERRACE.z + thick, low, { on: T, blocks: false, floor });   // two pieces of its low wall
  box(ahead, S.x[1] - 4.2, TERRACE.z, S.x[1] - 0.6, TERRACE.z + thick, low * 0.6, { on: T, blocks: false, floor });
  // nobody steps off its edge, and nobody walks in under it
  ahead.shut(S.x[0], TERRACE.z - thick, S.x[1], TERRACE.z);
  ahead.shut(S.x[0] - thick, TERRACE.z - thick, S.x[0], inner.south);
  ahead.shut(S.x[1], TERRACE.z - thick, S.x[1] + thick, inner.south);
  ahead.height((x, z) => x >= S.x[0] && x <= S.x[1] && z >= TERRACE.z && z <= inner.south ? T : 0);

  const mid = (G.z[0] + G.z[1]) / 2;
  return {
    dial,
    // the grille: where the wanderer stands at it inside the yard and outside it, and how close to the first it must come for the latch to be lifted
    grille: { inside: then.world(Y.west + LATCH[0], 0, mid), outside: then.world(Y.west - LATCH[0], 0, mid), near: LATCH[1] },
    tree: { stand: then.world(tx + L.stand[0], 0, tz + L.stand[1]) },   // the tall tree: where the wanderer stands to take a pod
    terrace: looks.always.world(DIAL[0] + 1, 0, DIAL[1] + 3.1),          // a place on the terrace, by the sundial (for the debug window)
    yard: then.world(tx + 3, 0, tz + 5),                                // a place in the yard
    foot: now.world(D.x, 0, crest + D.long + 2),                        // and one at the dune's foot, outside the south wall
  };
};
