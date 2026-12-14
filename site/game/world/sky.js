/* ------------------------------------------------------------------
   SKY — the planet with its ring, the clouds and the stars.
   All of it is fixed to the view like a painted backdrop: it does not
   move as you walk, only turns and drifts slowly on its own.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const CLOUD = {
  drift: 0.004,            // how fast the clouds move to the right, in sky heights per second (0 = they stand still)
  strip: 5.6,              // the length of the strip of sky the clouds are laid out on; after this far they come round again
  thick: 0.024,            // how thick a band is, in sky heights, where a cloud does not say otherwise
  round: 2.8,              // how long a band's ends run out (1 = a round end, more = a longer, flatter one)
  shoulder: 2.6,           // the same for the ends of a lobe or a step
  crown: 0.3,              // how much a lobe swells toward its middle (0 = a flat top, like a bar laid on the band)
  uneven: 0.45,            // how unlike a cloud's two ends are (0 = every cloud the same both ways)
  line: 1.1,               // the pen line's width in pixels
  /* the fill through the dusk: how far into it (0 = day .. 1 = night), the colour, and how solid it is (it is see-through:
     the sky's own colour shows). White by day, peach in the last light, then rose and plum, and a dark quiet band at night */
  tones: [[0, "#fffdf3", 0.56], [0.36, "#fbd0ac", 0.82], [0.62, "#d2949b", 0.8], [0.82, "#665080", 0.72], [1, "#1c2450", 0.5]],
  lineOpacity: [0.62, 0.3], // the pen line by day and by night
  hush: 0.25,               // and how much of it is left while a note hangs in the sky
  narrow: 0.7,             // on a phone the strip is pushed together to this, so more than one cloud is in view
  widest: 1.5,             // no screen sees more than this far to each side of the strip: a low, wide one sees longer clouds instead of more of them
  clear: 30,               // the highest cloud stays this many pixels below the title and the menu, however low the sky
};
/* each cloud: x (its middle, in sky heights from the middle of the strip: -2.8 .. 2.8), y (0 = the horizon, 1 = the top of the screen),
   len (its length), h (its thickness; leave out for CLOUD.thick),
   top: lobes on its back, each [from, to, height] (from/to along its length 0..1, height in thicknesses),
   under: one step under it [from, to, depth] (to may run past 1: then the cloud ends in a step),
   ink: where the pen line runs: "under" or "top", then pairs of from, to along its length */
const CLOUDS = [
  // in view when the page opens (a phone sees x -0.55 .. 0.55, a wide screen -1.4 .. 1.4)
  { x: -0.72, y: 0.235, len: 0.95, h: 0.019, top: [[0.2, 0.58, 0.8]], under: [0.6, 1.07, 0.55], ink: ["under", 0.12, 0.5, 0.64, 0.9, 0.93, 0.97] },
  { x: -0.12, y: 0.43, len: 0.6, h: 0.022, top: [[0.14, 0.58, 0.6], [0.24, 0.44, 0.5]], ink: ["under", 0.34, 0.72, 0.76, 0.86] },
  { x: 0.66, y: 0.36, len: 0.52, h: 0.02, top: [[0.44, 0.86, 0.85]], under: [-0.1, 0.36, 0.55], ink: ["under", -0.06, 0.3, 0.44, 0.66] },
  { x: 1.02, y: 0.57, len: 0.74, h: 0.026, top: [[0.36, 0.8, 0.6], [0.5, 0.7, 0.45]], ink: ["under", 0.46, 0.8, 0.84, 0.9] },
  { x: -0.95, y: 0.69, len: 0.52, h: 0.024, top: [[0.16, 0.62, 0.6]], under: [0.5, 1.08, 0.5], ink: ["under", 0.26, 0.46, 0.56, 0.98] },
  { x: 0.42, y: 0.205, len: 0.8, h: 0.013, ink: ["top", 0.5, 0.84] },
  // further along the strip: these drift in later
  { x: -1.95, y: 0.3, len: 0.8, h: 0.02, top: [[0.44, 0.84, 0.6]], under: [-0.07, 0.3, 0.55], ink: ["under", -0.04, 0.26, 0.4, 0.74] },
  { x: -1.62, y: 0.52, len: 0.46, h: 0.022, top: [[0.26, 0.62, 0.9]], ink: ["under", 0.3, 0.68, 0.73, 0.8] },
  { x: -2.45, y: 0.44, len: 0.62, h: 0.024, top: [[0.26, 0.74, 0.6], [0.4, 0.62, 0.45]], ink: ["under", 0.2, 0.6, 0.64, 0.74] },
  { x: -2.6, y: 0.18, len: 0.9, h: 0.013, ink: ["top", 0.12, 0.5] },
  { x: 1.8, y: 0.26, len: 0.9, h: 0.019, top: [[0.36, 0.7, 0.8]], under: [0.58, 1.06, 0.55], ink: ["under", 0.14, 0.5, 0.62, 0.9] },
  { x: 2.35, y: 0.42, len: 0.56, h: 0.022, top: [[0.4, 0.8, 0.75]], ink: ["under", 0.24, 0.64, 0.68, 0.78] },
  { x: 1.95, y: 0.66, len: 0.44, h: 0.024, top: [[0.22, 0.66, 0.6]], ink: ["under", 0.3, 0.7] },
  { x: -1.3, y: 0.15, len: 0.6, h: 0.012, ink: ["top", 0.2, 0.55] },
];
const STARS = {
  count: 105,              // small stars (a wide screen sees most of them, a phone about a third)
  spread: 1.55,            // how far to each side they are scattered, in sky heights (no screen sees further than CLOUD.widest)
  dot: [0.7, 1.55],        // the smallest and the largest dot, as a radius in pixels
  opacity: 0.92,
  fullSky: 480,            // a sky lower than this many pixels shows fewer stars, small and large (down to 40%)
};
// the few large stars, drawn as pen marks: x, y (as for the clouds; the stars stand still) and the length of the long stroke from the middle, in pixels
const BIG_STARS = [[-0.38, 0.8, 9], [0.33, 0.47, 6], [-1.1, 0.5, 7.5], [1.22, 0.4, 7], [-0.75, 0.62, 5.5], [1.5, 0.66, 6]];
// the planet's answer to a click: a stroke of light runs once round its rim, growing as it goes, and fades
const ANSWER = { time: 1.3, fade: 0.5, still: 0.9, at: 1.16, width: 3.2, pieces: 48 };   // seconds once round; seconds it takes to fade after; with reduced motion, how long the whole ring is simply there; how far out from the planet's middle it runs (1 = the rim); how heavy the stroke is; how many pieces the whole ring is drawn in
const UNDER_WATER = 0.72;  // seen from under water (the fourth time) the planet's face has gone over this far to the water's colour (0 = not at all, 1 = it is gone)
const REST_INK = 0.3;      // while the planet rests and takes no click, its own lines are this faint (1 = as always)
const PLANET_AT = 5400;    // how far away the planet is drawn: behind the mountain and the far ranges from anywhere on the plain, before the clouds
const BEAD = { size: 0.075, pen: 1.5 };   // the bead on the near side of the planet's ring over the Ring of Hours, in planet radii and pixels
const FAR = 5800;          // how far away the clouds and stars are drawn: behind all the land from anywhere on the plain, just inside the lens's reach (6000)

export const makeSky = (kit) => {
  const { camera, stage, pen, tint, inkLine, lines, hash, circleSegs, reduceMotion } = kit;
  const sky = new THREE.Group();
  camera.add(sky);
  // in-place updates for lines that move every frame (keeps the segment count fixed)
  const setSegs = (l, arr) => pen.setSegs(l, arr);
  // the sky is a backdrop: its lines keep one weight, and hold their place exactly
  const SKY = { fixed: true, over: 0, wob: 0 };

  const TILT = -0.14; // the planet's axis and ring lean the same way, as in the drawing
  const planet = new THREE.Group();
  // the planet's face is painted by a tiny shader: as it turns, belts and a storm spot slide across
  const planetU = { uBase: { value: new THREE.Color() }, uBand: { value: new THREE.Color() }, uTurn: { value: 0 }, uTilt: { value: TILT }, uWater: { value: new THREE.Color() }, uSunk: { value: 0 } };
  tint({ color: planetU.uBase.value }, "peach");
  tint({ color: planetU.uBand.value }, "rose");
  tint({ color: planetU.uWater.value }, "sea-top");   // the water it is seen through in the fourth time (under(), below)
  const planetFace = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShaderMaterial({
    uniforms: planetU,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uBase, uBand, uWater; uniform float uTurn, uTilt, uSunk; varying vec2 vP;
      float edge(float d, float w){ return 1.0 - smoothstep(w - 0.006, w + 0.006, d); }
      void main(){
        float c = cos(-uTilt), s = sin(-uTilt);
        vec2 q = vec2(c * vP.x - s * vP.y, s * vP.x + c * vP.y);
        float z = sqrt(max(0.0, 1.0 - dot(q, q)));
        float lat = q.y, lon = atan(q.x, z) + uTurn;
        float k = 0.0;
        k = max(k, (1.0 - smoothstep(-0.006, 0.006, lat)) * 0.7);                                    // darker southern half
        k = max(k, edge(abs(lat - 0.36 - 0.035 * sin(lon * 3.0)), 0.035) * 0.55);                      // northern belt
        k = max(k, edge(abs(lat - 0.62 - 0.03 * sin(lon * 2.0 + 1.3)), 0.018) * 0.4);                 // thin high belt
        k = max(k, edge(abs(lat + 0.42 - 0.04 * sin(lon * 2.0 + 0.4)), 0.03) * 1.0);                   // southern belt
        float dl = mod(lon + 3.14159, 6.28318) - 3.14159;
        k = max(k, edge(length(vec2(dl / 0.32, (lat - 0.18) / 0.1)), 1.0) * 0.85);                    // storm spot
        gl_FragColor = vec4(mix(mix(uBase, uBand, k), uWater, uSunk), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  planet.add(planetFace);
  const rim = lines(circleSegs(1, 1), inkLine("ink", 1.9, SKY));
  planet.add(rim);
  // ring: a solid outer ellipse and an inner row of dashes that orbit; the far half tucks behind the planet
  const RING_N = 128, DASH_N = 26;
  const ringPoint = (a, rx, ry, tilt) => {
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(tilt), s = Math.sin(tilt);
    return [x * c - y * s, x * s + y * c + 0.06, -Math.sin(a) * 0.3];
  };
  const ring = lines([], inkLine("ink", 1.6, SKY), { sub: 0 });
  const dashes = lines([], inkLine("ink", 1.5, SKY), { sub: 0 });
  planet.add(ring, dashes);
  const ringArr = new Float32Array(RING_N * 6), dashArr = new Float32Array(DASH_N * 6);
  // the outer ellipse is drawn once and the whole line leans; only the dashes are re-set as they orbit
  for (let i = 0; i < RING_N; i++) {
    ringArr.set(ringPoint((i / RING_N) * Math.PI * 2, 1.95, 0.27, 0), i * 6);
    ringArr.set(ringPoint(((i + 1) / RING_N) * Math.PI * 2, 1.95, 0.27, 0), i * 6 + 3);
  }
  for (let i = 1; i < ringArr.length; i += 3) ringArr[i] -= 0.06;   // the line itself carries ringPoint's lift
  setSegs(ring, ringArr);
  ring.position.y = 0.06;
  // Over the Ring of Hours a little moon sits on the near half of the ring. It leans with the
  // ring but holds its place over the same stone of the sundial until the time changes.
  const bead = new THREE.Mesh(new THREE.CircleGeometry(BEAD.size, 16), kit.flat("paper"));
  const border = lines(circleSegs(BEAD.size, BEAD.size, 16), inkLine("ink", BEAD.pen, SKY));
  bead.add(border);
  bead.visible = false;
  ring.add(bead);
  let hour = null;
  const turnRing = (spin, tilt) => {
    ring.rotation.z = tilt;
    for (let i = 0; i < DASH_N; i++) {
      const a = (i / DASH_N) * Math.PI * 2 + spin;
      dashArr.set(ringPoint(a, 1.7, 0.235, tilt), i * 6);
      dashArr.set(ringPoint(a + 0.09, 1.7, 0.235, tilt), i * 6 + 3);
    }
    setSegs(dashes, dashArr);
  };
  turnRing(0, TILT);
  // the answer to a click (ANSWER): one stroke round the rim, drawn anew while it runs
  const answerArr = new Float32Array(ANSWER.pieces * 6);
  const answerLine = lines(Array.from(answerArr), inkLine("peach", ANSWER.width, SKY), { sub: 0 });
  answerLine.visible = false;
  planet.add(answerLine);
  // lay the stroke from the top of the rim round to `upTo` (0..1 of the way round), clockwise; the rest of its pieces lie folded at its end
  const layAnswer = (upTo) => {
    const onRim = (k) => { const a = Math.PI / 2 - k * Math.PI * 2; return [Math.cos(a) * ANSWER.at, Math.sin(a) * ANSWER.at, 0]; };
    for (let i = 0; i < ANSWER.pieces; i++) {
      answerArr.set(onRim(Math.min(i / ANSWER.pieces, upTo)), i * 6);
      answerArr.set(onRim(Math.min((i + 1) / ANSWER.pieces, upTo)), i * 6 + 3);
    }
    setSegs(answerLine, answerArr);
  };
  let answerAt = -1;   // seconds since the planet was clicked (-1: no answer is showing)
  const planetInk = [rim.material, ring.material, dashes.material, border.material];   // the planet's own outline, its ring and the ring's dashes
  let restNow = 0;     // how far the planet has gone to rest (0 awake .. 1 at rest)
  sky.add(planet);

  /* ---------- clouds and stars: the far backdrop ----------
     Both are laid out on one long strip of sky that every screen looks at through its own window:
     x is counted in sky heights from the middle (a wide screen sees about -1.4 .. 1.4, a phone -0.55 .. 0.55),
     y from the horizon (0) to the top of the screen (1). They stand far behind everything in the world,
     so the land, the planet and its ring cover them. */
  const far = new THREE.Group();
  sky.add(far);

  /* clouds: long flat bands with a flat underside and a low rounded lobe or two on top. A pale fill a step
     lighter than the sky behind it (it is see-through, so it works on every part of the gradient), and a fine
     pen line along a part of the underside or the top only, never all the way round. */
  const U = 12;                       // the clouds are built 12 units to a sky height, so the pen's swell falls every few centimetres of line
  const quarter = (u) => { u = Math.min(1, Math.max(0, u)); return Math.sqrt(1 - (1 - u) * (1 - u)); };
  // one layer of a cloud: from a to b it stands H high, rounded off over Ra at its left end and Rb at its right,
  // and (a lobe) a little higher in the middle than at its shoulders, as a hand draws it
  const rise = (x, [a, b, H, Ra, Rb, swell]) => {
    if (x < a - 1e-9 || x > b + 1e-9) return 0;
    const m = 2 * (x - a) / (b - a) - 1;
    return H * quarter((x - a) / Ra) * quarter((b - x) / Rb) * (1 - swell * m * m);
  };
  const fillPos = [], inkSegs = [];
  let cloudTop = 0;                   // how high the highest cloud reaches, in sky heights (for place())
  CLOUDS.forEach((c, ci) => {
    const L = c.len * U, h = (c.h || CLOUD.thick) * U;
    // no two clouds alike: one end runs out longer than the other, and the lobes lean the other way
    const lean = (hash(ci, 3, 7) * 2 - 1) * CLOUD.uneven, R = h * CLOUD.round, S = CLOUD.shoulder;
    const tops = [[0, L, h, R * (1 + lean), R * (1 - lean), 0], ...(c.top || []).map(([f0, f1, k]) => [f0 * L, f1 * L, k * h, k * h * S * (1 - lean), k * h * S * (1 + lean), CLOUD.crown])];
    const unders = c.under ? [[c.under[0] * L, c.under[1] * L, c.under[2] * h, c.under[2] * h * S, c.under[2] * h * S, 0]] : [];
    const top = (x) => tops.reduce((s, l) => s + rise(x, l), 0);
    const bot = (x) => -unders.reduce((s, l) => Math.max(s, rise(x, l)), 0);
    // where to measure it: closely where it rounds, a few times along a lobe's swell, hardly at all along the flats
    let xs = [];
    for (const [a, b, , Ra, Rb, swell] of [...tops, ...unders]) {
      xs.push(a, b);
      for (let i = 1; i <= 6; i++) { const d = 1 - Math.cos(i * Math.PI / 12); xs.push(a + Math.min(Ra, (b - a) / 2) * d, b - Math.min(Rb, (b - a) / 2) * d); }
      if (swell) for (let i = 1; i < 12; i++) xs.push(a + (b - a) * i / 12);
    }
    for (let i = 1; i < (c.ink || []).length; i++) xs.push(c.ink[i] * L);
    xs = xs.sort((p, q) => p - q).filter((x, i, arr) => i === 0 || x - arr[i - 1] > 1e-4);
    const x0 = (c.x - c.len / 2) * U, y0 = c.y * U;
    for (let i = 0; i + 1 < xs.length; i++) {
      const a = xs[i], b = xs[i + 1];
      fillPos.push(x0 + a, y0 + bot(a), 0, x0 + b, y0 + bot(b), 0, x0 + b, y0 + top(b), 0, x0 + a, y0 + bot(a), 0, x0 + b, y0 + top(b), 0, x0 + a, y0 + top(a), 0);
      cloudTop = Math.max(cloudTop, (y0 + top(a)) / U);
    }
    // the pen line: c.ink = [side, from, to, from, to, …] along the cloud's length
    if (c.ink) for (let r = 1; r + 1 < c.ink.length; r += 2) {
      const edge = c.ink[0] === "top" ? top : bot, run = xs.filter(x => x >= c.ink[r] * L - 1e-4 && x <= c.ink[r + 1] * L + 1e-4);
      for (let i = 0; i + 1 < run.length; i++) inkSegs.push(x0 + run[i], y0 + edge(run[i]), 0, x0 + run[i + 1], y0 + edge(run[i + 1]), 0);
    }
  });
  // the same strip three times, one after the other: as it drifts by, one of them is always where the last one left.
  // They are exact copies, each pen stroke with its swell, so nothing changes at the moment the strip comes round
  const thrice = (g) => {
    const out = new THREE.BufferGeometry(), n = g.attributes.position.count;
    for (const [name, at] of Object.entries(g.attributes)) {
      const arr = new Float32Array(at.array.length * 3);
      for (let k = 0; k < 3; k++) arr.set(at.array, k * at.array.length);
      if (name === "position") for (let i = 0; i < arr.length; i += 3) arr[i] += (Math.floor(i / 3 / n) - 1) * CLOUD.strip * U;
      out.setAttribute(name, new THREE.BufferAttribute(arr, at.itemSize));
    }
    if (g.index) { const ix = []; for (let k = 0; k < 3; k++) for (const v of g.index.array) ix.push(v + k * n); out.setIndex(ix); }
    g.dispose();
    return out;
  };
  const drift = new THREE.Group();
  far.add(drift);
  const cloudMat = new THREE.MeshBasicMaterial({ transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const cloudFill = new THREE.Mesh(new THREE.BufferGeometry(), cloudMat);
  cloudFill.geometry.setAttribute("position", new THREE.Float32BufferAttribute(fillPos, 3));
  const cloudInk = lines(inkSegs, inkLine("ink", CLOUD.line, { ...SKY, wob: 0.5 }));
  for (const m of [cloudFill, cloudInk]) { m.geometry = thrice(m.geometry); m.scale.setScalar(1 / U); m.frustumCulled = false; drift.add(m); }
  // drawn before the stars, and it does hide what lies behind it: a star never shines through a cloud
  cloudFill.renderOrder = -3;
  cloudInk.renderOrder = -2.8;
  const tones = CLOUD.tones.map(([at, colour, solid]) => ({ at, colour: new THREE.Color(colour), solid }));
  // as by day until night() says otherwise
  cloudMat.color.copy(tones[0].colour);
  cloudMat.opacity = tones[0].solid;
  cloudInk.material.opacity = CLOUD.lineOpacity[0];

  /* stars: small dots of uneven size, thinning out toward the horizon, and a few larger ones drawn as a pen would:
     two crossed strokes that taper to their tips. All of them in one go; none of them twinkles. */
  const starU = { uColor: { value: new THREE.Color() }, uOpacity: { value: 0 }, uDpr: pen.shared.uDpr, uSky: pen.shared.uSky };
  tint({ color: starU.uColor.value }, "light-dark(#fdfcfa, #f4eedf)");
  const shine = [];                   // how bright each star is, kept for place()
  const stars = (() => {
    const pos = [], look = [];
    for (let i = 0; i < STARS.count; i++) {
      const size = hash(i, 5, 3);
      pos.push((hash(i, 7, 1) * 2 - 1) * STARS.spread, 0.16 + Math.pow(hash(i, 3, 2), 0.75) * 0.9, 0);
      look.push(STARS.dot[0] + size * size * (STARS.dot[1] - STARS.dot[0]), 0.5 + 0.5 * hash(i, 9, 4), 0);
    }
    BIG_STARS.forEach(([x, y, r], i) => { pos.push(x, y, 0); look.push(r, 1, 1 + hash(i, 11, 5)); });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aLook", new THREE.Float32BufferAttribute(look, 3));
    for (let i = 1; i < look.length; i += 3) shine.push(look[i]);
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: starU, transparent: true, depthWrite: false,
      vertexShader: `
        attribute vec3 aLook;               // radius in CSS pixels, brightness, 0 = a dot / 1..2 = a pen mark (and its lean)
        uniform float uDpr, uSky;
        varying vec3 vLook; varying float vR;
        void main() {
          vR = aLook.x * uDpr * (aLook.z > 0.5 ? uSky : mix(1.0, uSky, 0.5));
          vLook = vec3(aLook.y * smoothstep(0.14, 0.5, position.y), aLook.z, 0.0);   // fainter toward the horizon
          gl_PointSize = 2.0 * vR + 2.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uOpacity, uDpr;
        varying vec3 vLook; varying float vR;
        // a stroke from the middle to its tip at len: w wide at the middle, running out to nothing
        float arm(vec2 q, float len, float w) { float h = w * max(0.0, 1.0 - q.y / len); return clamp(h + 0.5 - q.x, 0.0, clamp(2.0 * h, 0.0, 1.0)); }
        void main() {
          vec2 p = (gl_PointCoord - 0.5) * (2.0 * vR + 2.0);
          float a = clamp(vR - length(p) + 0.5, 0.0, 1.0);
          if (vLook.y > 0.5) {
            float t = (vLook.y - 1.5) * 0.5, c = cos(t), s = sin(t);
            vec2 q = abs(vec2(c * p.x - s * p.y, s * p.x + c * p.y));
            a = max(arm(q, vR, 0.85 * uDpr), arm(q.yx, vR * 0.62, 0.75 * uDpr));
          }
          a *= uOpacity * vLook.x;
          if (a < 0.004) discard;
          gl_FragColor = vec4(uColor, a);
          #include <colorspace_fragment>
        }`,
    }));
    pts.frustumCulled = false;
    pts.renderOrder = -2.9;
    // a little further away than the clouds, and that much larger, so both keep to the same strip
    pts.position.z = -0.02 * FAR;
    pts.scale.set(1.02, 1.02, 1);
    pts.visible = false;
    far.add(pts);
    return pts;
  })();

  let placed = 0.6;                   // where the horizon was at the last place()
  const ringCos = Math.cos(TILT), ringSin = Math.sin(TILT);
  let hush = 1, lineNow = CLOUD.lineOpacity[0];   // the pen lines' strength: how much words in the sky hold them back, and what day or night gives them
  const api = {
    // inside the mountain (world/room.js) there is no sky: the whole backdrop is put away, and brought back on the way out
    show: (yes) => { sky.visible = yes; },
    hour: (mark) => {
      if (mark === hour) return;
      hour = mark;
      bead.visible = mark !== null;
      if (bead.visible) {
        const [x, y, z] = ringPoint(mark - Math.PI / 2, 1.95, 0.27, 0);
        bead.position.set(x, y - ring.position.y, z + BEAD.size);
      }
    },
    // seen from under water (the fourth time, world/sea.js): no clouds and no stars, and the planet is a pale round in the water
    under: (yes) => { far.visible = !yes; planetU.uSunk.value = yes ? UNDER_WATER : 0; },
    far,   // the clouds and the stars (the map editor, whose camera looks down, puts them away)
    // put the backdrop in its place on screen; call when the lens or the shape of the screen has changed (horizon: 0..1 from the top)
    place: (horizon) => {
      placed = horizon;
      const aspect = camera.aspect, D = PLANET_AT, halfH = D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), halfW = halfH * aspect;
      const W = stage.clientWidth, H = stage.clientHeight;
      // the title and the menu are page text over the picture: the sky keeps out of their way
      const words = [...document.querySelectorAll(".top a")].map(a => a.getBoundingClientRect());
      const r = Math.min(halfH, halfW) * (aspect < 1 ? 0.3 : 0.26);
      planet.scale.setScalar(r);
      const lift = 2 * (horizon - 0.5) * halfH; // undo the lens shift for things placed by screen position
      // the planet has its place (px, py: from the middle of the screen, 1 = the edge), but gives way to the words:
      // on a low, wide screen (a phone held sideways) it would sit on the menu, and moves left until it is clear of it;
      // where there is no room to the left either (a small phone held sideways), or on a very narrow screen whose menu
      // wraps onto a second line, the planet moves down from under the words instead
      let px = aspect < 1 ? 0.3 : 0.42, py = aspect < 1 ? 0.62 : 0.66, down = aspect < 1;
      const rPx = r / halfW * W / 2, top = (1 - py) * H / 2 - rPx, cx = (1 + px) * W / 2;
      if (!down) {
        let left = px;
        for (const b of words) if (b.left > W / 2 && b.left - 14 < cx + rPx && b.bottom - 8 > top) left = Math.min(left, (b.left - 14 - rPx * 2) / (W / 2) - 1);
        if (left >= 0.12) px = left; else down = true;
      }
      if (down) for (const b of words) {
        if (b.right < cx - 1.95 * rPx - 8 || b.left > cx + 1.95 * rPx + 8) continue;   // beside the ring: nothing to do
        // a word over the planet itself needs its whole height, one over the ring only the ring's
        const room = b.right > cx - rPx - 8 && b.left < cx + rPx + 8 ? rPx : 0.5 * rPx;
        py = Math.min(py, 1 - (b.bottom + 8 + room) / (H / 2));
      }
      planet.position.set(px * halfW, py * halfH + lift, -D);
      api.planet = { x: (1 + px) * W / 2, y: (1 - py) * H / 2, r: rPx };   // where it is on the page, for words that must keep off it
      // the strip of clouds and stars: one unit is the height of the sky. A narrow screen sees it pushed together a little,
      // so a phone has more than one cloud in view; a low, wide one sees it stretched, so its small sky is not crowded
      const skyH = 2 * horizon * halfH * (FAR / D), squeeze = THREE.MathUtils.clamp(0.45 + 0.4 * aspect, CLOUD.narrow, 1);
      far.scale.set(Math.max(skyH * squeeze, halfW * (FAR / D) / CLOUD.widest), skyH, 1);
      far.position.set(0, 0, -FAR);
      // under a low sky (a phone held sideways) the clouds keep lower, clear of the title and the menu
      const header = words.reduce((m, b) => Math.max(m, b.bottom), 0) + CLOUD.clear;
      drift.scale.y = THREE.MathUtils.clamp((horizon * H - header) / (cloudTop * horizon * H), 0.4, 1);
      // stars keep their size on any screen, so a low sky gets fewer of them. A star on the same line as the title
      // or the menu, close beside a word, reads as a stray full stop, and one among the ring's dashes as a blot:
      // those few are put out
      const ux = far.scale.x / (halfW * (FAR / D)) * W / 2, uy = horizon * H, part = THREE.MathUtils.clamp(uy / STARS.fullSky, 0.4, 1);
      const at = stars.geometry.attributes.position, look = stars.geometry.attributes.aLook;
      for (let i = 0; i < at.count; i++) {
        const x = W / 2 + at.getX(i) * ux, y = uy * (1 - at.getY(i));
        // across the ring (u) and up from it (v), in planet sizes: the ring is 1.95 long and 0.27 high, and leans
        const dx = (x - (1 + px) * W / 2) / rPx, dy = ((1 - py) * H / 2 - y) / rPx, u = dx * ringCos + dy * ringSin, v = dy * ringCos - dx * ringSin - 0.06;
        const out = (i < STARS.count ? i >= STARS.count * part : i - STARS.count >= BIG_STARS.length * part) || u * u / 4.2 + v * v / 0.17 < 1 || words.some(b => x > b.left - 30 && x < b.right + 30 && y > b.top + 2 && y < b.bottom - 2);
        look.setY(i, out ? 0 : shine[i]);
      }
      look.needsUpdate = true;
    },
    // the sky keeps moving slowly: the planet turns, its ring spins and leans, the clouds drift
    // quiet: words hang in the sky just now, and the clouds' pen lines step back so none strikes through them
    // the planet answers a click: the stroke of light sets off round its rim
    answer: () => { answerAt = 0; },
    // dt: seconds since the last frame; resting: the planet takes no click just now, and shows it by going faint
    frame: (t, quiet = false, dt = 0, resting = false) => {
      restNow = reduceMotion ? +resting : THREE.MathUtils.clamp(restNow + (resting ? dt : -dt) / 0.4, 0, 1);
      for (const m of planetInk) m.opacity = 1 - (1 - REST_INK) * restNow;
      if (answerAt >= 0) {
        answerAt += dt;
        const long = reduceMotion ? ANSWER.still : ANSWER.time + ANSWER.fade;
        answerLine.visible = answerAt < long;
        if (!answerLine.visible) answerAt = -1;
        else {
          layAnswer(reduceMotion ? 1 : Math.min(1, answerAt / ANSWER.time));
          answerLine.material.opacity = reduceMotion ? 1 : 1 - THREE.MathUtils.clamp((answerAt - ANSWER.time) / ANSWER.fade, 0, 1);
        }
      }
      const to = quiet ? CLOUD.hush : 1;
      if (hush !== to) { hush = reduceMotion || Math.abs(to - hush) < 0.01 ? to : hush + (to - hush) * 0.08; cloudInk.material.opacity = lineNow * hush; }
      if (reduceMotion) return;
      planetU.uTurn.value = t * 0.09;
      turnRing(-t * 0.06, TILT + Math.sin(t * 0.12) * 0.025);
      drift.position.x = (t * CLOUD.drift) % CLOUD.strip;
    },
    // dusk and night (k: 0 day .. 1 night): the clouds catch the last warm light and go through rose and plum
    // to dark quiet bands (CLOUD.tones); the stars come out in the second half of the dusk
    night: (k) => {
      let i = 1;
      while (i < tones.length - 1 && k > tones[i].at) i++;
      const from = tones[i - 1], to = tones[i], u = THREE.MathUtils.clamp((k - from.at) / (to.at - from.at), 0, 1);
      cloudMat.color.lerpColors(from.colour, to.colour, u);
      cloudMat.opacity = THREE.MathUtils.lerp(from.solid, to.solid, u);
      lineNow = THREE.MathUtils.lerp(CLOUD.lineOpacity[0], CLOUD.lineOpacity[1], k);
      cloudInk.material.opacity = lineNow * hush;
      const s = THREE.MathUtils.clamp((k - 0.4) / 0.6, 0, 1);
      starU.uOpacity.value = s * s * (3 - 2 * s) * STARS.opacity;
      stars.visible = k > 0.4;
    },
  };
  // the words are measured in place(): once the page's own fonts have arrived they may be wider or narrower than before
  if (document.fonts) document.fonts.ready.then(() => api.place(placed));
  return api;
};
