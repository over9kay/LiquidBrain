/* ------------------------------------------------------------------
   STONE ROOM — the room behind the door in the third stone window.

   Once the light from the stone windows has come to the third stone
   and its door stands open (world/windows.js), the wanderer can go
   in. The room is bigger than the stone it is in: a bare room of the
   stone's own pale colour, drawn like a stage as the other rooms are,
   open toward you, with four small windows high in its back wall,
   each shut by a slab of stone.

   The door shuts behind whoever comes in. There is no way out until
   every window has been opened, in the right order, and the order is
   shown: one window glows. Click it and the wanderer goes to stand
   below it; the slab swings in, and through the window lies the
   avenue, seen from inside a stone. A light rises from the sill and
   flies off into that view, to one of the stones out there, which
   flares up; the wanderer points after it. Now the wanderer is the
   one who looks out of a stone and sends the light on. Then the next
   window glows. Once the fourth is open, the way out is there again.

   How many windows are open is saved with the game (`panes`, 0 to 4;
   scene.js). With reduced motion the slab is simply open and the
   light rests on the stone it flew to.

   The room lies out of sight, far north of the plain's edge behind
   the mountain, where nothing else stands: while you are in it
   nothing of the plain is drawn (scene.js).
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const AWAY = 220;               // how far north of the plain's edge the room lies (behind the mountain, beyond the cottage's rooms)
const ROOM = { wide: 13, deep: 10, tall: 4.6, apron: 40 };   // the room: its width, its depth, the height of its ceiling, and how far floor, walls and ceiling run on toward you past the last step you can take
const KEEP = { side: 0.7, back: 0.8, front: 0.6 };          // how far the walker keeps from the side walls, the back wall and the open side
const PANES = { at: [-4.6, -1.55, 1.55, 4.6], sill: 1.3, wide: 1.6, tall: 1.6, thick: 0.22, swing: 1.9 };   // the windows: their middles across the back wall, how high their sills are, their size, how thick their slabs are, and how far a slab swings in (radians)
const ORDER = [1, 3, 0, 2];     // the order the windows glow in (by their place, left to right, counting from 0)
const STAND = { back: 1.5, aside: 1.15 };   // where the wanderer stands to open a window: this far before the back wall, and this far to the side of it (toward the room's middle), so that it hides nothing of the view
const STEPS = { open: 1.2, rise: 0.6, fly: 2.2, flare: 1 };  // the seconds each part takes: the slab swings in, the light rises off the sill, flies off to its stone, that stone flares up
const STILL = 2.6;              // with reduced motion: how long the open window shows the light resting on its stone, before the next one glows
const GLOW = { color: "light-dark(#f2c14e, #ffe6a8)", pulse: [0.35, 2.4], rays: 10 };   // the glowing window: its colour (the stone windows' light, windows.js), how much and how fast it swells, how many rays stand round it
const LIGHT = { size: 0.09, far: 0.3 };   // the light that flies out: its size at the sill, and how small it gets with distance
// what is seen through each window: the avenue from inside a stone, as two rows of stones going away to a point, and the stone
// the light flies to (which row, how far along: 0 near, 1 at the horizon). Each window looks a different way along it
const VIEWS = [{ horizon: 0.55, vanish: 0.1, to: [1, 0.35] }, { horizon: 0.5, vanish: -0.2, to: [-1, 0.5] }, { horizon: 0.6, vanish: 0.25, to: [-1, 0.25] }, { horizon: 0.45, vanish: -0.05, to: [1, 0.6] }];
const SKY = "light-dark(#e7eef1, #4a5488)";       // the sky through a window, by day and by night
const SAND = "light-dark(#f1e3c6, #403c62)";      // and the plain under it
const WAY_LIGHT = "light-dark(#fdfcfa, #5a6aa0)"; // the light that falls in through the door, once it opens again
const WAY = { wide: 2.2, spread: 1, long: 3, strength: 0.5 };   // that light (exitLight in kit.js): its width, how much wider it gets, how far it reaches in, how strong it is

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeStoneRoom = (kit) => {
  const { scene, flat, shaded, inkLine, lines, boxEdges, exitLight, nearWall, editable, editing, progress, reduceMotion, sounds, door, WORLD, FINE } = kit;
  const g = new THREE.Group();
  scene.add(g);
  const cx = door ? door.foot.x : 0, south = -WORLD - AWAY, north = south - ROOM.deep, hw = ROOM.wide / 2, T = ROOM.tall;
  editable({ id: "stone-room", label: "Room behind the door in the third stone (it follows the stone)", x: cx, z: (south + north) / 2, rot: 0, size: [ROOM.wide, ROOM.tall, ROOM.deep], can: "" });   // lists it in the local map editor

  /* ---------- floor, walls and ceiling ---------- */
  const quad = (pts, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    return new THREE.Mesh(geo, mat);
  };
  const near = south + (editing ? 0 : ROOM.apron), both = { side: THREE.DoubleSide };
  // the back wall, with four holes for the windows: drawn as the strips between and around them
  const wall = flat("peach", both), backs = [];
  const P = PANES, y0 = P.sill, y1 = P.sill + P.tall;
  backs.push([[cx - hw, 0, north], [cx + hw, 0, north], [cx + hw, y0, north], [cx - hw, y0, north]], [[cx - hw, y1, north], [cx + hw, y1, north], [cx + hw, T, north], [cx - hw, T, north]]);
  const xs = [cx - hw, ...P.at.flatMap(x => [cx + x - P.wide / 2, cx + x + P.wide / 2]), cx + hw];
  for (let i = 0; i < xs.length; i += 2) backs.push([[xs[i], y0, north], [xs[i + 1], y0, north], [xs[i + 1], y1, north], [xs[i], y1, north]]);
  g.add(
    quad([[cx - hw, 0, near], [cx + hw, 0, near], [cx + hw, 0, north], [cx - hw, 0, north]], flat("ochre-dk", both)),
    ...backs.map(b => quad(b, wall)),
    quad([[cx - hw, 0, near], [cx - hw, 0, north], [cx - hw, T, north], [cx - hw, T, near]], shaded("peach", both)),   // the left wall is turned from the light
    quad([[cx + hw, 0, north], [cx + hw, 0, near], [cx + hw, T, near], [cx + hw, T, north]], flat("peach", both)),
    quad([[cx - hw, T, north], [cx + hw, T, north], [cx + hw, T, near], [cx - hw, T, near]], shaded("peach", both)),
  );
  const edges = [], grain = [], f = 0.02;
  const run = (list, x0, yA, z0, x1, yB, z1, n) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; list.push(x0 + (x1 - x0) * a, yA + (yB - yA) * a, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, yA + (yB - yA) * b, z0 + (z1 - z0) * b); } };
  run(edges, cx - hw, f, north + f, cx + hw, f, north + f, 6);
  run(edges, cx - hw, T - f, north + f, cx + hw, T - f, north + f, 6);
  for (const s of [-1, 1]) {
    const x = cx + s * (hw - f);
    run(edges, x, 0, north + f, x, T, north + f, 4);
    run(edges, x, f, north, x, f, near, 30);
    run(edges, x, T - f, north, x, T - f, near, 30);
  }
  // the stone's grain: a few long cracks along the walls, and the faint lines of its beds
  for (const y of [0.9, 2.6, 3.7]) { run(grain, cx - hw, y, north + 0.01, cx + hw, y + 0.12, north + 0.01, 8); for (const s of [-1, 1]) run(grain, cx + s * (hw - 0.01), y - s * 0.1, north, cx + s * (hw - 0.01), y + 0.15, near, 30); }

  /* ---------- the four windows ---------- */
  const glowMat = flat(GLOW.color, { transparent: true, opacity: 0, depthWrite: false, polygonOffset: false });
  const panes = P.at.map((x, i) => {
    const mx = cx + x, v = VIEWS[i];
    // what lies behind it: the sky, the plain, and two rows of stones going away to a point
    const view = new THREE.Group();
    view.position.set(mx, y0, north - 0.02);
    const W = P.wide, H = P.tall, hz = H * v.horizon, vx = v.vanish * W;
    const sky = quad([[-W / 2, hz, 0], [W / 2, hz, 0], [W / 2, H, 0], [-W / 2, H, 0]], flat(SKY, { polygonOffset: false })), sand = quad([[-W / 2, 0, 0], [W / 2, 0, 0], [W / 2, hz, 0], [-W / 2, hz, 0]], flat(SAND, { polygonOffset: false }));
    const segs = [-W / 2, hz, 0.005, W / 2, hz, 0.005];
    // a stone of a row: side (-1 left, 1 right), how far along (0 near, 1 at the point); returns its middle
    const stoneAt = (side, k) => {
      const e = 1 - k, x = vx + side * (W * 0.42) * e, base = hz - hz * 0.9 * e, w = 0.13 * e + 0.01, h = 0.42 * e + 0.02;
      segs.push(x - w, base, 0.005, x - w, base + h, 0.005, x - w, base + h, 0.005, x + w, base + h * 0.92, 0.005, x + w, base + h * 0.92, 0.005, x + w, base, 0.005, x + w, base, 0.005, x - w, base, 0.005);
      return { x, y: base + h / 2, w, h, base };
    };
    for (const side of [-1, 1]) for (const k of [0.1, 0.35, 0.5, 0.6, 0.68]) if (!(side === v.to[0] && k === v.to[1])) stoneAt(side, k);
    const target = stoneAt(v.to[0], v.to[1]);
    // the stone the light goes to flares up: a fill of the light's colour over it
    const flareMat = flat(GLOW.color, { transparent: true, opacity: 0, depthWrite: false, polygonOffset: false });
    const flare = quad([[target.x - target.w, target.base, 0.004], [target.x + target.w, target.base, 0.004], [target.x + target.w, target.base + target.h, 0.004], [target.x - target.w, target.base + target.h, 0.004]], flareMat);
    view.add(sky, sand, flare, lines(segs, inkLine("ink", 1.1, { over: 0, wob: 0.4, opacity: 0.8 })));
    view.visible = false;
    g.add(view);
    // the light that flies out to it
    const spark = new THREE.Mesh(new THREE.CircleGeometry(LIGHT.size, 12), flat(GLOW.color, { polygonOffset: false }));
    spark.visible = false;
    view.add(spark);
    // the slab that shuts it, hung on its outer edge (away from the room's middle), swinging in toward you
    const hingeSide = x < 0 ? -1 : 1, hinge = new THREE.Group();
    hinge.position.set(mx + hingeSide * W / 2, y0, north);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, H, P.thick), flat("peach"));
    slab.position.set(-hingeSide * W / 2, H / 2, P.thick / 2);
    slab.userData.pane = i;
    const slabEdges = lines(boxEdges(-W / 2, W / 2, 0, H, 0, P.thick), inkLine("ink", 1.5, { over: 0.03, wob: 0.6 }));
    slabEdges.position.x = slab.position.x;
    // its glow while it is the one to open: a pale face over the slab and rays round the window
    const face = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.96, H * 0.96), glowMat);
    face.position.set(slab.position.x, H / 2, P.thick + 0.01);
    hinge.add(slab, slabEdges, face);
    g.add(hinge);
    edges.push(...boxEdges(mx - W / 2, mx + W / 2, y0, y1, north, north + 0.02));
    return { i, x: mx, view, hinge, hingeSide, slab, face, spark, flare, flareMat, target, stand: new THREE.Vector3(mx - Math.sign(x) * STAND.aside, 0, north + STAND.back), mid: new THREE.Vector3(mx, y0 + P.tall / 2, north) };
  });
  const rays = [];
  for (let j = 0; j < GLOW.rays; j++) { const a = j / GLOW.rays * Math.PI * 2, r0 = 1.25, r1 = j % 2 ? 1.5 : 1.75; rays.push(Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0); }
  const rayInk = inkLine(GLOW.color, 1.7, { over: 0, wob: 0.4, opacity: 0 });
  const halo = lines(rays, rayInk);
  g.add(halo);

  g.add(lines(edges, inkLine("ink", 1.6, { over: 0.03, wob: 0.7 })), lines(grain, inkLine("ink", 0.9, { ...FINE, opacity: 0.35 })));

  // the way out: the light that falls in through the door, once it is open again
  const exit = exitLight({ cx, z: south - 0.3, wide: WAY.wide, long: WAY.long, spread: WAY.spread, color: WAY_LIGHT, strength: WAY.strength });
  const way = exit.mesh;
  g.add(exit.group);
  // where the wall the door is in stands: whole while the door is shut, with its doorway once it is open
  const front = (doors) => nearWall({ x0: cx - hw, x1: cx + hw, z: south - 0.3, doors, sides: [[[cx - hw, 0], [cx - hw, T], [cx + hw, T], [cx + hw, 0]]], apron: near - south });
  const frontShut = front([]), frontOpen = front([{ x: cx, wide: WAY.wide }]);
  g.add(frontShut, frontOpen);

  /* ---------- opening the windows, in their order ---------- */
  let opened = THREE.MathUtils.clamp(progress.panes || 0, 0, PANES.at.length);   // how many are open
  let opening = null;   // { pane, t } while one is opened
  const ends = {};
  { let s = 0; for (const [name, long] of Object.entries(STEPS)) { ends[name] = [s, long]; s += long; } ends.all = s; }
  const at = (s, name) => smooth((s - ends[name][0]) / ends[name][1]);
  const glowing = () => (opened < ORDER.length && !opening ? panes[ORDER[opened]] : null);
  const setPane = (p, k) => { p.hinge.rotation.y = p.hingeSide * P.swing * smooth(k); p.view.visible = k > 0.001; };
  const shut = () => opened < ORDER.length;
  const show = () => {
    for (const p of panes) {
      const done = ORDER.indexOf(p.i) < opened;
      if (!opening || opening.pane !== p) { setPane(p, done || editing ? 1 : 0); p.spark.visible = false; p.flareMat.opacity = 0; }
      p.slab.userData.off = !!opening || glowing() !== p;   // only the glowing one can be clicked
    }
    exit.group.visible = frontOpen.visible = !shut();
    frontShut.visible = shut();
    way.userData.off = shut();
  };
  show();

  return {
    group: g,
    meshes: [way, ...panes.map(p => p.slab)],   // what can be clicked inside: the way out (once open), and the glowing window
    obstacles: [],
    // the ground the walker may stand on, where it comes in, and where it steps in from and out to
    box: { minX: cx - hw + KEEP.side, maxX: cx + hw - KEEP.side, minZ: north + KEEP.back, maxZ: south - KEEP.front },
    entry: new THREE.Vector3(cx, 0, south - 1.8),
    wings: new THREE.Vector3(cx, 0, south + 1.5),
    shut,   // no way out yet: the door has shut behind the wanderer and not every window is open
    // where the wanderer stands to open a window (by its place), and whether it is the one to open now
    standAt: (i) => panes[i].stand,
    paneAt: (i) => panes[i].mid,
    next: (i) => glowing() === panes[i],
    // open it: the slab swings in, the light flies out. done(): called once the next window glows (or the way out is open)
    open: (i, done) => { if (glowing() !== panes[i]) return; opening = { pane: panes[i], t: 0, done }; sounds.grind(false); show(); },
    // while a window is opened: which one (its place), and how much the wanderer points after the light (0..1)
    which: () => (opening ? opening.pane.i : -1),
    pointing: () => (opening ? (reduceMotion ? 1 : Math.min(at(opening.t, "rise"), 1 - at(opening.t - ends.flare[1] * 0.5, "flare"))) : 0),
    busy: () => !!opening,
    saved: () => opened,
    frame: (dt, t) => {
      if (!g.visible) return;
      exit.frame(t);
      // the glowing window swells and its rays with it
      const gl = glowing(), k = reduceMotion ? 0.6 : 0.5 + 0.5 * Math.sin(t * GLOW.pulse[1]);
      glowMat.opacity = gl ? 0.35 + GLOW.pulse[0] * k : 0;
      halo.visible = !!gl;
      if (gl) { halo.position.set(gl.x, y0 + P.tall / 2, north + 0.05); rayInk.opacity = 0.5 + 0.4 * k; }
      for (const p of panes) p.face.visible = p === gl;
      if (!opening) return;
      const o = opening, p = o.pane, s = (o.t += dt);
      const long = reduceMotion ? STILL : ends.all;
      setPane(p, reduceMotion ? 1 : at(s, "open"));
      // the light: up off the sill, then away to its stone, smaller the further it goes
      const rise = reduceMotion ? 1 : at(s, "rise"), fly = reduceMotion ? 1 : at(s, "fly"), fl = reduceMotion ? 1 : at(s, "flare");
      const from = { x: 0, y: 0.08 + 0.15 * rise }, to = p.target;
      p.spark.position.set(from.x + (to.x - from.x) * fly, from.y + (to.y - from.y) * fly + Math.sin(Math.PI * fly) * 0.15, 0.008);
      p.spark.scale.setScalar(Math.max(0.001, rise * (1 - (1 - LIGHT.far) * fly) * (fl > 0 && !reduceMotion ? 1 - fl : 1)));
      p.spark.visible = rise > 0.01 && (reduceMotion || fl < 0.99);
      p.flareMat.opacity = reduceMotion ? 0.8 : fly >= 1 ? 0.9 * Math.sin(Math.PI * fl) : 0;   // the stone it went to flares up, and dies down again
      if (s < long) return;
      // done: the next window glows, or the way out opens
      opening = null;
      opened++;
      if (!shut()) sounds.grind();   // the door in the stone, opening again
      show();
      o.done();
    },
  };
};
