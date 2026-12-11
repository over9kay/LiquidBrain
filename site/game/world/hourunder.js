/* ------------------------------------------------------------------
   HOUR UNDER — the room under the hour tower of the Ring of Hours.

   Long ago, once the pool has been drained (world/hourwater.js), a
   low door stands dry at the tower's foot (world/hourgarden.js draws
   it). Whoever steps into it is taken through the dark into this
   room (scene.js, "the Ring of Hours"). While the wanderer is in it,
   nothing else of the place is drawn, and nothing of the plain: the
   room stands alone in the dark, as the rooms in the rock do.

   It is a low round room. Its wall stands behind, toward the north;
   toward the lens it is cut down to a kerb, so that the room is seen
   into. In the south-west of that kerb, between two posts, a dark
   sill is the way out. In the middle stands a plinth, and on it
   leans a stone the size of a runestone, with nothing cut into it
   yet.

   Built bare, with the tools of world/hourring.js.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely. Directions round the room are in degrees: 0 east, 90 south (toward the lens), 180 west, 270 north */
// the room: its radius, how thick its wall is, how tall the wall stands behind and how low it is cut toward the lens,
// from where to where the tall part runs (through the north), what its floor is laid with, and the radii of the
// rounds drawn on that floor
const ROOM = { r: 4.3, wall: 0.8, tall: 3.4, kerb: 0.3, back: [170, 370], floor: "lav-lt", rounds: [1.9, 3.5] };
// the wall stops the walker in pieces of so many degrees each (longer pieces' boxes would reach far in over the floor),
// and each piece is so deep, far deeper than the wall is drawn: a ring of thin boxes can be slipped through from the side
const PIECE = 6, DEEP = 4.8;
// the way out: which way it lies from the middle (the same way the low door faces outside), half its width in
// degrees, its two posts (thickness, height); arrive: how far inside the wall whoever comes in stands; near: within
// how much of the sill whoever walks to it is taken out
const WAY = { at: 135, half: 10, post: [0.45, 1.8], arrive: 1.9, near: 1.4 };
const PLINTH = { at: [0, -1.4], size: [1.7, 0.8, 1.1] };   // the plinth: where it stands (x, z), its width, height and depth
const BLANK = { size: 0.66, thick: 0.16, lean: 0.42 };     // the stone on it: as large and as thick as a runestone (world/runes.js), and how far it leans back (radians)
const LIGHT = 16;      // the lantern's light lies only on the room's floor: its round is cut to a shape of so many straight sides

export const layUnder = (u) => {
  const { kit, rad } = u, { flat, shaded, SHADE_INK } = kit;
  const stone = [flat("lav-lt"), shaded("lav")], faces = [stone[1], stone[1], stone[0], stone[1], stone[0], stone[1]];
  const R = ROOM, mid = R.r + R.wall / 2, Y = WAY, a = rad(Y.at), dx = Math.cos(a), dz = Math.sin(a);

  /* ---------- the floor, the wall behind and the kerb before, and the wall as what cannot be walked through ---------- */
  u.floor(new THREE.CircleGeometry(R.r + R.wall, 48), u.ground(R.floor));
  u.draw(R.rounds.flatMap((r, i) => u.round(r, 50 + i)), u.fine);
  u.arc(R.back[0], R.back[1], mid, R.wall, R.tall, stone, { blocks: false });
  u.arc(R.back[1] - 360, Y.at - Y.half, mid, R.wall, R.kerb, stone, { blocks: false });
  u.arc(Y.at + Y.half, R.back[0], mid, R.wall, R.kerb, stone, { blocks: false });
  for (let d = 0; d < 360 - 1e-6; d += PIECE) u.block(d, d + PIECE, R.r + DEEP / 2, DEEP);   // (the way out too: whoever comes that near is taken out)

  /* ---------- the way out: two posts, and the dark sill between them ---------- */
  const [thick, tall] = Y.post, square = [[-thick / 2, -thick / 2], [thick / 2, -thick / 2], [thick / 2, thick / 2], [-thick / 2, thick / 2]];
  for (const side of [-1, 1]) {
    const at = rad(Y.at + side * Y.half);
    u.stand(Math.cos(at) * mid, Math.sin(at) * mid, 0, [[new THREE.BoxGeometry(thick, tall, thick).translate(0, tall / 2, 0), faces]], square, tall, { blocks: false });
  }
  u.floor(new THREE.PlaneGeometry(R.wall + 0.5, 2 * mid * Math.sin(rad(Y.half)) - thick), u.ground(SHADE_INK), 1, dx * mid, dz * mid, -a);

  /* ---------- the plinth, and the blank stone that leans on it ---------- */
  const [pw, ph, pd] = PLINTH.size, B = BLANK;
  const plinth = u.stand(PLINTH.at[0], PLINTH.at[1], 0, [[new THREE.BoxGeometry(pw, ph, pd).translate(0, ph / 2, 0), faces]], [[-pw / 2, -pd / 2], [pw / 2, -pd / 2], [pw / 2, pd / 2], [-pw / 2, pd / 2]], ph + B.size);
  const slab = new THREE.BoxGeometry(B.size, B.size, B.thick).translate(0, B.size / 2, 0).rotateX(-B.lean).translate(0, ph, pd * 0.2);
  plinth.add(new THREE.Mesh(slab, faces), kit.lines(u.edges(slab), u.firm));

  // (what the lantern's light is cut by: for each side a plane that keeps what lies on the room's side of it)
  const middle = u.world(0, 0, 0), cut = Array.from({ length: LIGHT }, (_, i) => {
    const normal = new THREE.Vector3(-Math.cos(i / LIGHT * Math.PI * 2), 0, -Math.sin(i / LIGHT * Math.PI * 2));
    return new THREE.Plane(normal, R.r + R.wall - normal.dot(middle));
  });

  return {
    cut,                                                                // the planes that keep the lantern's light on the room's floor
    arrive: u.world(dx * (R.r - Y.arrive), 0, dz * (R.r - Y.arrive)),   // where whoever comes in stands
    door: u.world(dx * R.r, 0, dz * R.r),                               // the sill of the way out, and how near to it one is taken out
    near: Y.near,
    before: u.world(PLINTH.at[0], 0, PLINTH.at[1] + pd / 2 + 1.2),      // a place before the plinth (for the debug window)
  };
};
