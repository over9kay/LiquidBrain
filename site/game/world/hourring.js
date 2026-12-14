/* ------------------------------------------------------------------
   HOUR RING — the Ring of Hours: the great round far in the
   north-east of the plain, one place in three times.

   Long ago it was a round walled garden with a pool and a tower in
   its middle (world/hourgarden.js). Now the sand lies over it, the
   wall is worn and broken, and the tower is a stump
   (world/hourdunes.js). Far ahead the sand is gone, giant plants
   have split the wall, and the pool has no floor
   (world/hourgrove.js). All three are built here, on the same plan,
   and only one of them is shown: the time the place is in.

   Before its gate, on the south side, stands a sundial
   (world/hourdial.js). It is there in every time, and it is where
   the time is turned: with the pointer from the Wind Ruins set into
   it, the shadow the lantern throws of that pointer is a hand
   (scene.js, "the Ring of Hours"). A second one stands on the
   terrace of the orchard, the walled yard in the east of the round
   (world/hourorchard.js), and a third on the middle floor of the
   tower (world/hourtower.js). By the pool's east rim lies the bed a
   seed is set into long ago, and what grows from it
   (world/hourseed.js). In the north stands the hall of marks, with a
   fourth sundial inside it (world/hourhall.js). In the west stands
   the water house, whose sluice wheel drains the pool long ago
   (world/hourwater.js); the tower's lowest door then stands dry and
   leads to the room under the tower (world/hourunder.js).

   The three times hold only in this round. The plain outside keeps
   its own time.

   This file lays the ground for the three looks: it gives each of
   them the same few tools to build with (a piece of round wall, a
   thing that stands by itself, a flat shape on the ground, a stretch
   that cannot be walked, ground that lies higher), keeps what each
   of them built apart, and shows one look at a time. Some things are
   there only once something has been done (a grille opened, a seed
   set): they are built apart too, and shown when it is so. It is all
   built bare so far: plain shapes to walk through and judge the
   layout by.
------------------------------------------------------------------- */
import * as THREE from "three";
import { layGarden } from "./hourgarden.js";
import { layDunes } from "./hourdunes.js";
import { layGrove } from "./hourgrove.js";
import { makeHourDial } from "./hourdial.js";
import { layOrchard } from "./hourorchard.js";
import { laySeed } from "./hourseed.js";
import { layTower } from "./hourtower.js";
import { layHall } from "./hourhall.js";
import { layWater } from "./hourwater.js";
import { layUnder } from "./hourunder.js";
import { WARM } from "./lampkit.js";

/* tweak freely */
const PLACE = { id: "hour-ring", label: "The Ring of Hours (the round in the sand)", at: [760, -1050] };   // where its middle lies on the plain
// the plan, the same in every time. Places are measured from the middle (x east, z south); directions round it are in
// degrees: 0 is east, 90 south (where the gate is), 180 west, 270 north.
// r: the wall's radius; rim: how far out the round reaches (to there the ground is the time's own); wall: the wall's
// thickness; gate: the width of the gateway; canal: from where to where the ring of water lay inside the wall;
// pool: the pool's radius; tower: the tower's; dial: how far south of the middle the sundial before the gate stands;
// lands: and how far south whoever glides here from the island is set down
const PLAN = { r: 70, rim: 77.5, wall: 2.4, gate: 9, canal: [56, 62], pool: 20, tower: 7, dial: 86, lands: 96 };
const PIECE = 20;      // a round wall is built in pieces of at most this many degrees: each sinks away by itself before the lens would cut it
const DETAIL = 420;    // from further away than this the small things of the place are not drawn (trees, trunks, the sundial): they could not be made out, and drawing them costs time
const STEP = 3.4;      // along a round thing the walker is stopped by one box for every so many units
const FACET = 2.5;     // and a round wall is drawn with one flat face for every so many units
const TALLEST = 40;    // how tall the tallest thing in it is (the tower long ago): the room the map editor gives the place
// the warm light on the paving under a lamp: the strength of the wash and the broken rim by night, and the number of dashes in half a round
const LAMP = { wash: 0.32, rim: 0.72, dashes: 12 };
export const LOOKS = ["then", "now", "ahead"];   // the three times, as the saved game names them: long ago, now, far ahead

/* a piece of round wall as one shape: from the angle a0 to a1 (radians), between the radii r0 and r1, standing from the
   height y up by `tall`. Its faces are sorted in two: the top and what faces the lens are pale (the first material),
   every other face is the second, which the pen hatches where the light does not reach it */
const sector = (a0, a1, r0, r1, tall, y) => {
  const n = Math.max(1, Math.ceil((a1 - a0) * r1 / FACET)), pale = [], dim = [];
  const at = (a, r, h) => new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r);
  const quad = (p, q, r, s, out) => {
    const normal = new THREE.Vector3().subVectors(q, p).cross(new THREE.Vector3().subVectors(r, p)).normalize();
    const turned = normal.dot(out) < 0, corners = turned ? [p, s, r, q] : [p, q, r, s];
    if (turned) normal.negate();
    const into = normal.y > 0.5 || normal.z > 0.3 ? pale : dim;
    for (const i of [0, 1, 2, 0, 2, 3]) into.push(...corners[i].toArray());
  };
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, out = at((a + b) / 2, 1, 0);
    quad(at(a, r1, y), at(b, r1, y), at(b, r1, y + tall), at(a, r1, y + tall), out);
    quad(at(a, r0, y), at(b, r0, y), at(b, r0, y + tall), at(a, r0, y + tall), out.clone().negate());
    quad(at(a, r0, y + tall), at(b, r0, y + tall), at(b, r1, y + tall), at(a, r1, y + tall), new THREE.Vector3(0, 1, 0));
    if (y > 0) quad(at(a, r0, y), at(b, r0, y), at(b, r1, y), at(a, r1, y), new THREE.Vector3(0, -1, 0));
  }
  quad(at(a0, r0, y), at(a0, r1, y), at(a0, r1, y + tall), at(a0, r0, y + tall), new THREE.Vector3(Math.sin(a0), 0, -Math.cos(a0)));
  quad(at(a1, r0, y), at(a1, r1, y), at(a1, r1, y + tall), at(a1, r0, y + tall), new THREE.Vector3(-Math.sin(a1), 0, Math.cos(a1)));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([...pale, ...dim], 3));
  geo.addGroup(0, pale.length / 3, 0);
  geo.addGroup(pale.length / 3, dim.length / 3, 1);
  geo.computeVertexNormals();
  return geo;
};

export const makeHourRing = (kit) => {
  const { scene, camera, flat, inkLine, lines, cast, putAway, clip, sinks, put, progress, OUTLINE, FINE } = kit;
  const P = PLAN, g = new THREE.Group();
  g.position.set(PLACE.at[0], 0, PLACE.at[1]);
  scene.add(g);
  put(g, PLACE.id, { label: PLACE.label, size: [P.rim * 2, TALLEST, P.rim * 2] });   // the map editor lists it
  g.updateWorldMatrix(true, false);
  const world = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld);
  const rad = THREE.MathUtils.degToRad;
  const firm = inkLine("ink", 1.8, OUTLINE);
  const light = flat(WARM.light, { transparent: true, depthWrite: false, polygonOffset: false, opacity: 0 });
  const rim = inkLine(WARM.heart, 1.3, { ...FINE, opacity: 0 });
  const lamps = [];
  let dark = 0;
  const edges = (geo) => [...new THREE.EdgesGeometry(geo, 20).attributes.position.array];

  /* ---------- the tools a look is built with. Whatever is built with them belongs to that look alone ---------- */
  // name → { on, sunless, group, small, shadows, obstacles, casts, heights, hits }: when it is there (on(state), see show()
  // below), whether the sun does not reach it (a room: its things lay no shadow on the plain), what stands in it (its
  // small things apart), its shadows, what of it cannot be walked through, where its ground lies higher, and what of it
  // can be clicked
  const built = {}, raised = [], grounds = [];   // (raised: what belongs to a floor that lies higher, see finish(); grounds: the flat shapes on the ground, see floor())
  const builder = (name, on, sunless = false) => {
    const group = new THREE.Group(), small = new THREE.Group(), shadows = new THREE.Group(), mine = built[name] = { on, sunless, group, small, shadows, obstacles: [], casts: [], heights: [], hits: [] };
    group.add(small);
    g.add(group);
    scene.add(shadows);   // shadows are laid out on the plain itself, not in the place
    const boxOf = (spots) => ({ minX: Math.min(...spots.map(p => p[0])), maxX: Math.max(...spots.map(p => p[0])), minZ: Math.min(...spots.map(p => p[2])), maxZ: Math.max(...spots.map(p => p[2])) });
    // a thing is finished: it gets its shadow, it sinks away by itself before the lens would cut it, and it stands in the way.
    // foot: the outline of its foot, as [x, z] in its own group; tall: its height; y: how high over the ground its foot lies;
    // blocks: false for what can be walked under or through; boxes: the pieces of its foot that stand in the way (else all
    // of it); small: true for a thing that is not drawn from far away (DETAIL); floor: { south, top } for a floor that
    // lies higher and for what stands on it: where that floor's south edge lies (z), and how high it is. All of it
    // sinks away before the lens together, but never lower than the wanderer stands: whoever climbs to it sees it rise
    // beside the stair, and it stands whole under whoever is on it (frame(), below)
    const finish = (s, foot, tall, { y = 0, blocks = true, boxes = null, small: little = false, floor = null } = {}) => {
      (little ? small : group).add(s);
      s.updateWorldMatrix(true, false);
      const at = (p, h) => new THREE.Vector3(p[0], h, p[1]).applyMatrix4(s.matrixWorld).toArray();
      const shadow = cast([...foot.map(p => at(p, y)), ...foot.map(p => at(p, y + tall))]);
      shadows.add(shadow);
      mine.casts.push(shadow);
      const entry = sinks(s, floor ? world(0, 0, floor.south).z : boxOf(foot.map(p => at(p, 0))).maxZ, [shadow]);
      if (floor) raised.push({ entry, top: floor.top });
      if (blocks) for (const b of boxes || [foot]) mine.obstacles.push({ box: boxOf(b.map(p => at(p, 0))) });
      return s;
    };
    // a solid that stands by itself at a spot, turned: its shapes as [shape, material, outlined?], then as for finish().
    // on: how high the floor lies it stands on (a thing on a terrace; what is handed back is then the thing up there, and
    // it sinks away down to the ground)
    const stand = (x, z, turn, shapes, foot, tall, more = {}) => {
      const s = new THREE.Group(), top = more.on ? new THREE.Group() : s;
      s.position.set(x, 0, z);
      s.rotation.y = turn;
      if (more.on) { top.position.y = more.on; s.add(top); }
      const outline = [];
      for (const [geo, mat, outlined = true] of shapes) { top.add(new THREE.Mesh(geo, mat)); if (outlined) outline.push(...edges(geo)); }
      if (outline.length) top.add(lines(outline, firm));
      finish(s, foot, tall, more.on ? { ...more, y: more.on } : more);
      return top;
    };
    // a stretch of round wall, kerb or rim: from one direction to another (degrees), its radius, thickness and height,
    // and its two materials (pale, shaded). y: how high over the ground it hangs; blocks: false if it can be walked
    // under; piece: in pieces of how many degrees (a low thing need not sink in small pieces); trim: a glazed band
    const arc = (from, to, r, thick, tall, mats, more = {}) => {
      const piece = more.piece || PIECE;
      for (let a = from; a < to - 1e-6; a += piece) {
        const b = Math.min(to, a + piece), r0 = r - thick / 2, r1 = r + thick / 2, geo = sector(rad(a), rad(b), r0, r1, tall, more.y || 0);
        const n = Math.max(1, Math.ceil(rad(b - a) * r / STEP)), pt = (k, rr) => { const t = rad(a + (b - a) * k / n); return [Math.cos(t) * rr, Math.sin(t) * rr]; };
        const s = new THREE.Group();
        s.add(new THREE.Mesh(geo, mats), lines(edges(geo), firm));
        if (more.trim) {
          const band = sector(rad(a), rad(b), r0 - 0.06, r1 + 0.06, 0.5, (more.y || 0) + tall - 0.84);
          s.add(new THREE.Mesh(band, more.trim), lines(edges(band), firm));
        }
        finish(s, [pt(0, r0), pt(n, r0), pt(n, r1), pt(n / 2, r1), pt(0, r1)], tall, { ...more, boxes: Array.from({ length: n }, (_, k) => [pt(k, r0), pt(k + 1, r0), pt(k + 1, r1), pt(k, r1)]) });
      }
    };
    // a round stretch that cannot be walked though nothing stands there (water, a pit): direction to direction, radius, width
    const block = (from, to, r, wide) => {
      const n = Math.max(1, Math.ceil(rad(to - from) * r / STEP)), pt = (k, rr) => { const t = rad(from + (to - from) * k / n); return world(Math.cos(t) * rr, 0, Math.sin(t) * rr).toArray(); };
      for (let k = 0; k < n; k++) mine.obstacles.push({ box: boxOf([pt(k, r - wide / 2), pt(k + 1, r - wide / 2), pt(k + 1, r + wide / 2), pt(k, r + wide / 2)]) });
    };
    // a flat shape on the ground (it hides nothing and nothing flickers on it). layer: what lies on top of what, 0 lowest
    const floor = (geo, mat, layer = 0, x = 0, z = 0, turn = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.rotation.set(-Math.PI / 2, 0, turn);
      m.position.set(x, 0.01, z);
      m.renderOrder = -0.9 + layer * 0.01;
      group.add(m);
      grounds.push(m);
      return m;
    };
    const ground = (name) => flat(name, { polygonOffset: false, depthWrite: false });   // the material of such a shape
    // lines on the ground or in the air: a list of strokes, each a list of [x, y, z] points
    const draw = (strokes, mat) => {
      const segs = [];
      for (const way of strokes) for (let i = 0; i < way.length - 1; i++) segs.push(...way[i], ...way[i + 1]);
      const l = lines(segs, mat);
      small.add(l);
      return l;
    };
    // At night a lamp lays a warm patch on the ground. Draw only the part inside the walls, from
    // 'start' through 'span' degrees counterclockwise from east (the plane's second axis points north).
    const lamplight = (at, x, z, r, start, span) => {
      const count = Math.round(LAMP.dashes * span / 180), step = rad(span) / count;
      lamps.push({ at, reach: r, color: light.color, power: () => group.visible ? dark : 0 });
      floor(new THREE.CircleGeometry(r, count * 3, rad(start), rad(span)), light, 4, x, z).renderOrder = -0.75;   // between the sun's shadow and the lamp's
      const point = (a) => [x + r * Math.cos(a), 0.035, z - r * Math.sin(a)];
      draw(Array.from({ length: count }, (_, i) => {
        const a = rad(start) + i * step;
        return [point(a), point(a + step / 3), point(a + 2 * step / 3)];
      }), rim);
    };
    // a round on the ground drawn in strokes with gaps between them, by a hand that wavers a little
    const round = (r, seed, y = 0.03) => {
      const strokes = [], h = (i, k) => kit.hash(i, seed, k);
      for (let a = 0, i = 0; a < Math.PI * 2 - 0.02; i++) {
        const wide = r < 25 ? 2.2 : 1, end = Math.min(a + (0.35 + h(i, 61) * 0.5) * wide, Math.PI * 2), rr = r + (h(i, 63) - 0.5) * 0.8, n = Math.max(2, Math.round((end - a) * r / 4));
        strokes.push(Array.from({ length: n + 1 }, (_, j) => { const t = a + (end - a) * j / n; return [Math.cos(t) * rr, y, Math.sin(t) * rr]; }));
        a = end + (0.04 + h(i, 62) * 0.1) * wide;
      }
      return strokes;
    };
    // a straight-sided stretch that cannot be walked though nothing is drawn for it here: from where to where (x, z)
    const shut = (x0, z0, x1, z1) => { mine.obstacles.push({ box: boxOf([world(x0, 0, z0).toArray(), world(x1, 0, z1).toArray()]) }); };
    // where the ground lies higher than the plain: how high at a spot (x east, z south of the middle), 0 where it does not
    const height = (at) => { mine.heights.push(at); };
    // a thing that can be clicked: a shape (drawn or not) that says what it is (scene.js reads that)
    const hit = (m, what, value = true) => { m.userData[what] = value; mine.hits.push(m); if (!m.parent) small.add(m); return m; };
    // things that are there only at some times of this look: when(state) says whether (state: see show() below)
    let parts = 0;
    const when = (test) => builder(`${name} ${++parts}`, (state) => on(state) && test(state), sunless);
    return { kit, plan: P, group: small, rad, firm, fine: inkLine("ink", 1.3, FINE), edges, stand, arc, block, shut, height, hit, when, floor, ground, draw, lamplight, round, world };
  };

  /* ---------- what is there in every time, the three looks, and what lies in them ---------- */
  const looks = { always: builder("always", () => true) };
  for (const name of LOOKS) looks[name] = builder(name, (state) => state.look === name && !state.under);
  const room = builder("under", (state) => state.under, true);   // the room under the tower: while the wanderer is in it, nothing else of the place is there
  const gateDial = makeHourDial(looks.always, [0, P.dial], { name: "gate" });   // the sundial before the gate
  const garden = layGarden(looks.then);
  layDunes(looks.now);
  layGrove(looks.ahead);
  const orchard = layOrchard(looks, makeHourDial);   // the walled yard in the east, with its terrace and its own sundial
  const tower = layTower(looks, makeHourDial);       // the tower's middle floor, open to the lens, with the third sundial
  const seed = laySeed(looks, tower.top);            // the bed by the pool's east rim, and what grows from a seed set into it: the way up to that floor
  const hall = layHall(looks, makeHourDial);         // the hall of marks in the north, with the fourth sundial inside it
  const water = layWater(looks);                     // the water house in the west, its sluice wheel, and the runnel from the pool to the ring of water
  const under = layUnder(room);                      // the room under the tower, behind its lowest door
  const dials = [gateDial, orchard.dial, tower.dial, hall.dial];
  clip(g);
  // (the ground itself is not cut away before the lens, here as on the rest of the plain: only what stands on it)
  for (const m of grounds) m.material.clippingPlanes = null;

  // What is shown follows from the place's state: look: the time it is in ("then", "now" or "ahead"); grille: the
  // orchard's grille has been opened; seed: a seed has been set into the bed by the pool; within: the wanderer stands
  // inside the tower (long ago it is drawn cut open then); bridge: the tower's drawbridge has been let down, long ago;
  // hall: the wanderer stands inside the hall of marks (long ago it is drawn cut open then too); bar: the bar of the
  // hall's doors has been lifted, long ago; top: the tower's top door has been opened by its four signs, long ago;
  // up: the wanderer is up in the hour chamber, the tower's open top (it counts as outside the tower's inside then);
  // hand: the third hand has been taken from the chamber's dial; dry: the pool has been drained by the water house's
  // sluice wheel, long ago; under: the wanderer is in the room under the tower (nothing else of the place is there
  // then). What does not belong to that state is put away: not drawn, without shadows (the lantern's too), not in the
  // way, not to be clicked
  let state = null;
  const shows = () => Object.values(built).filter(b => b.on(state));
  const show = (to) => {
    const look = to && LOOKS.includes(to.look) ? to.look : "now";
    const dry = !!(to && to.dry), under = look === "then" && dry && !!(to && to.under), up = look === "then" && !under && !!(to && to.up);
    state = { look, grille: !!(to && to.grille), seed: !!(to && to.seed), within: !!(to && to.within) && !up && !under, bridge: !!(to && to.bridge), hall: !!(to && to.hall), bar: !!(to && to.bar), top: !!(to && to.top), up, hand: !!(to && to.hand), dry, under };
    for (const b of Object.values(built)) {
      const on = b.on(state);
      b.group.visible = on;
      b.shadows.visible = on && !b.sunless;
      for (const m of b.casts) putAway(m, !on);
      for (const m of b.hits) m.userData.off = !on;
    }
    for (const d of dials) d.lit(look);
    garden.low.show(dry);
    water.set(dry);
  };
  // (a game that is opened again on the tower's middle floor, or in the hall, must find it open from the first moment)
  const saved = progress.hours || {}, left = progress.walker, out = !!left && !progress.inside && !progress.below;
  show({ look: saved.time, grille: saved.grille, seed: saved.seed, within: out && tower.within(left.x, left.z), bridge: saved.bridge, hall: out && hall.within(left.x, left.z), bar: saved.bar, top: saved.top, up: out && saved.up && tower.within(left.x, left.z), hand: progress.thirdHand,
    dry: saved.dry, under: out && saved.under && tower.within(left.x, left.z) });

  const mid = world(0, 0, 0), spot = new THREE.Vector3();
  return {
    obstacles: () => shows().flatMap(b => b.obstacles),   // what stands in the way in the state it is in
    at: { x: mid.x, z: mid.z },             // its middle, for the stone ring on the island that looks at it
    lands: world(0, 0, P.lands).setY(0),    // where whoever glides here from the island comes down: before the gate and its sundial
    inside: world(0, 0, P.r * 0.6),         // a place inside it, on the way from the gate to the middle (for the debug window)
    show,                                   // show a state: { look, grille, seed, within, bridge, hall, bar, top, up, hand, dry, under }
    shown: () => state.look,
    lamps,
    night: (k) => { dark = k; light.opacity = LAMP.wash * k; rim.opacity = LAMP.rim * k; },
    // The local time reaches to the landing in front of the gate. Outside it the planet and watch are their old selves.
    mark: ({ x, z }) => {
      g.worldToLocal(spot.set(x, 0, z));
      return Math.hypot(spot.x, spot.z) <= P.lands ? gateDial.mark(state.look) : null;
    },
    dials,                                  // its sundials (world/hourdial.js): before the gate, on the orchard's terrace, on the tower's middle floor, in the hall of marks
    tower,                                  // the tower: its middle floor, its wheel and its drawbridge, its top door and the hour chamber (world/hourtower.js)
    orchard,                                // the orchard: its grille, its tall tree (world/hourorchard.js)
    seed,                                   // the bed by the pool (world/hourseed.js)
    hall,                                   // the hall of marks: its doors, its sundial (world/hourhall.js)
    water,                                  // the water house: its sluice wheel (world/hourwater.js)
    low: garden.low,                        // the tower's lowest door, dry once the pool is drained (world/hourgarden.js)
    under,                                  // the room under the tower (world/hourunder.js)
    meshes: Object.values(built).flatMap(b => b.hits),   // everything in it that can be clicked
    // how high the ground lies at a spot of the plain in the state it is in: 0 nearly everywhere, more on the orchard's
    // terrace, on its stair, on the dune that lies against its wall
    heightAt: (x, z) => {
      g.worldToLocal(spot.set(x, 0, z));
      if (Math.hypot(spot.x, spot.z) > P.rim) return 0;
      let h = 0;
      for (const b of shows()) for (const at of b.heights) h = Math.max(h, at(spot.x, spot.z));
      return h;
    },
    // every frame: the small things show only from near enough, and each sundial does its work (world/hourdial.js).
    // light(dial): the carried lantern's light for that dial, or null; high: how high the wanderer stands just now.
    // Gives back, for the dial the pointer stands in, the time its shadow rests on (or null)
    frame: (dt, light, still, high) => {
      const near = Math.hypot(camera.position.x - mid.x, camera.position.z - mid.z) < DETAIL;
      for (const name of Object.keys(built)) built[name].small.visible = near;
      for (const r of raised) r.entry.least = THREE.MathUtils.clamp(high / r.top, 0, 1);
      let over = null;
      for (const d of dials) over = d.frame(dt, light(d), still) || over;
      tower.frame(dt);
      water.frame(dt);
      return over;
    },
  };
};
