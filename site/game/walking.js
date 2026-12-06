/* ------------------------------------------------------------------
   WALKING — how the walker gets from where it stands to where you
   clicked: straight there, pushed out of whatever stands in the way,
   and round it along its corners when it gets stuck.

   makeWalking() is called once by scene.js with the walker and the
   things that can't be walked through (each has a box on the ground).
------------------------------------------------------------------- */
import { THREE, WORLD } from "./kit.js";
import { progress } from "./progress.js";

const WALK_SPEED = 3.3;    // units per second: a calm walk, about three and a half of the wanderer's steps (STRIDE in characters.js)
const R = 0.45;            // walker radius
/* flying (the wind's runes stand in the front stone, see scene.js): the wanderer spreads its cape and rides the air just above
   the sand (FLIGHT in characters.js). In the air it has weight: it pulls away hard and gathers speed for as long as it keeps
   going, it comes round in a curve instead of turning on the spot, and it has to slow down before the place it is heading for.
   A stop spends the speed it had, and so does a sharp turn: only what carries it toward its goal is kept.
   Its speed has two parts. Up to its max speed it pulls hard. Past that it still gains for as long as it flies on, every
   second a little less than the one before, until the hard cap. `npm run check:flight` holds the flight to these numbers */
const FLIGHT = {
  top: 5,          // its max speed, in walking speeds: five times a walk
  reach: 3,        // the seconds of unbroken flight it takes from standing to its max speed
  cap: 8,          // the hard cap, in walking speeds: however long it flies, it is never faster than this
  beyond: 27,      // the seconds of unbroken flight it takes from its max speed to the hard cap
  pull: 2.5,       // how it gets to its max speed: 1 = evenly all the way, more = hardest off the mark and ever less after (at 2.5 it passes a walk's pace within a third of a second)
  fade: 3,         // how the gains past its max speed shrink: near 0 = evenly up to the cap, more = most of them soon and the last of them very slowly (at 3, a third of the way is done after 3 seconds and two thirds after 9)
  brake: 23,       // how hard it brakes before its goal, and when it is carried the wrong way, in units a second, per second: from its max speed that takes about six units, from the hard cap about fifteen. Sent to a place nearer than it can stop in, it brakes as hard as it takes
  crawl: 0.9,      // it never comes in to its goal slower than this (units a second)
  led: 4,          // while the pointer is held down, the place it heads for is carried along ahead of it, so it need not be able to stop there: it brakes as if that place lay this many times as far. Held close before the figure it still flies slowly; from about four units off it can reach the hard cap
  swing: 3.2,      // turning: how quickly it stops drifting the way it was going before (per second). Lower = wider curves
  pass: 1,         // a corner on its way round something counts as passed once it is this near
  sight: [4, 1.2], // it sees what stands in its way before it gets there and sets out round it in good time: from this many units off at the least, and from as far as it flies in this many seconds
};
const MAX_SPEED = FLIGHT.top * WALK_SPEED, CAP_SPEED = FLIGHT.cap * WALK_SPEED;
const clamp = THREE.MathUtils.clamp;
// how far along a pace is from a walk's to the flight's max speed, 0..1 (the figure and the sand it raises go by this)
const swiftness = (pace) => clamp((pace - WALK_SPEED) / (MAX_SPEED - WALK_SPEED), 0, 1);
// and how far past its max speed it is, toward the hard cap, 0..1 (what tells of great speed goes by this: see `rush` in scene.js)
const rushOf = (pace) => clamp((pace - MAX_SPEED) / (CAP_SPEED - MAX_SPEED), 0, 1);

/* the speed of an unbroken flight (units a second) `t` seconds after it set off from standing. Past its max speed the gains die
   away like an echo (FLIGHT.fade) and end at the cap. The pull up to its max speed ends on the very gain the second part begins
   with (GAIN), so nothing jolts where the two meet */
const FADED = 1 - Math.exp(-FLIGHT.fade);
const GAIN = (FLIGHT.cap - FLIGHT.top) * FLIGHT.fade / (FADED * FLIGHT.beyond);   // what it gains each second at the moment it reaches its max speed, in walking speeds
const speedAfter = (t) => WALK_SPEED * (t <= 0 ? 0
  : t < FLIGHT.reach ? GAIN * t + (FLIGHT.top - GAIN * FLIGHT.reach) * (1 - (1 - t / FLIGHT.reach) ** FLIGHT.pull)
    : t < FLIGHT.reach + FLIGHT.beyond ? FLIGHT.top + (FLIGHT.cap - FLIGHT.top) * (1 - Math.exp(-FLIGHT.fade * (t - FLIGHT.reach) / FLIGHT.beyond)) / FADED
      : FLIGHT.cap);
/* and the other way round: for how long an unbroken flight has been going when it is this fast. The flight keeps no clock: each
   frame it finds its place on the curve from the speed it has toward its goal, and moves on from there. So speed that is lost,
   in a turn or against a stone, is built up again just as it was the first time. HALVINGS: found by halving the time in question
   this often (32 times is nearer than a millionth of a second) */
const HALVINGS = 32;
const flownFor = (pace) => {
  let from = 0, to = FLIGHT.reach + FLIGHT.beyond;
  for (let i = 0; i < HALVINGS; i++) { const mid = (from + to) / 2; if (speedAfter(mid) < pace) from = mid; else to = mid; }
  return (from + to) / 2;
};

const makeWalking = (walker, obstacles) => {
  const lastMove = { dx: 0, dz: 0, moved: 0 };   // this frame's step, for the walk animation
  const PLAIN = { minX: -WORLD, maxX: WORLD, minZ: -WORLD, maxZ: WORLD };
  let BOUNDS = PLAIN;   // the ground the walker may stand on: the plain, or a room it has gone into (keepIn)
  let path = [], onArrive = null, stuckFor = 0, detours = 0;
  let fly = 0;                       // how much it flies instead of walking (0..1)
  let led = false;                   // the pointer is held down: the place it heads for is being carried along ahead of it
  const vel = new THREE.Vector2();   // flying: how fast it is carried just now, and which way (x, z; units a second)

  const pushOut = (p) => {
    for (const s of obstacles) {
      const b = s.box;
      if (p.x > b.minX - R && p.x < b.maxX + R && p.z > b.minZ - R && p.z < b.maxZ + R) {
        const pens = [[p.x - (b.minX - R), "x", b.minX - R], [(b.maxX + R) - p.x, "x", b.maxX + R], [p.z - (b.minZ - R), "z", b.minZ - R], [(b.maxZ + R) - p.z, "z", b.maxZ + R]];
        pens.sort((a, c) => a[0] - c[0]);
        p[pens[0][1]] = pens[0][2];
        return s;
      }
    }
    return null;
  };
  // a saved place may lie inside something (the boxes change when the stones do): step out of it before the first frame
  pushOut(walker.position);
  const clampBounds = p => {
    p.x = THREE.MathUtils.clamp(p.x, BOUNDS.minX, BOUNDS.maxX);
    p.z = THREE.MathUtils.clamp(p.z, BOUNDS.minZ, BOUNDS.maxZ);
    return p;
  };
  // how far it is from p to the edge of the ground the walker may be on, going the way (ux, uz)
  const toEdge = (p, ux, uz) => Math.min(
    ux > 0 ? (BOUNDS.maxX - p.x) / ux : ux < 0 ? (BOUNDS.minX - p.x) / ux : Infinity,
    uz > 0 ? (BOUNDS.maxZ - p.z) / uz : uz < 0 ? (BOUNDS.minZ - p.z) / uz : Infinity);
  const walkTo = (pt, then = null, same = false) => {
    const t = clampBounds(new THREE.Vector3(pt.x, 0, pt.z));
    pushOut(t);
    onArrive = then;
    // a place the held pointer carries along ahead of it (see FLIGHT.led); not one at the edge of the world or against a stone, which stays where it is
    led = same && t.x === pt.x && t.z === pt.z;
    // the same walk with its goal moved (holding the pointer down): keep the way round and what is known of being stuck
    if (same && path.length) { path[path.length - 1] = t; return; }
    path = [t];
    stuckFor = 0;
    detours = 0;
  };
  // where the straight way from a to b enters a box (grown by g): how far along the way, 0..1, or Infinity if it passes the box by
  const enters = (b, g, ax, az, bx, bz) => {
    let t0 = 0, t1 = 1;
    for (const [a, d, lo, hi] of [[ax, bx - ax, b.minX - g, b.maxX + g], [az, bz - az, b.minZ - g, b.maxZ + g]]) {
      if (Math.abs(d) < 1e-9) { if (a <= lo || a >= hi) return Infinity; continue; }
      const u = (lo - a) / d, w = (hi - a) / d;
      t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
      if (t0 >= t1) return Infinity;
    }
    return t0;
  };
  // does the straight way from a to b pass through a box (grown by g)?
  const crosses = (b, g, ax, az, bx, bz) => enters(b, g, ax, az, bx, bz) < Infinity;
  const blocked = (x, z, but) => obstacles.some(o => o !== but && x > o.box.minX - R && x < o.box.maxX + R && z > o.box.minZ - R && z < o.box.maxZ + R);
  // the way round something that stands in the way: along its corners, in whichever direction is shorter,
  // until the goal can be seen. A corner that lies inside another thing is no way round.
  // early: the thing was seen from afar (foresee) and nothing has been bumped into yet
  const detour = (s, target, early = false) => {
    const b = s.box, m = R + 0.35, p = walker.position;
    const corners = [[b.minX - m, b.minZ - m], [b.maxX + m, b.minZ - m], [b.maxX + m, b.maxZ + m], [b.minX - m, b.maxZ + m]];
    let best = null, bestD = Infinity;
    for (let i = 0; i < 4; i++) for (const turn of [1, 3]) {
      if (crosses(b, R - 0.02, p.x, p.z, corners[i][0], corners[i][1])) continue;
      const way = [];
      let d = 0, x = p.x, z = p.z, ok = false;
      for (let n = 0, j = i; n < 4 && !ok; n++, j = (j + turn) % 4) {
        const [cx, cz] = corners[j];
        if (blocked(cx, cz, s)) break;
        way.push(new THREE.Vector3(cx, 0, cz));
        d += Math.hypot(cx - x, cz - z); x = cx; z = cz;
        ok = !crosses(b, R - 0.02, x, z, target.x, target.z);
      }
      d += Math.hypot(target.x - x, target.z - z);
      if (ok && d < bestD) { bestD = d; best = way; }
    }
    // seen from afar there is no hurry: with no way round in sight it flies on as it was
    if (early) { if (best) path = [...best, target]; return; }
    // no way round, or still going in circles: stop here, as near as you got
    if (!best || ++detours > 12) { const f = onArrive; path = []; onArrive = null; if (f) f(); return; }
    path = [...best, target];
  };

  // flying straight for its goal, it looks ahead (FLIGHT.sight): what stands in its way first, it sets out round now, with a
  // small turn that costs it nothing, instead of running into it and losing all the speed it had
  const foresee = () => {
    const p = walker.position, t = path[0], dx = t.x - p.x, dz = t.z - p.z, dist = Math.hypot(dx, dz);
    const far = Math.min(dist, Math.max(FLIGHT.sight[0], vel.length() * FLIGHT.sight[1]));
    if (dist < 1e-6) return;
    const bx = p.x + dx / dist * far, bz = p.z + dz / dist * far;
    let first = null, when = Infinity;
    for (const o of obstacles) { const e = enters(o.box, R - 0.02, p.x, p.z, bx, bz); if (e < when) { when = e; first = o; } }
    if (first) detour(first, t, true);
  };

  const step = (dt) => {
    if (!path.length) { vel.set(0, 0); return false; }
    if (fly > 0 && path.length === 1) foresee();
    const target = path[0], p = walker.position;
    const dx = target.x - p.x, dz = target.z - p.z, dist = Math.hypot(dx, dz);
    // there (a flier does not have to touch a corner on its way round something: near enough will do)
    if (dist < 0.06 + (path.length > 1 ? FLIGHT.pass * fly : 0)) {
      path.shift();
      if (!path.length) { vel.set(0, 0); if (onArrive) { const f = onArrive; onArrive = null; f(); } }
      return path.length > 0;
    }
    // walking is one even pace, straight at the goal
    const ux = dx / dist, uz = dz / dist;
    let mx = ux * WALK_SPEED, mz = uz * WALK_SPEED;
    if (fly > 0) {
      let left = dist;
      for (let i = 1; i < path.length; i++) left += path[i - 1].distanceTo(path[i]);
      // flying: the speed it has toward its goal it keeps, and builds on for as long as it flies (speedAfter); what carries it past the
      // goal's side dies away, so it comes round in a curve
      const along = vel.x * ux + vel.y * uz, drift = Math.exp(-dt * FLIGHT.swing);
      const sx = (vel.x - along * ux) * drift, sz = (vel.y - along * uz) * drift;
      // carried the wrong way it brakes first; from standing on, it gathers speed along its curve from wherever on it it is
      const braked = along + FLIGHT.brake * dt;
      let pace = braked < 0 ? braked : speedAfter(flownFor(Math.max(0, along)) + dt);
      // it must be able to stop where it is going. `most` is the pace from which its usual braking still brings it in at a crawl;
      // faster than that it brakes, and where the way that is left is too short for its usual braking, as hard as it takes
      // (a place the held pointer carries along ahead of it counts as further off than it is, FLIGHT.led; but never further than the edge of the ground it may be on)
      if (led) left = Math.max(left, Math.min(left * FLIGHT.led, toEdge(p, ux, uz)));
      const most = Math.max(FLIGHT.crawl, Math.sqrt(2 * FLIGHT.brake * left));
      if (pace > most) pace = Math.max(most, along - Math.max(FLIGHT.brake, (along * along - FLIGHT.crawl * FLIGHT.crawl) / (2 * left)) * dt);
      vel.set(ux * pace + sx, uz * pace + sz);
      mx += (vel.x - mx) * fly; mz += (vel.y - mz) * fly;
    } else vel.set(mx, mz);   // should it take to the air now, it does so from its walking pace
    const toward = (mx * ux + mz * uz) * dt, k = toward > dist ? dist / toward : 1;   // never past the goal
    const want = Math.hypot(mx, mz) * dt * k;
    const before = p.clone();
    p.x += mx * dt * k;
    p.z += mz * dt * k;
    const freeX = p.x, freeZ = p.z;
    const hit = pushOut(p);
    clampBounds(p);
    // stopped by something: what is left of its speed is what it really moved
    if ((p.x !== freeX || p.z !== freeZ) && dt > 0) vel.set((p.x - before.x) / dt, (p.z - before.z) / dt);
    const moved = p.distanceTo(before);
    progress.distance += moved;
    lastMove.dx = p.x - before.x; lastMove.dz = p.z - before.z; lastMove.moved = moved;
    if (hit && moved < want * 0.35) {
      stuckFor += dt;
      if (stuckFor > 0.12) { detour(hit, path[path.length - 1]); stuckFor = 0; }
    } else stuckFor = 0;
    return true;
  };

  // the held pointer is let go: the place it was heading for is its goal now. A flier that is too fast to stop there with its
  // usual braking is not pulled up short: its goal is moved on, the way it was heading, to where it comes to rest by itself
  const letGo = () => {
    if (!led) return;
    led = false;
    if (fly <= 0 || !path.length) return;
    const goal = path[path.length - 1], from = path.length > 1 ? path[path.length - 2] : walker.position;
    let left = walker.position.distanceTo(path[0]);
    for (let i = 1; i < path.length; i++) left += path[i - 1].distanceTo(path[i]);
    const short = vel.lengthSq() / (2 * FLIGHT.brake) - left, last = goal.distanceTo(from);
    if (short <= 0 || last < 1e-6) return;
    goal.x += (goal.x - from.x) / last * short; goal.z += (goal.z - from.z) / last * short;
    pushOut(clampBounds(goal));
  };

  // goal: where the walk is heading first (the next corner on the way, or the place itself)
  // keepIn(box): from now on the walker stays inside this box (a room); keepIn(null): it has the plain again. A walk under way ends
  const keepIn = (box) => { BOUNDS = box || PLAIN; path = []; onArrive = null; };
  // flyBy(k): how much the walker flies instead of walking, 0..1
  // letGo(): the pointer that was held down (walkTo with `same`) has been let go
  return { walkTo, step, lastMove, goal: () => path[0], keepIn, letGo, flyBy: (k) => { fly = k; } };
};

export { R, WALK_SPEED, CAP_SPEED, FLIGHT, swiftness, rushOf, makeWalking };
