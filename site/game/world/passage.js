/* ------------------------------------------------------------------
   PASSAGE — the long dark way through the mountain, behind the blue
   flame, and the first hall at its end.

   Past the torch, between the two carved posts, the cleft goes on into
   the rock: a narrow passage, a little uneven, much longer than it is
   wide, with a low ceiling. Its walls are dark and only their seams
   show, faintly, and more where the carried lantern's light lies.

   The passage itself is not the danger: the dark in it is. How dark it
   gets is the game's rule (scene.js, "the dark passage"); this file
   only says how deep into it a place is (deep) and how much of the
   hall's light reaches there (lit).

   At its far end the walls draw apart into a high hall with four
   pillars. In the hall's far wall is a tall, narrow opening, and
   through it lies light: the far side of the mountain. Walk into it,
   or click it, and the wanderer goes out there (world/farside.js).

   A pale patch at the passage's mouth is the torch's light falling in
   from the gate: that is the way out.

   The passage lies behind the mountain's face, north of the gate, as
   the room behind the door in the rock does. While you are in it
   nothing of the plain is drawn (scene.js).
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const BEHIND = 4;               // the passage begins this far north of the mountain's face (the rock the gate is cut into)
const WAY = { half: 2.3, rough: 0.4, tall: 8, long: 220, step: 5, apron: 36 };   // the passage: half its width, how much its walls wander from that, the height of its ceiling, its length, how long each piece of wall is, and how far the floor and walls run on toward you past the last step you can take
const HALL = { wide: 30, deep: 30, tall: 24, flare: 4 };    // the hall at its end: its width, its depth, its height, and over how much of the way the walls draw apart into it
const KEEP = { side: 0.7, back: 1.4, front: 0.6 };          // how far the walker keeps from the walls, from the hall's far wall, and from the passage's mouth
const PILLARS = { at: [[-8, 9], [8, 9], [-8, 20], [8, 20]], size: 1.6 };   // the hall's pillars: across from its middle, and how far into the hall (from where its walls stand apart); their width
const OPENING = { wide: 3.4, tall: 15, spread: 3, long: 11, strength: 0.4 };   // the opening in the hall's far wall: its size; and the light that falls through it onto the floor: how much wider it gets, how far it reaches toward you, how strong it is
const HALL_LIGHT = 12;          // how far into the hall the dark has given way to the opening's light
// its own colours, dark by day as by night (the passage is in the rock), as in the room behind the door
const FLOOR = "light-dark(#363b56, #282e4e)";
const WALL = "light-dark(#2a2f49, #1e2342)";
const CEILING = "light-dark(#22263e, #191d38)";
const PILLAR = ["light-dark(#3a3f5a, #2b3152)", "light-dark(#2a2f49, #1e2342)"];   // the pillars' lit and shaded faces
const NEAR_VEIL = 0.5;           // how strong the veil over what lies on your side of the near wall is (nearWall in kit.js): the rock is dark already, so it takes more to show
const CARVE = "light-dark(#c9cde0, #b9bfdc)";   // the pale line of the seams, as light catches them
const SEAMS = { pen: 1.6, dark: 0.14, lit: 0.55 };   // the seams: their pen, how much shows in the dark, how much more by the lantern
const BEDS = [2.2, 4.6, 6.8];   // heights of the lines between the beds of rock along the passage's walls
const FAR_SIDE = "light-dark(#fdfcfa, #9aa6d8)";   // what is seen through the opening: the day, or the night, on the far side
const FAR_INK = "light-dark(#8fa7c2, #5a6aa0)";    // the hills drawn in it
const MOUTH = { color: "light-dark(#e4edff, #5a6aa0)", wide: 2.6, spread: 1, long: 4, strength: 0.4 };   // the torch's light falling in at the mouth: the way out (exitLight in kit.js)

export const makePassage = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, hash, exitLight, nearWall, editable, editing, gate, lantern } = kit;
  const g = new THREE.Group();
  scene.add(g);
  const cx = gate.x, south = gate.z - BEHIND, end = south - WAY.long, open = end - HALL.flare, north = open - HALL.deep, hw = HALL.wide / 2;
  editable({ id: "dark-passage", label: "The dark passage and its hall (behind the blue flame)", x: cx, z: (south + north) / 2, rot: 0, size: [HALL.wide, HALL.tall, south - north], can: "" });   // lists it in the local map editor; it follows the gate

  /* ---------- the walls, the floor and the ceiling: strips along the way, piece by piece ---------- */
  // each piece's end: where it is (z), how far out its left and right walls stand, how high its ceiling is
  const near = south + (editing ? 0 : WAY.apron), cuts = [];
  for (let z = near, i = 0; z > end; z -= WAY.step, i++) {
    const wild = z < south && z > end + WAY.step;   // the mouth and the last piece stand straight, so the way in and out fit
    cuts.push({ z, l: WAY.half + (wild ? hash(i, 1, 61) * WAY.rough : 0), r: WAY.half + (wild ? hash(i, 2, 61) * WAY.rough : 0), h: WAY.tall });
  }
  cuts.push({ z: end, l: WAY.half, r: WAY.half, h: WAY.tall }, { z: open, l: hw, r: hw, h: HALL.tall }, { z: north, l: hw, r: hw, h: HALL.tall });
  const pos = { floor: [], wall: [], ceiling: [] };
  const quad = (list, a, b, c, d) => list.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1];
    quad(pos.floor, [cx - a.l, 0, a.z], [cx + a.r, 0, a.z], [cx + b.r, 0, b.z], [cx - b.l, 0, b.z]);
    quad(pos.wall, [cx - a.l, 0, a.z], [cx - b.l, 0, b.z], [cx - b.l, b.h, b.z], [cx - a.l, a.h, a.z]);
    quad(pos.wall, [cx + a.r, 0, a.z], [cx + b.r, 0, b.z], [cx + b.r, b.h, b.z], [cx + a.r, a.h, a.z]);
    quad(pos.ceiling, [cx - a.l, a.h, a.z], [cx + a.r, a.h, a.z], [cx + b.r, b.h, b.z], [cx - b.l, b.h, b.z]);
  }
  // the hall's far wall (where the passage meets the hall its ceiling slopes up to the hall's, with the walls that draw apart)
  quad(pos.wall, [cx - hw, 0, north], [cx + hw, 0, north], [cx + hw, HALL.tall, north], [cx - hw, HALL.tall, north]);
  const mesh = (list, color) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(list, 3));
    return new THREE.Mesh(geo, flat(color, { side: THREE.DoubleSide }));
  };
  g.add(mesh(pos.floor, FLOOR), mesh(pos.wall, WALL), mesh(pos.ceiling, CEILING));

  // the seams: where walls meet floor and ceiling, and the beds of the rock along the passage. Lines that lead toward you are in short pieces (pen.js)
  const seams = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1];
    for (const s of [-1, 1]) {
      const xa = cx + s * (s < 0 ? a.l : a.r), xb = cx + s * (s < 0 ? b.l : b.r);
      seams.push(xa, 0.02, a.z, xb, 0.02, b.z, xa, a.h - 0.02, a.z, xb, b.h - 0.02, b.z);
      if (b.z >= end) BEDS.forEach((y, k) => { const w = (hash(i, k, 62 + s) - 0.5) * 0.5; seams.push(xa, y + w, a.z, xb, y - w * 0.6, b.z); });
      if (hash(i, s, 63) < 0.3 && b.z >= end) seams.push(xa, 0, a.z, xa, a.h, a.z);   // now and then a crack from floor to ceiling
    }
  }
  seams.push(cx - hw, 0.02, north + 0.02, cx + hw, 0.02, north + 0.02);
  const seamInk = inkLine(CARVE, SEAMS.pen, { over: 0.02, wob: 0.8, breaks: 0.25, opacity: SEAMS.dark });
  g.add(lines(seams, seamInk));

  /* ---------- the hall: its pillars, the opening in its far wall and what lies beyond ---------- */
  const edges = [], obstacles = [];
  const pillarMats = [flat(PILLAR[1]), flat(PILLAR[0]), flat(PILLAR[0]), flat(PILLAR[0]), flat(PILLAR[0]), flat(PILLAR[0])];   // the face turned from the light (west) is the darker
  for (const [x, z] of PILLARS.at) {
    const s = PILLARS.size / 2, px = cx + x, pz = open - z;
    const m = new THREE.Mesh(new THREE.BoxGeometry(PILLARS.size, HALL.tall, PILLARS.size), pillarMats);
    m.position.set(px, HALL.tall / 2, pz);
    g.add(m);
    edges.push(...boxEdges(px - s, px + s, 0, HALL.tall, pz - s, pz + s));
    obstacles.push({ box: { minX: px - s, maxX: px + s, minZ: pz - s, maxZ: pz + s } });
  }
  const O = OPENING, ox = O.wide / 2;
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(O.wide, O.tall), flat(FAR_SIDE, { polygonOffset: false }));
  beyond.position.set(cx, O.tall / 2, north + 0.02);
  beyond.userData.far = true;   // click it to go out to the far side
  g.add(beyond);
  edges.push(cx - ox, 0, north + 0.03, cx - ox, O.tall, north + 0.03, cx - ox, O.tall, north + 0.03, cx, O.tall + 0.8, north + 0.03, cx, O.tall + 0.8, north + 0.03, cx + ox, O.tall, north + 0.03, cx + ox, O.tall, north + 0.03, cx + ox, 0, north + 0.03);
  // far off through it: two hills and the line of the ground
  const hills = [];
  const hill = (from, to, top, y0) => { const n = 8; for (let j = 0; j < n; j++) { const a = j / n, b = (j + 1) / n, ya = y0 + Math.sin(a * Math.PI) * top, yb = y0 + Math.sin(b * Math.PI) * top; hills.push(cx + from + (to - from) * a, ya, north + 0.04, cx + from + (to - from) * b, yb, north + 0.04); } };
  hill(-ox, ox * 0.3, 1.4, 2.2); hill(-ox * 0.2, ox, 0.9, 2.2);
  hills.push(cx - ox, 2.2, north + 0.04, cx + ox, 2.2, north + 0.04);
  g.add(lines(hills, inkLine(FAR_INK, 1.3, { over: 0, wob: 0.6 })));
  // its light on the floor, widening toward you
  const shine = (pts, color, strength) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.Mesh(geo, flat(color, { transparent: true, opacity: strength, depthWrite: false, side: THREE.DoubleSide }));
    m.renderOrder = -0.76;   // under every line
    g.add(m);
    return m;
  };
  shine([[cx - ox, 0.016, north], [cx + ox, 0.016, north], [cx + ox + O.spread, 0.016, north + O.long], [cx - ox - O.spread, 0.016, north + O.long]], FAR_SIDE, O.strength);
  g.add(lines(edges, inkLine(CARVE, 1.5, { over: 0.03, wob: 0.7, opacity: 0.5 })));

  // the torch's light falling in at the mouth: click it to go out
  const M = MOUTH, exit = exitLight({ cx, z: south - 0.3, wide: M.wide, long: M.long, spread: M.spread, color: M.color, strength: M.strength });
  const way = exit.mesh;
  g.add(exit.group);
  // where the mountain's face stands: the mouth is all but as wide as the way itself
  g.add(nearWall({ x0: cx - WAY.half, x1: cx + WAY.half, z: south - 0.3, doors: [{ x: cx, wide: M.wide }], sides: [[[cx - WAY.half, 0], [cx - WAY.half, WAY.tall], [cx + WAY.half, WAY.tall], [cx + WAY.half, 0]]], apron: near - south, cut: "rock-dark", ink: CARVE, strength: NEAR_VEIL }));

  // what can't be walked through: the rock on either side of the passage (the walker's ground is one box, as wide as the hall), and the pillars.
  // The rock ends at the passage's mouth: the floor drawn on toward you lies over the plain before the torch, and walls there would stand on it unseen
  const rock = WAY.half - KEEP.side + 0.45;   // the walker is kept its own width (walking.js) from these
  obstacles.push({ box: { minX: cx - hw - 4, maxX: cx - rock, minZ: open, maxZ: south } }, { box: { minX: cx + rock, maxX: cx + hw + 4, minZ: open, maxZ: south } });

  return {
    group: g,
    meshes: [way, beyond],   // what can be clicked inside: the way out, and the opening onto the far side
    obstacles,
    // the ground the walker may stand on, where it comes in, and where it steps in from and out to
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 1.8),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    hall: new THREE.Vector3(cx, 0, open - HALL_LIGHT),   // a place in the hall, where its light has won over the dark
    // the opening onto the far side: the middle of its foot, where the walker stands before it, and half its width
    opening: { at: new THREE.Vector3(cx, 0, north), step: new THREE.Vector3(cx, 0, north + KEEP.back), half: O.wide / 2 },
    // how far into the passage a place is, in units from its mouth
    deep: (p) => Math.max(0, south - p.z),
    // how much of the hall's light reaches a place (0 in the passage, 1 well inside the hall)
    lit: (p) => THREE.MathUtils.smoothstep(end - p.z, 0, HALL_LIGHT),
    // every frame, while you are in it: the seams show more where the lantern's light is
    frame: (t) => {
      if (!g.visible) return;
      exit.frame(t);
      const l = lantern.light();
      seamInk.opacity = SEAMS.dark + SEAMS.lit * (lantern.held() ? l.power : 0);
    },
  };
};
