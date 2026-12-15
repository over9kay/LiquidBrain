/* ------------------------------------------------------------------
   PEN — how the homepage is inked.

   Nothing here is a filter over the finished picture. Every line is a
   thing of its own, drawn once per frame together with the scene:

   - strokes: each line is a thin ribbon with a width of its own. It
     swells and thins along its way, tapers at its ends, now and then
     runs a little past a corner, and is heavier near and finer far.
   - shells: round figures (the wanderer, the rabbit) get their outline
     from a slightly larger ink shape behind them.
   - hatching: a sheet of pen marks is drawn once at load. Faces turned
     away from the light, and cast shadows, show it at pen size on the
     page, pinned to the thing they belong to so the marks travel with it.

   Written for this site; no third-party shader code.
------------------------------------------------------------------- */
import * as THREE from "three";

const LAMP_REACH = 1.5;   // a lamp's shadow is at most this many times as long as the thing that casts it is high
const LAMP_TONE = 0.5;    // how far the side of a figure that faces a lamp turns to the lamp's colour (0..1)
/* the carried lantern is the one light that throws true shadows: every point of a thing is carried along the straight line
   from the lantern through it until that line meets the ground. Its round of light on the ground is not quite a circle:
   ROUND holds its waves ([how deep, how many round the circle, where the first begins]). The lantern draws its light with
   round() and the pen ends the lantern's shadows at the very same edge, so the two always fit */
const LANTERN_SHADE = 0.8;   // how dark a shadow the lantern throws gets, measured against the sun's
const LANTERN_LIFT = 0.006;  // how far above the sun's shadows the lantern's lie (two flat things at one height would flicker)
const ROUND = [[0.035, 3, 1.1], [0.025, 5, 4]];
const round = (a) => 1 + ROUND.reduce((k, [deep, waves, from]) => k + deep * Math.sin(a * waves + from), 0);
const ROUND_RULE = `
  uniform vec4 uPenLantern;                // the lantern: where its light is (xyz) and how brightly it burns (w, 0..1)
  uniform float uPenPool;                  // how far its light reaches on the ground
  varying vec3 vPenLand;                   // where on the ground this spot of a shadow lies: (x, z) = xy / z
  // how much of this spot lies inside the lantern's round of light (0..1, with an edge one pixel wide)
  float penInPool() {
    vec2 g = vPenLand.xy / vPenLand.z - uPenLantern.xz;
    float r = length(g), a = atan(-g.y, g.x);
    float edge = uPenPool * (1.0${ROUND.map(([deep, waves, from]) => ` + ${deep.toFixed(3)} * sin(a * ${waves.toFixed(1)} + ${from.toFixed(2)})`).join("")});
    return clamp((edge - r) / max(fwidth(r), 1e-4) + 0.5, 0.0, 1.0);
  }`;
// strokes that sway in the wind (strokeMat's sway). lean: how far a blade is pushed over by a steady wind; wave: how far it
// swings to and fro on top of that; pace: how quickly (all three are multiplied by the stroke's own sway)
const SWAY = { lean: 0.5, wave: 0.3, pace: 2.4 };
// how far the wind carries a point sideways: nothing at the ground, more the higher up it is. It leans as far as the wind is
// strong, and a wave of gusts runs across the plain, so neighbours move one after the other and not all at once.
// One rule for lines and for flat shapes, so a leaf and its outline bend together
const SWAY_RULE = `
  uniform vec4 uPenWind;                   // the wind: which way it blows (x, z), how hard just now (0..1), the seconds it goes by
  uniform float uSway;
  float penBend(vec3 p) {
    return uSway * p.y * p.y * (uPenWind.z * ${SWAY.lean.toFixed(2)} + ${SWAY.wave.toFixed(2)} * (0.4 + uPenWind.z) * sin(uPenWind.w * ${SWAY.pace.toFixed(2)} - dot(p.xz, uPenWind.xy) * 0.35 + p.z * 0.21));
  }`;

const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* the sheet of pen marks: three layers in the three colour channels.
   red: sparse rows; green: rows in between as well; blue: strokes that cross them */
const makeHatch = (renderer) => {
  const S = 512, rnd = mulberry(11);
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, S, S);
  // one pen stroke: a thin shape that swells in the middle, tapers at both ends and bends slightly
  const stroke = (x, y, len, ang, w) => {
    const n = 16, up = [], down = [], bend = (rnd() - 0.5) * 0.05 * len, lift = 0.75 + rnd() * 0.5;
    for (let i = 0; i <= n; i++) {
      const t = i / n, px = t * len, py = bend * Math.sin(Math.PI * t) + (rnd() - 0.5) * 0.35;
      const hw = w * lift * (0.12 + 0.88 * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * t)), 0.5));
      up.push([px, py - hw]); down.push([px, py + hw]);
    }
    const co = Math.cos(ang), si = Math.sin(ang), pts = [...up, ...down.reverse()];
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {   // drawn nine times so the sheet repeats without a seam
      g.beginPath();
      pts.forEach(([px, py], i) => { const X = x + ox + px * co - py * si, Y = y + oy + px * si + py * co; i ? g.lineTo(X, Y) : g.moveTo(X, Y); });
      g.fill();
    }
  };
  // rows of strokes butted end to end with small gaps, like long hatch lines made in several pulls
  const rows = (spacing, offset, w, fill) => {
    for (let y = offset; y < S; y += spacing) {
      let x = -rnd() * 120;
      while (x < S) {
        const len = 46 + rnd() * 150;
        if (rnd() < fill) stroke(x, y + (rnd() - 0.5) * spacing * 0.22, len, (rnd() - 0.5) * 0.045, w);
        x += len + 5 + rnd() * 34;
      }
    }
  };
  g.globalCompositeOperation = "lighter";
  g.fillStyle = "#fff"; rows(32, 8, 1.55, 0.86);
  g.fillStyle = "#0ff"; rows(32, 24, 1.4, 0.9);
  g.fillStyle = "#00f";
  for (let x = 16; x < S; x += 32) {
    let y = -rnd() * 120;
    while (y < S) {
      const len = 46 + rnd() * 150;
      if (rnd() < 0.88) stroke(x + (rnd() - 0.5) * 7, y, len, Math.PI / 2 - 0.12 + (rnd() - 0.5) * 0.045, 1.4);
      y += len + 5 + rnd() * 34;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
};

const STROKE_VERT = `
  #include <clipping_planes_pars_vertex>
  #ifdef PEN_WHOLE
  attribute float aFront;                  // the front (largest z) of the thing this stroke belongs to
  uniform float uPenCut;
  #endif
  attribute vec3 aDir;                     // which way the stroke runs at this point
  attribute float aT, aSide, aSeed, aLen;  // aT: 0..1 along the stroke; aLen: its length (negative for a closed loop)
  uniform vec2 uRes;
  uniform float uWidth, uDpr, uOver, uWob, uRef, uSky, uFixed;
  uniform float uTaper;
  #ifdef PEN_SWAY
  ${SWAY_RULE}
  #endif
  varying float vD, vW, vPw, vAlong, vSeed;
  float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
  void main() {
    float len = abs(aLen), loop = step(aLen, 0.0);
    // now and then the pen runs a little past an end; most corners simply meet
    float past = step(0.9995, aT) * max(0.0, 2.2 * h1(aSeed + 3.0) - 1.0) - step(aT, 0.0005) * max(0.0, 2.2 * h1(aSeed) - 1.0);
    vec3 P = position + aDir * uOver * past * (1.0 - loop), D = aDir;
    #ifdef PEN_SWAY
    P.xz += uPenWind.xy * penBend(P);      // a blade bends with the wind
    #endif
    #ifdef PEN_WHOLE
    // a thing that comes too close to the lens sinks into the ground as one, and its lines go with it
    float gone = clamp((aFront - uPenCut) / PEN_SINK + 1.0, 0.0, 1.0);
    gone = gone * gone * (3.0 - 2.0 * gone);
    P.y *= 1.0 - gone; D.y *= 1.0 - gone;
    #endif
    vec4 mvPosition = modelViewMatrix * vec4(P, 1.0);
    #include <clipping_planes_vertex>
    vec4 c = projectionMatrix * mvPosition;
    vec4 dc = projectionMatrix * (modelViewMatrix * vec4(D, 0.0));
    // the stroke's direction on the page (holds even where the line runs on behind the viewer)
    vec2 dir = (dc.xy * c.w - c.xy * dc.w) * uRes;
    dir = normalize(dir + vec2(1e-7, 0.0));
    vec2 n = vec2(-dir.y, dir.x);
    float near = mix(clamp(uRef / max(c.w, 0.01), 0.42, 1.5), uSky, uFixed);    // heavier near, finer far
    float open = 0.74 + 0.52 * n1(aSeed * 13.0 + aT * len * 0.6);               // the line swells and thins along its way
    float ring = 1.0 + 0.2 * sin(6.2832 * (aT * max(1.0, floor(len * 0.12)) + h1(aSeed)));
    float ends = smoothstep(0.0, 0.08, aT) * smoothstep(0.0, 0.08, 1.0 - aT);
    float w = 0.5 * uWidth * near * uDpr * mix(open * (0.65 + 0.35 * ends) * (1.0 - uTaper * aT), ring, loop);   // a brush stroke (uTaper) starts full and runs out fine
    float wob = (n1(aSeed * 29.0 + aT * len * 0.4) - 0.5) * 2.0 * uWob * uDpr * near * sin(3.14159 * aT) * (1.0 - loop);
    c.xy += n * (aSide * (w + 1.0) + wob) / (uRes * 0.5) * c.w;
    gl_Position = c;
    #ifdef PEN_WHOLE
    if (gone > 0.999) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    #endif
    // the distance from the middle of the line is measured on the page: carried times w and divided again per pixel,
    // it runs evenly across the page even along a line that leads away into the distance
    vD = aSide * (w + 1.0) * c.w; vW = w * c.w; vPw = c.w; vAlong = aT * len; vSeed = aSeed;
  }`;
const STROKE_FRAG = `
  #include <clipping_planes_pars_fragment>
  uniform vec3 uInk; uniform float uBreak, uOpacity;
  uniform vec3 uPenMurk;                   // under water: from how far off a line grows faint, where it is faintest, and how much of it is gone there
  varying float vD, vW, vPw, vAlong, vSeed;
  float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
  void main() {
    #include <clipping_planes_fragment>
    float d = abs(vD) / vPw, w = vW / vPw;
    // how much of this pixel the line covers: a soft edge half a pixel wide, and a line finer than a pixel
    // is drawn lighter instead of breaking into dots
    float a = clamp(w + 0.5 - d, 0.0, clamp(2.0 * w, 0.0, 1.0));
    a *= 1.0 - uBreak * smoothstep(0.70, 0.78, n1(vSeed * 5.0 + vAlong * 0.9));   // the pen lifts now and then
    a *= uOpacity;
    a *= 1.0 - uPenMurk.z * smoothstep(uPenMurk.x, uPenMurk.y, vPw);   // (vPw is how far off this point of the line lies)
    if (a < 0.004) discard;
    gl_FragColor = vec4(uInk, a);
    #include <colorspace_fragment>
  }`;

/* what the hatching adds to a flat-colour material */
const HATCH_VERT_PARS = `
  varying vec3 vPenWP, vPenWN, vPenAnchor;
  #ifdef PEN_ORIGIN
  attribute vec3 penOrigin;                // many things in one mesh: where each one sits
  #endif
  #ifdef PEN_OWN
  attribute vec3 penDay, penNight, penInfo; // its colour by day and by night; penInfo: its front (largest z), its number, 1 if the colour flips quickly at dusk
  attribute float penGlow;                 // how strongly it gives off light of its own (0 = not at all)
  uniform float uPenCut, uPenNight, uPenQuick;
  varying vec3 vPenOwn;
  varying float vPenId, vPenGlow;
  #endif
  #ifdef PEN_CAST
  attribute vec4 penCast;                  // a cast shadow: how far this point lies from the foot of its thing (xyz), and the thing's front (w)
  uniform float uPenCut;
  #endif
  #ifdef PEN_FLAT
  uniform vec3 uPenSun, uPenHome;          // how far the sun carries a point per unit of its height (x, z) and how high a shadow lies (y); where the figure stands
  #ifdef PEN_LAMP
  uniform vec4 uPenLampAt;                 // a lamp near the figure: where it is (xyz) and how strongly it reaches the figure (w)
  #endif
  #endif
  #if defined(PEN_SHADOW) || defined(PEN_LANTERN)
  uniform vec4 uPenLantern;                // the lantern: where its light is (xyz) and how brightly it burns (w)
  varying vec3 vPenLand;                   // where on the ground this point of a shadow lies: (x, z) = xy / z
  #endif`;
// a thing that comes too close to the lens sinks into the ground over PEN_SINK units of the way, and its shadow draws in under it
const HATCH_VERT_BEGIN = `
  #if defined(PEN_OWN) || defined(PEN_CAST)
  #ifdef PEN_OWN
  float penGone = clamp((penInfo.x - uPenCut) / PEN_SINK + 1.0, 0.0, 1.0);
  #else
  float penGone = clamp((penCast.w - uPenCut) / PEN_SINK + 1.0, 0.0, 1.0);
  #endif
  penGone = penGone * penGone * (3.0 - 2.0 * penGone);
  #ifdef PEN_OWN
  transformed.y *= 1.0 - penGone;
  #else
  transformed -= penCast.xyz * min(1.0, penGone / 0.9);   // the shadow is home a moment before the thing is down
  #endif
  #endif`;
const HATCH_VERT = `
  #ifdef PEN_FLAT
  {
    // the shadow of a figure: its own shape, laid on the ground the way the sun throws it
    vec4 penF = modelMatrix * vec4(transformed, 1.0);
    #ifdef PEN_LANTERN
    // thrown by the lantern: each point goes along the line from the lantern through it, down to the ground. The further
    // under the lantern a point is (penUnder), the nearer it lands; a point level with the lantern lands endlessly far away
    // and one above it throws no shadow at all. Kept as a division still to be done (the fourth number), so the page is cut
    // off rightly where a shape reaches up past the lantern
    float penUnder = uPenLantern.y - penF.y, penDrop = uPenLantern.y - uPenSun.y - PEN_LANTERN_LIFT;
    penF = vec4(uPenLantern.x * penUnder + (penF.x - uPenLantern.x) * penDrop, (uPenSun.y + PEN_LANTERN_LIFT) * penUnder, uPenLantern.z * penUnder + (penF.z - uPenLantern.z) * penDrop, penUnder);
    vPenLand = penF.xzw;
    #else
    #ifdef PEN_LAMP
    // thrown by a lamp, not by the sun: away from the lamp, and longer the nearer a point is to the lamp's own height
    float penUp = max(penF.y, 0.0);
    vec2 penAway = penF.xz - uPenLampAt.xz;
    float penFar = length(penAway);
    penF.xz += penAway / max(penFar, 0.001) * min(penFar * penUp / max(uPenLampAt.y - penUp, 0.05), penUp * PEN_LAMP_REACH);
    #else
    penF.xz += max(penF.y, 0.0) * uPenSun.xz;
    #endif
    penF.y = uPenSun.y;
    #ifdef PEN_SHADOW
    vPenLand = vec3(penF.xz, 1.0);
    #endif
    #endif
    mvPosition = viewMatrix * penF;
    gl_Position = projectionMatrix * mvPosition;
  }
  #endif
  vPenWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vPenWN = mat3(modelMatrix) * normal;
  #if (defined(PEN_SHADOW) || defined(PEN_LANTERN)) && !defined(PEN_FLAT)
  vPenLand = vec3(vPenWP.xz, 1.0);         // a shadow that already lies on the ground
  #endif
  {
    // where the thing itself sits on the page: the marks are pinned there
    vec3 penO = vec3(0.0);
    #ifdef PEN_ORIGIN
    penO = penOrigin;
    #endif
    vec4 o = modelMatrix * vec4(penO, 1.0);
    #ifdef PEN_FLAT
    o = vec4(uPenHome, 1.0);               // every part of the figure shares one place, so the marks run through its whole shadow
    #endif
    vec4 a = viewMatrix * o;
    a.z = min(a.z, -4.0);
    a = projectionMatrix * a;
    vPenAnchor = vec3(a.xy / a.w, fract(dot(o.xz, vec2(0.1373, 0.2911))));
  }
  #ifdef PEN_OWN
  vPenOwn = mix(penDay, penNight, mix(uPenNight, uPenQuick, penInfo.z));
  vPenId = penInfo.y;
  vPenGlow = penGlow;
  #endif
  // all the way down: gone as one, never a slice of it. A shadow goes first, or a low stone would end as a dark patch
  #ifdef PEN_OWN
  if (penGone > 0.999) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  #endif
  #ifdef PEN_CAST
  if (penGone > 0.9) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  #endif`;
const HATCH_FRAG_PARS = `
  uniform sampler2D tPenHatch;
  uniform vec3 uPenInk, uPenL;
  #if defined(PEN_SHADOW) || defined(PEN_LANTERN)
  uniform vec4 uPenDeck, uPenGap;
  bool onBoard(vec2 p, vec4 bounds) {
    return all(greaterThanEqual(p, bounds.xy)) && all(lessThanEqual(p, bounds.zw));
  }
  #endif
  uniform vec2 uPenRes;
  uniform float uPenDpr, uPenNight, uPenTone, uPenAngle, uPenFade, uPenScale, uPenShade;
  varying vec3 vPenWP, vPenWN, vPenAnchor;
  #ifdef PEN_OWN
  uniform vec3 uPenLitColor;
  uniform float uPenLit, uPenLitK, uPenGlow;
  varying vec3 vPenOwn;
  varying float vPenId, vPenGlow;
  #endif
  #ifdef PEN_LAMP
  uniform vec4 uPenLampAt;
  uniform vec3 uPenLampColor;
  #endif
  #if defined(PEN_SHADOW) || defined(PEN_LANTERN)
  ${ROUND_RULE}
  #endif
  float penHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float penNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(penHash(i), penHash(i + vec3(1,0,0)), f.x), mix(penHash(i + vec3(0,1,0)), penHash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(penHash(i + vec3(0,0,1)), penHash(i + vec3(1,0,1)), f.x), mix(penHash(i + vec3(0,1,1)), penHash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  vec3 penMarks(vec2 p) { return smoothstep(0.30, 0.62, texture2D(tPenHatch, p).rgb); }
  vec3 penMarksSoft(vec2 p) { return smoothstep(0.14, 0.50, texture2D(tPenHatch, p, -0.5).rgb); }`;
const HATCH_FRAG = `
  {
    #ifdef PEN_OWN
    // its own colour. It turns toward light as far as it glows by itself, and the one thing that is lit up turns further
    diffuseColor.rgb = mix(vPenOwn, uPenLitColor, max(uPenLitK * (1.0 - step(0.5, abs(vPenId - uPenLit))), vPenGlow * uPenGlow));
    #endif
    vec3 penN = normalize(vPenWN) * (gl_FrontFacing ? 1.0 : -1.0);
    float penLit = dot(penN, uPenL);
    float penShade = 1.0 - smoothstep(-0.03, 0.03, penLit);               // lit or not: two flat tones, never a gradient
    #ifdef PEN_ROUND
    // on a round figure the line between the two tones is one pixel wide however gently the surface turns (the wanderer's
    // spread cloak is all but flat: measured the other way, the line would be a broad blur there)
    diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.80, 0.87, 0.94), vec3(0.72, 0.74, 0.86), uPenNight), clamp(0.5 - penLit / max(fwidth(penLit), 1e-5), 0.0, 1.0));
    #endif
    #ifdef PEN_MARKS
    // how dark this spot should be drawn: shade sides, darker toward the ground, with a ragged edge
    float penD = uPenTone;
    if (penD < 0.0) {
      float low = 1.0 - smoothstep(0.0, max(uPenFade, 0.001), vPenWP.y);
      penD = min(penShade * (0.40 + 0.34 * low) + (penNoise(vPenWP * 1.3) - 0.5) * 0.16 * penShade, 0.74);   // light alone never crosses the hatching
    }
    float penE = max(fwidth(penD), 1e-4);                           // the edge of a hatched patch is always one pixel wide
    // the marks keep pen size on the page, measured from where the thing sits
    vec2 penP = (gl_FragCoord.xy - (vPenAnchor.xy * 0.5 + 0.5) * uPenRes) / uPenDpr;
    float penC = cos(uPenAngle), penS = sin(uPenAngle);
    vec2 penUv = vec2(penC * penP.x - penS * penP.y, penS * penP.x + penC * penP.y) * uPenScale + vPenAnchor.z * vec2(3.7, 6.1);
    vec2 penDx = dFdx(penUv), penDy = dFdy(penUv);
    vec3 penH;
    // on ordinary (1x) screens a mark is about a pixel wide: take four samples so its edge stays smooth
    if (uPenDpr < 1.5) penH = 0.25 * (penMarksSoft(penUv + 0.125 * penDx + 0.375 * penDy) + penMarksSoft(penUv - 0.375 * penDx + 0.125 * penDy)
      + penMarksSoft(penUv + 0.375 * penDx - 0.125 * penDy) + penMarksSoft(penUv - 0.125 * penDx - 0.375 * penDy));
    else penH = penMarks(penUv);
    vec3 penOn = clamp((penD - vec3(0.30, 0.54, 0.78)) / penE + 0.5, 0.0, 1.0);   // a mark is either drawn or not
    float penInk = max(max(penOn.r * penH.r, penOn.g * penH.g), penOn.b * penH.b);
    diffuseColor.rgb = mix(diffuseColor.rgb, uPenInk, penInk * 0.92);
    #endif
    #if defined(PEN_SHADOW) || defined(PEN_LANTERN)
    // A shadow follows its caster only as far as the planking.
    if (uPenDeck.z > uPenDeck.x) {
      vec2 deckPoint = vPenLand.xy / vPenLand.z;
      if (!onBoard(deckPoint, uPenDeck) || onBoard(deckPoint, uPenGap)) discard;
    }
    #endif
    #ifdef PEN_SHADOW
    diffuseColor.a *= uPenShade;           // cast shadows pale together when the sun is low
    // the lantern is far brighter than the moon: inside its round of light the sun's and the moon's shadows are gone,
    // and only the ones the lantern throws itself are left
    if (uPenLantern.w > 0.0) diffuseColor.a *= 1.0 - uPenLantern.w * penInPool();
    if (diffuseColor.a < 0.004) discard;
    #endif
    #ifdef PEN_LANTERN
    // a shadow the lantern throws: only where its light falls, and as dark as it burns
    diffuseColor.a *= uPenLantern.w * PEN_LANTERN_SHADE * penInPool();
    if (diffuseColor.a < 0.004) discard;
    #endif
    #ifdef PEN_LAMP
    #ifdef PEN_FLAT
    diffuseColor.a *= uPenLampAt.w;        // a lamp's shadow is as dark as the lamp is near and bright
    #else
    // the side of a figure that faces a lamp takes the lamp's light: one flat paler tone with a clean edge
    diffuseColor.rgb = mix(diffuseColor.rgb, uPenLampColor, PEN_LAMP_TONE * uPenLampAt.w * step(0.2, dot(penN, normalize(uPenLampAt.xyz - vPenWP))));
    #endif
    #endif
  }`;

export const createPen = (renderer) => {
  const ink = new THREE.Color("#2b2521");        // outlines of round figures; the scene keeps it in step with day and night
  const hatchInk = new THREE.Color("#2b2521");   // the hatching's ink: stays dark at night
  const shared = {
    uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: 1 }, uRef: { value: 34 }, uSky: { value: 1 },
    uPenRes: { value: new THREE.Vector2(1, 1) }, uPenDpr: { value: 1 }, uPenNight: { value: 0 },
    uPenInk: { value: hatchInk }, uPenL: { value: new THREE.Vector3(-0.62, 0.62, 0.48).normalize() },
    tPenHatch: { value: makeHatch(renderer) },
    uPenCut: { value: 1e9 }, uPenQuick: { value: 0 },
    uPenLit: { value: -1 }, uPenLitK: { value: 0 }, uPenLitColor: { value: new THREE.Color("#fff3cf") },
    uPenDeck: { value: new THREE.Vector4() }, uPenGap: { value: new THREE.Vector4() },
    uPenSun: { value: new THREE.Vector3(0.6, 0.02, 0.3) }, uPenShade: { value: 1 }, uPenGlow: { value: 0 },
    uPenWind: { value: new THREE.Vector4(1, 0, 0, 0) },
    uPenLantern: { value: new THREE.Vector4(0, 3, 0, 0) }, uPenPool: { value: 5 },
    uPenMurk: { value: new THREE.Vector3(1e6, 1e6 + 1, 0) },
  };

  /* ---------- strokes ---------- */
  /* width: in CSS pixels, at the distance where things are drawn full weight (uRef);
     over: how far the pen may run past an end; wob: how much the line wavers; breaks: how often the pen lifts;
     fixed: the same weight at any distance (for the sky; shared.uSky scales those lines with the size of the sky's drawing);
     whole: the strokes carry the front of the thing they belong to (strokes(…, { fronts })) and sink away with it when it comes too close (setCut);
     sway: the strokes stand on the ground and bend with the wind (setWind), their tips by about this much per unit of height squared (0 = they stand still);
     taper: a brush stroke: it starts at full weight and runs out to this much finer at its far end (0 = an even line, 0.85 = to a fine point),
            for stems, blades and twigs, which are thick at the root and thin at the tip. Give the stroke's points from the root outward */
  const strokeMat = ({ width = 1.9, over = 0.07, wob = 1.1, breaks = 0, opacity = 1, fixed = false, whole = false, sway = 0, taper = 0 } = {}) => {
    const u = {
      uRes: shared.uRes, uDpr: shared.uDpr, uRef: shared.uRef, uSky: shared.uSky, uPenCut: shared.uPenCut,
      uInk: { value: new THREE.Color("#2b2521") }, uWidth: { value: width }, uOver: { value: over }, uWob: { value: wob },
      uBreak: { value: breaks }, uOpacity: { value: opacity }, uFixed: { value: fixed ? 1 : 0 },
      uPenWind: shared.uPenWind, uSway: { value: sway }, uTaper: { value: taper }, uPenMurk: shared.uPenMurk,
    };
    const m = new THREE.ShaderMaterial({
      uniforms: u, vertexShader: STROKE_VERT, fragmentShader: STROKE_FRAG,
      defines: { ...(whole ? { PEN_WHOLE: "", PEN_SINK: "2.5" } : {}), ...(sway ? { PEN_SWAY: "" } : {}) },
      transparent: true, side: THREE.DoubleSide, clipping: true,
    });
    // behave like the other materials of the scene: a colour to tint and an opacity to fade
    m.color = u.uInk.value;
    Object.defineProperty(m, "opacity", { get: () => u.uOpacity.value, set: (v) => { u.uOpacity.value = v; } });
    return m;
  };

  let seedBase = 1;
  const same = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-4 * (1 + Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2]));
  /* segs: flat list of pairs of points [ax, ay, az, bx, by, bz, …]. Pairs that follow on from each other
     without a sharp corner become one stroke; a sharp corner starts a new one.
     byPlace: a stroke's own hand (swell, waver) comes from where it starts, not from its place in the list. */
  const build = (segs, seed, sub, byPlace, fronts) => {
    const runs = [];
    let cur = null;
    for (let i = 0; i + 5 < segs.length; i += 6) {
      const a = [segs[i], segs[i + 1], segs[i + 2]], b = [segs[i + 3], segs[i + 4], segs[i + 5]];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (!(L > 1e-6)) continue;
      const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L];
      const ld = cur && cur.dirs[cur.dirs.length - 1];
      if (cur && same(cur.pts[cur.pts.length - 1], a) && ld[0] * d[0] + ld[1] * d[1] + ld[2] * d[2] > 0.64) { cur.pts.push(b); cur.dirs.push(d); cur.lens.push(L); }
      else { cur = { pts: [a, b], dirs: [d], lens: [L], front: fronts ? fronts[i / 6] : 0 }; runs.push(cur); }
    }
    const pos = [], dir = [], T = [], side = [], sd = [], len = [], fr = [], index = [];
    let v = 0;
    runs.forEach((r, ri) => {
      const m = r.dirs.length, total = r.lens.reduce((x, y) => x + y, 0), f = r.dirs[0], l = r.dirs[m - 1];
      const loop = m > 2 && same(r.pts[0], r.pts[m]) && f[0] * l[0] + f[1] * l[1] + f[2] * l[2] > 0.64;
      const mid = (p, q) => { const x = p[0] + q[0], y = p[1] + q[1], z = p[2] + q[2], n = Math.hypot(x, y, z) || 1; return [x / n, y / n, z / n]; };
      const p0 = r.pts[0], s = seed + (byPlace ? (Math.abs(p0[0] * 12.9898 + p0[1] * 37.719 + p0[2] * 78.233) % 289) * 0.618 : ri * 0.618), first = v;
      let along = 0;
      const put = (p, d) => { for (const k of [-1, 1]) { pos.push(p[0], p[1], p[2]); dir.push(d[0], d[1], d[2]); T.push(along / total); side.push(k); sd.push(s); len.push(loop ? -total : total); if (fronts) fr.push(r.front); } v += 2; };
      put(r.pts[0], loop ? mid(l, f) : f);
      for (let j = 0; j < m; j++) {
        const a = r.pts[j], b = r.pts[j + 1], n = sub ? Math.max(1, Math.min(48, Math.ceil(r.lens[j] * sub))) : 1;
        for (let k = 1; k <= n; k++) {
          const t = k / n;
          along += r.lens[j] / n;
          put([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], k < n ? r.dirs[j] : j < m - 1 ? mid(r.dirs[j], r.dirs[j + 1]) : loop ? mid(l, f) : l);
        }
      }
      for (let o = first; o + 3 < v; o += 2) index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    });
    return { pos, dir, T, side, sd, len, fr, index };
  };
  const fill = (g, d) => {
    g.setAttribute("position", new THREE.Float32BufferAttribute(d.pos, 3));
    g.setAttribute("aDir", new THREE.Float32BufferAttribute(d.dir, 3));
    g.setAttribute("aT", new THREE.Float32BufferAttribute(d.T, 1));
    g.setAttribute("aSide", new THREE.Float32BufferAttribute(d.side, 1));
    g.setAttribute("aSeed", new THREE.Float32BufferAttribute(d.sd, 1));
    g.setAttribute("aLen", new THREE.Float32BufferAttribute(d.len, 1));
    if (d.fr.length) g.setAttribute("aFront", new THREE.Float32BufferAttribute(d.fr, 1));
    g.setIndex(d.index);
  };
  /* sub: how finely a straight piece is divided (per unit of length), so it can waver; 0 for lines that are re-set every frame.
     byPlace: for a set of strokes that is rebuilt as you walk, so each stroke looks the same whenever it comes back;
     fronts: one number per pair of points, for a material made with { whole: true } */
  const strokes = (segs, mat, { sub = 1.2, byPlace = false, fronts = null } = {}) => {
    const g = new THREE.BufferGeometry(), seed = (seedBase += 7.31);
    fill(g, build(segs, seed, sub, byPlace, fronts));
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;       // a ribbon is wider on screen than its points say
    m.renderOrder = -0.5;          // after the ground and the shadows, before glows and other see-through things
    m.userData.pen = { seed, sub, byPlace };
    return m;
  };
  // new points for the same strokes (lines that move, or are rebuilt as you walk); fronts as for strokes()
  const setSegs = (m, segs, fronts = null) => {
    const o = m.userData.pen, d = build(segs, o.seed, o.sub, o.byPlace, fronts), g = m.geometry, p = g.attributes.position, ix = g.index.array;
    // the same number of points can still be other strokes: keep the buffers only when the strokes are cut the same way
    let keep = p.count * 3 === d.pos.length && ix.length === d.index.length;
    for (let i = 0; keep && i < ix.length; i++) keep = ix[i] === d.index[i];
    if (!keep) { g.dispose(); m.geometry = new THREE.BufferGeometry(); fill(m.geometry, d); return; }
    p.array.set(d.pos); p.needsUpdate = true;
    g.attributes.aDir.array.set(d.dir); g.attributes.aDir.needsUpdate = true;
    g.attributes.aT.array.set(d.T); g.attributes.aT.needsUpdate = true;
    g.attributes.aLen.array.set(d.len); g.attributes.aLen.needsUpdate = true;
    if (o.byPlace) { g.attributes.aSeed.array.set(d.sd); g.attributes.aSeed.needsUpdate = true; }
    if (fronts && g.attributes.aFront) { g.attributes.aFront.array.set(d.fr); g.attributes.aFront.needsUpdate = true; }
  };

  /* ---------- shells: the outline of a round figure ---------- */
  const shellMat = new THREE.ShaderMaterial({
    uniforms: { uRes: shared.uRes, uDpr: shared.uDpr, uRef: shared.uRef, uInk: { value: ink }, uWidth: { value: 1.45 } },
    side: THREE.BackSide,
    vertexShader: `
      uniform vec2 uRes; uniform float uWidth, uDpr, uRef;
      void main() {
        vec4 c = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec3 nv = normalMatrix * normal;
        vec2 n = normalize(nv.xy + vec2(1e-5));
        float near = clamp(uRef / max(c.w, 0.01), 0.42, 1.5);
        float w = uWidth * near * uDpr * (0.85 + 0.3 * sin(position.y * 9.0 + position.x * 7.0));
        c.xy += n * w / (uRes * 0.5) * c.w;
        gl_Position = c;
      }`,
    fragmentShader: `
      uniform vec3 uInk;
      void main() {
        gl_FragColor = vec4(uInk, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const shell = (mesh, geometry = mesh.geometry) => {
    const s = new THREE.Mesh(geometry, shellMat);
    s.frustumCulled = mesh.frustumCulled;   // off screen with its figure
    mesh.add(s);
    return s;
  };

  /* ---------- hatching and two-tone shading on a flat-colour material ----------
     marks: carry pen marks; tone: a fixed darkness 0..1, or -1 = only where the light doesn't reach;
     angle: the lean of the strokes on the page; fade: the height over which the marks thin out;
     scale: bigger = finer marks; round: shade the unlit side a tone darker (for round figures);
     own: the mesh holds many things. Each vertex says where its thing sits (attribute penOrigin), so every one keeps its own marks,
          and brings its colours and its thing's front and number (penDay, penNight, penInfo): one material then draws things
          of many colours, lets a thing sink away whole when it comes too close (setCut) and can light one up (light);
     cast: for the shadows of such things (attributes penOrigin, penCast): each draws in under its thing as that sinks;
     shadow: a cast shadow. It pales with the sun (setSun), and where two shadows overlap the ground is darkened once, not twice
             (once: false leaves that out, for a shadow that is faded in and out by itself);
     flat: the mesh is a figure's own shape, drawn as its shadow: laid on the ground the way the sun throws it.
           home: where the figure stands (a Vector3 that is kept up to date), so all its parts share one set of marks;
     lamp: { at, color }: a lamp near the figure, kept up to date by the scene. at is a Vector4: where the lamp is, and in w how
           strongly it reaches the figure (0..1). On a round figure the side facing the lamp takes its colour; with flat, the
           shadow is the one the lamp throws, away from it, instead of the sun's;
     lantern: a shadow the carried lantern throws (setLantern): it shows only inside the lantern's round of light and is as
           dark as the lantern burns. With flat, the mesh is a figure's own shape and the pen lays it on the ground along the
           lantern's rays; without, the shape already lies on the ground where it belongs (kit.js lays those);
     origin: the mesh holds many things, each vertex says where its thing sits (attribute penOrigin), and nothing more */
  const hatch = (mat, { marks = true, tone = -1, angle = -0.95, fade = 4.5, scale = 1.5, round = false, own = false, cast = false, shadow = false, once = true, flat = false, home = null, lamp = null, lantern = false, origin = false } = {}) => {
    mat.defines = { ...(mat.defines || {}) };
    if (marks) mat.defines.PEN_MARKS = ""; else delete mat.defines.PEN_MARKS;
    if (round) mat.defines.PEN_ROUND = ""; else delete mat.defines.PEN_ROUND;
    if (own || cast || origin) mat.defines.PEN_ORIGIN = ""; else delete mat.defines.PEN_ORIGIN;
    if (own) mat.defines.PEN_OWN = ""; else delete mat.defines.PEN_OWN;
    if (cast && !own) mat.defines.PEN_CAST = ""; else delete mat.defines.PEN_CAST;
    if (own || cast) mat.defines.PEN_SINK = "2.5"; else delete mat.defines.PEN_SINK;
    if (shadow) mat.defines.PEN_SHADOW = ""; else delete mat.defines.PEN_SHADOW;
    if (flat) mat.defines.PEN_FLAT = ""; else delete mat.defines.PEN_FLAT;
    if (lamp) Object.assign(mat.defines, { PEN_LAMP: "", PEN_LAMP_REACH: LAMP_REACH.toFixed(2), PEN_LAMP_TONE: LAMP_TONE.toFixed(2) }); else delete mat.defines.PEN_LAMP;
    if (lantern) Object.assign(mat.defines, { PEN_LANTERN: "", PEN_LANTERN_SHADE: LANTERN_SHADE.toFixed(2), PEN_LANTERN_LIFT: LANTERN_LIFT.toFixed(4) }); else delete mat.defines.PEN_LANTERN;
    if ((shadow || lantern || (flat && lamp)) && once) { mat.stencilWrite = true; mat.stencilRef = 1; mat.stencilFunc = THREE.NotEqualStencilFunc; mat.stencilZPass = THREE.ReplaceStencilOp; }
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, {
        tPenHatch: shared.tPenHatch, uPenInk: shared.uPenInk, uPenL: shared.uPenL, uPenRes: shared.uPenRes, uPenDpr: shared.uPenDpr, uPenNight: shared.uPenNight,
        uPenCut: shared.uPenCut, uPenQuick: shared.uPenQuick, uPenLit: shared.uPenLit, uPenLitK: shared.uPenLitK, uPenLitColor: shared.uPenLitColor,
        uPenDeck: shared.uPenDeck, uPenGap: shared.uPenGap,
        uPenSun: shared.uPenSun, uPenShade: shared.uPenShade, uPenHome: { value: home || new THREE.Vector3() },
        uPenGlow: shared.uPenGlow, uPenLantern: shared.uPenLantern, uPenPool: shared.uPenPool, uPenLampAt: { value: lamp ? lamp.at : new THREE.Vector4() }, uPenLampColor: { value: lamp ? lamp.color : new THREE.Color() },
        uPenTone: { value: tone }, uPenAngle: { value: angle }, uPenFade: { value: fade }, uPenScale: { value: 2.1 * scale / 512 },
      });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>" + HATCH_VERT_PARS).replace("#include <begin_vertex>", "#include <begin_vertex>" + HATCH_VERT_BEGIN).replace("#include <project_vertex>", "#include <project_vertex>" + HATCH_VERT);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>" + HATCH_FRAG_PARS).replace("#include <color_fragment>", "#include <color_fragment>" + HATCH_FRAG);
    };
    mat.customProgramCacheKey = () => "pen";
    mat.needsUpdate = true;
    return mat;
  };
  const setSize = (w, h, dpr) => {
    shared.uRes.value.set(w * dpr, h * dpr);
    shared.uPenRes.value.set(w * dpr, h * dpr);
    shared.uDpr.value = shared.uPenDpr.value = dpr;
  };
  // k: how far into the night (0..1); quick: the same for colours that flip from dark to light in the middle of the dusk
  const setNight = (k, quick = k) => { shared.uPenNight.value = k; shared.uPenQuick.value = quick; };
  // things whose front lies beyond z (toward the lens) have sunk away; they start to sink a little before it
  const setCut = (z) => { shared.uPenCut.value = z; };
  // where the sun stands: x, z: how far it carries a shadow per unit of height; shade: how dark cast shadows are (0..1)
  const setDeck = (box, edge, height, hole, origin) => {
    const deck = shared.uPenDeck.value, gap = shared.uPenGap.value;
    if (box) deck.set(box.minX - edge, box.minZ - edge, box.maxX + edge, box.maxZ + edge);
    else deck.setScalar(0);
    if (hole) {
      const x = origin.x + hole.x, z = origin.z + hole.z;
      gap.set(x - hole.w / 2, z - hole.d / 2, x + hole.w / 2, z + hole.d / 2);
    } else gap.set(1, 1, -1, -1);
    shared.uPenSun.value.y = height;
  };
  const setSun = (x, z, shade = 1) => { shared.uPenSun.value.x = x; shared.uPenSun.value.z = z; shared.uPenShade.value = shade; };
  /* a flat-colour material whose shape bends with the wind exactly as strokes made with the same sway do (a leaf and its outline).
     The shape's points must be given where they stand in the world, as the strokes' are */
  const sway = (mat, amount) => {
    const before = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, renderer) => {
      if (before) before(sh, renderer);
      Object.assign(sh.uniforms, { uPenWind: shared.uPenWind, uSway: { value: amount } });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>" + SWAY_RULE).replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.xz += uPenWind.xy * penBend(transformed);");
    };
    mat.customProgramCacheKey = () => "pen-sway";
    mat.needsUpdate = true;
    return mat;
  };
  // the carried lantern: where its light is, how brightly it burns (0..1; 0 = it throws no shadows) and how far its light reaches on the ground
  const setLantern = (at, power, reach) => { shared.uPenLantern.value.set(at.x, at.y, at.z, power); shared.uPenPool.value = reach; };
  // the wind: x, z: which way it blows; force: how hard just now (0..1); time: the seconds it goes by (it stands still when they do)
  const setWind = (x, z, force, time) => { shared.uPenWind.value.set(x, z, force, time); };
  // under water far lines grow faint: from near on, faintest at far, where this much of a line is gone (0 = the air is clear)
  const setMurk = (near, far, gone) => { shared.uPenMurk.value.set(near, far, gone); };
  // how strongly things that give off light of their own glow just now (0..1; each thing's own share is its penGlow)
  const setGlow = (k) => { shared.uPenGlow.value = k; };
  // light up thing number id by k (0..1); -1 for none
  const light = (id, k) => { shared.uPenLit.value = id; shared.uPenLitK.value = k; };

  return { ink, hatchInk, shared, strokeMat, strokes, setSegs, shell, hatch, sway, setSize, setNight, setCut, setSun, setDeck, setGlow, setWind, setLantern, setMurk, round, light, LANTERN_LIFT };
};
