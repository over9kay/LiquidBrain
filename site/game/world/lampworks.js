/* The drawings cut into the Lamp Well. Each room owns its masonry and ironwork.
   The little brass strokes belong to the old builders. The much brighter blue
   lines and the warm light of the Great Lamp still belong to the puzzles. */
import * as THREE from "three";
import { STONE } from "./lampkit.js";

// Old bronze in the rock, the strip of it worn bright, and the blue slate of the carved reliefs.
const BRONZE = "light-dark(#a07959, #875f4e)";
const BRASS = "light-dark(#e3b574, #c89963)";
const SLATE = "light-dark(#505c78, #3e4869)";
const TAU = Math.PI * 2;
const PEN = { edge: 1.65, worn: 1.2, script: 1.35, lift: 0.012 };   // the three widths, and how far a stroke stands clear of its stone
const WHEEL = { teeth: 24, spokes: 8, rim: 0.76, hub: 0.22, tooth: 1.09 };   // the slotted wheel, in shares of its radius
const VAULT = { rise: 5.6, stones: 18, pier: 0.86, ribs: 2, relief: 0.16 };   // height above the walls, stones to a course, pier width, ribs, relief depth
const SHAFT = { rim: 0.32, wheel: 3.8, axle: 9.8, pier: 0.75 };   // inset from the wall, wheel radius, axle height, pier width
const CAGE = { ring: 0.22, lip: 0.14, studs: 4, reach: 1.022 };   // lamp bands, the rail beneath the crown, studs to each face, clearance over the glass
const DOME = { rise: 6.4, panels: 20, petals: 13, inner: 1.42, outer: 2.45 };   // the arched cap of the hearth and the carving around the flame
const ASCENT = { every: 7, lift: 3.2, radius: 1.65 };   // treads between wheels, height of their axles above the step and size
const LETTERS = [   // broken chisel strokes. In order, a lamp, a chain, a beam of light, a bowl and a pair of hands.
  [[0, 0, 0, 4], [-1, 3, 1, 3], [-1, 1, 0, 0, 1, 1]],
  [[0, 0, -1, 1, 0, 2, 1, 1, 0, 0], [0, 2, 0, 4]],
  [[-1, 0, 1, 4], [0, 1, 1, 1], [-1, 3, 0, 3]],
  [[-1, 3, 0, 2, 1, 3], [0, 2, 0, 0], [-1, 0, 1, 0]],
  [[-1, 4, -1, 2, 1, 0], [1, 4, 1, 2, -1, 0]],
];

// Group all the pieces of the same colour into one mesh. A plane can face the room,
// lie against the inside of a curved wall, or turn with a piece of the machinery.
const drawing = (kit, into) => {
  const fills = new Map(), cuts = { edge: [], worn: [], script: [] };
  const face = (tone, points) => {
    if (!fills.has(tone)) fills.set(tone, []);
    const list = fills.get(tone);
    for (let i = 2; i < points.length; i++) list.push(...points[0], ...points[i - 1], ...points[i]);
  };
  const line = (kind, points) => {
    for (let i = 1; i < points.length; i++) cuts[kind].push(...points[i - 1], ...points[i]);
  };
  const plane = (point) => {
    const poly = (tone, depth, points) => face(tone, points.map(([x, y]) => point(x, y, depth)));
    const stroke = (kind, depth, points) => line(kind, points.map(([x, y]) => point(x, y, depth + PEN.lift)));
    const rect = (tone, depth, x, y, w, h) => poly(tone, depth, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
    // A row of builders' marks, worn away in places. The same few marks recur in a different order in each wing.
    const inscription = (x, y, depth, width, count, seed = 0) => {
      const pitch = width / count, u = Math.min(0.095, pitch * 0.21);
      for (let i = 0; i < count; i++) {
        const n = (i * 3 + seed + Math.floor(i / 4)) % LETTERS.length;
        if ((i + seed) % 8 === 6) continue;
        for (const mark of LETTERS[n]) {
          const pts = [];
          for (let j = 0; j < mark.length; j += 2) pts.push([x + (i + 0.5) * pitch + mark[j] * u, y + (mark[j + 1] - 2) * u]);
          stroke("script", depth, pts);
        }
      }
    };
    // A spoked wheel in a stone bearing. Its offset impression in the wall is all in shade.
    const wheel = (x, y, r, d, teeth = WHEEL.teeth) => {
      const on = (a, radius, shift = 0) => [x + r * (Math.cos(a) * radius + shift), y + r * (Math.sin(a) * radius - shift)];
      const circle = (radius, count = 48) => Array.from({ length: count + 1 }, (_, i) => on(i * TAU / count, radius));
      const pitch = TAU / teeth;
      poly(STONE.dark, d, circle(1.13));
      stroke("worn", d, circle(1.16));
      for (const shade of [true, false]) {
        const shift = shade ? 0.085 : 0, layer = shade ? d + 0.015 : d + 0.06;
        const at = (a, radius) => on(a, radius, shift);
        for (let i = 0; i < teeth; i++) {
          const a = i * pitch, b = a + pitch;
          poly(shade ? "shadow" : STONE.block, layer, [at(a, WHEEL.rim), at(a, 1), at(b, 1), at(b, WHEEL.rim)]);
          poly(shade ? "shadow" : BRONZE, layer, [at(a + pitch * 0.18, 0.98), at(a + pitch * 0.28, WHEEL.tooth), at(b - pitch * 0.28, WHEEL.tooth), at(b - pitch * 0.18, 0.98)]);
        }
        for (let i = 0; i < WHEEL.spokes; i++) {
          const a = i * TAU / WHEEL.spokes;
          const spoke = [at(a - 0.36, WHEEL.hub), at(a - 0.055, WHEEL.rim), at(a + 0.055, WHEEL.rim), at(a + 0.36, WHEEL.hub)];
          poly(shade ? "shadow" : SLATE, layer, spoke);
          if (!shade) stroke("worn", layer, spoke.slice(0, 2));
        }
      }
      for (const size of [WHEEL.rim, 0.91, 1]) stroke(size === 0.91 ? "script" : "worn", d + 0.065, circle(size, teeth));
      poly(BRONZE, d + 0.08, circle(WHEEL.hub * 1.2, 12));
      poly(STONE.dark, d + 0.1, circle(WHEEL.hub, 12));
      poly(BRASS, d + 0.12, circle(WHEEL.hub * 0.48, 8));
    };
    const pier = (x, bottom, top, w, depth, seed) => {
      const h = top - bottom, a = x - w / 2, b = x + w / 2;
      poly("shadow", 0.05, [[a, bottom], [b + w * 0.45, bottom], [b + w * 0.45, top - w], [b, top], [a, top]]);
      rect(STONE.block, depth, a, bottom, w, h);
      rect(STONE.deep, depth + 0.02, a + 0.25 * w, bottom, w * 0.5, h);
      stroke("worn", depth, [[a, bottom], [a, top], [b, top], [b, bottom]]);
      for (const y of [bottom, top - w * 0.68]) {
        rect(SLATE, depth + 0.04, a - w * 0.14, y, w * 1.28, w * 0.68);
        rect(BRONZE, depth + 0.06, a - w * 0.18, y + w * 0.28, w * 1.36, w * 0.12);
      }
      for (let i = 0; i < 4; i++) inscription(a + w * 0.28, top - w * (1.3 + i * 0.67), depth + 0.02, w * 0.44, 1, i + seed);
    };
    return { poly, rect, stroke, inscription, wheel, pier };
  };
  const finish = () => {
    for (const [tone, list] of fills) {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", new THREE.Float32BufferAttribute(list, 3));
      const options = { side: THREE.DoubleSide, polygonOffset: false };
      const mat = tone === "shadow" ? kit.shaded(STONE.deep, options) : kit.flat(tone, options);
      into.add(new THREE.Mesh(geom, mat));
    }
    for (const [kind, segs] of Object.entries(cuts)) {
      if (!segs.length) continue;
      const ink = kit.inkLine(kind === "script" ? BRASS : STONE.carve, PEN[kind], {
        over: 0, wob: 0.3, opacity: kind === "worn" ? 0.46 : 0.78, breaks: kind === "worn" ? 0.28 : 0,
      });
      into.add(kit.lines(segs, ink, { sub: 0 }));
    }
  };
  return { face, line, plane, finish };
};

// The back wall stays bare in the middle, where a doorway or a shadow must be read.
// The ribs rise above the playable walls and the only stone at ground level is a shallow relief.
export const vault = (kit, into, cx, north, south, half, high, wing) => {
  const { plane, face, line, finish } = drawing(kit, into);
  const back = (x, y, d) => [cx + x, y, north + d];
  const wall = plane(back), V = VAULT, span = south - north, w = half - V.pier;
  const west = wing === "west", northWing = wing === "north";
  const rise = V.rise * (west ? 0.85 : 1), spring = high - 0.55;
  const arc = (i, inset) => {
    const a = i / V.stones * Math.PI;
    return [(half - inset) * Math.cos(a), spring + (rise - inset) * Math.sin(a)];
  };
  // The cut end of a barrel vault with transverse ribs, and a narrow thread of brass following the curve.
  for (let i = 0; i < V.stones; i++) {
    const a = arc(i, 0), b = arc(i + 1, 0);
    wall.poly(STONE.side, 0, [[0, spring], a, b]);
    face(i > V.stones / 2 ? STONE.deep : STONE.side, [back(...a, 0), back(...b, 0), back(...b, span), back(...a, span)]);
    for (let rib = 0; rib <= V.ribs; rib++) {
      const z = rib === 0 ? 0.08 : (rib - 0.35) * span / V.ribs, inner = rib ? 0.37 : V.pier;
      const p = arc(i, inner), q = arc(i + 1, inner);
      wall.poly(i % 3 === 1 ? STONE.block : SLATE, z, [a, b, q, p]);
      wall.stroke("worn", z, [a, p, q]);
      face("shadow", [back(...p, z), back(...q, z), back(...q, z + 0.28), back(...p, z + 0.28)]);
      if (!rib) wall.stroke("script", z, [arc(i, inner * 0.69), arc(i + 1, inner * 0.69)]);
    }
  }
  wall.rect(STONE.deep, 0.075, -w, high - 1.48, w * 2, 0.8);
  wall.inscription(-w * 0.85, high - 1.08, 0.08, w * 1.7, Math.floor(w * 3.1), west ? 2 : 0);
  for (const sign of [-1, 1]) {
    wall.pier(sign * (half - V.pier / 2), 0, spring, V.pier, V.relief, sign + 2);
    const side = plane((u, y, d) => [cx + sign * (half - d), y, north + u]);
    for (let rib = 1; rib <= V.ribs; rib++) {
      const z = (rib - 0.35) * span / V.ribs;
      side.pier(z + 0.14, 0, spring, V.pier * 0.78, V.relief, rib);
      for (const e of [-1, 1]) {
        const at = z + 0.14 + e * V.pier * 0.39;
        face("shadow", [[cx + sign * half, 0, north + at], [cx + sign * half, spring, north + at],
          [cx + sign * (half - V.relief), spring, north + at], [cx + sign * (half - V.relief), 0, north + at]]);
      }
      // Narrow bands of reflected light on the innermost arrises.
      line("worn", [[cx + sign * (half - V.relief), 0, north + z], [cx + sign * (half - V.relief), spring, north + z]]);
    }
    if (northWing) side.wheel(span / 2, high * 0.58, 1.85, 0.08, 16);
  }
  if (west) {
    // In the west a blind eye above the doorway repeats the shape of the shadow in the wall.
    const y = spring + rise * 0.37;
    for (const [r, d, tone] of [[1.54, 0.12, SLATE], [1.32, 0.14, STONE.dark], [0.52, 0.16, BRONZE]]) {
      const pts = Array.from({ length: 32 }, (_, i) => [r * Math.cos(i * TAU / 32), y + r * Math.sin(i * TAU / 32)]);
      wall.poly(tone, d, pts);
      wall.stroke("worn", d, [...pts, pts[0]]);
    }
  } else {
    wall.wheel(0, spring + rise * 0.38, 1.94, 0.1);
    for (const sign of [-1, 1]) wall.wheel(sign * 2.82, spring + 1.02, 0.9, 0.1, 12);
  }
  finish();
};

// The old winding wheels sit on the back of the shaft. Everything here stops short of
// the near half, so there is still a clear view as the lens passes through the stair wall.
export const shaftWorks = (kit, into, round, shaft, ledges, doors) => {
  const { plane, face, line, finish } = drawing(kit, into);
  const S = SHAFT, radius = shaft.r - S.rim, R = radius - ledges.wide;
  const tangent = (a, r) => plane((x, y, d) => {
    const p = round(a, y, r - d);
    return [p[0] + x * Math.cos(a), y, p[2] + x * Math.sin(a)];
  });
  // Recesses like those over the passage, one under each opening. The galleries have
  // one continuous brass strip, with a second strip missing in places where it has fallen out.
  for (const [level, row] of doors.entries()) {
    const y = -level * ledges.drop;
    for (const a of row) {
      const wall = tangent(a, radius);
      for (const side of [-1, 1]) {
        wall.rect(SLATE, 0.08, side > 0 ? 1.02 : -1.32, y, 0.3, 2.96);
        wall.poly(STONE.block, 0.1, [[side * 1.32, y + 2.96], [side, y + 2.9], [0, y + 3.76], [0, y + 4.12]]);
        wall.stroke("worn", 0.1, [[side * 1.32, y], [side * 1.32, y + 2.96], [0, y + 4.12]]);
      }
      wall.poly(BRONZE, 0.12, [[-0.18, y + 4.17], [0, y + 3.68], [0.18, y + 4.17]]);
    }
    const sections = 30;
    for (let i = 0; i < sections; i++) {
      const a = (2 * i / sections - 1) * ledges.reach, b = (2 * (i + 1) / sections - 1) * ledges.reach;
      const t = y - ledges.thick;
      face("shadow", [round(a, t - 0.9, radius), round(b, t - 0.9, radius), round(b, t, radius), round(a, t, radius)]);
      line("script", [round(a, y - 0.18, R), round(b, y - 0.18, R)]);
      if ((i + level) % 4 === 1) {
        const seat = tangent(a, R + 0.16);
        seat.poly(STONE.block, 0, [[-0.54, t], [0, t - 0.95], [0.54, t]]);
        seat.stroke("worn", 0, [[-0.54, t], [0, t - 0.95], [0.54, t]]);
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const angle of [0.13, 0.67, 1.24, 1.52]) {
      const wall = tangent(s * angle, radius);
      wall.pier(0, 0, shaft.top, S.pier, 0.22, angle < 1 ? 2 : 3);
    }
    // The gears are in pairs, a small pinion on the outside of each wheel, with a link belt hanging from the hub.
    const works = tangent(s * 0.56, radius - 1.5);
    works.wheel(0, S.axle, S.wheel, 0.1);
    works.wheel(s * 4.72, S.axle - 3.48, S.wheel / 2, 0.1, 12);
    for (const x of [-1, 1]) {
      const offset = x * S.wheel * WHEEL.hub;
      works.stroke("worn", 0.26, [[offset, S.axle], [offset, 1.4]]);
      for (let y = 1.7; y < S.axle; y += 0.61) works.stroke("worn", 0.26, [[offset - 0.08, y], [offset - 0.08, y + 0.34], [offset + 0.08, y + 0.34], [offset + 0.08, y], [offset - 0.08, y]]);
    }
    works.rect(BRONZE, 0.27, -1.04, 1.1, 2.08, 0.29);
    const frieze = tangent(s * 0.52, radius - 1.1);
    frieze.rect(STONE.deep, 0.1, -5, 15, 10, 0.87);
    frieze.inscription(-4.8, 15.43, 0.12, 9.6, 18, s + 2);
  }
  finish();
};

// Every piece of filigree is fitted to one tapered pane, never a flat picture in front
// of the lamp. The warm panes draw through the openings as soon as the lamp is lit.
export const lanternFrame = (kit, into, lamp) => {
  const { plane, finish } = drawing(kit, into), C = CAGE;
  const turn = TAU / lamp.sides, h = lamp.tall;
  for (let i = 0; i < lamp.sides; i++) {
    const a = turn * i, b = a + turn;
    const pane = plane((u, y, d) => {
      const r = (lamp.wide[1] + (lamp.wide[0] - lamp.wide[1]) * y / h) * C.reach + d;
      return [r * THREE.MathUtils.lerp(Math.sin(a), Math.sin(b), u), y, r * THREE.MathUtils.lerp(Math.cos(a), Math.cos(b), u)];
    });
    for (const y of [0, h * 0.5 - C.ring / 2, h - C.ring]) {
      pane.rect(BRONZE, 0, 0, y, 1, C.ring);
      pane.stroke("script", 0, [[0, y + C.ring], [1, y + C.ring]]);
      for (let j = 0; j < C.studs; j++) {
        const x = (j + 0.5) / C.studs;
        pane.rect(BRASS, 0.03, x - 0.019, y + C.ring * 0.35, 0.038, C.ring * 0.3);
      }
    }
    for (const s of [-1, 1]) {
      const u = (v) => 0.5 + s * (0.5 - v);
      pane.rect(BRONZE, 0.018, s < 0 ? 0 : 0.93, 0, 0.07, h);
      pane.stroke("script", 0.02, [[u(0.06), 0], [u(0.06), h]]);
      for (const [y, way] of [[C.ring, 1], [h - C.ring, -1]]) {
        pane.poly(STONE.block, 0.012, [[u(0.07), y], [u(0.07), y + way], [0.5, y]]);
        pane.stroke("script", 0.02, [[u(0.07), y + way], [0.5, y]]);
      }
    }
    const mid = h / 2;
    pane.poly(STONE.deep, 0.04, [[0.5, mid + 0.58], [0.7, mid], [0.5, mid - 0.58], [0.3, mid]]);
    pane.stroke("script", 0.05, [[0.5, mid + 0.58], [0.7, mid], [0.5, mid - 0.58], [0.3, mid], [0.5, mid + 0.58]]);
    pane.rect(BRASS, 0.06, 0.465, mid - 0.08, 0.07, 0.16);
    pane.rect(BRONZE, lamp.wide[0] * 0.24, 0, h - C.lip, 1, C.lip);
    pane.stroke("script", lamp.wide[0] * 0.24, [[0, h], [1, h]]);
  }
  finish();
};

// Under the well, the little flame is at the heart of a fan of pointed bronze leaves.
// The back half of the dome is drawn in sections like the round wall beneath it.
export const sanctuary = (kit, into, round, room, opening, cx, back, niche) => {
  const { plane, face, line, finish } = drawing(kit, into);
  const D = DOME, h = room.tall, r = room.r;
  for (let i = 0; i < D.panels; i++) {
    const a = opening * (2 * i / D.panels - 1), b = opening * (2 * (i + 1) / D.panels - 1);
    const foot = angle => round(angle, h - 0.08, r - 0.12);
    const crown = angle => round(angle, h + D.rise, r * 0.42);
    face(i % 2 ? STONE.side : STONE.deep, [foot(a), foot(b), crown(b), crown(a)]);
    line("worn", [foot(a), crown(a), crown(b)]);
    line("script", [foot(a), foot(b)]);
    if (i % 3 === 0) {
      const wall = plane((x, y, d) => {
        const p = round(a, y, r - 0.12 - d);
        return [p[0] + x * Math.cos(a), y, p[2] + x * Math.sin(a)];
      });
      wall.pier(0, 0, h, 0.7, 0.16, i);
    }
  }
  const wall = plane((x, y, d) => [cx + x, y, back + d + x * x / (2 * r)]);
  const heart = niche.high + niche.tall / 2;
  for (let i = 0; i < D.petals; i++) {
    const a = i * Math.PI / (D.petals - 1);
    const point = (angle, distance) => [distance * Math.cos(angle), heart + distance * Math.sin(angle)];
    const leaf = [point(a, D.inner), point(a - 0.085, 1.84), point(a, D.outer + (i % 2 ? 0 : 0.48)), point(a + 0.085, 1.84)];
    wall.poly(i % 2 ? SLATE : BRONZE, 0.12, leaf);
    wall.stroke("script", 0.13, leaf.slice(0, 3));
  }
  for (const sign of [-1, 1]) {
    wall.stroke("script", 0.11, [[sign * 0.98, 0], [sign * 0.98, niche.high + 0.8], [0, niche.high + 1.7]]);
    wall.inscription(sign * 2.78 - 1.3, 1.8, 0.13, 2.6, 6, 2 + sign);
  }
  finish();
};

// The stair carries the same row of wheels up the long wall toward daylight.
// The run is measured in treads, so every bearing stays above its own step.
export const windingStair = (kit, into, north, x0, steps, height) => {
  const { plane, finish } = drawing(kit, into);
  const wall = plane((x, y, d) => [x, y, north + d]), A = ASCENT;
  for (let i = 0; i < steps.count; i += A.every) {
    const x = x0 - i * steps.tread, y = i * steps.riser, dx = A.every * steps.tread, dy = A.every * steps.riser;
    wall.pier(x - 0.6, y + steps.riser, y + height, 0.86, 0.15, i);
    wall.wheel(x - dx * 0.5, y + dy * 0.5 + A.lift, A.radius, 0.08, 16);
    for (const drop of [0.08, 0.42]) wall.stroke("script", 0.11, [[x, y + height - drop], [x - dx, y + height + dy - drop]]);
    wall.inscription(x - dx + 0.62, y + dy + 1.81, 0.08, 2.14, 5, i);
  }
  finish();
};
