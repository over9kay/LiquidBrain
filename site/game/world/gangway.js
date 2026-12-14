/* A boarding stair lets down from the town. Each tread hangs by two cords
   from the previous one. The walker and the treads follow the same curve. */
import * as THREE from "three";

const PIER = { x: 2.85, z: -6.68, run: 25.5, rise: 17.4, bend: 2.75 };   // berth on the roof and the distance to the town
const STAIR = { n: 37, width: 2.36, rope: 1.24, time: 3.6, fold: 2.8 };    // steps, rail height and crossing / lowering seconds

export const makeGangway = (kit, group, touch) => {
  const { flat, lines, inkLine, boxEdges, reduceMotion } = kit;
  const P = PIER, S = STAIR, width = S.width / 2;
  const cord = inkLine("ink", 1.55, { over: 0, breaks: 0, wob: 0.13 });
  const gilt = inkLine("peach", 2.3, { over: 0, breaks: 0, wob: 0.1 });
  const wood = flat("lav-lt"), side = flat("lav"), gold = flat("peach");
  const point = (k) => new THREE.Vector3(P.x + P.bend * Math.sin(Math.PI * k) - 2 * k, P.rise * k, P.z - P.run * k);
  const stair = new THREE.Group();
  group.add(stair);
  const steps = [];
  const shape = new THREE.BoxGeometry(S.width, 0.2, 0.83);
  const edges = lines(boxEdges(-width, width, -0.1, 0.1, -0.415, 0.415), cord);
  for (let i = 0; i < S.n; i++) {
    const a = point(i / S.n), b = point((i + 1) / S.n);
    const step = new THREE.Mesh(shape, [side, side, i % 4 === 0 ? gold : wood, side, wood, side]);
    step.position.copy(a).y -= 0.065;
    stair.add(step);
    step.add(edges.clone());
    const ties = [], rails = [];
    for (const x of [-width, width]) {
      if (!(i % 3)) ties.push(x, 0, 0, x, S.rope, 0);
      rails.push(x, S.rope, 0, x + b.x - a.x, S.rope + b.y - a.y, b.z - a.z);
    }
    if (ties.length) step.add(lines(ties, cord));
    step.add(lines(rails, gilt));
    const hit = touch(stair, "board", a.x, a.y + 0.35, a.z, S.width + 0.36, 1.1, 0.82);
    steps.push({ step, hit });
  }
  let shown = kit.progress.song === 3 || kit.editing ? 1 : 0;
  const frame = (dt, awake) => {
    shown = !awake ? 0 : reduceMotion ? 1 : Math.min(1, shown + dt / S.fold);
    stair.visible = shown > 0;
    for (let i = 0; i < S.n; i++) {
      const { step, hit } = steps[i];
      const k = THREE.MathUtils.smoothstep(shown * (S.n + 3) - (S.n - 1 - i), 0, 4);
      step.visible = k > 0;
      step.scale.x = k;
      step.rotation.x = (1 - k) * Math.PI / 2;
      hit.userData.off = shown !== 1;
    }
    return shown;
  };
  frame(0, shown > 0);
  return { frame, foot: point(0), time: S.time, path: (k) => point(k).add(group.position) };
};
