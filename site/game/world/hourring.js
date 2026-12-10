/* ------------------------------------------------------------------
   HOUR RING — the great round in the sand, far in the north-east of
   the plain: the Ring of Hours as it lies there now, seen from
   outside.

   Long ago it was a round walled garden with a tower in its middle.
   Now the sand lies over it. Of the wall only a round of darker sand
   is left, wide as a road, and a few broken tops that still look out
   of it. In the middle stands the stump of the tower, with sand
   heaped at its foot.

   From the ground it is not much: a low rim and some stones. From
   the island in the sky it is a great round, and the stone ring on
   the island's north rim is set to look at it (world/sightring.js).
   Whoever steps off that rim comes down before its south side
   (scene.js, "the Wind Ruins").

   Nothing in it does anything yet: the place itself is still to be
   built. The broken tops and the stump are solid; the sand is walked
   over.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const PLACE = { id: "hour-ring", label: "The round in the sand (the Ring of Hours, from outside)", at: [760, -1050] };   // where its middle lies on the plain
// the round: the radius of the buried wall, the width of the darker sand that lies over it, with how many strokes a
// round is drawn, and where the wanderer is set down who glides here from the island (so far south of its middle)
const ROUND = { r: 70, band: 15, segs: 96, lands: 96 };
// the broken tops of the wall that still look out of the sand: [where round the ring (degrees: 0 east, 90 south),
// how long along the wall, how tall, how tall its lower, broken end]. None stands due south: there the gate was
const TOPS = [[14, 13, 4.2, 2.2], [52, 8, 2.6, 1.4], [128, 16, 3.4, 2.4], [163, 7, 5, 2], [201, 11, 2.8, 1.2], [236, 18, 4.6, 3], [281, 9, 3.2, 1.6], [318, 14, 5.4, 2.6]];
const WALL = 2.4;   // the wall's thickness
// the stump of the tower: its radius, how tall it still stands on its higher side and on its broken side, how many
// sides it is drawn with, and how wide the sand is heaped round its foot
const STUMP = { r: 7, tall: [15, 9.5], sides: 12, heap: 15 };
// the low lines of sand inside the round: [where (east, south of the middle), how long, how much it bows]
const DRIFTS = [[-34, -22, 26, 3], [22, -38, 20, -2.4], [38, 14, 24, 2.6], [-26, 30, 30, -3], [4, 44, 18, 2], [-46, 4, 14, 1.6]];
const SAND_PEN = 1.3;   // the pen of the lines in the sand, in pixels at full weight

export const makeHourRing = (kit) => {
  const { scene, flat, shaded, inkLine, lines, cast, clip, sinks, put, hash, OUTLINE, FINE } = kit;
  const R = ROUND, g = new THREE.Group();
  g.position.set(PLACE.at[0], 0, PLACE.at[1]);
  scene.add(g);
  put(g, PLACE.id, { label: PLACE.label, size: [(R.r + R.band) * 2, STUMP.tall[0], (R.r + R.band) * 2] });   // the map editor lists it
  g.updateWorldMatrix(true, false);
  const world = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld);
  const rad = THREE.MathUtils.degToRad;

  /* ---------- the sand: the darker round over the buried wall, the heap round the stump, and their lines ---------- */
  // (they lie on the ground and are drawn right after it: they hide nothing and nothing flickers on them)
  const sand = flat("ochre-dk", { polygonOffset: false, depthWrite: false });
  const band = new THREE.Mesh(new THREE.RingGeometry(R.r - R.band / 2, R.r + R.band / 2, R.segs), sand);
  const heap = new THREE.Mesh(new THREE.CircleGeometry(STUMP.heap, 32), sand);
  for (const m of [band, heap]) { m.rotation.x = -Math.PI / 2; m.position.y = 0.01; m.renderOrder = -0.9; }
  // each round is drawn in strokes with gaps between them, as the plain's own dune lines are; a hand that wavers a little
  const drawn = [];
  const stroke = (r, a0, a1, y = 0.03) => { const n = Math.max(2, Math.round((a1 - a0) * r / 4)); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; drawn.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r); } };
  for (const [r, seed] of [[R.r - R.band / 2, 1], [R.r + R.band / 2, 2], [STUMP.heap, 3]]) {
    for (let a = 0, i = 0; a < Math.PI * 2 - 0.02; i++) {
      const long = (0.35 + hash(i, seed, 61) * 0.5) * (r < 20 ? 2.2 : 1), gap = (0.04 + hash(i, seed, 62) * 0.1) * (r < 20 ? 2.2 : 1), end = Math.min(a + long, Math.PI * 2);
      stroke(r + (hash(i, seed, 63) - 0.5) * 0.8, a, end);
      a = end + gap;
    }
  }
  for (const [x, z, long, bow] of DRIFTS) for (let i = 0; i < 8; i++) {
    const u = i / 8 - 0.5, v = (i + 1) / 8 - 0.5;
    drawn.push(x + u * long, 0.03, z + bow * (1 - 4 * u * u), x + v * long, 0.03, z + bow * (1 - 4 * v * v));
  }
  g.add(band, heap, lines(drawn, inkLine("ink", SAND_PEN, FINE)));

  /* ---------- the stones: the wall's broken tops and the tower's stump. Each sinks away by itself before the lens would cut it ---------- */
  const pale = flat("lav-lt"), dim = shaded("lav"), firm = inkLine("ink", 1.8, OUTLINE);
  const obstacles = [];
  const edges = (geo) => [...new THREE.EdgesGeometry(geo, 20).attributes.position.array];
  // a solid that stands by itself: its shape, and the outline of its foot and its top for its shadow
  const stand = (x, z, turn, geos, foot, tall) => {
    const s = new THREE.Group();
    s.position.set(x, 0, z);
    s.rotation.y = turn;
    for (const [geo, mat] of geos) s.add(new THREE.Mesh(geo, mat), lines(edges(geo), firm));
    g.add(s);
    s.updateWorldMatrix(true, false);
    const at = (p, y) => new THREE.Vector3(p[0], y, p[1]).applyMatrix4(s.matrixWorld).toArray();
    const shadow = cast([...foot.map(p => at(p, 0)), ...foot.map(p => at(p, tall))]);
    scene.add(shadow);
    const spots = foot.map(p => at(p, 0));
    const box = { minX: Math.min(...spots.map(p => p[0])), maxX: Math.max(...spots.map(p => p[0])), minZ: Math.min(...spots.map(p => p[2])), maxZ: Math.max(...spots.map(p => p[2])) };
    sinks(s, box.maxZ, [shadow]);
    obstacles.push({ box });
  };
  // a top: a long piece of wall along the round, and at one end a lower piece, where it broke
  for (const [deg, long, tall, low] of TOPS) {
    const a = rad(deg), high = long * 0.62, rest = long - high, faces = [dim, dim, pale, dim, pale, dim];
    stand(Math.cos(a) * R.r, Math.sin(a) * R.r, -a + Math.PI / 2, [
      [new THREE.BoxGeometry(high, tall, WALL).translate(-rest / 2, tall / 2, 0), faces],
      [new THREE.BoxGeometry(rest, low, WALL).translate(high / 2, low / 2, 0), faces],
    ], [[-long / 2, -WALL / 2], [long / 2, -WALL / 2], [long / 2, WALL / 2], [-long / 2, WALL / 2]], tall);
  }
  // the stump: a round tower cut off on a slant, higher toward the north-west
  const S = STUMP, tower = new THREE.CylinderGeometry(S.r, S.r * 1.06, S.tall[0], S.sides, 1), tp = tower.attributes.position;
  tower.translate(0, S.tall[0] / 2, 0);
  for (let i = 0; i < tp.count; i++) if (tp.getY(i) > S.tall[0] - 0.01) tp.setY(i, S.tall[1] + (S.tall[0] - S.tall[1]) * THREE.MathUtils.clamp(0.5 - (tp.getX(i) + tp.getZ(i)) / (S.r * 2.4), 0, 1));
  tower.computeVertexNormals();
  stand(0, 0, 0, [[tower, [dim, pale, dim]]], Array.from({ length: S.sides }, (_, i) => [Math.cos(i / S.sides * Math.PI * 2) * S.r, Math.sin(i / S.sides * Math.PI * 2) * S.r]), S.tall[1]);
  clip(g);

  const mid = world(0, 0, 0);
  return {
    obstacles,
    at: { x: mid.x, z: mid.z },             // its middle, for the stone ring on the island that looks at it
    lands: world(0, 0, R.lands).setY(0),    // where whoever glides here from the island comes down: before its south side
  };
};
