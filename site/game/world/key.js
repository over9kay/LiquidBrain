/* ------------------------------------------------------------------
   KEY — a key standing in the sand a little south of where a game
   starts, behind the lens, and the footprints that lead away from it.

   Neither can be seen by day, nor at night without a light: they only
   show where the light of the carried lantern falls (world/lantern.js).
   Click the key and the walker picks it up; from then on it hangs on
   the lantern's staff, and the cottage's door can be unlocked.

   What the key is for is not said in words. A plate beside it shows a
   house and a key (world/keyplate.js), and the footprints set out from
   the key toward the cottage, which stands far in the east, out of the
   picture: whoever dropped the key came from there.

   The key stands upright, stuck in the sand by its teeth and leaning
   a little, its flat side toward you: a brass shape with a fine
   outline and a crown of glints around its ring that twinkles. Lying
   flat it was too hard to see. The footprints are pairs of pen dashes
   on the ground.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const HOME = { x: -9, z: 84 };  // where it stands: south of the start (a game starts at z 26 on a wide screen and at 58 on a tall one), where the lens does not look
const SIZE = 1.35;              // how long the key is
const LEAN = 0.3;               // how far it leans over, in radians (0 = bolt upright)
const SUNK = 0.2;               // how much of its length is stuck in the sand
const GLINTS = { rays: 7, long: 0.24, pace: 2.4, ink: 0.95 };   // the glints around its ring: how many, their length, how fast they twinkle, how strongly they are drawn
const BRASS = "light-dark(#d9a93f, #ffc24d)";   // its own colour, by day and by night (it is only ever seen at night)
const EDGE = 1.6;               // the last stretch of the lantern's light over which a hidden thing fades in
const PRINTS = 9;               // how many footprints lead away from the key, toward the cottage
const PRINT = { long: 0.34, apart: 0.17, ink: 0.6, step: 0.62, from: 1.1 };   // a footprint: its length, how far left and right feet stand apart, how strongly it is drawn; how far one is from the next, and how far from the key the first one is
const FOUND = 0.5;              // how well lit the key must be before it can be clicked (0..1)

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeKey = (kit) => {
  const { scene, flat, inkLine, lines, circleSegs, progress, reduceMotion, put, cottage, lantern } = kit;
  const g = new THREE.Group();
  g.position.set(HOME.x, 0, HOME.z);
  g.rotation.y = 0.6;   // a turn of its own, which the map editor can change; the drawing itself always faces the lens (art, below)
  scene.add(g);
  put(g, "key", { label: "Key (seen by lantern light)", size: [1, SIZE, 1] });   // the map editor lists it

  // the key: a ring, a shaft and two teeth, drawn upright in a group that always faces south, toward the lens, however the map
  // editor has turned the thing; then stood on its teeth and leaned over
  const s = SIZE, ring = s * 0.19, fill = flat(BRASS, { side: THREE.DoubleSide, transparent: true, opacity: 0, polygonOffset: false, depthWrite: false });
  const shape = new THREE.Shape();
  shape.absarc(0, 0, ring, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, ring * 0.5, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const shaft = new THREE.Shape([[ring * 0.9, -0.04], [s - ring, -0.04], [s - ring, -0.24], [s - ring - 0.09, -0.24], [s - ring - 0.09, -0.12], [s - ring - 0.18, -0.12], [s - ring - 0.18, -0.21], [s - ring - 0.27, -0.21], [s - ring - 0.27, 0.04], [ring * 0.9, 0.04]].map(([x, y]) => new THREE.Vector2(x, y)));
  const body = new THREE.Mesh(new THREE.ShapeGeometry([shape, shaft], 14), fill);
  const sp = shaft.getPoints(), outline = [...circleSegs(ring, ring, 16), ...circleSegs(ring * 0.5, ring * 0.5, 10)];
  for (let i = 0; i < sp.length - 1; i++) outline.push(sp[i].x, sp[i].y, 0.01, sp[i + 1].x, sp[i + 1].y, 0.01);
  const line = inkLine(kit.SHADE_INK, 1.3, { over: 0, wob: 0.2, opacity: 0 });   // dark ink, to stand against the lit ground
  // a crown of short glints around the ring: they are what catches the eye
  const glint = inkLine(BRASS, 1.6, { over: 0, wob: 0.3, opacity: 0 });
  const glints = [];
  for (let j = 0; j < GLINTS.rays; j++) {
    const a = Math.PI * (0.62 + j / (GLINTS.rays - 1) * 1.3), r0 = ring + 0.13, r1 = r0 + GLINTS.long * (j % 2 ? 0.6 : 1);
    glints.push(Math.cos(a) * r0, Math.sin(a) * r0, 0.01, Math.cos(a) * r1, Math.sin(a) * r1, 0.01);
  }
  const rays = lines(glints, glint);
  const art = new THREE.Group(), stood = new THREE.Group();
  stood.add(body, lines(outline, line), rays);
  stood.rotation.z = -Math.PI / 2 + LEAN;   // the shaft points down into the sand, the ring is up
  stood.position.y = (s - ring) * Math.cos(LEAN) - SUNK;
  art.rotation.y = -g.rotation.y;
  art.add(stood);
  // a few dashes of heaped sand where it goes into the ground
  art.add(lines([-0.3, 0.03, 0.06, -0.08, 0.03, 0.1, 0.02, 0.03, 0.12, 0.3, 0.03, 0.07, -0.16, 0.03, 0.2, 0.12, 0.03, 0.22], line));
  g.add(art);

  // what the pointer hits: more room than the small drawing itself
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, s + 0.4, 8));
  mesh.position.set(0, (s + 0.4) / 2, 0);
  mesh.visible = false;
  mesh.userData.key = true;
  mesh.userData.off = true;   // until it is lit
  g.add(mesh);
  g.updateWorldMatrix(true, true);
  const at = new THREE.Vector3(0, 0, 0).applyMatrix4(g.matrixWorld);   // where it stands, out on the plain

  // the footprints: they come from the cottage's steps, far off, and only the last of them are left, the ones nearest the key.
  // Left foot and right foot in turn, each a set of strokes of its own so that each one shows only when the light has reached it
  const from = cottage.way[cottage.way.length - 1], prints = [];
  for (let i = 0; i < PRINTS; i++) {
    const dx = at.x - from.x, dz = at.z - from.z, d = Math.hypot(dx, dz), nx = -dz / d, nz = dx / d, side = i % 2 ? 1 : -1;
    const k = 1 - (PRINT.from + i * PRINT.step) / d, bend = Math.sin(i / PRINTS * Math.PI) * 0.25;
    const x = from.x + dx * k + nx * (bend + side * PRINT.apart), z = from.z + dz * k + nz * (bend + side * PRINT.apart);
    const hx = dx / d * PRINT.long / 2, hz = dz / d * PRINT.long / 2;
    const mat = inkLine(kit.SHADE_INK, 5, { over: 0, wob: 0.3, opacity: 0 });
    // the sole, and a small dash for the heel behind it
    const m = lines([x - hx * 0.3, 0.035, z - hz * 0.3, x + hx, 0.035, z + hz, x - hx * 1.25, 0.035, z - hz * 1.25, x - hx * 0.8, 0.035, z - hz * 0.8], mat);
    m.renderOrder = -0.7;
    scene.add(m);
    prints.push({ x, z, mat, m });
  }

  let taken = !!progress.key;
  // how well a spot on the ground is lit by the lantern just now (0..1): nothing unless it is carried and burning
  const lit = (x, z) => { const l = lantern.light(); return lantern.held() ? l.power * smooth((l.reach - Math.hypot(x - l.x, z - l.z)) / EDGE) : 0; };
  return {
    mesh, at,
    taken: () => taken,
    take: () => { taken = true; mesh.userData.off = true; },
    // every frame: the key and each footprint show as far as the lantern's light lies on them
    frame: (t = 0) => {
      const k = taken ? 0 : lit(at.x, at.z);
      g.visible = k > 0.01;
      fill.opacity = line.opacity = k;
      // the glints twinkle: they swell and shrink a little, and hold still for those who asked for less motion
      const twinkle = reduceMotion ? 1 : 0.8 + 0.2 * Math.sin(t * GLINTS.pace);
      glint.opacity = k * GLINTS.ink * (reduceMotion ? 1 : 0.75 + 0.25 * Math.sin(t * GLINTS.pace + 1));
      rays.scale.setScalar(twinkle);
      if (!taken) mesh.userData.off = k < FOUND;
      for (const p of prints) { const o = lit(p.x, p.z) * PRINT.ink; p.m.visible = o > 0.01; p.mat.opacity = o; }
    },
  };
};
