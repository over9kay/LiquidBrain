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

   For now only the top gallery can be walked. At its east end a
   doorway leads on into the east wing (world/firstgap.js): click it,
   or walk into it. The pale patch on the floor is the way back to the
   foot of the stair.

   It is bare: plain shapes and the joints of the stone, to judge the
   place by. It lies north of the foot of the stair and follows it.
------------------------------------------------------------------- */
import * as THREE from "three";
import { STONE, DOORWAY, WAY, makeLampKit } from "./lampkit.js";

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

export const makeLampWell = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, circleSegs, exitLight, editable, editing, reduceMotion, door, lantern } = kit;
  const { quad, seamInk, courses, doorFill, doorSegs } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  // the gallery's open side lies toward you; the shaft's middle is north of its rail
  const cx = door.at.x, south = door.at.z - BEHIND, edge = south - GALLERY.deep, cz = edge - GALLERY.rail, R = SHAFT.r;
  const half = Math.sqrt(R * R - GALLERY.rail * GALLERY.rail), east = cx + GALLERY.east, H = SHAFT.top, f = 0.02;
  editable({ id: "lamp-well", label: "The Lamp Well: its shaft and top gallery (it follows the quarry)", x: cx, z: cz + (GALLERY.rail + GALLERY.deep) / 2 - R / 2, rot: 0, size: [R * 2, H, R + GALLERY.rail + GALLERY.deep], can: "" });   // lists it in the local map editor
  const both = { side: THREE.DoubleSide }, seams = seamInk(), joints = [], firm = [];
  // a place on the shaft's wall (or nearer its middle: r), a radians round from the north
  const round = (a, y, r = R) => [cx + Math.sin(a) * r, y, cz - Math.cos(a) * r];

  /* ---------- the top gallery: its floor, its end walls, the wall the east wing's doorway is in, and the rail ---------- */
  const near = south + (editing ? 0 : GALLERY.apron);
  g.add(quad([[cx - half, 0, near], [east, 0, near], [east, 0, edge], [cx - half, 0, edge]], flat(STONE.floor, both)));
  g.add(quad([[cx - half, 0, near], [cx - half, 0, edge], [cx - half, H, edge], [cx - half, H, near]], flat(STONE.side, both)));
  g.add(quad([[east, 0, near], [east, 0, edge], [east, H, edge], [east, H, near]], flat(STONE.side, both)));
  g.add(quad([[cx + half, 0, edge], [east, 0, edge], [east, H, edge], [cx + half, H, edge]], flat(STONE.back, both)));
  joints.push(cx - half, f, south, cx - half, f, edge, east, f, south, east, f, edge, cx + half, f, edge + f, east, f, edge + f, cx + half, 0, edge + f, cx + half, H, edge + f);
  joints.push(...courses([cx + half, edge], [east, edge], H, { out: [0, f] }), ...courses([cx - half, south], [cx - half, edge], H, { out: [f, 0], seed: 2 }), ...courses([east, south], [east, edge], H, { out: [-f, 0], seed: 2 }));
  for (let x = cx - half + 2.8; x < east; x += 2.8) joints.push(x, f, south, x, f, edge);   // the slabs of its floor
  // the rail along the edge: posts, and a bar on top
  const block = flat(STONE.block), postGeo = new THREE.BoxGeometry(RAIL.post, RAIL.tall, RAIL.post), count = Math.round(half * 2 / RAIL.every);
  for (let i = 0; i <= count; i++) {
    const x = cx - half + (i / count) * half * 2, post = new THREE.Mesh(postGeo, block);
    post.position.set(x, RAIL.tall / 2, edge + RAIL.post / 2);
    g.add(post);
    firm.push(x - RAIL.post / 2, 0, edge + RAIL.post, x - RAIL.post / 2, RAIL.tall, edge + RAIL.post, x + RAIL.post / 2, 0, edge + RAIL.post, x + RAIL.post / 2, RAIL.tall, edge + RAIL.post);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(half * 2, RAIL.top, RAIL.post * 1.4), block);
  bar.position.set(cx, RAIL.tall + RAIL.top / 2, edge + RAIL.post / 2);
  g.add(bar);
  firm.push(...boxEdges(cx - half, cx + half, RAIL.tall, RAIL.tall + RAIL.top, edge - RAIL.post * 0.2, edge + RAIL.post * 1.2));
  firm.push(cx - half, 0.03, edge, cx + half, 0.03, edge);   // where the floor ends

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
  g.add(solid(wall.pos, STONE.side));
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
  // its frame: a bar down every corner, a band round its middle, and the rims of its cap and its foot
  const corner = (i, r, y) => { const a = (i / A.sides) * Math.PI * 2; return [Math.sin(a) * r * 1.01, y, Math.cos(a) * r * 1.01]; };
  for (let i = 0; i < A.sides; i++) {
    const mid = (A.wide[0] + A.wide[1]) / 2;
    lampLines.push(...corner(i, A.wide[1], 0), ...corner(i, A.wide[0], A.tall), ...corner(i, mid, A.tall / 2), ...corner(i + 1, mid, A.tall / 2));
    lampLines.push(...corner(i, A.wide[0] * 1.25, A.tall), ...corner(i + 1, A.wide[0] * 1.25, A.tall), ...corner(i, A.wide[0] * 1.25, A.tall), ...corner(i, A.wide[0] * 0.3, A.tall + A.cap));
    lampLines.push(...corner(i, A.wide[1] * 1.1, 0), ...corner(i + 1, A.wide[1] * 1.1, 0), ...corner(i, A.wide[1] * 1.1, 0), 0, -A.point, 0);
  }
  for (let y = A.tall + A.cap + A.link[0] / 2; y < H - A.y; y += A.link[0]) lampLines.push(...circleSegs(A.link[1], A.link[2], 10, 0, y));   // its chain, link by link
  lamp.add(lines(lampLines, inkLine(STONE.carve, 1.6, { over: 0, wob: 0.5, opacity: LAMP_INK })));
  g.add(lamp);
  const K = SKY_LIGHT, sky = quad([[cx - K.wide[0], H, cz], [cx + K.wide[0], H, cz], [cx + K.wide[1], floorDeep, cz], [cx - K.wide[1], floorDeep, cz]], flat(K.color, { ...both, transparent: true, opacity: K.strength, depthWrite: false }));
  sky.renderOrder = 1;   // over the wall behind it, as light is
  g.add(sky);
  const G = GLINT, glintInk = inkLine(G.color, G.width, { over: 0, wob: 0.2 }), s = G.size;
  const glint = lines([-s, 0, 0, s, 0, 0, 0, -s, 0, 0, s, 0, -s * 0.5, -s * 0.5, 0, s * 0.5, s * 0.5, 0, -s * 0.5, s * 0.5, 0, s * 0.5, -s * 0.5, 0], glintInk);
  glint.position.set(cx, floorDeep + G.up, cz - R + 1.4);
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
  g.add(way);
  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);

  return {
    group: g,
    meshes: [exit.mesh, fill],   // what can be clicked here: the way back, and the doorway of the east wing
    obstacles: [],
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
    frame: (t) => {
      if (!g.visible) return;
      exit.frame(t);
      seams.lit(lantern.held() ? lantern.light().power : 0);
      // the glint twinkles (it holds still for those who asked for less motion)
      glintInk.opacity = reduceMotion ? 0.8 : 0.5 + 0.45 * Math.sin(t * G.pace);
      if (!reduceMotion) glint.rotation.z = t * 0.4;
    },
  };
};
