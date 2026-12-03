/* ------------------------------------------------------------------
   RABBIT — the white rabbit and its tree.
   Off to the left of the avenue sits a white rabbit. Come too close and
   it hops a little further toward an old hollow trunk; follow it long
   enough and it slips inside. The trunk always stands in the same place.
   (The rabbit's own shape lives in characters.js.)
------------------------------------------------------------------- */
import * as THREE from "three";
import { makeRabbit } from "./characters.js";

export const makeRabbitAndTree = (kit) => {
  const { scene, pen, flat, shaded, hollow, figure, inkLine, lines, clip, sinks, boxEdges, groundPoly, hull, shadowMat, SUN, FINE, progress, reduceMotion, placed } = kit;
  const TREE = { x: -430, z: -380, w: 2.6, h: 3.8 };   // ~95 s walk from where the rabbit sits
  const BUNNY_START = { x: -75, z: -12 };
  const SHY = 7.5;          // how close you can get before it runs
  const HOP_AWAY = 11;      // how far it runs each time
  const BUNNY_SPEED = 9;

  const tree = (() => {
    // the trunk is built around its own middle and then set down, so layout.js can move, turn or resize it
    const { w, h } = TREE, x = 0, z = 0, x0 = -w / 2, x1 = w / 2, z0 = -w / 2, z1 = w / 2, at = placed("rabbit-tree");
    const g = new THREE.Group();
    g.position.set(TREE.x + at.dx, 0, TREE.z + at.dz);
    g.rotation.y = at.rot;
    g.scale.set(at.sx, at.sy, at.sz);
    scene.add(g);
    g.updateMatrixWorld();
    const world = (px, py, pz) => new THREE.Vector3(px, py, pz).applyMatrix4(g.matrixWorld);
    // faces: +x, -x, top, bottom, front (+z), back — lit from the left like the stones
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [shaded("lav"), flat("ochre-dk"), flat("ochre"), flat("lav"), flat("ochre-dk"), flat("ochre-dk")]);
    mesh.position.set(x, h / 2, z);
    g.add(mesh);
    // the dark hollow at the foot of the trunk, facing you
    const hole = new THREE.Shape();
    hole.moveTo(-0.5, 0); hole.lineTo(-0.5, 0.55); hole.absarc(0, 0.55, 0.5, Math.PI, 0, true); hole.lineTo(0.5, 0); hole.lineTo(-0.5, 0);
    const holeMesh = new THREE.Mesh(new THREE.ShapeGeometry(hole, 16), hollow("lav", { polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    holeMesh.position.set(x + 0.15, 0, z1 + 0.01);
    g.add(holeMesh);
    const segs = boxEdges(x0, x1, 0, h, z0, z1), bark = [];
    const hp = hole.getPoints(16);
    for (let i = 0; i < hp.length - 1; i++) segs.push(x + 0.15 + hp[i].x, hp[i].y, z1 + 0.02, x + 0.15 + hp[i + 1].x, hp[i + 1].y, z1 + 0.02);
    // bark lines, a broken top and two bare branch stubs
    bark.push(x0 + 0.45, 1.5, z1 + 0.02, x0 + 0.45, 3.2, z1 + 0.02, x1 - 0.4, 1.9, z1 + 0.02, x1 - 0.4, 3.5, z1 + 0.02, x0 + 1.1, 2.3, z1 + 0.02, x0 + 1.1, 3.0, z1 + 0.02);
    segs.push(x0, h, z1, x0 + 0.5, h + 0.45, z1, x0 + 0.5, h + 0.45, z1, x0 + 0.9, h, z1, x0 + 1.4, h, z1, x0 + 1.8, h + 0.3, z1, x0 + 1.8, h + 0.3, z1, x1, h, z1);
    segs.push(x0, h - 0.9, z, x0 - 1.1, h + 0.2, z, x0 - 0.7, h - 0.2, z, x0 - 0.9, h + 0.5, z);
    segs.push(x1, h - 1.4, z, x1 + 0.9, h - 0.5, z, x1 + 0.9, h - 0.5, z, x1 + 1.2, h - 0.6, z);
    // roots spreading on the ground
    segs.push(x0, 0.02, z1, x0 - 0.7, 0.02, z1 + 0.5, x1, 0.02, z1, x1 + 0.6, 0.02, z1 + 0.6, x1, 0.02, z0, x1 + 0.8, 0.02, z0 - 0.3);
    g.add(lines(segs, inkLine("ink")), lines(bark, inkLine("ink", 1.2, FINE)));
    clip(g);
    const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], base = corners.map(([bx, bz]) => { const p = world(bx, 0, bz); return [p.x, p.z]; });
    const shadow = groundPoly(hull([...base, ...corners.map(([bx, bz]) => { const p = world(bx, h, bz); return [p.x + p.y * SUN[0], p.z + p.y * SUN[1]]; })]), shadowMat);
    scene.add(shadow);
    const bx = base.map(p => p[0]), bz = base.map(p => p[1]);
    sinks(g, Math.max(...bz), [shadow]);   // it goes into the ground before the lens would cut it open
    const obj = { tree: true, mesh, box: { minX: Math.min(...bx), maxX: Math.max(...bx), minZ: Math.min(...bz), maxZ: Math.max(...bz) }, top: world(x, h + 0.6, z), door: world(x + 0.15, 0, z1 + 0.5) };
    obj.editable = { id: "rabbit-tree", label: "Hollow trunk (the rabbit's)", group: "Places", x: g.position.x, z: g.position.z, rot: at.rot, size: [w * at.sx, h * at.sy, w * at.sz], can: "move turn size" };
    mesh.userData.tree = obj;
    return obj;
  })();

  const bunny = (() => {
    const rabbit = makeRabbit({ flat: figure, reduceMotion });
    const g = new THREE.Group(), art = rabbit.group;
    g.add(art);
    for (const m of rabbit.solids) if (!(m.geometry.parameters.radius < 0.03)) pen.shell(m);   // every part but the eyes and nose gets an outline
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), flat("ochre-dk", { transparent: true, opacity: 0.7, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.scale.set(1.3, 0.55, 1); sh.position.set(0.12, 0.02, 0.05);
    sh.renderOrder = -0.8;
    g.add(sh);
    const start = placed("rabbit");   // layout.js may have moved where it first sits
    g.position.set(BUNNY_START.x + start.dx, 0, BUNNY_START.z + start.dz);
    const home = { x: g.position.x, z: g.position.z };
    g.scale.setScalar(1.15);
    scene.add(g);
    const b = { g, art, sh, rabbit, home, target: null, hop: 0, face: 1, state: "sit", gone: 0 };
    // where it was last time: still sitting somewhere on the trail, or already inside the trunk
    if (progress.bunny) {
      if (progress.bunny.state === "gone") { b.state = "gone"; g.visible = false; }
      else if (Number.isFinite(progress.bunny.x) && Number.isFinite(progress.bunny.z)) g.position.set(progress.bunny.x, 0, progress.bunny.z);
    }
    return b;
  })();

  // every frame; you: where the walker stands
  const moveBunny = (dt, t, you) => {
    const b = bunny;
    if (b.state === "gone") return;
    const p = b.g.position, toTree = new THREE.Vector3(tree.door.x - p.x, 0, tree.door.z - p.z);
    if (b.state === "sit") {
      // idle: a small twitch now and then
      b.art.position.y = 0;
      b.rabbit.update(dt, t, false, 0, 0, b.hop);
      const near = Math.hypot(you.x - p.x, you.z - p.z) < SHY;
      if (near) {
        const d = toTree.length();
        b.target = d <= HOP_AWAY + 1.5 ? tree.door.clone() : p.clone().addScaledVector(toTree.normalize(), HOP_AWAY);
        b.state = "run";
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
      b.sh.scale.set(1.3 * (1 - arc * 0.3), 0.55 * (1 - arc * 0.3), 1);
      if (d <= 0.02) {
        b.art.position.y = 0;
        const atDoor = Math.hypot(p.x - tree.door.x, p.z - tree.door.z) < 0.05;
        b.state = atDoor ? "enter" : "sit";
      }
      return;
    }
    if (b.state === "enter") {
      // into the hollow: it shrinks into the dark and is gone
      b.gone += dt / 0.6;
      const k = Math.min(1, b.gone);
      p.z = tree.door.z - k * 0.7;
      b.g.scale.setScalar(1.15 * (1 - k));
      if (k >= 1) { b.state = "gone"; b.g.visible = false; }
    }
  };

  const editables = [tree.editable, { id: "rabbit", label: "Rabbit (where it first sits)", group: "Places", x: bunny.home.x, z: bunny.home.z, rot: 0, size: [1.4, 1.2, 1.4], can: "move" }];
  return { tree, bunny, move: moveBunny, editables };
};
