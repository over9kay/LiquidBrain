/* ------------------------------------------------------------------
   SKY — the planet with its ring, wisps of wind and the stars.
   All of it is fixed to the view like a painted backdrop: it does not
   move as you walk, only turns and drifts slowly on its own.
------------------------------------------------------------------- */
import * as THREE from "three";

export const makeSky = (kit) => {
  const { camera, pen, tint, inkLine, lines, hash, circleSegs, reduceMotion } = kit;
  const sky = new THREE.Group();
  camera.add(sky);
  // in-place updates for lines that move every frame (keeps the segment count fixed)
  const setSegs = (l, arr) => pen.setSegs(l, arr);
  // the sky is a backdrop: its lines keep one weight, and hold their place exactly
  const SKY = { fixed: true, over: 0, wob: 0 };

  const TILT = -0.14; // the planet's axis and ring lean the same way, as in the drawing
  const planet = new THREE.Group();
  // the planet's face is painted by a tiny shader: as it turns, belts and a storm spot slide across
  const planetU = { uBase: { value: new THREE.Color() }, uBand: { value: new THREE.Color() }, uTurn: { value: 0 }, uTilt: { value: TILT } };
  tint({ color: planetU.uBase.value }, "peach");
  tint({ color: planetU.uBand.value }, "rose");
  const planetFace = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShaderMaterial({
    uniforms: planetU,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uBase, uBand; uniform float uTurn, uTilt; varying vec2 vP;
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
        gl_FragColor = vec4(mix(uBase, uBand, k), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  planet.add(planetFace);
  planet.add(lines(circleSegs(1, 1), inkLine("ink", 1.9, SKY)));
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
  sky.add(planet);

  // wisps of wind: short ink strokes that blow in now and then — each one fades in,
  // drifts across the sky for a few seconds, fades out, rests, then returns somewhere else.
  // Tweak WIND to change the feel (x is in sky units: the visible sky is about -1.4..1.4 wide).
  const WIND = {
    count: 3,            // strokes in play (not all are visible at once)
    speed: [0.18, 0.3],  // sky units per second
    life: [4, 7],        // seconds a stroke is visible, fades included
    rest: [1.2, 4.5],    // seconds hidden before it blows in again
    fade: 1.1,           // seconds to fade in, and to fade out
    y: [0.64, 0.84],     // height band in the sky
    len: [0.16, 0.3],
  };
  const rr = ([a, b]) => a + Math.random() * (b - a);
  const WISPS = Array.from({ length: WIND.count }, () => ({ wave: 0.004 + Math.random() * 0.002, phase: Math.random() * 2 }));
  const gust = (w, t, first) => {
    w.y = rr(WIND.y); w.len = rr(WIND.len); w.speed = rr(WIND.speed); w.life = rr(WIND.life);
    w.x = rr([-1.25, 0.55]);
    w.born = first ? (reduceMotion ? -w.life / 2 : t + Math.random() * 2.5) : t + rr(WIND.rest);
  };
  const WISP_SEGS = 8;
  const wisps = new THREE.Group();
  for (const w of WISPS) {
    w.line = lines([], inkLine("ink", 1.4, { ...SKY, opacity: 0 }), { sub: 0 });
    w.arr = new Float32Array(WISP_SEGS * 6);
    wisps.add(w.line);
  }
  const blowWisps = (t) => {
    for (const w of WISPS) {
      if (w.born === undefined) gust(w, t, true);
      let age = t - w.born;
      if (age > w.life) { gust(w, t, false); age = t - w.born; }
      if (age < 0) { w.line.visible = false; continue; }
      w.line.visible = true;
      const x0 = w.x + age * w.speed;
      const len = w.len * (0.75 + 0.25 * Math.sin(t * 0.9 + w.phase * 5));
      for (let i = 0; i < WISP_SEGS; i++) {
        const pt = j => {
          const f = j / WISP_SEGS, x = x0 + f * len;
          return [x, w.y + Math.sin(x * 9 - t * 1.8 + w.phase * 4) * w.wave * f, 0];
        };
        w.arr.set(pt(i), i * 6);
        w.arr.set(pt(i + 1), i * 6 + 3);
      }
      setSegs(w.line, w.arr);
      const k = Math.max(0, Math.min(1, age / WIND.fade, (w.life - age) / WIND.fade));
      w.line.material.opacity = k * k * (3 - 2 * k); // smooth fade in and out
    }
  };
  blowWisps(0);
  sky.add(wisps);

  /* stars for the night: small fixed dots in the upper sky, faded in by setNight() */
  const stars = new THREE.Group();
  const starMat = tint(new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }), "light-dark(#fdfcfa, #f4eedf)");
  {
    const pos = [];
    for (let i = 0; i < 90; i++) pos.push(hash(i, 7, 1) * 2 - 1, 0.12 + Math.pow(hash(i, 3, 2), 0.7) * 0.9, 0);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, starMat);
    pts.frustumCulled = false;
    stars.add(pts);
  }
  stars.visible = false;
  sky.add(stars);

  return {
    // put the backdrop in its place on screen; call when the lens or the shape of the screen has changed (horizon: 0..1 from the top)
    place: (horizon) => {
      const aspect = camera.aspect, D = 1000, halfH = D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), halfW = halfH * aspect;
      const r = Math.min(halfH, halfW) * (aspect < 1 ? 0.3 : 0.26);
      planet.scale.setScalar(r);
      const lift = 2 * (horizon - 0.5) * halfH; // undo the lens shift for things placed by screen position
      planet.position.set((aspect < 1 ? 0.3 : 0.42) * halfW, (aspect < 1 ? 0.62 : 0.66) * halfH + lift, -D);
      wisps.scale.set(halfW, halfH, 1);
      // just behind the planet, so it hides the stars it passes over
      stars.scale.set(halfW * 1.04, halfH * 1.04, 1);
      stars.position.set(0, lift * 1.04, -D * 1.04);
      wisps.position.set(0, lift + (aspect < 1 ? -0.22 * halfH : 0), -D + 5); // just in front of the planet
    },
    // the sky keeps moving slowly: the planet turns, its ring spins and leans, the wind blows
    frame: (t) => {
      if (reduceMotion) return;
      planetU.uTurn.value = t * 0.09;
      turnRing(-t * 0.06, TILT + Math.sin(t * 0.12) * 0.025);
      blowWisps(t);
    },
    // the stars come out in the second half of the dusk (k: 0 day .. 1 night)
    night: (k) => {
      const s = THREE.MathUtils.clamp((k - 0.4) / 0.6, 0, 1);
      starMat.opacity = s * s * (3 - 2 * s) * 0.9;
      stars.visible = k > 0.4;
    },
  };
};
