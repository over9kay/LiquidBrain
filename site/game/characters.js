/* ------------------------------------------------------------------
   CHARACTERS — the wanderer you walk as, and the white rabbit.

   Both are small solid 3D figures built from simple rounded forms in
   flat colours. They carry no lines of their own: the scene gives each
   rounded part an ink shell (pen.js) as its outline, so they stay
   cleanly drawn from any side and in any pose.

   Each maker returns { group, solids, materials, update(...) }.
   `flat(colour)` is the scene's flat-colour material maker, so the
   figures follow day and night like the rest of the world.
------------------------------------------------------------------- */
import * as THREE from "three";

/* the wanderer's cloak: cloth that hangs from the shoulders. It is moved the way cloth moves: the shoulders hold still,
   and every stretch of cloth below follows the one above it a little later, so a gust or a turn runs down to the hem
   as one soft wave. Nothing in it shakes quickly */
const CLOAK = {
  rows: 16, around: 32,   // how finely it is built, from the shoulders down and around
  blown: 0.26,            // how far the hardest gust carries the hem, in units
  trail: 0.19,            // how far the hem trails behind while walking
  step: 0.037,            // how far the hem swings from side to side with each step
  follow: 15,             // response rate of the cloth near the collar, per second
  drag: 0.76,              // damping ratio of the suspended hem
  lift: 0.33,              // lifting of the hem where wind or a knee pushes it out
  curl: 0.08,              // sideways sweep of the hem as the body turns
  pleats: 6, depth: 0.043,  // broad pleats that fan from the shoulders and open with each step
  bend: 0.84,              // how far the broad shading follows the folds
  lags: 5,                // into how many stretches it is cut for that, from the shoulders to the hem
  pressed: 0.4,           // the side the wind presses against the body gives way only this much; the far side swings out in full
  billow: 0.3,            // how far the far side also fills with air, as a share of how far the hem is carried
  folds: [0.007, 0.03, 0.012],   // soft folds that run down the cloth: how deep in still air, how much deeper in the hardest gust, how much deeper while walking
  pace: 2.1,              // how quickly the folds run down (higher = quicker)
};
/* the scarf's tail: a ribbon knotted at the side of the neck. It lies on the cloak, never in it, and streams out on the wind */
const SCARF = {
  knot: 1.35,             // where the knot sits: this far round from the middle of the back toward the figure's left, in radians
  long: 0.66, wide: [0.125, 0.075],   // the ribbon's length, and its width at the knot and at its end
  pieces: 10,             // how many short pieces it is made of
  lift: 2.3,              // how strongly the hardest gust lifts it (1 = as strongly as its weight pulls it down)
  trail: 1.1,             // how strongly walking streams it out behind
  rise: 0.5,              // walking also takes this much of its weight off it, so it streams out over the bedroll
  follow: 14,              // how quickly each piece follows the one before it (lower = softer and later)
  wave: [0.05, 0.42, 0.22],   // the wave that runs along it: how wide in still air, how much wider in the hardest gust, how much wider while walking
  pace: 3.4,              // how quickly that wave runs (higher = quicker)
  ripple: 1.2,            // how much of that wave goes up and down the ribbon while it streams out
  off: 0.035,             // how far it keeps off the cloak and the bedroll, in units
  edge: 0.016,            // the width of the ink line along its edges
};
const BEDROLL = { thick: 0.1, long: 0.36, at: [0, 1.22, -0.41] };   // the bedroll on the back: half its thickness, the length of its middle, where it sits (just clear of the cloak, so its outline stays whole)
// the two straps that hold it: how far from the middle each runs, half its thickness, and its way up from the top of the roll,
// over the shoulder and under the scarf (each point: how far along the way to the middle it has come, its height, how far back)
const STRAP = { apart: 0.11, thick: 0.015, way: [[0, 1.325, -0.4], [0.05, 1.4, -0.225], [0.2, 1.47, -0.19], [0.4, 1.53, -0.14]] };
const STRAP_COLOUR = "light-dark(#7d5b3e, #4f3f44)";   // worn leather
// the hood: deep enough that the face sits back in its shade
const HOOD = {
  size: 0.215,            // its radius (the face's is 0.155)
  open: 0.7,              // how far round it closes, from its crown: 0.5 = half a ball, 1 = a whole one
  tilt: -0.95,            // which way its crown points: 0 = straight up, less = toward the back, so its opening faces forward and a little down
  at: [0, 0.155, -0.015], // where its middle is, measured from the neck
};
const HOOD_SHADE = "light-dark(#8a3a35, #5a2d3a)";   // the inside of the hood: its red in shadow
const LEVEL = 1.3;   // the hem hangs level however far the figure leans, and a little more: 1 = exactly level. It keeps you from seeing under the cloak from behind
const STILL_AIR = { x: 1, z: 0, force: 0 };

/* the walk. The legs stay what they are, two sticks of ink that taper to a point, with no feet; each now bends at a knee */
const STRIDE = {
  swing: 0.72,   // nominal half swing in radians, used to set step length. Distance walked sets cadence.
                 // The actual reach is a little shorter as the knee bends to cushion each handover.
  hip: 0.1,      // how far either leg is set from the middle
  roll: 0.94,    // soften the handover at the ends of the planted stroke
  give: 0.052, flex: 0.006,   // bend under the weight at midstep, clearance at full reach
  clear: 0.128,  // height of the returning tip
  lean: 0.082, sway: 0.022,   // forward lean and weight over the supporting leg
  lift: 0.43,    // how much of the body's dip the neck absorbs
  full: 2.7,     // speed in units per second at which the whole stride is used
  settle: 12,    // rate at which a step blends into a standstill
  turn: 12,      // how quickly the figure faces the next step
  thigh: 0.5,    // how much of the leg is above the knee (0..1)
};
/* flying. With the wind's name spelled the wanderer leaves the ground. Staying in one place it floats upright, its cloak open
   and spread wide on the air (CAPE). Under way it tips forward, holds the cloak out on both arms like the sail of a hang glider
   and is carried low over the sand; the faster it goes, the further it tips and the flatter it lies. How fast it travels is
   decided in walking.js and told to fly(), below */
const FLIGHT = {
  hover: 0.24,           // how high above the ground the tips of its legs float while it stays in one place
  water: { rise: 1.0, float: 0.09, pace: 0.8 },   // in water (the word SAIL under the sea, told to fly() as `wet`) it floats this much higher over the sea's bed, and rises and sinks further and more slowly, on top of the above
  float: 0.035,          // how far it rises and sinks as it floats…
  pace: 1.5,             // …and how fast
  low: 0.34,             // how much lower it flies once it is under way
  chest: 1.05,           // the height of the point in its chest that it tips forward about
  under: [0.3, 1.5],     // under way: slower than the first it stays in one place, from the second on the cloak is spread in full (units a second)
  faces: [0.2, 0.8],     // …and it faces its way: turned further from it than the first it keeps the cloak about it, from the second on the cloak is spread in full (1 = it faces its way exactly, 0 = it stands sideways to it)
  spread: [6, 3.2],      // how quickly it spreads the cloak as it sets off, and folds it again as it stops (per second)
  tip: 0.15, slip: 0.09, // lift and sweep of the free corner in a bank
  lean: [0.5, 0.68],     // how far it tips forward: just under way, and at its max speed (radians)
  heave: 0.03,           // picking up speed tips it further forward and braking rears it up: by this many radians for each unit a second it gains or loses in a second…
  heaveMost: 0.22,       // …and never by more than this
  tips: 5,               // how quickly it tips forward and rights itself again (per second)
  bank: 0.055,           // turning, it lies into the curve: this many radians for each unit a second of speed, per radian a second it turns…
  bankMost: 0.5,         // …and never further than this
  banks: 5,              // how quickly it lies into a curve and comes out of it (per second)
  turn: 8,               // how quickly it turns to face the way it is carried
  head: 0.85,            // how much of its tip forward the head takes back, so that it looks ahead (0..1)
  notes: [7, 4],         // how quickly it takes note of how its speed grows and how it turns, and of how near its max speed it is (per second): each is followed softly, so that one uneven frame does not show
  still: 0.62,           // with reduced motion: how far it tips forward whenever it is under way
  rush: { lean: 0.22, low: 0.07, legs: 0.12, notes: 2.5 },   // past its max speed, on the way to the hard cap (walking.js), it shows its speed: at the cap it has tipped this much further forward (radians) and lies all but flat on the air, flies this much lower, and its legs trail this much further back (radians); and how quickly it takes note of how far past its max speed it is (per second)
};
/* its legs in flight: they hang when it stays in one place and trail behind when it is under way. They follow the body a
   little late and swing past where they belong before they settle. The two legs are never quite alike */
const TRAIL = {
  hang: [0.08, 0.17],    // how far back each leg hangs while it stays in one place (radians)
  back: [0.22, 0.36],    // how far back each trails once it is under way…
  more: 0.1,             // …and how much further at its max speed
  knee: [[0.12, 0.3], [0.24, 0.44]],   // how far each knee is bent: staying in one place, and under way
  drag: 0.018,           // picking up speed throws the legs back and braking swings them forward: radians per unit a second gained or lost in a second…
  dragMost: 0.3,         // …and never by more than this
  spring: 55,            // how hard a leg is pulled to where it belongs (higher = stiffer)
  damp: [8, 10],         // how quickly each leg's swinging dies down (higher = sooner)
};
/* the cloak as a cape. In flight the cloak opens down its front and its two front edges are held out to the sides, so that
   the cloth lies behind the arms as one sheet: a fan that hangs from the neck. Round the neck and over the shoulders it stays
   the cloak it was. Its hem is cut in round lobes and each front edge ends in a point; along the hem the cloth is lit (the lit
   rim). The shape is the owner's reference picture taken in idea only: a wide wing, round lobes, pointed tips, a rim of light.
   Angles are in radians */
const CAPE = {
  neck: [0, 1.5, -0.19], // where it hangs from: the back of the neck
  long: 1.0,             // from the neck to the hem, at the notches between its lobes
  lobes: 2,              // how many round lobes its hem has on each side
  lobe: 0.15,            // how far a lobe reaches beyond the notches
  round: 0.7,            // how full the lobes are: 1 = plain arches, less = fuller, with sharper notches between them
  tip: 0.36,             // how much longer than `long` its two front edges are: they end in a point
  point: 0.68,           // from where on, toward a front edge, the hem runs out to that point (0 = the middle of the back, 1 = the edge)
  collar: [0.06, 0.36],  // down to the first it stays the cloak it was, from the second on it is all cape (0 = the neck, 1 = the hem)
  hand: 0.8,             // how far from the neck a hand holds its front edge, in units
  arm: 0.62,             // about how long an arm is when it holds the cape out
  shoulder: [0.17, 1.4, 0],   // where an arm leaves the body (the left one; the right one is its mirror image)
  tuck: [2, 0.25],       // a hand holds its edge from just under the cloth. While the cloak is still all but closed it is kept deeper, by this many times its own size, so that it does not show through; and from this far open on (0..1) it is where it holds
  // staying in one place it hangs open like a mantle. open: how far the cloth stands off the line it hangs about (0 = a closed
  // funnel, a quarter turn = a flat sheet); fan: how wide the sheet is spread from the middle of the back to a front edge;
  // lift: how far the middle of the back stands off the body
  hover: { open: 0.79, fan: 1.05, lift: 0.3 },
  // under way it is a sail, opened further than flat: its two halves rise from the middle of the back toward their tips, like
  // the wings of a gliding bird. fan: just under way, and at max speed (the faster, the further the wings are swept back)
  glide: { open: 2.1, fan: [1.25, 1.18], lift: 0.3 },
  sweep: [0.1, 0.26],    // beyond the hands nothing holds the cloth: the points of the wings are carried back by this much, just under way and at max speed
  droop: 0.1,            // …and while it stays in one place they hang by this much, in units
  billow: [0.03, 0.1],   // how far the sail bellies out between the arms and the middle: just under way, and at max speed (units)
  rush: { fan: -0.1, sweep: 0.2, billow: -0.03 },   // past its max speed the wings are drawn in and swept back like a diving bird's: at the hard cap the sail is spread this much less, its points are carried back this much further, and it bellies this much less
  rim: [0.9, 3.4],       // the lit rim: how wide it is along the hem, and at the points of the wings (1 = the sixteenth part of the cape's length)
  thick: 0.014,          // half the thickness the cloth is given so that the pen can outline it (see walker.js)
  parted: 0.08,          // a front edge is outlined as an edge of its own once the cloak has come this far open there, in units (and ever more faintly the less it has)
};
/* the cape's cloth in the air, in flight. Below the collar every point of the cape is a small weight that the air carries:
   its own weight pulls it down, the air it meets presses on it, air that runs past drags it along, eddies tug at it, and it
   is drawn back to where it belongs in the cape. All of it is worked out in the world and not on the figure, so the cloth is
   late when the figure sets off, swings on when it stops and is flung outward in a curve. Three rules keep it cloth: no rib
   and no span between two ribs grows longer than it was cut, and no point strays further from its place than it is free to.
   (How games do this: the cloth of "Alan Wake", and position-based cloth in general; the air as in Disney's "Frozen".) */
const CLOTH = {
  step: 1 / 120,         // the cloth is moved in steps this short (seconds), however long a frame takes…
  most: 6,               // …but in no more than so many steps a frame
  free: 0.34,            // how far the hem can be carried from where it belongs, in units; toward the collar and the arms the cloth is held ever closer
  grip: [0.75, 0.35],    // the arms hold it too: from the first on, toward a front edge (0 = the middle of the back, 1 = the edge), the cloth is held ever more firmly as far down as the hand; this many units beyond the hand it is as free as anywhere
  under: [0.3, 0.5],     // over the back and the legs it can sink only the first share of `free` toward the body; from the second on, toward a front edge (0..1), it can sink as far as it can rise
  weight: 5,             // how hard its own weight pulls it down
  hold: 30,              // how firmly it is drawn back to where it belongs (higher = stiffer and quicker)
  rest: 3.2,             // how quickly its swinging dies down (per second)
  late: 0.35,            // how much of the figure's own moving and turning the cloth has to catch up with (0 = it is simply carried along, 1 = it is left to the air alone)
  press: 0.5,            // how hard the air presses on cloth it meets face on
  skim: 0.35,            // how hard air that runs along the cloth drags it with it
  wind: 3.2,             // how fast the hardest gust of the world's wind blows, in units a second
  gust: 8.5,             // how hard the eddies in the air tug at the cloth, at the most
  calm: 0.25,            // …and the share of that which is left in still air, staying in one place
  stirs: [0.7, 0.35],    // …the share of it in the hardest gust of the world's wind, staying in one place; and the share just under way (at max speed it is all of it)
  beat: [0.4, 1.1],      // how often an eddy passes over the cloth: staying in one place, and at max speed (per second). Nothing in it shakes quickly
  waves: [[5, 2.2, 1, 0.62], [7.5, -3.1, 1.37, 0.38]],   // the eddies are two waves that run down the cape from the neck to the hem. Each: how many radians it turns down the cape's length, and across from the middle to a front edge; how fast it runs, as a multiple of `beat`; its share
  even: 0.2,             // at every step each point's stray from its place is evened out with its neighbours' by this much, so the cloth stays smooth (0..1)
  floor: 0.04,           // the cloth never comes nearer to the ground than this
  air: 11,               // the air's force grows with the square of its speed, and at the flight's great speeds it would press the cloth flat and hold it there. So the cloth never feels air faster than this, in units a second, however fast the figure flies; up to about half of this it feels the air as it is (the scarf goes by this too)
  jump: 2,               // moved further than this in one frame (a new game, the door in the rock), the cloth is simply put where it belongs
};
/* the scarf's tail in flight. In the air nothing lays it on the cloak any more: like the cape it is a row of small weights, worked
   out in the world and not on the figure. Its own weight pulls it down and the air it meets carries it along, far harder the
   faster that air is. So it hangs while the figure stays in one place, lifts as it sets off and streams out level at speed;
   it is left behind in a curve and whips on when the figure stops. It never passes through the cape, the bedroll, the body
   or the hood. (The ribbon of the walking figure, SCARF, is untouched by all this.) */
const STREAM = {
  weight: 12,            // how hard its own weight pulls it down
  drag: 1.2,             // how hard air that meets it side on carries it along (air twice as fast: four times as hard)
  slip: 0.7,             // how hard the air drags at it besides, whichever way it runs: this stills it in calm air
  sway: [0.25, 0.5],     // the eddies in the air swing every piece out of its line: by about this many radians at the knot, and at the tail's end (so the waves grow as they run down it, as they do on a flag)
  beat: [0.5, 1.5],      // how often an eddy runs down it: staying in one place, and at max speed (per second). Nothing in it shakes quickly
  wave: 0.6,             // how far apart the eddies are along it: this many radians from one piece to the next
  rise: 0.6,             // the eddies swing it from side to side; this share of them also lifts and drops it…
  other: [0.77, 0.8, 1.3],   // …in a wave of its own, so that the two never fall into step: how fast it runs and how far apart its eddies are, measured against the first wave, and where it starts (radians)
  calm: 7,               // fast air holds the tail in its stream: the faster it blows, the sooner a piece that moves otherwise than the knot is slowed to the knot's speed (so the tail's end never trembles; in still air it swings freely)
  twist: 0.3,            // how far the eddies turn the ribbon about its own length, so that it shows now its face, now its edge (radians)…
  turns: [0.6, 0.5],     // …in a slow wave that runs down it: how fast, measured against the eddies' beat, and how far apart from one piece to the next (radians)
  body: [0.62, 1.45, 0.17],   // the body it must not pass through: from how high to how high, and half its thickness
  climb: 0.2,            // at the sides of the neck the cloth lies lower than the spread cape, and the knot with it: this far out from the knot the cape has risen to its full height, in units
  out: 1.2,              // a knot's tail sticks out from the knot before it hangs or streams: it leaves the knot along a line that goes this far outward for each 1 it goes back…
  firm: 200,             // …and this is how firmly its first piece is held to that line while the figure is under way (higher = firmer)…
  loose: 0.3,            // …staying in one place it is held only this share as firmly, and the tail hangs
  stiff: [60, 16],       // the air draws a streaming ribbon out taut, so that it does not fold sharply: under way, how firmly every further piece is drawn into line with the one before it, next to the knot and at the tail's end (higher = stiffer)…
  limp: 3.5,             // …and staying in one place, where the tail hangs limp: just firmly enough that it does not crease
  still: [0.5, 0.25],    // with reduced motion the tail is laid in one curve, from the line on which it leaves the knot into the way the air and its weight draw it: the share of that turn each piece makes, staying in one place and under way
  hill: [0.26, 0.13],    // the bedroll lies behind the knot: where the tail is thrown across it, it is led over it as over a hill that reaches this far before and behind the roll, and this far beyond its two ends, in units
  deep: 0.12,            // where the air has carried the cloth up into the tail, the tail is lifted with it; sunk further than this under such cloth it is taken to be on its other side, and left alone
  edge: 0.1,             // further than this from the nearest such point of the cloth, that cloth is not under it
};
const CAPE_LIGHT = "light-dark(#ffdc8c, #ffe6a8)";   // the lit rim: by day a warm straw yellow that stands out on the pale cloth, by night the pale light of the stones
const TUNIC = [[0, 0.585], [0.1, 0.6], [0.15, 0.67], [0.152, 0.76], [0.128, 0.95], [0.118, 1.2], [0.126, 1.36], [0.1, 1.47], [0, 1.53]];   // the body under the cloak, seen only when the cloak is open: its outline from under its tunic, where the legs come out, up to the neck (how far from the middle, how high)
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };   // 0..1, setting off and arriving softly
const mix = (a, b, k) => a + (b - a) * k;
/* kneeling down and reaching into something (the hollow trunk), and the pocket watch that is found there */
const KNEEL = { drop: 0.4, lean: 0.12, legs: [0.98, 1.12], nod: 0.32 };   // kneeling: how far the figure comes down, how far it bends forward (radians), how far each leg folds back, how far the head bows
/* climbing steps or stairs: the leg brought forward is lifted higher and its knee bent further, and the body leans into the climb */
const CLIMB = { thigh: 0.13, knee: 0.18, lean: 0.12 };   // at a full climb: extra clearance in units, extra knee bend in radians, how much more it leans forward
/* holding up what it carries, high above its head (the lantern to the blue torch's flame): the arm on the lantern's side */
const HOLD = { aim: -3, out: 0.1 };   // which way the arm points then (radians, 0 = hanging down, -pi straight up), and how far out to its own side
const ARM = { long: 0.85, thick: 0.05, hand: 0.058, at: [0.17, 1.32, 0.1], into: -1.3, up: -1.95, out: -0.4 };   // the arm that comes out from under the cloak: its length, half its thickness, the hand, where the shoulder is, which way it points when it reaches in and when it holds something up (radians, 0 = hanging down), and how far it points away from the body to its own side (less than 0: across the front of the body)
const WATCH = {
  size: 0.105,             // half the width of the watch
  chain: 0.15,             // how long the chain is that it hangs on
  pack: [-0.25, 1.14, -0.53],   // where the chain is tied to the bedroll
  swing: 0.3,              // how far it swings with each step, in radians
  hour: -0.044, minute: -Math.PI / 6,   // outside the Ring of Hours the hands stand at five past twelve (radians, clockwise is negative)
};
const WATCH_CASE = "light-dark(#d9a93f, #e0b455)";   // brass, like the key in the sand
const WATCH_FACE = "light-dark(#fdfcfa, #f1ecdf)";   // its pale face
// the pointer of a sundial, carried on the bedroll once it is found (the Wind Ruins): a three-cornered fin of the same
// bronze as the watch. at: where on the figure its foot lies (on top of the bedroll, toward the side the watch does not
// hang on); long, tall, thick: its size
const POINTER = { at: [0.04, 1.31, -0.43], long: 0.3, tall: 0.2, thick: 0.02 };
// a seed pod from the orchard of the Ring of Hours, hung on the bedroll like the pointer. at: where on the figure it
// hangs (under the roll, on the side the watch does not hang on); size: how thick and how long it is; stem: the
// length of the thread it hangs by
const POD = { at: [-0.12, 1.12, -0.44], size: [0.045, 0.1], stem: 0.07 };
// the third hand of the great dial in the hour tower of the Ring of Hours, carried across the bedroll: a long thin
// strip of the pointer's bronze. at: where on the figure its middle lies (behind the roll); long, tall, thick: its
// size; tilt: how much it leans from lying level (radians)
const THIRD = { at: [0, 1.24, -0.535], long: 0.78, tall: 0.05, thick: 0.02, tilt: 0.16 };
const POD_HUE = "light-dark(#c9743a, #dc9150)";   // its colour, by day and by night: the same as on the tree (world/hourorchard.js)

const turnToward = (from, to, k) => {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d * k;
};

/* ---------- the wanderer ----------
   A traveller in a long pale cloak with a red hood and scarf, a bedroll
   on the back. The model faces +z (toward the camera) when heading is 0.
   Returned besides the usual: kneel(k, reach, lift, side) poses the figure kneeling with an arm out,
   faceTo(heading, k) turns it, watch(shown, stowed) shows the pocket watch in its hand or on its back,
   pointer(shown) shows the sundial's pointer on the bedroll, pod(shown) a seed pod under it, thirdHand(shown) the third hand across it,
   fly(k, swift) makes it leave the ground and fly instead of walking (FLIGHT), and cape is what the pen needs
   to outline the cloak once it is open (walker.js). */
export const makeWanderer = ({ flat, reduceMotion = false }) => {
  const group = new THREE.Group();          // stays upright and unturned (the shadow hangs on it)
  const model = new THREE.Group();          // turns to face where you walk
  model.rotation.order = "YXZ";             // it turns first and leans after, so that leaning forward is forward whichever way it faces
  group.add(model);
  const cloth = flat("light-dark(#f4ead6, #cfc6ba)");
  const red = flat("light-dark(#c8574a, #8f4650)");
  const skin = flat("light-dark(#d8a273, #a98466)");
  const ink = flat("ink");   // the legs are drawn in the pen's own ink
  const edgeInk = flat("ink", { side: THREE.DoubleSide });   // …and so are the two edges of the scarf's tail: on both its sides, for in flight it turns over in the air
  const LEG = 0.74;          // from the hip down to the ground
  const roll = flat("light-dark(#a9a8d0, #5d5b88)");
  const solids = [];
  const add = (mesh, parent = model) => { parent.add(mesh); solids.push(mesh); return mesh; };

  // legs: two thin sticks of ink that taper to a point, poking out from under the cloak. Each swings from the hip
  // and bends at the knee; the stick is cut in two there, and both halves keep the one taper
  const STEP = 2 * LEG * Math.sin(STRIDE.swing);   // ground covered in one step
  const reachAtStep = STEP / Math.PI * Math.asin(STRIDE.roll) / STRIDE.roll;
  const dropAtStep = LEG - Math.sqrt(LEG * LEG - reachAtStep * reachAtStep) + STRIDE.flex;
  const THIGH = LEG * STRIDE.thigh, SHIN = LEG - THIGH, KNEE_THICK = 0.05 + (0.007 - 0.05) * STRIDE.thigh;
  const knees = [];
  const legs = [-1, 1].map(side => {
    const hip = new THREE.Group();
    hip.position.set(STRIDE.hip * side, LEG, 0);
    const thigh = add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, KNEE_THICK, THIGH, 6), ink), hip);
    thigh.position.y = -THIGH / 2;
    const knee = new THREE.Group();
    knee.position.y = -THIGH;
    hip.add(knee);
    knees.push(knee);
    const shin = add(new THREE.Mesh(new THREE.CylinderGeometry(KNEE_THICK, 0.007, SHIN, 6), ink), knee);
    shin.name = "shin";
    shin.position.y = -SHIN / 2;
    hip.rotation.z = 0.05 * side;   // a touch closer together at the feet
    model.add(hip);
    return hip;
  });

  // the cloak: a soft bell from the shoulders to the knee. Its hem is moved every frame.
  const HEM = 0.5, TOP = 1.56;
  // its outline from the hem up to the neck, drawn through these few points as one smooth curve
  const profile = new THREE.SplineCurve([[0.45, HEM], [0.43, 0.62], [0.37, 0.9], [0.3, 1.18], [0.24, 1.38], [0.17, 1.5], [0.0, TOP]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(CLOAK.rows);
  const cloakGeo = new THREE.LatheGeometry(profile, CLOAK.around);
  const cloak = add(new THREE.Mesh(cloakGeo, cloth));
  cloth.side = THREE.DoubleSide;
  cloak.frustumCulled = false;
  const rest = cloakGeo.attributes.position.array.slice();
  /* the cloak as a cape (CAPE). The cloak's own points are used: each column of them, from the neck down to the hem, becomes
     one rib of the fan. The column down the middle of the front is there twice, so that is where the cloak opens: one of
     the two becomes the left front edge, the other the right */
  const ROWS = profile.length, COLS = CLOAK.around + 1, COUNT = ROWS * COLS;
  const round = cloakGeo.attributes.normal.array.slice();   // which way each point of the closed cloak faces: put back when it closes again
  const rowAt = new Float32Array(ROWS);   // how far down the cape each row of points is: 0 at the neck, 1 at the hem
  for (let j = ROWS - 2; j >= 0; j--) rowAt[j] = rowAt[j + 1] + profile[j].distanceTo(profile[j + 1]);
  const slant = rowAt[0];
  for (let j = 0; j < ROWS; j++) rowAt[j] /= slant;
  const collar = Array.from(rowAt, down => ease((down - CAPE.collar[0]) / (CAPE.collar[1] - CAPE.collar[0])));   // how much of a cape each row is (0: it stays the cloak)
  const sideAt = (i) => 1 - 2 * i / CLOAK.around;   // which rib a column is: 1 the left front edge, 0 the middle of the back, -1 the right front edge
  // the pen outlines the cloak in two ways (walker.js): closed, as the round thing it is, and open, as a sheet of cloth.
  // A sheet has no inside to hide an outline in, so for the pen the open cape is given a little thickness: every point of
  // it twice, a hair above and a hair below the cloth (`lined`, laid out anew every frame). Only one outline shows at a time
  const lined = new THREE.BufferGeometry();
  lined.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 6), 3));
  lined.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(COUNT * 6), 3));
  const faces = Array.from(cloakGeo.index.array);
  for (let k = 0, n = faces.length; k < n; k += 3) faces.push(faces[k] + COUNT, faces[k + 2] + COUNT, faces[k + 1] + COUNT);   // the lower side faces the other way
  lined.setIndex(faces);
  const closedLine = new THREE.Group(), openLine = new THREE.Group();
  openLine.visible = false;
  cloak.add(closedLine, openLine);
  // the lit rim: a band of light along the cape's hem, widest at the points of the wings. A flat paler shape with a clean
  // edge, like every light in this world. It lies on the cloth point for point, so it bends and ripples with it, and is laid
  // out anew every frame. RIM: how many points each rib of it has, the cloth's own as far up as the rim can reach and its upper edge
  const light = flat(CAPE_LIGHT, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const RIM = rowAt.findIndex(down => down <= 1 - Math.max(...CAPE.rim) / (ROWS - 1)) + 1;
  const rimGeo = new THREE.BufferGeometry(), rimFaces = [];
  rimGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COLS * RIM * 3), 3));
  rimGeo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(COLS * RIM * 3), 3));
  for (let i = 0; i < COLS - 1; i++) for (let r = 0; r < RIM - 1; r++) {
    const a = i * RIM + r, b = a + RIM;
    rimFaces.push(a, b, a + 1, b + 1, a + 1, b);
  }
  rimGeo.setIndex(rimFaces);
  const rim = new THREE.Mesh(rimGeo, light);
  rim.frustumCulled = false;
  rim.visible = false;
  cloak.add(rim);

  // head, hood and scarf
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.6;
  model.add(headPivot);
  const face = add(new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), skin), headPivot);
  face.position.set(0, 0.14, 0.02);
  const hood = add(new THREE.Mesh(new THREE.SphereGeometry(HOOD.size, 20, 14, 0, Math.PI * 2, 0, Math.PI * HOOD.open), red), headPivot);
  hood.position.set(...HOOD.at);
  hood.rotation.x = HOOD.tilt;
  red.side = THREE.DoubleSide;
  // its inside, in shadow: the same shape a touch smaller, seen only from within
  const shade = flat(HOOD_SHADE, { side: THREE.BackSide });
  const lining = new THREE.Mesh(hood.geometry, shade);
  lining.scale.setScalar(0.96);
  hood.add(lining);
  const tip = add(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 8), red), headPivot);
  tip.position.set(0, 0.25, -0.24);
  tip.rotation.x = -1.9;
  const materials = [cloth, red, skin, ink, shade, light, edgeInk];
  const scarf = add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 8, 16), red));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.52;
  // the scarf's tail: a knot at the side of the neck and a ribbon that hangs from it. The ribbon is one flat strip,
  // laid out anew every frame (see update); it has no ink shell, so two thin strips of ink run along its edges instead
  const N = SCARF.pieces, knotOut = [Math.sin(SCARF.knot), -Math.cos(SCARF.knot)];   // which way the knot points, away from the neck (x, z)
  const knot = add(new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), red));
  knot.position.set(knotOut[0] * 0.21, 1.5, knotOut[1] * 0.21);
  const strip = (across, extra = 0) => {
    const g = new THREE.BufferGeometry(), idx = [];
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N + 1 + extra) * across * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array((N + 1 + extra) * across * 3), 3));
    for (let i = 0; i < N + extra; i++) for (let j = 0; j < across - 1; j += across === 4 && i < N ? 2 : 1) {
      const a = i * across + j;
      idx.push(a, a + across, a + 1, a + 1, a + across, a + across + 1);
    }
    g.setIndex(idx);
    return g;
  };
  const ribbonGeo = strip(2), edgeGeo = strip(4, 1);   // the ribbon, and its two inked edges with a short piece across its end
  const ribbon = add(new THREE.Mesh(ribbonGeo, red));
  ribbon.userData.unlined = true;   // too thin for an ink shell (walker.js)
  const ribbonEdge = new THREE.Mesh(edgeGeo, edgeInk);
  ribbon.frustumCulled = ribbonEdge.frustumCulled = false;   // they are laid out by hand, so the renderer cannot tell where they are
  model.add(ribbonEdge);
  const spine = Array.from({ length: N + 1 }, () => new THREE.Vector3());   // the ribbon's middle line, from the knot to its end
  const pull = Array.from({ length: N }, () => new THREE.Vector3());        // what tugs at each piece just now: wind and walking, each piece a little later than the one before
  const sway = Array.from({ length: CLOAK.lags }, () => ({ x: 0, z: 0, vx: 0, vz: 0 }));  // how far the cloak is carried, from the shoulders (first) to the hem (last)
  const lying = new Float32Array(N + 1).fill(1);   // how much each point of the ribbon lies on the cloak (1) or hangs free (0)
  let settled = false;   // the first frame puts cloth and ribbon where they come to rest, with nothing to catch up on
  // A turn leaves the free end briefly pointing along the old path.
  // Change to the body's new coordinates before applying any forces.
  let clothFacing = 0;
  const carry = (p, angle) => {
    const c = Math.cos(angle), s = Math.sin(angle), x = p.x;
    p.x = c * x - s * p.z;
    p.z = s * x + c * p.z;
    if (p.vx === undefined) return;
    const vx = p.vx;
    p.vx = c * vx - s * p.vz;
    p.vz = s * vx + c * p.vz;
  };
  // Solve the damped spring over the elapsed time. The hem hangs free
  // longer than the shoulders and settles just past its resting place.
  const hang = (p, x, z, rate, dt) => {
    const decay = rate * CLOAK.drag, w = Math.sqrt(rate * rate - decay * decay);
    const damp = Math.exp(-dt * decay), c = Math.cos(w * dt) * damp, s = Math.sin(w * dt) * damp / w;
    const u = p.x - x, v = p.z - z;
    p.x = x + (c + decay * s) * u + s * p.vx;
    p.z = z + (c + decay * s) * v + s * p.vz;
    p.vx = (c - decay * s) * p.vx - rate * rate * s * u;
    p.vz = (c - decay * s) * p.vz - rate * rate * s * v;
  };
  // a bedroll strapped across the back
  const bed = add(new THREE.Mesh(new THREE.CapsuleGeometry(BEDROLL.thick, BEDROLL.long, 3, 10), roll));
  bed.rotation.z = Math.PI / 2;
  bed.position.set(...BEDROLL.at);
  // its straps: each goes once round the roll and up over the shoulder. They hang on the roll, so they bob with it.
  // (The roll lies on its side: what is "up" for the figure is "sideways" for the roll, hence the swapped numbers)
  const leather = flat(STRAP_COLOUR);
  for (const side of [-1, 1]) {
    const round = add(new THREE.Mesh(new THREE.TorusGeometry(BEDROLL.thick + STRAP.thick * 0.4, STRAP.thick, 6, 20), leather), bed);
    round.rotation.x = Math.PI / 2;
    round.position.y = -STRAP.apart * side;
    const way = new THREE.CatmullRomCurve3(STRAP.way.map(([inward, y, z]) => new THREE.Vector3(y - BEDROLL.at[1], -STRAP.apart * side * (1 - inward), z - BEDROLL.at[2])));
    const over = add(new THREE.Mesh(new THREE.TubeGeometry(way, 12, STRAP.thick, 6), leather), bed);
    round.userData.unlined = over.userData.unlined = true;   // too thin for an ink shell
  }

  // an arm, kept under the cloak until something is reached for: a sleeve and a hand
  const arm = new THREE.Group();
  arm.visible = false;
  arm.rotation.order = "YXZ";   // it is raised first and swung out to the side after
  model.add(arm);
  const sleeve = add(new THREE.Mesh(new THREE.CapsuleGeometry(ARM.thick, ARM.long - ARM.thick * 2, 3, 8), cloth), arm);
  const hand = add(new THREE.Mesh(new THREE.SphereGeometry(ARM.hand, 10, 8), skin), arm);
  // under the cloak: a slim body in a tunic of the cloak's own cloth, and two arms to hold the cloak out with. None of it
  // shows until the cloak opens in flight
  const torso = add(new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(TUNIC.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(14), 18), cloth));
  torso.visible = false;
  const wings = [1, -1].map(side => {
    const pivot = new THREE.Group();
    pivot.visible = false;
    model.add(pivot);
    return { side, pivot, sleeve: add(new THREE.Mesh(new THREE.CapsuleGeometry(ARM.thick, CAPE.arm - ARM.thick * 2, 3, 8), cloth), pivot), hand: add(new THREE.Mesh(new THREE.SphereGeometry(ARM.hand, 10, 8), skin), pivot) };
  });
  // the pocket watch: a brass case with a pale face and two hands, on a short chain. It always turns its face to you
  const brass = flat(WATCH_CASE), dial = flat(WATCH_FACE);
  // the pointer of a sundial, tucked under the straps on top of the bedroll (it bobs with the roll, so it hangs on it; the
  // roll lies on its side, and the group turns that back so that the fin stands as the figure does)
  const tucked = new THREE.Group();
  tucked.rotation.z = -Math.PI / 2;
  tucked.position.set(POINTER.at[1] - BEDROLL.at[1], -(POINTER.at[0] - BEDROLL.at[0]), POINTER.at[2] - BEDROLL.at[2]);
  tucked.visible = false;
  bed.add(tucked);
  const fin = add(new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(POINTER.long, 0), new THREE.Vector2(0, POINTER.tall)]), { depth: POINTER.thick, bevelEnabled: false }), brass), tucked);
  fin.userData.unlined = true;   // too thin for an ink shell
  // a seed pod on a short thread under the bedroll (the same turned-back group as for the pointer, so that it hangs down)
  const hung = new THREE.Group();
  hung.rotation.z = -Math.PI / 2;
  hung.position.set(POD.at[1] - BEDROLL.at[1], -(POD.at[0] - BEDROLL.at[0]), POD.at[2] - BEDROLL.at[2]);
  hung.visible = false;
  bed.add(hung);
  const thread = add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, POD.stem, 4).translate(0, -POD.stem / 2, 0), ink), hung);
  thread.userData.unlined = true;   // too thin for an ink shell
  add(new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8).scale(POD.size[0], POD.size[1], POD.size[0]).translate(0, -POD.stem - POD.size[1], 0), flat(POD_HUE)), hung);
  // the third hand, pushed through the straps behind the roll and standing out past both its ends (turned back like the pointer)
  const slid = new THREE.Group();
  slid.rotation.z = -Math.PI / 2;
  slid.position.set(THIRD.at[1] - BEDROLL.at[1], -(THIRD.at[0] - BEDROLL.at[0]), THIRD.at[2] - BEDROLL.at[2]);
  slid.visible = false;
  bed.add(slid);
  const sliver = add(new THREE.Mesh(new THREE.BoxGeometry(THIRD.long, THIRD.tall, THIRD.thick).rotateZ(THIRD.tilt), brass), slid);
  sliver.userData.unlined = true;   // too thin for an ink shell
  const fob = new THREE.Group(), W = WATCH.size, low = -(WATCH.chain + W);
  fob.visible = false;
  model.add(fob);
  const chainLink = add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, WATCH.chain, 4), ink), fob);
  chainLink.position.y = -WATCH.chain / 2;
  const watchCase = add(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), brass), fob);
  watchCase.scale.set(W, W, W * 0.3);
  watchCase.position.y = low;
  const crown = add(new THREE.Mesh(new THREE.BoxGeometry(W * 0.3, W * 0.3, W * 0.3), brass), fob);
  crown.position.y = low + W * 1.08;
  const watchFace = add(new THREE.Mesh(new THREE.CylinderGeometry(W * 0.78, W * 0.78, W * 0.1, 18), dial), fob);
  watchFace.rotation.x = Math.PI / 2;
  watchFace.position.set(0, low, W * 0.27);
  // The face stays pale at night, so use the same dark as the rock's hollow for both hands.
  const hands = [], handInk = flat("rock-dark");
  let localHour = null;
  for (const [long, turn] of [[0.42, WATCH.hour], [0.66, WATCH.minute]]) {
    const pin = new THREE.Group();
    pin.position.set(0, low, W * 0.34);
    pin.rotation.z = turn;
    const finger = add(new THREE.Mesh(new THREE.BoxGeometry(W * 0.19, W * long, W * 0.04), handInk), pin);
    finger.position.y = W * long / 2;
    fob.add(pin);
    hands.push(pin);
  }

  let heading = 0.5, stride = 0, speed = 0, idle = 0;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), across = new THREE.Vector3(1, 0, 0);
  const v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), v6 = new THREE.Vector3();
  const q1 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), AHEAD = new THREE.Vector3(0, 0, 1);
  // how far the cloak reaches out from the figure's middle at height y, in still air
  const radius = (y) => {
    let i = 0;
    while (i < profile.length - 2 && profile[i + 1].y < y) i++;
    const p = profile[i], q = profile[i + 1];
    return p.x + (q.x - p.x) * THREE.MathUtils.clamp((y - p.y) / (q.y - p.y), 0, 1);
  };
  let kneel = 0, reach = 0, lift = 0, armSide = 1, stowed = 1;   // the pose asked for (see kneel and watch, below)
  let climbing = 0, holding = 0;     // how much it climbs (0..1) and how far up it holds what it carries (0..1): see climb and holdUp, below
  let flight = 0, swift = 0, rush = 0, water = 0;   // what fly() was told: how much it flies instead of walking (0..1), how near its max speed it is (0..1), how far past it, toward the hard cap (0..1), and how much it is water it moves through (0..1)
  let spread = 0, pitch = 0, bank = 0; // in flight: how far the cloak is spread (0 = the mantle .. 1 = the sail), how far it tips forward, how far it lies into a curve
  let pace = 0, gain = 0, veer = 0, fast = 0, rushed = 0;   // its speed, how quickly that grows, how quickly it turns, and `swift` and `rush` followed softly
  let open = false;                  // is the cloak a cape just now
  // the cape's cloth (CLOTH). Every point of the cloak has a place in these lists
  const sheet = {
    at: new Float64Array(COUNT * 3),     // where the point is, in the world
    was: new Float64Array(COUNT * 3),    // …and where it was a step ago
    by: new Float32Array(COUNT * 3),     // how fast it moves
    to: new Float64Array(COUNT * 3),     // where it belongs at the end of this frame, in the world
    from: new Float64Array(COUNT * 3),   // …and where it belonged at the end of the last
    now: new Float64Array(COUNT * 3),    // …and where it belongs at this step between the two
    free: new Float32Array(COUNT),       // how free it is: 0 = held (the collar, the arms) .. 1 = the hem
    rib: new Float32Array(COUNT),        // how far it is from the point above it on its rib, as the cape is cut
    span: new Float32Array(COUNT),       // …and from the point beside it on the next rib
    face: new Float32Array(COUNT * 3),   // which way the cape faces there, as it belongs, in the world
    wave: new Float32Array(COUNT * 2),   // where it lies in each of the two waves of the eddies
    near: new Int32Array(COUNT * 4).fill(-1),   // the points around it: on the ribs to either side, and above and below it on its own
    live: false,                         // is the cloth in the air (false: the next frame puts it where it belongs)
    beat: 0,                             // how far the eddies have run
  };
  const world = new THREE.Matrix4(), home = new THREE.Matrix4();
  // the scarf's tail in flight (STREAM): every point of the ribbon's middle line, in the world
  const tail = {
    at: new Float64Array((N + 1) * 3),   // where it is
    was: new Float64Array((N + 1) * 3),  // …and where it was a step ago
    by: new Float32Array((N + 1) * 3),   // how fast it moves
    knot: new THREE.Vector3(),           // where the knot was at the end of the last frame
    lying: new Float32Array(N + 1),      // how much it lies on the cape (1) or flies free (0)
    touch: new Float32Array(N + 1),      // …and whether it touches it at this very moment
    face: Array.from({ length: N + 1 }, () => new THREE.Vector3(0, 0, -1)),   // which way the cape faces where it lies on it (on the figure)
    high: 0, roll: 0, reach: 0,          // how high the knot sits above the cape as it belongs, and the bedroll's middle (see over(), below); how far the knot is from where the cape hangs
    live: false,                         // is it in the air (false: the next frame lays it where the walking ribbon lies)
    beat: 0,                             // how far the eddies have run
  };
  const trail = [{ at: 0, by: 0 }, { at: 0, by: 0 }];   // each leg in flight: how far back it hangs, measured from straight down, and how fast that changes

  /* the cloak in flight (CAPE): where a point of it belongs once the cloak is open. u: which rib, from 1 (the left front edge)
     over 0 (the middle of the back) to -1 (the right front edge); down: how far down that rib, 0 (the neck) .. 1 (the hem).
     The cloth lies on a funnel that hangs from the neck and opens to the back: a narrow one is a mantle about the shoulders,
     one opened all the way is a flat sail. `shape` holds how it stands just now (setShape) */
  const shape = { fan: 0, sweep: 0, droop: 0, billow: 0, sin: 0, cos: 1, ay: -1, az: 0, by: 0, bz: -1 };
  const EDGE = CAPE.long + CAPE.tip;   // the length of a front edge
  const hem = (u) => { const a = Math.abs(u); return CAPE.long + CAPE.lobe * Math.abs(Math.sin(a * Math.PI * CAPE.lobes)) ** CAPE.round + CAPE.tip * ease((a - CAPE.point) / (1 - CAPE.point)) ** 2; };   // how long each rib is: the lobes, and the points
  // where on a front edge a hand holds it: below which of the cloak's points, and what share of the way on to the next
  const HELD = { row: Math.max(0, rowAt.findIndex(down => down <= CAPE.hand / EDGE) - 1), share: 0 };
  HELD.share = THREE.MathUtils.clamp((rowAt[HELD.row] - CAPE.hand / EDGE) / (rowAt[HELD.row] - rowAt[HELD.row + 1]), 0, 1);
  for (let i = 0, v = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++, v++) {
    const u = sideAt(i), down = rowAt[j], far = down * hem(u);
    // held: the collar, and each front edge as far as the hand that holds it; from there the cloth is freer and freer toward the hem
    sheet.free[v] = ease((down - CAPE.collar[1]) / (1 - CAPE.collar[1])) * (1 - ease((Math.abs(u) - CLOTH.grip[0]) / (1 - CLOTH.grip[0])) * (1 - ease((far - CAPE.hand) / CLOTH.grip[1])));
    if (j < ROWS - 1) sheet.rib[v] = (down - rowAt[j + 1]) * hem(u);
    if (i < COLS - 1) { const next = down * hem(sideAt(i + 1)); sheet.span[v] = Math.sqrt(far * far + next * next - 2 * far * next * Math.cos(CAPE.glide.fan[0] * 2 / CLOAK.around)); }
    CLOTH.waves.forEach(([along, over], n) => { sheet.wave[v * 2 + n] = over * u - along * down; });
    [i > 0 && v - ROWS, i < COLS - 1 && v + ROWS, j > 0 && v - 1, j < ROWS - 1 && v + 1].forEach((n, m) => { if (n !== false) sheet.near[v * 4 + m] = n; });
  }
  const setShape = (sail) => {
    const s = shape, H = CAPE.hover, G = CAPE.glide, wide = mix(H.open, G.open, sail);
    const off = wide - mix(H.lift, G.lift, sail);   // how far forward the line leans that the funnel hangs about
    s.fan = mix(H.fan, mix(G.fan[0], G.fan[1], fast) + CAPE.rush.fan * rushed, sail);
    s.sweep = sail * (mix(CAPE.sweep[0], CAPE.sweep[1], fast) + CAPE.rush.sweep * rushed);
    s.droop = (1 - sail) * CAPE.droop;
    s.billow = sail * (mix(CAPE.billow[0], CAPE.billow[1], fast) + CAPE.rush.billow * rushed);
    s.sin = Math.sin(wide); s.cos = Math.cos(wide);
    s.ay = -Math.cos(off); s.az = Math.sin(off); s.by = -Math.sin(off); s.bz = -Math.cos(off);
  };
  // into: the point; out (if asked for): which way the cloth's outer side faces there
  const capeAt = (u, down, into, out = null) => {
    const s = shape, side = Math.abs(u), far = down * hem(u);
    const past = ease((far - CAPE.hand) / (EDGE - CAPE.hand)) * side * side;   // beyond where the hands hold it, toward the points of the wings
    // The corner outside the turn catches more air than the inside one.
    // Keep the edge at the hand fixed and let only the free point twist.
    const tip = u * past * bank;
    const turn = u * (s.fan - s.sweep * past + tip * FLIGHT.slip) / s.sin, c = Math.cos(turn), sn = Math.sin(turn);
    const ey = c * s.by, ez = c * s.bz, nx = s.cos * sn, ny = s.cos * ey - s.sin * s.ay, nz = s.cos * ez - s.sin * s.az;
    const belly = s.billow * Math.sin(Math.PI * side) * down * Math.sqrt(down);
    into.set(far * s.sin * sn + nx * belly, CAPE.neck[1] + far * (s.cos * s.ay + s.sin * ey) + ny * belly - s.droop * past + tip * FLIGHT.tip, CAPE.neck[2] + far * (s.cos * s.az + s.sin * ez) + nz * belly);
    if (out) out.set(nx, ny, nz);
    return into;
  };
  /* the open cape's outline, for the pen (see `lined`, above). Every point is set a hair above and a hair below the cloth,
     and told which way the pen should push its line out from it: away from the cloth's face, and at the cloth's edges
     (the hem and the two front edges) outward, in the cloth's own plane, so that the edge is lined all the way round */
  const outward = (P, F, v, a, b, inner, into) => {
    // at point v of an edge that runs from point a to point b: square to the edge, in the cloth, away from the point `inner`
    const k = v * 3;
    v4.set(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]).cross(v5.set(F[k], F[k + 1], F[k + 2]));
    if (v4.lengthSq() < 1e-10) return into;
    v4.normalize();
    if (v4.x * (P[k] - P[inner * 3]) + v4.y * (P[k + 1] - P[inner * 3 + 1]) + v4.z * (P[k + 2] - P[inner * 3 + 2]) < 0) v4.negate();
    return into.add(v4);
  };
  const lineCape = () => {
    const P = cloakGeo.attributes.position.array, F = cloakGeo.attributes.normal.array, LP = lined.attributes.position.array, LN = lined.attributes.normal.array, T = CAPE.thick, last = COLS - 1;
    for (let i = 0, v = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++, v++) {
      const k = v * 3, l = k + COUNT * 3;
      v3.set(0, 0, 0);
      if (j === 0) outward(P, F, v, Math.max(i - 1, 0) * ROWS, Math.min(i + 1, last) * ROWS, v + 1, v3);
      if (i === 0 || i === last) {
        // a front edge counts as an edge only as far as the cloak has come open there
        const other = (last - i) * ROWS + j, gap = Math.hypot(P[k] - P[other * 3], P[k + 1] - P[other * 3 + 1], P[k + 2] - P[other * 3 + 2]);
        if (gap > 1e-3) v3.addScaledVector(outward(P, F, v, i * ROWS + Math.max(j - 1, 0), i * ROWS + Math.min(j + 1, ROWS - 1), v + (i ? -ROWS : ROWS), v6.set(0, 0, 0)), Math.min(1, gap / CAPE.parted));
      }
      const edge = Math.min(1, v3.length());
      if (edge > 1e-4) v3.normalize();
      for (let c = 0; c < 3; c++) {
        const n = F[k + c], o = v3.getComponent(c) * edge;
        LP[k + c] = P[k + c] + n * T; LP[l + c] = P[k + c] - n * T;
        LN[k + c] = n * (1 - edge) + o; LN[l + c] = -n * (1 - edge) + o;
      }
    }
    lined.attributes.position.needsUpdate = lined.attributes.normal.needsUpdate = true;
  };
  // the lit rim: from the hem up each rib as far as the rim is wide there (how: 0..1, it grows in as the figure leaves the ground)
  const lightRim = (how) => {
    const P = cloakGeo.attributes.position.array, F = cloakGeo.attributes.normal.array, RP = rimGeo.attributes.position.array, RN = rimGeo.attributes.normal.array;
    for (let i = 0; i < COLS; i++) {
      const wide = how * mix(CAPE.rim[0], CAPE.rim[1], ease((Math.abs(sideAt(i)) - CAPE.point) / (1 - CAPE.point))) / (ROWS - 1), to = 1 - wide;
      let j = 0;
      while (j < RIM - 2 && rowAt[j + 1] > to) j++;   // the last of the cloth's own points that the rim covers on this rib
      const f = THREE.MathUtils.clamp((rowAt[j] - to) / (rowAt[j] - rowAt[j + 1]), 0, 1), a = (i * ROWS + j) * 3, b = a + 3;
      for (let r = 0; r < RIM; r++) for (let c = 0, k = (i * RIM + r) * 3, own = (i * ROWS + r) * 3; c < 3; c++) {
        // up to there the rim has the cloth's own points; from there on its upper edge, between two of them
        RP[k + c] = r <= j ? P[own + c] : P[a + c] + (P[b + c] - P[a + c]) * f;
        RN[k + c] = r <= j ? F[own + c] : F[a + c] + (F[b + c] - F[a + c]) * f;
      }
    }
    rimGeo.attributes.position.needsUpdate = rimGeo.attributes.normal.needsUpdate = true;
  };
  /* one frame of the cape's cloth in the air (CLOTH). The cloak's points have just been laid out where they belong in the cape;
     here those that are free are carried by the air instead. g: how much the figure flies (0..1); stir: how hard the eddies tug (0..1) */
  const drape = (dt, g, stir, air, sail) => {
    const S = sheet, P = cloakGeo.attributes.position.array, F = cloakGeo.attributes.normal.array, at = S.at, by = S.by, now = S.now;
    cloak.updateWorldMatrix(true, false);
    const M = world.copy(cloak.matrixWorld).elements;
    for (let k = 0; k < COUNT * 3; k += 3) {
      const x = P[k], y = P[k + 1], z = P[k + 2];
      S.to[k] = M[0] * x + M[4] * y + M[8] * z + M[12]; S.to[k + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; S.to[k + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
      // which way the cape faces here, as it belongs (not as the air has left it: a crease must not turn the air's push and so deepen itself)
      const nx = F[k], ny = F[k + 1], nz = F[k + 2];
      S.face[k] = M[0] * nx + M[4] * ny + M[8] * nz; S.face[k + 1] = M[1] * nx + M[5] * ny + M[9] * nz; S.face[k + 2] = M[2] * nx + M[6] * ny + M[10] * nz;
    }
    const top = (ROWS - 1) * 3;   // a point at the neck: by it the cloth knows how far the figure has come since the last frame
    if (!S.live || Math.hypot(S.to[top] - S.from[top], S.to[top + 1] - S.from[top + 1], S.to[top + 2] - S.from[top + 2]) > CLOTH.jump) { at.set(S.to); S.from.set(S.to); by.fill(0); S.live = true; }
    const steps = THREE.MathUtils.clamp(Math.ceil(dt / CLOTH.step - 1e-6), 1, CLOTH.most), h = dt / steps, settle = 1 - Math.exp(-CLOTH.rest * h);
    const windX = air.x * air.force * CLOTH.wind, windZ = air.z * air.force * CLOTH.wind, tug = CLOTH.gust * stir, [w0, w1] = CLOTH.waves, own = (1 - CLOTH.late) / steps;
    const beats = dt * Math.PI * 2 * mix(CLOTH.beat[0], CLOTH.beat[1], fast * sail);
    for (let s = 1; s <= steps; s++) {
      const f = s / steps, beat = S.beat + f * beats;
      for (let v = 0; v < COUNT; v++) {
        const k = v * 3;
        const tx = now[k] = S.from[k] + (S.to[k] - S.from[k]) * f, ty = now[k + 1] = S.from[k + 1] + (S.to[k + 1] - S.from[k + 1]) * f, tz = now[k + 2] = S.from[k + 2] + (S.to[k + 2] - S.from[k + 2]) * f;
        if (S.free[v] <= 0) { at[k] = tx; at[k + 1] = ty; at[k + 2] = tz; continue; }   // held: it is where it belongs
        // most of the way the figure has come in this step the cloth is simply carried along; the rest it has to catch up with.
        // cx, cy, cz: how fast it is carried; `by` is its speed besides that
        const cx = (S.to[k] - S.from[k]) / dt, cy = (S.to[k + 1] - S.from[k + 1]) / dt, cz = (S.to[k + 2] - S.from[k + 2]) / dt;
        S.was[k] = at[k] += (S.to[k] - S.from[k]) * own; S.was[k + 1] = at[k + 1] += (S.to[k + 1] - S.from[k + 1]) * own; S.was[k + 2] = at[k + 2] += (S.to[k + 2] - S.from[k + 2]) * own;
        // the air as the cloth feels it: the wind, less the cloth's own speed through the world
        const nx = S.face[k], ny = S.face[k + 1], nz = S.face[k + 2];
        // (of the figure's own speed it feels only so much: CLOTH.air)
        const flown = Math.hypot(cx, cy, cz), felt = (flown > 1e-6 ? CLOTH.air * Math.tanh(flown / CLOTH.air) / flown : 1) * (1 - CLOTH.late);
        const rx = windX - by[k] - cx * felt, ry = -by[k + 1] - cy * felt, rz = windZ - by[k + 2] - cz * felt, face = rx * nx + ry * ny + rz * nz;
        // along its face: the air's pressure, and the eddies. Along the air's way: its drag. Down: its weight. And back to its place
        const push = (CLOTH.press * Math.abs(face) - CLOTH.skim) * face + tug * (Math.sin(beat * w0[2] + S.wave[v * 2]) * w0[3] + Math.sin(beat * w1[2] + S.wave[v * 2 + 1]) * w1[3]);
        let vx = by[k] + (nx * push + rx * CLOTH.skim + (tx - at[k]) * CLOTH.hold) * h;
        let vy = by[k + 1] + (ny * push + ry * CLOTH.skim + (ty - at[k + 1]) * CLOTH.hold - CLOTH.weight) * h;
        let vz = by[k + 2] + (nz * push + rz * CLOTH.skim + (tz - at[k + 2]) * CLOTH.hold) * h;
        // its swinging dies down: toward the speed of the place it belongs to, so the cloth travels with the figure
        vx += (cx * CLOTH.late - vx) * settle; vy += (cy * CLOTH.late - vy) * settle; vz += (cz * CLOTH.late - vz) * settle;
        at[k] += vx * h; at[k + 1] += vy * h; at[k + 2] += vz * h;
      }
      // no rib grows longer than it was cut: from the collar down, each point is drawn back toward the one above it
      // (a rib of the cape as it belongs may itself be longer than the cut, where cloak and cape meet: then that is its length)
      for (let i = 0; i < COLS; i++) for (let j = ROWS - 2; j >= 0; j--) {
        const v = i * ROWS + j, k = v * 3, a = k + 3;
        if (S.free[v] <= 0) continue;
        const dx = at[k] - at[a], dy = at[k + 1] - at[a + 1], dz = at[k + 2] - at[a + 2], d = Math.hypot(dx, dy, dz);
        const most = Math.max(S.rib[v], Math.hypot(now[k] - now[a], now[k + 1] - now[a + 1], now[k + 2] - now[a + 2]));
        if (d > most) { const c = most / d; at[k] = at[a] + dx * c; at[k + 1] = at[a + 1] + dy * c; at[k + 2] = at[a + 2] + dz * c; }
      }
      // nor any span between two ribs: the freer of the two points gives way more
      for (let i = 0; i < COLS - 1; i++) for (let j = 0; j < ROWS - 1; j++) {
        const v = i * ROWS + j, k = v * 3, b = k + ROWS * 3, fa = S.free[v], fb = S.free[v + ROWS];
        if (fa + fb <= 0) continue;
        const dx = at[b] - at[k], dy = at[b + 1] - at[k + 1], dz = at[b + 2] - at[k + 2], d = Math.hypot(dx, dy, dz);
        const most = Math.max(S.span[v], Math.hypot(now[b] - now[k], now[b + 1] - now[k + 1], now[b + 2] - now[k + 2]));
        if (d <= most) continue;
        const c = (1 - most / d) / (fa + fb), ca = c * fa, cb = c * fb;
        at[k] += dx * ca; at[k + 1] += dy * ca; at[k + 2] += dz * ca; at[b] -= dx * cb; at[b + 1] -= dy * cb; at[b + 2] -= dz * cb;
      }
      // the cloth stays smooth: each point's stray from its place is drawn a little toward that of the points around it
      for (let v = 0; v < COUNT; v++) {
        if (S.free[v] <= 0) continue;
        const k = v * 3;
        let x = 0, y = 0, z = 0, count = 0;
        for (let m = 0; m < 4; m++) {
          const n = S.near[v * 4 + m] * 3;
          if (n >= 0) { x += at[n] - now[n]; y += at[n + 1] - now[n + 1]; z += at[n + 2] - now[n + 2]; count++; }
        }
        at[k] += (x / count - (at[k] - now[k])) * CLOTH.even; at[k + 1] += (y / count - (at[k + 1] - now[k + 1])) * CLOTH.even; at[k + 2] += (z / count - (at[k + 2] - now[k + 2])) * CLOTH.even;
      }
      // and no point strays further from its place than it is free to; over the back and the legs it sinks only a little way toward the body
      for (let i = 0, v = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++, v++) {
        const k = v * 3, reach = CLOTH.free * S.free[v] * g;
        if (S.free[v] <= 0) continue;
        let dx = at[k] - now[k], dy = at[k + 1] - now[k + 1], dz = at[k + 2] - now[k + 2];
        const nx = S.face[k], ny = S.face[k + 1], nz = S.face[k + 2];
        const sunk = -(dx * nx + dy * ny + dz * nz) - reach * mix(CLOTH.under[0], 1, ease(Math.abs(sideAt(i)) / CLOTH.under[1]));
        if (sunk > 0) { dx += nx * sunk; dy += ny * sunk; dz += nz * sunk; }
        const d = Math.hypot(dx, dy, dz), c = d > reach ? reach / d : 1;
        at[k] = now[k] + dx * c; at[k + 1] = Math.max(CLOTH.floor, now[k + 1] + dy * c); at[k + 2] = now[k + 2] + dz * c;
        by[k] = (at[k] - S.was[k]) / h; by[k + 1] = (at[k + 1] - S.was[k + 1]) / h; by[k + 2] = (at[k + 2] - S.was[k + 2]) / h;
      }
    }
    S.beat += beats;
    S.from.set(S.to);
    // and back onto the figure
    const B = world.invert().elements;
    for (let k = 0; k < COUNT * 3; k += 3) {
      const x = at[k], y = at[k + 1], z = at[k + 2];
      P[k] = B[0] * x + B[4] * y + B[8] * z + B[12]; P[k + 1] = B[1] * x + B[5] * y + B[9] * z + B[13]; P[k + 2] = B[2] * x + B[6] * y + B[10] * z + B[14];
    }
  };
  /* one frame of the cloak as a cape. g: how much the figure flies (0..1); sail: how far the cape is spread (0 = mantle .. 1 = sail);
     stir: how hard the eddies tug (0..1). The cloak's points have just been laid out as the closed cloak; here each is taken
     toward its place in the cape */
  const spreadCape = (dt, g, sail, stir, air) => {
    setShape(sail);
    const P = cloakGeo.attributes.position.array;
    for (let i = 0, v = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++, v++) {
      const k = collar[j] * g;
      if (k <= 0) continue;
      capeAt(sideAt(i), rowAt[j], v1);
      P[v * 3] += (v1.x - P[v * 3]) * k; P[v * 3 + 1] += (v1.y - P[v * 3 + 1]) * k; P[v * 3 + 2] += (v1.z - P[v * 3 + 2]) * k;
    }
    // which way the cape faces, as it belongs. The pen lights and shades it by this, its calm shape, and not by every ripple
    // the air puts into it: so light and shade lie on the cloth as two quiet tones, and only its edges show how it moves
    cloakGeo.computeVertexNormals();
    // the air carries the cloth (with reduced motion it simply is where it belongs)
    if (!reduceMotion && dt > 0) {
      drape(dt, g, stir, air, sail);
    }
    lineCape();
    lightRim(g);
    // the arms: each from its shoulder to its hand, which holds the cloak's front edge from just under the cloth. So it is
    // the hands that open the cloak: they part at the chest, where the closed cloak's two edges meet, and draw them out to the sides
    const F = cloakGeo.attributes.normal.array;
    for (const w of wings) {
      const a = ((w.side > 0 ? 0 : COLS - 1) * ROWS + HELD.row) * 3, b = a + 3;
      v2.set(F[a], F[a + 1], F[a + 2]).lerp(v3.set(F[b], F[b + 1], F[b + 2]), HELD.share).normalize();
      v1.set(P[a], P[a + 1], P[a + 2]).lerp(v3.set(P[b], P[b + 1], P[b + 2]), HELD.share).addScaledVector(v2, -ARM.hand * mix(CAPE.tuck[0], 1, ease(g / CAPE.tuck[1])));
      v3.set(CAPE.shoulder[0] * w.side, CAPE.shoulder[1], CAPE.shoulder[2]);
      const long = v1.sub(v3).length();
      w.pivot.position.copy(v3);
      w.pivot.quaternion.setFromUnitVectors(DOWN, v1.normalize());
      w.sleeve.scale.y = Math.max(0.05, long / CAPE.arm);
      w.sleeve.position.y = -long / 2;
      w.hand.position.y = -long;
    }
  };
  /* how high a point p on the figure is above the cape as it belongs (the funnel of capeAt, carried on beyond the cloth's
     edges); less than 0: under it. into: which way is up from the cape there */
  const over = (p, into) => {
    const s = shape, y = p.y - CAPE.neck[1], z = p.z - CAPE.neck[2], along = y * s.ay + z * s.az, back = y * s.by + z * s.bz, round = Math.hypot(back, p.x);
    const ex = round > 1e-6 ? p.x / round : 0, eb = round > 1e-6 ? back / round : 1;
    into.set(s.cos * ex, s.cos * eb * s.by - s.sin * s.ay, s.cos * eb * s.bz - s.sin * s.az);
    return s.cos * round - s.sin * along;
  };
  /* the scarf's tail in flight (STREAM). clear() keeps point i of it out of the cape, the bedroll, the body and the hood, and
     notes whether it lies on one of them. ox, oy, oz: how far the figure still has to go in this frame */
  const clear = (i, ox, oy, oz) => {
    const T = tail, at = T.at, j = i * 3, P = cloakGeo.attributes.position.array, F = cloakGeo.attributes.normal.array, off = SCARF.off;
    v2.set(at[j] + ox, at[j + 1] + oy, at[j + 2] + oz).applyMatrix4(home);   // where it is on the figure
    let touch = 0, near = 0, least = Infinity;
    // the cape as it belongs: a funnel that hangs from the neck (capeAt). The tail stays on its outer side, and also where the
    // real cloth ends, so that it can never be caught under a wing or in front of the body. At the sides of the neck the cloth
    // is still the cloak's collar and lies lower than that funnel, and so does the knot: there the tail may lie as low as the
    // knot (and the bedroll lies on the cape right behind the knot: the tail is led over it as over a low hill, or the air
    // would press it flat against the roll and crumple it there)
    const high = over(v2, v3), side = v2.x - THREE.MathUtils.clamp(v2.x, -BEDROLL.long / 2, BEDROLL.long / 2), y = v2.y - bed.position.y, z = v2.z - bed.position.z;
    const out = side * v3.x + y * v3.y + z * v3.z, beside = Math.abs(side - v3.x * out), along = Math.hypot(y - v3.y * out, z - v3.z * out);   // how far it is from the roll, along the cape: beyond its end, and before or behind it
    const fromNeck = Math.hypot(v2.x, v2.y - CAPE.neck[1], v2.z - CAPE.neck[2]) - T.reach;
    const back = (v2.y - CAPE.neck[1]) * shape.by + (v2.z - CAPE.neck[2]) * shape.bz, aside = v2.x * v2.x / (v2.x * v2.x + back * back + 1e-9);   // 1: straight to the side of the neck; 0: behind it, where the cape hangs from
    const low = mix(Math.min(T.high * aside, off), off, THREE.MathUtils.clamp(fromNeck / STREAM.climb, 0, 1));
    const need = mix(low, Math.max(low, T.roll + BEDROLL.thick + off), ease(1 - along / STREAM.hill[0]) * ease(1 - beside / STREAM.hill[1]));
    if (high < need + off) {
      if (high < need) v2.addScaledVector(v3, need - high);
      touch = 1;
      T.face[i].copy(v3);
    }
    // the cape as the air has left it: the nearest of the points that the air carries, and which way the cloth faces there
    for (let c = 0, v = 0; v < COUNT; c += 3, v++) {
      if (sheet.free[v] <= 0) continue;
      const d = (P[c] - v2.x) ** 2 + (P[c + 1] - v2.y) ** 2 + (P[c + 2] - v2.z) ** 2;
      if (d < least) { least = d; near = c; }
    }
    v3.set(F[near], F[near + 1], F[near + 2]);
    const above = (v2.x - P[near]) * v3.x + (v2.y - P[near + 1]) * v3.y + (v2.z - P[near + 2]) * v3.z;
    if (above < off * 2 && above > -STREAM.deep && least - above * above < STREAM.edge * STREAM.edge) {
      if (above < off) v2.addScaledVector(v3, off - above);
      touch = 1;
      T.face[i].copy(v3);
    }
    // the bedroll, the body and the hood: each a round thing it is pushed out of
    const keepOff = (thick) => {
      const gap = v2.distanceTo(v3), least = thick + off;
      if (gap >= least) return;
      v2.sub(v3).multiplyScalar(least / Math.max(gap, 1e-4)).add(v3);
      touch = 1;
      T.face[i].copy(v2).sub(v3).normalize();
    };
    v3.set(THREE.MathUtils.clamp(v2.x, -BEDROLL.long / 2, BEDROLL.long / 2), bed.position.y, bed.position.z);
    keepOff(BEDROLL.thick);
    v3.set(0, THREE.MathUtils.clamp(v2.y, STREAM.body[0], STREAM.body[1]), 0);
    keepOff(STREAM.body[2]);
    v3.set(...HOOD.at).applyEuler(headPivot.rotation).add(headPivot.position);
    keepOff(HOOD.size);
    T.touch[i] = touch;
    v2.applyMatrix4(world);
    at[j] = v2.x - ox; at[j + 1] = Math.max(CLOTH.floor, v2.y - oy); at[j + 2] = v2.z - oz;
  };
  /* one frame of the tail in the air. `spine` holds the walking ribbon's middle line, on the figure; here the ribbon is carried
     by the air instead, in the world, and `spine` is taken toward that by k (0..1). stir: how hard the eddies tug (0..1) */
  const stream = (dt, k, stir, air) => {
    const T = tail, at = T.at, by = T.by, L = SCARF.long / N;
    model.updateWorldMatrix(true, false);
    world.copy(model.matrixWorld);
    home.copy(world).invert();
    const M = world.elements;
    v1.copy(knot.position).applyMatrix4(world);   // where the knot is now, in the world
    if (!T.live || v1.distanceTo(T.knot) > CLOTH.jump) {
      // new in the air: it starts as the walking ribbon lies
      for (let i = 0; i <= N; i++) { v2.copy(spine[i]).applyMatrix4(world); at[i * 3] = v2.x; at[i * 3 + 1] = v2.y; at[i * 3 + 2] = v2.z; T.lying[i] = lying[i]; }
      by.fill(0);
      T.knot.copy(v1);
      T.live = true;
    }
    const goX = v1.x - T.knot.x, goY = v1.y - T.knot.y, goZ = v1.z - T.knot.z;   // how far the knot has come in this frame
    T.high = over(knot.position, v2);
    T.roll = over(bed.position, v2);
    T.reach = Math.hypot(knot.position.x, knot.position.y - CAPE.neck[1], knot.position.z - CAPE.neck[2]);
    const windX = air.x * air.force * CLOTH.wind, windZ = air.z * air.force * CLOTH.wind, under = ease(spread);   // under: how much it is under way (0: it stays in one place)
    // a knot's tail sticks out from the knot before it hangs or streams: its first piece keeps to a line that leaves the knot
    // back and a little outward (v4, in the world), which takes the tail past the end of the bedroll that lies right behind
    // the knot, and not flat against its middle
    v4.set(knotOut[0] * STREAM.out, 0, knotOut[1] * STREAM.out - 1).transformDirection(world);
    if (reduceMotion && dt > 0) {
      // still: it is laid where it would come to rest in the air the figure flies through just now. It leaves the knot along
      // that line and turns, piece by piece, into the way the air and its own weight draw it (v5)
      const rx = windX - goX / dt, ry = -goY / dt, rz = windZ - goZ / dt, carry = STREAM.drag * Math.hypot(rx, ry, rz) + STREAM.slip;
      v5.set(rx * carry, ry * carry - STREAM.weight, rz * carry).normalize();
      at[0] = v1.x; at[1] = v1.y; at[2] = v1.z;
      for (let i = 1, j = 3; i <= N; i++, j += 3) {
        at[j] = at[j - 3] + v4.x * L; at[j + 1] = at[j - 2] + v4.y * L; at[j + 2] = at[j - 1] + v4.z * L;
        clear(i, 0, 0, 0);
        const dx = at[j] - at[j - 3], dy = at[j + 1] - at[j - 2], dz = at[j + 2] - at[j - 1], c = L / (Math.hypot(dx, dy, dz) || 1);
        at[j] = at[j - 3] + dx * c; at[j + 1] = at[j - 2] + dy * c; at[j + 2] = at[j - 1] + dz * c;
        T.lying[i] = T.touch[i];
        v4.lerp(v5, mix(STREAM.still[0], STREAM.still[1], under)).normalize();
      }
    } else if (dt > 0) {
      const steps = THREE.MathUtils.clamp(Math.ceil(dt / CLOTH.step - 1e-6), 1, CLOTH.most), h = dt / steps;
      const leftX = M[0], leftZ = M[2];   // the figure's own left, in the world
      const knotX = goX / dt, knotY = goY / dt, knotZ = goZ / dt;   // how fast the knot is carried
      const lineX = v4.x * L, lineY = v4.y * L, lineZ = v4.z * L;   // one piece's length along the line on which the tail leaves the knot
      const firm = 1 - Math.exp(-h * STREAM.firm * mix(STREAM.loose, 1, under));
      T.beat += dt * Math.PI * 2 * mix(STREAM.beat[0], STREAM.beat[1], fast);
      for (let s = 1; s <= steps; s++) {
        const f = 1 - s / steps, ox = goX * f, oy = goY * f, oz = goZ * f;   // how far the figure still has to go in this frame
        at[0] = v1.x - ox; at[1] = v1.y - oy; at[2] = v1.z - oz;
        for (let i = 1, j = 3; i <= N; i++, j += 3) {
          T.was[j] = at[j]; T.was[j + 1] = at[j + 1]; T.was[j + 2] = at[j + 2];
          // which way the ribbon runs here (tx, ty, tz); across it and level with the ground (sx, sz); and square to both (ux, uy, uz)
          let tx = at[j] - at[j - 3], ty = at[j + 1] - at[j - 2], tz = at[j + 2] - at[j - 1];
          const long = Math.hypot(tx, ty, tz) || 1;
          tx /= long; ty /= long; tz /= long;
          const level = Math.hypot(tx, tz);
          let sx = -tz + leftX * (1 - level), sz = tx + leftZ * (1 - level);   // hanging straight down it has no side of its own: then the figure's
          const wide = Math.hypot(sx, sz) || 1;
          sx /= wide; sz /= wide;
          const ux = -sz * ty, uy = sz * tx - sx * tz, uz = sx * ty;
          // the air as this piece feels it: the wind, less its own speed. Air that meets it side on carries it along; air along it only slips by
          // (and never faster than CLOTH.air, or the flight's great speeds would hold it stiff as a rod)
          const ax = windX - by[j], ay = -by[j + 1], az = windZ - by[j + 2], raw = Math.hypot(ax, ay, az), blows = CLOTH.air * Math.tanh(raw / CLOTH.air), felt = raw > 1e-6 ? blows / raw : 1;
          const rx = ax * felt, ry = ay * felt, rz = az * felt, along = rx * tx + ry * ty + rz * tz;
          const nx = rx - along * tx, ny = ry - along * ty, nz = rz - along * tz, carry = blows * STREAM.drag;
          // the eddies: one wave swings it from side to side, a slower one lifts and drops it; both run down it from the knot.
          // They are as strong as what holds the piece in its line, its weight and the air's push, so they turn it by the same angle at any speed
          const tug = mix(STREAM.sway[0], STREAM.sway[1], i / N) * stir * (STREAM.weight + carry * blows);
          const side = tug * Math.sin(T.beat - i * STREAM.wave), up = tug * STREAM.rise * Math.sin(T.beat * STREAM.other[0] - i * STREAM.wave * STREAM.other[1] + STREAM.other[2]);
          const held = 1 / (1 + h * STREAM.calm * blows);
          const vx = knotX + (by[j] + (nx * carry + rx * STREAM.slip + sx * side + ux * up) * h - knotX) * held;
          const vy = knotY + (by[j + 1] + (ny * carry + ry * STREAM.slip + uy * up - STREAM.weight) * h - knotY) * held;
          const vz = knotZ + (by[j + 2] + (nz * carry + rz * STREAM.slip + sz * side + uz * up) * h - knotZ) * held;
          at[j] += vx * h; at[j + 1] += vy * h; at[j + 2] += vz * h;
        }
        // it is kept out of what it would sink into; it does not fold sharply: every piece is drawn into line with the one
        // before it (the first: with the line on which the tail leaves the knot); and no piece grows longer than it is
        for (let i = 1, j = 3; i <= N; i++, j += 3) {
          clear(i, ox, oy, oz);
          const k = i > 1 ? 1 - Math.exp(-h * (STREAM.limp + mix(STREAM.stiff[0], STREAM.stiff[1], (i - 1) / (N - 1)) * under)) : firm, px = i > 1 ? at[j - 3] - at[j - 6] : lineX, py = i > 1 ? at[j - 2] - at[j - 5] : lineY, pz = i > 1 ? at[j - 1] - at[j - 4] : lineZ;
          at[j] += (at[j - 3] + px - at[j]) * k; at[j + 1] += (at[j - 2] + py - at[j + 1]) * k; at[j + 2] += (at[j - 1] + pz - at[j + 2]) * k;
          const dx = at[j] - at[j - 3], dy = at[j + 1] - at[j - 2], dz = at[j + 2] - at[j - 1], c = L / (Math.hypot(dx, dy, dz) || 1);
          at[j] = at[j - 3] + dx * c; at[j + 1] = at[j - 2] + dy * c; at[j + 2] = at[j - 1] + dz * c;
          by[j] = (at[j] - T.was[j]) / h; by[j + 1] = (at[j + 1] - T.was[j + 1]) / h; by[j + 2] = (at[j + 2] - T.was[j + 2]) / h;
        }
      }
      const settle = 1 - Math.exp(-dt * SCARF.follow);
      for (let i = 1; i <= N; i++) T.lying[i] += (T.touch[i] - T.lying[i]) * settle;
    }
    T.knot.copy(v1);
    // and onto the figure
    for (let i = 1; i <= N; i++) {
      spine[i].lerp(v2.set(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]).applyMatrix4(home), k);
      spine[i].sub(spine[i - 1]).setLength(L).add(spine[i - 1]);
    }
  };
  /* moving: are we walking; dx, dz: this frame's movement direction; moved: distance covered; t: seconds;
     air: the wind just now ({ x, z, force }, see kit.js): it carries the cloak and the scarf's tail */
  const update = (dt, t, moving, dx, dz, moved, air = STILL_AIR) => {
    const g = flight * (1 - Math.max(kneel, reach));   // kneeling or reaching for something, it stands on the ground like anyone
    const was = heading;
    if (moving && Math.hypot(dx, dz) > 1e-4) heading = turnToward(heading, Math.atan2(dx, dz), 1 - Math.exp(-dt * (STRIDE.turn + (FLIGHT.turn - STRIDE.turn) * g)));
    const stepping = moving && dt > 0 ? ease(Math.abs(moved) / dt / STRIDE.full) : 0;
    speed += (stepping - speed) * (1 - Math.exp(-dt * STRIDE.settle));
    stride += moved * Math.PI / STEP * (1 - g);   // in the air it takes no steps
    idle = moving ? 0 : idle + dt;
    const calm = reduceMotion ? 0 : 1;
    // the wind as the figure feels it: from its own left or right (wx) and from behind or ahead (wz), whichever way it faces
    const wx = (air.x * Math.cos(heading) - air.z * Math.sin(heading)) * air.force, wz = (air.x * Math.sin(heading) + air.z * Math.cos(heading)) * air.force;
    // in flight: how fast it goes, how quickly that grows and how quickly it turns (each followed softly, so one uneven frame does not show)
    if (dt > 0) {
      const now = moved / dt, soft = 1 - Math.exp(-dt * FLIGHT.notes[0]);
      gain += ((now - pace) / dt - gain) * soft;
      veer += ((turnToward(was, heading, 1) - was) / dt - veer) * soft;
      pace = now;
      fast += (swift - fast) * (1 - Math.exp(-dt * FLIGHT.notes[1]));
      rushed += (rush - rushed) * (1 - Math.exp(-dt * FLIGHT.rush.notes));
    }
    // under way it spreads the cloak to a sail and tips forward: further the faster it goes, further still while it picks up
    // speed, and it rears up as it brakes. In a curve it lies over to the inside
    // (setting off to the side, or back the way it came, it turns first and spreads the cloak once it faces its way)
    const facing = moving && moved > 1e-5 ? Math.cos(turnToward(heading, Math.atan2(dx, dz), 1) - heading) : 1;
    const under = moving ? ease((pace - FLIGHT.under[0]) / (FLIGHT.under[1] - FLIGHT.under[0])) * ease((facing - FLIGHT.faces[0]) / (FLIGHT.faces[1] - FLIGHT.faces[0])) : 0;
    spread += (under - spread) * (1 - Math.exp(-dt * FLIGHT.spread[under > spread ? 0 : 1]));
    const sail = ease(spread);
    const heave = FLIGHT.heaveMost * Math.tanh(gain * FLIGHT.heave / FLIGHT.heaveMost) * calm;
    pitch += ((reduceMotion ? FLIGHT.still : mix(FLIGHT.lean[0], FLIGHT.lean[1], fast) + FLIGHT.rush.lean * rushed + heave) * sail - pitch) * (1 - Math.exp(-dt * FLIGHT.tips));
    bank += (FLIGHT.bankMost * Math.tanh(-veer * pace * FLIGHT.bank / FLIGHT.bankMost) * sail * calm - bank) * (1 - Math.exp(-dt * FLIGHT.banks));
    // its legs in flight (TRAIL): each is pulled to where it belongs like a weight on a spring, so it follows the body late and swings out
    const fling = TRAIL.dragMost * Math.tanh(gain * TRAIL.drag / TRAIL.dragMost) * sail * calm;
    trail.forEach((leg, i) => {
      const to = pitch + mix(TRAIL.hang[i], TRAIL.back[i] + TRAIL.more * fast + FLIGHT.rush.legs * rushed, sail) + fling;
      if (reduceMotion || !settled) { leg.at = to; leg.by = 0; return; }
      const steps = Math.max(1, Math.ceil(dt / CLOTH.step)), h = dt / steps;
      for (let j = 0; j < steps; j++) {
        leg.by += ((to - leg.at) * TRAIL.spring - leg.by * TRAIL.damp[i]) * h;
        leg.at += leg.by * h;
      }
    });
    const back = (i) => (trail[i].at - pitch) * g, bent = (i) => mix(TRAIL.knee[i][0], TRAIL.knee[i][1], sail) * g;
    // The leg in contact with the ground travels backwards at walking
    // speed. Round off that stroke at each end. The other tip follows a
    // low arc, with zero vertical speed both lifting and touching down.
    const phase = Math.sin(stride), acrossStep = Math.cos(stride);
    const weight = speed * (1 - g) * (1 - kneel);
    const span = STEP / Math.PI * Math.asin(phase * STRIDE.roll) / STRIDE.roll * weight;
    const height = LEG - mix(STRIDE.give, dropAtStep, phase * phase) * weight * weight;
    const bob = height - LEG * Math.cos(STRIDE.lean * weight);
    const stoop = (STRIDE.lean + CLIMB.lean * climbing) * weight + KNEEL.lean * kneel;
    const rock = STRIDE.sway * acrossStep * weight * weight * calm;
    for (let i = 0; i < legs.length; i++) {
      const side = i ? 1 : -1;
      const through = Math.max(0, side * acrossStep);
      // Solve the two ink strokes from the hip to the tip. A little
      // flex in the supporting knee carries the head through each step.
      const rise = through * through * weight * (STRIDE.clear + CLIMB.thigh * climbing);
      const down = height - rise + side * STRIDE.hip * Math.sin(rock);
      const forward = span * side;
      const cosine = (down * down + forward * forward - THIGH * THIGH - SHIN * SHIN) / (2 * THIGH * SHIN);
      const joint = Math.acos(THREE.MathUtils.clamp(cosine, -1, 1));
      const fold = Math.atan2(SHIN * Math.sin(joint), THIGH + SHIN * Math.cos(joint));
      const highStep = climbing * through * through * weight;
      legs[i].rotation.x = -Math.atan2(forward, down) - fold - STRIDE.lean * weight - CLIMB.knee * highStep * 0.5
        + back(i) + KNEEL.legs[i] * kneel;
      knees[i].rotation.x = joint + CLIMB.knee * highStep + bent(i);
    }
    const breath = Math.sin(t * 1.7) * 0.012 * (1 - speed) * calm * (1 - g);
    // flying it floats: lifted off the ground, rising and sinking slowly; lower once it is under way
    // (in water it floats higher over the sea's bed, and rises and sinks further and more slowly)
    const buoyed = (FLIGHT.water.rise + Math.sin(t * FLIGHT.water.pace) * FLIGHT.water.float * calm) * water;
    model.position.set(0, bob - KNEEL.drop * kneel + (FLIGHT.hover + buoyed + Math.sin(t * FLIGHT.pace) * FLIGHT.float * calm - (FLIGHT.low + FLIGHT.rush.low * rushed * calm) * sail) * g, 0);
    model.rotation.set(stoop + pitch * g, heading, rock);
    if (g > 0) {
      // in flight it lies into a curve about the way it flies (not about its own leaning body), and it tips about its chest,
      // not about its feet: the chest stays where the figure is, the head goes forward and the legs back
      model.rotation.y = 0;
      model.quaternion.premultiply(q1.setFromAxisAngle(AHEAD, bank * g)).premultiply(q1.setFromAxisAngle(UP, heading));
      v1.set(0, FLIGHT.chest, 0).applyQuaternion(model.quaternion);
      model.position.x -= v1.x * g; model.position.y -= (v1.y - FLIGHT.chest) * g; model.position.z -= v1.z * g;
    }
    cloak.scale.set(1 + breath, 1 + breath * 1.5, 1 + breath);
    // the cloak (CLOAK): wind and walking carry the hem; each stretch of cloth follows the one above it a little later
    const delta = settled && calm ? turnToward(clothFacing, heading, 1) - clothFacing : 0;
    clothFacing = heading;
    const sweep = -calm * Math.tanh(veer * 0.27) * CLOAK.curl * speed;
    const aimX = wx * CLOAK.blown + sweep, aimZ = wz * CLOAK.blown - CLOAK.trail * speed;
    sway.forEach((w, j) => {
      const f = j / (sway.length - 1);
      if (!settled || !calm) { w.x = aimX; w.z = aimZ; return; }
      carry(w, delta * f);
      hang(w, aimX, aimZ, CLOAK.follow / (1 + f * f), dt);
    });
    const deep = calm * (CLOAK.folds[0] + CLOAK.folds[1] * air.force + CLOAK.folds[2] * speed), step = calm * Math.sin(stride) * CLOAK.step * speed;
    /* where a point of the cloth is carried to. r, y: where it hangs in still air (how far from the middle, how high);
       a: on which side of the figure (radians, 0 = in front). Answers [x, z] */
    const cloth = (r, y, a) => {
      const down = Math.min(1, Math.max(0, (TOP - y) / (TOP - HEM))), k = down * down;
      const f = down * (CLOAK.lags - 1), j = Math.min(CLOAK.lags - 2, Math.floor(f)), u = f - j;
      const sx = sway[j].x + (sway[j + 1].x - sway[j].x) * u, sz = sway[j].z + (sway[j + 1].z - sway[j].z) * u, far = Math.hypot(sx, sz);
      const nx = Math.sin(a), nz = Math.cos(a), lee = far > 1e-5 ? (sx * nx + sz * nz) / far : 0;   // 1: the side the cloth is carried toward; -1: the side pressed against the body
      const share = CLOAK.pressed + (1 - CLOAK.pressed) * (lee * 0.5 + 0.5);
      const pleat = Math.cos(CLOAK.pleats * a + down * (sweep * 6 + 0.46 * weight * phase * calm));
      const crease = CLOAK.depth * down * (0.32 - pleat * pleat * (0.5 + 0.5 * pleat));
      const fold = crease + deep * (Math.sin(a * 3 + down * 4 - t * CLOAK.pace) * 0.6 + Math.sin(a * 2 - down * 3 - t * CLOAK.pace * 0.63 + 1.7) * 0.4) + far * CLOAK.billow * Math.max(0, lee);
      // The forward fold travels from the knee down to the hem, a
      // fraction of a beat behind the leg. The shoulders stay pinned.
      const ankle = calm * Math.sin(stride - 0.82 * down) * weight;
      const knee = nz > 0 ? nz * Math.max(0, -nx * ankle) * 0.098 : 0;
      const sideways = step * Math.cos(down) - Math.cos(stride) * down * CLOAK.step * weight * calm;
      return [nx * r + k * (sx * share + sideways + nx * fold), nz * r + k * (sz * share + nz * fold + knee)];
    };
    const pos = cloakGeo.attributes.position.array, level = Math.sin(stoop) * LEVEL;
    for (let i = 0; i < pos.length; i += 3) {
      const r = Math.hypot(rest[i], rest[i + 2]);
      const [x, z] = cloth(r, rest[i + 1], Math.atan2(rest[i], rest[i + 2]));
      // the cloth hangs from the shoulders, so the hem stays level when the figure leans
      const down = (TOP - rest[i + 1]) / (TOP - HEM);
      const lift = Math.max(0, Math.hypot(x, z) - r) * CLOAK.lift * calm;
      pos[i] = x; pos[i + 1] = rest[i + 1] + down * down * (z * level + lift); pos[i + 2] = z;
    }
    cloakGeo.attributes.position.needsUpdate = true;
    // in flight the cloak is a cape (CAPE); the body and the arms under it show, and the pen outlines it as a sheet of cloth
    const stir = mix(mix(CLOTH.calm, CLOTH.stirs[0], air.force), mix(CLOTH.stirs[1], 1, fast), sail);   // how hard the eddies in the air tug at cape and scarf (0..1)
    if (g > 0) spreadCape(dt, g, sail, stir, air);
    else {
      sheet.live = false;
      // Light follows the large folds. Use both neighbours on the
      // closed seam so it never looks like a slit down the front.
      const normal = cloakGeo.attributes.normal;
      for (let col = 0; col < COLS; col++) for (let row = 0; row < ROWS; row++) {
        const i = col * ROWS + row, ring = COLS - 1;
        const left = ((col + ring - 1) % ring) * ROWS + row, right = ((col + 1) % ring) * ROWS + row;
        v1.fromArray(pos, right * 3).sub(v2.fromArray(pos, left * 3));
        v2.fromArray(pos, (row < ROWS - 1 ? i + 1 : i) * 3).sub(v3.fromArray(pos, (row ? i - 1 : i) * 3));
        v1.cross(v2).normalize();
        v2.fromArray(round, i * 3).lerp(v1, CLOAK.bend).normalize();
        normal.setXYZ(i, v2.x, v2.y, v2.z);
      }
      normal.needsUpdate = true;
    }
    open = g > 0;
    closedLine.visible = !open;
    openLine.visible = rim.visible = torso.visible = open;
    for (const w of wings) w.pivot.visible = open;
    // the head: nods with each step; when you stand a while it looks around
    const look = kneel > 0 ? 0 : idle > 2.5 ? Math.sin((idle - 2.5) * 0.7) * 0.7 * Math.min(1, (idle - 2.5) / 1.5) * calm : 0;
    const lead = calm * Math.tanh(veer * 0.17) * (0.13 + 0.1 * g) * (1 - kneel);
    headPivot.rotation.y += (look + lead - headPivot.rotation.y) * (1 - Math.exp(-dt * 4));
    headPivot.rotation.x = (0.048 + Math.sin(stride * 2 - 0.46) * 0.017 * calm) * weight + KNEEL.nod * kneel * (1 - lift) - FLIGHT.head * pitch * g;   // flying, it lifts its head to look ahead
    headPivot.position.y = 1.6 + breath * 2 - (bob + STRIDE.give * weight * weight) * STRIDE.lift;
    // the scarf's tail (SCARF): every piece is pulled down by its weight and tugged by wind and walking, each a little later
    // than the one before it, and a slow wave runs along it. Then it is laid on top of whatever it would sink into
    bed.position.y = BEDROLL.at[1] - bob * 0.15;   // the roll is a moment late in following the body down and up
    const gust = Math.sqrt(air.force) * SCARF.lift;   // a light wind hardly lifts it; a gust takes it up
    const tugX = wx * gust + sweep * 3, tugZ = wz * gust - SCARF.trail * speed;
    const wide = calm * (SCARF.wave[0] + SCARF.wave[1] * air.force + SCARF.wave[2] * speed), L = SCARF.long / N;
    spine[0].copy(knot.position);
    for (let i = 0; i < N; i++) {
      const to = i ? pull[i - 1] : pull[0], k = settled && calm ? 1 - Math.exp(-dt * SCARF.follow) : 1, p = pull[i];
      carry(p, delta * (i + 1) / N);
      if (i) { p.x += (to.x - p.x) * k; p.z += (to.z - p.z) * k; } else { p.x += (tugX - p.x) * k; p.z += (tugZ - p.z) * k; }
      const along = (i + 1) / N, w1 = Math.sin(t * SCARF.pace - i * 0.75) * wide * along, w2 = Math.sin(t * SCARF.pace * 0.77 - i * 0.6 + 1.3) * wide * along * 0.6;
      // the wave swings across the ribbon (w1) and a little away from the body (w2); where the ribbon streams out, it also runs up and down it
      v1.set(p.x - knotOut[1] * w1 + knotOut[0] * w2, -1 + SCARF.rise * speed + w1 * Math.min(1.5, Math.hypot(p.x, p.z)) * SCARF.ripple, p.z + knotOut[0] * w1 + knotOut[1] * w2).normalize();
      const q = spine[i + 1].copy(spine[i]).addScaledVector(v1, L);
      let touch = 0;   // does this piece lie on the cloak or the bedroll?
      // keep it outside the cloak, wherever the cloak has swung to just now…
      if (q.y > HEM) {
        const a = Math.atan2(q.x, q.z), y = Math.min(q.y, TOP - 0.02);
        const [cx, cz] = cloth(radius(y), y, a), nx = Math.sin(a), nz = Math.cos(a), short = cx * nx + cz * nz + SCARF.off - (q.x * nx + q.z * nz);
        if (short > 0) { q.x += nx * short; q.z += nz * short; }
        touch = short > -SCARF.off ? 1 : 0;
      }
      // …and outside the bedroll
      v2.set(THREE.MathUtils.clamp(q.x, -BEDROLL.long / 2, BEDROLL.long / 2), bed.position.y, bed.position.z);
      const gap = q.distanceTo(v2), least = BEDROLL.thick + SCARF.off;
      if (gap < least) { q.sub(v2).multiplyScalar(least / Math.max(gap, 1e-4)).add(v2); touch = 1; }
      lying[i + 1] += (touch - lying[i + 1]) * (settled && calm ? 1 - Math.exp(-dt * SCARF.follow) : 1);
      // pushing it out must not stretch it
      q.sub(spine[i]).setLength(L).add(spine[i]);
    }
    // in flight the ribbon is carried by the air instead (STREAM)
    const airy = ease(g);
    if (g > 0) { stream(dt, airy, stir, air); v6.set(0, 1, 0).transformDirection(home); } else tail.live = false;   // v6: which way is up, as the figure lies in the air
    // the strip itself: at every point of the middle line, one corner to each side
    const rp = ribbonGeo.attributes.position, ep = edgeGeo.attributes.position, E = SCARF.edge;
    for (let i = 0; i <= N; i++) {
      const p = spine[i], half = THREE.MathUtils.lerp(SCARF.wide[0], SCARF.wide[1], i / N) / 2;
      v1.subVectors(spine[Math.min(N, i + 1)], spine[Math.max(0, i - 1)]).normalize();   // the way the ribbon runs here
      const a = Math.atan2(p.x, p.z);
      // across the ribbon. Where it lies on the cloak it lies flat on it (v2: straight away from the cloth there)…
      const y = THREE.MathUtils.clamp(p.y, HEM + 0.05, TOP - 0.1), slope = (radius(y - 0.05) - radius(y + 0.05)) / 0.1;
      v2.set(Math.sin(a), slope, Math.cos(a)).cross(v1);
      // …and where it is free it hangs like a banner: on edge where it streams out level
      const level = 1 - Math.abs(v1.y);
      v3.set(Math.cos(a) * (1 - level), level, -Math.sin(a) * (1 - level));
      if (v3.dot(v2) < 0) v3.negate();
      v3.lerp(v2, lying[i]).addScaledVector(v1, -v3.dot(v1));
      if (airy > 0) {
        // in the air: where it lies on the cape it lies flat on it; where it is free it is a banner, on edge where it streams
        // out level; and the eddies turn it a little about its own length
        const flat = 1 - Math.abs(v1.dot(v6)), on = tail.lying[i];
        v4.set(Math.cos(a) * (1 - flat) + v6.x * flat, v6.y * flat, -Math.sin(a) * (1 - flat) + v6.z * flat);
        v5.copy(tail.face[i]).cross(v1);
        if (v4.dot(v5) < 0) v4.negate();
        v4.lerp(v5, on).addScaledVector(v1, -v4.dot(v1)).normalize();
        const turned = STREAM.twist * stir * calm * (1 - on) * Math.sin(tail.beat * STREAM.turns[0] - i * STREAM.turns[1]);
        v5.crossVectors(v1, v4);
        v4.multiplyScalar(Math.cos(turned)).addScaledVector(v5, Math.sin(turned));
        if (v3.dot(v4) < 0) v4.negate();
        v3.lerp(v4, airy);
      }
      if (v3.lengthSq() < 1e-6) v3.copy(across);
      v3.normalize();
      if (i && v3.dot(across) < 0) v3.negate();   // never twisted half round from one piece to the next
      across.copy(v3);
      rp.setXYZ(i * 2, p.x - v3.x * half, p.y - v3.y * half, p.z - v3.z * half);
      rp.setXYZ(i * 2 + 1, p.x + v3.x * half, p.y + v3.y * half, p.z + v3.z * half);
      [-half - E, -half, half, half + E].forEach((d, j) => ep.setXYZ(i * 4 + j, p.x + v3.x * d, p.y + v3.y * d, p.z + v3.z * d));
      if (i === N) [-half - E, -half, half, half + E].forEach((d, j) => ep.setXYZ((N + 1) * 4 + j, p.x + v3.x * d + v1.x * E, p.y + v3.y * d + v1.y * E, p.z + v3.z * d + v1.z * E));
    }
    rp.needsUpdate = ep.needsUpdate = true;
    ribbonGeo.computeVertexNormals();
    settled = true;
    // the arm: it grows out from the shoulder as far as it reaches, toward the hole or lifted before the face
    // (holding something up, it is the arm on the lantern's side, raised high)
    const out = Math.max(reach, holding), side = holding > 0 ? 1 : armSide;
    arm.visible = out > 0.02;
    const aim = mix(ARM.into + (ARM.up - ARM.into) * lift, HOLD.aim, holding), long = ARM.long * out;
    arm.position.set(ARM.at[0] * side, ARM.at[1], ARM.at[2]);
    arm.rotation.set(aim, mix(ARM.out, HOLD.out, holding) * side, 0);
    sleeve.scale.y = Math.max(0.05, out);
    sleeve.position.y = -long / 2;
    hand.position.y = -long;
    // the watch: in the hand, or tied to the bedroll, or on its way from the one to the other. On the back it swings with each step
    if (fob.visible) {
      const k = stowed * stowed * (3 - 2 * stowed);
      const ahead = -long * Math.sin(aim);   // how far the hand is from the shoulder, level with the ground
      fob.position.set((arm.position.x + ahead * Math.sin(arm.rotation.y)) * (1 - k) + WATCH.pack[0] * k, (arm.position.y - long * Math.cos(aim)) * (1 - k) + WATCH.pack[1] * k + Math.sin(Math.PI * k) * 0.25,
        (arm.position.z + ahead * Math.cos(arm.rotation.y)) * (1 - k) + WATCH.pack[2] * k);
      // it hangs straight down however the figure leans as it walks or kneels. In flight it lies along the back instead, just as
      // the figure lies in the air: hanging straight down it would hang through the spread cape
      fob.rotation.set(-stoop, -heading, calm * Math.sin(stride) * WATCH.swing * speed * k);
    }
  };

  return { group, model, solids, materials: [...materials, roll, leather, brass, dial, handInk], update, setHeading: h => { heading = h; },
    // how far along its step it is (what it carries swings by this)
    stride: () => stride,
    // turn toward a heading, k of the way (0..1)
    faceTo: (h, k) => { heading = turnToward(heading, h, k); },
    // kneeling: k 0 (standing) .. 1 (down on the knees); out: how far the arm is out (0..1); up: 0 = it points into the hole, 1 = it is held up;
    // side: which arm, 1 or -1 (the one on the side you see)
    kneel: (k, out = 0, up = 0, side = armSide) => { kneel = k; reach = out; lift = up; armSide = side; },
    // climbing steps or stairs: k 0 (level ground) .. 1 (a full climb)
    climb: (k) => { climbing = k; },
    // holding up what it carries, high above its head: k 0 (not at all) .. 1 (the arm all the way up)
    holdUp: (k) => { holding = k; },
    // where its hand is just now, on the figure (the turning part that carries the lantern): the lantern's staff is put into it
    hand: (into) => { arm.updateMatrix(); return into.copy(hand.position).applyMatrix4(arm.matrix); },
    // flying: k 0 (it walks) .. 1 (it has left the ground, FLIGHT); fast: how near its max speed it is just now (0..1); past: how far past it, toward the hard cap (0..1)
    fly: (k, fast = 0, past = 0, wet = 0) => { flight = k; swift = fast; rush = past; water = wet; },
    // the cloak, for the pen (walker.js): the cloak itself, the shape to outline once it is open, and the two holders, one for each outline
    cape: { mesh: cloak, lined, closed: closedLine, open: openLine },
    // the pocket watch: shown or not; away: 0 = it hangs from the hand, 1 = it hangs on the bedroll
    watch: (shown, away = 1) => { fob.visible = shown; stowed = away; },
    // In the Ring of Hours both hands meet and point to the stone of the time the place is in.
    hour: (mark) => {
      if (mark === localHour) return;
      localHour = mark;
      hands[0].rotation.z = mark === null ? WATCH.hour : -mark;
      hands[1].rotation.z = mark === null ? WATCH.minute : -mark;
    },
    // the pointer of a sundial on the bedroll: shown or not
    pointer: (shown) => { tucked.visible = shown; },
    // a seed pod under the bedroll: shown or not
    pod: (shown) => { hung.visible = shown; },
    // the third hand across the bedroll: shown or not
    thirdHand: (shown) => { slid.visible = shown; } };
};

/* ---------- the white rabbit ----------
   Round body, round head, two long ears, a tuft of tail. Faces +z at heading 0. */
export const makeRabbit = ({ flat, reduceMotion = false }) => {
  const group = new THREE.Group();
  const model = new THREE.Group();
  group.add(model);
  const white = flat("light-dark(#fdfcfa, #ece6dc)");
  const pink = flat("light-dark(#efb2a6, #b98a93)");
  const dark = flat("light-dark(#23201d, #15141f)");
  const solids = [];
  const add = (mesh, parent = model) => { parent.add(mesh); solids.push(mesh); return mesh; };

  const body = add(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), white));
  body.scale.set(0.2, 0.2, 0.3);
  body.position.set(0, 0.22, 0);
  const haunch = add(new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), white));
  haunch.scale.set(0.21, 0.19, 0.2);
  haunch.position.set(0, 0.2, -0.14);
  const tail = add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), white));
  tail.position.set(0, 0.27, -0.34);
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.36, 0.2);
  model.add(headPivot);
  const head = add(new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), white), headPivot);
  head.scale.set(0.95, 0.95, 1.12);
  head.position.set(0, 0.06, 0.05);
  const nose = add(new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), pink), headPivot);
  nose.position.set(0, 0.05, 0.2);
  for (const s of [-1, 1]) {
    const eye = add(new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), dark), headPivot);
    eye.position.set(0.105 * s, 0.1, 0.1);
  }
  const ears = [-1, 1].map(s => {
    const pivot = new THREE.Group();
    pivot.position.set(0.055 * s, 0.16, 0);
    const ear = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.2, 3, 8), white), pivot);
    ear.position.y = 0.13;
    ear.scale.z = 0.6;
    pivot.rotation.set(-0.25, 0, -0.14 * s);
    headPivot.add(pivot);
    return pivot;
  });
  const feet = [-1, 1].map(s => {
    const f = add(new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), white));
    f.scale.set(0.06, 0.045, 0.13);
    f.position.set(0.11 * s, 0.045, 0.02);
    return f;
  });

  let heading = Math.PI * 0.62;
  /* running: is it hopping away; dx, dz: direction; hop: its hop counter; t: seconds */
  const update = (dt, t, running, dx, dz, hop) => {
    if (running && Math.hypot(dx, dz) > 1e-4) heading = turnToward(heading, Math.atan2(dx, dz), 1 - Math.exp(-dt * 14));
    model.rotation.y = heading;
    const calm = reduceMotion ? 0 : 1;
    if (running) {
      // a hop: stretch out in the air, tuck in on landing, ears laid back
      const s = Math.sin(hop), air = Math.abs(s);
      model.rotation.x = -Math.cos(hop) * Math.sign(s || 1) * 0.35;
      body.scale.set(0.2 - air * 0.03, 0.2 - air * 0.03, 0.3 + air * 0.07);
      for (const e of ears) e.rotation.x = -0.25 - air * 0.9;
      for (const f of feet) f.position.z = 0.02 - air * 0.22;
      headPivot.rotation.set(0, 0, 0);
    } else {
      // sitting: breathing, a twitching nose, an ear that flicks, a look around now and then
      model.rotation.x = 0;
      const breath = Math.sin(t * 3.2) * 0.008 * calm;
      body.scale.set(0.2 + breath, 0.2 + breath, 0.3);
      const flick = Math.max(0, Math.sin(t * 2.3) - 0.9) * 6 * calm;
      ears[0].rotation.x = -0.25 - flick * 0.5;
      ears[1].rotation.x = -0.25 - Math.max(0, Math.sin(t * 1.7 + 2) - 0.93) * 5 * calm;
      for (const f of feet) f.position.z = 0.02;
      nose.position.y = 0.05 + Math.sin(t * 14) * 0.004 * calm;
      headPivot.rotation.y = Math.sin(t * 0.6) * 0.5 * Math.max(0, Math.sin(t * 0.23)) * calm;
    }
  };

  return { group, model, solids, materials: [white, pink, dark], update };
};
