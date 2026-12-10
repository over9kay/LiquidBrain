/* ------------------------------------------------------------------
   WIND COURT — the court of winds in the middle of the island in the
   sky (island.js builds the island and calls this for its court).

   A round court marked by a ring of low standing stones. A wind rose
   is cut into its floor: eight points, the four long ones to north,
   east, south and west. Beyond the east point and the west point lies
   a small round mark with a sail in it, one for each of the two great
   vanes that stand far out on the outermost stones. A mark shines once
   its vane has been turned into the wind.

   In the middle stands a bowl like the one under the island, cold, with
   a stone lid on it. In the north the court ends at the foot of the
   dome's high drum, and there is the gate: a porch of two posts and a
   beam, and between them two stone shutters, shut.

   Nothing here moves. The stones go into the island's own rock (one
   drawing, three tones), the cut lines into its fine lines.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely. All places are measured from the island's middle (x east, z south), all heights from its ground */
const COURT = { x: 2, z: 12, r: 16 };   // the middle of the court, and how far out its ring of stones stands
// the ring: how many places there are round it, which of them stay empty (0 is east, then south, west, north: the ways out
// and the gate), and a stone's width, height and thickness
const RING = { places: 12, open: [0, 3, 6, 9], stone: [1.4, 1.6, 0.9] };
// the wind rose: its outer round and its inner one, how far the long points and the short ones reach, half a point's
// width where it leaves the inner round (in degrees), and how many strokes a round is drawn with
const ROSE = { rim: 12.6, hub: 4.8, long: 12, short: 8.2, half: 17, strokes: 48 };
// a vane's mark: how far out it lies, how big its round is, and the sail in it (half its height, its length)
const MARK = { out: 14.3, r: 1.15, sail: [0.62, 0.8] };
// the bowl with its lid: its square foot (width, height), half its width at the foot and at the lip, the height of its lip;
// the lid's thickness, how far it stands out over the lip, how high its cap rises, and the knob on top (width, height)
// and how much of its width the walker keeps clear of. (It is lower than the bowl under the island: whoever stands behind it is still seen)
const BOWL = { foot: [1.9, 0.9], neck: 1, wide: 3, lip: 1.5, lid: 0.25, over: 0.2, cap: 0.5, knob: [0.5, 0.35], room: 0.85 };
// the gate at the foot of the drum: how far south of the dome's middle it stands (the drum's own radius, handed over),
// half its opening, the height of its opening, its posts (width, depth), its beam (height, how far it juts out past the
// posts), how far back the shutters stand, their thickness, and how far apart their slats are cut
const GATE = { half: 3.7, tall: 8.6, post: [1.4, 2.6], beam: [1.4, 0.5], back: 0.7, thick: 0.6, slat: 0.72 };
const CUT = 0.03;   // how far over the stone a cut line lies, so that it is not lost in it

/* lay the court. body: the island's rock, to which solids are added (add(shape, where)); at(x, y, z, turn): a place on the
   island; top: the height of the island's ground; dome: where the dome stands and how wide its drum is ({ x, z, r }).
   Gives back: floor (the cut lines, always drawn), marks ({ east, west }: for each vane's mark its lines (segs) and what
   they enclose, as triangles (fill), both to be drawn once more in light when its vane is turned), blocks (what stands in
   the walker's way, each [x, z, width, depth]) */
export const layCourt = ({ body, at, top, dome }) => {
  const C = COURT, floor = [], y = top + CUT;
  const blocks = [];
  const line = (into, x0, z0, x1, z1) => into.push(C.x + x0, y, C.z + z0, C.x + x1, y, C.z + z1);
  const round = (into, r, cx = 0, cz = 0) => { for (let i = 0; i < ROSE.strokes; i++) { const a = (i / ROSE.strokes) * Math.PI * 2, b = ((i + 1) / ROSE.strokes) * Math.PI * 2; line(into, cx + Math.cos(a) * r, cz + Math.sin(a) * r, cx + Math.cos(b) * r, cz + Math.sin(b) * r); } };

  // the ring of standing stones, each turned to face the middle
  for (let i = 0; i < RING.places; i++) {
    if (RING.open.includes(i)) continue;
    const a = (i / RING.places) * Math.PI * 2, [w, h, d] = RING.stone, x = C.x + Math.cos(a) * C.r, z = C.z + Math.sin(a) * C.r;
    body.add(new THREE.BoxGeometry(w, h, d), at(x, top + h / 2, z, Math.PI / 2 - a));
    blocks.push([x, z, Math.max(w * Math.abs(Math.sin(a)), d), Math.max(w * Math.abs(Math.cos(a)), d)]);
  }

  // the wind rose: two rounds, and eight points between them (a point: two edges and a spine)
  const R = ROSE, half = THREE.MathUtils.degToRad(R.half);
  const point = (into, a, reach) => {
    const tip = [Math.cos(a) * reach, Math.sin(a) * reach];
    for (const s of [-1, 1]) line(into, Math.cos(a + s * half) * R.hub, Math.sin(a + s * half) * R.hub, ...tip);
    line(into, Math.cos(a) * R.hub, Math.sin(a) * R.hub, ...tip);
  };
  round(floor, R.rim);
  round(floor, R.hub);
  for (let i = 0; i < 8; i++) point(floor, (i / 8) * Math.PI * 2, i % 2 ? R.short : R.long);
  // the two vanes' marks: a small round beyond the east point and beyond the west one, with a sail in it that points down the wind
  const mark = (side) => {
    const segs = [], fill = [], cx = side * MARK.out, [h, l] = MARK.sail, a = side > 0 ? 0 : Math.PI;
    round(segs, MARK.r, cx);
    line(segs, cx - l / 2, -h, cx - l / 2, h);
    line(segs, cx - l / 2, -h, cx + l / 2, 0);
    line(segs, cx - l / 2, h, cx + l / 2, 0);
    floor.push(...segs);
    point(segs, a, R.long);   // lit, the rose's own point on that side shines with it (it is cut already)
    // what the round and the point enclose
    const spot = (x, z) => fill.push(C.x + x, y - CUT / 2, C.z + z);
    for (let i = 0; i < ROSE.strokes; i++) { const u = (i / ROSE.strokes) * Math.PI * 2, v = ((i + 1) / ROSE.strokes) * Math.PI * 2; spot(cx, 0); spot(cx + Math.cos(v) * MARK.r, Math.sin(v) * MARK.r); spot(cx + Math.cos(u) * MARK.r, Math.sin(u) * MARK.r); }
    spot(Math.cos(a - half) * R.hub, Math.sin(a - half) * R.hub); spot(Math.cos(a + half) * R.hub, Math.sin(a + half) * R.hub); spot(Math.cos(a) * R.long, Math.sin(a) * R.long);
    return { segs, fill };
  };
  const marks = { east: mark(1), west: mark(-1) };

  // the bowl in the middle, under its lid
  const B = BOWL, [footW, footH] = B.foot;
  body.add(new THREE.BoxGeometry(footW, footH, footW), at(C.x, top + footH / 2, C.z));
  body.add(new THREE.CylinderGeometry(B.wide, B.neck, B.lip - footH, 18), at(C.x, top + (B.lip + footH) / 2, C.z));
  body.add(new THREE.CylinderGeometry(B.wide + B.over, B.wide + B.over, B.lid, 18), at(C.x, top + B.lip + B.lid / 2, C.z));
  body.add(new THREE.ConeGeometry(B.wide * 0.86, B.cap, 18), at(C.x, top + B.lip + B.lid + B.cap / 2, C.z));
  body.add(new THREE.BoxGeometry(B.knob[0], B.knob[1], B.knob[0]), at(C.x, top + B.lip + B.lid + B.cap * 0.8 + B.knob[1] / 2, C.z));
  blocks.push([C.x, C.z, B.wide * 2 * B.room, B.wide * 2 * B.room]);

  // the gate: a porch against the drum, and two shutters in it
  const G = GATE, gz = dome.z + dome.r, [postW, postD] = G.post, [beamH, jut] = G.beam, wide = (G.half + postW) * 2;
  for (const s of [-1, 1]) body.add(new THREE.BoxGeometry(postW, G.tall, postD), at(dome.x + s * (G.half + postW / 2), top + G.tall / 2, gz));
  body.add(new THREE.BoxGeometry(wide + jut * 2, beamH, postD + jut * 2), at(dome.x, top + G.tall + beamH / 2, gz));
  const face = gz + postD / 2 - G.back;   // where the shutters' south face stands
  body.add(new THREE.BoxGeometry(G.half * 2, G.tall, G.thick), at(dome.x, top + G.tall / 2, face - G.thick / 2));
  // the shutters: where the two leaves meet, a frame set into each, and the slats across them
  const fz = face + CUT, inset = 0.45;
  const cut = (x0, y0, x1, y1) => floor.push(dome.x + x0, top + y0, fz, dome.x + x1, top + y1, fz);
  cut(0, 0, 0, G.tall);
  for (const s of [-1, 1]) {
    const x0 = s * inset, x1 = s * (G.half - inset);
    cut(x0, inset, x1, inset); cut(x1, inset, x1, G.tall - inset); cut(x1, G.tall - inset, x0, G.tall - inset); cut(x0, G.tall - inset, x0, inset);
    for (let sy = inset + G.slat; sy < G.tall - inset - 0.1; sy += G.slat) cut(x0, sy, x1, sy);
  }
  blocks.push([dome.x, gz, wide + jut * 2, postD + jut * 2]);

  return { floor, marks, blocks };
};
