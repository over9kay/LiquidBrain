/* ------------------------------------------------------------------
   LONG WALL — the last room of the Lamp Well's west wing, where the
   shadow's doorway is moved along a wall.

   A wide room with a long back wall. In the lantern's light three
   thin frames show on that wall, each as big as a doorway. One has
   a cut above its point matching the arch's keystone. Before the
   wall an arch stands on a rail in the floor, and in the middle of
   the room is a ring. Set the lantern down in the ring and the arch's
   shadow is a doorway on the wall, as in the wing's first room. Click
   the arch and the wanderer goes and pushes it one stop along its
   rail, away from where it stands; the doorway of shadow moves along
   the wall with it, twice as far.

   Two of the frames open onto black: whoever walks into the shadow
   there passes out, and wakes beside the lantern. In the third the
   stone gives as soon as the shadow lies in it: the frame is a real
   doorway then, for good, and a stair goes down behind it to the well
   again, one gallery lower (world/lampwell.js).

   The rules are in scene.js, "the Lamp Well"; the arch and its shadow
   are made by lampkit.js. This file draws the room, slides the arch,
   and opens the third frame.

   The pale patch on the floor is the way back to the figure in the
   wall. It follows the room of the figure.
------------------------------------------------------------------- */
import * as THREE from "three";
import { vault } from "./lampworks.js";
import { STONE, WAY, DOORWAY, ARCH, keyCut, makeLampKit } from "./lampkit.js";
import { FLAME_OUT, FLAME_HIGH } from "./lantern.js";

/* tweak freely */
const AWAY = { east: 0, north: 36 };   // where the room lies from the doorway that leads to it: its middle this far east, and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 22, deep: 13, tall: 8, apron: 30 };   // the room: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the way back
const RING_AT = { x: 0, far: 3.2 };                  // the ring in the floor: across from the middle, and how far north of the open side
const WAKE = { x: -1.1, z: 0.6 };                    // where the wanderer wakes beside the lantern in that ring: this far to its side and toward you
// the rail the arch stands on: how far north of the open side it runs, where its three stops are (across from the ring), at
// which of them the arch stands at first, how far the rail runs on past the outer stops, how far apart its two grooves are,
// the seconds the arch takes from one stop to the next, how far beside the arch the wanderer stands to push it (from its
// pier), how far toward you, and how near that spot it must have come
const RAIL = { far: 9.5, stops: [-3.2, 0, 3.2], first: 1, over: 1.2, gauge: 0.34, time: 1.7, beside: 0.75, front: 0.3, near: 0.8 };
const OPENS = 2;                 // which of the three frames opens onto the stair (counted from the west); the other two open onto black
const FRAME = { fits: 0.4, dark: 0.14, lit: 0.6, pen: 1.5, time: 1.4 };   // a frame on the wall: how near its middle the middle of the shadow's doorway must lie to be in it (units), how strongly its line shows without the lantern and with it, its pen, and the seconds the stone of the third takes to give
// the stair down behind the third frame: how long it is (toward you, from the wall), how many steps are drawn, how far the
// wanderer sinks on it, how dark its last step is, and how far it keeps from its sides
const STAIR = { long: 3.6, steps: 5, deep: 1.7, dark: 0.9, keep: 0.5 };
const STEP = 0.9;                // how far before a doorway of shadow the wanderer stands to go through it

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeLongWall = (kit) => {
  const { scene, flat, inkLine, lines, exitLight, editable, editing, reduceMotion, progress, sounds, door, lantern } = kit;
  const { quad, seamInk, courses, doorFill, doorSegs, ring: floorRing, standingArch, archPiers, archShadow, nearWall } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, f = 0.02;
  editable({ id: "long-wall", label: "Lamp Well, west wing: the long wall (it follows the quarry)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor

  /* ---------- the room: its floor, its walls, and the joints of the blocks ---------- */
  const near = south + (editing ? 0 : ROOM.apron), both = { side: THREE.DoubleSide }, floor = flat(STONE.floor, both), side = flat(STONE.side, both);
  g.add(quad([[cx - hw, 0, near], [cx + hw, 0, near], [cx + hw, 0, north], [cx - hw, 0, north]], floor));
  g.add(quad([[cx - hw, 0, north], [cx + hw, 0, north], [cx + hw, H, north], [cx - hw, H, north]], flat(STONE.back, both)));
  const seams = seamInk(), joints = [cx - hw, f, north + f, cx + hw, f, north + f, ...courses([cx - hw, north], [cx + hw, north], H, { out: [0, f] })], firm = [];
  for (const s of [-1, 1]) {
    g.add(quad([[cx + s * hw, 0, near], [cx + s * hw, 0, north], [cx + s * hw, H, north], [cx + s * hw, H, near]], side));
    joints.push(cx + s * hw, f, south, cx + s * hw, f, north, cx + s * hw, 0, north + f, cx + s * hw, H, north + f, ...courses([cx + s * hw, south], [cx + s * hw, north], H, { out: [-s * f, 0], seed: 2 }));
  }

  /* ---------- the ring, the rail, and the arch on it ---------- */
  const ringX = cx + RING_AT.x, ringZ = south - RING_AT.far, ring = floorRing([ringX, ringZ], 0);
  g.add(ring.group);
  const R = RAIL, railZ = south - R.far, stops = R.stops.map(x => ringX + x), rail = [];
  for (const s of [-1, 1]) rail.push(stops[0] - R.over, 0.03, railZ + s * R.gauge / 2, stops[stops.length - 1] + R.over, 0.03, railZ + s * R.gauge / 2);
  for (const x of stops) rail.push(x, 0.03, railZ - R.gauge * 1.4, x, 0.03, railZ + R.gauge * 1.4);   // a mark across the rail at every stop
  g.add(lines(rail, inkLine(STONE.drawn, 1.7, { over: 0, wob: 0.3, opacity: 0.55 })));
  const arch = standingArch(), piers = archPiers();
  arch.body.userData.push = true;   // click it to push it along its rail
  g.add(arch.group);
  const saved = progress.well ? progress.well.rail : undefined;
  let stop = Number.isInteger(saved) && saved >= 0 && saved < stops.length ? saved : R.first, ax = stops[stop];   // the stop it stands at (or is on its way to), and where it is just now
  const stand = () => { arch.group.position.set(ax, 0, railZ); piers.stand(ax, railZ); };
  stand();

  /* ---------- the three frames on the wall, the shadow's doorway, and the stair behind the third frame ---------- */
  // the doorway of shadow lies as far from the ring's line as the arch does, grown as the shadow is: there the frames are
  const grown = (ringZ - FLAME_OUT - north) / (ringZ - FLAME_OUT - railZ), frames = R.stops.map(x => ringX + x * grown);
  const frameInk = inkLine(STONE.drawn, FRAME.pen, { over: 0, wob: 0.4, opacity: FRAME.dark });
  frames.forEach((x) => { const o = lines(doorSegs(1), frameInk); o.position.set(x, 0, north + f * 3); g.add(o); });
  // The cut above the stair is the arch's own mark grown about the flame, as its shadow will be.
  const notch = lines(keyCut(0), frameInk);
  notch.position.set(frames[OPENS], FLAME_HIGH * (1 - grown), north + f * 3);
  notch.scale.set(grown, grown, 1);
  g.add(notch);
  const shadow = archShadow(g, { wall: north, from: cx - hw, to: cx + hw });
  const openX = frames[OPENS], way = new THREE.Group(), mouthMat = flat(STONE.dark, { transparent: true, opacity: 0, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), mouth = doorFill(mouthMat);
  way.position.set(openX, 0, north + f * 2);
  const outlineInk = inkLine(STONE.carve, 1.8, { over: 0, wob: 0.5, opacity: 0 }), outline = lines(doorSegs(1), outlineInk);
  outline.position.z = f;
  way.add(mouth, outline);
  g.add(way);
  // the stair: drawn flat on the floor, as the stair in the quarry is: each step a band, darker than the one before
  const T = STAIR, sw = DOORWAY.wide / 2, top = north + T.long, run = T.long / T.steps, bands = [];
  for (let i = 0; i < T.steps; i++) {
    const z0 = top - i * run, z1 = z0 - run, mat = flat(STONE.dark, { ...both, transparent: true, opacity: 0, depthWrite: false, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    g.add(quad([[openX - sw, 0.026, z0], [openX + sw, 0.026, z0], [openX + sw, 0.026, z1], [openX - sw, 0.026, z1]], mat, -0.78));
    bands.push({ mat, dark: T.dark * (i + 1) / T.steps });
    firm.push(openX - sw, 0.03, z0, openX + sw, 0.03, z0);
  }
  firm.push(openX - sw, 0.03, top, openX - sw, 0.03, north, openX + sw, 0.03, top, openX + sw, 0.03, north);
  const firmInk = inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0 });
  // what a click on the stair hits: its steps and the doorway lead down to the well's low gallery
  const steps = quad([[openX - sw, 0.02, top], [openX + sw, 0.02, top], [openX + sw, 0.02, north], [openX - sw, 0.02, north]], floor, -0.79);
  g.add(steps);
  steps.userData.to = mouth.userData.to = "low";
  let opened = !!(progress.well && progress.well.frame), gave = opened ? 1 : 0;   // the third frame is a doorway; how far its stone has given (0..1)
  const show = () => {
    const k = smooth(gave);
    mouthMat.opacity = k;
    outlineInk.opacity = 0.8 * k;
    firmInk.opacity = 0.6 * k;
    for (const b of bands) b.mat.opacity = b.dark * k;
    steps.userData.off = mouth.userData.off = gave < 1;
  };
  show();
  // the frame the shadow's doorway lies in just now (-1: none, or there is no such doorway)
  const inFrame = () => { const d = shadow.door(); return d ? frames.findIndex(x => Math.abs(x - d.x) <= FRAME.fits) : -1; };

  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  vault(kit, g, cx, north, south, hw, H, "west");
  g.add(nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors: [cx], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seams.ink), lines(firm, firmInk));

  return {
    group: g,
    meshes: [exit.mesh, ring.hit, arch.body, shadow.hole, steps, mouth],   // what can be clicked here: the way back, the ring, the arch on its rail, the doorway of shadow, and the stair down
    obstacles: piers.piers,
    dark: true,                      // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    // the ring that takes the lantern's staff: where it is, that the lantern hangs on its north side (toward the rail), and
    // where the wanderer wakes beside it
    rings: [{ at: new THREE.Vector3(ringX, 0, ringZ), north: true, wake: new THREE.Vector3(ringX + WAKE.x, 0, ringZ + WAKE.z) }],
    // the arch on its rail. plan(p): for a wanderer at p, where it stands to push the arch and which way it pushes it then
    // (dir: 1 east, -1 west): away from the side it is on, or back from the rail's end; near: how near that spot it must
    // have come; push(dir): one stop that way (not while it is still sliding)
    rail: {
      near: R.near,
      plan: (p) => {
        let dir = p.x <= ax ? 1 : -1;
        if (stop + dir < 0 || stop + dir >= stops.length) dir = -dir;
        return { dir, stand: new THREE.Vector3(stops[stop] - dir * (ARCH.wide / 2 + ARCH.pier + R.beside), 0, railZ + R.front) };
      },
      push: (dir) => {
        if (Math.abs(ax - stops[stop]) > 1e-3 || stop + dir < 0 || stop + dir >= stops.length) return;
        stop += dir;
        progress.well = { ...progress.well, rail: stop };
        sounds.grind();
      },
    },
    // the doorway of shadow while it lies in a frame that opens onto black: the middle of its foot, where the wanderer
    // stands before it, and half its width
    black: {
      isOpen: () => { const i = inFrame(); return i >= 0 && i !== OPENS; },
      at: () => new THREE.Vector3(shadow.door() ? shadow.door().x : cx, 0, north),
      step: () => new THREE.Vector3(shadow.door() ? shadow.door().x : cx, 0, north + STEP),
      half: () => DOORWAY.wide / 2,
    },
    // the stair down to the well's low gallery, behind the third frame: its head (where the wanderer steps onto it), its far
    // end in the doorway, half the width that can be walked, how far down the wanderer is at a spot on it, and whether the
    // frame is open
    stair: { head: new THREE.Vector3(openX, 0, top), end: new THREE.Vector3(openX, 0, north + 0.3), half: sw - T.keep, rise: (at) => -T.deep * THREE.MathUtils.clamp((top - at.z) / T.long, 0, 1), isOpen: () => gave >= 1 },
    // every frame, while you are in it. here: the lantern is in this room; set: it stands in the ring
    frame: (dt, t, here, set) => {
      if (!g.visible) return;
      exit.frame(t);
      const lit = here ? lantern.light().power : 0;
      seams.lit(lit);
      frameInk.opacity = FRAME.dark + (FRAME.lit - FRAME.dark) * lit;   // the frames show in the lantern's light
      ring.frame(t, here && !set);
      // the arch slides to the stop it was pushed to (at once, for those who asked for less motion)
      if (ax !== stops[stop]) { const d = stops[stop] - ax, go = reduceMotion ? Math.abs(d) : Math.abs(R.stops[1] - R.stops[0]) * dt / R.time; ax = Math.abs(d) <= go ? stops[stop] : ax + Math.sign(d) * go; stand(); }
      shadow.cast(here ? lantern.lamps[0].at : null, set, ax, railZ);
      const i = inFrame();
      // in a frame that opens onto black the shadow is a doorway to walk into; in the third the stone gives, for good
      shadow.hole.userData.off = i < 0 || i === OPENS;
      shadow.hole.userData.to = "black";
      if (!opened && i === OPENS) { opened = true; progress.well = { ...progress.well, frame: true }; sounds.grind(); }
      if (opened && gave < 1) { gave = reduceMotion ? 1 : Math.min(1, gave + dt / FRAME.time); show(); }
    },
  };
};
