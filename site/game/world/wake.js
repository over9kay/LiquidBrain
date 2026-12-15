/* ------------------------------------------------------------------
   WAKE — what a flying wanderer stirs up: the sand it kicks up, and
   at great speed the air it cuts through.

   Flying low over the plain, the wanderer takes the air under its
   cape along with it, and that air takes sand with it. Two kinds of
   flat marks, like everything the air carries (air.js), never a blur
   and never a soft cloud of dots:
   - puffs: small banks of sand, flat below and scalloped on top, like
     the fog far off, only small and close by. They come up behind the
     figure, are thrown out to both sides of its way, roll on a little
     and sink back into the ground;
   - grains: specks flung up from the ground in an arc, drawn as short
     pen dashes that lie along their way.
   The faster the figure flies, the more of both there are, the bigger
   the puffs, the higher the grains and the wider the wake: past its
   max speed (FLIGHT in walking.js) the puffs stand so close that they
   make one long plume. Staying in one place it kicks up nothing, and
   there is no sand inside the rock.

   And a third kind, from near its max speed on:
   - streaks: thin pen strokes that hang in the air beside its way and
     lie along it, the way a pen shows speed. They stay where they
     are and the figure flies past them; the faster it flies, the more
     of them there are and the longer they are.

   A puff or a grain lasts about a second, a streak less than half. Where each one is, is
   worked out here every frame and handed to the graphics card, which
   draws the one shape many times over.

   With reduced motion there is no wake at all, and no streaks.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const WAKE = {
  under: [1, 2],         // slower than the first the figure kicks up nothing; from the second on, all that its speed calls for (units a second)
  behind: 0.3,           // the sand comes up this far behind the figure's middle, in units
  spread: [0.2, 0.75, 1.1],   // …and up to this far to either side of its way: just under way, at its max speed, and at the hard cap
  wind: 1.1,             // how fast the hardest gust carries what has been kicked up, in units a second
};
const PUFFS = {
  count: 72,             // how many there can be at once
  rate: [2.5, 13, 36],   // how many come up a second: just under way, at its max speed, and at the hard cap
  long: [0.3, 1, 1.9],   // how long one is: the smallest just under way, the biggest at its max speed, and at the hard cap
  high: [0.09, 0.4, 0.66],   // how high its tallest lobe stands, likewise
  lobes: [2, 3],         // how many scallops its top has
  out: [0.4, 2.9, 3.4],  // how fast it is thrown out to the side: just under way, at its max speed, and at the hard cap (units a second)
  along: 0.14,           // …and it is taken along at this share of the figure's speed
  slows: 2.4,            // how quickly it comes to rest (per second)
  life: [0.75, 1.3],     // how long it lasts, in seconds
  swell: 0.2,            // the share of its life in which it swells to its full height; for the rest of it, it sinks back into the ground
  grows: 0.6,            // it starts at this share of its length and rolls out to all of it
  strength: 0.95,        // how solid it is (0..1)
  line: 0.6,             // how firmly its top is drawn in ink (0 = no line)
};
const PUFF_COLOR = "ochre-dk";   // sand in shade: the tone of the shadows on the plain
const GRAINS = {
  count: 220,            // how many there can be at once
  rate: [5, 48, 110],    // how many are flung up a second: just under way, at its max speed, and at the hard cap
  up: [1.2, 4.4, 6],     // how fast one is flung up, likewise (units a second)
  out: [0.5, 3, 4],      // …and out to the side
  along: 0.3,            // …and it is taken along at this share of the figure's speed
  weight: 9.5,           // how hard its weight pulls it down again
  dash: 0.045,           // its dash is as long as the way it goes in this many seconds
  width: 1.7,            // how thick, in pixels at full weight
  strength: 0.72,        // how firmly it is drawn (0..1)
};
const STREAKS = {
  count: 80,             // how many there can be at once
  from: 0.6,             // there are none until the figure has this share of the way from a walk's pace to its max speed behind it (0..1)…
  rate: [16, 52],        // …then ever more: this many appear a second at its max speed, and at the hard cap
  long: [0.05, 0.085],   // each is as long as the way the figure flies in this many seconds: at its max speed, and at the hard cap
  life: [0.28, 0.5],     // how long one lasts, in seconds: the shortest and the longest
  side: [1.5, 12],       // how far to either side of the figure's way they hang: the nearest and the furthest, in units (none right before it, where they would cross the figure)
  high: [0.3, 3],        // …and how high above the ground: all of them below the lens, so that none crosses the sky
  along: [-5, 12],       // …and where along its way: half way through its life a streak is between this far behind the figure and this far ahead of it
  width: 1.25,           // how thick, in pixels at full weight
  strength: 0.42,        // how firmly it is drawn (0..1): these are faint
};
const NEAR = [4, 8];      // a mark this close to the lens thins out to nothing, or it would be a blot across the picture
const SLICES = 30;        // a puff is a strip of this many upright slices, so that its top can be scalloped

/* walker: the figure's group (it stands where the figure is, on the ground) */
export const makeWake = (kit) => {
  const { scene, pen, tint, hash, wind, reduceMotion, walker } = kit;
  const S = pen.shared;
  const mix = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
  const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  // one shape drawn many times over: its copies' places are written anew every frame
  const many = (geometry, count, lists) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = geometry.index;
    g.setAttribute("position", geometry.attributes.position);
    for (const [name, size] of lists) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
    }
    g.instanceCount = 0;
    return g;
  };
  const shape = (geometry, material, order) => {
    const m = new THREE.Mesh(geometry, material);
    m.frustumCulled = false;   // its copies are wherever the figure has been, not where the one shape is
    m.renderOrder = order;     // after the land and its lines, with the rest of what the air carries
    m.visible = false;
    scene.add(m);
    return m;
  };

  /* ---------- puffs ---------- */
  const strip = new THREE.PlaneGeometry(1, 1, SLICES, 1);
  strip.translate(0.5, 0.5, 0);   // x: 0..1 along the puff, y: 0 its underside, 1 its top
  const puffMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color() }, uInk: { value: new THREE.Color() }, uOpacity: { value: PUFFS.strength }, uLine: { value: PUFFS.line },
      uSwell: { value: PUFFS.swell }, uGrows: { value: PUFFS.grows }, uNear: { value: new THREE.Vector2(...NEAR) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 aAt;                      // where its middle is on the ground (x, z), how far through its life it is (0..1), a number of its own
      attribute vec3 aCut;                     // its length, its height, how many lobes it has
      uniform float uSwell, uGrows;
      uniform vec2 uNear;
      varying float vV, vA, vTop;
      void main() {
        float u = position.x, life = aAt.z;
        // it swells quickly and sinks back slowly; flat below, a row of round lobes on top that run out to nothing at both ends
        float full = smoothstep(0.0, uSwell, life) * (1.0 - smoothstep(uSwell, 1.0, life));
        float ends = sqrt(clamp(1.0 - pow(abs(2.0 * u - 1.0), 3.0), 0.0, 1.0));
        float top = aCut.y * full * ends * (0.45 + 0.55 * pow(abs(sin(3.14159 * (u * aCut.z + aAt.w * 9.0))), 0.6));
        float len = aCut.x * mix(uGrows, 1.0, smoothstep(0.0, 0.6, life));
        vec4 c = projectionMatrix * viewMatrix * vec4(aAt.x + (u - 0.5) * len, 0.02 + position.y * top, aAt.y, 1.0);
        gl_Position = c;
        vV = position.y; vTop = top; vA = smoothstep(uNear.x, uNear.y, c.w);
      }`,
    fragmentShader: `
      uniform vec3 uColor, uInk; uniform float uOpacity, uLine;
      varying float vV, vA, vTop;
      void main() {
        // its top edge is a thin ink line; a puff that has all but sunk away loses it first
        float px = (1.0 - vV) / max(fwidth(vV), 1e-5);
        float ink = (1.0 - smoothstep(0.8, 1.9, px)) * uLine * smoothstep(0.02, 0.07, vTop);
        float a = max(uOpacity, ink) * vA;
        if (a < 0.004) discard;
        gl_FragColor = vec4(mix(uColor, uInk, ink), a);
        #include <colorspace_fragment>
      }`,
  });
  puffMat.color = puffMat.uniforms.uColor.value;
  tint(puffMat, PUFF_COLOR);
  tint({ color: puffMat.uniforms.uInk.value }, "ink");
  const puffGeo = many(strip, PUFFS.count, [["aAt", 4], ["aCut", 3]]);
  const puffMesh = shape(puffGeo, puffMat, -0.12);

  /* ---------- grains ---------- */
  const square = new THREE.PlaneGeometry(2, 2);   // x runs along a dash (0..1 after halving), y across it
  const grainMat = new THREE.ShaderMaterial({
    uniforms: { uRes: S.uRes, uDpr: S.uDpr, uRef: S.uRef, uInk: { value: new THREE.Color() }, uOpacity: { value: GRAINS.strength }, uWidth: { value: GRAINS.width },
      uDash: { value: GRAINS.dash }, uTaper: { value: 0 }, uNear: { value: new THREE.Vector2(...NEAR) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 aAt;                      // where it is, and how far through its arc it is (0..1)
      attribute vec3 aWay;                     // how fast it goes, and which way
      uniform vec2 uRes, uNear;
      uniform float uDpr, uRef, uWidth, uDash;
      varying float vD, vW, vPw, vT, vA;
      void main() {
        // a dash from where the grain is back along the way it came
        float t = 0.5 * position.x + 0.5;
        vec4 a = projectionMatrix * viewMatrix * vec4(aAt.xyz, 1.0), b = projectionMatrix * viewMatrix * vec4(aAt.xyz - aWay * uDash, 1.0);
        vec4 c = mix(a, b, t);
        vec2 dir = normalize((b.xy * a.w - a.xy * b.w) * uRes + vec2(1e-7, 0.0));
        float w = 0.5 * uWidth * clamp(uRef / max(c.w, 0.01), 0.42, 1.5) * uDpr;
        c.xy += vec2(-dir.y, dir.x) * position.y * (w + 1.0) / (uRes * 0.5) * c.w;
        gl_Position = c;
        vA = smoothstep(0.0, 0.08, aAt.w) * (1.0 - smoothstep(0.75, 1.0, aAt.w)) * smoothstep(uNear.x, uNear.y, c.w);
        vD = position.y * (w + 1.0) * c.w; vW = w * c.w; vPw = c.w; vT = t;
      }`,
    fragmentShader: `
      uniform vec3 uInk; uniform float uOpacity, uTaper;
      varying float vD, vW, vPw, vT, vA;
      void main() {
        // a grain: thickest at its head, running out to a point behind. A streak (uTaper 1): a point at both ends
        float w = vW / vPw * mix(pow(max(1.0 - vT, 0.0), 0.7), pow(max(sin(3.14159 * vT), 0.0), 0.6), uTaper), d = abs(vD) / vPw;
        float a = clamp(w + 0.5 - d, 0.0, clamp(2.0 * w, 0.0, 1.0)) * vA * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uInk, a);
        #include <colorspace_fragment>
      }`,
  });
  grainMat.color = grainMat.uniforms.uInk.value;
  tint(grainMat, "ink");
  const grainGeo = many(square, GRAINS.count, [["aAt", 4], ["aWay", 3]]);
  const grainMesh = shape(grainGeo, grainMat, -0.11);

  /* ---------- streaks ---------- */
  // the same pen stroke as a grain's, with its own weight: here aAt is where the stroke begins and how far through its life it is, aWay the stroke itself
  const streakMat = grainMat.clone();
  Object.assign(streakMat.uniforms, { uRes: S.uRes, uDpr: S.uDpr, uRef: S.uRef });
  streakMat.uniforms.uOpacity.value = STREAKS.strength;
  streakMat.uniforms.uWidth.value = STREAKS.width;
  streakMat.uniforms.uDash.value = 1;
  streakMat.uniforms.uTaper.value = 1;
  streakMat.color = streakMat.uniforms.uInk.value;
  tint(streakMat, "ink");
  const streakGeo = many(square, STREAKS.count, [["aAt", 4], ["aWay", 3]]);
  const streakMesh = shape(streakGeo, streakMat, -0.1);

  /* ---------- what is in the air just now ---------- */
  const puffs = [], grains = [], streaks = [];   // each: where it is, how fast it goes and how old it is (a puff also: how long it lasts and how it is cut; a streak hangs still)
  const was = new THREE.Vector3().copy(walker.position);
  let turn = 0, owedPuffs = 0, owedGrains = 0, owedStreaks = 0;
  // a number between 0 and 1 that is the same every time for the same turn: the wake of one flight is like that of the next
  const dice = (n) => hash(turn, n, 23);

  // a setting with three values (just under way, at the flight's max speed, at its hard cap), for the speed the figure has just now
  const at3 = (v, swift, rush) => mix(v[0], v[1], swift) + (v[2] - v[1]) * rush;

  /* every frame. dt: seconds since the last one; flying: how much the figure flies (0..1); swift: how near its max speed it is (0..1);
     rush: how far past it, toward the hard cap (0..1); inside: it is in the room behind the door in the rock */
  const frame = (dt, flying = 0, swift = 0, rush = 0, inside = false) => {
    const goX = walker.position.x - was.x, goZ = walker.position.z - was.z, gone = Math.hypot(goX, goZ);
    was.copy(walker.position);
    if (reduceMotion || dt <= 0) return;
    const speed = gone / dt;
    // new ones: only in flight, out on the sand, and under way (a jump from one place to another kicks up nothing)
    const much = inside || speed > 40 ? 0 : flying * smooth((speed - WAKE.under[0]) / (WAKE.under[1] - WAKE.under[0]));
    if (much > 0) {
      const wayX = goX / gone, wayZ = goZ / gone, reach = at3(WAKE.spread, swift, rush);
      // where one comes up: somewhere on the stretch flown in this frame, behind the figure, to one side of its way
      const rise = (side, far) => {
        const back = WAKE.behind + gone * dice(1);
        return [walker.position.x - wayX * back - wayZ * side * far, walker.position.z - wayZ * back + wayX * side * far];
      };
      owedPuffs += dt * much * at3(PUFFS.rate, swift, rush);
      for (; owedPuffs >= 1; owedPuffs--, turn++) {
        if (puffs.length >= PUFFS.count) continue;
        const side = turn % 2 ? 1 : -1, big = 0.55 + 0.45 * dice(2), [x, z] = rise(side, reach * (0.3 + 0.7 * dice(3))), out = at3(PUFFS.out, swift, rush) * (0.5 + dice(4));
        puffs.push({ x, z, vx: wayX * speed * PUFFS.along - wayZ * side * out, vz: wayZ * speed * PUFFS.along + wayX * side * out, age: 0, life: mix(PUFFS.life[0], PUFFS.life[1], dice(5)),
          long: at3(PUFFS.long, swift, rush) * big, high: at3(PUFFS.high, swift, rush) * big, lobes: Math.round(mix(PUFFS.lobes[0], PUFFS.lobes[1], dice(6))), own: dice(7) });
      }
      owedGrains += dt * much * at3(GRAINS.rate, swift, rush);
      for (; owedGrains >= 1; owedGrains--, turn++) {
        if (grains.length >= GRAINS.count) continue;
        const side = dice(2) < 0.5 ? 1 : -1, [x, z] = rise(side, reach * dice(3)), out = at3(GRAINS.out, swift, rush) * dice(4), along = speed * GRAINS.along * (0.4 + 0.9 * dice(5));
        grains.push({ x, y: 0.03, z, vx: wayX * along - wayZ * side * out, vy: at3(GRAINS.up, swift, rush) * (0.45 + 0.75 * dice(6)), vz: wayZ * along + wayX * side * out, age: 0 });
      }
      // the air it cuts through: pen strokes that hang beside its way, each where the figure will pass it half way through its life
      const keen = much * smooth((swift - STREAKS.from) / (1 - STREAKS.from));
      owedStreaks += dt * keen * mix(STREAKS.rate[0], STREAKS.rate[1], rush);
      for (; owedStreaks >= 1; owedStreaks--, turn++) {
        if (streaks.length >= STREAKS.count) continue;
        const life = mix(STREAKS.life[0], STREAKS.life[1], dice(1)), side = (dice(2) < 0.5 ? 1 : -1) * mix(STREAKS.side[0], STREAKS.side[1], dice(3) ** 1.5);
        const ahead = mix(STREAKS.along[0], STREAKS.along[1], dice(4)) + speed * life * 0.5, long = speed * mix(STREAKS.long[0], STREAKS.long[1], rush) * (0.6 + 0.8 * dice(5));
        streaks.push({ x: walker.position.x + wayX * ahead - wayZ * side, y: mix(STREAKS.high[0], STREAKS.high[1], dice(6) ** 1.5), z: walker.position.z + wayZ * ahead + wayX * side, wx: wayX * long, wz: wayZ * long, age: 0, life });
      }
    } else owedPuffs = owedGrains = owedStreaks = 0;
    // those in the air move on: a puff rolls out and comes to rest, a grain flies its arc and falls back; the wind carries both a little
    const driftX = wind.x * wind.force * WAKE.wind, driftZ = wind.z * wind.force * WAKE.wind, rest = Math.exp(-PUFFS.slows * dt);
    const at = puffGeo.attributes.aAt.array, cut = puffGeo.attributes.aCut.array;
    let n = 0;
    for (const p of puffs) {
      p.age += dt;
      if (p.age >= p.life) continue;
      p.vx *= rest; p.vz *= rest;
      p.x += (p.vx + driftX) * dt; p.z += (p.vz + driftZ) * dt;
      at[n * 4] = p.x; at[n * 4 + 1] = p.z; at[n * 4 + 2] = p.age / p.life; at[n * 4 + 3] = p.own;
      cut[n * 3] = p.long; cut[n * 3 + 1] = p.high; cut[n * 3 + 2] = p.lobes;
      puffs[n++] = p;
    }
    puffs.length = n;
    puffGeo.instanceCount = n;
    puffGeo.attributes.aAt.needsUpdate = puffGeo.attributes.aCut.needsUpdate = true;
    puffMesh.visible = n > 0;
    const gAt = grainGeo.attributes.aAt.array, way = grainGeo.attributes.aWay.array;
    n = 0;
    for (const g of grains) {
      g.age += dt;
      g.vy -= GRAINS.weight * dt;
      g.x += (g.vx + driftX) * dt; g.y += g.vy * dt; g.z += (g.vz + driftZ) * dt;
      if (g.y <= 0) continue;   // back on the ground
      // how far through its arc it is: it is up for twice the time it takes its weight to stop its rise
      gAt[n * 4] = g.x; gAt[n * 4 + 1] = g.y; gAt[n * 4 + 2] = g.z; gAt[n * 4 + 3] = Math.min(1, g.age * GRAINS.weight / (2 * (g.vy + GRAINS.weight * g.age)));
      way[n * 3] = g.vx; way[n * 3 + 1] = g.vy; way[n * 3 + 2] = g.vz;
      grains[n++] = g;
    }
    grains.length = n;
    grainGeo.instanceCount = n;
    grainGeo.attributes.aAt.needsUpdate = grainGeo.attributes.aWay.needsUpdate = true;
    grainMesh.visible = n > 0;
    const sAt = streakGeo.attributes.aAt.array, sWay = streakGeo.attributes.aWay.array;
    n = 0;
    for (const k of streaks) {
      k.age += dt;
      if (k.age >= k.life) continue;
      sAt[n * 4] = k.x; sAt[n * 4 + 1] = k.y; sAt[n * 4 + 2] = k.z; sAt[n * 4 + 3] = k.age / k.life;
      sWay[n * 3] = k.wx; sWay[n * 3 + 1] = 0; sWay[n * 3 + 2] = k.wz;
      streaks[n++] = k;
    }
    streaks.length = n;
    streakGeo.instanceCount = n;
    streakGeo.attributes.aAt.needsUpdate = streakGeo.attributes.aWay.needsUpdate = true;
    streakMesh.visible = n > 0;
  };

  return {
    frame,
    dispose: () => { puffMat.dispose(); grainMat.dispose(); streakMat.dispose(); puffGeo.dispose(); grainGeo.dispose(); streakGeo.dispose(); },
  };
};
