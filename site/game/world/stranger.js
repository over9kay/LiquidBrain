/* ------------------------------------------------------------------
   STRANGER — the figure under the dry tree.
   Walk toward the camera (south) for a while and, out of sight until you are
   close, a figure waits in the shadow of a dead desert tree. He is no body at
   all: a standing fog of shadow, made of many flat dark blots that rise slowly
   through the place where a cloaked figure would be, and where his head would
   be floats a mask of bone, a skull's face. He never speaks. When you come
   near, the mask turns to you and an arm of fog streams out toward you.
   Tree and figure are flat, facing the camera, like the rabbit.

   The tree is grown from curves like the plants of the plain (flora.js):
   a twisted trunk and three boughs with curled dry branches. It is bare,
   but every embrace brings one bough into leaf and blossom, and the tree
   remembers: after three embraces it stands in full leaf.

   With reduced motion the fog hangs still and the mask does not bob.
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
const FOG = {
  count: 280,            // how many blots of shadow he is made of
  height: 2.85,          // how tall the fog stands: from the ground to where the neck would be
  foot: 0.72,            // half his width at the ground
  neck: 0.14,            // half his width at the neck
  shoulders: 0.22,       // how far the shoulders stand out
  size: [0.05, 0.3],     // how big a blot is, from the smallest to the largest (half its width)
  pace: 0.035,           // how many times a second a blot makes its way up through him (the slowest; the quickest are twice as fast)
  sway: 0.05,            // how far a blot wanders from side to side on its way
  loose: 0.34,           // this share of the blots are loose ones: smaller, and they stray beyond his outline
  stray: 0.9,            // how far beyond it (as a share of his width there; twice that at the ground, where the fog pools)
  lean: 0.45,            // how far the hardest gust carries the top of him sideways
  mid: 0.3,              // this share of the blots are a step paler than the deepest shadow
  light: 0.07,           // and this share let a little light through
  arm: 0.22,             // this share of the blots stream out toward you when you come near
  armLength: 1.25,       // how far the arm of fog reaches
  armDrop: 0.45,         // how far its end hangs down
  armSize: 0.14,         // how big its blots are at the shoulder (they shrink toward its end)
  reach: 1.6,            // how quickly the arm comes out and goes back (more = quicker)
};
const MASK = {
  y: 3.02,               // how high the mask floats (its middle)
  size: 1.2,             // how big it is (1 = about 0.65 wide and 0.8 high)
  bob: 0.06,             // how far it sinks and rises
  pace: 0.8,             // how fast it does that
  lean: 0.1,             // how far it moves toward the side you stand on
  tilt: 0.1,             // and how far it tips that way (in radians)
  look: 0.022,           // how far its eyes, nose and teeth shift that way, so it seems to turn its face to you
  turn: 2.5,             // how quickly it turns (more = quicker)
  line: 1.7,             // how thick its outline is, in pixels at full weight
};
const STILL_AT = 20;     // with reduced motion the fog is drawn as it would be after this many seconds, and stays so
// his palette is his own (see docs/design-rules.md): three near-black violets for the fog, and bone for the mask
const SHADOW_DARK = "light-dark(#0b0a13, #050409)";
const SHADOW_MID = "light-dark(#1e1a2d, #0f0d19)";
const SHADOW_LIGHT = "light-dark(#6a5f9a, #3c3660)";
const BONE = "light-dark(#f6f0e2, #cfc9da)";
const BONE_SHADE = "light-dark(#d9d0c4, #9f9ab8)";

export const makeStranger = (kit) => {
  const { scene, pen, flat, tint, inkLine, lines, clip, sinks, hash, cast, SHADOW_PEN, SHADOW_FILL, SHADE_INK, reduceMotion, progress, placed, editable } = kit;
  const at = placed("dry-tree");                       // layout.js may have moved or resized the tree; he stays in its shadow
  const DRY = { x: 4 + at.dx, z: 250 + at.dz };        // ~45 s walk south of the start
  const STRANGER = { x: DRY.x + 3.2, z: DRY.z + 1.5 }; // standing in the tree's shadow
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
    // the three boughs: where each leaves the trunk and the way it takes. The first reaches out over the stranger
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
    bark.userData.stranger = true;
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
    // It grows long and pales with the sun but does not turn with it: the stranger stands in it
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

  const stranger = (() => {
    // He is not a body: he is a standing fog of shadow. Many flat dark blots, each with a clean edge like a drop of ink,
    // rise slowly from the ground through the place where a cloaked figure would stand and thin out toward the top.
    // All of them are ONE shape drawn many times over; where each is, is worked out on the graphics card (as air.js does).
    // Where the head would be there is nothing but a mask of bone, floating.
    const H = FOG.height, f = (n) => n.toFixed(3);   // f: a setting written into the shader as a number with a decimal point
    const u = {
      uTime: { value: 0 }, uReach: { value: 0 }, uFace: { value: -1 }, uPenWind: pen.shared.uPenWind,
      uDark: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLight: { value: new THREE.Color() },
    };
    tint({ color: u.uDark.value }, SHADOW_DARK);
    tint({ color: u.uMid.value }, SHADOW_MID);
    tint({ color: u.uLight.value }, SHADOW_LIGHT);
    const mat = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true,
      vertexShader: `
        #include <clipping_planes_pars_vertex>
        attribute vec4 aSeed;
        uniform float uTime, uReach, uFace;
        uniform vec4 uPenWind;                   // the wind: which way (x, z), how hard (0..1), the seconds it goes by
        varying vec2 vP; varying float vTone;
        void main() {
          // a blot's way: it swells out of the ground, climbs through him and shrinks to nothing where the neck would be
          float life = fract(uTime * ${f(FOG.pace)} * (1.0 + aSeed.z) + aSeed.w);
          float side = aSeed.x * 2.0 - 1.0, loose = step(fract(aSeed.w * 7.3), ${f(FOG.loose)});
          float y = life * ${f(H)} * mix(0.8, 1.08, aSeed.y);
          // his outline: wide at the ground, shoulders, then drawn in to a neck
          float hw = mix(${f(FOG.foot)}, ${f(FOG.neck)}, pow(life, 0.8)) + ${f(FOG.shoulders)} * sin(3.14159 * clamp((life - 0.5) / 0.45, 0.0, 1.0));
          float x = side * hw * (1.0 + loose * ${f(FOG.stray)} * (2.0 - 1.6 * life)) + ${f(FOG.sway)} * sin(uTime * 0.6 * (0.5 + aSeed.z) + aSeed.x * 40.0);
          x += uPenWind.x * uPenWind.z * ${f(FOG.lean)} * life * life;   // the wind carries the top of him off a little
          float r = mix(${f(FOG.size[0])}, ${f(FOG.size[1])}, aSeed.z * aSeed.z) * smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.78, life) * (1.0 - 0.45 * abs(side)) * (1.0 - 0.55 * loose);
          // some of the blots leave him when you come near: they stream out from the shoulder toward you, an arm of fog
          float armed = step(fract(aSeed.x * 5.7 + aSeed.y * 3.1), ${f(FOG.arm)}) * uReach;
          vec2 arm = vec2(uFace * (0.3 + life * ${f(FOG.armLength)}), ${f(H)} * 0.74 - life * life * ${f(FOG.armDrop)} + 0.05 * sin(uTime * 0.9 + aSeed.w * 30.0));
          vec2 c = mix(vec2(x, y), arm, armed);
          r = mix(r, ${f(FOG.armSize)} * (1.0 - 0.75 * life) * (0.6 + 0.4 * aSeed.z), armed);
          // each blot is an oval of its own, a little taller than wide
          vec2 oval = r * vec2(0.8 + 0.5 * fract(aSeed.y * 3.3), 1.0 + 0.7 * fract(aSeed.x * 9.1));
          vP = position.xy;
          vTone = fract(aSeed.w * 13.7 + aSeed.x * 3.3);
          vec4 mvPosition = modelViewMatrix * vec4(c + position.xy * oval, 0.0, 1.0);
          #include <clipping_planes_vertex>
          gl_Position = projectionMatrix * mvPosition;
        }`,
      fragmentShader: `
        #include <clipping_planes_pars_fragment>
        uniform vec3 uDark, uMid, uLight;
        varying vec2 vP; varying float vTone;
        void main() {
          #include <clipping_planes_fragment>
          // a flat blot with a clean edge: no blur, no soft rim
          float d = length(vP), a = 1.0 - smoothstep(1.0 - 1.5 * fwidth(d), 1.0, d);
          if (a < 0.01) discard;
          // most blots are deep shadow, some a step paler, a few let a little light through
          vec3 col = vTone < ${f(FOG.light)} ? uLight : vTone < ${f(FOG.light + FOG.mid)} ? uMid : uDark;
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }`,
    });
    const square = new THREE.PlaneGeometry(2, 2), blots = new THREE.InstancedBufferGeometry(), seeds = new Float32Array(FOG.count * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = hash(i, 4, 23);
    blots.index = square.index;
    blots.setAttribute("position", square.attributes.position);
    blots.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
    blots.instanceCount = FOG.count;
    const fog = new THREE.Mesh(blots, mat);
    fog.frustumCulled = false;   // the blots are all over him, not where the one shape is

    // the mask: a skull's face without a jaw, flat bone with a shaded side, drawn in ink that stays dark at night
    const mask = new THREE.Group(), features = new THREE.Group();
    const both = (half) => [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])];   // a right half, mirrored into a whole outline
    const SKULL = both([[0, -0.37], [0.165, -0.36], [0.185, -0.25], [0.225, -0.15], [0.29, -0.08], [0.325, 0.04], [0.32, 0.18], [0.27, 0.31], [0.16, 0.4], [0, 0.43]]);
    // the side turned away from the light, as on every round thing here
    const SHADE = [[0.165, -0.36], [0.185, -0.25], [0.225, -0.15], [0.29, -0.08], [0.325, 0.04], [0.32, 0.18], [0.27, 0.31], [0.16, 0.4], [0.2, 0.26], [0.22, 0.1], [0.2, -0.04], [0.15, -0.12], [0.12, -0.24], [0.11, -0.36]];
    const NOSE = [[0, -0.05], [-0.045, -0.17], [0, -0.145], [0.045, -0.17]];
    // the eye holes: wide, a little slanted, drawn down toward the nose
    const EYE = [[0.045, 0.05], [0.07, 0.15], [0.16, 0.185], [0.245, 0.14], [0.25, 0.04], [0.19, -0.035], [0.09, -0.03]];
    const sockets = [EYE, EYE.map(([x, y]) => [-x, y])];
    const bone = flat(BONE, { polygonOffset: false }), shade = flat(BONE_SHADE, { polygonOffset: false }), dark = flat(SHADOW_DARK, { polygonOffset: false });
    mask.add(shapeMesh(SKULL, bone), shapeMesh(SHADE, shade, 0.004));
    features.add(...sockets.map(s => shapeMesh(s, dark, 0.008)), shapeMesh(NOSE, dark, 0.008));
    const maskInk = inkLine(SHADE_INK, MASK.line, { over: 0, wob: 0.5 }), fineInk = inkLine(SHADE_INK, MASK.line * 0.7, { over: 0, wob: 0.4 });
    mask.add(lines(loop(SKULL, 0.012), maskInk));
    // the teeth of the upper jaw, a brow crack, and the cheekbones: a few thin strokes
    const teeth = [-0.11, -0.055, 0, 0.055, 0.11].flatMap(x => chain([[x, -0.365], [x, -0.285]], 0.012));
    features.add(lines([...teeth, ...chain([[-0.15, -0.28], [0.15, -0.28]], 0.012), ...chain([[0.06, 0.4], [0.035, 0.33], [0.08, 0.28], [0.065, 0.24]], 0.012),
      ...chain([[-0.27, -0.07], [-0.19, -0.1]], 0.012), ...chain([[0.27, -0.07], [0.19, -0.1]], 0.012)], fineInk));
    mask.add(features);
    mask.scale.setScalar(MASK.size);
    mask.position.set(0, MASK.y, 0.06);   // just in front of the fog, so no blot covers it

    // what a click lands on: an unseen card the size of him (the blots themselves are too small and too many to aim at)
    const card = new THREE.Mesh(new THREE.PlaneGeometry(FOG.foot * 2, MASK.y + 0.5), new THREE.MeshBasicMaterial({ visible: false }));
    card.geometry.translate(0, (MASK.y + 0.5) / 2, 0);
    card.userData.stranger = true;
    const g = new THREE.Group();
    g.position.set(STRANGER.x, 0, STRANGER.z + 0.05);
    g.scale.setScalar(1.1);
    g.add(fog, mask, card);
    scene.add(g);
    clip(g);
    sinks(g, STRANGER.z + 0.3);
    const s = {
      g, meshes: [card], face: -1, reachTo: 0,   // face: which side you stand on (-1 left, 1 right); reachTo: 1 while he reaches out. scene.js sets both
      box: { minX: STRANGER.x - 0.45, maxX: STRANGER.x + 0.45, minZ: STRANGER.z - 0.3, maxZ: STRANGER.z + 0.3 },
    };
    let turned = -1, reach = 0;   // where the mask is turned and how far the arm of fog is out just now: both follow slowly
    // every frame (dt: seconds since the last one, t: seconds since the page opened)
    const frame = (dt, t) => {
      const time = reduceMotion ? STILL_AT : t;   // with reduced motion the fog hangs still and the mask does not bob
      turned += (s.face - turned) * (reduceMotion ? 1 : 1 - Math.exp(-dt * MASK.turn));
      reach += (s.reachTo - reach) * (reduceMotion ? 1 : 1 - Math.exp(-dt * FOG.reach));
      u.uTime.value = time; u.uFace.value = turned; u.uReach.value = reach;
      // the mask hangs in the air, sinks and rises a little, and turns toward you
      mask.position.x = turned * MASK.lean;
      mask.position.y = MASK.y + (reduceMotion ? 0 : MASK.bob * Math.sin(time * MASK.pace));
      mask.rotation.z = -turned * MASK.tilt;
      features.position.x = turned * MASK.look;
    };
    frame(0, 0);
    return { s, frame, dispose: () => { mat.dispose(); blots.dispose(); } };
  })();

  editable({ id: "dry-tree", label: "Dry tree and the stranger", x: DRY.x, z: DRY.z, rot: 0, size: [6.2 * at.sx, 7 * at.sy, 1.2], can: "move size", flat: true });   // lists it in the local map editor
  // at: where he stands; frame: what he does every frame (world() in scene.js calls it)
  return { dryTree, stranger: stranger.s, at: STRANGER, frame: stranger.frame, dispose: stranger.dispose };
};
