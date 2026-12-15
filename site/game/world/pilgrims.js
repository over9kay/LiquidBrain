/* The strangers and the paths they remember. Each path belongs to its
   own place, so there is no invisible button on another floor or time. */
import * as THREE from "three";
import { makeStranger } from "./strangers.js";
import { NAMES, PEOPLE, BENDS, STITCHES, hasGift } from "../tales.js";

const THREAD = "light-dark(#b43638, #ff8170)";    // the same red silk at the three knots and the needle
const GOLD = "light-dark(#ffc869, #ffe2a1)";      // a sign that has answered
const DEEP = "light-dark(#443547, #282338)";      // the inside of a moon
const RIVER = "light-dark(#b99a72, #554e66)";     // silt in the dry watercourse
const CHALK = "light-dark(#fff0cc, #decee0)";    // the old high water mark
const QUARRY = [-3.6, -14];                      // from the quarry entry to the needle
const LOOMS = [[-8, -22], [6, -33], [-1, -42]]; // from the same entry to the three eyes
const SHORE = [48, -7];                         // the old boat, east of the avenue
const BANK = [[-8, 3], [0, 7], [9, 3]];         // moon posts around the first bend
const COURT = [[-7.55, 3], [-7.55, -4], [7.55, 3], [7.55, -4]];  // lamps beside the garden paths
const LIFT = 0.045;                             // above the ground and its hatching
const RADIUS = 5;                               // width each way through which a flier can catch a ribbon
const CULL = 96;                                // keep intricate line work out of distant views
const TAU = Math.PI * 2;
const offset = (at, x, z, y = 0) => new THREE.Vector3(at.x + x, y, at.z + z);
const groupAt = (parent, x, y, z) => {
  const g = new THREE.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
};

export const makePilgrims = kit => {
  const { scene, put, lines, inkLine, flat, circleSegs, figureShadow, sanctum, obelisk, tree, farSide, runes, editing } = kit;
  const sites = {}, frames = [], flags = [], obstacles = [], atHome = sanctum.group.position;
  const points = { fox: sanctum.fox, kite: offset(obelisk.at, 5, 1), boat: new THREE.Vector3(SHORE[0], 0, SHORE[1]), spider: offset(farSide.entry, ...QUARRY) };
  const rooms = { fox: "sanctum", spider: "far" };
  const areas = { sanctum: groupAt(scene, 0, 0, 0), far: groupAt(scene, 0, 0, 0), false: groupAt(scene, 0, 0, 0) };
  const paint = new Map(), pens = new Map();
  const solid = (g, geo, color, y = 0, z = 0) => {
    if (!paint.has(color)) paint.set(color, flat(color, { side: THREE.DoubleSide }));
    const m = new THREE.Mesh(geo, paint.get(color));
    m.position.set(0, y, z);
    g.add(m);
    return m;
  };
  const draw = (g, segs, tone = "ink", w = 1.65) => {
    const key = tone + w;
    if (!pens.has(key)) pens.set(key, inkLine(tone, w, { over: 0, wob: 0 }));
    const m = lines(segs, pens.get(key));
    g.add(m);
    return m;
  };
  const wheel = (g, r, color, z = 0, half = false) => {
    solid(g, new THREE.CircleGeometry(r, 36, -Math.PI / 2, half ? Math.PI : TAU), color, 0, z);
    const rim = draw(g, circleSegs(r, r, 36));
    rim.position.z = z + 0.007;
  };
  const star = (g, r) => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 8; i++) {
      const t = TAU * i / 8, k = r * (i % 2 ? 0.24 : 1);
      s[i ? "lineTo" : "moveTo"](Math.cos(t) * k, Math.sin(t) * k * 1.28);
    }
    solid(g, new THREE.ShapeGeometry(s), GOLD);
    const a = s.getPoints(), edges = [];
    for (let i = 1; i < a.length; i++) edges.push(...a[i - 1].toArray(), 0.008, ...a[i].toArray(), 0.008);
    draw(g, edges);
  };
  const site = (id, label, parent, spot, room, width, tall, verb, dx = 0, dz = 1.3) => {
    const g = groupAt(parent, spot.x, 0, spot.z);
    put(g, "path-" + id, { label, size: [width, tall, 1.1], can: "move" });
    const at = g.position, hit = new THREE.Mesh(new THREE.BoxGeometry(width, tall, 1.1));
    hit.position.y = tall / 2;
    hit.visible = false;
    hit.userData.story = id;
    g.add(hit);
    return sites[id] = { g, hit, at, step: offset(at, dx, dz), room: room || false, tall, verb };
  };

  for (const id of PEOPLE) {
    const rig = makeStranger(kit, id), room = rooms[id];
    const s = site(id, NAMES[id], areas[room || false], points[id], room, rig.width, rig.height, "Talk", id === "fox" ? 2.78 : rig.width * 0.45 + 0.53, 0.45);
    s.g.add(rig.group);
    figureShadow(rig.solids, s.at);
    const { x, z } = s.at, w = rig.width * (id === "spider" ? 0.25 : 0.34);
    const block = { box: { minX: x - w, maxX: x + w, minZ: z - 0.4, maxZ: z + 0.4 } };
    if (room === "sanctum") sanctum.own.push(block);
    else obstacles.push(block);
    frames.push(({ dt, t, state, night, talking }) => {
      if (s.g.visible) rig.frame(dt, t, night, talking === id, hasGift(state, id));
    });
  }

  // A pair of matching waymarks lights after each meeting. A closed
  // socket is still readable at home, where it holds a clue.
  const posts = { fox: offset(tree.hole, 3.8, 2), kite: offset(sites.kite.at, 5, 0), boat: offset(sites.boat.at, 6, -2), spider: offset(sites.spider.at, 4.5, -4) };
  PEOPLE.forEach((id, i) => {
    for (const home of [true, false]) {
      const room = home ? "sanctum" : id === "spider" ? "far" : false;
      const spot = home ? offset(atHome, ...COURT[i]) : posts[id];
      const s = site((home ? "out-" : "in-") + id, NAMES[id] + (home ? " (garden)" : " (way home)"), areas[room], spot, room, 1.18, 2.1, "Travel", home ? -Math.sign(COURT[i][0]) : 0, home ? 0.6 : 1.1);
      const { at } = s;
      const jewel = groupAt(s.g, 0, 1.18, 0), fire = groupAt(jewel, 0, 0, 0.06);
      solid(s.g, new THREE.CylinderGeometry(0.13, 0.31, 1.04, 6), "ochre-dk", 0.52);
      wheel(jewel, 0.48, "ochre");
      wheel(jewel, 0.37, DEEP, 0.025);
      draw(jewel, circleSegs(0.55, 0.55, 42));
      star(fire, 0.28);
      for (let k = 0; k <= i; k++) {
        const bead = groupAt(jewel, (k - i / 2) * 0.17, 0.64 - Math.abs(k - i / 2) * 0.042, 0);
        wheel(bead, 0.064, THREAD);
      }
      const shade = kit.cast([[at.x - 0.24, 0, at.z], [at.x + 0.24, 0, at.z], [at.x - 0.47, 1.23, at.z], [at.x + 0.47, 1.23, at.z], [at.x, 1.66, at.z]]);
      s.g.parent.add(shade);
      frames.push(({ state, t }) => {
        const open = hasGift(state, id) || editing;
        if (!home && !open) s.g.visible = false;
        fire.visible = open;
        s.verb = open ? "Travel" : "Look";
        s.hit.userData.off = !home && !open;
        jewel.position.y = 1.18 + (open ? 0.075 * Math.sin(t * 2 + i) : 0);
        shade.visible = s.g.visible;
      });
    }
  });

  // Three prints make a hop. The trail starts where the arch deposits
  // you, follows the rabbit's real first resting place, and runs on
  // towards the hollow trunk. It wears away once the watch is found.
  const trail = [], edgeOfPrint = [];
  const print = (a, b, count) => {
    const turn = Math.atan2(b.z - a.z, b.x - a.x), dx = Math.cos(turn), dz = Math.sin(turn);
    for (let i = 0; i < count; i++) {
      const along = (i + 0.3) / count, across = Math.sin(i * 0.9) * 0.72;
      const x = THREE.MathUtils.lerp(a.x, b.x, along) - across * dz;
      const z = THREE.MathUtils.lerp(a.z, b.z, along) + across * dx;
      for (const sign of [-1, 0, 1]) {
        const px = x + (sign ? 0.3 : -0.22) * dx - sign * 0.21 * dz;
        const pz = z + (sign ? 0.3 : -0.22) * dz + sign * 0.21 * dx;
        const loop = circleSegs(sign ? 0.19 : 0.11, 0.094, 9, turn);
        for (let j = 0; j < loop.length; j += 3) {
          trail.push(px + loop[j], LIFT, pz + loop[j + 1]);
          if (j < 18) edgeOfPrint.push(px + loop[j] + 0.025, LIFT, pz + loop[j + 1] + 0.05);
        }
      }
    }
  };
  print(offset(kit.threshold.step, -2, -3), kit.bunny.home, 13);
  print(kit.bunny.home, tree.hole, 33);
  const rabbit = groupAt(areas.false, 0, 0, 0);
  draw(rabbit, trail, CHALK, 1.65);
  draw(rabbit, edgeOfPrint, RIVER, 1.25);
  frames.push(() => { rabbit.visible = !kit.progress.watch; });

  // By starlight there are just enough flakes of old brass to pick up
  // the southward trail. The key itself still needs the lantern.
  const flecks = [], key = kit.key.at;
  for (let i = 1; i < 15; i++) {
    const x = THREE.MathUtils.lerp(kit.threshold.at.x, key.x, i / 15) + Math.sin(i * 1.76);
    const z = THREE.MathUtils.lerp(kit.threshold.at.z, key.z, i / 15);
    flecks.push(x - 0.27, LIFT, z, x, LIFT, z + 0.56, x, LIFT, z + 0.56, x + 0.12, LIFT, z + 0.11);
  }
  const flakes = draw(areas.false, flecks, GOLD, 2.2);
  frames.push(({ night }) => { flakes.visible = night > 0.55 && kit.lantern.held() && !kit.key.taken(); });

  // One line with three red ties runs from the rune board to the child.
  // Riding through is enough. Catch the segment between frames, too.
  const a = offset(runes.stand, -10.5, 1), b = sites.kite.at;
  for (let i = 0; i < 3; i++) {
    const at = a.clone().lerp(b, 0.12 + i * 0.3);
    const stand = groupAt(areas.false, at.x, 0, at.z);
    put(stand, "wind-knot-" + i, { label: "Wind knot " + (i + 1), size: [4, 4, 1], can: "move" });
    flags.push(stand.position);
    for (const sign of [-1, 1]) {
      const g = groupAt(stand, 3.2 * sign, 0, 0);
      draw(g, [0, 0, 0, 0, 3.7, 0, 0, 0.12, 0, sign * 0.3, 0.04, 0, 0, 3.7, 0, sign * 0.12, 3.91, 0], DEEP, 2.3);
      const cloth = groupAt(g, 0, 3.48, 0);
      const shape = new THREE.Shape();
      shape.moveTo(0, 0.21);
      shape.bezierCurveTo(0.6, 0.32, 1.2, -0.22, 1.9, 0.12);
      shape.lineTo(1.37, -0.27);
      shape.lineTo(1.78, -0.39);
      shape.bezierCurveTo(1, -0.69, 0.78, -0.18, 0, -0.24);
      const flag = solid(cloth, new THREE.ShapeGeometry(shape), THREAD);
      const gem = groupAt(g, 0, 4.05, 0);
      star(gem, 0.21);
      frames.push(({ t, state }) => {
        const caught = state.wind > i;
        gem.visible = caught;
        flag.material = paint.get(caught ? GOLD : THREAD);
        cloth.rotation.z = Math.sin(t * 2.6 + i + sign) * 0.12;
        cloth.rotation.y = Math.sin(t * 1.3 + i) * 0.45;
      });
    }
  }
  const catchWind = (state, from, to) => {
    const flag = flags[state.wind];
    if (!flag) return false;
    const dx = to.x - from.x, dz = to.z - from.z;
    if (dz >= 0) return false;
    const k = THREE.MathUtils.clamp(((flag.x - from.x) * dx + (flag.z - from.z) * dz) / (dx * dx + dz * dz), 0, 1);
    if (Math.hypot(flag.x - from.x - dx * k, flag.z - from.z - dz * k) > RADIUS) return false;
    state.wind++;
    return true;
  };

  // The missing river. Several long, uneven strands rise through the sand.
  // A set of four pole marks keeps a silent record of the crossing.
  const boat = sites.boat.at, shoal = groupAt(areas.false, boat.x, LIFT, boat.z);
  const channel = x => Math.sin((x + 5) * 0.1) * 3 - x * 0.23;
  const edge = [], silt = [], ripples = [];
  for (let i = 0; i < 10; i++) {
    for (let x = -32; x < 166; x += 2) {
      if (i > 1 && Math.sin(i * 193 + x * 0.4) < 0.46) continue;
      const shift = i === 0 ? -3.2 : i === 1 ? 3.2 : Math.sin(i * 32) * 2.85;
      const z = a => channel(a) + shift + Math.sin(a * 0.54 + i) * 0.17;
      (i < 2 ? edge : i < 5 ? silt : ripples).push(x, 0, z(x), x + 2, 0, z(x + 2));
    }
  }
  draw(shoal, edge, RIVER, 1.65);
  draw(shoal, silt, RIVER, 1.1);
  draw(shoal, ripples, CHALK, 1.45);
  for (let i = 0; i < BENDS.length; i++) {
    const hole = groupAt(shoal, -3.2 + i * 0.57, 0, 0.45 + i * 0.43);
    hole.rotation.x = -Math.PI / 2;
    wheel(hole, 0.14, RIVER);
    const wake = draw(hole, circleSegs(0.33, 0.31, 24), GOLD, 2.8);
    frames.push(({ state }) => { wake.visible = state.bends > i; });
  }

  // The moon posts and the needle's eyes use different silhouettes.
  // The thread runs along the actual positions of the spindles.
  const marks = (loom, spots, origin) => {
    const room = loom ? "far" : false;
    return spots.map(([x, z], i) => {
      const id = (loom ? "eye" : "moon") + i;
      const s = site(id, (loom ? "Spindle " : "River moon ") + (i + 1), areas[room], offset(origin, x, z), room, 1.56, 2.38, loom ? "Bind" : "Touch");
      const g = groupAt(s.g, 0, 1.53, 0);
      solid(s.g, new THREE.CylinderGeometry(0.07, 0.2, 1.55, 6), "ochre-dk", 0.78);
      draw(g, [-0.08,-0.5,0,-0.2,-1.47,0, 0.08,-0.5,0,0.2,-1.47,0]);
      const ring = draw(g, circleSegs(0.79, 0.79, 48), GOLD, 3.2);
      wheel(g, 0.65, loom ? THREAD : CHALK);
      wheel(g, 0.56, DEEP, 0.025);
      if (loom) {
        for (let j = 0; j <= i; j++) {
          const eye = groupAt(g, (j - i / 2) * 0.31, Math.sin(j * Math.PI / 2) * 0.14, 0.055);
          eye.scale.y = 1.68;
          wheel(eye, 0.135, GOLD);
          wheel(eye, 0.067, DEEP, 0.02);
        }
      } else if (i) wheel(g, 0.48, GOLD, 0.055, i === 1);
      const { x: px, z: pz } = s.at;
      const shadow = kit.cast([[px - 0.2, 0, pz], [px + 0.2, 0, pz], [px - 0.65, 1.53, pz], [px + 0.65, 1.53, pz], [px, 2.17, pz]]);
      areas[room].add(shadow);
      const flash = groupAt(g, 0, 0.98, 0);
      star(flash, 0.18);
      frames.push(({ state, t, talking }) => {
        // On tall screens the middle moon can stand between the lens
        // and the old man's hands. Lower the posts while he speaks.
        const hide = !loom && talking === "boat";
        s.g.scale.y = hide ? 0.06 : 1;
        shadow.visible = !hide;
        ring.visible = loom ? STITCHES.indexOf(i) < state.seam : BENDS[state.bends - 1] === i;
        flash.visible = ring.visible;
        flash.position.y = 0.98 + Math.sin(t * 2 + i) * 0.065;
      });
      return s.at;
    });
  };
  marks(false, BANK, boat);
  const pins = marks(true, LOOMS, farSide.entry);
  const needle = offset(sites.spider.at, -2.52, 0);
  const road = [needle, ...STITCHES.map(i => pins[i]), farSide.stair.head];
  const silk = (from, to, w = 0) => {
    const segs = [], n = 48;
    const point = k => [from.x + (to.x - from.x) * k + Math.sin(k * 18) * 0.24 + w, LIFT, from.z + (to.z - from.z) * k];
    for (let i = 0; i < n; i++) {
      if (w && i % 4 === 3) continue;
      segs.push(...point(i / n), ...point((i + 1) / n));
    }
    return draw(areas.far, segs, w ? "ink" : THREAD, w ? 1.3 : 2.3);
  };
  for (let i = 1; i < road.length; i++) {
    const line = silk(road[i - 1], road[i]), sides = [-1, 1].map(s => silk(road[i - 1], road[i], s * 0.88));
    frames.push(({ state }) => {
      line.visible = i <= state.seam || state.seam === STITCHES.length;
      for (const edge of sides) edge.visible = state.seam === STITCHES.length;
    });
  }
  // An unbroken length of silk follows the wanderer's own shadow.
  const loose = groupAt(areas.far, 0, LIFT, 0);
  draw(loose, [0,0,0, 0,0,1], THREAD, 1.8);
  frames.push(({ state, pos }) => {
    loose.visible = state.spider && state.seam < STITCHES.length;
    if (!loose.visible) return;
    const start = road[state.seam], x = pos.x + kit.SUN[0] - start.x, z = pos.z + kit.SUN[1] - start.z;
    loose.position.x = start.x;
    loose.position.z = start.z;
    loose.rotation.y = Math.atan2(x, z);
    loose.scale.z = Math.hypot(x, z);
  });

  // One new constellation above the pool for each road. At the final
  // peal they meet over the arch, so the garden keeps the whole sky.
  const sky = groupAt(areas.sanctum, atHome.x, 3.6, atHome.z - 5.3);
  for (let i = 0; i < 4; i++) {
    const g = groupAt(sky, 0, 0, 0);
    const eye = groupAt(g, 0, 0, 0);
    star(eye, 0.22);
    draw(g, circleSegs(0.4, 0.4, 36), CHALK);
    frames.push(({ state, t }) => {
      g.visible = !!(state.gifts & (1 << i));
      const angle = (i - 1.5) * 0.67;
      g.position.set(Math.sin(angle) * 3.5, Math.cos(angle) * 2.35 + Math.sin(t + i) * 0.08, 0);
      eye.rotation.z = state.chorus ? t * 0.44 : 0;
    });
  }
  const rays = [];
  for (let j = 0; j < 80; j++) {
    if (j % 4 === 0) continue;
    const angle = j * TAU / 80, x = Math.cos(angle), y = Math.sin(angle), r = 3.8 + (j % 5) * 0.1;
    rays.push(x * 3.66, y * 2.48, 0, x * r, y * r * 0.68, 0);
  }
  const sun = draw(sky, rays, GOLD, 2.5);
  frames.push(({ state }) => { sun.visible = state.chorus; });

  const frame = (dt, t, state, night, talking, room, pos) => {
    for (const [id, g] of Object.entries(areas)) g.visible = editing || id === String(room);
    for (const s of Object.values(sites)) s.g.visible = editing || (s.room === room && Math.hypot(s.at.x - pos.x, s.at.z - pos.z) < CULL);
    const step = { dt, t: kit.reduceMotion ? 0 : t, state, night, talking, pos };
    for (const update of frames) update(step);
  };
  const inRoom = id => Object.values(sites).filter(s => s.room === id).map(s => s.hit);
  return { sites, flags, obstacles, frame, catchWind, inRoom };
};
