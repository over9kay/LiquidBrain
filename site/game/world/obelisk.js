/* ------------------------------------------------------------------
   OBELISK — a very small obelisk that holds the runestone w.

   It stands among the curl trees north-west of the start, a little
   taller than the wanderer, so that the word on it can be read even
   on a phone. Four runes are cut down its face, one
   above the other: the wind's name, w i n d. The w is not cut: it is a
   runestone set into a socket at the top (drawn by world/runes.js,
   which hangs it in `socket`).

   While the w is in it the obelisk glows, faintly by day and clearly
   at night, and a ring of stirred sand lies round it. Inside that ring
   the wanderer flies, as it does when the word stands in the slots of
   the front stone (scene.js, "the rune stone"); over the ring's edge
   it comes down again. Clicked, the w drops out into the sand and the
   wanderer takes it (scene.js); the glow dies, the ring stills, and
   from then on only the word in the slots gives flight.
------------------------------------------------------------------- */
import * as THREE from "three";
import { runeSegs } from "./runes.js";

/* tweak freely */
const HOME = { x: -52, z: -82 };   // where it stands: among the curl trees north-west of the start (where the lost d lay before)
const BODY = { foot: 0.5, top: 0.38, tall: 2.4, cap: 0.36 };   // half its width at the foot and at the top, the height of its shaft, the height of the small pyramid on top
const CELLS = { top: 2.07, pitch: 0.52, size: 0.42, deep: 0.05 };   // the four cells down its face: the middle of the top one, how far apart they are, how wide each is, how deep the socket is
const CUT = ["i", "n", "d"];       // the runes cut under the socket, top to bottom
const REACH = 40;                  // the ring round it: inside this many units the wanderer flies while the w is in
const RING = { dashes: 150, long: 0.5, pen: 1.3, ink: 0.35, stir: 0.035 };   // the ring of stirred sand: how many dashes, how long each is, its pen, how strongly it shows, how fast it turns (radians a second)
const GLOW = { color: "light-dark(#fff8e0, #ffe6a8)", day: 0.6, night: 1, face: 0.55, rays: 0.85, cut: 0.9, pace: 1.3, swell: 0.08, fade: 1.6 };   // its light (the light of a word in the slots): how strong by day and at night, on its face, in its rays and in its cut runes; how fast it swells and sinks and by how much; the seconds it takes to die once the w is out
const HIT = { radius: 1.2, tall: 3 };   // what the pointer hits: more room than the small stone itself

export const makeObelisk = (kit) => {
  const { scene, flat, shaded, hollow, inkLine, lines, cast, clip, sinks, put, reduceMotion, OUTLINE } = kit;
  const g = new THREE.Group();
  g.position.set(HOME.x, 0, HOME.z);
  scene.add(g);
  put(g, "wind-obelisk", { label: "Small WIND obelisk (holds the w)", size: [1.1, 2.8, 1.1] });   // the map editor lists it

  /* ---------- the stone: a shaft that narrows upward, and a small pyramid on it ---------- */
  const half = (y) => BODY.foot + (BODY.top - BODY.foot) * (y / BODY.tall);   // half its width at height y
  const lean = Math.atan2(BODY.foot - BODY.top, BODY.tall);                   // how far each face leans back
  const c = (sx, y, sz) => [sx * half(y), y, sz * half(y)];
  const apex = [0, BODY.tall + BODY.cap, 0];
  const faces = [   // each face as its corners, counter-clockwise seen from outside; the front one (toward the lens) is the pale one
    { pale: true, pts: [c(-1, 0, 1), c(1, 0, 1), c(1, BODY.tall, 1), c(-1, BODY.tall, 1)] },
    { pale: false, pts: [c(1, 0, 1), c(1, 0, -1), c(1, BODY.tall, -1), c(1, BODY.tall, 1)] },
    { pale: false, pts: [c(1, 0, -1), c(-1, 0, -1), c(-1, BODY.tall, -1), c(1, BODY.tall, -1)] },
    { pale: true, pts: [c(-1, 0, -1), c(-1, 0, 1), c(-1, BODY.tall, 1), c(-1, BODY.tall, -1)] },   // the left one: lit from the left like everything here
    { pale: true, pts: [c(-1, BODY.tall, 1), c(1, BODY.tall, 1), apex] },
    { pale: false, pts: [c(1, BODY.tall, 1), c(1, BODY.tall, -1), apex] },
    { pale: false, pts: [c(1, BODY.tall, -1), c(-1, BODY.tall, -1), apex] },
    { pale: true, pts: [c(-1, BODY.tall, -1), c(-1, BODY.tall, 1), apex] },
  ];
  const pale = flat("lav-lt"), dark = shaded("lav");
  for (const f of faces) {
    const tri = f.pts.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(tri.flatMap(i => f.pts[i]), 3));
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, f.pale ? pale : dark));
  }
  const edge = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) edge.push(...c(sx, 0, sz), ...c(sx, BODY.tall, sz), ...c(sx, BODY.tall, sz), ...apex);
  for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) for (const y of [0, BODY.tall]) edge.push(...c(a[0], y, a[1]), ...c(b[0], y, b[1]));
  g.add(lines(edge, inkLine("ink", 1.8, OUTLINE)));

  /* ---------- its face: the socket at the top, the three runes cut under it, and the light on it ---------- */
  const onFace = (x, y, proud = 0.012) => [x, y, half(y) + proud];   // a point on the front face
  const cellY = (i) => CELLS.top - i * CELLS.pitch;                  // the middle of cell i, the top one first
  // the socket: a dark square, edged
  {
    const h = CELLS.size / 2, y = cellY(0), q = [onFace(-h, y - h, 0.006), onFace(h, y - h, 0.006), onFace(h, y + h, 0.006), onFace(-h, y + h, 0.006)];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => q[i]), 3));
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, hollow("lav", { polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
    g.add(lines([0, 1, 1, 2, 2, 3, 3, 0].flatMap(i => onFace(...q[i].slice(0, 2), 0.014)), inkLine("ink", 1.4, { over: 0.02, wob: 0.4 })));
  }
  // the w's place: a group in the socket, turned like the face. runes.js hangs the runestone in it
  const socket = new THREE.Group();
  socket.position.set(...onFace(0, cellY(0), -CELLS.deep));
  socket.rotation.x = -lean;
  g.add(socket);
  // the cut runes: once in plain ink, and once more in the glow's colour over it, which fades with the glow
  const cutSegs = [];
  CUT.forEach((letter, n) => {
    const s = runeSegs(letter, 0, cellY(n + 1), CELLS.size * 0.42, 0);
    for (let i = 0; i < s.length; i += 3) cutSegs.push(...onFace(s[i], s[i + 1], 0.014));
  });
  g.add(lines(cutSegs, inkLine("ink", 2.4, { over: 0.02, wob: 0.4 })));
  const cutLit = inkLine(GLOW.color, 2.4, { over: 0, wob: 0.4, opacity: 0 });
  const litRunes = lines(cutSegs.map((v, i) => (i % 3 === 2 ? v + 0.004 : v)), cutLit);
  litRunes.renderOrder = 0.2;
  g.add(litRunes);
  // a paler face while it glows, and short rays to either side of it
  const faceMat = flat(GLOW.color, { transparent: true, opacity: 0, polygonOffset: false, depthWrite: false });
  {
    const q = [onFace(-half(0.05) + 0.02, 0.05, 0.008), onFace(half(0.05) - 0.02, 0.05, 0.008), onFace(half(BODY.tall) - 0.02, BODY.tall - 0.03, 0.008), onFace(-half(BODY.tall) + 0.02, BODY.tall - 0.03, 0.008)];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => q[i]), 3));
    const glow = new THREE.Mesh(geo, faceMat);
    glow.renderOrder = 0.1;   // over the stone's face, under its runes
    g.add(glow);
  }
  const rayMat = inkLine(GLOW.color, 1.6, { over: 0, wob: 0.4, opacity: 0 });
  {
    const rays = [];
    for (const side of [-1, 1]) for (const [y, tilt, long] of [[0.6, -0.08, 0.4], [1.35, 0.04, 0.55], [2.05, 0.12, 0.45], [2.55, 0.2, 0.32]]) {
      const from = half(y) + 0.14;
      rays.push(side * from, y, half(y), side * (from + long), y + tilt, half(y));
    }
    g.add(lines(rays, rayMat));
  }

  /* ---------- the ring of stirred sand round it ---------- */
  const ringMat = inkLine("ink", RING.pen, { over: 0, wob: 0.3, opacity: 0 });
  const ring = new THREE.Group();
  {
    const segs = [];
    for (let i = 0; i < RING.dashes; i++) {
      const a = (i / RING.dashes) * Math.PI * 2, b = a + RING.long / REACH, r = REACH * (1 + 0.015 * Math.sin(i * 2.3));
      segs.push(Math.cos(a) * r, 0.03, Math.sin(a) * r, Math.cos(b) * r, 0.03, Math.sin(b) * r);
    }
    ring.add(lines(segs, ringMat));
  }
  g.add(ring);

  /* ---------- its shadow, its place in the walker's way, and sinking before the lens ---------- */
  clip(g);
  g.updateWorldMatrix(true, true);
  const shadow = cast([0, BODY.tall].flatMap(y => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => new THREE.Vector3(...c(sx, y, sz)).applyMatrix4(g.matrixWorld).toArray())));
  scene.add(shadow);
  const at = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld);
  const box = { minX: at.x - BODY.foot, maxX: at.x + BODY.foot, minZ: at.z - BODY.foot, maxZ: at.z + BODY.foot };
  sinks(g, box.maxZ, [shadow]);

  // what the pointer hits: the stone and a little room round it, as long as the w is in it
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(HIT.radius, HIT.radius, HIT.tall, 8));
  mesh.position.y = HIT.tall / 2;
  mesh.visible = false;
  mesh.userData.rune = "w";
  g.add(mesh);

  let lit = 1, night = 1, full = true;
  return {
    box,      // the walker goes round it
    at,       // where it stands
    socket,   // where the runestone w sits while it is in it (runes.js)
    mesh,     // what the pointer hits (userData.rune names the runestone in it)
    // is a place within the ring? (only while the w is in it)
    near: (p) => full && Math.hypot(p.x - at.x, p.z - at.z) < REACH,
    night: (k) => { night = k; },
    // every frame. holds: is the w still in it. With it out the glow dies and the ring stills, over GLOW.fade seconds
    frame: (dt, t, holds) => {
      full = holds;
      mesh.userData.off = !holds;
      lit = reduceMotion ? (holds ? 1 : 0) : THREE.MathUtils.clamp(lit + (holds ? 1 : -1) * dt / GLOW.fade, 0, 1);
      const swell = reduceMotion ? 1 : 1 + GLOW.swell * Math.sin(t * GLOW.pace);
      const k = lit * (GLOW.day + (GLOW.night - GLOW.day) * night) * swell;
      faceMat.opacity = GLOW.face * k;
      rayMat.opacity = GLOW.rays * k;
      cutLit.opacity = GLOW.cut * k;
      ringMat.opacity = RING.ink * lit;
      ring.visible = lit > 0.01;
      if (!reduceMotion) ring.rotation.y += RING.stir * dt;
    },
  };
};
