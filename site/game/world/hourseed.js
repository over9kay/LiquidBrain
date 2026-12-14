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

   The giant is the way into the tower. One of its roots stands on
   its edge like a plank along the trunk's south side, its top worn
   into steps: it is climbed like a stair. From its level end one
   steps over a knot of wood onto the bough, and walks the bough's
   ridge over the pool and in at the tower's window, onto the middle
   floor (world/hourtower.js). Root and bough hold whoever walks on
   them: nobody falls off.

   Without the seed none of that is there: the bed stays empty, and
   later nothing marks the spot. Built bare, with the tools of
   world/hourring.js.
------------------------------------------------------------------- */
import * as THREE from "three";
import { EARTH, GREEN } from "./hourgarden.js";
import { POD } from "./hourorchard.js";
import { TRUNK, GAP, EYE } from "./hourgrove.js";
import { TILE, cornice, frond } from "./hourtrim.js";

/* tweak freely. Places are measured from the middle of the round (x east, z south) */
// the bed: where its middle lies, how wide (east to west) and how long it is, and how far east of it the wanderer
// stands to set the seed
const BED = { at: [24.5, 0], size: [5, 6], stand: 0.9 };
const TAG = { wide: 1.15, tall: 1.46, up: 1.58, pod: 0.19 };   // the clay plant label: width, height, centre above the earth and half the width of the painted pod
const SAPLING = { tall: 1.1, thick: 0.07, leaf: [0.22, 0.5] };   // the sapling: its stem, and its two leaves (width, length)
const DEAD = { tall: 8.5, thick: 0.5, lean: 0.32 };              // the dead trunk now: how tall, how thick at its foot, how far it leans toward the tower (radians)
// the giant far ahead. top: where its trunk ends, measured from its foot (how far toward the tower, how high);
// thick: the trunk's thickness at its foot and at its top; curl: the radius of the great curl the trunk goes over
// into, and how much of a round it makes (in half turns); roots: the thick roots that lie at its foot, east of it and
// north of the one that is climbed: [how far from the trunk, how thick, how long]
const GIANT = { top: [11.5, 30], thick: [1.6, 1], curl: 11, turn: 1.05, roots: [[2.3, 1.4, 4.6], [4.1, 1, 3.8]] };
// the root that is climbed: it stands on its edge like a plank along the trunk's south side. foot: where its steps
// begin on the ground (x); top: where they reach the height of the tower's middle floor; end: how far west it goes on
// from there, level; z: between which lines it stands (north, south); steps: how many steps its top is worn into
const ROOT = { foot: 28, top: 19.2, end: 17.4, z: [1.5, 3.5], steps: 12 };
// the bough that leads from the trunk over the pool to the window in the tower's east wall, level with the tower's
// middle floor. thick: its radius (it is walked along its ridge); into: how far into the tower's wall it reaches
const BOUGH = { thick: 1, into: 0.3 };
const KNOT = 1.2;   // the knot of wood between the root's level end and the bough, over which one steps from one to the other: how thick it is, top to bottom
const RAIL = 0.2;   // root and bough hold whoever walks on them: so wide is the edge that cannot be stepped over (nothing is drawn for it)
const SIGHT = 0.6;  // the bough's two outlines are drawn where the lens sees its upper and its lower edge: how far round from top and bottom that is (radians)
// the tower's broken top, held in the curl: how tall its piece of wall is, how tall its roof and how far that stands
// out, how far it is tipped (radians), and with how many sides it is drawn
const HELD = { wall: 4, roof: 8, eave: 1.2, tip: 0.22, sides: 16 };

// top: how high the tower's middle floor lies (world/hourtower.js): the bough leads to it
export const laySeed = (looks, top) => {
  const { kit, plan: P, rad } = looks.always, { flat, shaded, figure } = kit;
  const stone = [flat("lav-lt"), shaded("lav")], bark = figure(TRUNK), [bx, bz] = BED.at, [bw, bd] = BED.size;
  const square = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]];

  /* ---------- long ago: the bed, empty or with the sapling ---------- */
  const then = looks.then;
  then.floor(new THREE.PlaneGeometry(bw, bd), then.ground(EARTH), 1, bx, bz);
  then.draw([[[bx - bw / 2, 0.03, bz - bd / 2], [bx + bw / 2, 0.03, bz - bd / 2], [bx + bw / 2, 0.03, bz + bd / 2], [bx - bw / 2, 0.03, bz + bd / 2], [bx - bw / 2, 0.03, bz - bd / 2]]], then.fine);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.5, bd).translate(bx, 0.25, bz));
  bed.visible = false;
  then.hit(bed, "hourbed");
  // Only this bed carries a label. The same orange pod hangs in the orchard and on the
  // bedroll. A small hollow in the earth closes when the sapling breaks through.
  const M = TAG, face = new THREE.BoxGeometry(M.wide, M.tall, 0.12).translate(0, M.up, 0);
  const tag = then.stand(bx - bw * 0.25, bz - bd * 0.33, 0, [
    [new THREE.BoxGeometry(0.13, M.up, 0.12).translate(0, M.up / 2, -0.07), stone[1]],
    [face, flat("peach")],
  ], square(0.15), M.up + M.tall / 2, { small: true, blocks: false });
  const pod = new THREE.CircleGeometry(M.pod, 16).scale(1, 2, 1).translate(0, M.up - 0.07, 0.08);
  tag.add(new THREE.Mesh(pod, flat(POD)), kit.lines([...then.edges(pod), 0, M.up + M.pod * 2 - 0.07, 0.09, 0, M.up + 0.55, 0.09], then.fine));
  const label = new THREE.Mesh(face);
  label.visible = false;
  tag.add(label);
  then.hit(label, "hourbed");
  const empty = then.when((state) => !state.seed);
  empty.floor(new THREE.CircleGeometry(0.56, 20), empty.ground("rock-dark"), 2, bx, bz);
  const S = SAPLING, leaf = new THREE.ConeGeometry(S.leaf[0], S.leaf[1], 5).translate(0, S.leaf[1] / 2, 0);
  then.when((state) => state.seed).stand(bx, bz, 0, [
    [new THREE.CylinderGeometry(S.thick * 0.7, S.thick, S.tall, 5).translate(0, S.tall / 2, 0), stone[1]],
    [leaf.clone().rotateZ(0.9).translate(0, S.tall * 0.75, 0), shaded(GREEN)],
    [leaf.clone().rotateZ(-0.9).translate(0, S.tall, 0), shaded(GREEN)],
  ], square(0.3), S.tall + 0.3, { small: true, blocks: false });

  /* ---------- now: the dead trunk ---------- */
  const D = DEAD;
  looks.now.when((state) => state.seed).stand(bx, bz, 0, [[new THREE.CylinderGeometry(D.thick * 0.5, D.thick, D.tall, 7).translate(0, D.tall / 2, 0).rotateZ(D.lean), stone[1]]], square(D.thick), D.tall);

  /* ---------- far ahead: the giant, its roots, and the tower's top in its curl ---------- */
  const grown = looks.ahead.when((state) => state.seed), G = GIANT, [lean, high] = G.top, long = Math.hypot(lean, high), a = Math.atan2(lean, high);
  const trunk = new THREE.CylinderGeometry(G.thick[1], G.thick[0], long, 10).translate(0, long / 2, 0).rotateZ(a);
  // the curl goes on from the trunk's top the way the trunk points, and comes round over the tower
  const cx = -lean - Math.cos(a) * G.curl, cy = high - Math.sin(a) * G.curl;
  const curl = new THREE.TorusGeometry(G.curl, G.thick[1], 8, 30, Math.PI * G.turn).rotateZ(a).translate(cx, cy, 0);
  const giant = grown.stand(bx, bz, 0, [[trunk, bark, false], [curl, bark, false]], square(G.thick[0]), cy + G.curl);
  // The end turns back below the broken top, cradling it from underneath.
  const end = a + Math.PI * G.turn, cradle = new THREE.CatmullRomCurve3([
    new THREE.Vector3(Math.cos(end) * G.curl, Math.sin(end) * G.curl, 0),
    new THREE.Vector3(-7.6, -7.5, 0),
    new THREE.Vector3(-3.1, -7.2, 0),
    new THREE.Vector3(4.5, -4.8, 0),
  ]);
  const fork = new THREE.TubeGeometry(cradle, 18, G.thick[1] * 0.81, 8).translate(cx, cy, 0);
  giant.add(new THREE.Mesh(fork, bark));
  frond(grown, giant, -lean * 0.53, high * 0.53, G.thick[1], 1, 2.2);
  frond(grown, giant, -lean * 0.8, high * 0.8, G.thick[1], 1, 1.36);
  // the trunk's two sides and the curl's two bows, as the lens sees them
  const side = (k) => [k * G.thick[0], 0, 0, -lean + k * G.thick[1] * Math.cos(a), high + k * G.thick[1] * Math.sin(a), 0];
  const bow = (r) => Array.from({ length: 30 }, (_, i) => { const p = (j) => { const t = a + Math.PI * G.turn * j / 30; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r, 0]; }; return [...p(i), ...p(i + 1)]; }).flat();
  giant.add(kit.lines([...side(-1), ...side(1), ...bow(G.curl + G.thick[1]), ...bow(G.curl - G.thick[1])], grown.firm));
  const R = ROOT, [north, south] = R.z;
  for (const [out, r, len] of G.roots) {   // (they end at the north face of the root that is climbed)
    const z = north - RAIL - len / 2;
    grown.stand(bx + out, z, 0, [[new THREE.CylinderGeometry(r, r, len, 10, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), bark, false]], [[-r, -len / 2], [r, -len / 2], [r, len / 2], [-r, len / 2]], r);
  }

  /* ---------- far ahead: the way up. The root worn into steps, the knot, the bough to the tower's window ---------- */
  const B = BOUGH.thick, floor = { south, top };   // (root, knot and bough sink away before the lens together, and never under whoever is on them)
  // the root: a slab on its edge, cut to the outline of its steps
  const outline = [[R.foot, 0]];
  for (let i = 0; i < R.steps; i++) {
    const x = (k) => R.foot + (R.top - R.foot) * k / R.steps, y = top * (i + 1) / R.steps;
    outline.push([x(i), y], [x(i + 1), y]);
  }
  outline.push([R.end, top], [R.end, 0]);
  const plank = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth: south - north, bevelEnabled: false }).translate(0, 0, north);
  grown.stand(0, 0, 0, [[plank, [bark, bark]]], [[R.end, north], [R.foot, north], [R.foot, south], [R.end, south]], top, { blocks: false, floor });
  // the knot: from the root's level end north to the bough
  grown.stand(0, 0, 0, [[new THREE.BoxGeometry(R.top - R.end, KNOT, north - B * 0.6).translate((R.top + R.end) / 2, top - KNOT / 2, (north + B * 0.6) / 2), bark]],
    [[R.end, B * 0.6], [R.top, B * 0.6], [R.top, north], [R.end, north]], KNOT, { y: top - KNOT, blocks: false, floor });
  // the bough: from inside the trunk to inside the tower's wall, its ridge level with the tower's floor
  const east = bx - (top - B) * Math.tan(a), west = P.tower - BOUGH.into, span = east - west;
  const bough = grown.stand(0, 0, 0, [[new THREE.CylinderGeometry(B, B, span, 10).rotateZ(Math.PI / 2).translate((east + west) / 2, top - B, 0), bark, false]],
    [[west, -B], [east, -B], [east, B], [west, B]], B * 2, { y: top - B * 2, blocks: false, floor });
  const edge = (k) => [west, top - B + k * B * Math.cos(SIGHT), -k * B * Math.sin(SIGHT), east, top - B + k * B * Math.cos(SIGHT), -k * B * Math.sin(SIGHT)];
  bough.add(kit.lines([...edge(1), ...edge(-1)], grown.firm));
  // how high one stands on them: the root's steps as one slope, level from its top on, over the knot and along the bough into the window
  grown.height((x, z) => z >= north && z <= south && x >= R.end && x <= R.foot ? top * Math.min(1, (R.foot - x) / (R.foot - R.top))
    : x >= R.end && x <= R.top && z >= -B && z < north ? top
      : x >= P.tower - 1 && x < R.end && Math.abs(z) <= B ? top : 0);
  // their edges, which nobody steps over: south and north of the root, round the knot, north and south of the bough
  const t = RAIL;
  grown.shut(R.end - t, south, R.foot, south + t);
  grown.shut(R.top, north - t, R.foot, north);
  grown.shut(R.end - t, B, R.end, south + t);
  grown.shut(R.top, -B - t, R.top + t, north);
  grown.shut(P.tower, -B - t, R.top + t, -B);
  grown.shut(P.tower, B, R.end - t, B + t);
  // and what is left open of the pool's rim beside them (world/hourgrove.js leaves that stretch of the rim to this file)
  const reach = Math.sin(rad(GAP)) * P.pool + t, near = Math.cos(rad(GAP)) * (P.pool - EYE) - t, far = P.pool + t;
  grown.shut(near, -reach, far, -B - t);
  grown.shut(R.top + t, -B - t, far, north - t);
  grown.shut(near, B + t, R.end - t, reach);
  grown.shut(R.end - t, south + t, far, reach);

  /* ---------- far ahead: the tower's broken top, a piece of its wall under its pointed roof, tipped, in the middle of the curl ---------- */
  const H = HELD, turn = Math.PI / H.sides, lift = -(H.wall + H.roof) / 2;
  const held = [
    [new THREE.CylinderGeometry(P.tower, P.tower, H.wall, H.sides, 1).rotateY(turn).translate(0, lift + H.wall / 2, 0).rotateZ(H.tip), [stone[1], stone[0], stone[1]]],
    [new THREE.ConeGeometry(P.tower + H.eave, H.roof, H.sides, 1).rotateY(turn).translate(0, lift + H.wall + H.roof / 2, 0).rotateZ(H.tip), shaded(TILE)],
  ].map(([geo, mat]) => [geo.translate(0, cy, 0), mat]);
  const roof = grown.stand(bx + cx, bz, 0, held, square(P.tower), H.wall + H.roof, { y: cy + lift, blocks: false });
  const trim = new THREE.Group();
  trim.position.y = cy;
  trim.rotation.z = H.tip;
  roof.add(trim);
  cornice(grown, trim, P.tower, lift + H.wall, H);

  return {
    stand: then.world(bx + bw / 2 + BED.stand, 0, bz),          // where the wanderer stands to set the seed in: east of the bed
    foot: grown.world(R.foot + 1, 0, (north + south) / 2),      // a place at the foot of the root that is climbed (for the debug window)
  };
};
