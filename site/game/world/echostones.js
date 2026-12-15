/* Three meetings with a reflection. In the first street a two-leaf gate,
   in the next a falling span, in the last a pair of tall singing towers.
   All have the two little cloaks cut into the same stone. */
import * as THREE from "three";
import { makeMemory } from "./memory.js";

const BRONZE = "light-dark(#a6543d, #d88c72)";   // cold metal
const GOLD = "light-dark(#f3b33b, #ffdb71)";     // a note that has an answer
const BLUE = "light-dark(#426e75, #80cccd)";     // the remembered side of a mark
const STREET = [0, -13, -28];   // thresholds measured from the harbour origin
const SIZE = { side: 4.25, back: 4.58, fork: 2.85, bell: 1.06, jump: 0.94 };   // stroke positions, approach and tilt
export const GAP = { x: 3.65, z: -16.9, w: 4, d: 4.8 };    // a real opening through the planks
const CHANGE = { opening: 1.1, swing: 0.8, cut: 2.1 };  // gate seconds, bell seconds, foreground cut
const TAU = Math.PI * 2;

export const makeEchoStones = (kit, group, { solid, timber, coat, point, bounds, meshes, own, block, cast }) => {
  const { lines, inkLine, circleSegs, reduceMotion, editing } = kit;
  const memory = makeMemory(kit, group), spots = new Map(), controls = [];
  const edge = inkLine("ink", 1.66, { over: 0, wob: 0.23 }), pale = inkLine("ochre", 1.65), brass = inkLine(GOLD, 2.25);
  const target = (id, x, z, y, w, h, d, aimZ = z) => {
    const m = solid(new THREE.BoxGeometry(w, h, d), x, y, z, coat("ink"));
    m.visible = false;
    m.userData.port = id;
    meshes.push(m);
    spots.set(id, point(x, aimZ));
    return m;
  };
  const disc = (x, z, r, name, y = 0.058) => {
    const m = solid(new THREE.CylinderGeometry(r, r, 0.06, 32), x, y, z, coat(name));
    const o = lines(circleSegs(r, r, 36), edge);
    o.rotation.x = -Math.PI / 2;
    o.position.y = 0.035;
    m.add(o);
    return m;
  };
  const cut = (x, y, z, pts, pen = edge) => {
    const line = lines(pts, pen);
    line.position.set(x, y, z);
    group.add(line);
    return line;
  };
  const led = (x, z, r) => disc(x, z, r, "lav", 0.11);
  const memoryStone = (x, z, i) => {
    disc(x, z, 1.45, "peach");
    const lamp = led(x, z, 1.24);
    // Two cloaked heads on an upright tablet just beyond the mark.
    const board = timber(x, 0.76, z - 1.23, 1.84, 1.44, 0.34, BLUE);
    for (const dx of [-0.32, 0.32]) {
      const cloak = [-0.25, 0, 0, -0.07, 0.54, 0, 0.07, 0.54, 0, 0.25, 0, 0, 0.25, 0, 0, -0.25, 0, 0];
      const mark = lines([...cloak, ...circleSegs(0.15, 0.15, 16, 0, 0.73)], dx < 0 ? pale : brass);
      mark.position.set(dx, -0.42, 0.19);
      board.add(mark);
    }
    cast(board);
    block(x, z - 1.23, 1.77, 0.3);
    target("stone" + i, x, z - 0.74, 0.74, 2.56, 1.62, 2.65, z);
    return { lamp, board };
  };
  const bell = (x, z, i, side) => {
    const tower = new THREE.Group(), tall = i === 2, h = tall ? 4.8 : 2.94;
    tower.position.set(x, 0, z - SIZE.bell);
    group.add(tower);
    const piece = (x, y, w, height, d, colour) => {
      const m = timber(x, y, 0, w, height, d, colour);
      tower.add(m);
    };
    for (const s of [-1, 1]) {
      piece(s * 1.08, h / 2, 0.24, h, 0.37, "lav-lt");
      piece(s * 1.08, 0.31, 0.45, 0.62, 0.55, "rose");
    }
    piece(0, h, 2.78, 0.3, 0.55, "peach");
    if (tall) {
      const roof = solid(new THREE.ConeGeometry(1.95, 1.93, 4), 0, h + 1.12, 0, coat(BLUE));
      roof.rotation.y = Math.PI / 4;
      tower.add(roof);
      const rib = lines([-1.38, h + 0.15, 1.38, 0, h + 2.09, 0, 0, h + 2.09, 0, 1.38, h + 0.15, 1.38, -1.38, h + 0.15, 1.38, 1.38, h + 0.15, 1.38], edge);
      tower.add(rib);
    }
    cast(tower);
    const hanger = new THREE.Group();
    hanger.position.y = h - 0.18;
    tower.add(hanger);
    const profile = [[0, 0], [0.2, 0], [0.49, -0.29], [0.59, -1.04], [0.84, -1.3], [0.84, -1.44]];
    const metal = solid(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 20), 0, 0, 0, coat(BRONZE));
    hanger.add(metal);
    const skirt = [];
    for (const s of [-1, 1]) for (let j = 1; j < profile.length; j++) for (const k of [j - 1, j]) skirt.push(s * profile[k][0], profile[k][1], 0.07);
    hanger.add(lines(skirt, edge));
    const rim = lines(circleSegs(0.85, 0.85, 24), edge);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = -1.44;
    hanger.add(rim);
    const clapper = solid(new THREE.SphereGeometry(0.16, 12, 8), 0, -1.49, 0, coat("ochre-dk"));
    hanger.add(clapper);
    const sign = lines(circleSegs(0.26, 0.26, side < 0 ? 20 : 4), pale);
    sign.position.set(0, -0.72, 0.64);
    hanger.add(sign);
    cast(hanger);
    const pad = disc(x, z, 1.04, "lav-lt");
    const ring = lines(circleSegs(0.78, 0.78, side < 0 ? 28 : 4), edge);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.042;
    pad.add(ring);
    block(x, z - SIZE.bell, 2.46, 0.34);
    const name = "bell" + i + (side < 0 ? "w" : "e");
    const hit = target(name, x, z - 0.82, h / 2, 2.78, h + 0.3, 1.86, z);
    const b = { name, hit, tower, hanger, metal, pad, age: 2, side };
    controls.push(b);
    return b;
  };
  const courts = STREET.map((z, i) => {
    const stone = memoryStone(0, z + SIZE.back, i), bells = [bell(-SIZE.side, z, i, -1)];
    if (i !== 1) bells.push(bell(SIZE.side, z, i, 1));
    const forks = [];
    for (const b of bells) {
      const x = b.side * SIZE.side;
      for (let j = 1; j < 5; j++) {
        const k = j / 5;
        disc(x * k, z + SIZE.back * (1 - k), 0.095, BLUE);
      }
      if (i === 2) {
        const fx = b.side * SIZE.fork, fz = z + 2.52;
        const f = led(fx, fz, 0.81);
        const ring = lines(circleSegs(0.59, 0.59, b.side < 0 ? 24 : 4), pale);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.046;
        f.add(ring);
        target(b.side < 0 ? "low" : "high", fx, fz, 0.15, 1.74, 0.38, 1.74);
        forks.push(f);
      }
    }
    return { stone, bells, forks, z, start: z + SIZE.back };
  });
  // A barrier is removed from the same obstacle list the walker uses.
  const gate = (x, z, w, d) => {
    const bar = { box: bounds(x, z, w, d) };
    return blocked => {
      const at = own.indexOf(bar);
      if (blocked && at === -1) own.push(bar);
      if (!blocked && at >= 0) own.splice(at, 1);
    };
  };
  const bolt = gate(0, -4.5, 6.46, 0.32), latch = gate(GAP.x, GAP.z, GAP.w, GAP.d);
  const leaves = [], pillars = [];
  for (const s of [-1, 1]) {
    const x = s * 3.32;
    const post = timber(x, 1.45, -4.5, 0.44, 2.9, 0.53, "lav-lt");
    cast(post);
    pillars.push(post);
    block(x, -4.5, 0.45, 0.5);
    const leaf = new THREE.Group();
    leaf.position.set(x, 0, -4.5);
    group.add(leaf);
    for (const y of [0.34, 1.99]) leaf.add(timber(-s * 1.58, y, 0, 3.16, 0.19, 0.19, BRONZE));
    for (let j = 0; j < 6; j++) leaf.add(timber(-s * (0.25 + 0.5 * j), 1.2, 0, 0.12, 2.04, 0.16, "peach"));
    cast(leaf);
    leaves.push(leaf);
  }
  // A raised counterweight makes the narrow bridge lie flat. Its far catch
  // holds it down after a safe crossing, even if a new path is recorded.
  const span = new THREE.Group();
  span.position.set(GAP.x, 0.04, GAP.z - GAP.d / 2);
  group.add(span);
  for (let j = 0; j < 8; j++) span.add(timber(0, -0.08, (j + 0.5) * GAP.d / 8, GAP.w - 0.08, 0.22, GAP.d / 8 - 0.04, j % 3 === 0 ? GOLD : "lav-lt"));
  const spanShade = cast(span);
  const catchAt = GAP.z - GAP.d / 2 - 1.32;
  target("pin", GAP.x, catchAt, 0.18, 2.56, 0.49, 2.54);
  const pin = led(GAP.x, catchAt, 1.22);
  const ring = cut(GAP.x, 0.16, catchAt, circleSegs(0.9, 0.9, 28), pale);
  ring.rotation.x = -Math.PI / 2;
  const chain = [];
  for (let x = -3; x <= 3; x += 0.43) chain.push(x, 0.063, -13, x + 0.27, 0.063, -13);
  group.add(lines(chain, brass));
  let open = 0, down = 0, first = true;
  const draw = (dt, player, state, active) => {
    const { scores, trace } = state;
    const raised = !!(scores & 1), held = !!(scores & 2) || trace?.row === 1 && memory.settled();
    const next = (k, yes) => first || reduceMotion ? Number(yes) : THREE.MathUtils.clamp(k + (yes ? dt : -dt) / CHANGE.opening, 0, 1);
    open = next(open, raised);
    down = next(down, held);
    bolt(open < 1);
    latch(down < 1);
    first = false;
    const near = editing ? 1 : THREE.MathUtils.smoothstep(player.z + 4.5, -4.1, -1.6);
    for (const post of pillars) {
      post.scale.y = near;
      post.position.y = near * 1.45;
      post.visible = near > 0;
    }
    for (const leaf of leaves) {
      leaf.scale.y = near * (1 - open * 0.96);
      leaf.visible = near > 0;
    }
    span.rotation.x = SIZE.jump * (down - 1);
    spanShade.visible = down < 1;    // once flat, the bridge is part of the floor
    pin.material = coat(held ? GOLD : BLUE);
    for (const [i, row] of courts.entries()) {
      const done = scores & (1 << i);
      row.stone.lamp.material = coat(done ? GOLD : active === i ? BLUE : "lav");
      const size = editing ? 1 : THREE.MathUtils.smoothstep(player.z - row.start, -3.2, -1.6);
      row.stone.board.scale.y = size;
      row.stone.board.position.y = size * 0.76;
      row.stone.board.visible = size > 0;
      for (const b of row.bells) {
        const answering = trace?.row === i && trace.side === b.side && memory.settled();
        b.age += dt;
        const k = Math.min(1, b.age / CHANGE.swing);
        b.hanger.rotation.z = reduceMotion ? 0 : 0.52 * Math.sin(TAU * k) * (1 - k);
        b.metal.material = coat(k < 1 || answering || done ? GOLD : BRONZE);
        b.pad.material = coat(answering || done ? GOLD : "lav-lt");
        const height = editing ? 1 : THREE.MathUtils.smoothstep(player.z - row.z, -CHANGE.cut, -0.46);
        b.tower.scale.y = Math.max(0.01, height);
        b.tower.visible = height > 0;
        b.hit.userData.off = height < 0.3;
      }
    }
  };
  return { memory, courts, controls, spots, draw, pinZ: catchAt, lowered: () => down === 1,
    light: (index, lit) => { courts[2].forks[index].material = coat(lit ? GOLD : BLUE); } };
};
