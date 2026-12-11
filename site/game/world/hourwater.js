/* ------------------------------------------------------------------
   HOUR WATER — the water house of the Ring of Hours, in the west of
   the round, and the runnel that leads from the pool through it to
   the ring of water.

   Long ago it is a small house of three walls, open toward the
   lens. A runnel of stone comes to it from
   the outlet in the pool's rim, runs under its floor and goes on to
   the ring of water inside the wall. Up to the house it is full, for
   the sluice under the floor is shut; beyond the house it is dry. On
   the back wall hangs the sluice wheel, and behind it stands the
   toothed bar that holds the sluice down. A click on the wheel turns
   it (scene.js, "the Ring of Hours"): the bar goes up, the water
   runs out through the runnel, and the pool is dry, for good
   (world/hourgarden.js draws the pool, its bed and the outlet).

   Now the sand lies as deep as the wheel's hub: half the wheel
   stands out of it against what is left of the back wall, and over
   it the bar, short if the sluice was never opened, tall if it was.
   Far ahead the walls have fallen and the wheel lies on the rock,
   and the runnel is a groove that ends at the pool's dark eye.

   Built bare, with the tools of world/hourring.js.
------------------------------------------------------------------- */
import * as THREE from "three";
import { WATER, OUTLET } from "./hourgarden.js";

/* tweak freely. Places are measured from the round's middle: x east, z south */
// the house: how far west of the middle it stands (it stands astride the runnel), how wide (east to west) and how
// deep it is, how tall its back wall and its two side walls stand (a taller back wall hid whoever walks behind it,
// and anything across its open front hid the wheel), and how thick they are
const HOUSE = { x: -40, size: [9, 5.2], tall: [3.2, 2.4], wall: 0.6 };
const RUNNEL = { wide: 1.2, tone: "lav" };   // the runnel: how wide it is, and its stone where no water stands in it
// the sluice wheel on the back wall: how high its hub hangs, its radius and thickness, how many spokes it has, where
// the wanderer stands to turn it (how far east of the hub, so that the wheel is seen beside it, and how far before
// the wall), and how many turns it makes while the pool runs dry
const WHEEL = { high: 1.75, r: 0.95, thick: 0.1, spokes: 6, stand: [1.3, 1], turns: 2 };
// the toothed bar behind the wheel, which holds the sluice under the floor: its width, length and thickness, how far
// it is lifted when the sluice is open, how many teeth are drawn on it, and over which share of the draining it goes up
const BAR = { wide: 0.2, long: 2.6, thick: 0.08, lift: 0.9, teeth: 9, rises: 0.3 };
const DRAIN = 6;       // how many seconds the pool takes to run dry (with reduced motion it simply is dry)
const SAND = 1.75;     // now: how deep the sand lies round the house (as deep as the wheel's hub hangs high, so that half the wheel stands out of it)
const STUB = 0.65;     // now: how much of the east side wall still looks out of the sand (the west one is gone under it)
// far ahead: the two pieces of the back wall that still stand, as [from, to (along the wall, from its west end), how
// tall]; and the wheel that lies on the rock: how far east and south of the house's middle
const LEFT = { pieces: [[0, 3.6, 1.1], [5.2, 9, 0.6]], wheel: [2.6, 1.6] };

export const layWater = (looks) => {
  const { kit, plan: P } = looks.always, { flat, shaded, reduceMotion } = kit;
  const then = looks.then, stone = [flat("lav-lt"), shaded("lav")], faces = [stone[1], stone[1], stone[0], stone[1], stone[0], stone[1]];
  const H = HOUSE, [wide, deep] = H.size, north = OUTLET.z - deep / 2, face = north + H.wall, W = WHEEL, B = BAR;
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), foot = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  const wall = (b, x, z, w, h, d, more) => b.stand(x, z, 0, [[box(w, h, d), faces]], foot(w, d), h, more);

  /* ---------- the runnel: from the pool's rim to the house, and from the house on to the ring of water ---------- */
  const half = RUNNEL.wide / 2, from = -Math.sqrt(P.pool ** 2 - OUTLET.z ** 2) + 0.3, to = -Math.sqrt(P.canal[0] ** 2 - OUTLET.z ** 2) - 0.3, east = H.x + wide / 2, west = H.x - wide / 2;
  const strip = (b, x0, x1, mat, layer) => b.floor(new THREE.PlaneGeometry(x1 - x0, RUNNEL.wide), mat, layer, (x0 + x1) / 2, OUTLET.z);
  const dry = then.ground(RUNNEL.tone), water = then.ground(WATER);
  strip(then, east, from, dry, 1);
  strip(then, to, west, dry, 1);
  strip(then.when((state) => !state.dry), east, from, water, 2);   // up to the shut sluice it stands full
  // the water that runs through it while the pool empties, and the pool's water as it draws back toward the outlet
  const flow = [strip(then, east, from, water, 2), strip(then, to, west, water, 2)], ebb = then.floor(new THREE.CircleGeometry(P.pool, 64), water, 2);
  const edges = [];
  for (const [x0, x1] of [[east, from], [to, west]]) for (const side of [-1, 1]) edges.push([[x0, 0.03, OUTLET.z + side * half], [x1, 0.03, OUTLET.z + side * half]]);
  then.draw(edges, then.fine);

  /* ---------- long ago: the house, its wheel and the bar behind it ---------- */
  wall(then, H.x, north + H.wall / 2, wide, H.tall[0], H.wall);
  for (const side of [-1, 1]) wall(then, H.x + side * (wide - H.wall) / 2, face + (deep - H.wall) / 2, H.wall, H.tall[1], deep - H.wall);
  // the wheel: a rim with its spokes, hung before the wall's face; and the bar, between the two
  const wheelOf = (b, whole = true) => {
    const g = new THREE.Group(), drawn = [], n = 20;
    // (half a wheel, standing out of the sand: only its upper half, and each spoke from the hub outward)
    for (let i = 0; i < (whole ? W.spokes : W.spokes + 1); i++) { const a = i / W.spokes * Math.PI, x = Math.cos(a) * W.r, y = Math.sin(a) * W.r; drawn.push(whole ? -x : 0, whole ? -y : 0, W.thick, x, y, W.thick); }
    for (const r of [W.r - W.thick, W.r + W.thick]) for (let i = 0; i < (whole ? n : n / 2); i++) { const p = (k) => [Math.cos(k / n * Math.PI * 2) * r, Math.sin(k / n * Math.PI * 2) * r, W.thick]; drawn.push(...p(i), ...p(i + 1)); }
    g.add(new THREE.Mesh(new THREE.TorusGeometry(W.r, W.thick, 6, n, whole ? Math.PI * 2 : Math.PI), flat("lav-lt")), kit.lines(drawn, b.firm));
    return g;
  };
  const barOf = (b, long) => {
    const geo = new THREE.BoxGeometry(B.wide, long, B.thick).translate(0, long / 2, 0), g = new THREE.Group(), teeth = [];
    for (let i = 1; i <= Math.round(B.teeth * long / B.long); i++) teeth.push(-B.wide / 2, i * B.long / (B.teeth + 1), B.thick / 2 + 0.01, B.wide / 2, i * B.long / (B.teeth + 1), B.thick / 2 + 0.01);
    g.add(new THREE.Mesh(geo, flat("lav")), kit.lines([...b.edges(geo), ...teeth], b.firm));
    return g;
  };
  const wheel = wheelOf(then), bar = barOf(then, B.long);
  wheel.position.set(H.x, W.high, face + B.thick + 0.06);
  bar.position.set(H.x, 0, face + B.thick / 2 + 0.02);
  then.group.add(wheel, bar);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(W.r * 2.6, W.r * 2.6, 0.5));
  grip.position.set(H.x, W.high, face + 0.3);
  grip.visible = false;
  then.hit(grip, "hoursluice");
  // the slab the runnel runs under, drawn on the house's floor
  then.draw([[[west + H.wall, 0.03, OUTLET.z - half], [east - H.wall, 0.03, OUTLET.z - half]], [[west + H.wall, 0.03, OUTLET.z + half], [east - H.wall, 0.03, OUTLET.z + half]]], then.fine);

  /* ---------- now: what looks out of the sand ---------- */
  const now = looks.now;
  wall(now, H.x, north + H.wall / 2, wide, H.tall[0] - SAND, H.wall);
  wall(now, H.x + (wide - H.wall) / 2, face + (deep - H.wall) / 2, H.wall, STUB, deep - H.wall);
  const halfWheel = wheelOf(now, false);
  halfWheel.position.set(H.x, W.high - SAND, face + B.thick + 0.06);
  now.group.add(halfWheel);
  // the bar over it: as tall as the past has left it
  for (const [shows, lift] of [[(state) => !state.dry, 0], [(state) => state.dry, B.lift]]) {
    const b = now.when(shows), stump = barOf(b, B.long + lift - SAND);
    stump.position.set(H.x, 0, face + B.thick / 2 + 0.02);
    b.group.add(stump);
  }

  /* ---------- far ahead: two low pieces of the back wall, the wheel on the rock, and the runnel's groove ---------- */
  const ahead = looks.ahead, L = LEFT;
  for (const [a, b, tall] of L.pieces) wall(ahead, west + (a + b) / 2, north + H.wall / 2, b - a, tall, H.wall);
  const lying = wheelOf(ahead);
  lying.rotation.x = -Math.PI / 2;
  lying.position.set(H.x + L.wheel[0], 0.03, OUTLET.z + L.wheel[1]);
  ahead.group.add(lying);
  ahead.draw([-1, 1].map((side) => [[from - 1, 0.03, OUTLET.z + side * half], [to, 0.03, OUTLET.z + side * half]]), ahead.fine);

  /* ---------- the draining ---------- */
  const smooth = (k) => k * k * (3 - 2 * k), mouth = [from - 0.3, OUTLET.z];   // (mouth: the spot on the pool's edge the water draws back to)
  let running = 0;   // the seconds left until the pool is dry, while it is running out
  // how it all stands k of the way through the draining (0: shut and full, 1: open and dry)
  const pose = (k) => {
    const left = 1 - smooth(k);
    wheel.rotation.z = -k * W.turns * Math.PI * 2;
    bar.position.y = Math.min(1, k / B.rises) * B.lift;
    for (const m of flow) m.visible = k > 0 && k < 1;
    ebb.visible = k > 0 && k < 1;
    ebb.scale.setScalar(Math.max(left, 0.001));
    ebb.position.set(mouth[0] * (1 - left), ebb.position.y, mouth[1] * (1 - left));
  };
  pose(0);

  return {
    wheel: { stand: then.world(H.x + W.stand[0], 0, face + W.stand[1]) },   // where the wanderer stands to turn the wheel
    front: then.world(H.x, 0, north + deep + 2.5),          // a place before the house's open front (for the debug window)
    set: (dry) => { if (!running) pose(dry ? 1 : 0); },     // how it stands: shut and full, or open and dry
    run: () => { running = reduceMotion ? 0 : DRAIN; pose(running ? 0.0001 : 1); },   // the sluice is opened: the pool runs dry
    // every frame: the wheel turning, the bar going up, the water drawing back
    frame: (dt) => {
      if (!running) return;
      running = Math.max(0, running - dt);
      pose(1 - running / DRAIN);
    },
  };
};
