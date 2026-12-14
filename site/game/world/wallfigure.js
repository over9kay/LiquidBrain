/* ------------------------------------------------------------------
   WALL FIGURE — the second room of the Lamp Well's west wing, where
   the wanderer's own shadow is the key.

   On the back wall the outline of a cloaked figure is cut, twice as
   tall as the wanderer and standing in the floor to its knees. One
   ring lies in the floor, off to the west, and a line is cut from it
   across the floor to the figure's foot. A pair of worn soles shows
   on one tick of the line in the lantern's light.
   The ring is deep: the staff goes down into it, and the lantern hangs no
   higher than the wanderer's knee. So whoever stands between the
   lantern and the wall throws a shadow up the wall, and the nearer
   the lantern, the taller the shadow.

   Stand on the line where the shadow fills the outline, and hold
   still for a moment: the outline lights, the stone inside it gives,
   and the figure is a doorway, for good. It leads on
   (world/longwall.js).

   The rules are in scene.js, "the Lamp Well". This file draws the
   room, reckons the shadow on the wall, and opens the figure.

   The pale patch on the floor is the way back to the cell.
   It follows the cell behind the arch's wall.
------------------------------------------------------------------- */
import * as THREE from "three";
import { vault } from "./lampworks.js";
import { STONE, WAY, makeLampKit } from "./lampkit.js";
import { FLAME_HIGH, FLAME_OUT } from "./lantern.js";

/* tweak freely */
const AWAY = { east: 0, north: 36 };   // where the room lies from the doorway that leads to it: its middle this far east, and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 12, deep: 14, tall: 8, apron: 30 };   // the room: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the way back
const RING_AT = { x: -3, far: 3, deep: 1.7 };        // the ring in the floor: across from the middle (to the west: so the lantern does not stand between you and the wanderer's way), how far north of the open side, and how far the staff goes down into it
const FIGURE_AT = 2;             // the figure on the back wall: how far across from the middle it stands
const WAKE = { x: -1.1, z: 0.6 };                    // where the wanderer wakes beside the lantern in that ring: this far to its side and toward you
// the wanderer as its shadow shows it, from the floor up: half its width at each height (the cloak, the shoulders, the hood)
const FIGURE = [[0.44, 0], [0.42, 0.45], [0.36, 0.95], [0.28, 1.3], [0.23, 1.46], [0.2, 1.53], [0.22, 1.62], [0.22, 1.78], [0.15, 1.9], [0, 1.96]];
const GROWN = 2.8;               // how many times its shadow must have grown to fill the outline on the wall (its top is then about twice as high as the wanderer)
// filling the outline: how much more or less the shadow may have grown, how far to the side of the outline's middle it may
// lie (units on the wall), the seconds it must hold still there, and the seconds the stone takes to give
const FIT = { grown: 0.4, side: 0.9, hold: 0.7, time: 1.4 };
const SHADE = { strength: 0.5, least: 0.8, most: 6 };   // the shadow on the wall: how dark it is, how far north of the flame the wanderer must stand to throw one (units), and how many times grown it is drawn at most
const OUTLINE = { pen: 1.9, cut: 0.5, lit: 1 };      // the outline: its pen, how strongly it shows as cut stone, and when it lights
const LINE = { ticks: 1, wide: 0.2, ink: 0.35 };     // the line in the floor from the ring to the wall: a tick across it every so many units (one of them is where the shadow fills the outline), how wide a tick is, how strongly it shows
const SOLES = { apart: 0.48, wide: 0.22, long: 0.62, pen: 1.65, ink: 0.82 };   // the two worn places in the floor: spacing, width, length and the pen that catches their edges
const STEP = 0.9;                // how far before the figure the wanderer stands to go through it

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeWallFigure = (kit) => {
  const { scene, flat, inkLine, lines, exitLight, editable, editing, reduceMotion, progress, sounds, door, lantern } = kit;
  const { quad, seamInk, courses, ring: floorRing, nearWall } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, f = 0.02;
  editable({ id: "wall-figure", label: "Lamp Well, west wing: the figure in the wall (it follows the quarry)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor

  /* ---------- the room: its floor, its walls, and the joints of the blocks ---------- */
  const near = south + (editing ? 0 : ROOM.apron), both = { side: THREE.DoubleSide }, side = flat(STONE.side, both);
  g.add(quad([[cx - hw, 0, near], [cx + hw, 0, near], [cx + hw, 0, north], [cx - hw, 0, north]], flat(STONE.floor, both)));
  g.add(quad([[cx - hw, 0, north], [cx + hw, 0, north], [cx + hw, H, north], [cx - hw, H, north]], flat(STONE.back, both)));
  const seams = seamInk(), joints = [cx - hw, f, north + f, cx + hw, f, north + f, ...courses([cx - hw, north], [cx + hw, north], H, { out: [0, f] })];
  for (const s of [-1, 1]) {
    g.add(quad([[cx + s * hw, 0, near], [cx + s * hw, 0, north], [cx + s * hw, H, north], [cx + s * hw, H, near]], side));
    joints.push(cx + s * hw, f, south, cx + s * hw, f, north, cx + s * hw, 0, north + f, cx + s * hw, H, north + f, ...courses([cx + s * hw, south], [cx + s * hw, north], H, { out: [-s * f, 0], seed: 2 }));
  }

  /* ---------- the ring, and the line from it to the wall ---------- */
  const ringX = cx + RING_AT.x, ringZ = south - RING_AT.far, ring = floorRing([ringX, ringZ], 0);
  g.add(ring.group);
  // the line runs from under the flame (which hangs on the staff's north side) to the figure's foot
  const fx = cx + FIGURE_AT, fromZ = ringZ - FLAME_OUT, long = Math.hypot(fx - ringX, north - fromZ), ux = (fx - ringX) / long, uz = (north - fromZ) / long;
  const line = [ringX + ux * 0.9, 0.03, fromZ + uz * 0.9, fx - ux * 0.1, 0.03, north - uz * 0.1];
  for (let d = (long / GROWN) % LINE.ticks + LINE.ticks; d < long - 0.5; d += LINE.ticks) line.push(ringX + ux * d + uz * LINE.wide, 0.03, fromZ + uz * d - ux * LINE.wide, ringX + ux * d - uz * LINE.wide, 0.03, fromZ + uz * d + ux * LINE.wide);
  g.add(lines(line, inkLine(STONE.carve, 1.5, { over: 0, wob: 0.4, opacity: LINE.ink })));
  // Where many pairs of feet have stood, turned toward the wall. Measure along the same ray as the ticks.
  const prints = [], S = SOLES;
  for (const sign of [-1, 1]) {
    const sole = (across, along) => {
      const u = long / GROWN + along * S.long, v = sign * (S.apart / 2 + across * S.wide);
      return [ringX + ux * u - uz * v, 0.036, fromZ + uz * u + ux * v];
    };
    const edge = [sole(-0.4, -0.5), sole(-0.48, 0.26), sole(-0.2, 0.48), sole(0.35, 0.48), sole(0.6, 0.24), sole(0.28, -0.5)];
    edge.forEach((p, i) => prints.push(...p, ...edge[(i + 1) % edge.length]));
  }
  const wear = lines(prints, inkLine(STONE.drawn, S.pen, { over: 0, wob: 0.2, opacity: S.ink }));
  g.add(wear);

  /* ---------- the figure: its outline on the wall, the shadow that fills it, and the doorway it becomes ---------- */
  // the wanderer's whole outline, as a flat shape with the middle of its foot at 0, 0
  const whole = [...FIGURE.map(([w, y]) => [w, y]), ...FIGURE.slice(0, -1).reverse().map(([w, y]) => [-w, y])];
  // on the wall the outline is that shape grown about the flame, as the shadow is; what of it would lie under the floor is
  // left out. low: the flame's height over the floor when the lantern stands in the deep ring
  const low = FLAME_HIGH - RING_AT.deep, onWall = ([x, y]) => [x * GROWN, low + (y - low) * GROWN];
  const cut = [];   // the grown outline from the floor up: [x, y] on the wall, from its foot on the east round to its foot on the west
  whole.map(onWall).forEach((p, i, all) => {
    const q = all[(i + 1) % all.length];
    if (p[1] >= 0) cut.push(p);
    if ((p[1] >= 0) !== (q[1] >= 0)) cut.push([p[0] + (q[0] - p[0]) * (0 - p[1]) / (q[1] - p[1]), 0]);
  });
  const foot = Math.max(...cut.filter(p => p[1] === 0).map(p => p[0]));   // half the outline's width at the floor
  const outlineSegs = [];
  for (let i = 0; i < cut.length; i++) { const a = cut[i], b = cut[(i + 1) % cut.length]; if (a[1] > 0 || b[1] > 0) outlineSegs.push(a[0], a[1], 0, b[0], b[1], 0); }
  const outlineInk = inkLine(STONE.drawn, OUTLINE.pen, { over: 0, wob: 0.4, opacity: OUTLINE.cut });
  const figure = new THREE.Group(), outline = lines(outlineSegs, outlineInk);
  figure.position.set(fx, 0, north + f * 2);
  outline.position.z = f * 2;
  const mouthMat = flat(STONE.dark, { transparent: true, opacity: 0, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mouth = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(cut.map(([x, y]) => new THREE.Vector2(x, y)))), mouthMat);
  mouth.userData.to = "frames";   // click it to go on (once it is open)
  figure.add(mouth, outline);
  g.add(figure);
  // the shadow: the wanderer's own shape, grown about the flame and laid on the wall; nothing of it under the floor, over the
  // wall's top or past its ends
  const keep = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Plane(new THREE.Vector3(0, -1, 0), H), new THREE.Plane(new THREE.Vector3(1, 0, 0), -(cx - hw)), new THREE.Plane(new THREE.Vector3(-1, 0, 0), cx + hw)];
  const shade = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(whole.map(([x, y]) => new THREE.Vector2(x, y)))), flat(STONE.dark, { transparent: true, opacity: SHADE.strength, depthWrite: false, side: THREE.DoubleSide, polygonOffsetFactor: -2, polygonOffsetUnits: -2, clippingPlanes: keep }));
  shade.visible = false;
  g.add(shade);
  let opened = !!(progress.well && progress.well.figure), gave = opened ? 1 : 0, held = 0;   // the figure is a doorway; how far its stone has given (0..1); the seconds the shadow has filled the outline
  const show = () => { mouthMat.opacity = smooth(gave); mouth.userData.off = gave < 1; outlineInk.opacity = opened ? OUTLINE.lit : OUTLINE.cut + (OUTLINE.lit - OUTLINE.cut) * Math.min(1, held / FIT.hold); };
  show();

  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  vault(kit, g, cx, north, south, hw, H, "west");
  g.add(nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors: [cx], tall: H, apron: near - south }));   // where the wall on your side stands
  g.add(lines(joints, seams.ink));

  return {
    group: g,
    meshes: [exit.mesh, ring.hit, mouth],   // what can be clicked here: the way back, the ring, and the figure (once it is a doorway)
    obstacles: [],
    dark: true,                      // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    // the ring that takes the lantern's staff: where it is, that the lantern hangs on its north side (toward the wall), how
    // far the staff goes down into it, and where the wanderer wakes beside it
    rings: [{ at: new THREE.Vector3(ringX, 0, ringZ), north: true, deep: RING_AT.deep, wake: new THREE.Vector3(ringX + WAKE.x, 0, ringZ + WAKE.z) }],
    // the figure as a doorway: the middle of its foot, where the wanderer stands before it, half its width at the floor,
    // and whether it is open
    on: { at: new THREE.Vector3(fx, 0, north), step: new THREE.Vector3(fx, 0, north + STEP), half: foot - 0.2, isOpen: () => gave >= 1 },
    // every frame, while you are in it. here: the lantern is in this room; set: it stands in the ring; walker: where the wanderer is
    frame: (dt, t, here, set, walker) => {
      if (!g.visible) return;
      exit.frame(t);
      seams.lit(here ? lantern.light().power : 0);
      ring.frame(t, here && !set);
      wear.visible = set && !opened;
      // the wanderer's shadow on the wall, while the lantern stands in the ring and the wanderer north of its flame
      const F = lantern.lamps[0].at, ahead = set && walker ? F.z - walker.z : 0;
      let fits = false;
      shade.visible = ahead > SHADE.least;
      if (shade.visible) {
        const m = Math.min(SHADE.most, (F.z - north) / ahead), x = F.x + (walker.x - F.x) * m;
        shade.position.set(x, F.y * (1 - m), north + 0.03);
        shade.scale.set(m, m, 1);
        fits = Math.abs(m - GROWN) <= FIT.grown && Math.abs(x - fx) <= FIT.side;
      }
      // it fills the outline: held still there for a moment, the figure opens, for good
      if (!opened) {
        held = fits ? held + dt : 0;
        if (held >= FIT.hold) { opened = true; progress.well = { ...progress.well, figure: true }; sounds.grind(); }
        show();
      } else if (gave < 1) { gave = reduceMotion ? 1 : Math.min(1, gave + dt / FIT.time); show(); }
    },
  };
};
