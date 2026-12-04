/* ------------------------------------------------------------------
   AJAL — the figure under the dry tree. Ajal is his name; the game never says it.
   Walk toward the camera (south) for a while and, out of sight until you are
   close, a figure waits in the shadow of a dead desert tree. He is no body at
   all: a shadow drawn in ink. Many pen strokes rise from the ground where a
   cloaked figure would stand, wavering slowly; toward his middle they close
   into darkness, at his edge they stand loose. Where his head would be a
   skull floats, drifting a little, its eyes two deep empty holes. He never
   speaks. When you come near, the skull turns to you and some of the strokes
   leave his shoulder and reach out toward you, an arm of ink.
   Tree and figure are flat, facing the camera, like the rabbit.

   With reduced motion the strokes hold still and the skull hangs in place.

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
const BODY = {
  lines: 170,            // how many strokes of ink he is drawn with
  height: 2.75,          // how tall he stands: from the ground to where the neck would be
  foot: 0.78,            // half his width at the ground
  neck: 0.1,             // half his width at the neck
  shoulders: 0.24,       // how far the shoulders stand out
  gather: 1.5,           // how much the strokes crowd toward his middle (1 = evenly spread; more = a darker heart and a looser edge)
  whole: 0.45,           // this share of the strokes run all the way up to the mask; the rest end somewhere on the way, fine as a hair
  width: 2.6,            // how thick a stroke is at its root, in pixels at full weight
  taper: 0.9,            // how fine it runs out toward its tip (0 = even, 1 = to nothing)
  sway: 0.11,            // how far a stroke wavers from side to side
  pace: 0.45,            // how fast it wavers (with reduced motion it does not)
  waves: 5.5,            // how many bends a stroke has along its length
  flare: 0.35,           // how far the strokes spread out over the ground at his foot
  lean: 0.4,             // how far the hardest gust carries the top of him sideways
  mid: 0.25,             // this share of the strokes are a step paler than the deepest shadow
  light: 0.05,           // and this share let a little light through
  arm: 0.13,             // this share of the strokes leave him at the shoulder and reach out toward you when you come near
  armLength: 1.35,       // how far that arm reaches
  armDrop: 0.5,          // how far it sags on the way
  hand: 0.47,            // how high its end is held, as a share of his height
  reach: 1.6,            // how quickly the arm comes out and goes back (more = quicker)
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
  line: 1.7,             // how thick its outline is, in pixels at full weight
};
const STILL_AT = 20;     // with reduced motion he is drawn as he would be after this many seconds, and stays so
// his palette is his own (see docs/design-rules.md): three near-black violets for the ink of his body, and bone for the skull
const SHADOW_DARK = "light-dark(#0b0a13, #050409)";
const SHADOW_MID = "light-dark(#1e1a2d, #0f0d19)";
const SHADOW_LIGHT = "light-dark(#6a5f9a, #3c3660)";
const BONE = "light-dark(#f6f0e2, #cfc9da)";
const BONE_SHADE = "light-dark(#d9d0c4, #9f9ab8)";

export const makeAjal = (kit) => {
  const { scene, pen, flat, tint, inkLine, lines, clip, sinks, hash, cast, SHADOW_PEN, SHADOW_FILL, SHADE_INK, reduceMotion, progress, placed, editable } = kit;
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
    // He is not a body: he is a shadow drawn in ink. Many pen strokes rise from the ground, each thick at its root and
    // fine at its tip, each wavering slowly; they crowd together toward his middle, where they close into darkness, and
    // stand loose at his edge, where you see them one by one. The longest gather under the skull and follow it as it
    // drifts. All strokes are ONE shape drawn many times over; where each runs is worked out on the graphics card.
    const H = BODY.height, f = (n) => n.toFixed(3);   // f: a setting written into the shader as a number with a decimal point
    const SLICES = 30;   // each stroke is cut into this many pieces, so it can bend
    const S = pen.shared;
    const u = {
      uTime: { value: 0 }, uReach: { value: 0 }, uFace: { value: -1 }, uHead: { value: new THREE.Vector2(0, MASK.y) }, uPenWind: S.uPenWind, uRes: S.uRes, uDpr: S.uDpr, uRef: S.uRef,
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
        uniform float uTime, uReach, uFace, uDpr, uRef;
        uniform vec2 uRes, uHead;                // uHead: where the underside of the skull is just now
        uniform vec4 uPenWind;                   // the wind: which way (x, z), how hard (0..1), the seconds it goes by
        varying float vD, vW, vPw, vTone;
        // where the stroke runs: s is how far along it (0 its root on the ground, 1 its tip)
        vec2 path(float s) {
          float side = aSeed.x * 2.0 - 1.0;
          side = sign(side) * pow(abs(side), ${f(BODY.gather)});
          float whole = step(aSeed.y, ${f(BODY.whole)}), tall = mix(0.3 + 0.65 * fract(aSeed.y * 7.7), 1.0, whole);
          float armed = step(fract(aSeed.x * 5.7 + aSeed.w * 3.1), ${f(BODY.arm)}) * uReach;
          // the strokes of the arm climb only to the shoulder, and spend the rest of their length reaching out
          float climb = mix(s, min(s / 0.5, 1.0) * 0.74, armed), v = climb * tall;
          // his outline: wide at the ground, shoulders, then drawn in to a neck
          float hw = mix(${f(BODY.foot)}, ${f(BODY.neck)}, pow(v, 0.8)) + ${f(BODY.shoulders)} * sin(3.14159 * clamp((v - 0.5) / 0.45, 0.0, 1.0));
          float x = side * (hw + ${f(BODY.flare)} * (1.0 - smoothstep(0.0, 0.16, v)) * abs(side));
          // it wavers: two slow waves climb it, wider toward the tip
          float turn = uTime * ${f(BODY.pace)} * (0.6 + 0.8 * aSeed.z) + aSeed.w * 6.2832;
          x += ${f(BODY.sway)} * (0.25 + v) * (sin(v * ${f(BODY.waves)} - turn) + 0.5 * sin(v * ${f(BODY.waves * 2.3)} + turn * 0.7 + aSeed.z * 9.0));
          x += uPenWind.x * uPenWind.z * ${f(BODY.lean)} * v * v;   // the wind carries the top of him off a little
          float y = v * ${f(H)};
          // the long strokes gather under the skull and go where it goes
          float up = whole * smoothstep(0.62, 1.0, v) * (1.0 - armed);
          x = mix(x, uHead.x + side * ${f(BODY.neck)}, up);
          y = mix(y, v * uHead.y, up);
          // the arm: out from the shoulder toward you, sinking toward its end
          float w = clamp((s - 0.5) / 0.5, 0.0, 1.0);
          vec2 hand = vec2(uFace * ${f(BODY.armLength)}, ${f(H * BODY.hand)});
          float e = w * w * (3.0 - 2.0 * w), open = 0.12 * (aSeed.z - 0.5) * w * w;   // open: at its very end the arm frays a little, like fingers
          vec2 arm = mix(vec2(x, y), hand, e) + vec2(0.0, ${f(BODY.armDrop)} * sin(3.14159 * w) * -0.5 + open + 0.05 * w * sin(w * 5.0 - turn * 1.6));
          return mix(vec2(x, y), arm, armed * step(0.5, s));
        }
        void main() {
          float s = position.x + 0.5;
          vec4 mvPosition = modelViewMatrix * vec4(path(s), 0.0, 1.0);
          #include <clipping_planes_vertex>
          vec4 a = projectionMatrix * mvPosition, b = projectionMatrix * modelViewMatrix * vec4(path(s + 0.02), 0.0, 1.0);
          vec2 dir = normalize((b.xy * a.w - a.xy * b.w) * uRes + vec2(1e-7, 0.0));
          // a brush stroke: full at the root, fine at the tip
          float w = 0.5 * ${f(BODY.width)} * (0.7 + 0.6 * aSeed.z) * clamp(uRef / max(a.w, 0.01), 0.42, 1.5) * uDpr * (1.0 - ${f(BODY.taper)} * s);
          a.xy += vec2(-dir.y, dir.x) * position.y * (w + 1.0) / (uRes * 0.5) * a.w;
          gl_Position = a;
          vD = position.y * (w + 1.0) * a.w; vW = w * a.w; vPw = a.w;
          vTone = fract(aSeed.w * 13.7 + aSeed.x * 3.3);
        }`,
      fragmentShader: `
        #include <clipping_planes_pars_fragment>
        uniform vec3 uDark, uMid, uLight;
        varying float vD, vW, vPw, vTone;
        void main() {
          #include <clipping_planes_fragment>
          // a pen line with a clean edge: no blur, no soft rim
          float w = vW / vPw, d = abs(vD) / vPw, a = clamp(w + 0.5 - d, 0.0, 1.0);
          if (a < 0.01) discard;
          // most strokes are deep shadow, some a step paler, a few let a little light through
          vec3 col = vTone < ${f(BODY.light)} ? uLight : vTone < ${f(BODY.light + BODY.mid)} ? uMid : uDark;
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }`,
    });
    const strip = new THREE.PlaneGeometry(1, 2, SLICES, 1), strokes = new THREE.InstancedBufferGeometry(), seeds = new Float32Array(BODY.lines * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = hash(i, 4, 23);
    strokes.index = strip.index;
    strokes.setAttribute("position", strip.attributes.position);
    strokes.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
    strokes.instanceCount = BODY.lines;
    const body = new THREE.Mesh(strokes, mat);
    body.frustumCulled = false;   // the strokes are all over him, not where the one shape is

    // the skull: long, with a narrow upper jaw and no lower one. Flat bone with a shaded side, drawn in ink that stays dark
    // at night. Its eyes are holes: wide and deep, nothing in them, each under the shadow of its brow
    const mask = new THREE.Group(), features = new THREE.Group();
    const both = (half) => [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])];   // a right half, mirrored into a whole outline
    const round = (pts) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, "centripetal"); return c.getPoints(pts.length * 5).slice(0, -1).map(p => [p.x, p.y]); };
    const SKULL = round(both([[0, -0.47], [0.13, -0.46], [0.16, -0.33], [0.2, -0.2], [0.3, -0.08], [0.345, 0.1], [0.32, 0.28], [0.21, 0.42], [0, 0.48]]));
    // the side turned away from the light, as on every round thing here
    const SHADE = [[0.13, -0.46], [0.16, -0.33], [0.2, -0.2], [0.3, -0.08], [0.345, 0.1], [0.32, 0.28], [0.21, 0.42], [0.2, 0.3], [0.24, 0.12], [0.2, -0.04], [0.13, -0.16], [0.09, -0.3], [0.07, -0.46]];
    // an eye hole: big, a little higher toward the nose, sagging toward the cheek
    const EYE = round([[0.045, 0.04], [0.06, 0.15], [0.15, 0.2], [0.25, 0.15], [0.275, 0.04], [0.23, -0.07], [0.12, -0.085]]);
    const sockets = [EYE, EYE.map(([x, y]) => [-x, y])];
    // the brow's shadow on the bone above each hole, which is what makes the hole look deep
    const BROW = [[0.03, 0.15], [0.07, 0.22], [0.17, 0.255], [0.27, 0.2], [0.3, 0.08], [0.275, 0.04], [0.25, 0.15], [0.15, 0.2], [0.06, 0.15]];
    const NOSE = [[0, -0.1], [-0.04, -0.235], [0, -0.21], [0.04, -0.235]];
    const bone = flat(BONE, { polygonOffset: false }), shade = flat(BONE_SHADE, { polygonOffset: false }), dark = flat(SHADOW_DARK, { polygonOffset: false });
    mask.add(shapeMesh(SKULL, bone), shapeMesh(SHADE, shade, 0.004));
    features.add(...[BROW, BROW.map(([x, y]) => [-x, y])].map(b => shapeMesh(b, shade, 0.006)), ...sockets.map(s => shapeMesh(s, dark, 0.008)), shapeMesh(NOSE, dark, 0.008));
    const maskInk = inkLine(SHADE_INK, MASK.line, { over: 0, wob: 0.5 }), fineInk = inkLine(SHADE_INK, MASK.line * 0.6, { over: 0, wob: 0.4 });
    mask.add(lines(loop(SKULL, 0.012), maskInk));
    // the teeth of the upper jaw as a few fine strokes, a crack in the brow, and the hollows of the cheeks
    const teeth = [-0.085, -0.03, 0.03, 0.085].flatMap(x => chain([[x, -0.465], [x, -0.375]], 0.012));
    features.add(lines([...teeth, ...chain([[-0.12, -0.37], [0.12, -0.37]], 0.012), ...chain([[0.07, 0.46], [0.04, 0.38], [0.085, 0.33], [0.07, 0.29]], 0.012),
      ...chain([[-0.26, -0.1], [-0.17, -0.17], [-0.15, -0.26]], 0.012), ...chain([[0.26, -0.1], [0.17, -0.17], [0.15, -0.26]], 0.012)], fineInk));
    mask.add(features);
    mask.scale.setScalar(MASK.size);
    mask.position.set(0, MASK.y, 0.06);   // just in front of the strokes, so none crosses it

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
      const time = reduceMotion ? STILL_AT : t;   // with reduced motion the strokes hold still and the skull hangs in one place
      turned += (s.face - turned) * (reduceMotion ? 1 : 1 - Math.exp(-dt * MASK.turn));
      reach += (s.reachTo - reach) * (reduceMotion ? 1 : 1 - Math.exp(-dt * BODY.reach));
      // the skull floats loosely: it wanders in a slow loop that never quite repeats, tipping as it goes, and turns toward you
      const a = time * MASK.pace, loose = reduceMotion ? 0 : 1;
      const dx = loose * MASK.drift[0] * (Math.sin(a) * 0.7 + Math.sin(a * 0.43 + 1.3) * 0.3), dy = loose * MASK.drift[1] * (Math.sin(a * 1.31 + 0.6) * 0.65 + Math.sin(a * 0.57) * 0.35);
      mask.position.x = turned * MASK.lean + dx;
      mask.position.y = MASK.y + dy;
      mask.rotation.z = -turned * MASK.tilt - loose * MASK.sway * Math.cos(a) * 0.7;
      features.position.x = turned * MASK.look;
      u.uTime.value = time; u.uFace.value = turned; u.uReach.value = reach;
      u.uHead.value.set(mask.position.x, mask.position.y - 0.4 * MASK.size);   // the strokes gather just under its jaw
    };
    frame(0, 0);
    return { s, frame, dispose: () => { mat.dispose(); strokes.dispose(); } };
  })();

  editable({ id: "dry-tree", label: "Dry tree and Ajal", x: DRY.x, z: DRY.z, rot: 0, size: [6.2 * at.sx, 7 * at.sy, 1.2], can: "move size", flat: true });   // lists it in the local map editor
  // at: where he stands; frame: what he does every frame (world() in scene.js calls it)
  return { dryTree, ajal: ajal.s, at: AJAL, frame: ajal.frame, dispose: ajal.dispose };
};
