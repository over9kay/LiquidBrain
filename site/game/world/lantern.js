/* ------------------------------------------------------------------
   LANTERN — a lantern on a long staff, standing out on the plain.

   Click it and the walker goes over, takes the staff and carries it
   from then on. By day the lantern is dark. At night it burns: its
   panes turn warm, a few rays stand around it, and a round of light
   lies on the ground under it and goes wherever it is carried. Some
   things on the plain can only be seen in that light (world/key.js).
   While it burns it is the one light that throws true shadows: of its
   own staff, of whoever carries it, and of every thing its light falls
   on (kit.js, "the shadows the carried lantern throws").

   Carried cold to the blue torch at the mountain's gate by day, it
   catches the torch's flame: a spark arcs over from the one to the
   other, and from then on the lantern burns blue, by day and by night.
   Only that light keeps back the dark in the passage behind the torch
   (scene.js, "the dark passage").

   In the Lamp Well it can be set down: rings in the floor there take
   its staff (plant), and it stands and burns where it was left until
   it is taken again. Its light then stays in that place, and so do
   the shadows it throws (scene.js, "the Lamp Well").

   Drawn like everything else: flat colours and pen lines. The light is
   a flat paler shape with a rim of dashes and a few short rays, like
   the light of the stones.

   The one who comes out of the cottage carries a lantern of his own,
   the same in every line (world/copy.js): so the drawing and the way
   it is carried are made by makeLamp(), once for each of the two.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const HOME = { x: 24, z: -30 };   // where it stands until it is taken: east of the avenue, in sight from the start
const STAFF = { tall: 3.1, thick: 0.035, arm: 0.42 };   // the staff: its height, half its thickness at the foot, how far the arm at its top reaches out
export const FLAME_OUT = STAFF.arm - 0.03;   // how far out from the staff the flame hangs, under the end of its arm
export const FLAME_HIGH = STAFF.tall - 0.5;   // how high over the staff's foot the flame hangs (the rooms of the Lamp Well reckon their shadows with it)
const CAGE = { wide: 0.26, tall: 0.36, drop: 0.2 };     // the lantern itself: its width, its height, how far under the arm it hangs
const CARRY = { x: 0.52, y: 0.1, z: 0.16, lean: 0.07 }; // carried: where the staff is held beside the walker (to its right, off the ground, a little ahead) and how far it leans forward
// carried in flight it is lowered like a lance and tucked under its carrier's arm. under: where that is on the carrier (how high,
// how far ahead); behind: how much of the staff reaches back from there, hidden under the cape; lower: how much further than
// its carrier it leans forward, for each radian that one leans; tucked: lowered this far (radians), it has come all the way
// under the arm; lowers: how quickly it is lowered and raised again (per second)
const COUCH = { under: [1.3, 0.08], behind: 0.2, lower: 0.82, tucked: 0.25, lowers: 4 };
const SWING = { walk: 0.16, wind: 0.1, flown: 0.5, caught: 4 };   // how far the lantern swings on its hook: with each step, and in the hardest gust; how far the air carries it back when it is flown at the wanderer's max speed (radians); and how quickly that air catches it and lets it go again (per second)
const GLASS = ["#e9e3d2", "#ffd27a"];                   // its panes: dark by day, burning at night
const POOL = { reach: 5.2, inner: 0.56, strength: 0.3, rim: 0.6, dashes: 18, rays: 6 };   // the light on the ground: how far it reaches, the inner round's share of that, how strong each round is, the ink of its rim, how many dashes and rays
const POOL_COLOR = "light-dark(#fff8e0, #ffe6a8)";      // the light on the ground and its ink (the stones' light has the same)
const BLUE = { glass: "#bcd0ff", light: "light-dark(#6f8fd6, #8fb0ff)", spark: "light-dark(#6f8fd6, #b9ceff)" };   // once it has caught the blue flame from the torch: its panes, its light on the ground and its rays (the torch's own blue, world/mountain.js), and the spark that carries the flame over
const KINDLE = { time: 0.7, rise: 0.15, size: 0.3 };  // the blue flame going over from the torch's bowl into the lantern held up under it: the seconds it takes, how far it bows out on the way, how big it is
const RAISE = { grip: 0.05, lean: 0.06 };   // held up high (to the torch's flame): how far up its staff the hand holds it then, and how far it leans forward (radians)
const LAMP_REACH = 7;            // from how far the lantern lights whoever comes up to it while it stands
const SHADE_Y = 0.025;           // how far above the ground the staff's shadow is drawn
const SET_HIT = 0.45;            // set down in a ring, what a click on it hits is this much narrower: it stands among things that are clicked too
const ARM_TURN = Math.PI / 2;    // set down in a ring, the staff is turned by this much for a ring that asks for the lantern to hang on its north side (its arm points east as built)

/* one lantern on its staff: the drawing, the light on the ground under it, its shadows, and how it is carried and swings.
   Returns its group `g` (it stands at the middle of the part it is built in until it is put somewhere), and frame(), which
   is called every frame and says where its flame is just now */
export const makeLamp = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, circleSegs, hash, token, SUN, SHADOW_FILL, pen, reduceMotion, wind, figureShadow } = kit;
  const g = new THREE.Group();
  scene.add(g);

  // the staff: a stick of ink, like the walker's legs, a little thinner toward the top, with a short arm for the lantern to hang from
  const ink = flat("ink", { polygonOffset: false });
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(STAFF.thick * 0.7, STAFF.thick, STAFF.tall, 6), ink);
  staff.position.y = STAFF.tall / 2;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(STAFF.thick * 0.6, STAFF.thick * 0.6, STAFF.arm, 5), ink);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(STAFF.arm / 2, STAFF.tall - 0.12, 0);
  g.add(staff, arm);

  // the lantern hangs from the end of the arm and swings there
  const hang = new THREE.Group();
  hang.position.set(FLAME_OUT, STAFF.tall - 0.12, 0);
  g.add(hang);
  const w = CAGE.wide / 2, top = -CAGE.drop, low = top - CAGE.tall;
  const glassMat = new THREE.MeshBasicMaterial();
  const glass = new THREE.Mesh(new THREE.BoxGeometry(CAGE.wide, CAGE.tall, CAGE.wide), glassMat);
  glass.position.y = (top + low) / 2;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 1.5, 0.14, 4), ink);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = top + 0.07;
  const foot = new THREE.Mesh(new THREE.BoxGeometry(CAGE.wide * 1.2, 0.04, CAGE.wide * 1.2), ink);
  foot.position.y = low - 0.02;
  const frame = lines([...boxEdges(-w, w, low, top, -w, w), 0, top + 0.14, 0, 0, 0, 0], inkLine(kit.SHADE_INK, 1.3, { over: 0, wob: 0.3 }));   // its bars stay dark against the light
  hang.add(glass, cap, foot, frame);
  // a few short rays around it while it burns
  const raySegs = [];
  for (let j = 0; j < 7; j++) {
    const a = -0.45 + (j / 6) * (Math.PI + 0.9), r0 = 0.42 + (j % 2) * 0.05, r1 = r0 + (j % 2 ? 0.13 : 0.24), cy = (top + low) / 2;
    raySegs.push(Math.cos(a) * r0, cy + Math.sin(a) * r0, 0, Math.cos(a) * r1, cy + Math.sin(a) * r1, 0);
  }
  const rayMat = inkLine(POOL_COLOR, 1.5, { over: 0, wob: 0.4, opacity: 0 }), blueRayMat = inkLine(BLUE.light, 1.5, { over: 0, wob: 0.4, opacity: 0 });
  const rays = lines(raySegs, rayMat), blueRays = lines(raySegs, blueRayMat);   // the warm ones, and the blue ones once it holds the torch's flame
  hang.add(rays, blueRays);
  // the key, once it is found, hangs under the lantern's arm until it is used (world/key.js draws the one on the ground)
  const keyring = lines([0, 0, 0, 0, -0.16, 0, ...circleSegs(0.05, 0.05, 10, 0, -0.21), 0, -0.26, 0, 0, -0.44, 0, 0, -0.38, 0, 0.06, -0.38, 0, 0, -0.43, 0, 0.05, -0.43, 0], inkLine("ink", 1.4, { over: 0, wob: 0.2 }));
  keyring.position.set(STAFF.arm * 0.42, STAFF.tall - 0.12, 0);
  keyring.visible = false;
  g.add(keyring);

  // the light on the ground: two rounds, one inside the other, drawn by an unsteady hand, a rim of dashes and a few rays.
  // It is not part of the lantern's own group: it lies flat on the ground under it, however the staff is held
  const pool = new THREE.Group(), bluePool = new THREE.Group();   // its warm light, and its blue light once it holds the torch's flame
  let floored = true;   // there is a floor under it for that light and for its shadow to lie on (floor(), below)
  const apart = [];   // the warm light's inner round and the blue light's outer one: put away once it holds the hearth's flame too, which leaves a blue heart with a warm rim
  const poolMat = flat(POOL_COLOR, { side: THREE.DoubleSide, transparent: true, opacity: 0, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false });
  const bluePoolMat = flat(BLUE.light, { side: THREE.DoubleSide, transparent: true, opacity: 0, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false });
  const edge = (a, r) => { const k = pen.round(a); return [Math.cos(a) * r * k, Math.sin(a) * r * k]; };   // not quite round (the pen ends the lantern's shadows at this same edge)
  [POOL.reach, POOL.reach * POOL.inner].forEach((r, i) => {
    const pts = [];
    for (let j = 0; j < 40; j++) pts.push(new THREE.Vector2(...edge((j / 40) * Math.PI * 2, r)));
    const shape = new THREE.ShapeGeometry(new THREE.Shape(pts));
    for (const [into, mat] of [[pool, poolMat], [bluePool, bluePoolMat]]) {
      const round = new THREE.Mesh(shape, mat);
      if (into === pool ? i === 1 : i === 0) apart.push(round);
      round.rotation.x = -Math.PI / 2;
      round.position.y = 0.021 + i * 0.004;   // the inner one a hair higher: two flat things at the same height would flicker
      round.renderOrder = -0.75;              // the light fills the shadows it falls in; it lies under every line
      into.add(round);
    }
  });
  const rimSegs = [];
  for (let j = 0; j < POOL.dashes; j++) {
    const a = ((j + hash(7, j, 42) * 0.5) / POOL.dashes) * Math.PI * 2, len = 0.14 + hash(7, j, 43) * 0.12, r = POOL.reach * 1.05;
    rimSegs.push(Math.cos(a) * r, 0.03, Math.sin(a) * r, Math.cos(a + len) * r, 0.03, Math.sin(a + len) * r);
  }
  for (let j = 0; j < POOL.rays; j++) {
    const a = ((j + 0.2 + hash(7, j, 44) * 0.6) / POOL.rays) * Math.PI * 2, r0 = POOL.reach * 1.13, r1 = POOL.reach * (1.2 + hash(7, j, 45) * 0.08);
    rimSegs.push(Math.cos(a) * r0, 0.03, Math.sin(a) * r0, Math.cos(a) * r1, 0.03, Math.sin(a) * r1);
  }
  const rimMat = inkLine(POOL_COLOR, 1.6, { over: 0, wob: 0.4, opacity: 0 }), blueRimMat = inkLine(BLUE.light, 1.6, { over: 0, wob: 0.4, opacity: 0 });
  pool.add(lines(rimSegs, rimMat));
  bluePool.add(lines(rimSegs, blueRimMat));
  scene.add(pool, bluePool);

  // its shadow in the sun: two strokes on the ground, one for the staff and a short heavy one for the lantern, set anew every frame
  // (a thing this thin has no shape to lay down, and it moves about). They are gone while it burns: then the staff's shadow is
  // the one its own light throws (staffShade, below)
  const shadeMat = inkLine("ochre-dk", 2.6, { over: 0, wob: 0.2, opacity: SHADOW_FILL.opacity });
  const cageShade = inkLine("ochre-dk", 9, { over: 0, wob: 0.2, opacity: SHADOW_FILL.opacity });
  const staffShadow = lines([0, 0, 0, 1, 0, 0, 1, 0, 0, 2, 0, 0], shadeMat, { sub: 0 }), cageShadow = lines([0, 0, 0, 1, 0, 0], cageShade, { sub: 0 });
  staffShadow.renderOrder = cageShadow.renderOrder = -0.8;   // with the other shadows, under every line
  scene.add(staffShadow, cageShadow);
  // the shadow the burning lantern throws of its own staff: a line that runs from the staff's foot straight away from the light
  // and grows wider as it goes. (The arm and the lantern's own frame are level with the flame or above it: they throw none.)
  const base = new THREE.Vector3();   // where the staff's foot is just now
  figureShadow([staff], base, "lantern");

  const dark = new THREE.Color(GLASS[0]), lit = new THREE.Color(GLASS[1]), blueLit = new THREE.Color(BLUE.glass), nightDark = new THREE.Color(token("lav", "dark"));
  const spot = new THREE.Vector3(), tip = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0), plumb = new THREE.Quaternion(), turned = new THREE.Quaternion(), tilt = new THREE.Euler();
  let swing = 0, blown = 0, couched = 0;

  return {
    g, keyring,
    color: new THREE.Color(token(POOL_COLOR, "dark")),   // the colour of its light on whoever stands in it
    // into the hand of whoever carries it: `carrier` is the turning part of that figure
    hold: (carrier) => { carrier.add(g); g.position.set(CARRY.x, CARRY.y, CARRY.z); g.rotation.set(CARRY.lean, 0, 0); },
    hide: () => { g.visible = pool.visible = bluePool.visible = staffShadow.visible = cageShadow.visible = false; },   // its carrier is gone
    floor: (yes) => { floored = yes; },   // is there a floor under it for its light and its shadow to lie on? (not while it is carried through the air)
    // where there is no floor there is no light on it: planes: what is cut away lies behind all of them (null: nothing is).
    // any: behind any one of them instead, so that only what lies before them all is kept (the one floor the lantern is on)
    cut: (planes, any = false) => { for (const m of [poolMat, bluePoolMat, rimMat, blueRimMat]) { m.clippingPlanes = planes; m.clipIntersection = !any; m.needsUpdate = true; } },
    // every frame. carrier: the turning part of the figure that carries it (null while it stands); on: how much it burns
    // (0..1); indoors: it is inside the rock; walking: 0..1, how much the one who carries it is walking; stride: how far along
    // its step it is; flying: 0..1, how much that one flies instead (the wind's runes, scene.js); swift: 0..1, how near its
    // max speed it flies; blue: 0..1, how much its flame is the torch's blue one. Returns where its flame is
    // raised: 0..1, how far it is held up high; hand: where the hand is then, on the carrier
    // rim: it holds the hearth's warm flame round the blue one (0 or 1)
    frame: (dt, t, carrier, on, indoors = false, walking = 0, stride = 0, flying = 0, swift = 0, blue = 0, raised = 0, hand = null, rim = 0) => {
      const held = !!carrier;
      // the lantern swings on its hook with each step and in the wind; it hangs still for those who asked for less motion
      const aim = reduceMotion ? 0 : (held ? Math.sin(stride) * SWING.walk * walking : 0) + Math.sin(t * 1.9) * SWING.wind * wind.force;
      swing += (aim - swing) * (1 - Math.exp(-dt * 6));
      // carried in flight, the staff lies forward in the air with the one who carries it, and further: the more that one tips
      // forward to fly, the lower it holds the staff, until at its max speed it carries it before itself like a lance, its
      // foot under its arm and the lantern lighting its way. (Left upright beside a figure that lies in the air, the staff
      // would stand in the picture like a post in the ground.)
      const aloft = held ? flying : 0;
      if (held && carrier) {
        const leans = Math.acos(THREE.MathUtils.clamp(a.copy(UP).applyQuaternion(carrier.getWorldQuaternion(turned)).y, -1, 1));
        couched += (COUCH.lower * leans * aloft - couched) * (1 - Math.exp(-dt * COUCH.lowers));
        const lean = CARRY.lean + couched, k = THREE.MathUtils.smoothstep(couched, 0, COUCH.tucked);
        g.rotation.x = lean;
        g.position.set(CARRY.x, THREE.MathUtils.lerp(CARRY.y, COUCH.under[0] - COUCH.behind * Math.cos(lean), k), THREE.MathUtils.lerp(CARRY.z, COUCH.under[1] - COUCH.behind * Math.sin(lean), k));
        // held up high: the staff goes up with the hand, which holds it near its foot
        if (raised > 0 && hand) {
          const up = lean + (RAISE.lean - lean) * raised;
          g.rotation.x = up;
          b.set(hand.x, hand.y - RAISE.grip * Math.cos(up), hand.z - RAISE.grip * Math.sin(up));
          g.position.lerp(b, raised);
        }
      }
      // a lantern on a hook still hangs straight down then, and so does the key; the air they are flown through carries both back a little
      blown += ((reduceMotion ? 0 : SWING.flown * swift * aloft) - blown) * (1 - Math.exp(-dt * SWING.caught));
      plumb.setFromUnitVectors(UP, a.copy(UP).applyQuaternion(g.getWorldQuaternion(turned).invert()));   // which way is up, as the leaning staff sees it
      hang.quaternion.identity().slerp(plumb, aloft).multiply(turned.setFromEuler(tilt.set(blown, 0, swing)));
      keyring.quaternion.identity().slerp(plumb, aloft).multiply(turned.setFromEuler(tilt.set(blown, 0, 0)));
      g.updateWorldMatrix(true, true);
      spot.set(0, (top + low) / 2, 0).applyMatrix4(hang.matrixWorld);
      tip.set(0, STAFF.tall, 0).applyMatrix4(g.matrixWorld);
      base.set(0, 0, 0).applyMatrix4(g.matrixWorld);
      // it burns at night: the panes, the rays, the light on the ground
      glassMat.color.lerpColors(dark, nightDark, pen.shared.uPenQuick.value).lerp(blue > 0 ? blueLit : lit, on);
      const warm = Math.max(on * (1 - blue), on * rim), cold = on * blue;   // the warm light, and the blue one
      for (const round of apart) round.visible = !rim;
      rayMat.opacity = 0.85 * warm;
      blueRayMat.opacity = 0.85 * cold;
      rays.visible = g.visible && warm > 0.01;
      blueRays.visible = g.visible && cold > 0.01;
      pool.visible = rays.visible && floored;
      bluePool.visible = blueRays.visible && floored;
      staffShadow.visible = cageShadow.visible = g.visible && !indoors && floored;
      pool.position.set(spot.x, 0, spot.z);
      bluePool.position.copy(pool.position);
      poolMat.opacity = POOL.strength * warm;
      rimMat.opacity = POOL.rim * warm;
      bluePoolMat.opacity = POOL.strength * cold;
      blueRimMat.opacity = POOL.rim * cold * (1 - rim);
      // the shadows: each point carried along the ground by the sun as far as it stands high
      const down = (p, into) => into.set(p.x + p.y * SUN[0], SHADE_Y, p.z + p.y * SUN[1]);
      down(base, a); down(tip, b);
      const mid = a.clone().lerp(b, 0.5);
      pen.setSegs(staffShadow, [a.x, a.y, a.z, mid.x, mid.y, mid.z, mid.x, mid.y, mid.z, b.x, b.y, b.z]);
      down(spot, a);
      pen.setSegs(cageShadow, [a.x - 0.09, a.y, a.z - 0.05, a.x + 0.09, a.y, a.z + 0.05]);
      shadeMat.opacity = cageShade.opacity = SHADOW_FILL.opacity * pen.shared.uPenShade.value * (1 - on);   // under its own light the moon's shadow of it is gone
      return spot;
    },
  };
};

export const makeLantern = (kit) => {
  const { scene, progress, put, lanternLight, flat, inkLine, lines, token, reduceMotion } = kit;
  const drawn = makeLamp(kit), g = drawn.g;
  g.position.set(HOME.x, 0, HOME.z);
  put(g, "lantern", { label: "Lantern on its staff", size: [0.9, STAFF.tall + 0.3, 0.9] });   // layout.js may have moved it; the map editor lists it
  const home = g.position.clone(), homeTurn = g.rotation.y;

  // what the pointer hits while it stands: more room than the thin drawing itself
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, STAFF.tall + 0.4, 8));
  mesh.position.y = (STAFF.tall + 0.4) / 2;
  mesh.visible = false;
  mesh.userData.lantern = true;
  g.add(mesh);

  const lamp = { at: new THREE.Vector3(home.x, FLAME_HIGH, home.z), reach: LAMP_REACH, color: drawn.color, power: () => burns(), trueShadows: true };
  const spot = new THREE.Vector3();
  // set down in a ring in the Lamp Well: { in: the room, x, z, north: the lantern hangs on the staff's north side, deep: how far the staff has gone down into the ring }, or null
  // (turn: where something that carries the standing lantern has turned its arm to, in place of north; see carry)
  const sound = (s) => (s && typeof s.in === "string" && Number.isFinite(s.x) && Number.isFinite(s.z) ? { in: s.in, x: s.x, z: s.z, north: !!s.north, deep: Number.isFinite(s.deep) ? s.deep : 0, ...(Number.isFinite(s.turn) ? { turn: s.turn } : {}) } : null);
  let planted = sound(progress.lantern && progress.lantern.planted);
  let held = !!(progress.lantern && progress.lantern.held) && !planted, carrier = null, nightK = 0, indoors = false;
  let blue = !!(progress.lantern && progress.lantern.blue);   // it holds the torch's blue flame: it burns whatever the hour, and its light is blue
  let wet = false;   // under water (the fourth time) the hearth's flame is out: only the blue one burns there. It is back in every other time
  let warm = !!(progress.lantern && progress.lantern.warm);   // it holds the hearth's warm flame too (the Lamp Well): a blue heart with a warm rim
  const stand = home.clone();   // where it stands just now, while nobody carries it
  let seenIn = false;           // the room that is drawn just now (false: the plain)
  const standThere = () => {
    if (g.parent !== scene) scene.add(g);
    g.position.set(planted.x, -planted.deep, planted.z);   // in a deep ring the staff goes down into the floor, and the lantern hangs low
    g.rotation.set(0, Number.isFinite(planted.turn) ? planted.turn : planted.north ? ARM_TURN : 0, 0);
    g.visible = planted.in === seenIn;   // a lantern left in a room is not seen from anywhere else
    stand.set(planted.x, 0, planted.z);
    mesh.userData.off = !g.visible;      // it can be clicked again, where it is seen
    mesh.scale.set(SET_HIT, 1, SET_HIT);
  };
  if (planted) standThere();
  // The turned-over plain makes a light pool dark and the shadows in it pale. Only a carried lantern throws shade there.
  let below = false;
  const burns = () => (below ? +held : indoors || blue ? 1 : nightK);
  const warmColor = lamp.color.clone(), blueColor = new THREE.Color(token(BLUE.light, "dark"));

  // the spark that carries the torch's flame over to the lantern: a small blue star that arcs from the one to the other
  const sparkInk = inkLine(BLUE.spark, 1.8, { over: 0, wob: 0.2 }), S = KINDLE.size;
  const spark = lines([-S, 0, 0, S, 0, 0, 0, -S, 0, 0, S, 0, -S * 0.5, -S * 0.5, 0, S * 0.5, S * 0.5, 0, -S * 0.5, S * 0.5, 0, S * 0.5, -S * 0.5, 0], sparkInk);
  const sparkCore = new THREE.Mesh(new THREE.CircleGeometry(S * 0.4, 10), flat(BLUE.spark, { polygonOffset: false }));
  spark.add(sparkCore);
  spark.visible = false;
  scene.add(spark);
  // and the one that carries the hearth's flame over (the Lamp Well): the same star, warm
  const warmSpark = lines([-S, 0, 0, S, 0, 0, 0, -S, 0, 0, S, 0, -S * 0.5, -S * 0.5, 0, S * 0.5, S * 0.5, 0, -S * 0.5, S * 0.5, 0, S * 0.5, -S * 0.5, 0], inkLine(POOL_COLOR, 1.8, { over: 0, wob: 0.2 }));
  warmSpark.add(new THREE.Mesh(new THREE.CircleGeometry(S * 0.4, 10), flat(POOL_COLOR, { polygonOffset: false })));
  warmSpark.visible = false;
  scene.add(warmSpark);
  let kindling = null;   // { t, from, done, warm } while the spark is on its way
  let aloft = false;     // it is carried through the air over a depth (the rise in the Lamp Well): there is no ground for its shadows to lie on
  let raised = 0;        // how far it is held up high (0..1), and where the hand that holds it is then
  const hand = new THREE.Vector3();
  const hold = () => {
    if (!carrier || g.parent === carrier) return;
    drawn.hold(carrier);
    mesh.userData.off = true;   // it can't be clicked any more
  };

  return {
    mesh, lamps: [lamp],
    at: stand,                     // where it stands while nobody carries it
    held: () => held,
    // who can carry it: the turning part of the walker's figure. A game in which it was taken before picks it up again at once
    carriedBy: (model) => { carrier = model; if (held) hold(); },
    take: () => { held = true; planted = null; g.visible = true; mesh.scale.set(1, 1, 1); hold(); },
    // set down in a floor ring of the Lamp Well (room: the name of the room it is in; at: the ring; north: the lantern hangs on
    // the staff's north side; deep: how far the staff goes down into the ring), and where it stands then, if it does
    plant: (room, at, north = false, deep = 0) => { if (!held) return; held = false; planted = { in: room, x: at.x, z: at.z, north, deep }; standThere(); },
    planted: () => planted,
    // what the lantern stands in carries it along (the beam in the north wing, world/turnbeam.js): to this place, its arm
    // turned this far round (0: the lantern hangs to the east, a quarter turn: to the north)
    carry: (at, turn) => { if (!planted) return; planted.x = at.x; planted.z = at.z; planted.turn = turn; standThere(); },
    // the room that is drawn just now: a lantern that stands in another one is not drawn
    seenIn: (room) => {
      seenIn = room || false;
      if (held) return;
      // The untouched lantern stands on the plain. Its shadow and light
      // must stay there too, even when the new room is under open sky.
      g.visible = planted ? planted.in === seenIn : !seenIn || seenIn === "sea";
      mesh.userData.off = !g.visible;
    },
    cut: drawn.cut,   // where a room has no floor, its light does not lie (makeLamp, above)
    blue: () => blue,
    kindling: () => !!kindling,
    // held up high: k 0..1, and the hand on the carrier that holds it (characters.js, hand())
    raise: (k, at) => { raised = k; if (at) hand.copy(at); },
    // catch the blue flame: a spark leaves the torch (from: the underside of its bowl) and goes into the lantern; then it burns blue.
    // done: called once it does. With reduced motion it simply burns blue
    kindle: (from, done) => { if (blue || kindling) return; if (reduceMotion) { blue = true; done(); return; } kindling = { t: 0, from: from.clone(), done }; },
    // catch the hearth's warm flame the same way (from: the flame in its niche). From then on it can light a fire bowl
    warm: () => warm,
    wet: (yes) => { wet = yes; },   // under water or not (scene.js, "the times")
    underneath: (yes) => { below = yes; },   // the plain underneath turns the lantern's light into shade
    warmUp: (from, done) => { if (warm || kindling) return; if (reduceMotion) { warm = true; done(); return; } kindling = { t: 0, from: from.clone(), done, warm: true }; },
    aloft: (yes) => { aloft = yes; drawn.floor(!yes); },   // carried through the air over a depth, it throws no shadows and lays no light on any floor
    floor: (yes) => drawn.floor(yes),   // …except where a floor does lie under it after all (up on the island in the sky, scene.js)
    key: (shown) => { drawn.keyring.visible = shown; },   // the found key hangs on the staff
    hide: drawn.hide,   // the walker is gone (the game's end)
    // where its light falls just now, and how strong it is (0 by day .. 1 at night): what only shows in its light asks here
    light: () => ({ x: spot.x, z: spot.z, reach: POOL.reach, power: burns() }),
    // carried into the rock (world/room.js) it burns by day too: it is always dark in there. The sun does not reach it, so its shadow stays outside
    inside: (yes) => { indoors = yes; },
    night: (k) => { nightK = k; },
    // every frame: what the one who carries it does just now is handed on to the drawing (frame() in makeLamp, above)
    frame: (dt, t, walking = 0, stride = 0, flying = 0, swift = 0) => {
      // The blue pool would be pale under the inverted sky. Draw the same shade for either flame, keeping both for the climb back.
      const cold = blue && !below;
      spot.copy(drawn.frame(dt, t, held ? carrier : null, burns(), indoors, walking, stride, flying, swift, cold ? 1 : 0, raised, hand, cold && warm && !wet ? 1 : 0));
      lamp.at.copy(spot);
      lamp.color.copy(cold ? blueColor : warmColor);
      if (kindling) {
        // the blue flame drips over from the bowl, bowing out a little, and goes into the lantern
        const k = Math.min(1, (kindling.t += dt) / KINDLE.time), e = k * k * (3 - 2 * k), star = kindling.warm ? warmSpark : spark;
        star.position.lerpVectors(kindling.from, spot, e);
        star.position.y += Math.sin(Math.PI * e) * KINDLE.rise;
        star.rotation.z = t * 3;
        star.scale.setScalar(1 + 0.3 * Math.sin(t * 17));
        star.visible = true;
        if (k >= 1) { star.visible = false; if (kindling.warm) warm = true; else blue = true; const then = kindling.done; kindling = null; then(); }
      }
      // the shadows its light throws: none inside the rock (the floor in there is darker than any shadow) and none once it is gone
      lanternLight(spot, g.visible && !indoors && !aloft ? burns() : 0, POOL.reach);
    },
    // only the map editor builds a part a second time: the lantern stands at home again
    dispose: () => { if (g.parent) g.parent.remove(g); g.position.copy(home); g.rotation.set(0, homeTurn, 0); g.visible = true; mesh.scale.set(1, 1, 1); scene.remove(spark, warmSpark); },
  };
};
