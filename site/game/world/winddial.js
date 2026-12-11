/* ------------------------------------------------------------------
   WIND DIAL — the sundial in the floor under the broken dome of the
   island in the sky, its three stones, and the relief on the wall
   that still stands (island.js builds the island and calls this; the
   dome is winddome.js, the bronze ring over the floor windring.js).

   The whole floor of the terrace is a sundial. Round its middle lie
   three rounds, and hour lines fan out from the inner one to the
   north, the way a pointer's shadow falls. In the middle is a narrow
   slot: there the pointer stood, which now sits on the crown of the
   last standing rib.

   At the ends of three hour lines in the east stand three stones.
   Each carries a small picture of the same tower: whole, with a roof;
   half buried in a dune, its top broken off; and held up in the
   branches of a tree. They are three times of one place.

   On the wall that still stands in the north a relief is cut: such a
   dial, a figure that walks round it with a lantern on a staff, and
   the pointer's shadow, which falls away from the lantern and so
   turns as the figure walks.

   Nothing here does anything yet. It tells what the pointer is for,
   in the place the stone ring on the north rim looks at
   (sightring.js). The stones and the relief can be looked at from
   close (scene.js, "the Wind Ruins").

   The three stones are part of the island's rock; what is cut and
   drawn is made here.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely. Places are measured from the dome's middle (x east, z south), heights from the terrace's floor.
   Directions round the dome are in degrees: 0 is east, 90 south, 180 west, 270 north */
// the dial in the floor. slot: the slot's width and length (it lies north to south); rounds: the radii of its three
// rounds; fan: from where to where the hour lines fan out, and into how many hours that is cut; marks: how many short
// marks lie between the two outer rounds, all the way round; segs: with how many strokes a round is drawn
const DIAL = { slot: [0.36, 1.7], rounds: [2.6, 11, 12.2], fan: [135, 405], hours: 18, marks: 48, segs: 64 };
// the three stones: where each stands ([direction, how far out]: each at the end of an hour line, and so that none
// hides another from the middle of the floor) and which picture it carries. wide, tall, deep: a stone's size; line:
// how far before a stone its hour line ends; stand: where the wanderer stands to look at one, measured from the
// middle of its face (to the west of it, so that it does not stand before the picture, and to the south)
const STONES = { at: [[330, 15.5, "whole"], [360, 15.5, "buried"], [405, 15, "held"]], wide: 2.4, tall: 3.4, deep: 0.8, line: 0.8, stand: [-1.9, 1.6] };
// the relief: which column of the dome's shell it is cut into (winddome.js counts them), how high over the floor its
// lower edge lies, and its width and height; stand: where the wanderer stands to look at it, measured from the middle
// of the wall's foot (along the wall, to the west of the picture, and out from the wall)
const RELIEF = { column: 11, low: 1.5, wide: 8, tall: 4.4, stand: [-4.9, 2.4] };
// what is cut into stone: how thick in pixels at full weight, and how strongly it shows
const CARVE = { pen: 2.1, ink: 0.8 };
const DARK = "lav";   // the colour of a dark opening (as the well beside it)
const CUT = 0.03;     // how far over the stone a drawn line lies, so that it is not lost in it

const round = (cx, cy, r, n = 10) => Array.from({ length: n + 1 }, (_, j) => [cx + Math.cos(j / n * Math.PI * 2) * r, cy + Math.sin(j / n * Math.PI * 2) * r]);

/* the three pictures of the tower, as strokes of [x, y] points on a stone's face (x from its middle, y from its foot;
   the face is STONES.wide wide and STONES.tall tall). The tower is the same width in all three, and the ground lies at
   the same height: it is one place */
const GROUND = 0.7, HALF = 0.3;   // the height of the ground line in a picture, and half the tower's width
export const TOWER = {
  // long ago: it stands whole, with a gallery under a pointed roof, a door and a narrow window, in a round of water
  whole: () => [
    [[-1, GROUND], [1, GROUND]],
    [[-HALF, GROUND], [-HALF, 2.3], [HALF, 2.3], [HALF, GROUND]],
    [[-HALF - 0.12, 2.3], [-HALF - 0.12, 2.45], [HALF + 0.12, 2.45], [HALF + 0.12, 2.3], [-HALF - 0.12, 2.3]],
    [[-HALF - 0.05, 2.45], [0, 3.05], [HALF + 0.05, 2.45]],
    [[-0.1, GROUND], [-0.1, 1.05], [0, 1.15], [0.1, 1.05], [0.1, GROUND]],
    [[0, 1.6], [0, 1.9]],
    [[-0.9, 0.52], [-0.72, 0.56], [-0.54, 0.52]], [[0.54, 0.52], [0.72, 0.56], [0.9, 0.52]], [[-0.2, 0.42], [0, 0.46], [0.2, 0.42]],
  ],
  // now: a dune lies against it, half way up, and its top is broken off
  buried: () => [
    [[-1, 0.95], [-0.62, 1.12], [-0.3, 1.42], [0.02, 1.58], [0.36, 1.44], [0.7, 1.2], [1, 1.1]],
    [[-HALF, 1.42], [-HALF, 2.2], [-0.12, 2.04], [0.02, 2.3], [0.16, 2.08], [HALF, 2.24], [HALF, 1.47]],
    [[0, 1.75], [0, 1.95]],
    [[-0.8, 0.8], [-0.5, 0.86]], [[0.45, 0.92], [0.8, 0.86]], [[-0.2, 1.1], [0.15, 1.16]],
  ],
  // far ahead: a tree has grown under it and holds what is left of it up in its branches
  held: () => [
    [[-1, GROUND], [1, GROUND]],
    [[-0.16, GROUND], [-0.1, 1.2], [-0.12, 1.55]], [[0.16, GROUND], [0.1, 1.2], [0.12, 1.55]],
    [[-0.12, 1.55], [-0.46, 1.8], [-0.6, 2.25], [-0.5, 2.7]], [[0.12, 1.55], [0.5, 1.82], [0.64, 2.3], [0.52, 2.78]],
    [[-0.28, GROUND], [-0.16, 0.86]], [[0.3, GROUND], [0.16, 0.88]],
    [[-HALF + 0.04, 1.72], [-HALF, 2.5], [-0.12, 2.34], [0.02, 2.6], [0.16, 2.38], [HALF, 2.54], [HALF - 0.02, 1.74], [-HALF + 0.04, 1.72]],
    [[0, 2.02], [0, 2.22]],
    round(-0.74, 2.78, 0.22, 8), round(0.76, 2.88, 0.22, 8), round(-0.34, 3.02, 0.2, 8), round(0.36, 3.08, 0.2, 8), round(0.02, 2.95, 0.17, 8),
  ],
};

/* the relief, as strokes of [x, y] points (x from its middle, y from its lower edge; it is RELIEF.wide wide and
   RELIEF.tall tall). A dial lies in the middle, seen from a little above; three times the same figure stands at its rim
   with a lantern (to the left of it, behind it, to the right of it), and each time the pointer's shadow falls to the
   other side of the dial */
const relief = () => {
  const paths = [], cx = 0, cy = 1.35, rx = 2.7, ry = 0.8;
  const rim = (deg, k = 1) => { const a = THREE.MathUtils.degToRad(deg); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; };
  // the dial: its round, a smaller one inside it, short hour marks between them, and the pointer standing in the middle
  paths.push(Array.from({ length: 33 }, (_, j) => rim(j / 32 * 360)), Array.from({ length: 25 }, (_, j) => rim(j / 24 * 360, 0.82)));
  for (let d = 0; d < 360; d += 30) paths.push([rim(d, 0.82), rim(d, 1)]);
  paths.push([[cx - 0.32, cy], [cx + 0.32, cy], [cx + 0.32, cy + 0.75], [cx - 0.32, cy]]);
  // the figure with its lantern, three times on its way round, and each time the shadow that falls away from it
  for (const deg of [180, 90, 0]) {
    const [fx, fy] = rim(deg, 1.32), [sx, sy] = rim(deg + 180, 0.78);
    paths.push(round(fx, fy + 0.95, 0.13, 8), [[fx - 0.05, fy + 0.83], [fx - 0.3, fy + 0.05], [fx + 0.3, fy + 0.05], [fx + 0.05, fy + 0.83]]);
    paths.push([[fx - 0.08, fy + 0.05], [fx - 0.08, fy - 0.12]], [[fx + 0.08, fy + 0.05], [fx + 0.08, fy - 0.12]]);
    const lx = fx + (deg === 0 ? -0.5 : 0.5);   // the staff stands on the side toward the dial
    paths.push([[lx, fy - 0.1], [lx, fy + 1.42]], [[lx - 0.12, fy + 1.42], [lx + 0.12, fy + 1.42], [lx + 0.12, fy + 1.7], [lx - 0.12, fy + 1.7], [lx - 0.12, fy + 1.42]]);
    paths.push([[lx - 0.3, fy + 1.56], [lx - 0.2, fy + 1.56]], [[lx + 0.2, fy + 1.56], [lx + 0.3, fy + 1.56]], [[lx, fy + 1.78], [lx, fy + 1.9]]);
    paths.push([[cx, cy], [sx, sy]], [[sx - 0.09, sy - 0.05], [sx + 0.09, sy + 0.05]], [[sx - 0.09, sy + 0.05], [sx + 0.09, sy - 0.05]]);
  }
  // the way it goes on: a bow under the dial, from the last figure back toward the first, with a small head at its end
  const bow = Array.from({ length: 13 }, (_, j) => rim(318 - j * 8, 1.5));
  paths.push(bow, [bow[12], [bow[12][0] + 0.24, bow[12][1] + 0.03]], [bow[12], [bow[12][0] + 0.05, bow[12][1] - 0.2]]);
  return paths;
};

/* lay what never moves. body: the island's rock, to which solids are added; at(x, y, z, turn): a place on the island;
   dome: where the dome's middle lies on the island and how high its terrace is ({ x, z, top }); wall(column): the
   inside of the lowest band of a column of the dome's shell (winddome.js).
   Gives back: lines (the dial's lines, for the island's fine pen), carved (what is cut into the stones and the wall),
   slot ({ x, z, wide, long }), blocks (what stands in a flier's way on the terrace, each [x, z, width, depth]) and
   sights (what can be looked at from close: for each its name, where one stands for that ([x, z]), what the lens comes
   close to ({ x, z }), and the middle and size of what a click hits there ({ at: Vector3, size: [w, h], turn })) */
export const layDial = ({ body, at, dome, wall }) => {
  const D = DIAL, S = STONES, lines = [], carved = [], blocks = [], sights = [], y = dome.top + CUT;
  const on = (deg, r) => { const a = THREE.MathUtils.degToRad(deg); return [dome.x + Math.cos(a) * r, dome.z + Math.sin(a) * r]; };
  // the rounds, the hour lines and the short marks
  for (const r of D.rounds) for (let i = 0; i < D.segs; i++) { const p = on(i / D.segs * 360, r), q = on((i + 1) / D.segs * 360, r); lines.push(p[0], y, p[1], q[0], y, q[1]); }
  for (let i = 0; i <= D.hours; i++) { const deg = D.fan[0] + (i / D.hours) * (D.fan[1] - D.fan[0]), p = on(deg, D.rounds[0]), q = on(deg, D.rounds[1]); lines.push(p[0], y, p[1], q[0], y, q[1]); }
  for (let i = 0; i < D.marks; i++) { const deg = (i + 0.5) / D.marks * 360, p = on(deg, D.rounds[1] + 0.3), q = on(deg, D.rounds[2] - 0.3); lines.push(p[0], y, p[1], q[0], y, q[1]); }
  // the slot's rim
  const [sw, sl] = D.slot;
  for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) lines.push(dome.x + a[0] * sw / 2, y, dome.z + a[1] * sl / 2, dome.x + b[0] * sw / 2, y, dome.z + b[1] * sl / 2);
  // the three stones, each at the end of its hour line, its face to the south, with its picture
  for (const [deg, far, which] of S.at) {
    const [x, z] = on(deg, far), p = on(deg, D.rounds[2]), q = on(deg, far - S.line), face = z + S.deep / 2;
    lines.push(p[0], y, p[1], q[0], y, q[1]);
    body.add(new THREE.BoxGeometry(S.wide, S.tall, S.deep), at(x, dome.top + S.tall / 2, z));
    blocks.push([x, z, S.wide * 1.1, S.deep * 1.6]);
    for (const path of TOWER[which]()) for (let j = 0; j < path.length - 1; j++) carved.push(x + path[j][0], dome.top + path[j][1], face + CUT, x + path[j + 1][0], dome.top + path[j + 1][1], face + CUT);
    sights.push({ name: which, stand: [x + S.stand[0], face + S.stand[1]], view: { x, z: face }, hit: { at: new THREE.Vector3(x, dome.top + S.tall / 2, face + CUT * 2), size: [S.wide, S.tall], turn: 0 } });
  }
  // the relief on the wall: on the flat inside of one piece of the shell, which leans in a little as it rises
  const W = wall(RELIEF.column), R = RELIEF, place = (px, py) => W.foot.clone().addScaledVector(W.along, px).addScaledVector(W.up, R.low + py).addScaledVector(W.into, CUT);
  for (const path of relief()) for (let j = 0; j < path.length - 1; j++) carved.push(...place(...path[j]).toArray(), ...place(...path[j + 1]).toArray());
  const mid = place(0, R.tall / 2), before = W.foot.clone().addScaledVector(W.along, R.stand[0]).addScaledVector(W.into, R.stand[1]);
  sights.push({ name: "relief", stand: [before.x, before.z], view: { x: mid.x, z: mid.z }, hit: { at: mid.clone().addScaledVector(W.into, CUT), size: [R.wide, R.tall], turn: Math.atan2(W.into.x, W.into.z) } });
  return { lines, carved, blocks, sights, slot: { x: dome.x, z: dome.z, wide: sw, long: sl } };
};

/* what is drawn apart from the rock: the slot's dark, and what is cut into the stones and the wall. kit: the shared
   helpers; high: the island's group for what hangs in the sky; top: the height of the terrace; dial: what layDial gave
   back.
   Gives back: meshes (what a click hits to look at a stone or at the relief, in the order of dial.sights; not drawn) */
export const makeDial = ({ kit, high, top, dial }) => {
  const { hollow, inkLine, lines, SHADE_INK } = kit;
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(dial.slot.wide, dial.slot.long), hollow(DARK, { side: THREE.DoubleSide, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  slot.rotation.x = -Math.PI / 2;
  slot.position.set(dial.slot.x, top + CUT / 2, dial.slot.z);
  high.add(slot, lines(dial.carved, inkLine(SHADE_INK, CARVE.pen, { over: 0, wob: 0.4, opacity: CARVE.ink }), { sub: 0.2 }));
  const meshes = dial.sights.map((s, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...s.hit.size));
    m.position.copy(s.hit.at);
    m.rotation.y = s.hit.turn;
    m.visible = false;
    m.userData.sight = i;   // click it to go and look at it from close
    high.add(m);
    return m;
  });
  return { meshes };
};
