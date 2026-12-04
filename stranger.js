/* ------------------------------------------------------------------
   STRANGER — the figure under the dry tree.
   Walk toward the camera (south) for a while and, out of sight until you are
   close, a figure waits in the shadow of a dead desert tree. He is more shadow
   than matter: a cloaked outline full of slowly shifting geometric forms.
   Both are flat cut-outs facing the camera, like the rabbit.
------------------------------------------------------------------- */
import * as THREE from "three";

export const makeStranger = (kit) => {
  const { scene, pen, flat, tint, inkLine, lines, clip, sinks, hash, hull, groundPoly, circleSegs, shadowMat, SHADOW_PEN, SUN, placed, editable } = kit;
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
    const ground = [];
    for (const [x, y] of [...trunk, ...BR.flat()]) ground.push([DRY.x + x * at.sx + y * at.sy * SUN[0], DRY.z + y * at.sy * SUN[1]]);
    const base = [[-0.6, -0.4], [0.85, -0.4], [0.85, 0.4], [-0.6, 0.4]].map(([x, z]) => [DRY.x + x * at.sx, DRY.z + z]);
    const sh = groundPoly(hull([...base, ...ground]), shadowMat);
    scene.add(sh);
    // the crown's shadow, which fills in as the leaves come back
    const crownPts = tips.map(([x, y]) => [DRY.x + x * at.sx + y * at.sy * SUN[0], DRY.z + y * at.sy * SUN[1]]);
    const crownShadow = groundPoly(hull(crownPts.flatMap(([x, z]) => [[x - 0.8, z - 0.5], [x + 0.8, z - 0.5], [x + 0.8, z + 0.5], [x - 0.8, z + 0.5]])),
      pen.hatch(flat("ochre-dk", { side: THREE.DoubleSide, forceSinglePass: true, transparent: true, opacity: 0, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }), SHADOW_PEN), 0.025);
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
    // He is not drawn with ink: he is a standing shadow. A cloaked outline, no face,
    // and inside it triangles, circles and bars drift, turn and trade places,
    // slowly, like light moving through leaves. A shader draws him on a flat card.
    const W = 2.6, H = 3.5;
    const u = {
      uTime: { value: 0 }, uReach: { value: 0 },
      uDark: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLight: { value: new THREE.Color() },
    };
    tint({ color: u.uDark.value }, "light-dark(#0b0a13, #050409)");
    tint({ color: u.uMid.value }, "light-dark(#1e1a2d, #0f0d19)");
    tint({ color: u.uLight.value }, "light-dark(#6a5f9a, #3c3660)");
    const mat = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true,
      vertexShader: `
        #include <clipping_planes_pars_vertex>
        varying vec2 vP;
        void main() {
          vP = vec2((uv.x - 0.5) * ${W.toFixed(2)}, uv.y * ${H.toFixed(2)});
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          #include <clipping_planes_vertex>
          gl_Position = projectionMatrix * mvPosition;
        }`,
      fragmentShader: `
        #include <clipping_planes_pars_fragment>
        uniform float uTime, uReach; uniform vec3 uDark, uMid, uLight;
        varying vec2 vP;
        float h(float n) { return fract(sin(n * 127.1) * 43758.5453); }
        mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
        float smin(float a, float b, float k) { float r = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, r) - k * r * (1.0 - r); }
        float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
        float sdTri(vec2 p, float r) { const float k = 1.7320508; p.x = abs(p.x) - r; p.y = p.y + r / k;
          if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0; p.x -= clamp(p.x, -2.0 * r, 0.0); return -length(p) * sign(p.y); }
        float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
        // the cloaked outline, its edges always crawling a little
        float body(vec2 p, float t) {
          p.x += 0.035 * sin(p.y * 5.0 + t * 0.7) + 0.02 * sin(p.y * 11.0 - t * 1.1);
          float y = clamp(p.y, 0.0, 2.0);
          float hw = mix(0.62, 0.3, smoothstep(0.0, 1.95, y)) + 0.03 * sin(y * 7.0 + t * 0.5);
          float cloak = max(abs(p.x) - hw, max(p.y - 2.0, -p.y));
          float hood = length((p - vec2(0.02, 2.18)) * vec2(1.0, 0.82)) - 0.25;
          float d = smin(cloak, hood, 0.16);
          // the reaching arm: from the shoulder out toward you
          float a = uReach * 1.3;
          vec2 s = vec2(0.26, 1.72), e = s + vec2(sin(a), -cos(a)) * 0.95;
          d = smin(d, sdSeg(p, s, e) - mix(0.07, 0.045, uReach), 0.1);
          return d;
        }
        void main() {
          #include <clipping_planes_fragment>
          float t = uTime;
          vec2 p = vP;
          float d = body(p, t);
          float edge = 0.025;
          float inside = 1.0 - smoothstep(-edge, edge, d);
          // the hem frays and thins out into the ground like a shadow
          inside *= smoothstep(0.0, 0.45, p.y + 0.06 * sin(p.x * 23.0 + t));
          if (inside < 0.01) discard;
          vec3 col = uMid;
          float lines = 0.0;
          // the shifting forms inside him
          for (int i = 0; i < 11; i++) {
            float f = float(i);
            vec2 c = vec2(mix(-0.5, 0.5, h(f + 1.0)), mix(0.15, 2.25, h(f + 7.0)));
            c += vec2(sin(t * (0.11 + 0.1 * h(f + 3.0)) + f * 2.1), cos(t * (0.09 + 0.08 * h(f + 5.0)) + f * 1.3)) * vec2(0.28, 0.35);
            vec2 q = rot(t * (h(f + 9.0) - 0.5) * 0.35 + f) * (p - c);
            float r = 0.16 + 0.24 * h(f + 11.0);
            float kind = mod(f, 3.0), s;
            if (kind < 0.5) s = length(q) - r;
            else if (kind < 1.5) s = sdBox(q, vec2(r * 1.6, r * 0.22));
            else s = sdTri(q, r);
            float fill = 1.0 - smoothstep(-0.01, 0.01, s);
            float tone = h(f + 13.0);
            // some forms are deeper shadow, some let a little light through
            col = mix(col, tone < 0.55 ? uDark : uLight, fill * (0.7 + 0.3 * sin(t * 0.21 + f) * sin(t * 0.21 + f)));
            lines = max(lines, (1.0 - smoothstep(0.0, 0.012, abs(s))) * step(0.45, tone));
          }
          col = mix(col, uLight, lines * 0.7);   // a few forms catch a thin rim of light
          // darkest at the core, thinner toward the edge
          float core = smoothstep(0.0, -0.12, d);
          float alpha = inside * mix(0.8, 1.0, core);
          gl_FragColor = vec4(col, alpha);
          #include <colorspace_fragment>
        }`,
    });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
    card.geometry.translate(0, H / 2, 0);
    card.userData.stranger = true;
    const g = new THREE.Group();
    g.position.set(STRANGER.x, 0, STRANGER.z + 0.05);
    g.scale.setScalar(1.1);
    g.add(card);
    scene.add(g);
    clip(g);
    sinks(g, STRANGER.z + 0.3);
    return {
      g, art: card, uniforms: u, meshes: [card], face: -1, reach: 0,
      box: { minX: STRANGER.x - 0.45, maxX: STRANGER.x + 0.45, minZ: STRANGER.z - 0.3, maxZ: STRANGER.z + 0.3 },
      top: new THREE.Vector3(STRANGER.x, 8.2, STRANGER.z),   // the words hang above the tree's crown
    };
  })();

  editable({ id: "dry-tree", label: "Dry tree and the stranger", x: DRY.x, z: DRY.z, rot: 0, size: [6.2 * at.sx, 7 * at.sy, 1.2], can: "move size", flat: true });   // lists it in the local map editor
  return { dryTree, stranger, at: STRANGER };   // at: where he stands
};
