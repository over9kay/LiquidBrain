/* After the observatory, three carvings by the old fossil shores.
   A duet draws a little world in the air. The two cloaks and the
   inked line on the sand are the same marks as on the whale. */
import * as THREE from "three";
import { makeMemory } from "./memory.js";
import { makeKeepsake } from "./keepsakes.js";

// In order along the original road. The visitor on the roof can take
// the boat back to the middle one. The editor moves each as one.
const SITES = [
  { x: 8, z: -8, key: "avenue", name: "Paper boat" },
  { x: 25, z: -1731, key: "rock", name: "Lamp moth" },
  { x: 737, z: -951, key: "hours", name: "Little whale" },
];
const NOTE = { side: 4.12, back: -1.68, front: 2.44, height: 2.35 };   // the bells and the listening stone
const TABLET = { inset: 0.6, centre: 0.94, height: 2.38, flat: 0.31 };   // the upright and its low target on the sand
const STAR = { side: 1.94, back: -0.82, high: 4.42 };     // extra notes between the two bells
const SKY = { height: 5.85, z: -5.76, rise: 1.34, reach: 96 };   // the flying picture, seconds to appear and drawing distance
const GOLD = "light-dark(#ffcc65, #ffdb78)";   // a voice heard
const SEA = "light-dark(#356978, #315374)";    // blue lacquer
const JADE = "light-dark(#62b3aa, #609caa)";   // the inlay on the bells
const RIM = 0.06;    // half the thickness of a sign, seen edge-on by the sun
const TAU = Math.PI * 2;

export const makeHomeEchoes = (kit) => {
  const { put, scene, lines, inkLine, flat, circleSegs, editing, reduceMotion, progress } = kit;
  const meshes = [], shadows = [], targets = new Map(), N = NOTE;
  const sites = SITES.map(({ x, z, key, name }, index) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    scene.add(group);
    put(group, "echo-" + key, { label: name + " echo", can: "move", size: [11, 8, 8] });
    const point = (u, v) => group.position.clone().add(new THREE.Vector3(u, 0, v));
    const aim = (id, x, z, y, w, h, d, stop = z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
      m.visible = false;
      m.position.set(x, y, z);
      group.add(m);
      m.userData.homeEcho = key + "-" + id;
      m.userData.off = true;
      meshes.push(m);
      const target = { hit: m, id, index, at: point(x, stop), x, z: stop };
      targets.set(m.userData.homeEcho, target);
      return target;
    };
    const stone = aim("stone", 0, N.front - TABLET.inset, TABLET.centre, 2.91, TABLET.height, 2.62, N.front);
    const bells = [-1, 1].map(s => aim(s < 0 ? "west" : "east", N.side * s, N.back - 0.48, 1.66, 2.53, 3.78, 2.47, N.back));
    const stars = Array.from({ length: index }, (_, i) =>
      aim("star" + i, index === 1 ? 0 : (2 * i - 1) * STAR.side, STAR.back, STAR.high, 1.98, 2.14, 1.42));
    const prize = aim("prize", 0, SKY.z, SKY.height, 5.28, 5.28, 0.95, N.front);
    group.visible = false;
    return { group, index, name, key, stone, bells, stars, prize, landing: point(0, 9.5) };
  });
  const trail = new THREE.Group();
  scene.add(trail);
  let memory;
  const ensure = () => {
    if (memory) return false;
    memory = makeMemory(kit, trail);
    const dyes = new Map();
    const coat = name => {
      if (!dyes.has(name)) dyes.set(name, flat(name, { side: THREE.DoubleSide }));
      return dyes.get(name);
    };
    const ink = inkLine("ink", 1.68, { wob: 0.25, over: 0 });
    const light = inkLine(GOLD, 2.22, { wob: 0.12, over: 0 });
    const pale = inkLine("ochre", 1.84, { over: 0 });
    // On the plain the lantern can throw these shadows too. Keep each stem
    // separate from its sign so the open space underneath stays bright.
    const wash = kit.pen.hatch(flat("ochre-dk", { ...kit.SHADOW_FILL, clippingPlanes: [kit.nearClip] }), kit.SHADOW_PEN);
    const cast = (group, face, owner = face) => {
      const { x, y, z } = face.position.clone().add(group.position), r = face.geometry.parameters.radius;
      const lay = pts => {
        const shadow = kit.cast(pts, { mat: wash, flat: [x, z] });
        scene.add(shadow);
        shadows.push({ group, owner, shadow });
      };
      const rim = [];
      for (let i = 0; i < 12; i++) {
        const a = i * TAU / 12;
        for (const d of [-RIM, RIM]) rim.push([x + r * Math.cos(a), y + r * Math.sin(a), z + d]);
      }
      lay(rim);
      if (y - r > RIM) lay([0, y - r].flatMap(h => [[x - RIM, h, z + RIM], [x + RIM, h, z - RIM]]));
    };
    const add = (g, m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
    const rim = (p, r, pen, z = 0.024) => add(p, lines(circleSegs(r, r, 40), pen), 0, 0, z);
    const disc = (g, x, y, z, r, name) => {
      const m = add(g, new THREE.Mesh(new THREE.CircleGeometry(r, 36), coat(name)), x, y, z);
      rim(m, r, ink);
      return m;
    };
    const floor = (g, x, z, r) => {
      const m = disc(g, x, 0.061, z, r, "peach");
      m.rotation.x = -Math.PI / 2;
      return disc(m, 0, 0, 0.027, r * 0.83, SEA);
    };
    const shape = (g, pts, colour) => {
      const wash = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
      const edge = pts.flatMap((p, i) => [...p, 0.018, ...pts[(i + 1) % pts.length], 0.018]);
      const m = new THREE.Mesh(wash, coat(colour));
      m.add(lines(edge, ink));
      g.add(m);
      return m;
    };
    for (const site of sites) {
      const { group: g, stone, bells, stars, index } = site;
      stone.lamp = floor(g, 0, stone.z, 1.39);
      const slate = site.slate = disc(g, 0, 1.1, stone.z - 1.16, 1.08, SEA);
      cast(g, slate);
      rim(slate, 0.96, light);
      for (const s of [-1, 1]) {
        const mark = [-0.27, 0, 0, -0.07, 0.58, 0, 0.07, 0.58, 0, 0.27, 0, 0, 0.27, 0, 0, -0.27, 0, 0];
        add(slate, lines([...mark, ...circleSegs(0.17, 0.17, 20, 0, 0.79)], s < 0 ? pale : light), s * 0.33, -0.48 + s * 0.08, 0.04);
      }
      for (const bell of bells) {
        const x = bell.x, z = bell.z - 1.06;
        bell.lamp = floor(g, x, bell.z, 1.23);
        const halo = disc(g, x, N.height, z, 1.18, SEA);
        cast(g, halo);
        rim(halo, 1.05, light);
        const note = disc(halo, 0, -0.57, 0.085, 0.155, GOLD);
        const body = shape(halo, [[-0.8, -0.49], [-0.56, -0.19], [-0.48, 0.38], [-0.22, 0.65], [0.22, 0.65],
          [0.48, 0.38], [0.56, -0.19], [0.8, -0.49]], JADE);
        body.position.z = 0.14;
        add(body, lines([-0.61, -0.32, 0, 0.61, -0.32, 0], light), 0, 0, 0.042);
        const stem = [x, 0.1, z, x, 1.24, z];
        for (const s of [-1, 1]) stem.push(x, 0.22, z, x + s * 0.45, 0, z);
        g.add(lines(stem, ink));
        bell.body = body;
        bell.note = note;
        const path = [stone, ...stars.filter(star => star.x * x >= 0), bell];
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1], b = path[i];
          const track = [a.x, 0.025, a.z, b.x, 0.025, b.z];
          g.add(lines(track, ink));
        }
      }
      for (const star of stars) {
        star.lamp = floor(g, star.x, star.z, 0.74);
        const disk = disc(g, star.x, STAR.high, star.z, 0.72, SEA);
        const points = Array.from({ length: 8 }, (_, j) => {
          const a = TAU * j / 8, r = j % 2 ? 0.17 : 0.59;
          return [Math.sin(a) * r, Math.cos(a) * r];
        });
        star.body = shape(disk, points, "ochre");
        star.body.position.z = 0.04;
        star.sign = new THREE.Group();
        star.sign.add(disk, lines([star.x, 0.12, star.z, star.x, STAR.high - 0.71, star.z], ink));
        g.add(star.sign);
        cast(g, disk, star.sign);
      }
      const sky = add(g, new THREE.Group(), 0, SKY.height, SKY.z);
      sky.rotation.x = -0.09;
      site.picture = makeKeepsake(kit, sky, index);
      site.sky = sky;
      site.rise = progress.harbour?.keeps & (1 << index) ? 1 : 0;
      site.light = (target, yes) => {
        target.lamp.material = coat(yes ? GOLD : SEA);
        if (target.body) target.body.material = coat(yes ? GOLD : JADE);
      };
    }
    return true;
  };
  if (editing || progress.harbour.gift) ensure();
  const frame = (dt, t, walker, open, current) => {
    if (!memory) return;
    if (open) memory.frame(dt, t);
    for (const site of sites) {
      const { group, index, stone, bells, stars, prize, sky, light } = site;
      const show = editing || (open && walker.distanceTo(group.position) < SKY.reach);
      const done = !!(progress.harbour?.keeps & (1 << index));
      const active = current?.site === site;
      const ready = active && memory.settled();
      group.visible = show;
      for (const item of [stone, ...bells, ...stars]) item.hit.userData.off = !show || done;
      prize.hit.userData.off = !show || !done;
      if (!show) continue;
      // From behind only the disc on the sand remains. Let taps above it pass.
      const offset = walker.z - group.position.z;
      const up = site.slate.visible = editing || offset > stone.z - 1.5;
      stone.hit.scale.y = up ? 1 : TABLET.flat / TABLET.height;
      stone.hit.position.set(0, up ? TABLET.centre : TABLET.flat / 2, up ? N.front - TABLET.inset : N.front);
      for (const star of stars) star.sign.visible = !done;
      light(stone, active || done);
      for (const star of stars) light(star, done || (active && current.notes.has(star)));
      for (const bell of bells) {
        const heard = done || (ready && current.voice === bell) || (active && current.on === bell);
        light(bell, heard);
        bell.note.position.x = !reduceMotion && heard && !done ? Math.sin(t * 6) * 0.21 : 0;
      }
      sky.visible = done || editing;
      if (!sky.visible) continue;
      site.rise = reduceMotion || editing ? 1 : Math.min(1, site.rise + dt / SKY.rise);
      const k = THREE.MathUtils.smoothstep(site.rise, 0, 1);
      sky.scale.setScalar(k);
      sky.position.y = SKY.height - (1 - k) * 1.2;
      site.picture.frame(t);
    }
    for (const { group, owner, shadow } of shadows) {
      const show = group.visible && owner.visible;
      if (show === shadow.visible) continue;
      shadow.visible = show;
      kit.putAway(shadow, !show);
    }
  };
  return { sites, meshes, targets, ensure, frame, memory: () => memory, origin: trail.position };
};
