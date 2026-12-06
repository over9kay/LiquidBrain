/* ------------------------------------------------------------------
   TRAPDOOR — a wooden door in the ground where Ajal stood.

   Nothing of it is there until Ajal's name has been spelled in the
   front stone (world/runes.js; the rule is in scene.js, "Ajal's
   name"). Then he is gone, and where he stood a door of old boards
   with a round brass knob lies in the sand, in a low frame that rises
   a little toward the back so that it can be seen from where you
   stand. Click it and the wanderer goes to its foot; the door swings
   up and back, and steps lead down into the dark.

   Click the open door and the wanderer goes down them, to the plain
   underneath (world/underside.js; scene.js, "the plain underneath").

   Spell his name from the bottom up and the door is gone again, as
   if it had never lain there; he stands in his place once more.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const DOOR = { wide: 1.7, long: 2.7, rise: 0.16, frame: 0.16, before: 1.3 };   // the door: its width and its length, how far its bed rises toward the back (radians), how wide the frame around it is, and how far before the spot where Ajal stood its middle lies
const PLANKS = 5;                 // how many boards the door is made of
const OPEN = { turn: 1.85, time: 2.4 };   // open: how far the door swings up and back (radians), and the seconds that takes
const STEPS = 5;                  // how many steps can be seen going down
const KNOB = { size: 0.085, at: 0.78 };   // the knob: its radius, and how far from the hinge it sits (1 = at the door's lower edge)
const WOOD = "light-dark(#b98f62, #6a5a78)";        // old boards, by day and by night
const WOOD_DARK = "light-dark(#96724d, #54486a)";   // the frame, a step darker
const BRASS = "light-dark(#d9a93f, #e0b455)";       // the knob: brass, like the key and the watch
const DARK = "light-dark(#3a3340, #141c3a)";        // the dark the steps go down into
const STEP_INK = "light-dark(#8d8494, #5a6190)";    // the edges of the steps, paler than the dark they are in
const STAND = 0.9;                // how far before the door's lower edge the wanderer stands to open it

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeTrapdoor = (kit) => {
  const { scene, flat, shaded, hollow, inkLine, lines, progress, reduceMotion, put, at, OUTLINE, FINE } = kit;
  const g = new THREE.Group();
  g.position.set(at.x, 0, at.z + DOOR.before);
  scene.add(g);
  put(g, "trapdoor", { label: "Door in the ground (once Ajal's name is spelled)", size: [DOOR.wide + 0.4, 0.6, DOOR.long + 0.4] });   // the map editor lists it

  // the bed the door lies in: flat on the sand at its lower edge, a little higher at the back. On it, x runs across the door
  // and y up it, away from you; z is how far a thing stands out of it
  const bed = new THREE.Group();
  bed.rotation.x = -Math.PI / 2 + DOOR.rise;
  bed.position.z = DOOR.long / 2 * Math.cos(DOOR.rise);   // its lower edge lies on the ground, toward you
  g.add(bed);
  const w = DOOR.wide / 2, L = DOOR.long, f = DOOR.frame, high = Math.sin(DOOR.rise);
  const rect = (x0, x1, y0, y1, z) => [x0, y0, z, x1, y0, z, x1, y0, z, x1, y1, z, x1, y1, z, x0, y1, z, x0, y1, z, x0, y0, z];
  const quad = (x0, x1, y0, y1, z, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); return m; };
  const ink = inkLine("ink", 1.8, OUTLINE), fine = inkLine("ink", 1.1, FINE);

  // the frame, and the sand heaped against its sides where it rises out of the ground
  bed.add(quad(-w - f, w + f, -f, L + f, 0, flat(WOOD_DARK)), lines(rect(-w - f, w + f, -f, L + f, 0.008), ink));
  {
    const side = new THREE.BufferGeometry(), x = w + f, top = (L + f) * high, back = -(L + f) * Math.cos(DOOR.rise) + bed.position.z, front = f * Math.cos(DOOR.rise) + bed.position.z, pos = [];
    for (const s of [-1, 1]) pos.push(s * x, 0, front, s * x, 0, back, s * x, top, back);
    pos.push(-x, 0, back, x, 0, back, x, top, back, -x, 0, back, x, top, back, -x, top, back);
    side.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    side.computeVertexNormals();
    g.add(new THREE.Mesh(side, shaded(WOOD_DARK, { side: THREE.DoubleSide })), lines([x, 0, front, x, 0, back, x, 0, back, x, top, back, -x, 0, front, -x, 0, back, -x, 0, back, -x, top, back], ink));
  }

  // what is under the door: the dark, and steps going down into it, each one narrower and further in than the one before
  const below = new THREE.Group();
  below.add(quad(-w, w, 0, L, 0.012, hollow(DARK, { polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
  const stepSegs = [];
  for (let i = 0; i < STEPS; i++) {
    const k = (i + 1) / (STEPS + 1), y = L * (0.06 + 0.7 * k), half = w * (0.94 - 0.5 * k);
    stepSegs.push(-half, y, 0.03, half, y, 0.03);
    if (i < STEPS - 1) { const k2 = (i + 2) / (STEPS + 1), y2 = L * (0.06 + 0.7 * k2), half2 = w * (0.94 - 0.5 * k2); for (const s of [-1, 1]) stepSegs.push(s * half, y, 0.03, s * half2, y2, 0.03); }
  }
  below.add(lines(stepSegs, inkLine(STEP_INK, 1.5, { over: 0.02, wob: 0.5 })));
  bed.add(below);

  // the door itself: boards side by side, two battens across them, a knob. It hangs on its upper edge and swings up and back
  const hinge = new THREE.Group();
  hinge.position.set(0, L, 0.03);
  bed.add(hinge);
  const leaf = quad(-w, w, -L, 0, 0, flat(WOOD, { side: THREE.DoubleSide }));
  const boards = [...rect(-w, w, -L, 0, 0.008), ...rect(-w, w, -L, 0, -0.008)], grain = [];
  for (const z of [0.008, -0.008]) {
    for (let i = 1; i < PLANKS; i++) { const x = -w + (2 * w * i) / PLANKS; boards.push(x, -L, z, x, 0, z); }
    for (const y of [-L * 0.2, -L * 0.8]) grain.push(-w, y + 0.09, z, w, y + 0.09, z, -w, y - 0.09, z, w, y - 0.09, z);
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(KNOB.size, 12, 8), flat(BRASS, { polygonOffset: false }));
  knob.position.set(w * 0.55, -L * KNOB.at, KNOB.size);
  const knobRing = lines(kit.circleSegs(KNOB.size * 1.25, KNOB.size * 1.25, 12).map((v, i) => (i % 3 === 0 ? v + knob.position.x : i % 3 === 1 ? v + knob.position.y : 0.012)), fine);
  hinge.add(leaf, lines(boards, ink), lines(grain, fine), knob, knobRing);

  // what the pointer hits: the whole bed, and the door when it stands open
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(DOOR.wide + 2 * f, 0.9, DOOR.long + 2 * f));
  mesh.position.set(0, 0.45, 0);
  mesh.visible = false;
  mesh.userData.trapdoor = true;
  g.add(mesh);
  g.updateWorldMatrix(true, true);
  const foot = new THREE.Vector3(0, 0, bed.position.z + STAND).applyMatrix4(g.matrixWorld);   // where the wanderer stands to open it
  const c = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld), r = Math.hypot(w + f, L / 2 + f);

  // in the map editor it is shown, so that it can be moved; in the game only once Ajal's name has been spelled
  let shown = kit.editing || !!progress.cellar, open = !!(progress.cellar && progress.cellar.open), swung = open ? 1 : 0;
  const box = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
  const show = () => {
    g.visible = shown;
    mesh.userData.off = !shown;
    // nobody walks across it: before it appears its place can be walked over like any sand
    Object.assign(box, shown ? { minX: c.x - r * 0.75, maxX: c.x + r * 0.75, minZ: c.z - r * 0.75, maxZ: c.z + r * 0.75 } : { minX: c.x, maxX: c.x, minZ: c.z - 1e6, maxZ: c.z - 1e6 });
  };
  show();

  return {
    mesh, box, foot,
    at: c,   // its middle: under it the stairs come down on the plain underneath
    appear: () => { shown = true; show(); },
    // his name was spelled from the bottom up: the door is gone. Should it come again, it lies shut
    vanish: () => { shown = false; open = false; swung = 0; show(); },
    shown: () => shown,
    isOpen: () => open,
    swing: () => { open = true; },
    saved: () => (shown ? { open } : null),
    // every frame: the door swings up once it has been opened (with reduced motion it simply stands open)
    frame: (dt) => {
      swung = reduceMotion ? (open ? 1 : 0) : THREE.MathUtils.clamp(swung + (open ? 1 : -1) * dt / OPEN.time, 0, 1);
      hinge.rotation.x = -OPEN.turn * smooth(swung);
      below.visible = swung > 0.001;
    },
  };
};
