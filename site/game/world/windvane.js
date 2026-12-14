/* ------------------------------------------------------------------
   WIND VANE — the two great vanes of the island in the sky and the
   small wind plates that tell of a gust (island.js builds the island
   and calls this for them).

   A great vane is a stone sail on a post. It stands on the outermost
   stone of each side, far out over the air, and it stands across the
   wind, stuck, until the wanderer comes to it: then it swings round
   and lies along the wind, for good.

   A wind plate is a small stone plate that hangs from an arm on a low
   post. In still air it hangs straight down; a gust lifts it. One
   stands at the island's east cape and one on each lee stone, so that
   a gust is seen coming before the step out over the air.

   With less motion the sail is round at once, and the plates hang
   still where the even wind holds them.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
// a great vane. post: its height; thick: its thickness; cap: the height of the point on its top; sail: how far it reaches
// out from the post, from how high on the post to how high it is fixed, how high its outer corner is, and its thickness;
// across: how far it is turned out of the wind while it is stuck (in degrees; it then points north, away from you);
// time: the seconds it takes to swing round; near: how close the wanderer comes to set it free; hit: how wide the
// place is that a click on it takes
const VANE = { post: 9, thick: 0.9, cap: 0.9, sail: { out: 6.6, low: 1.9, top: 8.7, tip: 3.3, thick: 0.4 }, across: 78, time: 2.4, near: 3.2, hit: 3.4 };
// a wind plate. post: its height and thickness; arm: how far the arm reaches east; plate: its length, width and thickness;
// most: how far the hardest gust lifts it (degrees from hanging); ease: how quickly it follows the wind (per second);
// sway: how much it trembles while it is lifted (degrees)
const PLATE = { post: [3.4, 0.3], arm: 1.2, plate: [1.5, 1.1, 0.16], most: 72, ease: 5, sway: 4 };
const REDRAW = 0.4;   // a vane's outline is worked out anew when the lens has moved this far (and all the while it turns)
const INSET = { in: 0.17, out: 0.81, gap: 0.03 };   // the warm inlay in both faces of the great stone sails

/* build them. kit: the shared helpers; high: the island's group for what hangs in the sky; body: the island's rock, for
   what never moves; makeBody: a drawing of its own for what does; mats: the island's three tones; fineInk, firmInk: its
   pens; at(x, y, z, turn): a place on the island; vanes: [{ name, x, z, top }] where the great vanes stand; plates:
   [[x, z, top]] where the wind plates stand; turned(name): is that vane turned already.
   Gives back: vanes ([{ name, x, z, top, near, mesh, isTurned(), swung(), turn() }]), frame(dt, t, gust, eye) for every frame
   (gust: how hard it blows, 0..1; eye: where the lens stands in the world) and blocks (what stands in the
   walker's way, each [x, z, width, depth, the height of the floor it stands on]) */
export const makeVanes = ({ kit, high, body, makeBody, mats, fineInk, firmInk, at, vanes: places, plates: spots, turned }) => {
  const { pen, lines, flat, reduceMotion } = kit;
  const V = VANE, S = V.sail, blocks = [];

  const vanes = places.map(({ name, x, z, top }) => {
    const g = new THREE.Group();   // the whole vane, where it stands
    g.position.set(x, top, z);
    high.add(g);
    const swing = new THREE.Group();   // what turns: the post with its sail
    g.add(swing);
    const own = makeBody();
    own.add(new THREE.BoxGeometry(V.thick, V.post, V.thick), at(0, V.post / 2, 0));
    own.add(new THREE.ConeGeometry(V.thick * 0.72, V.cap, 4), at(0, V.post + V.cap / 2, 0, Math.PI / 4));
    // the sail: a three-cornered slab, fixed to the post along one side
    const shape = new THREE.Shape([new THREE.Vector2(V.thick / 2, S.low), new THREE.Vector2(S.out, S.tip), new THREE.Vector2(V.thick / 2, S.top)]);
    own.add(new THREE.ExtrudeGeometry(shape, { depth: S.thick, bevelEnabled: false }).translate(0, 0, -S.thick / 2), null, false);
    const made = own.finish();
    made.geos.forEach((geo, i) => { const m = new THREE.Mesh(geo, mats[i]); m.frustumCulled = false; swing.add(m); });
    // The stone echoes the little triangular marks on the court's wind rose.
    const gold = flat("peach", { side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      const z = side * (S.thick / 2 + INSET.gap), inset = new THREE.BufferGeometry();
      const points = [S.out * INSET.in, S.low + (S.tip - S.low) * INSET.in * 2, z, S.out * INSET.out, S.tip + 0.16, z,
        S.out * INSET.in, S.top - (S.top - S.tip) * INSET.in * 1.7, z];
      inset.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
      swing.add(new THREE.Mesh(inset, gold));
      made.inner.push(...new THREE.EdgesGeometry(inset).attributes.position.array);
    }
    const firm = lines([], firmInk, { sub: 0.2, byPlace: true });
    swing.add(lines(made.inner, fineInk, { sub: 0.2 }), firm);
    // what a click on it hits: something as big as the vane, not drawn
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(V.hit, V.hit, V.post, 10));
    mesh.position.y = V.post / 2;
    mesh.visible = false;
    mesh.userData.vane = name;
    g.add(mesh);
    blocks.push([x, z, V.thick, V.thick, top]);
    const v = { name, x, z, top, near: V.near, mesh, k: turned(name) ? 1 : 0, done: turned(name), firm, made, swing, from: new THREE.Vector3(1e9, 0, 0), eye: new THREE.Vector3() };
    v.isTurned = () => v.done;
    v.swung = () => v.k;   // how far it has swung round (0..1)
    v.turn = () => { v.done = true; if (reduceMotion) v.k = 1; };
    return v;
  });

  const P = PLATE, [postH, postW] = P.post, [long, wide, thick] = P.plate;
  const box = new THREE.BoxGeometry(thick, long, wide).translate(0, -long / 2, 0), edges = [...new THREE.EdgesGeometry(box).attributes.position.array];
  const plates = spots.map(([x, z, top]) => {
    body.add(new THREE.BoxGeometry(postW, postH, postW), at(x, top + postH / 2, z));
    body.add(new THREE.BoxGeometry(P.arm, postW * 0.8, postW * 0.8), at(x + P.arm / 2, top + postH - postW * 0.4, z));
    const hang = new THREE.Group();   // the plate, hung by its upper edge from the arm's end
    hang.position.set(x + P.arm, top + postH - postW * 0.8, z);
    hang.add(new THREE.Mesh(box, mats[1]), lines(edges, fineInk, { sub: 0.2 }));
    high.add(hang);
    return hang;
  });
  let lifted = -1;

  const frame = (dt, t, gust, eye) => {
    for (const v of vanes) {
      const before = v.k;
      if (v.done && v.k < 1) v.k = Math.min(1, v.k + dt / V.time);
      const turn = THREE.MathUtils.degToRad(V.across) * (1 - (v.k * v.k * (3 - 2 * v.k)));
      if (v.swing.rotation.y !== turn) v.swing.rotation.y = turn;
      // its outline, from where the lens stands, as the turning post has it
      v.swing.updateWorldMatrix(true, false);
      v.swing.worldToLocal(v.eye.copy(eye));
      if (before !== v.k || v.eye.distanceTo(v.from) > REDRAW) { pen.setSegs(v.firm, v.made.outline(v.eye)); v.from.copy(v.eye); }
    }
    // the plates: lifted by the wind, with a tremble while they are up (none for those who asked for less motion)
    const aim = THREE.MathUtils.degToRad(P.most) * gust;
    lifted = lifted < 0 || reduceMotion ? aim : lifted + (aim - lifted) * (1 - Math.exp(-dt * P.ease));
    plates.forEach((hang, i) => { hang.rotation.z = lifted + (reduceMotion ? 0 : THREE.MathUtils.degToRad(P.sway) * gust * Math.sin(t * 9 + i * 1.7)); });
  };

  return { vanes, frame, blocks };
};
