/* ------------------------------------------------------------------
   KEY — a key lying on the ground before the cottage, and the
   footprints that lead to it from the door.

   Neither can be seen by day, nor at night without a light: they only
   show where the light of the carried lantern falls (world/lantern.js).
   Click the key and the walker picks it up; from then on it hangs on
   the lantern's staff, and the cottage's door can be unlocked.

   Drawn flat on the ground: a small brass shape with a fine outline
   and three short glints, and the footprints as pairs of pen dashes.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const AT = [3.4, 5.4];          // where it lies, measured from the cottage's own middle: to the right of the door, out in front
const SIZE = 1.15;              // how long the key is
const BRASS = "light-dark(#d9a93f, #ffc24d)";   // its own colour, by day and by night (it is only ever seen at night)
const EDGE = 1.6;               // the last stretch of the lantern's light over which a hidden thing fades in
const PRINTS = 9;               // how many footprints lead from the steps to the key
const PRINT = { long: 0.34, apart: 0.17, ink: 0.6 };   // a footprint: its length, how far left and right feet stand apart, how strongly it is drawn
const FOUND = 0.5;              // how well lit the key must be before it can be clicked (0..1)

const smooth = (k) => { k = THREE.MathUtils.clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const makeKey = (kit) => {
  const { scene, flat, inkLine, lines, circleSegs, progress, put, cottage, lantern } = kit;
  const g = new THREE.Group();
  const home = cottage.spot(AT[0], 0, AT[1]);
  g.position.set(home.x, 0, home.z);
  g.rotation.y = 0.6;   // it lies askew, as a dropped thing does
  scene.add(g);
  put(g, "key", { label: "Key (seen by lantern light)", size: [1, 0.4, 1] });   // the map editor lists it

  // the key, lying flat: a ring, a shaft and two teeth
  const s = SIZE, ring = s * 0.19, fill = flat(BRASS, { side: THREE.DoubleSide, transparent: true, opacity: 0, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
  const shape = new THREE.Shape();
  shape.absarc(0, 0, ring, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, ring * 0.5, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const shaft = new THREE.Shape([[ring * 0.9, -0.03], [s - ring, -0.03], [s - ring, -0.19], [s - ring - 0.07, -0.19], [s - ring - 0.07, -0.1], [s - ring - 0.15, -0.1], [s - ring - 0.15, -0.17], [s - ring - 0.22, -0.17], [s - ring - 0.22, 0.03], [ring * 0.9, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)));
  const body = new THREE.Mesh(new THREE.ShapeGeometry([shape, shaft], 14), fill);
  body.rotation.x = -Math.PI / 2;
  body.position.y = 0.03;
  body.renderOrder = -0.7;   // over the lantern's light on the ground
  const flatSegs = (list) => { const out = []; for (let i = 0; i < list.length; i += 3) out.push(list[i], 0.04, -list[i + 1]); return out; };   // (x, y) on the page becomes (x, z) on the ground
  const sp = shaft.getPoints(), outline = [...circleSegs(ring, ring, 16), ...circleSegs(ring * 0.5, ring * 0.5, 10)];
  for (let i = 0; i < sp.length; i++) { const p = sp[i], q = sp[(i + 1) % sp.length]; if (i < sp.length - 1) outline.push(p.x, p.y, 0, q.x, q.y, 0); }
  const line = inkLine(kit.SHADE_INK, 0.9, { over: 0, wob: 0.2, opacity: 0 });   // dark ink, to stand against the lit ground
  // three short glints beside it: they are what catches the eye
  const glint = inkLine(BRASS, 1.5, { over: 0, wob: 0.3, opacity: 0 });
  const glints = [[-0.75, 0.55], [-0.2, 0.95], [0.55, 0.8]].flatMap(([a, len]) => { const c = Math.cos(a + Math.PI / 2), si = Math.sin(a + Math.PI / 2), r = ring + 0.16; return [c * r + 0.1, si * r, 0, c * (r + len * 0.3) + 0.1, si * (r + len * 0.3), 0]; });
  g.add(body, lines(flatSegs(outline), line), lines(flatSegs(glints), glint));

  // what the pointer hits: more room than the small drawing itself
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.7, 8));
  mesh.position.set(s * 0.4, 0.35, 0);
  mesh.visible = false;
  mesh.userData.key = true;
  mesh.userData.off = true;   // until it is lit
  g.add(mesh);
  g.updateWorldMatrix(true, true);
  const at = new THREE.Vector3(s * 0.4, 0, 0).applyMatrix4(g.matrixWorld);   // its middle, out on the plain

  // the footprints: from the foot of the steps to the key, left foot and right foot in turn, each a set of strokes of its own
  // so that each one shows only when the light has reached it
  const from = cottage.way[cottage.way.length - 1], prints = [];
  for (let i = 0; i < PRINTS; i++) {
    const k = (i + 0.6) / (PRINTS + 0.4), bend = Math.sin(k * Math.PI) * 0.7;
    const dx = at.x - from.x, dz = at.z - from.z, d = Math.hypot(dx, dz), nx = -dz / d, nz = dx / d, side = i % 2 ? 1 : -1;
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
    frame: () => {
      const k = taken ? 0 : lit(at.x, at.z);
      g.visible = k > 0.01;
      fill.opacity = line.opacity = k;
      glint.opacity = k * 0.9;
      if (!taken) mesh.userData.off = k < FOUND;
      for (const p of prints) { const o = lit(p.x, p.z) * PRINT.ink; p.m.visible = o > 0.01; p.mat.opacity = o; }
    },
  };
};
