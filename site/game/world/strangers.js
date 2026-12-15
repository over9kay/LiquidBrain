/* Four travellers, drawn at the feet in the same units as the wanderer.
   The sheets measure downwards. Set the span, centre and ground here and
   the joints can keep the coordinates of the original curves. */
import * as THREE from "three";
import { drawing } from "./stranger-ink.js";
import { eclipse } from "./little-eclipse.js";
import { seamstress } from "./seamstress.js";
import { thief } from "./kite-thief.js";
import { ferryman } from "./ferryman.js";

const WANDERER = 1.6 + .155 + .215;    // neck, hood centre and hood radius in characters.js
const STUDIES = {
  fox: { draw: eclipse, center: 480, ground: 520, top: 39, span: 680, scale: 3 / 680 },
  spider: { draw: seamstress, center: 598, ground: 510, top: 50, span: 712, scale: 2 * WANDERER / 460 },
  kite: { draw: thief, center: 528, ground: 576, top: 49, span: 878, scale: .005 },
  boat: { draw: ferryman, center: 509, ground: 530, top: 20, span: 870, scale: .00632 },
};
const EASE = 6;    // how quickly a traveller turns its attention to a visitor

export const makeStranger = (kit, id) => {
  const { draw, center, ground, top, span, scale } = STUDIES[id];
  const group = new THREE.Group();
  const pose = draw(drawing(kit, group, center, ground, scale));
  const solids = [];
  group.traverse(o => { if (o.isMesh && !o.userData.air) solids.push(o); });
  let speaking = 0, complete = 0;
  const frame = (dt, t, night, talking, done) => {
    const k = kit.reduceMotion || !dt ? 1 : 1 - Math.exp(-dt * EASE);
    speaking += (Number(!!talking) - speaking) * k;
    complete += (Number(!!done) - complete) * k;
    pose(kit.reduceMotion ? 0 : t, night, speaking, complete, kit.reduceMotion);
  };
  frame(0, 0, 0, false, false);
  const height = (ground - top) * scale;
  // Measure to the outside of the ink on the shell. Its crest stays fixed
  // even when the Seamstress bends down to sew.
  if (id === "spider") group.scale.setScalar(height / new THREE.Box3().setFromObject(group).max.y);
  return { group, solids, frame, height, width: span * scale * group.scale.x };
};
