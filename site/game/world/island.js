/* ------------------------------------------------------------------
   ISLAND — the island of ruins that hangs in the sky over the avenue,
   its shadow on the sand, and the cold bowl that stands under it.

   A flat-topped rock, torn loose long ago, with smaller pieces hanging
   to its west (each higher than the last) and to its east (each lower).
   What is left of an old observatory stands on it: a dome, columns,
   an arch, and a stair of slabs that hangs from its southern tip and
   ends in the air. It is seen from the very first picture, pale as
   things far off, and gains colour as you walk up the avenue until its
   underside fills the sky overhead. Nobody can get up there yet.

   By day its shadow lies on the sand east of the road and wanders with
   the sun. Under the stair, beside the road, stands a wide stone bowl
   with soot in it and a flame cut into its foot: cold and empty.

   The lens only ever looks north, so the island is always seen from
   the south and from below. Its faces are three flat tones (lit,
   shade, dark); a fine line runs along its sharp edges, and a firm
   line round all of it as it is seen from where the lens stands.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const HOME = { x: -14, z: -380 };   // the middle of the island, over the first stretch of the avenue
const TOP = 122;                    // how high its ground lies above the plain
const RIM = 6;                      // the height of the low cliff round its top
const KEEL = 40;                    // how far the rock hangs down under that, at its deepest
// its outline seen from above, point by point round its middle [x, z] (north is less z): the tip in the south is where the stair hangs
const PLAN = [[-13, -72], [36, -72], [66, -58], [61, -38], [47, -20], [56, 2], [47, 21], [34, 41], [5, 54], [-16, 70], [-29, 57], [-66, 35], [-42, 21], [-52, 1], [-43, -20], [-66, -37], [-52, -58]];
const TIP = 9;                      // which point of the outline is the southern tip
const SPINE = [-40, 44];            // the rock narrows toward a keel that runs under its middle from this z to this z
const RINGS = [[0.74, 0.38], [0.42, 0.74], [0.1, 1]];   // it narrows in rings: how much of its width is left at each, and how much of the keel's depth is reached
const DEEPEST = { z: 16, over: 80, least: 0.5 };   // where along the island the keel hangs lowest; how far from there it has risen to its least depth (a share of KEEL)
/* the pieces that hang beside it: [x, z, the height of its top, its size, a vane on it?]. West: the weather stairs, each higher
   than the last; east: the lee stones, each lower; and a few strays */
const PIECES = [
  [-86, 8, 117, 9], [-106, -4, 124, 8], [-127, 10, 131, 9], [-147, -2, 138, 8], [-170, 4, 146, 10, true],
  [84, -6, 105, 10], [105, 8, 96, 9], [126, -8, 87, 8], [145, 8, 78, 9], [168, 2, 69, 10, true],
  [-84, -62, 128, 5], [98, -52, 121, 4], [-62, 86, 96, 4], [58, 74, 90, 5],
];
const PIECE = { points: 7, rim: 0.25, keel: 1.5, rings: [[0.62, 0.45], [0, 1]] };   // a piece: the corners of its outline, its cliff and its depth (both as shares of its size), and how it narrows to a point
/* the ruins on the island, measured from its middle and standing on its ground. Seen from below, only what stands near its
   southern edges, or stands tall, rises over the rim: so the columns line the edges and the dome stands on a high drum */
const DOME = { x: 2, z: -30, r: 25, drum: 28 };
const COLUMNS = [[-26, 51, 20], [-38, 43, 20], [-50, 36, 11], [-60, 31, 20], [44, 19, 20], [51, 6, 8]];   // [x, z, height]; the first two carry a beam
const COLUMN = 1.7;                 // a column's half width at its foot
const ARCH = { x: 24, z: 42, half: 6, post: 9, thick: 2.2 };   // the arch at the south-east edge: half its opening, the height of its posts, its thickness
const MARKER = { x: -12, z: 58, wide: 1.8, tall: 9 };         // the small obelisk at the head of the stair
const STAIR = { slabs: 5, wide: 7, deep: 3, thick: 1, out: 3.4, down: 2.2 };   // the stair that hangs from the tip: each slab lies this far further out and this much lower than the one before
const VANE = { post: 9, bar: 11, thick: 0.9 };                // the wind vane on the outermost piece of each side
const ROOTS = [[2, 1, 16], [6, 1, 12], [11, 1, 20], [14, 1, 14], [9, 2, 18], [4, 2, 22], [12, 2, 15]];   // what hangs down under the rock (roots, a chain): from which point of the outline, at which ring, and how long
/* its colours by day and by night (a palette of its own, like the mountain's): the lit tone, the shade tone, the dark of its
   underside, and the haze it pales into with distance */
const ROCK = { lit: "light-dark(#c2d2de,#424e7c)", shade: "light-dark(#9db3ca,#313b66)", dark: "light-dark(#7f98b6,#252d52)", haze: "light-dark(#e6efe9,#6f6594)" };
const TONE = { lit: -0.2, shade: -0.7 };   // which tone a face gets by how it is turned to the light (1 = straight at it, -1 = straight away): lit above the first, shade above the second, dark below
const CREASE = 50;                  // a fine line runs along an edge where the rock turns by more than this many degrees
const AIR = { near: 150, far: 520, most: 0.5 };   // from `far` away it has paled into the haze by `most` (0..1); nearer than `near` not at all
const INK = { firm: [0.72, 1], fine: [0.3, 0.75] };   // how strong its outline and its fine lines are from far away and from close by
const REDRAW = 0.75;                  // its outline is worked out anew when the lens has moved this far
const BOWL = { x: -16, z: 92, foot: [1.9, 1.1], neck: 1, wide: 3.2, lip: 1.9, thick: 0.12, soot: 2.85, room: 0.85, redraw: 0.15 };   // the bowl: where it stands, measured from the island's middle; its square foot (width, height); half the width of the bowl where it sits on the foot and at its lip; how high the lip is; how thick; how wide the round of soot in it; how much of its width the walker keeps clear of; and how far the lens moves before its outline is worked out anew
const FLAME = { tall: 0.66, wide: 0.22, y: 0.22 };   // the flame cut into the front of the bowl's foot: its height, half its width, how high above the ground it begins

const LIGHT = new THREE.Vector3(-0.62, 0.62, 0.48).normalize();   // where the light comes from: the left, above, a little toward you (as the pen has it)
const smooth = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

/* a set of solid things drawn as one. Every flat face gets one of three tones by how it is turned to the light. inner: the
   edges that are always drawn (a sharp fold, the border between two tones, an open rim); outline(eye): the edges that are the
   thing's outline as seen from `eye`, one stroke after the other the way a hand would go round it */
const makeBody = () => {
  const verts = [], faces = [], sides = new Map();
  // one solid: any shape of triangles, set in its place by `at`. sure: its faces are known to be turned outward (three.js's
  // own shapes are); otherwise that is worked out here, which needs a shape that is closed all round
  const add = (geo, at = null, sure = true) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (at) g.applyMatrix4(at);
    const p = g.attributes.position, ids = new Map(), mine = [];
    // corners that lie in the same spot are one corner, so that it is known which faces meet along an edge
    const id = (i) => {
      const k = `${Math.round(p.getX(i) * 40)},${Math.round(p.getY(i) * 40)},${Math.round(p.getZ(i) * 40)}`;
      if (!ids.has(k)) { ids.set(k, verts.length); verts.push(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i))); }
      return ids.get(k);
    };
    for (let i = 0; i < p.count; i += 3) {
      const v = [id(i), id(i + 1), id(i + 2)];
      if (v[0] !== v[1] && v[1] !== v[2] && v[0] !== v[2]) mine.push({ v });
    }
    if (!sure) {
      // turn every face the same way round as its neighbours…
      const along = new Map();
      mine.forEach((f) => { for (let e = 0; e < 3; e++) { const a = f.v[e], b = f.v[(e + 1) % 3], k = a < b ? `${a}|${b}` : `${b}|${a}`; if (!along.has(k)) along.set(k, []); along.get(k).push(f); } });
      const runs = (f, a, b) => f.v.some((v, e) => v === a && f.v[(e + 1) % 3] === b);
      const todo = [mine[0]];
      mine[0].seen = true;
      while (todo.length) {
        const f = todo.pop();
        for (let e = 0; e < 3; e++) {
          const a = f.v[e], b = f.v[(e + 1) % 3];
          for (const o of along.get(a < b ? `${a}|${b}` : `${b}|${a}`)) {
            if (o.seen) continue;
            if (runs(o, a, b)) o.v.reverse();   // two neighbours run along their shared edge in opposite directions
            o.seen = true;
            todo.push(o);
          }
        }
      }
      // …and all of them outward: a closed shape turned outward holds a room of more than nothing
      let room = 0;
      for (const f of mine) room += verts[f.v[0]].dot(new THREE.Vector3().crossVectors(verts[f.v[1]], verts[f.v[2]]));
      if (room < 0) for (const f of mine) f.v.reverse();
    }
    for (const f of mine) {
      const [a, b, c] = f.v.map(i => verts[i]);
      f.n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      if (f.n.length() < 1e-7) continue;   // three corners in a row: no face at all
      f.n.normalize();
      f.c = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
      const lit = f.n.dot(LIGHT);
      f.tone = lit > TONE.lit ? 0 : lit > TONE.shade ? 1 : 2;
      faces.push(f);
      for (let e = 0; e < 3; e++) {
        const s = f.v[e], t = f.v[(e + 1) % 3], k = s < t ? `${s}|${t}` : `${t}|${s}`;
        if (!sides.has(k)) sides.set(k, []);
        sides.get(k).push({ f, a: s, b: t });
      }
    }
  };
  // once everything is added: the faces of each tone as one shape, the lines that are always drawn, and outline(eye)
  const finish = () => {
    const geos = [0, 1, 2].map((tone) => {
      const pos = [], nor = [];
      for (const f of faces) if (f.tone === tone) for (const i of f.v) { pos.push(verts[i].x, verts[i].y, verts[i].z); nor.push(f.n.x, f.n.y, f.n.z); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      return g;
    });
    const inner = [], pairs = [], fold = Math.cos(THREE.MathUtils.degToRad(CREASE));
    const seg = (a, b) => [verts[a].x, verts[a].y, verts[a].z, verts[b].x, verts[b].y, verts[b].z];
    for (const s of sides.values()) {
      if (s.length === 1) inner.push(...seg(s[0].a, s[0].b));
      if (s.length !== 2) continue;
      pairs.push(s);
      if (s[0].f.n.dot(s[1].f.n) < fold || s[0].f.tone !== s[1].f.tone) inner.push(...seg(s[0].a, s[0].b));
    }
    const to = new THREE.Vector3();
    const outline = (eye) => {
      for (const f of faces) f.front = f.n.dot(to.subVectors(eye, f.c)) > 0;
      // an edge is part of the outline where a face turned to the lens meets one turned away. Each is taken the way the
      // face turned to the lens runs along it: so the edges follow on from each other, all the way round
      const next = new Map();
      for (const [x, y] of pairs) {
        if (x.f.front === y.f.front) continue;
        const s = x.f.front ? x : y;
        if (!next.has(s.a)) next.set(s.a, []);
        next.get(s.a).push(s.b);
      }
      const segs = [];
      for (const from of [...next.keys()].sort((a, b) => a - b)) {
        let a = from;
        while (next.get(a) && next.get(a).length) { const b = next.get(a).pop(); segs.push(...seg(a, b)); a = b; }
      }
      return segs;
    };
    return { geos, inner, outline };
  };
  return { add, finish };
};

export const makeIsland = (kit) => {
  const { scene, camera, pen, token, flat, shaded, hollow, inkLine, lines, cast, clip, sinks, put, hash, circleSegs, OUTLINE, FINE } = kit;
  const at = (x, y, z, turn = 0) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);

  /* ---------- a floating rock: a flat top with a given outline, a low cliff round it, and the rock under it narrowing ring by ring ---------- */
  const rock = (plan, top, rim, keel, rings, spine, deep, seed) => {
    const n = plan.length, toSpine = (z) => Math.min(spine[1], Math.max(spine[0], z));
    const levels = [plan.map(([x, z]) => [x, top, z]), plan.map(([x, z]) => [x, top - rim, z])];
    rings.forEach(([wide, down], r) => levels.push(plan.map(([x, z], i) => {
      // no two corners of a ring alike, but the last ring is the keel itself and keeps its line
      const last = r === rings.length - 1, sz = toSpine(z), k = wide * (last ? 1 : 0.85 + 0.3 * hash(seed, i, r));
      return [x * k, top - rim - keel * down * deep(z) * (last ? 1 : 0.85 + 0.3 * hash(seed, i, r + 7)), sz + (z - sz) * k];
    })));
    const pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c), low = levels[levels.length - 1];
    const flatOf = (pts, u, v) => THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[u], p[v])), []);
    for (const f of flatOf(levels[0], 0, 2)) tri(levels[0][f[0]], levels[0][f[1]], levels[0][f[2]]);
    for (let l = 0; l + 1 < levels.length; l++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(levels[l][i], levels[l][j], levels[l + 1][j]);
      tri(levels[l][i], levels[l + 1][j], levels[l + 1][i]);
    }
    if (rings[rings.length - 1][0] > 0) for (const f of flatOf(low, 0, 2)) tri(low[f[0]], low[f[1]], low[f[2]]);   // (a rock that ends in a point needs no underside)
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return { geo, levels };
  };

  /* ---------- the island and everything on and around it ---------- */
  const g = new THREE.Group();
  g.position.set(HOME.x, 0, HOME.z);
  scene.add(g);
  const high = new THREE.Group();   // all of it that hangs in the sky (the map editor, looking down, puts it away: it would cover the map)
  g.add(high);
  // (in the map editor its handle hangs where the rock does, from the keel's lowest point to the top of the dome, and it can be raised and lowered there)
  const where = put(g, "island", { label: "Flying island (the Wind Ruins, seen from the plain)", size: [132, RIM + KEEL + DOME.drum + DOME.r, 142], y: TOP - RIM - KEEL, lift: true });

  const body = makeBody();
  const deep = (z) => DEEPEST.least + (1 - DEEPEST.least) * Math.max(0, 1 - ((z - DEEPEST.z) / DEEPEST.over) ** 2);
  const main = rock(PLAN, TOP, RIM, KEEL, RINGS, SPINE, deep, 3);
  body.add(main.geo, null, false);
  const pieces = PIECES.map(([x, z, top, size, vane], i) => {
    const plan = Array.from({ length: PIECE.points }, (_, j) => {
      const a = (j / PIECE.points) * Math.PI * 2 + hash(i, j, 41), r = size * (0.7 + 0.5 * hash(i, j, 42));
      return [Math.cos(a) * r, Math.sin(a) * r * 0.8];
    });
    const piece = rock(plan, 0, size * PIECE.rim, size * PIECE.keel, PIECE.rings, [0, 0], () => 1, 50 + i);
    body.add(piece.geo, at(x, top, z), false);
    if (vane) {
      // a wind vane: a post and a long bar across its top
      body.add(new THREE.BoxGeometry(VANE.thick, VANE.post, VANE.thick), at(x, top + VANE.post / 2, z));
      body.add(new THREE.BoxGeometry(VANE.bar, VANE.thick, VANE.thick), at(x, top + VANE.post, z, 0.5));
    }
    return { x, z, top, plan, low: top - size * (PIECE.rim + PIECE.keel) };
  });
  // the dome on its drum
  body.add(new THREE.CylinderGeometry(DOME.r, DOME.r * 1.04, DOME.drum, 14), at(DOME.x, TOP + DOME.drum / 2, DOME.z));
  body.add(new THREE.SphereGeometry(DOME.r * 0.94, 14, 4, 0, Math.PI * 2, 0, Math.PI / 2), at(DOME.x, TOP + DOME.drum, DOME.z));
  // the columns, eight-sided, a little narrower at the top; a beam lies across the first two
  for (const [x, z, tall] of COLUMNS) body.add(new THREE.CylinderGeometry(COLUMN * 0.82, COLUMN, tall, 8), at(x, TOP + tall / 2, z));
  {
    const [[x0, z0, tall], [x1, z1]] = COLUMNS, long = Math.hypot(x1 - x0, z1 - z0) + COLUMN * 3;
    body.add(new THREE.BoxGeometry(long, COLUMN * 1.2, COLUMN * 2.4), at((x0 + x1) / 2, TOP + tall + COLUMN * 0.6, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0)));
  }
  // the arch: two posts and a half round over them
  for (const s of [-1, 1]) body.add(new THREE.BoxGeometry(ARCH.thick, ARCH.post, ARCH.thick), at(ARCH.x + s * ARCH.half, TOP + ARCH.post / 2, ARCH.z));
  body.add(new THREE.TorusGeometry(ARCH.half, ARCH.thick * 0.62, 4, 10, Math.PI), at(ARCH.x, TOP + ARCH.post, ARCH.z));
  // the small obelisk at the head of the stair, and the stair itself: slabs that hang in the air, each lower and further out
  body.add(new THREE.BoxGeometry(MARKER.wide, MARKER.tall, MARKER.wide), at(MARKER.x, TOP + MARKER.tall / 2, MARKER.z));
  body.add(new THREE.ConeGeometry(MARKER.wide * 0.7, MARKER.wide, 4), at(MARKER.x, TOP + MARKER.tall + MARKER.wide / 2, MARKER.z, Math.PI / 4));
  for (let k = 0; k < STAIR.slabs; k++) body.add(new THREE.BoxGeometry(STAIR.wide, STAIR.thick, STAIR.deep), at(PLAN[TIP][0], TOP - STAIR.thick / 2 - (k + 0.4) * STAIR.down, PLAN[TIP][1] + (k + 0.6) * STAIR.out));

  const { geos, inner, outline } = body.finish();
  // what hangs down under the rock: each a fine line, bowed a little
  for (const [i, ring, long] of ROOTS) {
    const [x, y, z] = main.levels[ring + 1][i], bow = (hash(i, ring, 5) - 0.5) * long * 0.25;
    inner.push(x, y, z, x + bow, y - long * 0.5, z, x + bow, y - long * 0.5, z, x + bow * 0.4, y - long, z);
  }

  // the colours are worked out here, not by the scene's tint(): the island pales with distance, as the mountain does
  const tones = Object.fromEntries(Object.entries(ROCK).map(([k, c]) => [k, { day: new THREE.Color(token(c, "light")), night: new THREE.Color(token(c, "dark")), now: new THREE.Color() }]));
  const mats = ["lit", "shade", "dark"].map(() => new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }));
  geos.forEach((geo, i) => { const m = new THREE.Mesh(geo, mats[i]); m.frustumCulled = false; high.add(m); });
  const fineInk = inkLine("ink", 1.4, { over: 0.02, wob: 0.7, breaks: 0.15 }), firmInk = inkLine("ink", 2, { over: 0, wob: 0.8 });
  const fineLines = lines(inner, fineInk, { sub: 0.2 });
  const firmLines = lines([], firmInk, { sub: 0.2, byPlace: true });   // set anew as the lens moves: each stroke keeps its own hand
  high.add(fineLines, firmLines);

  /* ---------- its shadow on the sand: the outline of the whole rock, and one for each piece beside it ---------- */
  const world = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld).toArray();
  // (it hangs far above any lantern: a lantern throws no shadow of it)
  const shadows = [cast([...main.levels[1], ...main.levels[main.levels.length - 1]].map(p => world(...p)), { lantern: false })];
  for (const p of pieces) shadows.push(cast([...p.plan.map(([x, z]) => world(p.x + x, p.top, p.z + z)), world(p.x, p.low, p.z)], { lantern: false }));
  scene.add(...shadows);

  /* ---------- the cold bowl under the stair: a square foot, a wide shallow bowl on it, soot inside, a flame cut into the foot ---------- */
  const bowl = new THREE.Group();
  bowl.position.set(HOME.x + BOWL.x, 0, HOME.z + BOWL.z);
  scene.add(bowl);
  put(bowl, "fire-bowl", { label: "Cold bowl under the island", size: [BOWL.wide * 2, BOWL.lip, BOWL.wide * 2] });
  const [footW, footH] = BOWL.foot;
  const stone = makeBody();
  stone.add(new THREE.BoxGeometry(footW, footH, footW), at(0, footH / 2, 0));
  stone.add(new THREE.CylinderGeometry(BOWL.wide, BOWL.neck, BOWL.lip - BOWL.thick - footH, 18), at(0, (BOWL.lip - BOWL.thick + footH) / 2, 0));
  stone.add(new THREE.CylinderGeometry(BOWL.wide, BOWL.wide, BOWL.thick, 18), at(0, BOWL.lip - BOWL.thick / 2, 0));
  const made = stone.finish(), pale = flat("lav-lt"), dim = shaded("lav");
  made.geos.forEach((geo, i) => bowl.add(new THREE.Mesh(geo, i ? dim : pale)));
  const bowlEdges = lines(made.inner, inkLine("ink", 1.8, OUTLINE));
  const bowlRound = lines([], inkLine("ink", 1.8, { over: 0, wob: 0.6 }), { sub: 1.2, byPlace: true });
  // the soot: a dark round lying in the bowl, with a line round it
  const soot = new THREE.Mesh(new THREE.CircleGeometry(BOWL.soot, 28), hollow("lav", { polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  soot.rotation.x = -Math.PI / 2;
  soot.position.y = BOWL.lip + 0.005;
  const round = circleSegs(BOWL.soot, BOWL.soot, 28), sootRim = [];
  for (let i = 0; i < round.length; i += 3) sootRim.push(round[i], BOWL.lip + 0.012, round[i + 1]);
  // the flame on the foot's front: a drop with a smaller one in it
  const drop = (wide, tall, y) => {
    const pts = [[0, tall], [wide * 0.45, tall * 0.62], [wide, tall * 0.3], [wide * 0.6, tall * 0.04], [0, 0], [-wide * 0.6, tall * 0.04], [-wide, tall * 0.3], [-wide * 0.45, tall * 0.62], [0, tall]], segs = [];
    for (let i = 0; i + 1 < pts.length; i++) segs.push(pts[i][0], y + pts[i][1], footW / 2 + 0.012, pts[i + 1][0], y + pts[i + 1][1], footW / 2 + 0.012);
    return segs;
  };
  bowl.add(soot, bowlEdges, bowlRound, lines(sootRim, inkLine("ink", 1.4, FINE)), lines([...drop(FLAME.wide, FLAME.tall, FLAME.y), ...drop(FLAME.wide * 0.45, FLAME.tall * 0.5, FLAME.y + 0.04)], inkLine("ink", 1.4, { over: 0.02, wob: 0.4 })));
  // its shadow, its place in the walker's way, and sinking before the lens
  clip(bowl);
  bowl.updateWorldMatrix(true, true);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const bowlShadow = cast([...corners.map(([sx, sz]) => [sx * footW / 2, 0, sz * footW / 2]), ...Array.from({ length: 10 }, (_, i) => [Math.cos(i * Math.PI / 5) * BOWL.wide, BOWL.lip, Math.sin(i * Math.PI / 5) * BOWL.wide])]
    .map(p => new THREE.Vector3(...p).applyMatrix4(bowl.matrixWorld).toArray()));
  scene.add(bowlShadow);
  const bowlAt = new THREE.Vector3().setFromMatrixPosition(bowl.matrixWorld);
  const keep = BOWL.wide * BOWL.room;   // the walker goes round the bowl, not only its foot: its lip is as high as the wanderer's shoulder
  const box = { minX: bowlAt.x - keep, maxX: bowlAt.x + keep, minZ: bowlAt.z - keep, maxZ: bowlAt.z + keep };
  sinks(bowl, bowlAt.z + BOWL.wide, [bowlShadow]);

  /* ---------- every frame: the air between the lens and the island, and its outline from where the lens stands ---------- */
  const eye = new THREE.Vector3(), drawnFrom = new THREE.Vector3(1e9, 0, 0), bowlFrom = new THREE.Vector3(1e9, 0, 0);
  let quick = 0, painted = "";
  const frame = () => {
    g.worldToLocal(eye.copy(camera.position));
    // from far away it is pale and its lines are faint; walking up to it, it gains its colour
    const near = 1 - smooth((Math.hypot(eye.x, eye.z) - AIR.near) / (AIR.far - AIR.near)), air = AIR.most * (1 - near), now = `${quick.toFixed(3)} ${air.toFixed(3)}`;
    if (now !== painted) {
      painted = now;
      for (const t of Object.values(tones)) t.now.lerpColors(t.day, t.night, quick);
      mats.forEach((m, i) => m.color.copy(tones[["lit", "shade", "dark"][i]].now).lerp(tones.haze.now, air));
      firmInk.opacity = INK.firm[0] + (INK.firm[1] - INK.firm[0]) * near;
      fineInk.opacity = INK.fine[0] + (INK.fine[1] - INK.fine[0]) * near;
    }
    if (high.visible && eye.distanceTo(drawnFrom) > REDRAW) { pen.setSegs(firmLines, outline(eye)); drawnFrom.copy(eye); }
    bowl.worldToLocal(eye.copy(camera.position));
    if (bowl.visible && eye.distanceTo(bowlFrom) > BOWL.redraw) { pen.setSegs(bowlRound, made.outline(eye)); bowlFrom.copy(eye); }
  };
  // like the mountain, the rock goes from its pale day colours to its dark night ones quickly, in the middle of the dusk
  const night = () => { quick = pen.shared.uPenQuick.value; };
  night();
  frame();

  return {
    frame, night,
    box,          // the bowl: the walker goes round it
    bowl: bowlAt, // where the bowl stands
    overhead: { id: "island", y: (TOP - RIM - KEEL) * where.sy + where.dy, objects: [high] },   // for the map editor: what hangs over the map, how low it reaches, and its name there
  };
};
