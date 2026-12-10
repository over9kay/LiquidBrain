/* ------------------------------------------------------------------
   WIND DOME — the high terrace of the island in the sky and what is
   left of the dome on it (island.js builds the island and the drum the
   terrace is the top of, and calls this for what stands up there).

   The dome was a round shell on ribs. More than half of it is gone:
   the south, where the lens looks in from, and the west, where the
   wind comes in. What stands is the north wall, up to the crown, with
   a wide breach in its middle, and lower and lower pieces to the east.
   Of the ribs that stood free once the shell had fallen only stumps
   are left, and one that still rises alone in the north-west: the
   last standing rib.

   Round the open rim runs a low wall, so nobody steps off the terrace
   by mistake. Only in the breach there is none: there the stone ring
   stands, and the tongue of stone beside it (sightring.js). In the floor near the southern rim is a round well: the
   head of the shaft that leads down inside the drum to the gate in the
   court of winds (windcourt.js). The warm air of the court's bowl
   comes up it, and whoever steps into it is set down before the gate.

   The shell, the ribs and the low wall are part of the island's rock;
   the well's dark round is drawn here.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely. Places are measured from the dome's middle (x east, z south), heights from the terrace's floor.
   Directions round the dome are in degrees: 0 is east, 90 south, 180 west, 270 north */
// the shell: its radius outside, its thickness, into how many columns it is cut round the dome and into how many bands
// from the floor to the crown
const SHELL = { r: 24.2, thick: 1.3, around: 14, bands: 5 };
// what still stands of it, column by column (the first begins in the east and they go round by the south): for each,
// its bands from the floor up, 1 where the shell stands. The tenth column lies due north: its two lowest bands are
// the breach
const STANDS = ["10000", "00000", "00000", "00000", "00000", "00000", "00000", "00000", "10000", "11110", "00111", "11111", "11110", "11000"];
// the ribs: [where round the dome, how much of the way to the crown it still stands (0..1)]. The one at 225 is the
// last that stands free
const RIBS = [[0, 0.2], [51.4, 0.1], [102.9, 0.05], [154.3, 0.14], [205.7, 0.08], [225, 0.52], [257.1, 0.8], [282.9, 1], [308.6, 0.8], [334.3, 0.4]];
// a rib: its width, its depth (more than the shell's thickness, so that it stands out of the shell on both sides), and
// how many pieces a whole one is bent from
const RIB = { wide: 1.6, deep: 2.1, pieces: 10 };
// the low wall round the open rim: its radius outside, its thickness and its height
const RIM = { r: 24.6, thick: 1.1, tall: 1.2 };
const OPEN = 10;   // the column of the breach in the north: there no low wall runs along the rim (the stone ring stands there, sightring.js)
// the floor one can stand on: its radius (inside the shell and the low wall), and with how many corners it is known
const FLOOR = { r: 22.3, corners: 28 };
// the well: where it lies, its radius, how far toward the dome's middle the wanderer comes out of it (north of it),
// and with how many strokes its rim is drawn
const WELL = { x: 0, z: 15.8, r: 2.3, out: 4.2, strokes: 22 };
const DARK = "lav";   // the colour of a dark opening (as the soot in a bowl)
const CUT = 0.03;     // how far over the stone a drawn line lies, so that it is not lost in it

/* a solid grown from cells that lie in a ring: `mask[c][l]` says whether the cell in column c at level l is there, and
   corner(i, l, side) gives the place of a corner (i: which column border, l: which level border, side: 0 inside, 1
   outside). Only the faces between a cell and nothing are made, each turned outward: one closed shape, however broken */
const grown = (mask, corner) => {
  const pos = [], N = mask.length, has = (c, l) => l >= 0 && l < mask[0].length && mask[(c + N) % N][l];
  const mid = new THREE.Vector3(), face = new THREE.Vector3(), n = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3();
  const quad = (a, b, c, d) => {
    face.copy(a).add(b).add(c).add(d).multiplyScalar(0.25).sub(mid);
    for (const [p, q, r] of [[a, b, c], [a, c, d]]) {
      n.crossVectors(ab.subVectors(q, p), ac.subVectors(r, p));
      const t = n.dot(face) >= 0 ? [p, q, r] : [p, r, q];
      for (const v of t) pos.push(v.x, v.y, v.z);
    }
  };
  for (let c = 0; c < N; c++) for (let l = 0; l < mask[0].length; l++) {
    if (!mask[c][l]) continue;
    const P = (i, j, s) => corner(c + i, l + j, s);
    const k = [0, 1].flatMap(i => [0, 1].flatMap(j => [0, 1].map(s => P(i, j, s))));   // its eight corners: [i][j][s]
    mid.set(0, 0, 0); for (const v of k) mid.addScaledVector(v, 1 / 8);
    const at = (i, j, s) => k[i * 4 + j * 2 + s];
    quad(at(0, 0, 1), at(1, 0, 1), at(1, 1, 1), at(0, 1, 1));                         // outside
    quad(at(0, 0, 0), at(1, 0, 0), at(1, 1, 0), at(0, 1, 0));                         // inside
    if (!has(c, l - 1)) quad(at(0, 0, 0), at(1, 0, 0), at(1, 0, 1), at(0, 0, 1));     // underneath
    if (!has(c, l + 1)) quad(at(0, 1, 0), at(1, 1, 0), at(1, 1, 1), at(0, 1, 1));     // on top
    if (!has(c - 1, l)) quad(at(0, 0, 0), at(0, 1, 0), at(0, 1, 1), at(0, 0, 1));     // toward the column before
    if (!has(c + 1, l)) quad(at(1, 0, 0), at(1, 1, 0), at(1, 1, 1), at(1, 0, 1));     // toward the column after
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return geo;
};

/* lay what never moves. body: the island's rock, to which solids are added; dome: where the dome's middle lies on the
   island and how high its terrace is ({ x, z, top }).
   Gives back: plan (the outline of the floor one can stand on, [[x, z], …] on the island), lines (drawn lines for the
   island's fine pen), wall(column) (the flat inside of the lowest band of a column of the shell), and well ({ x, z, r, step: [x, z], out: [x, z] }: where the well lies, where one steps into it and
   where one comes out of it) */
export const layDome = ({ body, dome }) => {
  const S = SHELL, turn = (Math.PI * 2) / S.around, rise = Math.PI / 2 / S.bands;
  // a place on the round of radius r, `a` round the dome (radians) and `up` toward the crown (radians)
  const on = (r, a, up = 0) => new THREE.Vector3(dome.x + r * Math.cos(up) * Math.cos(a), dome.top + r * Math.sin(up), dome.z + r * Math.cos(up) * Math.sin(a));
  // the shell
  body.add(grown(STANDS.map(col => [...col].map(b => b === "1")), (i, l, side) => on(S.r - (side ? 0 : S.thick), i * turn, l * rise)));
  // the low wall, wherever the shell does not stand on the rim (but not in the breach: there the rim is open)
  const R = RIM;
  body.add(grown(STANDS.map((col, c) => [col[0] !== "1" && c !== OPEN]), (i, l, side) => on(R.r - (side ? 0 : R.thick), i * turn).setY(dome.top + l * R.tall)));
  // the ribs: each a bar bent along the round, from the floor up to where it broke
  for (const [where, share] of RIBS) {
    const a = THREE.MathUtils.degToRad(where), n = Math.max(1, Math.round(RIB.pieces * share)), mid = S.r - S.thick / 2, pos = [];
    const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(RIB.wide / 2);
    const ring = (j) => { const up = (j / n) * share * Math.PI / 2; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, d]) => on(mid + d * RIB.deep / 2, a, up).addScaledVector(side, s)); };
    const tri = (p, q, r) => { for (const v of [p, q, r]) pos.push(v.x, v.y, v.z); };
    const quad = (p, q, r, s) => { tri(p, q, r); tri(p, r, s); };
    let low = ring(0);
    quad(...low);
    for (let j = 1; j <= n; j++) {
      const top = ring(j);
      for (let e = 0; e < 4; e++) quad(low[e], low[(e + 1) % 4], top[(e + 1) % 4], top[e]);
      low = top;
    }
    quad(...low);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    body.add(geo, null, false);
  }
  // the floor one can stand on, and the well in it
  const plan = Array.from({ length: FLOOR.corners }, (_, i) => { const a = (i / FLOOR.corners) * Math.PI * 2; return [dome.x + Math.cos(a) * FLOOR.r, dome.z + Math.sin(a) * FLOOR.r]; });
  const W = WELL, wx = dome.x + W.x, wz = dome.z + W.z, lines = [];
  for (let i = 0; i < W.strokes; i++) {
    const a = (i / W.strokes) * Math.PI * 2, b = ((i + 1) / W.strokes) * Math.PI * 2;
    for (const r of [W.r, W.r + 0.45]) lines.push(wx + Math.cos(a) * r, dome.top + CUT, wz + Math.sin(a) * r, wx + Math.cos(b) * r, dome.top + CUT, wz + Math.sin(b) * r);
  }
  // the inside of the lowest band of a column of the shell, which is flat: the middle of its lower edge (foot), the way
  // along it (toward the next column), the way up it (it leans in as it rises) and the way out of the stone (into)
  const wall = (c) => {
    const rin = S.r - S.thick, a = on(rin, c * turn), b = on(rin, (c + 1) * turn), foot = a.clone().add(b).multiplyScalar(0.5);
    const along = b.clone().sub(a).normalize(), up = on(rin, c * turn, rise).add(on(rin, (c + 1) * turn, rise)).multiplyScalar(0.5).sub(foot).normalize();
    const into = new THREE.Vector3().crossVectors(along, up);
    if (into.x * (dome.x - foot.x) + into.z * (dome.z - foot.z) < 0) into.negate();
    return { foot, along, up, into };
  };
  return { plan, lines, wall, well: { x: wx, z: wz, r: W.r, step: [wx, wz], out: [wx, wz - W.out] } };
};

/* what is drawn apart from the rock: the well's dark round. kit: the shared helpers; high: the island's group for what
   hangs in the sky; top: the height of the terrace; well: what layDome gave back.
   Gives back: meshes ({ well }: what a click on the well hits) */
export const makeDome = ({ kit, high, top, well }) => {
  const { hollow } = kit;
  const hole = new THREE.Mesh(new THREE.CircleGeometry(well.r, WELL.strokes), hollow(DARK, { side: THREE.DoubleSide, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  hole.rotation.x = -Math.PI / 2;
  hole.position.set(well.x, top + CUT / 2, well.z);
  hole.userData.shaft = "well";   // click it to go to it and down
  high.add(hole);
  return { meshes: { well: hole } };
};
