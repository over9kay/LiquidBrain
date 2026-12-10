/* ------------------------------------------------------------------
   HOUR TOWER — the hour tower in the middle of the Ring of Hours, as
   far as it is open: its middle floor, in every time.

   Seen from outside long ago the tower is whole and shut
   (world/hourgarden.js draws that). Everything else is drawn here.
   Now and far ahead the tower is a stump: its wall is broken away
   down to the middle floor on the lens's side and still stands
   behind it, higher toward the north, so that the floor lies open to
   the eye like a stage. In the east of its wall is the window the
   giant's bough reaches far ahead (world/hourseed.js): that is the
   one way onto this floor. The stairs are gone, above and below.

   On the floor stands the tower's own sundial (world/hourdial.js).
   Whoever turns it stays on this floor in the other time. Long ago
   the tower is whole around the wanderer then: it is drawn cut open,
   with only the wall behind the floor, so that the wanderer is seen.
   There is no way off the floor long ago or now yet (the stairs and
   the drawbridge are the next step): the dial turns the time back.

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
const STONE = { then: "paper", now: "ochre-dk", ahead: "peach" };   // what lies on the floor in each time: paving, sand, bare rock

export const layTower = (looks, makeHourDial) => {
  const { kit, plan: P } = looks.always, { flat, shaded } = kit;
  const stone = [flat("lav-lt"), shaded("lav")], r1 = P.tower, r0 = P.tower - WALL;
  const half = 180 / SIDES, wide = r1 * Math.sin(Math.PI / SIDES) * 2;   // half the window's width as an angle (the sides are laid so that one of them faces due east), and its width

  /* the tower's wall as it is seen from the lens: whole from the ground up to the floor, and above the floor only where it
     still stands. north: how tall at its highest; ragged: how uneven its top; seed: a number that lays the breaks */
  const shell = (north, ragged, seed) => {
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
  const within = looks.then.when((state) => state.within);   // long ago, only while the wanderer stands on the floor: the tower drawn cut open
  open(within, "then", 0);
  shut(within);

  const spot = new THREE.Vector3();

  /* ---------- the sundial on the floor, there in every time ---------- */
  const dial = makeHourDial(looks.always, [0, 0], { name: "tower", on: FLOOR, floor });

  return {
    dial,
    top: FLOOR,
    within: (x, z) => { looks.always.group.worldToLocal(spot.set(x, 0, z)); return Math.hypot(spot.x, spot.z) <= r1; },   // is this spot of the plain inside the tower?
    floor: looks.always.world(1, 0, 3.1),   // a place on its floor, by the sundial (for the debug window)
  };
};
