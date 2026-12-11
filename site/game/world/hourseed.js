/* ------------------------------------------------------------------
   HOUR SEED — the bed by the pool of the Ring of Hours, and what
   grows from a seed that is set into it.

   Long ago an empty bed of wet earth lies at the pool's east rim.
   The wanderer sets a seed pod from the orchard's tall tree into it
   (scene.js, "the Ring of Hours"), and from then on a sapling stands
   there. What is done long ago is so ever after: now a dead trunk
   leans there, toward the tower's stump. Far ahead it has become a
   giant: its trunk leans over the pool, a bough of it reaches the
   window in the tower's wall, and its great curl holds the tower's
   broken top high over the stump. Thick roots lie at its foot.

   Without the seed none of that is there: the bed stays empty, and
   later nothing marks the spot. Built bare, with the tools of
   world/hourring.js. The bough and the roots are not walked on yet.
------------------------------------------------------------------- */
import * as THREE from "three";
import { EARTH, GREEN } from "./hourgarden.js";
import { TRUNK } from "./hourgrove.js";

/* tweak freely. Places are measured from the middle of the round (x east, z south) */
// the bed: where its middle lies, how wide (east to west) and how long it is, and how far east of it the wanderer
// stands to set the seed
const BED = { at: [24.5, 0], size: [5, 6], stand: 0.9 };
const SAPLING = { tall: 1.1, thick: 0.07, leaf: [0.22, 0.5] };   // the sapling: its stem, and its two leaves (width, length)
const DEAD = { tall: 8.5, thick: 0.5, lean: 0.32 };              // the dead trunk now: how tall, how thick at its foot, how far it leans toward the tower (radians)
// the giant far ahead. top: where its trunk ends, measured from its foot (how far toward the tower, how high);
// thick: the trunk's thickness at its foot and at its top; curl: the radius of the great curl the trunk goes over
// into, and how much of a round it makes (in half turns); bough: at which height it leaves the trunk, at which height
// it meets the tower, and how thick it is; window: the opening in the tower's wall it reaches (width, height);
// roots: the thick roots at its foot, east of it: [how far from the trunk, how thick, how long]
const GIANT = { top: [11.5, 30], thick: [1.6, 1], curl: 11, turn: 1.05, bough: [8, 7, 0.7], window: [2.2, 3], roots: [[2.3, 1.4, 4.6], [4.1, 1, 3.8], [5.4, 0.65, 3]] };
// the tower's broken top, held in the curl: how tall its piece of wall is, how tall its roof and how far that stands
// out, how far it is tipped (radians), and with how many sides it is drawn
const HELD = { wall: 4, roof: 8, eave: 1.2, tip: 0.22, sides: 16 };

export const laySeed = (looks) => {
  const { kit, plan: P } = looks.always, { flat, shaded, figure, hollow } = kit;
  const stone = [flat("lav-lt"), shaded("lav")], bark = figure(TRUNK), [bx, bz] = BED.at, [bw, bd] = BED.size;
  const square = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]];

  /* ---------- long ago: the bed, empty or with the sapling ---------- */
  const then = looks.then;
  then.floor(new THREE.PlaneGeometry(bw, bd), then.ground(EARTH), 1, bx, bz);
  then.draw([[[bx - bw / 2, 0.03, bz - bd / 2], [bx + bw / 2, 0.03, bz - bd / 2], [bx + bw / 2, 0.03, bz + bd / 2], [bx - bw / 2, 0.03, bz + bd / 2], [bx - bw / 2, 0.03, bz - bd / 2]]], then.fine);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.5, bd).translate(bx, 0.25, bz));
  bed.visible = false;
  then.hit(bed, "hourbed");
  const S = SAPLING, leaf = new THREE.ConeGeometry(S.leaf[0], S.leaf[1], 5).translate(0, S.leaf[1] / 2, 0);
  then.when((state) => state.seed).stand(bx, bz, 0, [
    [new THREE.CylinderGeometry(S.thick * 0.7, S.thick, S.tall, 5).translate(0, S.tall / 2, 0), stone[1]],
    [leaf.clone().rotateZ(0.9).translate(0, S.tall * 0.75, 0), shaded(GREEN)],
    [leaf.clone().rotateZ(-0.9).translate(0, S.tall, 0), shaded(GREEN)],
  ], square(0.3), S.tall + 0.3, { small: true, blocks: false });

  /* ---------- now: the dead trunk ---------- */
  const D = DEAD;
  looks.now.when((state) => state.seed).stand(bx, bz, 0, [[new THREE.CylinderGeometry(D.thick * 0.5, D.thick, D.tall, 7).translate(0, D.tall / 2, 0).rotateZ(D.lean), stone[1]]], square(D.thick), D.tall);

  /* ---------- far ahead: the giant, its bough, its roots, and the tower's top in its curl ---------- */
  const grown = looks.ahead.when((state) => state.seed), G = GIANT, [lean, high] = G.top, long = Math.hypot(lean, high), a = Math.atan2(lean, high);
  const trunk = new THREE.CylinderGeometry(G.thick[1], G.thick[0], long, 10).translate(0, long / 2, 0).rotateZ(a);
  // the curl goes on from the trunk's top the way the trunk points, and comes round over the tower
  const cx = -lean - Math.cos(a) * G.curl, cy = high - Math.sin(a) * G.curl;
  const curl = new THREE.TorusGeometry(G.curl, G.thick[1], 8, 30, Math.PI * G.turn).rotateZ(a).translate(cx, cy, 0);
  const [from, to, thick] = G.bough, x0 = -from * Math.tan(a), x1 = P.tower + 0.2 - bx, span = Math.hypot(x1 - x0, to - from);
  const bough = new THREE.CylinderGeometry(thick * 0.75, thick, span, 8).translate(0, span / 2, 0).rotateZ(Math.atan2(x0 - x1, to - from)).translate(x0, from, 0);
  const giant = grown.stand(bx, bz, 0, [[trunk, bark, false], [curl, bark, false], [bough, bark, false]], square(G.thick[0]), cy + G.curl);
  // the trunk's two sides and the curl's two bows, as the lens sees them
  const side = (k) => [k * G.thick[0], 0, 0, -lean + k * G.thick[1] * Math.cos(a), high + k * G.thick[1] * Math.sin(a), 0];
  const bow = (r) => Array.from({ length: 30 }, (_, i) => { const p = (j) => { const t = a + Math.PI * G.turn * j / 30; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r, 0]; }; return [...p(i), ...p(i + 1)]; }).flat();
  giant.add(kit.lines([...side(-1), ...side(1), ...bow(G.curl + G.thick[1]), ...bow(G.curl - G.thick[1])], grown.firm));
  for (const [out, r, len] of G.roots) {
    grown.stand(bx + out, bz, 0, [[new THREE.CylinderGeometry(r, r, len, 10, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), bark, false]], [[-r, -len / 2], [r, -len / 2], [r, len / 2], [-r, len / 2]], r);
  }
  // the window the bough reaches, in the east of the tower's wall
  const [ww, wh] = G.window, pane = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh).rotateY(Math.PI / 2), hollow("lav"));
  pane.position.set(P.tower + 0.02, to, 0);
  grown.group.add(pane);
  // the tower's broken top: a piece of its wall under its pointed roof, tipped, in the middle of the curl
  const H = HELD, turn = Math.PI / H.sides, lift = -(H.wall + H.roof) / 2;
  const top = [
    [new THREE.CylinderGeometry(P.tower, P.tower, H.wall, H.sides, 1).rotateY(turn).translate(0, lift + H.wall / 2, 0).rotateZ(H.tip), [stone[1], stone[0], stone[1]]],
    [new THREE.ConeGeometry(P.tower + H.eave, H.roof, H.sides, 1).rotateY(turn).translate(0, lift + H.wall + H.roof / 2, 0).rotateZ(H.tip), stone[1]],
  ].map(([geo, mat]) => [geo.translate(0, cy, 0), mat]);
  grown.stand(bx + cx, bz, 0, top, square(P.tower), H.wall + H.roof, { y: cy + lift, blocks: false });

  return { stand: then.world(bx + bw / 2 + BED.stand, 0, bz) };   // where the wanderer stands to set the seed in: east of the bed
};
