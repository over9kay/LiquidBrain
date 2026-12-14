/* ------------------------------------------------------------------
   COTTAGE — a weathered two-storey wooden house out on the plain,
   east of the avenue: plank walls on a stone base, a rusty tin roof,
   a chimney, a door up a few stone steps, and a broken fence leaning
   against the side.

   Its door is shut until it is unlocked with the key that lies before
   the house (world/key.js); then it swings open and stays open.

   By day it stands shut and quiet. At dusk a lamp is lit upstairs:
   the panes turn warm, their light lies on the ground in front, and
   a line of smoke climbs from the chimney.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const LAMP = "#ffcf75";          // the lit panes at night
const CURTAIN = "#f0a44c";       // the curtain in the wide window, seen against the lamp
const CELLAR = "#2f3d70";        // the cellar window at night: no lamp down there, only the night sky in the glass
const LAMP_LIT = [0.3, 0.42];    // the lamp is lit while the dusk passes between these (0 = day, 1 = night)
const LAMP_REACH = 11;           // from how far the lit windows light whoever walks up to the house
const SPILL = "#ffd27a";         // the light the windows throw on the ground…
const SPILL_STRENGTH = 0.8;      // …and how strong it is at full night (0 = none, 1 = solid)
// the shape a window throws: it begins `near` in front of its wall and ends `far` out, and is `widen` times the window's width at either end.
// The front ones lean away from the middle of the house by `fan`; the side one leans toward you by `lean`, or it would be no more than a streak.
const SPILL_FRONT = { near: 0.7, far: 6.2, widen: [1.0, 2.6], fan: 0.5 };
const SPILL_SIDE = { near: 0.3, far: 3.8, widen: [1.4, 3.0], lean: 0.9 };
const SPILL_GROW = 1.5;          // the further panes of light are drawn longer than the near ones, as thrown light is (1 = all alike)
const SPILL_BAR = 0.07;          // the cross the glazing bars leave in it, as a share of the window
// the line of smoke: how tall, how far it leans east, how wide it curls, how many curls, how fast they rise (units a second), how firmly it is drawn,
// and the pieces it is drawn in (from where to where, as shares of its height): the pen lifts between them
const DOOR_OPEN = 1.95;         // how far the door swings out when it is unlocked, in radians
const DOOR_TIME = 2.2;         // seconds it takes to swing open
const SMOKE_WIND = [0.6, 1.7];   // the smoke leans with the wind: this many times SMOKE.lean in still air, and in the hardest gust
const BLOCK = 1.2;               // turned on the map, the house is stood in for by boxes no bigger than this for the walker to go round (see `blocks` below)
const NEW = { wall: "rose", end: "peach", tin: "lav", trim: "lav-lt", board: 0.16 };   // the fresh timber, gable, roof, pale trim and width of its boards
const SMOKE = { height: 5.2, lean: 1.5, curl: 0.4, waves: 1.7, speed: 0.45, strength: 0.85, pieces: [[0, 0.4], [0.47, 0.74], [0.82, 1]] };

export const makeCottage = (kit) => {
  const { scene, pen, token, flat, shaded, hollow, inkLine, lines, clip, sinks, boxEdges, cast, SHADE_INK, reduceMotion, put, wind, progress } = kit;
  const COTTAGE = { x: 240, z: -160 }; // well off to the right: out of sight when you arrive
  const cottage = (() => {
    const g = new THREE.Group();
    g.position.set(COTTAGE.x, 0, COTTAGE.z);
    scene.add(g);
    put(g, "cottage", { label: "Cottage", size: [6, 9.2, 5] });   // layout.js may have moved, turned or resized it; the map editor lists it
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
    // windows: two upstairs, one below, one in the left side; a door up the steps.
    // The upstairs room is lived in: its panes (front and side) and the curtain are one shape that turns from paper to lamplight at dusk;
    // the cellar window stays dark. Each lit window also throws its shape on the ground.
    const glassPos = [], glassRole = [], spillPos = [], dashes = [];
    const quad = (list, a, b, c, d) => list.push(...a, ...b, ...c, ...a, ...c, ...d);
    // a lit window in a wall: its two bottom corners, its height, which way the wall faces (x, z), the shape of its light and how far that leans along the wall
    const light = (c0, c1, h, [nx, nz], S, lean) => {
      quad(glassPos, c0, c1, [c1[0], c1[1] + h, c1[2]], [c0[0], c0[1] + h, c0[2]]);
      glassRole.push(0, 0, 0, 0, 0, 0);
      // the light on the ground, drawn rather than worked out: the window laid down in front of its wall, widening as it goes.
      // u: 0..1 across the window, w: 0..1 up it (the top of the window falls furthest out)
      const mx = (c0[0] + c1[0]) / 2, mz = (c0[2] + c1[2]) / 2, ax = c1[0] - c0[0], az = c1[2] - c0[2], wide = Math.hypot(ax, az);
      const on = (u, w) => { const e = Math.pow(w, SPILL_GROW), d = S.near + (S.far - S.near) * e, a = (u - 0.5) * (S.widen[0] + (S.widen[1] - S.widen[0]) * e) + lean * e / wide; return [mx + nx * d + ax * a, 0.03, mz + nz * d + az * a]; };
      // four panes of light, the cross of the bars left dark between them
      const lo = 0.5 - SPILL_BAR / 2, hi = 0.5 + SPILL_BAR / 2;
      for (const [u0, u1] of [[0, lo], [hi, 1]]) for (const [w0, w1] of [[0, lo], [hi, 1]]) quad(spillPos, on(u0, w0), on(u1, w0), on(u1, w1), on(u0, w1));
      // where it ends, a few short strokes carry it on, like the rim of a patch of lamplight
      for (let i = 0; i < 4; i++) { const u = 0.08 + i * 0.28, w0 = 1.05 + (i % 2) * 0.03; dashes.push(...on(u, w0), ...on(u, w0 + 0.07 + ((i * 7) % 3) * 0.025)); }
    };
    const win = (cx, cy, w, h, lived) => {
      frames.push(cx - w / 2, cy - h / 2, fl, cx + w / 2, cy - h / 2, fl, cx + w / 2, cy - h / 2, fl, cx + w / 2, cy + h / 2, fl,
        cx + w / 2, cy + h / 2, fl, cx - w / 2, cy + h / 2, fl, cx - w / 2, cy + h / 2, fl, cx - w / 2, cy - h / 2, fl,
        cx, cy - h / 2, fl, cx, cy + h / 2, fl, cx - w / 2, cy, fl, cx + w / 2, cy, fl);
      if (lived) return light([cx - w / 2, cy - h / 2, fp], [cx + w / 2, cy - h / 2, fp], h, [0, 1], SPILL_FRONT, SPILL_FRONT.fan * cx);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(`light-dark(${token("paper", "light")}, ${CELLAR})`, { polygonOffset: false }));
      pane.position.set(cx, cy, fp);
      g.add(pane);
    };
    win(-1.85, 4.3, 1.0, 1.25, true);
    win(1.4, 4.3, 1.4, 1.25, true);
    win(1.4, 0.65, 0.9, 0.7, false);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.9), hollow("lav", { polygonOffset: false }));
    door.position.set(-0.6, BASE + 0.95, fp);
    g.add(door);
    frames.push(-1.025, BASE, fl, -1.025, BASE + 1.9, fl, -1.025, BASE + 1.9, fl, -0.175, BASE + 1.9, fl, -0.175, BASE + 1.9, fl, -0.175, BASE, fl);
    // the door itself: a leaf of planks in the doorway, hung on its left side. Unlocked, it swings out and leaves the dark doorway open
    const hinge = new THREE.Group(), leafLines = [], dw = 0.85, dh = 1.9;
    hinge.position.set(-1.025, BASE, z1 + 0.075);
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), flat("lav-lt", { polygonOffset: false, side: THREE.DoubleSide }));
    leaf.position.set(dw / 2, dh / 2, 0);
    for (const x of [dw / 3, dw * 2 / 3]) leafLines.push(x, 0.06, 0.012, x, dh - 0.06, 0.012);
    leafLines.push(dw - 0.17, dh * 0.47, 0.012, dw - 0.09, dh * 0.47, 0.012);   // a small latch, no more than a dash
    hinge.add(leaf, lines(leafLines, inkLine(SHADE_INK, 1.1, { over: 0, wob: 0.5 })), lines([0, 0, 0.012, dw, 0, 0.012, dw, 0, 0.012, dw, dh, 0.012, dw, dh, 0.012, 0, dh, 0.012, 0, dh, 0.012, 0, 0, 0.012], inkLine(SHADE_INK, 1.5, { over: 0.04, wob: 0.6 })));
    g.add(hinge);
    let doorAim = progress.door ? 1 : 0, doorK = doorAim, doorT = null;   // where the door is heading (0 shut, 1 open), how far it is, and when it was last moved
    hinge.rotation.y = -DOOR_OPEN * doorK;
    // side window on the left wall (its pane lies between the planks and the frame)
    const sw = x0 - 0.08, sp = x0 - 0.055;
    frames.push(sw, 3.7, -0.5, sw, 3.7, 0.5, sw, 3.7, 0.5, sw, 4.9, 0.5, sw, 4.9, 0.5, sw, 4.9, -0.5, sw, 4.9, -0.5, sw, 3.7, -0.5, sw, 4.3, -0.5, sw, 4.3, 0.5);
    light([sp, 3.7, -0.5], [sp, 3.7, 0.5], 1.2, [-1, 0], SPILL_SIDE, SPILL_SIDE.lean);
    // a curtain drawn to one side of the wide window: by day it is the colour of the pane, so it only shows against the lamp
    const curtainShape = new THREE.Shape([[0.7, 4.925], [1.28, 4.925], [1.2, 4.6], [1.02, 4.3], [0.86, 4.12], [0.93, 3.9], [1.0, 3.675], [0.7, 3.675]].map(([x, y]) => new THREE.Vector2(x, y)));
    const curtainAt = new THREE.ShapeGeometry(curtainShape).toNonIndexed().attributes.position;
    for (let i = 0; i < curtainAt.count; i++) { glassPos.push(curtainAt.getX(i), curtainAt.getY(i), fp + 0.02); glassRole.push(1); }
    const geoOf = (list) => { const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(list, 3)); return b; };
    const paper = new THREE.Color(token("paper", "light")), lamp = new THREE.Color(LAMP), drape = new THREE.Color(CURTAIN), tone = [paper.clone(), paper.clone()];
    const glass = new THREE.Mesh(geoOf(glassPos), new THREE.MeshBasicMaterial({ vertexColors: true }));
    const glow = new THREE.Float32BufferAttribute(glassRole.flatMap(() => [paper.r, paper.g, paper.b]), 3);
    glass.geometry.setAttribute("color", glow);
    g.add(glass);
    // When the avenue was new, the fence stood straight, with two whole rails. The cottage's fresh
    // timber and folded tin follow the same walls, windows and door, even when turned in the editor.
    const newEdges = segs.slice(), newFine = fine.slice();
    for (let i = 0; i < 4; i++) {
      const x = x1 + 0.3 + i * 0.35, z = z1 - 0.2 - i * 0.6;
      newEdges.push(x, 0, z, x, 1.5, z);
    }
    for (const y of [0.45, 1.15]) newEdges.push(x1 + 0.3, y, z1 - 0.2, x1 + 1.35, y, z1 - 2);
    for (let y = BASE + 0.42; y < WALL - 0.1; y += 0.42) newFine.push(x1 + 0.03, y, z0, x1 + 0.03, y, z1);
    const fresh = new THREE.Group(), trim = flat(NEW.trim), end = flat(NEW.end);
    const boarding = (a, b, low, high, back, front) => {
      const board = new THREE.Mesh(new THREE.BoxGeometry(b - a, high - low, front - back), trim);
      board.position.set((a + b) / 2, (low + high) / 2, (back + front) / 2);
      fresh.add(board);
      newEdges.push(...boxEdges(a, b, low, high, back, front));
    };
    // Whitewashed corner boards, a fascia below the eaves and a cap along the ridge.
    const w = NEW.board;
    for (const x of [x0, x1]) boarding(x - w / 2, x + w / 2, BASE, WALL, z1 - w / 2, z1 + w / 2);
    boarding(ex0, ex1, WALL - w, WALL, ez1 - w, ez1);
    boarding(ex0, ex1, ry - w, ry + w / 2, -w, w);
    const oldWall = wood.material, oldRoof = roof.material;
    const newWall = [shaded("lav-lt"), end, end, oldWall[3], flat(NEW.wall), end], newRoof = [shaded(NEW.end), flat(NEW.tin)];
    fresh.visible = false;
    g.add(fresh);
    // a broken fence section leaning on the right side
    for (let i = 0; i < 4; i++) segs.push(x1 + 0.3 + i * 0.35, 0, z1 - 0.2 - i * 0.6, x1 + 0.05 + i * 0.35, 1.5, z1 - 0.5 - i * 0.6);
    segs.push(x1 + 0.2, 0.4, z1 - 0.25, x1 + 1.3, 0.4, z1 - 2.1, x1 + 0.15, 1.1, z1 - 0.4, x1 + 1.2, 1.1, z1 - 2.3);
    const outline = lines(segs, inkLine("ink")), planks = lines(fine, inkLine("ink", 0.9, { over: 0.03, wob: 0.8, breaks: 0.45 }));
    g.add(outline, planks, lines(frames, inkLine(SHADE_INK, 1.5, { over: 0.04, wob: 0.6 })));   // window bars and frames stay dark at night, to stand against the lamplight

    clip(g);
    for (const mat of [...newWall, ...newRoof]) mat.clippingPlanes = oldWall[0].clippingPlanes;
    // the light on the ground is not cut by the lens (the ground never is): it fades out as the lens comes up to the front wall,
    // so none of it is left lying before a house that has been cut away
    const spillMat = new THREE.MeshBasicMaterial({ color: SPILL, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const spill = new THREE.Mesh(geoOf(spillPos), spillMat);
    spill.renderOrder = -0.75;   // lamplight fills the shadows it falls in (the cottage's, yours); it lies under every line
    spill.visible = false;
    g.add(spill);

    // what is drawn in line once the lamp is lit: the smoke from the chimney and the strokes that end the light on the ground.
    // They are only made at the first dusk. (The pen gives every set of strokes a hand of its own in the order they are made:
    // made here at the start, these would change the hand of everything drawn after the cottage.)
    const SN = 22, smokeAt = [0.6, RIDGE + 1.02, -0.3], smokeH = [];
    const smokeMat = inkLine("ink", 1.4, { over: 0, wob: 0, opacity: 0 }), rimMat = inkLine(SPILL, 1.7, { over: 0, wob: 0.4, opacity: 0 });   // their inks are made now, to follow day and night with all the others
    let smoke = null, rim = null, sPos = null, sDir = null, smokeSeen = true;
    // two waves of different length climb the line at different speeds, so it never quite repeats; it is still where it leaves the chimney
    const smokeX = (h, t) => {
      const a = h * SMOKE.waves * Math.PI * 2, c = t * SMOKE.speed * SMOKE.waves * Math.PI * 2 / SMOKE.height;
      return SMOKE.lean * THREE.MathUtils.lerp(SMOKE_WIND[0], SMOKE_WIND[1], wind.force) * h * h + SMOKE.curl * Math.pow(h, 0.8) * (Math.sin(a - c) + 0.45 * Math.sin(a * 0.43 - c * 0.31 + 1.9));
    };
    // the pen made each piece one stroke, with two points across the line at every step: move those, and the way the line runs there
    const curl = (t) => {
      for (let i = 0; i < smokeH.length; i++) {
        const h = smokeH[i], lo = Math.max(0, h - 0.03), hi = Math.min(1, h + 0.03);
        const x = smokeAt[0] + smokeX(h, t), dx = smokeX(hi, t) - smokeX(lo, t), dy = (hi - lo) * SMOKE.height, n = Math.hypot(dx, dy);
        sPos.setX(i * 2, x); sPos.setX(i * 2 + 1, x);
        sDir.setXYZ(i * 2, dx / n, dy / n, 0); sDir.setXYZ(i * 2 + 1, dx / n, dy / n, 0);
      }
      sPos.needsUpdate = sDir.needsUpdate = true;
    };
    const lightUp = () => {
      const segs = [];
      for (const [a, b] of SMOKE.pieces) {
        const n = Math.max(1, Math.round((b - a) * SN));
        for (let i = 0; i <= n; i++) {
          const h = a + (b - a) * i / n;
          smokeH.push(h);
          if (i) segs.push(smokeAt[0] + smokeX(h - (b - a) / n, 0), smokeAt[1] + SMOKE.height * (h - (b - a) / n), smokeAt[2], smokeAt[0] + smokeX(h, 0), smokeAt[1] + SMOKE.height * h, smokeAt[2]);
        }
      }
      smoke = lines(segs, smokeMat, { sub: 0 });
      rim = lines(dashes, rimMat);
      // strokes are drawn wherever you are; these belong to the cottage alone, so they rest while it is out of the picture
      const cull = (m, x, y, z, r) => { m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r); m.frustumCulled = true; };
      cull(smoke, smokeAt[0] + SMOKE.lean / 2, smokeAt[1] + SMOKE.height / 2, smokeAt[2], SMOKE.height / 2 + SMOKE.lean + 2 * SMOKE.curl + 1);
      cull(rim, 0, 0, z1, 16);
      smoke.onBeforeRender = () => { smokeSeen = true; };
      sPos = smoke.geometry.attributes.position; sDir = smoke.geometry.attributes.aDir;
      if (sPos.count !== smokeH.length * 2) smokeH.length = 0;   // the pen cut the line otherwise than expected: leave it standing
      g.add(clip(smoke), rim);   // the smoke is cut by the lens with the house
    };
    let lit = 0, dark = 0, shownLit = 0;
    let drowned = false, nightK = 0;   // under water (the fourth time) no lamp burns in it and no smoke rises; and how far the night has come, to set the lamp right again afterwards
    const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
    // its long shadow, which follows the sun: the foot of the house and its four corners at the height of the ridge
    const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const shadow = cast([0, RIDGE].flatMap(y => corners.map(([x, z]) => world(x, y, z).toArray())));
    scene.add(shadow);
    // what you can't walk through: the house, its steps and the fence, wherever they were put
    const feet = [[x0 - 0.3, z0], [x1 + 1.4, z0], [x1 + 1.4, z1 + 1.9], [x0 - 0.3, z1 + 1.9]].map(([x, z]) => world(x, 0, z));
    // what the walker goes round: the house with its fence, and its steps, each as boxes that lie square on the map. Turned on the
    // map, one box round all of it would stand far out before its door, where nobody could then come near the steps; so a turned
    // house is stood in for by many small boxes that follow its walls
    const blocks = [];
    const cover = (lx0, lx1, lz0, lz1) => {
      const corners = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([x, z]) => world(x, 0, z));
      const square = (pts) => ({ minX: Math.min(...pts.map(p => p.x)), maxX: Math.max(...pts.map(p => p.x)), minZ: Math.min(...pts.map(p => p.z)), maxZ: Math.max(...pts.map(p => p.z)) });
      const whole = square(corners(lx0, lx1, lz0, lz1)), turned = (whole.maxX - whole.minX) * (whole.maxZ - whole.minZ) > (lx1 - lx0) * (lz1 - lz0) * 1.02;
      const nx = turned ? Math.ceil((lx1 - lx0) / BLOCK) : 1, nz = turned ? Math.ceil((lz1 - lz0) / BLOCK) : 1;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const a0 = lx0 + (lx1 - lx0) * i / nx, a1 = lx0 + (lx1 - lx0) * (i + 1) / nx, b0 = lz0 + (lz1 - lz0) * j / nz, b1 = lz0 + (lz1 - lz0) * (j + 1) / nz;
        blocks.push({ box: square(corners(a0, a1, b0, b1)) });
      }
    };
    cover(x0 - 0.3, x1 + 1.4, z0, z1);
    cover(-1.55, 0.15, z1, z1 + 1.9);
    // the house goes into the ground whole before the lens, close behind you, would cut it into strips; its light and its shadow go with it
    const southStep = Math.max(...feet.map(p => p.z));
    sinks(g, southStep, [shadow], 4);
    return {
      meshes: [wood, stone, roof, chimney, ...steps],
      young(yes) {
        if (fresh.visible === yes) return;
        fresh.visible = yes;
        wood.material = yes ? newWall : oldWall;
        roof.material = yes ? newRoof : oldRoof;
        pen.setSegs(outline, yes ? newEdges : segs);
        pen.setSegs(planks, yes ? newFine : fine);
      },
      box: { minX: Math.min(...feet.map(p => p.x)), maxX: Math.max(...feet.map(p => p.x)), minZ: Math.min(...feet.map(p => p.z)), maxZ: Math.max(...feet.map(p => p.z)) },
      blocks,   // …and what the walker goes round: the same, closer to the house when it is turned on the map
      top: world(x0 - 5, 5.6, z1),     // its note hangs in the open sky beside the house: over the roof it would lie on the planet
      above: world(0, RIDGE + 1.7, 0), // … and over the chimney where a narrow screen has no room beside it
      front: world(-2.4, 0, z1 + 3.2),
      // the door: unlock() lets it swing open, opened() says how far it has (0 shut .. 1 open), unlocked() whether it has been unlocked;
      // way: the way out of the house, from inside the doorway down the steps (points on the plain, the first ones raised to the floor's height)
      unlock: () => { doorAim = 1; },
      unlocked: () => doorAim === 1,
      opened: () => doorK,
      way: [world(-0.6, BASE, z1 - 0.5), world(-0.6, BASE, z1 + 0.35), world(-0.7, 0, z1 + 2.3)],
      spot: world,   // any point of the house, out on the plain (the key lies at one, world/key.js)
      // the lit windows as a lamp for whoever stands before the house
      lamps: [{ at: world(0, 3.7, z1 + 0.2), reach: LAMP_REACH, color: new THREE.Color(SPILL), power: () => lit * dark }],
      // day and night (k: 0 day .. 1 night): the lamp is lit early in the dusk, its light on the ground shows as the plain darkens
      night(k) {
        nightK = k;
        lit = drowned ? 0 : smooth((k - LAMP_LIT[0]) / (LAMP_LIT[1] - LAMP_LIT[0]));
        dark = smooth((k - LAMP_LIT[0]) / 0.5);
        if (lit !== shownLit) {
          shownLit = lit;
          tone[0].lerpColors(paper, lamp, lit); tone[1].lerpColors(paper, drape, lit);
          for (let i = 0; i < glow.count; i++) { const c = tone[glassRole[i]]; glow.setXYZ(i, c.r, c.g, c.b); }
          glow.needsUpdate = true;
        }
      },
      // the sea stands over the house (the fourth time, scene.js seaLook): its lamp is out and no smoke rises
      drown(yes) { if (yes !== drowned) { drowned = yes; this.night(nightK); } },
      // every frame: the light on the ground follows the dusk and the lens, and the smoke curls (it stands still for those who asked for less motion)
      frame: (t, below = false) => {
        if (doorK !== doorAim) {
          doorK = reduceMotion ? doorAim : Math.min(doorAim, doorK + Math.max(0, t - (doorT ?? t)) / DOOR_TIME);
          const k = smooth(doorK);
          hinge.rotation.y = -DOOR_OPEN * k;
        }
        doorT = t;
        const shows = lit * dark * smooth((pen.shared.uPenCut.value - southStep) / 4);
        spillMat.opacity = SPILL_STRENGTH * shows;
        spill.visible = shows > 0.004;
        // Underneath, smoke curls down into the chimney even though the windows are dark.
        const smoking = below ? 1 : lit;
        if (smoking > 0.01 && !smoke) lightUp();
        if (!smoke) return;
        smokeMat.opacity = smoking * SMOKE.strength;
        smoke.visible = smoking > 0.01;
        rimMat.opacity = 0.8 * shows;
        rim.visible = spill.visible;
        // the smoke only moves while it is in the picture
        if (smoke.visible && smokeSeen && !reduceMotion && smokeH.length) { smokeSeen = false; curl(below ? -t : t); }
      },
    };
  })();
  return cottage;   // { meshes, box, blocks, top, front, night, frame, and the door: unlock, unlocked, opened, way, spot }
};
