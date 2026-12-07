/* ------------------------------------------------------------------
   FLORA — the plants of the plain, grown from curves.

   Nothing here is a stored drawing. Every plant is grown in code from
   a few curved lines: a stem that bends, branches that end in a curl,
   leaves shaped like almonds, pads with a scalloped edge. A plant is
   a flat cut-out that faces you, like the small rocks of the plain:
   flat fills in a few colours, a firm outline, and brush strokes
   (pen.js, taper) that start thick at the root and run out fine.

   Each kind takes a whole number, its seed, and grows a little
   differently from every other seed: no two plants are alike, and
   the same seed always gives the same plant.

   The plants stand in a few clusters (CLUSTERS). Each cluster can be
   moved in the map editor; what grows in it and how far it spreads is
   set here. All plants together are a handful of shapes, so a hundred
   plants cost no more to draw than one. They bend with the wind
   (kit.wind), throw shadows that follow the sun, and sink into the
   ground before the lens like the stones do. Trees and cactus cannot
   be walked through.

   makeFlora(kit) is the part of the world. growFlora(kit, list) grows
   any list of plants; the plant sheet (experiments/plants/) uses it
   to show every kind side by side.
------------------------------------------------------------------- */
import * as THREE from "three";

/* colours: day and night. The greens are the flower's (flower.js), the rest is mixed from the site's tokens */
const COLOURS = {
  leaf: "light-dark(#8fbf7a, #4f8a7c)",      // fresh green
  deep: "light-dark(#5f9f8f, #35667a)",      // the cooler, darker green of pads in the shade and of cactus
  bark: "light-dark(#ecdcc4, #6f6a94)",      // pale trunks
  bloom: "rose",                             // flowers
  pod: "peach",                              // seed heads, bells, the hearts of flowers
};
/* the pens. width: in pixels at full weight; taper: how fine a stroke runs out (0 = even); breaks: how often the pen lifts;
   sway: how far the wind bends what is drawn with it (per unit of height, squared: tall things need far less than low ones) */
const TREE_SWAY = 0.011, LOW_SWAY = 0.2;
const PENS = {
  treeEdge: { width: 1.9, sway: TREE_SWAY },                             // outlines of trunks, pads and cactus
  treeTwig: { width: 2.3, sway: TREE_SWAY, taper: 0.82 },                // branches and twigs
  treeFine: { width: 1.1, sway: TREE_SWAY, breaks: 0.3, opacity: 0.8 },  // ribs, creases, shade marks
  treeLeaf: { width: 1.2, sway: TREE_SWAY },                             // outlines of the leaves and petals that grow on them
  lowEdge: { width: 1.5, sway: LOW_SWAY },                               // outlines of leaves and flowers
  lowStem: { width: 2.2, sway: LOW_SWAY, taper: 0.85 },                  // stems, fronds, blades
  lowFine: { width: 1, sway: LOW_SWAY, opacity: 0.8 },                   // veins and small marks
};
const STEP = 0.12;        // curves are cut into pieces about this long, so they stay smooth and can bend
const LAYER = 0.012;      // how far one flat layer of a plant lies in front of the one behind it
const SIZES = [0.85, 1.2];   // plants in a cluster are grown between this much smaller and this much larger than the kind is drawn
const FLAT = 0.42;        // a cluster is this much shallower (north to south) than it is wide, so its plants stand beside rather than behind each other
const ROOM = { tall: 3.4, low: 1.3 };   // the least room between two plants of a cluster: for trees and cactus (the walker must get between them), and for the low kinds
/* the clusters. x, z: where its middle is (the map editor can move it); spread: how far its plants stand from the middle, east and west;
   plants: how many of each kind; seed: any whole number: another one gives other plants in other places */
const CLUSTERS = [
  { id: "flora-start", label: "Plants by the start", x: -10, z: 13, spread: 3.2, seed: 3, plants: { plumeGrass: 2, starFlowers: 2, bellReed: 1 } },
  { id: "flora-cactus", label: "Cactus stand", x: 31, z: -15, spread: 6.5, seed: 5, plants: { jarCactus: 3, plumeGrass: 2, starFlowers: 2 } },
  { id: "flora-grove", label: "Parasol grove", x: 47, z: -62, spread: 10, seed: 8, plants: { parasolTree: 3, curlFern: 3, tendrilBush: 2, plumeGrass: 2 } },
  { id: "flora-curl", label: "Curl trees", x: -45, z: -92, spread: 9, seed: 12, plants: { curlTree: 3, curlFern: 2, bellReed: 3, tendrilBush: 1 } },
  { id: "flora-rabbit", label: "Thicket by the rabbit", x: -66, z: 31, spread: 4.5, seed: 17, plants: { tendrilBush: 2, curlFern: 2, starFlowers: 2 } },
  { id: "flora-far", label: "Far grove", x: -40, z: -230, spread: 11, seed: 21, plants: { curlTree: 2, parasolTree: 2, jarCactus: 1, plumeGrass: 3, bellReed: 2 } },
  { id: "flora-cottage", label: "Garden by the cottage", x: 232, z: -52, spread: 6, seed: 26, plants: { parasolTree: 1, bellReed: 3, curlFern: 2, starFlowers: 3 } },
  { id: "flora-south", label: "Plants on the way south", x: 34, z: 150, spread: 7, seed: 31, plants: { jarCactus: 2, tendrilBush: 1, plumeGrass: 3 } },
];

const SHADE_Y = 0.02;     // how far above the ground the shadows lie
const TRUNK_DEEP = 0.3;   // a trunk takes this much room north and south of its root, for the walker
const TRIES = 12;         // how often a plant looks for a free spot in its cluster before it is left out

const TAU = Math.PI * 2;
// a row of numbers between 0 and 1 that is the same for the same seed
const seeded = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- drawing with curves (all in a plant's own flat space: x to the right, y up) ---------- */
// a smooth line through a few points
const curve = (pts, step = STEP) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal");
  return c.getSpacedPoints(Math.max(4, Math.ceil(c.getLength() / step))).map(p => [p.x, p.y]);
};
// which way a line runs at point i
const heading = (line, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
// a line that goes on from `at` in direction `dir` and curls in on itself, like a fern's tip. hand: 1 curls left, -1 right
const curl = (at, dir, size, turns, hand) => {
  const n = Math.ceil(turns * 26), out = [], cx = at[0] + Math.cos(dir + hand * Math.PI / 2) * size, cy = at[1] + Math.sin(dir + hand * Math.PI / 2) * size;
  for (let i = 1; i <= n; i++) {
    const u = i / n, a = dir - hand * Math.PI / 2 + hand * u * turns * TAU, r = size * (1 - 0.8 * u);
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
};
// the outline of something long that is w0 wide at its start and w1 at its end (a trunk, an arm), round at the end if asked
const limb = (spine, w0, w1, round = false) => {
  const left = [], right = [], n = spine.length - 1;
  spine.forEach((p, i) => {
    const a = heading(spine, i) + Math.PI / 2, w = (w0 + (w1 - w0) * Math.pow(i / n, 0.8)) / 2;
    left.push([p[0] + Math.cos(a) * w, p[1] + Math.sin(a) * w]);
    right.push([p[0] - Math.cos(a) * w, p[1] - Math.sin(a) * w]);
  });
  const cap = [];
  if (round) { const a = heading(spine, n), e = spine[n]; for (let i = 1; i < 8; i++) { const b = a + Math.PI / 2 - (i / 8) * Math.PI; cap.push([e[0] + Math.cos(b) * w1 / 2, e[1] + Math.sin(b) * w1 / 2]); } }
  return [...left, ...cap, ...right.reverse()];
};
// an almond: a leaf or a petal that grows from `at` in direction `dir`. bend makes one side fuller
const almond = (at, dir, len, wide, bend = 0) => {
  const out = [], n = 9, c = Math.cos(dir), s = Math.sin(dir);
  const side = (k) => { for (let i = 0; i <= n; i++) { const u = k > 0 ? i / n : 1 - i / n, x = u * len, y = k * wide / 2 * Math.sin(Math.PI * Math.pow(u, 0.8)) * (1 + k * bend) + bend * len * 0.25 * Math.sin(Math.PI * u); out.push([at[0] + x * c - y * s, at[1] + x * s + y * c]); } };
  side(1); out.pop(); side(-1); out.pop();
  return out;
};
// a pad with a flat underside and a row of low round lobes on top, like the clouds: a crown of leaves, a bush
const pad = (cx, cy, wide, high, lobes, rnd) => {
  const out = [], n = lobes * 10, lean = (rnd() - 0.5) * 0.5;
  for (let i = 0; i <= n; i++) {
    const u = i / n, ends = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 2.6)));
    out.push([cx + (u - 0.5) * wide, cy + high * ends * (0.62 + 0.38 * Math.abs(Math.sin(Math.PI * (u * lobes + lean))) * (0.75 + 0.25 * Math.sin(u * 7 + lean * 9)))]);
  }
  // back along the underside, which sags a little
  for (let i = 1; i < 12; i++) { const u = 1 - i / 12; out.push([cx + (u - 0.5) * wide, cy - high * 0.16 * Math.sin(Math.PI * u)]); }
  return out;
};
const ring = (cx, cy, r, n = 14) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * TAU) * r, cy + Math.sin(i / n * TAU) * r]);
// the drawing tools, for a plant that is grown elsewhere (the dry tree in ajal.js)
export const draw = { curve, heading, curl, limb, almond, ring, seeded };

/* ---------- the kinds ----------
   Each grows one plant into `on`, which offers:
     on.fill(colour, outline, layer)        a flat shape
     on.edge(pen, outline, layer)           its closed outline
     on.line(pen, points, layer)            a line or brush stroke, from the root outward
     on.shade(points)                       points whose outline on the ground is the plant's shadow (call once per separate patch)
   A tall kind also says how wide its foot is to either side (foot), for the walker to go round.
   rnd() gives the next number between 0 and 1 of this plant's seed. */
const KINDS = {
  /* a tall slender tree: a trunk in a long S, a few sweeping branches that each end in a curl, leaves along their outer half */
  curlTree: { name: "Curl tree", tall: true, foot: 0.3, grow: (on, rnd) => {
    const H = 5.2 + rnd() * 2.2, lean = (rnd() - 0.5) * 1.6;
    const trunk = curve([[0, 0], [lean * 0.25 + 0.25, H * 0.3], [lean * 0.5 - 0.3, H * 0.62], [lean, H]]);
    const body = limb(trunk, 0.5, 0.07);
    on.fill("bark", body, 0); on.edge("treeEdge", body, 0);
    on.shade([[-0.25, 0], [0.25, 0], trunk[trunk.length - 1]]);
    // shade marks down the side away from the light
    for (let i = 4; i < trunk.length * 0.75; i += 3 + Math.floor(rnd() * 3)) { const p = trunk[i], w = 0.25 * (1 - i / trunk.length) + 0.03; on.line("treeFine", [[p[0] + w * 0.2, p[1] + 0.1], [p[0] + w * 0.85, p[1] - 0.12]], 1); }
    const count = 3 + Math.floor(rnd() * 3), tips = [];
    for (let b = 0; b <= count; b++) {
      const top = b === count, at = top ? trunk.length - 1 : Math.floor(trunk.length * (0.42 + 0.5 * b / count + rnd() * 0.05)), from = trunk[at];
      const hand = top ? (lean > 0 ? -1 : 1) : (b % 2 ? 1 : -1), out = hand * (1 + rnd() * 1.3), up = 0.5 + rnd() * 0.9;
      const way = curve([from, [from[0] + out * 0.45, from[1] + up * 0.2], [from[0] + out, from[1] + up]]);
      const tip = way[way.length - 1], spiral = curl(tip, heading(way, way.length - 1), 0.3 + rnd() * 0.22, 1.3 + rnd() * 0.5, hand);
      on.line("treeTwig", top ? spiral : [...way, ...spiral], 1);
      tips.push(tip);
      // leaves along the outer half, on the upper side
      for (let i = Math.floor(way.length * 0.35); i < way.length - 1; i += 3 + Math.floor(rnd() * 2)) {
        const leaf = almond(way[i], heading(way, i) + hand * (0.9 + rnd() * 0.5), 0.46 + rnd() * 0.24, 0.2, 0.2 * hand);
        on.fill("leaf", leaf, 2); on.edge("treeLeaf", leaf, 2);
      }
    }
    on.shade(tips.flatMap(([x, y]) => [[x - 0.5, y], [x + 0.5, y]]));
  } },
  /* a low wide tree: a leaning trunk that forks, and flat pads of leaves in layers, one in the shade of the other */
  parasolTree: { name: "Parasol tree", tall: true, foot: 0.3, grow: (on, rnd) => {
    const H = 3.4 + rnd() * 1.4, lean = (rnd() - 0.5) * 2.2;
    const trunk = curve([[0, 0], [lean * 0.15, H * 0.35], [lean * 0.7, H * 0.72], [lean, H * 0.9]]);
    const body = limb(trunk, 0.46, 0.14);
    on.fill("bark", body, 0); on.edge("treeEdge", body, 0);
    on.shade([[-0.23, 0], [0.23, 0], trunk[trunk.length - 1]]);
    for (let i = 3; i < trunk.length - 4; i += 3 + Math.floor(rnd() * 2)) { const p = trunk[i]; on.line("treeFine", [[p[0] + 0.04, p[1] + 0.08], [p[0] + 0.17, p[1] - 0.1]], 1); }
    const pads = 2 + Math.floor(rnd() * 2), fork = trunk[Math.floor(trunk.length * 0.62)], all = [];
    for (let p = 0; p < pads; p++) {
      const main = p === 0, wide = main ? 4.2 + rnd() * 1.6 : 1.8 + rnd() * 1.4, high = wide * (0.17 + rnd() * 0.05);
      const cx = lean + (main ? 0 : (p % 2 ? 1 : -1) * (1.6 + rnd() * 1.2)), cy = H * (main ? 0.93 : 0.62 + rnd() * 0.14);
      // the branch that carries it
      if (!main) on.line("treeTwig", curve([fork, [(fork[0] + cx) / 2, fork[1] + (cy - fork[1]) * 0.25], [cx, cy]]), -1);
      const shape = pad(cx, cy, wide, high, Math.max(3, Math.round(wide * 1.1)), rnd);
      on.fill(main ? "leaf" : "deep", shape, main ? 3 : 2); on.edge("treeEdge", shape, main ? 3 : 2);
      // a few short strokes under the pad's shade side
      for (let i = 0; i < 3; i++) { const x = cx + wide * (0.12 + i * 0.1); on.line("treeFine", [[x, cy + high * 0.2], [x + 0.28, cy + high * 0.05]], 4); }
      all.push([cx - wide / 2, cy], [cx + wide / 2, cy], [cx, cy + high]);
    }
    on.shade(all);
  } },
  /* a cactus shaped like a tall jar, ribbed, with an arm or two that turn up and a flower on its crown */
  jarCactus: { name: "Jar cactus", tall: true, foot: 0.65, grow: (on, rnd) => {
    const H = 2 + rnd() * 1.3, belly = 0.5 + rnd() * 0.2, neck = belly * (0.55 + rnd() * 0.2);
    const half = (k) => curve([[k * belly * 0.6, 0], [k * belly, H * 0.3], [k * neck, H * 0.75], [k * neck * 0.75, H * 0.97], [0, H]]);
    const right = half(1), body = [...half(-1), ...right.slice(0, -1).reverse()];
    // arms first: they lie behind the body
    const arms = Math.floor(rnd() * 3);
    for (let a = 0; a < arms; a++) {
      const k = a % 2 ? -1 : 1, y = H * (0.3 + rnd() * 0.25), reach = belly + 0.35 + rnd() * 0.3, up = 0.7 + rnd() * 0.7;
      const arm = limb(curve([[k * belly * 0.6, y], [k * reach, y + 0.05], [k * (reach + 0.08), y + up]]), 0.34, 0.26, true);
      on.fill("deep", arm, -1); on.edge("treeEdge", arm, -1);
      on.line("treeFine", curve([[k * belly * 0.8, y], [k * reach, y + 0.1], [k * (reach + 0.08), y + up * 0.85]]), -0.5);
    }
    on.fill("deep", body, 0); on.edge("treeEdge", body, 0);
    on.shade([[-belly, 0], [belly, 0], [-neck, H * 0.75], [neck, H * 0.75], [0, H]]);
    // ribs: lines that follow the jar's side, closer together toward the shade side
    for (const k of [-0.5, 0, 0.42, 0.74]) on.line("treeFine", right.slice(2, -3).map(([x, y]) => [x * k, y]), 1);
    // the flower on the crown
    const petals = 5 + Math.floor(rnd() * 3);
    for (let i = 0; i < petals; i++) { const petal = almond([0, H - 0.02], Math.PI * (0.12 + 0.76 * i / (petals - 1)), 0.26 + rnd() * 0.06, 0.14); on.fill("bloom", petal, 2); on.edge("treeLeaf", petal, 2); }
  } },
  /* a fern: a few fronds from one root, each arching out and curling in at its tip, with leaflets down both sides */
  curlFern: { name: "Curl fern", grow: (on, rnd) => {
    const fronds = 3 + Math.floor(rnd() * 3), reach = [];
    for (let f = 0; f < fronds; f++) {
      const k = fronds === 1 ? 0 : f / (fronds - 1) * 2 - 1, out = k * (0.95 + rnd() * 0.6) + (rnd() - 0.5) * 0.2, up = 1.3 + rnd() * 0.7 - Math.abs(k) * 0.35, hand = out >= 0 ? -1 : 1;
      const way = curve([[k * 0.06, 0], [out * 0.3, up * 0.6], [out * 0.8, up], [out * 1.15, up * 0.92]], 0.07);
      const tip = way[way.length - 1], spiral = curl(tip, heading(way, way.length - 1), 0.17 + rnd() * 0.08, 1.4, hand);
      // leaflets, smaller toward the tip
      for (let i = 4; i < way.length - 1; i += 3) {
        const u = i / way.length, len = 0.38 * (1 - u * 0.75);
        for (const side of [-1, 1]) { const leaf = almond(way[i], heading(way, i) + side * 1.15, len, len * 0.4); on.fill("leaf", leaf, f); on.edge("lowFine", leaf, f); }
      }
      on.line("lowStem", [...way, ...spiral], f + 0.5);
      reach.push([tip[0], tip[1]]);
    }
    on.shade([[-0.1, 0], [0.1, 0], ...reach]);
  } },
  /* grass: long arched blades from one root, some carrying a plume of seed */
  plumeGrass: { name: "Plume grass", grow: (on, rnd) => {
    const blades = 9 + Math.floor(rnd() * 6), reach = [];
    for (let b = 0; b < blades; b++) {
      const k = b / (blades - 1) * 2 - 1, out = k * (0.6 + rnd() * 0.7), up = 0.85 + rnd() * 0.9 - Math.abs(k) * 0.3, droop = 0.1 + rnd() * 0.4;
      const way = curve([[k * 0.07, 0], [out * 0.35, up * 0.7], [out * 0.8, up], [out * 1.25, up - droop]], 0.07);
      on.line("lowStem", way, 0);
      reach.push(way[way.length - 1]);
      if (rnd() < 0.3) {
        // a plume: a few seeds like small leaves along the last stretch
        for (let i = Math.floor(way.length * 0.62); i < way.length - 1; i += 1) { const seed = almond(way[i], heading(way, i) + (i % 2 ? 0.5 : -0.5), 0.17, 0.07); on.fill("pod", seed, 1); on.edge("lowFine", seed, 1); }
      }
    }
    on.shade([[-0.1, 0], [0.1, 0], ...reach]);
  } },
  /* reeds: slender stems that bow over at the top, each hung with a bell or two */
  bellReed: { name: "Bell reed", grow: (on, rnd) => {
    const stems = 2 + Math.floor(rnd() * 3), reach = [];
    for (let s = 0; s < stems; s++) {
      const k = stems === 1 ? 0.4 : s / (stems - 1) * 2 - 1, H = 1.2 + rnd() * 0.9, over = (k >= 0 ? 1 : -1) * (0.3 + rnd() * 0.35);
      const way = curve([[k * 0.12, 0], [k * 0.2, H * 0.6], [k * 0.2 + over * 0.4, H], [k * 0.2 + over, H * 0.93], [k * 0.2 + over * 1.25, H * 0.8]], 0.07);
      on.line("lowStem", way, 0);
      const bells = 1 + Math.floor(rnd() * 2);
      for (let b = 0; b < bells; b++) {
        const at = way[way.length - 1 - b * 5], wide = 0.2 + rnd() * 0.05, long = 0.24 + rnd() * 0.06, top = [at[0], at[1] - 0.07];
        on.line("lowFine", [at, top], 0);
        // a bell: narrow at its top, flaring to a scalloped mouth
        const bell = [top, ...curve([[top[0] + wide * 0.22, top[1] - 0.03], [top[0] + wide * 0.3, top[1] - long * 0.6], [top[0] + wide / 2, top[1] - long]], 0.05),
          [top[0] + wide * 0.25, top[1] - long * 0.9], [top[0], top[1] - long], [top[0] - wide * 0.25, top[1] - long * 0.9],
          ...curve([[top[0] - wide / 2, top[1] - long], [top[0] - wide * 0.3, top[1] - long * 0.6], [top[0] - wide * 0.22, top[1] - 0.03]], 0.05)];
        on.fill(b ? "pod" : "bloom", bell, 1); on.edge("lowEdge", bell, 1);
      }
      // a long leaf low on the stem
      const leaf = almond(way[2], Math.PI / 2 - (k >= 0 ? 1 : -1) * (0.5 + rnd() * 0.3), 0.5 + rnd() * 0.25, 0.12, 0.2);
      on.fill("leaf", leaf, -1); on.edge("lowEdge", leaf, -1);
      reach.push(way[way.length - 1], [way[way.length - 1][0], H]);
    }
    on.shade([[-0.12, 0], [0.12, 0], ...reach]);
  } },
  /* a little clump of flowers, cousins of the one near the start: a bent stem, two leaves, petals round a heart */
  starFlowers: { name: "Star flowers", grow: (on, rnd) => {
    const flowers = 3 + Math.floor(rnd() * 4), reach = [];
    for (let f = 0; f < flowers; f++) {
      const k = f / (flowers - 1) * 2 - 1, H = 0.45 + rnd() * 0.55, out = k * (0.3 + rnd() * 0.25);
      const way = curve([[k * 0.08, 0], [out * 0.5, H * 0.55], [out, H]], 0.06);
      on.line("lowStem", way, f);
      const leaf = almond(way[2], Math.PI / 2 + (rnd() < 0.5 ? 1 : -1) * (0.7 + rnd() * 0.4), 0.2 + rnd() * 0.1, 0.09, 0.2);
      on.fill("leaf", leaf, f); on.edge("lowFine", leaf, f);
      const head = way[way.length - 1], petals = 5 + Math.floor(rnd() * 3), size = 0.12 + rnd() * 0.05, turn = rnd() * TAU;
      for (let p = 0; p < petals; p++) { const petal = almond(head, turn + p / petals * TAU, size, size * 0.62); on.fill("bloom", petal, f + 0.3); on.edge("lowFine", petal, f + 0.3); }
      on.fill("pod", ring(head[0], head[1], size * 0.3, 8), f + 0.6);
      reach.push([head[0], head[1] + size]);
    }
    on.shade([[-0.1, 0], [0.1, 0], ...reach]);
  } },
  /* a low round bush: two pads of leaves, tendrils that curl out of it, and a few berries */
  tendrilBush: { name: "Tendril bush", grow: (on, rnd) => {
    const wide = 1.5 + rnd() * 0.9, high = wide * (0.42 + rnd() * 0.12);
    const back = pad(wide * 0.12, 0.08, wide * 0.85, high * 1.05, 4, rnd), front = pad(-wide * 0.08, 0.05, wide, high * 0.72, 4, rnd);
    on.fill("deep", back, 0); on.edge("lowEdge", back, 0);
    const tendrils = 2 + Math.floor(rnd() * 3);
    for (let t = 0; t < tendrils; t++) {
      const k = tendrils === 1 ? 0.5 : t / (tendrils - 1) * 2 - 1, from = [k * wide * 0.3, high * 0.5], hand = k >= 0 ? -1 : 1, up = 0.5 + rnd() * 0.5;
      const way = curve([from, [from[0] + k * 0.25, from[1] + up * 0.6], [from[0] + k * 0.6 + (rnd() - 0.5) * 0.2, from[1] + up]], 0.07);
      on.line("lowStem", [...way, ...curl(way[way.length - 1], heading(way, way.length - 1), 0.11 + rnd() * 0.06, 1.5, hand)], 1);
    }
    on.fill("leaf", front, 2); on.edge("lowEdge", front, 2);
    for (let i = 0; i < 3; i++) { const x = wide * (0.1 + i * 0.11); on.line("lowFine", [[x, high * 0.32], [x + 0.14, high * 0.16]], 3); }
    for (let b = 0, n = 2 + Math.floor(rnd() * 4); b < n; b++) { const berry = ring((rnd() - 0.55) * wide * 0.7, high * (0.2 + rnd() * 0.3), 0.055, 8); on.fill("bloom", berry, 3); on.edge("lowFine", berry, 3); }
    on.shade([[-wide / 2, 0], [wide / 2, 0], [-wide * 0.3, high], [wide * 0.4, high]]);
  } },
};

/* grow a list of plants: [{ kind, seed, x, z, size }] (x, z: where its root stands; size: 1 = as grown).
   Returns a group holding all of them in a handful of shapes; for each plant how tall it is (tops); sun(), which lays their
   shadows anew when the sun has moved; and obstacles, the trees and cactus as boxes on the ground for the walker to go round. */
export const growFlora = (kit, list) => {
  const { pen, flat, inkLine, lines, hull, SUN, SHADOW_PEN, SHADOW_FILL, lanternCast } = kit;
  const group = new THREE.Group();
  const fills = {}, strokes = {};   // colour or pen → everything drawn with it, for all plants
  for (const colour of Object.keys(COLOURS)) fills[colour] = { tree: [], low: [] };
  for (const name of Object.keys(PENS)) strokes[name] = { segs: [], fronts: [] };
  const shades = [], obstacles = [];
  const tops = list.map((p) => {
    const kind = KINDS[p.kind], rnd = seeded(p.seed * 7919 + 13), size = p.size || 1, set = kind.tall ? "tree" : "low";
    let top = 0;
    // from a plant's flat space to the world: it stands upright at (x, z) and faces you; each layer a hair in front of the last
    const world = ([x, y], layer) => { top = Math.max(top, y * size); return [p.x + x * size, y * size, p.z + layer * LAYER]; };
    const stroke = (name, a, b, layer) => { strokes[name].segs.push(...world(a, layer + 0.5), ...world(b, layer + 0.5)); strokes[name].fronts.push(p.z); };
    const on = {
      fill: (colour, outline, layer) => {
        const tris = THREE.ShapeUtils.triangulateShape(outline.map(([x, y]) => new THREE.Vector2(x, y)), []);
        for (const tri of tris) for (const i of tri) fills[colour][set].push(...world(outline[i], layer));
      },
      edge: (name, outline, layer) => { for (let i = 0; i < outline.length; i++) stroke(name, outline[i], outline[(i + 1) % outline.length], layer); },
      line: (name, pts, layer) => { for (let i = 0; i + 1 < pts.length; i++) stroke(name, pts[i], pts[i + 1], layer); },
      shade: (pts) => {
        const shade = { root: [p.x, 0, p.z], pts: pts.map(([x, y]) => [p.x + x * size, Math.max(0, y * size), p.z]) };
        shades.push(shade);
        lanternCast(shade.pts, { flat: [p.x, p.z], front: p.z });   // the lantern throws one too; a plant is a flat cut-out, so it is turned to the light
      },
    };
    kind.grow(on, rnd);
    if (kind.tall) obstacles.push({ box: { minX: p.x - kind.foot * size, maxX: p.x + kind.foot * size, minZ: p.z - TRUNK_DEEP, maxZ: p.z + TRUNK_DEEP } });
    return top;
  });
  for (const [colour, sets] of Object.entries(fills)) for (const [set, pos] of Object.entries(sets)) {
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const mat = flat(COLOURS[colour], { side: THREE.DoubleSide });
    // a plant that comes too close to the lens sinks into the ground whole, like the stones and the small rocks (pen.js, PEN_SINK)
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uPenCut = pen.shared.uPenCut;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uPenCut;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat floraGone = clamp((position.z - uPenCut) / 2.5 + 1.0, 0.0, 1.0); transformed.y *= 1.0 - floraGone * floraGone * (3.0 - 2.0 * floraGone);");
    };
    pen.sway(mat, set === "tree" ? TREE_SWAY : LOW_SWAY);
    mat.customProgramCacheKey = () => "flora";
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;   // it bends out of the room its points say it takes
    group.add(m);
  }
  for (const [name, { segs, fronts }] of Object.entries(strokes)) {
    if (!segs.length) continue;
    group.add(lines(segs, inkLine("ink", PENS[name].width, { over: 0, wob: 0.4, whole: true, ...PENS[name] }), { sub: 0, fronts }));
  }

  /* the shadows: all in one shape. Each patch is the outline of a few points of its plant, laid on the ground where the sun
     carries them; every point remembers how far it was carried, so the shadow draws in under the plant when that sinks away */
  const room = shades.reduce((n, s) => n + s.pts.length - 2, 0), shGeo = new THREE.BufferGeometry(), org = [], up = [];
  for (const s of shades) for (let i = 0; i < (s.pts.length - 2) * 3; i++) { org.push(...s.root); up.push(0, 1, 0); }
  shGeo.setAttribute("position", new THREE.Float32BufferAttribute(room * 9, 3));
  shGeo.setAttribute("normal", new THREE.Float32BufferAttribute(up, 3));
  shGeo.setAttribute("penOrigin", new THREE.Float32BufferAttribute(org, 3));
  shGeo.setAttribute("penCast", new THREE.Float32BufferAttribute(room * 12, 4));
  const shadows = new THREE.Mesh(shGeo, pen.hatch(flat("ochre-dk", SHADOW_FILL), { ...SHADOW_PEN, cast: true }));
  shadows.frustumCulled = false;
  shadows.renderOrder = -0.8;   // under every line
  group.add(shadows);
  const sun = () => {
    const at = shGeo.attributes.position, carry = shGeo.attributes.penCast;
    let v = 0;
    for (const s of shades) {
      const outline = hull(s.pts.map(([x, y, z]) => [x + y * SUN[0], z + y * SUN[1], y * SUN[0], y * SUN[1]]));
      // a fan of triangles; a patch always has room for the most there can be, the rest stay empty
      for (let i = 0; i < s.pts.length - 2; i++) {
        const tri = i + 2 < outline.length ? [outline[0], outline[i + 1], outline[i + 2]] : [outline[0], outline[0], outline[0]];
        for (const q of tri) { at.setXYZ(v, q[0], SHADE_Y, q[1]); carry.setXYZW(v, q[2], 0, q[3], s.root[2]); v++; }
      }
    }
    at.needsUpdate = true; carry.needsUpdate = true;
  };
  sun();
  return { group, tops, sun, obstacles };
};
export const kinds = Object.entries(KINDS).map(([id, k]) => ({ id, name: k.name, tall: !!k.tall }));

/* the part of the world: the clusters, set out on the plain */
export const makeFlora = (kit) => {
  const { scene, hash, placed, copiesOf, editable } = kit;
  const list = [];
  // every cluster, and every copy of one that the map editor made: a copy grows the very same plants, where layout.js puts it
  const all = CLUSTERS.flatMap(c => [c, ...copiesOf(c.id).map(k => ({ ...c, id: k.id, label: `${c.label}, copy ${k.n}` }))]);
  for (const c of all) {
    const at = placed(c.id), cx = c.x + at.dx, cz = c.z + at.dz, mine = [];
    // trees and cactus first, so they get the room they need; a plant that finds no free spot after a few tries is left out
    const order = Object.entries(c.plants).flatMap(([kind, count]) => Array.from({ length: count }, () => kind)).sort((a, b) => (KINDS[b].tall ? 1 : 0) - (KINDS[a].tall ? 1 : 0));
    order.forEach((kind, n) => {
      const tall = !!KINDS[kind].tall;
      for (let tries = 0; tries < TRIES; tries++) {
        const r = (k) => hash(c.seed, n * 31 + tries, k), far = Math.sqrt(r(1)) * c.spread, turn = r(2) * TAU;
        const x = cx + Math.cos(turn) * far, z = cz + Math.sin(turn) * far * FLAT;
        if (mine.some(o => Math.hypot(o.x - x, (o.z - z) / FLAT) < (o.tall || tall ? ROOM.tall : ROOM.low))) continue;
        mine.push({ kind, tall, seed: c.seed * 100 + n, x, z, size: SIZES[0] + (SIZES[1] - SIZES[0]) * r(3) });
        break;
      }
    });
    list.push(...mine);
    editable({ id: c.id, label: c.label, x: cx, z: cz, rot: 0, size: [c.spread * 2, 3, c.spread * 2 * FLAT], can: "move", copies: true });
  }
  const { group, sun, obstacles } = growFlora(kit, list);
  scene.add(group);
  return { sun, obstacles, dispose: () => group.traverse(o => { if (o.geometry) o.geometry.dispose(); }) };
};
