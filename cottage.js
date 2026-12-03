/* ------------------------------------------------------------------
   COTTAGE — a weathered two-storey wooden house out on the plain,
   east of the avenue: plank walls on a stone base, a rusty tin roof,
   a chimney, a door up a few stone steps, and a broken fence leaning
   against the side.
------------------------------------------------------------------- */
import * as THREE from "three";

export const makeCottage = (kit) => {
  const { scene, flat, shaded, hollow, inkLine, lines, clip, boxEdges, groundPoly, hull, shadowMat, SUN, placed } = kit;
  const COTTAGE = { x: 240, z: -160 }; // well off to the right: out of sight when you arrive
  const cottage = (() => {
    const g = new THREE.Group(), at = placed("cottage");   // layout.js may have moved, turned or resized it
    g.position.set(COTTAGE.x + at.dx, 0, COTTAGE.z + at.dz);
    g.rotation.y = at.rot;
    g.scale.set(at.sx, at.sy, at.sz);
    scene.add(g);
    g.updateMatrixWorld();
    const world = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld);   // a point of the house, out on the plain
    const W = 6, D = 5, BASE = 1.3, WALL = 6.4, RIDGE = 9.2, x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2;
    // faces: +x, -x, top, bottom, front (+z), back. Light from the left: -x and front are lighter
    const wood = new THREE.Mesh(new THREE.BoxGeometry(W, WALL - BASE, D), [shaded("lav"), flat("lav-lt"), flat("lav-lt"), flat("lav"), flat("peach"), flat("peach")]);
    wood.position.y = BASE + (WALL - BASE) / 2;
    const stone = new THREE.Mesh(new THREE.BoxGeometry(W, BASE, D), [shaded("lav"), flat("lav"), flat("lav"), flat("lav"), flat("lav-lt"), flat("lav-lt")]);
    stone.position.y = BASE / 2;
    // roof: a gable with the ridge running left–right, slopes facing you and away
    const gable = new THREE.Shape([new THREE.Vector2(z0 - 0.35, 0), new THREE.Vector2(z1 + 0.35, 0), new THREE.Vector2(0, RIDGE - WALL)]);
    const roofGeo = new THREE.ExtrudeGeometry(gable, { depth: W + 0.5, bevelEnabled: false });
    const roof = new THREE.Mesh(roofGeo, [shaded("lav-lt"), flat("rose")]);   // the gable end turned from the light is hatched
    roof.rotation.y = -Math.PI / 2;               // shape x → world z, extrusion → world -x
    roof.position.set(x1 + 0.25, WALL, 0);
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.7), [shaded("lav"), flat("lav-lt"), flat("lav-lt"), flat("lav"), flat("lav-lt"), flat("lav-lt")]);
    chimney.position.set(0.6, RIDGE + 0.2, -0.3);
    const steps = [];
    for (let i = 0; i < 3; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(1.6 - i * 0.2, BASE / 3 * (i + 1), 0.55), [shaded("lav"), flat("lav-lt"), flat("lav-lt"), flat("lav"), flat("lav-lt"), flat("lav-lt")]);
      st.position.set(-0.7, (BASE / 3 * (i + 1)) / 2, z1 + 1.55 - i * 0.55);
      steps.push(st);
    }
    g.add(wood, stone, roof, chimney, ...steps);
    for (const m of [wood, stone, roof, chimney, ...steps]) m.userData.cottage = true;

    // front details sit in clear layers so nothing fights for the same depth (that made them flicker):
    // wall at z1, plank lines +0.03, window panes and door +0.06, their frames +0.1
    // three pens: the firm outline (segs), a thin broken one for planks and tin (fine), a steady one for frames (frames)
    const f = z1 + 0.03, fp = z1 + 0.06, fl = z1 + 0.1, segs = [], fine = [], frames = [];
    const box = (a, b, c, d, e, h) => segs.push(...boxEdges(a, b, c, d, e, h));
    const ex0 = x0 - 0.25, ex1 = x1 + 0.25, ez0 = z0 - 0.35, ez1 = z1 + 0.35, ry = RIDGE;
    box(x0, x1, 0, BASE, z0, z1);
    box(x0, x1, BASE, WALL, z0, z1);
    box(0.25, 0.95, RIDGE - 0.6, RIDGE + 1.0, -0.65, 0.05);
    steps.forEach(st => { const p = st.position, sz = st.geometry.parameters; box(p.x - sz.width / 2, p.x + sz.width / 2, 0, sz.height, p.z - sz.depth / 2, p.z + sz.depth / 2); });
    // roof outline: eaves, ridge and gable ends
    segs.push(ex0, WALL, ez1, ex1, WALL, ez1, ex0, WALL, ez0, ex1, WALL, ez0, ex0, ry, 0, ex1, ry, 0);
    for (const ex of [ex0, ex1]) segs.push(ex, WALL, ez1, ex, ry, 0, ex, WALL, ez0, ex, ry, 0, ex, WALL, ez0, ex, WALL, ez1);
    // corrugated tin: lines running down the front slope
    for (let x = ex0 + 0.35; x < ex1; x += 0.42) fine.push(x, ry - 0.04, 0.02, x, WALL + 0.04, ez1 - 0.02);
    // planks on the wooden walls (front and left side)
    for (let y = BASE + 0.42; y < WALL - 0.1; y += 0.42) fine.push(x0, y, f, x1, y, f, x0 - 0.03, y, z0, x0 - 0.03, y, z1);
    // windows: two upstairs, one below, one in the left side; a door up the steps
    const win = (cx, cy, w, h) => {
      frames.push(cx - w / 2, cy - h / 2, fl, cx + w / 2, cy - h / 2, fl, cx + w / 2, cy - h / 2, fl, cx + w / 2, cy + h / 2, fl,
        cx + w / 2, cy + h / 2, fl, cx - w / 2, cy + h / 2, fl, cx - w / 2, cy + h / 2, fl, cx - w / 2, cy - h / 2, fl,
        cx, cy - h / 2, fl, cx, cy + h / 2, fl, cx - w / 2, cy, fl, cx + w / 2, cy, fl);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat("paper", { polygonOffset: false }));
      pane.position.set(cx, cy, fp);
      g.add(pane);
    };
    win(-1.85, 4.3, 1.0, 1.25);
    win(1.4, 4.3, 1.4, 1.25);
    win(1.4, 0.65, 0.9, 0.7);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.9), hollow("lav", { polygonOffset: false }));
    door.position.set(-0.6, BASE + 0.95, fp);
    g.add(door);
    frames.push(-1.025, BASE, fl, -1.025, BASE + 1.9, fl, -1.025, BASE + 1.9, fl, -0.175, BASE + 1.9, fl, -0.175, BASE + 1.9, fl, -0.175, BASE, fl);
    // side window on the left wall
    const sw = x0 - 0.08;
    frames.push(sw, 3.7, -0.5, sw, 3.7, 0.5, sw, 3.7, 0.5, sw, 4.9, 0.5, sw, 4.9, 0.5, sw, 4.9, -0.5, sw, 4.9, -0.5, sw, 3.7, -0.5, sw, 4.3, -0.5, sw, 4.3, 0.5);
    // a broken fence section leaning on the right side
    for (let i = 0; i < 4; i++) segs.push(x1 + 0.3 + i * 0.35, 0, z1 - 0.2 - i * 0.6, x1 + 0.05 + i * 0.35, 1.5, z1 - 0.5 - i * 0.6);
    segs.push(x1 + 0.2, 0.4, z1 - 0.25, x1 + 1.3, 0.4, z1 - 2.1, x1 + 0.15, 1.1, z1 - 0.4, x1 + 1.2, 1.1, z1 - 2.3);
    g.add(lines(segs, inkLine("ink")), lines(fine, inkLine("ink", 0.9, { over: 0.03, wob: 0.8, breaks: 0.45 })), lines(frames, inkLine("ink", 1.5, { over: 0.04, wob: 0.6 })));
    clip(g);
    // long shadow falling right
    const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], base = corners.map(([x, z]) => { const p = world(x, 0, z); return [p.x, p.z]; });
    scene.add(groundPoly(hull([...base, ...corners.map(([x, z]) => { const p = world(x, RIDGE, z); return [p.x + p.y * SUN[0], p.z + p.y * SUN[1]]; })]), shadowMat));
    // what you can't walk through: the house, its steps and the fence, wherever they were put
    const feet = [[x0 - 0.3, z0], [x1 + 1.4, z0], [x1 + 1.4, z1 + 1.9], [x0 - 0.3, z1 + 1.9]].map(([x, z]) => world(x, 0, z));
    return {
      meshes: [wood, stone, roof, chimney, ...steps],
      box: { minX: Math.min(...feet.map(p => p.x)), maxX: Math.max(...feet.map(p => p.x)), minZ: Math.min(...feet.map(p => p.z)), maxZ: Math.max(...feet.map(p => p.z)) },
      top: world(0, RIDGE + 1.6, 0),
      front: world(-2.4, 0, z1 + 3.2),
      editables: [{ id: "cottage", label: "Cottage", group: "Places", x: g.position.x, z: g.position.z, rot: at.rot, size: [W * at.sx, RIDGE * at.sy, D * at.sz], can: "move turn size" }],
    };
  })();
  return cottage;   // { meshes, box, top, front }
};
