/* ------------------------------------------------------------------
   ROOM — what lies behind the door in the rock.

   One small, bare room cut into the mountain, drawn like a stage: a
   floor, a back wall and two side walls, open toward you. It is dark.
   What shows is what the carried lantern lights: the seams of the rock
   and, on the back wall, a great dial with twelve marks and no hands.
   At the dial's middle is a hollow the size of the pocket watch, and
   something glints in it.

   Set into the hollow, the watch runs: its hands leave five past
   twelve for the hour it really is on the visitor's own clock, and one
   line of light on the great dial points to that hour, as the single
   hand in Ajal's face does. Nothing is sent anywhere: the page only
   looks at the time.

   A pale patch on the floor is the light that falls in through the
   door: that is the way out.

   The room follows the door (the map editor moves that along the wall).
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const ROOM = { wide: 12, deep: 9, tall: 11, behind: 4, apron: 14 };   // the room: its width, its depth, the height of its walls, how much rock lies between it and the mountain's face, and how far the floor runs on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.75, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the open side
// the room's own colours. It is as dark by day as by night, so the two values of each pair are close
const VOID = "rock-dark";                        // the dark around the room: the token the page behind it has too (.inside in styles.css)
const FLOOR = "light-dark(#3a3f5a, #2b3152)";
const BACK = "light-dark(#343a57, #262c4d)";
const SIDE = "light-dark(#2a2f49, #1e2342)";
const CARVE = "light-dark(#c9cde0, #b9bfdc)";   // the pale line of everything cut into the rock, as lamplight catches it
const SEAMS = { pen: 1.6, dark: 0.16, lit: 0.6 };   // the lines where floor and walls meet and the beds of the rock: their pen, how much shows in the dark, how much more by the lantern
const BEDS = [2.9, 5.6, 8.4];                   // heights of the lines between the beds of rock on the walls
const DIAL = { y: 1.75, ring: 1.45, rim: 1.66, mark: 0.2, pen: 2.2, ink: 0.92, hollow: 0.2 };   // the dial: the height of its middle, its two rings, the length of an hour mark, its pen, how strongly it shows when fully lit, the size of the hollow
const STAND = { beside: 0.5, off: 0.85 };       // where the wanderer stands to reach the hollow: this far to the left of it, this far from the wall
const EDGE = 2.2;                               // the last stretch of the lantern's light over which the carving fades in
const GLINT = { color: "light-dark(#f2c14e, #ffc24d)", size: 0.12, pace: 2.2, width: 1.5 };   // what glints in the empty hollow (as in the rabbit's trunk): its colour, its size, how fast it twinkles, its pen
const WALL_LIGHT = { color: "light-dark(#fff8e0, #ffe6a8)", strength: 0.2 };   // the lantern's light on the back wall: its colour (the lantern's own) and how strong it is
const WAY = { color: "light-dark(#dfe7ee, #5a6aa0)", wide: 2.5, spread: 1.1, long: 3.2, strength: 0.42 };   // the light that falls in through the door: its colour by day and by night, its width at the door, how much wider it gets, how far it reaches into the room, how strong it is
const WATCH = { size: 0.15, case: "light-dark(#d9a93f, #e0b455)", face: "light-dark(#fdfcfa, #f1ecdf)", stopped: [0.044, Math.PI / 6] };   // the watch in the wall: half its width, its brass and its pale face (as in characters.js), and where its hands stand before it runs: five past twelve (hour hand, minute hand; radians, clockwise)
const HAND = { color: "light-dark(#e4edff, #8fb0ff)", wide: 0.075, from: 0.3, to: 1.36 };   // the line of light on the dial: the torch's blue, the mountain's own light; half its width at the middle, where it begins and ends (from the dial's middle)
const START = { hands: 1.2, light: 1.4 };       // once the watch is in the wall: the seconds its hands take to find the hour, and the seconds the line of light takes to grow

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeRoom = (kit) => {
  const { scene, flat, inkLine, lines, circleSegs, reduceMotion, progress, editable, editing, door, lantern } = kit;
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
  for (let h = 0; h < 12; h++) {
    const a = h / 12 * Math.PI * 2, r0 = DIAL.ring - DIAL.mark * (h % 3 ? 1 : 1.7), r1 = DIAL.ring;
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

  // the line of light on the great dial: a flat stroke from near the middle to the ring, a little wider at its root
  const beam = new THREE.Group(), beamMat = flat(HAND.color, { transparent: true, opacity: 0.95 });
  const stroke = quad([[-HAND.wide, HAND.from, 0], [HAND.wide, HAND.from, 0], [HAND.wide * 0.35, HAND.to, 0], [-HAND.wide * 0.35, HAND.to, 0]], beamMat);
  stroke.material.side = THREE.DoubleSide;
  beam.add(stroke);
  beam.position.z = 0.01;
  beam.visible = false;
  face.add(beam);

  /* ---------- light: the lantern's on the back wall, and the door's on the floor ---------- */
  const glowMat = flat(WALL_LIGHT.color, { transparent: true, opacity: 0, depthWrite: false });
  const arch = [];
  for (let j = 0; j <= 24; j++) { const a = (j / 24) * Math.PI, k = 1 + 0.035 * Math.sin(a * 3 + 1.1) + 0.025 * Math.sin(a * 5 + 4); arch.push(new THREE.Vector2(Math.cos(a) * k, Math.sin(a) * k)); }   // half a round, not quite even, like the lantern's light on the ground
  const glow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(arch)), glowMat);
  glow.position.set(cx, 0, north + 0.012);
  glow.renderOrder = -0.75;   // under every line
  g.add(glow);

  const wayMat = flat(WAY.color, { transparent: true, opacity: WAY.strength, depthWrite: false, side: THREE.DoubleSide });
  const d = WAY.wide / 2, wayNorth = south - WAY.long;
  const way = quad([[cx - d, 0.015, south - 0.3], [cx + d, 0.015, south - 0.3], [cx + d + WAY.spread, 0.015, wayNorth], [cx - d - WAY.spread, 0.015, wayNorth]], wayMat);
  way.renderOrder = -0.76;
  way.userData.way = true;   // click it to go out
  g.add(way);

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

  /* ---------- the clock ---------- */
  let set = !!progress.dial, since = set ? 1e3 : 0, placing = 0;   // is the watch in the wall, for how many seconds, and how far along it is on its way from the hand (0..1)
  const from = new THREE.Vector3(), home = new THREE.Vector3(0, 0, 0.012);
  const tell = () => {
    const now = new Date(), m = now.getMinutes() + now.getSeconds() / 60, h = (now.getHours() % 12) + m / 60;
    return [h / 12 * Math.PI * 2, m / 60 * Math.PI * 2];
  };
  // the shorter way round from one angle to another, k of the way
  const toward = (a, b, k) => { let turn = (b - a) % (Math.PI * 2); if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2; return a + turn * k; };
  const show = (dt) => {
    watch.visible = set || placing > 0;
    glint.visible = !watch.visible;
    if (!watch.visible) { beam.visible = false; return; }
    if (set) since += dt;
    const [hour, minute] = tell(), k = set ? (reduceMotion ? 1 : smooth(since / START.hands)) : 0;
    hands[0].rotation.z = -toward(WATCH.stopped[0], hour, k);
    hands[1].rotation.z = -toward(WATCH.stopped[1], minute, k);
    watch.position.lerpVectors(from, home, set ? 1 : smooth(placing));
    // the line of light grows out of the middle once the hands have found the hour, and from then on points to it
    const grown = set ? (reduceMotion ? 1 : smooth((since - START.hands) / START.light)) : 0;
    beam.visible = grown > 0.01;
    beam.rotation.z = -hour;
    beam.scale.set(1, Math.max(0.01, grown), 1);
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
    before: new THREE.Vector3(cx - STAND.beside, 0, north + STAND.off),   // a little to the left of the hollow, so that the wanderer does not hide it from you
    hollow: new THREE.Vector3(cx, DIAL.y, north + 0.05),
    hasWatch: () => set,
    // the watch on its way from the hand into the hollow: k 0..1, at: where the hand holds it (in the world)
    place: (k, at) => { placing = k; if (at) from.copy(face.worldToLocal(at.clone())); },
    // it is in: from now on it runs
    start: () => { set = true; since = 0; placing = 0; },
    // every frame, while you are in the room
    frame: (dt, t) => {
      doorway.userData.off = !door.isOpen();
      if (!g.visible) return;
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
