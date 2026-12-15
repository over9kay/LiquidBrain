/* ------------------------------------------------------------------
   AIR — what the wind carries across the plain.

   Four things, all of them drawn as flat marks, never as a blur:
   - dust: short pen dashes and grains that drift low over the ground,
     more of them and longer ones when a gust comes;
   - the wind's own lines: now and then, in a gust, a long thin stroke
     with a curl at its head sweeps through the picture;
   - fog: long low banks with a flat underside and a scalloped top,
     like the clouds but lying on the plain, further off;
   - motes of light: small warm specks that rise around whatever
     glows (the stones, the torch), at night.

   None of it is stored anywhere. Dust, fog and motes are each ONE
   shape drawn many times over; where each copy is, is worked out on
   the graphics card from a fixed scatter and from how far the wind
   has blown (kit.wind). Dust and fog fill a box of air that goes with
   the lens: what leaves it on one side comes back in on the other,
   so the plain is never without them and never fills up.

   With reduced motion the air stands still: the marks hang where
   they are and the wind's lines are left out.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const DUST = {
  count: 230,            // how many marks there are in the box at most (in calm air only some of them show)
  box: [90, 3.2, 70],    // the box of air they fill: its width, its height and its depth
  ahead: 12,             // the middle of the box lies this far beyond the spot the lens looks at
  length: 1.3,           // how long a dash is in the hardest gust (in calm air it is about a third of this)
  width: 1.8,            // how thick, in pixels at full weight
  grains: 0.3,           // this share of the marks are grains: dots, not dashes
  strength: 0.62,        // how firmly they are drawn (0..1)
  calm: 0.5,             // the share of the marks that shows in calm air; a gust brings out the rest
  rise: 0.22,            // how far a mark rises and sinks on its way
};
const LINES = {
  count: 4,              // how many of the wind's own lines there can be at once
  from: 0.5,             // they only come when the wind blows at least this hard (0..1)
  length: [5, 10],       // how long one is, from the shortest to the longest
  curl: 0.55,            // how big the curl at its head is
  height: [0.9, 4.2],    // how high above the ground they pass
  depth: [-26, 4],       // how far beyond (minus) or before (plus) the spot the lens looks at
  span: 34,              // how far to either side of that spot one starts and ends its way
  time: [3.2, 5.5],      // how long one takes to pass, in seconds
  width: 1.3,            // how thick, in pixels at full weight
  strength: 0.6,         // how firmly they are drawn at their clearest (0..1)
};
const FOG = {
  count: 12,             // how many banks there are in the box
  box: [900, 330],       // the box they lie in: its width and its depth
  from: 38,              // the nearest bank lies this far beyond the lens; nearer ones thin out to nothing
  length: [70, 190],     // how long a bank is
  height: [3, 7.5],      // how high its tallest lobe stands
  lift: [0.15, 0.9],     // how far its flat underside hangs over the ground
  lobes: [3, 7],         // how many scallops its top has
  drift: 0.3,            // how fast it drifts, measured against the dust (1 = as fast)
  day: 0.4, night: 0.45, // how thick it is by day and by night (0 = none, 1 = it hides what is behind it)
  line: 0.3,             // how firmly its top is drawn in ink (0 = no line)
};
const FOG_COLOR = "lav-lt";   // the pale cool tone of the far ranges and the small rocks
const MOTES = {
  each: 8,               // how many specks rise around one light
  below: 3.4, above: 3.6,   // they come up from this far under the light and go out this far over it
  ring: 0.17,            // how far from the light they rise, as a share of how far the light reaches
  pace: 0.11,            // how many times a second a speck makes its way up (the slowest; the quickest are twice as fast)
  size: [2.2, 4.4],      // how big a speck is, in pixels at full weight
  lean: 2.6,             // how far the hardest gust carries one sideways on its way up
  day: 0, night: 0.9,    // how clear they are by day and by night (0 = none)
};
const MOTE_COLOR = "light-dark(#fff8e0, #ffe6a8)";   // the stones' own light (POOL_COLOR in stones.js)
const NEAR = [5, 10];     // a mark this close to the lens thins out to nothing, or it would be a blot across the picture
const LAMP_CHECK = 1;     // every so many seconds the motes look whether a light has moved (it can, in the map editor)

/* how each copy of a mark finds its place, shared by all three shapes: home is its fixed spot in the box, it is carried on
   by the wind, and what leaves the box comes back in on the other side. edge is 1 inside the box and 0 at its walls. */
const WRAP = `
  uniform vec4 uPenWind;                   // the wind: which way (x, z), how hard (0..1), the seconds it goes by
  uniform vec3 uAt, uBox;                  // the middle of the box of air, and its size
  uniform float uGone;                     // how far the wind has blown so far
  vec3 carried(vec3 home, float quick, out float edge) {
    vec3 p = home;
    p.xz += uPenWind.xy * uGone * quick;
    p.xz = mod(p.xz - uAt.xz + 0.5 * uBox.xz, uBox.xz) - 0.5 * uBox.xz;
    vec2 rel = abs(p.xz) / (0.5 * uBox.xz);
    edge = (1.0 - smoothstep(0.8, 1.0, rel.x)) * (1.0 - smoothstep(0.8, 1.0, rel.y));
    p.xz += uAt.xz;
    return p;
  }`;

export const makeAir = (kit) => {
  const { scene, pen, tint, inkLine, lines, hash, wind, reduceMotion, lamps } = kit;
  const S = pen.shared;
  // a number that is the same every time, for copy i of shape n
  const scatter = (n, count) => { const a = new Float32Array(count * 4); for (let i = 0; i < count * 4; i++) a[i] = hash(i, n, 17); return a; };
  const air = { uPenWind: S.uPenWind, uGone: { value: 0 }, uRes: S.uRes, uDpr: S.uDpr, uRef: S.uRef };
  const many = (geometry, count, seeds) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = geometry.index;
    g.setAttribute("position", geometry.attributes.position);
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
    g.instanceCount = count;
    return g;
  };
  const shape = (geometry, count, n, material, order) => {
    const m = new THREE.Mesh(many(geometry, count, scatter(n, count)), material);
    m.frustumCulled = false;   // its copies are all over the box, not where the one shape is
    m.renderOrder = order;     // after the land and its lines
    scene.add(m);
    return m;
  };
  // one flat square, two units wide: x runs along a mark (0..1 after halving), y across it
  const square = new THREE.PlaneGeometry(2, 2);

  /* ---------- dust ---------- */
  const dustMat = new THREE.ShaderMaterial({
    uniforms: { ...air, uAt: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...DUST.box) }, uInk: { value: new THREE.Color() }, uOpacity: { value: DUST.strength },
      uLen: { value: DUST.length }, uWidth: { value: DUST.width }, uCalm: { value: DUST.calm }, uGrains: { value: DUST.grains }, uRise: { value: DUST.rise }, uNear: { value: new THREE.Vector2(...NEAR) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 aSeed;
      uniform vec2 uRes, uNear;
      uniform float uDpr, uRef, uLen, uWidth, uCalm, uGrains, uRise;
      varying float vD, vW, vPw, vT, vA;
      ${WRAP}
      void main() {
        float edge, t = 0.5 * position.x + 0.5, force = uPenWind.z;
        vec3 home = vec3(aSeed.x - 0.5, aSeed.y * aSeed.y, aSeed.z - 0.5) * uBox;   // most of the dust keeps low
        vec3 p = carried(home, 0.55 + 0.9 * aSeed.w, edge);
        // on its way a mark rises and sinks, and it lies along its way
        float turn = uGone * (0.5 + aSeed.w) * 0.6 + aSeed.x * 40.0;
        p.y += 0.06 + uRise * (1.0 + sin(turn));
        vec3 way = normalize(vec3(uPenWind.x, uRise * 0.9 * cos(turn), uPenWind.y));
        float grain = step(aSeed.w, uGrains);
        float len = mix(uLen * (0.45 + 0.75 * fract(aSeed.w * 7.31)) * (0.3 + 0.7 * force), 0.035, grain);
        vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.0), b = projectionMatrix * viewMatrix * vec4(p + way * len, 1.0);
        vec4 c = mix(a, b, t);
        vec2 dir = normalize((b.xy * a.w - a.xy * b.w) * uRes + vec2(1e-7, 0.0));
        float near = clamp(uRef / max(c.w, 0.01), 0.42, 1.5);
        float w = 0.5 * uWidth * near * uDpr * mix(1.0, 1.25, grain);
        c.xy += vec2(-dir.y, dir.x) * position.y * (w + 1.0) / (uRes * 0.5) * c.w;
        gl_Position = c;
        // a mark comes and goes (the pen makes it, the air takes it), and only some of them show while the air is calm
        float life = fract(uPenWind.w * 0.09 * (0.6 + aSeed.z) + aSeed.w * 7.0);
        float shown = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.6, 0.8, life));
        float out_ = smoothstep(-0.08, 0.08, uCalm + (1.0 - uCalm) * force - fract(aSeed.x * 13.7 + aSeed.z * 5.1));
        vA = edge * shown * out_ * smoothstep(uNear.x, uNear.y, c.w);
        vD = position.y * (w + 1.0) * c.w; vW = w * c.w; vPw = c.w; vT = t;
      }`,
    fragmentShader: `
      uniform vec3 uInk; uniform float uOpacity;
      varying float vD, vW, vPw, vT, vA;
      void main() {
        // a dash is thickest in its middle and runs out to a point at both ends
        float w = vW / vPw * pow(max(sin(3.14159 * vT), 0.0), 0.6), d = abs(vD) / vPw;
        float a = clamp(w + 0.5 - d, 0.0, clamp(2.0 * w, 0.0, 1.0)) * vA * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uInk, a);
        #include <colorspace_fragment>
      }`,
  });
  dustMat.color = dustMat.uniforms.uInk.value;
  tint(dustMat, "ink");
  shape(square, DUST.count, 1, dustMat, -0.2);

  /* ---------- fog ---------- */
  // one bank: a strip of upright slices; its top is shaped per copy on the graphics card
  const SLICES = 72;
  const strip = new THREE.PlaneGeometry(1, 1, SLICES, 1);
  strip.translate(0.5, 0.5, 0);   // x: 0..1 along the bank, y: 0 its underside, 1 its top
  const fogMat = new THREE.ShaderMaterial({
    uniforms: { ...air, uAt: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(FOG.box[0], 1, FOG.box[1]) }, uColor: { value: new THREE.Color() }, uInk: { value: new THREE.Color() },
      uOpacity: { value: FOG.day }, uLine: { value: FOG.line }, uDrift: { value: FOG.drift },
      uLen: { value: new THREE.Vector2(...FOG.length) }, uHigh: { value: new THREE.Vector2(...FOG.height) }, uLift: { value: new THREE.Vector2(...FOG.lift) }, uLobes: { value: new THREE.Vector2(...FOG.lobes) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 aSeed;
      uniform vec2 uLen, uHigh, uLift, uLobes;
      uniform float uDrift;
      varying float vV, vA, vTop;
      ${WRAP}
      void main() {
        float edge, u = position.x;
        vec3 p = carried(vec3((aSeed.x - 0.5) * uBox.x, 0.0, (aSeed.y - 0.5) * uBox.z), uDrift * (0.6 + 0.8 * fract(aSeed.w * 3.1)), edge);
        float L = mix(uLen.x, uLen.y, aSeed.z), H = mix(uHigh.x, uHigh.y, fract(aSeed.w * 7.3));
        // a flat underside; on top a row of low round lobes that run out to nothing at both ends
        float ends = sqrt(clamp(1.0 - pow(abs(2.0 * u - 1.0), 5.0), 0.0, 1.0));
        float lobes = floor(mix(uLobes.x, uLobes.y + 0.99, fract(aSeed.w * 5.7)));
        float top = H * ends * (0.52 + 0.48 * abs(sin(3.14159 * (u * lobes + aSeed.w * 9.0))) * (0.6 + 0.4 * sin(u * 5.0 + aSeed.z * 20.0)));
        p += vec3((u - 0.5) * L, mix(uLift.x, uLift.y, fract(aSeed.w * 11.9)) + position.y * top, 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        vV = position.y; vA = edge; vTop = top;
      }`,
    fragmentShader: `
      uniform vec3 uColor, uInk; uniform float uOpacity, uLine;
      varying float vV, vA, vTop;
      void main() {
        // its top edge is a thin ink line, about a pixel wide, that the pen lifts off here and there
        float px = (1.0 - vV) / max(fwidth(vV), 1e-5);
        float ink = (1.0 - smoothstep(0.7, 1.7, px)) * uLine * step(0.4, vTop);
        float a = max(uOpacity, ink) * vA;
        if (a < 0.004) discard;
        gl_FragColor = vec4(mix(uColor, uInk, ink), a);
        #include <colorspace_fragment>
      }`,
  });
  fogMat.color = fogMat.uniforms.uColor.value;
  tint(fogMat, FOG_COLOR);
  tint({ color: fogMat.uniforms.uInk.value }, "ink");
  shape(strip, FOG.count, 2, fogMat, -0.3);

  /* ---------- motes of light ---------- */
  const moteMat = new THREE.ShaderMaterial({
    uniforms: { ...air, uColor: { value: new THREE.Color() }, uOpacity: { value: 0 }, uSize: { value: new THREE.Vector2(...MOTES.size) },
      uRange: { value: new THREE.Vector2(MOTES.below, MOTES.above) }, uPace: { value: MOTES.pace }, uLean: { value: MOTES.lean }, uNear: { value: new THREE.Vector2(...NEAR) } },
    transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec4 aSeed, aLamp;             // aLamp: where the light is (xyz) and how far from it the specks rise (w)
      uniform vec4 uPenWind;
      uniform vec2 uRes, uSize, uRange, uNear;
      uniform float uDpr, uRef, uPace, uLean;
      varying vec2 vP; varying float vA, vS;
      void main() {
        // each speck comes up beside the light, is carried a little way by the wind as it climbs, and goes out
        float life = fract(uPenWind.w * uPace * (1.0 + aSeed.z) + aSeed.w), turn = aSeed.x * 6.2832 + uPenWind.w * 0.15 * (aSeed.y - 0.5);
        vec3 p = aLamp.xyz + vec3(cos(turn), 0.0, sin(turn)) * aLamp.w * (0.35 + 0.65 * aSeed.y);
        p.y = max(0.15, aLamp.y - uRange.x) + life * (uRange.x + uRange.y);
        p.xz += uPenWind.xy * uPenWind.z * uLean * life * life + vec2(sin(life * 9.0 + aSeed.x * 30.0), cos(life * 7.0 + aSeed.y * 30.0)) * 0.12;
        vec4 c = projectionMatrix * viewMatrix * vec4(p, 1.0);
        float s = mix(uSize.x, uSize.y, aSeed.z) * clamp(uRef / max(c.w, 0.01), 0.42, 1.5) * uDpr * (1.0 - 0.5 * life);
        c.xy += position.xy * (s + 1.0) / (uRes * 0.5) * c.w;
        gl_Position = c;
        vP = position.xy * (s + 1.0); vS = s;
        vA = smoothstep(0.0, 0.1, life) * (1.0 - smoothstep(0.65, 1.0, life)) * smoothstep(uNear.x, uNear.y, c.w);
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying vec2 vP; varying float vA, vS;
      void main() {
        // a small flat diamond with a clean edge
        float a = clamp(vS + 0.5 - (abs(vP.x) + abs(vP.y)), 0.0, 1.0) * vA * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
  });
  moteMat.color = moteMat.uniforms.uColor.value;
  tint(moteMat, MOTE_COLOR);
  // the lights can be many or few, and in the map editor they can move: the specks are dealt out to them anew when they do
  const motes = new THREE.Mesh(new THREE.InstancedBufferGeometry(), moteMat);
  motes.geometry.index = square.index;
  motes.geometry.setAttribute("position", square.attributes.position);
  motes.frustumCulled = false;
  motes.renderOrder = -0.1;
  motes.visible = false;
  scene.add(motes);
  let dealt = "", checkIn = 0;
  const deal = () => {
    const list = lamps ? lamps() : [], sign = list.map(l => `${l.at.x.toFixed(1)},${l.at.z.toFixed(1)}`).join(" ");
    if (sign === dealt) return;
    dealt = sign;
    const count = list.length * MOTES.each, at = new Float32Array(count * 4);
    list.forEach((l, i) => { for (let m = 0; m < MOTES.each; m++) at.set([l.at.x, l.at.y, l.at.z, l.reach * MOTES.ring], (i * MOTES.each + m) * 4); });
    motes.geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(scatter(3, count), 4));
    motes.geometry.setAttribute("aLamp", new THREE.InstancedBufferAttribute(at, 4));
    motes.geometry.instanceCount = count;
  };
  deal();

  /* ---------- the wind's own lines ----------
     Each is one stroke: a long shallow wave that ends in a curl. It is drawn flat, facing you, and slides through the picture
     with the wind while it comes up and fades again. When it is gone it waits for the next gust and takes a new way. */
  const windLine = (n) => {
    const L = THREE.MathUtils.lerp(...LINES.length, hash(n, 1, 5)), C = LINES.curl * (0.7 + 0.6 * hash(n, 2, 5)), up = hash(n, 3, 5) < 0.5 ? 1 : -1, pts = [], segs = [];
    const STEPS = 40, CURL = 22;
    for (let i = 0; i <= STEPS; i++) { const u = i / STEPS; pts.push([u * L, Math.sin(u * Math.PI * 1.6 + n) * 0.28 * (1 - u * 0.5), 0]); }
    // the curl: the line turns up and round, a little more than once, drawing in as it goes
    const [hx, hy] = pts[STEPS], slope = Math.atan2(pts[STEPS][1] - pts[STEPS - 1][1], pts[STEPS][0] - pts[STEPS - 1][0]);
    for (let i = 1; i <= CURL; i++) {
      const u = i / CURL, a = slope - up * Math.PI / 2 + up * u * Math.PI * 2.5, r = C * (1 - 0.72 * u);
      pts.push([hx + Math.cos(slope + up * Math.PI / 2) * C + Math.cos(a) * r, hy + Math.sin(slope + up * Math.PI / 2) * C + Math.sin(a) * r, 0]);
    }
    for (let i = 0; i + 1 < pts.length; i++) segs.push(...pts[i], ...pts[i + 1]);
    const mesh = lines(segs, inkLine("ink", LINES.width, { over: 0, wob: 0.3, opacity: 0 }), { sub: 0 });
    mesh.material.depthWrite = false;
    mesh.visible = false;
    mesh.renderOrder = -0.15;
    scene.add(mesh);
    return { mesh, length: L, since: -1, lasts: 1, turn: 0 };
  };
  const windLines = reduceMotion ? [] : Array.from({ length: LINES.count }, (_, n) => windLine(n));
  let nextLine = 0;
  let calm = false;   // under water (the fourth time) no wind blows: no line sets out
  const moveLines = (dt, t, look, backwards) => {
    for (const [n, l] of windLines.entries()) {
      if (l.since < 0) {
        // waiting: it sets out when a gust is blowing, one line at a time
        if (calm || wind.force < LINES.from || t < nextLine) continue;
        nextLine = t + 0.5 + hash(n, l.turn, 9) * 1.2;
        const r = (c) => hash(n, l.turn, c);
        l.since = 0; l.lasts = THREE.MathUtils.lerp(...LINES.time, r(1)); l.turn++;
        l.z = look.z + THREE.MathUtils.lerp(...LINES.depth, r(2));
        l.y = THREE.MathUtils.lerp(...LINES.height, r(3));
        l.x = look.x - LINES.span * (0.3 + 0.7 * r(4)) - l.length;
        l.mesh.visible = true;
      }
      l.since += dt / l.lasts;
      if (l.since >= 1) { l.since = -1; l.mesh.visible = false; continue; }
      // Underneath, each stroke retraces its way. Its lifetime and the wait for the next gust still count forward.
      const way = (backwards ? 1 - l.since : l.since) * (LINES.span * 1.3);
      l.mesh.position.set(l.x + wind.x * way, l.y, l.z + wind.z * way);
      l.mesh.material.opacity = LINES.strength * Math.sin(Math.PI * l.since) ** 1.5;
    }
  };

  const night = (k) => {
    fogMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(FOG.day, FOG.night, k);
    moteMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(MOTES.day, MOTES.night, k);
    motes.visible = moteMat.uniforms.uOpacity.value > 0.004 && motes.geometry.instanceCount > 0;
  };
  night(S.uPenNight.value);   // built in the middle of a night (the map editor does that): as the night is just now

  return {
    // every frame (dt: seconds since the last one, t: seconds since the page opened; look: the spot on the ground the lens looks at)
    frame: (dt, t, look, backwards = false) => {
      air.uGone.value = wind.gone;
      dustMat.uniforms.uAt.value.set(look.x, 0, look.z - DUST.ahead);
      fogMat.uniforms.uAt.value.set(look.x, 0, kit.camera.position.z - FOG.from - FOG.box[1] / 2);
      if ((checkIn -= dt) <= 0) { checkIn = LAMP_CHECK; deal(); }
      moveLines(dt, t, look, backwards);
    },
    // k: 0 day .. 1 night. The fog thickens and the motes come out
    night,
    // no wind (under water): the lines that are on their way are taken out of the picture, and none follows
    calm: (yes) => { calm = yes; if (yes) for (const l of windLines) { l.since = -1; l.mesh.visible = false; } },
    dispose: () => { for (const m of [dustMat, fogMat, moteMat]) m.dispose(); },
  };
};
