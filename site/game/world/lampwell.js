/* ------------------------------------------------------------------
   LAMP WELL — the heart of the temple under the quarry: a great round
   shaft, and the top gallery from which it is first seen.

   Through the door the lantern draws (world/lampdoor.js) the wanderer
   comes out onto a gallery with a low rail. Beyond the rail the floor
   ends: a round shaft goes down into the rock, wider than the room
   behind the door in the mountain is long. In its middle the Great
   Lamp hangs on its chain, dark, long dead; a little light falls down
   the shaft from far above. Along the shaft's back wall run three
   galleries, one under the other, each with its doorways, and at the
   very bottom something glints.

   Here the lens rises and looks down into the depth (lookDown in
   lens.js): `down` says how much, by where the wanderer stands.

   Three galleries can be walked: the top one, and the two under it;
   and the floor of the shaft.

   At the east end of the top gallery a doorway leads on into the east
   wing (world/firstgap.js): click it, or walk into it. The pale patch
   on the floor is the way back to the foot of the stair. Near the
   rail a square lid is let into the floor, with a ladder cut on it.
   It does not open from above.

   The east wing ends on the lower gallery (`mid`, below), which lies
   under the top one, one gallery's height down. The lens is under
   the top gallery there, so the top gallery is not drawn: only the
   frame of its hatch, and the ladder that hangs drawn up in it. A
   slab in the floor lets the ladder down, for good. From then on the
   two galleries are one climb apart: click the ladder (or the hatch,
   from above), or walk into it. At the west end of the lower gallery
   a doorway leads into the west wing (world/wallarch.js).

   The west wing ends on the low gallery (`low`, below), one gallery
   further down again. In its rail is a gap, and in the gap hangs a
   basket on a chain: the lift. A block of stone on a second chain is
   its counterweight; that block is what hangs beside the barred gap
   in the top gallery's rail from the start. Step into the basket and
   it rises to the top gallery, and from then on it goes between the
   two (click it, or walk into it; if it is at the other end it comes
   first). At the east end of the low gallery a doorway leads into the
   north wing (world/turnbeam.js).

   The north wing ends on the well's floor (`floor`, below): the
   shaft's round paving, with the Great Lamp far overhead. A stair
   runs up from it in the shaft's wall, along the east side, to the
   east end of the low gallery's rail. A bar lies across its head up
   there until it has been climbed once; from then on it is walked
   both ways (click it, or walk onto it). While the wanderer is on it
   the lens comes round behind the wall, so down there the wall and
   the stair are drawn from within only, and the lens looks through.

   At the foot of the floor's back wall a short stair goes down to the
   hearth (world/hearth.js): what glints at the bottom is its flame,
   seen through the stair's mouth. In the middle of the floor stands a
   wide stone bowl, cold. The lantern that has caught the hearth's
   flame lights it: a spark goes over, the bowl burns, and the warm
   air over it fills the wanderer's cloak and carries it up the shaft
   (scene.js, "the rise"). Under the Great Lamp it holds the lantern
   up high, as it did at the blue torch, and the Great Lamp burns
   again, for good. From then on the bowl is a way up to the top
   gallery for whoever steps to it.

   The Great Lamp's light falls across the top gallery onto the wall
   on your side, and throws one new doorway there, west of the way
   back: a warm patch on the floor. Through it a long stair leads up
   to the slab west of the blue torch (world/longstair.js).

   All three galleries are drawn by this one part. On the lower ones
   the whole well is simply lifted by one or two galleries' height, so
   that the wanderer's floor is the ground there as everywhere
   (`frame`).

   The suspended lamp has a bronze cage. Above the rows of galleries
   are the old winding wheels. The whole shaft follows the quarry.
------------------------------------------------------------------- */
import * as THREE from "three";
import { lanternFrame, shaftWorks } from "./lampworks.js";
import { STONE, DOORWAY, WAY, WARM, makeLampKit } from "./lampkit.js";

/* tweak freely */
const BEHIND = 34;              // how far north of the door in the chamber's back wall the gallery begins (the rock between is not drawn)
const SHAFT = { r: 17, top: 19, deep: 15.5, sides: 30 };   // the shaft: its radius, how far its wall is drawn upward and how deep it goes (from the top gallery's floor), and how many flat pieces its round wall is made of
// the top gallery, where the wanderer walks: how far south of the shaft's middle its rail runs, how deep it is from the rail
// to the way back, how far its east end reaches past the shaft (there the wall with the doorway stands), how far the floor
// runs on toward you past the last step you can take, and how far across from the middle the doorway of the east wing is
const GALLERY = { rail: 10, deep: 6, east: 20.5, apron: 34, door: 17.2 };
const KEEP = { side: 0.8, rail: 0.75, front: 0.6 };   // how far the walker keeps from the end walls, from the rail, and from the way back
const RAIL = { tall: 1, post: 0.2, every: 2.3, top: 0.14 };   // the rail: its height, the width of a post, how far apart the posts stand, how thick the bar on top is
// the galleries along the back wall: how far each lies under the one above, how many there are (the top one is the wanderer's
// own, going on round the shaft), how wide they are, how thick their edge is, and how far round the shaft the lower ones reach (radians, either way from the north)
const LEDGES = { drop: 5, count: 3, wide: 2.6, thick: 0.6, reach: 1.75 };
// their doorways, for each gallery from the top: where round the wall they stand (radians from the north; to the right is east)
const DOORS = [[-0.98, -0.36, 0.36, 0.98], [-0.66, 0.66], [-0.3, 0.3]];
const DOOR_SMALL = { wide: 2, tall: 2.9, peak: 0.85 };   // …and their size: a little smaller than the doorways one walks through here
const BEDS = 3.4;               // the joints between the beds of stone in the shaft's wall: one every so many units
// the Great Lamp: how high its body hangs (its foot, from the top gallery's floor) and how tall that is, its width at the top
// and at the foot, the height of its cap and of the point under it, how many sides it has, and the links of its chain: how far apart, how big
const LAMP = { y: -1.4, tall: 6.2, wide: [2.3, 1.7], cap: 1.4, point: 1.3, sides: 6, link: [0.85, 0.17, 0.3] };
const LAMP_INK = 0.5;           // how strongly the lamp's frame shows
const SKY_LIGHT = { color: "light-dark(#dfe7ee, #5a6aa0)", wide: [2.4, 4.6], strength: 0.045 };   // the light that falls down the shaft from far above: its colour by day and by night, half its width at the top and at the bottom, how strong it is
const GLINT = { color: "light-dark(#f2c14e, #ffc24d)", size: 0.2, up: 0.9, pace: 2.2, width: 1.6 };   // what glints at the very bottom, by the back wall: its colour, its size, how far above the shaft's floor, how fast it twinkles, its pen
const LOOK = [11, 15.5];        // the lens looks down into the shaft while the wanderer is nearer the gallery's middle than the first; by the second (at the east wing's door) it looks as it does everywhere
const STEP = 0.9;               // how far before the east wing's doorway the wanderer stands to go through it
// the lower gallery, under the top one: how far its west end reaches past the shaft (there the wall with the west wing's
// doorway stands), how far across from the middle that doorway is, how far across the way back lies (the stair from the east
// wing), and how much the lens looks down there (0..1)
const MID = { west: 20.5, door: -17.2, entry: 0, look: 0.2 };
// the hatch in the top gallery's floor and the ladder under it: how far across from the middle, how far from the rail (its
// middle), its size, how thick the floor around it is drawn from below and how wide that frame is, and how far the wanderer
// sinks in it before the picture is dark
const HATCH = { x: 8, far: 2.6, size: 1.3, thick: 0.5, frame: 0.7, sink: 1.8 };
// the ladder: its width, how far its foot stands toward you from under the hatch, how far apart its rungs are, how far its
// ends stand up out of the hatch, how much of it shows under the hatch while it is drawn up, the seconds it takes to come
// down, how far before its foot (and beyond the hatch, above) the wanderer steps onto it, its pen, and how fast the wanderer
// climbs (1: as fast as it walks)
const LADDER = { wide: 0.8, lean: 1.5, rung: 0.5, over: 0.9, peek: 1.1, time: 2.4, step: 0.5, off: 1.25, pen: 2, pace: 0.3 };
const LADDER_SLAB = { x: -2.4, far: 3.3 };   // the slab that lets the ladder down: how far across from the ladder, and how far from the rail
// the low gallery, two galleries' height under the top one: how far its east end reaches past the shaft (there the wall with
// the north wing's doorway stands), how far across from the middle that doorway is, how far across the way back lies (the
// stair from the west wing), and how much the lens looks down there (0..1)
const LOW = { east: 20.5, door: 17.2, entry: 3, look: 0.2 };
// the lift: between which posts of the rail its gap is (counted from the west end), the basket's size across and from front to
// back, how far its middle hangs out past the gallery's edge, the height of its frame, how thick its floor is, how far before
// the gap the wanderer stands to step in, its pen, and its counterweight: how far east of the basket it hangs, its size
// (across, tall), and how high over a gallery's floor it hangs when the basket is at the other end
const LIFT = { bay: 2, wide: 1.5, deep: 1.5, out: 0.95, tall: 2.2, floor: 0.14, step: 0.95, pen: 1.8, weight: { x: 1.45, size: [0.7, 1.2], up: 1.3 } };

// the floor of the well, as a place of its own: how far from the shaft's middle it can be walked, how far across from the
// middle the way back lies (the stair from the north wing), how much the lens looks down there (0..1), how far its floor
// runs on toward you, and how far apart the rings and the spokes of its paving are (units; and how many spokes)
const FLOOR = { reach: 15.6, entry: -4, look: 0, apron: 34, rings: 5, spokes: 12 };
// the stair in the shaft's wall, from the floor up to the east end of the low gallery's rail: where round the wall it begins
// (radians from the north; it ends where the rail does), its width, how many steps it has, how far before its first step
// the wanderer steps onto it (radians), where on the way up the picture changes from the one place to the other (0..1),
// over how many units of the way it goes dark for that, and how far before the gap in the rail the wanderer stands above
const WALL_STAIR = { from: 1.3, wide: 1.9, steps: 14, lead: 0.07, change: 0.93, dim: 0.8, step: 0.95 };
// the stair down to the hearth, at the foot of the floor's back wall: how long it is (toward you, from the wall), how many
// steps are drawn, how far the wanderer sinks on it, how dark its last step is, and how far it keeps from its sides
const HEARTH_STAIR = { long: 3.4, steps: 5, deep: 1.7, dark: 0.9, keep: 0.5 };
// the bowl in the middle of the floor (the cold bowl out on the plain is its like, world/island.js): its square foot
// (width, height), half the width of its neck, its radius, the height of its lip, how many flat pieces its round is made
// of, how far outside its lip the wanderer stands before it, and how far to the side of its middle (less than 0: west,
// so that the lantern on its right hand comes over the lip)
const BOWL = { foot: [1.9, 1.1], neck: 1, wide: 3.2, lip: 1.9, sides: 24, step: 0.5, aside: -0.5 };
// its fire: the heights of its flames and where across the bowl each stands, the seconds it takes to grow once the spark
// has fallen in, the size of the light it lays on the floor and how strong that is
const BOWL_FIRE = { flames: [[2.5, 0], [1.7, -1.15], [1.5, 1.2]], grows: 1.6, glow: 8, strength: 0.13 };
// the warm air over the burning bowl, drawn as short strokes that rise: how many, how long each is, how far from the
// bowl's middle they rise, how high they rise before they are gone, how fast (units a second), and how strongly they show.
// For those who asked for less motion they hang still
const AIR = { count: 7, long: 0.7, reach: 2.2, high: 7, pace: 1.5, ink: 0.5 };
// the Great Lamp alight: the seconds its light takes to grow, how strongly its frame shows then, its rays (how many, from
// how far to how far from its middle), and the warm light it sends down the shaft (half its width at the lamp and at the
// floor, how strong it is)
// the doorway the Great Lamp's light throws on the top gallery's near wall: how far east of the shaft's middle it lies
// (less than 0: west), and how strong its warm light lies on the floor
const OUT = { x: -8, strength: 0.34 };
const LAMP_LIT = { grows: 2.4, ink: 0.95, rays: [12, 3.6, 4.7], shine: [2.6, 8.5, 0.085] };

export const makeLampWell = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, circleSegs, exitLight, editable, editing, reduceMotion, progress, sounds, door, lantern, pen } = kit;
  const { quad, seamInk, courses, doorFill, doorSegs, pressSlab, nearWall, lampLit, flame: makeFlame, spark: makeSpark } = makeLampKit(kit);
  const g = new THREE.Group(), top = new THREE.Group(), mid = new THREE.Group(), low = new THREE.Group();   // the whole well; what is drawn only from the top gallery; what only from the lower one; what only from the low one
  g.add(top, mid, low);
  scene.add(g);
  // the gallery's open side lies toward you; the shaft's middle is north of its rail
  const cx = door.at.x, south = door.at.z - BEHIND, edge = south - GALLERY.deep, cz = edge - GALLERY.rail, R = SHAFT.r;
  const half = Math.sqrt(R * R - GALLERY.rail * GALLERY.rail), east = cx + GALLERY.east, H = SHAFT.top, f = 0.02;
  editable({ id: "lamp-well", label: "The Lamp Well: its shaft and top gallery (it follows the quarry)", x: cx, z: cz + (GALLERY.rail + GALLERY.deep) / 2 - R / 2, rot: 0, size: [R * 2, H, R + GALLERY.rail + GALLERY.deep], can: "" });   // lists it in the local map editor
  const both = { side: THREE.DoubleSide }, seams = seamInk(), joints = [], firm = [], topJoints = [], topFirm = [];   // the lines of the shaft, and those of the top gallery alone
  // a place on the shaft's wall (or nearer its middle: r), a radians round from the north
  const round = (a, y, r = R) => [cx + Math.sin(a) * r, y, cz - Math.cos(a) * r];

  /* ---------- the top gallery: its floor, its end walls, the wall the east wing's doorway is in, and the rail ---------- */
  const near = south + (editing ? 0 : GALLERY.apron);
  top.add(quad([[cx - half, 0, near], [east, 0, near], [east, 0, edge], [cx - half, 0, edge]], flat(STONE.floor, both)));
  top.add(quad([[cx - half, 0, near], [cx - half, 0, edge], [cx - half, H, edge], [cx - half, H, near]], flat(STONE.side, both)));
  top.add(quad([[east, 0, near], [east, 0, edge], [east, H, edge], [east, H, near]], flat(STONE.side, both)));
  top.add(quad([[cx + half, 0, edge], [east, 0, edge], [east, H, edge], [cx + half, H, edge]], flat(STONE.back, both)));
  topJoints.push(cx - half, f, south, cx - half, f, edge, east, f, south, east, f, edge, cx + half, f, edge + f, east, f, edge + f, cx + half, 0, edge + f, cx + half, H, edge + f);
  topJoints.push(...courses([cx + half, edge], [east, edge], H, { out: [0, f] }), ...courses([cx - half, south], [cx - half, edge], H, { out: [f, 0], seed: 2 }), ...courses([east, south], [east, edge], H, { out: [-f, 0], seed: 2 }));
  for (let x = cx - half + 2.8; x < east; x += 2.8) topJoints.push(x, f, south, x, f, edge);   // the slabs of its floor
  // the rail along the edge: posts, and a bar on top
  const block = flat(STONE.block), postGeo = new THREE.BoxGeometry(RAIL.post, RAIL.tall, RAIL.post), count = Math.round(half * 2 / RAIL.every);
  for (let i = 0; i <= count; i++) {
    const x = cx - half + (i / count) * half * 2, post = new THREE.Mesh(postGeo, block);
    post.position.set(x, RAIL.tall / 2, edge + RAIL.post / 2);
    top.add(post);
    topFirm.push(x - RAIL.post / 2, 0, edge + RAIL.post, x - RAIL.post / 2, RAIL.tall, edge + RAIL.post, x + RAIL.post / 2, 0, edge + RAIL.post, x + RAIL.post / 2, RAIL.tall, edge + RAIL.post);
  }
  // the bar on top of a rail, from x0 to x1, and its edges
  const railBar = (into, list, x0, x1) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, RAIL.top, RAIL.post * 1.4), block);
    bar.position.set((x0 + x1) / 2, RAIL.tall + RAIL.top / 2, edge + RAIL.post / 2);
    into.add(bar);
    list.push(...boxEdges(x0, x1, RAIL.tall, RAIL.tall + RAIL.top, edge - RAIL.post * 0.2, edge + RAIL.post * 1.2));
  };
  // the lift's gap in the rail lies between two of its posts
  const bay = half * 2 / count, gapW = cx - half + LIFT.bay * bay, gapE = gapW + bay, liftX = (gapW + gapE) / 2;
  railBar(top, topFirm, cx - half, gapW);
  railBar(top, topFirm, gapE, cx + half);
  topFirm.push(cx - half, 0.03, edge, cx + half, 0.03, edge);   // where the floor ends
  // until the basket has first come up, a bar lies across the gap
  const gate = new THREE.Group(), gateFirm = [];
  railBar(gate, gateFirm, gapW, gapE);
  gate.add(lines(gateFirm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.55 })));
  top.add(gate);

  /* ---------- the shaft: its round wall, from the ends of the rail round the north, and its floor far below ---------- */
  const open = Math.acos(-GALLERY.rail / R), n = SHAFT.sides, wall = { pos: [] }, floorDeep = -SHAFT.deep;
  const push = (list, a, b, c, d) => list.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < n; i++) {
    const a0 = -open + (i / n) * open * 2, a1 = -open + ((i + 1) / n) * open * 2;
    push(wall.pos, round(a0, floorDeep), round(a1, floorDeep), round(a1, H), round(a0, H));
    if (i % 2 === 0) joints.push(...round(a0, floorDeep, R - f), ...round(a0, H, R - f));
    for (let y = floorDeep + BEDS * 0.5; y < H; y += BEDS) joints.push(...round(a0, y, R - f), ...round(a1, y, R - f));
  }
  const solid = (pos, color) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.Mesh(geo, flat(color, both));
  };
  // the round wall twice: as it is seen from the galleries, and for the well's floor one that is seen from within the
  // shaft only. Down there the lens goes round behind the wall when the wanderer climbs the stair in it, and looks through it
  const wallAll = solid(wall.pos, STONE.side), wallWithin = solid(wall.pos, STONE.side);
  wallWithin.material = flat(STONE.side);
  g.add(wallAll, wallWithin);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(R, n), flat(STONE.deep, both));
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.set(cx, floorDeep, cz);
  g.add(bottom);

  /* ---------- the galleries along the back wall, one under the other, and their doorways ---------- */
  const L = LEDGES, ledge = { top: [], face: [] }, dark = flat(STONE.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), doorInk = inkLine(STONE.carve, 1.5, { over: 0, wob: 0.5, opacity: 0.45 });
  for (let k = 0; k < L.count; k++) {
    const y = -k * L.drop, reach = k === 0 ? open : L.reach, m = Math.round(n * reach / open), inner = R - L.wide;
    for (let i = 0; i < m; i++) {
      const a0 = -reach + (i / m) * reach * 2, a1 = -reach + ((i + 1) / m) * reach * 2;
      push(ledge.top, round(a0, y - 0.01), round(a1, y - 0.01), round(a1, y - 0.01, inner), round(a0, y - 0.01, inner));
      push(ledge.face, round(a0, y, inner), round(a1, y, inner), round(a1, y - L.thick, inner), round(a0, y - L.thick, inner));
      firm.push(...round(a0, y, inner), ...round(a1, y, inner), ...round(a0, y - L.thick, inner), ...round(a1, y - L.thick, inner));
      // its rail: a bar, and a post at every other joint
      joints.push(...round(a0, y + RAIL.tall, inner), ...round(a1, y + RAIL.tall, inner));
      if (i % 2 === 0) joints.push(...round(a0, y, inner), ...round(a0, y + RAIL.tall, inner));
    }
    for (const a of DOORS[k]) {
      const way = new THREE.Group();
      way.position.set(...round(a, y, R - 0.06));
      way.rotation.y = -a;   // it faces the shaft's middle
      const outline = lines(doorSegs(1, DOOR_SMALL), doorInk);
      outline.position.z = f;
      way.add(doorFill(dark, DOOR_SMALL), outline);
      g.add(way);
    }
  }
  g.add(solid(ledge.top, STONE.floor), solid(ledge.face, STONE.back));
  shaftWorks(kit, g, round, SHAFT, LEDGES, DOORS);

  /* ---------- the Great Lamp on its chain, the light from far above, and the glint at the bottom ---------- */
  const lamp = new THREE.Group(), A = LAMP, glass = flat(STONE.dark), metal = flat(STONE.block), lampLines = [];
  lamp.position.set(cx, A.y, cz);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(A.wide[0], A.wide[1], A.tall, A.sides), glass);
  body.position.y = A.tall / 2;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(A.wide[0] * 0.3, A.wide[0] * 1.25, A.cap, A.sides), metal);
  cap.position.y = A.tall + A.cap / 2;
  const point = new THREE.Mesh(new THREE.CylinderGeometry(A.wide[1] * 1.1, 0.05, A.point, A.sides), metal);
  point.position.y = -A.point / 2;
  lamp.add(body, cap, point);
  lanternFrame(kit, lamp, A);
  // its frame: a bar down every corner, a band round its middle, and the rims of its cap and its foot
  const corner = (i, r, y) => { const a = (i / A.sides) * Math.PI * 2; return [Math.sin(a) * r * 1.01, y, Math.cos(a) * r * 1.01]; };
  for (let i = 0; i < A.sides; i++) {
    const mid = (A.wide[0] + A.wide[1]) / 2;
    lampLines.push(...corner(i, A.wide[1], 0), ...corner(i, A.wide[0], A.tall), ...corner(i, mid, A.tall / 2), ...corner(i + 1, mid, A.tall / 2));
    lampLines.push(...corner(i, A.wide[0] * 1.25, A.tall), ...corner(i + 1, A.wide[0] * 1.25, A.tall), ...corner(i, A.wide[0] * 1.25, A.tall), ...corner(i, A.wide[0] * 0.3, A.tall + A.cap));
    lampLines.push(...corner(i, A.wide[1] * 1.1, 0), ...corner(i + 1, A.wide[1] * 1.1, 0), ...corner(i, A.wide[1] * 1.1, 0), 0, -A.point, 0);
  }
  for (let y = A.tall + A.cap + A.link[0] / 2; y < H - A.y; y += A.link[0]) lampLines.push(...circleSegs(A.link[1], A.link[2], 10, 0, y));   // its chain, link by link
  const lampInk = inkLine(STONE.carve, 1.6, { over: 0, wob: 0.5, opacity: LAMP_INK });
  lamp.add(lines(lampLines, lampInk));
  // alight: its panes warm, rays round it, and its light going down the shaft
  const paneMat = flat(WARM.flame, { transparent: true, opacity: 0, depthWrite: false }), panes = new THREE.Mesh(new THREE.CylinderGeometry(A.wide[0] * 1.003, A.wide[1] * 1.003, A.tall, A.sides), paneMat);
  panes.position.y = A.tall / 2;
  const U = LAMP_LIT, lampRays = [], rayInk = inkLine(WARM.light, 1.7, { over: 0, wob: 0.4, opacity: 0 });
  for (let i = 0; i < U.rays[0]; i++) { const a = (i / U.rays[0]) * Math.PI * 2, r1 = U.rays[1] + (i % 2 ? 0 : (U.rays[2] - U.rays[1]) * 0.35), r2 = i % 2 ? U.rays[2] - (U.rays[2] - U.rays[1]) * 0.3 : U.rays[2]; lampRays.push(Math.cos(a) * r1, A.tall / 2 + Math.sin(a) * r1 * 1.25, 0, Math.cos(a) * r2, A.tall / 2 + Math.sin(a) * r2 * 1.25, 0); }
  lamp.add(panes, lines(lampRays, rayInk));
  g.add(lamp);
  const shineMat = flat(WARM.light, { ...both, transparent: true, opacity: 0, depthWrite: false });
  const shine = quad([[cx - U.shine[0], A.y, cz], [cx + U.shine[0], A.y, cz], [cx + U.shine[1], -SHAFT.deep, cz], [cx - U.shine[1], -SHAFT.deep, cz]], shineMat);
  shine.renderOrder = 1;   // over the wall behind it, as light is
  g.add(shine);
  let alight = lampLit() ? 1 : 0;   // how much of its light is there (0..1)
  const lampHeart = new THREE.Vector3(cx, A.y + A.tall * 0.5, cz + A.wide[1]);   // the middle of its pane toward the gallery: there a flame held up to it goes in
  const K = SKY_LIGHT, sky = quad([[cx - K.wide[0], H, cz], [cx + K.wide[0], H, cz], [cx + K.wide[1], floorDeep, cz], [cx - K.wide[1], floorDeep, cz]], flat(K.color, { ...both, transparent: true, opacity: K.strength, depthWrite: false }));
  sky.renderOrder = 1;   // over the wall behind it, as light is
  g.add(sky);
  const G = GLINT, glintInk = inkLine(G.color, G.width, { over: 0, wob: 0.2 }), s = G.size;
  const glint = lines([-s, 0, 0, s, 0, 0, 0, -s, 0, 0, s, 0, -s * 0.5, -s * 0.5, 0, s * 0.5, s * 0.5, 0, -s * 0.5, s * 0.5, 0, s * 0.5, -s * 0.5, 0], glintInk);
  glint.position.set(cx, floorDeep + G.up, cz - R + 0.35);   // in the mouth of the stair down to the hearth: it is that flame's light
  g.add(glint);

  g.add(lines(joints, seams.ink), lines(firm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.55 })));

  /* ---------- the doorway into the east wing, and the way back ---------- */
  const doorX = cx + GALLERY.door, way = new THREE.Group();
  way.position.set(doorX, 0, edge + f * 2);
  const fill = doorFill(dark);
  fill.userData.to = "gap";   // click it to go on into the east wing
  const outline = lines(doorSegs(1), inkLine(STONE.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 }));
  outline.position.z = f;
  way.add(fill, outline);
  top.add(way);
  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  top.add(exit.group);
  // where the wall on your side stands: whole but for the way back, and (once the Great Lamp burns) with the doorway its
  // light throws there, the way to the long stair: a warm patch on the floor
  const outX = cx + OUT.x, wallShut = nearWall({ x0: cx - half, x1: east, z: south - 0.3, doors: [cx], tall: H, apron: near - south });
  const wallOpen = nearWall({ x0: cx - half, x1: east, z: south - 0.3, doors: [outX, cx], tall: H, apron: near - south });
  const outWay = exitLight({ cx: outX, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WARM.light, strength: OUT.strength });
  outWay.mesh.userData.to = "ascent";   // click it to go through, to the long stair
  top.add(wallShut, wallOpen, outWay.group);

  top.add(lines(topJoints, seams.ink), lines(topFirm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.55 })));

  /* ---------- the hatch in the top gallery's floor: a lid until the ladder is let down, then a hole with the ladder's ends in it ---------- */
  const A2 = HATCH, lx = cx + A2.x, hz = edge + A2.far, hh = A2.size / 2, carve = inkLine(STONE.carve, 1.6, { over: 0, wob: 0.4, opacity: 0.6 });
  const lid = new THREE.Group(), hole = new THREE.Group();
  // the lid: a square slab in the floor, with a ladder cut on it
  const square = [lx - hh, 0.03, hz - hh, lx + hh, 0.03, hz - hh, lx + hh, 0.03, hz - hh, lx + hh, 0.03, hz + hh, lx + hh, 0.03, hz + hh, lx - hh, 0.03, hz + hh, lx - hh, 0.03, hz + hh, lx - hh, 0.03, hz - hh];
  const lidSegs = [...square, lx - 0.2, 0.03, hz - 0.4, lx - 0.2, 0.03, hz + 0.4, lx + 0.2, 0.03, hz - 0.4, lx + 0.2, 0.03, hz + 0.4];
  for (const z of [-0.25, 0, 0.25]) lidSegs.push(lx - 0.2, 0.03, hz + z, lx + 0.2, 0.03, hz + z);
  lid.add(lines(lidSegs, carve));
  // the hole: dark, and the two ends of the ladder standing up at its north side, a rung between them
  const pit = quad([[lx - hh, 0.022, hz + hh], [lx + hh, 0.022, hz + hh], [lx + hh, 0.022, hz - hh], [lx - hh, 0.022, hz - hh]], flat(STONE.dark, { ...both, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  pit.userData.to = "down";   // click it to climb down
  const lw = LADDER.wide / 2, endsZ = hz - hh + 0.12;
  hole.add(pit, lines([...square, lx - lw, 0, endsZ, lx - lw, LADDER.over, endsZ, lx + lw, 0, endsZ, lx + lw, LADDER.over, endsZ, lx - lw, LADDER.over * 0.55, endsZ, lx + lw, LADDER.over * 0.55, endsZ], inkLine(STONE.carve, LADDER.pen, { over: 0, wob: 0.3, opacity: 0.85 })));
  top.add(lid, hole);

  /* ---------- the lower gallery, a gallery's height under the top one ---------- */
  // built with its floor at 0 and set down by a gallery's height: its floor, its end walls, the wall the west wing's doorway
  // is in, its rail, and the way back to the east wing's stair
  const drop = LEDGES.drop, west = cx - MID.west, MH = H + drop, midJoints = [], midFirm = [];
  mid.position.y = -drop;
  mid.add(quad([[west, 0, near], [cx + half, 0, near], [cx + half, 0, edge], [west, 0, edge]], flat(STONE.floor, both)));
  mid.add(quad([[west, 0, near], [west, 0, edge], [west, MH, edge], [west, MH, near]], flat(STONE.side, both)));
  mid.add(quad([[cx + half, 0, near], [cx + half, 0, edge], [cx + half, MH, edge], [cx + half, MH, near]], flat(STONE.side, both)));
  mid.add(quad([[west, 0, edge], [cx - half, 0, edge], [cx - half, MH, edge], [west, MH, edge]], flat(STONE.back, both)));
  midJoints.push(west, f, south, west, f, edge, cx + half, f, south, cx + half, f, edge, west, f, edge + f, cx - half, f, edge + f, cx - half, 0, edge + f, cx - half, MH, edge + f);
  midJoints.push(...courses([west, edge], [cx - half, edge], MH, { out: [0, f] }), ...courses([west, south], [west, edge], MH, { out: [f, 0], seed: 2 }), ...courses([cx + half, south], [cx + half, edge], MH, { out: [-f, 0], seed: 2 }));
  for (let x = west + 2.8; x < cx + half; x += 2.8) midJoints.push(x, f, south, x, f, edge);   // the slabs of its floor
  for (let i = 0; i <= count; i++) {
    const x = cx - half + (i / count) * half * 2, post = new THREE.Mesh(postGeo, block);
    post.position.set(x, RAIL.tall / 2, edge + RAIL.post / 2);
    mid.add(post);
    midFirm.push(x - RAIL.post / 2, 0, edge + RAIL.post, x - RAIL.post / 2, RAIL.tall, edge + RAIL.post, x + RAIL.post / 2, 0, edge + RAIL.post, x + RAIL.post / 2, RAIL.tall, edge + RAIL.post);
  }
  const midBar = new THREE.Mesh(new THREE.BoxGeometry(half * 2, RAIL.top, RAIL.post * 1.4), block);
  midBar.position.set(cx, RAIL.tall + RAIL.top / 2, edge + RAIL.post / 2);
  mid.add(midBar);
  midFirm.push(...boxEdges(cx - half, cx + half, RAIL.tall, RAIL.tall + RAIL.top, edge - RAIL.post * 0.2, edge + RAIL.post * 1.2), cx - half, 0.03, edge, cx + half, 0.03, edge);
  // the doorway of the west wing
  const westX = cx + MID.door, westWay = new THREE.Group(), westFill = doorFill(dark);
  westWay.position.set(westX, 0, edge + f * 2);
  westFill.userData.to = "arch";   // click it to go on into the west wing
  const westLine = lines(doorSegs(1), inkLine(STONE.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 }));
  westLine.position.z = f;
  westWay.add(westFill, westLine);
  mid.add(westWay);
  const mx = cx + MID.entry, midExit = exitLight({ cx: mx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  mid.add(midExit.group);
  mid.add(nearWall({ x0: west, x1: cx + half, z: south - 0.3, doors: [mx], tall: MH, apron: near - south }));
  // the frame of the hatch above: all that is drawn of the top gallery from down here (the lens is under it)
  const T = HATCH.thick, F = HATCH.frame, frameMat = [flat(STONE.side), flat(STONE.side), flat(STONE.floor), flat(STONE.deep), flat(STONE.back), flat(STONE.back)];
  for (const [x0, x1, z0, z1] of [[lx - hh - F, lx + hh + F, hz - hh - F, hz - hh], [lx - hh - F, lx + hh + F, hz + hh, hz + hh + F], [lx - hh - F, lx - hh, hz - hh, hz + hh], [lx + hh, lx + hh + F, hz - hh, hz + hh]]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, T, z1 - z0), frameMat);
    beam.position.set((x0 + x1) / 2, drop - T / 2, (z0 + z1) / 2);
    mid.add(beam);
  }
  midFirm.push(...boxEdges(lx - hh - F, lx + hh + F, drop - T, drop, hz - hh - F, hz + hh + F), ...boxEdges(lx - hh, lx + hh, drop - T, drop, hz - hh, hz + hh));
  mid.add(lines(midJoints, seams.ink), lines(midFirm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.55 })));

  /* ---------- the low gallery, two galleries' height under the top one ---------- */
  // built like the lower one, with its floor at 0 and set down by two galleries' height: its floor, its end walls, the wall
  // the north wing's doorway is in, its rail with the lift's gap, and the way back to the west wing's stair
  const lowEast = cx + LOW.east, LH = H + drop * 2, lowJoints = [], lowFirm = [];
  low.position.y = -drop * 2;
  low.add(quad([[cx - half, 0, near], [lowEast, 0, near], [lowEast, 0, edge], [cx - half, 0, edge]], flat(STONE.floor, both)));
  low.add(quad([[cx - half, 0, near], [cx - half, 0, edge], [cx - half, LH, edge], [cx - half, LH, near]], flat(STONE.side, both)));
  low.add(quad([[lowEast, 0, near], [lowEast, 0, edge], [lowEast, LH, edge], [lowEast, LH, near]], flat(STONE.side, both)));
  low.add(quad([[cx + half, 0, edge], [lowEast, 0, edge], [lowEast, LH, edge], [cx + half, LH, edge]], flat(STONE.back, both)));
  lowJoints.push(cx - half, f, south, cx - half, f, edge, lowEast, f, south, lowEast, f, edge, cx + half, f, edge + f, lowEast, f, edge + f, cx + half, 0, edge + f, cx + half, LH, edge + f);
  lowJoints.push(...courses([cx + half, edge], [lowEast, edge], LH, { out: [0, f] }), ...courses([cx - half, south], [cx - half, edge], LH, { out: [f, 0], seed: 2 }), ...courses([lowEast, south], [lowEast, edge], LH, { out: [-f, 0], seed: 2 }));
  for (let x = cx - half + 2.8; x < lowEast; x += 2.8) lowJoints.push(x, f, south, x, f, edge);   // the slabs of its floor
  for (let i = 0; i <= count; i++) {
    const x = cx - half + (i / count) * half * 2, post = new THREE.Mesh(postGeo, block);
    post.position.set(x, RAIL.tall / 2, edge + RAIL.post / 2);
    low.add(post);
    lowFirm.push(x - RAIL.post / 2, 0, edge + RAIL.post, x - RAIL.post / 2, RAIL.tall, edge + RAIL.post, x + RAIL.post / 2, 0, edge + RAIL.post, x + RAIL.post / 2, RAIL.tall, edge + RAIL.post);
  }
  railBar(low, lowFirm, cx - half, gapW);
  railBar(low, lowFirm, gapE, cx + half - bay);   // its last bay is the head of the stair in the shaft's wall
  lowFirm.push(cx - half, 0.03, edge, cx + half, 0.03, edge);
  // until that stair has first been climbed, a bar lies across it
  const stairGate = new THREE.Group(), stairGateFirm = [];
  railBar(stairGate, stairGateFirm, cx + half - bay, cx + half);
  stairGate.add(lines(stairGateFirm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.55 })));
  low.add(stairGate);
  // the doorway of the north wing
  const northX = cx + LOW.door, northWay = new THREE.Group(), northFill = doorFill(dark);
  northWay.position.set(northX, 0, edge + f * 2);
  northFill.userData.to = "beam";   // click it to go on into the north wing
  const northLine = lines(doorSegs(1), inkLine(STONE.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 }));
  northLine.position.z = f;
  northWay.add(northFill, northLine);
  low.add(northWay);
  const wx = cx + LOW.entry, lowExit = exitLight({ cx: wx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  low.add(lowExit.group);
  low.add(nearWall({ x0: cx - half, x1: lowEast, z: south - 0.3, doors: [wx], tall: LH, apron: near - south }));
  low.add(lines(lowJoints, seams.ink), lines(lowFirm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.55 })));

  /* ---------- the lift: a basket on a chain in the gap of the rail, and its counterweight ---------- */
  // The basket hangs in the shaft, just past the gallery's edge. It is part of the whole well (and so is seen from every
  // gallery it can be seen from): `level` says where it hangs, 0 at the low gallery, 1 at the top one, and the counterweight
  // hangs as far up as the basket is down
  const V = LIFT, bz = edge - V.out, bw = V.wide / 2, bd = V.deep / 2, liftInk = inkLine(STONE.carve, V.pen, { over: 0, wob: 0.3, opacity: 0.85 });
  const basket = new THREE.Group(), plate = new THREE.Mesh(new THREE.BoxGeometry(V.wide, V.floor, V.deep), [flat(STONE.side), flat(STONE.side), flat(STONE.block), flat(STONE.deep), flat(STONE.back), flat(STONE.back)]);
  plate.position.y = -V.floor / 2;
  const cage = [...boxEdges(-bw, bw, -V.floor, 0, -bd, bd), ...boxEdges(-bw, bw, V.tall, V.tall, -bd, bd)];
  for (const [x, z] of [[-bw, -bd], [bw, -bd], [bw, bd], [-bw, bd]]) cage.push(x, 0, z, x, V.tall, z, x, V.tall, z, 0, V.tall + 0.7, 0);   // a post at each corner, and from its top a stay to the chain
  cage.push(-bw, RAIL.tall, -bd, bw, RAIL.tall, -bd, -bw, RAIL.tall, -bd, -bw, RAIL.tall, bd, bw, RAIL.tall, -bd, bw, RAIL.tall, bd);   // a rail round three sides: the fourth is the way in
  basket.add(plate, lines(cage, liftInk));
  const W = V.weight, weight = new THREE.Group(), stoneW = new THREE.Mesh(new THREE.BoxGeometry(W.size[0], W.size[1], W.size[0]), block);
  stoneW.position.y = W.size[1] / 2;
  weight.add(stoneW, lines(boxEdges(-W.size[0] / 2, W.size[0] / 2, 0, W.size[1], -W.size[0] / 2, W.size[0] / 2), inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.6 })));
  const chains = lines([0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0], liftInk, { sub: 0 });   // the two chains, up into the dark: set anew whenever the lift moves
  g.add(basket, weight, chains);
  let level = progress.well && progress.well.lift === "top" ? 1 : 0;   // where the basket hangs: 0 at the low gallery .. 1 at the top one
  const hangs = () => {
    const y = (level - 1) * drop * 2, wy = -level * drop * 2 + W.up;
    basket.position.set(liftX, y, bz);
    weight.position.set(liftX + W.x, wy, bz);
    pen.setSegs(chains, [liftX, y + V.tall + 0.7, bz, liftX, H, bz, liftX + W.x, wy + W.size[1], bz, liftX + W.x, H, bz]);
  };
  hangs();
  // what a click on the basket (or on its gap in the rail) hits, on the low gallery and on the top one: not drawn
  const liftHit = (into, to) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bay, V.tall, V.deep + V.out)); m.position.set(liftX, V.tall / 2, edge - (V.deep + V.out) / 2 + 0.4); m.visible = false; m.userData.to = to; into.add(m); return m; };
  const rideUp = liftHit(low, "lift"), rideDown = liftHit(top, "drop");
  const liftKnown = () => lampLit() || !!(progress.well && progress.well.lift);   // the basket has been up at the top gallery: its gap there is open (and so it is once the Great Lamp burns: then every way in the temple is open)

  /* ---------- the stair in the shaft's wall, from the floor up to the east end of the low gallery's rail ---------- */
  // It is part of the whole well, and so is seen from every gallery. Each step is a piece of a ring along the wall; under
  // the steps the stair is solid down to the floor. Its last step is level with the low gallery, and a small landing joins
  // the two. Each of its faces is drawn from its own side only (its steps from above, its side from the shaft's middle,
  // its risers from below the stair): at the stair's foot the lens stands behind it, inside the rock, and looks through it
  const S = WALL_STAIR, climbs = SHAFT.deep - drop * 2, inside = R - S.wide, walkR = R - S.wide / 2, lowY = -drop * 2, stair = { tread: [], face: [], riser: [] }, stairFirm = [];
  // a flat piece (three or four corners), its corners put in the order that turns its face the way of `toward`
  const facing = (list, pts, toward) => {
    const [a, b, c] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const out = (u[1] * v[2] - u[2] * v[1]) * toward[0] + (u[2] * v[0] - u[0] * v[2]) * toward[1] + (u[0] * v[1] - u[1] * v[0]) * toward[2];
    const q = out < 0 ? [...pts].reverse() : pts;
    list.push(...q[0], ...q[1], ...q[2]);
    if (q.length > 3) list.push(...q[0], ...q[2], ...q[3]);
  };
  const up = [0, 1, 0], inward = (a) => [-Math.sin(a), 0, Math.cos(a)], downStair = (a) => [-Math.cos(a), 0, -Math.sin(a)];   // toward the shaft's middle, and the way the stair goes down, at a place round the wall
  for (let i = 0; i < S.steps; i++) {
    const a0 = S.from + (open - S.from) * i / S.steps, a1 = S.from + (open - S.from) * (i + 1) / S.steps, y0 = floorDeep + climbs * i / S.steps, y = floorDeep + climbs * (i + 1) / S.steps;
    facing(stair.tread, [round(a0, y), round(a1, y), round(a1, y, inside), round(a0, y, inside)], up);
    facing(stair.face, [round(a0, y, inside), round(a1, y, inside), round(a1, floorDeep, inside), round(a0, floorDeep, inside)], inward(a0));
    facing(stair.riser, [round(a0, y0), round(a0, y), round(a0, y, inside), round(a0, y0, inside)], downStair(a0));
    stairFirm.push(...round(a0, y, inside), ...round(a1, y, inside), ...round(a0, y, inside), ...round(a0, y, R - f), ...round(a0, y0, inside), ...round(a0, y, inside));
  }
  const landX = cx + Math.sqrt(inside * inside - GALLERY.rail * GALLERY.rail);   // where the stair's inner side meets the gallery's edge
  facing(stair.tread, [round(open, lowY, inside), round(open, lowY), [landX, lowY, edge]], up);
  facing(stair.face, [[landX, lowY, edge], round(open, lowY, inside), round(open, floorDeep, inside), [landX, floorDeep, edge]], inward(open));
  stairFirm.push(landX, lowY, edge, ...round(open, lowY, inside));
  const oneSide = (pos, color) => { const m = solid(pos, color); m.material = flat(color); return m; };
  g.add(oneSide(stair.tread, STONE.floor), oneSide(stair.face, STONE.back), oneSide(stair.riser, STONE.block), lines(stairFirm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.55 })));
  // the way up it: along the middle of its steps. arc(a0, a1): the places to walk through from a0 round to a1 (a1 itself the last)
  const arcAt = (a) => new THREE.Vector3(cx + Math.sin(a) * walkR, 0, cz - Math.cos(a) * walkR);
  const arc = (a0, a1, n = 6) => Array.from({ length: n }, (_, i) => arcAt(a0 + (a1 - a0) * (i + 1) / n));
  const stairFoot = S.from - S.lead, stairMid = S.from + (open - S.from) * S.change, stairTop = new THREE.Vector3(cx + half - bay / 2, 0, edge + S.step);
  // how high over the well's floor the wanderer stands at a spot on it
  const onStair = (at) => climbs * THREE.MathUtils.clamp((Math.atan2(at.x - cx, cz - at.z) - S.from) / (open - S.from), 0, 1);
  const stairKnown = () => lampLit() || !!(progress.well && progress.well.stair);   // it has been climbed: the bar across its head is gone (and so it is once the Great Lamp burns)
  // what a click on its head hits, on the low gallery: not drawn
  const sinkHit = new THREE.Mesh(new THREE.BoxGeometry(bay, LIFT.tall, 2.4));
  sinkHit.position.set(cx + half - bay / 2, LIFT.tall / 2, edge - 0.8);
  sinkHit.visible = false;
  sinkHit.userData.to = "sink";   // click it to go down to the well's floor
  low.add(sinkHit);

  /* ---------- the floor of the well ---------- */
  // built with its floor at 0 and set down to the shaft's bottom: its paving (the shaft's round, cut off straight on your
  // side, where the galleries' rock stands), the floor and walls that run on toward you, and the way back to the north
  // wing's stair
  const floorG = new THREE.Group(), FH = H + SHAFT.deep, floorNear = edge + (editing ? 0 : FLOOR.apron), paving = [], floorJoints = [], floorFirm = [];
  floorG.position.y = floorDeep;
  g.add(floorG);
  for (let i = 0; i < n; i++) paving.push(cx, 0, cz, ...round(-open + (i / n) * open * 2, 0), ...round(-open + ((i + 1) / n) * open * 2, 0));
  paving.push(cx, 0, cz, ...round(open, 0), ...round(-open, 0));
  push(paving, [cx - half, 0, edge], [cx + half, 0, edge], [cx + half, 0, floorNear], [cx - half, 0, floorNear]);
  floorG.add(solid(paving, STONE.floor));
  // its side walls are seen from between them only: from behind them the lens looks through (it gets there with the wanderer on the stair)
  const floorSides = [];
  for (const sx of [-1, 1]) facing(floorSides, [[cx + sx * half, 0, floorNear], [cx + sx * half, 0, edge], [cx + sx * half, FH, edge], [cx + sx * half, FH, floorNear]], [-sx, 0, 0]);
  floorG.add(oneSide(floorSides, STONE.side));
  for (let r = FLOOR.rings; r < R; r += FLOOR.rings) for (let i = 0; i < 48; i++) {
    const a = round((i / 48) * Math.PI * 2, f, r), b = round(((i + 1) / 48) * Math.PI * 2, f, r);
    if (a[2] < edge && b[2] < edge) floorJoints.push(...a, ...b);
  }
  for (let i = 0; i < FLOOR.spokes; i++) { const a = -open + ((i + 0.5) / FLOOR.spokes) * open * 2; floorJoints.push(...round(a, f, FLOOR.rings), ...round(a, f, R - f)); }
  for (let i = 0; i < n; i++) floorFirm.push(...round(-open + (i / n) * open * 2, f, R - f), ...round(-open + ((i + 1) / n) * open * 2, f, R - f));   // where the wall stands on the floor
  const fx = cx + FLOOR.entry, floorExit = exitLight({ cx: fx, z: edge - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  floorG.add(floorExit.group);
  floorG.add(nearWall({ x0: cx - half, x1: cx + half, z: edge - 0.3, doors: [fx], tall: FH, apron: floorNear - edge }));
  floorG.add(lines(floorJoints, seams.ink), lines(floorFirm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.55 })));
  // what a click on the stair's foot hits, from the floor: not drawn
  const riseHit = new THREE.Mesh(new THREE.BoxGeometry(S.wide + 0.6, 3, 3.4));
  riseHit.position.copy(arcAt(S.from + 0.12)).setY(1.5);
  riseHit.visible = false;
  riseHit.userData.to = "rise";   // click it to go up to the low gallery
  floorG.add(riseHit);
  // the stair down to the hearth, through a doorway at the foot of the back wall: drawn flat on the floor, as the other
  // stairs of the temple are (each step a band, darker than the one before, down to the dark of the doorway)
  const E = HEARTH_STAIR, hw2 = DOORWAY.wide / 2, wallZ = cz - R, stairHead = wallZ + E.long, run = E.long / E.steps;
  for (let i = 0; i < E.steps; i++) {
    const z0 = stairHead - i * run, z1 = z0 - run;
    floorG.add(quad([[cx - hw2, 0.026, z0], [cx + hw2, 0.026, z0], [cx + hw2, 0.026, z1], [cx - hw2, 0.026, z1]], flat(STONE.dark, { ...both, transparent: true, opacity: E.dark * (i + 1) / E.steps, depthWrite: false, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), -0.78));
    floorFirm.push(cx - hw2, 0.03, z0, cx + hw2, 0.03, z0);
  }
  floorFirm.push(cx - hw2, 0.03, stairHead, cx - hw2, 0.03, wallZ, cx + hw2, 0.03, stairHead, cx + hw2, 0.03, wallZ);
  const hearthWay = new THREE.Group(), hearthMouth = doorFill(dark);
  hearthWay.position.set(cx, 0, wallZ + 0.14);   // a little before the wall: its flat pieces meet in a corner just here
  const hearthLine = lines(doorSegs(1), inkLine(STONE.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 }));
  hearthLine.position.z = f;
  hearthWay.add(hearthMouth, hearthLine);
  floorG.add(hearthWay);
  // what a click on the stair hits: its steps and the doorway lead down to the hearth
  const hearthSteps = quad([[cx - hw2, 0.02, stairHead], [cx + hw2, 0.02, stairHead], [cx + hw2, 0.02, wallZ], [cx - hw2, 0.02, wallZ]], flat(STONE.floor, both), -0.79);
  floorG.add(hearthSteps);
  hearthSteps.userData.to = hearthMouth.userData.to = "hearth";

  /* ---------- the bowl in the middle of the floor, its fire, and the warm air over it ---------- */
  // It stands on the shaft's floor and is seen from every gallery. A square foot, and on it a wide shallow bowl with
  // soot in it; once it has been lit, flames stand in it, their light lies on the floor, and the air over it rises
  const O = BOWL, bowl = new THREE.Group(), bowlFirm = [], fw = O.foot[0] / 2, deepIn = O.foot[1] + (O.lip - O.foot[1]) * 0.45;
  bowl.position.set(cx, floorDeep, cz);
  g.add(bowl);
  const footStone = new THREE.Mesh(new THREE.BoxGeometry(O.foot[0], O.foot[1], O.foot[0]), [flat(STONE.side), flat(STONE.side), flat(STONE.block), flat(STONE.deep), flat(STONE.block), flat(STONE.back)]);
  footStone.position.y = O.foot[1] / 2;
  // the dish: its outside, and (a step darker) its inside
  const dishGeo = new THREE.CylinderGeometry(O.wide, O.neck, O.lip - O.foot[1], O.sides, 1, true), dish = new THREE.Group();
  dish.add(new THREE.Mesh(dishGeo, flat(STONE.back)), new THREE.Mesh(dishGeo, flat(STONE.deep, { side: THREE.BackSide })));
  dish.position.y = (O.lip + O.foot[1]) / 2;
  const sootR = O.neck + (O.wide - O.neck) * 0.45, soot = new THREE.Mesh(new THREE.CircleGeometry(sootR, O.sides), flat(STONE.dark, both));
  soot.rotation.x = -Math.PI / 2;
  soot.position.y = deepIn;
  bowl.add(footStone, dish, soot);
  bowlFirm.push(...boxEdges(-fw, fw, 0, O.foot[1], -fw, fw), -O.neck, O.foot[1], 0, -O.wide, O.lip, 0, O.neck, O.foot[1], 0, O.wide, O.lip, 0);   // its foot, and its two sides as the lens sees them
  for (let i = 0; i < O.sides * 2; i++) {
    const a = (i / (O.sides * 2)) * Math.PI * 2, b = ((i + 1) / (O.sides * 2)) * Math.PI * 2;
    bowlFirm.push(Math.cos(a) * O.wide, O.lip, Math.sin(a) * O.wide, Math.cos(b) * O.wide, O.lip, Math.sin(b) * O.wide);
    if (Math.sin(a) < 0 && Math.sin(b) < 0) bowlFirm.push(Math.cos(a) * sootR, deepIn + 0.02, Math.sin(a) * sootR, Math.cos(b) * sootR, deepIn + 0.02, Math.sin(b) * sootR);   // the soot's far edge: the near one is hidden by the lip
  }
  bowl.add(lines(bowlFirm, inkLine(STONE.carve, 1.7, { over: 0.02, wob: 0.5, opacity: 0.7 })));
  const Q = BOWL_FIRE, flames = Q.flames.map(([tall, x], i) => { const fl = makeFlame(tall, i * 2.1); fl.group.position.set(x, deepIn, 0.02 * i); bowl.add(fl.group); return fl; });
  const glowMat = flat(WARM.light, { ...both, transparent: true, opacity: 0, depthWrite: false, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), glow = new THREE.Mesh(new THREE.CircleGeometry(Q.glow, 40), glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.017;
  glow.renderOrder = -0.76;   // under every line
  bowl.add(glow);
  const I = AIR, airInk = inkLine(WARM.light, 1.5, { over: 0, wob: 0.5, opacity: 0 });
  const wisps = Array.from({ length: I.count }, (_, i) => { const a = (i / I.count) * Math.PI * 2 + 0.4, r = I.reach * (0.35 + 0.65 * ((i * 7) % I.count) / I.count), w = lines([0, 0, 0, 0.09, I.long * 0.5, 0, 0.09, I.long * 0.5, 0, 0, I.long, 0], airInk); w.position.set(Math.cos(a) * r, 0, Math.sin(a) * r * 0.5); bowl.add(w); return w; });
  let bowlLit = !!(progress.well && progress.well.bowl), burning = bowlLit ? 1 : 0;   // it has been lit; how far its fire has grown (0..1)
  const sparks = makeSpark(g);   // the spark that carries the flame from the lantern into the bowl, and into the Great Lamp
  const bowlAt = new THREE.Vector3(cx, 0, cz), bowlStep = new THREE.Vector3(cx + O.aside, 0, cz + O.wide + O.step);
  // what a click on the bowl hits, from the floor: something as big as the bowl, not drawn
  const bowlHit = new THREE.Mesh(new THREE.CylinderGeometry(O.wide, O.wide * 0.6, O.lip + 0.4, 12));
  bowlHit.position.set(cx, (O.lip + 0.4) / 2, cz);
  bowlHit.visible = false;
  bowlHit.userData.bowl = true;   // click it to go to it: to light it, or (once it burns) to rise on its warm air
  floorG.add(bowlHit);

  // in the walker's way down there: what the round wall cuts off the square that can be walked (boxes, as walking.js wants
  // them: three at either corner beyond the middle, one at either corner on your side), and the stair along the east wall.
  // Each: from where across, from where to where toward you, all from the shaft's middle; it reaches from there to the wall
  const FR = FLOOR.reach, far = R + 2, cornerAt = [[0.865, -FR - 1, -0.5], [0.705, -FR - 1, -0.705], [0.5, -FR - 1, -0.865], [0.87, 0.5, 1]];
  const floorBlocks = [-1, 1].flatMap(sx => cornerAt.map(([x, z0, z1]) => ({ sx, x: x * FR, z0: z0 < -1 ? z0 : z0 * FR, z1: z1 * FR })));
  for (const [x, z0, z1] of [[14.4, -4, 2.6], [13.6, 2.6, 6.3], [12.6, 6.3, 8.3], [landX - cx, 8.3, far]]) floorBlocks.push({ sx: 1, x, z0, z1 });
  const floorInWay = floorBlocks.map(b => ({ box: { minX: b.sx > 0 ? cx + b.x : cx - far, maxX: b.sx > 0 ? cx + far : cx - b.x, minZ: cz + b.z0, maxZ: Math.min(cz + b.z1, edge) } }));   // (never past the shaft's edge: there the galleries are walked)
  floorInWay.push({ box: { minX: cx - O.wide, maxX: cx + O.wide, minZ: cz - O.wide, maxZ: cz + O.wide } });   // …and the bowl: the walker goes round it

  /* ---------- the ladder: drawn up in the hatch until the slab under it is stepped on, then down for good ---------- */
  // it leans: its foot stands toward you from under the hatch. Its rails and rungs are laid out along its own length (from
  // its foot), so that drawn up it is simply the same ladder further up, and only what hangs under the top floor is drawn
  const D = LADDER, footZ = hz + D.lean, long = Math.hypot(drop, D.lean), dirY = drop / long, dirZ = -D.lean / long, whole = long + D.over / dirY;
  const along = (x, d) => [x, dirY * d, footZ + dirZ * d], ladderSegs = [...along(lx - lw, 0), ...along(lx - lw, whole), ...along(lx + lw, 0), ...along(lx + lw, whole)];
  for (let d = D.rung * 0.6; d < whole - 0.1; d += D.rung) ladderSegs.push(...along(lx - lw, d), ...along(lx + lw, d));
  const ladderInk = inkLine(STONE.carve, D.pen, { over: 0, wob: 0.3, opacity: 0.85 }), underFloor = [new THREE.Plane(new THREE.Vector3(0, -1, 0), drop)];
  const ladder = lines(ladderSegs, ladderInk);
  mid.add(ladder);
  const press = pressSlab([lx + LADDER_SLAB.x, edge + LADDER_SLAB.far]);
  mid.add(press.group);
  // what a click on the ladder hits: something as big as the ladder, not drawn
  const climb = new THREE.Mesh(new THREE.BoxGeometry(D.wide + 0.5, drop, D.lean + 0.4));
  climb.position.set(lx, drop / 2, hz + D.lean / 2);
  climb.visible = false;
  climb.userData.to = "up";   // click it to climb up
  mid.add(climb);
  let out = progress.well && progress.well.ladder ? 1 : 0, coming = false;   // how far the ladder is down (0..1), and whether it is on its way
  const smooth = (k) => k * k * (3 - 2 * k);
  const setLadder = () => {
    const up = (1 - smooth(out)) * (long - D.peek);   // how far up its own length it hangs
    ladder.position.set(0, dirY * up, dirZ * up);
    // drawn up, what is above the top gallery's floor is not drawn (seen from the lower gallery, where the well is lifted)
    const planes = out >= 1 ? null : underFloor;
    if (ladderInk.clippingPlanes !== planes) { ladderInk.clippingPlanes = planes; ladderInk.needsUpdate = true; }
    lid.visible = out < 1;
    hole.visible = out >= 1;
    pit.userData.off = climb.userData.off = out < 1;   // a ladder that is not down is not clicked
    press.set(out * 6);
  };
  setLadder();
  const inWay = { box: {} };   // the hatch (above) and the ladder (below) are in the walker's way: nobody walks across a hole or through a ladder
  const aside = () => Object.assign(inWay.box, { minX: lx, maxX: lx, minZ: near + 900, maxZ: near + 900 });
  aside();
  const footAt = new THREE.Vector3(lx, 0, footZ + D.step), offAt = new THREE.Vector3(lx, 0, hz - D.off);

  return {
    group: g,
    meshes: [exit.mesh, fill, pit, rideDown, outWay.mesh],   // what can be clicked here: the way back, the doorway of the east wing, the hatch (once the ladder is down), the lift (once it has been up here), and the doorway to the long stair (once the Great Lamp burns)
    obstacles: [inWay, ...floorInWay],
    dark: true,                  // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - half + KEEP.side, maxX: east - KEEP.side, minZ: edge + KEEP.rail, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    // the lantern's light lies only where there is a floor: nothing of it past the gallery's edge
    cut: [new THREE.Plane(new THREE.Vector3(0, 0, 1), -edge)],
    // how much the lens looks down into the shaft (0..1), by where the wanderer stands
    down: (p) => 1 - THREE.MathUtils.smoothstep(Math.abs(p.x - cx), LOOK[0], LOOK[1]),
    // the doorway of the east wing: the middle of its foot, where the wanderer stands before it, and half its width
    east: { at: new THREE.Vector3(doorX, 0, edge), step: new THREE.Vector3(doorX, 0, edge + STEP), half: DOORWAY.wide / 2 },
    // the doorway the Great Lamp's light throws on the wall on your side: where the wanderer stands before it, where it
    // leads (out of sight, toward you), half its width, and whether it is there
    out: { step: new THREE.Vector3(outX, 0, south - KEEP.front), at: new THREE.Vector3(outX, 0, south + 1.5), back: new THREE.Vector3(outX, 0, south - 2), half: WAY.wide / 2, isOpen: lampLit },
    // the lower gallery, as a place of its own (scene.js draws this same part for it): where it can be walked, where the
    // wanderer comes onto it from the east wing's stair, and how much the lens looks down there
    mid: {
      group: g,
      meshes: [midExit.mesh, climb, westFill],   // what can be clicked there: the way back, the ladder (once it is down), and the doorway of the west wing
      obstacles: [],
      dark: true,
      box: { minX: west + KEEP.side, maxX: cx + half - KEEP.side, minZ: edge + KEEP.rail, maxZ: south - KEEP.front },
      entry: new THREE.Vector3(mx, 0, south - 2),
      wings: new THREE.Vector3(mx, 0, south + 1.5),
      wide: WAY.wide / 2,
      cut: [new THREE.Plane(new THREE.Vector3(0, 0, 1), -edge)],
      down: () => MID.look,
    },
    // the doorway of the west wing, at the west end of the lower gallery
    west: { at: new THREE.Vector3(westX, 0, edge), step: new THREE.Vector3(westX, 0, edge + STEP), half: DOORWAY.wide / 2 },
    // the low gallery, as a place of its own like the lower one: the wanderer comes onto it from the west wing's stair
    low: {
      group: g,
      meshes: [lowExit.mesh, rideUp, northFill, sinkHit],   // what can be clicked there: the way back, the lift, the doorway of the north wing, and the head of the stair down to the floor (once it has been climbed)
      obstacles: [],
      dark: true,
      box: { minX: cx - half + KEEP.side, maxX: lowEast - KEEP.side, minZ: edge + KEEP.rail, maxZ: south - KEEP.front },
      entry: new THREE.Vector3(wx, 0, south - 2),
      wings: new THREE.Vector3(wx, 0, south + 1.5),
      wide: WAY.wide / 2,
      cut: [new THREE.Plane(new THREE.Vector3(0, 0, 1), -edge)],
      down: () => LOW.look,
    },
    // the doorway of the north wing, at the east end of the low gallery
    north: { at: new THREE.Vector3(northX, 0, edge), step: new THREE.Vector3(northX, 0, edge + STEP), half: DOORWAY.wide / 2 },
    // the floor of the well, as a place of its own like the galleries: the wanderer comes onto it from the north wing's stair
    floor: {
      group: g,
      meshes: [floorExit.mesh, riseHit, hearthSteps, hearthMouth, bowlHit],   // what can be clicked there: the way back, the stair up to the low gallery, the stair down to the hearth, and the bowl
      obstacles: [],
      dark: true,
      box: { minX: cx - FR, maxX: cx + FR, minZ: cz - FR, maxZ: edge - KEEP.front },
      entry: new THREE.Vector3(fx, 0, edge - 2),
      wings: new THREE.Vector3(fx, 0, edge + 1.5),
      wide: WAY.wide / 2,
      down: () => FLOOR.look,
    },
    // the stair in the shaft's wall, between the floor and the low gallery. foot: where the wanderer steps onto it below,
    // first: a spot on its first steps; top: where it stands before the gap in the rail above, onto: the stair's last
    // step; half: half the width that can be walked. way(up): the way up it (or down), in three pieces: to where the
    // picture changes from the one place to the other, that spot, and on from there. rise: how high the wanderer stands
    // at a spot on it, seen from the floor and seen from the low gallery. dim: over how much of the way the picture goes
    // dark for the change. known(): it has been climbed; climbed(): now it has
    wallStair: {
      foot: arcAt(stairFoot), first: arcAt(S.from + 0.1), top: stairTop, onto: arcAt(open), half: S.wide / 2 - 0.35, dim: S.dim,
      way: (up) => (up ? { path: [arcAt(stairFoot), ...arc(stairFoot, stairMid)], then: arcAt(stairMid), next: [...arc(stairMid, open), stairTop.clone()] }
        : { path: [stairTop.clone(), arcAt(open), ...arc(open, stairMid)], then: arcAt(stairMid), next: [...arc(stairMid, stairFoot), arcAt(stairFoot - 0.1)] }),
      rise: { floor: onStair, low: (at) => onStair(at) - climbs },
      known: stairKnown,
      climbed: () => { progress.well = { ...progress.well, stair: true }; },
    },
    // the stair down to the hearth, at the foot of the floor's back wall: its head (where the wanderer steps onto it), its
    // far end in the doorway, half the width that can be walked, and how far down the wanderer is at a spot on it
    hearthStair: { head: new THREE.Vector3(cx, 0, stairHead), end: new THREE.Vector3(cx, 0, wallZ + 0.3), half: hw2 - E.keep, rise: (at) => -E.deep * THREE.MathUtils.clamp((stairHead - at.z) / E.long, 0, 1) },
    // the bowl in the middle of the floor. at: its middle; step: where the wanderer stands before it; half: half the
    // width of the way to it; lip: how high its lip is; isLit(): it burns; light(from, done): a spark goes from there
    // (the lantern's flame, as it lies in the world) into the bowl, and it burns from then on; done is called as it catches
    bowl: {
      at: bowlAt, step: bowlStep, half: O.wide * 0.6, lip: O.lip,
      isLit: () => bowlLit,
      light: (from, done) => { if (bowlLit) return done(); return sparks.fly(from, new THREE.Vector3(cx, g.position.y + floorDeep + O.lip, cz), () => { bowlLit = true; progress.well = { ...progress.well, bowl: true }; done(); }); },
    },
    // the Great Lamp. isLit(): it burns; light(from, done): a spark goes from there (the lantern, held up before it)
    // into the lamp, and it burns from then on, for good
    lamp: {
      isLit: lampLit,
      light: (from, done) => { if (lampLit()) return done(); return sparks.fly(from, new THREE.Vector3(lampHeart.x, g.position.y + lampHeart.y, lampHeart.z), () => { progress.well = { ...progress.well, lamp: true }; done(); }); },
    },
    // where the top gallery's floor ends at the shaft (z), and how deep the shaft goes from there: the rise needs both
    edge, deep: SHAFT.deep,
    // the lift between the low gallery and the top one. step: where the wanderer stands before its gap in the rail (on
    // either gallery), at: the middle of the basket, half: half the width of the way in. level(): where the basket hangs
    // (0: at the low gallery .. 1: at the top one); hang(k): hang it there; rise: how high above the gallery it is on the
    // wanderer stands in the basket just now (which: that gallery); known(): it has been up at the top gallery
    lift: {
      step: new THREE.Vector3(liftX, 0, edge + LIFT.step), at: new THREE.Vector3(liftX, 0, bz), half: bay / 2 - RAIL.post,
      level: () => level,
      hang: (k) => { level = THREE.MathUtils.clamp(k, 0, 1); hangs(); },
      rise: (which) => (level - (which === "low" ? 0 : 1)) * drop * 2,
      known: liftKnown,
    },
    // the ladder between the two galleries. foot: where the wanderer steps onto it below, head: its top, under the hatch;
    // hatch: the hatch in the top gallery's floor, off: where the wanderer steps off it up there (and onto it, to go down).
    // rise: how high the wanderer is at a spot on the ladder; sink: how far down in the hatch at a spot beside it.
    // isDown: it has been let down; pace: how fast it is climbed
    ladder: {
      foot: footAt, head: new THREE.Vector3(lx, 0, hz), hatch: new THREE.Vector3(lx, 0, hz), off: offAt, half: D.wide / 2, pace: D.pace,
      rise: (at) => drop * THREE.MathUtils.clamp((footZ - at.z) / D.lean, 0, 1),
      sink: (at) => -HATCH.sink * THREE.MathUtils.clamp(1 - (hz - at.z) / D.off, 0, 1),
      isDown: () => out >= 1,
    },
    // every frame. which: the place the wanderer is in ("mid": the lower gallery, "low": the low one, "floor": the well's floor); walker: where it is
    frame: (dt, t, which, walker) => {
      if (!g.visible) return;
      // on the lower gallery the whole well is lifted, so that its floor is the ground; and only what is seen from there is drawn
      const lower = which === "mid", lowest = which === "low", onFloor = which === "floor";
      g.position.y = lower ? drop : lowest ? drop * 2 : onFloor ? SHAFT.deep : 0;
      top.visible = !lower && !lowest && !onFloor;
      mid.visible = lower;
      low.visible = lowest;
      floorG.visible = onFloor;
      bottom.visible = !onFloor;   // down there its own paving lies on the shaft's floor
      wallAll.visible = !onFloor;
      wallWithin.visible = onFloor;
      midExit.frame(t);
      lowExit.frame(t);
      floorExit.frame(t);
      stairGate.visible = !stairKnown();
      sinkHit.userData.off = !stairKnown();   // a stair that has never been climbed is not gone down from above
      gate.visible = !liftKnown();
      rideDown.userData.off = !liftKnown();   // a lift that has never come up is not called from above
      // the doorway to the long stair is there once the Great Lamp burns
      const lit = lampLit();
      wallShut.visible = !lit;
      wallOpen.visible = outWay.group.visible = lit;
      outWay.mesh.userData.off = !lit;
      outWay.frame(t);
      // a step on the slab lets the ladder down, for good
      if (lower && !coming && out < 1 && press.under(walker)) { coming = true; progress.well = { ...progress.well, ladder: true }; sounds.grind(); }
      if (coming) { out = reduceMotion ? 1 : Math.min(1, out + dt / D.time); if (out >= 1) coming = false; setLadder(); }
      if (out < 1 && !coming && lampLit()) { out = 1; setLadder(); }   // once the Great Lamp burns the ladder is down, whoever let it down
      // in the walker's way: the open hatch above, the ladder's foot below
      if (out < 1 || lowest) aside();
      else if (lower) Object.assign(inWay.box, { minX: lx - lw, maxX: lx + lw, minZ: hz, maxZ: footZ });
      else Object.assign(inWay.box, { minX: lx - hh, maxX: lx + hh, minZ: hz - hh, maxZ: hz + hh });
      exit.frame(t);
      seams.lit(lantern.held() ? lantern.light().power : 0);
      // the bowl: its fire grows once it has been lit, its light lies on the floor, and the warm air rises over it
      burning = bowlLit ? (reduceMotion ? 1 : Math.min(1, burning + dt / Q.grows)) : 0;
      flames.forEach(fl => fl.frame(t, burning));
      glowMat.opacity = Q.strength * burning * (reduceMotion ? 1 : 0.85 + 0.15 * Math.sin(t * 2.7) * Math.sin(t * 1.3));
      airInk.opacity = I.ink * burning;
      wisps.forEach((w, i) => {
        const k = reduceMotion ? (i + 0.5) / I.count : (t * I.pace / I.high + i / I.count) % 1;
        w.visible = burning > 0.01;
        w.position.y = O.lip + 1.2 + k * I.high;
        w.scale.setScalar(Math.sin(k * Math.PI));   // it comes out of nothing and goes back into it
      });
      sparks.frame(dt);
      // the Great Lamp: once it has been lit its light grows, and stays
      alight = lampLit() ? (reduceMotion ? 1 : Math.min(1, alight + dt / U.grows)) : 0;
      paneMat.opacity = alight;
      rayInk.opacity = 0.85 * alight * (reduceMotion ? 1 : 0.88 + 0.12 * Math.sin(t * 2.1));
      lampInk.opacity = LAMP_INK + (U.ink - LAMP_INK) * alight;
      shineMat.opacity = U.shine[2] * alight;
      // the glint twinkles (it holds still for those who asked for less motion)
      glintInk.opacity = reduceMotion ? 0.8 : 0.5 + 0.45 * Math.sin(t * G.pace);
      if (!reduceMotion) glint.rotation.z = t * 0.4;
    },
  };
};
