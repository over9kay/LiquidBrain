/* ------------------------------------------------------------------
   WIND COURT — the court of winds in the middle of the island in the
   sky (island.js builds the island and calls this for its court).

   A round court marked by a ring of low standing stones. A wind rose
   is cut into its floor: eight points, the four long ones to north,
   east, south and west. Beyond the east point and the west point lies
   a small round mark with a sail in it, one for each of the two great
   vanes that stand far out on the outermost stones. A mark shines once
   its vane has been turned into the wind.

   In the middle stands a bowl like the one under the island, cold, with
   a stone lid on it. In the north the court ends at the foot of the
   dome's high drum, and there is the gate: a porch of two posts and a
   beam, and between them two stone shutters, shut.

   Once both great vanes are turned into the wind, the wind is led
   through the court: the shutters swing open, onto the dark of a shaft
   that rises inside the drum, and the bowl's lid lifts and tips over.
   The bowl can then be lit with the lantern's warm flame. It burns for
   good, and its warm air, drawn into the gate by the wind, carries the
   wanderer up the shaft to the high terrace (scene.js, "the Wind
   Ruins"; the terrace is winddome.js).

   The stones, the bowl and the porch go into the island's own rock
   (one drawing, three tones), the cut lines into its fine lines. The
   shutters, the lid and the fire are drawn apart from it, because they
   move. With less motion they are open, or shut, at once, and the
   flames stand still.
------------------------------------------------------------------- */
import * as THREE from "three";
import { WARM } from "./lampkit.js";

/* tweak freely. All places are measured from the island's middle (x east, z south), all heights from its ground */
const COURT = { x: 2, z: 12, r: 16 };   // the middle of the court, and how far out its ring of stones stands
// the ring: how many places there are round it, which of them stay empty (0 is east, then south, west, north: the ways out
// and the gate), and a stone's width, height and thickness
const RING = { places: 12, open: [0, 3, 6, 9], stone: [1.4, 1.6, 0.9] };
// the wind rose: its outer round and its inner one, how far the long points and the short ones reach, half a point's
// width where it leaves the inner round (in degrees), and how many strokes a round is drawn with
const ROSE = { rim: 12.6, hub: 4.8, long: 12, short: 8.2, half: 17, strokes: 48 };
// a vane's mark: how far out it lies, how big its round is, and the sail in it (half its height, its length)
const MARK = { out: 14.3, r: 1.15, sail: [0.62, 0.8] };
// the bowl with its lid: its square foot (width, height), half its width at the foot and at the lip, the height of its lip;
// the lid's thickness, how far it stands out over the lip, how high its cap rises, and the knob on top (width, height)
// and how much of its width the walker keeps clear of. (It is lower than the bowl under the island: whoever stands behind it is still seen)
// leans: how far the lid, hinged at the bowl's eastern rim (the wind lifts it from the west), leans over once it is open
// (degrees: more than 90, so it hangs out past the rim and hides neither the fire nor the gate); soot: half the width
// of the soot in the bowl; step, aside: how far south of the lip the wanderer stands to light it, and how far to the
// side of its middle (less than 0: west, so that the lantern on its right hand comes over the lip)
const BOWL = { foot: [1.9, 0.9], neck: 1, wide: 3, lip: 1.5, lid: 0.25, over: 0.2, cap: 0.5, knob: [0.5, 0.35], room: 0.85, leans: 118, soot: 2.7, step: 0.55, aside: -0.5 };
// the bowl's fire: the heights of its flames and where across the bowl each stands, the seconds it takes to grow, how
// wide its glow lies on the court's floor and how strong it is
const FIRE = { flames: [[2.4, 0], [1.6, -1.1], [1.4, 1.15]], grows: 1.6, glow: 8, strength: 0.13 };
// the gate at the foot of the drum: how far south of the dome's middle it stands (the drum's own radius, handed over),
// half its opening, the height of its opening, its posts (width, depth), its beam (height, how far it juts out past the
// posts), how far back the shutters stand, their thickness, and how far apart their slats are cut;
// swings: how far each shutter swings out once the gate opens (degrees); time: the seconds that takes (the bowl's lid
// lifts with them); mouth: how far south of the porch the wanderer steps to be drawn in, once the bowl burns; out:
// and how far south of that it is set down when it comes back down the shaft, and how far to the side (less than 0:
// west), so that the bowl and its fire do not stand between it and the lens
const GATE = { half: 3.7, tall: 8.6, post: [1.4, 2.6], beam: [1.4, 0.5], back: 0.7, thick: 0.6, slat: 0.72, swings: 97, time: 2.6, mouth: 3.9, out: [-5.5, 2.4] };
const DARK = "lav";   // the colour of the dark in the open gate, and of the soot in the bowl
const REDRAW = 0.4;   // the lid's outline is worked out anew when the lens has moved this far (and all the while it lifts)
const CUT = 0.03;   // how far over the stone a cut line lies, so that it is not lost in it

/* lay the court. body: the island's rock, to which solids are added (add(shape, where)); at(x, y, z, turn): a place on the
   island; top: the height of the island's ground; dome: where the dome stands and how wide its drum is ({ x, z, r }).
   Gives back: floor (the cut lines, always drawn), marks ({ east, west }: for each vane's mark its lines (segs) and what
   they enclose, as triangles (fill), both to be drawn once more in light when its vane is turned), blocks (what stands in
   the walker's way, each [x, z, width, depth]), bowl ({ x, z, step: [x, z] }: where the bowl stands and where the
   wanderer stands to light it) and gate ({ x, z, face, step: [x, z], out: [x, z] }: the middle of the porch, where the
   shutters' south face stands, where the wanderer steps to be drawn in and where it is set down coming back) */
export const layCourt = ({ body, at, top, dome }) => {
  const C = COURT, floor = [], y = top + CUT;
  const blocks = [];
  const line = (into, x0, z0, x1, z1) => into.push(C.x + x0, y, C.z + z0, C.x + x1, y, C.z + z1);
  const round = (into, r, cx = 0, cz = 0) => { for (let i = 0; i < ROSE.strokes; i++) { const a = (i / ROSE.strokes) * Math.PI * 2, b = ((i + 1) / ROSE.strokes) * Math.PI * 2; line(into, cx + Math.cos(a) * r, cz + Math.sin(a) * r, cx + Math.cos(b) * r, cz + Math.sin(b) * r); } };

  // the ring of standing stones, each turned to face the middle
  for (let i = 0; i < RING.places; i++) {
    if (RING.open.includes(i)) continue;
    const a = (i / RING.places) * Math.PI * 2, [w, h, d] = RING.stone, x = C.x + Math.cos(a) * C.r, z = C.z + Math.sin(a) * C.r;
    body.add(new THREE.BoxGeometry(w, h, d), at(x, top + h / 2, z, Math.PI / 2 - a));
    blocks.push([x, z, Math.max(w * Math.abs(Math.sin(a)), d), Math.max(w * Math.abs(Math.cos(a)), d)]);
  }

  // the wind rose: two rounds, and eight points between them (a point: two edges and a spine)
  const R = ROSE, half = THREE.MathUtils.degToRad(R.half);
  const point = (into, a, reach) => {
    const tip = [Math.cos(a) * reach, Math.sin(a) * reach];
    for (const s of [-1, 1]) line(into, Math.cos(a + s * half) * R.hub, Math.sin(a + s * half) * R.hub, ...tip);
    line(into, Math.cos(a) * R.hub, Math.sin(a) * R.hub, ...tip);
  };
  round(floor, R.rim);
  round(floor, R.hub);
  for (let i = 0; i < 8; i++) point(floor, (i / 8) * Math.PI * 2, i % 2 ? R.short : R.long);
  // the two vanes' marks: a small round beyond the east point and beyond the west one, with a sail in it that points down the wind
  const mark = (side) => {
    const segs = [], fill = [], cx = side * MARK.out, [h, l] = MARK.sail, a = side > 0 ? 0 : Math.PI;
    round(segs, MARK.r, cx);
    line(segs, cx - l / 2, -h, cx - l / 2, h);
    line(segs, cx - l / 2, -h, cx + l / 2, 0);
    line(segs, cx - l / 2, h, cx + l / 2, 0);
    floor.push(...segs);
    point(segs, a, R.long);   // lit, the rose's own point on that side shines with it (it is cut already)
    // what the round and the point enclose
    const spot = (x, z) => fill.push(C.x + x, y - CUT / 2, C.z + z);
    for (let i = 0; i < ROSE.strokes; i++) { const u = (i / ROSE.strokes) * Math.PI * 2, v = ((i + 1) / ROSE.strokes) * Math.PI * 2; spot(cx, 0); spot(cx + Math.cos(v) * MARK.r, Math.sin(v) * MARK.r); spot(cx + Math.cos(u) * MARK.r, Math.sin(u) * MARK.r); }
    spot(Math.cos(a - half) * R.hub, Math.sin(a - half) * R.hub); spot(Math.cos(a + half) * R.hub, Math.sin(a + half) * R.hub); spot(Math.cos(a) * R.long, Math.sin(a) * R.long);
    return { segs, fill };
  };
  const marks = { east: mark(1), west: mark(-1) };

  // the bowl in the middle (its lid is makeCourt's: it lifts)
  const B = BOWL, [footW, footH] = B.foot;
  body.add(new THREE.BoxGeometry(footW, footH, footW), at(C.x, top + footH / 2, C.z));
  body.add(new THREE.CylinderGeometry(B.wide, B.neck, B.lip - footH, 18), at(C.x, top + (B.lip + footH) / 2, C.z));
  blocks.push([C.x, C.z, B.wide * 2 * B.room, B.wide * 2 * B.room]);

  // the gate: a porch against the drum (its two shutters are makeCourt's: they swing). The way stays clear of where
  // the open shutters stand out, south of the porch
  const G = GATE, gz = dome.z + dome.r, [postW, postD] = G.post, [beamH, jut] = G.beam, wide = (G.half + postW) * 2;
  for (const s of [-1, 1]) body.add(new THREE.BoxGeometry(postW, G.tall, postD), at(dome.x + s * (G.half + postW / 2), top + G.tall / 2, gz));
  body.add(new THREE.BoxGeometry(wide + jut * 2, beamH, postD + jut * 2), at(dome.x, top + G.tall + beamH / 2, gz));
  const face = gz + postD / 2 - G.back;   // where the shutters' south face stands
  const north = gz - postD / 2 - jut, south = face + G.half + 0.2;
  blocks.push([dome.x, (north + south) / 2, wide + jut * 2, south - north]);
  const mouth = gz + postD / 2 + G.mouth;

  return {
    floor, marks, blocks,
    bowl: { x: C.x, z: C.z, step: [C.x + B.aside, C.z + B.wide + B.step] },
    gate: { x: dome.x, z: gz, face, step: [dome.x, mouth], out: [dome.x + G.out[0], mouth + G.out[1]] },
  };
};

/* what moves: the gate's two shutters with the dark behind them, the bowl's lid, and the bowl's soot and fire. kit: the
   shared helpers; high: the island's group for what hangs in the sky; makeBody: a drawing of its own for the lid; mats:
   the island's three tones; fineInk, firmInk: its pens; flame, spark: the Lamp Well's flame and the spark that carries
   it (lampkit.js); top: the height of the island's ground; court: what layCourt gave back; open: does the gate stand
   open already; lit: does the bowl burn already.
   Gives back: mesh (what a click on the bowl hits), isOpen(), open() (the shutters swing out and the lid lifts),
   isLit(), light(from, done) (a spark flies from `from`, a place in the world, into the bowl, which burns from then on;
   done is called as it catches) and frame(dt, t, eye) for every frame (eye: where the lens stands in the world) */
export const makeCourt = ({ kit, high, makeBody, mats, fineInk, firmInk, flame, spark, top, court, open: wasOpen, lit: wasLit }) => {
  const { pen, flat, hollow, lines, circleSegs, reduceMotion } = kit;
  const G = GATE, B = BOWL, gate = court.gate, bowl = court.bowl;
  const smooth = (k) => k * k * (3 - 2 * k);

  // the dark of the shaft, seen between the posts once the shutters stand open
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(G.half * 2, G.tall), hollow(DARK, { side: THREE.DoubleSide }));
  dark.position.set(gate.x, top + G.tall / 2, gate.face - G.thick - 0.05);
  high.add(dark);
  // the two shutters, each hinged at its post: where the two meet, a frame set into each, and the slats across it
  const inset = 0.45, fz = G.thick / 2 + CUT;
  const leaves = [-1, 1].map((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(gate.x + s * G.half, top, gate.face - G.thick / 2);
    const box = new THREE.BoxGeometry(G.half, G.tall, G.thick).translate(-s * G.half / 2, G.tall / 2, 0);
    const x0 = -s * inset, x1 = -s * (G.half - inset), cuts = [];
    const cut = (xa, ya, xb, yb) => cuts.push(xa, ya, fz, xb, yb, fz);
    cut(x0, inset, x1, inset); cut(x1, inset, x1, G.tall - inset); cut(x1, G.tall - inset, x0, G.tall - inset); cut(x0, G.tall - inset, x0, inset);
    for (let y = inset + G.slat; y < G.tall - inset - 0.1; y += G.slat) cut(x0, y, x1, y);
    hinge.add(new THREE.Mesh(box, mats[0]), lines([...new THREE.EdgesGeometry(box).attributes.position.array, ...cuts], fineInk, { sub: 0.2 }));
    high.add(hinge);
    return { hinge, s };
  });

  // the bowl: the soot in it, with a line round it
  const g = new THREE.Group();
  g.position.set(bowl.x, top, bowl.z);
  high.add(g);
  const soot = new THREE.Mesh(new THREE.CircleGeometry(B.soot, 26), hollow(DARK, { polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  soot.rotation.x = -Math.PI / 2;
  soot.position.y = B.lip + 0.005;
  const round = circleSegs(B.soot, B.soot, 26), rim = [];
  for (let k = 0; k < round.length; k += 3) rim.push(round[k], B.lip + 0.012, round[k + 1]);
  g.add(soot, lines(rim, fineInk, { sub: 0.2 }));
  // its lid, hinged at the bowl's eastern rim: a round slab with a low cap and a knob
  const R = B.wide + B.over, lid = new THREE.Group(), set = (y) => new THREE.Matrix4().makeTranslation(-R, y, 0);
  lid.position.set(R, B.lip, 0);
  const own = makeBody();
  own.add(new THREE.CylinderGeometry(R, R, B.lid, 18), set(B.lid / 2));
  own.add(new THREE.ConeGeometry(B.wide * 0.86, B.cap, 18), set(B.lid + B.cap / 2));
  own.add(new THREE.BoxGeometry(B.knob[0], B.knob[1], B.knob[0]), set(B.lid + B.cap * 0.8 + B.knob[1] / 2));
  const made = own.finish();
  made.geos.forEach((geo, i) => { const m = new THREE.Mesh(geo, mats[i]); m.frustumCulled = false; lid.add(m); });
  const firm = lines([], firmInk, { sub: 0.2, byPlace: true });
  lid.add(lines(made.inner, fineInk, { sub: 0.2 }), firm);
  g.add(lid);
  // the fire, and its glow on the court's floor
  const flames = FIRE.flames.map(([tall, x], k) => { const fl = flame(tall, 7.7 + k * 2.1); fl.group.position.set(x, B.lip, 0.02 * k); g.add(fl.group); return fl; });
  const glowMat = flat(WARM.light, { side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), glow = new THREE.Mesh(new THREE.CircleGeometry(FIRE.glow, 36), glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = CUT;
  glow.renderOrder = -0.76;   // under every line
  g.add(glow);
  const sparks = spark(g);
  // what a click on the bowl hits: something as big as the bowl, not drawn
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(B.wide, B.wide * 0.6, B.lip + 0.6, 12));
  mesh.position.y = (B.lip + 0.6) / 2;
  mesh.visible = false;
  mesh.userData.courtbowl = true;   // click it to go to it: to light it, or (once it burns) to be carried up by its warm air
  g.add(mesh);

  let open = wasOpen, k = open ? 1 : 0, lit = wasLit, burning = lit ? 1 : 0, shown = -1;
  const from = new THREE.Vector3(1e9, 0, 0), eye = new THREE.Vector3();
  const frame = (dt, t, lens) => {
    if (open && k < 1) k = reduceMotion ? 1 : Math.min(1, k + dt / G.time);
    if (k !== shown) {
      const e = smooth(k);
      for (const { hinge, s } of leaves) hinge.rotation.y = s * THREE.MathUtils.degToRad(G.swings) * e;
      lid.rotation.z = -THREE.MathUtils.degToRad(B.leans) * e;
    }
    // the lid's outline, from where the lens stands, as the lifted lid has it
    lid.updateWorldMatrix(true, false);
    lid.worldToLocal(eye.copy(lens));
    if (k !== shown || eye.distanceTo(from) > REDRAW) { pen.setSegs(firm, made.outline(eye)); from.copy(eye); }
    shown = k;
    burning = lit ? (reduceMotion ? 1 : Math.min(1, burning + dt / FIRE.grows)) : 0;
    flames.forEach(fl => fl.frame(t, burning));
    glowMat.opacity = FIRE.strength * burning * (reduceMotion ? 1 : 0.85 + 0.15 * Math.sin(t * 2.7 + 2) * Math.sin(t * 1.3));
    sparks.frame(dt);
  };
  return {
    mesh,
    isOpen: () => open,
    open: () => { open = true; },
    isLit: () => lit,
    light: (at, done) => { if (lit) return done(); return sparks.fly(at, g.localToWorld(new THREE.Vector3(0, B.lip, 0)), () => { lit = true; done(); }); },
    frame,
  };
};
