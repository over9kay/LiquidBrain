/* ------------------------------------------------------------------
   THE WALKER — the figure you walk with, its outline, its shadows,
   and the light a lamp throws on it.

   The figure itself is the wanderer from characters.js; this file
   dresses it for the scene. makeWalker() is called once by scene.js.
------------------------------------------------------------------- */
import { THREE, pen, scene, flat, figureShadow, parts, smooth, reduceMotion } from "./kit.js";
import { makeWanderer } from "./characters.js";

// the wanderer (characters.js): a small cloaked 3D figure in two flat tones. Its outline is an ink shell
// behind each rounded part; the small hard-edged bits (the hood's tip) are dark enough without, the scarf's ribbon brings its own inked edges,
// and the legs are two bare strokes of ink.
/* lamps: things that give off light the wanderer can walk into (the glowing stones, the torch, the cottage's windows).
   A part lists its own by returning lamps: [{ at (Vector3), reach, color, power() }]; power is 0..1 just now (0 by day
   for a lamp that only burns at night). The nearest one that reaches the wanderer lights the side turned to it and throws
   a second shadow away from it. A lamp that says trueShadows (the lantern) throws its shadows itself, of the wanderer and of
   everything else its light falls on (kit.js, lanternLight): for that one the second shadow here stays away. walkerLamp is what the pen is told: where that lamp is and, in at.w, how strongly it reaches */
const LAMP_SHADE = 0.8;    // how dark the shadow a lamp throws can get, measured against the sun's
const LAMP_TURN = 5;       // how quickly the light comes up and goes down as you walk in and out of it (higher = quicker)

/* the wanderer's outline: an ink shell behind each rounded part (this is used for the one who comes out of the cottage too, world/copy.js) */
const outline = (wanderer) => {
  const shells = [], cape = wanderer.cape;
  for (const m of wanderer.solids) {
    const type = m.geometry.type;
    if (type === "BoxGeometry" || type === "ConeGeometry" || type === "CylinderGeometry" || m.userData.unlined) continue;
    if (type !== "LatheGeometry") { shells.push(pen.shell(m)); continue; }
    // the cloak (and the tunic under it) is open at the bottom, so its shell would leave the hem unlined. Give the shell its own
    // geometry: the same (moving) points, hem normals bent downward, and a cap across the hem ring.
    const g = m.geometry, n = g.parameters.points.length, segs = g.parameters.segments;
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", g.attributes.position);
    const nrm = g.attributes.normal.clone();
    for (let i = 0; i <= segs; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(nrm, i * n);
      v.y -= 1.2; v.normalize();
      nrm.setXYZ(i * n, v.x, v.y, v.z);
    }
    sg.setAttribute("normal", nrm);
    const idx = Array.from(g.index.array);
    for (let i = 1; i < segs - 1; i++) idx.push(0, n * (i + 1), n * i);
    sg.setIndex(idx);
    const shell = pen.shell(m, sg);
    shells.push(shell);
    if (m !== cape.mesh) continue;
    // the cloak has a second outline for when it is open, in flight: then it is a sheet of cloth, and the figure lays that
    // sheet out for the pen with a little thickness (cape.lined, characters.js). The figure shows whichever of the two fits
    cape.closed.add(shell);
    const sheet = pen.shell(m, cape.lined);
    cape.open.add(sheet);
    shells.push(sheet);
  }
  return shells;
};

const makeWalker = () => {
  const walkerLamp = { at: new THREE.Vector4(0, 3, 0, 0), color: new THREE.Color("#fff3cf"), from: null };
  const wanderer = makeWanderer({ flat: (name, extra = {}) => pen.hatch(flat(name, { polygonOffset: false, ...extra }), { marks: false, round: true, lamp: walkerLamp }), reduceMotion });
  const walker = wanderer.group;
  scene.add(walker);
  const walkerShells = outline(wanderer);
  // its shadow: the figure's own shape on the ground, walking as it walks
  const walkerShadow = figureShadow(wanderer.solids, walker.position);
  // …and the one a lamp throws, when a lamp is near
  const walkerLampShadow = figureShadow(wanderer.solids, walker.position, walkerLamp);

  /* which lamp reaches the wanderer just now, and how strongly. One at a time: the light of the last one goes down before the next comes up */
  const lampFrame = (dt) => {
    let best = null, most = 0;
    for (const p of Object.values(parts)) for (const l of p.group.visible ? p.result.lamps || [] : []) {   // a part that is not drawn just now (it belongs to another time) lights nobody
      const d = Math.hypot(l.at.x - walker.position.x, l.at.z - walker.position.z);
      if (d >= l.reach) continue;
      const k = l.power() * smooth(1 - d / l.reach);
      if (k > most) { most = k; best = l; }
    }
    const L = walkerLamp;
    if (best !== L.from && (reduceMotion || L.at.w < 0.02)) L.from = best;
    // The carried lantern can move or change flame without changing identity.
    if (L.from) {
      L.at.set(L.from.at.x, L.from.at.y, L.from.at.z, L.at.w);
      L.color.copy(L.from.color);
    }
    const aim = best && best === L.from ? most * LAMP_SHADE : 0;
    L.at.w = reduceMotion ? aim : L.at.w + (aim - L.at.w) * (1 - Math.exp(-dt * LAMP_TURN));
    const shows = L.at.w > 0.004 && !(L.from && L.from.trueShadows);
    for (const m of walkerLampShadow.userData.meshes) m.visible = shows;
  };

  return { wanderer, walker, walkerShells, walkerShadow, walkerLampShadow, lampFrame };
};

export { makeWalker, outline, LAMP_SHADE };
