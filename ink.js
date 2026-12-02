/* ------------------------------------------------------------------
   INK — the comic-style renderer.

   The scene is drawn twice each frame:
   1. its normal colours, into a texture;
   2. a "shape" pass: every solid surface writes which way it faces and
      how far away it is.
   A last full-screen pass then compares neighbouring pixels of the shape
   pass. Where the facing jumps (a corner) or the distance jumps (an
   outline against something further back) it draws ink. On top of that:
   - the lines wobble a little, re-drawn a few times a second, like a pen;
   - faces turned away from the light get vertical hatching;
   - everything gets a faint paper grain.

   Only objects on layer 0 take part in the shape pass. Hand-drawn lines,
   shadows, glows, the sky and flat cut-outs live on other layers (see
   LAYER_* below) so they don't get outlined twice.

   Written for this site (no third-party shader code). Technique: screen-
   space edge detection on normals and depth, as in the well-known
   "Moebius-style post-processing" write-ups.
------------------------------------------------------------------- */
import * as THREE from "three";

export const LAYER_SOLID = 0;   // outlined and hatched by the ink pass
export const LAYER_DRAWN = 1;   // already drawn by hand (lines, cut-outs, shadows, sky)

export const createInk = (renderer, { reduceMotion = false } = {}) => {
  // the shape pass needs a float colour buffer; without it we simply skip the effect
  const gl = renderer.getContext();
  const ok = renderer.capabilities.isWebGL2 && !!gl.getExtension("EXT_color_buffer_float");
  if (!ok) return null;

  const colorRT = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const shapeRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });

  // writes the view-space normal (xyz) and 1 / distance (w) of every solid surface
  const shapeMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, clipping: true,
    vertexShader: `
      #include <clipping_planes_pars_vertex>
      varying vec3 vN; varying float vD;
      void main() {
        vN = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vD = -mvPosition.z;
        #include <clipping_planes_vertex>
        gl_Position = projectionMatrix * mvPosition;
      }`,
    fragmentShader: `
      #include <clipping_planes_pars_fragment>
      varying vec3 vN; varying float vD;
      void main() {
        #include <clipping_planes_fragment>
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        gl_FragColor = vec4(n, 1.0 / vD);
      }`,
  });

  const uniforms = {
    tColor: { value: colorRT.texture }, tShape: { value: shapeRT.texture },
    uPx: { value: new THREE.Vector2(1, 1) }, uScale: { value: 1 }, uTime: { value: 0 },
    uInk: { value: new THREE.Color() }, uHatch: { value: 1 },
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tColor, tShape; uniform vec2 uPx; uniform float uScale, uTime, uHatch; uniform vec3 uInk;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      vec4 S(vec2 uv) { return texture2D(tShape, uv); }
      // how strongly an edge runs through this point
      float edgeAt(vec2 uv) {
        vec2 o = uPx * uScale;
        vec4 c = S(uv), l = S(uv - vec2(o.x, 0.0)), r = S(uv + vec2(o.x, 0.0)), d = S(uv - vec2(0.0, o.y)), u = S(uv + vec2(0.0, o.y));
        // the outline: something solid next to nothing, or a jump in distance.
        // 1/distance changes evenly across a flat surface, so its second difference
        // stays near zero there and only jumps at a real outline
        float solid = step(0.0001, c.w);
        float rim = abs(solid - step(0.0001, l.w)) + abs(solid - step(0.0001, r.w)) + abs(solid - step(0.0001, d.w)) + abs(solid - step(0.0001, u.w));
        float ref = max(c.w, 0.0001);
        float depth = (abs(l.w + r.w - 2.0 * c.w) + abs(d.w + u.w - 2.0 * c.w)) / ref;
        // corners: the surface turns
        float bend = (1.0 - dot(c.xyz, l.xyz)) + (1.0 - dot(c.xyz, r.xyz)) + (1.0 - dot(c.xyz, d.xyz)) + (1.0 - dot(c.xyz, u.xyz));
        bend *= solid * step(0.0001, l.w * r.w * d.w * u.w);
        return max(min(rim, 1.0), max(smoothstep(0.06, 0.14, depth), smoothstep(0.25, 0.6, bend)));
      }
      void main() {
        vec4 col = texture2D(tColor, vUv);
        vec2 px = vUv / uPx;
        // the pen wobbles, and the drawing "boils" a few times a second
        float frame = floor(uTime * 5.0);
        vec2 wob = (vec2(noise(px / (40.0 * uScale) + frame * 3.1), noise(px / (40.0 * uScale) + 17.0 + frame * 1.7)) - 0.5) * uPx * uScale * 2.2;
        float e = edgeAt(vUv + wob);
        // hatching on faces turned away from the light (the light comes from the left)
        vec4 s = S(vUv);
        float away = s.w > 0.0001 ? smoothstep(0.35, 0.8, s.x) : 0.0;
        float shade = away * uHatch;
        if (shade > 0.0) {
          float sp = 5.0 * uScale;                       // spacing between strokes
          float x = px.x + (noise(vec2(px.y / (14.0 * uScale), px.x / sp)) - 0.5) * 0.9 * uScale;
          float stroke = 1.0 - smoothstep(0.0, 0.9 * uScale, abs(mod(x, sp) - sp * 0.5));
          // strokes break up now and then, like a real pen
          stroke *= step(0.22, noise(vec2(floor(x / sp) * 7.3, px.y / (14.0 * uScale))));
          col.rgb = mix(col.rgb, uInk * col.a, stroke * shade * 0.6);
        }
        // paper grain
        col.rgb *= 1.0 - 0.045 * hash(floor(px / uScale)) * col.a;
        // ink over everything (premultiplied, the canvas is transparent where the sky shows)
        col = mix(col, vec4(uInk, 1.0), e * 0.92);
        gl_FragColor = col;
        #include <colorspace_fragment>
      }`,
  }));
  quad.frustumCulled = false;
  const post = new THREE.Scene();
  post.add(quad);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const setSize = (w, h, dpr) => {
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    colorRT.setSize(W, H);
    shapeRT.setSize(W, H);
    uniforms.uPx.value.set(1 / W, 1 / H);
    uniforms.uScale.value = Math.max(1, dpr);
  };

  const render = (scene, camera, now) => {
    uniforms.uTime.value = reduceMotion ? 0 : now / 1000;
    const clear = renderer.getClearAlpha();
    // 1. colours
    renderer.setRenderTarget(colorRT);
    renderer.clear();
    renderer.render(scene, camera);
    // 2. shapes: solid things only
    const mask = camera.layers.mask;
    camera.layers.set(LAYER_SOLID);
    scene.overrideMaterial = shapeMat;
    renderer.setRenderTarget(shapeRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    camera.layers.mask = mask;
    // 3. ink
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, clear);
    renderer.clear();
    renderer.render(post, postCam);
  };

  return { render, setSize, uniforms, shapeMat };
};
