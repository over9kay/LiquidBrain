/* ------------------------------------------------------------------
   SIGHT RING — the stone ring on a foot on the north rim of the high
   terrace of the island in the sky, and the tongue of stone beside it
   (island.js builds the island and calls this; the dome is
   winddome.js).

   In the breach of the dome's north wall the low wall is missing. In
   its place stands a short square foot, and on it an upright ring of
   stone, turned so that whoever looks through it looks at one place
   far away on the plain: the great round in the sand in the
   north-east (world/hourring.js). Click the ring and the wanderer
   goes to stand beside it; the lens comes close behind the ring,
   turns to look along it and narrows, and the round shows in it
   (scene.js, "the Wind Ruins"; lens.js, comeClose).

   East of the foot a tongue of stone reaches out over the air. Whoever
   walks to its end steps off the island, and comes down by the round
   in one long glide.

   The foot, the ring and the tongue are part of the island's rock.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely. Places are measured from the dome's middle (x east, z south), heights from the terrace's floor */
// the ring: how far north of the dome's middle it stands (on the rim), the foot's width and height, the ring's radius
// (to the middle of its stone) and the stone's thickness, and with how many sides it is cut round and across
const RING = { north: 24, foot: [1.7, 1.75], r: 1.28, stone: 0.36, sides: [16, 4] };
// looking through it. back: how far behind the ring the lens stands; fov: how wide the lens opens then, top to bottom
// in degrees, on a tall screen and on a wide one (narrow: what is far comes near); stand: where the wanderer stands
// meanwhile (east, south of the ring: to the east of it, out of the picture, where the tongue begins); hit: how big
// the round is that a click hits
const LOOK = { back: 11, fov: [38, 16], stand: [3, 2.5], hit: 1.9 };
// the tongue of stone: where its middle line lies (so far east of the ring), its width and thickness, from where to
// where it reaches (how far north of the dome's middle), and how far from its end one steps off
const TONGUE = { x: 3.2, wide: 2.6, thick: 0.6, from: 21, to: 29.5, off: 1.3 };

/* lay it. body: the island's rock, to which solids are added; at(x, y, z, turn): a place on the island; dome: where the
   dome's middle lies on the island and how high its terrace is ({ x, z, top }); far: the place the ring looks at,
   measured as the island's own places are ({ x, z }).
   Gives back: blocks (what stands in a flier's way on the terrace, each [x, z, width, depth]), plan (the tongue's
   outline, a floor of its own, [[x, z], …]), thick (the tongue's thickness), off(x, z) (is this place at the tongue's
   end, where one steps off), and sight ({ stand: [x, z], view: { x, z, y, back, turn, fov }, away, hit: { at, r } }:
   where the wanderer stands to look through the ring, how the lens stands then (turn: how far east of north it looks),
   how far away what it looks at lies, and what a click hits) */
export const laySight = ({ body, at, dome, far }) => {
  const R = RING, T = TONGUE, x = dome.x, z = dome.z - R.north, [fw, fh] = R.foot, turn = Math.atan2(far.x - x, z - far.z);   // turn: how far east of north it looks
  body.add(new THREE.BoxGeometry(fw, fh, fw), at(x, dome.top + fh / 2, z, -turn));
  // the ring stands on the foot, sunk into it a little; its opening looks along `toward`
  const mid = fh + R.r + R.stone * 0.2;
  body.add(new THREE.TorusGeometry(R.r, R.stone, R.sides[1], R.sides[0]).rotateZ(Math.PI / R.sides[0]), at(x, dome.top + mid, z, -turn), false);
  // the tongue: a long slab out over the air, its top level with the floor
  const tz = dome.z - (T.from + T.to) / 2, long = T.to - T.from;
  body.add(new THREE.BoxGeometry(T.wide, T.thick, long), at(dome.x + T.x, dome.top - T.thick / 2, tz));
  const x0 = dome.x + T.x - T.wide / 2, x1 = dome.x + T.x + T.wide / 2, z0 = dome.z - T.to, z1 = dome.z - T.from;
  return {
    blocks: [[x, z, fw * 1.2, fw * 1.2]],
    plan: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]],
    thick: T.thick,
    off: (px, pz) => px > x0 && px < x1 && pz < z0 + T.off,
    sight: {
      stand: [x + LOOK.stand[0], z + LOOK.stand[1]],
      view: { x, z, y: mid, back: LOOK.back, turn, fov: LOOK.fov },
      away: Math.hypot(far.x - x, far.z - z),
      hit: { at: new THREE.Vector3(x, dome.top + mid, z), r: LOOK.hit },
    },
  };
};
