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

/* how the wind takes hold of the wanderer's clothes */
const CLOAK_BLOWN = 0.2;    // how far the hardest gust pushes the hem of the cloak, in units
const CLOAK_FLAP = 0.03;    // how much the hem flaps in it
const SCARF_BLOWN = 0.9;    // how far it lifts the scarf's tail, in radians
const SCARF_FLAP = 0.16;    // how much the tail flaps in it
const STILL_AIR = { x: 1, z: 0, force: 0 };
/* the old wanderer (the one who comes out of the cottage): the same figure, years on */
const OLD_STOOP = 0.09;     // how far he bends forward, in radians
const OLD_BEARD = { long: 0.42, wide: 0.115, deep: 0.085 };   // his beard: half its length, half its width, half its depth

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
   faceTo(heading, k) turns it, and watch(shown, stowed) shows the pocket watch in its hand or on its back. */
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
  const legs = [-1, 1].map(side => {
    const hip = new THREE.Group();
    hip.position.set(0.1 * side, LEG, 0);
    const leg = add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.007, LEG, 6), ink), hip);
    leg.position.y = -LEG / 2;
    hip.rotation.z = 0.05 * side;   // a touch closer together at the feet
    model.add(hip);
    return hip;
  });

  // the cloak: a soft bell from the shoulders to the knee. Its hem is moved every frame.
  const HEM = 0.5, TOP = 1.56;
  const profile = [[0.45, HEM], [0.43, 0.62], [0.37, 0.9], [0.3, 1.18], [0.24, 1.38], [0.17, 1.5], [0.0, TOP]].map(([r, y]) => new THREE.Vector2(r, y));
  const cloakGeo = new THREE.LatheGeometry(profile, 16);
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
  const hood = add(new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), red), headPivot);
  hood.position.set(0, 0.15, -0.035);
  hood.rotation.x = -0.5;
  red.side = THREE.DoubleSide;
  const tip = add(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 8), red), headPivot);
  tip.position.set(0, 0.27, -0.2);
  tip.rotation.x = -1.9;
  // the old one's beard: long and white, from the chin down over the chest. It nods with the head
  const materials = [cloth, red, skin, ink];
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
  // the scarf's tail: three pieces, each trailing behind the one before
  const tail = [];
  let parent = model;
  for (let i = 0; i < 3; i++) {
    const joint = new THREE.Group();
    joint.position.set(i ? 0 : 0.1, i ? -0.2 : 1.5, i ? 0 : -0.17);
    const piece = add(new THREE.Mesh(new THREE.BoxGeometry(0.13 - i * 0.02, 0.22, 0.035), red), joint);
    piece.position.y = -0.1;
    parent.add(joint);
    parent = joint;
    tail.push(joint);
  }
  // a bedroll strapped across the back
  const bed = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.36, 3, 10), roll));
  bed.rotation.z = Math.PI / 2;
  bed.position.set(0, 1.22, -0.33);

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
  let kneel = 0, reach = 0, lift = 0, armSide = 1, stowed = 1;   // the pose asked for (see kneel and watch, below)
  /* moving: are we walking; dx, dz: this frame's movement direction; moved: distance covered; t: seconds;
     air: the wind just now ({ x, z, force }, see kit.js): it pushes the hem of the cloak and the scarf's tail */
  const update = (dt, t, moving, dx, dz, moved, air = STILL_AIR) => {
    if (moving && Math.hypot(dx, dz) > 1e-4) heading = turnToward(heading, Math.atan2(dx, dz), 1 - Math.exp(-dt * 9));
    model.rotation.y = heading;
    speed += ((moving ? 1 : 0) - speed) * (1 - Math.exp(-dt * 8));
    stride += moved * 3.1;
    idle = moving ? 0 : idle + dt;
    const calm = reduceMotion ? 0 : 1;
    // the wind as the figure feels it: from its own left or right (wx) and from behind or ahead (wz), whichever way it faces
    const wx = (air.x * Math.cos(heading) - air.z * Math.sin(heading)) * air.force, wz = (air.x * Math.sin(heading) + air.z * Math.cos(heading)) * air.force;
    const swing = Math.sin(stride) * 0.62 * speed;
    legs[0].rotation.x = swing + (KNEEL.legs[0] - swing) * kneel;
    legs[1].rotation.x = -swing + (KNEEL.legs[1] + swing) * kneel;
    // weight: a bob twice per stride, a little side to side, leaning into the walk; breathing when still
    const bob = Math.abs(Math.cos(stride)) * 0.05 * speed;
    const breath = Math.sin(t * 1.7) * 0.012 * (1 - speed) * calm;
    model.position.y = bob - KNEEL.drop * kneel;
    model.rotation.x = 0.1 * speed + (old ? OLD_STOOP : 0) + KNEEL.lean * kneel;
    model.rotation.z = Math.sin(stride) * 0.035 * speed;
    cloak.scale.set(1 + breath, 1 + breath * 1.5, 1 + breath);
    // the cloak: its hem trails behind, swings with the legs and flutters
    const pos = cloakGeo.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      const x = rest[i], y = rest[i + 1], z = rest[i + 2];
      const k = Math.pow(Math.max(0, (TOP - y) / (TOP - HEM)), 2);
      const a = Math.atan2(x, z);
      const flutter = calm * (Math.sin(stride * 2 + a * 3) * 0.035 * speed + Math.sin(t * 1.3 + a * 2) * 0.012 + Math.sin(t * 5.3 + a * 2) * CLOAK_FLAP * air.force);
      pos[i] = x + k * (Math.sin(stride) * 0.06 * speed + Math.sin(a) * flutter + wx * CLOAK_BLOWN);
      pos[i + 1] = y;
      pos[i + 2] = z + k * (-0.2 * speed + Math.cos(a) * flutter - (z > 0 ? 0.05 * speed : 0) + wz * CLOAK_BLOWN);
    }
    cloakGeo.attributes.position.needsUpdate = true;
    // the head: nods with each step; when you stand a while it looks around
    const look = kneel > 0 ? 0 : idle > 2.5 ? Math.sin((idle - 2.5) * 0.7) * 0.7 * Math.min(1, (idle - 2.5) / 1.5) * calm : 0;
    headPivot.rotation.y += (look - headPivot.rotation.y) * (1 - Math.exp(-dt * 4));
    headPivot.rotation.x = 0.06 * speed + Math.sin(stride * 2) * 0.03 * speed + KNEEL.nod * kneel * (1 - lift);
    headPivot.position.y = 1.6 + breath * 2;
    // the scarf tail streams out behind when walking and hangs, stirring, at rest
    tail.forEach((j, i) => {
      const fly = -(0.5 + i * 0.28) * speed;
      const stir = calm * (Math.sin(t * 2.1 - i * 0.9) * 0.07 + Math.sin(stride * 2 - i) * 0.12 * speed + Math.sin(t * 6.1 - i * 1.4) * SCARF_FLAP * air.force);
      const blown = SCARF_BLOWN * (i ? 0.5 : 1);   // each piece hangs on the one before, so the further ones need less
      j.rotation.x += ((i ? fly * 0.6 : fly) + stir - wz * blown - j.rotation.x) * (1 - Math.exp(-dt * (7 - i * 1.5)));
      j.rotation.z += (calm * Math.sin(t * 1.4 + i * 1.3) * 0.08 + wx * blown - j.rotation.z) * (1 - Math.exp(-dt * 5));
    });
    bed.position.y = 1.22 + bob * 0.4;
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

  return { group, model, solids, materials: [...materials, roll, brass, dial], update, setHeading: h => { heading = h; },
    // turn toward a heading, k of the way (0..1)
    faceTo: (h, k) => { heading = turnToward(heading, h, k); },
    // kneeling: k 0 (standing) .. 1 (down on the knees); out: how far the arm is out (0..1); up: 0 = it points into the hole, 1 = it is held up;
    // side: which arm, 1 or -1 (the one on the side you see)
    kneel: (k, out = 0, up = 0, side = armSide) => { kneel = k; reach = out; lift = up; armSide = side; },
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
