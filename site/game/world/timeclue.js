/* ------------------------------------------------------------------
   TIME CLUE — a small dial cut into the foot of a tall front stone.

   Low on the face of the third tall stone at the front, where nobody
   looks, a small dial is cut: a ring with twelve marks and two hands,
   a short one and a long one. Beside it stand three small stones in a
   row, whole and upright. It is what the hands of the great dial in
   the rock must show to come to the time when the avenue was new
   (TIMES in kit.js; world/room.js draws the great dial).

   By day, and at night without a light, the stone's foot is bare.
   Carry the burning lantern to it and its light shows the carving.
   Nothing happens when it is clicked, and there are no words about it
   anywhere: it is for the player to find.

   It belongs to the time of now: in the new avenue nobody has cut it
   yet (scene.js, "the times").
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const HOST = "front:3";     // the stone it is cut into (its name in layout.js)
const SHOWS = "new";        // the time whose address it shows (TIMES in kit.js)
const DIAL = { x: -0.62, y: 0.78, ring: 0.36, mark: 0.07, short: 0.19, long: 0.3, marks: 12 };   // the small dial: where its middle is on the stone's face (from the face's middle line, from the ground), its radius, the length of a mark, of the short hand and of the long one, and how many marks it has
const ROW = { x: 0.08, y: 0.42, wide: 0.2, tall: 0.5, gap: 0.16, count: 3 };   // the stones beside it: where the first one's left foot is (from the middle line, from the ground), each one's width and height, the room between two, and how many there are
const CARVE = { pen: 2.2, ink: 0.92 };   // how thick the cut is in pixels at full weight, and how strongly it shows when fully lit
const EDGE = 1.6;           // the last stretch of the lantern's light over which the carving fades in

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeTimeClue = (kit) => {
  const { scene, inkLine, lines, circleSegs, sinks, hash, editable, avenue, lantern, TIMES } = kit;
  const host = avenue.stones.find(s => s.name === HOST);

  /* the face of the stone: where its middle line runs, and which way it looks (as world/runes.js does for the slots) */
  const V = (a) => new THREE.Vector3(...a);
  const [b0, b1] = host.body.base.map(V), [t0, t1] = host.body.top.map(V);
  const foot = b0.clone().lerp(b1, 0.5), head = t0.clone().lerp(t1, 0.5);
  const right = b1.clone().sub(b0).normalize(), up = head.clone().sub(foot).normalize(), out = right.clone().cross(up).normalize();
  const g = new THREE.Group();
  g.position.copy(foot).addScaledVector(out, 0.025);   // just in front of the face
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, out));
  scene.add(g);
  sinks(g, host.front);   // it goes down with its stone when that sinks away before the lens
  editable({ id: "time-clue", label: "Small dial on front stone 3 (seen by lantern light; it follows the stone)", x: foot.x, z: foot.z + 0.3, rot: 0, size: [1.6, 1.2, 0.3], can: "" });   // lists it in the local map editor; it is moved by moving the stone

  /* what is cut: every point is set a little off its place, always the same way, as an unsteady hand would */
  const segs = [];
  let n = 0;
  const shaky = (x, y) => { n++; return [x + (hash(n, 1, 91) - 0.5) * 0.02, y + (hash(n, 2, 91) - 0.5) * 0.02]; };
  const path = (pts) => { const p = pts.map(([x, y]) => shaky(x, y)); for (let i = 0; i + 1 < p.length; i++) segs.push(p[i][0], p[i][1], 0, p[i + 1][0], p[i + 1][1], 0); };
  // the dial: its ring, its marks, and the two hands at the address of the time it tells of
  const D = DIAL, at = (mark, r) => { const a = mark / D.marks * Math.PI * 2; return [D.x + Math.sin(a) * r, D.y + Math.cos(a) * r]; };
  const round = circleSegs(D.ring, D.ring, 28);
  for (let i = 0; i < round.length; i += 3) segs.push(D.x + round[i], D.y + round[i + 1], 0);
  for (let m = 0; m < D.marks; m++) path([at(m, D.ring - D.mark * (m % 3 ? 1 : 1.6)), at(m, D.ring)]);
  const [short, long] = TIMES[SHOWS];
  path([[D.x, D.y], at(short, D.short)]);
  path([[D.x, D.y], at(long, D.long)]);
  // the stones: three upright blocks on a line of ground
  const R = ROW, far = R.x + R.count * R.wide + (R.count - 1) * R.gap;
  for (let i = 0; i < R.count; i++) { const x = R.x + i * (R.wide + R.gap); path([[x, R.y], [x + 0.015, R.y + R.tall], [x + R.wide - 0.015, R.y + R.tall], [x + R.wide, R.y]]); }
  path([[R.x - 0.1, R.y], [far + 0.1, R.y]]);
  const cut = inkLine(kit.SHADE_INK, CARVE.pen, { over: 0, wob: 0.5, opacity: 0 });
  const carving = lines(segs, cut);
  g.add(carving);

  return {
    // every frame: the carving shows as far as the carried lantern's light lies on the stone's foot
    frame: () => {
      const l = lantern.light();
      const k = lantern.held() ? l.power * smooth((l.reach - Math.hypot(foot.x - l.x, foot.z - l.z)) / EDGE) : 0;
      carving.visible = k > 0.01;
      cut.opacity = k * CARVE.ink;
    },
  };
};
