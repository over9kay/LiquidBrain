/* The landing on the back of the whale. Its two pennants and the hanging
   steps mark the way down. Only build the town when someone visits it. */
import * as THREE from "three";
import { makeEchoStones, GAP } from "./echostones.js";
import { makeVoyage } from "./voyage.js";
import { makeHelm } from "./helm.js";
import { makeQuarter } from "./quarter.js";
import { makeDome } from "./dome.js";
import { makeDeckShade } from "./deckshade.js";

const PLACE = { x: -560, z: -2260 };    // the whole harbour moves as one in the editor
const DECK = { width: 16, south: 14, north: -44, in: 8, home: 12.6 };   // half width, ends, arrival and descent
const WHARF = { low: 2, full: 7 };   // the flags dip as the deck passes out of view
const BRASS = "light-dark(#d18a4d, #f8c677)";   // the gold on the whale's harness

export const makeHarbour = (kit) => {
  const { scene, put, flat, lines, inkLine, boxEdges, circleSegs, reduceMotion } = kit;
  const g = new THREE.Group(), D = DECK, w = D.width, depth = D.south - D.north;
  g.position.set(PLACE.x, 0, PLACE.z);
  scene.add(g);
  put(g, "harbour", { label: "Silent Harbour on the whale", can: "move", size: [w * 2, 12, depth] });
  const point = (x, z) => new THREE.Vector3(g.position.x + x, 0, g.position.z + z);
  const bounds = (x, z, width, length) => ({ minX: g.position.x + x - width / 2, maxX: g.position.x + x + width / 2,
    minZ: g.position.z + z - length / 2, maxZ: g.position.z + z + length / 2 });
  const mid = D.north + depth / 2, box = bounds(0, mid, 2 * w, depth);
  const entry = point(0, D.in), home = point(0, D.home);
  const meshes = [], own = [], flags = [];
  const block = (x, z, width, length) => own.push({ box: bounds(x, z, width, length) });
  let quarter, stones, voyage, helm;
  let built = false;
  const ensure = () => {
    if (built) return false;
    built = true;
    const { cast, wall } = makeDeckShade(kit, g);
    const edge = inkLine("ink", 1.65, { over: 0, wob: 0.23 }), detail = inkLine("ochre-dk", 1.2, { over: 0, wob: 0.21, breaks: 0.11 });
    const colours = new Map();
    const coat = (name) => {
      if (!colours.has(name)) colours.set(name, flat(name, { side: THREE.DoubleSide }));
      return colours.get(name);
    };
    const solid = (geo, x, y, z, mat) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
    const timber = (x, y, z, a, b, d, tone) => {
      const face = coat(tone);
      const m = solid(new THREE.BoxGeometry(a, b, d), x, y, z, [wall, face, face, wall, face, wall]);
      m.add(lines(boxEdges(-a / 2, a / 2, -b / 2, b / 2, -d / 2, d / 2), edge));
      return m;
    };
    const fixed = new THREE.Group();
    g.add(fixed);
    makeDome(kit, fixed, D.north - 6.5);
    quarter = makeQuarter(kit, g, { block, cast, wall });
    voyage = makeVoyage(kit, g);
    helm = makeHelm(kit, g, { solid, coat, timber, meshes, block, point, cast });
    // Four pieces leave an actual opening above the sea.
    const plank = (l, r, back, front) => timber((l + r) / 2, -0.64, (back + front) / 2, r - l, 1.26, front - back, "ochre");
    const a = GAP.z - GAP.d / 2, b = GAP.z + GAP.d / 2;
    plank(-w - 0.5, w + 0.5, D.north - 0.5, a);
    plank(-w - 0.5, w + 0.5, b, D.south + 0.5);
    plank(-w - 0.5, GAP.x - GAP.w / 2, a, b);
    plank(GAP.x + GAP.w / 2, w + 0.5, a, b);
    stones = makeEchoStones(kit, g, { solid, timber, coat, point, bounds, meshes, own, block, cast });
    const joints = [];
    for (let z = D.north; z <= D.south; z++) {
      if (z > a && z < b + 1) continue;
      joints.push(-w, 0.009, z, w, 0.009, z);
      for (let x = -w + (z % 2 ? 2 : 5); x < w; x += 6) joints.push(x, 0.009, z, x, 0.009, z - 1);
    }
    g.add(lines(joints, detail));
    const ropes = [];
    for (const s of [-1, 1]) {
      timber(s * w, 0.08, mid, 0.5, 0.18, depth, "peach");
      for (let z = D.south; z >= D.north; z -= 4) {
        fixed.add(timber(s * w, 0.7, z, 0.35, 1.4, 0.35, "lav-lt"));
        if (z !== D.south) ropes.push(s * w, 1.1, z, s * w, 0.86, z + 2, s * w, 0.86, z + 2, s * w, 1.1, z + 4);
      }
      { // The pennants flank the descent. Keep the market sightline clear.
        const z = D.home, x = s * 2.35;
        const post = timber(x, 2.45, z, 0.16, 5, 0.16, "ochre-dk");
        fixed.add(timber(x, 0.32, z, 0.56, 0.65, 0.56, "lav-lt"));
        block(x, z, 0.5, 0.5);
        const pts = [[0, 0], [1.86, -0.1], [1.28, -0.57], [1.9, -1.05], [0, -1.19]];
        const flag = solid(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))), x, 4.86, z, coat("rose"));
        flag.add(lines(pts.flatMap(([a, b], i) => [a, b, 0.016, ...pts[(i + 1) % pts.length], 0.016]), edge));
        const hoop = lines(circleSegs(0.31, 0.31, 20), inkLine(BRASS, 2.3));
        hoop.position.set(0.61, -0.58, 0.02);
        flag.add(hoop);
        cast(post);
        cast(flag);
        flags.push({ post, flag });
      }
    }
    cast(fixed);
    g.add(lines(ropes, edge));
    // The treads descend beyond the southern rim, with the same brass edges as below.
    for (let i = 0; i < 6; i++) timber(0, 0.044 - Math.max(0, i - 2) * 0.33, D.home + i * 0.76, 3.7, 0.14, 0.76, i % 2 ? "lav-lt" : BRASS);
    const arch = lines([...circleSegs(1.15, 1.15, 40), -0.68, 0.26, 0, 0, -0.45, 0, 0, -0.45, 0, 0.68, 0.26, 0], edge);
    arch.position.set(0, 0.137, D.home);
    arch.rotation.x = -Math.PI / 2;
    g.add(arch);
    const door = solid(new THREE.BoxGeometry(4.5, 0.46, 3.75), 0, 0.21, D.home + 0.5, coat("ink"));
    door.visible = false;
    door.userData.port = "exit";
    meshes.push(door);
    return true;
  };
  if (kit.editing) ensure();
  return { box, own, meshes, entry, home, ensure, point, origin: g.position, stones: () => stones, helm: () => helm, open: true, shut: () => true,
    frame: (t, walker, dt, state, active) => {
      if (!built || !scene.visible) return;
      const x = walker.x - g.position.x, z = walker.z - g.position.z;
      quarter.frame(t, x, z);
      voyage.frame(t, x, z, state.region);
      helm.frame(dt, t, z, state);
      stones.draw(dt, { z: walker.z - g.position.z }, state, active);
      const k = kit.editing ? 1 : THREE.MathUtils.smoothstep(walker.z - g.position.z, WHARF.low, WHARF.full);
      for (const [i, { post, flag }] of flags.entries()) {
        post.scale.y = k;
        post.position.y = k * 2.45;
        flag.visible = post.visible = k > 0;
        flag.scale.y = k;
        flag.position.y = k * 4.86;
        flag.rotation.y = reduceMotion ? 0.3 : 0.31 + Math.sin(t * 1.75 + i) * 0.21;
      }
    },
  };
};
