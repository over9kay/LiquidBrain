/* ------------------------------------------------------------------
   ISLAND — the island of ruins that hangs in the sky over the avenue,
   its shadow on the sand, and the cold bowl that stands under it.

   A flat-topped rock, torn loose long ago, with smaller pieces hanging
   to its west (up and down, the last the highest of all) and to its
   east (each lower than the last).
   What is left of an old observatory stands on it: a broken dome, columns,
   an arch, and a stair of slabs that hangs from its southern tip and
   ends in the air. It is seen from the very first picture, pale as
   things far off, and gains colour as you walk up the avenue until its
   underside fills the sky overhead.

   By day its shadow lies on the sand east of the road and wanders with
   the sun. Under the stair, beside the road, stands a wide stone bowl
   with soot in it and a flame cut into its foot: cold and empty, until
   a lantern that carries the warm flame of the Lamp Well lights it.
   Then it burns for good, and its warm air carries the wanderer up to
   the foot of the hanging stair (scene.js, "the Wind Ruins").

   Up there the same rock is the ground: this file says where one can
   stand on it and how high (floorAt), and what stands in the way. At
   the head of the stair stands a tall obelisk with the wind's name cut
   down its face, the big sister of the small one near the start: all
   over the ruin the wanderer flies. In its middle, before the dome, lies
   the court of winds (windcourt.js). East of it five small stones step
   down and away over the air, the lee stones, and on the last of them
   stands a great vane, a stone sail on a post (windvane.js, with the
   small wind plates that tell of a gust). From that last stone a long
   stair of slabs hangs on chains, back west under the stones and under
   the island itself, to a stairwell that leads up to a trapdoor in the
   court's floor (chainwalk.js). West of the island five stones hang
   up the wind, the weather stairs: a gust pushes whoever stands on them
   in the open, low walls give shelter, two bowls lift, and on the
   highest stands the other great vane (weatherstairs.js). With both
   vanes turned the gate in the court opens, and the court's bowl,
   once lit, carries up through the drum to the high terrace, where
   what is left of the dome stands (winddome.js). Under it a great
   bronze ring turns and carries the wanderer up to the sundial's
   pointer (windring.js); the floor is that sundial, with three stones
   and a relief (winddial.js); and on the north rim a stone ring looks
   at a round in the sand far in the north-east, with a tongue of stone
   beside it to step off from (sightring.js; the round is hourring.js).

   The lens looks north (but for the one look through that stone
   ring), so the island is always seen from the south and from below. Its faces are three flat tones (lit,
   shade, dark); a fine line runs along its sharp edges, and a firm
   line round all of it as it is seen from where the lens stands.
------------------------------------------------------------------- */
import * as THREE from "three";
import { runeSegs } from "./runes.js";
import { makeLampKit, WARM } from "./lampkit.js";
import { layCourt, makeCourt } from "./windcourt.js";
import { makeVanes } from "./windvane.js";
import { layChainWalk, makeShaft } from "./chainwalk.js";
import { layWeather, makeWeather } from "./weatherstairs.js";
import { layDome, makeDome } from "./winddome.js";
import { layRing, makeRing } from "./windring.js";
import { layDial, makeDial } from "./winddial.js";
import { laySight } from "./sightring.js";
import { makeWindGardens } from "./windgardens.js";

/* tweak freely */
const HOME = { x: -14, z: -380 };   // the middle of the island, over the first stretch of the avenue
const TOP = 122;                    // how high its ground lies above the plain
const RIM = 6;                      // the height of the low cliff round its top
const KEEL = 40;                    // how far the rock hangs down under that, at its deepest
// its outline seen from above, point by point round its middle [x, z] (north is less z): the tip in the south is where the stair hangs
const PLAN = [[-13, -72], [36, -72], [66, -58], [61, -38], [47, -20], [56, 2], [47, 21], [34, 41], [5, 54], [-16, 70], [-29, 57], [-66, 35], [-42, 21], [-52, 1], [-43, -20], [-66, -37], [-52, -58]];
const TIP = 9;                      // which point of the outline is the southern tip
const SPINE = [-40, 44];            // the rock narrows toward a keel that runs under its middle from this z to this z
const RINGS = [[0.74, 0.38], [0.42, 0.74], [0.1, 1]];   // it narrows in rings: how much of its width is left at each, and how much of the keel's depth is reached
const DEEPEST = { z: 16, over: 80, least: 0.5 };   // where along the island the keel hangs lowest; how far from there it has risen to its least depth (a share of KEEL)
/* the pieces that hang beside it: [x, z, the height of its top, its size, a great vane on it?]. West: the weather stairs,
   five stones in one line straight up the wind from the island's west cape. A flier loses height over every gap, so the
   first, the second and the fourth each lie lower than the floor they are come to from, and near enough to be reached
   in the calm; the third and the fifth lie high, and are come to on the warm air of a bowl (weatherstairs.js); east: the
   lee stones, small, in one line straight down the wind from the island's east cape, each a little lower than the last
   and so far from it that only a gust carries a flier across (scene.js, GUST); and a few strays */
const PIECES = [
  [-64.5, 2, 117, 9], [-85, 2, 112, 9], [-110.5, 2, 127, 9], [-132.5, 2, 122, 9], [-154.5, 2, 138, 10, true],
  [79, 2, 120, 6.5], [109, 2, 118, 6.5], [139, 2, 116, 6.5], [169, 2, 114, 6.5], [201, 2, 112, 8, true],
  [-84, -62, 128, 5], [98, -52, 121, 4], [-62, 86, 96, 4], [58, 74, 90, 5],
];
const PIECE = { points: 7, rim: 0.25, keel: 1.5, rings: [[0.62, 0.45], [0, 1]], solid: 0.45 };   // a piece: the corners of its outline, its cliff and its depth (both as shares of its size), and how it narrows to a point; solid: down to this share of its depth it is rock in a flier's way all across (further down it is so narrow that a flier passes under it)
/* the ruins on the island, measured from its middle and standing on its ground. Seen from below, only what stands near its
   southern edges, or stands tall, rises over the rim: so the columns line the edges and the dome stands on a high drum */
const DOME = { x: 2, z: -30, r: 25, drum: 28 };
const COLUMNS = [[-26, 51, 20], [-38, 43, 20], [-50, 36, 11], [-60, 31, 20], [44, 19, 20], [49, -11, 8]];   // [x, z, height]; the first two carry a beam
const COLUMN = 1.7;                 // a column's half width at its foot
const ARCH = { x: 24, z: 42, half: 6, post: 9, thick: 2.2 };   // the arch at the south-east edge: half its opening, the height of its posts, its thickness
const MARKER = { x: -12, z: 58, wide: 1.8, tall: 9 };         // the obelisk at the head of the stair
/* the wind's name cut down the obelisk's south face, w i n d from the top: how high the middle of the first rune is, how far apart
   the runes are, how big each is and the pen they are cut with; the colour they glow in (the light of a word that stands), and how
   strongly by day and at night */
const NAME = { top: 7.4, pitch: 1.75, size: 0.58, pen: 2.2, glow: "light-dark(#fff8e0, #ffe6a8)", lit: [0.55, 1] };
const STAIR = { slabs: 9, wide: 7, deep: 3, thick: 1, out: 3, down: 1.1 };   // the stair that hangs from the tip: each slab lies this far further out and this much lower than the one before (low enough steps for a flier to take them)
// the small wind plates that show a gust coming (windvane.js): one at the east cape, and one on each lee stone but the last,
// at its northern rim, out of a flier's way; and one at the west cape and on each of the weather stairs but the last:
// [x, z, the height of the ground there]
const PLATES = [[52, -2.5, TOP], [77.5, -1, 120], [107.5, -1, 118], [137.5, -1, 116], [167.5, -1, 114], [-47.5, -3, TOP], [-61.5, -1.6, 117], [-82, -3.4, 112], [-107.5, -1.4, 127], [-129.5, -3, 122]];
const ROOTS = [[2, 1, 16], [6, 1, 12], [11, 1, 20], [14, 1, 14], [9, 2, 18], [4, 2, 22], [12, 2, 15]];   // what hangs down under the rock (roots, a chain): from which point of the outline, at which ring, and how long
/* its colours by day and by night (a palette of its own, like the mountain's): the lit tone, the shade tone, the dark of its
   underside, and the haze it pales into with distance */
const ROCK = { lit: "light-dark(#c2d2de,#424e7c)", shade: "light-dark(#9db3ca,#313b66)", dark: "light-dark(#7f98b6,#252d52)", haze: "light-dark(#e6efe9,#6f6594)" };
const TONE = { lit: -0.2, shade: -0.7 };   // which tone a face gets by how it is turned to the light (1 = straight at it, -1 = straight away): lit above the first, shade above the second, dark below
const CREASE = 50;                  // a fine line runs along an edge where the rock turns by more than this many degrees
const AIR = { near: 150, far: 520, most: 0.5 };   // from `far` away it has paled into the haze by `most` (0..1); nearer than `near` not at all
const INK = { firm: [0.72, 1], fine: [0.3, 0.75] };   // how strong its outline and its fine lines are from far away and from close by
const REDRAW = 0.75;                  // its outline is worked out anew when the lens has moved this far
const BOWL = { x: -16, z: 92, foot: [1.9, 1.1], neck: 1, wide: 3.2, lip: 1.9, thick: 0.12, soot: 2.85, room: 0.85, redraw: 0.15 };   // the bowl: where it stands, measured from the island's middle; its square foot (width, height); half the width of the bowl where it sits on the foot and at its lip; how high the lip is; how thick; how wide the round of soot in it; how much of its width the walker keeps clear of; and how far the lens moves before its outline is worked out anew
const FLAME = { tall: 0.66, wide: 0.22, y: 0.22 };   // the flame cut into the front of the bowl's foot: its height, half its width, how high above the ground it begins
/* the bowl's fire, once it has been lit (the bowl on the Lamp Well's floor burns the same way, world/lampwell.js): the heights of
   its flames and where across the bowl each stands; the seconds it takes to grow once the spark has fallen in; the size of the
   light it lays on the sand and how strong that is; how far outside its lip the wanderer stands to light it, and how far to the
   side of its middle (less than 0: west, so that the lantern on its right hand comes over the lip) */
const FIRE = { flames: [[2.5, 0], [1.7, -1.15], [1.5, 1.2]], grows: 1.6, glow: 8, strength: 0.13, step: 0.5, aside: -0.5 };
// the warm air over the burning bowl, drawn as short strokes that rise: how many, how long each is, how far from the bowl's
// middle they rise, how high they rise before they are gone, how fast (units a second), and how strongly they show.
// For those who asked for less motion they hang still
const WARM_AIR = { count: 9, long: 0.8, reach: 2.4, high: 14, pace: 1.7, ink: 0.5 };
// east of the court the way on lies down the wind, to the right and lower: there the lens looks that way (lens.js, lookAside
// and lookDown). from: this far east of the island's middle it begins to, and from here on it does so fully; down: how
// far it also looks down then (0..1); back: on the last lee stone nothing lies further east, and the way on is the chain
// walk at the stone's southern rim: from this far west of that stone's middle the lens begins to come back behind the
// walker, and from here on it stands there (it still looks down)
// west: on the weather side the way on lies up the wind, to the left: from this far west of the island's middle the lens
// begins to look that way, from here on it does so as far as it does there, and how far that is (0..1: the stones lie
// nearer to each other than the lee stones, so it need not draw back as far)
const ASIDE = { from: [28, 52], down: 0.5, back: [-9, -2], west: [-40, -58], most: 0.62 };
const SHINE = { pen: 2.6, fill: 0.8, time: 1.5 };   // a vane's mark in the court's floor, once the vane is turned: the pen its light is drawn with, how strongly the light fills it (0..1), and the seconds it takes to come up
// places the debug window can go to, each [east, south] of the island's middle
// (a third number: how high, for a place that lies under or over another floor)
const SPOTS = { "the court of winds": [2, 34], "the east cape": [48, 4], "the last lee stone, before the great vane": [196.5, 3], "the chain walk, under the lee stones": [120, 13.2, 90], "the landing under the court": [-5.4, 15, 66], "the west cape": [-47, 2], "the weather stairs, the second stone": [-79.5, 4.5], "the weather stairs, the fourth stone": [-126, 4.5], "the weather stairs, the highest stone": [-150.5, 2], "the high terrace, under the dome": [2, -20, 150], "the north rim, by the stone ring": [5.2, -49, 150] };
// the weather side (weatherstairs.js; the rule is scene.js's, WEATHER). from: west of this line (x) the air is the weather
// side, where a gust takes a flier back to the court; home: where in the court it is set down
const WEATHER = { from: -50, home: [-8, 15] };
const ROOF = 1.4;                   // a floor is a roof over a flier, and nothing to it, when its underside lies more than this above the flier's feet (it must be more than the step a flier takes, RUIN.step in scene.js, or the next slab of a stair would be a roof)
const LEVEL = 4;                    // a thing that stands on a floor is in a flier's way only while the flier is within this height of that floor (not for one that passes far under it, on the chain walk)
const AROUND = 60;                  // up there the wanderer may fly this far out over empty air on every side of the ruin (it sinks long before)

const LIGHT = new THREE.Vector3(-0.62, 0.62, 0.48).normalize();   // where the light comes from: the left, above, a little toward you (as the pen has it)
const smooth = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

/* a set of solid things drawn as one. Every flat face gets one of three tones by how it is turned to the light. inner: the
   edges that are always drawn (a sharp fold, the border between two tones, an open rim); outline(eye): the edges that are the
   thing's outline as seen from `eye`, one stroke after the other the way a hand would go round it */
const makeBody = () => {
  const verts = [], faces = [], sides = new Map();
  // one solid: any shape of triangles, set in its place by `at`. sure: its faces are known to be turned outward (three.js's
  // own shapes are); otherwise that is worked out here, which needs a shape that is closed all round
  const add = (geo, at = null, sure = true) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (at) g.applyMatrix4(at);
    const p = g.attributes.position, ids = new Map(), mine = [];
    // corners that lie in the same spot are one corner, so that it is known which faces meet along an edge
    const id = (i) => {
      const k = `${Math.round(p.getX(i) * 40)},${Math.round(p.getY(i) * 40)},${Math.round(p.getZ(i) * 40)}`;
      if (!ids.has(k)) { ids.set(k, verts.length); verts.push(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i))); }
      return ids.get(k);
    };
    for (let i = 0; i < p.count; i += 3) {
      const v = [id(i), id(i + 1), id(i + 2)];
      if (v[0] !== v[1] && v[1] !== v[2] && v[0] !== v[2]) mine.push({ v });
    }
    if (!sure) {
      // turn every face the same way round as its neighbours…
      const along = new Map();
      mine.forEach((f) => { for (let e = 0; e < 3; e++) { const a = f.v[e], b = f.v[(e + 1) % 3], k = a < b ? `${a}|${b}` : `${b}|${a}`; if (!along.has(k)) along.set(k, []); along.get(k).push(f); } });
      const runs = (f, a, b) => f.v.some((v, e) => v === a && f.v[(e + 1) % 3] === b);
      const todo = [mine[0]];
      mine[0].seen = true;
      while (todo.length) {
        const f = todo.pop();
        for (let e = 0; e < 3; e++) {
          const a = f.v[e], b = f.v[(e + 1) % 3];
          for (const o of along.get(a < b ? `${a}|${b}` : `${b}|${a}`)) {
            if (o.seen) continue;
            if (runs(o, a, b)) o.v.reverse();   // two neighbours run along their shared edge in opposite directions
            o.seen = true;
            todo.push(o);
          }
        }
      }
      // …and all of them outward: a closed shape turned outward holds a room of more than nothing
      let room = 0;
      for (const f of mine) room += verts[f.v[0]].dot(new THREE.Vector3().crossVectors(verts[f.v[1]], verts[f.v[2]]));
      if (room < 0) for (const f of mine) f.v.reverse();
    }
    for (const f of mine) {
      const [a, b, c] = f.v.map(i => verts[i]);
      f.n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      if (f.n.length() < 1e-7) continue;   // three corners in a row: no face at all
      f.n.normalize();
      f.c = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
      const lit = f.n.dot(LIGHT);
      f.tone = lit > TONE.lit ? 0 : lit > TONE.shade ? 1 : 2;
      faces.push(f);
      for (let e = 0; e < 3; e++) {
        const s = f.v[e], t = f.v[(e + 1) % 3], k = s < t ? `${s}|${t}` : `${t}|${s}`;
        if (!sides.has(k)) sides.set(k, []);
        sides.get(k).push({ f, a: s, b: t });
      }
    }
  };
  // once everything is added: the faces of each tone as one shape, the lines that are always drawn, and outline(eye)
  const finish = () => {
    const geos = [0, 1, 2].map((tone) => {
      const pos = [], nor = [];
      for (const f of faces) if (f.tone === tone) for (const i of f.v) { pos.push(verts[i].x, verts[i].y, verts[i].z); nor.push(f.n.x, f.n.y, f.n.z); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      return g;
    });
    const inner = [], pairs = [], fold = Math.cos(THREE.MathUtils.degToRad(CREASE));
    const seg = (a, b) => [verts[a].x, verts[a].y, verts[a].z, verts[b].x, verts[b].y, verts[b].z];
    for (const s of sides.values()) {
      if (s.length === 1) inner.push(...seg(s[0].a, s[0].b));
      if (s.length !== 2) continue;
      pairs.push(s);
      if (s[0].f.n.dot(s[1].f.n) < fold || s[0].f.tone !== s[1].f.tone) inner.push(...seg(s[0].a, s[0].b));
    }
    const to = new THREE.Vector3();
    const outline = (eye) => {
      for (const f of faces) f.front = f.n.dot(to.subVectors(eye, f.c)) > 0;
      // an edge is part of the outline where a face turned to the lens meets one turned away. Each is taken the way the
      // face turned to the lens runs along it: so the edges follow on from each other, all the way round
      const next = new Map();
      for (const [x, y] of pairs) {
        if (x.f.front === y.f.front) continue;
        const s = x.f.front ? x : y;
        if (!next.has(s.a)) next.set(s.a, []);
        next.get(s.a).push(s.b);
      }
      const segs = [];
      for (const from of [...next.keys()].sort((a, b) => a - b)) {
        let a = from;
        while (next.get(a) && next.get(a).length) { const b = next.get(a).pop(); segs.push(...seg(a, b)); a = b; }
      }
      return segs;
    };
    return { geos, inner, outline };
  };
  return { add, finish };
};

export const makeIsland = (kit) => {
  const { scene, camera, pen, token, flat, shaded, hollow, inkLine, lines, cast, clip, sinks, put, hash, circleSegs, reduceMotion, progress, far, OUTLINE, FINE } = kit;   // far: the round in the sand in the north-east (hourring.js): { at: { x, z }, lands }
  const { flame: makeFlame, spark: makeSpark } = makeLampKit(kit);
  const at = (x, y, z, turn = 0) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);

  /* ---------- a floating rock: a flat top with a given outline, a low cliff round it, and the rock under it narrowing ring by ring ---------- */
  const rock = (plan, top, rim, keel, rings, spine, deep, seed) => {
    const n = plan.length, toSpine = (z) => Math.min(spine[1], Math.max(spine[0], z));
    const levels = [plan.map(([x, z]) => [x, top, z]), plan.map(([x, z]) => [x, top - rim, z])];
    rings.forEach(([wide, down], r) => levels.push(plan.map(([x, z], i) => {
      // no two corners of a ring alike, but the last ring is the keel itself and keeps its line
      const last = r === rings.length - 1, sz = toSpine(z), k = wide * (last ? 1 : 0.85 + 0.3 * hash(seed, i, r));
      return [x * k, top - rim - keel * down * deep(z) * (last ? 1 : 0.85 + 0.3 * hash(seed, i, r + 7)), sz + (z - sz) * k];
    })));
    const pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c), low = levels[levels.length - 1];
    const flatOf = (pts, u, v) => THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[u], p[v])), []);
    for (const f of flatOf(levels[0], 0, 2)) tri(levels[0][f[0]], levels[0][f[1]], levels[0][f[2]]);
    for (let l = 0; l + 1 < levels.length; l++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(levels[l][i], levels[l][j], levels[l + 1][j]);
      tri(levels[l][i], levels[l + 1][j], levels[l + 1][i]);
    }
    if (rings[rings.length - 1][0] > 0) for (const f of flatOf(low, 0, 2)) tri(low[f[0]], low[f[1]], low[f[2]]);   // (a rock that ends in a point needs no underside)
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return { geo, levels };
  };

  /* ---------- the island and everything on and around it ---------- */
  const g = new THREE.Group();
  g.position.set(HOME.x, 0, HOME.z);
  scene.add(g);
  const high = new THREE.Group();   // all of it that hangs in the sky (the map editor, looking down, puts it away: it would cover the map)
  g.add(high);
  // (in the map editor its handle hangs where the rock does, from the keel's lowest point to the top of the dome, and it can be raised and lowered there)
  const where = put(g, "island", { label: "Flying island (the Wind Ruins, seen from the plain)", size: [132, RIM + KEEL + DOME.drum + DOME.r, 142], y: TOP - RIM - KEEL, lift: true });

  const body = makeBody();
  const deep = (z) => DEEPEST.least + (1 - DEEPEST.least) * Math.max(0, 1 - ((z - DEEPEST.z) / DEEPEST.over) ** 2);
  const main = rock(PLAN, TOP, RIM, KEEL, RINGS, SPINE, deep, 3);
  body.add(main.geo, null, false);
  const pieces = PIECES.map(([x, z, top, size, vane], i) => {
    const plan = Array.from({ length: PIECE.points }, (_, j) => {
      const a = (j / PIECE.points) * Math.PI * 2 + hash(i, j, 41), r = size * (0.7 + 0.5 * hash(i, j, 42));
      return [Math.cos(a) * r, Math.sin(a) * r * 0.8];
    });
    const piece = rock(plan, 0, size * PIECE.rim, size * PIECE.keel, PIECE.rings, [0, 0], () => 1, 50 + i);
    body.add(piece.geo, at(x, top, z), false);
    return { x, z, top, plan, vane, low: top - size * (PIECE.rim + PIECE.keel), solid: top - size * (PIECE.rim + PIECE.keel * PIECE.solid) };
  });
  // the drum (turned so that one of its flat sides faces south, where the gate is), and on its top, the high terrace,
  // what is left of the dome (winddome.js)
  body.add(new THREE.CylinderGeometry(DOME.r, DOME.r * 1.04, DOME.drum, 14), at(DOME.x, TOP + DOME.drum / 2, DOME.z, Math.PI / 14));
  const terrace = layDome({ body, dome: { x: DOME.x, z: DOME.z, top: TOP + DOME.drum } });
  const wheel = layRing({ body, at, dome: { x: DOME.x, z: DOME.z, top: TOP + DOME.drum } });   // the bronze ring's stone foot (windring.js)
  // the stone ring on the north rim, which looks at the round in the sand far in the north-east, and the tongue of
  // stone beside it (sightring.js)
  g.updateMatrix();
  const farAt = new THREE.Vector3(far.at.x, 0, far.at.z).applyMatrix4(g.matrix.clone().invert());
  const sight = laySight({ body, at, dome: { x: DOME.x, z: DOME.z, top: TOP + DOME.drum }, far: { x: farAt.x, z: farAt.z } });
  const dial = layDial({ body, at, dome: { x: DOME.x, z: DOME.z, top: TOP + DOME.drum }, wall: terrace.wall });   // the sundial in the terrace's floor, its three stones and the relief (winddial.js)
  // the columns, eight-sided, a little narrower at the top; a beam lies across the first two
  for (const [x, z, tall] of COLUMNS) body.add(new THREE.CylinderGeometry(COLUMN * 0.82, COLUMN, tall, 8), at(x, TOP + tall / 2, z));
  {
    const [[x0, z0, tall], [x1, z1]] = COLUMNS, long = Math.hypot(x1 - x0, z1 - z0) + COLUMN * 3;
    body.add(new THREE.BoxGeometry(long, COLUMN * 1.2, COLUMN * 2.4), at((x0 + x1) / 2, TOP + tall + COLUMN * 0.6, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0)));
  }
  // the arch: two posts and a half round over them
  for (const s of [-1, 1]) body.add(new THREE.BoxGeometry(ARCH.thick, ARCH.post, ARCH.thick), at(ARCH.x + s * ARCH.half, TOP + ARCH.post / 2, ARCH.z));
  body.add(new THREE.TorusGeometry(ARCH.half, ARCH.thick * 0.62, 4, 10, Math.PI), at(ARCH.x, TOP + ARCH.post, ARCH.z));
  // the small obelisk at the head of the stair, and the stair itself: slabs that hang in the air, each lower and further out
  body.add(new THREE.BoxGeometry(MARKER.wide, MARKER.tall, MARKER.wide), at(MARKER.x, TOP + MARKER.tall / 2, MARKER.z));
  body.add(new THREE.ConeGeometry(MARKER.wide * 0.7, MARKER.wide, 4), at(MARKER.x, TOP + MARKER.tall + MARKER.wide / 2, MARKER.z, Math.PI / 4));
  const slabs = Array.from({ length: STAIR.slabs }, (_, k) => ({ x: PLAN[TIP][0], z: PLAN[TIP][1] + (k + 0.6) * STAIR.out, top: TOP - (k + 0.4) * STAIR.down }));   // (the first one overlaps the tip)
  for (const s of slabs) body.add(new THREE.BoxGeometry(STAIR.wide, STAIR.thick, STAIR.deep), at(s.x, s.top - STAIR.thick / 2, s.z));

  // the colours are worked out here, not by the scene's tint(): the island pales with distance, as the mountain does
  const tones = Object.fromEntries(Object.entries(ROCK).map(([k, c]) => [k, { day: new THREE.Color(token(c, "light")), night: new THREE.Color(token(c, "dark")), now: new THREE.Color() }]));
  const mats = ["lit", "shade", "dark"].map(() => new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }));
  const fineInk = inkLine("ink", 1.4, { over: 0.02, wob: 0.7, breaks: 0.15 }), firmInk = inkLine("ink", 2, { over: 0, wob: 0.8 });
  // the court of winds before the dome (windcourt.js), and the great vanes on the outermost stones with the wind plates (windvane.js)
  const court = layCourt({ body, at, top: TOP, dome: { x: DOME.x, z: DOME.z, r: DOME.r * 1.04 } });
  const winds = makeVanes({
    kit, high, body, makeBody, mats, fineInk, firmInk, at, plates: PLATES,
    vanes: pieces.filter(p => p.vane).map(p => ({ name: p.x > 0 ? "east" : "west", x: p.x, z: p.z, top: p.top })),
    turned: (name) => !!(progress.ruins && progress.ruins[name]),
  });
  // the way back underneath: the chain walk from the last lee stone to the stairwell under the court (chainwalk.js)
  const lastLee = pieces.find(p => p.vane && p.x > 0), lee = pieces.filter(p => p.x > 0 && p.z === lastLee.z).sort((a, b) => a.x - b.x);   // the lee stones: the pieces east of the island that lie in one line with the vane's stone
  const walk = layChainWalk({ body, at, top: TOP, stones: lee.map(p => ({ x: p.x, z: p.z, top: p.top, tip: p.low })) });
  // the weather stairs: the pieces west of the island that lie in one line with the west vane's stone, the nearest first,
  // with their walls and bowls (weatherstairs.js)
  const lastWest = pieces.find(p => p.vane && p.x < 0), stairs = pieces.filter(p => p.x < 0 && p.z === lastWest.z).sort((a, b) => b.x - a.x);
  const weather = layWeather({ body, at, stones: stairs.map(p => ({ x: p.x, z: p.z, top: p.top, plan: p.plan.map(([x, z]) => [p.x + x, p.z + z]) })) });

  const { geos, inner, outline } = body.finish();
  inner.push(...court.floor, ...walk.chains, ...weather.drifts, ...terrace.lines, ...dial.lines);
  // what hangs down under the rock: each a fine line, bowed a little
  for (const [i, ring, long] of ROOTS) {
    const [x, y, z] = main.levels[ring + 1][i], bow = (hash(i, ring, 5) - 0.5) * long * 0.25;
    inner.push(x, y, z, x + bow, y - long * 0.5, z, x + bow, y - long * 0.5, z, x + bow * 0.4, y - long, z);
  }

  geos.forEach((geo, i) => { const m = new THREE.Mesh(geo, mats[i]); m.frustumCulled = false; high.add(m); });
  const fineLines = lines(inner, fineInk, { sub: 0.2 });
  const firmLines = lines([], firmInk, { sub: 0.2, byPlace: true });   // set anew as the lens moves: each stroke keeps its own hand
  high.add(fineLines, firmLines);
  const shaft = makeShaft({ kit, high, mats, fineInk, top: TOP, walk, open: !!(progress.ruins && progress.ruins.trap) });
  const crown = makeDome({ kit, high, top: TOP + DOME.drum, well: terrace.well });
  const sundial = makeDial({ kit, high, top: TOP + DOME.drum, dial });
  const ring = makeRing({ kit, high, fineInk, dome: { x: DOME.x, z: DOME.z, top: TOP + DOME.drum }, taken: !!progress.pointer });
  const gate = makeCourt({ kit, high, makeBody, mats, fineInk, firmInk, flame: makeFlame, spark: makeSpark, top: TOP, court, open: !!(progress.ruins && progress.ruins.gate), lit: !!(progress.ruins && progress.ruins.court) });
  const lifts = makeWeather({ kit, high, flame: makeFlame, spark: makeSpark, fineInk, bowls: weather.bowls, lit: (i) => !!(progress.ruins && progress.ruins[`lift${i + 1}`]) });
  const gardens = makeWindGardens({ kit, high, top: TOP, dome: DOME, columns: COLUMNS, slabs, stair: STAIR, pieces, arch: ARCH, plan: PLAN });
  // the wind's name down the obelisk's south face: cut in ink, and once more over that in the light of a word that stands
  const nameSegs = [];
  [..."wind"].forEach((letter, n) => nameSegs.push(...runeSegs(letter, MARKER.x, TOP + NAME.top - n * NAME.pitch, NAME.size, MARKER.z + MARKER.wide / 2 + 0.03)));
  const nameLit = inkLine(NAME.glow, NAME.pen, { over: 0, wob: 0.4, opacity: NAME.lit[0] });
  const litName = lines(nameSegs.map((v, i) => (i % 3 === 2 ? v + 0.01 : v)), nameLit);
  litName.renderOrder = 0.2;
  high.add(lines(nameSegs, inkLine("ink", NAME.pen, { over: 0.02, wob: 0.4 })), litName);
  // the two vanes' marks in the court's floor, each drawn once more in that light: it comes up when its vane has swung round
  const shine = winds.vanes.map((v) => {
    const M = court.marks[v.name], ink = inkLine(NAME.glow, SHINE.pen, { over: 0, wob: 0.4, opacity: 0 }), drawn = lines(M.segs.map((n, i) => (i % 3 === 1 ? n + 0.01 : n)), ink);
    drawn.renderOrder = 0.2;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(M.fill, 3));
    const filled = new THREE.Mesh(geo, flat(NAME.glow, { side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    filled.renderOrder = -0.76;   // under every line
    filled.frustumCulled = false;
    high.add(filled, drawn);
    return { v, ink, drawn, filled, k: v.isTurned() ? 1 : 0 };
  });

  /* ---------- its shadow on the sand: the outline of the whole rock, and one for each piece beside it ---------- */
  const world = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld).toArray();
  // (it hangs far above any lantern: a lantern throws no shadow of it)
  const shadows = [cast([...main.levels[1], ...main.levels[main.levels.length - 1]].map(p => world(...p)), { lantern: false })];
  for (const p of pieces) shadows.push(cast([...p.plan.map(([x, z]) => world(p.x + x, p.top, p.z + z)), world(p.x, p.low, p.z)], { lantern: false }));
  scene.add(...shadows);

  /* ---------- the cold bowl under the stair: a square foot, a wide shallow bowl on it, soot inside, a flame cut into the foot ---------- */
  const bowl = new THREE.Group();
  bowl.position.set(HOME.x + BOWL.x, 0, HOME.z + BOWL.z);
  scene.add(bowl);
  put(bowl, "fire-bowl", { label: "Cold bowl under the island", size: [BOWL.wide * 2, BOWL.lip, BOWL.wide * 2] });
  const [footW, footH] = BOWL.foot;
  const stone = makeBody();
  stone.add(new THREE.BoxGeometry(footW, footH, footW), at(0, footH / 2, 0));
  stone.add(new THREE.CylinderGeometry(BOWL.wide, BOWL.neck, BOWL.lip - BOWL.thick - footH, 18), at(0, (BOWL.lip - BOWL.thick + footH) / 2, 0));
  stone.add(new THREE.CylinderGeometry(BOWL.wide, BOWL.wide, BOWL.thick, 18), at(0, BOWL.lip - BOWL.thick / 2, 0));
  const made = stone.finish(), pale = flat("lav-lt"), dim = shaded("lav");
  made.geos.forEach((geo, i) => bowl.add(new THREE.Mesh(geo, i ? dim : pale)));
  const bowlEdges = lines(made.inner, inkLine("ink", 1.8, OUTLINE));
  const bowlRound = lines([], inkLine("ink", 1.8, { over: 0, wob: 0.6 }), { sub: 1.2, byPlace: true });
  // the soot: a dark round lying in the bowl, with a line round it
  const soot = new THREE.Mesh(new THREE.CircleGeometry(BOWL.soot, 28), hollow("lav", { polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  soot.rotation.x = -Math.PI / 2;
  soot.position.y = BOWL.lip + 0.005;
  const round = circleSegs(BOWL.soot, BOWL.soot, 28), sootRim = [];
  for (let i = 0; i < round.length; i += 3) sootRim.push(round[i], BOWL.lip + 0.012, round[i + 1]);
  // the flame on the foot's front: a drop with a smaller one in it
  const drop = (wide, tall, y) => {
    const pts = [[0, tall], [wide * 0.45, tall * 0.62], [wide, tall * 0.3], [wide * 0.6, tall * 0.04], [0, 0], [-wide * 0.6, tall * 0.04], [-wide, tall * 0.3], [-wide * 0.45, tall * 0.62], [0, tall]], segs = [];
    for (let i = 0; i + 1 < pts.length; i++) segs.push(pts[i][0], y + pts[i][1], footW / 2 + 0.012, pts[i + 1][0], y + pts[i + 1][1], footW / 2 + 0.012);
    return segs;
  };
  bowl.add(soot, bowlEdges, bowlRound, lines(sootRim, inkLine("ink", 1.4, FINE)), lines([...drop(FLAME.wide, FLAME.tall, FLAME.y), ...drop(FLAME.wide * 0.45, FLAME.tall * 0.5, FLAME.y + 0.04)], inkLine("ink", 1.4, { over: 0.02, wob: 0.4 })));
  // its shadow, its place in the walker's way, and sinking before the lens
  clip(bowl);
  bowl.updateWorldMatrix(true, true);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const bowlShadow = cast([...corners.map(([sx, sz]) => [sx * footW / 2, 0, sz * footW / 2]), ...Array.from({ length: 10 }, (_, i) => [Math.cos(i * Math.PI / 5) * BOWL.wide, BOWL.lip, Math.sin(i * Math.PI / 5) * BOWL.wide])]
    .map(p => new THREE.Vector3(...p).applyMatrix4(bowl.matrixWorld).toArray()));
  scene.add(bowlShadow);
  const bowlAt = new THREE.Vector3().setFromMatrixPosition(bowl.matrixWorld);
  const keep = BOWL.wide * BOWL.room;   // the walker goes round the bowl, not only its foot: its lip is as high as the wanderer's shoulder
  const box = { minX: bowlAt.x - keep, maxX: bowlAt.x + keep, minZ: bowlAt.z - keep, maxZ: bowlAt.z + keep };
  sinks(bowl, bowlAt.z + BOWL.wide, [bowlShadow]);

  /* ---------- the bowl's fire: flames in the bowl, their light on the sand, the warm air that rises over them ---------- */
  const Q = FIRE, flames = Q.flames.map(([tall, x], i) => { const fl = makeFlame(tall, i * 2.1); fl.group.position.set(x, BOWL.lip, 0.02 * i); bowl.add(fl.group); return fl; });
  const glowMat = flat(WARM.light, { side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), glow = new THREE.Mesh(new THREE.CircleGeometry(Q.glow, 40), glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.017;
  glow.renderOrder = -0.76;   // under every line
  bowl.add(glow);
  const I = WARM_AIR, airInk = inkLine(WARM.light, 1.5, { over: 0, wob: 0.5, opacity: 0 });
  const wisps = Array.from({ length: I.count }, (_, i) => { const a = (i / I.count) * Math.PI * 2 + 0.4, r = I.reach * (0.35 + 0.65 * ((i * 7) % I.count) / I.count), w = lines([0, 0, 0, 0.09, I.long * 0.5, 0, 0.09, I.long * 0.5, 0, 0, I.long, 0], airInk); w.position.set(Math.cos(a) * r, 0, Math.sin(a) * r * 0.5); bowl.add(w); return w; });
  let lit = !!(progress.ruins && progress.ruins.bowl), burning = lit ? 1 : 0;   // it has been lit; how far its fire has grown (0..1)
  let drowned = false;   // under water (the fourth time) no fire burns in it: it is as good as cold there, and burns again in every other time
  const sparks = makeSpark(bowl);   // the spark that carries the flame from the lantern into the bowl
  // what a click on the bowl hits: something as big as the bowl, not drawn
  const bowlHit = new THREE.Mesh(new THREE.CylinderGeometry(BOWL.wide, BOWL.wide * 0.6, BOWL.lip + 0.4, 12));
  bowlHit.position.y = (BOWL.lip + 0.4) / 2;
  bowlHit.visible = false;
  bowlHit.userData.firebowl = true;   // click it to go to it: to light it, or (once it burns) to rise on its warm air
  bowl.add(bowlHit);
  const fire = {
    // at: its middle; step: where the wanderer stands before it; half: half the width of that place; mesh: what a click on
    // it hits; light(from, done): a spark flies from `from` (the lantern's flame, as it lies in the world) into the bowl, and
    // it burns from then on; done is called as it catches
    at: bowlAt, step: new THREE.Vector3(bowlAt.x + Q.aside, 0, bowlAt.z + BOWL.wide + Q.step), half: BOWL.wide * 0.6, mesh: bowlHit,
    isLit: () => lit && !drowned,
    drown: (yes) => { drowned = yes; },   // under water or not (scene.js, "the times")
    light: (from, done) => { if (lit) return done(); return sparks.fly(from, bowl.localToWorld(new THREE.Vector3(0, BOWL.lip, 0)), () => { lit = true; progress.ruins = { ...progress.ruins, bowl: true }; done(); }); },
  };

  /* ---------- up there: where one can stand, how high, and what stands in the way ----------
     The island's top, the top of every piece beside it, every slab of the stair and of the chain walk are floors. Each has a
     top and an underside (low): between the two it is rock. Everything is asked for as it lies in the world (the map editor
     may have moved, turned, raised or stretched the island) */
  g.updateMatrix();
  const placed = g.matrix.clone(), toLocal = placed.clone().invert(), spot = new THREE.Vector3();
  const within = (plan, x, z) => { let inside = false; for (let i = 0, j = plan.length - 1; i < plan.length; j = i++) { const [xi, zi] = plan[i], [xj, zj] = plan[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside; } return inside; };
  const across = (x, z, w, d) => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
  const floors = [
    { plan: PLAN, top: TOP, low: TOP - RIM - KEEL },   // (under the island's whole outline the rock counts as hanging as deep as its keel)
    ...pieces.map(p => ({ plan: p.plan.map(([x, z]) => [p.x + x, p.z + z]), top: p.top, low: p.solid, weather: stairs.indexOf(p) })),   // (weather: which of the weather stairs it is, or -1)
    ...slabs.map(s => ({ plan: across(s.x, s.z, STAIR.wide, STAIR.deep), top: s.top, low: s.top - STAIR.thick })),
    ...walk.floors,
    { plan: terrace.plan, top: TOP + DOME.drum, low: TOP, wall: true },   // the high terrace: the drum under it is rock all the way down (wall: a low wall runs round it)
    { plan: sight.plan, top: TOP + DOME.drum, low: TOP + DOME.drum - sight.thick, wall: true },   // the tongue of stone on its north rim: nobody slips off its sides (its end is another matter: `leap` below)
  ];
  const up = (y) => y * g.scale.y + g.position.y;   // a height on the island, as it lies in the world
  const local = (y) => (y - g.position.y) / g.scale.y;   // …and back
  // how high the floor lies at a spot: the highest there is (a slab lies over the rock), or, for a flier at the height
  // `from`, the highest that the flier is not underneath (whoever is under the island has the chain walk for a floor, and
  // the rock overhead is nothing to it); -Infinity: there is none, only air
  const floorAt = (x, z, from = Infinity) => {
    spot.set(x, 0, z).applyMatrix4(toLocal);
    const h = from === Infinity ? from : local(from) + ROOF;
    let top = -Infinity;
    for (const f of floors) if (f.top > top && f.low <= h && within(f.plan, spot.x, spot.z)) top = f.top;
    return top === -Infinity ? top : up(top);
  };
  // is the floor a flier at the height `from` has under it at that spot one with a rail along it (the chain walk)?
  const railed = (x, z, from) => {
    spot.set(x, 0, z).applyMatrix4(toLocal);
    const h = local(from) + ROOF;
    let best = null;
    for (const f of floors) if ((!best || f.top > best.top) && f.low <= h && within(f.plan, spot.x, spot.z)) best = f;
    return !!(best && best.rail);
  };
  // …or one with a low wall round it (the high terrace), which nobody steps off?
  const walled = (x, z, from) => {
    spot.set(x, 0, z).applyMatrix4(toLocal);
    const h = local(from) + ROOF;
    let best = null;
    for (const f of floors) if ((!best || f.top > best.top) && f.low <= h && within(f.plan, spot.x, spot.z)) best = f;
    return !!(best && best.wall);
  };
  // the weather stairs: does a flier at the height `from` stand on one of them at that spot, out of every wall's lee?
  // (a lee lies east of its wall, as wide as the wall is long)
  const exposed = (x, z, from) => {
    spot.set(x, 0, z).applyMatrix4(toLocal);
    const h = local(from) + ROOF;
    let best = null;
    for (const f of floors) if ((!best || f.top > best.top) && f.low <= h && within(f.plan, spot.x, spot.z)) best = f;
    if (!best || !(best.weather >= 0)) return false;
    return !weather.walls.some(w => w.stone === best.weather && spot.x > w.x && spot.x < w.x + w.lee && Math.abs(spot.z - w.z) < w.half);
  };
  // …and is a spot out over the weather side (west of the island's west cape)?
  const windward = (x, z) => spot.set(x, 0, z).applyMatrix4(toLocal).x < WEATHER.from;
  // what stands on it, each as a box on the ground the way the walker knows them: the dome's drum (three boxes for its
  // round), the columns, the arch's posts and the obelisk; y: the height of the floor it stands on (the island's ground, if not said)
  const boxOf = (x, z, w, d, y = TOP) => {
    const b = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    for (const [cx, cz] of across(x, z, w, d)) { spot.set(cx, 0, cz).applyMatrix4(g.matrix); b.minX = Math.min(b.minX, spot.x); b.maxX = Math.max(b.maxX, spot.x); b.minZ = Math.min(b.minZ, spot.z); b.maxZ = Math.max(b.maxZ, spot.z); }
    return { box: b, y: up(y) };
  };
  const drum = DOME.r * 1.04;
  const blocks = [
    ...[[0.92, 0.38], [0.7, 0.7], [0.38, 0.92]].map(([w, d]) => boxOf(DOME.x, DOME.z, drum * 2 * w, drum * 2 * d)),
    ...COLUMNS.map(([x, z]) => boxOf(x, z, COLUMN * 2, COLUMN * 2)),
    ...[-1, 1].map(s => boxOf(ARCH.x + s * ARCH.half, ARCH.z, ARCH.thick, ARCH.thick)),
    boxOf(MARKER.x, MARKER.z, MARKER.wide, MARKER.wide),
    ...[...court.blocks, ...winds.blocks, ...weather.blocks].map(b => boxOf(...b)),
    ...[...wheel.blocks, ...dial.blocks, ...sight.blocks].map(b => boxOf(...b, TOP + DOME.drum)),
  ];
  // …of which only those on the flier's own level are in its way: `own` is that list, kept up to date by level(high)
  const own = [];
  const level = (from) => { own.length = 0; for (const b of blocks) if (Math.abs(from - b.y) < LEVEL * g.scale.y) own.push(b); };
  level(up(TOP));
  // the great vanes, for scene.js: where each stands in the world and how high its stone lies, how near the wanderer comes
  // to set it free, what a click on it hits, and turn(), which is remembered
  const vanes = winds.vanes.map((v) => ({
    name: v.name, at: new THREE.Vector3(v.x, 0, v.z).applyMatrix4(g.matrix).setY(0), top: up(v.top), near: v.near, mesh: v.mesh,
    isTurned: v.isTurned,
    turn: () => { progress.ruins = { ...progress.ruins, [v.name]: true }; v.turn(); },
  }));
  // how far east of the court a spot lies (0: not, 1: out at the cape and beyond), for whoever is up on the stones: on
  // the chain walk underneath (below every lee stone's top) the way on lies west, and the lens stays as it is
  const lowestStone = Math.min(...lee.map(p => p.top));
  const east = (p, from = Infinity) => { if (local(from) < lowestStone - 0.3) return 0; spot.copy(p).applyMatrix4(toLocal); return smooth((spot.x - ASIDE.from[0]) / (ASIDE.from[1] - ASIDE.from[0])); };
  const toWorld = ([x, z]) => new THREE.Vector3(x, 0, z).applyMatrix4(g.matrix).setY(0);
  // the two ends of the shaft between the chain walk's landing and the court, for scene.js: at each, where the wanderer
  // steps in (step) and comes out (out), how high that floor lies (top), and what a click on it hits (mesh)
  const shaftEnds = {
    below: { step: toWorld(walk.door.step), out: toWorld(walk.door.out), top: up(walk.door.top), mesh: shaft.meshes.door },
    above: { step: toWorld(walk.trap.step), out: toWorld(walk.trap.out), top: up(TOP), mesh: shaft.meshes.trap },
    isOpen: () => !!(progress.ruins && progress.ruins.trap),
    open: () => { progress.ruins = { ...progress.ruins, trap: true }; shaft.open(true); },
  };
  // the bowls on the weather stairs, for scene.js: where each stands and how high (at, top), where the wanderer stands to
  // light it (step), where its warm air sets the wanderer down and how high that is (to, lands), what a click on it hits,
  // and light(from, done), which is remembered
  const liftBowls = weather.bowls.map((b, i) => ({
    at: toWorld([b.x, b.z]), top: up(b.top), step: toWorld(b.step), to: toWorld([b.to.x, b.to.z]), lands: up(b.to.top), mesh: lifts.bowls[i].mesh,
    isLit: lifts.bowls[i].isLit,
    light: (from, done) => lifts.bowls[i].light(from, () => { progress.ruins = { ...progress.ruins, [`lift${i + 1}`]: true }; done(); }),
  }));
  // the gate in the court, for scene.js: where the court's middle lies and how high (at, top), and open(), which is
  // remembered; the court's bowl: where the wanderer stands to light it (step), what a click on it hits, and
  // light(from, done), which is remembered; and the shaft inside the drum, between the gate (below) and the well on the
  // high terrace (above): at each end where one steps in, where one comes out, and how high that floor lies
  const courtGate = {
    at: toWorld([court.bowl.x, court.bowl.z]), top: up(TOP),
    isOpen: gate.isOpen,
    open: () => { progress.ruins = { ...progress.ruins, gate: true }; gate.open(); },
  };
  const courtBowl = {
    at: toWorld([court.bowl.x, court.bowl.z]), top: up(TOP), step: toWorld(court.bowl.step), mesh: gate.mesh,
    isLit: gate.isLit,
    light: (from, done) => gate.light(from, () => { progress.ruins = { ...progress.ruins, court: true }; done(); }),
  };
  const flue = {
    below: { step: toWorld(court.gate.step), out: toWorld(court.gate.out), top: up(TOP) },
    above: { step: toWorld(terrace.well.step), out: toWorld(terrace.well.out), top: up(TOP + DOME.drum), mesh: crown.meshes.well },
    isOpen: () => true,   // (it has no lid: the gate at its foot is what is shut or open)
  };
  // the bronze ring under the dome, for scene.js: where the wanderer steps to be taken along (step) and is set down
  // again (out), how high the terrace lies (top), what a click hits, the way its upper side looks (face), how far it has
  // turned (angle()), where on it
  // whoever stepped on `ago` radians of turning ago is now (rim(ago, into): a place in the world, its y the height
  // above the plain), and the pointer on the rib: taken(), and take(), which is remembered
  const windRing = {
    step: toWorld(wheel.step), out: toWorld(wheel.out), top: up(TOP + DOME.drum), mesh: ring.mesh, pointer: ring.pointer,
    angle: ring.angle, face: ring.face.clone().transformDirection(placed),
    rim: (ago, into) => { ring.rim(ago, into); const y = up(into.y); return into.applyMatrix4(placed).setY(y); },
    taken: () => !!progress.pointer,
    take: () => { progress.pointer = true; ring.take(); },
  };
  // what can be looked at from close up there, for scene.js: for each, where the wanderer stands to look (stand), how
  // high that floor lies (top), what the lens comes close to (view) and what a click hits (mesh)
  const sights = dial.sights.map((s, i) => { const v = toWorld([s.view.x, s.view.z]); return { name: s.name, stand: toWorld(s.stand), top: up(TOP + DOME.drum), view: { x: v.x, z: v.z }, mesh: sundial.meshes[i] }; });
  // …and the stone ring on the north rim: the lens stands behind it, turned the way the ring looks, and so much higher
  // than its middle that the round in the sand, far below, shows through it (dip: how far under the level line it lies)
  {
    const S = sight.sight, v = toWorld([S.view.x, S.view.z]), dip = Math.atan2(up(TOP + DOME.drum + S.view.y), S.away);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(S.hit.r, 8, 6));
    hit.position.copy(S.hit.at);
    hit.visible = false;
    hit.userData.sight = sights.length;   // click it to go and look through it
    high.add(hit);
    sights.push({ name: "ring", stand: toWorld(S.stand), top: up(TOP + DOME.drum), view: { x: v.x, z: v.z, y: S.view.y + S.view.back * Math.tan(dip), back: S.view.back, turn: S.view.turn - g.rotation.y, fov: S.view.fov, dip }, mesh: hit });
  }
  // the tongue's end, for scene.js: whoever comes to it on the terrace's level (top) steps off the island (off(p): is
  // this place, in the world, at its end), and glides to where the round in the sand lies (to)
  const leap = { top: up(TOP + DOME.drum), off: (p) => { spot.copy(p).applyMatrix4(toLocal); return sight.off(spot.x, spot.z); }, to: far.lands };
  // the place it is, for scene.js: the air around the whole ruin as the ground the wanderer may be over, the head of the
  // stair (where a game that was left in mid-air is picked up), the foot of the stair (where the bowl's warm air sets the
  // wanderer down) and the lowest floor there is
  const reach = [...PLAN, ...pieces.flatMap(p => p.plan.map(([x, z]) => [p.x + x, p.z + z])), ...slabs.map(s => [s.x, s.z + STAIR.deep])].map(([x, z]) => spot.set(x, 0, z).applyMatrix4(g.matrix).clone());
  const head = new THREE.Vector3(PLAN[TIP][0], 0, PLAN[TIP][1] - 4).applyMatrix4(g.matrix), last = slabs[slabs.length - 1];
  const ruins = {
    open: true,          // under the open sky
    over: true,          // …and over the plain, which is seen far below it (scene.js lets the world sink under the wanderer)
    meshes: [...winds.vanes.flatMap(v => [v.mesh, ...v.surfaces]), shaft.meshes.door, shaft.meshes.trap, ...liftBowls.map(b => b.mesh), courtBowl.mesh, flue.above.mesh, windRing.mesh, ...ring.surfaces, windRing.pointer, ...sights.map(s => s.mesh)], obstacles: [], own, level,
    box: { minX: Math.min(...reach.map(p => p.x)) - AROUND, maxX: Math.max(...reach.map(p => p.x)) + AROUND, minZ: Math.min(...reach.map(p => p.z)) - AROUND, maxZ: Math.max(...reach.map(p => p.z)) + AROUND },
    entry: new THREE.Vector3(head.x, 0, head.z), wings: new THREE.Vector3(head.x, 0, head.z),
    shut: () => true,    // no door leads out of it: the way down is over its edge
    floorAt, railed, walled, exposed, windward,
    home: { at: toWorld(WEATHER.home), top: up(TOP) },   // where the wind sets down whoever it takes off the weather side: in the court
    summit: { at: toWorld([lastWest.x, lastWest.z]), top: up(lastWest.top) },   // the highest of the weather stairs: from it the way back is over its eastern rim
    lee: new THREE.Vector3(1, 0, 0).transformDirection(g.matrix).setY(0).normalize(),   // the way a gust carries a flier: straight along the line of the lee stones
    downwind: (p, from) => { const k = east(p, from); spot.copy(p).applyMatrix4(toLocal); return k * (1 - smooth((spot.x - lastLee.x - ASIDE.back[0]) / (ASIDE.back[1] - ASIDE.back[0]))) - ASIDE.most * smooth((spot.x - ASIDE.west[0]) / (ASIDE.west[1] - ASIDE.west[0])); },   // out east the lens looks down the wind, but for the last stone; out west, up the wind… east(p, from),   // …and a little down, to where the next stone lies
    foot: { at: new THREE.Vector3(last.x, 0, last.z).applyMatrix4(g.matrix).setY(0), top: up(last.top) },
    spots: Object.fromEntries(Object.entries(SPOTS).map(([name, [x, z, h]]) => [name, { at: toWorld([x, z]), h: h === undefined ? h : up(h) }])),
    lowest: up(Math.min(...floors.map(f => f.top))),
  };

  /* ---------- every frame: the air between the lens and the island, and its outline from where the lens stands ---------- */
  const eye = new THREE.Vector3(), drawnFrom = new THREE.Vector3(1e9, 0, 0), bowlFrom = new THREE.Vector3(1e9, 0, 0);
  let quick = 0, painted = "";
  const frame = (dt = 0, t = 0, gust = 0) => {
    // the bowl: its fire grows once it has been lit, its light lies on the sand, and the warm air rises over it
    burning = lit && !drowned ? (reduceMotion ? 1 : Math.min(1, burning + dt / Q.grows)) : 0;
    flames.forEach(fl => fl.frame(t, burning));
    glowMat.opacity = Q.strength * burning * (reduceMotion ? 1 : 0.85 + 0.15 * Math.sin(t * 2.7) * Math.sin(t * 1.3));
    airInk.opacity = I.ink * burning;
    wisps.forEach((w, i) => {
      const k = reduceMotion ? (i + 0.5) / I.count : (t * I.pace / I.high + i / I.count) % 1;
      w.visible = burning > 0.01;
      w.position.y = BOWL.lip + 1.2 + k * I.high;
      w.scale.setScalar(Math.sin(k * Math.PI));   // it comes out of nothing and goes back into it
    });
    sparks.frame(dt);
    g.updateWorldMatrix(true, false);   // (the whole plain may just have sunk under the wanderer, the island with it)
    winds.frame(dt, t, gust, camera.position);
    lifts.frame(dt, t);
    gate.frame(dt, t, camera.position);
    ring.frame(dt);
    g.worldToLocal(eye.copy(camera.position));
    gardens(dt, gust, eye);
    // from far away it is pale and its lines are faint; walking up to it, it gains its colour
    const near = 1 - smooth((Math.hypot(eye.x, eye.z) - AIR.near) / (AIR.far - AIR.near)), air = AIR.most * (1 - near), now = `${quick.toFixed(3)} ${air.toFixed(3)}`;
    if (now !== painted) {
      painted = now;
      nameLit.opacity = NAME.lit[0] + (NAME.lit[1] - NAME.lit[0]) * quick;
      for (const t of Object.values(tones)) t.now.lerpColors(t.day, t.night, quick);
      mats.forEach((m, i) => m.color.copy(tones[["lit", "shade", "dark"][i]].now).lerp(tones.haze.now, air));
      firmInk.opacity = INK.firm[0] + (INK.firm[1] - INK.firm[0]) * near;
      fineInk.opacity = INK.fine[0] + (INK.fine[1] - INK.fine[0]) * near;
    }
    // a vane's mark in the court comes up in light once the vane has swung all the way round
    for (const s of shine) {
      s.k = s.v.swung() < 1 ? 0 : reduceMotion ? 1 : Math.min(1, s.k + dt / SHINE.time);
      s.ink.opacity = s.k * (NAME.lit[0] + (NAME.lit[1] - NAME.lit[0]) * quick);
      s.filled.material.opacity = SHINE.fill * s.k;
      s.drawn.visible = s.filled.visible = s.k > 0;
    }
    if (high.visible && eye.distanceTo(drawnFrom) > REDRAW) { pen.setSegs(firmLines, outline(eye)); drawnFrom.copy(eye); }
    bowl.updateWorldMatrix(true, false);
    bowl.worldToLocal(eye.copy(camera.position));
    if (bowl.visible && eye.distanceTo(bowlFrom) > BOWL.redraw) { pen.setSegs(bowlRound, made.outline(eye)); bowlFrom.copy(eye); }
  };
  // like the mountain, the rock goes from its pale day colours to its dark night ones quickly, in the middle of the dusk
  const night = () => { quick = pen.shared.uPenQuick.value; };
  night();
  frame();

  return {
    frame, night,
    box,          // the bowl: the walker goes round it
    bowl: bowlAt, // where the bowl stands
    fire,         // its fire, and how it is lit
    ruins,        // the place the island is for whoever is up on it
    vanes,        // the great vanes on its outermost stones
    shaft: shaftEnds,   // the stairwell between the chain walk's landing and the trapdoor in the court
    lifts: liftBowls,   // the bowls on the weather stairs, whose warm air carries up to the next stone
    gate: courtGate,    // the gate in the court of winds, which the two vanes open
    court: courtBowl,   // the court's bowl, whose warm air carries up the shaft to the high terrace
    flue,               // that shaft, inside the drum: from the gate up to the well on the terrace, and back down
    leap,               // the end of the tongue of stone on the north rim: the way on, to the round in the sand
    sights,             // the three stones and the relief under the dome, and the stone ring on the north rim: what the lens comes close to
    ring: windRing,     // the bronze ring under the dome, which carries round whoever steps onto it, and the pointer
    overhead: { id: "island", y: (TOP - RIM - KEEL) * where.sy + where.dy, objects: [high] },   // for the map editor: what hangs over the map, how low it reaches, and its name there
  };
};
