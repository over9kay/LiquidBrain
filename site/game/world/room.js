/* ------------------------------------------------------------------
   ROOM — what lies behind the door in the rock.

   One small, bare room cut into the mountain, drawn like a stage: a
   floor, a back wall and two side walls, open toward you. It is dark.
   What shows is what the carried lantern lights: the seams of the rock
   and, on the back wall, a great dial with twelve marks and no hands.
   At the dial's middle is a hollow the size of the pocket watch, and
   something glints in it.

   Set into the hollow, the watch wakes the dial: two hands of light
   grow out of its middle, a short one and a long one, and stand at
   five past twelve, as the watch's own hands do. That is the time of
   now. The hands of light can be taken hold of and turned; each comes
   to rest on one of the twelve marks. Where both stand is an address,
   and a few addresses are times (TIMES in kit.js). Set to one of
   those, the dial answers with a ring of light round its rim, the
   watch's own hands turn to that time, and outside the door the plain
   is the plain of that time (scene.js, "the times"). Set to anything
   else, nothing happens: the watch keeps showing the time you are in.

   The third hand, brought from the hour chamber of the Ring of Hours
   and set into the dial's middle, is a third hand of light: longer
   than the other two, with a lozenge at its tip. It is turned like
   them. The times of two hands are answered wherever it stands; one
   time needs all three (TIMES.sea in kit.js).

   A pale patch on the floor is the light that falls in through the
   door: that is the way out.

   The room follows the door (the map editor moves that along the wall).
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const ROOM = { wide: 12, deep: 13.5, tall: 11, behind: 4, apron: 14 };   // the room: its width, its depth (the owner asked for the way out to lie further from the dial, December 2026), the height of its walls, how much rock lies between it and the mountain's face, and how far the floor runs on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.75, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the open side
// the room's own colours. It is as dark by day as by night, so the two values of each pair are close
const VOID = "rock-dark";                        // the dark around the room: the token the page behind it has too (.inside in styles.css)
const FLOOR = "light-dark(#3a3f5a, #2b3152)";
const BACK = "light-dark(#343a57, #262c4d)";
const SIDE = "light-dark(#2a2f49, #1e2342)";
const NEAR_VEIL = 0.5;           // how strong the veil over what lies on your side of the near wall is (nearWall in kit.js): the rock is dark already, so it takes more to show
const CARVE = "light-dark(#c9cde0, #b9bfdc)";   // the pale line of everything cut into the rock, as lamplight catches it
const SEAMS = { pen: 1.6, dark: 0.16, lit: 0.6 };   // the lines where floor and walls meet and the beds of the rock: their pen, how much shows in the dark, how much more by the lantern
const BEDS = [2.9, 5.6, 8.4];                   // heights of the lines between the beds of rock on the walls
const DIAL = { y: 1.75, ring: 1.45, rim: 1.66, mark: 0.2, pen: 2.2, ink: 0.92, hollow: 0.2 };   // the dial: the height of its middle, its two rings, the length of an hour mark, its pen, how strongly it shows when fully lit, the size of the hollow
const STAND = { beside: 0.5, off: 0.85, aside: 2.6 };   // where the wanderer stands to reach the hollow: this far to its left or right (the side it comes from), this far from the wall; aside: and this far to that side while the hands are turned, so that it hides nothing of the dial
const EDGE = 2.2;                               // the last stretch of the lantern's light over which the carving fades in
const GLINT = { color: "light-dark(#f2c14e, #ffc24d)", size: 0.12, pace: 2.2, width: 1.5 };   // what glints in the empty hollow (as in the rabbit's trunk): its colour, its size, how fast it twinkles, its pen
const WALL_LIGHT = { color: "light-dark(#fff8e0, #ffe6a8)", strength: 0.2 };   // the lantern's light on the back wall: its colour (the lantern's own) and how strong it is
const WAY = { color: "light-dark(#dfe7ee, #5a6aa0)", wide: 2.5, spread: 1.1, long: 3.4, strength: 0.5 };   // the light that falls in through the door (exitLight in kit.js): its colour by day and by night, its width at the door, how much wider it gets, how far it reaches into the room, how strong it is
const WATCH = { size: 0.15, case: "light-dark(#d9a93f, #e0b455)", face: "light-dark(#fdfcfa, #f1ecdf)", turn: 3 };   // the watch in the wall: half its width, its brass and its pale face (as in characters.js), and how fast its hands turn to another time (the higher, the faster)
const HAND = { color: "light-dark(#e4edff, #8fb0ff)", wide: 0.075, from: 0.3, short: 0.84, long: 1.36, grip: 0.3, settle: 14, knob: 0.085, beat: [0.5, 2.6], third: 1.66, lozenge: [0.075, 0.1] };   // the hands of light on the dial: the torch's blue, the mountain's own light; half their width at the root, where they begin and how far the short and the long one reach (from the dial's middle); how near the pointer must come to take hold of one; how fast a hand that is let go finds its mark (the higher, the faster); knob: the size of the round at each hand's tip, the place to take hold of it; beat: until a hand has first been turned the knobs swell and shrink, to say that they can be: by how much, and how fast. With reduced motion they are simply a little larger; third: how far the third hand reaches, once it is in the dial (the longest: out to the dial's outer ring); lozenge: half the width and half the length of the lozenge at its tip, the place to take hold of it (it lies between the dial's two rings, beyond the long hand's round)
const START = 1.4;                              // once the watch is in the wall: the seconds the hands of light take to grow
const ANSWER = { time: 1.8, still: 1.2, at: 0.14, pen: 3, ink: 0.95 };   // the dial's answer when its hands stand at a time: a ring of light round its rim that swells and fades. time: how long that takes, in seconds; still: with reduced motion it simply shows for this long; at: how far outside the rim it runs; its pen; how strong it gets
const MARKS = 12;                               // the marks on the dial: each hand rests on one of them

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeRoom = (kit) => {
  const { scene, flat, inkLine, lines, circleSegs, exitLight, nearWall, reduceMotion, progress, editable, editing, door, lantern, TIMES } = kit;
  const g = new THREE.Group();
  scene.add(g);
  // the room lies north of the mountain's face, its open side toward the door
  const cx = door.at.x, south = door.at.z - ROOM.behind, north = south - ROOM.deep, hw = ROOM.wide / 2;
  editable({ id: "rock-room", label: "Room behind the door (it follows the door)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, ROOM.tall, ROOM.deep], can: "" });   // lists it in the local map editor; it is moved by moving the door

  /* ---------- floor and walls: flat dark fills ---------- */
  const quad = (pts, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    return new THREE.Mesh(geo, mat);
  };
  // in the map editor the room ends where the rock begins, so it does not stand out of the mountain
  const near = south + (editing ? 0 : ROOM.apron), both = { side: THREE.DoubleSide };
  g.add(
    quad([[cx - hw, 0, near], [cx + hw, 0, near], [cx + hw, 0, north], [cx - hw, 0, north]], flat(FLOOR, both)),
    quad([[cx - hw, 0, north], [cx + hw, 0, north], [cx + hw, ROOM.tall, north], [cx - hw, ROOM.tall, north]], flat(BACK, both)),
    quad([[cx - hw, 0, near], [cx - hw, 0, north], [cx - hw, ROOM.tall, north], [cx - hw, ROOM.tall, near]], flat(SIDE, both)),
    quad([[cx + hw, 0, north], [cx + hw, 0, near], [cx + hw, ROOM.tall, near], [cx + hw, ROOM.tall, north]], flat(SIDE, both)),
  );
  // where they meet, and the beds of the rock, a little uneven: lines that lead toward you are given in short pieces (see pen.js)
  const seams = [], f = 0.02;
  const run = (x0, y0, z0, x1, y1, z1, n) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; seams.push(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, z0 + (z1 - z0) * b); } };
  run(cx - hw, f, north + f, cx + hw, f, north + f, 6);
  for (const s of [-1, 1]) {
    const x = cx + s * (hw - f);
    run(x, 0, north + f, x, ROOM.tall, north + f, 4);
    run(x, f, north, x, f, near, 12);
    BEDS.forEach((y, i) => run(x, y + s * 0.15, north, x, y - s * 0.2 + i * 0.1, near, 12));
  }
  BEDS.forEach((y, i) => run(cx - hw, y - 0.15, north + f, cx + hw, y + 0.15 + (i - 1) * 0.12, north + f, 6));
  const seamInk = inkLine(CARVE, SEAMS.pen, { over: 0.02, wob: 0.8, breaks: 0.25, opacity: SEAMS.dark });
  g.add(lines(seams, seamInk));

  /* ---------- the dial on the back wall ---------- */
  const face = new THREE.Group();
  face.position.set(cx, DIAL.y, north + 0.03);
  g.add(face);
  const marks = [];
  for (let h = 0; h < MARKS; h++) {
    const a = h / MARKS * Math.PI * 2, r0 = DIAL.ring - DIAL.mark * (h % 3 ? 1 : 1.7), r1 = DIAL.ring;
    marks.push(Math.sin(a) * r0, Math.cos(a) * r0, 0, Math.sin(a) * r1, Math.cos(a) * r1, 0);
  }
  const cut = inkLine(CARVE, DIAL.pen, { over: 0, wob: 0.5, opacity: 0 });
  const carving = lines([...circleSegs(DIAL.ring, DIAL.ring, 72), ...circleSegs(DIAL.rim, DIAL.rim, 80), ...circleSegs(DIAL.hollow, DIAL.hollow, 20), ...marks], cut);
  // the hollow at its middle: a round of the dark behind the wall
  const hollow = new THREE.Mesh(new THREE.CircleGeometry(DIAL.hollow, 20), flat(VOID));
  hollow.position.z = -0.005;
  face.add(hollow, carving);
  // what glints in it while it is empty: a small four-pointed star, seen from anywhere in the room
  const s = GLINT.size, glintInk = inkLine(GLINT.color, GLINT.width, { over: 0, wob: 0.2 });
  const glint = lines([-s, 0, 0, s, 0, 0, 0, -s, 0, 0, s, 0, -s * 0.4, -s * 0.4, 0, s * 0.4, s * 0.4, 0, -s * 0.4, s * 0.4, 0, s * 0.4, -s * 0.4, 0], glintInk);
  glint.position.z = 0.02;
  face.add(glint);

  // the watch, once it is in the wall: a brass round, a pale face, two hands
  const W = WATCH.size, watch = new THREE.Group(), ink = flat(kit.SHADE_INK);   // its hands stay dark at night
  const brass = new THREE.Mesh(new THREE.CircleGeometry(W, 24), flat(WATCH.case)), pale = new THREE.Mesh(new THREE.CircleGeometry(W * 0.78, 24), flat(WATCH.face));
  pale.position.z = 0.004;
  watch.add(brass, pale);
  const hands = [0.42, 0.66].map((long) => {
    const pin = new THREE.Group(), finger = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.13, W * long), ink);
    finger.position.y = W * long / 2;
    pin.position.z = 0.008;
    pin.add(finger);
    watch.add(pin);
    return pin;
  });
  watch.position.z = 0.012;
  watch.visible = false;
  face.add(watch);

  // the two hands of light on the great dial: flat strokes from near the middle outward, a little wider at the root
  const beamMat = flat(HAND.color, { transparent: true, opacity: 0.95, side: THREE.DoubleSide });
  const lights = [HAND.short, HAND.long].map((to) => {
    const beam = new THREE.Group();
    beam.add(quad([[-HAND.wide, HAND.from, 0], [HAND.wide, HAND.from, 0], [HAND.wide * 0.35, to, 0], [-HAND.wide * 0.35, to, 0]], beamMat));
    const knob = new THREE.Mesh(new THREE.CircleGeometry(HAND.knob, 16), beamMat);
    knob.position.y = to;
    beam.add(knob);
    beam.userData.knob = knob;
    beam.position.z = 0.01;
    beam.visible = false;
    face.add(beam);
    return beam;
  });
  // the third hand of light, once the third hand is in the dial: the longest, with a lozenge at its tip in place of the round
  {
    const [lw, ll] = HAND.lozenge, to = HAND.third, beam = new THREE.Group(), tip = new THREE.Group();
    beam.add(quad([[-HAND.wide * 0.8, HAND.from, 0], [HAND.wide * 0.8, HAND.from, 0], [HAND.wide * 0.3, to - ll, 0], [-HAND.wide * 0.3, to - ll, 0]], beamMat));
    tip.add(quad([[0, -ll, 0], [lw, 0, 0], [0, ll, 0], [-lw, 0, 0]], beamMat));
    tip.position.y = to - ll;
    beam.add(tip);
    beam.userData.knob = tip;
    beam.position.z = 0.011;
    beam.visible = false;
    face.add(beam);
    lights.push(beam);
  }
  const REACH = [HAND.short, HAND.long, HAND.third - HAND.lozenge[1]];   // how far each hand reaches from the dial's middle (the third: to the middle of its lozenge)
  // the dial's answer: a ring of light just outside its rim
  const ringInk = inkLine(HAND.color, ANSWER.pen, { over: 0, wob: 0.3, opacity: 0 });
  const ring = lines(circleSegs(DIAL.rim + ANSWER.at, DIAL.rim + ANSWER.at, 80), ringInk);
  ring.visible = false;
  face.add(ring);

  /* ---------- light: the lantern's on the back wall, and the door's on the floor ---------- */
  const glowMat = flat(WALL_LIGHT.color, { transparent: true, opacity: 0, depthWrite: false });
  const arch = [];
  for (let j = 0; j <= 24; j++) { const a = (j / 24) * Math.PI, k = 1 + 0.035 * Math.sin(a * 3 + 1.1) + 0.025 * Math.sin(a * 5 + 4); arch.push(new THREE.Vector2(Math.cos(a) * k, Math.sin(a) * k)); }   // half a round, not quite even, like the lantern's light on the ground
  const glow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(arch)), glowMat);
  glow.position.set(cx, 0, north + 0.012);
  glow.renderOrder = -0.75;   // under every line
  g.add(glow);

  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  const way = exit.mesh;   // click it to go out
  g.add(exit.group);
  g.add(nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors: [{ x: cx, wide: WAY.wide }], sides: [[[cx - hw, 0], [cx - hw, ROOM.tall]], [[cx + hw, 0], [cx + hw, ROOM.tall]]], apron: near - south, cut: "rock-dark", ink: CARVE, strength: NEAR_VEIL }));   // where the wall the door is in stands

  /* ---------- what the pointer hits ---------- */
  const dialHit = new THREE.Mesh(new THREE.CircleGeometry(DIAL.rim + 0.3, 16));
  dialHit.position.set(cx, DIAL.y, north + 0.06);
  dialHit.visible = false;
  dialHit.userData.dial = true;
  g.add(dialHit);
  // out on the plain: the dark doorway itself, once the door stands open. It is not in the room's group, which is hidden out there
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 4.6));
  doorway.position.set(cx, 2.3, door.at.z + 0.08);
  doorway.visible = false;
  doorway.userData.doorway = true;
  doorway.updateMatrixWorld(true);

  /* ---------- the watch and the hands ---------- */
  let set = !!progress.dial, since = set ? 1e3 : 0, placing = 0;   // is the watch in the wall, for how many seconds, and how far along it is on its way from the hand (0..1)
  const from = new THREE.Vector3(), home = new THREE.Vector3(0, 0, 0.012);
  const STEP = Math.PI * 2 / MARKS;
  // where a watch's hands stand for an address: the long one on its mark, the short one a little past its own, as on any watch
  const onWatch = ([short, long]) => [(short + long / MARKS) * STEP, long * STEP];
  const time = TIMES[progress.time] ? progress.time : "now";   // the time this game is in: a game saved before there were times is in now
  let third = set && !!progress.dialHand, thirdSince = third ? 1e3 : 0;   // is the third hand in the dial, and for how many seconds
  // the marks the hands of light stand on (short, long, third). The third stands where its time has it, or where it was left
  const rests = [TIMES[time][0], TIMES[time][1], TIMES[time].length > 2 ? TIMES[time][2] : Number.isInteger(progress.dialThird) ? ((progress.dialThird % MARKS) + MARKS) % MARKS : 0];
  const turned = rests.map(m => m * STEP);   // where they are drawn just now (radians, clockwise from straight up)
  const watchTo = onWatch(TIMES[time]), watchNow = [...watchTo];   // where the watch's own hands belong, and where they are just now
  let held = -1;      // the hand of light the pointer holds (0 short, 1 long, 2 the third, -1 none)
  let ready = set;    // the hands of light have grown and can be turned
  let ready3 = third; // and so has the third
  let answer = null;  // seconds since the dial began to answer (null: it does not)
  let touched = false;   // a hand has been turned in this visit: the knobs need not call for it any more
  let beat = 0;       // seconds the knobs have been swelling and shrinking
  // the shorter way round from one angle to another, k of the way
  const toward = (a, b, k) => { let turn = (b - a) % (Math.PI * 2); if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2; return a + turn * k; };
  // where a ray from the lens meets the wall, measured from the dial's middle (null: it misses the wall)
  const wall = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(north + 0.03)), met = new THREE.Vector3();
  const onWall = (ray) => (ray.intersectPlane(wall, met) ? { x: met.x - cx, y: met.y - DIAL.y } : null);
  // how far that spot lies from a hand of light, and which hand it would take hold of (-1: none)
  const farFrom = (p, i) => {
    const to = REACH[i], dx = Math.sin(turned[i]), dy = Math.cos(turned[i]), along = THREE.MathUtils.clamp(p.x * dx + p.y * dy, HAND.from, to);
    return Math.hypot(p.x - dx * along, p.y - dy * along);
  };
  const handAt = (ray) => {
    const p = ready ? onWall(ray) : null;
    if (!p) return -1;
    const d = [farFrom(p, 0), farFrom(p, 1), ready3 ? farFrom(p, 2) : Infinity], least = Math.min(...d);
    if (least > HAND.grip) return -1;
    // where more than one lies under the pointer (one on top of the other, or near the middle), the shortest that reaches as far
    // out as the pointer is taken (to the outer edge of its tip): the short one near the middle, the longer ones further out.
    // The third's lozenge lies wholly beyond the long hand's round, between the dial's two rings, so each tip is a place of its own
    const under = [0, 1, 2].filter(i => d[i] - least < HAND.grip / 3), far = Math.hypot(p.x, p.y);
    return under.find(i => REACH[i] + HAND.knob >= far) ?? under[under.length - 1];
  };
  const show = (dt) => {
    watch.visible = set || placing > 0;
    glint.visible = !watch.visible;
    watch.position.lerpVectors(from, home, set ? 1 : smooth(placing));
    if (set) since += dt;
    // the watch's own hands turn to the time you are in
    hands.forEach((pin, i) => { watchNow[i] = toward(watchNow[i], watchTo[i], reduceMotion ? 1 : 1 - Math.exp(-dt * WATCH.turn)); pin.rotation.z = -watchNow[i]; });
    // the hands of light grow out of the middle once the watch is in; one that is not held finds its mark
    const grown = set ? (reduceMotion ? 1 : smooth(since / START)) : 0;
    ready = grown >= 1;
    if (third) thirdSince += dt;
    const grown3 = third ? Math.min(grown, reduceMotion ? 1 : smooth(thirdSince / START)) : 0;   // the third grows the same way once it is in
    ready3 = grown3 >= 1;
    lights.forEach((beam, i) => {
      const long = i === 2 ? grown3 : grown;
      if (i !== held) turned[i] = toward(turned[i], rests[i] * STEP, reduceMotion ? 1 : 1 - Math.exp(-dt * HAND.settle));
      beam.visible = long > 0.01;
      beam.rotation.z = -turned[i];
      beam.scale.set(1, Math.max(0.01, long), 1);
      beam.userData.knob.scale.setScalar(touched ? 1 : 1 + HAND.beat[0] * (reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(beat * HAND.beat[1] - i)));
    });
    beat += dt;
    // the answer: the ring swells and fades (with reduced motion it simply shows for a moment)
    if (answer !== null) {
      answer += dt;
      const long = reduceMotion ? ANSWER.still : ANSWER.time;
      ring.visible = answer < long;
      ringInk.opacity = ANSWER.ink * (reduceMotion ? 1 : Math.sin(Math.PI * Math.min(1, answer / long)));
      if (answer >= long) answer = null;
    }
  };
  show(0);

  const lit = (x, z) => {
    if (editing) return 1;   // in the map editor the room is shown lit, so that there is something to see
    if (!lantern.held()) return 0;
    const l = lantern.light();
    return l.power * smooth((l.reach - Math.hypot(x - l.x, z - l.z)) / EDGE);
  };

  return {
    group: g,
    meshes: [dialHit, way],   // what can be clicked inside
    doorway,                  // and from outside
    // the ground the walker may stand on, where it comes in, where it stands to reach the hollow, and where the hollow is
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 1.8),
    wings: new THREE.Vector3(cx, 0, south + 1.5),          // just outside the picture's floor: where it steps in from, and out to
    // where it stands to reach the hollow, on its left and on its right: a little to the side, so that the wanderer does not hide it from you
    before: [-1, 1].map(s => new THREE.Vector3(cx + s * STAND.beside, 0, north + STAND.off)),
    aside: [-1, 1].map(s => new THREE.Vector3(cx + s * STAND.aside, 0, north + STAND.off)),   // further to that side: where it stands while the hands are turned
    view: { x: cx, z: north },                             // what the lens comes close to meanwhile: the foot of the dial
    hollow: new THREE.Vector3(cx, DIAL.y, north + 0.05),
    hasWatch: () => set,
    // the third hand: is it in the dial; set it in (its hand of light grows); the mark it stands on (to be saved)
    hasHand: () => third,
    setHand: () => { third = true; thirdSince = 0; touched = false; },
    thirdAt: () => rests[2],
    // the watch on its way from the hand into the hollow: k 0..1, at: where the hand holds it (in the world)
    place: (k, at) => { placing = k; if (at) from.copy(face.worldToLocal(at.clone())); },
    // it is in: the hands of light grow
    start: () => { set = true; since = 0; placing = 0; },
    /* the hands of light. ray: the line from the lens through the pointer (a THREE.Ray).
       over(ray): is a hand under the pointer; grab(ray): take hold of it (true if there was one); dragTo(ray): turn the held
       hand toward the pointer; drop(): let go: it comes to rest on the nearest mark. Returns the marks the hands then stand on:
       short, long, and the third's once it is in the dial */
    over: (ray) => handAt(ray) >= 0,
    grab: (ray) => { held = handAt(ray); if (held >= 0) touched = true; return held >= 0; },
    dragTo: (ray) => { const p = held >= 0 ? onWall(ray) : null; if (p && Math.hypot(p.x, p.y) > 0.05) turned[held] = Math.atan2(p.x, p.y); },
    drop: () => {
      if (held >= 0) rests[held] = ((Math.round(turned[held] / STEP) % MARKS) + MARKS) % MARKS;
      held = -1;
      return third ? [...rests] : rests.slice(0, 2);
    },
    // the hands stand at a time, and the plain outside is that time's now (scene.js): the dial answers, the watch's hands turn to it
    arrive: (id) => { const to = onWatch(TIMES[id]); watchTo[0] = to[0]; watchTo[1] = to[1]; answer = 0; },
    // every frame, while you are in the room
    frame: (dt, t) => {
      doorway.userData.off = !door.isOpen();
      if (!g.visible) return;
      exit.frame(t);
      const k = lit(cx, north);
      cut.opacity = k * DIAL.ink;
      carving.visible = k > 0.01;
      seamInk.opacity = SEAMS.dark + SEAMS.lit * k;
      glintInk.opacity = reduceMotion ? 0.9 : 0.6 + 0.35 * Math.sin(t * GLINT.pace);
      // the lantern's light on the back wall: half a round, as wide as its light reaches the wall
      const l = lantern.light(), far = l.z - north, r = lantern.held() && far < l.reach ? Math.sqrt(l.reach * l.reach - far * far) : 0;
      glow.visible = r > 0.05 && l.power > 0.01;
      glow.position.x = THREE.MathUtils.clamp(l.x, cx - hw, cx + hw);
      glow.scale.set(Math.max(0.01, r), Math.max(0.01, r), 1);
      glowMat.opacity = WALL_LIGHT.strength * l.power;
      show(dt);
    },
  };
};
