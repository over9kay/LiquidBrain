/* ------------------------------------------------------------------
   LAMP KIT — what the rooms of the Lamp Well share.

   The Lamp Well is a temple of cut stone under the quarry: many rooms,
   all in the rock's dark. This file holds what every one of them is
   made of, so that they look like one building: the colours of their
   stone, the pale line of their seams, the doorway with its pointed
   head, and the ring in the floor that takes the lantern's staff.

   It draws nothing by itself. The rooms are parts of their own
   (lampdoor.js, lampwell.js, firstgap.js); each asks here for its
   pieces. The rules of the place are in scene.js, "the Lamp Well".
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
// the temple's own colours. It is as dark by day as by night, so the two values of each pair are close (as in the passage)
export const STONE = {
  floor: "light-dark(#363b56, #282e4e)",    // a floor
  back: "light-dark(#30354f, #242a49)",     // a wall that faces you
  side: "light-dark(#2a2f49, #1e2342)",     // a wall seen from the side, and everything further down
  deep: "light-dark(#22263e, #191d38)",     // what lies deepest: a pit's far wall, the shaft's own wall
  block: "light-dark(#3d4361, #2f3557)",    // a block that stands in a room: its lit faces
  dark: "light-dark(#171a2c, #101427)",     // the dark in a doorway
  carve: "light-dark(#c9cde0, #b9bfdc)",    // the pale line of the seams, as light catches them
  drawn: "light-dark(#a9bdf2, #a9c0ff)",    // what the lantern's light draws: the blue flame's own pale blue
};
export const SEAMS = { pen: 1.5, dark: 0.1, lit: 0.17 };   // the seams: their pen, how much shows in the dark, how much more when the lantern is in the room
export const DOORWAY = { wide: 2.3, tall: 3.3, peak: 0.95 };   // a doorway: its width, the height of its sides, and how much higher its pointed head reaches
// a ring in the floor: its size, the size of the socket in its middle, how many short marks stand around it, how much room a
// click on it has, how close the wanderer comes to set the lantern in it, how strongly its line shows, and how much and how
// fast it swells while the lantern is carried (so that it reads as something to use; with reduced motion it only shows more strongly)
export const RING = { size: 0.42, socket: 0.13, marks: 8, hit: 0.95, near: 0.95, ink: 0.55, pulse: [0.3, 2.4] };
export const WAY = { color: "light-dark(#5f6a98, #4c5888)", wide: 2.5, spread: 1.1, long: 3.4, strength: 0.4 };   // the way back out of a room: the paler patch on its floor (exitLight in kit.js)

export const makeLampKit = (kit) => {
  const { flat, inkLine, lines, circleSegs, reduceMotion } = kit;

  // a flat piece from its four corners, each [x, y, z]
  const quad = (pts, mat, order) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.Mesh(geo, mat);
    if (order !== undefined) m.renderOrder = order;
    return m;
  };
  // the ink of a room's seams: it shows more while the lantern is in the room (lit)
  const seamInk = () => {
    const ink = inkLine(STONE.carve, SEAMS.pen, { over: 0.02, wob: 0.8, breaks: 0.25, opacity: SEAMS.dark });
    return { ink, lit: (k) => { ink.opacity = SEAMS.dark + SEAMS.lit * k; } };
  };
  // the courses of cut blocks on a wall that runs from a to b along the ground ([x, z] each) and stands `tall`: the joints
  // between the courses, and the joints between the blocks, each course set off against the one below. out: [x, z], a hair
  // off the wall, toward the room
  const courses = (a, b, tall, { high = 1.5, long = 2.6, y0 = 0, out = [0, 0], seed = 1 } = {}) => {
    const segs = [], len = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (u, y) => [a[0] + (b[0] - a[0]) * u + out[0], y, a[1] + (b[1] - a[1]) * u + out[1]];
    for (let y = y0 + high, row = 0; y < y0 + tall + 0.01; y += high, row++) {
      if (y < y0 + tall - 0.2) segs.push(...at(0, y), ...at(1, y));
      for (let d = ((row + seed) % 2) * long / 2 + long / 2; d < len - 0.3; d += long) segs.push(...at(d / len, y - high), ...at(d / len, Math.min(y, y0 + tall)));
    }
    return segs;
  };
  // a doorway with a pointed head, standing in a wall that faces south: its shape (to fill) and its outline (to ink), both
  // with the middle of its foot at 0, 0
  const doorPoints = (D = DOORWAY) => [[-D.wide / 2, 0], [-D.wide / 2, D.tall], [0, D.tall + D.peak], [D.wide / 2, D.tall], [D.wide / 2, 0]];
  const doorFill = (mat, D = DOORWAY) => new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(doorPoints(D).map(([x, y]) => new THREE.Vector2(x, y)))), mat);
  // the door's outline as pieces of line, from the left foot over the head to the right foot; only the first `share` of the
  // way (0..1) if asked, so that a door can draw itself
  const doorSegs = (share = 1, D = DOORWAY) => {
    const pts = doorPoints(D), segs = [];
    let all = 0, left;
    for (let i = 1; i < pts.length; i++) all += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    left = all * share;
    for (let i = 1; i < pts.length && left > 1e-3; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = Math.hypot(x1 - x0, y1 - y0), k = Math.min(1, left / d);
      segs.push(x0, y0, 0, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 0);
      left -= d;
    }
    return segs;
  };
  // a ring in the floor that takes the lantern's staff: an iron ring let into the stone round a socket, with short marks
  // around it. at: where ([x, z]); index: which of the room's rings it is. Returns its group, what a click on it hits,
  // and frame(t, carried): it swells a little while the lantern is carried and could be set in it
  const ring = (at, index) => {
    const g = new THREE.Group(), R = RING, segs = [];
    const flatRound = (r, n) => { const c = circleSegs(r, r, n); for (let i = 0; i < c.length; i += 3) segs.push(c[i], 0.03, c[i + 1]); };
    flatRound(R.size, 28);
    flatRound(R.size * 0.72, 22);
    flatRound(R.socket, 12);
    for (let i = 0; i < R.marks; i++) { const a = (i / R.marks) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); segs.push(c * R.size * 1.2, 0.03, s * R.size * 1.2, c * R.size * 1.5, 0.03, s * R.size * 1.5); }
    const ink = inkLine(STONE.drawn, 1.7, { over: 0, wob: 0.3, opacity: R.ink });
    const socket = new THREE.Mesh(new THREE.CircleGeometry(R.socket, 12), flat(STONE.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    socket.rotation.x = -Math.PI / 2;
    socket.position.y = 0.02;
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(R.hit, R.hit, 0.5, 10));
    hit.position.y = 0.25;
    hit.visible = false;   // only there to be clicked: the ring itself is too thin to hit
    hit.userData.ring = index;
    g.add(lines(segs, ink), socket, hit);
    g.position.set(at[0], 0, at[1]);
    return {
      group: g, hit,
      frame: (t, carried) => { ink.opacity = R.ink + (carried ? (reduceMotion ? R.pulse[0] : R.pulse[0] * (0.5 + 0.5 * Math.sin(t * R.pulse[1]))) : 0); },
    };
  };

  return { quad, seamInk, courses, doorFill, doorSegs, ring };
};
