/* ------------------------------------------------------------------
   ATTIC — the room under the cottage's roof, up the stairs from the
   room below (world/house.js).

   Drawn like a stage as the other rooms are: a plank floor, two low
   side walls, the two slopes of the roof meeting at the ridge, and the
   gable at the back, open toward you. A round window high in the
   gable lays a round of light on the floor (by day the paper's light,
   at night the moon's). A chest, a stack of crates and an old chair
   stand about. At the front the stairs come up through an opening in
   the floor, with a rail on either side: that is the way down.

   In the gable stands a tall mirror. It shows the attic turned about,
   as a mirror does, and in it, where the wanderer should be, stands
   someone else: a figure all black, like a shadow come to life, who
   does every movement the wanderer does, step for step.

   How the mirror is made: the mirror is a hole in the gable, and
   behind it the attic is built a second time, turned over front to
   back about the gable (a group scaled by -1), so that through the
   hole it looks like the room reflected. In that second attic stands
   the black figure: a copy of the wanderer, made afresh each time the
   wanderer comes up (enter), whose every part is moved each frame as
   the wanderer's own part is (frame).

   The attic lies out of sight north of the plain, behind the mountain,
   like the cottage's room, and follows the cottage.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const AWAY = 140;               // how far north of the plain's edge the attic lies (behind the mountain, further than the room below)
const ROOM = { wide: 10, deep: 11, knee: 1.4, ridge: 5.4, apron: 40 };   // its width, its depth, the height of its low side walls, the height of the ridge, and how far floor and roof run on toward you
const KEEP = { side: 0.9, back: 0.75, front: 0.6 };         // how far the walker keeps from the side walls, the gable and the open side
const PLANK = 0.55;             // the width of a floor plank
const RAFTERS = 1.8;            // how far apart the rafters under the roof lie
const MIRROR = { x: 0, low: 0.3, wide: 2.4, tall: 3.1, frame: 0.12, deep: 0.14, feet: 0.3 };   // the mirror in the gable: its middle across, how high its glass begins, the glass's size, the width and depth of its wooden frame, the feet it stands on
const GLASS = { color: "paper", strength: 0.1, glare: 3 };  // the glass over the hole: its sheen, how strong, how many strokes of glare across it
const ROUND = { y: 4.05, r: 0.42 };                          // the round window high in the gable: its height and its radius
const SPOT = { x: -0.4, z: 3.2, r: 1.05, strength: 0.4 };   // the round of light it lays on the floor (from the gable)
const SPOT_LIGHT = "light-dark(#fdfcfa, #8fa4d8)";          // by day the paper's light, at night the moon's: a colour pair of its own
const CHEST = [-4.1, -2.9, 0, 0.7, 0.6, 1.4];               // [left, right, bottom, top, back, front] across from the middle, up, forward from the gable
const CRATES = [[2.7, 3.7, 0, 0.9, 0.5, 1.4], [2.85, 3.55, 0.9, 1.5, 0.6, 1.25]];
const CHAIR = { x: [-2.4, -1.85], z: [3.6, 4.15], seat: 0.5, back: 1.25 };
const OPENING = { wide: 2.2, long: 2.6, rail: 0.75, steps: 5 };   // the opening at the front where the stairs come up: its width, its length (toward you, from the open side), the height of the rails beside it, the steps seen in it
const SHADOW = "light-dark(#1d1a17, #0c0f1f)";              // the figure in the mirror: black, by day and by night
const MIRRORED = { front: 2 };  // the attic in the mirror is closed at the front by a gable like the back one, this far in front of the open side

export const makeAttic = (kit) => {
  const { scene, flat, shaded, inkLine, lines, boxEdges, circleSegs, nearWall, editable, editing, house, walker, WORLD, SHADE_INK, FINE } = kit;
  const g = new THREE.Group();
  scene.add(g);
  const cx = house.stairs.top.x, south = -WORLD - AWAY, north = south - ROOM.deep, hw = ROOM.wide / 2, K = ROOM.knee, R = ROOM.ridge;
  const Z = (z) => north + z;   // forward from the gable, to a place in the world
  editable({ id: "cottage-attic", label: "The cottage's attic (it follows the cottage)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, ROOM.ridge, ROOM.deep], can: "" });   // the map editor lists it; it is moved by moving the cottage
  const near = south + (editing ? 0 : ROOM.apron), both = { side: THREE.DoubleSide };
  const quad = (pts, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    return new THREE.Mesh(geo, mat);
  };
  const run = (list, x0, y0, z0, x1, y1, z1, n) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; list.push(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, z0 + (z1 - z0) * b); } };
  // the gable's outline across, as points from left to right (x, y)
  const gable = [[-hw, 0], [hw, 0], [hw, K], [0, R], [-hw, K]];
  // its materials, made once for both attics
  const floorMat = flat("ochre-dk", both), wallMat = flat("peach", both), wallShade = shaded("peach", both), roofMat = flat("ochre-dk", both), roofShade = shaded("ochre-dk", both);
  const pale = flat("lav-lt"), shade = shaded("lav"), wood = flat("rose"), woodShade = shaded("rose");
  const holeMat = flat(SHADE_INK, both), spotMat = flat(SPOT_LIGHT, { transparent: true, opacity: SPOT.strength, depthWrite: false, side: THREE.DoubleSide });
  const ink = inkLine("ink", 1.6, { over: 0.03, wob: 0.7 }), grainInk = inkLine("ink", 0.9, { ...FINE, opacity: 0.45 });

  /* ---------- the attic, built into a group: once as it is, once more in the mirror ---------- */
  const build = (into, mirrored) => {
    const edges = [], grain = [];
    const add = (m) => { into.add(m); return m; };
    // floor, the two low walls and the two slopes of the roof
    add(quad([[cx - hw, 0, near], [cx + hw, 0, near], [cx + hw, 0, north], [cx - hw, 0, north]], floorMat));
    add(quad([[cx - hw, 0, near], [cx - hw, 0, north], [cx - hw, K, north], [cx - hw, K, near]], wallShade));
    add(quad([[cx + hw, 0, north], [cx + hw, 0, near], [cx + hw, K, near], [cx + hw, K, north]], wallMat));
    add(quad([[cx - hw, K, north], [cx, R, north], [cx, R, near], [cx - hw, K, near]], roofShade));
    add(quad([[cx, R, north], [cx + hw, K, north], [cx + hw, K, near], [cx, R, near]], roofMat));
    for (const s of [-1, 1]) {
      run(edges, cx + s * hw, 0.01, north, cx + s * hw, 0.01, near, 30);
      run(edges, cx + s * hw, K, north, cx + s * hw, K, near, 30);
    }
    run(edges, cx, R - 0.01, north, cx, R - 0.01, near, 30);
    for (let x = cx - hw + PLANK; x < cx + hw - 0.1; x += PLANK) run(grain, x, 0.01, north, x, 0.01, near, 30);
    // the rafters: from the low walls up to the ridge
    for (let z = north + RAFTERS; z < near; z += RAFTERS) { edges.push(cx - hw, K, z, cx, R, z, cx, R, z, cx + hw, K, z); grain.push(cx - hw, K, z + 0.25, cx, R, z + 0.25, cx, R, z + 0.25, cx + hw, K, z + 0.25); }
    // the gable's edges
    for (let i = 0; i < gable.length; i++) { const a = gable[i], b = gable[(i + 1) % gable.length]; edges.push(cx + a[0], a[1], north + 0.01, cx + b[0], b[1], north + 0.01); }
    // the things that stand about: blocks, pale on the side the light comes from (the left)
    const block = ([x0, x1, y0, y1, z0, z1], faces) => {
      const m = add(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), faces));
      m.position.set(cx + (x0 + x1) / 2, (y0 + y1) / 2, Z((z0 + z1) / 2));
      edges.push(...boxEdges(cx + x0, cx + x1, y0, y1, Z(z0), Z(z1)));
      return m;
    };
    const woodFaces = [woodShade, wood, wood, woodShade, wood, wood];
    block(CHEST, woodFaces);
    grain.push(cx + CHEST[0], CHEST[3] - 0.18, Z(CHEST[5]) + 0.01, cx + CHEST[1], CHEST[3] - 0.18, Z(CHEST[5]) + 0.01);   // the line of its lid
    for (const c of CRATES) { block(c, [shade, pale, pale, shade, pale, pale]); grain.push(cx + c[0], c[2], Z(c[5]) + 0.01, cx + c[1], c[3], Z(c[5]) + 0.01); }
    const [hx0, hx1] = CHAIR.x, [hz0, hz1] = CHAIR.z, L = 0.07;
    block([hx0, hx1, CHAIR.seat - 0.07, CHAIR.seat, hz0, hz1], [shade, pale, pale, shade, pale, pale]);
    for (const x of [hx0 + 0.03, hx1 - 0.03 - L]) for (const z of [hz0 + 0.03, hz1 - 0.03 - L]) block([x, x + L, 0, CHAIR.seat - 0.07, z, z + L], [shade, pale, pale, shade, pale, pale]);
    block([hx0, hx1, CHAIR.seat, CHAIR.back, hz0, hz0 + 0.07], [shade, pale, pale, shade, pale, pale]);
    // the round of light from the gable's window
    const spot = add(new THREE.Mesh(new THREE.CircleGeometry(SPOT.r, 28), spotMat));
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(cx + SPOT.x, 0.014, Z(SPOT.z));
    spot.renderOrder = -0.76;
    // the opening at the front where the stairs come up, with a rail on either side and the top steps going down in it
    const ow = OPENING.wide / 2, o0 = south - KEEP.front + 0.05, o1 = o0 + OPENING.long;
    const hole = add(quad([[cx - ow, 0.012, o1], [cx + ow, 0.012, o1], [cx + ow, 0.012, o0], [cx - ow, 0.012, o0]], holeMat));
    if (!mirrored) hole.userData.way = true;   // click it to go down
    edges.push(...boxEdges(cx - ow, cx + ow, 0.02, 0.02, o0, o1));
    for (let i = 1; i <= OPENING.steps; i++) { const z = o0 + OPENING.long * i / (OPENING.steps + 1); grain.push(cx - ow + 0.1, -0.3 * i, z, cx + ow - 0.1, -0.3 * i, z); }
    for (const s of [-1, 1]) {
      const x = cx + s * (ow + 0.05);
      edges.push(x, 0, o0, x, OPENING.rail, o0, x, OPENING.rail, o0, x, OPENING.rail, o1, x, 0, o0 + OPENING.long / 2, x, OPENING.rail, o0 + OPENING.long / 2);
    }
    // where the gable on your side stands (the one the mirror shows), behind the opening of the stairs
    if (!mirrored) add(nearWall({ x0: cx - hw, x1: cx + hw, z: south + MIRRORED.front, sides: [[[cx - hw, 0], [cx - hw, K], [cx, R], [cx + hw, K], [cx + hw, 0]]], apron: near - south - MIRRORED.front }));
    // in the mirror the attic is closed at the front by a second gable: the side the lens looks from
    if (mirrored) {
      const fz = south + MIRRORED.front, shape = new THREE.Shape(gable.map(([x, y]) => new THREE.Vector2(cx + x, y)));
      const wall = add(new THREE.Mesh(new THREE.ShapeGeometry(shape), wallMat));
      wall.position.z = fz;
      for (let i = 0; i < gable.length; i++) { const a = gable[i], b = gable[(i + 1) % gable.length]; edges.push(cx + a[0], a[1], fz - 0.01, cx + b[0], b[1], fz - 0.01); }
      for (let y = 0.5; y < R; y += 0.5) { const w = y < K ? hw : hw * (R - y) / (R - K); grain.push(cx - w, y, fz - 0.01, cx + w, y, fz - 0.01); }
    }
    into.add(lines(edges, ink), lines(grain, grainInk));
  };
  build(g, false);

  /* ---------- the gable, with the mirror's hole in it, the round window, and the mirror's frame ---------- */
  const M = MIRROR, mx0 = cx + M.x - M.wide / 2, mx1 = cx + M.x + M.wide / 2, my0 = M.low, my1 = M.low + M.tall;
  const wallShape = new THREE.Shape(gable.map(([x, y]) => new THREE.Vector2(cx + x, y)));
  wallShape.holes.push(new THREE.Path([new THREE.Vector2(mx0, my0), new THREE.Vector2(mx0, my1), new THREE.Vector2(mx1, my1), new THREE.Vector2(mx1, my0)]));
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape), wallMat);
  wall.position.z = north;
  g.add(wall);
  const front = [], fine = [];
  for (let y = 0.5; y < R; y += 0.5) {   // the boards of the gable, broken by the mirror
    const w = y < K ? hw : hw * (R - y) / (R - K);
    if (y > my0 && y < my1 + M.frame) { fine.push(cx - w, y, north + 0.01, mx0 - M.frame, y, north + 0.01, mx1 + M.frame, y, north + 0.01, cx + w, y, north + 0.01); continue; }
    fine.push(cx - w, y, north + 0.01, cx + w, y, north + 0.01);
  }
  // the round window: the sky in its glass, a cross of bars
  const pane = new THREE.Mesh(new THREE.CircleGeometry(ROUND.r, 28), flat("sky-mid", { polygonOffset: false }));
  pane.position.set(cx, ROUND.y, north + 0.012);
  g.add(pane);
  const ring = circleSegs(ROUND.r, ROUND.r, 36);
  for (let i = 0; i < ring.length; i += 3) front.push(cx + ring[i], ROUND.y + ring[i + 1], north + 0.03);
  front.push(cx - ROUND.r, ROUND.y, north + 0.03, cx + ROUND.r, ROUND.y, north + 0.03, cx, ROUND.y - ROUND.r, north + 0.03, cx, ROUND.y + ROUND.r, north + 0.03);
  // the mirror's frame: four bars of wood round the hole, standing out of the wall, and two feet
  const F = M.frame, frameFaces = [shaded("rose"), flat("rose"), flat("rose"), shaded("rose"), flat("rose"), flat("rose")];
  const bar = (x0, x1, y0, y1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, M.deep), frameFaces);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, north + M.deep / 2);
    g.add(m);
    front.push(...boxEdges(x0, x1, y0, y1, north, north + M.deep));
  };
  bar(mx0 - F, mx0, my0 - F, my1 + F); bar(mx1, mx1 + F, my0 - F, my1 + F); bar(mx0, mx1, my1, my1 + F); bar(mx0, mx1, my0 - F, my0);
  bar(mx0 - F, mx0 + F, 0, my0 - F); bar(mx1 - F, mx1 + F, 0, my0 - F);
  // the glass: a faint sheen over the hole and a few strokes of glare, so that it reads as glass and not as a doorway
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(M.wide, M.tall), flat(GLASS.color, { transparent: true, opacity: GLASS.strength, depthWrite: false }));
  glass.position.set(cx + M.x, (my0 + my1) / 2, north + 0.02);
  g.add(glass);
  const glare = [];
  for (let i = 0; i < GLASS.glare; i++) { const a = 0.15 + i * 0.12, l = 0.35 - i * 0.08; glare.push(mx0 + M.wide * a, my1 - 0.2 - i * 0.12, north + 0.03, mx0 + M.wide * (a + l), my1 - 0.2 - i * 0.12 - M.wide * l * 0.9, north + 0.03); }
  g.add(lines(front, inkLine("ink", 1.5, { over: 0.03, wob: 0.6 })), lines(fine, inkLine("ink", 0.9, { ...FINE, opacity: 0.45 })), lines(glare, inkLine("paper", 1.4, { over: 0, wob: 0.3, opacity: 0.8 })));

  /* ---------- the attic in the mirror, and who stands in it ---------- */
  const glassWorld = new THREE.Group();   // turns everything in it over front to back about the gable
  glassWorld.position.z = north;
  glassWorld.scale.z = -1;
  const inner = new THREE.Group();        // …so that what is built in it at a place of the attic shows at that place's reflection
  inner.position.z = -north;
  glassWorld.add(inner);
  g.add(glassWorld);
  if (!editing) build(inner, true);
  const black = flat(SHADOW, { side: THREE.DoubleSide, polygonOffset: false });
  let figure = null, from = [], to = [];
  // the wanderer has come up: the figure in the mirror is made afresh from it as it is now, with whatever it carries, all black
  const enter = () => {
    if (figure) inner.remove(figure);
    figure = walker.clone(true);
    from = []; to = [];
    walker.traverse(o => from.push(o));
    figure.traverse(o => to.push(o));
    for (const o of to) {
      if (!o.material) continue;
      const plain = o.isMesh && [].concat(o.material).every(m => m.isMeshBasicMaterial);
      if (plain) o.material = black; else o.userData.hidden = true;   // its ink lines, outlines and the lantern's rays are left out: it is all one black
    }
    inner.add(figure);
  };
  // every frame: each part of the figure stands and moves as the wanderer's own part does
  const mimic = () => {
    if (!figure || from.length !== to.length) return;
    for (let i = 0; i < from.length; i++) {
      const a = from[i], b = to[i];
      b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale);
      b.visible = a.visible && !b.userData.hidden;
    }
  };

  return {
    group: g,
    meshes: g.children.filter(m => m.userData.way),   // the opening the stairs come up through: click it to go down
    obstacles: [{ box: { minX: cx + CHEST[0], maxX: cx + CHEST[1], minZ: Z(CHEST[4]), maxZ: Z(CHEST[5]) } }, { box: { minX: cx + CRATES[0][0], maxX: cx + CRATES[0][1], minZ: Z(CRATES[0][4]), maxZ: Z(CRATES[0][5]) } }, { box: { minX: cx + CHAIR.x[0], maxX: cx + CHAIR.x[1], minZ: Z(CHAIR.z[0]), maxZ: Z(CHAIR.z[1]) } }, { box: { minX: cx + M.x - M.wide / 2 - 0.3, maxX: cx + M.x + M.wide / 2 + 0.3, minZ: north, maxZ: north + 0.4 } }],
    // the ground the walker may stand on, where it comes up, and where it rises from (down the stairs, out of sight)
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 1.8),
    wings: new THREE.Vector3(cx, 0, south + OPENING.long - 0.2),
    wide: OPENING.wide / 2,   // the way down reaches only across the opening, not the whole front
    // how far down the stairs the wanderer is at a spot in the opening (it rises out of it, and goes down into it)
    sink: (at) => -1.6 * THREE.MathUtils.clamp((at.z - (south - KEEP.front)) / OPENING.long, 0, 1),
    enter,
    frame: () => { if (g.visible) mimic(); },
  };
};
