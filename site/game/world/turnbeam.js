/* ------------------------------------------------------------------
   TURNING BEAM — the first room of the Lamp Well's north wing, where
   the lantern is carried round by a beam, and its shadow with it.

   A pit from wall to wall, and in its middle a pier that nothing
   leads to. On the pier stands a short pillar, and on the pillar a
   mast with a long arm of iron. From the arm's end hangs a round
   plate, just over the floor, with a ring in it for the lantern's
   staff. Three capstans turn the arm: one on your side of the pit,
   one on the pier, one on the far side.

   Set the lantern down in the plate (click its ring). The pillar's
   shadow lies away from the lantern, like the hand of a dial: over
   the far half of the pit, where it is of no use yet. Push a capstan
   (click it) and the arm goes half round: the lantern travels over
   the pit to the other side, and the hand sweeps round to this one.
   Now it carries from here to the pier. On the pier the capstan sends
   the lantern back and the hand on to the far side; and over there
   the third capstan brings the lantern after you.

   While the arm turns the shadow is only a shadow: it carries when
   the lantern hangs still again.

   The rules are in scene.js, "the Lamp Well"; the shadow and the
   blocks of the pit are made by lampkit.js. This file draws the room,
   turns the arm, carries the lantern on it, and says where the pit
   can be crossed.

   Once the Great Lamp burns (world/lampwell.js) the pillar's shadow
   lies over both halves of the pit for good, in the lamp's warm
   light.

   The doorway in the back wall leads on into the wing's second room
   (world/twohands.js). The pale patch on the floor is the way back
   to the well's low gallery. It follows the well.
------------------------------------------------------------------- */
import * as THREE from "three";
import { vault } from "./lampworks.js";
import { STONE, WAY, DOORWAY, makeLampKit } from "./lampkit.js";
import { FLAME_OUT, FLAME_HIGH } from "./lantern.js";

/* tweak freely */
const AWAY = { east: 100, north: 6 };   // where the room lies from the doorway that leads to it: this far east (clear of the east wing, which lies that way too), and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 14, tall: 8, apron: 30 };   // the room: its width, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the way back
const FLOORS = { south: 5.2, north: 3.6 };   // how deep the floor on your side of the pit is, and the one beyond it
const PIT = { band: 3, deep: 7 };            // the pit: how wide it is between a floor and the pier, and how far down its walls are drawn
const PIER = { wide: 6, deep: 4.8 };         // the pier in the pit's middle: its width, and its depth from front to back
const PILLAR = { wide: 1.5, thick: 0.8, tall: 2 };   // the pillar on the pier, whose shadow is the bridge: its width, its thickness, its height (lower than the lantern's flame, or its shadow would have no end)
// the arm on the pillar: how far from the pillar's middle the plate hangs (a little past the pit's edge), how high the arm
// is, how far it sticks out the other way (there hangs its counterweight), how far the mast stands up over it, the plate's
// size, the seconds half a turn takes, and its pen
const BEAM = { long: 6, high: 4.3, back: 1.7, mast: 0.9, plate: 0.6, time: 5.5, pen: 1.9 };
// a capstan: the size of its drum, its height, how long its bars are, how near the spot beside it the wanderer must have
// come to push it, and how often it goes round while the arm goes half round
const CAPSTAN = { r: 0.42, tall: 0.95, bar: 0.85, near: 0.8, rounds: 1.5 };
// where the three stand: across from the room's middle, how far from the pillar's middle (more than 0: on your side), and
// where the wanderer stands to push each (from its middle: across, and toward you)
const CAPSTANS = [{ x: 2.7, far: 6.8, stand: [-1.05, 0.3] }, { x: -2.2, far: 1.4, stand: [1.05, 0.2] }, { x: -2.7, far: -6.8, stand: [1.05, -0.3] }];
// where the wanderer wakes when the dark has had it: beside the lantern in the plate, this far to its side and this far away
// from the pit. If the arm has carried the lantern across the pit, it wakes on its own side, at the same spot (or on the
// pier: this far beside the pillar), and never beyond a pit it has not crossed
const WAKE = { x: -1.2, out: 0.7, pier: 1.8 };
const LOOK = 0.75;               // how much the lens looks down here (0..1; lookDown in lens.js), so that the pit lies open in the picture
// the doorway in the back wall, into the wing's second room: how far across from the middle it stands, and how far before it the wanderer stands to go through
const DOOR = { x: 0, step: 0.9 };

export const makeTurnBeam = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, circleSegs, exitLight, editable, editing, reduceMotion, progress, sounds, door, lantern } = kit;
  const { quad, seamInk, courses, doorFill, doorSegs, ring: floorRing, shadows, gapBlocks, nearWall, lampShadows } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, hw = ROOM.wide / 2, pw = PIER.wide / 2, H = ROOM.tall, f = 0.02;
  // from your side: the pit's near edge, the pier's two edges, the pit's far edge, the back wall; and the pillar's middle
  const zs = south - FLOORS.south, ps = zs - PIT.band, pn = ps - PIER.deep, zn = pn - PIT.band, north = zn - FLOORS.north, pz = (ps + pn) / 2;
  editable({ id: "turning-beam", label: "Lamp Well, north wing: the turning beam (it follows the quarry)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, south - north], can: "" });   // lists it in the local map editor

  /* ---------- the room: two floors, the pit between them with its pier, the walls, and the joints of the blocks ---------- */
  const near = south + (editing ? 0 : ROOM.apron), both = { side: THREE.DoubleSide }, floor = flat(STONE.floor, both), side = flat(STONE.side, both), D = PIT.deep;
  g.add(quad([[cx - hw, 0, near], [cx + hw, 0, near], [cx + hw, 0, zs], [cx - hw, 0, zs]], floor));
  g.add(quad([[cx - hw, 0, zn], [cx + hw, 0, zn], [cx + hw, 0, north], [cx - hw, 0, north]], floor));
  g.add(quad([[cx - pw, 0, ps], [cx + pw, 0, ps], [cx + pw, 0, pn], [cx - pw, 0, pn]], floor));   // the pier's top
  g.add(quad([[cx - pw, -D, ps], [cx + pw, -D, ps], [cx + pw, 0, ps], [cx - pw, 0, ps]], flat(STONE.back, both)));   // …and its side toward you
  for (const s of [-1, 1]) g.add(quad([[cx + s * pw, -D, ps], [cx + s * pw, -D, pn], [cx + s * pw, 0, pn], [cx + s * pw, 0, ps]], side));
  g.add(quad([[cx - hw, 0, north], [cx + hw, 0, north], [cx + hw, H, north], [cx - hw, H, north]], flat(STONE.back, both)));
  g.add(quad([[cx - hw, -D, zn], [cx + hw, -D, zn], [cx + hw, 0, zn], [cx - hw, 0, zn]], flat(STONE.deep, both)));   // the pit's far wall, going down
  for (const s of [-1, 1]) g.add(quad([[cx + s * hw, -D, near], [cx + s * hw, -D, north], [cx + s * hw, H, north], [cx + s * hw, H, near]], side));
  const seams = seamInk(), joints = [cx - hw, f, north + f, cx + hw, f, north + f, ...courses([cx - hw, north], [cx + hw, north], H, { out: [0, f] })], firm = [];
  for (const s of [-1, 1]) {
    joints.push(cx + s * hw, f, south, cx + s * hw, f, zs, cx + s * hw, f, zn, cx + s * hw, f, north, cx + s * hw, 0, north + f, cx + s * hw, H, north + f);
    joints.push(...courses([cx + s * hw, south], [cx + s * hw, north], H, { out: [-s * f, 0], seed: 2 }));
    firm.push(cx + s * hw - s * f, 0, zs, cx + s * hw - s * f, -D, zs, cx + s * hw - s * f, 0, zn, cx + s * hw - s * f, -D, zn);
    firm.push(cx + s * pw, 0, ps + f, cx + s * pw, -D, ps + f);   // the pier's two corners toward you
  }
  joints.push(...courses([cx - hw, zn], [cx + hw, zn], D, { y0: -D, out: [0, f], seed: 3 }), ...courses([cx - pw, ps], [cx + pw, ps], D, { y0: -D, out: [0, f], seed: 2 }));
  firm.push(cx - hw, f, zs, cx + hw, f, zs, cx - hw, f, zn, cx + hw, f, zn);   // the pit's two edges
  firm.push(cx - pw, f, ps, cx + pw, f, ps, cx + pw, f, ps, cx + pw, f, pn, cx + pw, f, pn, cx - pw, f, pn, cx - pw, f, pn, cx - pw, f, ps);   // …and the pier's

  // the doorway in the back wall: on into the wing's second room (world/twohands.js)
  const doorX = cx + DOOR.x, way = new THREE.Group(), onward = doorFill(flat(STONE.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  way.position.set(doorX, 0, north + f * 2);
  onward.userData.to = "hands";   // click it to go on
  const outline = lines(doorSegs(1), inkLine(STONE.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 }));
  outline.position.z = f;
  way.add(onward, outline);
  g.add(way);

  /* ---------- the pillar, and on it the arm with the plate that takes the lantern ---------- */
  const block = [flat(STONE.block), flat(STONE.side), flat(STONE.block), flat(STONE.block), flat(STONE.block), flat(STONE.back)];   // lit all round by a lamp that is carried round it; its far side a step darker
  const P = PILLAR, pillar = new THREE.Mesh(new THREE.BoxGeometry(P.wide, P.tall, P.thick), block);
  pillar.position.set(cx, P.tall / 2, pz);
  g.add(pillar);
  firm.push(...boxEdges(cx - P.wide / 2, cx + P.wide / 2, 0, P.tall, pz - P.thick / 2, pz + P.thick / 2));
  const corners = [-1, 1].flatMap(sx => [-1, 1].map(sz => [cx + sx * P.wide / 2, pz + sz * P.thick / 2]));   // the pillar's corners on the floor
  // what turns: the mast, the arm, the stays that hold it, the two rods the plate hangs on, the counterweight, the plate
  // and its ring. Built with the plate toward you; turned about the pillar's middle
  const B = BEAM, turning = new THREE.Group(), iron = inkLine(STONE.carve, B.pen, { over: 0, wob: 0.3, opacity: 0.85 }), top = B.high + B.mast;
  turning.position.set(cx, 0, pz);
  const rods = [0, P.tall, 0, 0, top, 0, 0, B.high, -B.back, 0, B.high, B.long, 0, top, 0, 0, B.high, B.long * 0.62, 0, top, 0, 0, B.high, -B.back];
  rods.push(0, B.high, B.long, -B.plate * 0.85, 0.05, B.long, 0, B.high, B.long, B.plate * 0.85, 0.05, B.long);
  rods.push(...boxEdges(-0.22, 0.22, B.high - 0.95, B.high - 0.35, -B.back - 0.22, -B.back + 0.22), 0, B.high, -B.back, 0, B.high - 0.35, -B.back);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, b = ((i + 1) / 20) * Math.PI * 2; rods.push(Math.cos(a) * B.plate, 0.03, B.long + Math.sin(a) * B.plate, Math.cos(b) * B.plate, 0.03, B.long + Math.sin(b) * B.plate); }
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(B.plate, B.plate, 0.12, 20), flat(STONE.block));
  plate.position.set(0, -0.04, B.long);
  const ring = floorRing([0, B.long], 0);
  ring.group.position.y = 0.022;
  turning.add(plate, lines(rods, iron), ring.group);
  g.add(turning);

  /* ---------- the three capstans ---------- */
  const C = CAPSTAN, drumGeo = new THREE.CylinderGeometry(C.r, C.r * 1.15, C.tall, 10), spins = [];
  const capstans = CAPSTANS.map((c, i) => {
    const x = cx + c.x, z = pz + c.far, spin = new THREE.Group(), drum = new THREE.Mesh(drumGeo, flat(STONE.block)), y = C.tall * 0.78;
    drum.position.y = C.tall / 2;
    const bars = [-C.bar, y, 0, C.bar, y, 0, 0, y, -C.bar, 0, y, C.bar];
    for (const r of [C.r, C.r * 1.15]) { const round = circleSegs(r, r, 12); for (let j = 0; j < round.length; j += 3) bars.push(round[j], r === C.r ? C.tall : 0.03, round[j + 1]); }
    // what a click on it hits: something as big as its bars reach, not drawn
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(C.bar, C.bar, C.tall + 0.3, 10));
    hit.position.y = (C.tall + 0.3) / 2;
    hit.visible = false;
    hit.userData.capstan = i;
    spin.add(drum, lines(bars, inkLine(STONE.carve, 1.7, { over: 0, wob: 0.4, opacity: 0.75 })), hit);
    spin.position.set(x, 0, z);
    g.add(spin);
    spins.push(spin);
    return { hit, box: { minX: x - C.r, maxX: x + C.r, minZ: z - C.r, maxZ: z + C.r }, stand: new THREE.Vector3(x + c.stand[0], 0, z + c.stand[1]) };
  });

  /* ---------- how the arm stands, and the lantern on it ---------- */
  // halves: how many half turns it has been pushed (even: the plate hangs on your side, odd: on the far side); angle: where
  // it is on its way there
  let halves = progress.well && progress.well.beam === "n" ? 1 : 0, angle = halves * Math.PI;
  const tip = new THREE.Vector3(), wake = new THREE.Vector3();   // where the plate's ring is just now, and where the wanderer wakes (WAKE)
  let bank = 0;   // the floor the wanderer stood on last: 0 the one on your side, 1 the pier, 2 the one beyond
  const onPlate = () => { const s = lantern.planted(); return !!s && s.in === "beam"; };
  const stand = () => {
    turning.rotation.y = angle;
    for (const s of spins) s.rotation.y = -angle * C.rounds * 2;
    tip.set(cx + Math.sin(angle) * B.long, 0, pz + Math.cos(angle) * B.long);
    if (bank === 1) wake.set(cx + WAKE.pier, 0, pz);
    else wake.set(cx + WAKE.x, 0, pz + (bank ? -1 : 1) * (B.long + WAKE.out));
    if (onPlate()) lantern.carry(tip, angle + Math.PI / 2);   // the lantern goes with the plate, hanging toward the pillar
  };
  stand();

  /* ---------- the pillar's shadow, and where the pit can be crossed ---------- */
  // the pit is four pieces round the pier: the band on your side, the band beyond, and one at either side of the pier
  const band = (minZ, maxZ) => ({ box: { minX: cx - hw, maxX: cx + hw, minZ, maxZ }, across: "z" }), beside = (minX, maxX) => ({ box: { minX, maxX, minZ: pn, maxZ: ps }, across: "x" });
  const shadow = shadows(g, {
    floors: [{ minX: cx - hw, maxX: cx + hw, minZ: zs, maxZ: near }, { minX: cx - hw, maxX: cx + hw, minZ: north, maxZ: zn }, { minX: cx - pw, maxX: cx + pw, minZ: pn, maxZ: ps }],
    gaps: [band(ps, zs), band(zn, pn), beside(cx - hw, cx - pw), beside(cx + pw, cx + hw)],
  });
  // in the walker's way: the pit at either side of the pier, for good; and of each band what the shadow does not carry
  // over (a band is crossed only as wide as the pier is)
  const sides = [{ box: { minX: cx - hw - 1, maxX: cx - pw, minZ: zn, maxZ: zs } }, { box: { minX: cx + pw, maxX: cx + hw + 1, minZ: zn, maxZ: zs } }];
  const bands = [gapBlocks({ box: { minX: cx - pw, maxX: cx + pw, minZ: ps, maxZ: zs }, across: "z" }, 3), gapBlocks({ box: { minX: cx - pw, maxX: cx + pw, minZ: zn, maxZ: pn }, across: "z" }, 3)];
  // once the Great Lamp burns, the pillar's shadow lies over both bands for good, in its warm light: as if a lantern hung
  // in the plate on your side and another in the plate on the far side (each hangs toward the pillar)
  const pit = { floors: [{ minX: cx - hw, maxX: cx + hw, minZ: zs, maxZ: near }, { minX: cx - hw, maxX: cx + hw, minZ: north, maxZ: zn }, { minX: cx - pw, maxX: cx + pw, minZ: pn, maxZ: ps }], gaps: [band(ps, zs), band(zn, pn)] };
  const lampShades = [-1, 1].map(s => ({ shade: lampShadows(g, pit), at: new THREE.Vector3(cx, FLAME_HIGH, pz + s * (B.long - FLAME_OUT)) }));
  const within = (c) => { const w = c ? [Math.max(c[0], cx - pw), Math.min(c[1], cx + pw)] : null; return w && w[1] > w[0] ? w : null; };   // a band is crossed only as wide as the pier is
  const lay = () => bands.forEach((b, i) => b.lay([shadow.carries[i], ...lampShades.map(l => l.shade.carries[i])].map(within).filter(Boolean)));
  lay();

  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  vault(kit, g, cx, north, south, hw, H, "north");
  g.add(nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors: [cx], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seams.ink), lines(firm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.6 })));

  // the lantern's light lies only on the floor it is over: your side's, or the far side's (over the pit it stays where it was)
  const lights = [{ far: false, planes: [new THREE.Plane(new THREE.Vector3(0, 0, 1), -zs)] }, { far: true, planes: [new THREE.Plane(new THREE.Vector3(0, 0, -1), zn)] }];
  let lit = lights[0];

  return {
    group: g,
    meshes: [exit.mesh, ring.hit, onward, ...capstans.map(c => c.hit)],   // what can be clicked here: the way back, the ring in the plate, the doorway on, and the capstans
    obstacles: [...sides, ...bands.flatMap(b => b.blocks), { box: { minX: cx - P.wide / 2, maxX: cx + P.wide / 2, minZ: pz - P.thick / 2, maxZ: pz + P.thick / 2 } }, ...capstans.map(c => ({ box: c.box }))],   // the pit, the pillar and the capstans
    dark: true,                      // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    cut: [new THREE.Plane(new THREE.Vector3(0, 0, 1), -zs), new THREE.Plane(new THREE.Vector3(0, 0, -1), zn)],
    litAt: (p) => { lit = p.z >= zs ? lights[0] : p.z <= zn ? lights[1] : lit; return lit.planes; },
    // the ring that takes the lantern's staff: the one in the plate, wherever the arm has carried it (the arm turns the
    // lantern toward the pillar by itself), and where the wanderer wakes beside it
    rings: [{ at: tip, north: true, wake }],
    down: () => LOOK,
    // a capstan (by its number): where the wanderer stands to push it, and how near that spot it must have come
    capstans: capstans.map(c => ({ stand: c.stand, near: C.near })),
    // the push: the arm goes half round (not while it is still turning)
    push: () => { if (angle < halves * Math.PI) return; halves++; progress.well = { ...progress.well, beam: halves % 2 ? "n" : "s" }; sounds.grind(); },
    // the doorway on into the wing's second room: the middle of its foot, where the wanderer stands before it, and half its width
    on: { at: new THREE.Vector3(doorX, 0, north), step: new THREE.Vector3(doorX, 0, north + DOOR.step), half: DOORWAY.wide / 2 },
    // every frame, while you are in it. here: the lantern is in this room; set: it stands in the plate
    // walker: where the wanderer is
    frame: (dt, t, here, set, walker) => {
      if (!g.visible) return;
      bank = walker.z >= zs ? 0 : walker.z <= zn ? 2 : walker.z <= ps && walker.z >= pn ? 1 : bank;   // (on the shadow: where it came from)
      exit.frame(t);
      seams.lit(here ? lantern.light().power : 0);
      ring.frame(t, here && !set);
      // the arm comes round to where it was pushed (at once, for those who asked for less motion)
      const aim = halves * Math.PI;
      if (angle < aim) angle = reduceMotion ? aim : Math.min(aim, angle + dt / B.time * Math.PI);
      stand();
      shadow.cast(here ? lantern.lamps[0].at : null, set && angle >= aim, corners, P.tall);   // a shadow that sweeps carries nobody
      for (const l of lampShades) l.shade.cast(l.at, corners, P.tall);
      lay();
    },
  };
};
