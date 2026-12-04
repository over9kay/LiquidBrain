/* ------------------------------------------------------------------
   STRANGER — the figure under the dry tree.
   Walk toward the camera (south) for a while and, out of sight until you are
   close, a figure waits in the shadow of a dead desert tree. He is no body at
   all: a standing fog of shadow, made of many flat dark blots that rise slowly
   through the place where a cloaked figure would be, and where his head would
   be floats a mask of bone, a skull's face. He never speaks. When you come
   near, the mask turns to you and an arm of fog streams out toward you.
   Tree and figure are flat, facing the camera, like the rabbit.

   With reduced motion the fog hangs still and the mask does not bob.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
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
  const { scene, pen, flat, tint, inkLine, lines, clip, sinks, hash, cast, circleSegs, SHADOW_PEN, SHADOW_FILL, SHADE_INK, reduceMotion, placed, editable } = kit;
  const at = placed("dry-tree");                       // layout.js may have moved or resized the tree; he stays in its shadow
  const DRY = { x: 4 + at.dx, z: 250 + at.dz };        // ~45 s walk south of the start
  const STRANGER = { x: DRY.x + 3.2, z: DRY.z + 1.5 }; // standing in the tree's shadow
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
    const g = new THREE.Group();
    g.position.set(DRY.x, 0, DRY.z);
    g.scale.set(at.sx, at.sy, 1);
    scene.add(g);
    // a twisted trunk splitting into two bare arms
    const trunk = [[-0.6, 0], [-0.32, 0.4], [-0.38, 1.6], [-0.16, 2.6], [-0.42, 3.6], [-0.95, 4.6], [-0.72, 4.8], [-0.08, 3.95], [0.25, 3.55],
      [0.62, 4.5], [1.3, 5.2], [1.45, 5.0], [0.78, 4.1], [0.46, 2.8], [0.36, 1.4], [0.56, 0.3], [0.85, 0]];
    const bark = shapeMesh(trunk, flat("ochre-dk"));
    bark.userData.stranger = true;
    g.add(bark);
    const segs = loop(trunk, 0.02);
    segs.push(...chain([[-0.05, 0.5], [0.05, 1.5], [-0.02, 2.4]], 0.02), ...chain([[0.2, 2.2], [0.15, 3.0]], 0.02));
    g.add(lines(segs, inkLine("ink")));
    // dry branches and twigs
    const BR = [
      [[-0.85, 4.7], [-1.8, 5.8], [-2.7, 6.1]], [[-1.8, 5.8], [-1.95, 6.75]], [[-1.25, 5.25], [-0.95, 6.25]],
      [[1.38, 5.1], [2.4, 6.0], [3.3, 6.2]], [[2.4, 6.0], [2.55, 6.95]], [[1.85, 5.55], [1.6, 6.55]],
      [[0.1, 4.0], [0.3, 5.9], [0.0, 6.7]], [[0.3, 5.9], [0.85, 6.6]],
    ];
    const brSegs = [];
    for (const b of BR) brSegs.push(...chain(b, 0.01));
    g.add(lines(brSegs, inkLine("ink", 2.8, { over: 0.04, wob: 1.2 })));
    // roots
    g.add(lines([-0.6, 0.02, 0.1, -1.3, 0.02, 0.6, 0.85, 0.02, 0.1, 1.6, 0.02, 0.5, 0.2, 0.02, 0.1, 0.4, 0.02, 0.9], inkLine("ink")));
    // leaves, waiting at the branch tips: they only grow if you choose the embrace
    const leafFill = flat("light-dark(#a3b27f, #6f7d5c)"), leafInk = inkLine("ink", 1.5, { over: 0, wob: 0 });
    const leaves = [];
    const tips = [[-2.7, 6.1], [-1.95, 6.75], [-0.95, 6.25], [3.3, 6.2], [2.55, 6.95], [1.6, 6.55], [0.0, 6.7], [0.85, 6.6], [-1.8, 5.8], [2.4, 6.0], [0.3, 5.9], [-2.2, 6.4], [2.9, 6.5], [-0.4, 6.9], [1.2, 7.0]];
    tips.forEach(([x, y], i) => {
      const leaf = new THREE.Group();
      const rx = 0.55 + hash(i, 1, 9) * 0.35, ry = 0.38 + hash(i, 2, 9) * 0.22;
      const shape = new THREE.Shape(); shape.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
      leaf.add(new THREE.Mesh(new THREE.ShapeGeometry(shape, 20), leafFill));
      const l = lines(circleSegs(rx, ry, 24), leafInk); l.position.z = 0.01; leaf.add(l);
      leaf.position.set(x, y, 0.05 + i * 0.003);
      leaf.scale.setScalar(0.001);
      leaf.visible = false;
      leaf.userData.delay = hash(i, 5, 5) * 1.6;
      g.add(leaf);
      leaves.push(leaf);
    });
    // the shadow: the whole tree laid down on the ground by the low sun
    // It grows long and pales with the sun but does not turn with it: the stranger stands in it
    const up = ([x, y]) => [DRY.x + x * at.sx, y * at.sy, DRY.z];
    const base = [[-0.6, -0.4], [0.85, -0.4], [0.85, 0.4], [-0.6, 0.4]].map(([x, z]) => [DRY.x + x * at.sx, 0, DRY.z + z]);
    const sh = cast([...base, ...[...trunk, ...BR.flat()].map(up)], { still: true });
    scene.add(sh);
    // the crown's shadow, which fills in as the leaves come back
    const crownShadow = cast(tips.map(up), { still: true, pad: [0.8, 0.5], y: 0.025,
      mat: pen.hatch(flat("ochre-dk", { ...SHADOW_FILL, opacity: 0 }), { ...SHADOW_PEN, once: false }) });
    scene.add(crownShadow);
    clip(g);
    sinks(g, DRY.z + 0.4, [sh, crownShadow]);   // it rises out of the ground as the lens passes it, and goes back in, instead of jumping in and out of the picture
    return {
      g, leaves, crownShadow, meshes: [bark],
      box: { minX: DRY.x - 0.6 * at.sx, maxX: DRY.x + 0.85 * at.sx, minZ: DRY.z - 0.4, maxZ: DRY.z + 0.4 },
      shadowAt: new THREE.Vector3(DRY.x + 3.4, 0, DRY.z + 1.4),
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
