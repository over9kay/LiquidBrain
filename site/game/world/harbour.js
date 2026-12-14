/* The landing on the back of the whale. Its two pennants and the hanging
   steps mark the way down. Only build the town when someone visits it. */
import * as THREE from "three";
import { makeQuarter } from "./quarter.js";
import { makeDome } from "./dome.js";

const PLACE = { x: -560, z: -2260 };    // the whole harbour moves as one in the editor
const DECK = { width: 16, south: 14, north: -44, in: 8, home: 12.6 };   // half width, ends, arrival and descent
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
  let quarter;
  let built = false;
  const ensure = () => {
    if (built) return false;
    built = true;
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
      const shade = coat("lav"), face = coat(tone);
      const m = solid(new THREE.BoxGeometry(a, b, d), x, y, z, [shade, face, face, shade, face, shade]);
      m.add(lines(boxEdges(-a / 2, a / 2, -b / 2, b / 2, -d / 2, d / 2), edge));
      return m;
    };
    makeDome(kit, g, D.north - 6.5);
    quarter = makeQuarter(kit, g, block);
    const sea = solid(new THREE.PlaneGeometry(4600, 4600), 0, -26, 0, coat("sea-wash"));
    sea.rotation.x = -Math.PI / 2;
    timber(0, -0.64, mid, 2 * w + 1, 1.26, depth + 1, "ochre");
    const joints = [];
    for (let z = D.north; z <= D.south; z++) {
      joints.push(-w, 0.009, z, w, 0.009, z);
      for (let x = -w + (z % 2 ? 2 : 5); x < w; x += 6) joints.push(x, 0.009, z, x, 0.009, z - 1);
    }
    g.add(lines(joints, detail));
    const ropes = [];
    for (const s of [-1, 1]) {
      timber(s * w, 0.08, mid, 0.5, 0.18, depth, "peach");
      for (let z = D.south; z >= D.north; z -= 4) {
        timber(s * w, 0.7, z, 0.35, 1.4, 0.35, "lav-lt");
        if (z !== D.south) ropes.push(s * w, 1.1, z, s * w, 0.86, z + 2, s * w, 0.86, z + 2, s * w, 1.1, z + 4);
      }
      { // The pennants flank the descent. Keep the market sightline clear.
        const z = D.home, x = s * 2.35;
        timber(x, 2.45, z, 0.16, 5, 0.16, "ochre-dk");
        timber(x, 0.32, z, 0.56, 0.65, 0.56, "lav-lt");
        block(x, z, 0.5, 0.5);
        const pts = [[0, 0], [1.86, -0.1], [1.28, -0.57], [1.9, -1.05], [0, -1.19]];
        const flag = solid(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))), x, 4.86, z, coat("rose"));
        flag.add(lines(pts.flatMap(([a, b], i) => [a, b, 0.016, ...pts[(i + 1) % pts.length], 0.016]), edge));
        const hoop = lines(circleSegs(0.31, 0.31, 20), inkLine(BRASS, 2.3));
        hoop.position.set(0.61, -0.58, 0.02);
        flag.add(hoop);
        flags.push(flag);
      }
    }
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
  return { box, own, meshes, entry, home, ensure, point, open: true, shut: () => true,
    frame: (t, walker) => {
      if (!built || !scene.visible) return;
      quarter.frame(t, walker.x - g.position.x, walker.z - g.position.z);
      for (let i = 0; i < flags.length; i++) flags[i].rotation.y = reduceMotion ? 0.3 : 0.31 + Math.sin(t * 1.75 + i) * 0.21;
    },
  };
};
