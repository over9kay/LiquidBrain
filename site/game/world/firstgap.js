/* ------------------------------------------------------------------
   FIRST GAP — the first room of the Lamp Well's east wing, where the
   lantern's shadow is first walked on.

   A bare room of cut blocks. Across its floor, from wall to wall,
   runs a black gap, too wide to step over. On the near side stands a
   short stone, and a few steps before it a ring is let into the
   floor. A small plate beside the ring shows a staff standing in a
   ring.

   Carried, the lantern throws the stone's shadow wherever its carrier
   goes, and the shadow is only a shadow. Set down in the ring (click
   the ring), the lantern stands still, and the stone's shadow lies
   across the gap as a pale hatched slab with a firm rim: now it
   carries. Walk over it. On the far side a square slab lies in the
   floor; step on it and a bridge of stone slides out across the gap,
   for good. Then the lantern can be fetched (click it) and carried
   over.

   The rules are in scene.js, "the Lamp Well": what a click on a ring
   or on the lantern does, and that nobody leaves a room in which the
   lantern stands. This file draws the room, works out the shadow from
   where the flame is, and says where the gap can be crossed.

   The doorway in the back wall is still walled up: the rest of the
   east wing is not built yet. The pale patch on the floor is the way
   back to the well. It is bare: plain shapes and the joints of the
   stone, to judge the room by. It follows the well.
------------------------------------------------------------------- */
import * as THREE from "three";
import { STONE, WAY, makeLampKit } from "./lampkit.js";

/* tweak freely */
const AWAY = { east: 46, north: 6 };   // where the room lies from the doorway that leads to it: this far east, and its open side this far north (the rock between is not drawn)
const ROOM = { wide: 12, deep: 17, tall: 8, apron: 30 };   // the room: its width, its depth, the height of its walls, and how far the floor and walls run on toward you past the last step you can take
const KEEP = { side: 0.8, back: 0.8, front: 0.6 };   // how far the walker keeps from the side walls, from the back wall, and from the way back
const GAP = { from: 7.2, to: 11.2, deep: 7 };        // the gap: where it begins and ends (how far north of the room's open side), and how far down its walls are drawn
const RING_AT = { x: 0, far: 4 };                    // the ring in the floor: across from the middle, and how far north of the open side
const WAKE = { x: -1.1, z: 0.6 };                    // where the wanderer wakes beside the lantern in that ring: this far to its side and toward you
const POST = { x: 0, far: 6.2, wide: 1.2, thick: 0.5, tall: 2 };   // the short stone whose shadow is the bridge: where it stands, its width, its thickness, its height (lower than the lantern's flame, or its shadow would have no end)
const SLAB = { x: -2.9, far: 13.2, size: 1.4, rise: 0.07, near: 0.8 };   // the slab on the far side that sends the stone bridge out: where it lies, its size, how far it stands out of the floor until it is stepped on, and how near its middle a step counts
const BRIDGE = { x: 3.4, wide: 2.1, thick: 0.4, over: 0.3, time: 2.8 };   // the stone bridge: across from the middle, its width, its thickness, how far it rests on the near side, and the seconds it takes to slide out
const PLATE = { x: -2.4, far: 3.3, wide: 1.1, tall: 0.95, thick: 0.22 };   // the plate beside the ring: where it stands, and its size
// the shadow: how far from the flame it is drawn at most (units), how wide the part over the gap must be to carry (units),
// how strongly it lies on the floor, how strongly the slab over the gap shows while it carries, and while it does not (the lantern is carried)
const SHADOW = { reach: 12, carries: 1.4, floor: 0.5, firm: 0.95, loose: 0.3 };
const LOOK = 0.7;                // how much the lens looks down here (0..1; lookDown in lens.js), so that the gap lies open in the picture
const SHADOW_SLAB = "light-dark(#9aa6d4, #8e9dd6)";   // the shadow over the gap: pale, the plain's dark shadow turned over

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// the part of a flat shape ([x, z] corners, in order) that lies north of a line (z <= at), or south of it
const cut = (poly, at, north) => {
  const out = [], inside = (p) => (north ? p[1] <= at : p[1] >= at);
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) { const k = (at - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * k, at]); }
  }
  return out;
};

export const makeFirstGap = (kit) => {
  const { scene, flat, shaded, inkLine, lines, boxEdges, circleSegs, hull, exitLight, editable, editing, reduceMotion, progress, pen, sounds, door, lantern } = kit;
  const { quad, seamInk, courses, doorSegs, ring: floorRing } = makeLampKit(kit);
  const g = new THREE.Group();
  scene.add(g);
  const cx = door.at.x + AWAY.east, south = door.at.z - AWAY.north, north = south - ROOM.deep, hw = ROOM.wide / 2, H = ROOM.tall, f = 0.02;
  const zs = south - GAP.from, zn = south - GAP.to;   // the gap's near edge and its far edge
  editable({ id: "first-gap", label: "Lamp Well, east wing: the first gap (it follows the quarry)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, H, ROOM.deep], can: "" });   // lists it in the local map editor

  /* ---------- the room: two floors with the gap between them, the walls, and the joints of the blocks ---------- */
  const near = south + (editing ? 0 : ROOM.apron), both = { side: THREE.DoubleSide }, floor = flat(STONE.floor, both), side = flat(STONE.side, both);
  g.add(quad([[cx - hw, 0, near], [cx + hw, 0, near], [cx + hw, 0, zs], [cx - hw, 0, zs]], floor));
  g.add(quad([[cx - hw, 0, zn], [cx + hw, 0, zn], [cx + hw, 0, north], [cx - hw, 0, north]], floor));
  g.add(quad([[cx - hw, 0, north], [cx + hw, 0, north], [cx + hw, H, north], [cx - hw, H, north]], flat(STONE.back, both)));
  g.add(quad([[cx - hw, -GAP.deep, zn], [cx + hw, -GAP.deep, zn], [cx + hw, 0, zn], [cx - hw, 0, zn]], flat(STONE.deep, both)));   // the gap's far wall, going down
  for (const s of [-1, 1]) g.add(quad([[cx + s * hw, -GAP.deep, near], [cx + s * hw, -GAP.deep, north], [cx + s * hw, H, north], [cx + s * hw, H, near]], side));
  const seams = seamInk(), joints = [cx - hw, f, north + f, cx + hw, f, north + f, ...courses([cx - hw, north], [cx + hw, north], H, { out: [0, f] })], firm = [];
  for (const s of [-1, 1]) {
    joints.push(cx + s * hw, f, south, cx + s * hw, f, zs, cx + s * hw, f, zn, cx + s * hw, f, north, cx + s * hw, 0, north + f, cx + s * hw, H, north + f);
    joints.push(...courses([cx + s * hw, south], [cx + s * hw, north], H, { out: [-s * f, 0], seed: 2 }));
    firm.push(cx + s * hw - s * f, 0, zs, cx + s * hw - s * f, -GAP.deep, zs, cx + s * hw - s * f, 0, zn, cx + s * hw - s * f, -GAP.deep, zn);
  }
  joints.push(...courses([cx - hw, zn], [cx + hw, zn], GAP.deep, { y0: -GAP.deep, out: [0, f], seed: 3 }));
  firm.push(cx - hw, f, zs, cx + hw, f, zs, cx - hw, f, zn, cx + hw, f, zn);   // the gap's two edges

  // the doorway in the back wall, still walled up: its outline, and the blocks that fill it
  const shut = doorSegs(1), walled = new THREE.Group();
  walled.position.set(cx, 0, north + f * 2);
  walled.add(lines([...shut, -1.15, 1.1, 0, 1.15, 1.1, 0, -1.15, 2.2, 0, 1.15, 2.2, 0, -1.15, 3.3, 0, 1.15, 3.3, 0, 0.3, 0, 0, 0.3, 1.1, 0, -0.4, 1.1, 0, -0.4, 2.2, 0, 0.2, 2.2, 0, 0.2, 3.3, 0], inkLine(STONE.carve, 1.6, { over: 0, wob: 0.5, opacity: 0.4 })));
  g.add(walled);

  /* ---------- the ring, the short stone, and the plate that shows what the ring is for ---------- */
  const ringZ = south - RING_AT.far, ring = floorRing([cx + RING_AT.x, ringZ], 0);
  g.add(ring.group);
  const block = [flat(STONE.block), flat(STONE.side), flat(STONE.block), flat(STONE.block), flat(STONE.block), flat(STONE.back)];   // lit all round by a lamp that is carried round it; its far side a step darker
  const P = POST, px = cx + P.x, pz = south - P.far, post = new THREE.Mesh(new THREE.BoxGeometry(P.wide, P.tall, P.thick), block);
  post.position.set(px, P.tall / 2, pz);
  g.add(post);
  firm.push(...boxEdges(px - P.wide / 2, px + P.wide / 2, 0, P.tall, pz - P.thick / 2, pz + P.thick / 2));
  const T = PLATE, tx = cx + T.x, tz = south - T.far, plate = new THREE.Mesh(new THREE.BoxGeometry(T.wide, T.tall, T.thick), block);
  plate.position.set(tx, T.tall / 2, tz);
  g.add(plate);
  firm.push(...boxEdges(tx - T.wide / 2, tx + T.wide / 2, 0, T.tall, tz - T.thick / 2, tz + T.thick / 2));
  // its picture, cut into the face turned toward you: a ring lying on the ground, a staff standing in it, the lantern on its arm
  const picture = [...circleSegs(0.26, 0.08, 14, 0, 0.2), 0, 0.2, 0, 0, 0.78, 0, 0, 0.76, 0, 0.16, 0.76, 0, 0.1, 0.56, 0, 0.22, 0.56, 0, 0.22, 0.56, 0, 0.22, 0.72, 0, 0.22, 0.72, 0, 0.1, 0.72, 0, 0.1, 0.72, 0, 0.1, 0.56, 0, 0.3, 0.72, 0, 0.36, 0.78, 0, 0.32, 0.64, 0, 0.4, 0.64, 0, 0.3, 0.56, 0, 0.36, 0.5, 0];
  const carved = lines(picture, inkLine(STONE.drawn, 1.5, { over: 0, wob: 0.3, opacity: 0.85 }));
  carved.position.set(tx - 0.12, 0, tz + T.thick / 2 + f);
  g.add(carved);

  /* ---------- the slab on the far side, and the stone bridge it sends out ---------- */
  const S = SLAB, sx = cx + S.x, sz = south - S.far, slab = new THREE.Group();
  slab.position.set(sx, 0, sz);
  slab.add(new THREE.Mesh(new THREE.BoxGeometry(S.size, S.rise, S.size), flat(STONE.block)), lines(boxEdges(-S.size / 2, S.size / 2, -S.rise / 2, S.rise / 2, -S.size / 2, S.size / 2), inkLine(STONE.drawn, 1.6, { over: 0, wob: 0.4, opacity: 0.7 })));
  g.add(slab);
  const B = BRIDGE, bx = cx + B.x, long = GAP.to - GAP.from + B.over, bridge = new THREE.Group();
  bridge.add(new THREE.Mesh(new THREE.BoxGeometry(B.wide, B.thick, long), [flat(STONE.side), flat(STONE.side), flat(STONE.block), flat(STONE.side), flat(STONE.back), flat(STONE.back)]));
  bridge.add(lines(boxEdges(-B.wide / 2, B.wide / 2, -B.thick / 2, B.thick / 2, -long / 2, long / 2), inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.7 })));
  // what of it is still in the far wall is not drawn: only what has come out over the gap
  const outOnly = [new THREE.Plane(new THREE.Vector3(0, 0, 1), -zn)];
  bridge.traverse(o => { for (const m of [].concat(o.material || [])) m.clippingPlanes = outOnly; });
  g.add(bridge);
  let out = progress.well && progress.well.gap ? 1 : 0, sliding = false;   // how far the bridge is out (0..1), and whether it is on its way
  const setBridge = () => {
    // it comes out of the far wall of the gap, just under the floor, until it rests on the near edge
    bridge.position.set(bx, -B.thick / 2 - 0.012, zn - long / 2 + smooth(out) * long - 0.02);
    slab.position.y = S.rise / 2 * (1 - Math.min(1, out * 6)) + 0.012;   // the slab goes down under the foot
  };
  setBridge();

  /* ---------- the shadow of the short stone, as the lantern's flame throws it ---------- */
  // three flat pieces, made anew whenever the flame has moved: on the near floor, over the gap, on the far floor
  const piece = (mat, y, order) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.position.y = y; m.renderOrder = order; m.visible = false; g.add(m); return m; };
  const onFloor = { transparent: true, opacity: SHADOW.floor, depthWrite: false, side: THREE.DoubleSide, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const lying = [piece(flat(STONE.dark, onFloor), 0.024, -0.7), piece(flat(STONE.dark, onFloor), 0.024, -0.7)];
  const overMat = shaded(SHADOW_SLAB, { transparent: true, opacity: SHADOW.loose, depthWrite: false, side: THREE.DoubleSide, polygonOffset: false });
  const over = piece(overMat, 0.004, -0.7);
  const rimInk = inkLine(STONE.drawn, 2.2, { over: 0, wob: 0.4, opacity: 0 });
  const rim = lines([0, 0, 0, 0.1, 0, 0], rimInk, { sub: 0 });
  rim.position.y = 0.02;
  g.add(rim);
  const fill = (m, poly) => {
    m.visible = poly.length >= 3;
    if (!m.visible) return;
    const pos = [], index = [];
    for (const [x, z] of poly) pos.push(x, 0, z);
    for (let i = 1; i < poly.length - 1; i++) index.push(0, i + 1, i);
    m.geometry.dispose();
    m.geometry = new THREE.BufferGeometry();
    m.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    m.geometry.setIndex(index);
  };
  let carries = null;      // where the shadow carries just now: [from, to] across the room (x), or null
  let last = "";           // the flame's place the shadow was last worked out for
  const shadow = (here, set) => {
    const F = lantern.lamps[0].at, key = here ? `${F.x.toFixed(2)} ${F.y.toFixed(2)} ${F.z.toFixed(2)} ${set}` : "";
    if (key === last) return;
    last = key;
    carries = null;
    if (!here || F.y < 0.3) { for (const m of [...lying, over]) m.visible = false; rimInk.opacity = 0; return; }
    // every corner of the stone's top, carried along the flame's ray down to the floor (never further than the shadow reaches)
    const pts = [];
    for (const sxn of [-1, 1]) for (const szn of [-1, 1]) {
      const x = px + sxn * P.wide / 2, z = pz + szn * P.thick / 2, k = F.y / Math.max(0.08, F.y - P.tall);
      let dx = (x - F.x) * k, dz = (z - F.z) * k;
      const d = Math.hypot(dx, dz);
      if (d > SHADOW.reach) { dx *= SHADOW.reach / d; dz *= SHADOW.reach / d; }
      pts.push([x, z], [F.x + dx, F.z + dz]);
    }
    const whole = hull(pts), south0 = cut(whole, zs, false), bridgeOver = cut(cut(whole, zs, true), zn, false), north0 = cut(whole, zn, true);
    fill(lying[0], south0);
    fill(lying[1], north0);
    fill(over, bridgeOver);
    // it carries only while the lantern stands in the ring, and only if it reaches all the way over and is wide enough
    const at = (z) => { const xs = bridgeOver.filter(p => Math.abs(p[1] - z) < 1e-6).map(p => p[0]); return xs.length >= 2 ? [Math.min(...xs), Math.max(...xs)] : null; };
    const a = at(zs), b = at(zn);
    if (set && a && b && Math.min(a[1], b[1]) - Math.max(a[0], b[0]) >= SHADOW.carries) carries = [Math.max(a[0], b[0]), Math.min(a[1], b[1])];
    overMat.opacity = carries ? SHADOW.firm : SHADOW.loose;
    rimInk.opacity = carries ? 0.95 : 0;
    if (carries) { const segs = []; bridgeOver.forEach((p, i) => { const q = bridgeOver[(i + 1) % bridgeOver.length]; segs.push(p[0], 0, p[1], q[0], 0, q[1]); }); pen.setSegs(rim, segs); }
  };

  /* ---------- where the gap can be crossed ---------- */
  // the gap is three blocks in the walker's way (walking.js): what is left of it beside the shadow that carries and the stone bridge
  const blocks = [{ box: {} }, { box: {} }, { box: {} }];
  const lay = () => {
    const ways = [];
    if (carries) ways.push(carries);
    if (out >= 1) ways.push([bx - B.wide / 2, bx + B.wide / 2]);
    ways.sort((p, q) => p[0] - q[0]);
    let from = cx - hw - 1, i = 0;
    for (const [w0, w1] of [...ways, [cx + hw + 1, 0]]) {
      if (w0 > from) Object.assign(blocks[i++].box, { minX: from, maxX: w0, minZ: zn, maxZ: zs });
      from = Math.max(from, w1);
    }
    for (; i < blocks.length; i++) Object.assign(blocks[i].box, { minX: cx, maxX: cx, minZ: south + 900, maxZ: south + 900 });   // not needed: set aside, far from every way
  };
  lay();

  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY.color, strength: WAY.strength });
  g.add(exit.group);
  g.add(lines(joints, seams.ink), lines(firm, inkLine(STONE.carve, 1.6, { over: 0.02, wob: 0.6, opacity: 0.6 })));

  return {
    group: g,
    meshes: [exit.mesh, ring.hit],   // what can be clicked here: the way back, and the ring (the lantern that stands in it is the lantern's own)
    obstacles: blocks,
    dark: true,                      // in the rock: dark whatever the hour (scene.js)
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 2),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    wide: WAY.wide / 2,
    // the lantern's light lies only where there is a floor: none of it over the gap
    cut: [new THREE.Plane(new THREE.Vector3(0, 0, 1), -zs), new THREE.Plane(new THREE.Vector3(0, 0, -1), zn)],
    // the rings that take the lantern's staff: where each is, that the lantern hangs on its north side (toward the stone),
    // and where the wanderer wakes beside it
    rings: [{ at: new THREE.Vector3(cx + RING_AT.x, 0, ringZ), north: true, wake: new THREE.Vector3(cx + RING_AT.x + WAKE.x, 0, ringZ + WAKE.z) }],
    down: () => LOOK,
    bridged: () => out >= 1,
    // every frame, while you are in it. here: the lantern is in this room; set: it stands in the ring; walker: where the wanderer is
    frame: (dt, t, here, set, walker) => {
      if (!g.visible) return;
      exit.frame(t);
      seams.lit(here ? lantern.light().power : 0);
      ring.frame(t, here && !set);
      shadow(here, set);
      // a step on the slab sends the stone bridge out, for good
      if (!sliding && out < 1 && walker && Math.hypot(walker.x - sx, walker.z - sz) < S.near) {
        sliding = true;
        progress.well = { ...progress.well, gap: true };
        sounds.grind();
      }
      if (sliding) { out = reduceMotion ? 1 : Math.min(1, out + dt / B.time); if (out >= 1) sliding = false; setBridge(); }
      lay();
    },
  };
};
