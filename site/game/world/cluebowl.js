/* ------------------------------------------------------------------
   CLUE BOWL — the cold bowl that stands on the plain outside the slab
   west of the blue torch, and the picture cut into its foot.

   Whoever comes out of the Lamp Well by the long stair
   (world/longstair.js) finds it a few steps from the slab: a wide
   stone bowl like the one under the island in the sky
   (world/island.js), with soot in it, on a tall square foot. Its lip
   is higher than the wanderer's head, so it is seen from the side.

   On the side of the foot that faces you a picture is cut, deep
   enough to show in any light. Low on the right a bowl with a flame
   in it; over it a small figure that rises with its cloak spread;
   and at the top an island that hangs over three tall stones, which
   stand low on the left: the three at the start of the avenue. It
   says where the flame from the Lamp Well is to be carried next.

   Nothing happens when it is clicked, and there are no words about
   it. It is cold, and stays cold for now.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const PLACE = { id: "clue-bowl", label: "Cold bowl outside the slab, with the picture on its foot", slab: [-6.5, 10.5] };   // where it stands: this far east of the slab (less than 0: west) and this far before the rock
// the bowl: its square foot (width, height: tall, so that the picture has room), half the width of the bowl where it sits
// on the foot and at its lip, how high the lip is, how thick, how wide the round of soot in it, and how much of its width
// the walker keeps clear of
const BOWL = { foot: [2.5, 2.2], neck: 0.95, wide: 2.7, lip: 3.7, thick: 0.14, soot: 2.4, room: 0.6 };
const CARVE = { pen: 2.1, ink: 0.8, drawn: 2.7 };   // the picture's cut: how thick in pixels at full weight, how strongly it shows, and the height of the face its strokes below were written for (they are fitted to the foot's height)

/* the picture, as strokes of [x, y] points on the foot's face (x from its middle, y from the ground; the face is
   BOWL.foot[0] wide and BOWL.foot[1] tall) */
const ring = (cx, cy, r, n = 10) => Array.from({ length: n + 1 }, (_, j) => [cx + Math.cos(j / n * Math.PI * 2) * r, cy + Math.sin(j / n * Math.PI * 2) * r]);
const picture = () => {
  const paths = [];
  // the ground, low across the face
  paths.push([[-1.05, 0.3], [1.05, 0.3]]);
  // three tall stones on the left, the middle one the tallest
  for (const [x, tall] of [[-0.86, 0.6], [-0.6, 0.72], [-0.34, 0.6]]) paths.push([[x - 0.07, 0.3], [x - 0.07, 0.3 + tall], [x + 0.07, 0.3 + tall], [x + 0.07, 0.3]]);
  // a bowl on its foot on the right, and the flame in it
  const bx = 0.52;
  paths.push([[bx - 0.09, 0.3], [bx - 0.09, 0.44], [bx + 0.09, 0.44], [bx + 0.09, 0.3]], [[bx - 0.08, 0.44], [bx - 0.3, 0.6], [bx + 0.3, 0.6], [bx + 0.08, 0.44]]);
  paths.push([[bx, 0.62], [bx + 0.11, 0.72], [bx + 0.06, 0.86], [bx, 0.98], [bx - 0.06, 0.86], [bx - 0.11, 0.72], [bx, 0.62]]);
  // the warm air over it: a few short strokes that climb
  paths.push([[bx - 0.2, 1.02], [bx - 0.17, 1.12]], [[bx + 0.2, 1.02], [bx + 0.17, 1.12]], [[bx, 1.06], [bx, 1.16]]);
  // the figure that rises on it: a head, a cloak that spreads wide toward its hem, and its two short legs
  const fy = 1.3;
  paths.push(ring(bx, fy + 0.36, 0.075, 8), [[bx - 0.05, fy + 0.28], [bx - 0.2, fy + 0.12], [bx - 0.4, fy - 0.06], [bx - 0.2, fy - 0.02], [bx, fy + 0.03], [bx + 0.2, fy - 0.02], [bx + 0.4, fy - 0.06], [bx + 0.2, fy + 0.12], [bx + 0.05, fy + 0.28]]);
  paths.push([[bx - 0.07, fy - 0.02], [bx - 0.07, fy - 0.12]], [[bx + 0.07, fy - 0.02], [bx + 0.07, fy - 0.12]]);
  // the island at the top, over the three stones: its flat top with a broken dome on it, and the rock under it that
  // narrows to a keel
  paths.push([[-1, 2.2], [0.5, 2.2], [0.36, 2.08], [0.1, 2.02], [-0.12, 1.84], [-0.34, 1.7], [-0.52, 1.86], [-0.8, 2.02], [-1, 2.2]]);
  paths.push([[-0.56, 2.2], [-0.54, 2.34], [-0.44, 2.44], [-0.3, 2.46], [-0.22, 2.38]], [[0.06, 2.2], [0.06, 2.38]], [[0.24, 2.2], [0.24, 2.32]]);
  return paths;
};

export const makeClueBowl = (kit) => {
  const { scene, flat, shaded, hollow, inkLine, lines, boxEdges, circleSegs, cast, clip, sinks, put, slab, OUTLINE, FINE } = kit;
  const [footW, footH] = BOWL.foot, h = footW / 2, f = h + 0.012;   // f: just in front of the foot's face
  const g = new THREE.Group();
  g.position.set(slab.x + PLACE.slab[0], 0, slab.z + PLACE.slab[1]);
  scene.add(g);
  put(g, PLACE.id, { label: PLACE.label, size: [BOWL.wide * 2, BOWL.lip, BOWL.wide * 2] });   // the map editor lists it

  /* ---------- the stone: a tall square foot, a wide shallow bowl on it, soot inside ---------- */
  // the foot's face toward you is plain, for the picture; its other sides, and the bowl's underside, are hatched where
  // the light (from the left) does not reach them
  const pale = flat("lav-lt"), dim = shaded("lav");
  const foot = new THREE.Mesh(new THREE.BoxGeometry(footW, footH, footW), [dim, dim, pale, dim, pale, dim]);
  foot.position.y = footH / 2;
  const under = new THREE.Mesh(new THREE.CylinderGeometry(BOWL.wide, BOWL.neck, BOWL.lip - BOWL.thick - footH, 20), dim);
  under.position.y = (BOWL.lip - BOWL.thick + footH) / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(BOWL.wide, BOWL.wide, BOWL.thick, 20), pale);
  rim.position.y = BOWL.lip - BOWL.thick / 2;
  const soot = new THREE.Mesh(new THREE.CircleGeometry(BOWL.soot, 28), hollow("lav", { polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  soot.rotation.x = -Math.PI / 2;
  soot.position.y = BOWL.lip + 0.005;
  // its lines: the foot's edges, the bowl's two sides as the lens sees them (it always looks north), the lip's round
  // (both edges of it), and the round of the soot
  const flatRound = (r, y) => { const c = circleSegs(r, r, 32), o = []; for (let i = 0; i < c.length; i += 3) o.push(c[i], y, c[i + 1]); return o; };
  const firm = [...boxEdges(-h, h, 0, footH, -h, h), -BOWL.neck, footH, 0, -BOWL.wide, BOWL.lip - BOWL.thick, 0, BOWL.neck, footH, 0, BOWL.wide, BOWL.lip - BOWL.thick, 0,
    ...flatRound(BOWL.wide, BOWL.lip), ...flatRound(BOWL.wide, BOWL.lip - BOWL.thick)];
  g.add(foot, under, rim, soot, lines(firm, inkLine("ink", 1.8, OUTLINE)), lines(flatRound(BOWL.soot, BOWL.lip + 0.012), inkLine("ink", 1.4, FINE)));
  // the picture, cut deep: it shows in any light
  const segs = [];
  const fit = footH / CARVE.drawn;
  for (const path of picture()) for (let j = 0; j < path.length - 1; j++) segs.push(path[j][0], path[j][1] * fit, f, path[j + 1][0], path[j + 1][1] * fit, f);
  g.add(lines(segs, inkLine(kit.SHADE_INK, CARVE.pen, { over: 0, wob: 0.4, opacity: CARVE.ink })));
  clip(g);
  g.updateWorldMatrix(true, true);

  // its shadow follows the sun; the walker goes round it; and like every solid thing it sinks away before the lens would cut it
  const world = (p) => new THREE.Vector3(...p).applyMatrix4(g.matrixWorld).toArray();
  const shadow = cast([...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => world([sx * h, 0, sz * h])), ...Array.from({ length: 10 }, (_, i) => world([Math.cos(i * Math.PI / 5) * BOWL.wide, BOWL.lip, Math.sin(i * Math.PI / 5) * BOWL.wide]))]);
  scene.add(shadow);
  const at = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld), keep = Math.max(h, BOWL.wide * BOWL.room);
  sinks(g, at.z + BOWL.wide, [shadow]);
  return { box: { minX: at.x - keep, maxX: at.x + keep, minZ: at.z - keep, maxZ: at.z + keep }, at: { x: at.x, z: at.z } };
};
