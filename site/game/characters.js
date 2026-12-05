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
  step: 0.018,            // how far the hem swings from side to side with each step
  follow: 4.5,            // how quickly a stretch of cloth follows the one above it (lower = softer and later)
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
  follow: 7,              // how quickly each piece follows the one before it (lower = softer and later)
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
/* the old wanderer (the one who comes out of the cottage): the same figure, years on */
const OLD_STOOP = 0.09;     // how far he bends forward, in radians
const OLD_BEARD = { long: 0.42, wide: 0.115, deep: 0.085 };   // his beard: half its length, half its width, half its depth

/* the walk. The legs stay what they are, two sticks of ink that taper to a point, with no feet; each now bends at a knee */
const STRIDE = {
  swing: 0.72,   // how far each leg swings forward and back from the hip, in radians. This sets the length of a step, and the steps
                 // are counted off against the ground walked, so the leg that carries the figure never slides. How many steps
                 // a second that makes follows from how fast the figure is moved (WALK_SPEED in walking.js: about three and a half)
  knee: 0.8,     // how far the knee bends while the leg is brought forward, in radians
  thigh: 0.5,    // how much of the leg is above the knee (0..1)
};
/* gliding: the wanderer floats a little above the ground and moves like a skater on ice: long, slow pushes with one leg and
   then the other, the body leaning into each, the path weaving a little from side to side. The legs do not step.
   Each push has two halves: the leg drives out quickly, and is then drawn back in slowly while the figure coasts. How fast
   the figure travels follows the leg (push(), read by scene.js and handed to walking.js): quicker as it drives, easing off
   as it coasts */
const GLIDE = {
  lift: 0.2,       // how high above the ground it floats
  float: 0.035,    // how far it rises and sinks as it floats…
  pace: 1.5,       // …and how fast
  stroke: 12,      // the ground covered by one push, in units (walking: one step is about one unit)
  drive: 0.36,     // how much of a push is the leg driving out (0..1); the rest of it the leg is drawn back in while the figure coasts
  back: 0.95,      // how far the pushing leg reaches back, in radians
  side: 0.46,      // …and out to its side
  trail: 0.14,     // how far both legs hang back while it floats
  knee: 0.32,      // how far the knee of the leg that carries is bent
  lean: 0.2,       // how far the body leans forward while it moves, in radians
  roll: 0.13,      // how far it leans over the carrying leg with each push
  weave: 0.16,     // how far the body swings to either side of its way with each push, in units
  turn: 4.5,       // how quickly it turns (walking turns at 9): a skater draws curves
  cloak: 1.5,      // how much further back the cloak and the scarf stream than in a walk
  pose: 0.75,      // with reduced motion: where in a push the legs are held (-1..1)
};
const EVEN_PUSH = 0.5;   // with reduced motion: the push the pace is held at, so it glides at one even, middling speed
const ease = (k) => k * k * (3 - 2 * k);   // 0..1, setting off and arriving softly
/* kneeling down and reaching into something (the hollow trunk), and the pocket watch that is found there */
const KNEEL = { drop: 0.4, lean: 0.12, legs: [0.98, 1.12], nod: 0.32 };   // kneeling: how far the figure comes down, how far it bends forward (radians), how far each leg folds back, how far the head bows
const ARM = { long: 0.85, thick: 0.05, hand: 0.058, at: [0.17, 1.32, 0.1], into: -1.3, up: -1.95, out: -0.4 };   // the arm that comes out from under the cloak: its length, half its thickness, the hand, where the shoulder is, which way it points when it reaches in and when it holds something up (radians, 0 = hanging down), and how far it points away from the body to its own side (less than 0: across the front of the body)
const WATCH = {
  size: 0.105,             // half the width of the watch
  chain: 0.15,             // how long the chain is that it hangs on
  pack: [-0.25, 1.14, -0.53],   // where the chain is tied to the bedroll
  swing: 0.3,              // how far it swings with each step, in radians
  hour: -0.044, minute: -Math.PI / 6,   // its hands stand still at five past twelve (radians, clockwise is negative)
};
const WATCH_CASE = "light-dark(#d9a93f, #e0b455)";   // brass, like the key by the cottage
const WATCH_FACE = "light-dark(#fdfcfa, #f1ecdf)";   // its pale face

const turnToward = (from, to, k) => {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d * k;
};

/* ---------- the wanderer ----------
   A traveller in a long pale cloak with a red hood and scarf, a bedroll
   on the back. The model faces +z (toward the camera) when heading is 0.
   old: the same wanderer grown old: faded clothes, a long white beard, a stoop.
   Returned besides the usual: kneel(k, reach, lift, side) poses the figure kneeling with an arm out,
   faceTo(heading, k) turns it, watch(shown, stowed) shows the pocket watch in its hand or on its back,
   and glide(k) makes it float and move like a skater instead of walking. */
export const makeWanderer = ({ flat, reduceMotion = false, old = false }) => {
  const group = new THREE.Group();          // stays upright and unturned (the shadow hangs on it)
  const model = new THREE.Group();          // turns to face where you walk
  model.rotation.order = "YXZ";             // it turns first and leans after, so that leaning forward is forward whichever way it faces
  group.add(model);
  const cloth = flat(old ? "light-dark(#e3dccb, #b4aca6)" : "light-dark(#f4ead6, #cfc6ba)");
  const red = flat(old ? "light-dark(#a8665c, #74464f)" : "light-dark(#c8574a, #8f4650)");
  const skin = flat("light-dark(#d8a273, #a98466)");
  const ink = flat("ink");   // the legs are drawn in the pen's own ink
  const LEG = 0.74;          // from the hip down to the ground
  const roll = flat("light-dark(#a9a8d0, #5d5b88)");
  const solids = [];
  const add = (mesh, parent = model) => { parent.add(mesh); solids.push(mesh); return mesh; };

  // legs: two thin sticks of ink that taper to a point, poking out from under the cloak. Each swings from the hip
  // and bends at the knee; the stick is cut in two there, and both halves keep the one taper
  const STEP = 2 * LEG * Math.sin(STRIDE.swing);   // the ground one step covers: from the leg's furthest reach forward to its furthest back
  const THIGH = LEG * STRIDE.thigh, SHIN = LEG - THIGH, KNEE_THICK = 0.05 + (0.007 - 0.05) * STRIDE.thigh;
  const knees = [];
  const legs = [-1, 1].map(side => {
    const hip = new THREE.Group();
    hip.position.set(0.1 * side, LEG, 0);
    const thigh = add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, KNEE_THICK, THIGH, 6), ink), hip);
    thigh.position.y = -THIGH / 2;
    const knee = new THREE.Group();
    knee.position.y = -THIGH;
    hip.add(knee);
    knees.push(knee);
    const shin = add(new THREE.Mesh(new THREE.CylinderGeometry(KNEE_THICK, 0.007, SHIN, 6), ink), knee);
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
  // the old one's beard: long and white, from the chin down over the chest. It nods with the head
  const materials = [cloth, red, skin, ink, shade];
  if (old) {
    const white = flat("light-dark(#fbf9f3, #e2ddd6)");
    const beard = add(new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), white), headPivot);
    beard.scale.set(OLD_BEARD.wide, OLD_BEARD.long, OLD_BEARD.deep);
    beard.position.set(0, 0.07 - OLD_BEARD.long, 0.15);
    beard.rotation.x = -0.12;
    materials.push(white);
  }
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
  const ribbonEdge = new THREE.Mesh(edgeGeo, ink);
  ribbon.frustumCulled = ribbonEdge.frustumCulled = false;   // they are laid out by hand, so the renderer cannot tell where they are
  model.add(ribbonEdge);
  const spine = Array.from({ length: N + 1 }, () => new THREE.Vector3());   // the ribbon's middle line, from the knot to its end
  const pull = Array.from({ length: N }, () => new THREE.Vector3());        // what tugs at each piece just now: wind and walking, each piece a little later than the one before
  const sway = Array.from({ length: CLOAK.lags }, () => ({ x: 0, z: 0 }));  // how far the cloak is carried, from the shoulders (first) to the hem (last)
  const lying = new Float32Array(N + 1).fill(1);   // how much each point of the ribbon lies on the cloak (1) or hangs free (0)
  let settled = false;   // the first frame puts cloth and ribbon where they come to rest, with nothing to catch up on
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
  // the pocket watch: a brass case with a pale face and two hands, on a short chain. It always turns its face to you
  const brass = flat(WATCH_CASE), dial = flat(WATCH_FACE);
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
  for (const [long, turn] of [[0.42, WATCH.hour], [0.66, WATCH.minute]]) {
    const pin = new THREE.Group();
    pin.position.set(0, low, W * 0.34);
    pin.rotation.z = turn;
    const finger = add(new THREE.Mesh(new THREE.BoxGeometry(W * 0.13, W * long, W * 0.04), ink), pin);
    finger.position.y = W * long / 2;
    fob.add(pin);
  }

  let heading = 0.5, stride = 0, speed = 0, idle = 0;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), across = new THREE.Vector3(1, 0, 0);
  // how far the cloak reaches out from the figure's middle at height y, in still air
  const radius = (y) => {
    let i = 0;
    while (i < profile.length - 2 && profile[i + 1].y < y) i++;
    const p = profile[i], q = profile[i + 1];
    return p.x + (q.x - p.x) * THREE.MathUtils.clamp((y - p.y) / (q.y - p.y), 0, 1);
  };
  let kneel = 0, reach = 0, lift = 0, armSide = 1, stowed = 1;   // the pose asked for (see kneel and watch, below)
  let glide = 0, push = 0, drive = 0;   // how much it glides instead of walking (0..1, see glide below), how far along its pushes it is, and how far out the pushing leg is just now (0..1)
  /* moving: are we walking; dx, dz: this frame's movement direction; moved: distance covered; t: seconds;
     air: the wind just now ({ x, z, force }, see kit.js): it carries the cloak and the scarf's tail */
  const update = (dt, t, moving, dx, dz, moved, air = STILL_AIR) => {
    const g = glide * (1 - kneel);   // kneeling, it stands on the ground like anyone
    if (moving && Math.hypot(dx, dz) > 1e-4) heading = turnToward(heading, Math.atan2(dx, dz), 1 - Math.exp(-dt * (9 + (GLIDE.turn - 9) * g)));
    model.rotation.y = heading;
    speed += ((moving ? 1 : 0) - speed) * (1 - Math.exp(-dt * 8));
    // walking counts its steps against the ground; gliding counts its long pushes the same way, and takes no steps
    stride += moved * Math.PI / STEP * (1 - g);
    push += moved * Math.PI / GLIDE.stroke * g;
    // come to rest, it gathers itself: the next time it sets off, it sets off with a whole new push
    if (!moving && speed < 0.02) push = Math.ceil(push / Math.PI - 1e-6) * Math.PI;
    idle = moving ? 0 : idle + dt;
    const calm = reduceMotion ? 0 : 1;
    // the wind as the figure feels it: from its own left or right (wx) and from behind or ahead (wz), whichever way it faces
    const wx = (air.x * Math.cos(heading) - air.z * Math.sin(heading)) * air.force, wz = (air.x * Math.sin(heading) + air.z * Math.cos(heading)) * air.force;
    const swing = Math.sin(stride) * STRIDE.swing * speed * (1 - g);
    // a skater's push: each leg in turn reaches back and out to its side while the other carries, its knee a little bent
    // (one leg, then the other). Within one push the leg drives out quickly and is drawn back in slowly
    const along = push / Math.PI, part = along - Math.floor(along), leg = Math.floor(along) % 2 ? -1 : 1;
    drive = part < GLIDE.drive ? ease(part / GLIDE.drive) : 1 - ease((part - GLIDE.drive) / (1 - GLIDE.drive));
    const skate = (reduceMotion ? GLIDE.pose : leg * drive) * speed, pushes = [Math.max(0, -skate), Math.max(0, skate)];
    const back = (i) => (GLIDE.trail + GLIDE.back * pushes[i]) * g;
    legs[0].rotation.x = swing + back(0) + (KNEEL.legs[0] - swing) * kneel;
    legs[1].rotation.x = -swing + back(1) + (KNEEL.legs[1] + swing) * kneel;
    legs[0].rotation.z = -0.05 - GLIDE.side * pushes[0] * g;
    legs[1].rotation.z = 0.05 + GLIDE.side * pushes[1] * g;
    // the knee bends while its leg is brought forward and is straight while the leg carries the weight
    const bend = Math.cos(stride) * STRIDE.knee * speed * (1 - kneel) * (1 - g);
    knees[0].rotation.x = Math.max(0, -bend) + GLIDE.knee * (1 - pushes[0]) * speed * g;
    knees[1].rotation.x = Math.max(0, bend) + GLIDE.knee * (1 - pushes[1]) * speed * g;
    // weight: the body comes down as the legs spread, so the leg that carries it stays on the ground, and rises as they pass
    // each other; a little side to side, leaning into the walk; breathing when still
    const bob = -LEG * (1 - Math.cos(swing));
    const breath = Math.sin(t * 1.7) * 0.012 * (1 - speed) * calm;
    // gliding it floats: lifted off the ground, rising and sinking slowly, leaning into its way and over the leg that carries,
    // and swinging a little to either side of its way with each push
    const weave = -skate * GLIDE.weave * g * calm;
    model.position.set(Math.cos(heading) * weave, bob - KNEEL.drop * kneel + (GLIDE.lift + Math.sin(t * GLIDE.pace) * GLIDE.float * calm) * g, -Math.sin(heading) * weave);
    model.rotation.x = (0.1 + (GLIDE.lean - 0.1) * g) * speed + (old ? OLD_STOOP : 0) + KNEEL.lean * kneel;
    model.rotation.z = Math.sin(stride) * 0.035 * speed * (1 - g) + skate * GLIDE.roll * g;
    cloak.scale.set(1 + breath, 1 + breath * 1.5, 1 + breath);
    // the cloak (CLOAK): wind and walking carry the hem; each stretch of cloth follows the one above it a little later
    const stream = 1 + (GLIDE.cloak - 1) * g;   // gliding is faster: cloak and scarf stream further back
    const aimX = wx * CLOAK.blown, aimZ = wz * CLOAK.blown - CLOAK.trail * speed * stream;
    sway.forEach((w, j) => {
      const to = j ? sway[j - 1] : { x: aimX, z: aimZ }, k = settled && calm ? 1 - Math.exp(-dt * CLOAK.follow * (j ? 1 : 2)) : 1;
      w.x += (to.x - w.x) * k; w.z += (to.z - w.z) * k;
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
      const fold = deep * (Math.sin(a * 3 + down * 4 - t * CLOAK.pace) * 0.6 + Math.sin(a * 2 - down * 3 - t * CLOAK.pace * 0.63 + 1.7) * 0.4) + far * CLOAK.billow * Math.max(0, lee);
      return [nx * r + k * (sx * share + step + nx * fold), nz * r + k * (sz * share + nz * fold)];
    };
    const pos = cloakGeo.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      const [x, z] = cloth(Math.hypot(rest[i], rest[i + 2]), rest[i + 1], Math.atan2(rest[i], rest[i + 2]));
      // the cloth hangs from the shoulders, so the hem stays level when the figure leans
      const down = (TOP - rest[i + 1]) / (TOP - HEM);
      pos[i] = x; pos[i + 1] = rest[i + 1] + down * down * z * Math.sin(model.rotation.x) * LEVEL; pos[i + 2] = z;
    }
    cloakGeo.attributes.position.needsUpdate = true;
    // the head: nods with each step; when you stand a while it looks around
    const look = kneel > 0 ? 0 : idle > 2.5 ? Math.sin((idle - 2.5) * 0.7) * 0.7 * Math.min(1, (idle - 2.5) / 1.5) * calm : 0;
    headPivot.rotation.y += (look - headPivot.rotation.y) * (1 - Math.exp(-dt * 4));
    headPivot.rotation.x = 0.06 * speed + Math.sin(stride * 2) * 0.03 * speed + KNEEL.nod * kneel * (1 - lift);
    headPivot.position.y = 1.6 + breath * 2;
    // the scarf's tail (SCARF): every piece is pulled down by its weight and tugged by wind and walking, each a little later
    // than the one before it, and a slow wave runs along it. Then it is laid on top of whatever it would sink into
    bed.position.y = BEDROLL.at[1] - bob * 0.15;   // the roll is a moment late in following the body down and up
    const gust = Math.sqrt(air.force) * SCARF.lift;   // a light wind hardly lifts it; a gust takes it up
    const tugX = wx * gust, tugZ = wz * gust - SCARF.trail * speed * stream;
    const wide = calm * (SCARF.wave[0] + SCARF.wave[1] * air.force + SCARF.wave[2] * speed), L = SCARF.long / N;
    spine[0].copy(knot.position);
    for (let i = 0; i < N; i++) {
      const to = i ? pull[i - 1] : pull[0], k = settled && calm ? 1 - Math.exp(-dt * SCARF.follow) : 1, p = pull[i];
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
    arm.visible = reach > 0.02;
    const aim = ARM.into + (ARM.up - ARM.into) * lift, long = ARM.long * reach;
    arm.position.set(ARM.at[0] * armSide, ARM.at[1], ARM.at[2]);
    arm.rotation.set(aim, ARM.out * armSide, 0);
    sleeve.scale.y = Math.max(0.05, reach);
    sleeve.position.y = -long / 2;
    hand.position.y = -long;
    // the watch: in the hand, or tied to the bedroll, or on its way from the one to the other. On the back it swings with each step
    if (fob.visible) {
      const k = stowed * stowed * (3 - 2 * stowed);
      const ahead = -long * Math.sin(aim);   // how far the hand is from the shoulder, level with the ground
      fob.position.set((arm.position.x + ahead * Math.sin(arm.rotation.y)) * (1 - k) + WATCH.pack[0] * k, (arm.position.y - long * Math.cos(aim)) * (1 - k) + WATCH.pack[1] * k + Math.sin(Math.PI * k) * 0.25,
        (arm.position.z + ahead * Math.cos(arm.rotation.y)) * (1 - k) + WATCH.pack[2] * k);
      fob.rotation.set(-model.rotation.x, -heading, calm * Math.sin(stride) * WATCH.swing * speed * k);
    }
  };

  return { group, model, solids, materials: [...materials, roll, leather, brass, dial], update, setHeading: h => { heading = h; },
    // how far along its step it is (what it carries swings by this)
    stride: () => stride,
    // turn toward a heading, k of the way (0..1)
    faceTo: (h, k) => { heading = turnToward(heading, h, k); },
    // kneeling: k 0 (standing) .. 1 (down on the knees); out: how far the arm is out (0..1); up: 0 = it points into the hole, 1 = it is held up;
    // side: which arm, 1 or -1 (the one on the side you see)
    kneel: (k, out = 0, up = 0, side = armSide) => { kneel = k; reach = out; lift = up; armSide = side; },
    // gliding: k 0 (it walks) .. 1 (it floats above the ground and moves like a skater, GLIDE)
    glide: (k) => { glide = k; },
    // how far out the pushing leg is just now, 0 (drawn in, about to push) .. 1 (the push is at its full). The figure's speed
    // follows this (walking.js). With reduced motion the legs hold one pose, so the pace is held even, too
    push: () => (reduceMotion ? EVEN_PUSH : drive),
    // the pocket watch: shown or not; away: 0 = it hangs from the hand, 1 = it hangs on the bedroll
    watch: (shown, away = 1) => { fob.visible = shown; stowed = away; } };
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
