/* ------------------------------------------------------------------
   HOUR GROVE — the Ring of Hours far ahead: the grove.

   The sand is gone. The ground is bare rock with roots lying on it.
   Giant curl trees stand in the round, grown from the plain's own
   small plants: each a dark trunk as thick as a gate post, ending
   high up in one great curl. Their roots have split the wall: it
   stands in rounded pieces with gaps between them, and one piece has
   been lifted into the air on a trunk. The gate has fallen: its
   posts lie on the ground, and a root arches over the place where
   it stood. The way in is under that arch. In the middle the pool is
   a dark, still eye with no floor, and in it stands what is left of
   the tower (world/hourtower.js).

   The bronze sun hangs in the arch again, caught in the wood. The
   curl of a garden sapling is now wide as the gate it grows over.
------------------------------------------------------------------- */
import * as THREE from "three";
import { frond, sun } from "./hourtrim.js";

/* tweak freely. Directions round the ring are in degrees: 0 east, 90 south (the gate), 180 west, 270 north */
export const TRUNK = "light-dark(#5a4a5c, #2a2440)";   // the grove's own colour, by day and by night: a dark trunk or root
const MOSS = "light-dark(#afcbb0, #354f59)";   // a carpet of moss on the rock, and the same on the tops of the stones
const SHADE = "light-dark(#74988f, #283957)";   // the shaded sides of the stones
// what still stands of the wall: [from, to, how tall]. The gaps are where roots have split it
const WALLS = [[-4, 18, 5], [24, 48, 3.6], [58, 84.6, 4.4], [95.4, 112, 3], [120, 148, 5.2], [156, 176, 2.6], [184, 214, 4.6], [224, 262, 5.6], [278, 300, 3.8], [310, 340, 5], [346, 356, 2.2]];
// the piece of wall a trunk has lifted: from where to where, how high it hangs, how tall the piece is, and how thick the trunk under it
const LIFTED = { from: 49.5, to: 56.5, high: 8, tall: 2.6, trunk: 1 };
// the root that arches over the fallen gate: half its span, how thick it is; and the gate's fallen posts:
// [x, z of the middle, how long, how thick, how it lies (radians)]
const ARCH = { half: 6.8, thick: 0.95 };
const SHOOTS = [[-5.8, 1.04], [-3, 1.55], [2, 0.81], [4.5, 1.4], [6.36, 0.86]];   // shoots on the arch: distance from the middle and size
const FALLEN = [[11.5, 73.5, 8.5, 3, 0.35], [-10.5, 72.5, 4.6, 3, -0.2], [-13.5, 77, 3.4, 2.6, 0.9]];
// the giant curl trees: [x, z, how tall the trunk, how thick at its foot, which way its curl turns (1 or -1)]
const GIANTS = [[-16, 60, 30, 1.6, 1], [27, 32, 36, 1.8, -1], [-34, 30, 27, 1.5, -1], [-45, -8, 25, 1.4, 1], [41, -22, 33, 1.7, 1], [-13, -47, 35, 1.8, -1], [31, -50, 28, 1.5, 1],
  [38.5, -9.5, 32, 1.7, -1]];   // (the last is what the orchard's one tall tree has become, world/hourorchard.js)
const CURL = { r: 0.16, thick: 0.5, turn: 1.55 };   // a giant's curl: its radius and its thickness, as shares of the trunk's height and foot; how much of a round it makes (in half turns)
// the orchard's pods, grown large and luminous. One hangs from each curl. Smaller ones hang from
// the gate's arch at these [sideways steps, thread lengths, sizes] so the light is seen on the way in.
const POD = { tone: "light-dark(#c9743a, #ffdb82)", half: 0.38, gate: [[-4.1, 0.64, 0.69], [-3, 1.08, 1], [3.8, 0.9, 0.82]], giant: 1.8 };
const ROOTS = 3;                                // how many roots are drawn on the rock from each giant's foot
export const EYE = 2.5;                              // how wide the rim of the pool is that cannot be stepped over
export const GAP = 16;                          // how far to either side of due east (degrees) that rim is left to world/hourseed.js once the giant stands there

export const layGrove = (b) => {
  const { kit, plan: P, rad } = b, { flat, shaded, figure } = kit;
  const stone = [flat(MOSS), shaded(SHADE)], faces = [stone[1], stone[1], stone[0], stone[1], stone[0], stone[1]], bark = figure(TRUNK);
  const fruit = new THREE.SphereGeometry(1, 12, 8).scale(POD.half, POD.half * 2, POD.half), ripe = flat(POD.tone);
  const pod = (branch, x, top, thread, size) => {
    const body = new THREE.Mesh(fruit, ripe);
    body.position.set(x, top - thread - POD.half * 2 * size, 0);
    body.scale.setScalar(size);
    const h = POD.half, marks = kit.circleSegs(h, h * 2, 20);
    marks.push(0, h * 2, 0, 0, h * 2 + thread / size, 0);
    // a few short rays below the pod, leaving the thread clear
    for (const dir of [-1, 0, 1]) marks.push(dir * h, -h * 2.2, 0, dir * h * 1.6, -h * (dir ? 2.7 : 3.2), 0);
    body.add(kit.lines(marks, b.firm));
    branch.add(body);
  };

  /* ---------- the ground: bare rock, the pool's dark eye, the roots that lie on the rock ---------- */
  b.floor(new THREE.CircleGeometry(P.rim, 96), b.ground(MOSS));
  b.floor(new THREE.CircleGeometry(P.pool, 64), b.ground("rock-dark"), 1);
  // (in the east a giant's roots and bough lead over it, once a seed has been set long ago: world/hourseed.js shuts what is left open there)
  b.block(GAP, 360 - GAP, P.pool - EYE / 2, EYE);
  b.when((state) => !state.seed).block(-GAP, GAP, P.pool - EYE / 2, EYE);
  const strokes = [...b.round(P.rim, 8), ...b.round(P.pool, 9)];
  GIANTS.forEach(([x, z, , thick], i) => {
    for (let k = 0; k < ROOTS; k++) {
      const a = (kit.hash(i, k, 71) + k) / ROOTS * Math.PI * 2, long = 7 + kit.hash(i, k, 72) * 9, bow = (kit.hash(i, k, 73) - 0.5) * 5;
      strokes.push(Array.from({ length: 9 }, (_, j) => { const u = j / 8, out = thick + u * long, side = bow * Math.sin(u * Math.PI); return [x + Math.cos(a) * out - Math.sin(a) * side, 0.03, z + Math.sin(a) * out + Math.cos(a) * side]; }));
    }
  });
  b.draw(strokes, b.fine);

  /* ---------- the wall in pieces, and the piece a trunk has lifted ---------- */
  for (const [from, to, tall] of WALLS) b.arc(from, to, P.r, P.wall, tall, stone);
  const L = LIFTED, la = rad((L.from + L.to) / 2);
  b.arc(L.from, L.to, P.r, P.wall, L.tall, stone, { y: L.high, blocks: false });
  b.stand(Math.cos(la) * P.r, Math.sin(la) * P.r, 0, [[new THREE.CylinderGeometry(L.trunk * 0.8, L.trunk, L.high, 8).translate(0, L.high / 2, 0), bark, false]], [[-L.trunk, -L.trunk], [L.trunk, -L.trunk], [L.trunk, L.trunk], [-L.trunk, L.trunk]], L.high);

  /* ---------- the fallen gate under its arch of root ---------- */
  const A = ARCH, foot = (x) => [[x - A.thick, -A.thick], [x + A.thick, -A.thick], [x + A.thick, A.thick], [x - A.thick, A.thick]];
  const arch = b.stand(0, P.r, 0, [[new THREE.TorusGeometry(A.half, A.thick, 8, 22, Math.PI), bark, false]], [[-A.half - A.thick, -A.thick], [A.half + A.thick, -A.thick], [A.half + A.thick, A.thick], [-A.half - A.thick, A.thick]], A.half + A.thick, { boxes: [foot(-A.half), foot(A.half)] });
  // its outline, as the lens sees it: the outer and the inner bow
  const bow = (r) => Array.from({ length: 22 }, (_, i) => { const p = (k) => [Math.cos(Math.PI * k / 22) * r, Math.sin(Math.PI * k / 22) * r, 0]; return [...p(i), ...p(i + 1)]; }).flat();
  arch.add(kit.lines([...bow(A.half + A.thick), ...bow(A.half - A.thick)], b.firm));
  sun(b, arch, -0.85, A.half + 0.77, A.thick * 0.62, 0.24);
  for (const [x, size] of SHOOTS) frond(b, arch, x, Math.sqrt(A.half ** 2 - x ** 2), 0.54, Math.sign(x), size);
  for (const [x, thread, size] of POD.gate) pod(arch, x, Math.sqrt(A.half ** 2 - x ** 2), thread + A.thick, size);
  for (const [x, z, long, thick, turn] of FALLEN) {
    const stone = b.stand(x, z, turn, [[new THREE.BoxGeometry(long, thick, thick).translate(0, thick / 2, 0), faces]], [[-long / 2, -thick / 2], [long / 2, -thick / 2], [long / 2, thick / 2], [-long / 2, thick / 2]], thick, { small: true });
    frond(b, stone, -long * 0.2, thick, 0, 1, 0.66);
  }

  /* ---------- the giant curl trees: a trunk that thins upward and ends in one great curl, turned to face the lens ---------- */
  for (const [x, z, tall, thick, hand] of GIANTS) {
    const r = tall * CURL.r, tube = thick * CURL.thick;
    const trunk = new THREE.CylinderGeometry(tube, thick, tall, 8).translate(0, tall / 2, 0);
    // the curl goes on upward from the trunk's top and comes round to one side
    const curl = new THREE.TorusGeometry(r, tube, 8, 24, Math.PI * CURL.turn);
    if (hand > 0) curl.rotateY(Math.PI);   // (turned about, not mirrored: a mirrored shape would show its inside)
    curl.translate(hand * r, tall, 0);
    const s = b.stand(x, z, 0, [[trunk, bark, false], [curl, bark, false]], [[-thick, -thick], [thick, -thick], [thick, thick], [-thick, thick]], tall + r);
    s.add(kit.lines([-thick, 0, 0, -tube, tall, 0, thick, 0, 0, tube, tall, 0], b.firm));   // the trunk's two sides, as the lens sees them
    const tip = CURL.turn * Math.PI;
    pod(s, hand * r * (1 - Math.cos(tip)), tall + r * Math.sin(tip), tube + r * 0.4, POD.giant);
    frond(b, s, 0, tall * 0.33, thick * 0.6, hand, thick * 0.84);
    frond(b, s, 0, tall * 0.78, tube * 0.75, -hand, thick * 1.34);
    frond(b, s, 0, tall * 0.58, tube, -hand, thick * 0.64);
  }
};
