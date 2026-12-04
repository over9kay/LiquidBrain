/* ------------------------------------------------------------------
   UNRAVEL — how the wanderer ends in Ajal's embrace.

   The figure loses its colour and is, for a moment, only its drawing.
   Then the drawing comes apart: every line of it is cut into short
   pieces, and one after the other, those nearest him first, the pieces
   are pulled out long and drawn into Ajal. Some crumble
   instead: they are left behind as dust, which the wind takes.

   All pieces together are ONE shape drawn many times over; where each
   is, is worked out on the graphics card from when the unravelling
   began (as the dust in world/air.js is).

   With reduced motion nothing flies: the pieces fade where they are,
   one after the other.
------------------------------------------------------------------- */
import { THREE, scene, pen, tint, kit, reduceMotion } from "./kit.js";

/* tweak freely */
const UNRAVEL = {
  piece: 0.085,          // each drawn line is cut into pieces about this long
  width: 1.7,            // how thick a piece is drawn, in pixels at full weight
  wait: [0.5, 2.7],      // the first piece leaves this many seconds after the embrace began, the last one this many
  jitter: 0.3,           // each piece leaves up to this much later than its turn, so they do not go in a neat row
  flight: 0.95,          // how long a piece takes to reach him, in seconds
  stretch: 2.6,          // on its way a piece is pulled out to this many times its length (added to its own)
  swirl: 0.4,            // how far a piece swings off the straight way
  spread: 0.7,           // the pieces go into him spread over this much of his height
  dust: 0.28,            // this share of the pieces crumble to dust instead
  dustLife: 3.4,         // how long a grain of dust drifts before it is gone, in seconds
  dustSpeed: 1.5,        // how fast the hardest gust carries it, in units a second
  dustRise: 0.35,        // how far it rises and sinks on its way
};

/* wanderer: the figure (characters.js). Returns start(to): begin, at the pose the figure has just now, toward the spot `to`
   on him; frame(since): draw it `since` seconds after it began; lasts: after this many seconds nothing is left */
export const makeUnravel = (wanderer) => {
  const S = pen.shared, U = UNRAVEL;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uRes: S.uRes, uDpr: S.uDpr, uRef: S.uRef, uPenWind: S.uPenWind, uInk: { value: new THREE.Color() }, uSince: { value: 0 }, uStill: { value: reduceMotion ? 1 : 0 },
      uTo: { value: new THREE.Vector3() }, uWidth: { value: U.width }, uFlight: { value: U.flight }, uStretch: { value: U.stretch }, uSwirl: { value: U.swirl }, uSpread: { value: U.spread },
      uDust: { value: new THREE.Vector3(U.dustLife, U.dustSpeed, U.dustRise) } },
    transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 aA, aB;                   // the two ends of the piece, where the drawing had it
      attribute vec4 aSeed;                    // when it leaves, whether it is dust (1) or drawn in (0), and two numbers of its own
      uniform vec2 uRes;
      uniform vec4 uPenWind;                   // the wind: which way (x, z), how hard (0..1), the seconds it goes by
      uniform vec3 uTo, uDust;
      uniform float uDpr, uRef, uSince, uStill, uWidth, uFlight, uStretch, uSwirl, uSpread;
      varying float vD, vW, vPw, vA;
      void main() {
        float t = 0.5 * position.x + 0.5, since = uSince - aSeed.x, own = aSeed.w * 2.0 - 1.0;
        vec3 mid = 0.5 * (aA + aB), arm = 0.5 * (aB - aA);
        float alpha = 1.0, weight = 1.0;
        if (aSeed.y > 0.5) {
          // dust: the piece breaks down to a grain, and the wind carries it off as it fades
          float gone = max(since, 0.0), k = clamp(gone / uDust.x, 0.0, 1.0);
          arm *= mix(1.0, 0.3, smoothstep(0.0, 0.4, gone));
          vec3 off = vec3(uPenWind.x, 0.0, uPenWind.y) * uDust.y * (0.35 + 0.65 * uPenWind.z) * (0.5 + aSeed.z) * gone;
          off.y += uDust.z * (sin(gone * 1.7 + aSeed.w * 6.2832) - sin(aSeed.w * 6.2832)) + 0.22 * gone * own;
          mid += off * (1.0 - uStill);
          alpha = 1.0 - smoothstep(0.45, 1.0, k);
        } else {
          // drawn in: slowly at first, then fast, swinging a little off the straight way, pulled out long, thinner and thinner
          float k = clamp(since / uFlight, 0.0, 1.0), e = k * k * k;
          vec3 way = uTo + vec3(0.0, (aSeed.z - 0.5) * uSpread, 0.0) - mid, side = normalize(vec3(-way.y, way.x, 0.0) + vec3(1e-5, 0.0, 0.0));
          float len = length(arm) + 1e-5;
          vec3 turned = normalize(mix(arm / len, normalize(way), smoothstep(0.0, 0.45, k)) + vec3(1e-5, 0.0, 0.0)) * len * (1.0 + uStretch * sin(3.14159 * k));
          vec3 flown = mid + way * e + side * uSwirl * own * sin(3.14159 * k);
          mid = mix(flown, mid, uStill);
          arm = mix(turned, arm, uStill);
          weight = mix(1.0 - 0.7 * e, 1.0, uStill);
          alpha = mix(1.0 - smoothstep(0.82, 1.0, k), 1.0 - k, uStill);
        }
        vec4 a = projectionMatrix * viewMatrix * vec4(mid - arm, 1.0), b = projectionMatrix * viewMatrix * vec4(mid + arm, 1.0);
        vec4 c = mix(a, b, t);
        vec2 dir = normalize((b.xy * a.w - a.xy * b.w) * uRes + vec2(1e-7, 0.0));
        float w = 0.5 * uWidth * clamp(uRef / max(c.w, 0.01), 0.42, 1.5) * uDpr * weight;
        // a piece is a little longer than its line, so neighbours meet and the drawing looks whole before it comes apart
        c.xy += (dir * position.x * w + vec2(-dir.y, dir.x) * position.y * (w + 1.0)) / (uRes * 0.5) * c.w;
        gl_Position = c;
        vA = alpha; vD = position.y * (w + 1.0) * c.w; vW = w * c.w; vPw = c.w;
      }`,
    fragmentShader: `
      uniform vec3 uInk;
      varying float vD, vW, vPw, vA;
      void main() {
        float w = vW / vPw, d = abs(vD) / vPw;
        float a = clamp(w + 0.5 - d, 0.0, 1.0) * vA;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uInk, a);
        #include <colorspace_fragment>
      }`,
  });
  mat.color = mat.uniforms.uInk.value;
  tint(mat, "ink");
  const square = new THREE.PlaneGeometry(2, 2), geo = new THREE.InstancedBufferGeometry();
  geo.index = square.index;
  geo.setAttribute("position", square.attributes.position);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;   // its pieces are wherever they have flown to, not where the one shape is
  mesh.renderOrder = -0.05;     // before Ajal, who is painted after it (PAINT in ajal.js), so the pieces vanish under his cloak
  mesh.visible = false;
  scene.add(mesh);

  const v = new THREE.Vector3();
  const start = (to) => {
    // the figure's drawing, as it stands just now: the outline of each of its parts, seen from the front
    wanderer.group.updateWorldMatrix(true, true);
    const z = wanderer.group.position.z, A = [], B = [], seed = [];
    let far = 0;
    const pieces = [];
    const shown = (m) => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; };
    for (const m of wanderer.solids) {
      if (!shown(m)) continue;   // what the figure keeps hidden (its arm under the cloak, a watch it has not found) is not part of the drawing
      const at = m.geometry.attributes.position, pts = [];
      for (let i = 0; i < at.count; i++) { v.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); pts.push([v.x, v.y]); }
      const outline = kit.hull(pts);
      for (let i = 0; i < outline.length; i++) {
        const p = outline[i], q = outline[(i + 1) % outline.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / U.piece));
        for (let j = 0; j < n; j++) {
          const a = [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n], b = [p[0] + (q[0] - p[0]) * (j + 1) / n, p[1] + (q[1] - p[1]) * (j + 1) / n];
          const d = Math.hypot((a[0] + b[0]) / 2 - to.x, (a[1] + b[1]) / 2 - to.y);
          far = Math.max(far, d);
          pieces.push({ a, b, d });
        }
      }
    }
    const near = Math.min(...pieces.map(p => p.d));
    pieces.forEach((p, i) => {
      // those nearest him go first
      const turn = (p.d - near) / Math.max(1e-3, far - near), r = (k) => kit.hash(i, k, 41);
      A.push(p.a[0], p.a[1], z); B.push(p.b[0], p.b[1], z);
      seed.push(U.wait[0] + (U.wait[1] - U.wait[0]) * turn + r(1) * U.jitter, r(2) < U.dust ? 1 : 0, r(3), r(4));
    });
    geo.setAttribute("aA", new THREE.InstancedBufferAttribute(new Float32Array(A), 3));
    geo.setAttribute("aB", new THREE.InstancedBufferAttribute(new Float32Array(B), 3));
    geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(seed), 4));
    geo.instanceCount = pieces.length;
    mat.uniforms.uTo.value.copy(to);
    mat.uniforms.uSince.value = 0;
    mesh.visible = true;
  };
  return {
    start,
    frame: (since) => { mat.uniforms.uSince.value = since; },
    lasts: U.wait[1] + U.jitter + Math.max(U.flight, U.dustLife),
  };
};
