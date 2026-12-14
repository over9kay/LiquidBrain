/* The cap in the whale's silhouette, seen from its own wharf. The meridian
   hoops cross a tiled dome. A door below carries the four empty mounts. */
import * as THREE from "three";

const ROOF = { radius: 5.2, height: 6.1, ribs: 12, rings: 5 };  // skydome and its curved seams
const TILE = "light-dark(#417183, #344971)";                    // the observatory's blue glaze
const GILT = "light-dark(#d3964e, #f8c677)";                    // brasswork

export const makeDome = (kit, group, z) => {
  const { flat, inkLine, lines, circleSegs } = kit;
  const g = new THREE.Group(), D = ROOF, r = D.radius, H = D.height, tau = Math.PI * 2;
  g.position.set(0, 0, z);
  group.add(g);
  const gold = flat(GILT), blue = flat(TILE), ink = inkLine("ink", 1.65), brass = inkLine(GILT, 2);
  const make = (geo, mat, x, y, depth = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, depth);
    g.add(m);
    return m;
  };
  const course = (a, b, y, h, m) => {
    make(new THREE.CylinderGeometry(a, b, h, 32), m, 0, y);
    for (const [radius, offset] of [[a, y + h / 2], [b, y - h / 2]]) {
      const o = lines(circleSegs(radius, radius, 48), ink);
      o.rotation.x = -Math.PI / 2;
      o.position.y = offset;
      g.add(o);
    }
  };
  course(r, r + 0.3, H / 2, H, flat("lav-lt"));
  course(r + 0.3, r + 0.48, 0.4, 0.8, flat("peach"));
  course(r + 0.32, r + 0.28, H - 0.2, 0.4, gold);
  const pale = flat("ochre"), dark = flat("lav"), lintel = flat("rose");
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.39, x = Math.sin(a) * (r + 0.25), depth = Math.cos(a) * (r + 0.25);
    for (const [y, h, w, mat] of [[2.88, 5.54, 1.52, pale], [2.78, 4.93, 1.06, i ? blue : dark], [5.51, 0.28, 1.78, lintel]]) {
      const offset = mat === pale ? 0 : 0.12;
      make(new THREE.BoxGeometry(w, h, 0.22), mat, x + Math.sin(a) * offset, y, depth + Math.cos(a) * offset).rotation.y = a;
    }
  }
  const sill = r + 0.64;
  make(new THREE.BoxGeometry(3.66, 4.8, 0.62), pale, 0, 2.4, sill);
  make(new THREE.BoxGeometry(2.84, 4.22, 0.65), flat("rock-dark"), 0, 2.09, sill + 0.05);
  make(new THREE.BoxGeometry(4.1, 0.36, 0.84), lintel, 0, 4.92, sill);
  make(new THREE.SphereGeometry(r, 48, 24, 0, tau, 0, Math.PI / 2), blue, 0, H);
  const marks = [];
  for (let i = 0; i < D.ribs; i++) {
    const a = tau * i / D.ribs;
    for (let j = 0; j < 20; j++) for (const k of [j, j + 1]) {
      const b = k * Math.PI / 40, t = (r + 0.03) * Math.cos(b);
      marks.push(t * Math.cos(a), H + (r + 0.03) * Math.sin(b), t * Math.sin(a));
    }
  }
  for (let j = 1; j <= D.rings; j++) {
    const b = j * Math.PI / (2 * D.rings + 2), t = (r + 0.035) * Math.cos(b);
    const seam = lines(circleSegs(t, t, 64), ink);
    seam.rotation.x = -Math.PI / 2;
    seam.position.y = H + (r + 0.035) * Math.sin(b);
    g.add(seam);
  }
  g.add(lines(marks, brass));
  course(0.58, 0.94, H + r, 0.76, gold);
  const dial = lines([...circleSegs(1.13, 1.13, 32), 0, -1.54, 0, 0, 1.42, 0, -1.4, 0, 0, 1.4, 0, 0], ink);
  dial.position.y = H + r + 1.49;
  g.add(dial);
  make(new THREE.SphereGeometry(0.39, 16, 8), gold, 0, dial.position.y);
  for (let i = 0; i < 4; i++) {
    const rim = lines(circleSegs(0.215, 0.215, 18), brass);
    rim.position.set((i - 1.5) * 0.6, 2.58, sill + 0.43);
    g.add(rim);
  }
};
