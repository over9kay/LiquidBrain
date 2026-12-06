/* ------------------------------------------------------------------
   WINDOWS — stone windows in three stones along the avenue, and the
   wanderer's copy who looks out of them.

   Three stones further down the road (CHAIN) hide something in the
   face they turn to the avenue. Click the first one and the wanderer
   goes to stand before it; high up in that face a slab of the stone
   swings out like the door in the rock, only window-sized. Someone
   rises into the dark behind it: the wanderer itself, as it looks
   (the same figure as the copy that comes out of the cottage, without
   anything it carries). He looks down at the wanderer, turns, points
   at the next stone of the chain (that stone flares up meanwhile),
   sinks back, and the window closes again.

   From then on the stone he pointed at answers in the same way and
   points at the third. Click the third and a door opens at its foot,
   and stays open. Nobody can go in yet: it is only there to be
   found, for now. A stone that has answered once answers again, so
   whoever forgot where he pointed can ask once more.

   How far the chain has come is saved with the game (`windows`,
   0 to 3; scene.js). It belongs to the avenue of now: when the
   avenue was new, and on the plain underneath, there are no windows.
   With reduced motion there are no movements: the window simply
   stands open with him pointing out of it, and then it is shut.
------------------------------------------------------------------- */
import * as THREE from "three";
import { makeWanderer } from "../characters.js";
import { outline } from "../walker.js";

/* tweak freely */
const CHAIN = ["old:12", "old:15", "old:17"];   // the three stones, in the order they answer (their names in layout.js): the first two have a window, the last one a door
const WINDOW = { wide: 1.25, tall: 1.2, below: 0.7, thick: 0.3, swing: 1.8 };   // a window: its width and height, how far under the top of its stone's face its upper edge is, how thick its slab is, and how far the slab swings out (radians)
const DOOR = { wide: 1.3, tall: 2.6, thick: 0.4, swing: 1.6, time: 3.2 };       // the door in the third stone: its width and height, how thick it is, how far it swings out (radians), and the seconds that takes
const STEPS = { open: 1.3, rise: 0.7, look: 0.9, turn: 0.6, point: 2.2, back: 0.6, sink: 0.7, close: 1.3 };   // the seconds each part of the answer takes: the window swings open, he rises into it, looks at the wanderer, turns and points, holds it, lets the arm sink, sinks away, and the window shuts
const STILL = 3.2;        // with reduced motion: how long the window simply stands open with him pointing out of it
const SHOULDER = 0.25;    // how far his shoulders come up over the window's sill
const PROUD = 0.45;       // how far his middle stands out of the stone's face: he leans into the open window
const REACH = 1.5;        // how far he can turn from looking straight out of the window (radians): further round, the stone itself is in the way
const LIFT = 0.5;         // how high the pointing arm is held: 0 = hanging down into a hole, 1 = held up high (as characters.js counts it); a little over level, toward a stone far off
const WATCH = { out: 6, aside: 1.5 };   // where the wanderer stands to watch: this far before the stone's face, and this far from its middle toward the avenue
const FACE = { right: "peach", left: "lav-lt" };   // the colour of a stone's front face, on the right of the avenue and on the left (as stones.js paints them): a slab cut from it has the same
const DARK = "light-dark(#3a3340, #141c3a)";   // the dark behind a window or a door, as under the door in the ground

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// how far along a stretch of the answer it is (0..1): `at` seconds after it began, if it lasts `long`
const along = (s, from, long) => smooth((s - from) / long);

export const makeWindows = (kit) => {
  const { scene, pen, token, shaded, hollow, inkLine, lines, sinks, nearClip, figure, progress, reduceMotion, editing, editable, sounds, wind, avenue, walker, OUTLINE } = kit;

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

  /* ---------- the one who looks out: the wanderer's own figure, standing inside the stone ----------
     Everything of him below the window's sill is cut away (a plane, like the lens's near clip), so only what is in the window
     shows. His outline is the wanderer's ink shell, given a material of its own that knows that cut too */
  const sillPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const cuts = [nearClip, sillPlane];
  const who = makeWanderer({ flat: (name, extra) => figure(name, extra), reduceMotion });
  outline(who);
  let shellMat = null;
  who.group.traverse(o => {
    if (!o.material) return;
    if (o.material.isShaderMaterial) {
      // the ink shell is shared by every figure: this one gets a copy with the same colour (its uniforms are the same ones) that can be cut
      shellMat = shellMat || new THREE.ShaderMaterial({
        uniforms: o.material.uniforms, side: o.material.side, clipping: true, clippingPlanes: cuts,
        vertexShader: o.material.vertexShader.replace("void main() {", "#include <clipping_planes_pars_vertex>\n      void main() {\n        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);\n        #include <clipping_planes_vertex>"),
        fragmentShader: o.material.fragmentShader.replace("void main() {", "#include <clipping_planes_pars_fragment>\n      void main() {\n        #include <clipping_planes_fragment>"),
      });
      o.material = shellMat;
    } else for (const m of [].concat(o.material)) m.clippingPlanes = cuts;
  });
  who.group.visible = false;
  scene.add(who.group);

  /* ---------- an answer: the window opens, he rises, looks, points, sinks, it shuts ---------- */
  const ends = {};
  {
    let s = 0;
    for (const [name, long] of Object.entries(STEPS)) { ends[name] = [s, long]; s += long; }
    ends.all = s;
  }
  let answer = null;   // { spot, to: the stone he points at, t: seconds since it began }
  const heading = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  const begin = (spot) => {
    const k = spots.indexOf(spot);
    answer = { spot, to: spots[k + 1], t: 0, ground: false };
    sillPlane.constant = -spot.sill;
    sounds.grind(false);   // a slab of stone pulled out of its place
  };
  const pose = (dt, t) => {
    const a = answer, s = a.t, sp = a.spot, f = sp.f;
    let shut, up, point;
    if (reduceMotion) { shut = up = point = s < STILL ? 1 : 0; }
    else {
      const at = (name) => along(s, ...ends[name]);
      shut = Math.min(at("open"), 1 - at("close"));
      up = Math.min(at("rise"), 1 - at("sink"));
      point = Math.min(at("turn"), 1 - at("back"));
    }
    sp.shape.set(shut);
    // he stands inside the stone, a little out of its face, and rises from below the sill until his shoulders are over it
    const base = f.at(sp.sill + SHOULDER - 1.32 - (1 - up) * 1.6, 0, PROUD);
    who.group.position.copy(base);
    // first he looks out at the wanderer, then turns to the stone he points at
    const look = heading(base, walker.position), to = heading(base, a.to.mid);
    // he can only turn so far from looking straight out before the stone is in the way of his arm: further than that he points
    // as near to it as he can (the stone he means flares up, so that nobody can mistake it)
    const outward = Math.atan2(f.out.x, f.out.z), aside = (h) => outward + THREE.MathUtils.clamp(Math.atan2(Math.sin(h - outward), Math.cos(h - outward)), -REACH, REACH);
    const from = aside(look), aim = aside(to);
    const turn = from + Math.atan2(Math.sin(aim - from), Math.cos(aim - from)) * point;
    who.setHeading(turn);
    // the arm on the avenue's side points: the one you see
    const arm = Math.cos(turn) * f.out.x - Math.sin(turn) * f.out.z > 0 ? 1 : -1;
    who.kneel(0, point, LIFT, arm);
    who.update(dt, t, false, 0, 0, 0, wind);
    who.group.visible = up > 0.001 && sp.onStone.visible && sp.onStone.scale.y > 0.99;
    if (!a.shutting && (reduceMotion ? s >= STILL : s >= ends.close[0])) { a.shutting = true; sounds.grind(); }   // pushed back into its place
    if (reduceMotion ? s >= STILL : s >= ends.all) { sp.shape.set(0); who.group.visible = false; who.kneel(0); answer = null; }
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
    pointsAt: () => (answer && answer.to && (reduceMotion || answer.t > ends.turn[0] + ends.turn[1] * 0.6) && answer.t < (reduceMotion ? STILL : ends.back[0]) ? answer.to.stone : null),   // the stone he points at, while he does
    saved: () => level,
    night: (k) => { nightK = k; },
    frame: (dt, t) => {
      if (spots.length) glow(spots[0].stone.light);   // as strongly as the stone itself glows (its share of the glow, stones.js)
      if (answer) { answer.t += dt; pose(dt, t); }
      if (doorK !== doorAim) { doorK = reduceMotion ? doorAim : Math.min(doorAim, doorK + dt / DOOR.time); setDoor(); }
    },
  };
};
