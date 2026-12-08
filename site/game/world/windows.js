/* ------------------------------------------------------------------
   WINDOWS — stone windows in three stones along the avenue, and the
   light that flies from one to the next.

   Three stones further down the road (CHAIN) hide something in the
   face they turn to the avenue. Click the first one and the wanderer
   goes to stand before it; high up in that face a slab of the stone
   swings out like the door in the rock, only window-sized. A light
   rises out of the dark behind it, flies over to the next stone of
   the chain in an arc, and goes into it: that stone flares up for a
   moment. Then the window closes again.

   From then on the stone the light went to answers in the same way,
   and its light goes to the third. Click the third and a door opens
   at its foot, and stays open. Behind it is a room (world/stoneroom.js,
   scene.js "the rooms"). A stone that has answered once answers again,
   so whoever forgot where its light went can ask once more.

   How far the chain has come is saved with the game (`windows`,
   0 to 3; scene.js). It belongs to the avenue of now: when the
   avenue was new, and on the plain underneath, there are no windows.
   With reduced motion there are no movements: the window simply
   stands open, the light rests on the stone it goes to, and then
   the window is shut.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const CHAIN = ["old:12", "old:15", "old:17"];   // the three stones, in the order they answer (their names in layout.js): the first two have a window, the last one a door
const WINDOW = { wide: 1.25, tall: 1.2, below: 0.7, thick: 0.3, swing: 1.8 };   // a window: its width and height, how far under the top of its stone's face its upper edge is, how thick its slab is, and how far the slab swings out (radians)
const DOOR = { wide: 1.3, tall: 2.6, thick: 0.4, swing: 1.6, time: 3.2 };       // the door in the third stone: its width and height, how thick it is, how far it swings out (radians), and the seconds that takes
const STEPS = { open: 1.3, rise: 0.8, wait: 0.5, fly: 2.6, into: 0.7, close: 1.3 };   // the seconds each part of the answer takes: the window swings open, the light rises out of it, hangs there a moment, flies to the next stone, goes into it, and the window shuts
const STILL = 3.2;        // with reduced motion: how long the window simply stands open with the light resting on the stone it goes to
const LIGHT = { color: "light-dark(#f2c14e, #ffe6a8)", seen: 14, size: 0.2, rays: 8, ray: [0.3, 0.5], out: 0.9, arc: 4, pulse: [0.15, 9] };   // the light: its colour by day and by night, from how far off it is drawn bigger so that it stays as big on the screen (units), its size, its rays and how far they reach, how far out of the window it rises, how high it arcs over on its way, and how it throbs
const WATCH = { out: 6, aside: 1.5 };   // where the wanderer stands to watch: this far before the stone's face, and this far from its middle toward the avenue
const FACE = { right: "peach", left: "lav-lt" };   // the colour of a stone's front face, on the right of the avenue and on the left (as stones.js paints them): a slab cut from it has the same
const DARK = "light-dark(#3a3340, #141c3a)";   // the dark behind a window or a door, as under the door in the ground

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// how far along a stretch of the answer it is (0..1): `at` seconds after it began, if it lasts `long`
const along = (s, from, long) => smooth((s - from) / long);

export const makeWindows = (kit) => {
  const { scene, camera, pen, token, flat, shaded, hollow, inkLine, lines, sinks, progress, reduceMotion, editing, editable, sounds, avenue, OUTLINE } = kit;

  /* ---------- the face a stone turns to you ----------
     A stone is a block (stones.js): corners 0 front left, 1 front right, 2 back right, 3 back left on the ground, the same on
     top. The window is in its front face, the one the lens looks at (a face turned to the avenue is seen so nearly edge-on
     that a window in it hardly shows, and on a phone that face is out of the picture). On the face, x runs across it, y up it
     and z out of it, toward you. */
  const faceOf = (stone) => {
    const b = stone.body, V = (p) => new THREE.Vector3(...p);
    const foot = V(b.base[0]).lerp(V(b.base[1]), 0.5), head = V(b.top[0]).lerp(V(b.top[1]), 0.5);
    const rise = head.clone().sub(foot).normalize();
    const out = V(b.base[1]).sub(V(b.base[0])).cross(rise).normalize();
    const right = rise.clone().cross(out).normalize(), up = out.clone().cross(right);
    return {
      out, up,
      side: stone.side > 0 ? "right" : "left",   // which side of the avenue it stands on (its colour, FACE)
      hinge: stone.side > 0 ? 1 : -1,   // which edge of an opening its slab hangs on (its x): the one away from the avenue, so that the slab does not swing between the one who looks out and the stone he points at
      top: Math.min(b.top[0][1], b.top[1][1]),   // how high its top edge is, at its lower corner
      // a point of the face: y high above the ground, across along it, proud out of it
      at: (y, across = 0, proud = 0) => foot.clone().addScaledVector(up, y / up.y).addScaledVector(right, across).addScaledVector(out, proud),
      turn: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, out)),
    };
  };

  const ink = inkLine("ink", 1.8, OUTLINE);
  // a slab of the stone is the colour of the face it was cut from, all over (the pen hatches the sides turned from the light),
  // and it glows with the stone: faintly by day, clearly at night (glow(), below, every frame)
  const slabMat = { right: shaded(FACE.right), left: shaded(FACE.left) };
  const tones = Object.fromEntries(Object.entries(FACE).map(([k, name]) => [k, [new THREE.Color(token(name, "light")), new THREE.Color(token(name, "dark"))]]));
  let nightK = 0;
  const glow = (share) => {
    const k = pen.shared.uPenGlow.value * share, lit = pen.shared.uPenLitColor.value;
    for (const [side, mat] of Object.entries(slabMat)) mat.color.lerpColors(tones[side][0], tones[side][1], nightK).lerp(lit, k);
  };
  const darkMat = hollow(DARK, { polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const rect = (x0, x1, y0, y1, z) => [x0, y0, z, x1, y0, z, x1, y0, z, x1, y1, z, x1, y1, z, x0, y1, z, x0, y1, z, x0, y0, z];

  /* an opening in a face: the dark behind it, an inked frame, and the slab of stone that shut it, hung on its edge away from the
     avenue (see hinge, above). Shut, nothing of it shows: it is stone like
     the rest of the face. y: how high its lower edge is */
  const opening = (f, y, size) => {
    const { wide, tall, thick } = size, g = new THREE.Group();
    g.position.copy(f.at(y));
    g.quaternion.copy(f.turn);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), darkMat);
    hole.position.set(0, tall / 2, 0.04);   // a little proud of the face, so that the marks carved into the face do not show through the dark
    const frame = lines(rect(-wide / 2, wide / 2, 0, tall, 0.05), ink);
    const hinge = new THREE.Group();
    hinge.position.set(f.hinge * wide / 2, 0, 0.05);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(wide, tall, thick), slabMat[f.side]);
    slab.position.set(-f.hinge * wide / 2, tall / 2, -thick / 2);
    const h = wide / 2, d = thick, edges = [];
    for (const [x0, y0, z0, x1, y1, z1] of [[-h, 0, 0, h, 0, 0], [h, 0, 0, h, tall, 0], [h, tall, 0, -h, tall, 0], [-h, tall, 0, -h, 0, 0], [-h, 0, -d, -h, tall, -d], [h, 0, -d, h, tall, -d], [-h, 0, 0, -h, 0, -d], [h, 0, 0, h, 0, -d], [-h, tall, 0, -h, tall, -d], [h, tall, 0, h, tall, -d]]) edges.push(x0, y0, z0, x1, y1, z1);
    const slabInk = lines(edges, ink);
    slabInk.position.x = slab.position.x;
    hinge.add(slab, slabInk);
    g.add(hole, frame, hinge);
    // k: 0 shut .. 1 open. The free edge swings out of the face, toward the avenue
    const set = (k) => { g.visible = k > 0.001; hinge.rotation.y = f.hinge * size.swing * smooth(k); };
    set(0);
    return { g, set, hinge };
  };

  /* ---------- the stones, and what each holds ---------- */
  const stones = CHAIN.map(name => avenue.stones.find(s => s.name === name)).filter(Boolean);
  const spots = stones.map((stone, k) => {
    const f = faceOf(stone), last = k === stones.length - 1;
    const onStone = new THREE.Group();   // goes down with the stone when it sinks away before the lens
    scene.add(onStone);
    sinks(onStone, stone.front);
    const sill = f.top - WINDOW.below - WINDOW.tall;
    const shape = last ? opening(f, 0, DOOR) : opening(f, sill, WINDOW);
    onStone.add(shape.g);
    // where the wanderer stands to watch, on the ground before the face; and what it looks at
    const mid = f.at(last ? DOOR.tall / 2 : sill + WINDOW.tall / 2);
    const stand = new THREE.Vector3(mid.x + f.out.x * WATCH.out - stone.side * WATCH.aside, 0, mid.z + f.out.z * WATCH.out);
    return { stone, f, onStone, shape, sill, mid, stand, last };
  });
  if (stones.length) editable({ id: "stone-windows", label: "Stone windows and the door (they follow their stones)", x: spots[0].mid.x, z: spots[0].mid.z, rot: 0, size: [1, 1, 1], can: "" });   // lists them in the local map editor

  /* ---------- the door in the last stone: open once the chain has come to it ---------- */
  const door = spots.find(s => s.last);
  let doorAim = editing ? 0.45 : (progress.windows || 0) >= 3 ? 1 : 0, doorK = doorAim;
  const box = { minX: 0, maxX: 0, minZ: -1e6, maxZ: -1e6 };   // the open door stands out into the avenue: nobody walks through it. Shut, it is nowhere
  const setDoor = () => {
    if (!door) return;
    door.shape.set(doorK);
    if (doorK < 0.01) { Object.assign(box, { minX: 0, maxX: 0, minZ: -1e6, maxZ: -1e6 }); return; }
    const n = door.f.hinge, p = door.f.at(0, n * DOOR.wide / 2), c = door.f.at(0, n * DOOR.wide / 2 - n * DOOR.wide * Math.cos(DOOR.swing), DOOR.wide * Math.sin(DOOR.swing));   // its hinge, and its free edge when it stands open
    Object.assign(box, { minX: Math.min(p.x, c.x) - 0.2, maxX: Math.max(p.x, c.x) + 0.2, minZ: Math.min(p.z, c.z) - 0.2, maxZ: Math.max(p.z, c.z) + 0.2 });
  };
  setDoor();

  /* ---------- the light: a small round with rays, that goes from window to stone ---------- */
  const light = new THREE.Group(), S = LIGHT.size, raySegs = [];
  for (let j = 0; j < LIGHT.rays; j++) { const a = j / LIGHT.rays * Math.PI * 2, r1 = LIGHT.ray[j % 2]; raySegs.push(Math.cos(a) * S * 1.6, Math.sin(a) * S * 1.6, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0); }
  const lightMat = flat(LIGHT.color, { polygonOffset: false, transparent: true, depthWrite: false });
  const rayInk = inkLine(LIGHT.color, 1.6, { over: 0, wob: 0.3 });
  light.add(new THREE.Mesh(new THREE.CircleGeometry(S, 16), lightMat), lines(raySegs, rayInk));
  light.visible = false;
  scene.add(light);

  /* ---------- an answer: the window opens, the light rises out, flies to the next stone and goes into it, the window shuts ---------- */
  const ends = {};
  {
    let s = 0;
    for (const [name, long] of Object.entries(STEPS)) { ends[name] = [s, long]; s += long; }
    ends.all = s;
  }
  let answer = null;   // { spot, to: the stone its light goes to, t: seconds since it began }
  const begin = (spot) => {
    const k = spots.indexOf(spot);
    answer = { spot, to: spots[k + 1], t: 0 };
    sounds.grind(false);   // a slab of stone pulled out of its place
  };
  const from = new THREE.Vector3(), to = new THREE.Vector3();
  const pose = (t) => {
    const a = answer, s = a.t, sp = a.spot;
    let shut, rise, fly, gone;
    if (reduceMotion) { shut = s < STILL ? 1 : 0; rise = fly = 1; gone = s < STILL ? 0 : 1; }
    else {
      const at = (name) => along(s, ...ends[name]);
      shut = Math.min(at("open"), 1 - at("close"));
      rise = at("rise"); fly = at("fly"); gone = at("into");
    }
    sp.shape.set(shut);
    // out of the window's middle and up a little, then in an arc to the middle of the next stone's face
    from.copy(sp.mid).addScaledVector(sp.f.out, 0.1 + LIGHT.out * rise);
    to.copy(a.to.mid).addScaledVector(a.to.f.out, 0.1);
    light.position.lerpVectors(from, to, fly);
    light.position.y += Math.sin(Math.PI * fly) * LIGHT.arc;
    light.quaternion.copy(sp.f.turn);
    light.scale.setScalar(Math.max(0.001, Math.max(1, camera.position.distanceTo(light.position) / LIGHT.seen) * (reduceMotion ? 1 : 1 + LIGHT.pulse[0] * Math.sin(t * LIGHT.pulse[1])) * Math.min(rise * 1.5, 1) * (1 - gone)));
    light.visible = rise > 0.001 && gone < 0.999;
    if (!a.shutting && (reduceMotion ? s >= STILL : s >= ends.close[0])) { a.shutting = true; sounds.grind(); }   // pushed back into its place
    if (reduceMotion ? s >= STILL : s >= ends.all) { sp.shape.set(0); light.visible = false; answer = null; }
  };
  // in the map editor the windows stand ajar, so that there is something to see
  if (editing) for (const sp of spots) if (!sp.last) sp.shape.set(0.45);

  const reached = () => Math.min(progress.windows || 0, spots.length);
  let level = reached();   // how far the chain has come: 0 nothing yet, 1 the first window has answered, 2 the second, 3 the door is open

  return {
    box,
    // the stone answers a click: it is the next one in the chain, or one that answered before
    answers: (stone) => { const k = spots.findIndex(s => s.stone === stone); return k >= 0 && k <= level && !(spots[k].last && level >= spots.length); },
    // where the wanderer stands to watch it, and the point it looks at
    stands: () => spots.map(s => s.stand),   // for the debug window: where to stand before each of them, in order
    standFor: (stone) => spots.find(s => s.stone === stone).stand,
    lookAt: (stone) => spots.find(s => s.stone === stone).mid,
    // the wanderer has come to stand before it: the window answers, or the door opens
    answer: (stone) => {
      const sp = spots.find(s => s.stone === stone);
      if (!sp || answer) return;
      const k = spots.indexOf(sp);
      if (sp.last) { if (level >= k) { doorAim = 1; level = spots.length; sounds.grind(false); } return; }
      begin(sp);
      level = Math.max(level, k + 1);
    },
    showing: () => (answer ? answer.spot.stone : doorK < doorAim ? door.stone : null),   // the stone that is answering just now
    // what the wanderer watches just now: the window, then the light on its way (null: nothing)
    watching: () => (answer ? (light.visible ? light.position : answer.spot.mid) : doorK < doorAim ? door.mid : null),
    pointsAt: () => (answer && answer.to && (reduceMotion || answer.t > ends.into[0] - 0.2) ? answer.to.stone : null),   // the stone the light goes into: it flares up while it does, and a while after
    saved: () => level,
    night: (k) => { nightK = k; },
    // the door in the third stone: where to stand before it, the middle of its foot, and which way is out of it (the way into the room behind it)
    door: door ? { stone: door.stone, step: door.f.at(0, 0, 1.4).setY(0), foot: door.f.at(0).setY(0), out: door.f.out.clone().setY(0).normalize(), isOpen: () => level >= spots.length } : null,
    frame: (dt, t) => {
      if (spots.length) glow(spots[0].stone.light);   // as strongly as the stone itself glows (its share of the glow, stones.js)
      if (answer) { answer.t += dt; pose(t); }
      if (doorK !== doorAim) { doorK = reduceMotion ? doorAim : Math.min(doorAim, doorK + dt / DOOR.time); setDoor(); }
    },
  };
};
