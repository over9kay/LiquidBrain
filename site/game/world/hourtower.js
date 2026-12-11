/* ------------------------------------------------------------------
   HOUR TOWER — the hour tower in the middle of the Ring of Hours, as
   far as it is open: its middle floor in every time, and long ago
   its stairs, its doorway and its drawbridge.

   Seen from outside long ago the tower is whole (world/hourgarden.js
   draws that). Everything else is drawn here. Now and far ahead the
   tower is a stump: its wall is broken away down to the middle floor
   on the lens's side and still stands behind it, higher toward the
   north, so that the floor lies open to the eye like a stage. In the
   east of its wall is the window the giant's bough reaches far ahead
   (world/hourseed.js): that is the one way onto this floor then. The
   stairs are gone, above and below.

   On the floor stands the tower's own sundial (world/hourdial.js).
   Whoever turns it stays on this floor in the other time. Long ago
   the tower is whole around the wanderer then: it is drawn cut open,
   with only the wall behind, so that the wanderer is seen.

   Long ago the tower has its stairs. Both wind along the inside of
   the wall. One leads from the west of the middle floor down round
   the south-west to a small floor inside the doorway, in the south.
   On the wall there hangs a wheel: a click on it lets the drawbridge
   down over the pool (scene.js, "the Ring of Hours"), and it stays
   down long ago for good: from then on the tower is walked into from
   the garden. The other stair leads from the west of the middle
   floor up round the north-west to a landing before the top door, in
   the north. That door is shut: over it are four round places for
   signs, all empty (the next step).

   Built bare, with the tools of world/hourring.js.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely. Directions round the tower are in degrees: 0 east, 90 south (toward the lens), 180 west, 270 north */
const FLOOR = 7;       // how high the middle floor lies
const WALL = 0.8;      // how thick the tower's wall is
const SIDES = 20;      // with how many flat sides the tower is drawn here
const PIECE = 6;       // the wall stops the walker in pieces of so many degrees each
const WINDOW = 3;      // the window in the east of the wall, which is walked through: how tall it is (it is as wide as one of the tower's sides)
// how tall the wall still stands behind the floor, at its highest (in the north), in each time; and how ragged its
// top is (0: a clean slant; more: each piece of wall stands up to so much lower than the slant)
const STANDS = { then: [16, 0], now: [15, 2.6], ahead: [17, 3.4] };
const SLANT = 0.8;     // how soon the wall's top comes down to the floor toward the lens (more: more of the round lies open)
const STONE = { now: "ochre-dk", ahead: "peach" };   // what lies on the floor now and far ahead: sand, bare rock (long ago it is the tower's own stone)
// long ago, the stairs. They wind along the inside of the wall, each WELL wide. door: from where to where the doorway
// and the small floor inside it lie (the doorway is one side of the tower, the one that faces south); down: the stair
// from that floor up to the middle floor; up: the stair from the middle floor on up; land: to where the landing at
// its top reaches; rise: how much higher than the middle floor that landing lies; steps: how many steps each stair has
const WELL = 1.8;
const STAIRS = { door: [81, 99], down: [99, 189], up: [207, 261], land: 279, rise: 4, steps: [10, 6] };
const RAIL = 0.2;      // the stairs' inner edge holds whoever walks there: so wide is the edge that cannot be stepped over (nothing is drawn for it but the floor's own side)
// the top door, in the wall behind the landing: its width and height; the round places for signs over it: how many,
// how big, how far apart, and how far over the door they sit
const TOPDOOR = { size: [1.7, 2.9], signs: 4, sign: 0.22, apart: 0.62, over: 0.55 };
// the wheel that lets the drawbridge down, on the wall inside the doorway: where it hangs (x, height), its radius and
// its thickness, how many spokes it has, and where the wanderer stands to turn it (x, z)
const WHEEL = { at: [-0.55, 2.75], r: 0.5, thick: 0.07, spokes: 4, stand: [0.25, 5.3] };
// the drawbridge: its width, how far it reaches when it lies down (from the tower's wall over the pool's rim), its
// thickness, how many seconds it takes to come down, and how tall the piece is that is drawn of it from inside while
// it is still up (the rest is cut away like the wall, or it would hide the doorway)
export const BRIDGE = { wide: 3.4, long: 14.1, thick: 0.14, falls: 2.4, stub: 0.45 };

export const layTower = (looks, makeHourDial) => {
  const { kit, plan: P } = looks.always, { flat, shaded, hollow } = kit;
  const stone = [flat("lav-lt"), shaded("lav")], r1 = P.tower, r0 = P.tower - WALL;
  const half = 180 / SIDES, wide = r1 * Math.sin(Math.PI / SIDES) * 2;   // half the window's width as an angle (the sides are laid so that one of them faces due east), and its width

  /* the tower's wall as it is seen from the lens: whole from the ground up to the floor, and above the floor only where it
     still stands. north: how tall at its highest; ragged: how uneven its top; seed: a number that lays the breaks;
     caps: { side: height } for sides that are cut lower than that */
  const shell = (north, ragged, seed, caps = {}) => {
    const pale = [], dim = [], at = (a, r, y) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    // a flat face of four corners, turned to face `out`; the pale ones are the tops and what faces the lens
    const quad = (p, q, s, t, out) => {
      const normal = new THREE.Vector3().subVectors(q, p).cross(new THREE.Vector3().subVectors(s, p)).normalize();
      const turned = normal.dot(out) < 0, corners = turned ? [p, t, s, q] : [p, q, s, t];
      if (turned) normal.negate();
      const into = normal.y > 0.5 || normal.z > 0.3 ? pale : dim;
      for (const i of [0, 1, 2, 0, 2, 3]) into.push(...corners[i].toArray());
    };
    const tops = Array.from({ length: SIDES }, (_, i) => {
      const mid = i / SIDES * Math.PI * 2, slant = THREE.MathUtils.clamp(0.5 - Math.sin(mid) * SLANT, 0, 1);
      return slant === 0 ? FLOOR : Math.max(FLOOR, FLOOR + (north - FLOOR) * slant - (i === 0 ? 0 : kit.hash(i, seed, 91) * ragged));   // (the side with the window in it is not broken lower)
    });
    if (tops[0] <= FLOOR + WINDOW) tops[0] = FLOOR;   // (where the wall does not reach over the window's head, that side is broken away to the floor)
    for (const i of Object.keys(caps)) tops[i] = Math.min(tops[i], caps[i]);   // (sides that are cut lower still: beside a stair that leads down)
    for (let i = 0; i < SIDES; i++) {
      const a = (i - 0.5) / SIDES * Math.PI * 2, b = (i + 0.5) / SIDES * Math.PI * 2, mid = (a + b) / 2, out = at(mid, 1, 0), top = tops[i], next = tops[(i + 1) % SIDES];
      const gap = i === 0 && top > FLOOR;   // the window is in this side, the one that faces east
      // outside: from the ground up; inside: from the floor up. Where the window is, only from over its head
      for (const [r, from, face] of [[r1, 0, out], [r0, FLOOR, out.clone().negate()]]) {
        if (gap) { if (r === r1) quad(at(a, r, 0), at(b, r, 0), at(b, r, FLOOR), at(a, r, FLOOR), face); quad(at(a, r, FLOOR + WINDOW), at(b, r, FLOOR + WINDOW), at(b, r, top), at(a, r, top), face); }
        else if (top > from) quad(at(a, r, from), at(b, r, from), at(b, r, top), at(a, r, top), face);
      }
      quad(at(a, r0, top), at(b, r0, top), at(b, r1, top), at(a, r1, top), new THREE.Vector3(0, 1, 0));   // the top of this piece of wall
      if (gap) {   // the window's sill, its head and its two sides, through the wall's thickness
        quad(at(a, r0, FLOOR), at(b, r0, FLOOR), at(b, r1, FLOOR), at(a, r1, FLOOR), new THREE.Vector3(0, 1, 0));
        quad(at(a, r0, FLOOR + WINDOW), at(b, r0, FLOOR + WINDOW), at(b, r1, FLOOR + WINDOW), at(a, r1, FLOOR + WINDOW), new THREE.Vector3(0, -1, 0));
        for (const [t, way] of [[a, 1], [b, -1]]) quad(at(t, r0, FLOOR), at(t, r1, FLOOR), at(t, r1, FLOOR + WINDOW), at(t, r0, FLOOR + WINDOW), new THREE.Vector3(-Math.sin(t), 0, Math.cos(t)).multiplyScalar(way));
      }
      // where the next piece is lower or higher, the cut between them shows
      if (Math.abs(next - top) > 0.01) { const side = new THREE.Vector3(-Math.sin(b), 0, Math.cos(b)).multiplyScalar(next < top ? 1 : -1), lo = Math.min(top, next), hi = Math.max(top, next); quad(at(b, r0, lo), at(b, r1, lo), at(b, r1, hi), at(b, r0, hi), side); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([...pale, ...dim], 3));
    geo.addGroup(0, pale.length / 3, 0);
    geo.addGroup(pale.length / 3, dim.length / 3, 1);
    geo.computeVertexNormals();
    return geo;
  };
  const round = Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * Math.PI * 2) * r1, Math.sin(i / 12 * Math.PI * 2) * r1]);
  const floor = { south: r1, top: FLOOR };   // (the tower and what stands on its floor sink away before the lens together, and not under whoever is up there)
  // the open tower of one time: its wall, its floor, the wall as what cannot be walked through (but for the window)
  const open = (b, look, seed) => {
    const [north, ragged] = STANDS[look];
    const s = b.stand(0, 0, 0, [[shell(north, ragged, seed), stone]], round, north, { blocks: false, floor });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(r0 + 0.02, SIDES).rotateX(-Math.PI / 2).rotateY(Math.PI / SIDES).translate(0, FLOOR, 0), flat(STONE[look]));
    s.add(ground);
    // (in many short pieces: the walker is stopped by upright boxes, and a long bowed piece's box would reach far in over the floor)
    for (let a = half; a < 360 - half - 1e-6; a += PIECE) b.block(a, Math.min(a + PIECE, 360 - half), P.tower - WALL / 2, WALL);
    b.height((x, z) => Math.hypot(x, z) <= r0 ? FLOOR : 0);
  };
  const shut = (b) => b.shut(r0, -wide / 2, r1 + 0.2, wide / 2);   // the window, where nothing leads to it: nobody steps out of it

  open(looks.ahead, "ahead", 3);
  shut(looks.ahead.when((state) => !state.seed));
  open(looks.now, "now", 5);
  shut(looks.now);

  /* ---------- long ago: the tower whole inside. What is walked on and what stops the walker is there whenever it is
     long ago; what is drawn of it only while the wanderer is inside (from outside world/hourgarden.js draws the tower whole) ---------- */
  const then = looks.then, within = then.when((state) => state.within), S = STAIRS, inner = r0 - WELL, mid = r0 - WELL / 2, landing = FLOOR + S.rise;
  const turnOf = (x, z) => (THREE.MathUtils.radToDeg(Math.atan2(z, x)) + 360) % 360;   // which way a spot lies from the middle, in degrees
  const climb = (a, [from, to], low, high) => low + (high - low) * THREE.MathUtils.clamp((a - from) / (to - from), 0, 1);
  then.height((x, z) => {
    const r = Math.hypot(x, z);
    if (r > r0) return 0;          // (the doorway through the wall, and outside)
    if (r < inner) return FLOOR;   // the middle floor
    const a = turnOf(x, z);
    return a >= S.door[0] && a < S.door[1] ? 0 : a >= S.down[0] && a < S.down[1] ? climb(a, S.down, 0, FLOOR)
      : a >= S.up[0] && a < S.up[1] ? climb(a, S.up, FLOOR, landing) : a >= S.up[1] && a < S.land ? landing : FLOOR;
  });
  // the wall all round, but for the doorway; the doorway itself while the drawbridge is up
  for (let a = S.door[1]; a < S.door[0] + 360 - 1e-6; a += PIECE) then.block(a, Math.min(a + PIECE, S.door[0] + 360), P.tower - WALL / 2, WALL);
  then.when((state) => !state.bridge).shut(-wide / 2, r0 - 0.2, wide / 2, r1 + 0.3);
  // the inner edge of the stairs and of the two floors at their ends, and the two straight edges where a floor ends high over another
  const rail = (from, to) => { for (let a = from; a < to - 1e-6; a += PIECE) then.block(a, Math.min(a + PIECE, to), inner - RAIL / 2, RAIL); };
  rail(S.door[0], S.down[1]);
  rail(S.up[0], S.land);
  then.block(S.door[0] - 0.5, S.door[0] + 0.5, mid, WELL);
  then.block(S.land - 0.5, S.land + 0.5, mid, WELL);

  // drawn: the wall, cut lower beside the stair that leads down and away at the doorway
  const each = 360 / SIDES, caps = { [Math.round((S.door[0] + S.door[1]) / 2 / each)]: 0 };   // (a side's number is the way it faces, in sides)
  for (let i = Math.ceil(S.down[0] / each); i <= Math.floor(S.down[1] / each); i++) caps[i] = climb((i - 0.5) * each, S.down, 0, FLOOR);
  within.stand(0, 0, 0, [[shell(STANDS.then[0], STANDS.then[1], 0, caps), stone]], round, STANDS.then[0], { blocks: false, floor });
  // the middle floor: a drum in the middle, and the ring along the wall where no stair runs
  const solid = { blocks: false, floor, piece: each };
  within.stand(0, 0, 0, [[new THREE.CylinderGeometry(inner, inner, FLOOR, 40).translate(0, FLOOR / 2, 0), [stone[1], stone[0], stone[1]]]], round, FLOOR, { blocks: false, floor });
  within.arc(S.land, S.door[0] + 360, mid, WELL, FLOOR, stone, solid);
  within.arc(S.down[1], S.up[0], mid, WELL, FLOOR, stone, solid);
  // the stairs, step by step, and the landing; the small floor inside the doorway, out through the wall
  const flight = ([from, to], low, high, steps) => { for (let i = 0; i < steps; i++) within.arc(from + (to - from) * i / steps, from + (to - from) * (i + 1) / steps, mid, WELL, low + (high - low) * (i + 1) / steps, stone, solid); };
  flight(S.down, 0, FLOOR, S.steps[0]);
  flight(S.up, FLOOR, landing, S.steps[1]);
  within.arc(S.up[1], S.land, mid, WELL, landing, stone, solid);
  within.arc(S.door[0], S.door[1], (inner + r1) / 2, r1 - inner, 0.08, stone, { blocks: false, piece: each });
  // the top door in the wall behind the landing, shut, and over it the round places for signs, empty
  const T = TOPDOOR, back = -(r0 * Math.cos(Math.PI / SIDES)) + 0.03, door = new THREE.PlaneGeometry(...T.size).translate(0, landing + T.size[1] / 2, back);
  const shown = new THREE.Group();
  shown.add(new THREE.Mesh(door, shaded("lav")), kit.lines(within.edges(door), within.firm));
  for (let i = 0; i < T.signs; i++) {
    const place = new THREE.Mesh(new THREE.CircleGeometry(T.sign, 14), hollow("lav"));
    place.position.set((i - (T.signs - 1) / 2) * T.apart, landing + T.size[1] + T.over, back);
    shown.add(place);
  }
  // the wheel on the wall inside the doorway, and the shape that is clicked for it
  const W = WHEEL, wz = Math.sqrt(inner * inner - W.at[0] * W.at[0]) + W.thick + 0.03, spokes = [];
  for (let i = 0; i < W.spokes; i++) { const a = i / W.spokes * Math.PI; spokes.push(W.at[0] - Math.cos(a) * W.r, W.at[1] - Math.sin(a) * W.r, wz, W.at[0] + Math.cos(a) * W.r, W.at[1] + Math.sin(a) * W.r, wz); }
  for (let i = 0; i < 18; i++) for (const r of [W.r - W.thick, W.r + W.thick]) { const p = (k) => [W.at[0] + Math.cos(k / 18 * Math.PI * 2) * r, W.at[1] + Math.sin(k / 18 * Math.PI * 2) * r, wz]; spokes.push(...p(i), ...p(i + 1)); }   // (its rim's two edges)
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(W.r, W.thick, 6, 18).translate(W.at[0], W.at[1], wz), flat("lav-lt"));
  shown.add(wheel, kit.lines(spokes, within.firm));
  within.group.add(shown);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(W.r * 3, W.r * 3, 0.5).translate(W.at[0], W.at[1], wz));
  grip.visible = false;
  within.hit(grip, "hourwinch");

  /* ---------- long ago: the drawbridge. Up: a board that stands before the doorway (seen from inside, only its foot is
     drawn). Down: it lies over the pool, and its two edges hold whoever walks on it ---------- */
  const D = BRIDGE, hinge = r1 + 0.1, board = (tall) => new THREE.BoxGeometry(D.wide, tall, D.thick).translate(0, tall / 2, hinge + D.thick / 2);
  const faces = [stone[1], stone[1], stone[0], stone[1], stone[0], stone[1]];
  const lay = (b, geo) => { const m = new THREE.Group(); m.add(new THREE.Mesh(geo, faces), kit.lines(b.edges(geo), b.firm)); b.group.add(m); return m; };
  lay(then.when((state) => !state.bridge && !state.within), board(D.long));
  lay(within.when((state) => !state.bridge), board(D.stub));
  const down = then.when((state) => state.bridge), deck = lay(down, new THREE.BoxGeometry(D.wide, D.thick, D.long).translate(0, D.thick / 2 + 0.02, D.long / 2));
  deck.position.z = hinge;   // (it turns about its foot: upright it stands before the doorway, lying it reaches over the pool's rim)
  down.shut(D.wide / 2, r1 - 0.1, D.wide / 2 + RAIL, hinge + D.long);
  down.shut(-D.wide / 2 - RAIL, r1 - 0.1, -D.wide / 2, hinge + D.long);
  let falling = 0;   // the seconds left until the drawbridge lies down, while it is coming down

  const spot = new THREE.Vector3();

  /* ---------- the sundial on the floor, there in every time ---------- */
  const dial = makeHourDial(looks.always, [0, 0], { name: "tower", on: FLOOR, floor });

  return {
    dial,
    top: FLOOR,
    within: (x, z) => { looks.always.group.worldToLocal(spot.set(x, 0, z)); return Math.hypot(spot.x, spot.z) <= r1; },   // is this spot of the plain inside the tower?
    floor: looks.always.world(1, 0, 3.1),   // a place on its floor, by the sundial (for the debug window)
    wheel: { stand: then.world(W.stand[0], 0, W.stand[1]) },   // where the wanderer stands to turn the wheel that lets the drawbridge down
    doorway: then.world(0, 0, hinge + D.long + 2),             // a place before the drawbridge's far end, and one on the landing before the top door (for the debug window)
    landing: then.world(0, 0, -mid),
    fall: () => { falling = kit.reduceMotion ? 0 : D.falls; deck.rotation.x = falling ? -Math.PI / 2 : 0; },   // the drawbridge comes down (with reduced motion it simply lies there)
    // every frame: the drawbridge on its way down, slowly at first and then faster, as a thing that falls
    frame: (dt) => {
      if (!falling) return;
      falling = Math.max(0, falling - dt);
      const k = 1 - falling / D.falls;
      deck.rotation.x = -Math.PI / 2 * (1 - k * k);
    },
  };
};
