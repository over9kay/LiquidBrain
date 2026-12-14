/* ------------------------------------------------------------------
   AJAL — the figure under the dry tree. Ajal is his name; the game never says it.
   Walk toward the camera (south) for a while and, out of sight until you are
   close, a figure waits in the shadow of a dead desert tree. He is drawn as
   simply as the wanderer, and is its opposite: a tall dark cloak that reaches
   the ground, a hood, and in the hood no face at all, only a pale, empty
   round. From the middle of that round runs one thin line, like the hand of
   a clock: it points to the hour it really is, where you are, and so it
   creeps round too slowly to be seen moving. He stands still and never
   speaks. When you come near, the pale round turns to you and one sleeve
   lifts toward you.
   Tree and figure are flat, facing the camera, like the rabbit.

   With reduced motion the sleeve and the face do not glide: they are simply
   where they belong.

   The tree is grown from curves like the plants of the plain (flora.js):
   a twisted trunk and three boughs with curled dry branches. It is bare,
   but every embrace brings one bough into leaf and blossom, and the tree
   remembers: after three embraces it stands in full leaf.

   Once a wanderer has put on his empty cloak on the plain underneath
   (world/cloak.js), the figure under the tree in every game after wears
   a red scarf: the tail of it hangs from his hood.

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
// Ajal himself. All measures are in the world's units; he is drawn a little larger than this (SCALE)
const FIGURE = {
  tall: 3.6,             // from the ground to the tip of his hood
  hem: 0.62,             // half the width of his cloak at the ground
  face: [0.21, 0.28],    // the pale round in his hood: half its width and half its height
  faceAt: 2.9,           // how high its middle is
  hand: 0.72,            // the one line in it: how far it reaches from the middle toward the rim (1 = to the rim)
  look: 0.07,            // how far it moves toward the side you stand on, so he seems to turn to you
  turn: 2.5,             // how quickly it does that (more = quicker)
  rim: 1.1,              // the pen for the rim of the round, in pixels at full weight
  handPen: 1.3,          // and the pen for the line in it
  hoodRoom: 0.09,        // how much of the hood's dark opening shows around the round
  sleeve: 1.05,          // how long the sleeve is that he lifts toward you
  cuff: [0.1, 0.06],     // half its width at the shoulder and at its end
  shoulder: [0.27, 2.36],   // where it hangs from: how far to the side you stand on, and how high
  lift: 1.0,             // how far he lifts it (radians from hanging straight down)
  reach: 1.6,            // how quickly it rises and sinks (more = quicker)
  edge: 1.9,             // the pen for his outline, in pixels at full weight
};
const SCALE = 1.1;
const SHOWN = 0.02;        // the sleeve is drawn once it is lifted this share of the way (below that it is wholly behind him anyway)
// what he is painted after: the pieces of the wanderer's drawing that fly into him in the embrace (unravel.js paints those
// at -0.05), so that they vanish under his cloak. His lines come last, so that his own cloak does not cover them
const PAINT = { sleeve: -0.02, cloak: 0, lines: 0.01 };
// his palette is his own (see docs/design-rules.md): the dark of his cloak with its shade side, and bone for the round in his hood
export const CLOAK = "light-dark(#2a2533, #15131f)";
export const CLOAK_SHADE = "light-dark(#17141d, #09080f)";
export const BONE = "light-dark(#f6f0e2, #cfc9da)";
// the red scarf he wears once a wanderer has put on his cloak in an earlier game (world/cloak.js): the wanderer's own red (characters.js)
export const SCARF_RED = "light-dark(#c8574a, #8f4650)";
// the right half of his outline, from the hem up over the shoulder and round the hood to its tip (in his own measures, FIGURE).
// The cloak that lies on the plain underneath (world/cloak.js) is cut to it too
export const CLOAK_HALF = [[0.62, 0], [0.57, 0.9], [0.46, 1.8], [0.37, 2.45], [0.42, 2.62], [0.455, 2.85], [0.44, 3.08], [0.37, 3.3], [0.24, 3.47], [0.1, 3.57], [0, 3.6]];
// the tail of that scarf: knotted under the hood on his right and hanging down past the edge of his cloak
export const SCARF_TAIL = [[0.24, 2.58], [0.4, 2.55], [0.63, 1.82], [0.53, 1.7], [0.29, 2.4]];

export const makeAjal = (kit) => {
  const { scene, pen, flat, inkLine, lines, clip, sinks, cast, SHADOW_PEN, SHADOW_FILL, OUTLINE, reduceMotion, progress, placed, editable } = kit;
  const at = placed("dry-tree");                       // layout.js may have moved or resized the tree; he stays in its shadow
  const DRY = { x: 4 + at.dx, z: 250 + at.dz };        // about a minute's walk south of the start, where the map layout has it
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
    const bare = g.children.slice();   // the trees of his hour share this drawing, without the leaves that remember past embraces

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
    const sh = cast([...base, ...high.map(up)], { still: true, flat: [DRY.x, DRY.z] });
    scene.add(sh);
    // each bough's crown throws a shadow of its own, which fills in as its leaves come
    for (const [b, bough] of boughs.entries()) {
      bough.shadow = cast(bough.buds.map(bud => up(bud.at)), { still: true, flat: [DRY.x, DRY.z], pad: [0.6, 0.4], y: 0.025,
        mat: pen.hatch(flat("ochre-dk", { ...SHADOW_FILL, opacity: b < bloomed ? TREE.shade : 0 }), { ...SHADOW_PEN, once: false }) });
      scene.add(bough.shadow);
    }
    clip(g);
    sinks(g, DRY.z + 0.4, [sh, ...boughs.map(b => b.shadow)]);   // it rises out of the ground as the lens passes it, and goes back in, instead of jumping in and out of the picture
    return {
      g, bare, meshes: [bark],
      box: { minX: DRY.x - foot * at.sx, maxX: DRY.x + foot * at.sx, minZ: DRY.z - 0.4, maxZ: DRY.z + 0.4 },
      bloomed,   // how many of its three boughs are in leaf
      // in the time when the avenue was new the tree is young: every bough is in leaf, however many embraces there were.
      // Back in the time of now it is as it was: only the boughs the embraces brought into leaf
      young: (yes) => boughs.forEach((bough, b) => {
        const on = yes || b < bloomed;
        for (const sprig of bough.sprigs) { sprig.visible = on; sprig.scale.setScalar(on ? 1 : 0.001); }
        bough.shadow.material.opacity = on ? TREE.shade : 0;
      }),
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
    // He is the wanderer turned inside out: where it is pale with a face, he is dark with none. One flat shape for the
    // cloak and hood, a darker side away from the light, a firm outline; in the hood a pale round with nothing in it.
    const F = FIGURE;
    const both = (half) => [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])];   // a right half, mirrored into a whole outline
    const HALF = CLOAK_HALF;
    const CLOAK_SHAPE = both(HALF);
    // the side turned away from the light: a band along his right edge, as on every solid thing here
    const SHADE = [...HALF.slice(0, -1), [0.02, 3.5], [0.2, 3.3], [0.27, 3.05], [0.26, 2.7], [0.2, 2.45], [0.24, 1.8], [0.3, 0.9], [0.32, 0]];
    // his fills are marked see-through (though nothing shows through them) only so that they are painted late: after the
    // wanderer's flying pieces, which then disappear under him. `painted` sets when a thing is painted (PAINT, above)
    const late = { polygonOffset: false, transparent: true };
    const painted = (mesh, when) => { mesh.renderOrder = when; return mesh; };
    const cloak = flat(CLOAK, late), shade = flat(CLOAK_SHADE, late), ink = inkLine("ink", F.edge, OUTLINE);
    const g = new THREE.Group(), figure = new THREE.Group();
    figure.add(painted(shapeMesh(CLOAK_SHAPE, cloak), PAINT.cloak), painted(shapeMesh(SHADE, shade, 0.004), PAINT.cloak + 0.001), painted(lines(loop(CLOAK_SHAPE, 0.012), ink), PAINT.lines));
    // the opening of the hood, dark, and in it the pale round. It has no eyes and no mouth, only one thin line from its
    // middle: a clock with a single hand, or a face with a scar. What it is, is for you to say
    const oval = (rx, ry, n = 28) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * rx, Math.sin(i / n * Math.PI * 2) * ry]);
    const hood = painted(shapeMesh(oval(F.face[0] + F.hoodRoom, F.face[1] + F.hoodRoom), shade, 0.014), PAINT.cloak + 0.002);
    hood.position.y = F.faceAt;
    const face = new THREE.Group();
    face.add(painted(shapeMesh(oval(...F.face), flat(BONE, late)), PAINT.cloak + 0.003), painted(lines(loop(oval(...F.face), 0.004), inkLine(kit.SHADE_INK, F.rim, { over: 0, wob: 0.4 })), PAINT.lines));
    // the hand shows the hour of the visitor's own clock (twelve at the top, once round in twelve hours). Nothing is sent
    // anywhere: the page only looks at the time. It moves far too slowly to count as motion
    const hand = new THREE.Group(), handInk = inkLine(kit.SHADE_INK, F.handPen, { over: 0, wob: 0 });
    let hour = -1;
    const tell = () => {
      const now = new Date(), h = (now.getHours() % 12) + Math.floor(now.getMinutes() / 5) / 12;   // in steps of five minutes
      if (h === hour) return;
      hour = h;
      const a = h / 12 * Math.PI * 2;
      for (const old of hand.children.slice()) { hand.remove(old); old.geometry.dispose(); }
      hand.add(painted(lines([0, 0, 0.006, Math.sin(a) * F.face[0] * F.hand, Math.cos(a) * F.face[1] * F.hand, 0.006], handInk), PAINT.lines));
    };
    tell();   // once now, so that the hand is there when the figure is fitted for the near clip (below)
    face.add(hand);
    face.position.set(0, F.faceAt, 0.02);
    figure.add(hood, face);
    // the sleeve hangs behind him, where the cloak covers it, and comes out past his edge as he lifts it toward you. When
    // you step round to his other side it sinks back behind him and comes out there
    const sleeve = new THREE.Group(), [wide, narrow] = F.cuff, SLEEVE = [[-wide, 0], [wide, 0], [narrow, -F.sleeve], [-narrow, -F.sleeve]];
    sleeve.add(painted(shapeMesh(SLEEVE, cloak), PAINT.sleeve), painted(lines(loop(SLEEVE, 0.004), ink), PAINT.sleeve + 0.005));
    sleeve.position.set(0, F.shoulder[1], -0.02);
    sleeve.visible = false;
    figure.add(sleeve);
    // a wanderer has put on his cloak in an earlier game (progress.cloaks): the one who stands here now wears a red scarf
    if (progress.cloaks > 0) {
      const tail = painted(shapeMesh(SCARF_TAIL, flat(SCARF_RED, late), 0.018), PAINT.cloak + 0.004);
      figure.add(tail, painted(lines(loop(SCARF_TAIL, 0.02), ink), PAINT.lines));
    }
    figure.scale.setScalar(SCALE);
    g.add(figure);

    // what a click lands on: an unseen card the size of him
    const card = new THREE.Mesh(new THREE.PlaneGeometry(F.hem * 2 * SCALE, F.tall * SCALE), new THREE.MeshBasicMaterial({ visible: false }));
    card.geometry.translate(0, F.tall * SCALE / 2, 0);
    card.userData.ajal = true;
    g.add(card);
    g.position.set(AJAL.x, 0, AJAL.z + 0.05);
    scene.add(g);
    clip(g);

    sinks(g, AJAL.z + 0.3);   // he has no shadow of his own: he stands in the tree's

    const s = {
      g, meshes: [card], face: -1, reachTo: 0,   // face: which side you stand on (-1 left, 1 right); reachTo: 1 while he reaches out. scene.js sets both
      box: { minX: AJAL.x - 0.45, maxX: AJAL.x + 0.45, minZ: AJAL.z - 0.3, maxZ: AJAL.z + 0.3 },
      // his name has been spelled in the front stone (scene.js, "Ajal's name"): he is gone from here. Nothing of him is
      // drawn or can be clicked, and the place where he stood can be walked over
      leave: () => { left = true; show(); },
      // his name has been spelled there from the bottom up: he stands under his tree again, as he did before
      comeBack: () => { left = false; show(); },
      // in another time than now nobody stands here yet (scene.js, "the times"); whether his name was spelled is kept for the way back
      notYet: (yes) => { early = yes; show(); },
      here: () => !left && !early,
    };
    let left = false, early = false;   // gone because his name was spelled; not here yet because it is an earlier time
    // he is drawn, can be clicked and stands in the way only while he is here
    const show = () => {
      const here = s.here();
      figure.visible = here;
      card.userData.off = !here;
      if (here) Object.assign(s.box, { minX: AJAL.x - 0.45, maxX: AJAL.x + 0.45, minZ: AJAL.z - 0.3, maxZ: AJAL.z + 0.3 });
      else { s.box.minX = s.box.maxX = AJAL.x; s.box.minZ = s.box.maxZ = AJAL.z - 1e6; }
    };
    let turned = -1, reach = 0;   // where the face is turned and how far the sleeve is lifted just now: both follow slowly
    // every frame (dt: seconds since the last one). With reduced motion nothing glides: face and sleeve are where they belong at once
    const frame = (dt) => {
      turned += (s.face - turned) * (reduceMotion ? 1 : 1 - Math.exp(-dt * F.turn));
      reach += (s.reachTo - reach) * (reduceMotion ? 1 : 1 - Math.exp(-dt * F.reach));
      face.position.x = turned * F.look;
      tell();
      sleeve.visible = reach > SHOWN;
      sleeve.position.x = turned * F.shoulder[0];
      sleeve.rotation.z = turned * F.lift * reach;
    };
    frame(0);
    return { s, frame };
  })();

  editable({ id: "dry-tree", label: "Dry tree and Ajal", x: DRY.x, z: DRY.z, rot: 0, size: [6.2 * at.sx, 7 * at.sy, 1.2], can: "move size", flat: true });   // lists it in the local map editor
  // at: where he stands; frame: what he does every frame (world() in scene.js calls it)
  return { dryTree, ajal: ajal.s, at: AJAL, frame: ajal.frame };
};
