/* ------------------------------------------------------------------
   SEA — the water that stands over the plain in the fourth time.

   Far ahead the sea has come. It stands over the whole plain, higher
   than the avenue's tallest stones, and the wanderer walks on its bed
   as on land. The dial in the rock leads there once it has its third
   hand (world/room.js; TIMES.sea in kit.js).

   Two things are drawn here, and only in that time. Overhead lies the
   water's surface, seen from below: long pale strokes that lie flat
   high above and sway slowly (WAVES). On the ground lies the net of
   light the waves throw down: pale rings that touch and drift a
   little (NET). Both follow you, so the sea never ends, and both are
   laid out from a fixed pattern, so a spot looks the same whenever
   you come back to it.

   The water's own colour is not set here. It stands behind the
   picture where the sky was, and its cast lies over everything
   (styles.css, .sea); far things are lost in it (murk in kit.js,
   MURK below). With reduced motion nothing sways or drifts.
------------------------------------------------------------------- */

/* tweak freely */
const SEA = { high: 15 };   // how high the water's surface lies over the ground: higher than the avenue's tallest stones
const MURK = { near: 26, far: 210, lines: 0.92 };   // far things are lost in the water: from how far off that begins, where it is complete, and how much of a pen line is gone there (0..1)
// the surface overhead. tile: the pattern is laid out in squares of this size, and comes round again every second square;
// r: how many squares are drawn around you each way; count: strokes per square; long: the shortest and the longest stroke;
// bend: how far a stroke swings out of its line; pen: its width; ink: how strong it is; sway: how far the whole surface
// swings to and fro, and pace: how fast (the higher, the faster)
const WAVES = { tile: 56, r: 4, count: 10, long: [6, 22], bend: 0.9, pen: 1.7, ink: 0.85, sway: 1.6, pace: 0.33 };
const WAVE_COLOR = "light-dark(#ffffff, #a9cdf0)";   // the light on the waves, by day and by night
// the net of light on the ground. tile, r: as above; rings: how many to a square; size: the smallest and the largest;
// corners: each ring is drawn with this many; uneven: how far a ring is pulled out of round (0 = a clean round); pen, ink: as above;
// drift: how far the net slides over the ground, and pace: how fast
const NET = { tile: 20, r: 3, rings: 40, size: [0.6, 1.7], corners: 14, uneven: 0.26, pen: 1.0, ink: 0.5, drift: 0.5, pace: 0.4 };
const NET_COLOR = "light-dark(#ffffff, #8fb8e6)";    // the light on the ground, by day and by night
const NET_Y = 0.05;         // how far above the ground the net is drawn, so that it lies on top of it

export const makeSea = (kit) => {
  const { scene, inkLine, lines, hash, murk, reduceMotion } = kit;

  /* ---------- the surface overhead ---------- */
  // each stroke runs east and west, as waves seen from below do when you look north, and swings a little on its way.
  // The pattern of a square depends only on whether its place along each way is even or odd: so it comes round every
  // second square, and the whole can be moved by two squares at a time without anything being seen to jump
  const waveSegs = [], W = WAVES;
  for (let ix = -W.r; ix < W.r; ix++) for (let iz = -W.r; iz < W.r; iz++) {
    const px = ix & 1, pz = iz & 1;
    for (let n = 0; n < W.count; n++) {
      const key = n * 4 + px * 2 + pz, long = W.long[0] + hash(key, 1, 41) * (W.long[1] - W.long[0]);
      const x0 = (ix + hash(key, 2, 41)) * W.tile, z0 = (iz + hash(key, 3, 41)) * W.tile, pieces = Math.max(3, Math.round(long / 3)), turn = hash(key, 4, 41) * 6;
      for (let s = 0; s < pieces; s++) {
        const a = s / pieces, b = (s + 1) / pieces, bend = (k) => Math.sin(k * Math.PI * 2 + turn) * W.bend;
        waveSegs.push(x0 + long * a, SEA.high, z0 + bend(a), x0 + long * b, SEA.high, z0 + bend(b));
      }
    }
  }
  const waves = lines(waveSegs, inkLine(WAVE_COLOR, W.pen, { over: 0.4, wob: 0.6, opacity: W.ink }));
  waves.frustumCulled = false;   // it is moved along with you
  scene.add(waves);

  /* ---------- the net of light on the ground ---------- */
  const netSegs = [], N = NET;
  for (let ix = -N.r; ix < N.r; ix++) for (let iz = -N.r; iz < N.r; iz++) {
    const px = ix & 1, pz = iz & 1;
    for (let n = 0; n < N.rings; n++) {
      const key = n * 4 + px * 2 + pz, r = N.size[0] + hash(key, 1, 43) * (N.size[1] - N.size[0]);
      const cx = (ix + hash(key, 2, 43)) * N.tile, cz = (iz + hash(key, 3, 43)) * N.tile;
      // a ring is a round pulled out of shape by two slow swells, so it reads as a patch of light, not as a drawn figure
      const lean = hash(key, 4, 43) * Math.PI * 2, bulge = hash(key, 5, 43) * Math.PI * 2;
      const at = (c) => { const a = (c % N.corners) / N.corners * Math.PI * 2, q = r * (1 + N.uneven * (Math.sin(a * 2 + lean) + Math.sin(a * 3 + bulge))); return [cx + Math.cos(a) * q, cz + Math.sin(a) * q * 0.8]; };
      for (let c = 0; c < N.corners; c++) { const p = at(c), q = at(c + 1); netSegs.push(p[0], NET_Y, p[1], q[0], NET_Y, q[1]); }
    }
  }
  const net = lines(netSegs, inkLine(NET_COLOR, N.pen, { over: 0, wob: 0.5, opacity: N.ink }));
  net.frustumCulled = false;
  net.renderOrder = -0.7;   // on the ground, under the lines of everything that stands on it
  scene.add(net);

  let shown = false;   // drawn only while the wanderer is under water (in that time, but up on the island or in a room, it is not)
  waves.visible = net.visible = false;
  // the nearest place two squares apart: the pattern is the same there
  const snap = (v, tile) => Math.round(v / (tile * 2)) * tile * 2;
  return {
    high: SEA.high,
    // is the wanderer under water just now: then far things are lost in it, and when not, the air is clear again
    show: (yes) => { shown = waves.visible = net.visible = yes; if (yes) murk(MURK.near, MURK.far, MURK.lines); else murk(null); },
    // every frame: x, z: where the lens looks (the surface and the net follow it); t: the seconds the game has run
    frame: (x, z, t) => {
      if (!shown) return;
      const k = reduceMotion ? 0 : 1;
      waves.position.set(snap(x, W.tile) + k * Math.sin(t * W.pace) * W.sway, 0, snap(z, W.tile) + k * Math.cos(t * W.pace * 0.7) * W.sway * 0.5);
      net.position.set(snap(x, N.tile) + k * Math.sin(t * N.pace) * N.drift, 0, snap(z, N.tile) + k * Math.sin(t * N.pace * 0.8 + 1.3) * N.drift);
    },
  };
};
