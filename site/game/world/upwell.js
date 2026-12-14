/* The rising current in the drowned avenue. The same split tails as in
   the Tide Halls circle the bubbles. SAIL turns the current into a way up. */
import * as THREE from "three";

/* tweak freely */
const PLACE = { x: 0, z: -78 };   // between the first stones and the bowl under the island
const WELL = { r: 4.2, high: 15, lip: 0.12, bubbles: 23, speed: 0.11, turn: 0.21 }; // width, surface, rim and drift
const SHOAL = { count: 9, pitch: 1.24, size: 0.84, tilt: 0.75 };   // fish circling up through the column
const SIGN = { w: 4.6, h: 4.5, centre: 2.7 };  // room to tap the painted sail and the disc above it
const TAU = Math.PI * 2;

export const makeUpwell = (kit) => {
  const { scene, put, flat, lines, inkLine, circleSegs, reduceMotion, hash } = kit;
  const g = new THREE.Group(), W = WELL, S = SHOAL;
  g.position.set(PLACE.x, 0, PLACE.z);
  scene.add(g);
  const chalk = inkLine("sea-wash", 2, { over: 0, wob: 0.42, opacity: 0.9 });
  const fine = inkLine("ink", 1.3, { over: 0, wob: 0.34 });
  const lip = new THREE.Mesh(new THREE.RingGeometry(W.r - 0.4, W.r, 48), flat("lav-lt"));
  lip.rotation.x = -Math.PI / 2;
  lip.position.y = W.lip;
  const rim = lines([...circleSegs(W.r, W.r, 48), ...circleSegs(W.r - 0.4, W.r - 0.4, 48)], fine);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = W.lip + 0.01;
  g.add(lip, rim);
  const foam = [], school = new THREE.Group();
  for (let i = 0; i < W.bubbles; i++) {
    const r = 0.055 + hash(i, 2, 8) * 0.16, a = TAU * hash(i, 3, 8), d = W.r * hash(i, 4, 8);
    const bubble = lines(circleSegs(r, r, 12), chalk);
    bubble.position.set(d * Math.cos(a), i / W.bubbles * W.high, d * Math.sin(a));
    g.add(bubble);
    foam.push(bubble);
  }
  const fins = [[-1, -0.5], [-0.86, 0], [-1, 0.5], [-0.39, 0.04], [0.19, 0.34], [0.85, 0.22], [1.32, 0], [0.62, -0.24], [0.36, -0.64], [0.27, -0.26], [-0.39, -0.04]];
  const shape = new THREE.ShapeGeometry(new THREE.Shape(fins.map(([x, y]) => new THREE.Vector2(x, y))));
  const outline = [];
  for (let i = 0; i < fins.length; i++) outline.push(...fins[i], 0, ...fins[(i + 1) % fins.length], 0);
  const trim = lines([...outline, 0.56, 0.19, 0, 0.45, -0.16, 0, 0.87, 0.05, 0, 0.94, 0.05, 0], fine);
  const shells = ["peach", "sea-wash", "lav-lt"].map(c => flat(c, { side: THREE.DoubleSide }));
  for (let i = 0; i < S.count; i++) {
    const a = i * 1.74, fish = new THREE.Mesh(shape, shells[i % shells.length]);
    fish.add(trim.clone());
    fish.position.set(Math.sin(a) * W.r * 0.75, (i + 1) * S.pitch, Math.cos(a) * W.r * 0.75);
    fish.rotation.order = "YXZ";
    fish.rotation.y = Math.acos(0.86 * Math.cos(a));
    fish.rotation.z = S.tilt;
    fish.scale.setScalar(S.size * (0.62 + 0.35 * hash(i, 7, 8)));
    school.add(fish);
  }
  // The cut of the cloak and the round above the water, from the picture by the S.
  const sail = lines([...circleSegs(0.52, 0.52, 20, 0, 4.3),
    -2, 3.2, 0, 2, 3.2, 0, 0, 2.9, 0, -1.54, 1.1, 0, -1.54, 1.1, 0, 0, 1.58, 0,
    0, 1.58, 0, 1.54, 1.1, 0, 1.54, 1.1, 0, 0, 2.9, 0], chalk);
  sail.position.set(-W.r - 0.42, 0.74, 0);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(W.r, W.r, W.high, 12));
  hit.position.y = W.high / 2;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(SIGN.w, SIGN.h, 0.32));
  sign.position.set(sail.position.x, sail.position.y + SIGN.centre, sail.position.z);
  hit.visible = sign.visible = false;
  hit.userData.upwell = sign.userData.upwell = true;
  g.add(hit, sign, school, sail);
  put(g, "upwell", { label: "Rising current in the drowned avenue", size: [W.r * 2, W.high, W.r * 2], can: "move" });
  const at = g.position.clone(), out = at.clone();
  out.z += W.r + 2;
  return { hit, sign, at, out, near: W.r * 0.65, high: W.high,
    frame: (t, ready) => {
      hit.userData.off = sign.userData.off = !ready;
      school.visible = ready;
      if (reduceMotion || !scene.visible) return;
      const turn = t * W.turn;
      school.rotation.y = turn;
      // Even at the sides of the spiral a raised fin stays visible.
      for (let i = 0; i < school.children.length; i++) {
        const fish = school.children[i], facing = Math.cos(turn + i * 1.74);
        fish.rotation.y = -turn + Math.acos(0.86 * facing);
      }
      for (let i = 0; i < foam.length; i++) foam[i].position.y = ((i / W.bubbles + t * W.speed) % 1) * W.high;
    },
  };
};
