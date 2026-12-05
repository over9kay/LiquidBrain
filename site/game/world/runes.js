/* ------------------------------------------------------------------
   RUNES — the runestones, and the slots for them in a front stone.

   One of the two tall stones at the front of the avenue (HOST) has
   four square slots cut into its face, one above the other. On the
   sand before it stand small square stones, each with a rune cut into
   it; every rune stands for one letter (RUNES). One more runestone is
   lost somewhere on the plain (LOST): click it and the wanderer picks
   it up, carries it on the bedroll and sets it down with the others
   the next time it comes to the stone.

   Standing before the stone, the lens comes close (scene.js, "the
   rune stone") and the runestones can be dragged into the slots and
   out again. A word that is spelled there, top to bottom, wakes
   something for as long as it stands (WORDS): the stones of the word
   turn to light. What the word does is a rule of play and lives in
   scene.js.

   The runes are drawn here as pen strokes; nothing is loaded for them.
------------------------------------------------------------------- */
import * as THREE from "three";

/* tweak freely */
const HOST = "front:2";          // which stone holds the slots (its name in the map editor: the front left one)
const SLOTS = { size: 0.8, pitch: 0.95, low: 2.0, deep: 0.05 };   // the slots: how wide each is, how far apart their middles are, how high the lowest one's middle is, how deep a stone sits in one
const TILE = { size: 0.66, thick: 0.16, pen: 1.9 };               // a runestone: its width and height, its thickness, and the pen its rune and edges are drawn with (pixels at full weight)
const LOOSE = ["a", "j", "l", "w", "i", "n"];                    // the runestones that stand before the stone from the start
// where each one stands on the sand: across from the stone's middle, and how far before its foot. The last place is for the lost one
const FLOOR = [[-1.95, 0.8], [-0.65, 0.65], [0.65, 0.75], [1.95, 0.85], [-1.3, 1.95], [1.3, 1.9], [0, 2.05]];
const STAND = { lean: 0.42, sunk: 0.07, turn: 0.3, tip: 0.12 };   // how a runestone stands in the sand: leaning back (radians), sunk in, and turned and tipped a little, each its own way
const LOST = { letter: "d", x: -52, z: -82 };                     // the lost runestone: which letter, and where it stands until it is found (by the curl trees; the map editor can move it)
const CARRY = { at: [0.27, 1.02, -0.5], size: 0.42, tilt: 0.25 }; // carried: where it hangs on the wanderer's bedroll, how small it is drawn there, how it is tilted
const WORDS = { wind: ["w", "i", "n", "d"] };                     // the words the slots know, top to bottom
const VIEW = { beside: 3.1, before: 1.0 };                        // where the wanderer stands to look at the stone: this far beside its middle (on the avenue's side) and before its foot
const DRAG = { out: 0.45, snap: 0.62, low: 0.45, ease: 14, quick: 30, reach: 1.25, least: 20 };   // dragging: how far before the stone's face a lifted runestone is held, how near a slot it must be let go to go in, how low it can be carried, how quickly a stone glides to its place and follows the pointer, how much room around a stone still grabs it (times its size, and at least so many pixels)
const LIGHT = { color: "light-dark(#fff8e0, #ffe6a8)", face: 0.6, rays: 0.85, time: 1.2 };       // a word that stands: the light on its stones (the stones' own light has this colour), how strong it is on the stones' faces and in the rays beside them, and the seconds it takes to come and go

/* the runes, as pen strokes in a square from -1 to 1. Each is cut with straight strokes only, as a chisel would, and each
   keeps a little of the letter it stands for, so that one who looks long enough can read them */
export const RUNES = {
  a: [[[-0.55, -0.8], [0, 0.8], [0.55, -0.8]], [[0, 0.2], [0, -0.4]]],
  d: [[[-0.4, -0.8], [-0.4, 0.8]], [[-0.4, 0.55], [0.5, 0], [-0.4, -0.55]]],
  i: [[[0, 0.8], [0, 0.32]], [[0, 0.32], [0.3, 0], [0, -0.32], [-0.3, 0], [0, 0.32]], [[0, -0.32], [0, -0.8]]],
  j: [[[-0.45, 0.8], [0.5, 0.8]], [[0.15, 0.8], [0.15, -0.45], [-0.45, -0.8]], [[0.15, 0.1], [0.5, 0.35]]],
  l: [[[-0.3, 0.8], [-0.3, -0.8], [0.5, -0.8]], [[-0.3, 0.05], [0.25, 0.5]]],
  n: [[[-0.5, -0.8], [-0.5, 0.8]], [[-0.5, 0.45], [0.5, -0.45]], [[0.5, 0.8], [0.5, -0.8]]],
  w: [[[-0.7, 0.7], [-0.35, -0.7], [0, 0.25], [0.35, -0.7], [0.7, 0.7]]],
};
// a rune as line pieces in a flat face: ox, oy: its middle; r: half its size; z: how far out it lies
export const runeSegs = (letter, ox, oy, r, z) => {
  const s = [];
  for (const path of RUNES[letter]) for (let i = 0; i + 1 < path.length; i++) s.push(ox + path[i][0] * r, oy + path[i][1] * r, z, ox + path[i + 1][0] * r, oy + path[i + 1][1] * r, z);
  return s;
};

export const makeRunes = (kit) => {
  const { scene, camera, stage, flat, shaded, hollow, inkLine, lines, boxEdges, sinks, hash, put, progress, reduceMotion, avenue, sounds } = kit;   // sounds: the game's small sounds, where there are any (not in the map editor)
  const host = avenue.stones.find(s => s.name === HOST);

  /* ---------- the face of the stone: where its middle line runs, and which way it looks ---------- */
  const V = (a) => new THREE.Vector3(...a);
  const [b0, b1] = host.body.base.map(V), [t0, t1] = host.body.top.map(V);
  const foot = b0.clone().lerp(b1, 0.5), head = t0.clone().lerp(t1, 0.5);
  const right = b1.clone().sub(b0).normalize(), up = head.clone().sub(foot).normalize(), out = right.clone().cross(up).normalize();
  const onFace = (y, proud = 0) => foot.clone().addScaledVector(up, y / up.y).addScaledVector(out, proud);
  const faceTurn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, out));
  const slotAt = [0, 1, 2, 3].map(i => onFace(SLOTS.low + (3 - i) * SLOTS.pitch));   // the middles of the slots, the top one first

  // two groups: what is on the stone goes down with it when it sinks away before the lens, what stands on the sand a little earlier
  const onStone = new THREE.Group(), onFloor = new THREE.Group();
  scene.add(onStone, onFloor);
  sinks(onStone, host.front);
  sinks(onFloor, foot.z + Math.max(...FLOOR.map(f => f[1])) + 0.5);

  /* ---------- the slots: four dark squares in the face, each with an inked edge ---------- */
  {
    const h = SLOTS.size / 2, pos = [], edge = [];
    for (const c of slotAt) {
      const p = (x, y, o) => c.clone().addScaledVector(right, x * h).addScaledVector(up, y * h).addScaledVector(out, o);
      const q = [p(-1, -1, 0.012), p(1, -1, 0.012), p(1, 1, 0.012), p(-1, 1, 0.012)];
      for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...q[i].toArray());
      for (let i = 0; i < 4; i++) edge.push(...p(...[[-1, -1], [1, -1], [1, 1], [-1, 1]][i], 0.02).toArray(), ...p(...[[1, -1], [1, 1], [-1, 1], [-1, -1]][i], 0.02).toArray());
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    onStone.add(new THREE.Mesh(geo, hollow("lav", { polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
    onStone.add(lines(edge, inkLine("ink", 1.6, { over: 0.04, wob: 0.5 })));
  }

  /* ---------- the light of a word that stands: a paler face on each of its stones, and short rays to either side ---------- */
  const glowMat = flat(LIGHT.color, { transparent: true, opacity: 0, polygonOffset: false, depthWrite: false });
  const rayMat = inkLine(LIGHT.color, 1.6, { over: 0, wob: 0.4, opacity: 0 });
  const proud = TILE.thick - SLOTS.deep;   // how far a stone in a slot stands out of the face
  {
    const h = TILE.size / 2 - 0.03, pos = [], rays = [];
    slotAt.forEach((c, n) => {
      const p = (x, y) => c.clone().addScaledVector(right, x).addScaledVector(up, y).addScaledVector(out, proud + 0.006);
      const q = [p(-h, -h), p(h, -h), p(h, h), p(-h, h)];
      for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...q[i].toArray());
      for (const side of [-1, 1]) for (const [y, tilt] of [[0.18, 0.1], [-0.18, -0.1]]) {
        const from = SLOTS.size / 2 + 0.14, long = 0.3 + hash(n, side + 2, 51) * 0.16;
        rays.push(...p(side * from, y).toArray(), ...p(side * (from + long), y + tilt).toArray());
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const glow = new THREE.Mesh(geo, glowMat);
    glow.renderOrder = 0.1;   // over the stones' faces, under their runes
    onStone.add(glow, lines(rays, rayMat));
  }

  /* ---------- the runestones ---------- */
  const tileGeo = new THREE.BoxGeometry(TILE.size, TILE.size, TILE.thick);
  const pale = flat("lav-lt"), dark = shaded("lav");
  const tileMats = [dark, dark, pale, dark, pale, dark];   // the face and the top are the pale ones; the sides are hatched where the light does not reach
  const tileInk = inkLine("ink", TILE.pen, { over: 0.03, wob: 0.5 });
  const tile = (letter) => {
    const g = new THREE.Group(), h = TILE.size / 2, d = TILE.thick / 2;
    g.add(new THREE.Mesh(tileGeo, tileMats));
    g.add(lines([...boxEdges(-h, h, -h, h, -d, d), ...runeSegs(letter, 0, 0, h * 0.74, d + 0.012)], tileInk));
    return g;
  };
  // how a runestone stands in the sand at place n: where its middle is, and how it leans
  const standing = (x, z, n) => {
    const turn = new THREE.Euler(-STAND.lean, (hash(n, 1, 53) - 0.5) * 2 * STAND.turn, (hash(n, 2, 53) - 0.5) * 2 * STAND.tip, "YXZ");
    return { pos: new THREE.Vector3(x, TILE.size / 2 * Math.cos(STAND.lean) - STAND.sunk, z), turn: new THREE.Quaternion().setFromEuler(turn) };
  };
  const homes = FLOOR.map(([x, z], n) => standing(foot.x + x, foot.z + z, n));

  // what the saved game knows: where the lost stone is ("sand", "carried" or "here") and which letter sits in which slot
  const saved = progress.runes || {};
  let lost = ["carried", "here"].includes(saved.lost) ? saved.lost : "sand";
  const stones = [...LOOSE, LOST.letter].map((letter, n) => ({ letter, n, g: tile(letter), pos: homes[n].pos.clone(), turn: homes[n].turn.clone(), size: 1 }));
  const lostStone = stones[stones.length - 1];
  const slots = [null, null, null, null];
  (Array.isArray(saved.slots) ? saved.slots : []).slice(0, 4).forEach((letter, i) => {
    const s = stones.find(s => s.letter === letter);
    if (s && !slots.includes(s) && (s !== lostStone || lost === "here")) slots[i] = s;
  });
  // send a stone to its slot, or back to its place on the sand
  const settle = (s) => {
    const i = slots.indexOf(s);
    (i < 0 ? onFloor : onStone).attach(s.g);
    if (i < 0) { s.pos.copy(homes[s.n].pos); s.turn.copy(homes[s.n].turn); }
    else { s.pos.copy(slotAt[i]).addScaledVector(out, TILE.thick / 2 - SLOTS.deep); s.turn.copy(faceTurn); }
    s.size = 1;
  };
  const snap = (s) => { s.g.position.copy(s.pos); s.g.quaternion.copy(s.turn); s.g.scale.setScalar(s.size); };
  for (const s of stones) if (s !== lostStone || lost === "here") { settle(s); snap(s); }

  /* ---------- the lost runestone: standing in the sand somewhere, or carried on the bedroll ---------- */
  const spot = new THREE.Group();
  spot.position.set(LOST.x, 0, LOST.z);
  scene.add(spot);
  put(spot, "rune-stone", { label: "Lost runestone", size: [1, 1, 1] });   // the map editor lists it
  sinks(spot, spot.position.z + 0.5);
  // a few dashes of heaped sand where it stands
  const heap = lines([-0.42, 0.03, 0.2, -0.16, 0.03, 0.26, -0.05, 0.03, 0.3, 0.24, 0.03, 0.27, 0.3, 0.03, 0.16, 0.46, 0.03, 0.12], inkLine("ink", 1.3, { over: 0, wob: 0.3 }));
  spot.add(heap);
  // what the pointer hits: more room than the small stone itself
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 8));
  mesh.position.y = 0.65;
  mesh.visible = false;
  mesh.userData.rune = true;
  spot.add(mesh);
  spot.updateWorldMatrix(true, true);
  const lostAt = new THREE.Vector3().setFromMatrixPosition(spot.matrixWorld);
  let carrier = null;
  const place = () => {
    const g = lostStone.g;
    mesh.userData.off = lost !== "sand";
    heap.visible = lost === "sand";
    if (lost === "sand") { const at = standing(0, 0, 9); spot.add(g); g.position.copy(at.pos); g.quaternion.copy(at.turn); g.scale.setScalar(1); }
    else if (lost === "carried" && carrier) { carrier.add(g); g.position.set(...CARRY.at); g.rotation.set(0, Math.PI, CARRY.tilt); g.scale.setScalar(CARRY.size); }
    g.visible = lost !== "carried" || !!carrier;
  };
  place();

  /* ---------- dragging ---------- */
  const ray = new THREE.Raycaster(), v = new THREE.Vector3(), w = new THREE.Vector3();
  const loose = (s) => s !== lostStone || lost === "here";   // the ones that are at the stone, to be moved about
  // the runestone under the pointer (ndc: where the pointer is, -1..1 across and up the picture), if there is one
  const under = (ndc) => {
    let best = null, least = Infinity;
    const px = (p) => [(p.x - ndc.x) * stage.clientWidth / 2, (p.y - ndc.y) * stage.clientHeight / 2];
    for (const s of stones) {
      if (!loose(s)) continue;
      const c = px(s.g.getWorldPosition(v).project(camera)), e = px(w.set(0, TILE.size / 2, 0).applyQuaternion(s.g.quaternion).add(s.g.getWorldPosition(v)).project(camera));
      const d = Math.hypot(...c), room = Math.max(DRAG.least, Math.hypot(e[0] - c[0], e[1] - c[1]) * DRAG.reach);
      if (d < room && d < least) { least = d; best = s; }
    }
    return best;
  };
  let held = null;   // { s, ndc, z } while a runestone is dragged
  const drop = () => {
    if (!held) return;
    const s = held.s;
    held = null;
    // let go near a slot: it goes in, and a stone that sat there goes back to the sand
    let into = -1, least = DRAG.snap;
    slotAt.forEach((c, i) => { const d = Math.hypot(v.copy(s.pos).sub(c).dot(right), v.dot(up)); if (d < least) { least = d; into = i; } });
    if (into >= 0) { const was = slots[into]; slots[into] = s; if (was) settle(was); if (sounds) sounds.grind(); }   // stone grinds on stone as it goes in
    settle(s);
  };

  let lit = 0;
  const word = () => Object.keys(WORDS).find(name => WORDS[name].every((letter, i) => slots[i] && slots[i].letter === letter)) || null;

  return {
    host,                                             // the stone with the slots: a click on it walks the wanderer to it
    mesh, lostAt,                                     // the lost runestone in the sand: what the pointer hits, and where it stands
    stand: new THREE.Vector3(foot.x - host.side * VIEW.beside, 0, foot.z + VIEW.before),   // where the wanderer stands to look
    view: { x: foot.x, z: foot.z },                   // what the lens comes close to
    word,                                             // the word that stands in the slots just now ("wind"), or null
    carriedBy: (model) => { carrier = model; place(); },
    take: () => { if (lost === "sand") { lost = "carried"; place(); } },
    // the wanderer has come to the stone: a runestone it carries is set down with the others
    arrive: () => {
      if (lost !== "carried") return;
      lost = "here";
      settle(lostStone);
      if (reduceMotion) snap(lostStone);
    },
    over: (ndc) => !!under(ndc),
    // take hold of the runestone under the pointer; false if there is none
    grab: (ndc) => {
      const s = under(ndc);
      if (!s) return false;
      const i = slots.indexOf(s);
      if (i >= 0) { slots[i] = null; if (sounds) sounds.grind(false); }
      onFloor.attach(s.g);
      held = { s, ndc: ndc.clone(), z: s.g.position.z };
      return true;
    },
    dragTo: (ndc) => { if (held) held.ndc.copy(ndc); },
    drop,
    saved: () => ({ lost, slots: slots.map(s => (s ? s.letter : null)) }),
    // every frame: the stones glide to where they belong, the one that is dragged follows the pointer, and a word's light comes and goes
    frame: (dt) => {
      if (held) {
        // it is held a little before the stone's face, under the pointer, and never lower than the sand
        const s = held.s, z = slotAt[0].z + DRAG.out;
        held.z = reduceMotion ? z : held.z + (z - held.z) * (1 - Math.exp(-dt * DRAG.ease));
        ray.setFromCamera(held.ndc, camera);
        const o = ray.ray.origin, d = ray.ray.direction;
        if (d.z < -1e-3) { s.pos.copy(o).addScaledVector(d, (held.z - o.z) / d.z); s.pos.y = Math.max(DRAG.low, s.pos.y); }
        s.turn.copy(faceTurn);
      }
      for (const s of stones) {
        if (!loose(s)) continue;
        const k = reduceMotion ? 1 : 1 - Math.exp(-dt * (held && held.s === s ? DRAG.quick : DRAG.ease));
        s.g.position.lerp(s.pos, k);
        s.g.quaternion.slerp(s.turn, k);
        s.g.scale.setScalar(s.g.scale.x + (s.size - s.g.scale.x) * k);
      }
      const aim = word() ? 1 : 0;
      lit = reduceMotion ? aim : THREE.MathUtils.clamp(lit + Math.sign(aim - lit) * dt / LIGHT.time, 0, 1);
      glowMat.opacity = LIGHT.face * lit;
      rayMat.opacity = LIGHT.rays * lit;
    },
    // only the map editor builds a part a second time: a carried runestone comes off the wanderer's back
    dispose: () => { if (lostStone.g.parent) lostStone.g.parent.remove(lostStone.g); },
  };
};
