/* ------------------------------------------------------------------
   FLOWER — a little wilted flower near where the game begins.

   It hangs its brown head until you click it by day: the walker goes
   to it, and it stands up, turns green, opens its petals and from then
   on moves a little in the wind. Visited at night it only stirs and
   sinks back. The game remembers that it bloomed.

   Drawn like everything else: flat colours and pen lines. The stem is
   one stroke that is bent anew every frame; the petals and leaves are
   small flat shapes with a fine outline.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const SEGS = 8, SEG = 0.105;   // the stem: how many pieces, and how long each is
// how far each piece bends on from the one below (radians): hanging over when wilted, nearly straight in bloom
const WILT = [0.02, 0.04, 0.08, 0.2, 0.42, 0.55, 0.5, 0.4];
const BLOOM = [0.04, 0.03, 0.02, 0, -0.02, -0.03, -0.02, -0.02];
const PETALS = 7;
const STEM_W = 2.7;              // how heavy the stem is drawn (its shadow is drawn as heavy)
const SHADE_Y = 0.025;           // how far above the ground the stem's shadow is drawn
const SIZE = 1.25;              // the whole flower, larger or smaller
const STIR = { time: 2.6, up: 0.26 };   // visited at night it only stirs: for this many seconds, rising this far toward the bloom (0 wilted .. 1 open) and sinking back
const BLOOM_TIME = 5;          // seconds from the first stir to the open flower
const WIND_CALM = 0.6, WIND_GUST = 1.6;   // how much the flower in bloom moves in calm air, and how much the hardest gust adds (1 = as it moved before there was wind)
/* colours: [wilted by day, wilted by night, in bloom by day, in bloom by night] */
const STEM = ["#7a5a3c", "#8d7a72", "#5f8f58", "#7fb39a"];
const LEAF = ["#a5855c", "#6f6068", "#8fbf7a", "#4f8a7c"];
const PETAL = ["#9a7350", "#6a5a66", "#ec6f6a", "#d0668f"];
const HEART = ["#6e5238", "#51465a", "#f6cf6a", "#ffd98a"];

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeFlower = (kit) => {
  const { scene, pen, inkLine, lines, figureShadow, SUN, SHADOW_FILL, progress, reduceMotion, wind: air } = kit;
  const group = new THREE.Group();
  group.rotation.y = -0.45;   // it hangs over to the right, a little toward you
  group.scale.setScalar(SIZE);
  scene.add(group);

  // its colours are its own: they follow the bloom as well as day and night
  const coloured = [];
  const colour = (mat, set) => { coloured.push({ mat, c: set.map(c => new THREE.Color(c)) }); return mat; };
  const fill = (set) => colour(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), set);
  const fine = inkLine("ink", 1.15, { over: 0, wob: 0.25 });

  // a pointed leaf shape standing on its base, with its outline
  const blade = (len, wide, mat, line = fine) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.quadraticCurveTo(wide, len * 0.45, 0, len); s.quadraticCurveTo(-wide, len * 0.45, 0, 0);
    const pts = s.getPoints(6), segs = [];
    for (let i = 0; i + 1 < pts.length; i++) segs.push(pts[i].x, pts[i].y, 0, pts[i + 1].x, pts[i + 1].y, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 6), mat);
    m.add(lines(segs, line));
    return m;
  };

  // the stem: one stroke, re-set every frame
  const stemSegs = new Array(SEGS * 6).fill(0);
  const stem = lines(stemSegs.map((_, i) => (i % 3 === 1 ? Math.floor(i / 3) : 0)), colour(pen.strokeMat({ width: STEM_W, over: 0, wob: 0.2 }), STEM), { sub: 0 });
  group.add(stem);

  // two leaves on the stem, one to each side
  const leafMat = fill(LEAF);
  const leaves = [{ on: 2, side: -1 }, { on: 4, side: 1 }].map(l => { const m = blade(0.26, 0.075, leafMat); group.add(m); return { ...l, m }; });

  // the head: petals around a small heart. Each petal folds up along the stem (a closed, shrivelled bud) or lies open
  const head = new THREE.Group();
  group.add(head);
  const petalMat = fill(PETAL), petalLine = inkLine("ink", 1.15, { over: 0, wob: 0.25 });   // the bud's lines are faint: folded together they would make a blot
  const petals = [];
  for (let i = 0; i < PETALS; i++) {
    const spin = new THREE.Group();
    spin.rotation.y = (i / PETALS) * Math.PI * 2;
    const p = blade(0.21, 0.1, petalMat, petalLine);
    spin.add(p);
    head.add(spin);
    petals.push(p);
  }
  const heart = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), fill(HEART));
  heart.rotation.x = -Math.PI / 2;
  heart.position.y = 0.012;
  heart.material.polygonOffsetFactor = heart.material.polygonOffsetUnits = -1;   // on top of the petals
  heart.add(lines(kit.circleSegs(0.06, 0.06, 12), fine));
  head.add(heart);

  // its shadow follows the sun and the flower itself: the leaves, the petals and the heart are laid on the ground in their
  // own shapes, and the stem's shadow is one more stroke, re-set every frame like the stem
  figureShadow([...leaves.map(l => l.m), ...petals, heart], group.position);
  const shadeSegs = new Array(SEGS * 6).fill(0), spot = new THREE.Vector3();
  const stemShade = lines(shadeSegs.map((_, i) => (i % 3 === 0 ? Math.floor(i / 3) : 0)), inkLine("ochre-dk", STEM_W, { over: 0, wob: 0.2, opacity: SHADOW_FILL.opacity }), { sub: 0 });
  stemShade.renderOrder = -0.8;   // with the other shadows, under every line
  scene.add(stemShade);

  // what the pointer hits: more room than the thin drawing itself
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.3, 8));
  mesh.position.y = 0.65;
  mesh.visible = false;
  mesh.userData.flower = true;
  group.add(mesh);

  const saved = progress.flower;
  let k = saved && saved.bloomed ? 1 : 0, waking = k > 0;   // k: 0 wilted .. 1 in bloom
  let stir = 0;   // seconds left of a stir (a visit at night)
  const tmp = new THREE.Color(), tmp2 = new THREE.Color();
  const pose = (t) => {
    const up = smooth(k / 0.6), green = smooth((k - 0.1) / 0.6), open = smooth((k - 0.45) / 0.55);
    const night = pen.shared.uPenNight.value, wind = reduceMotion ? 0 : up * (WIND_CALM + air.force * WIND_GUST);
    for (const { mat, c } of coloured) mat.color.copy(tmp.lerpColors(c[0], c[2], green)).lerp(tmp2.lerpColors(c[1], c[3], green), night);
    // the stem, piece by piece from the ground up
    let x = 0, y = 0, a = 0;
    const at = [[0, 0, 0]];
    for (let i = 0; i < SEGS; i++) {
      const sway = wind * (Math.sin(t * 1.5 + i * 0.35) * 0.02 + Math.sin(t * 0.63 + 1.3) * 0.014) * ((i + 1) / SEGS);
      a += THREE.MathUtils.lerp(WILT[i], BLOOM[i], up) + sway;
      stemSegs[i * 6] = x; stemSegs[i * 6 + 1] = y; stemSegs[i * 6 + 2] = 0;
      x += Math.sin(a) * SEG; y += Math.cos(a) * SEG;
      stemSegs[i * 6 + 3] = x; stemSegs[i * 6 + 4] = y; stemSegs[i * 6 + 5] = 0;
      at.push([x, y, a]);
    }
    pen.setSegs(stem, stemSegs);
    // the leaves hang down when wilted and lift when it lives
    for (const l of leaves) {
      const [lx, ly, la] = at[l.on];
      l.m.position.set(lx, ly, 0);
      l.m.rotation.z = -la - l.side * (THREE.MathUtils.lerp(2.55, 1.05, up) + wind * Math.sin(t * 1.7 + l.on) * 0.06);
      l.m.scale.setScalar(THREE.MathUtils.lerp(0.72, 1, green));
    }
    // the head sits on the end of the stem; in bloom it turns its face toward you
    head.position.set(x, y, 0);
    head.rotation.set(open * 0.95, 0, -a);
    head.scale.setScalar(THREE.MathUtils.lerp(0.62, 1, open));
    petals.forEach((p, i) => {
      p.rotation.x = THREE.MathUtils.lerp(0.22 + (i % 3) * 0.07, 1.32, open) + wind * open * Math.sin(t * 2.1 + i * 1.7) * 0.03;
    });
    heart.scale.setScalar(THREE.MathUtils.lerp(0.35, 1, open));
    petalLine.opacity = THREE.MathUtils.lerp(0.3, 1, open);
    // the stem's shadow: each point of the stem, carried along the ground by the sun as far as it stands high
    at.forEach(([px, py], i) => {
      spot.set(px, py, 0).applyMatrix4(group.matrixWorld);
      const sx = spot.x + spot.y * SUN[0], sz = spot.z + spot.y * SUN[1];
      if (i < SEGS) { shadeSegs[i * 6] = sx; shadeSegs[i * 6 + 1] = SHADE_Y; shadeSegs[i * 6 + 2] = sz; }
      if (i > 0) { shadeSegs[i * 6 - 3] = sx; shadeSegs[i * 6 - 2] = SHADE_Y; shadeSegs[i * 6 - 1] = sz; }
    });
    pen.setSegs(stemShade, shadeSegs);
    stemShade.material.opacity = SHADOW_FILL.opacity * pen.shared.uPenShade.value;   // it pales with the other shadows when the sun is low
  };

  const at = { x: 0, z: 0 };
  return {
    mesh, at,
    place: (x, z) => { at.x = x; at.z = z; group.position.set(x, 0, z); group.updateMatrixWorld(true); pose(0); },
    // a visit: by day it comes into bloom for good; at night it only stirs (STIR), so the day has to be turned first
    bloom: () => { if (waking) return; if (pen.shared.uPenNight.value > 0.5) stir = STIR.time; else { waking = true; stir = 0; } },
    bloomed: () => waking,
    frame: (dt, t) => {
      if (waking && k < 1) k = Math.min(1, k + dt / (reduceMotion ? 1.2 : BLOOM_TIME));
      else if (!waking && (stir > 0 || k > 0)) {
        stir = Math.max(0, stir - dt);
        // lifted a little and let down again; with reduced motion it is simply a little lifted for that time
        k = stir <= 0 ? 0 : STIR.up * (reduceMotion ? 1 : Math.sin(Math.PI * (1 - stir / STIR.time)));
      }
      pose(t);
    },
  };
};
