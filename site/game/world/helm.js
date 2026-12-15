/* The whale's helm. Behind each of four sliding shutters lies a different
   horizon. Its lens can be brought to the observatory only in that light. */
import * as THREE from "three";

const BRASS = "light-dark(#a05836, #ffa663)";    // warm bronze spokes
const SEA = "light-dark(#316476, #485780)";      // lacquer around the glass
const DAY = "light-dark(#ffe396, #ffdb70)";      // brass in the light
const WHEEL = { x: 0, z: -34.42, y: 1.94, r: 1.52, handles: 8 };    // helm and height of its pin
const CHART = { x: [-6.1, -2.22, 2.22, 6.1], z: -39.88, width: 2.68, height: 3.5, gap: 1.52 };  // sky cabinets in the upper street
const PEN = { cut: 2.45, turns: 0.88, fall: 0.73 };  // distance to the foreground, seconds to turn and slide
const TAU = Math.PI * 2;

export const makeHelm = (kit, group, { solid, coat, timber, meshes, block, point, cast }) => {
  const { lines, inkLine, circleSegs, reduceMotion, editing } = kit;
  const edge = inkLine("ink", 1.64, { over: 0, wob: 0.2 });
  const gold = inkLine(DAY, 2.2, { over: 0, wob: 0.22 });
  const spot = new Map(), C = CHART, W = WHEEL;
  const hit = (name, x, z, w, h, stop) => {
    const m = solid(new THREE.BoxGeometry(w, h, 0.85), x, h / 2, z, coat("ink"));
    m.visible = false;
    m.userData.port = name;
    meshes.push(m);
    spot.set(name, point(x, z + stop));
    return m;
  };
  const hang = (parent, m, x, y, z) => {
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const round = (p, x, y, z, r, color) => {
    const disc = hang(p, new THREE.Mesh(new THREE.CircleGeometry(r, 36), coat(color)), x, y, z);
    hang(disc, lines(circleSegs(r, r, 40), edge), 0, 0, 0.014);
    return disc;
  };
  const symbols = [
    [...circleSegs(0.52, 0.52, 24), -0.84, -0.15, 0, 0.84, -0.15, 0, -0.55, -0.43, 0, 0.55, -0.43, 0],
    [...circleSegs(0.66, 0.4, 20, 0, 0.27), 0, 0.24, 0, 0, -0.5, 0, 0, -0.36, 0, 0.36, -0.7, 0, 0, -0.36, 0, -0.36, -0.7, 0],
    [0.35, 0.78, 0, -0.47, 0, 0, -0.47, 0, 0, 0.36, 0, 0, 0.36, 0, 0, -0.35, -0.78, 0],
    Array.from({ length: 8 }, (_, i) => [i, i + 1].flatMap(j => {
      const a = j * TAU / 8, k = j % 2 ? 0.22 : 0.78;
      return [Math.sin(a) * k, Math.cos(a) * k, 0];
    })).flat(),
  ];
  const glyph = (p, i, r) => hang(p, lines(symbols[i], gold), 0, 0, 0.035).scale.setScalar(r);
  const pivot = hang(group, new THREE.Group(), W.x, 0, W.z);
  hang(pivot, timber(0, 0, 0, 0.86, W.y, 0.56, "peach"), 0, W.y / 2, 0);
  hang(pivot, timber(0, 0, 0, 1.62, 0.34, 0.91, "lav-lt"), 0, 0.17, 0);
  const wheel = hang(pivot, new THREE.Group(), 0, W.y, 0.44);
  hang(wheel, new THREE.Mesh(new THREE.TorusGeometry(W.r * 0.82, 0.104, 8, 40), coat(BRASS)), 0, 0, 0);
  for (const r of [W.r * 0.82 + 0.101, W.r * 0.82 - 0.101]) hang(wheel, lines(circleSegs(r, r, 44), edge), 0, 0, 0.025);
  for (let i = 0; i < W.handles; i++) {
    const spoke = hang(wheel, new THREE.Group(), 0, 0, 0);
    spoke.rotation.z = -TAU * i / W.handles;
    hang(spoke, timber(0, 0, 0, 0.115, 1.52, 0.12, "peach"), 0, 0.8, 0);
    round(spoke, 0, 1.56, 0, 0.125, "ochre");
  }
  const boss = round(pivot, 0, W.y, 0.61, 0.62, SEA);
  const faces = symbols.map(pts => hang(boss, lines(pts, gold), 0, 0, 0.03));
  for (const f of faces) f.scale.setScalar(0.65);
  cast(pivot, pivot.children.filter(c => c !== wheel));
  cast(wheel);
  block(W.x, W.z, 1.52, 0.79);
  const turn = hit("helm", W.x, W.z + 0.36, 3.44, 3.62, 1.48);
  const cases = C.x.map((x, i) => {
    const house = hang(group, new THREE.Group(), x, 0, C.z);
    const panel = (a, y, z, w, h, d, colour) => hang(house, timber(0, 0, 0, w, h, d, colour), a, y, z);
    panel(0, 1.75, -0.24, C.width, C.height, 0.28, SEA);
    for (const s of [-1, 1]) panel(s * 1.29, 1.84, 0, 0.19, 3.6, 0.48, "lav-lt");
    panel(0, 0.32, 0, 2.86, 0.56, 0.73, "lav");
    panel(0, 3.56, 0, 3.13, 0.31, 0.78, "peach");
    const glass = round(house, 0, 1.97, 0.19, 0.86, DAY);
    glyph(glass, i, 0.8);
    const rim = hang(house, lines(circleSegs(1.09, 1.09, 36), gold), 0, 1.97, 0.17);
    const shutter = hang(house, new THREE.Group(), 0, 3.46, 0.32);
    for (let j = 0; j < 5; j++) hang(shutter, timber(0, 0, 0, 2.39, 0.55, 0.13, "lav"), 0, -0.29 - j * 0.56, 0);
    const seal = round(shutter, 0, -1.42, 0.11, 0.69, SEA);
    glyph(seal, i, 0.68);
    const lock = round(house, 0, 3.98, 0.02, 0.38, "lav");
    cast(house, house.children.filter(c => c !== shutter));
    cast(shutter);
    const m = hit("lens" + i, x, C.z, 2.87, 4.2, C.gap);
    block(x, C.z, 2.8, 0.75);
    return { house, m, glass, shutter, lock, rim, k: 0 };
  });
  const door = hit("dome", 0, -44.13, 2.92, 4.37, 1.32);
  const sockets = C.x.map((_, i) => round(group, (i - 1.5) * 0.6, 2.58, -44.21, 0.162, DAY));
  const catches = [-1, 0, 1].map(s => round(group, s * 0.72, 1.46, -44.23, 0.22, SEA));
  // As the cases sink into their pedestals, the last seven points of
  // light trace an arch and the star at the top points to the way in.
  const path = [-1.32, 0.06, 0, -1.32, 2.71, 0, 1.32, 0.06, 0, 1.32, 2.71, 0];
  const curve = i => [1.32 * Math.cos(i * Math.PI / 24), 2.71 + 1.32 * Math.sin(i * Math.PI / 24), 0];
  for (let i = 0; i < 24; i++) path.push(...curve(i), ...curve(i + 1));
  const welcome = hang(group, lines(path, gold), 0, 0, -44.12);
  const star = round(welcome, 0, 3.34, 0, 0.43, SEA);
  glyph(star, 3, 0.48);
  let position = 0, first = true, opening = 0;
  const reveal = (m, mesh, n) => {
    const size = editing ? 1 : THREE.MathUtils.smoothstep(n, -PEN.cut, -0.5);
    m.visible = size > 0;
    m.scale.y = size;
    mesh.userData.off = size < 0.42;
  };
  return { spot, frame: (dt, t, z, h) => {
    const sky = h.region, still = first || reduceMotion;
    const ready = h.seen || (h.charts === 15 && h.scores === 7);
    opening = still ? Number(ready) : THREE.MathUtils.clamp(opening + dt / PEN.fall * (ready ? 1 : -1), 0, 1);
    welcome.visible = ready;
    door.scale.set(ready ? 2 : 1, ready ? 2.4 : 1, 1);
    const turnTo = (sky + 4) % 4;
    if (still) position = turnTo;
    else {
      const distance = (4 + turnTo - position % 4) % 4;
      position += Math.min(dt / PEN.turns, distance);
    }
    wheel.rotation.z = -position * TAU / 4;
    reveal(pivot, turn, z - W.z);
    for (const [i, c] of cases.entries()) {
      const lit = !!(h.charts & (1 << i)), here = i === sky;
      faces[i].visible = here;
      sockets[i].visible = lit;
      c.lock.material = coat(lit ? DAY : "lav");
      c.k = still ? Number(here) : THREE.MathUtils.clamp(c.k + dt / PEN.fall * (here ? 1 : -1), 0, 1);
      c.shutter.visible = c.k < 1;
      c.shutter.scale.y = 1 - c.k;
      c.glass.material = coat(lit ? SEA : BRASS);
      c.rim.visible = !lit;
      c.rim.scale.setScalar(reduceMotion ? 1 : 0.95 + 0.04 * Math.sin(t * 3.2));
      reveal(c.house, c.m, z - C.z);
      c.house.position.y = -opening * (C.height - 0.38);
      if (ready) c.m.userData.off = true;
    }
    for (let i = 0; i < catches.length; i++) catches[i].material = coat(h.scores & (1 << i) ? DAY : SEA);
    door.userData.off = false;
    first = false;
  } };
};
