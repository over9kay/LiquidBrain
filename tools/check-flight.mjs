/* npm run check:flight: does the wanderer fly as fast as walking.js says, and does the flight behave?

   It opens the real game in a hidden browser and lets the real walking (site/game/walking.js) fly a figure of its own
   across an empty plain, step by step, on a clock of its own: sixty steps for a second, as the game takes them. Nothing
   is drawn for it, so it takes a moment and comes out the same on every machine.

   How fast the flight is stands in FLIGHT at the top of walking.js: its max speed (top), how long it takes to get there
   (reach), the hard cap (cap) and how long it takes from max speed to the cap (beyond). Those numbers are the owner's to
   change; this check reads them and holds the flight to them, and to what the owner asked for in words:
   - it is quick off the mark: faster than a walk within half a second;
   - it reaches its max speed in the time given, and from there it still gains for as long as it keeps flying, every
     second a little less than the one before, until the hard cap. It is never faster than the cap;
   - it stops where it is sent, without flying past, and comes in slowly even when that place is close before it;
   - a stop spends the speed it had, and so does a sharp turn; a wide curve keeps it, and no curve takes it past the cap;
   - a stone in its way at full speed does not stop it: it sees the stone in time, flies round it and arrives;
   - with the pointer held down it keeps heading for the pointer, which stays ahead of it: it does not brake for that place, so
     it reaches the cap in any direction; only held close before it does it fly slowly. Let go, it glides out and comes to
     rest with its usual braking instead of stopping dead. And held toward the edge of the world, it brakes for the edge;
   - it flies the same on a fast screen and on a slow one;
   - walking is one even pace, with a gentle rise and fall and a steady supporting leg;
   - walking to a place behind stones, it finds the way round them before it sets off: it gets there without ever
     touching one, which would show as steps shorter than its even pace (only where it turns a corner is one step cut short).

   Needs Playwright (npm install, then npx playwright install chromium). */
import { serve } from "./site.mjs";

const WAIT = 30000;        // how long the page may take to start, in ms
const STEP = 1 / 60;       // the length of one step of the game, in seconds
const QUICK = 0.5;         // off the mark: after this many seconds it has to be faster than a walk
const NEAR = 0.02;         // how far a speed or a time may be off what is asked for, as a share of it
const SOFT = 1;            // coming in: its pace in the last moment before it stops is at most this many walking speeds
const SCREENS = [30, 144]; // steps a second on a slow screen and on a fast one: the flight has to come out the same on both
const LONGEST = 1 / 20;    // the longest step the game ever takes (scene.js cuts longer ones down to this): stopping has to work with it too
const CIRCLE = { each: 2, seconds: 5 };   // circling: the place it is heading for is carried round by this many degrees every step, for this long
const HELD = { far: 8, close: 1, every: 0.09, rest: 6, hard: 1.1, edge: 700 };   // the pointer held down: the place it heads for is kept this many units ahead of it (far, and close), and set anew this often (seconds, as scene.js does); let go, it has to have come to rest within so many seconds, braking no harder than this many times its usual braking (measured from step to step, which comes out a little over); edge: for the flight into the edge of the world it starts this many units before it
const STONE = { ahead: 700, wide: 4, beyond: 60, within: 4, around: [40, 20] };   // a stone this many units ahead (far enough to meet it near the cap) and this wide and deep, the goal this far behind it; the seconds it may take from the stone to the goal; and from how far before the stone to how far behind it the flight is watched for slowing down
const WALL = { ahead: 8, wide: 5, deep: 2, gap: 0.6, beyond: 8, room: 12, short: 4 };   // walking: two stones side by side this many units ahead, each this wide and deep, with a gap between them too narrow to pass, the goal this far behind them; and how many units longer than the straight line the way round may be at most; and how many of its steps may be shorter than its even pace (one at each corner it turns, and its last)
const TURN = { sharp: 90, wide: 10, after: [1, 0.5], keeps: 0.97 };   // a sharp turn and a wide curve, in degrees; how many seconds after each the speed is looked at; and the share of its speed a wide curve has to leave it

let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("Playwright is not installed. Run:  npm install  and then  npx playwright install chromium"); process.exit(2); }

/* what is measured, in the page. Every flight is a figure of its own on a plain with nothing on it. Speeds come back
   in units a second; `straight` is one long flight from standing, its pace noted every tenth of a second */
const measure = async ({ STEP, SCREENS, TURN, LONGEST, CIRCLE, STONE, HELD, WALL }) => {
  const { THREE, WORLD } = await import("/game/kit.js");
  const { makeWalking, WALK_SPEED, FLIGHT } = await import("/game/walking.js");
  if (!FLIGHT) return { walk: WALK_SPEED, flight: null };
  // Track the actual ink tips in world space. A walk can have the right
  // speed on the map while the figure skates across the ground.
  const { makeWanderer } = await import("/game/characters.js");
  const gait = rate => {
    const w = makeWanderer({ flat: () => new THREE.MeshBasicMaterial(), reduceMotion: false });
    w.setHeading(0);
    const shins = w.solids.filter(part => part.name === "shin");
    if (shins.length !== 2) throw Error("cannot follow the two legs");
    const step = WALK_SPEED / rate;
    let low = Infinity, high = -Infinity, floor = Infinity, slide = 0, count = 0, last = null;
    for (let frame = 1; frame <= 3 * rate; frame++) {
      w.group.position.z += step;
      w.update(1 / rate, frame / rate, true, 0, step, step);
      if (frame <= rate) continue;  // let the figure reach its full stride
      w.group.updateMatrixWorld(true);
      low = Math.min(low, w.model.position.y);
      high = Math.max(high, w.model.position.y);
      const tips = shins.map(part => part.localToWorld(new THREE.Vector3(0, -part.geometry.parameters.height / 2, 0)));
      floor = Math.min(floor, tips[0].y, tips[1].y);
      const phase = Math.cos(w.stride()), i = phase >= 0 ? 0 : 1;
      // Leave out the handover between legs. Near the middle of a
      // stroke, almost all the ground covered should pass under the body.
      if (last && last.i === i && Math.abs(phase) > 0.7 && Math.abs(last.phase) > 0.7) {
        slide += Math.abs(tips[i].z - last.z) / step;
        count++;
      }
      last = { i, phase, z: tips[i].z };
    }
    return { rate, floor, bob: high - low, slip: slide / count };
  };
  const LONG = 45;   // seconds: longer than any flight needs to reach the cap
  const flier = (dt = STEP, fly = 1, stones = [], z = WORLD - 10) => {
    const walker = { position: new THREE.Vector3(0, 0, z) }, w = makeWalking(walker, stones);
    let moving = false, pace = 0, fastest = 0;
    w.flyBy(fly);
    const to = (east, north, same = false) => w.walkTo({ x: walker.position.x + east, z: walker.position.z - north }, null, same);
    // seconds of flight; each(pace, seconds so far) after every step. Ends early when it has arrived
    const run = (seconds, each = null) => {
      for (let i = 1, n = Math.round(seconds / dt); i <= n; i++) {
        moving = w.step(dt);
        pace = moving ? Math.hypot(w.lastMove.dx, w.lastMove.dz) / dt : 0;
        fastest = Math.max(fastest, pace);
        if (each) each(pace, i * dt);
        if (!moving) return i * dt;
      }
      return seconds;
    };
    return { walker, to, run, pace: () => pace, moving: () => moving, fastest: () => fastest, letGo: () => w.letGo && w.letGo() };
  };
  // one long straight flight from standing
  const straight = (dt) => {
    const f = flier(dt), paces = [], every = Math.round(0.1 / dt);
    let n = 0;
    f.to(0, 2 * WORLD);
    f.run(LONG, (pace) => { if (++n % every === 0) paces.push(pace); });
    return { paces, fastest: f.fastest() };
  };
  // at the cap, sent to a place `ahead` units before it: does it get there, how near, did it fly past, how fast did it come in
  const stop = (ahead, dt = STEP) => {
    const f = flier(dt);
    f.to(0, 2 * WORLD);
    f.run(LONG);
    const from = f.walker.position.z, goal = from - ahead;
    let last = f.pace(), past = 0;
    f.to(0, ahead);
    const took = f.run(30, (pace) => { if (pace > 0) last = pace; past = Math.max(past, goal - f.walker.position.z); });
    const arrived = !f.moving(), off = Math.abs(f.walker.position.z - goal);
    // and off again: the first second of the next flight
    const again = [];
    f.to(0, 2 * WORLD);
    f.run(1, (pace) => again.push(pace));
    return { arrived, off, past, cameIn: last, took, again: again.filter((_, i) => (i + 1) % Math.round(0.1 / dt) === 0) };
  };
  // at the cap, the place it is heading for is moved `degrees` to one side (as when the pointer is dragged): its pace `after` seconds later
  const turn = (degrees, after) => {
    const f = flier(), a = degrees * Math.PI / 180, far = WORLD / 2;
    f.to(0, 2 * WORLD);
    f.run(LONG);
    const before = f.pace();
    f.to(Math.sin(a) * far, Math.cos(a) * far, true);
    f.run(after);
    return { before, pace: f.pace() };
  };
  // at the cap, the place it is heading for is carried round and round it: the fastest it gets
  const circle = () => {
    const f = flier(), far = WORLD / 2, each = CIRCLE.each * Math.PI / 180;
    f.to(0, 2 * WORLD);
    f.run(LONG);
    const from = f.fastest();
    let a = 0, fastest = 0;
    for (let i = 0, n = Math.round(CIRCLE.seconds / STEP); i < n; i++) {
      a += each;
      f.to(Math.sin(a) * far, Math.cos(a) * far, true);
      f.run(STEP, (pace) => { fastest = Math.max(fastest, pace); });
    }
    return { from, fastest };
  };
  // the pointer held down `ahead` units before it, to one side of the screen, for as long as a flight to the cap takes: its pace then.
  // And let go: how hard it brakes at the most while it is still fast, and whether it comes to rest
  const hold = (ahead) => {
    const f = flier();
    for (let i = 0, n = Math.round(LONG / HELD.every); i < n; i++) { f.to(-ahead, 0, true); f.run(HELD.every); }
    const pace = f.pace();
    f.to(-ahead, 0, true);
    f.letGo();
    let last = pace, hardest = 0;
    const took = f.run(HELD.rest, (now) => { if (now > WALK_SPEED) hardest = Math.max(hardest, (last - now) / STEP); last = now; });
    return { pace, hardest, rests: !f.moving(), took };
  };
  // the pointer held down ahead of it all the way to the edge of the world: how fast it comes in there, and how hard it brakes
  const edge = () => {
    const f = flier(STEP, 1, [], HELD.edge - WORLD);
    let last = 0, cameIn = 0, hardest = 0, stopped = false;
    for (let i = 0, n = Math.round(2 * LONG / HELD.every); i < n && !stopped; i++) {
      f.to(0, HELD.far, true);
      f.run(HELD.every, (now) => { if (now > 0) cameIn = now; if (now > WALK_SPEED) hardest = Math.max(hardest, (last - now) / STEP); last = now; });
      stopped = !f.moving() && f.walker.position.z < 1 - WORLD;
    }
    return { stopped, cameIn, hardest, fastest: f.fastest() };
  };
  // a stone right in its way, met near the cap: does it get to the place behind it, how long after it met the stone, and was it ever inside
  const stone = () => {
    const z = WORLD - 10 - STONE.ahead, half = STONE.wide / 2;
    const box = { minX: -half, maxX: half, minZ: z - STONE.wide, maxZ: z };
    const f = flier(STEP, 1, [{ box }]);
    let met = null, inside = false, speed = 0, slowest = Infinity;
    f.to(0, STONE.ahead + STONE.wide + STONE.beyond);
    const took = f.run(LONG + STONE.within + 60, (pace, t) => {
      const p = f.walker.position;
      if (met === null && p.z < box.maxZ + 2) { met = t; speed = pace; }
      if (p.x > box.minX && p.x < box.maxX && p.z > box.minZ && p.z < box.maxZ) inside = true;
      if (p.z < box.maxZ + STONE.around[0] && p.z > box.minZ - STONE.around[1]) slowest = Math.min(slowest, pace);
    });
    return { arrived: !f.moving(), took: met === null ? null : took - met, inside, speed, slowest };
  };
  const walk = flier(STEP, 0), walked = [];
  walk.to(0, 20);
  walk.run(2, (pace) => walked.push(pace));
  // walking to a place behind two stones that stand side by side: how far it walks, how many of its steps were cut short, and whether it gets there
  const wall = () => {
    const z = WORLD - 10 - WALL.ahead, far = WALL.ahead + WALL.deep + WALL.beyond;
    const stones = [-1, 1].map(side => ({ box: { minX: side < 0 ? -WALL.gap / 2 - WALL.wide : WALL.gap / 2, maxX: side < 0 ? -WALL.gap / 2 : WALL.gap / 2 + WALL.wide, minZ: z - WALL.deep, maxZ: z } }));
    const f = flier(STEP, 0, stones);
    let short = 0, way = 0;
    f.to(0, far);
    f.run(60, (pace) => { if (f.moving()) { if (pace < WALK_SPEED - 1e-6) short++; way += pace * STEP; } });
    return { arrived: !f.moving() && Math.abs(f.walker.position.z - (WORLD - 10 - far)) < 0.1 && Math.abs(f.walker.position.x) < 0.1, short, extra: way - far };
  };
  const stopped = { far: stop(60), close: stop(3), slow: stop(60, LONGEST), slowClose: stop(3, LONGEST) };
  return {
    walk: WALK_SPEED, flight: { top: FLIGHT.top, reach: FLIGHT.reach, cap: FLIGHT.cap, beyond: FLIGHT.beyond, brake: FLIGHT.brake },
    straight: straight(STEP), screens: SCREENS.map(rate => straight(1 / rate)),
    stopped, sharp: turn(TURN.sharp, TURN.after[0]), wide: turn(TURN.wide, TURN.after[1]), circle: circle(), stone: stone(), wall: wall(), held: { far: hold(HELD.far), close: hold(HELD.close), edge: edge() },
    strides: [20, 60].map(gait),
    walked: [Math.min(...walked), Math.max(...walked)],
  };
};

const site = await serve();
const browser = await chromium.launch();
const page = await browser.newPage();
const failures = [], fail = (what) => failures.push(what);
let m = null;
try {
  await page.goto(`${site.url}/`, { waitUntil: "load", timeout: WAIT });
  m = await page.evaluate(measure, { STEP, SCREENS, TURN, LONGEST, CIRCLE, STONE, HELD, WALL });
} catch (e) {
  fail(`the flight could not be measured: ${e.message.split("\n")[0]}`);
}
await browser.close();
await site.close();

const times = (pace) => `${(pace / m.walk).toFixed(2)} times walking speed`;
// when a flight noted every tenth of a second first reached a pace, in seconds (null: never)
const when = (paces, pace) => { const i = paces.findIndex(p => p >= pace); return i < 0 ? null : (i + 1) / 10; };
const at = (paces, seconds) => paces[Math.round(seconds * 10) - 1];

if (m && !m.flight) fail("walking.js does not say how fast the flight is: it has to export FLIGHT");
else if (m) {
  for (const { rate, floor, bob, slip } of m.strides) {
    if (!(Math.abs(floor) < 0.015)) fail(`at ${rate} fps the legs miss the ground (lowest tip ${floor})`);
    if (!(bob > 0.025 && bob < 0.11)) fail(`at ${rate} fps the body rises and falls by ${bob} in a step`);
    if (!(slip < 0.1)) fail(`at ${rate} fps the supporting leg slides by ${Math.round(slip * 100)}% of the ground walked`);
  }
  const { top, reach, cap, beyond, brake } = m.flight, W = m.walk, P = m.straight.paces;
  for (const [name, value] of Object.entries(m.flight)) if (!(value > 0)) fail(`FLIGHT.${name} is missing in walking.js`);
  if (!failures.length) {
    if (!(cap > top)) fail(`the hard cap (${cap}) has to lie above the max speed (${top})`);
    // quick off the mark
    if (!(at(P, QUICK) > W)) fail(`slow off the mark: ${QUICK} seconds after setting off it flies at ${times(at(P, QUICK))}, slower than a walk`);
    // its max speed, in the time given
    const reached = when(P, top * W * (1 - NEAR));
    if (reached === null || reached > reach * (1 + NEAR) + 0.1) fail(`it should reach its max speed (${top} times walking speed) after ${reach} seconds, but ${reached === null ? "never does" : `takes ${reached}`}`);
    if (at(P, reach / 2) > top * W) fail(`it is faster than its max speed after half the time it should take to get there: ${times(at(P, reach / 2))}`);
    // the hard cap: reached in the time given, and never passed
    const capped = when(P, cap * W * (1 - NEAR / 10));
    if (capped === null || capped > (reach + beyond) * (1 + NEAR) + 0.1) fail(`it should reach the hard cap (${cap} times walking speed) after ${reach + beyond} seconds of flight, but ${capped === null ? `never does: its fastest is ${times(m.straight.fastest)}` : `takes ${capped}`}`);
    if (m.straight.fastest > cap * W * (1 + 1e-6)) fail(`it flies faster than the hard cap: ${times(m.straight.fastest)}`);
    // from setting off to the cap every second gains a little less than the one before, and none of them nothing
    if (capped !== null) {
      const gains = [];
      for (let s = 1; s <= Math.floor(capped); s++) gains.push(at(P, s) - (s > 1 ? at(P, s - 1) : 0));
      const flat = gains.findIndex(g => g <= 0), more = gains.findIndex((g, i) => i > 0 && g > gains[i - 1] + 1e-9);
      if (flat >= 0) fail(`it gains nothing in second ${flat + 1} of its flight, before it has reached the cap`);
      if (more >= 0) fail(`second ${more + 1} of its flight gains more speed than the second before it (${(gains[more] / W).toFixed(3)} after ${(gains[more - 1] / W).toFixed(3)} walking speeds): the gains have to shrink`);
    }
    // the same flight on a slow screen and on a fast one
    m.screens.forEach((s, i) => {
      for (const seconds of [reach / 2, reach, reach + beyond / 3]) {
        const here = at(s.paces, seconds), there = at(P, seconds);
        if (Math.abs(here - there) > there * NEAR) fail(`at ${SCREENS[i]} steps a second it flies at ${times(here)} after ${seconds.toFixed(1)} seconds, at ${Math.round(1 / STEP)} steps a second at ${times(there)}`);
      }
      if (s.fastest > cap * W * (1 + 1e-6)) fail(`at ${SCREENS[i]} steps a second it flies faster than the hard cap: ${times(s.fastest)}`);
    });
    // stopping
    for (const [name, s] of Object.entries(m.stopped)) {
      const where = `${name === "far" || name === "slow" ? "a place far ahead" : "a place close before it"}${name.startsWith("slow") ? ", on a very slow screen" : ""}`;
      if (!s.arrived) fail(`sent to ${where} at full speed, it never arrives`);
      if (s.off > 0.1) fail(`sent to ${where} at full speed, it stops ${s.off.toFixed(2)} units from it`);
      if (s.past > 0.01) fail(`sent to ${where} at full speed, it flies ${s.past.toFixed(2)} units past it`);
      if (s.cameIn > SOFT * W) fail(`sent to ${where} at full speed, it comes in at ${times(s.cameIn)} and stops dead`);
      // a stop spends its speed: the next flight begins as the first one did
      if (!name.startsWith("slow")) s.again.forEach((pace, i) => { if (Math.abs(pace - P[i]) > Math.max(P[i] * NEAR, 0.05)) fail(`after a stop at ${where} the next flight does not begin as a first one does: ${times(pace)} after ${(i + 1) / 10} seconds, a first flight ${times(P[i])}`); });
    }
    // turning
    if (!(m.sharp.pace < top * W)) fail(`${TURN.after[0]} second after a turn of ${TURN.sharp} degrees at full speed it still flies at ${times(m.sharp.pace)}: a sharp turn should cost it the speed it had`);
    if (!(m.wide.pace >= m.wide.before * TURN.keeps)) fail(`a curve of ${TURN.wide} degrees at full speed leaves it only ${times(m.wide.pace)} of ${times(m.wide.before)}: a wide curve should keep its speed`);
    if (m.circle.fastest > cap * W * (1 + 1e-6)) fail(`circling at full speed takes it past the hard cap: ${times(m.circle.fastest)}`);
    // the pointer held down
    if (m.held.far.pace < cap * W * (1 - NEAR)) fail(`with the pointer held down ${HELD.far} units before it, it only gets to ${times(m.held.far.pace)}: it should reach the hard cap, as the pointer stays ahead of it`);
    if (m.held.close.pace >= top * W) fail(`with the pointer held down ${HELD.close} unit before it, it flies at ${times(m.held.close.pace)}: held this close it should fly slowly`);
    if (!m.held.far.rests) fail(`let go at full speed, it has not come to rest after ${HELD.rest} seconds`);
    if (m.held.far.hardest > brake * HELD.hard) fail(`let go at full speed, it brakes at ${m.held.far.hardest.toFixed(0)} units a second, per second: it should glide out with its usual braking (${brake})`);
    if (!m.held.edge.stopped) fail("with the pointer held down toward the edge of the world, it never gets there");
    else if (m.held.edge.cameIn > SOFT * W || m.held.edge.hardest > brake * HELD.hard) fail(`with the pointer held down toward the edge of the world, it flies into the edge at ${times(m.held.edge.cameIn)}, braking at ${m.held.edge.hardest.toFixed(0)} units a second, per second: it should brake for the edge as for any place (${brake})`);
    // a stone in the way
    if (!m.stone.arrived || m.stone.took === null) fail("with a stone in its way at full speed it never gets to the place behind it");
    else if (m.stone.took > STONE.within) fail(`a stone in its way at full speed holds it for ${m.stone.took.toFixed(1)} seconds`);
    if (m.stone.slowest < top * W) fail(`a stone in its way at full speed slows it to ${times(m.stone.slowest)}: it should see the stone in time and fly round it`);
    if (m.stone.inside) fail("it flies through a stone that stands in its way");
  }
  // walking
  if (Math.abs(m.walked[0] - m.walk) > 1e-6 || Math.abs(m.walked[1] - m.walk) > 1e-6) fail(`walking is no longer one even pace of ${m.walk}: between ${m.walked[0].toFixed(3)} and ${m.walked[1].toFixed(3)}`);
  // walking round stones
  if (!m.wall.arrived) fail("walking to a place behind two stones, it never gets there");
  else {
    if (m.wall.short > WALL.short) fail(`walking to a place behind two stones it is held up on the way (${m.wall.short} steps shorter than its even pace): it should find the way round before it sets off and never touch them`);
    if (m.wall.extra > WALL.room) fail(`walking to a place behind two stones it goes ${m.wall.extra.toFixed(1)} units further than the straight line: the way round should be the short one`);
  }
}

if (failures.length) {
  console.error(`\nFlight check failed:\n${failures.map(f => `  - ${f}`).join("\n")}\n`);
  process.exit(1);
}
const { top, reach, cap, beyond } = m.flight;
console.log(`Flight check passed: max speed ${top} times walking after ${reach} seconds, hard cap ${cap} times after ${reach + beyond}.`);
