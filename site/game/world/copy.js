/* ------------------------------------------------------------------
   COPY — the one who comes out of the cottage: the wanderer itself.

   When the cottage's door has been unlocked and stands open, a figure
   steps out of it. It is the wanderer, exactly as it was the moment it
   unlocked the door: the same cloak and scarf, and whatever it carried
   then: the lantern on its staff, the pocket watch on the bedroll, a
   runestone it had picked up. If the wanderer was flying then (the
   wind's name stood in the slots), the copy flies too.

   He takes no notice of anyone. He goes to the avenue and up it, all
   the way to the mountain. When he gets there a door opens in the rock
   beside the torch, he walks into the dark behind it, and the door
   stays open. Walking, his way is long: about a quarter of an hour.
   Flying, he is there in under two minutes.

   Click him from close by and three dots appear above him, nothing
   more (scene.js). The game remembers how far he has come and what he
   carries, and he only moves while the game is open.
   (His shape is the wanderer's, in characters.js; his lantern is the
   lantern's own drawing, in lantern.js.)
------------------------------------------------------------------- */
import * as THREE from "three";
import { makeWanderer } from "../characters.js";
import { outline, LAMP_SHADE } from "../walker.js";
import { swiftness, rushOf, speedAfter } from "../walking.js";
import { makeLamp } from "./lantern.js";

/* tweak freely */
const SPEED = 2.2;        // how fast he walks, in units a second (the wanderer does 3.3): the whole way takes him about a quarter of an hour
const WAIT = 1.6;         // seconds between the door standing open and his first step
const CALL = 26;          // how far from the mountain's door he is when it begins to open
const STAND = 3.2;        // he stops this far before the door until it stands open
const INSIDE = 3;         // how far into the dark he walks before he is gone
const ROOM = 1.1;         // how much room he leaves around a thing that stands in his way
const LAND = 34;          // a copy that flies comes down this far before the mountain's door and walks the rest
const BRAKE = 23;         // how hard a flier slows down as it comes in to land, in units a second, per second (as in walking.js)
const TAKEOFF = 1.6;      // the seconds it takes to leave the ground and to come down again (as the wanderer does, scene.js)
const TOUCH = { wide: 0.7, tall: 2.3 };   // what the pointer hits: a round this wide (its radius) and this tall around him
const OVER = 2.45;        // how high above the ground the three dots float
const RETURN = { near: 24, walk: 12 };   // underneath: how close the observer comes to the steps, and how far the copy backs up before reaching them

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeCopy = (kit) => {
  const { scene, flat, pen, figureShadow, reduceMotion, progress, wind, AVENUE, WORLD, cottage, door, obstacles, runes, carrying } = kit;
  // his colours are the wanderer's own; like the wanderer he is lit on the side his own lantern is on (ownLamp, told to the pen)
  const ownLamp = { at: new THREE.Vector4(0, 3, 0, 0), color: new THREE.Color() };
  const figureOf = makeWanderer({ flat: (name, extra = {}) => pen.hatch(flat(name, { polygonOffset: false, ...extra }), { marks: false, round: true, lamp: ownLamp }), reduceMotion });
  const g = figureOf.group;
  outline(figureOf);
  figureShadow(figureOf.solids, g.position);
  g.visible = false;
  scene.add(g);
  // his lantern: built with him, and shown only if the wanderer carried one
  const lamp = makeLamp(kit);
  lamp.hold(figureOf.model);
  ownLamp.color.copy(lamp.color);
  // what the pointer hits: more room than the slim figure itself
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(TOUCH.wide, TOUCH.wide, TOUCH.tall, 8));
  mesh.position.y = TOUCH.tall / 2;
  mesh.visible = false;
  mesh.userData.copy = true;
  mesh.userData.off = true;   // until he is out on the plain
  g.add(mesh);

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

  /* what he carries, and whether he flies: taken from the wanderer the moment the door is unlocked, and kept with the saved
     game. (A game saved before he was a copy has none of this: there he carries the lantern, without which nobody finds the key) */
  const saved = progress.elder;
  let has = null;
  const dress = (what) => {
    has = { lantern: what.lantern !== false, watch: !!what.watch, runes: Array.isArray(what.runes) ? what.runes : [], flies: !!what.flies };
    figureOf.watch(has.watch);
    for (const key of has.runes) runes.hangOn(key, figureOf.model);
  };
  if (saved) dress(saved);

  // where he is: not yet out, on his way (d: how far), or gone into the mountain
  let state = saved ? (saved.done ? "gone" : "walking") : "inside", d = saved && Number.isFinite(saved.d) ? THREE.MathUtils.clamp(saved.d, 0, whole) : 0, waited = 0;
  let pace = 0, aloft = 0, flyK = 0, walking = 0, nightK = 0;   // how fast he goes; for how long he has flown without a break; how much he flies (0..1) and walks (0..1); how much it is night
  const before = new THREE.Vector3(), now = new THREE.Vector3(), top = new THREE.Vector3();
  const stand = (t, along = d) => {
    place(along, g.position);
    place(Math.min(whole, along + 0.5), now);
    figureOf.setHeading(Math.atan2(now.x - g.position.x, now.z - g.position.z));
    figureOf.update(0, t, false, 0, 0, 0, wind);
  };
  if (state === "walking") { g.visible = true; stand(0); }
  if (state === "gone") door.open();

  // one step of his way. Returns whether he moved
  const move = (dt, t) => {
    if (state === "gone") return false;
    if (state === "inside") {
      if (!cottage.unlocked()) return false;
      if (!has) dress(carrying());   // the door has just been unlocked: he is the wanderer as it is this moment
      // he comes out once the door stands open
      if (cottage.opened() < 1) return false;
      if ((waited += dt) < WAIT) return false;
      state = "walking";
      g.visible = true;
      stand(t);
    }
    // the door in the rock opens as he comes near, and he waits before it until it stands open
    const left = whole - INSIDE - d;
    if (left < CALL) door.open();
    const held = left <= STAND && door.opened() < 1;
    // a copy that flies does so from the foot of the cottage's steps until shortly before the mountain's door: it gathers
    // speed as the wanderer does (speedAfter in walking.js), and brakes and comes down to walk in
    const flying = has.flies && d > upTo[out.length - 1] && left > LAND;
    aloft = flying ? aloft + dt : 0;
    const want = held ? 0 : flying ? Math.max(SPEED, speedAfter(aloft)) : SPEED;
    pace = pace > want && pace > SPEED ? Math.max(want, pace - BRAKE * dt) : want;
    flyK = reduceMotion ? +flying : THREE.MathUtils.clamp(flyK + (flying ? 1 : -1) * dt / TAKEOFF, 0, 1);
    figureOf.fly(smooth(flyK), swiftness(pace), rushOf(pace) * smooth(flyK));
    before.copy(g.position);
    d = Math.min(whole, d + pace * dt);
    place(d, g.position);
    const moved = Math.hypot(g.position.x - before.x, g.position.z - before.z);
    figureOf.update(dt, t, moved > 0, g.position.x - before.x, g.position.z - before.z, moved, wind);
    if (d >= whole) { state = "gone"; g.visible = false; }
    return moved > 0;
  };

  // Underneath, only the first stretch of the journey plays back. Wait for the visitor so the copy has not
  // already vanished while the cottage is far out of sight. His progress and the door in the rock belong upstairs.
  let back = null;   // how much of the way back remains (null before the replay, zero once he has gone inside)
  const retrace = (dt, t, watcher) => {
    if (back === null) {
      g.visible = false;
      if (!cottage.unlocked() || cottage.opened() < 1 || watcher.distanceTo(foot) > RETURN.near || watcher.z < foot.z) return false;
      if (!has) dress(carrying());
      g.visible = true;
      back = upTo[out.length - 1] + (reduceMotion ? 0 : RETURN.walk);
      figureOf.fly(0, 0, 0);
      stand(t, back);
    }
    if (reduceMotion || back === 0) return false;
    before.copy(g.position);
    back = Math.max(0, back - SPEED * dt);
    place(back, g.position);
    // Keep his face turned away from the door and wind back the stride against the ground.
    const dx = before.x - g.position.x, dz = before.z - g.position.z;
    figureOf.update(dt, -t, true, dx, dz, -Math.hypot(dx, dz), wind);
    g.visible = back > 0;
    return g.visible;
  };
  let underneath = false;

  return {
    mesh,          // what the pointer hits (userData.copy)
    at: g.position,   // where he is just now
    top,           // …and the spot above his head where the three dots float
    night: (k) => { nightK = k; },
    // for the saved game: null while he has not come out
    saved: () => (state === "inside" ? null : { d: +d.toFixed(1), done: state === "gone", ...has }),
    // every frame
    frame: (dt, t, watcher = null) => {
      if (underneath && !watcher) {
        back = null;
        g.visible = state === "walking";
        if (g.visible) stand(t);
      }
      underneath = !!watcher;
      const moved = watcher ? retrace(dt, t, watcher) : move(dt, t);
      walking += ((moved ? 1 : 0) - walking) * (1 - Math.exp(-dt * 8));
      mesh.userData.off = !g.visible;
      top.set(g.position.x, OVER, g.position.z);
      // his lantern burns at night like the wanderer's, swings with his step and is lowered like a lance when he flies; its
      // light lies on the ground under it and on his own side. (It shows nothing hidden: only the wanderer's own lantern does)
      lamp.g.visible = g.visible && !!has && has.lantern;
      const flame = lamp.frame(dt, t, figureOf.model, nightK, false, walking, figureOf.stride(), watcher ? 0 : smooth(flyK), watcher ? 0 : swiftness(pace));
      ownLamp.at.set(flame.x, flame.y, flame.z, lamp.g.visible ? nightK * LAMP_SHADE : 0);
    },
  };
};
