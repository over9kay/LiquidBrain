/* ------------------------------------------------------------------
   ELDER — the old wanderer who comes out of the cottage.

   When the cottage's door has been unlocked and stands open, a figure
   steps out of it: the walker's own shape, grown old, with a long
   white beard and a stoop. He takes no notice of anyone. Very slowly
   he walks to the avenue and up it, all the way to the mountain. When
   he gets there a door opens in the rock beside the torch, he walks
   into the dark behind it, and the door stays open.

   His way is long. The game remembers how far he has come, and he
   only walks while the game is open.
   (His shape is the wanderer's, in characters.js.)
------------------------------------------------------------------- */
import * as THREE from "three";
import { makeWanderer } from "../characters.js";
import { outline } from "../walker.js";

/* tweak freely */
const SPEED = 2.2;        // how fast he walks, in units a second (the walker does 5.5): the whole way takes him about a quarter of an hour
const WAIT = 1.6;         // seconds between the door standing open and his first step
const CALL = 26;          // how far from the mountain's door he is when it begins to open
const STAND = 3.2;        // he stops this far before the door until it stands open
const INSIDE = 3;         // how far into the dark he walks before he is gone
const ROOM = 1.1;         // how much room he leaves around a thing that stands in his way

export const makeElder = (kit) => {
  const { scene, figure, figureShadow, reduceMotion, progress, wind, AVENUE, WORLD, cottage, door, obstacles } = kit;
  const figureOf = makeWanderer({ flat: figure, reduceMotion, old: true });
  const g = figureOf.group;
  outline(figureOf);
  figureShadow(figureOf.solids, g.position);
  g.visible = false;
  scene.add(g);

  /* ---------- his way: out of the door, down the steps, across to the avenue, up the middle of it, and to the door in the rock ---------- */
  const crosses = (b, ax, az, bx, bz) => {
    let t0 = 0, t1 = 1;
    for (const [a, d, lo, hi] of [[ax, bx - ax, b.minX - ROOM, b.maxX + ROOM], [az, bz - az, b.minZ - ROOM, b.maxZ + ROOM]]) {
      if (Math.abs(d) < 1e-9) { if (a <= lo || a >= hi) return false; continue; }
      const u = (lo - a) / d, w = (hi - a) / d;
      t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
      if (t0 >= t1) return false;
    }
    return true;
  };
  // from a to b, going round whatever stands in between by its nearest corner (a few times over, if there is more than one thing)
  const leg = (a, b, depth = 0) => {
    const hit = depth < 6 && obstacles.find(o => o !== cottage && crosses(o.box, a.x, a.z, b.x, b.z));
    if (!hit) return [b];
    const bx = hit.box, m = ROOM + 0.4;
    const corners = [[bx.minX - m, bx.minZ - m], [bx.maxX + m, bx.minZ - m], [bx.maxX + m, bx.maxZ + m], [bx.minX - m, bx.maxZ + m]].map(([x, z]) => new THREE.Vector3(x, 0, z));
    const free = corners.filter(c => !crosses(bx, a.x, a.z, c.x, c.z) && !crosses(bx, c.x, c.z, b.x, b.z));
    if (!free.length) return [b];
    free.sort((p, q) => a.distanceTo(p) + p.distanceTo(b) - a.distanceTo(q) - q.distanceTo(b));
    return [...leg(a, free[0], depth + 1), ...leg(free[0], b, depth + 1)];
  };
  const out = cottage.way, foot = out[out.length - 1];
  const side = Math.sign(foot.x) || 1, north = Math.min(foot.z, 0) - 60;   // he reaches the middle of the avenue a little north of where he set out
  const stops = [
    new THREE.Vector3(side * (AVENUE + 12), 0, north + 20),
    new THREE.Vector3(0, 0, north - 30),
    new THREE.Vector3(0, 0, -WORLD + 22),
    new THREE.Vector3(door.at.x, 0, door.at.z + 9),
    new THREE.Vector3(door.at.x, 0, door.at.z - INSIDE),
  ];
  const way = [...out];
  for (const s of stops) way.push(...(s === stops[stops.length - 1] ? [s] : leg(way[way.length - 1], s)));
  const upTo = [0];   // how far along the way each of its points lies
  for (let i = 1; i < way.length; i++) upTo.push(upTo[i - 1] + Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z));
  const whole = upTo[upTo.length - 1];
  const place = (d, into) => {
    let i = 1;
    while (i < way.length - 1 && upTo[i] < d) i++;
    return into.lerpVectors(way[i - 1], way[i], THREE.MathUtils.clamp((d - upTo[i - 1]) / (upTo[i] - upTo[i - 1]), 0, 1));
  };

  // where he is: not yet out (null), on his way (d: how far), or gone into the mountain
  const saved = progress.elder;
  let state = saved ? (saved.done ? "gone" : "walking") : "inside", d = saved && Number.isFinite(saved.d) ? THREE.MathUtils.clamp(saved.d, 0, whole) : 0, waited = 0;
  const before = new THREE.Vector3(), now = new THREE.Vector3();
  const stand = (t) => {
    place(d, g.position);
    place(Math.min(whole, d + 0.5), now);
    figureOf.setHeading(Math.atan2(now.x - g.position.x, now.z - g.position.z));
    figureOf.update(0, t, false, 0, 0, 0, wind);
  };
  if (state === "walking") { g.visible = true; stand(0); }
  if (state === "gone") door.open();

  return {
    at: g.position,   // where he is just now
    // for the saved game: null while he has not come out
    saved: () => (state === "inside" ? null : { d: +d.toFixed(1), done: state === "gone" }),
    // every frame
    frame: (dt, t) => {
      if (state === "gone") return;
      if (state === "inside") {
        // he comes out once the door stands open
        if (cottage.opened() < 1) return;
        if ((waited += dt) < WAIT) return;
        state = "walking";
        g.visible = true;
        stand(t);
      }
      // the door in the rock opens as he comes near, and he waits before it until it stands open
      const left = whole - INSIDE - d;
      if (left < CALL) door.open();
      const held = left <= STAND && door.opened() < 1;
      before.copy(g.position);
      if (!held) d = Math.min(whole, d + SPEED * dt);
      place(d, g.position);
      const moved = Math.hypot(g.position.x - before.x, g.position.z - before.z);
      figureOf.update(dt, t, moved > 0, g.position.x - before.x, g.position.z - before.z, moved, wind);
      if (d >= whole) { state = "gone"; g.visible = false; }
    },
  };
};
