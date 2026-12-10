/* ------------------------------------------------------------------
   WEATHER STAIRS — the five stones west of the island in the sky, up
   the wind (island.js builds the island and the stones, and calls this
   for what stands on them).

   Out here the wind has nothing before it. On each stone stands a wall
   across the wind, and only behind it, in its lee, is a flier safe
   when a gust comes: anywhere else on these stones a gust pushes it
   along, over the rim and back to the court (scene.js, WEATHER). So
   the stones are taken in the calm, from wall to wall.

   A flier loses height over every gap, so the next stone always lies
   lower. Twice the way goes up instead: on the second and on the
   fourth stone stands a cold bowl in the wall's lee. Lit with the
   lantern's warm flame it burns for good, and its warm air carries the
   wanderer up to the next stone. On the fifth and highest stands the
   west vane (windvane.js).

   The walls and the bowls' stone are part of the island's rock; the
   soot, the fire and its glow are drawn here. With less motion the
   flames stand still.
------------------------------------------------------------------- */
import * as THREE from "three";
import { WARM } from "./lampkit.js";

/* tweak freely. All places are measured from the island's middle (x east, z south), all heights from the plain */
// a wall: its height and thickness, and how far east of it its lee reaches (it ends at the stone's rim before that)
const WALL = { high: 2.7, thick: 0.7, lee: 12 };
// the wall on each stone, counted from the island: how far east of the stone's middle it stands (west: less than 0), and
// half its length from north to south
const WALLS = [[0, 2.5], [-2, 3.2], [-1, 2.3], [-2, 3.2], [-4.5, 3.5]];
// the dust that lies in a wall's lee, drawn on the floor so that the lee is seen: how many drifts, how far apart from
// north to south (as a share of the wall's length), how long each is and how far east of the wall the first begins,
// and how much shorter each next one is
const DRIFT = { count: 4, spread: 0.8, long: 2.6, from: 0.9, less: 0.5 };
// the bowls: on which stones they stand (0 is the first), and how far east of the stone's middle
const BOWLS = [[1, 2.5], [3, 3]];
// a bowl: its square foot (width, height), half its width at the foot and at the lip, the height of its lip, the
// thickness of its rim, half the width of the soot in it; room: how much of its width the walker keeps clear of; step:
// how far south of its lip the wanderer stands to light it; lands: how far east of the next stone's middle its warm air
// sets the wanderer down
const BOWL = { foot: [1.2, 0.45], neck: 0.6, wide: 1.5, lip: 1.05, thick: 0.1, soot: 1.3, room: 0.9, step: 0.55, lands: 3.6 };
// a bowl's fire: the heights of its flames and where they stand (east of the middle), the seconds it takes to grow, how
// wide its glow lies on the stone and how strong it is
const FIRE = { flames: [[1.5, 0], [1, -0.62], [0.9, 0.66]], grows: 1.4, glow: 4.2, strength: 0.16 };
const SOOT = "lav";   // the colour of the soot in a cold bowl (as in the bowl under the island)
const CUT = 0.03;     // how far over the stone a drawn line lies, so that it is not lost in it

// is a spot inside an outline ([[x, z], …])?
const within = (plan, x, z) => { let inside = false; for (let i = 0, j = plan.length - 1; i < plan.length; j = i++) { const [xi, zi] = plan[i], [xj, zj] = plan[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside; } return inside; };

/* lay what never moves. body: the island's rock, to which solids are added; at(x, y, z, turn): a place on the island;
   stones: the five stones, the nearest to the island first, each { x, z, top, plan } (plan: its outline, measured from
   the island's middle).
   Gives back: walls ([{ stone, x, z, half, lee }]: on which stone, where, half its length, how far its lee reaches),
   drifts (drawn lines for the island's fine pen), blocks (what stands in a flier's way, each [x, z, width, depth, the
   height of the floor it stands on]) and bowls ([{ stone, x, z, top, step: [x, z], to: { x, z, top } }]: where each
   stands, where the wanderer stands to light it, and where its warm air sets it down) */
export const layWeather = ({ body, at, stones }) => {
  const walls = [], drifts = [], blocks = [];
  stones.forEach((s, i) => {
    const [east, half] = WALLS[i], x = s.x + east;
    body.add(new THREE.BoxGeometry(WALL.thick, WALL.high, half * 2), at(x, s.top + WALL.high / 2, s.z));
    walls.push({ stone: i, x, z: s.z, half, lee: WALL.lee });
    blocks.push([x, s.z, WALL.thick, half * 2, s.top]);
    // the dust in its lee: short strokes on the floor, the longest in the middle, as far as the stone reaches
    for (let k = 0; k < DRIFT.count; k++) {
      const side = (k + 0.5) / DRIFT.count * 2 - 1, z = s.z + side * half * DRIFT.spread, x0 = x + DRIFT.from + Math.abs(side) * 0.8, x1 = x0 + DRIFT.long * (1 - DRIFT.less * Math.abs(side));
      if (within(s.plan, x0, z) && within(s.plan, x1, z)) drifts.push(x0, s.top + CUT, z, x1, s.top + CUT, z);
    }
  });
  const bowls = BOWLS.map(([i, east]) => {
    const s = stones[i], next = stones[i + 1], x = s.x + east, [footW, footH] = BOWL.foot;
    body.add(new THREE.BoxGeometry(footW, footH, footW), at(x, s.top + footH / 2, s.z));
    body.add(new THREE.CylinderGeometry(BOWL.wide, BOWL.neck, BOWL.lip - BOWL.thick - footH, 14), at(x, s.top + (BOWL.lip - BOWL.thick + footH) / 2, s.z));
    body.add(new THREE.CylinderGeometry(BOWL.wide, BOWL.wide, BOWL.thick, 14), at(x, s.top + BOWL.lip - BOWL.thick / 2, s.z));
    blocks.push([x, s.z, BOWL.wide * 2 * BOWL.room, BOWL.wide * 2 * BOWL.room, s.top]);
    return { stone: i, x, z: s.z, top: s.top, step: [x, s.z + BOWL.wide + BOWL.step], to: { x: next.x + BOWL.lands, z: next.z, top: next.top } };
  });
  return { walls, drifts, blocks, bowls };
};

/* what is drawn apart from the rock: in each bowl the soot, the fire and its glow on the stone. kit: the shared helpers;
   high: the island's group for what hangs in the sky; flame, spark: the Lamp Well's flame and the spark that carries
   it (lampkit.js); fineInk: the island's fine pen; bowls: what layWeather gave back; lit(i): does that bowl burn already.
   Gives back: bowls ([{ mesh, isLit(), light(from, done) }]: what a click on each hits; light lets a spark fly from
   `from`, a place in the world, into the bowl, which burns from then on, and calls done as it catches) and
   frame(dt, t) for every frame */
export const makeWeather = ({ kit, high, flame, spark, fineInk, bowls: places, lit: isLit }) => {
  const { flat, hollow, lines, circleSegs, reduceMotion } = kit;
  const bowls = places.map((b, i) => {
    const g = new THREE.Group();
    g.position.set(b.x, b.top, b.z);
    high.add(g);
    // the soot: a dark round lying in the bowl, with a line round it
    const soot = new THREE.Mesh(new THREE.CircleGeometry(BOWL.soot, 22), hollow(SOOT, { polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    soot.rotation.x = -Math.PI / 2;
    soot.position.y = BOWL.lip + 0.005;
    const round = circleSegs(BOWL.soot, BOWL.soot, 22), rim = [];
    for (let k = 0; k < round.length; k += 3) rim.push(round[k], BOWL.lip + 0.012, round[k + 1]);
    g.add(soot, lines(rim, fineInk, { sub: 0.2 }));
    // the fire, and its glow on the stone round the bowl
    const flames = FIRE.flames.map(([tall, x], k) => { const fl = flame(tall, i * 3.3 + k * 2.1); fl.group.position.set(x, BOWL.lip, 0.02 * k); g.add(fl.group); return fl; });
    const glowMat = flat(WARM.light, { side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), glow = new THREE.Mesh(new THREE.CircleGeometry(FIRE.glow, 32), glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = CUT;
    glow.renderOrder = -0.76;   // under every line
    g.add(glow);
    const sparks = spark(g);
    // what a click on the bowl hits: something as big as the bowl, not drawn
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(BOWL.wide, BOWL.wide * 0.6, BOWL.lip + 0.4, 10));
    mesh.position.y = (BOWL.lip + 0.4) / 2;
    mesh.visible = false;
    mesh.userData.liftbowl = i;   // click it to go to it: to light it, or (once it burns) to be carried up by its warm air
    g.add(mesh);
    let lit = isLit(i), burning = lit ? 1 : 0;
    return {
      mesh,
      isLit: () => lit,
      light: (from, done) => { if (lit) return done(); return sparks.fly(from, g.localToWorld(new THREE.Vector3(0, BOWL.lip, 0)), () => { lit = true; done(); }); },
      frame: (dt, t) => {
        burning = lit ? (reduceMotion ? 1 : Math.min(1, burning + dt / FIRE.grows)) : 0;
        flames.forEach(fl => fl.frame(t, burning));
        glowMat.opacity = FIRE.strength * burning * (reduceMotion ? 1 : 0.85 + 0.15 * Math.sin(t * 2.7 + i) * Math.sin(t * 1.3));
        sparks.frame(dt);
      },
    };
  });
  return { bowls, frame: (dt, t) => { for (const b of bowls) b.frame(dt, t); } };
};
