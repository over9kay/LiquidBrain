/* ------------------------------------------------------------------
   TIDE STAIR — the way down into the Tide Halls: a long stair under
   the sea's bed, from the head of the stair in the avenue (world/
   seastair.js) down to the first of the halls.

   Whoever goes down under the slab comes out at the stair's head, on
   a landing at the west end of a long hall; the blue light of the
   lantern that was left above falls in there and lies on the floor.
   The stair goes down to the east, step after step, seen from the
   side. At its foot is a landing, and in the back wall there a
   doorway leads on into the Sill (world/tidesill.js).

   East of that doorway a slab of stone lies in the landing's floor,
   and beside it a tide wheel hangs on the wall. The slab is the lid
   of a shaft that comes up from the deep chamber, the temple's last
   hall (world/tidedeep.js); until its float has once come up from
   below, the lid lies shut and the wheel is held: it jerks and does
   not turn. The first time the float carries the wanderer up, it
   lifts the lid, which stands open against the wall from then on,
   and the wheel is free. Turned from the float, it lets the float
   down the shaft with the wanderer on it; turned from the floor, it
   sends the float down by itself, or calls it up. While the float is
   below, the shaft's mouth is open and dark, and nobody walks into
   it.

   The lens never follows a height, so the hall does: as the wanderer
   goes down, the whole hall rises by as much, and the tread it stands
   on is always the ground (`frame`). The hall moves evenly; the
   wanderer itself takes the steps (`high`). The Lamp Well's long
   stair does the same (world/longstair.js).

   The pale patch on the head's floor is the way back up onto the
   sea's bed. It is bare: plain shapes and the joints of the stone, to
   judge the place by. Nothing here moves by itself. With reduced
   motion the float is at its place at once.
------------------------------------------------------------------- */
import { makeReef } from "./tidereef.js";
import * as THREE from "three";
import { DOORWAY } from "./lampkit.js";
import { HALL, WAY, WHEEL, FLOAT, NEAR_VEIL, makeTideKit } from "./tidekit.js";

/* tweak freely */
// where the hall lies. The rock between the stair's head in the avenue and this hall is not drawn, so it lies where
// nothing else does: this far east of the mountain's gate, and its open side this far north of it (behind the mountain)
const PLACE = { east: 420, north: 150 };
// the hall: how deep it is (from its back wall to the wall on your side), how high its walls stand over the stair, how
// long the landings at the stair's foot and at its head are, and how far the floor runs on toward you past the last step
// you can take
const ROOM = { deep: 6, tall: 5.4, foot: 7, head: 8, apron: 30 };
// the stair: how many steps, how long a tread is and how high a riser, and over how much of a tread (a share, before its
// edge) the wanderer is let down onto the next one, so that it goes down with its stride and not in jumps
const STEPS = { count: 24, tread: 1.5, riser: 0.5, lift: 0.45 };
const KEEP = { wall: 0.8, front: 0.6 };   // how far the walker keeps from the walls, and from the wall on your side
const BEDS = { high: 1.5, long: 2.6 };    // the courses of the back wall: their height, and the length of a block
const STEP_AT = 0.9;            // how far before the doorway at the foot the wanderer stands to go through it
const HEAD = { door: 3.4 };     // the head of the stair: how far from the hall's west end the way back up lies
// the lantern's light at the head: how strong the patch on the floor is, how far the light reaches over the landing
// beyond it, and how strong it lies there
const GLOW = { way: 0.5, floor: 4.2, strength: 0.14 };
// the shaft that comes up at the foot from the deep chamber. room: how much longer the foot's landing is on its east
// side, to hold it; x: how far east of the doorway's middle the middle of its mouth lies; wide, deep: the mouth's size;
// from: how far from the back wall it begins; proud: how far the float's top stands over the floor when it is up; sink:
// how far the float is seen to sink before the picture is dark (and to rise, coming up); last: over which last share of
// its way up from the chamber it is seen in the mouth, when it comes or goes with nobody on it
const SHAFT = { room: 2.8, x: 4.35, wide: 2.6, deep: 2.4, from: 0.3, proud: 0.08, sink: 2.4, last: 0.25 };
const LID = { thick: 0.14, open: 1.5 };   // the lid over the mouth: how thick the slab is, and how far it stands swung up once the float has lifted it (radians; its hinge is at the back wall)
// the wheel on the back wall, between the doorway and the mouth: how far east of the doorway's middle it hangs, and
// where the wanderer stands to turn it, each as [east of the wheel, toward you from the back wall]: on the floor, and
// on the float (further from the wall than the doorway's step beside it, or walking there would count as walking into
// the doorway)
const TURN = { x: 2.2, floor: [-0.3, 1.3], float: [1.35, 1.3] };
const JERK = { time: 0.35, far: 0.05 };   // the wheel while the lid still lies shut: for how long it jerks when it is tried, and how far round (turns)

export const makeTideStair = (kit) => {
  const { scene, flat, inkLine, lines, boxEdges, exitLight, editable, editing, reduceMotion, gate, lift, ride } = kit;
  const { quad, solid, doorFill, doorSegs, seamInk, firmInk, wheel: makeWheel, float: makeFloat } = makeTideKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const S = STEPS, T = S.tread, r = S.riser, n = S.count, RISE = n * r, H = ROOM.tall, f = 0.02;
  // from east to west: the landing at the foot, the stair, the landing at the head. Level 0 is the foot's landing, level
  // n the head's; level k between them is one tread
  const fx = gate.x + PLACE.east, south = gate.z - PLACE.north, north = south - ROOM.deep, east = fx + ROOM.foot / 2 + SHAFT.room, x0 = fx - ROOM.foot / 2;
  const x1 = x0 - (n - 1) * T, west = x1 - ROOM.head, hx = west + HEAD.door, near = south + (editing ? 0 : ROOM.apron);
  editable({ id: "tide-stair", label: "Tide Halls: the stair down from the sea's bed", x: (east + west) / 2, z: (north + south) / 2, rot: 0, size: [east - west, H, ROOM.deep], can: "" });   // lists it in the local map editor
  const reef = makeReef(kit, HALL, g, [
    [hx, RISE + 0.65, north, 1.64, 2.42],
    ...[4, 10, 16, 22].map(k => [x0 - (k - 0.5) * T, k * r + 1, north, 1.52, 1.88])
  ]);
  const span = (k) => (k === 0 ? [x0, east] : k === n ? [west, x1] : [x0 - k * T, x0 - (k - 1) * T]);   // from where to where (west, east) level k reaches
  // how high the floor is at x, level by level; how high the wanderer stands there (let down onto the next tread as it
  // comes to an edge); how far the hall has risen when the wanderer is there (evenly, a line through the treads'
  // middles); and how high the wall's top is over x
  const levelAt = (x) => THREE.MathUtils.clamp(Math.ceil((x0 - x) / T), 0, n);
  const standAt = (x) => {
    const k = levelAt(x);
    if (k >= n) return RISE;
    const along = (x0 - x) / T - (k - 1), into = (along - (1 - S.lift)) / S.lift;   // how far along its tread (0..1, toward the next riser)
    return k * r + (into > 0 ? r * THREE.MathUtils.smoothstep(into, 0, 1) : 0);
  };
  const sunkAt = (x) => r * THREE.MathUtils.clamp((x0 - x) / T + 0.5, 0, n);
  const topAt = (x) => H + r * THREE.MathUtils.clamp((x0 - x) / T, 0, n);

  /* ---------- the hall: every level's floor, the riser up to it, the back wall behind it, the end walls ---------- */
  const both = { side: THREE.DoubleSide }, floors = [], risers = [], backs = [], joints = [], firm = [];
  const push = (list, a, b, c, d) => list.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let k = 0; k <= n; k++) {
    const [a, b] = span(k), y = k * r;
    push(floors, [a, y, north], [b, y, north], [b, y, near], [a, y, near]);
    push(backs, [a, y, north], [b, y, north], [b, topAt(b), north], [a, topAt(a), north]);
    firm.push(a, y + f, north + f, b, y + f, north + f);   // where the floor meets the back wall
    if (k > 0) {
      push(risers, [b, y - r, north], [b, y - r, near], [b, y, near], [b, y, north]);
      firm.push(b, y - r, north + f, b, y, north + f);                                   // the riser against the back wall
      joints.push(b, y + f, north, b, y + f, south, b + f, y - r + f, north, b + f, y - r + f, south);   // its upper and its lower edge
    }
  }
  firm.push(east, H, north + f, x0, H, north + f, x0, H, north + f, x0 - n * T, RISE + H, north + f, x0 - n * T, RISE + H, north + f, west, RISE + H, north + f);   // where the back wall ends
  g.add(solid(floors, HALL.floor), solid(risers, HALL.deep), solid(backs, HALL.back));
  g.add(quad([[east, 0, near], [east, 0, north], [east, H, north], [east, H, near]], flat(HALL.side, both)));
  g.add(quad([[west, RISE, near], [west, RISE, north], [west, RISE + H, north], [west, RISE + H, near]], flat(HALL.side, both)));
  firm.push(east, 0, north, east, H, north, west, RISE, north, west, RISE + H, north, east, f, north, east, f, south, west, RISE + f, north, west, RISE + f, south);
  // the courses of the back wall lie level, as in every wall: each joint runs from where the stair has climbed past it
  // to where the wall's top comes down to it, and the blocks of one course are set off against those of the next
  for (let y = BEDS.high, row = 0; y < RISE + H - 0.2; y += BEDS.high, row++) {
    const from = Math.max(west, y >= RISE ? west : x0 - Math.floor(y / r) * T), to = Math.min(east, y <= H ? east : x0 - (y - H) / r * T);
    if (to - from > 0.3) joints.push(from, y, north + f, to, y, north + f);
    for (let x = east - ((row % 2) * 0.5 + 0.5) * BEDS.long; x > west + 0.3; x -= BEDS.long) {
      if (levelAt(x) * r <= y - BEDS.high + 0.01 && topAt(x) >= y) joints.push(x, y - BEDS.high, north + f, x, y, north + f);
    }
  }

  /* ---------- the doorway at the foot, in the back wall: on into the Sill ---------- */
  const way = new THREE.Group();
  way.position.set(fx, 0, north + f * 2);
  const fill = doorFill(flat(HALL.dark, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  fill.userData.to = "sill";   // click it to go on
  const outline = lines(doorSegs(1), inkLine(HALL.carve, 1.8, { over: 0, wob: 0.5, opacity: 0.8 }));
  outline.position.z = f;
  way.add(fill, outline);
  g.add(way);

  /* ---------- the shaft's mouth at the foot: its lid, the float that comes up in it, and the wheel beside it ---------- */
  const M = SHAFT, mx = fx + M.x, mx0 = mx - M.wide / 2, mx1 = mx + M.wide / 2, mz0 = north + M.from, mz1 = mz0 + M.deep, gap = 0.06;
  const inMouth = (at) => at.x > mx0 && at.x < mx1 && at.z > mz0 && at.z < mz1;
  // the dark of the open mouth, a little wider than the float; the lid, hinged at the back wall; and the float
  const mouth = quad([[mx0 - gap, f, mz1 + gap], [mx1 + gap, f, mz1 + gap], [mx1 + gap, f, mz0 - gap], [mx0 - gap, f, mz0 - gap]], flat(HALL.dark, { side: THREE.DoubleSide, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const lid = new THREE.Group(), slab = new THREE.Mesh(new THREE.BoxGeometry(M.wide + gap * 2, LID.thick, M.deep + gap * 2).translate(0, LID.thick / 2, M.deep / 2 + gap), [flat(HALL.side), flat(HALL.side), flat(HALL.block), flat(HALL.deep), flat(HALL.block), flat(HALL.side)]);
  lid.add(slab, lines(boxEdges(-M.wide / 2 - gap, M.wide / 2 + gap, 0, LID.thick, 0, M.deep + gap * 2), firmInk(0.75)));
  lid.position.set(mx, 0, mz0 - gap);
  const pad = makeFloat({ wide: M.wide, deep: M.deep }), tideWheel = makeWheel(0), hole = { box: {} }, wheelX = fx + TURN.x;
  tideWheel.group.position.set(wheelX, WHEEL.high, north + 0.1);
  g.add(mouth, lid, pad, tideWheel.group);
  // how far the float has sunk under the wanderer on its way down the shaft (or has still to rise, coming up): the scene
  // says (carry); whether the wanderer stands on the float; and how long the held wheel still jerks
  let sunk = 0, onFloat = false, jerk = 0;
  const away = { minX: west - 1, maxX: west - 1, minZ: south + 900, maxZ: south + 900 };
  const showShaft = () => {
    const open = lift.risen(), k = lift.k();
    // the lid lies shut until the float has come up once; then it stands open, and the mouth shows the float (which
    // fills it when it is up) or the dark
    lid.rotation.x = open ? -LID.open : 0;
    mouth.visible = open && (k < 1 || sunk > 0);
    pad.visible = open && k > 1 - M.last;
    pad.position.set(mx, M.proud - FLOAT.thick - sunk - M.sink * Math.min(1, (1 - k) / M.last), (mz0 + mz1) / 2);
    tideWheel.turn(lift.turned() + (jerk > 0 ? Math.sin(jerk / JERK.time * Math.PI) * JERK.far : 0));
    tideWheel.next(lift.next());
    // while the float is not up, the open mouth is a hole in the floor: the walker goes round it
    Object.assign(hole.box, open && !lift.up() ? { minX: mx0, maxX: mx1, minZ: north, maxZ: mz1 } : away);
  };
  showShaft();

  /* ---------- the head: the way back up, the lantern's light that falls in there, and the wall on your side ---------- */
  // everything of the head's landing is built with its floor at 0 and lifted to the landing's height
  const head = new THREE.Group();
  head.position.y = RISE;
  g.add(head);
  const exit = exitLight({ cx: hx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: HALL.lantern, strength: GLOW.way });
  head.add(exit.group);
  const onFloor = new THREE.Mesh(new THREE.CircleGeometry(GLOW.floor, 32, 0, Math.PI), flat(HALL.lantern, { ...both, transparent: true, opacity: GLOW.strength, depthWrite: false, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  onFloor.rotation.x = -Math.PI / 2;   // the half round that lies away from you, on into the hall
  onFloor.scale.x = (HEAD.door - 0.1) / GLOW.floor;   // no wider than the landing has room for
  onFloor.position.set(hx, 0.016, south - 0.3);
  onFloor.renderOrder = -0.76;   // under every line
  head.add(onFloor);
  // where the wall on your side stands (nearWall in kit.js), level by level: its foot on every tread, with the lines
  // that join one piece to the next
  const cut = { cut: HALL.dark, ink: HALL.carve, strength: NEAR_VEIL }, zw = south - 0.3, apron = near - south;
  const veil = flat(HALL.dark, { ...both, transparent: true, opacity: NEAR_VEIL, depthWrite: false, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), up = [];
  for (let k = 0; k < n; k++) {
    const [a, b] = span(k), piece = kit.nearWall({ x0: a, x1: b, z: zw, sides: k === 0 ? [[[east, 0], [east, H]]] : [], apron, ...cut });
    piece.position.y = k * r;
    g.add(piece);
    // the riser up to the next level: the wall's foot climbs it, and what of it lies on your side is under the veil too
    up.push(a, k * r, zw, a, k * r + r, zw);
    if (apron > 1) { const step = quad([[a + f, k * r, zw], [a + f, k * r, near], [a + f, k * r + r, near], [a + f, k * r + r, zw]], veil); step.renderOrder = -0.72; g.add(step); }
  }
  g.add(lines(up, inkLine(HALL.carve, 1.9, { over: 0.02, wob: 0.5, opacity: 0.85 })));
  head.add(kit.nearWall({ x0: west, x1, z: zw, doors: [{ x: hx, wide: WAY.wide }], sides: [[[west, 0], [west, H]]], apron, ...cut }));

  g.add(lines(joints, seamInk()), lines(firm, firmInk(0.55)));

  const stepAt = new THREE.Vector3(fx, 0, north + STEP_AT);
  return {
    group: g,
    meshes: [exit.mesh, fill, tideWheel.hit],   // what can be clicked here: the way back up, the doorway on into the Sill, and the wheel at the shaft's mouth
    obstacles: [hole],
    dark: true,                  // under the sea's bed: the rock's dark behind the picture, whatever the hour (scene.js)
    box: { minX: west + KEEP.wall, maxX: east - KEEP.wall, minZ: north + KEEP.wall, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(hx, 0, south - 2),
    wings: new THREE.Vector3(hx, 0, south + 1.5),
    wide: WAY.wide / 2,
    // the doorway at the foot: where the wanderer stands before it, the middle of its foot, and half its width
    foot: { step: stepAt, at: new THREE.Vector3(fx, 0, north), half: DOORWAY.wide / 2, landing: new THREE.Vector3(fx, 0, north + 2.2) },
    // how much higher than the ground the wanderer stands at a spot: the hall moves evenly, the wanderer takes the steps
    // (and one who rides the float in the shaft's mouth sinks with it)
    high: (at) => standAt(at.x) - sunkAt(at.x) - (sunk > 0 && inMouth(at) ? sunk : 0),
    // the wheel at the shaft's mouth: where the wanderer stands to turn it (on the float, if it stands on that), how
    // near that place it must come, and the turn itself. While the lid lies shut it is held, and only jerks. Turned
    // from the float, the float goes down with the wanderer on it, and the scene takes it from there (ride)
    wheel: {
      stand: () => new THREE.Vector3(wheelX + TURN[onFloat ? "float" : "floor"][0], 0, north + TURN[onFloat ? "float" : "floor"][1]),
      near: WHEEL.near,
      turn: () => {
        if (!lift.risen()) { jerk = reduceMotion ? 0 : JERK.time; return false; }
        if (lift.moving()) return false;
        if (onFloat) { ride(false); return true; }
        return lift.turn();
      },
    },
    // the float in the shaft's mouth, for the ride between here and the deep chamber (scene.js): where one who rides
    // it stands, and how far it has sunk into the shaft (carry: 0 level with the floor .. 1 as deep as it is seen to go)
    shaft: { middle: new THREE.Vector3(mx, 0, (mz0 + mz1) / 2), carry: (k) => { sunk = M.sink * k; showShaft(); } },
    // every frame, while you are in it (walker: where the wanderer is)
    frame: (dt, t, walker) => {
      if (!g.visible) return;
      g.position.y = -sunkAt(walker.x);
      onFloat = lift.up() && inMouth(walker);
      jerk = Math.max(0, jerk - dt);
      showShaft();
      reef(t);
      exit.frame(t);
    },
  };
};
