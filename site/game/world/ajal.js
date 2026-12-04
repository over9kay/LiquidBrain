/* ------------------------------------------------------------------
   AJAL — the figure under the dry tree. Ajal is his name; the game never says it.
   Walk toward the camera (south) for a while and, out of sight until you are
   close, a figure waits in the shadow of a dead desert tree. He is no body at
   all: a shadow made of thin lines of ink that flow. Each begins somewhere
   inside him, runs upward along his shape, wavers, and is gone; there are
   so many that his middle is nearly black, while at his edge they stand
   loose and some drift off. Where his head would be a skull floats,
   drifting. It has no outline: thin lines trace its shape loosely and keep
   moving. Its eyes are dark holes, and the same thin lines come out of
   them and are gone. He never speaks. When you come near, the skull turns
   to you and some of his lines reach out toward you, an arm.
   Tree and figure are flat, facing the camera, like the rabbit.

   With reduced motion his lines hold still and the skull hangs in place.

   The tree is grown from curves like the plants of the plain (flora.js):
   a twisted trunk and three boughs with curled dry branches. It is bare,
   but every embrace brings one bough into leaf and blossom, and the tree
   remembers: after three embraces it stands in full leaf.

------------------------------------------------------------------- */
import * as THREE from "three";
import { draw } from "./flora.js";

/* tweak freely */
const TREE = {
  seed: 7,               // any whole number: another one grows the branches and leaves a little differently
  trunk: 1.0,            // how thick the trunk is at the foot
  bough: 0.4,            // how thick a bough is where it leaves the trunk
  branches: 4,           // how many branches each of the three boughs carries
  edge: 1.9,             // the pen for the outline of trunk and boughs, in pixels at full weight
  twig: 2.5,             // the brush for branches and twigs (it starts this thick and runs out fine)
  fine: 1.1,             // the pen for creases, roots and shade marks
  leaf: 1.2,             // the pen for the outlines of leaves and petals
  blossoms: 0.4,         // this share of the sprigs carry a blossom
  spread: 1.6,           // when a bough comes into leaf its sprigs begin one after the other, over this many seconds
  grow: 1.6,             // and each takes this long to open
  shade: 0.55,           // how dark the shadow of a bough in leaf is (0..1)
};
const BOUGHS = 3;        // the tree has three boughs: it is in full leaf after this many embraces
const BARK = "light-dark(#dccdb0, #5d5985)";   // dry wood: the pale bark of the plain's trees (flora.js), a step greyer
const LEAF = "light-dark(#8fbf7a, #4f8a7c)";   // the plants' fresh green
// his body: many thin lines of ink, like the ones that come out of his eyes, only far more of them and longer. Each begins
// somewhere inside him, flows upward along his shape toward the neck, wavers, and runs out to nothing; then it begins anew.
// Toward his middle they lie so close that he is nearly black; at his edge you see them one by one.
const BODY = {
  lines: 1300,           // how many lines he is drawn with
  height: 2.75,          // how tall he stands: from the ground to where the neck would be
  foot: 0.8,             // half his width at the ground
  neck: 0.1,             // half his width at the neck
  shoulders: 0.26,       // how far the shoulders stand out
  flare: 0.3,            // how far he spreads out over the ground at his foot
  gather: 1.5,           // how much the lines crowd toward his middle (1 = evenly spread; more = a darker heart and a looser edge)
  long: 1.0,             // how long the longest lines are, as a share of the way from where they begin up to the neck
  pen: 1.0,              // how thick a line is at its root, in pixels at full weight
  curl: 0.055,           // how far a line wavers on its way
  pace: 0.11,            // how fast a line comes out and fades (with reduced motion each is drawn once, part of the way out)
  stray: 0.2,            // this share of the lines leave him at his edge and drift off before they are gone
  lean: 0.4,             // how far the hardest gust carries the top of him sideways
  arm: 0.07,             // this share of the lines leave him at the shoulder and reach out toward you when you come near
  armLength: 1.3,        // how far that arm reaches
  hand: 0.47,            // how high its end is held, as a share of his height
  reach: 1.6,            // how quickly the arm comes out and goes back (more = quicker)
};
// the darkness in his eyes is ruled: thin pen lines side by side, in several layers, each ruled another way and laid over
// the others, loose at the rim and black in the middle
const HATCH = {
  apart: 0.08,           // how far apart the lines of one layer would be on a thing his size (MASK.eyes makes them finer)
  pen: 0.8,              // how thick a line is, in pixels
  // the layers. turn: which way its lines run (radians; 0 = level); from: how deep inside the hole it begins (0 = at its very rim, 1 = its middle)
  layers: [{ turn: -1.02, from: 0 }, { turn: 0.5, from: 0.2 }, { turn: 1.45, from: 0.36 }, { turn: -0.25, from: 0.5 }, { turn: -1.4, from: 0.62 }, { turn: 0.95, from: 0.72 }, { turn: 0.1, from: 0.8 }, { turn: 1.2, from: 0.86 }],
  ragged: 0.26,          // how unevenly the lines of a layer end (0 = all at the same depth: a clean edge)
  bend: 0.16,            // how far a line strays from the ruler, as a share of the gap to the next
  gaps: 0.12,            // this share of every line is left out, in short breaks, as if the pen had lifted
  breathe: 0.07,         // how far the ends of the lines creep in and out
  drift: 0.035,          // how fast the layers slide, in gaps a second
};
const MASK = {
  y: 3.15,               // how high the skull floats (its middle)
  size: 1.2,             // how big it is (1 = about 0.7 wide and 0.95 high)
  drift: [0.2, 0.13],    // how far it wanders from its place, sideways and up and down
  pace: 0.42,            // how fast it wanders
  sway: 0.14,            // how far it tips from side to side as it goes (in radians)
  lean: 0.12,            // how far it moves toward the side you stand on
  tilt: 0.1,             // and how far it tips that way (in radians)
  look: 0.02,            // how far its eye holes and nose shift that way, so it seems to turn its face to you
  turn: 2.5,             // how quickly it turns (more = quicker)
  traces: 3,             // it has no outline: its shape is traced this many times over, loosely, in thin lines that never quite agree
  line: 0.7,             // how thick those lines are, in pixels at full weight
  loose: 0.035,          // how far each tracing strays from the shape, and moves
  eyes: 0.34,            // how fine the ruling in its eyes is: this share of HATCH.apart
};
const WISPS = {
  lines: 26,             // how many thin lines come out of his eyes
  long: 1.1,             // how far one goes before it is gone
  pen: 1.2,              // how thick it is at its root, in pixels at full weight
  pace: 0.16,            // how fast it comes out and fades (with reduced motion each is drawn once, part of the way out)
  curl: 0.13,            // how far it wavers on its way
};
const STILL_AT = 20;     // with reduced motion he is drawn as he would be after this many seconds, and stays so
// his palette is his own (see docs/design-rules.md): one ink for all his lines, and bone for the skull
const SHADOW_DARK = "light-dark(#14110f, #04040a)";   // the ink of his lines: the pen's own dark by day, deeper still at night
const BONE = "light-dark(#f6f0e2, #cfc9da)";

export const makeAjal = (kit) => {
  const { scene, pen, flat, tint, inkLine, lines, clip, sinks, hash, cast, SHADOW_PEN, SHADOW_FILL, reduceMotion, progress, placed, editable } = kit;
  const at = placed("dry-tree");                       // layout.js may have moved or resized the tree; he stays in its shadow
  const DRY = { x: 4 + at.dx, z: 250 + at.dz };        // ~45 s walk south of the start
  const AJAL = { x: DRY.x + 3.2, z: DRY.z + 1.5 }; // standing in the tree's shadow
  const bloomed = Math.min(BOUGHS, Math.max(0, Math.floor(progress.embraces || 0)));   // how many embraces there have been: so many boughs are in leaf
  const shapeMesh = (pts, mat, z = 0) => {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))), mat);
    m.position.z = z;
    return m;
  };
  const loop = (pts, z = 0) => {
    const s = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s.push(a[0], a[1], z, b[0], b[1], z); }
    return s;
  };
  const chain = (pts, z = 0) => {
    const s = [];
    for (let i = 0; i < pts.length - 1; i++) s.push(pts[i][0], pts[i][1], z, pts[i + 1][0], pts[i + 1][1], z);
    return s;
  };

  const dryTree = (() => {
    // Grown from curves like the plants of the plain (flora.js lends its drawing tools): a twisted trunk, three boughs,
    // on each a few branches drawn with the brush that end in a dry curl. It is bare. Each bough carries buds, where a
    // sprig of leaves (and here and there a blossom) waits: one bough comes into leaf for every embrace.
    const { curve, heading, curl, limb, almond, ring, seeded } = draw;
    const g = new THREE.Group();
    g.position.set(DRY.x, 0, DRY.z);
    g.scale.set(at.sx, at.sy, 1);
    scene.add(g);
    const rnd = seeded(TREE.seed);
    const fills = [], edges = [], twigs = [], fine = [], high = [];   // high: points of the bare tree, for its shadow
    const fill = (outline, z) => { for (const tri of THREE.ShapeUtils.triangulateShape(outline.map(([x, y]) => new THREE.Vector2(x, y)), [])) for (const i of tri) fills.push(outline[i][0], outline[i][1], z); };
    const solid = (outline, z) => { fill(outline, z); edges.push(...loop(outline, z + 0.008)); };

    // the trunk: it leans one way, then the other, and is thick at the foot
    const trunk = curve([[0.1, 0], [-0.22, 1.1], [0.16, 2.2], [-0.08, 3.25]]);
    const top = trunk[trunk.length - 1];
    // the three boughs: where each leaves the trunk and the way it takes. The first reaches out over Ajal
    const WAYS = [
      [trunk[Math.floor(trunk.length * 0.78)], [1.05, 3.35], [2.0, 4.5], [3.05, 5.1]],
      [trunk[Math.floor(trunk.length * 0.9)], [-1.0, 4.0], [-2.1, 4.75], [-2.85, 5.75]],
      [top, [0.22, 4.4], [-0.12, 5.6], [0.4, 6.75]],
    ];
    const boughs = WAYS.map((way, b) => {
      const spine = curve(way), hand = b === 1 ? 1 : -1, buds = [];
      solid(limb(spine, TREE.bough, 0.06), -0.02 - b * 0.004);   // behind the trunk
      high.push(...spine.filter((_, i) => i % 6 === 0), spine[spine.length - 1]);
      // the bough runs out in a curl of its own
      const end = spine[spine.length - 1], endCurl = curl(end, heading(spine, spine.length - 1), 0.34, 1.3, hand);
      twigs.push(...chain([end, ...endCurl], 0.012));
      // branches leave it to both sides in turn, bend upward and curl in at the tip; short dry twigs stand on them
      for (let n = 0; n < TREE.branches; n++) {
        const from = spine[Math.floor(spine.length * (0.3 + 0.6 * n / TREE.branches + rnd() * 0.05))], side = n % 2 ? hand : -hand;
        const out = heading(spine, Math.floor(spine.length * 0.6)) + side * (0.75 + rnd() * 0.4), long = 0.9 + rnd() * 0.8;
        const mid = [from[0] + Math.cos(out) * long * 0.55, from[1] + Math.sin(out) * long * 0.55 + 0.1];
        const tip = [from[0] + Math.cos(out) * long, from[1] + Math.sin(out) * long + 0.45];
        const way2 = curve([from, mid, tip]);
        twigs.push(...chain([...way2, ...curl(tip, heading(way2, way2.length - 1), 0.16 + rnd() * 0.1, 1.2 + rnd() * 0.4, side)], 0.012));
        high.push(tip);
        const at2 = way2[Math.floor(way2.length * 0.5)], a = heading(way2, Math.floor(way2.length * 0.5)) - side * (0.9 + rnd() * 0.3), l = 0.3 + rnd() * 0.25;
        twigs.push(...chain([at2, [at2[0] + Math.cos(a) * l, at2[1] + Math.sin(a) * l]], 0.012));
        // buds: along the branch's outer half and at its tip
        for (let i = Math.floor(way2.length * 0.4); i < way2.length; i += 4) buds.push({ at: way2[i], dir: heading(way2, i) + side * 1.1, hand: side });
        buds.push({ at: tip, dir: heading(way2, way2.length - 1), hand: side, tip: true });
      }
      buds.push({ at: end, dir: heading(spine, spine.length - 1), hand, tip: true });
      return { buds, sprigs: [], shadow: null };
    });
    // the trunk itself, in front of the boughs, with roots that grip the ground
    const body = limb(trunk, TREE.trunk, TREE.bough * 1.05);
    solid(body, 0);
    for (const [x, reach, drop] of [[-0.45, -0.95, 0.5], [0.5, 0.9, 0.42], [0.05, 0.3, 0.8]]) fine.push(x, 0.02, 0.1, x + reach, 0.02, drop);
    // creases down the bark, a knot, and shade marks on the side away from the light
    fine.push(...chain(curve([[-0.12, 0.35], [-0.2, 1.1], [0.02, 1.9], [-0.1, 2.7]]), 0.012), ...chain(curve([[0.22, 0.25], [0.1, 0.9], [0.3, 1.6]]), 0.012));
    fine.push(...loop(ring(-0.02, 2.25, 0.09, 10), 0.012));
    for (let i = 3; i < trunk.length - 3; i += 3) { const p = trunk[i], w = TREE.trunk * 0.5 * (1 - 0.5 * i / trunk.length); fine.push(...chain([[p[0] + w * 0.35, p[1] + 0.08], [p[0] + w * 0.85, p[1] - 0.1]], 0.012)); }
    // a broken stub where a fourth bough once was
    const stub = curve([trunk[Math.floor(trunk.length * 0.55)], [-0.55, 2.15], [-0.8, 2.5]]);
    solid(limb(stub, 0.26, 0.14), -0.01);

    const barkGeo = new THREE.BufferGeometry();
    barkGeo.setAttribute("position", new THREE.Float32BufferAttribute(fills, 3));
    const bark = new THREE.Mesh(barkGeo, flat(BARK, { side: THREE.DoubleSide }));
    bark.userData.ajal = true;
    g.add(bark, lines(edges, inkLine("ink", TREE.edge, { over: 0, wob: 0.6 })), lines(twigs, inkLine("ink", TREE.twig, { over: 0, wob: 0.4, taper: 0.82 })),
      lines(fine, inkLine("ink", TREE.fine, { over: 0.02, wob: 0.6, breaks: 0.3, opacity: 0.8 })));

    // the sprigs: at each bud two or three leaves, and on some a small blossom. They wait, too small to see, until their bough's turn
    const leafFill = flat(LEAF, { side: THREE.DoubleSide }), petalFill = flat("rose", { side: THREE.DoubleSide }), heartFill = flat("peach", { side: THREE.DoubleSide }), leafInk = inkLine("ink", TREE.leaf, { over: 0, wob: 0.3 });
    const meshOf = (outlines, mat, z) => {
      const pos = [];
      for (const o of outlines) for (const tri of THREE.ShapeUtils.triangulateShape(o.map(([x, y]) => new THREE.Vector2(x, y)), [])) for (const i of tri) pos.push(o[i][0], o[i][1], z);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      return new THREE.Mesh(geo, mat);
    };
    boughs.forEach((bough, b) => {
      const grown = b < bloomed;
      bough.buds.forEach((bud, n) => {
        const sprig = new THREE.Group(), leaves = [], count = 2 + Math.floor(rnd() * 2);
        for (let i = 0; i < count; i++) leaves.push(almond([0, 0], bud.dir + (i - (count - 1) / 2) * 0.75 + (rnd() - 0.5) * 0.2, 0.42 + rnd() * 0.26, 0.19, 0.2 * bud.hand));
        sprig.add(meshOf(leaves, leafFill, 0));
        const inked = leaves.flatMap(l => loop(l, 0.006));
        if (rnd() < TREE.blossoms) {
          // a blossom: petals round a heart, like the star flowers of the plain
          const c = [Math.cos(bud.dir) * 0.12, Math.sin(bud.dir) * 0.12], petals = Array.from({ length: 5 }, (_, i) => almond(c, bud.dir + i / 5 * Math.PI * 2, 0.17, 0.11));
          sprig.add(meshOf(petals, petalFill, 0.01), meshOf([ring(c[0], c[1], 0.05, 8)], heartFill, 0.02));
          inked.push(...petals.flatMap(p => loop(p, 0.016)));
        }
        sprig.add(lines(inked, leafInk, { sub: 0 }));
        sprig.position.set(bud.at[0], bud.at[1], 0.03 + (b * 20 + n) * 0.0015);
        sprig.scale.setScalar(grown ? 1 : 0.001);
        sprig.visible = grown;
        sprig.userData.delay = rnd() * TREE.spread;
        g.add(sprig);
        bough.sprigs.push(sprig);
      });
    });

    // the shadow: the whole tree laid down on the ground by the low sun
    // It grows long and pales with the sun but does not turn with it: Ajal stands in it
    const up = ([x, y]) => [DRY.x + x * at.sx, y * at.sy, DRY.z];
    const foot = TREE.trunk / 2 + 0.1, base = [[-foot, -0.4], [foot, -0.4], [foot, 0.4], [-foot, 0.4]].map(([x, z]) => [DRY.x + x * at.sx, 0, DRY.z + z]);
    const sh = cast([...base, ...high.map(up)], { still: true });
    scene.add(sh);
    // each bough's crown throws a shadow of its own, which fills in as its leaves come
    for (const [b, bough] of boughs.entries()) {
      bough.shadow = cast(bough.buds.map(bud => up(bud.at)), { still: true, pad: [0.6, 0.4], y: 0.025,
        mat: pen.hatch(flat("ochre-dk", { ...SHADOW_FILL, opacity: b < bloomed ? TREE.shade : 0 }), { ...SHADOW_PEN, once: false }) });
      scene.add(bough.shadow);
    }
    clip(g);
    sinks(g, DRY.z + 0.4, [sh, ...boughs.map(b => b.shadow)]);   // it rises out of the ground as the lens passes it, and goes back in, instead of jumping in and out of the picture
    return {
      g, meshes: [bark],
      box: { minX: DRY.x - foot * at.sx, maxX: DRY.x + foot * at.sx, minZ: DRY.z - 0.4, maxZ: DRY.z + 0.4 },
      bloomed,   // how many of its three boughs are in leaf
      // bring the next bare bough into leaf: since is how many seconds ago that began (scene.js calls this every frame of the embrace)
      bloom: (since) => {
        const bough = boughs[bloomed];
        if (!bough) return;   // all three are in leaf already
        for (const sprig of bough.sprigs) {
          const k = reduceMotion ? (since > 0 ? 1 : 0) : THREE.MathUtils.smoothstep((since - sprig.userData.delay) / TREE.grow, 0, 1);
          sprig.visible = k > 0;
          sprig.scale.setScalar(Math.max(0.001, k));
        }
        bough.shadow.material.opacity = TREE.shade * THREE.MathUtils.smoothstep((since - 0.4) / (TREE.spread + TREE.grow), 0, 1);
      },
    };
  })();

  const ajal = (() => {
    // He is not a body: he is a shadow made of thin lines of ink that flow. Each line begins somewhere inside him, runs
    // upward along his shape, wavers, grows fainter toward its tip, and is gone; then it begins anew. There are very many,
    // so toward his middle they close into darkness, and at his edge they stand loose. All lines are ONE shape drawn many
    // times over; where each runs is worked out on the graphics card.
    const H = BODY.height, f = (n) => n.toFixed(3);   // f: a setting written into the shader as a number with a decimal point
    const S = pen.shared;
    // the ruling of the darkness in his eyes. `deep` says how far inside a hole a point lies (0 at the rim, 1 in the middle,
    // less than 0 outside)
    const RULING = `
      uniform vec3 uDark;
      uniform float uTime, uGap, uDpr;
      float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      // one layer: lines ruled along the direction "turn", "id" tells the layers apart
      float layer(vec2 p, float turn, float from, float id, float deep) {
        vec2 across = vec2(-sin(turn), cos(turn)), along = vec2(cos(turn), sin(turn));
        float run = dot(p, along) / uGap;
        // which line, and how far from its middle: the hand strays a little from the ruler
        float c = dot(p, across) / uGap + id * 0.37 + uTime * ${f(HATCH.drift)} * (mod(id, 2.0) * 2.0 - 1.0) + ${f(HATCH.bend)} * sin(run * 0.55 + id * 4.0);
        float n = floor(c), r = h1(n + id * 17.0), off = abs(fract(c) - 0.5), px = fwidth(c);
        float ink = clamp((0.5 * ${f(HATCH.pen)} * uDpr * px - off) / px + 0.5, 0.0, 1.0);
        ink = mix(ink, min(1.0, ${f(HATCH.pen)} * uDpr * px), smoothstep(0.3, 0.6, px));   // from far off the lines run together into a tone
        // every line ends at a depth of its own, and that end creeps in and out
        float ends = from + (r - 0.5) * ${f(HATCH.ragged)} + ${f(HATCH.breathe)} * sin(uTime * 0.7 + r * 40.0);
        // and here and there the pen lifted
        float lifted = step(h1(floor(run * 0.22 + r * 9.0) + n * 3.1 + id), ${f(HATCH.gaps)});
        return ink * step(ends, deep) * (1.0 - lifted);
      }
      float ruled(vec2 p, float deep) {
        float clear = 1.0;
        ${HATCH.layers.map((l, i) => `clear *= 1.0 - layer(p, ${f(l.turn)}, ${f(l.from)}, ${f(i + 1)}, deep);`).join("\n        ")}
        return 1.0 - clear;
      }`;
    const ruling = (uniforms, deepOf) => new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true,
      vertexShader: `
        #include <clipping_planes_pars_vertex>
        varying vec2 vP;
        void main() {
          vP = position.xy;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          #include <clipping_planes_vertex>
          gl_Position = projectionMatrix * mvPosition;
        }`,
      fragmentShader: `
        #include <clipping_planes_pars_fragment>
        varying vec2 vP;
        ${RULING}
        ${deepOf}
        void main() {
          #include <clipping_planes_fragment>
          float deep = deepOf(vP);
          if (deep < -0.2) discard;
          float a = ruled(vP, deep);
          if (a < 0.01) discard;
          gl_FragColor = vec4(uDark, a);
          #include <colorspace_fragment>
        }`,
    });
    const dark = { value: new THREE.Color() };
    tint({ color: dark.value }, SHADOW_DARK);
    const time = { value: 0 };
    const u = {
      uTime: time, uDark: dark, uRes: S.uRes, uDpr: S.uDpr, uRef: S.uRef, uPenWind: S.uPenWind, uStill: { value: reduceMotion ? 1 : 0 },
      uReach: { value: 0 }, uFace: { value: -1 }, uHead: { value: new THREE.Vector2(0, MASK.y) },
    };
    // what a flowing line looks like once the graphics card knows where it runs: a thin ribbon, finer toward its tip, with a
    // clean edge, fading as `vFade` says. His body and the lines from his eyes share it
    const SLICES = 22;   // each line is cut into this many pieces, so it can bend
    const flowing = (uniforms, pars, penWidth) => new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true,
      vertexShader: `
        #include <clipping_planes_pars_vertex>
        attribute vec4 aSeed;
        uniform float uTime, uDpr, uRef, uStill;
        uniform vec2 uRes;
        varying float vD, vW, vPw, vFade;
        ${pars}
        void main() {
          float s = position.x + 0.5, age = ageOf();
          vec4 mvPosition = modelViewMatrix * vec4(path(s, age), 0.0, 1.0);
          #include <clipping_planes_vertex>
          vec4 a = projectionMatrix * mvPosition, b = projectionMatrix * modelViewMatrix * vec4(path(s + 0.03, age), 0.0, 1.0);
          vec2 dir = normalize((b.xy * a.w - a.xy * b.w) * uRes + vec2(1e-7, 0.0));
          float w = 0.5 * ${f(penWidth)} * clamp(uRef / max(a.w, 0.01), 0.42, 1.5) * uDpr * (1.0 - 0.7 * s);
          a.xy += vec2(-dir.y, dir.x) * position.y * (w + 1.0) / (uRes * 0.5) * a.w;
          gl_Position = a;
          vD = position.y * (w + 1.0) * a.w; vW = w * a.w; vPw = a.w;
          // it comes out of the dark, and is gone before it is old; and it is fainter toward its tip
          vFade = smoothstep(0.0, 0.15, age) * (1.0 - smoothstep(0.55, 1.0, age)) * (1.0 - s * s * s);
        }`,
      fragmentShader: `
        #include <clipping_planes_pars_fragment>
        uniform vec3 uDark;
        varying float vD, vW, vPw, vFade;
        void main() {
          #include <clipping_planes_fragment>
          float a = clamp(vW / vPw + 0.5 - abs(vD) / vPw, 0.0, 1.0) * vFade;
          if (a < 0.01) discard;
          gl_FragColor = vec4(uDark, a);
          #include <colorspace_fragment>
        }`,
    });
    const flow = (count, mat, salt) => {
      const strip = new THREE.PlaneGeometry(1, 2, SLICES, 1), geo = new THREE.InstancedBufferGeometry(), seeds = new Float32Array(count * 4);
      for (let i = 0; i < seeds.length; i++) seeds[i] = hash(i, 4, salt);
      geo.index = strip.index;
      geo.setAttribute("position", strip.attributes.position);
      geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
      geo.instanceCount = count;
      const m = new THREE.Mesh(geo, mat);
      m.frustumCulled = false;   // the lines are all over him, not where the one shape is
      return m;
    };
    // his body. His shape: wide at the ground, shoulders, drawn in to a neck that ends under the skull wherever that has
    // drifted. A line keeps its place across him (left, middle, right) all the way up, so the lines draw together at the neck
    const body = flow(BODY.lines, flowing(u, `
      uniform float uReach, uFace;
      uniform vec2 uHead;                // where the underside of the skull is just now
      uniform vec4 uPenWind;             // the wind: which way (x, z), how hard (0..1), the seconds it goes by
      float ageOf() { return mix(fract(uTime * ${f(BODY.pace)} * (0.6 + 0.8 * aSeed.w) + aSeed.x * 7.0 + aSeed.z * 3.0), 0.3 + 0.3 * aSeed.w, uStill); }
      vec2 path(float s, float age) {
        float side = aSeed.x * 2.0 - 1.0;
        side = sign(side) * pow(abs(side), ${f(BODY.gather)});
        // where it begins (anywhere from the ground to near the neck, a few more low down), and how far up it has come
        float v0 = 0.93 * pow(aSeed.y, 1.15), far = ${f(BODY.long)} * (0.55 + 0.45 * aSeed.z) * (1.0 - v0) * (0.45 + 0.55 * age);
        float armed = step(fract(aSeed.x * 5.7 + aSeed.w * 3.1), ${f(BODY.arm)}) * uReach;
        float v = mix(v0 + s * far, min(v0 + s * 1.6, 0.7), armed);
        float hw = mix(${f(BODY.foot)}, ${f(BODY.neck)}, pow(v, 0.8)) + ${f(BODY.shoulders)} * sin(3.14159 * clamp((v - 0.5) / 0.45, 0.0, 1.0)) + ${f(BODY.flare)} * (1.0 - smoothstep(0.0, 0.16, v)) * abs(side);
        float x = side * hw + uHead.x * smoothstep(0.5, 1.0, v) + uPenWind.x * uPenWind.z * ${f(BODY.lean)} * v * v * (1.0 - v);
        // it wavers, more toward its tip
        x += ${f(BODY.curl)} * (0.25 + s) * sin(s * 3.0 + aSeed.w * 20.0 - uTime * 0.8 * (1.0 - uStill));
        // some leave him at his edge and drift off
        float stray = step(fract(aSeed.y * 9.1 + aSeed.w * 2.3), ${f(BODY.stray)});
        x += stray * sign(side) * s * s * (0.3 + 0.7 * aSeed.z) * (0.4 + 0.6 * age);
        vec2 at = vec2(x, v * uHead.y);
        // the arm: these lines climb to the shoulder, then run out toward where a hand would be, sagging a little on the way
        float w = clamp((s - 0.45) / 0.55, 0.0, 1.0), e = w * w * (3.0 - 2.0 * w);
        vec2 hand = vec2(uFace * ${f(BODY.armLength)} * (0.8 + 0.2 * aSeed.z), ${f(H * BODY.hand)} + 0.12 * (aSeed.y - 0.5) * w);
        return mix(at, mix(at, hand, e) + vec2(0.0, 0.12 * sin(3.14159 * w)), armed);
      }`, BODY.pen), 23);

    // the skull: long, with a narrow upper jaw and no lower one. It has no outline. Its pale bone is traced a few times over
    // in thin lines that never quite agree and keep moving, so its shape is only loosely there. Its eyes are holes of the
    // same ruled darkness as his body, and thin lines come out of them and are gone
    const mask = new THREE.Group(), features = new THREE.Group();
    const both = (half) => [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])];   // a right half, mirrored into a whole outline
    const round = (pts) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, "centripetal"); return c.getPoints(pts.length * 5).slice(0, -1).map(p => [p.x, p.y]); };
    const SKULL = round(both([[0, -0.47], [0.13, -0.46], [0.16, -0.33], [0.2, -0.2], [0.3, -0.08], [0.345, 0.1], [0.32, 0.28], [0.21, 0.42], [0, 0.48]]));
    const EYES = [[0.155, 0.06], [-0.155, 0.06]], EYE = [0.125, 0.145];   // where the two holes are, and half their width and height
    mask.add(shapeMesh(SKULL, flat(BONE, { polygonOffset: false })));
    // the tracings: each is the whole shape, a little off, drawn in a thin broken line; frame() moves each its own way
    const traceInk = inkLine(SHADOW_DARK, MASK.line, { over: 0.05, wob: 1.6, breaks: 0.5 });
    const traces = [];
    for (let i = 0; i < MASK.traces; i++) {
      const off = (j, k) => (hash(i, j, k) - 0.5) * MASK.loose * 1.6;
      const t = lines(loop(SKULL.map(([x, y], j) => [x * (1 + off(3, 41)) + off(j >> 2, 43) * 0.5, y * (1 + off(5, 47)) + off(j >> 2, 53) * 0.5]), 0.012 + i * 0.001), traceInk);
      traces.push(t);
      mask.add(t);
    }
    // a few short thin strokes for the teeth and a crack, as loose as the rest
    const teeth = [-0.085, -0.03, 0.03, 0.085].flatMap(x => chain([[x, -0.465], [x * 0.95, -0.385]], 0.012));
    features.add(lines([...teeth, ...chain([[0.07, 0.46], [0.04, 0.38], [0.085, 0.33], [0.07, 0.29]], 0.012)], traceInk));
    // the darkness in the eyes and the nose: ruled, layer over layer
    const ue = { uTime: time, uDark: dark, uGap: { value: HATCH.apart * MASK.eyes / MASK.size }, uDpr: S.uDpr };
    const holes = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), ruling(ue, `
      float deepOf(vec2 p) {
        float wide = 1.0 + 0.06 * sin(uTime * 0.9);
        float eye = max(1.0 - length((p - vec2(${f(EYES[0][0])}, ${f(EYES[0][1] - 0.1)})) / vec2(${f(EYE[0])}, ${f(EYE[1])}) / wide), 1.0 - length((p - vec2(${f(EYES[1][0])}, ${f(EYES[1][1] - 0.1)})) / vec2(${f(EYE[0])}, ${f(EYE[1])}) / wide));
        float nose = 1.0 - (abs(p.x) / 0.045 + abs(p.y + 0.27) / 0.075);
        return max(eye * 1.6, nose * 1.2);   // dark almost to their rim
      }`));
    holes.position.set(0, 0.1, 0.02);
    features.add(holes);

    // the thin lines that come out of his eyes: each rises from somewhere in a hole, wavers, and runs out to nothing; then
    // another begins
    const wisps = flow(WISPS.lines, flowing({ uTime: time, uDark: dark, uRes: S.uRes, uDpr: S.uDpr, uRef: S.uRef, uStill: u.uStill }, `
      float ageOf() { return mix(fract(uTime * ${f(WISPS.pace)} * (0.6 + 0.8 * aSeed.w) + aSeed.x * 7.0), 0.35 + 0.4 * aSeed.y, uStill); }
      vec2 path(float s, float age) {
        float eye = aSeed.x < 0.5 ? 1.0 : -1.0;
        vec2 from = vec2(eye * ${f(EYES[0][0])} + (aSeed.y - 0.5) * ${f(EYE[0] * 1.3)}, ${f(EYES[0][1])} + (aSeed.z - 0.5) * ${f(EYE[1] * 1.2)});
        // up and a little outward, each its own way; it has come further out the older it is
        vec2 way = normalize(vec2(eye * (0.1 + 0.45 * aSeed.w) + (aSeed.y - 0.5) * 0.3, 1.0));
        float far = s * ${f(WISPS.long)} * (0.5 + 0.5 * aSeed.z) * (0.35 + 0.65 * age);
        return from + way * far + vec2(-way.y, way.x) * ${f(WISPS.curl)} * s * sin(s * 4.0 + aSeed.w * 20.0 - uTime * 0.8 * (1.0 - uStill));
      }`, WISPS.pen), 29);
    wisps.position.z = 0.03;
    features.add(wisps);
    mask.add(features);
    mask.scale.setScalar(MASK.size);
    mask.position.set(0, MASK.y, 0.06);   // just in front of his body, so none of its lines crosses it

    // what a click lands on: an unseen card the size of him (the strokes themselves are too thin to aim at)
    const card = new THREE.Mesh(new THREE.PlaneGeometry(BODY.foot * 2, MASK.y + 0.5), new THREE.MeshBasicMaterial({ visible: false }));
    card.geometry.translate(0, (MASK.y + 0.5) / 2, 0);
    card.userData.ajal = true;
    const g = new THREE.Group();
    g.position.set(AJAL.x, 0, AJAL.z + 0.05);
    g.scale.setScalar(1.1);
    g.add(body, mask, card);
    scene.add(g);
    clip(g);
    sinks(g, AJAL.z + 0.3);
    const s = {
      g, meshes: [card], face: -1, reachTo: 0,   // face: which side you stand on (-1 left, 1 right); reachTo: 1 while he reaches out. scene.js sets both
      box: { minX: AJAL.x - 0.45, maxX: AJAL.x + 0.45, minZ: AJAL.z - 0.3, maxZ: AJAL.z + 0.3 },
    };
    let turned = -1, reach = 0;   // where the skull is turned and how far the arm is out just now: both follow slowly
    // every frame (dt: seconds since the last one, t: seconds since the page opened)
    const frame = (dt, t) => {
      const now = reduceMotion ? STILL_AT : t;   // with reduced motion his lines hold still and the skull hangs in one place
      turned += (s.face - turned) * (reduceMotion ? 1 : 1 - Math.exp(-dt * MASK.turn));
      reach += (s.reachTo - reach) * (reduceMotion ? 1 : 1 - Math.exp(-dt * BODY.reach));
      // the skull floats loosely: it wanders in a slow loop that never quite repeats, tipping as it goes, and turns toward you
      const a = now * MASK.pace, loose = reduceMotion ? 0 : 1;
      const dx = loose * MASK.drift[0] * (Math.sin(a) * 0.7 + Math.sin(a * 0.43 + 1.3) * 0.3), dy = loose * MASK.drift[1] * (Math.sin(a * 1.31 + 0.6) * 0.65 + Math.sin(a * 0.57) * 0.35);
      mask.position.x = turned * MASK.lean + dx;
      mask.position.y = MASK.y + dy;
      mask.rotation.z = -turned * MASK.tilt - loose * MASK.sway * Math.cos(a) * 0.7;
      features.position.x = turned * MASK.look;
      // each tracing of the skull wanders a little by itself, so the lines keep parting and meeting
      traces.forEach((tr, i) => {
        const b = now * (0.9 + i * 0.23) + i * 2.1;
        tr.position.set(Math.sin(b) * MASK.loose, Math.cos(b * 0.8 + i) * MASK.loose, 0);
        tr.rotation.z = Math.sin(b * 0.6 + i * 1.3) * MASK.loose * 1.5;
      });
      time.value = now; u.uFace.value = turned; u.uReach.value = reach;
      u.uHead.value.set(mask.position.x, mask.position.y - 0.34 * MASK.size);   // his neck ends just under its jaw
    };
    frame(0, 0);
    return { s, frame, dispose: () => { for (const m of [body, holes, wisps]) { m.material.dispose(); m.geometry.dispose(); } } };
  })();

  editable({ id: "dry-tree", label: "Dry tree and Ajal", x: DRY.x, z: DRY.z, rot: 0, size: [6.2 * at.sx, 7 * at.sy, 1.2], can: "move size", flat: true });   // lists it in the local map editor
  // at: where he stands; frame: what he does every frame (world() in scene.js calls it)
  return { dryTree, ajal: ajal.s, at: AJAL, frame: ajal.frame, dispose: ajal.dispose };
};
