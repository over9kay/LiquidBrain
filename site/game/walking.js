/* ------------------------------------------------------------------
   WALKING — how the walker gets from where it stands to where you
   clicked: before it sets off it looks for the shortest way round
   whatever stands in between (wayTo), and walks or flies that way.
   Should it still run into something, it is pushed out of it and
   goes round it along its corners.

   makeWalking() is called once by scene.js with the walker and the
   things that can't be walked through (each has a box on the ground).
------------------------------------------------------------------- */
import { THREE, WORLD } from "./kit.js";
import { progress } from "./progress.js";

const WALK_SPEED = 3.3;    // units per second: a calm walk, about three and a half of the wanderer's steps (STRIDE in characters.js)
const R = 0.45;            // walker radius
/* finding the way (wayTo): the walker may turn at the corners of the things that stand on the plain, a little way off each,
   and takes the shortest way from corner to corner that touches nothing */
const WAY = {
  room: 0.35,      // how far off a thing's corner it turns (on top of its own width)
  pass: 0.22,      // walking: how early it may turn a corner once the next leg lies clear
  beside: 30,      // only things this near the straight line to its goal are thought of: nothing further off is worth going round
  tries: 80,       // how many corners it may think on from before it gives up and walks straight (a place shut in on all sides has no way to it)
};
const REACH = { width: 0.07, touch: 0.65 };   // a hand's clearance, and how far a mark can lie inside the thing it belongs to
const HAND = { swing: 5, brake: 1.4 };   // steering by hand: tighter turns, and firmer braking on release or reversal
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
  let things = obstacles;            // what stands in its way just now: everything on the plain and in the rooms, or (keepIn) only what belongs to the place it is in
  const lastMove = { dx: 0, dz: 0, moved: 0 };   // this frame's step, for the walk animation
  const PLAIN = { minX: -WORLD, maxX: WORLD, minZ: -WORLD, maxZ: WORLD };
  let BOUNDS = PLAIN;   // the ground the walker may stand on: the plain, or a room it has gone into (keepIn)
  let path = [], onArrive = null, stuckFor = 0, detours = 0;
  let fly = 0;                       // how much it flies instead of walking (0..1)
  let led = false;                   // the pointer is held down: the place it heads for is being carried along ahead of it
  let push = null;                   // 0..1 from the stick, 1 for keys, null for a pointed destination
  const vel = new THREE.Vector2();   // flying: how fast it is carried just now, and which way (x, z; units a second)

  const pushOut = (p) => {
    for (const s of things) {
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
  // An interaction can reach just inside the thing touched, but never through an intervening wall.
  // A box that moved over the walker (a float rising, a gate closing) must still let it reach out.
  const clearReach = at => {
    const p = walker.position, d = Math.hypot(at.x - p.x, at.z - p.z);
    for (const { box: b } of things) {
      const t = enters(b, REACH.width, p.x, p.z, at.x, at.z);
      if (t === Infinity || t === 0) continue;
      if (at.x < b.minX || at.x > b.maxX || at.z < b.minZ || at.z > b.maxZ) return false;
      if ((1 - enters(b, 0, p.x, p.z, at.x, at.z)) * d > REACH.touch) return false;
    }
    return true;
  };
  const blocked = (x, z, but) => things.some(o => o !== but && x > o.box.minX - R && x < o.box.maxX + R && z > o.box.minZ - R && z < o.box.maxZ + R);
  /* the shortest way from a to b that touches nothing: the corners to turn at, one after the other, and b at the end.
     From any place it may go straight to any corner it can see (nothing stands in between), so the way is put together from
     such straight pieces, always thinking on from the corner that promises the shortest way as the crow flies.
     With no way found, the answer is b alone: it walks straight and goes round what it bumps into (detour) */
  const wayTo = (a, b) => {
    const g = R - 0.02;
    const holds = (o, p) => p.x > o.box.minX - g && p.x < o.box.maxX + g && p.z > o.box.minZ - g && p.z < o.box.maxZ + g;
    const near = things.filter(o => crosses(o.box, WAY.beside, a.x, a.z, b.x, b.z));
    // a place that lies in a thing's edge (the walker pressed against it, a goal set against it) can still be left and reached
    const clear = (p, q) => near.every(o => holds(o, p) || holds(o, q) || !crosses(o.box, g, p.x, p.z, q.x, q.z));
    if (clear(a, b)) return [b];
    const m = R + WAY.room, spots = [a, b];
    for (const o of near) for (const [x, z] of [[o.box.minX - m, o.box.minZ - m], [o.box.maxX + m, o.box.minZ - m], [o.box.maxX + m, o.box.maxZ + m], [o.box.minX - m, o.box.maxZ + m]]) {
      if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ || blocked(x, z, null)) continue;
      spots.push(new THREE.Vector3(x, 0, z));
    }
    const far = spots.map(() => Infinity), from = spots.map(() => -1), done = spots.map(() => false);
    far[0] = 0;
    for (let tries = 0; tries < WAY.tries; tries++) {
      let at = -1, least = Infinity;
      for (let i = 0; i < spots.length; i++) { if (done[i] || far[i] === Infinity) continue; const all = far[i] + spots[i].distanceTo(b); if (all < least) { least = all; at = i; } }
      if (at < 0) break;
      if (at === 1) { const way = []; for (let i = 1; i > 0; i = from[i]) way.unshift(spots[i]); return way; }
      done[at] = true;
      for (let i = 1; i < spots.length; i++) {
        if (done[i]) continue;
        const d = far[at] + spots[at].distanceTo(spots[i]);
        if (d < far[i] && clear(spots[at], spots[i])) { far[i] = d; from[i] = at; }
      }
    }
    return [b];
  };
  // does nothing at all stand between p and q?
  const open = (p, q) => !things.some(o => crosses(o.box, R - 0.02, p.x, p.z, q.x, q.z));
  const walkTo = (pt, then = null, same = false, strength = null) => {
    // An action can ask for a stop and a new walk in the same frame. Spend the old speed at the stop.
    if (!same && pt.x === walker.position.x && pt.z === walker.position.z) vel.set(0, 0);
    const t = clampBounds(new THREE.Vector3(pt.x, 0, pt.z));
    pushOut(t);
    onArrive = then;
    push = strength;
    // a place the held pointer carries along ahead of it (see FLIGHT.led); not one at the edge of the world or against a stone, which stays where it is
    led = same && t.x === pt.x && t.z === pt.z;
    const again = same && path.length > 0;
    path = push !== null && open(walker.position, t) ? [t] : wayTo(walker.position, t);
    // the same walk with its goal moved (holding the pointer down): what is known of being stuck is kept
    if (again) return;
    stuckFor = 0;
    detours = 0;
  };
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
        if (cx < BOUNDS.minX || cx > BOUNDS.maxX || cz < BOUNDS.minZ || cz > BOUNDS.maxZ || blocked(cx, cz, s)) break;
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
    for (const o of things) { const e = enters(o.box, R - 0.02, p.x, p.z, bx, bz); if (e < when) { when = e; first = o; } }
    if (first) detour(first, t, true);
  };

  const step = (dt) => {
    lastMove.dx = lastMove.dz = lastMove.moved = 0;
    if (!path.length) { vel.set(0, 0); return false; }
    // Continue into the turn on this frame. Pausing a frame at every corner used to repeat the previous stride.
    const p = walker.position, pass = WAY.pass + (FLIGHT.pass - WAY.pass) * fly;
    while (path.length > 1) {
      const gap = Math.hypot(path[0].x - p.x, path[0].z - p.z);
      if (gap >= 0.06 && (gap >= pass || !open(p, path[1]))) break;
      path.shift();
    }
    if (fly > 0 && path.length === 1) foresee();
    const target = path[0];
    const dx = target.x - p.x, dz = target.z - p.z, dist = Math.hypot(dx, dz);
    if (dist < 0.06) {
      path.shift();
      if (!path.length) { vel.set(0, 0); if (onArrive) { const f = onArrive; onArrive = null; f(); } }
      return path.length > 0;
    }
    // At full push the stick matches the keys. A smaller push lets a thumb ease up to a mark.
    const ux = dx / dist, uz = dz / dist, walk = WALK_SPEED * (push ?? 1);
    let mx = ux * walk, mz = uz * walk;
    if (fly > 0) {
      let left = dist;
      for (let i = 1; i < path.length; i++) left += path[i - 1].distanceTo(path[i]);
      // flying: the speed it has toward its goal it keeps, and builds on for as long as it flies (speedAfter); what carries it past the
      // goal's side dies away, so it comes round in a curve
      const steering = push !== null || (onArrive && left < FLIGHT.sight[0]);
      const along = vel.x * ux + vel.y * uz, drift = Math.exp(-dt * (steering ? HAND.swing : FLIGHT.swing));
      const sx = (vel.x - along * ux) * drift, sz = (vel.y - along * uz) * drift;
      // carried the wrong way it brakes first; from standing on, it gathers speed along its curve from wherever on it it is
      const braked = along + FLIGHT.brake * (steering ? HAND.brake : 1) * dt;
      let pace = braked < 0 ? braked : speedAfter(flownFor(Math.max(0, along)) + dt);
      if (push !== null && pace > CAP_SPEED * push) pace = Math.max(CAP_SPEED * push, along - FLIGHT.brake * dt);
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
    if (push !== null) {
      // Releasing keys or the stick leaves only the momentum we actually have. The point kept ahead of
      // the walker for steering must never send a short tap flying several more units from a standstill.
      push = null;
      led = false;
      const p = walker.position, speed = vel.length();
      if (!fly || speed < 1e-6) { path = []; return; }
      const coast = speed / (2 * FLIGHT.brake * HAND.brake);
      const stop = clampBounds(new THREE.Vector3(p.x + vel.x * coast, 0, p.z + vel.y * coast));
      // No automatic trip round an obstacle once the player has let go.
      let until = 1;
      for (const { box } of things) until = Math.min(until, enters(box, R, p.x, p.z, stop.x, stop.z));
      path = [stop.lerp(p, 1 - until)];
      return;
    }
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

  // end: the place the walk is heading for
  // keepIn(box): from now on the walker stays inside this box (a room); keepIn(null): it has the plain again. A walk under way ends.
  // own: a place that lies over the plain (the island in the sky) has only its own things in the way, not what stands under it
  const keepIn = (box, own = null) => { BOUNDS = box || PLAIN; things = own || obstacles; path = []; onArrive = null; push = null; led = false; vel.set(0, 0); };
  // flyBy(k): how much the walker flies instead of walking, 0..1
  // letGo(): the pointer that was held down (walkTo with `same`) has been let go
  return { walkTo, step, lastMove, clearReach, end: () => path[path.length - 1], keepIn, letGo, flyBy: (k) => { fly = k; } };
};

export { R, WALK_SPEED, CAP_SPEED, FLIGHT, swiftness, rushOf, speedAfter, makeWalking };
