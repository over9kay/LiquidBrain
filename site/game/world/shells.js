/* Three fossil shells along the old road. Touch one and one pearl warms
   in each lip. The stations share a tune. Only the player can join them. */
import * as THREE from "three";

/* tweak freely */
// In the sand just outside the avenue, the rock door and the Ring's gate. In the editor each moves as a piece.
export const SHORES = [
  { id: "avenue", x: 12.4, z: 6, label: "the first stones" },
  { id: "rock", x: 12, z: -1723, label: "the mountain" },
  { id: "hours", x: 744, z: -942, label: "the Ring of Hours" },
];
const SHELL = { centre: 1.68, turns: 2.2, steps: 88, wide: 1.37, hit: 3.2, stand: 2.6 }; // height, spiral, radius, touch width and step
const PEARL = { size: 0.14, warm: "light-dark(#ffe199, #ffd178)", pace: 0.9 }; // radius, remembered light, slow breathing
const MOTH = { y: 3.64, drift: 0.18, wing: 2.15 }; // above a listening shell, the rise and slow beat of its visitor
const TAU = Math.PI * 2;

export const makeShells = (kit) => {
  const { scene, put, flat, lines, inkLine, circleSegs, reduceMotion, progress, editing } = kit;
  const edge = inkLine("ink", 1.55, { over: 0, wob: 0.32 });
  const fine = inkLine("ink", 1.16, { over: 0, breaks: 0.19, opacity: 0.72 });
  const gold = flat(PEARL.warm), stone = flat("lav-lt"), face = flat("peach"), shade = flat("lav");
  const stations = SHORES.map(({ id, x, z, label }, index) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    scene.add(group);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.77, 0.58, 12), [shade, stone, shade]);
    base.position.y = 0.29;
    const ring = lines(circleSegs(1.42, 1.42, 12), edge);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.59;
    group.add(base, ring);
    const S = SHELL, disc = new THREE.Group();
    disc.position.y = S.centre;
    disc.rotation.z = 0.35 - index * TAU / SHORES.length;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(S.wide, S.wide, 0.46, 40), [shade, face, shade]);
    body.rotation.x = Math.PI / 2;
    const rim = lines(circleSegs(S.wide, S.wide, 40), edge);
    rim.position.z = 0.241;
    const curl = [], ribs = [];
    const spiral = (t) => {
      const r = (0.08 + 0.92 * t * t) * S.wide, a = TAU * S.turns * t;
      return [r * Math.cos(a), r * Math.sin(a), 0.25];
    };
    for (let i = 1; i <= S.steps; i++) {
      const t = i / S.steps;
      curl.push(...spiral(t - 1 / S.steps), ...spiral(t));
      if (t > 1 / S.turns && i % 3 === 0) ribs.push(...spiral(t), ...spiral(t - 0.91 / S.turns));
    }
    disc.add(body, rim, lines(curl, edge), lines(ribs, fine));
    group.add(disc);
    // Each shell has a single pearl for a heart. The three smaller pearls remember all three shores.
    const beads = SHORES.map((_, i) => {
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(PEARL.size, 10, 8), stone);
      pearl.position.set((i - 1) * 0.48, 0.3, 1.56 - Math.abs(i - 1) * 0.13);
      group.add(pearl);
      return pearl;
    });
    const heart = new THREE.Mesh(new THREE.SphereGeometry(PEARL.size * 1.7, 12, 8), stone);
    heart.position.set(0, S.centre, 0.28);
    group.add(heart);
    const moth = new THREE.Group(), wings = [];
    for (const side of [-1, 1]) {
      const points = [[0, 0], [0.19, 0.29], [0.55, 0.36], [0.42, 0.025], [0.27, -0.035], [0.28, -0.21], [0.12, -0.15], [0, 0]];
      const wing = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(u, v)))), flat(PEARL.warm, { side: THREE.DoubleSide }));
      const trim = [];
      for (let i = 1; i < points.length; i++) trim.push(...points[i - 1], 0.01, ...points[i], 0.01);
      wing.add(lines([...trim, 0, 0, 0.01, 0.42, 0.025, 0.01], edge));
      wing.scale.x = side;
      moth.add(wing);
      wings.push(wing);
    }
    moth.position.set(0, MOTH.y, 0.1);
    group.add(moth);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(S.hit, S.hit, 0.8));
    hit.position.y = S.centre;
    hit.visible = false;
    hit.userData.shell = index;
    group.add(hit);
    put(group, "shell-" + id, { label: "Fossil shell by " + label, can: "move", size: [3.54, MOTH.y, 3.54] });
    const step = group.position.clone();
    step.z += S.stand;
    step.x += S.wide;
    const foot = 1.45, at = group.position;
    const box = { minX: at.x - foot, maxX: at.x + foot, minZ: at.z - foot, maxZ: at.z + foot };
    const contour = [];
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      contour.push([at.x + Math.cos(a) * foot, 0, at.z + Math.sin(a) * foot],
        [at.x + Math.cos(a) * S.wide, S.centre + Math.sin(a) * S.wide, at.z]);
    }
    const shadow = kit.cast(contour);
    scene.add(shadow);
    kit.sinks(group, box.maxZ, [shadow]);
    const refresh = () => {
      const heard = progress.shells || {};
      for (let i = 0; i < beads.length; i++) beads[i].material = heard[SHORES[i].id] ? gold : stone;
      heart.material = heard[id] ? gold : stone;
      moth.visible = editing || SHORES.every(s => heard[s.id]);
    };
    refresh();
    const frame = t => {
      if (reduceMotion || !group.visible) return;
      if (heart.material === gold) heart.scale.setScalar(1 + 0.1 * Math.sin(t * PEARL.pace + index));
      if (!moth.visible) return;
      moth.position.y = MOTH.y + MOTH.drift * Math.sin(t + index);
      for (const w of wings) w.rotation.y = w.scale.x * (0.51 + 0.46 * Math.sin(t * MOTH.wing + index));
    };
    return { id, hit, step, box, refresh, frame };
  });
  return { stations, meshes: stations.map(s => s.hit), frame: t => { if (scene.visible) for (const s of stations) s.frame(t); } };
};
