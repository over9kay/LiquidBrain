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
   the sand (FLIGHT in characters.js). In the air it has weight: it sets off slowly and gathers speed for as long as it keeps
   going, it comes round in a curve instead of turning on the spot, and it has to slow down before the place it is heading for.
   A sharp turn costs it the speed it had: only what carries it toward its goal is kept */
const FLIGHT = {
  slow: 2.2,       // its pace just after it has set off, in units a second (a walk is 3.3)
  top: 3,          // its top speed, in walking speeds: three times a walk
  build: 6.5,      // the seconds of unbroken flight it takes to get from `slow` to its top speed
  gentle: 1.3,     // how the speed builds: 1 = evenly all the way, more = slowly at first and quicker later
  setOff: 6,       // how hard it picks up to `slow` from standing, in units a second, per second
  brake: 11,       // how hard it brakes before its goal, and when it is carried the wrong way (same measure): from top speed that takes about four and a half units. Sent to a place nearer than it can stop in, it brakes as hard as it takes
  crawl: 0.9,      // it never comes in to its goal slower than this
  swing: 3.2,      // turning: how quickly it stops drifting the way it was going before (per second). Lower = wider curves
  pass: 1,         // a corner on its way round something counts as passed once it is this near
};
const TOP_SPEED = FLIGHT.top * WALK_SPEED;
// how far along a pace is from the flight's slowest to its fastest, 0..1 (the figure and the sand it raises go by this)
const swiftness = (pace) => THREE.MathUtils.clamp((pace - FLIGHT.slow) / (TOP_SPEED - FLIGHT.slow), 0, 1);

const makeWalking = (walker, obstacles) => {
  const lastMove = { dx: 0, dz: 0, moved: 0 };   // this frame's step, for the walk animation
  const PLAIN = { minX: -WORLD, maxX: WORLD, minZ: -WORLD, maxZ: WORLD };
  let BOUNDS = PLAIN;   // the ground the walker may stand on: the plain, or a room it has gone into (keepIn)
  let path = [], onArrive = null, stuckFor = 0, detours = 0;
  let fly = 0;                       // how much it flies instead of walking (0..1)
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
  const walkTo = (pt, then = null, same = false) => {
    const t = clampBounds(new THREE.Vector3(pt.x, 0, pt.z));
    pushOut(t);
    onArrive = then;
    // the same walk with its goal moved (holding the pointer down): keep the way round and what is known of being stuck
    if (same && path.length) { path[path.length - 1] = t; return; }
    path = [t];
    stuckFor = 0;
    detours = 0;
  };
  // does the straight way from a to b pass through a box (grown by g)?
  const crosses = (b, g, ax, az, bx, bz) => {
    let t0 = 0, t1 = 1;
    for (const [a, d, lo, hi] of [[ax, bx - ax, b.minX - g, b.maxX + g], [az, bz - az, b.minZ - g, b.maxZ + g]]) {
      if (Math.abs(d) < 1e-9) { if (a <= lo || a >= hi) return false; continue; }
      const u = (lo - a) / d, w = (hi - a) / d;
      t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
      if (t0 >= t1) return false;
    }
    return true;
  };
  const blocked = (x, z, but) => obstacles.some(o => o !== but && x > o.box.minX - R && x < o.box.maxX + R && z > o.box.minZ - R && z < o.box.maxZ + R);
  // the way round something that stands in the way: along its corners, in whichever direction is shorter,
  // until the goal can be seen. A corner that lies inside another thing is no way round.
  const detour = (s, target) => {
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
    // no way round, or still going in circles: stop here, as near as you got
    if (!best || ++detours > 12) { const f = onArrive; path = []; onArrive = null; if (f) f(); return; }
    path = [...best, target];
  };

  const step = (dt) => {
    if (!path.length) { vel.set(0, 0); return false; }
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
      // flying: the speed it has toward its goal it keeps, and builds on for as long as it flies; what carries it past the
      // goal's side dies away, so it comes round in a curve
      const along = vel.x * ux + vel.y * uz, drift = Math.exp(-dt * FLIGHT.swing);
      const sx = (vel.x - along * ux) * drift, sz = (vel.y - along * uz) * drift;
      let pace;
      if (along < FLIGHT.slow) pace = Math.min(FLIGHT.slow, along + (along < 0 ? FLIGHT.brake : FLIGHT.setOff) * dt);
      else pace = FLIGHT.slow + (TOP_SPEED - FLIGHT.slow) * Math.min(1, swiftness(along) ** (1 / FLIGHT.gentle) + dt / FLIGHT.build) ** FLIGHT.gentle;
      // it must be able to stop where it is going. `most` is the pace from which its usual braking still brings it in at a crawl;
      // faster than that it brakes, and where the way that is left is too short for its usual braking, as hard as it takes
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

  // goal: where the walk is heading first (the next corner on the way, or the place itself)
  // keepIn(box): from now on the walker stays inside this box (a room); keepIn(null): it has the plain again. A walk under way ends
  const keepIn = (box) => { BOUNDS = box || PLAIN; path = []; onArrive = null; };
  // flyBy(k): how much the walker flies instead of walking, 0..1
  return { walkTo, step, lastMove, goal: () => path[0], keepIn, flyBy: (k) => { fly = k; } };
};

export { R, WALK_SPEED, swiftness, makeWalking };
