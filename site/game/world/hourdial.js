/* ------------------------------------------------------------------
   HOUR DIAL — a sundial of the Ring of Hours: a low stone drum with
   a slot in its top and three small stones standing round its north
   half. Each stone carries a picture of the tower: whole (long ago),
   half under sand (now), held up by a tree (far ahead), the same
   three pictures as on the stones under the dome of the Wind Ruins.

   The slot is empty until the wanderer sets the bronze pointer from
   the Wind Ruins into it. From then on the lantern throws the
   pointer's shadow across the drum like a hand: it always points
   away from the lantern, so walking round the dial turns it. Where
   it rests on a stone, that stone's time is asked for (scene.js,
   "the Ring of Hours", turns the time). The stone of the time the
   place is in stays lit, and when the time turns a ring of light
   swells round the drum.

   The first one stands before the gate, a second one on the
   orchard's terrace. Each is built with the tools of
   world/hourring.js and is there in every time. The pointer stands
   in one of them at a time: the wanderer takes it along when it
   walks away.
------------------------------------------------------------------- */
import * as THREE from "three";
import { TOWER } from "./winddial.js";

/* tweak freely. Directions round the drum are in degrees: 0 east, 90 south, 180 west, 270 north */
const DRUM = { r: 1.7, tall: 0.5, sides: 16 };     // the drum: its radius, its height, with how many sides it is drawn
const SLOT = [1.0, 0.16];                         // the slot in its top: how long (it lies east to west, so that the pointer shows its side to the lens) and how wide
// the three stones: how far out from the drum's middle they stand, in which direction each time's stone stands, and a
// stone's size. They face the drum's middle. face: the width of the face the tower pictures were drawn for (winddial.js)
const STONES = { out: 3.1, at: { then: 232, now: 270, ahead: 308 }, wide: 1.5, tall: 2.12, deep: 0.45, face: 2.4 };
const CARVE = { pen: 1.7, ink: 0.8 };             // what is cut into a stone: how thick in pixels at full weight, and how strongly it shows
const POINTER = { long: 0.9, tall: 0.85, lean: 0.2, thick: 0.07 };   // the pointer in the slot: a three-cornered fin; lean: how far from its middle its tip stands
const BRONZE = "light-dark(#d9a93f, #e0b455)";    // bronze, as the pointer on the bedroll
// the pointer's shadow, the hand: how wide at the pointer and at its end (it lies across the drum's top, on over the
// ground to the stones' feet, and up the face of a stone it meets), how dark it is, and how quickly it follows the
// lantern (higher = quicker)
const HAND = { wide: [0.12, 0.4], ink: 0.4, eases: 9 };
// the hand rests on a stone while it lies on that stone's face: after how many seconds of standing still the stone's
// time is asked for, and how far from the drum the lantern's light may be (in shares of the light's own reach)
const REST = { time: 0.5, reach: 1.1 };
// a stone that is lit: the colour of its face, and the short rays over it (how many, how long, how far over the stone they begin)
const LIT = { color: "light-dark(#fff8e0, #ffe6a8)", rays: 3, long: 0.34, over: 0.16 };
// the ring of light round the drum when the time turns: it swells and fades. time: how long that takes, in seconds;
// still: with reduced motion it simply shows for this long; at: how far outside the drum it runs; its pen; how strong it gets
const ANSWER = { time: 1.8, still: 1.2, at: 0.3, pen: 3, ink: 0.95 };
// where the wanderer stands to set the pointer in: so that the lantern, which it carries on its left, is across the drum
// from the stone of the time the place is in (the first shadow then falls on that stone, and nothing turns yet).
// out: how far from the drum's middle that spot for the lantern lies; east: how far east of it the wanderer stands
const STAND = { out: 3.1, east: 1 };
const TOUCH = 0.18;   // how much room to leave a finger beyond the edge of a drum or a stone

/* b: the tools of world/hourring.js; [x, z]: where it stands; name: what the saved game calls it; on, floor: for one that
   stands on a floor that lies higher: how high, and that floor (see finish() in world/hourring.js) */
export const makeHourDial = (b, [x, z], { name, on = 0, floor = null }) => {
  const { kit, rad } = b, { flat, shaded, inkLine, lines, circleSegs, progress, reduceMotion, SHADE_INK } = kit;
  const stone = [flat("lav-lt"), shaded("lav")], D = DRUM, S = STONES;
  const round = (r, n = 12) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * r, Math.sin(i / n * Math.PI * 2) * r]);
  // The gaps between the stones, and the spot the wanderer must walk to with the lantern,
  // are ground. Each touch area sinks away with its own stone as the lens passes over it.
  const grip = (parent, geo) => {
    const m = new THREE.Mesh(geo);
    m.visible = false;
    parent.add(m);
    b.hit(m, "hourdial", name);
  };

  /* ---------- the drum with its slot, and what belongs to its top: the pointer, its shadow, the ring of light ---------- */
  const drum = b.stand(x, z, 0, [[new THREE.CylinderGeometry(D.r, D.r * 1.05, D.tall, D.sides).translate(0, D.tall / 2, 0), [stone[1], stone[0], stone[1]]]], round(D.r), D.tall, { small: true, on, floor });
  grip(drum, new THREE.CylinderGeometry(D.r + TOUCH, D.r + TOUCH, D.tall + TOUCH, D.sides).translate(0, (D.tall + TOUCH) / 2, 0));
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(...SLOT), flat(SHADE_INK));
  slot.rotation.x = -Math.PI / 2;
  slot.position.y = D.tall + 0.012;
  const P = POINTER, fin = new THREE.Shape([[-P.long / 2, 0], [P.long / 2, 0], [P.lean, P.tall]].map(p => new THREE.Vector2(...p)));
  const finGeo = new THREE.ExtrudeGeometry(fin, { depth: P.thick, bevelEnabled: false }).translate(0, D.tall, -P.thick / 2);
  const pointer = new THREE.Group();
  pointer.add(new THREE.Mesh(finGeo, flat(BRONZE)), lines(b.edges(finGeo), b.firm));
  // the hand: two flat pieces, one on the drum's top and one on the ground beyond its rim, built pointing east and turned as one
  const hand = new THREE.Group(), dark = flat(SHADE_INK, { transparent: true, opacity: HAND.ink, depthWrite: false, polygonOffset: false });
  const reach = S.out - S.deep / 2;   // as far as a stone's face
  const piece = (from, to, y) => {
    const w = (r) => (HAND.wide[0] + (HAND.wide[1] - HAND.wide[0]) * r / reach) / 2, geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([from, y, -w(from), from, y, w(from), to, y, w(to), from, y, -w(from), to, y, w(to), to, y, -w(to)], 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, dark);
    m.renderOrder = -0.7;   // over the ground's own shadows, under every line
    return m;
  };
  hand.add(piece(P.thick, D.r, D.tall + 0.015), piece(D.r * 1.05, reach, 0.025));
  const ringInk = inkLine(LIT.color, ANSWER.pen, { over: 0, wob: 0.3, opacity: 0 }), ringSegs = circleSegs(D.r + ANSWER.at, D.r + ANSWER.at, 64), flatRing = [];
  for (let i = 0; i < ringSegs.length; i += 3) flatRing.push(ringSegs[i], D.tall, ringSegs[i + 1]);
  const ring = lines(flatRing, ringInk);
  ring.visible = false;
  drum.add(slot, pointer, hand, ring);

  /* ---------- the three stones, each with its picture, its lit face and its rays ---------- */
  const carve = inkLine(SHADE_INK, CARVE.pen, { over: 0, wob: 0.4, opacity: CARVE.ink }), k = S.wide / S.face, glows = {}, stripes = {};
  for (const [look, picture] of [["then", "whole"], ["now", "buried"], ["ahead", "held"]]) {
    const a = rad(S.at[look]), geo = new THREE.BoxGeometry(S.wide, S.tall, S.deep).translate(0, S.tall / 2, 0);
    const s = b.stand(x + Math.cos(a) * S.out, z + Math.sin(a) * S.out, Math.atan2(-Math.cos(a), -Math.sin(a)), [[geo, [stone[1], stone[1], stone[0], stone[1], stone[0], stone[1]]]],
      [[-S.wide / 2, -S.deep / 2], [S.wide / 2, -S.deep / 2], [S.wide / 2, S.deep / 2], [-S.wide / 2, S.deep / 2]], S.tall, { small: true, on, floor });
    grip(s, new THREE.BoxGeometry(S.wide + TOUCH, S.tall + TOUCH, S.deep + TOUCH).translate(0, S.tall / 2, 0));
    const cut = [], rays = [];
    for (const path of TOWER[picture]()) for (let j = 0; j < path.length - 1; j++) cut.push(path[j][0] * k, path[j][1] * k, S.deep / 2 + 0.03, path[j + 1][0] * k, path[j + 1][1] * k, S.deep / 2 + 0.03);
    for (let i = 0; i < LIT.rays; i++) { const lean = (i - (LIT.rays - 1) / 2) * 0.5, x0 = lean * S.wide * 0.6; rays.push(x0, S.tall + LIT.over, 0, x0 + Math.sin(lean) * LIT.long, S.tall + LIT.over + Math.cos(lean) * LIT.long, 0); }
    const glow = new THREE.Group(), face = new THREE.Mesh(new THREE.PlaneGeometry(S.wide - 0.16, S.tall - 0.16), flat(LIT.color));
    face.position.set(0, S.tall / 2, S.deep / 2 + 0.015);
    glow.add(face, lines(rays, b.firm));
    // the hand's shadow on this stone's face, where it meets it
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(HAND.wide[1], S.tall), dark);
    stripe.position.set(0, S.tall / 2, S.deep / 2 + 0.022);
    stripe.visible = false;
    s.add(glow, stripe, lines(cut, carve, { sub: 0.2 }));
    glows[look] = glow;
    stripes[look] = stripe;
  }

  const held = progress.hours && progress.hours.dial;     // (a game saved when there was only the dial before the gate says `true`)
  let set = held === name || (held === true && name === "gate");   // the pointer stands in the slot
  let angle = rad(S.at.now), rest = 0, answer = null;     // where the hand points, for how long it has rested on a stone, and the seconds since the ring of light began (null: there is none)
  pointer.visible = set;
  hand.visible = false;
  const local = new THREE.Vector3();
  return {
    name,
    top: on,                             // how high the floor lies it stands on
    at: b.world(x, 0, z),                // its middle
    mark: (look) => rad(S.at[look] - S.at.now),   // the stone's direction, clockwise from north, for the watch and the planet
    stand: (look) => b.world(x - Math.cos(rad(S.at[look])) * STAND.out + STAND.east, 0, z - Math.sin(rad(S.at[look])) * STAND.out).setY(0),   // where the wanderer stands to set the pointer in, in that time (a spot of the plain: the place may just be lowered under whoever stands high in it)
    isSet: () => set,
    set: (yes) => { set = yes; pointer.visible = yes; if (!yes) hand.visible = false; },
    lit: (look) => { for (const name of Object.keys(glows)) glows[name].visible = set && name === look; },   // the stone of the time the place is in stays lit, once the pointer is in
    answer: () => { answer = 0; },       // the time turns: the ring of light
    hand: () => ({ shown: hand.visible, deg: Math.round((THREE.MathUtils.radToDeg(angle) % 360 + 360) % 360), rest: +rest.toFixed(2) }),   // for the debug window: whether the shadow shows, where it points, for how long it has rested on a stone
    /* every frame. light: where the carried lantern's light is and how strong ({ x, z, reach, power }), or null without a
       lantern; still: the wanderer stands still. Gives back the time ("then", "now", "ahead") whose stone the hand
       rests on, or null */
    frame: (dt, light, still) => {
      if (answer !== null) {
        answer += dt;
        const long = reduceMotion ? ANSWER.still : ANSWER.time, u = Math.min(1, answer / long);
        ring.visible = answer < long;
        ringInk.opacity = ANSWER.ink * (reduceMotion ? 1 : Math.sin(Math.PI * u));
        ring.scale.setScalar(reduceMotion ? 1 : 1 + 0.25 * u);
        if (answer >= long) answer = null;
      }
      if (light) drum.worldToLocal(local.set(light.x, 0, light.z));
      const far = light ? Math.hypot(local.x, local.z) : Infinity;
      hand.visible = set && !!light && light.power > 0.01 && far < light.reach * REST.reach && far > D.r * 0.5;
      if (!hand.visible) { rest = 0; for (const name of Object.keys(stripes)) stripes[name].visible = false; return null; }
      // the shadow falls away from the lantern
      const aim = Math.atan2(-local.z, -local.x), turn = Math.atan2(Math.sin(aim - angle), Math.cos(aim - angle));
      angle += turn * (reduceMotion ? 1 : 1 - Math.exp(-dt * HAND.eases));
      hand.rotation.y = -angle;
      // where the hand meets a stone's face it goes on up that face: so far to the side of the face's middle
      let over = null;
      for (const name of Object.keys(stripes)) {
        const off = Math.atan2(Math.sin(angle - rad(S.at[name])), Math.cos(angle - rad(S.at[name]))), side = Math.tan(off) * reach, on = Math.abs(off) < 1 && Math.abs(side) < (S.wide - HAND.wide[1]) / 2;
        stripes[name].visible = on;
        stripes[name].position.x = side;
        if (on) over = name;
      }
      rest = over && still ? rest + dt : 0;
      return over && rest >= REST.time ? over : null;
    },
  };
};
