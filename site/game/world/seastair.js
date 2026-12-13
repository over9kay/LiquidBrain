/* ------------------------------------------------------------------
   SEA STAIR — the head of a stair in the sea's bed, and the old paved
   way that leads to it.

   Both are there only in the fourth time, the plain under water
   (world/sea.js): the sea has washed away the sand that covers them in
   every other time.

   The way begins before the steps of the mountain's gate and runs
   south down the middle of the avenue: flat slabs of stone set in the
   bed, some of them gone. Every few slabs one carries the wave, the
   fourth of the signs painted in the Ring of Hours' hall of marks
   (world/hourhall.js). The way passes the stair's head on its east
   side and ends before its foot.

   The head is a low wedge of stone: two cheeks that rise toward the
   mountain, and between them a bed that slopes up the same way. At its
   foot the first steps go down into the dark, toward the mountain.
   The rest lies under a great slab with the wave cut into it.

   In the paving before its foot a ring is let into the stone, like
   the rings of the Lamp Well (world/lampkit.js). A click on it sends
   the wanderer there to set the lantern's staff in it. If the lantern
   holds the blue flame, its light falls under the slab and draws the
   way there: pale lines round the opening and along the steps. Then
   the dark under the slab is a way, and a click on the head (or
   walking into it) takes the wanderer down, into the Tide Halls
   (world/tidestair.js); the lantern stays above in its ring. Taken
   out of the ring again, the lines are gone and the stair is only
   stone. The rules are in scene.js, "the Tide Halls".

   The ring swells a little while the lantern is carried, and the
   light draws itself in; with reduced motion both simply show.
------------------------------------------------------------------- */
import * as THREE from "three";
import { SIGNS } from "./hourhall.js";
import { makeLampKit } from "./lampkit.js";

/* tweak freely */
// where the head lies, measured from the foot of the gate's cleft: this far south of it, and this far east of the avenue's middle
const PLACE = { id: "sea-stair", label: "Head of the stair in the sea's bed (the fourth time)", south: 90, east: 0 };
// the head. wide, long: the opening between its cheeks, across and up the slope; rise: how steeply the bed climbs toward
// the back (radians); cheek: how thick the walls at its sides and at its back are; over: how far they stand above the bed
const HEAD = { wide: 3.6, long: 6.4, rise: 0.36, cheek: 0.5, over: 0.34 };
// the slab that shuts it. from: where on the bed its lower edge lies (0 = at the foot, 1 = at the back); thick: its
// thickness; slack: the room between it and a cheek
const LID = { from: 0.3, thick: 0.26, slack: 0.05 };
const STEPS = 3;            // how many steps can be seen going down before the slab
// the wave on the slab. size: how big (the sign is drawn in a square one unit wide); at: where on the slab its middle
// lies (0 = the slab's lower edge, 1 = its upper); pen: the cut's width in pixels at full weight; ink: how strongly it shows
const SIGN = { size: 2.6, at: 0.52, pen: 2.6, ink: 0.85 };
// where the wanderer stands at it: before its foot, and east of its middle, so that the steps are not hidden behind it
const STAND = { before: 1.1, east: 2 };
// the paved way. start: how far before the gate's cleft it begins (beyond the gate's steps); wide: its width; long: a
// slab's length along the way, the least and the most; gap: the joint between two slabs; off: how far a slab's corners
// stray from square; missing: the share of slabs that are gone; beside: how far the way keeps from the head's cheek as
// it passes; sign: every which slab carries the wave, and how big; pen, ink: the slabs' outlines
const WAY = { start: 5.2, wide: 3.2, long: [1.3, 2.2], gap: 0.12, off: 0.13, missing: 0.24, beside: 0.5, sign: [9, 0.95], pen: 1.3, ink: 0.6 };
// the ring in the paving that takes the lantern's staff: how far east of the head's middle it lies (less than 0: west,
// clear of the way in), and how far before the head's foot
const RING_AT = { east: -1.2, before: 1.5 };
// the way down, each place as [east of the head's middle, before its foot (less than 0: in under the slab)]: where the
// wanderer stands before it, where it steps in, and where the dark has it; deep: how far it has sunk by then
const DOWN = { step: [0.9, 1.1], in: [0.5, 0.1], end: [0.3, -1.6], deep: 1.2 };
// the lantern's light under the slab. color: the blue flame's pale blue, by day and by night (as in the Lamp Well);
// fill: how strongly it lies in the opening; pen: the lines it draws; time: the seconds they take to draw themselves
const LIGHT = { color: "light-dark(#a9bdf2, #a9c0ff)", fill: 0.2, pen: 2, time: 1.4 };
const STONE = ["lav-lt", "lav"];     // the head's stone: its lit faces and its shaded ones (tokens in styles.css)
const PAVING = "lav-lt";             // the slabs of the way
const DARK = "rock-dark";            // the dark the steps go down into
const STEP_INK = "light-dark(#8d8494, #5a6190)";   // the edges of the steps, paler than the dark they are in (as on the door in the ground, world/trapdoor.js)

export const makeSeaStair = (kit) => {
  const { scene, flat, shaded, hollow, inkLine, lines, cast, clip, sinks, hash, put, gate, reduceMotion, OUTLINE, FINE, SHADE_INK } = kit;
  const H = HEAD, w = H.wide / 2, c = H.cheek, L = H.long;
  const ground = L * Math.cos(H.rise), high = L * Math.sin(H.rise), slope = Math.tan(H.rise);   // how much ground the bed covers, and how high its upper edge lies
  const south = ground / 2, north = -ground / 2, back = north - c;                              // the head's foot, the bed's upper edge and the back wall's far side (z, from its middle)
  const ink = inkLine("ink", 1.9, OUTLINE), fine = inkLine("ink", 1.1, FINE);
  const carve = (pen) => inkLine(SHADE_INK, pen, { over: 0, wob: 0.5, opacity: SIGN.ink });

  const g = new THREE.Group();
  g.position.set(gate.x + PLACE.east, 0, gate.z + PLACE.south);
  scene.add(g);
  put(g, PLACE.id, { label: PLACE.label, size: [H.wide + 2 * c, high + H.over, ground + c] });   // the map editor lists it

  /* ---------- the head ---------- */
  // a block of stone from x0 to x1 whose side view is `side` ([z, y] points, going round): its faces that look up, its
  // other faces, and its edges
  const tops = [], walls = [], edges = [];
  const block = (side, x0, x1) => {
    const n = side.length;
    for (let i = 1; i < n - 1; i++) for (const x of [x0, x1]) for (const [z, y] of [side[0], side[i], side[i + 1]]) walls.push(x, y, z);
    for (let i = 0; i < n; i++) {
      const [za, ya] = side[i], [zb, yb] = side[(i + 1) % n];
      const up = ya > 0 && yb > 0 && Math.abs(zb - za) > Math.abs(yb - ya);
      (up ? tops : walls).push(x0, ya, za, x1, ya, za, x1, yb, zb, x0, ya, za, x1, yb, zb, x0, yb, zb);
      edges.push(x0, ya, za, x0, yb, zb, x1, ya, za, x1, yb, zb, x0, ya, za, x1, ya, za);
    }
  };
  const top = (z) => (south - z) * slope + H.over;   // how high a cheek stands at z
  for (const s of [-1, 1]) block([[south, 0], [south, top(south)], [back, top(back)], [back, 0]], s * w, s * (w + c));   // the two cheeks
  block([[north, 0], [north, top(north)], [back, top(back)], [back, 0]], -w, w);                                         // the back wall between them
  const mesh3 = (pos, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  };
  g.add(mesh3(tops, flat(STONE[0], { side: THREE.DoubleSide })), mesh3(walls, shaded(STONE[1], { side: THREE.DoubleSide })), lines(edges, ink));

  // the bed between the cheeks: flat on the ground at its lower edge, higher at the back. On it, x runs across and y up
  // it, away from you; z is how far a thing stands out of it
  const bed = new THREE.Group();
  bed.rotation.x = -Math.PI / 2 + H.rise;
  bed.position.z = south;
  g.add(bed);
  const rect = (x0, x1, y0, y1, z) => [x0, y0, z, x1, y0, z, x1, y0, z, x1, y1, z, x1, y1, z, x0, y1, z, x0, y1, z, x0, y0, z];
  const quad = (x0, x1, y0, y1, z, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); return m; };
  // the dark, and the first steps going down into it, each one a little narrower and closer to the last
  const open = L * LID.from, stepSegs = [];
  bed.add(quad(-w, w, 0, open + 0.1, 0.012, hollow(DARK, { polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
  for (let i = 0; i < STEPS; i++) {
    const k = (i + 1) / (STEPS + 1), y = open * (1 - (1 - k) ** 1.5), half = w * (1 - 0.16 * k);
    stepSegs.push(-half, y, 0.03, half, y, 0.03);
  }
  bed.add(lines(stepSegs, inkLine(STEP_INK, 1.8, { over: 0.02, wob: 0.5 })));
  // the lantern's light in the opening, once it stands in the ring with the blue flame: a pale cast over the dark, and
  // pale lines round the opening and along the steps
  const lightFill = flat(LIGHT.color, { transparent: true, opacity: 0, depthWrite: false, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), lightInk = inkLine(LIGHT.color, LIGHT.pen, { over: 0, wob: 0.4, opacity: 0 });
  const light = new THREE.Group();
  light.add(quad(-w, w, 0, open, 0.02, lightFill), lines([-w, 0, 0.04, -w, open, 0.04, -w, open, 0.04, w, open, 0.04, w, open, 0.04, w, 0, 0.04, ...stepSegs.map((v, i) => (i % 3 === 2 ? 0.04 : v))], lightInk));
  light.visible = false;
  bed.add(light);
  // the slab over the rest, its edges, a crack across one corner, and the wave cut into it
  const lw = w - LID.slack, face = LID.thick + 0.012, lidGeo = new THREE.BoxGeometry(2 * lw, L - open, LID.thick);
  const lid = new THREE.Mesh(lidGeo, [shaded(STONE[1]), shaded(STONE[1]), shaded(STONE[1]), shaded(STONE[1]), flat(STONE[0]), shaded(STONE[1])]);
  lid.position.set(0, (open + L) / 2, LID.thick / 2);
  const lidEdges = [...rect(-lw, lw, open, L, LID.thick), ...rect(-lw, lw, open, L, 0)];
  for (const x of [-lw, lw]) lidEdges.push(x, open, 0, x, open, LID.thick);
  const crack = [lw, open + (L - open) * 0.7, face, lw * 0.62, open + (L - open) * 0.78, face, lw * 0.62, open + (L - open) * 0.78, face, lw * 0.5, L, face];
  const signSegs = [], sy = open + (L - open) * SIGN.at;
  for (const path of SIGNS.wave()) for (let j = 0; j < path.length - 1; j++) signSegs.push(path[j][0] * SIGN.size, sy + path[j][1] * SIGN.size, face, path[j + 1][0] * SIGN.size, sy + path[j + 1][1] * SIGN.size, face);
  bed.add(lid, lines(lidEdges, ink), lines(crack, fine), lines(signSegs, carve(SIGN.pen)));

  // the ring in the paving before the foot (a click on it is the ring's own: userData.searing)
  const ring = makeLampKit(kit).ring([RING_AT.east, south + RING_AT.before], 0);
  ring.hit.userData = { searing: true };
  g.add(ring.group);

  // what the pointer hits: the whole head
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(H.wide + 2 * c, high + H.over, ground + c));
  mesh.position.set(0, (high + H.over) / 2, (south + back) / 2);
  mesh.visible = false;
  mesh.userData.seastair = true;
  g.add(mesh);
  clip(g);
  g.updateWorldMatrix(true, true);

  // where it stands in the world: its shadow follows the sun, the walker goes round it, and like every solid thing it
  // sinks away before the lens would cut it
  const world = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld);
  const corners = [-1, 1].flatMap(s => [[s * (w + c), 0, south], [s * (w + c), top(south), south], [s * (w + c), top(back), back], [s * (w + c), 0, back]]).map(p => world(...p).toArray());
  const shadow = cast(corners);
  scene.add(shadow);
  const xs = corners.map(p => p[0]), zs = corners.map(p => p[2]);
  const box = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  sinks(g, box.maxZ, [shadow]);
  const foot = world(STAND.east, 0, south + STAND.before);   // where the wanderer stands before it
  // the way down: where it stands before it, where it steps in, where the dark has it, and how deep it stands at a spot
  // on the way (it sinks as it goes in under the slab)
  const place = ([east, before]) => world(east, 0, south + before), step = place(DOWN.step), into = place(DOWN.in), end = place(DOWN.end);
  const sink = (at) => { const dx = end.x - into.x, dz = end.z - into.z; return -DOWN.deep * THREE.MathUtils.clamp(((at.x - into.x) * dx + (at.z - into.z) * dz) / (dx * dx + dz * dz), 0, 1); };

  /* ---------- the paved way ---------- */
  // it runs from before the gate's steps down the avenue, round the head's east cheek, and to its foot
  const W = WAY, side = w + c + W.beside + W.wide / 2;
  const flatAt = (x, z) => { const p = world(x, 0, z); return [p.x, p.z]; };
  const route = [[gate.x, gate.z + W.start], flatAt(0, back - 9), flatAt(side, back - 2), flatAt(side, south + STAND.before), flatAt(-w, south + STAND.before)];
  const fill = [], joints = [], waves = [];
  let count = 0;
  for (let leg = 0; leg < route.length - 1; leg++) {
    const [ax, az] = route[leg], [bx, bz] = route[leg + 1], far = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / far, uz = (bz - az) / far;
    // two slabs side by side, row after row; where the way turns, the next leg begins where this one ends
    for (let done = leg ? W.wide / 2 : 0, row = 0; done < far - 0.4; row++) {
      const long = Math.min(W.long[0] + (W.long[1] - W.long[0]) * hash(leg, row, 91), far - done), split = (hash(leg, row, 92) - 0.5) * 0.5;
      for (const [from, to, n] of [[-W.wide / 2, split - W.gap / 2, 0], [split + W.gap / 2, W.wide / 2, 1]]) {
        const key = leg * 4000 + row * 2 + n;
        if (++count % W.sign[0] && hash(key, 1, 93) < W.missing) continue;   // (a slab with the wave on it is never among the missing)
        // its four corners, each a little out of square: along the way (a) and across it (b)
        const pts = [[done + W.gap / 2, from], [done + long - W.gap / 2, from], [done + long - W.gap / 2, to], [done + W.gap / 2, to]]
          .map(([a, b], i) => { const a2 = a + (hash(key, i, 94) - 0.5) * W.off, b2 = b + (hash(key, i, 95) - 0.5) * W.off; return [ax + ux * a2 - uz * b2, az + uz * a2 + ux * b2]; });
        for (const i of [0, 1, 2, 0, 2, 3]) fill.push(pts[i][0], 0.01, pts[i][1]);
        for (let i = 0; i < 4; i++) joints.push(pts[i][0], 0.02, pts[i][1], pts[(i + 1) % 4][0], 0.02, pts[(i + 1) % 4][1]);
        if (count % W.sign[0] === 0) {
          const mx = (pts[0][0] + pts[2][0]) / 2, mz = (pts[0][1] + pts[2][1]) / 2;
          for (const path of SIGNS.wave()) for (let j = 0; j < path.length - 1; j++) waves.push(mx + path[j][0] * W.sign[1], 0.02, mz - path[j][1] * W.sign[1], mx + path[j + 1][0] * W.sign[1], 0.02, mz - path[j + 1][1] * W.sign[1]);
        }
      }
      done += long;
    }
  }
  // the slabs lie in the ground: they are drawn right after it, so that every shadow and every light falls on them as on the sand
  const paving = mesh3(fill, flat(PAVING, { polygonOffset: false, depthWrite: false, side: THREE.DoubleSide }));
  paving.renderOrder = -0.9;
  const drawn = [paving, lines(joints, inkLine("ink", W.pen, { ...FINE, opacity: W.ink })), lines(waves, carve(SIGN.pen * 0.7))];
  for (const m of drawn) m.frustumCulled = false;   // the way is long: it is not judged by its middle
  scene.add(...drawn);

  let lit = 0;   // how far the lantern's light has drawn the way (0..1)
  return {
    mesh, box, foot,
    ring: { at: world(RING_AT.east, 0, south + RING_AT.before), hit: ring.hit },   // the ring: where it lies, and what a click on it hits
    way: { step, into, end, rise: sink },
    // every frame. open: the lantern stands in the ring with the blue flame; carried: the wanderer carries the lantern
    frame: (dt, t, open, carried) => {
      ring.frame(t, carried);
      lit = reduceMotion ? +open : THREE.MathUtils.clamp(lit + (open ? dt : -dt) / LIGHT.time, 0, 1);
      light.visible = lit > 0;
      lightFill.opacity = LIGHT.fill * lit;
      lightInk.opacity = lit;
    },
  };
};
