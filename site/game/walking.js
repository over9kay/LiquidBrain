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

const makeWalking = (walker, obstacles) => {
  const lastMove = { dx: 0, dz: 0, moved: 0 };   // this frame's step, for the walk animation
  const PLAIN = { minX: -WORLD, maxX: WORLD, minZ: -WORLD, maxZ: WORLD };
  let BOUNDS = PLAIN;   // the ground the walker may stand on: the plain, or a room it has gone into (keepIn)
  let path = [], onArrive = null, stuckFor = 0, detours = 0;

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
    if (!path.length) return false;
    const target = path[0], p = walker.position;
    const dx = target.x - p.x, dz = target.z - p.z, dist = Math.hypot(dx, dz);
    if (dist < 0.06) {
      path.shift();
      if (!path.length && onArrive) { const f = onArrive; onArrive = null; f(); }
      return path.length > 0;
    }
    const want = Math.min(dist, WALK_SPEED * dt);
    const before = p.clone();
    p.x += (dx / dist) * want;
    p.z += (dz / dist) * want;
    const hit = pushOut(p);
    clampBounds(p);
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
  return { walkTo, step, lastMove, goal: () => path[0], keepIn };
};

export { R, WALK_SPEED, makeWalking };
