/* ------------------------------------------------------------------
   CHAIN WALK — the way back underneath the island in the sky
   (island.js builds the island and calls this for it).

   From the southern rim of the last lee stone a long stair of stone
   slabs hangs on chains. It runs west under the lee stones, slab by
   slab a little lower, and on under the island itself, where it runs
   level among the roots to a round landing. There a stairwell hangs
   down out of the rock, with a dark doorway: the way up to a trapdoor
   in the floor of the court of winds, which opens from below and then
   stays open.

   Every slab is a floor like any other up there, so the walk is taken
   in both directions, and no gust reaches anyone who is on it. A chain
   runs along both its sides as a rail: nobody falls off it.

   Nothing here moves but the trapdoor's lid, and that only once: it
   lies shut, or it stands open.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely. All places are measured from the island's middle (x east, z south), all heights from the plain */
// a slab of the walk: its length (east to west), its width, its thickness, and how far the next one lies from it
const SLAB = { long: 3.6, wide: 3.6, thick: 0.5, pitch: 3.4 };
// the walk's line. off: where it leaves the last lee stone, measured from the stone's middle (the first slab reaches in
// under the stone's southern rim, wherever that runs; the second lies south of it: the corner), how far under the
// stone's top those two lie, and how wide each is from north to south; from:
// how far west of the stone's middle the long run begins, and how far under the stone's top; it runs straight west from
// the corner; under: the island's edge (x), where the run has come down to the height `deep` and runs level from there on
const LINE = { off: [[0, 6, 0.6, 7.2], [0, 11.2, 1.4, 3.6]], from: [-3.5, 2.2], under: 52, deep: 66 };
// the landing at the walk's end, under the court: how far south of the stairwell's middle its middle lies (the walk runs
// into its east side), how wide it is (to a corner), its corners
const LANDING = { south: 5, r: 4.6, corners: 8 };
// the chain along each side of the walk: how high over the slabs it runs, and the height and thickness of its posts
const RAIL = { high: 1.15, post: 0.16 };
// the two tall posts at the walk's head, which stand up over the last lee stone's rim so that the way down is seen from
// on top of the stone: how far south of the first slab's middle they stand, how high they rise over the stone's top, and
// their thickness
const HEAD = { south: 1.4, high: 2.3, thick: 0.3 };
// the stairwell: its width (to a corner), how high it reaches up into the rock; its doorway (width, height), and how far
// before the doorway the wanderer steps in, and comes out
const WELL = { r: 2.6, top: 100, door: [1.5, 3.1], step: 0.7, out: 3.4 };
// the trapdoor in the court's floor: where it is, how wide, how thick its lid is, how far the open lid leans back (degrees),
// how big the ring on it is, and how far south of it the wanderer comes out, and steps in
// (it lies five units north of the walk's line: the stairwell under it opens south onto the landing)
const TRAP = { x: -5.4, z: 8.2, wide: 2.6, thick: 0.14, leans: 104, ring: 0.42, out: 3.4 };
// the chains: every so many slabs one hangs on two; up to how far (east to west) a chain reaches to the point of a lee
// stone; and how high one goes up where it hangs from the rock overhead
const CHAIN = { every: 3, reach: 16, rock: 116 };
const DARK = "lav";   // the colour of a dark opening (as the soot in a bowl)
const CUT = 0.03;     // how far before the stone a drawn line lies, so that it is not lost in it

/* lay the walk. body: the island's rock, to which solids are added; at(x, y, z, turn): a place on the island; top: the
   height of the island's ground; stones: the lee stones [{ x, z, top, tip }] (tip: how low the stone's point hangs), the
   last one last.
   Gives back: floors (every slab and the landing, each { plan, top, low, rail: true }; and the stairwell, a wall), chains
   (drawn lines, always there), and where its ends are: door ({ step, out, face, half, top }: before the stairwell's doorway) and
   trap ({ at, out }: the trapdoor), each [x, z] */
export const layChainWalk = ({ body, at, top, stones }) => {
  const S = SLAB, L = LINE, floors = [], chains = [], last = stones[stones.length - 1];
  const well = { x: TRAP.x, z: TRAP.z }, landing = { x: well.x, z: well.z + LANDING.south };
  // the slabs, from the stone down: [x, z, top]
  const slabs = L.off.map(([dx, dz, down, wide]) => [last.x + dx, last.z + dz, last.top - down, wide]);
  const x0 = last.x + L.from[0], z0 = landing.z, y0 = last.top - L.from[1], steps = Math.round((x0 - L.under) / S.pitch);
  for (let i = 0; i <= steps; i++) { const k = i / steps; slabs.push([x0 - i * S.pitch, z0, y0 + (L.deep - y0) * k]); }
  const end = landing.x + LANDING.r * 0.7, level = Math.round((L.under - end) / S.pitch);
  for (let i = 1; i <= level; i++) slabs.push([L.under + (end - L.under) * (i / level), z0, L.deep]);
  slabs.forEach(([x, z, y, wide = S.wide], i) => {
    body.add(new THREE.BoxGeometry(S.long, S.thick, wide), at(x, y - S.thick / 2, z));
    floors.push({ plan: [[x - S.long / 2, z - wide / 2], [x + S.long / 2, z - wide / 2], [x + S.long / 2, z + wide / 2], [x - S.long / 2, z + wide / 2]], top: y, low: y - S.thick, rail: true });
    // the rail: on the long run a chain along both sides, from slab to slab, with a post on every slab that hangs on chains
    if (i > L.off.length) for (const s of [-1, 1]) chains.push(slabs[i - 1][0], slabs[i - 1][2] + RAIL.high, z + s * S.wide / 2, x, y + RAIL.high, z + s * S.wide / 2);
    if (i % CHAIN.every) return;
    if (i >= L.off.length) for (const s of [-1, 1]) body.add(new THREE.BoxGeometry(RAIL.post, RAIL.high, RAIL.post), at(x, y + RAIL.high / 2, z + s * (S.wide / 2 - RAIL.post / 2)));
    // its two chains: to the point of the lee stone it hangs under, or straight up into the rock
    const near = stones.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
    const to = Math.abs(near.x - x) <= CHAIN.reach ? [near.x, near.tip, near.z] : x < L.under + 6 ? null : [stones[0].x - 22, top - 6, stones[0].z];
    for (const s of [-1, 1]) chains.push(x, y, z + s * S.wide / 2, ...(to || [x, CHAIN.rock, z + s * S.wide / 2]));
  });
  // the head of the walk: a tall post on each side of the first slab, and a chain from each down to the second slab
  {
    const [x, z, y] = slabs[0], [, z2, y2, wide2] = slabs[1], pz = z + HEAD.south, tall = last.top - y + HEAD.high;
    for (const s of [-1, 1]) {
      const px = x + s * (S.long / 2 - HEAD.thick / 2);
      body.add(new THREE.BoxGeometry(HEAD.thick, tall, HEAD.thick), at(px, y + tall / 2, pz));
      chains.push(px, y + tall, pz, px, y2 + RAIL.high, z2 + s * wide2 / 2);   // (the west one ends where the walk turns west)
    }
  }
  // the landing, and the stairwell that comes down out of the rock onto it (one flat side to the south, for its doorway)
  const round = (cx, cz, r, n, turn) => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * Math.PI * 2; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r]; });
  body.add(new THREE.CylinderGeometry(LANDING.r, LANDING.r * 0.8, S.thick * 1.6, LANDING.corners, 1, false, Math.PI / LANDING.corners), at(landing.x, L.deep - S.thick * 0.8, landing.z));
  floors.push({ plan: round(landing.x, landing.z, LANDING.r, LANDING.corners, Math.PI / LANDING.corners), top: L.deep, low: L.deep - S.thick * 1.6, rail: true });
  body.add(new THREE.CylinderGeometry(WELL.r, WELL.r, WELL.top - L.deep, 8, 1, false, Math.PI / 8), at(well.x, (WELL.top + L.deep) / 2, well.z));
  floors.push({ plan: round(well.x, well.z, WELL.r, 8, Math.PI / 8), top: WELL.top, low: L.deep - 1 });
  for (const s of [-1, 1]) chains.push(landing.x + s * LANDING.r * 0.8, L.deep, landing.z + LANDING.r * 0.5, landing.x + s * LANDING.r * 0.8, CHAIN.rock, landing.z + LANDING.r * 0.5);
  const face = well.z + WELL.r * Math.cos(Math.PI / 8);   // where the stairwell's south side stands
  return {
    floors, chains,
    door: { at: [well.x, face], step: [well.x, face + WELL.step], out: [well.x, face + WELL.out], top: L.deep },
    trap: { at: [TRAP.x, TRAP.z], step: [TRAP.x, TRAP.z], out: [TRAP.x, TRAP.z + TRAP.out] },
  };
};

/* what is drawn apart from the rock: the stairwell's dark doorway and the trapdoor. kit: the shared helpers; high: the
   island's group for what hangs in the sky; mats: the island's three tones; fineInk: its fine pen; top: the height of
   the island's ground; walk: what layChainWalk gave back; open: is the trapdoor open already.
   Gives back: meshes ({ door, trap }: what a click on each hits) and open(yes), which sets the lid */
export const makeShaft = ({ kit, high, mats, fineInk, top, walk, open: isOpen }) => {
  const { hollow, lines, circleSegs } = kit;
  const dark = hollow(DARK, { side: THREE.DoubleSide, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  // the doorway: a dark opening in the stairwell's south side, with a line round it
  const [dw, dh] = WELL.door, [dx, dz] = walk.door.at, dy = walk.door.top;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), dark);
  door.position.set(dx, dy + dh / 2, dz + CUT);
  door.userData.shaft = "up";   // click it to go to it and up
  const z = dz + CUT * 2;
  high.add(door, lines([dx - dw / 2, dy, z, dx - dw / 2, dy + dh, z, dx - dw / 2, dy + dh, z, dx + dw / 2, dy + dh, z, dx + dw / 2, dy + dh, z, dx + dw / 2, dy, z], fineInk, { sub: 0.2 }));
  // the trapdoor: a dark hole in the court's floor, and its lid, hinged on its north side
  const T = TRAP, g = new THREE.Group();
  g.position.set(T.x, top, T.z);
  high.add(g);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(T.wide, T.wide), dark);
  hole.rotation.x = -Math.PI / 2;
  hole.position.y = CUT;
  hole.userData.shaft = "down";   // click it to go to it and down
  const h = T.wide / 2, rim = [-h, -h, h, -h, h, -h, h, h, h, h, -h, h, -h, h, -h, -h], rimSegs = [];
  for (let i = 0; i < rim.length; i += 4) rimSegs.push(rim[i], CUT * 2, rim[i + 1], rim[i + 2], CUT * 2, rim[i + 3]);
  const edge = lines(rimSegs, fineInk, { sub: 0.2 });
  const hinge = new THREE.Group();   // the lid turns about its north edge
  hinge.position.z = -h;
  const box = new THREE.BoxGeometry(T.wide, T.thick, T.wide).translate(0, T.thick / 2, h);
  const ringSegs = [], ring = circleSegs(T.ring, T.ring, 14);
  for (let i = 0; i < ring.length; i += 3) ringSegs.push(ring[i], T.thick + CUT, h + ring[i + 1]);
  hinge.add(new THREE.Mesh(box, mats[0]), lines([...new THREE.EdgesGeometry(box).attributes.position.array, ...ringSegs], fineInk, { sub: 0.2 }));
  g.add(hole, edge, hinge);
  const open = (yes) => { hinge.rotation.x = yes ? -THREE.MathUtils.degToRad(T.leans) : 0; hole.visible = edge.visible = yes; hole.userData.off = !yes; };
  open(isOpen);
  return { meshes: { door, trap: hole }, open };
};
