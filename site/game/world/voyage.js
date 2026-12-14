/* Four seas beyond the whale's back. The tall trees, the sunset and the broken
   towers float at different distances. In the last sea, the stars continue
   over the horizon. Everything moves with the harbour when the editor moves it. */
import * as THREE from "three";

/* tweak freely */
const SEA = { y: -3.2, reach: 4800, ripples: 230, drift: 0.21 };   // the water under the town and the strokes on it
const SLOW = { roll: 0.18, wind: 0.041, pass: 0.066 };   // seconds go by in a slow swell, a wind and a nearer drift
const SUNSET = { x: -18, y: 22, z: -164, radius: 32, rays: 42 };   // the sun hangs a little above the sea
const BIRDS = { count: 12, beat: 4.1, width: 24, depth: -94 };   // the skein drawn against the sun
const DROPS = { count: 260, fall: 24, speed: 9, slant: 0.27 };   // depth of a curtain of rain and the wind in it
const STARS = { count: 390, high: 93, across: 185, far: -192, behind: 5600 };   // fixed stars, with water below them
const TAU = Math.PI * 2;

// The four skies, from the zenith to the water. A light upper edge leaves room for the title by day.
const SKY = [
  ["light-dark(#a6d9cd, #182047)", "light-dark(#fed49b, #744874)", "light-dark(#f5956b, #bf7775)", "light-dark(#eeac79, #724269)"],
  ["light-dark(#87cdc3, #111e3c)", "light-dark(#bfebd6, #214b61)", "light-dark(#f6e1ab, #428883)", "light-dark(#7bc6b6, #255264)"],
  ["light-dark(#adafc6, #151734)", "light-dark(#8a8cae, #43375d)", "light-dark(#edbaa0, #9d6381)", "light-dark(#74799d, #303252)"],
  ["light-dark(#a1d9e3, #111831)", "light-dark(#516e9d, #363864)", "light-dark(#4a6590, #20325c)", "light-dark(#4a6590, #20325c)"],
];
const GILT = "light-dark(#fbc46d, #f8c283)", LIGHT = "light-dark(#fff2bf, #ffdb9c)"; // rays, fruit and lit windows
const FOAM = "light-dark(#fbf6dc, #b3d5df)";               // crests and cut edges in the storm
const BARK = "light-dark(#7b706d, #293555)";               // the groves, in three depths
const LEAF = "light-dark(#378a83, #20606b)";
const LEAF_TIP = "light-dark(#8fd697, #69bca4)";
const LEAF_FAR = "light-dark(#76bfb1, #316977)";
const RAIN = "light-dark(#cecbdc, #8785ae)";                // stone and rain below a thunderhead
const SLATE = "light-dark(#515776, #262947)";
const ROCK = "light-dark(#757898, #464568)";

const arc = (x, y, rx, ry, count, a = 0, sweep = TAU) =>
  Array.from({ length: count }, (_, i) => {
    const t = a + i * sweep / (sweep === TAU ? count : count - 1);
    return [x + Math.cos(t) * rx, y + Math.sin(t) * ry];
  });

export const makeVoyage = (kit, g) => {
  const { hash, inkLine, lines, flat, tint, reduceMotion } = kit;
  const paints = new Map(), pens = new Map();
  const wash = colour => {
    if (!paints.has(colour)) paints.set(colour, flat(colour, { side: THREE.DoubleSide }));
    return paints.get(colour);
  };
  const nib = colour => {
    if (!pens.has(colour)) pens.set(colour, inkLine(colour, 2.2, { over: 0, wob: 0.45, opacity: 0.84 }));
    return pens.get(colour);
  };

  // Merge all the shapes of one colour on a layer, and the lines that go with them.
  // Leave the layers apart so they can slide past one another.
  const layer = (parent) => {
    const group = new THREE.Group(), fills = new Map(), strokes = new Map();
    parent.add(group);
    const line = (colour, z, pts) => {
      if (!strokes.has(colour)) strokes.set(colour, []);
      const coords = strokes.get(colour);
      for (let i = 1; i < pts.length; i++) coords.push(...pts[i - 1], z, ...pts[i], z);
    };
    const shape = (colour, z, pts, rim) => {
      if (!fills.has(colour)) fills.set(colour, []);
      const coords = fills.get(colour);
      for (const tri of THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(...p)), [])) {
        for (const i of tri) coords.push(...pts[i], z);
      }
      if (rim) line(rim, z, [...pts, pts[0]]);
    };
    const finish = () => {
      for (const [colour, coords] of fills) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(coords, 3));
        group.add(new THREE.Mesh(geometry, wash(colour)));
      }
      for (const [colour, coords] of strokes) group.add(lines(coords, nib(colour), { sub: 0 }));
      return group;
    };
    return { line, shape, finish };
  };

  // Paint only the sky behind the existing planet, clouds and stars. A waterline
  // the same colour as the sky above it makes one unbroken field for the stars.
  const horizon = (parent, [top, mid, low, sea], starry) => {
    const tone = name => ({ value: tint({ color: new THREE.Color() }, name).color });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthWrite: false, depthTest: false,
      uniforms: { topTone: tone(top), midTone: tone(mid), lowTone: tone(low) },
      vertexShader: `
        varying float vHeight;
        void main() {
          float water = -projectionMatrix[2][1];
          vHeight = (position.y - water) / (1.0 - water);
          gl_Position = vec4(position.xy, 1.0, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 topTone, midTone, lowTone;
        varying float vHeight;
        void main() {
          vec3 tone = mix(lowTone, midTone, smoothstep(0.0, 0.55, vHeight));
          gl_FragColor = vec4(mix(tone, topTone, smoothstep(0.5, 1.0, vHeight)), 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    sky.visible = !kit.editing;   // leave the top-down map on its usual paper
    sky.frustumCulled = false;
    sky.renderOrder = -20;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(SEA.reach * 2, SEA.reach * 2), wash(sea));
    water.rotation.x = -Math.PI / 2;
    water.position.y = SEA.y;
    water.visible = !starry;   // the whole sky reaches underneath the whale in the last sea
    parent.add(sky, water);
  };

  const ripples = [];
  for (let i = 0; i < SEA.ripples; i++) {
    const z = 20 - hash(i, 2, 11) * 195, x = (hash(i, 2, 19) * 2 - 1) * (37 + Math.abs(z));
    const w = 0.5 + hash(i, 3, 5) * (2.1 + Math.abs(z) * 0.07);
    ripples.push(x, SEA.y + 0.08, z, x + w, SEA.y + 0.08, z - 0.05);
  }
  const foam = lines(ripples, inkLine(FOAM, 1.7, { opacity: 0.62, wob: 0.4, over: 0 }), { sub: 0 });
  g.add(foam);

  // A low sun crossed by sheets of gold and a long skein of birds.
  const evening = (parent) => {
    const { x, y, z, radius: r, rays } = SUNSET;
    const disc = layer(parent), canyons = layer(parent);
    disc.shape(GILT, z - 1, arc(x, y, r * 1.14, r * 1.14, 96));
    disc.shape(LIGHT, z, arc(x, y, r, r, 96), "rose");
    disc.line(LIGHT, z, arc(x, y, r * 1.21, r * 1.21, 64, -0.5, 4));
    for (let i = 0; i < rays; i++) {
      const a = i / rays * Math.PI, ray = k => [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k];
      disc.line(LIGHT, z, [ray(1.17), ray(i % 3 ? 1.24 : 1.34)]);
    }
    for (let i = 0; i < 13; i++) {
      const u = -135 + i * 22 + hash(i, 2, 8) * 18, h = 6 + hash(i, 31, 1) * 26;
      const w = 12 + hash(i, 3, 5) * 42;
      disc.shape(i % 3 ? "rose" : GILT, z + 4 + i * 0.1, [[u, h], [u + w, h], [u + w * 0.8, h + 0.7], [u + w * 0.3, h + 1.1], [u + w * 0.25, h + 0.5]]);
      disc.line(LIGHT, z + 6, [[u + w * 0.45, h - 0.86], [u + w * 0.96, h - 0.86]]);
    }
    for (let i = 0; i < 18; i++) {
      const u = -148 + i * 17, w = 4 + hash(i, 13, 9) * 12, h = 2 + hash(i, 11, 12) * 15;
      const depth = -135 + i * 0.5;
      canyons.shape("rose", depth, [[u - 3, -5], [u + 1, h], [u + w, h - 0.7], [u + w + 6, -5]], "peach");
      canyons.shape(ROCK, depth + 0.1, [[u + w * 0.63, -5], [u + w * 0.65, h - 0.5], [u + w, h - 0.7], [u + w + 6, -5]]);
    }
    // Each bird banks a little differently. Give the outer wing the longer
    // stroke and let the tip follow an instant after the elbow.
    const birds = new THREE.Mesh(new THREE.BufferGeometry(), wash(BARK));
    const wing = new THREE.BufferAttribute(new Float32Array(BIRDS.count * 8 * 3), 3), index = [];
    const flock = Array.from({ length: BIRDS.count }, (_, i) => {
      const o = 8 * i;
      for (let k = 0; k < 6; k++) index.push(o + k, o + k + 1, o + k + 2);
      return { x: -19 + i * 2.8, y: 26 - Math.abs(i - 6) * 1.26 + hash(i, 0, 3) * 2, w: 1.2 + hash(4, i, 5) };
    });
    birds.geometry.setAttribute("position", wing);
    birds.geometry.setIndex(index);
    parent.add(birds);
    const sun = disc.finish(), bank = canyons.finish();
    return t => {
      sun.position.y = 1.2 * Math.sin(t * SLOW.wind);
      bank.position.x = 7 * Math.sin(t * SLOW.pass);
      birds.position.set(BIRDS.width * Math.sin(t * SLOW.wind), 3 * Math.sin(t * SLOW.roll), BIRDS.depth);
      for (let i = 0; i < flock.length; i++) {
        const { x, y, w } = flock[i], k = i * 8;
        const beat = t * BIRDS.beat + 2.1 * i, elbow = Math.sin(beat) * 0.3, tip = Math.sin(beat - 0.55) * 0.76;
        wing.setXYZ(k, x - w, y + 0.24 + tip, -0.3);
        wing.setXYZ(k + 1, x - w * 0.43, y + 0.39 + elbow, 0);
        wing.setXYZ(k + 2, x - w * 0.39, y + 0.12 + elbow, 0);
        wing.setXYZ(k + 3, x, y + 0.1, 0);
        wing.setXYZ(k + 4, x, y - 0.33, 0.3);
        wing.setXYZ(k + 5, x + w * 0.38, y + 0.58 + elbow, 0.2);
        wing.setXYZ(k + 6, x + w * 0.44, y + 0.27 + elbow, 0.2);
        wing.setXYZ(k + 7, x + w, y + 0.61 + tip, -0.25);
      }
      wing.needsUpdate = true;
    };
  };

  // Strands of root hang in the open air below the green rafts.
  const forest = parent => {
    const grove = layer(parent), near = layer(parent);
    const tree = (art, x, y, z, scale, far) => {
      const turn = hash(x, y, 28) < 0.5 ? -1 : 1, spread = 0.76 + hash(x, 6, 8) * 0.51;
      const bend = 0.28 * Math.sin(x * 13);
      const pt = (u, v) => [x + scale * (turn * spread * u + bend * v), y + scale * v];
      const draw = (col, depth, pts, rim) => art.shape(col, z + depth, pts.map(([u, v]) => pt(u, v)), rim);
      const trunk = far ? LEAF_FAR : BARK, green = far ? LEAF_FAR : LEAF;
      // The roots curl before they tuck back into the bole.
      for (let i = -3; i <= 3; i++) {
        const h = 4 + 9 * hash(i, x, y);
        const strand = Array.from({ length: far ? 5 : 14 }, (_, k) => {
          const p = k / (far ? 4 : 13);
          return pt(i * (1.36 - 0.42 * p) + Math.sin(p * 7 + i) * p * 0.76 + 2.8 * p * p, -p * h);
        });
        art.line(trunk, z + 0.1, strand);
        if (!far && i % 2) {
          art.shape(GILT, z + 0.2, arc(...strand.at(-1), 0.24 * scale, 0.49 * scale, 9), BARK);
          const [a, b] = strand[8];
          art.line(trunk, z + 0.1, [[a, b], [a + 0.5 * scale, b - 1.4 * scale], [a - 0.4 * scale, b - 2 * scale]]);
        }
      }
      draw(trunk, 0, [[-7, 0], [-4.6, 1.4], [-1.4, 1.9], [-0.71, 3.7], [-0.26, 6.3], [-0.32, 8.6], [-0.6, 10.1], [-5.7, 14], [-1.6, 11.6],
        [-2.7, 17], [0.24, 11.3], [0.7, 8.6], [3.7, 10.9], [6.2, 16], [5.1, 10.8], [9, 12.6], [1.3, 7.3], [1.28, 4.65], [1.6, 2.9],
        [1.8, 2.1], [5.6, 1.5], [7, 0.6], [4.4, -0.85], [2, -1.6], [0.7, -3.2], [-3, -1.1], [-4.6, -1.4]]);
      if (!far) {
        draw(LEAF_TIP, 0.2, [[-7, 0], [-5, 1.6], [-3, 1.9], [-1.6, 1.6], [-0.8, 3.2], [-1.1, 0.8], [2, 1], [2.4, 2.5], [4.5, 1.8], [6.7, 0.6], [2, 0.42], [-3.6, 0.25]]);
        draw(BARK, -0.1, [[0, 5], [-2, 8.1], [-4.3, 9.2], [-5.3, 13], [-3.8, 9.7], [-1.6, 8.9], [0.72, 6.5]]);
        draw(BARK, -0.1, [[3.5, 10.2], [6.9, 10.3], [8.6, 11.6], [8.2, 10], [4.1, 9.7]]);
        art.line("peach", z + 0.2, [[-2.8, 0.7], [-1.4, 1.6], [0.2, 6.7], [0, 9.4], [-0.53, 10.6]].map(p => pt(...p)));
      }
      // A low scalloped underside, then the crowns that catch the light.
      const heads = [[-6, 14, 5.2], [6, 15, 5.4], [-2, 18, 8.3], [3.2, 19, 6.4]];
      if (far) heads.splice(2, 2, [-1, 17, 7.3]);
      for (const [j, [u, v, radius]] of heads.entries()) {
        const r = radius * (0.84 + hash(x, 4, j) * 0.42), tilt = 0.55 + hash(x, 7, j) * 0.2;
        const n = far ? 18 : 64;
        const contour = Array.from({ length: n }, (_, k) => {
          const a = k / n * TAU, out = r * (0.91 + 0.085 * Math.abs(Math.cos(a * 6 + j * 2 + x)) + 0.046 * Math.sin(3 * a + j));
          return [u + Math.cos(a) * out, v + Math.sin(a) * out * tilt];
        });
        const front = 0.24 + j * 0.26;
        draw(green, front, contour, far ? null : BARK);
        if (far) continue;
        draw(LEAF_TIP, front + 0.1, [...contour.slice(4, 36), [u - 0.73 * r, v - 0.1 * r], [u - 0.59 * r, v + 0.03 * r], [u - 0.31 * r, v + 0.08 * r], [u - 0.16 * r, v + 0.01 * r], [u - 0.01 * r, v + 0.17 * r], [u + 0.14 * r, v + 0.2 * r], [u + 0.23 * r, v + 0.13 * r], [u + 0.44 * r, v + 0.31 * r]]);
        for (let i = -2; i < 3; i++) {
          const [a, b] = pt(u + i * r * 0.28, v + r * (hash(i, j, x) * 0.52 - 0.33));
          art.shape(GILT, z + front + 0.14, arc(a, b, 0.19 * scale, 0.23 * scale, 8));
          art.line(BARK, z + front + 0.15, [[a, b + scale * 0.22], [a - scale * 0.19, b + scale * 0.63]]);
        }
      }
    };
    for (let i = -7; i <= 7; i++) tree(grove, 27 * i + 6, hash(i, 0, 7) * 16, -196 + 3 * i, 0.56 + hash(1, i, 7) * 0.79, true);
    for (const place of [[-94, 6, -100, 1.3], [-57, 12, -123, 1.55], [-12, 31, -137, 1.55], [23, 16, -121, 0.78], [56, 9, -112, 1.33], [103, 22, -124, 1.24]]) {
      tree(near, ...place, false);
    }
    const back = grove.finish(), wood = near.finish();
    return t => {
      back.position.x = Math.sin(t * SLOW.wind) * 5;
      wood.position.set(Math.sin(t * SLOW.pass) * 8, Math.sin(t * SLOW.roll) * 1.6, 0);
    };
  };

  // A fork in the clouds touches a broken bell tower. The bolt stays drawn
  // on the page, with narrow curtains of rain crossing it instead of flashes.
  const storm = parent => {
    const wall = layer(parent), squall = layer(parent);
    const tower = (x, z, h, w, lean) => {
      const corners = pts => pts.map(([u, v]) => [x + w * u + lean * v, v]);
      const draw = (col, depth, pts, rim) => wall.shape(col, z + depth, corners(pts), rim);
      draw(SLATE, 0, [[-1, -6], [1.32, -6], [1.32, h - 5], [0.98, h - 3.2], [0.8, h - 3.7], [-1, h - 4]], "ink");
      draw(ROCK, 0.1, [[-1, -5], [-1, h], [-0.62, h - 1], [-0.39, h - 4], [-0.4, h - 7], [0.26, h - 7], [0.26, h - 4], [0.56, h - 4.7], [0.9, h - 2], [0.9, -5]], "ink");
      for (let at = h - 9; at > -2; at -= 12) {
        draw(RAIN, 0.23, [[-1.1, at], [0.98, at], [0.98, at + 0.68], [-1.1, at + 0.68]]);
        for (const mid of (w > 7 ? [-0.73, -0.28, 0.17, 0.61] : [-0.61, -0.07, 0.47])) {
          draw(SLATE, 0.24, [[mid - 0.16, at - 9], [mid - 0.16, at - 3], [mid, at - 1.7], [mid + 0.16, at - 3], [mid + 0.16, at - 9]], RAIN);
          if (hash(x, Math.round(mid * 10), at) > 0.69) draw(GILT, 0.3, [[mid - 0.12, at - 6], [mid - 0.12, at - 3], [mid, at - 2], [mid + 0.12, at - 3], [mid + 0.12, at - 6]]);
        }
        for (let i = 0; i < 7; i++) wall.line(ROCK, z + 0.15, corners([[0.96, at - 1.3 * i - 2], [1.24, at - 1.3 * i]]));
      }
      wall.line(RAIN, z + 0.35, corners([[-0.63, h - 1], [-0.73, h - 4.8], [-0.52, h - 5.3], [-0.73, h - 8.4]]));
      if (lean < 0) draw(RAIN, 0.21, [[0.56, h - 5], [0.83, h + 2.1], [1.06, h + 2.1], [0.96, h - 6]]);
      draw(ROCK, 0.15, [[-0.31, h + 1], [-0.43, h + 4], [0.15, h + 3.6], [0.42, h + 2.8], [0.22, h - 0.27]], "ink");
    };
    for (const place of [[-89, -112, 23, 8, 0.09], [-62, -157, 17, 7, -0.17], [-36, -125, 38, 6, 0.18], [18, -143, 24, 8, -0.22], [49, -132, 26, 6, -0.13], [82, -143, 35, 7, 0.08]]) tower(...place);
    for (const [i, [x, h, w]] of [[-91, 48, 86], [-24, 49, 45], [31, 40, 54], [93, 42, 63]].entries()) {
      const z = -162 + i;
      const cloud = [[-1, 0], [-0.92, 0.4], [-0.76, 0.4], [-0.64, 0.71], [-0.35, 0.77], [-0.29, 1], [-0.15, 1.1], [0.02, 0.86], [0.32, 0.81], [0.46, 0.45], [0.81, 0.4], [1, 0.06], [0.54, 0.04], [0.34, -0.26], [-0.24, -0.26], [-0.53, 0]];
      squall.shape(ROCK, z, cloud.map(([u, v]) => [x + w * u, h + 12 * v]), SLATE);
      squall.shape(SLATE, z + 0.1, cloud.slice(9).concat([[-0.79, 0], [-0.36, 0.25], [0.02, 0.15], [0.28, 0.34]]).map(([u, v]) => [x + w * u, h + 12 * v]));
      squall.line(FOAM, z + 0.2, [[x - 0.55 * w, h + 1], [x - 0.14 * w, h + 1]]);
    }
    const bolt = [[-19, 47], [-13, 39], [-17, 40], [-8, 29], [-18, 30], [-15.6, 26], [-17, 26.4], [-9, 17], [-20, 28], [-18.4, 27.8], [-22, 32], [-12, 31], [-20, 42], [-16, 41], [-22, 47]];
    squall.shape(LIGHT, -155, bolt, FOAM);
    squall.line(FOAM, -155, [[-13, 34], [-6, 36], [-1, 33], [3, 34]]);
    squall.line(FOAM, -155, [[-18, 30], [-21, 28], [-19, 23], [-23, 20]]);
    // Repeat the strokes one fall above and below, so they wrap without jumping.
    const marks = [], d = DROPS;
    for (let i = 0; i < d.count; i++) {
      const x = (hash(i, 1, 1) - 0.5) * 215, y = hash(i, 4, 3) * d.fall, h = 0.74 + hash(i, 2, 1) * 2.8;
      const z = -154 + hash(i, 5, 6) * 51;
      for (let j = -1; j <= 4; j++) {
        const a = x - d.slant * j * d.fall, b = y + j * d.fall;
        marks.push(a, b, z, a + d.slant * h, b - h, z);
      }
    }
    const rain = lines(marks, inkLine(RAIN, 1.9, { over: 0, wob: 0.04, opacity: 0.75 }), { sub: 0 });
    parent.add(rain);
    const town = wall.finish(), clouds = squall.finish();
    return t => {
      const drop = t * d.speed % d.fall;
      rain.position.set(d.slant * drop, -drop, 0);
      clouds.position.set(7 + Math.sin(t * SLOW.wind) * 6, 3, 0);
      town.position.x = Math.sin(t * SLOW.pass) * 4;
    };
  };

  // A little chart of the traveller's discoveries drawn twice, once in each
  // half of the sky. A ship, a bird and the door in the mountain.
  const stars = parent => {
    const chart = layer(parent), dust = layer(parent), s = STARS;
    const glint = (art, x, y, z, k, col) => {
      const pts = [[0, 1.6], [0.2, 0.23], [1, 0], [0.2, -0.23], [0, -1.6], [-0.2, -0.23], [-1, 0], [-0.2, 0.23]];
      art.shape(col, z, pts.map(([u, v]) => [x + u * k, y + v * k]));
    };
    for (const side of [-1, 1]) {
      for (let i = 0; i < s.count; i++) {
        const x = (hash(i, 4, 13) * 2 - 1) * s.across, y = 2.4 + side * hash(i, 6, 5) * s.high;
        const r = 0.11 + 0.31 * Math.pow(hash(i, 55, 7), 2);
        if (i % 7) dust.shape(FOAM, s.far, arc(x, y, r, r, 6));
        else glint(dust, x, y, s.far, r * 2.6, LIGHT);
      }
      const constellation = pts => {
        const nodes = pts.map(([x, y]) => [x, 2.4 + side * y]);
        chart.line(FOAM, -122, nodes);
        for (const [i, [x, y]] of nodes.entries()) {
          glint(chart, x, y, -121, i === 0 ? 2 : 1, i % 2 ? FOAM : LIGHT);
          if (!i) chart.line(LIGHT, -121, arc(x, y, 2.5, 2.5, 24, 0, TAU - 0.08));
        }
      };
      constellation([[-12, 49], [-10, 31], [-22, 32], [-12, 49], [3, 32], [-10, 31], [-9, 27], [9, 29], [2, 22], [-19, 21], [-28, 27], [-9, 27]]);
      constellation([[54, 23], [43, 26], [38, 32], [34, 28], [20, 24], [37, 22], [43, 26]]);
      constellation([[-76, 27], [-63, 39], [-51, 31], [-46, 17], [-70, 13], [-76, 27]]);
    }
    const marks = dust.finish(), boat = chart.finish();
    // Planet at 5400, clouds at 5800. Carry the grains of light as far as
    // the space between them, so none of them strays onto the planet's face.
    const reach = s.behind / (15 - s.far);
    marks.scale.set(reach, reach, 1);
    marks.position.set(0, -2.4 * reach, -s.behind - s.far);
    return t => {
      marks.position.x = 2 * marks.scale.x * Math.sin(t * SLOW.wind);
      boat.position.x = 6 * Math.sin(t * SLOW.pass);
    };
  };

  const seas = [evening, forest, storm, stars].map((draw, i) => {
    const group = new THREE.Group();
    g.add(group);
    horizon(group, SKY[i], i === 3);
    return { group, drift: draw(group) };
  });
  return {
    frame: (t, x, z, region = 0) => {
      const time = reduceMotion ? 0 : t;
      for (let i = 0; i < seas.length; i++) seas[i].group.visible = i === region;
      const view = seas[region];
      view.group.position.set(x * 0.7, 0, z * 0.78);
      view.drift(time);
      foam.position.x = Math.sin(time * SEA.drift);
    },
  };
};
