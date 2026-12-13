/* The start page's three pictures, one for each game, inked on a canvas from numbers like everything on this site:
   Liquid Brain's plain (the avenue of stones, the ringed planet, the wanderer), islands floating one above the other and a bird
   rising under a dandelion clock for Harald gets high, and a small ship among the stars for SpaceZer0. Flat washes inside ink lines, hatching on the
   sides turned away from the light, which comes from the left. The colours are the tokens in styles.css, so the
   pictures follow the visitor's day or night. Nothing here moves. */

/* the pen */
const LINE = 1.4;             // width of an ink line, in CSS pixels (as --line in styles.css)
const HATCH_GAP = 4;          // distance between two hatching strokes, in CSS pixels
const HATCH_WIDTH = 0.8;      // width of a hatching stroke, in CSS pixels
const MAX_SHARPNESS = 2;      // the most device pixels drawn per CSS pixel (as the game's renderer)
const SHADE_INK = "light-dark(#2b2521, #141c3a)";   // the ink of hatching: it stays dark at night (the same pair as in game/kit.js)

/* Liquid Brain's plain (sizes are parts of the picture's width or height) */
const PLAIN = {
  horizon: 0.62,              // where the ground meets the sky, from the top (as --horizon in the game)
  pairs: 6,                   // pairs of stones along the avenue
  nearest: 1.15,              // depth of the front pair (bigger is further away)
  step: 0.9,                  // depth from one pair to the next
  spread: 0.36,               // half the avenue's width at depth 1
  stoneW: 0.075,              // a stone's width at depth 1
  stoneH: 0.5,                // a stone's height at depth 1, in parts of the height
  ground: 0.3,                // how far below the horizon a stone at depth 1 stands, in parts of the height
  shadow: 0.9,                // how long a stone's shadow is, in its own widths, falling to the right
  planet: { x: 0.2, y: 0.2, r: 0.075, tilt: -0.28 },   // the ringed planet in the sky
  ring: 2.0,                  // the ring's width, in planet radii
  mountain: { x: 0.5, w: 0.2, h: 0.12 },               // the mountain the avenue leads to
  walker: { x: 0.5, y: 0.9, h: 0.13 },                 // the wanderer, near the front of the avenue
  clouds: [[0.55, 0.14, 0.22], [0.72, 0.22, 0.14], [0.08, 0.36, 0.12]],   // long flat streaks: x, y, length
};

/* Harald gets high: islands that float one above the other, and a bird in a coat rising between them under a dandelion clock */
const HIGH = {
  islands: [[0.27, 0.84, 0.42], [0.74, 0.6, 0.32], [0.3, 0.3, 0.26]],   // from the lowest up: middle x, top y, width (of the smaller side)
  flat: 0.2,                  // how flat an island's top is drawn (its height for its width)
  clump: 0.55,                // how deep the earth hangs under an island, for its width
  bird: { x: 0.56, y: 0.5, size: 0.11 },               // the bird: where its coat's middle is, and its height (of the smaller side)
  stem: 1.5,                  // how long the dandelion's stem is, in bird heights
  puff: 0.62,                 // the dandelion clock's radius, in bird heights
  rays: 14,                   // the clock's seeds, drawn as short strokes around it
  seeds: [[0.18, -0.2], [0.3, -0.05], [0.42, -0.24]],  // seeds the wind has taken, from the clock: x and y (of the smaller side)
  clouds: [[0.52, 0.12, 0.3], [0.06, 0.52, 0.2], [0.6, 0.9, 0.26]],     // long flat streaks: x, y, length
};

/* SpaceZer0 */
const SPACE = {
  stars: 70,                  // how many stars
  seed: 7,                    // the stars are scattered the same way every time
  planet: { x: 0.86, y: 1.05, r: 0.42 },               // a large planet rising from the lower right corner (radius: of the smaller side)
  moon: { x: 0.2, y: 0.24, r: 0.045 },
  ship: { x: 0.42, y: 0.5, size: 0.09, heading: -0.5 }, // the small ship, and the way it points (radians)
  trail: 0.32,                // how long the dashed line behind the ship is
};

/* the colours: each token from styles.css, read through a hidden element so the day or night value comes back */
const probe = document.createElement("span");
probe.hidden = true;
document.body.append(probe);
const colour = (css) => { probe.style.color = css; return getComputedStyle(probe).color; };
const token = (name) => colour(`var(--${name})`);

// a small dice that always rolls the same numbers for the same seed, so the stars stay where they are
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/* pen strokes */
const outline = (c, fill) => { if (fill) { c.fillStyle = fill; c.fill(); } c.lineWidth = LINE; c.strokeStyle = token("ink"); c.stroke(); };
// hatch the shape just traced with slanting strokes, kept inside it
const hatch = (c, w, h) => {
  c.save();
  c.clip();
  c.beginPath();
  for (let x = -h; x < w; x += HATCH_GAP) { c.moveTo(x, h); c.lineTo(x + h, 0); }
  c.lineWidth = HATCH_WIDTH;
  c.strokeStyle = colour(SHADE_INK);
  c.stroke();
  c.restore();
};
const poly = (c, points) => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const sky = (c, w, h, horizon) => {
  const g = c.createLinearGradient(0, 0, 0, h * horizon);
  g.addColorStop(0, token("sky-top"));
  g.addColorStop(0.5, token("sky-mid"));
  g.addColorStop(1, token("sky-low"));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h * horizon);
  c.fillStyle = token("ochre");
  c.fillRect(0, h * horizon, w, h);
  c.beginPath(); c.moveTo(0, h * horizon); c.lineTo(w, h * horizon);
  c.lineWidth = LINE; c.strokeStyle = token("ink"); c.stroke();
};
const streak = (c, x, y, len) => {
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.moveTo(x + len * 0.25, y + 5); c.lineTo(x + len * 0.8, y + 5);
  c.lineWidth = HATCH_WIDTH; c.strokeStyle = token("ink"); c.stroke();
};

/* the ringed planet: the back half of the ring, the planet, then the front half over it */
const ringedPlanet = (c, x, y, r, tilt) => {
  const ring = (from, to) => { c.beginPath(); c.ellipse(x, y, r * PLAIN.ring, r * 0.42, tilt, from, to); c.lineWidth = LINE * 1.6; c.strokeStyle = token("ink"); c.stroke(); };
  ring(Math.PI, Math.PI * 2);
  // the side turned away from the light is a darker crescent on the right
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = token("rose"); c.fill();
  c.save(); c.clip(); c.beginPath(); c.arc(x - r * 0.4, y - r * 0.15, r, 0, Math.PI * 2); c.fillStyle = token("peach"); c.fill(); c.restore();
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); outline(c);
  ring(0, Math.PI);
};

const drawPlain = (c, w, h) => {
  const P = PLAIN, hy = h * P.horizon;
  sky(c, w, h, P.horizon);
  for (const [x, y, len] of P.clouds) streak(c, x * w, y * h, len * w);
  ringedPlanet(c, P.planet.x * w, P.planet.y * h, P.planet.r * w, P.planet.tilt);
  // the mountain at the end of the avenue: lit on its left, hatched on its right
  const m = P.mountain, mx = m.x * w;
  poly(c, [[mx - m.w * w, hy], [mx - m.w * w * 0.15, hy - m.h * h], [mx + m.w * w * 0.25, hy - m.h * h * 0.8], [mx + m.w * w, hy]]);
  outline(c, token("lav-lt"));
  poly(c, [[mx - m.w * w * 0.15, hy - m.h * h], [mx + m.w * w * 0.25, hy - m.h * h * 0.8], [mx + m.w * w, hy], [mx + m.w * w * 0.05, hy]]);
  c.fillStyle = token("lav"); c.fill(); hatch(c, w, h);
  poly(c, [[mx - m.w * w, hy], [mx - m.w * w * 0.15, hy - m.h * h], [mx + m.w * w * 0.25, hy - m.h * h * 0.8], [mx + m.w * w, hy]]);
  outline(c);
  // the stones, from the far end to the front, so nearer ones are drawn over those behind
  for (let i = P.pairs - 1; i >= 0; i--) {
    const s = 1 / (P.nearest + i * P.step), base = hy + P.ground * h * s, sw = P.stoneW * w * s, sh = P.stoneH * h * s, depth = sw * 0.35;
    for (const side of [-1, 1]) {
      const x = w / 2 + side * P.spread * w * s - sw / 2;
      poly(c, [[x + sw, base], [x + sw + P.shadow * sw * 1.6, base + sw * 0.25], [x + sw * 0.6 + P.shadow * sw * 1.6, base + sw * 0.35], [x, base]]);
      c.fillStyle = token("ochre-dk"); c.fill(); hatch(c, w, h);
      // the side turned away from the light, then the lit front
      poly(c, [[x + sw, base], [x + sw + depth, base - depth * 0.5], [x + sw + depth, base - sh - depth * 0.5], [x + sw, base - sh]]);
      c.fillStyle = token("lav"); c.fill(); hatch(c, w, h);
      poly(c, [[x + sw, base], [x + sw + depth, base - depth * 0.5], [x + sw + depth, base - sh - depth * 0.5], [x + sw, base - sh]]);
      outline(c);
      poly(c, [[x, base], [x + sw, base], [x + sw, base - sh], [x, base - sh]]);
      outline(c, token("lav-lt"));
    }
  }
  // the wanderer: a cloak, a head, two thin legs with no feet, and a shadow to the right
  const k = P.walker, wx = k.x * w, wy = k.y * h, wh = k.h * h;
  poly(c, [[wx, wy], [wx + wh * 0.9, wy + wh * 0.06], [wx + wh * 0.7, wy + wh * 0.1], [wx, wy + wh * 0.04]]);
  c.fillStyle = token("ochre-dk"); c.fill();
  c.beginPath(); c.moveTo(wx - wh * 0.06, wy); c.lineTo(wx - wh * 0.04, wy - wh * 0.22); c.moveTo(wx + wh * 0.07, wy); c.lineTo(wx + wh * 0.04, wy - wh * 0.22);
  c.lineWidth = LINE; c.strokeStyle = token("ink"); c.stroke();
  poly(c, [[wx - wh * 0.18, wy - wh * 0.2], [wx - wh * 0.07, wy - wh * 0.78], [wx + wh * 0.07, wy - wh * 0.78], [wx + wh * 0.18, wy - wh * 0.2]]);
  outline(c, token("rose"));
  c.beginPath(); c.arc(wx, wy - wh * 0.86, wh * 0.11, 0, Math.PI * 2); outline(c, token("peach"));
};

// one seed of a dandelion: a short stem with a small fan on top
const seed = (c, x, y, size) => {
  c.beginPath(); c.moveTo(x, y + size); c.lineTo(x, y); c.moveTo(x - size * 0.5, y - size * 0.45); c.lineTo(x, y); c.lineTo(x + size * 0.5, y - size * 0.45); c.moveTo(x, y); c.lineTo(x, y - size * 0.6);
  c.lineWidth = HATCH_WIDTH; c.strokeStyle = token("ink"); c.stroke();
};

const drawHigh = (c, w, h) => {
  const H = HIGH, u = Math.min(w, h);
  sky(c, w, h, 1);
  for (const [x, y, len] of H.clouds) streak(c, x * w, y * h, len * w);
  // the islands, the lowest first: the clump of earth that hangs under each (hatched on the side away from the light), then its flat top
  H.islands.forEach(([x, y, size], i) => {
    const cx = x * w, cy = y * h, rx = size * u / 2, ry = rx * H.flat, deep = size * u * H.clump;
    const clump = () => { c.beginPath(); c.moveTo(cx - rx, cy); c.bezierCurveTo(cx - rx * 0.8, cy + deep * 0.5, cx - rx * 0.3, cy + deep * 0.6, cx - rx * 0.1, cy + deep); c.bezierCurveTo(cx + rx * 0.3, cy + deep * 0.75, cx + rx * 0.75, cy + deep * 0.55, cx + rx, cy); c.closePath(); };
    clump(); c.fillStyle = token("ochre-dk"); c.fill();
    c.save(); clump(); c.clip(); c.beginPath(); c.rect(cx + rx * 0.1, cy, rx, deep); hatch(c, w, h); c.restore();
    clump(); outline(c);
    c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); outline(c, token("ochre"));
    // something small grows on each: a round tree on the first and the last, a dandelion on the one between
    const gx = cx + rx * (i % 2 ? -0.35 : 0.3), tall = rx * 0.55;
    c.beginPath(); c.moveTo(gx, cy); c.lineTo(gx, cy - tall); c.lineWidth = LINE; c.strokeStyle = token("ink"); c.stroke();
    if (i % 2) { c.beginPath(); c.arc(gx, cy - tall, rx * 0.16, 0, Math.PI * 2); outline(c, token("paper")); }
    else { c.beginPath(); c.arc(gx, cy - tall, rx * 0.3, 0, Math.PI * 2); outline(c, token("lav")); }
  });
  // the bird: the dandelion clock it hangs under, its stem, then the coat, the head with its beak, and two thin legs
  const b = H.bird, bx = b.x * w, by = b.y * h, s = b.size * u, px = bx + s * 0.35, py = by - s * H.stem, pr = s * H.puff;
  c.beginPath(); c.moveTo(bx + s * 0.25, by - s * 0.15); c.quadraticCurveTo(bx + s * 0.5, by - s * 0.8, px, py); c.lineWidth = LINE; c.strokeStyle = token("ink"); c.stroke();
  c.beginPath(); c.arc(px, py, pr, 0, Math.PI * 2); c.fillStyle = token("paper"); c.fill();
  c.beginPath();
  for (let i = 0; i < H.rays; i++) { const a = (i / H.rays) * Math.PI * 2; c.moveTo(px + Math.cos(a) * pr * 0.25, py + Math.sin(a) * pr * 0.25); c.lineTo(px + Math.cos(a) * pr, py + Math.sin(a) * pr); }
  c.lineWidth = HATCH_WIDTH; c.strokeStyle = token("ink"); c.stroke();
  c.beginPath(); c.arc(px, py, pr * 0.2, 0, Math.PI * 2); outline(c, token("ochre-dk"));
  for (const [x, y] of H.seeds) seed(c, px + x * u, py + y * u, s * 0.22);
  c.beginPath(); c.moveTo(bx - s * 0.1, by + s * 0.4); c.lineTo(bx - s * 0.14, by + s * 0.75); c.moveTo(bx + s * 0.08, by + s * 0.4); c.lineTo(bx + s * 0.1, by + s * 0.75); c.lineWidth = LINE; c.strokeStyle = token("ink"); c.stroke();
  poly(c, [[bx - s * 0.3, by + s * 0.45], [bx - s * 0.16, by - s * 0.25], [bx + s * 0.16, by - s * 0.25], [bx + s * 0.3, by + s * 0.45]]); outline(c, token("peach"));
  poly(c, [[bx - s * 0.5, by - s * 0.38], [bx - s * 0.18, by - s * 0.5], [bx - s * 0.18, by - s * 0.3]]); outline(c, token("rose"));
  c.beginPath(); c.arc(bx, by - s * 0.42, s * 0.22, 0, Math.PI * 2); outline(c, token("lav-lt"));
  c.beginPath(); c.arc(bx - s * 0.08, by - s * 0.46, s * 0.03, 0, Math.PI * 2); c.fillStyle = token("ink"); c.fill();
};

const drawSpace = (c, w, h) => {
  const S = SPACE, roll = dice(S.seed);
  c.fillStyle = token("rock-dark"); c.fillRect(0, 0, w, h);
  // stars: most of them a dot, a few a small cross
  for (let i = 0; i < S.stars; i++) {
    const x = roll() * w, y = roll() * h, big = roll() < 0.12;
    c.fillStyle = c.strokeStyle = token(big ? "peach" : "lav-lt");
    if (big) { c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 4, y); c.moveTo(x, y - 4); c.lineTo(x, y + 4); c.lineWidth = HATCH_WIDTH; c.stroke(); }
    else c.fillRect(x, y, 1.4, 1.4);
  }
  // a large planet rising from the corner, and a small moon
  const p = S.planet;
  c.beginPath(); c.arc(p.x * w, p.y * h, p.r * Math.min(w, h), 0, Math.PI * 2); c.fillStyle = token("lav"); c.fill(); c.lineWidth = LINE; c.strokeStyle = token("lav-lt"); c.stroke();
  c.save(); c.beginPath(); c.arc(p.x * w, p.y * h, p.r * Math.min(w, h), 0, Math.PI * 2); c.clip();
  // two thin bands across it, as on a gas planet
  for (const f of [0.78, 0.6]) { c.beginPath(); c.ellipse(p.x * w, p.y * h - p.r * Math.min(w, h) * f, p.r * Math.min(w, h), p.r * Math.min(w, h) * 0.12, -0.12, 0, Math.PI * 2); c.lineWidth = HATCH_WIDTH; c.strokeStyle = token("lav-lt"); c.stroke(); }
  c.restore();
  c.beginPath(); c.arc(S.moon.x * w, S.moon.y * h, S.moon.r * w, 0, Math.PI * 2); c.fillStyle = token("lav-lt"); c.fill();
  // the ship: a dashed line where it has been, then a small arrow-shaped hull with one window
  const s = S.ship, sx = s.x * w, sy = s.y * h, len = s.size * w, dx = Math.cos(s.heading), dy = Math.sin(s.heading);
  c.beginPath(); c.setLineDash([6, 6]); c.moveTo(sx - dx * (len + S.trail * w), sy - dy * (len + S.trail * w)); c.lineTo(sx - dx * len * 0.6, sy - dy * len * 0.6);
  c.lineWidth = LINE; c.strokeStyle = token("peach"); c.stroke(); c.setLineDash([]);
  c.save(); c.translate(sx, sy); c.rotate(s.heading);
  poly(c, [[len, 0], [-len * 0.6, len * 0.45], [-len * 0.35, 0], [-len * 0.6, -len * 0.45]]);
  c.fillStyle = token("rock-dark"); c.fill(); c.lineWidth = LINE; c.strokeStyle = token("peach"); c.stroke();
  c.beginPath(); c.arc(len * 0.2, 0, len * 0.11, 0, Math.PI * 2); c.fillStyle = token("peach"); c.fill();
  c.restore();
};

const PICTURES = { plain: drawPlain, high: drawHigh, space: drawSpace };

// draw one picture at the canvas's size on the screen
const draw = (canvas) => {
  const box = canvas.getBoundingClientRect(), sharp = Math.min(devicePixelRatio, MAX_SHARPNESS);
  if (!box.width || !box.height) return;
  canvas.width = Math.round(box.width * sharp);
  canvas.height = Math.round(box.height * sharp);
  const c = canvas.getContext("2d");
  c.setTransform(sharp, 0, 0, sharp, 0, 0);
  c.lineJoin = c.lineCap = "round";
  PICTURES[canvas.dataset.picture]?.(c, box.width, box.height);
};

const canvases = [...document.querySelectorAll("canvas[data-picture]")];
const drawAll = () => canvases.forEach(draw);
new ResizeObserver(drawAll).observe(document.body);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", drawAll);
