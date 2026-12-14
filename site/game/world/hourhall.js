/* ------------------------------------------------------------------
   HOUR HALL — the hall of marks of the Ring of Hours: a square hall
   in the north of the round, in its three times.

   Long ago it is whole and shut: its doors, in the south wall, are
   barred from inside. Lamps burn in it, and on its back wall, the
   north one, a painting stands whole: four signs, one over the
   other, the first lowest, each with as many dots beside it as its
   place in the row. Whoever stands inside sees the hall cut open
   toward the lens, as the tower is: of the south wall only a kerb,
   and no roof. Coming to the doors from inside lifts the bar, and
   they stand open long ago from then on.

   Now its walls stand worn out of the sand and there is no way in:
   the doorway is choked. Over the low south wall the back wall can
   be seen, broken off just over the lowest band of the painting,
   the first of the four signs.

   Far ahead a giant's roots have split the back wall. The gap, under
   an arch of root, is the way in; the doorway lies under its fallen
   beam.

   In the hall's middle stands its own sundial (world/hourdial.js),
   in every time. Far ahead it is reached, and whoever turns it there
   stands in the hall of another time.

   The four signs themselves are drawn here too (SIGNS, ORDER): the
   tower's top door asks for them in the painting's order.

   Built bare, with the tools of world/hourring.js.
------------------------------------------------------------------- */
import * as THREE from "three";
import { TRUNK } from "./hourgrove.js";
import { WARM } from "./lampkit.js";

/* tweak freely. Places are measured from the middle of the round (x east, z south) */
// the hall: where the outer faces of its west, east, north and south wall lie, how thick a wall is, and how tall it
// stands long ago
const HALL = { west: -10, east: 10, north: -52, south: -32, wall: 1.2, tall: 8 };
const PIECE = 7;    // a wall that runs north to south is built in pieces of at most this length: each sinks away by itself before the lens would cut it
const DOOR = { wide: 3.2, tall: 4.4 };          // the doorway in the middle of the south wall
const ROOF = { thick: 0.7, eave: 0.6 };         // the flat roof: how thick, and how far it stands out past the walls
const KERB = 0.5;   // seen from inside, this much of the south wall is drawn: it shows where the wall stands and hides nobody
// the bar across the doors, seen from inside: how high it lies, how thick it is, the two posts it lies in (thickness,
// height), how tall it stands once it is lifted and leans beside the doorway; stand: how far from the wall the
// wanderer stands at the doors, inside and outside; near: how close to the inner place it must come for the bar to be lifted
const BAR = { high: 0.85, thick: 0.28, post: [0.5, 1.5], long: 3.4, stand: 1.5, near: 0.9 };
const DIAL = [0, -42];   // where the hall's sundial stands
// the painting on the back wall: how wide it is, how high over the floor its foot lies, how tall one band is, how big
// a sign is drawn in its band and how far east of the painting's middle; the dots beside it: how big, how far apart,
// and how far west of the middle the row begins; pen and ink: how thick its lines are and how strongly they show
const PAINTING = { wide: 8, foot: 2.3, band: 1.25, sign: 0.95, east: 0.7, dot: 0.075, apart: 0.3, west: 2.6, pen: 2, ink: 0.85 };
// the painting's ground, by day and by night: long ago, in lamp light, and now, weathered
export const PLASTER = { lit: "light-dark(#fff8e0, #ffe6a8)", worn: "light-dark(#f6efdc, #8f8aa6)" };
// the lamps that burn long ago: where they stand, a lamp's post (thickness, height), its flame (width, height), and the
// short rays over the flame (how many, how long)
const LAMPS = { at: [[-7.8, -50], [7.8, -50], [-8.6, -41], [8.6, -41]], post: [0.2, 2.7], flame: [0.2, 0.42], rays: [3, 0.3] };
const REACH = 4.2;   // how far the light reaches across the paving by night
// what still stands of the walls now, out of the sand, and far ahead, between the roots: for each side the stretches
// [from, to, how tall] (north and south: along x; east and west: along z). Now the stretch behind the painting stands
// just over its lowest band. Far ahead the north wall has a gap: the way in
const NOW = {
  north: [[-10, -4.4, 4.7], [-4.4, 4.4, 3.72], [4.4, 10, 2.9]],
  east: [[-50.8, -45, 3.4], [-45, -38.5, 4.5], [-38.5, -33.2, 2.7]],
  south: [[-10, -1.6, 1.7], [1.6, 10, 2.1]],
  west: [[-50.8, -44, 4.2], [-44, -38, 3], [-38, -33.2, 3.6]],
};
const AHEAD = {
  north: [[-10, -5, 3.2], [-5, 1.9, 1.8], [6.5, 10, 2.4]],
  east: [[-50.8, -45, 2.6], [-45, -38.5, 3.8], [-38.5, -33.2, 2.2]],
  south: [[-10, -1.6, 1.8], [1.6, 10, 1.4]],
  west: [[-50.8, -46, 3.4], [-46, -39, 2], [-39, -33.2, 3]],
};
const HEAP = 1.5;   // how tall the sand lies in the doorway now
// far ahead: the root that arches over the gap in the back wall (where its middle lies, half its span, how thick it
// is), and the doors' fallen beam (how long, how thick, how it lies, in radians)
const ROOT = { x: 4.2, half: 2.75, thick: 0.45 };
const BEAM = { long: 5, thick: 1.1, turn: 0.1 };

/* the four signs, each a few strokes in a square one unit wide about its middle (x to the right, y up), and the
   order the painting shows them in, lowest first: a flame, a curl of wind, a sundial's pointer, a wave. They are what
   the three temples stand for, in the order they are walked, and what comes after them */
const wave = (y) => Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [-0.44 + u * 0.88, y + 0.08 * Math.sin(u * Math.PI * 3)]; });
export const SIGNS = {
  flame: () => [
    [[0, 0.44], [0.13, 0.2], [0.23, -0.04], [0.2, -0.24], [0, -0.36], [-0.2, -0.24], [-0.23, -0.04], [-0.13, 0.2], [0, 0.44]],
    [[0, 0.08], [0.08, -0.1], [0, -0.22], [-0.08, -0.1], [0, 0.08]],
    [[-0.3, -0.45], [0.3, -0.45]],
  ],
  // a line that ends in a curl, as the wind is drawn in the air
  curl: () => [[[-0.46, -0.32], ...Array.from({ length: 21 }, (_, i) => { const a = -Math.PI / 2 + i / 20 * Math.PI * 3.2, r = 0.36 - 0.28 * i / 20; return [0.08 + Math.cos(a) * r, 0.04 + Math.sin(a) * r]; })]],
  // the pointer, standing on the drum's top
  fin: () => [[[-0.46, -0.32], [0.46, -0.32]], [[-0.36, -0.32], [0.14, 0.4], [0.36, -0.32]]],
  wave: () => [wave(0.16), wave(-0.14)],
};
export const ORDER = ["flame", "curl", "fin", "wave"];

export const layHall = (looks, makeHourDial) => {
  const { kit } = looks.always, { flat, shaded, hollow, figure, inkLine, SHADE_INK } = kit;
  const H = HALL, w = H.wall, stone = [flat("lav-lt"), shaded("lav")], faces = [stone[1], stone[1], stone[0], stone[1], stone[0], stone[1]];
  const inner = { west: H.west + w, east: H.east - w, north: H.north + w, south: H.south - w };   // the walls' inner faces
  const door = DOOR.wide / 2;
  // a block of stone from one corner to the other, so tall (more.y: how high over the ground it hangs)
  const box = (b, x0, z0, x1, z1, tall, more) => {
    const dx = (x1 - x0) / 2, dz = (z1 - z0) / 2;
    return b.stand((x0 + x1) / 2, (z0 + z1) / 2, 0, [[new THREE.BoxGeometry(dx * 2, tall, dz * 2).translate(0, tall / 2 + (more && more.y || 0), 0), faces]], [[-dx, -dz], [dx, -dz], [dx, dz], [-dx, dz]], tall, more);
  };
  // a stretch of one of the hall's walls; what is handed back is that stretch (north and south only)
  const wall = (b, side, from, to, tall, more) => {
    if (side === "north") return box(b, from, H.north, to, inner.north, tall, more);
    if (side === "south") return box(b, from, inner.south, to, H.south, tall, more);
    const x0 = side === "west" ? H.west : inner.east, n = Math.ceil((to - from) / PIECE);
    for (let i = 0; i < n; i++) box(b, x0, from + (to - from) * i / n, x0 + w, from + (to - from) * (i + 1) / n, tall, more);
    return null;
  };

  /* ---------- the painting: so many of its bands, from the lowest up, on a wall whose middle lies at x = 0. It is
     laid on that wall's south face and sinks away with it ---------- */
  const carve = inkLine(SHADE_INK, PAINTING.pen, { over: 0, wob: 0.4, opacity: PAINTING.ink }), dot = new THREE.CircleGeometry(PAINTING.dot, 10), dark = flat(SHADE_INK);
  const paint = (on, bands, ground) => {
    const P = PAINTING, tall = P.band * bands, z = w / 2 + 0.02, g = new THREE.Group(), segs = [];
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(P.wide, tall), flat(ground));
    panel.position.set(0, P.foot + tall / 2, z);
    g.add(panel);
    const stroke = (path) => { for (let i = 0; i < path.length - 1; i++) segs.push(path[i][0], path[i][1], z + 0.012, path[i + 1][0], path[i + 1][1], z + 0.012); };
    stroke([[-P.wide / 2, P.foot + tall], [-P.wide / 2, P.foot], [P.wide / 2, P.foot], [P.wide / 2, P.foot + tall], ...(bands === ORDER.length ? [[-P.wide / 2, P.foot + tall]] : [])]);   // (a painting that is broken off has no upper edge)
    for (let k = 0; k < bands; k++) {
      const y = P.foot + P.band * (k + 0.5);
      if (k) stroke([[-P.wide / 2, y - P.band / 2], [P.wide / 2, y - P.band / 2]]);
      for (const path of SIGNS[ORDER[k]]()) stroke(path.map(([sx, sy]) => [P.east + sx * P.sign, y + sy * P.sign]));
      for (let i = 0; i <= k; i++) {
        const m = new THREE.Mesh(dot, dark);
        m.position.set(-P.west + i * P.apart, y, z + 0.012);
        g.add(m);
      }
    }
    g.add(kit.lines(segs, carve, { sub: 0.2 }));
    on.add(g);
  };

  /* ---------- its sundial, in the middle of the floor in every time ---------- */
  const dial = makeHourDial(looks.always, DIAL, { name: "hall" });

  /* ---------- long ago: the hall whole. What stops the walker is there whenever it is long ago; the south wall and
     the roof are drawn only for whoever stands outside, the kerb and the bar only for whoever stands inside ---------- */
  const then = looks.then, outside = then.when((state) => !state.hall), within = then.when((state) => state.hall);
  paint(wall(then, "north", H.west, H.east, H.tall), ORDER.length, PLASTER.lit);
  wall(then, "east", inner.north, inner.south, H.tall);
  wall(then, "west", inner.north, inner.south, H.tall);
  then.shut(H.west, inner.south, -door, H.south);
  then.shut(door, inner.south, H.east, H.south);
  then.when((state) => !state.bar).shut(-door, inner.south, door, H.south);
  const seen = { blocks: false };
  wall(outside, "south", H.west, -door, H.tall, seen);
  wall(outside, "south", door, H.east, H.tall, seen);
  wall(outside, "south", -door, door, H.tall - DOOR.tall, { blocks: false, y: DOOR.tall });
  box(outside, H.west - ROOF.eave, H.north - ROOF.eave, H.east + ROOF.eave, H.south + ROOF.eave, ROOF.thick, { blocks: false, y: H.tall });
  // the doors from outside: shut, two leaves with their studs; open, the dark of the hall
  const leaves = new THREE.Group(), opening = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.wide, DOOR.tall).translate(0, DOOR.tall / 2, H.south + 0.03), hollow("lav"));
  const leaf = new THREE.PlaneGeometry(DOOR.wide, DOOR.tall).translate(0, DOOR.tall / 2, H.south + 0.03), studs = [0, 0, H.south + 0.04, 0, DOOR.tall, H.south + 0.04];
  for (const side of [-1, 1]) for (const y of [0.9, 2.2, 3.5]) studs.push(side * door * 0.25, y, H.south + 0.04, side * door * 0.75, y, H.south + 0.04);
  leaves.add(new THREE.Mesh(leaf, shaded("lav")), kit.lines([...outside.edges(leaf), ...studs], outside.firm));
  outside.when((state) => !state.bar).group.add(leaves);
  outside.when((state) => state.bar).group.add(opening);
  // from inside: the kerb, the two posts beside the doorway, and the bar in them (lifted, it leans beside the doorway)
  const [post, high] = BAR.post, mid = (inner.south + H.south) / 2;
  wall(within, "south", H.west, -door - post, KERB, seen);
  wall(within, "south", door + post, H.east, KERB, seen);
  for (const side of [-1, 1]) box(within, side * door + (side < 0 ? -post : 0), inner.south, side * door + (side < 0 ? 0 : post), H.south, high, seen);
  const barred = within.when((state) => !state.bar), lifted = within.when((state) => state.bar);
  wall(barred, "south", -door, door, KERB, seen);
  box(barred, -door - post - 0.3, mid - BAR.thick / 2, door + post + 0.3, mid + BAR.thick / 2, BAR.thick, { blocks: false, y: BAR.high });
  box(lifted, -door - post - 0.6 - BAR.thick, mid - BAR.thick / 2, -door - post - 0.6, mid + BAR.thick / 2, BAR.long, seen);
  // what is clicked for the doors: the doorway itself (not drawn)
  const way = new THREE.Mesh(new THREE.BoxGeometry(DOOR.wide + post * 2, DOOR.tall, w + 0.6).translate(0, DOOR.tall / 2, mid));
  way.visible = false;
  then.hit(way, "hourbar");
  // the lamps, burning
  const L = LAMPS, [thick, tall] = L.post, [fw, fh] = L.flame, [rays, long] = L.rays;
  const postGeo = new THREE.CylinderGeometry(thick * 0.7, thick, tall, 6).translate(0, tall / 2, 0), cup = new THREE.CylinderGeometry(thick * 2, thick, 0.2, 8).translate(0, tall + 0.1, 0);
  const flame = new THREE.SphereGeometry(1, 8, 6).scale(fw, fh, fw).translate(0, tall + 0.2 + fh, 0), heart = new THREE.SphereGeometry(1, 6, 4).scale(fw * 0.5, fh * 0.5, fw * 0.5).translate(0, tall + 0.2 + fh * 0.7, 0.02);
  for (const [x, z] of L.at) {
    const lamp = then.stand(x, z, 0, [[postGeo, stone[1]], [cup, stone[1]], [flame, flat(WARM.flame), false], [heart, flat(WARM.heart), false]], [[-thick, -thick], [thick, -thick], [thick, thick], [-thick, thick]], tall + fh * 2, { small: true });
    const over = [];
    for (let i = 0; i < rays; i++) { const lean = (i - (rays - 1) / 2) * 0.6, y = tall + 0.35 + fh * 2; over.push(Math.sin(lean) * 0.25, y, 0, Math.sin(lean) * (0.25 + long), y + Math.cos(lean) * long, 0); }
    lamp.add(kit.lines(over, then.firm));
    // The pair by the painting stand in the corners. The other pair shine across the hall toward the dial.
    const edge = x < 0 ? inner.west : inner.east, at = then.world(x, tall + fh, z);
    if (z - inner.north < REACH) within.lamplight(at, edge, inner.north, REACH, x < 0 ? 270 : 180, 90);
    else within.lamplight(at, edge, z, REACH, x < 0 ? -90 : 90, 180);
  }

  /* ---------- now: the worn walls with no way in, the sand in the doorway, and what is left of the painting ---------- */
  const now = looks.now;
  for (const side of Object.keys(NOW)) NOW[side].forEach(([from, to, high], i) => { const s = wall(now, side, from, to, high); if (side === "north" && i === 1) paint(s, 1, PLASTER.worn); });
  now.floor(new THREE.PlaneGeometry(inner.east - inner.west, inner.south - inner.north), now.ground("ochre-dk"), 1, (inner.west + inner.east) / 2, (inner.north + inner.south) / 2);
  const heap = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(door + 0.5, HEAP, w * 1.5);
  now.stand(0, mid, 0, [[heap, flat("ochre-dk"), false]], [[-door, -w / 2], [door, -w / 2], [door, w / 2], [-door, w / 2]], HEAP * 0.7);

  /* ---------- far ahead: the split walls, the gap in the back wall under its arch of root, the fallen beam in the doorway ---------- */
  const ahead = looks.ahead, R = ROOT, bark = figure(TRUNK);
  for (const side of Object.keys(AHEAD)) for (const [from, to, high] of AHEAD[side]) wall(ahead, side, from, to, high);
  const foot = (x) => [[x - R.thick, -R.thick], [x + R.thick, -R.thick], [x + R.thick, R.thick], [x - R.thick, R.thick]];
  const arch = ahead.stand(R.x, H.north + w / 2, 0, [[new THREE.TorusGeometry(R.half, R.thick, 8, 18, Math.PI), bark, false]], [[-R.half - R.thick, -R.thick], [R.half + R.thick, -R.thick], [R.half + R.thick, R.thick], [-R.half - R.thick, R.thick]], R.half + R.thick, { boxes: [foot(-R.half), foot(R.half)] });
  const bow = (r) => Array.from({ length: 18 }, (_, i) => { const p = (k) => [Math.cos(Math.PI * k / 18) * r, Math.sin(Math.PI * k / 18) * r, 0]; return [...p(i), ...p(i + 1)]; }).flat();
  arch.add(kit.lines([...bow(R.half + R.thick), ...bow(R.half - R.thick)], ahead.firm));
  ahead.stand(0.3, mid, BEAM.turn, [[new THREE.BoxGeometry(BEAM.long, BEAM.thick, BEAM.thick).translate(0, BEAM.thick / 2, 0), faces]], [[-BEAM.long / 2, -BEAM.thick / 2], [BEAM.long / 2, -BEAM.thick / 2], [BEAM.long / 2, BEAM.thick / 2], [-BEAM.long / 2, BEAM.thick / 2]], BEAM.thick);

  const spot = new THREE.Vector3();
  return {
    dial,
    within: (x, z) => { looks.always.group.worldToLocal(spot.set(x, 0, z)); return spot.x > H.west && spot.x < H.east && spot.z > H.north && spot.z < H.south; },   // is this spot of the plain inside the hall (or in its doorway)?
    // the doors: where the wanderer stands at them inside the hall and outside it, and how close to the first it must come for the bar to be lifted
    door: { inside: then.world(0, 0, inner.south - BAR.stand), outside: then.world(0, 0, H.south + BAR.stand), near: BAR.near },
    middle: looks.always.world(DIAL[0] + 1, 0, DIAL[1] + 3.1),   // a place in the hall, by its sundial (for the debug window)
    behind: ahead.world(R.x, 0, H.north - 4),                    // one north of it, before the gap in its back wall
    front: then.world(0, 0, H.south + 5),                        // and one before its doors
  };
};
