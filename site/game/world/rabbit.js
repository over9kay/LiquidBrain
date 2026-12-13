/* ------------------------------------------------------------------
   RABBIT — the white rabbit and its tree.
   Off to the left of the avenue sits a white rabbit. While it waits it
   hops about a little, never far from its spot. Come too close and
   it hops a little further toward an old hollow trunk; follow it long
   enough and it runs into the hole at the trunk's foot.
   (The rabbit's own shape lives in characters.js.)

   The trunk is what is left of a big old tree: a broad stump with a
   broken top, one dead bough, roots, and a dark hole. It is grown from
   curves like the plants of the plain (flora.js lends its drawing
   tools) and is a flat cut-out that faces you, like the dry tree.
   Something glints in the dark of the hole until it has been taken out
   (scene.js: the pocket watch).
------------------------------------------------------------------- */
import * as THREE from "three";
import { makeRabbit } from "../characters.js";
import { draw } from "./flora.js";

/* tweak freely */
const TREE = { x: -430, z: -380 };   // where the trunk stands in the code (the map editor moves it from here)
const TRUNK = {
  size: 1.2,             // how big it is drawn (1 = a stump a little over three units tall)
  wide: 4.4,             // the room it takes from root tip to root tip, for the map editor's frame (before size)
  tall: 4.2,             // and up to its highest splinter
  body: 1.0,             // half its width where the walker cannot pass
  deep: [0.4, 0.1],      // the room it takes for the walker: behind it and in front of it (little in front, so you can kneel at the hole)
  edge: 1.9,             // the pen for its outline, in pixels at full weight
  twig: 2.5,             // the brush for the dead bough's curl and twigs (it starts this thick and runs out fine)
  fine: 1.1,             // the pen for creases, roots and shade marks
  leaf: 1.2,             // the pen for the outlines of its few leaves
};
const HOLE = { x: 0.1, wide: 1.1, tall: 1.05 };   // the hole at its foot: where its middle is, its width, its height
const DOOR = 0.6;        // the rabbit runs to a spot this far in front of the hole, then in
const BARK = "light-dark(#dccdb0, #5d5985)";       // dry wood, the same as the dry tree in the south
const BARK_SHADE = "light-dark(#c3b092, #4a4672)"; // its side away from the light, and the inside seen through the broken top
const DARK = "light-dark(#6a5e74, #1c1a31)";       // the dark of the hole (the pen hatches across it)
const LEAF = "light-dark(#8fbf7a, #4f8a7c)";       // the plants' fresh green
const GLINT = { color: "light-dark(#f2c14e, #ffc24d)", at: [0.02, 0.4], size: 0.11, pace: 2.2, width: 1.5 };   // what glints in the hole: its colour, where (measured from the hole's middle at the ground), how big, how fast it twinkles, its pen
const BUNNY_START = { x: -75, z: -12 };
const SHY = 7.5;          // how close you can get before it runs
const HOP_AWAY = 11;      // how far it runs each time
const BUNNY_SPEED = 9;    // how fast it runs, in units a second
const ROAM = { far: 2.4, wait: [2.5, 7], hops: 3, hop: 0.5, high: 0.13, speed: 2.6 };   // while it waits it hops about a little: how far from its spot at most, how many seconds it sits between two goes (from, to), how many hops a go has at most, how long and how high a hop is, how fast it goes
const BUNNY_SIZE = 1.15;  // how big the rabbit is drawn
const ENTER = { time: 0.5, far: 1.5, small: 0.8, hop: 0.16 };   // into the hole: how long the last hop takes, how far it carries, how small the rabbit makes itself, how high it hops

export const makeRabbitAndTree = (kit) => {
  const { scene, pen, flat, hollow, figure, inkLine, lines, clip, sinks, cast, figureShadow, progress, reduceMotion, placed, put, editable } = kit;

  const tree = (() => {
    const { curve, heading, curl, limb, almond, ring } = draw;
    // the trunk is drawn around the middle of its foot and then set down, so layout.js can move or resize it
    const g = new THREE.Group();
    g.position.set(TREE.x, 0, TREE.z);
    g.scale.setScalar(TRUNK.size);
    scene.add(g);
    put(g, "rabbit-tree", { label: "Hollow trunk (the rabbit's)", size: [TRUNK.wide * TRUNK.size, TRUNK.tall * TRUNK.size, 1.2], can: "move size", flat: true });   // the map editor lists it
    const world = (px, py, pz) => new THREE.Vector3(px, py, pz).applyMatrix4(g.matrixWorld);
    const loop = (pts, z = 0) => pts.flatMap((a, i) => { const b = pts[(i + 1) % pts.length]; return [a[0], a[1], z, b[0], b[1], z]; });
    const chain = (pts, z = 0) => pts.slice(0, -1).flatMap((a, i) => [a[0], a[1], z, pts[i + 1][0], pts[i + 1][1], z]);
    const meshOf = (outlines, mat, z) => {
      const pos = [];
      for (const o of outlines) for (const tri of THREE.ShapeUtils.triangulateShape(o.map(([x, y]) => new THREE.Vector2(x, y)), [])) for (const i of tri) pos.push(o[i][0], o[i][1], z);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      return new THREE.Mesh(geo, mat);
    };
    const edges = [], twigs = [], fine = [];
    const UP = 0.008;   // a line lies this far in front of the shape it belongs to

    // the stump: it stands on a wide foot, narrows, leans a little, and ends in splinters where the tree broke off
    const left = curve([[-1.5, 0], [-1.02, 0.3], [-0.84, 1.1], [-0.93, 2.1], [-0.78, 3.0]]);
    const right = curve([[0.74, 2.55], [0.93, 1.8], [0.84, 1.0], [1.08, 0.32], [1.6, 0]]);
    const splinters = [[-0.6, 3.55], [-0.42, 3.1], [-0.2, 3.95], [-0.02, 3.25], [0.2, 3.5], [0.36, 2.9], [0.58, 3.12]];
    const body = [...left, ...splinters, ...right];
    // what is seen of its far wall through the broken top: it shows that the stump is hollow
    const inside = [[-0.7, 2.9], [-0.5, 3.35], [-0.3, 3.2], [-0.08, 3.6], [0.14, 3.3], [0.34, 3.4], [0.5, 3.05], [0.7, 2.7]];
    // its side away from the light is a tone darker, so it reads as round
    const shade = [...right, ...curve([[1.02, 0], [0.6, 0.5], [0.42, 1.3], [0.5, 2.1], [0.36, 2.9]]), [0.58, 3.12]];
    // the dead bough: it leaves the stump on the right, bends upward and ends in a dry curl
    const bough = curve([[0.8, 1.95], [1.45, 2.3], [1.85, 2.95], [1.8, 3.6]]), tip = bough[bough.length - 1];
    twigs.push(...chain([tip, ...curl(tip, heading(bough, bough.length - 1), 0.3, 1.3, 1)], UP));
    const fork = bough[Math.floor(bough.length * 0.55)], twig = curve([fork, [fork[0] + 0.5, fork[1] + 0.12], [fork[0] + 0.85, fork[1] + 0.5]]), twigTip = twig[twig.length - 1];
    twigs.push(...chain([...twig, ...curl(twigTip, heading(twig, twig.length - 1), 0.15, 1.2, -1)], UP));
    // a stub on the left where another bough once was; a sprig of leaves has come out of it
    const stub = curve([[-0.86, 1.55], [-1.22, 1.66], [-1.42, 1.9]]), stubTip = stub[stub.length - 1];
    const leaves = [1.7, 2.6, 0.95].map((dir, i) => almond(stubTip, dir, 0.44 - i * 0.06, 0.19, 0.2));
    // two roots that reach out along the ground to either side
    const roots = [curve([[-0.95, 0.42], [-1.55, 0.2], [-2.15, 0]]), curve([[1.0, 0.4], [1.7, 0.22], [2.2, 0]])];

    const bark = meshOf([body, limb(bough, 0.36, 0.07), limb(stub, 0.3, 0.16), ...roots.map(r => limb(r, 0.5, 0.04))], flat(BARK, { side: THREE.DoubleSide }), 0);
    bark.userData.tree = true;   // what the pointer hits
    g.add(meshOf([inside], flat(BARK_SHADE, { side: THREE.DoubleSide }), -0.02), bark, meshOf([shade], flat(BARK_SHADE, { side: THREE.DoubleSide }), 0.004));
    edges.push(...loop(inside, -0.02 + UP), ...chain(left, UP), ...chain([left[left.length - 1], ...splinters, right[0]], UP), ...chain(right, UP));
    edges.push(...chain(limb(bough, 0.36, 0.07), UP), ...chain(limb(stub, 0.3, 0.16), UP), ...roots.flatMap(r => chain(limb(r, 0.5, 0.04), UP)));

    // the hole at its foot: an arch that is not quite even, with a lip of bark around it
    const hx = HOLE.x, hw = HOLE.wide / 2, hh = HOLE.tall;
    const arch = curve([[hx - hw * 0.84, 0], [hx - hw, hh * 0.45], [hx - hw * 0.5, hh * 0.95], [hx + hw * 0.3, hh], [hx + hw * 0.92, hh * 0.55], [hx + hw, 0]]);
    g.add(meshOf([arch], hollow(DARK, { side: THREE.DoubleSide, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 0.006));
    edges.push(...chain(arch, 0.006 + UP));
    fine.push(...chain(curve([[hx - hw * 1.2, 0.1], [hx - hw * 1.28, hh * 0.55], [hx - hw * 0.6, hh * 1.14], [hx + hw * 0.4, hh * 1.2]]), UP));

    // creases down the bark, a knot, cracks below the splinters, and shade marks on the side away from the light
    fine.push(...chain(curve([[-0.55, 1.35], [-0.62, 2.0], [-0.5, 2.75]]), UP), ...chain(curve([[-0.18, 1.5], [-0.26, 2.2], [-0.12, 3.0]]), UP), ...chain(curve([[0.22, 1.45], [0.14, 2.0], [0.24, 2.6]]), UP));
    fine.push(...chain([[-0.42, 3.1], [-0.4, 2.7]], UP), ...chain([[0.36, 2.9], [0.4, 2.55]], UP), ...loop(ring(-0.36, 2.3, 0.1, 10), UP));
    for (let i = 3; i < right.length - 5; i += 3) { const p = right[i]; fine.push(...chain([[p[0] - 0.34, p[1] + 0.09], [p[0] - 0.06, p[1] - 0.1]], UP)); }
    // roots that grip the ground toward you, and a few dashes of sand before the hole
    for (const [x, reach, out] of [[-0.8, -0.7, 0.55], [0.95, 0.75, 0.5], [-0.3, -0.25, 0.75]]) fine.push(x, 0.02, 0.1, x + reach, 0.02, out);
    fine.push(hx - 0.5, 0.02, 0.3, hx - 0.15, 0.02, 0.38, hx + 0.1, 0.02, 0.42, hx + 0.5, 0.02, 0.33);

    g.add(lines(edges, inkLine("ink", TRUNK.edge, { over: 0, wob: 0.6 })), lines(twigs, inkLine("ink", TRUNK.twig, { over: 0, wob: 0.4, taper: 0.82 })),
      lines(fine, inkLine("ink", TRUNK.fine, { over: 0.02, wob: 0.6, breaks: 0.3, opacity: 0.8 })));
    g.add(meshOf(leaves, flat(LEAF, { side: THREE.DoubleSide }), 0.012), lines(leaves.flatMap(l => loop(l, 0.012 + UP)), inkLine("ink", TRUNK.leaf, { over: 0, wob: 0.3 }), { sub: 0 }));

    // what glints in the dark of the hole, until it is taken out: a small four-pointed star
    const s = GLINT.size, gx = hx + GLINT.at[0], gy = GLINT.at[1];
    const glintInk = inkLine(GLINT.color, GLINT.width, { over: 0, wob: 0.2 });
    const glint = lines([gx - s, gy, 0, gx + s, gy, 0, gx, gy - s, 0, gx, gy + s, 0, gx - s * 0.4, gy - s * 0.4, 0, gx + s * 0.4, gy + s * 0.4, 0, gx - s * 0.4, gy + s * 0.4, 0, gx + s * 0.4, gy - s * 0.4, 0], glintInk);
    glint.position.z = 0.03;
    glint.visible = !progress.watch;
    g.add(glint);

    clip(g);
    // its shadow follows the sun: the stump and its bough laid down on the ground
    const high = [...left, ...splinters, ...right, ...bough, tip].filter((_, i) => i % 3 === 0);
    const shadow = cast([[-TRUNK.body, 0, -0.3], [TRUNK.body, 0, -0.3], [TRUNK.body, 0, 0.3], [-TRUNK.body, 0, 0.3], ...high.map(([x, y]) => [x, y, 0])].map(([x, y, z]) => world(x, y, z).toArray()), { flat: [world(0, 0, 0).x, world(0, 0, 0).z] });
    scene.add(shadow);
    const a = world(-TRUNK.body, 0, -TRUNK.deep[0]), b = world(TRUNK.body, 0, TRUNK.deep[1]);
    const box = { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) };
    sinks(g, box.maxZ, [shadow]);   // it goes into the ground before the lens would cut it open
    return {
      tree: true, mesh: bark, box,
      door: world(hx, 0, DOOR),    // where the rabbit stops before it runs in
      hole: world(hx, 0, 0),       // the hole itself, at the ground
      // the glint in the hole: gone once the watch is taken out; it twinkles, and holds still for those who asked for less motion
      emptied: () => { glint.visible = false; },
      frame: (t) => { glintInk.opacity = reduceMotion ? 0.9 : 0.6 + 0.35 * Math.sin(t * GLINT.pace); },
    };
  })();

  const bunny = (() => {
    const rabbit = makeRabbit({ flat: figure, reduceMotion });
    const g = new THREE.Group(), art = rabbit.group;
    g.add(art);
    for (const m of rabbit.solids) if (!(m.geometry.parameters.radius < 0.03)) pen.shell(m);   // every part but the eyes and nose gets an outline
    const start = placed("rabbit");   // layout.js may have moved where it first sits
    g.position.set(BUNNY_START.x + start.dx, 0, BUNNY_START.z + start.dz);
    const home = { x: g.position.x, z: g.position.z };
    g.scale.setScalar(BUNNY_SIZE);
    scene.add(g);
    figureShadow(rabbit.solids, g.position);   // its shadow has its own shape, and hops as it hops
    const b = { g, art, rabbit, home, target: null, hop: 0, face: 1, state: "sit", gone: 0, spot: null, stroll: null, wait: ROAM.wait[0] };
    // where it was last time: still sitting somewhere on the trail, or already inside the trunk
    if (progress.bunny) {
      if (progress.bunny.state === "gone") { b.state = "gone"; g.visible = false; }
      else if (Number.isFinite(progress.bunny.x) && Number.isFinite(progress.bunny.z)) g.position.set(progress.bunny.x, 0, progress.bunny.z);
    }
    b.spot = g.position.clone();   // the spot it waits at, and hops about near
    return b;
  })();

  // every frame; you: where the walker stands
  const moveBunny = (dt, t, you) => {
    const b = bunny;
    if (b.state === "gone" || b.away) return;
    const p = b.g.position, toTree = new THREE.Vector3(tree.door.x - p.x, 0, tree.door.z - p.z);
    if (b.state === "sit") {
      const near = Math.hypot(you.x - p.x, you.z - p.z) < SHY;
      if (near) {
        const d = toTree.length();
        b.target = d <= HOP_AWAY + 1.5 ? tree.door.clone() : p.clone().addScaledVector(toTree.normalize(), HOP_AWAY);
        b.state = "run";
        b.stroll = null;
        b.hop = 0;
        return;
      }
      if (b.stroll) {
        // a few small hops to another place near its spot
        const dx = b.stroll.x - p.x, dz = b.stroll.z - p.z, d = Math.hypot(dx, dz), stepLen = Math.min(d, ROAM.speed * dt);
        b.rabbit.update(dt, t, true, dx, dz, b.hop);
        if (d > 0.02) { p.x += (dx / d) * stepLen; p.z += (dz / d) * stepLen; }
        b.hop += stepLen * Math.PI / ROAM.hop;
        b.art.position.y = Math.abs(Math.sin(b.hop)) * ROAM.high;
        if (d <= 0.02) { b.stroll = null; b.hop = 0; b.wait = ROAM.wait[0] + Math.random() * (ROAM.wait[1] - ROAM.wait[0]); }
        return;
      }
      // sitting: a small twitch now and then (characters.js), and after a while it hops on a little.
      // For those who asked for less motion it stays where it sits
      b.art.position.y = 0;
      b.rabbit.update(dt, t, false, 0, 0, b.hop);
      if (!reduceMotion && (b.wait -= dt) <= 0) {
        // somewhere within reach of its spot, a whole number of hops away
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * ROAM.far, dx = b.spot.x + Math.cos(a) * r - p.x, dz = b.spot.z + Math.sin(a) * r - p.z, d = Math.hypot(dx, dz);
        const hops = Math.min(1 + Math.floor(Math.random() * ROAM.hops), Math.floor(d / ROAM.hop));
        if (hops > 0) b.stroll = new THREE.Vector3(p.x + dx / d * hops * ROAM.hop, 0, p.z + dz / d * hops * ROAM.hop);
        else b.wait = 0.5;
      }
      return;
    }
    if (b.state === "run") {
      const dx = b.target.x - p.x, dz = b.target.z - p.z, d = Math.hypot(dx, dz);
      b.rabbit.update(dt, t, true, dx, dz, b.hop);
      const stepLen = Math.min(d, BUNNY_SPEED * dt);
      if (d > 0.02) { p.x += (dx / d) * stepLen; p.z += (dz / d) * stepLen; }
      b.hop += stepLen * 2.4;
      const arc = Math.abs(Math.sin(b.hop));
      b.art.position.y = arc * 0.35;
      if (d <= 0.02) {
        b.art.position.y = 0;
        b.hop = 0;
        const atDoor = Math.hypot(p.x - tree.door.x, p.z - tree.door.z) < 0.05;
        b.state = atDoor ? "enter" : "sit";
        b.spot.copy(p);   // it waits here now
        b.wait = ROAM.wait[0];
      }
      return;
    }
    if (b.state === "enter") {
      // into the hole: one last low hop, ears laid back, through the opening and into the dark behind it
      if (!b.from) b.from = p.clone();
      b.gone += dt / ENTER.time;
      const k = Math.min(1, b.gone), dx = tree.hole.x - b.from.x, dz = tree.hole.z - b.from.z, d = Math.hypot(dx, dz) || 1;
      p.x = b.from.x + dx / d * ENTER.far * k;
      p.z = b.from.z + dz / d * ENTER.far * k;
      b.hop += dt * Math.PI / ENTER.time;
      b.rabbit.update(dt, t, true, dx, dz, b.hop);
      b.art.position.y = Math.sin(Math.PI * k) * ENTER.hop;
      b.g.scale.setScalar(BUNNY_SIZE * (1 - (1 - ENTER.small) * k));
      if (k >= 1) { b.state = "gone"; b.g.visible = false; }
    }
  };

  editable({ id: "rabbit", label: "Rabbit (where it first sits)", x: bunny.home.x, z: bunny.home.z, size: [1.4, 1.2, 1.4], can: "move" });   // lists it in the local map editor
  // not there in this time (under water, the fourth time): it is not drawn and does not move; afterwards it sits where it sat
  const hide = (yes) => { bunny.away = yes; bunny.g.visible = !yes && bunny.state !== "gone"; };
  return { tree, bunny, move: moveBunny, frame: tree.frame, hide };
};
