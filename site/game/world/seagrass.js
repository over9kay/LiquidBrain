/* ------------------------------------------------------------------
   SEA GRASS — what grows on the plain once the sea stands over it.

   In the fourth time (the plain under water, world/sea.js) tufts of
   long thin blades stand at the feet of the avenue's stones, of the
   cottage and of the two trees: wherever something has stood long
   enough for grass to take hold against it. Each blade is one stroke
   of green ink that rises from the ground and bends over.

   The tufts are worked out from the things themselves (scene.js hands
   over the ground each of them covers), so a stone that is moved in
   the map editor takes its grass along. Nothing here is in anyone's
   way and nothing can be clicked.

   Across the mountain's two ways in, the cleft behind the blue torch
   and the slab west of it, the grass has grown tall and close as a
   curtain (CURTAIN): those ways are shut in that time (scene.js lets
   nobody through; the Lamp Well behind them is entered from the other
   times).

   The blades lean to and fro with the water, slowly, all of one group
   together and the groups one after the other, as a swell goes
   through. With reduced motion they stand still.
------------------------------------------------------------------- */

/* tweak freely */
// each: how many tufts stand at one thing, at the least and at the most; blades: how many blades to a tuft; tall: the shortest
// and the tallest blade; lean: how far a blade bends over, as a share of its height; pieces: how many strokes draw one blade;
// out: how far from the thing's foot a tuft stands; wide: how far a tuft's blades stand apart; pen: its width; ink: how strong
const TUFTS = { each: [2, 4], blades: [4, 7], tall: [0.6, 2.3], lean: 0.32, pieces: 5, out: 0.22, wide: 0.28, pen: 1.5, ink: 0.92 };
// the swell: far: how far a blade's tip is carried, as a share of its height; pace: how fast (the higher, the faster);
// groups: the tufts are dealt into this many groups, which lean one after the other
const SWAY = { far: 0.16, pace: 0.6, groups: 3 };
// a curtain across a way in: apart: how far its blades stand from each other; rows: how many rows deep, and how far the rows
// lie apart; lean: how far a blade bends, as a share of its height (they hang nearly straight); pieces: strokes to a blade
const CURTAIN = { apart: 0.13, rows: 3, deep: 0.16, lean: 0.07, pieces: 7 };
const GRASS_COLOR = "light-dark(#2f6b55, #8fd2bb)";   // the blades, by day and by night

export const makeSeaGrass = (kit) => {
  // boxes: the ground each thing covers ({ minX, maxX, minZ, maxZ }); curtains: the ways in that are grown shut
  // ({ x, z: the middle of its foot, wide, tall: its shortest and its tallest blade })
  const { scene, inkLine, lines, hash, reduceMotion, boxes, curtains } = kit;
  const T = TUFTS, between = ([a, b], k) => a + (b - a) * k;
  const groups = Array.from({ length: SWAY.groups }, () => []);

  // one tuft at (x, z): blades that rise from nearly one spot and bend apart
  const tuft = (x, z, key) => {
    const segs = groups[key % SWAY.groups], count = Math.round(between(T.blades, hash(key, 1, 61)));
    for (let b = 0; b < count; b++) {
      const turn = hash(key, b, 62) * Math.PI * 2, tall = between(T.tall, hash(key, b, 63) ** 1.6), bend = T.lean * tall * (0.5 + hash(key, b, 64));
      const x0 = x + Math.cos(turn) * T.wide * hash(key, b, 65), z0 = z + Math.sin(turn) * T.wide * hash(key, b, 65);
      // it rises nearly straight at first and bends over toward its tip
      const at = (k) => [x0 + Math.cos(turn) * bend * k * k, tall * k * (1 - 0.12 * k), z0 + Math.sin(turn) * bend * k * k];
      for (let s = 0; s < T.pieces; s++) segs.push(...at(s / T.pieces), ...at((s + 1) / T.pieces));
    }
  };

  // tufts along the south side and the two flanks of each thing: the sides that are seen (the lens looks north)
  boxes.forEach((box, n) => {
    const wide = box.maxX - box.minX, deep = box.maxZ - box.minZ, round = wide + 2 * deep;
    const count = Math.round(between(T.each, hash(n, 1, 66)));
    for (let k = 0; k < count; k++) {
      const way = hash(n, k, 67) * round, key = n * 8 + k;
      if (way < deep) tuft(box.minX - T.out, box.minZ + way, key);
      else if (way < deep + wide) tuft(box.minX + (way - deep), box.maxZ + T.out, key);
      else tuft(box.maxX + T.out, box.maxZ - (way - deep - wide), key);
    }
  });

  // a curtain: rows of tall blades side by side, each a little out of line and of its own height
  curtains.forEach((c, n) => {
    for (let row = 0; row < CURTAIN.rows; row++) for (let x = -c.wide / 2; x <= c.wide / 2; x += CURTAIN.apart) {
      const key = Math.round((x + c.wide) * 50) + row * 977 + n * 7919, segs = groups[key % SWAY.groups];
      const tall = between(c.tall, hash(key, 1, 68)), turn = hash(key, 2, 68) * Math.PI * 2, bend = CURTAIN.lean * tall;
      const x0 = c.x + x + (hash(key, 3, 68) - 0.5) * CURTAIN.apart, z0 = c.z + row * CURTAIN.deep;
      const at = (k) => [x0 + Math.cos(turn) * bend * Math.sin(k * Math.PI * 1.5), tall * k, z0 + Math.sin(turn) * bend * k];
      for (let s = 0; s < CURTAIN.pieces; s++) segs.push(...at(s / CURTAIN.pieces), ...at((s + 1) / CURTAIN.pieces));
    }
  });

  const meshes = groups.map((segs) => {
    const mesh = lines(segs, inkLine(GRASS_COLOR, T.pen, { over: 0, wob: 0.5, opacity: T.ink }));
    mesh.frustumCulled = false;      // it is spread over the whole avenue
    mesh.matrixAutoUpdate = false;   // it is leant as a whole (frame below)
    scene.add(mesh);
    return mesh;
  });

  return {
    // every frame, t: the seconds the game has run. A group leans by sliding everything in it sideways by its height:
    // the roots stay where they are and the tips go furthest
    frame: (t) => {
      if (reduceMotion) return;
      meshes.forEach((mesh, g) => {
        const turn = t * SWAY.pace + g * 2.1, x = Math.sin(turn) * SWAY.far, z = Math.sin(turn * 0.7 + 1) * SWAY.far * 0.5;
        mesh.matrix.set(1, x, 0, 0, 0, 1, 0, 0, 0, z, 1, 0, 0, 0, 0, 1);
        mesh.matrixWorldNeedsUpdate = true;
      });
    },
  };
};
