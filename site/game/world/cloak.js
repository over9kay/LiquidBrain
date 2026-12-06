/* ------------------------------------------------------------------
   CLOAK — Ajal's empty cloak, on the plain underneath.

   Down the stairs under his place (world/underside.js) nobody stands
   under the dry tree's roots. His cloak lies there instead, fallen in
   a heap, and beside it lies his face: the pale round from his
   hood, leaning back, with its one hand on the hour it really is
   where the visitor sits. Every little while the hand gives a tick
   the wrong way and creeps back (with reduced motion it stays still).

   Most of the time the cloak is only a shadow: a dark shape on the
   ground with no edge to it. The wanderer can kneel at it, and its
   hand goes through. Set the dial in the mountain to his hour, the
   hour his face shows, and the cloak is cloth (scene.js, "the empty
   cloak"; a tree in full leaf does it too). Then a click on it is the
   end of the game: the wanderer lifts the cloak, it falls over the red
   hood to the ground, and the wanderer is gone into it. Only the tail
   of the red scarf still shows. wear() draws that cloak, standing.

   What happens around it (the kneeling, the wanderer coming apart,
   the white page) is scene.js's; this file only draws the cloak, the
   face and the cloak as it is worn.
------------------------------------------------------------------- */
import * as THREE from "three";
import { CLOAK, CLOAK_SHADE, BONE, SCARF_RED, CLOAK_HALF, SCARF_TAIL } from "./ajal.js";

/* tweak freely */
const LIES = { dx: -4.2, dz: 0.4, size: 1.1 };   // where the cloak lies, measured from the dry tree's place above (the trunk's middle): how far east and south, and its size (his, SCALE in ajal.js)
// the heap the cloak lies in, as the lens sees it: low and wide, the hood a lump on its left (x: across, y: up, in his measures)
const HEAP = [[-1, 0], [-0.95, 0.18], [-0.8, 0.38], [-0.64, 0.56], [-0.46, 0.69], [-0.28, 0.67], [-0.16, 0.53], [0.05, 0.45], [0.35, 0.41], [0.62, 0.32], [0.86, 0.17], [1.05, 0]];
const HOOD = { at: [-0.44, 0.5], size: [0.13, 0.11] };   // the empty opening of its hood: where its middle is, half its width and height
const SHADOW = { opacity: 0.55 };   // the cloak as a shadow: how dark it is (0..1)
const FOLDS = 5;                    // the cloth has this many folds drawn along it
const EDGE = 1.9;                   // the pen for the cloth's outline, in pixels at full weight
const FOLD_PEN = 1.1;               // and for its folds
const FACE = { dx: -1.9, dz: 0.9, size: [0.36, 0.46], lean: 0.75, rim: 1.4, hand: 0.74, pen: 1.6 };   // his face: where it lies from the cloak's middle (east, south), half its width and height, how far it leans back from upright (radians: a quarter turn would lay it flat), the pen for its rim, how far its hand reaches toward the rim, and the hand's pen
const TICK = { every: 2.6, back: 0.35, quick: 0.12, slow: 1.1 };   // the hand's tick the wrong way: every this many seconds it jumps back this far (radians) in this many seconds, and creeps forward again in this many
const STAND = [0.55, 0.75];         // the wanderer kneels this far east of the heap's middle and south of it
const WEAR = { size: 0.66, lift: 1.7, ahead: 0.75, hood: [0.2, 0.27], hoodAt: 2.9 };   // the cloak as it is worn: its size against his (the wanderer is smaller), how high above the ground it is lifted before it falls, how far in front of the wanderer's middle it hangs (so that it covers it), and the dark opening of its hood: half its width and height, and how high its middle is
const PAINT = { cloak: 0, lines: 0.01 };   // the worn cloak is painted after the pieces of the wanderer that are drawn into it (unravel.js paints those at -0.05), so that they vanish in it

export const makeCloak = (kit) => {
  const { scene, flat, inkLine, lines, editable, tree, reduceMotion, OUTLINE, FINE, SHADE_INK } = kit;
  const both = (half) => [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])];   // a right half, mirrored into a whole outline
  const OUTLINE_PTS = both(CLOAK_HALF);
  const shape = (pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
  const loop = (pts, z = 0) => pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length]; return [p[0], p[1], z, q[0], q[1], z]; });
  const oval = (rx, ry, n = 28) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * rx, Math.sin(i / n * Math.PI * 2) * ry]);
  const L = LIES, at = { x: tree.x + L.dx, z: tree.z + L.dz };

  /* ---------- the cloak on the ground: fallen in a heap, its empty hood on top ---------- */
  // drawn flat and facing the lens, as he was: a thing lying flat on the ground would be only a line from where the lens looks
  const g = new THREE.Group();
  g.position.set(at.x, 0, at.z);
  g.scale.setScalar(L.size);
  scene.add(g);
  const shadow = new THREE.Mesh(shape(HEAP), flat(CLOAK_SHADE, { transparent: true, opacity: SHADOW.opacity, depthWrite: false }));
  const cloth = new THREE.Group();
  cloth.add(new THREE.Mesh(shape(HEAP), flat(CLOAK)));
  // its folds: lines that run from the top of the heap down to the ground and spread as they go
  const folds = [];
  for (let i = 0; i < FOLDS; i++) {
    const k = (i + 0.5) / FOLDS;
    folds.push(-0.2 + k * 0.9, 0.5 - k * 0.22, 0.006, -0.55 + k * 1.5, 0.04, 0.006);
  }
  // the opening of the hood, empty
  const opening = new THREE.Mesh(shape(oval(...HOOD.size)), flat(CLOAK_SHADE));
  opening.position.set(...HOOD.at, 0.004);
  cloth.add(opening, lines(folds, inkLine("ink", FOLD_PEN, FINE)), lines(loop(HEAP, 0.008), inkLine("ink", EDGE, OUTLINE)));
  g.add(shadow, cloth);

  /* ---------- his face beside it, leaning back ---------- */
  const face = new THREE.Group();
  face.position.set(at.x + FACE.dx, 0.02, at.z + FACE.dz);
  face.rotation.x = -FACE.lean;
  const round = oval(...FACE.size);
  const disc = new THREE.Mesh(shape(round), flat(BONE));
  disc.position.y = FACE.size[1];
  disc.add(lines(loop(round, 0.004), inkLine(SHADE_INK, FACE.rim, { over: 0, wob: 0.4 })));
  const hand = new THREE.Group();
  hand.add(lines([0, 0, 0.008, 0, FACE.size[1] * FACE.hand, 0.008], inkLine(SHADE_INK, FACE.pen, { over: 0, wob: 0 })));
  disc.add(hand);
  face.add(disc);
  scene.add(face);

  // what a click lands on: an unseen box over the cloak, and one over the face
  const wide = (HEAP[HEAP.length - 1][0] - HEAP[0][0]), high = Math.max(...HEAP.map(p => p[1]));
  const hitBox = (w, h, d, parent, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
    m.position.y = y;
    m.userData.cloak = true;
    parent.add(m);
    return m;
  };
  const meshes = [hitBox(wide, high, 0.4, g, high / 2), hitBox(FACE.size[0] * 2.4, FACE.size[1] * 2.4, 0.3, face, FACE.size[1])];
  const middle = new THREE.Vector3(at.x, 0, at.z);
  editable({ id: "cloak-below", label: "Ajal's cloak on the plain underneath (it follows the dry tree)", x: at.x, z: at.z, rot: 0, size: [wide * L.size, high * L.size, 0.4], can: "" });   // lists it in the local map editor; it is moved by moving the tree

  /* ---------- the cloak as it is worn: standing, over the wanderer ---------- */
  const worn = new THREE.Group(), figure = new THREE.Group();
  const late = { polygonOffset: false, transparent: true };
  const painted = (m, when) => { m.renderOrder = when; return m; };
  figure.add(painted(new THREE.Mesh(shape(OUTLINE_PTS), flat(CLOAK, late)), PAINT.cloak));
  const hood = painted(new THREE.Mesh(shape(oval(...WEAR.hood)), flat(CLOAK_SHADE, late)), PAINT.cloak + 0.001);
  hood.position.set(0, WEAR.hoodAt, 0.006);
  const tail = painted(new THREE.Mesh(shape(SCARF_TAIL), flat(SCARF_RED, late)), PAINT.cloak + 0.002);
  tail.position.z = 0.012;
  figure.add(hood, tail, painted(lines([...loop(OUTLINE_PTS, 0.01), ...loop(SCARF_TAIL, 0.016)], inkLine("ink", EDGE, OUTLINE)), PAINT.lines));
  figure.scale.setScalar(WEAR.size);
  worn.add(figure);
  worn.visible = false;
  scene.add(worn);

  let real = false, since = 0, hour = -1;
  const show = () => { shadow.visible = !real; cloth.visible = real; };
  show();
  // the hour where the visitor sits, as the hand in his face above shows it: in steps of five minutes, twelve at the top
  const hourAngle = () => { const now = new Date(); return ((now.getHours() % 12) + Math.floor(now.getMinutes() / 5) / 12) / 12 * Math.PI * 2; };
  return {
    meshes,
    // where the wanderer kneels at it, and which way it then faces (toward the cloak)
    stand: new THREE.Vector3(middle.x + STAND[0], 0, middle.z + STAND[1]),
    // its middle, as high as a heart: where the wanderer's lines are drawn into it as it is put on
    heart: (x, z) => new THREE.Vector3(x, WEAR.size * 1.9, z + WEAR.ahead),
    // cloth (true) or only a shadow (false)
    real: (yes) => { real = yes; show(); },
    isReal: () => real,
    // the cloak put on: k runs from 0 (still lying) to 1 (fallen over the wanderer to the ground). x, z: where the wanderer stands
    wear: (k, x, z) => {
      g.visible = k <= 0;
      worn.visible = k > 0;
      worn.position.set(x, (1 - k) * WEAR.lift, z + WEAR.ahead);
    },
    // every frame: the hand follows the hour, and ticks the wrong way now and then
    frame: (dt) => {
      since += dt;
      const h = hourAngle();
      let back = 0;
      if (!reduceMotion) {
        const t = since % TICK.every;
        back = t < TICK.quick ? t / TICK.quick : Math.max(0, 1 - (t - TICK.quick) / TICK.slow);
      }
      const a = h - back * TICK.back;
      if (a === hour) return;
      hour = a;
      hand.rotation.z = -a;   // clockwise, as on any face
    },
  };
};
