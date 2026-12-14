/* ------------------------------------------------------------------
   WIND RING — the great bronze ring under the broken dome of the
   island in the sky, and the pointer on the last standing rib
   (island.js builds the island and calls this; the dome is
   winddome.js).

   The ring is what is left of the observatory's instrument: a wide
   flat band of bronze on three spokes, on a short slanted axle that
   rests on a pier of stone behind it. It stands steeply tilted over
   the north-west of the floor: its low side almost touches the floor
   half way to the middle of the terrace, its high side comes up to the
   crown of the last standing rib. The wind that comes in through the
   broken west side turns it slowly, like a wheel. (It keeps to the
   north-west so that it does not stand between the lens and the
   north rim.)

   Whoever steps onto its low side is carried round with it: up one
   side to the rib's crown, and down the other (scene.js, "the Wind
   Ruins"). On that crown sits the pointer of a sundial, a fin of
   bronze. Riding past, the wanderer takes it.

   The pier is part of the island's rock; the ring, the axle and the
   pointer are drawn here. With less motion the ring stands still.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely. Places are measured from the dome's middle (x east, z south), heights from the terrace's floor.
   Directions round the dome are in degrees: 0 is east, 90 south, 180 west, 270 north */
// the ring: its radius (to the middle of the band), the band's width and thickness; tilt: how steeply it lies (degrees
// from flat); toward: the direction its high side lies in; out: how far from the dome's middle its own middle lies,
// that way; clear: how far its low side stays above the floor; turn: the seconds one whole turn takes
const RING = { r: 9.3, wide: 1.7, thick: 0.4, tilt: 65, toward: 225, out: 10.54, clear: 0.3, turn: 26 };
// what carries it: how many spokes, a spoke's width and thickness, the hub's radius and height, the axle's radius and
// how far it reaches back from the hub, and the width of the stone pier its end rests on
const FRAME = { spokes: 3, spoke: [0.5, 0.22], hub: [1, 0.9], axle: [0.3, 2.8], pier: 1.7 };
// where the wanderer steps to be taken along, and where it is set down again after the turn: how far from the ring's
// low point, away from the ring, and how far to the side (the side the ring comes down on)
const STEP = { on: 1.5, off: [1.9, 1.6] };
// under its low side the ring is in a flier's way: where the band lies lower than this it counts as something that
// stands there; every how many degrees along the band such a thing is put, and how wide each is
const LOW = { under: 2.6, every: 14, wide: 1.5 };
// the pointer on the rib's crown: where the crown is (how far from the dome's middle toward `toward`, and how high),
// how the rib's broken end is slanted there (degrees: the fin stands on it the way the rib would have gone on), the
// fin's length, its height and its thickness, and how big the round is that a click on it hits
const POINTER = { at: [16.1, 17.2], leans: 46.8, long: 1.7, tall: 1.3, thick: 0.14, hit: 1.6 };
const BRONZE = "light-dark(#d9a93f, #e0b455)";    // bronze, the colour of the watch and the key
const BRONZE_DK = "light-dark(#b98a2e, #a8843a)";   // …and its sides, which lie in their own shade
const CUT = 0.03;   // how far over the stone a drawn line lies, so that it is not lost in it
const ETCH = { count: 36, major: 3, deep: 0.42, short: 0.2 };   // twelve long hour marks between the finer cuts on each face of the band
const CLOTH = { from: 0.28, to: 0.92, end: 0.77, reach: 0.39 };   // the sail of a spoke, in shares of the radius inside the band

// how the ring lies, worked out once: its middle, the way to its low point (low), the way its near side runs (side), its
// axis (up), each as a direction in the dome's own space
const lie = (dome) => {
  const R = RING, a = THREE.MathUtils.degToRad(R.toward), t = THREE.MathUtils.degToRad(R.tilt), dx = Math.cos(a), dz = Math.sin(a);
  const rise = R.r * Math.sin(t) + R.clear;
  return {
    mid: new THREE.Vector3(dome.x + dx * R.out, dome.top + rise, dome.z + dz * R.out),
    low: new THREE.Vector3(-dx * Math.cos(t), -Math.sin(t), -dz * Math.cos(t)),
    side: new THREE.Vector3(dz, 0, -dx),
    up: new THREE.Vector3(-dx * Math.sin(t), Math.cos(t), -dz * Math.sin(t)),
    away: new THREE.Vector3(-dx, 0, -dz),   // level with the floor: from the high side toward the low side
  };
};

/* lay what never moves. body: the island's rock, to which solids are added; at(x, y, z, turn): a place on the island;
   dome: where the dome's middle lies on the island and how high its terrace is ({ x, z, top }).
   Gives back: blocks (what stands in a flier's way on the terrace: the pier and the band's low part, each
   [x, z, width, depth]), step and out ([x, z]:
   where the wanderer steps to be taken along, and where it is set down afterwards) */
export const layRing = ({ body, at, dome }) => {
  const L = lie(dome), R = RING, blocks = [];
  // the pier: a post of stone behind the ring, up to where the axle's end rests on it
  const end = L.mid.clone().addScaledVector(L.up, -FRAME.axle[1]), pw = FRAME.pier, ph = end.y - dome.top + 0.2;
  body.add(new THREE.BoxGeometry(pw, ph, pw), at(end.x, dome.top + ph / 2, end.z, Math.PI / 4));
  blocks.push([end.x, end.z, pw * 1.3, pw * 1.3]);
  // the band's low part
  const p = new THREE.Vector3();
  for (let deg = -180 + LOW.every / 2; deg < 180; deg += LOW.every) {
    const a = THREE.MathUtils.degToRad(deg);
    p.copy(L.mid).addScaledVector(L.low, R.r * Math.cos(a)).addScaledVector(L.side, R.r * Math.sin(a));
    if (p.y - dome.top < LOW.under) blocks.push([p.x, p.z, LOW.wide, LOW.wide]);
  }
  const low = L.mid.clone().addScaledVector(L.low, R.r);
  return {
    blocks,
    step: [low.x + L.away.x * STEP.on, low.z + L.away.z * STEP.on],
    out: [low.x + L.away.x * STEP.off[0] - L.side.x * STEP.off[1], low.z + L.away.z * STEP.off[0] - L.side.z * STEP.off[1]],
  };
};

/* what is drawn apart from the rock: the ring on its spokes and its axle, which turn, and the pointer on the rib's
   crown. kit: the shared helpers; high: the island's group for what hangs in the sky; fineInk: the island's fine pen;
   dome: as for layRing; taken: has the pointer been taken already.
   Gives back: mesh (the generous spot at the foot), surfaces (the wheel itself), pointer (what a click on the pointer hits), face (the way the
   ring's upper side looks, of length 1), angle() (how far the
   ring has turned, in radians, ever growing), rim(a, into) (the place on the band, on the island, that lay at the low
   point `a` radians of turning ago: where whoever stepped on then is now), take() (the pointer is gone from the rib)
   and frame(dt) for every frame */
export const makeRing = ({ kit, high, fineInk, dome, taken }) => {
  const { flat, lines, reduceMotion } = kit;
  const L = lie(dome), R = RING, F = FRAME;
  const bronze = flat(BRONZE), dark = flat(BRONZE_DK);
  const edges = (geo) => [...new THREE.EdgesGeometry(geo, 30).attributes.position.array];
  // how it lies: its own "up" is its axis, its own +x the way to its low point
  const g = new THREE.Group();
  g.position.copy(L.mid);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(L.low, L.up, L.side));
  high.add(g);
  // the axle, which does not turn with it: from a little before the hub back to the pier
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(F.axle[0], F.axle[0], F.axle[1] + 1.2, 8).translate(0, -(F.axle[1] - 1.2) / 2, 0), dark);
  g.add(axle, lines(edges(axle.geometry), fineInk, { sub: 0.2 }));
  // what turns: the band, the hub and the spokes
  const spin = new THREE.Group();
  g.add(spin);
  const half = R.wide / 2, th = R.thick / 2;
  const band = new THREE.LatheGeometry([[R.r - half, -th], [R.r + half, -th], [R.r + half, th], [R.r - half, th], [R.r - half, -th]].map(([x, y]) => new THREE.Vector2(x, y)), 56);
  // (the band's flat faces are bronze, its edges the darker tone: two shapes cut from the one)
  const flatFaces = new THREE.RingGeometry(R.r - half, R.r + half, 56).rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(flatFaces.clone().translate(0, th + 0.002, 0), bronze), under = new THREE.Mesh(flatFaces.clone().rotateX(Math.PI).translate(0, -th - 0.002, 0), bronze);
  const hub = new THREE.CylinderGeometry(F.hub[0], F.hub[0], F.hub[1], 12);
  spin.add(new THREE.Mesh(band, dark), top, under, new THREE.Mesh(hub, bronze));
  const drawn = [...edges(hub)];
  for (const r of [R.r - half, R.r + half]) for (const y of [-th, th]) for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2, b = ((i + 1) / 56) * Math.PI * 2;
    drawn.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r);
  }
  for (let i = 0; i < ETCH.count; i++) {
    const a = i / ETCH.count * Math.PI * 2, outside = R.r + half;
    const inside = outside - R.wide * (i % ETCH.major ? ETCH.short : ETCH.deep);
    for (const y of [-th - CUT, th + CUT]) drawn.push(outside * Math.cos(a), y, outside * Math.sin(a), inside * Math.cos(a), y, inside * Math.sin(a));
  }
  // The same fabric as the windmills. The spokes catch the wind well
  // inside the rim, leaving its full width clear for the ride.
  const cloth = flat("peach", { side: THREE.DoubleSide });
  for (let i = 0; i < F.spokes; i++) {
    const a = (i / F.spokes) * Math.PI * 2 + 0.4, long = R.r - half - F.hub[0];
    const spoke = new THREE.BoxGeometry(long, F.spoke[1], F.spoke[0]).translate(F.hub[0] + long / 2, 0, 0).rotateY(a);
    spin.add(new THREE.Mesh(spoke, bronze));
    drawn.push(...edges(spoke));
    const r = R.r - half, point = (u, w) => [u * r, 0, F.spoke[0] / 2 + w * r];
    const sail = new THREE.BufferGeometry();
    sail.setAttribute("position", new THREE.Float32BufferAttribute([...point(CLOTH.from, 0), ...point(CLOTH.to, 0), ...point(CLOTH.end, CLOTH.reach)], 3));
    sail.rotateY(a);
    spin.add(new THREE.Mesh(sail, cloth));
    drawn.push(...edges(sail));
  }
  // The wheel's metal and cloth all lead to the same ride. Leave the openings
  // between the spokes clear for a click on the stones beyond the wheel.
  const surfaces = [axle, ...spin.children];
  for (const piece of surfaces) piece.userData.windring = true;
  spin.add(lines(drawn, fineInk, { sub: 0.2 }));
  // what a click on the ring hits: its low side, a flat round as wide as the band there, not drawn
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(R.wide * 1.6, 12).rotateX(-Math.PI / 2));
  mesh.position.set(R.r, 0, 0);
  mesh.visible = false;
  mesh.userData.windring = true;   // click it to go and step onto it
  g.add(mesh);

  // the pointer: a three-cornered fin, standing on the rib's crown, its long side along the rib
  const P = POINTER, a = THREE.MathUtils.degToRad(R.toward);
  const fin = new THREE.Group();
  fin.position.set(dome.x + Math.cos(a) * P.at[0], dome.top + P.at[1], dome.z + Math.sin(a) * P.at[0]);
  fin.rotation.set(0, -a, THREE.MathUtils.degToRad(P.leans));
  const shape = new THREE.Shape([new THREE.Vector2(-P.long / 2, 0), new THREE.Vector2(P.long / 2, 0), new THREE.Vector2(P.long / 2, P.tall)]);
  const finGeo = new THREE.ExtrudeGeometry(shape, { depth: P.thick, bevelEnabled: false }).translate(0, CUT, -P.thick / 2);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(P.hit, 8, 6));
  hit.position.y = P.tall / 2;
  hit.visible = false;
  hit.userData.off = taken;
  hit.userData.windring = true;   // a click on the pointer is a click on the ring: that is the way to it
  fin.add(new THREE.Mesh(finGeo, bronze), lines(edges(finGeo), fineInk, { sub: 0.2 }), hit);
  fin.visible = !taken;
  high.add(fin);

  let turned = 0;
  return {
    mesh, surfaces, pointer: hit,
    face: L.up.clone(),
    angle: () => turned,
    rim: (ago, into) => into.copy(L.mid).addScaledVector(L.low, R.r * Math.cos(ago)).addScaledVector(L.side, R.r * Math.sin(ago)),
    take: () => { fin.visible = false; hit.userData.off = true; },
    frame: (dt) => {
      if (!reduceMotion) turned += (dt / R.turn) * Math.PI * 2;
      spin.rotation.y = -turned;
    },
  };
};
