/* ------------------------------------------------------------------
   TIDE KIT — what the halls of the Tide Halls share.

   The Tide Halls are the temple under the sea's bed, below the stair
   in the fourth time (world/seastair.js). Their rule is the tide: a
   wheel raises and lowers the water of a hall, and what floats rises
   with it. This file holds what every hall is made of, so that they
   look like one building: the colours of their stone, the pale line
   of their seams, and the three things of the rule.

   The water of a hall (water): the hall is seen cut open from the
   south, so its water is seen as in a glass tank. A pale line runs
   where the surface meets the walls, a few strokes of light lie on
   the surface, everything under it is seen through the water's
   colour, and the net of light lies on the floor it covers.

   A tide wheel (wheel): a wheel with spokes that hangs before a
   wall, with a small wedge over it that shows which way the next
   turn sends the water.

   A sluice wheel (sluice): the smaller wheel that opens and shuts a
   gate in a wall, with a small frame over it that shows the gate.

   A float (float): a slab of pale pumice that lies on the water.

   It draws nothing by itself. The halls are parts of their own
   (tidestair.js, tidesill.js, tidecistern.js, tidelock.js,
   tidefloats.js, tidedeep.js); each asks here for its pieces. The rules of the
   place are in scene.js, "the Tide Halls". With reduced motion
   nothing sways or drifts.
------------------------------------------------------------------- */
import * as THREE from "three";
import { makeLampKit } from "./lampkit.js";

/* tweak freely */
// the temple's own colours, each by day and by night. Its halls are lit by the sea that stands over them, so they are
// paler than the Lamp Well's and lean toward the water's green
export const HALL = {
  floor: "light-dark(#6f8f93, #2d4263)",    // a floor
  back: "light-dark(#628387, #283b5a)",     // a wall that faces you
  side: "light-dark(#56767b, #223451)",     // a wall seen from the side
  deep: "light-dark(#48666c, #1c2c46)",     // what lies deepest: the face of a step, a wall far down
  block: "light-dark(#7fa0a2, #354d70)",    // a block that stands in a hall: its lit faces
  dark: "light-dark(#1f3138, #0f1a2e)",     // the dark in a doorway, and the foot of the wall on your side
  carve: "light-dark(#e2f1ec, #b9cde8)",    // the pale line of the seams and of the edges
  iron: "light-dark(#2f4349, #16233b)",     // a wheel, a shaft, a rail
  pumice: "light-dark(#e9e6d6, #b4bfd6)",   // a float
  water: "light-dark(#f4fffb, #a9cdf0)",    // the light on the water: its line on the walls, the strokes on its surface, the net on the floor
  wash: "light-dark(#4fa39f, #2a4f86)",     // the water's own colour, through which everything under its surface is seen
  lantern: "light-dark(#a9bdf2, #a9c0ff)",  // the light of the lantern that was left above: the blue flame's pale blue (as in the Lamp Well)
};
export const SEAMS = { pen: 1.5, ink: 0.24 };   // the seams between the blocks: their pen, and how strongly they show
export const NEAR_VEIL = 0.4;   // how strong the veil over what lies on your side of a hall's near wall is (nearWall in kit.js)
export const WAY = { color: "light-dark(#a9c9cb, #5b79a8)", wide: 2.5, spread: 1.1, long: 3.4, strength: 0.4 };   // the way back out of a hall: the paler patch on its floor (exitLight in kit.js)
// the tide. levels: how many heights the water of a hall can stand at; time: the seconds it takes from one to the next
// (at once for those who asked for less motion); free: how far a float's top stands out of the water it lies on
export const TIDE = { levels: 3, time: 2.8, free: 0.12 };
// the water as it is drawn. wash: how strongly its colour lies on the walls under its surface; pane: how strongly on
// everything seen through the hall's open side; top: how strongly the surface itself shows; pen, ink: the line where
// it meets the walls
export const WATER = { wash: 0.26, pane: 0.3, top: 0.14, pen: 2.3, ink: 0.95 };
// the strokes of light on the surface. each: one stroke to this many square units; long: the shortest and the longest;
// pen, ink: their line; sway: how far they swing to and fro, and pace: how fast
export const STROKES = { each: 7, long: [0.8, 2.6], pen: 1.5, ink: 0.7, sway: 0.25, pace: 0.6 };
// the net of light on a floor the water covers. each: one ring to this many square units; size: the smallest and the
// largest; corners: each ring is drawn with this many; uneven: how far it is pulled out of round; pen, ink: its line;
// drift: how far the net slides over the floor, and pace: how fast; from: how deep the water must stand for it to show
export const NET = { each: 3.2, size: [0.45, 1.1], corners: 12, uneven: 0.26, pen: 1.0, ink: 0.45, drift: 0.3, pace: 0.4, from: 0.3 };
// a tide wheel. r: its radius; thick: its rim; spokes: how many; high: how high over the floor its hub hangs; turn: how
// far round it goes for one level (turns); hit: how much room a click on it has (a square this wide); near: how near
// the place before it the wanderer must stand to turn it; wedge: the size of the mark over it, and how far over the rim
export const WHEEL = { r: 0.62, thick: 0.07, spokes: 6, high: 1.55, turn: 0.75, hit: 1.9, near: 0.7, wedge: [0.2, 0.28] };
// a sluice wheel, which opens and shuts a gate in a wall: smaller than a tide wheel, with fewer spokes, and over it not a
// wedge but a small frame with a bar in it, the gate: down while it is shut, up while it is open. r: its radius; spokes:
// how many; turn: how far round it goes to open the gate (turns); frame: the width and height of the mark over it; over:
// how far over the rim the mark sits
export const SLUICE = { r: 0.46, spokes: 4, turn: 0.5, frame: [0.34, 0.4], over: 0.2 };
export const FLOAT = { thick: 0.35, pits: 14 };   // a float: how thick the slab is, and how many small holes its pumice shows

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeTideKit = (kit) => {
  const { flat, inkLine, lines, boxEdges, hash, sounds, reduceMotion } = kit;
  const { quad, courses, doorFill, doorSegs, ring } = makeLampKit(kit);   // the plain pieces every temple is cut from: a flat piece, a wall's courses, a doorway, a ring in the floor

  // many flat pieces as one shape, from the corners of their triangles
  const solid = (pos, color, extra = { side: THREE.DoubleSide }) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.Mesh(geo, flat(color, extra));
  };
  const seamInk = () => inkLine(HALL.carve, SEAMS.pen, { over: 0.02, wob: 0.8, breaks: 0.25, opacity: SEAMS.ink });
  const firmInk = (opacity = 0.6) => inkLine(HALL.carve, 1.6, { over: 0.02, wob: 0.6, opacity });
  // where the wall on your side stands (nearWall in kit.js), in this temple's colours
  const nearWall = ({ x0, x1, z, doors = [], tall, apron, sides }) => kit.nearWall({ x0, x1, z, doors: doors.map(d => (typeof d === "number" ? { x: d, wide: WAY.wide } : d)),
    sides: sides || [[[x0, 0], [x0, tall]], [[x1, 0], [x1, tall]]], apron, cut: HALL.dark, ink: HALL.carve, strength: NEAR_VEIL });

  /* the water of a hall. It fills the box between x0 and x1 and between the walls at `north` and at `south` (the hall's
     open side), from the floor at height 0 up. set(y) lays its surface at the height y (set(y, false): without its
     surface, for a basin that is full while the water of its hall stands over it); frame(t) lets the light on it
     move. floor: false for water that stands over no floor (in a shaft): it throws no net of light.
     Everything is built one unit high and stretched to the level, so nothing is built anew while the water moves */
  const water = ({ x0, x1, north, south, floor = true }) => {
    const g = new THREE.Group(), e = 0.03, see = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
    // its colour on the walls under the surface, and across the open side, so that whatever stands in it is seen through it
    const wash = flat(HALL.wash, { ...see, opacity: WATER.wash, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), walls = new THREE.Group();
    walls.add(quad([[x0, 0, north + e], [x1, 0, north + e], [x1, 1, north + e], [x0, 1, north + e]], wash));
    for (const x of [x0 + e, x1 - e]) walls.add(quad([[x, 0, south], [x, 0, north], [x, 1, north], [x, 1, south]], wash));
    walls.add(quad([[x0, 0, south], [x1, 0, south], [x1, 1, south], [x0, 1, south]], flat(HALL.wash, { ...see, opacity: WATER.pane })));
    // the surface, the line where it meets the walls and crosses the open side, and the strokes of light that lie on it
    const top = new THREE.Group(), S = STROKES, strokeSegs = [], wide = x1 - x0, deep = south - north;
    top.add(quad([[x0, 0, south], [x1, 0, south], [x1, 0, north], [x0, 0, north]], flat(HALL.water, { ...see, opacity: WATER.top })));
    top.add(lines([x0 + e, 0, south, x0 + e, 0, north + e, x0 + e, 0, north + e, x1 - e, 0, north + e, x1 - e, 0, north + e, x1 - e, 0, south, x0, 0, south, x1, 0, south], inkLine(HALL.water, WATER.pen, { over: 0, wob: 0.4, opacity: WATER.ink })));
    for (let n = 0; n < Math.round(wide * deep / S.each); n++) {
      const long = S.long[0] + hash(n, 1, 61) * (S.long[1] - S.long[0]), x = x0 + 0.5 + hash(n, 2, 61) * Math.max(0.1, wide - 1 - long), z = north + 0.4 + hash(n, 3, 61) * (deep - 0.8);
      strokeSegs.push(x, 0.01, z, x + long / 2, 0.01, z + (hash(n, 4, 61) - 0.5) * 0.16, x + long / 2, 0.01, z + (hash(n, 4, 61) - 0.5) * 0.16, x + long, 0.01, z);
    }
    const strokes = lines(strokeSegs, inkLine(HALL.water, S.pen, { over: 0.2, wob: 0.6, opacity: S.ink }));
    top.add(strokes);
    // the net of light on the floor: pale rings pulled a little out of round, as on the sea's bed (world/sea.js)
    const N = NET, netSegs = [];
    for (let n = 0; n < Math.round(wide * deep / N.each); n++) {
      const r = N.size[0] + hash(n, 1, 67) * (N.size[1] - N.size[0]), cx = x0 + r + hash(n, 2, 67) * (wide - 2 * r), cz = north + r + hash(n, 3, 67) * (deep - 2 * r);
      const lean = hash(n, 4, 67) * Math.PI * 2, bulge = hash(n, 5, 67) * Math.PI * 2;
      const at = (c) => { const a = (c % N.corners) / N.corners * Math.PI * 2, q = r * (1 + N.uneven * (Math.sin(a * 2 + lean) + Math.sin(a * 3 + bulge)) * 0.5); return [cx + Math.cos(a) * q, cz + Math.sin(a) * q * 0.8]; };
      for (let c = 0; c < N.corners; c++) { const p = at(c), q = at(c + 1); netSegs.push(p[0], 0.04, p[1], q[0], 0.04, q[1]); }
    }
    const net = lines(netSegs, inkLine(HALL.water, N.pen, { over: 0, wob: 0.5, opacity: N.ink }));
    net.renderOrder = -0.7;   // on the floor, under the lines of everything that stands on it
    g.add(walls, top, net);
    const set = (y, lid = true) => {
      walls.visible = y > 0.02;
      top.visible = lid && y > 0.02;
      net.visible = floor && y > N.from;
      walls.scale.y = Math.max(y, 0.001);
      top.position.y = y;
    };
    set(0);
    return {
      group: g, set,
      frame: (t) => {
        if (reduceMotion || !top.visible) return;
        strokes.position.x = Math.sin(t * S.pace) * S.sway;
        net.position.set(Math.sin(t * N.pace) * N.drift, 0, Math.sin(t * N.pace * 0.8 + 1.3) * N.drift);
      },
    };
  };

  /* a tide wheel: a rim with its spokes and a hub, turned toward you, its middle at 0, 0. Over it a small wedge shows
     which way the next turn sends the water. index: the number a click on it carries (userData.tide).
     turn(k): how far round it stands (turns); next(up): which way the wedge points */
  const wheel = (index = 0) => {
    const W = WHEEL, g = new THREE.Group(), round = new THREE.Group(), drawn = [], n = 20, iron = flat(HALL.iron);
    for (let i = 0; i < W.spokes; i++) { const a = i / W.spokes * Math.PI, x = Math.cos(a) * W.r, y = Math.sin(a) * W.r; drawn.push(-x, -y, W.thick, x, y, W.thick); }
    for (const r of [W.r - W.thick, W.r + W.thick]) for (let i = 0; i < n; i++) { const p = (k) => [Math.cos(k / n * Math.PI * 2) * r, Math.sin(k / n * Math.PI * 2) * r, W.thick]; drawn.push(...p(i), ...p(i + 1)); }
    const hub = new THREE.Mesh(new THREE.CircleGeometry(W.thick * 2, 10), iron);
    hub.position.z = W.thick;
    round.add(new THREE.Mesh(new THREE.TorusGeometry(W.r, W.thick, 6, n), iron), hub, lines(drawn, inkLine(HALL.carve, 1.5, { over: 0, wob: 0.3, opacity: 0.8 })));
    const [ws, wo] = W.wedge, wedge = lines([-ws, 0, 0, 0, ws, 0, 0, ws, 0, ws, 0, 0, -ws, 0, 0, ws, 0, 0], inkLine(HALL.water, 1.8, { over: 0, wob: 0.2, opacity: 0.9 }));
    wedge.position.y = W.r + wo;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(W.hit, W.hit, 0.6));
    hit.visible = false;   // only there to be clicked: the wheel itself is thin
    hit.userData.tide = index;
    g.add(round, wedge, hit);
    return {
      group: g, hit,
      turn: (k) => { round.rotation.z = -k * Math.PI * 2; },
      next: (up) => { wedge.rotation.z = up ? 0 : Math.PI; wedge.position.y = up ? W.r + wo : W.r + wo + ws; },
    };
  };

  /* a sluice wheel: a smaller rim with its spokes and a hub, turned toward you, its middle at 0, 0. Over it a small frame
     with a bar in it shows the gate it works. index: the number a click on it carries (userData.tide, as a tide wheel's).
     set(k): how far open the gate is (0 shut .. 1 open): the wheel stands that far round, and the bar that high */
  const sluice = (index = 0) => {
    const W = WHEEL, S = SLUICE, g = new THREE.Group(), round = new THREE.Group(), drawn = [], n = 16, iron = flat(HALL.iron);
    for (let i = 0; i < S.spokes; i++) { const a = i / S.spokes * Math.PI, x = Math.cos(a) * S.r, y = Math.sin(a) * S.r; drawn.push(-x, -y, W.thick, x, y, W.thick); }
    for (const r of [S.r - W.thick, S.r + W.thick]) for (let i = 0; i < n; i++) { const p = (k) => [Math.cos(k / n * Math.PI * 2) * r, Math.sin(k / n * Math.PI * 2) * r, W.thick]; drawn.push(...p(i), ...p(i + 1)); }
    const hub = new THREE.Mesh(new THREE.CircleGeometry(W.thick * 2, 10), iron);
    hub.position.z = W.thick;
    round.add(new THREE.Mesh(new THREE.TorusGeometry(S.r, W.thick, 6, n), iron), hub, lines(drawn, inkLine(HALL.carve, 1.5, { over: 0, wob: 0.3, opacity: 0.8 })));
    const [fw, fh] = S.frame, y0 = S.r + S.over, ink = inkLine(HALL.water, 1.6, { over: 0, wob: 0.2, opacity: 0.9 });
    const frame = lines([-fw / 2, y0, 0, -fw / 2, y0 + fh, 0, -fw / 2, y0 + fh, 0, fw / 2, y0 + fh, 0, fw / 2, y0 + fh, 0, fw / 2, y0, 0], ink), bar = lines([-fw / 2, 0, 0, fw / 2, 0, 0], inkLine(HALL.water, 2.6, { over: 0, wob: 0.1, opacity: 0.95 }));
    const hit = new THREE.Mesh(new THREE.BoxGeometry(W.hit * 0.8, W.hit, 0.6));
    hit.visible = false;   // only there to be clicked: the wheel itself is thin
    hit.userData.tide = index;
    g.add(round, frame, bar, hit);
    const set = (k) => { round.rotation.z = -k * S.turn * Math.PI * 2; bar.position.y = y0 + k * fh * 0.8; };
    set(0);
    return { group: g, hit, set };
  };

  /* a float: a slab of pumice, wide across and deep toward you, its underside at 0 and its middle at 0, 0 */
  const float = ({ wide, deep }) => {
    const F = FLOAT, g = new THREE.Group(), top = flat(HALL.pumice), side = flat(HALL.block), pits = [];
    const slab = new THREE.Mesh(new THREE.BoxGeometry(wide, F.thick, deep), [side, side, top, side, top, side]);
    slab.position.y = F.thick / 2;
    // the holes of the pumice: short strokes on its top and on the side turned toward you
    for (let n = 0; n < F.pits; n++) {
      const x = (hash(n, 1, 71) - 0.5) * (wide - 0.5), long = 0.08 + hash(n, 2, 71) * 0.14;
      if (n % 3) { const z = (hash(n, 3, 71) - 0.5) * (deep - 0.5); pits.push(x, F.thick + 0.012, z, x + long, F.thick + 0.012, z); } else { const y = 0.07 + hash(n, 3, 71) * (F.thick - 0.14); pits.push(x, y, deep / 2 + 0.012, x + long, y, deep / 2 + 0.012); }
    }
    g.add(slab, lines(boxEdges(-wide / 2, wide / 2, 0, F.thick, -deep / 2, deep / 2), inkLine(HALL.dark, 1.7, { over: 0.02, wob: 0.5, opacity: 0.85 })), lines(pits, inkLine(HALL.dark, 1.2, { over: 0, wob: 0.3, opacity: 0.5 })));
    return g;
  };

  /* the tide of a hall: at which of its levels the water stands (level), which way the next turn of a wheel sends it
     (dir: 1 up, -1 down; at the highest and the lowest level it turns round), and where its surface is just now on the
     way from one level to the next. heights: the surface's height at each level; saved: { level, dir } from the saved
     game; most: the highest level the water reaches just now (a hall may get its highest water only later). turn()
     sends it one level on, and answers false while it is still moving */
  const tide = (heights, saved = {}, most = () => heights.length - 1) => {
    let level = Number.isInteger(saved.level) ? THREE.MathUtils.clamp(saved.level, 0, most()) : 0, dir = saved.dir === -1 ? -1 : 1, from = level, k = 1, turned = level * WHEEL.turn;
    const facing = () => (level + dir < 0 || level + dir > most() ? -dir : dir);   // the way the next turn goes
    return {
      level: () => level,
      dir: () => dir,
      up: () => facing() > 0,
      moving: () => k < 1,
      at: () => heights[from] + (heights[level] - heights[from]) * smooth(k),   // the surface's height just now
      turned: () => turned + (level - from) * WHEEL.turn * (smooth(k) - 1),     // how far round the wheels stand just now
      turn: () => {
        if (k < 1) return false;
        dir = facing(); from = level; level += dir; turned = level * WHEEL.turn; k = reduceMotion ? 1 : 0;
        sounds.grind();
        return true;
      },
      frame: (dt) => { if (k < 1) k = Math.min(1, k + dt / TIDE.time); },
    };
  };

  return { quad, solid, courses, doorFill, doorSegs, ring, seamInk, firmInk, nearWall, water, wheel, sluice, float, tide, smooth };
};
