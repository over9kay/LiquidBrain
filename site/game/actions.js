/* Find one reachable action, whether a finger, the mouse or the keyboard
   will use it. The scene supplies only the things that can answer now. */
import * as THREE from "three";
import { makeActionButton } from "./action-button.js";

const REACH = {
  near: 3,              // distance to the object's approach point, in world units
  beyond: 0.32,         // keep the current one a little longer on the way out
  facing: 0.66,         // how much looking straight at something favours it
  keep: 0.36,           // ignore small differences between neighbouring objects
  settle: 210,          // ms after an action before offering another
};

export const makeActions = ({ camera, walker, model, stage, clearReach, available, nearby, use }) => {
  const pos = walker.position, facing = new THREE.Vector3(), point = new THREE.Vector3();
  let current = null, best = null, until = 0;
  let width, height;

  // Aim at the picture, measure to where one can stand. The two can be
  // quite far apart, as with a bell, a wall carving or a floating world.
  const offer = (key, hit, verb, at, mark, radius = REACH.near) => {
    const dx = at.x - pos.x, dz = at.z - pos.z;
    const same = current?.key === key;
    if (Math.abs(dx) > radius + REACH.beyond || Math.abs(dz) > radius + REACH.beyond) return;
    const distance = Math.hypot(dx, dz);
    if (distance > radius + (same ? REACH.beyond : 0)) return;
    const aim = (dx * facing.x + dz * facing.z) / Math.max(distance, 0.3);
    const score = distance - REACH.facing * aim - (same ? REACH.keep : 0);
    if ((best && best.score <= score) || !clearReach(at)) return;
    if (mark?.isMesh) {
      // Click shapes are deliberately invisible. Some have the offset
      // baked into the geometry, others inherit it from a moving parent.
      const geo = mark.geometry;
      if (!geo.boundingBox) geo.computeBoundingBox();
      geo.boundingBox.getCenter(point).applyMatrix4(mark.matrixWorld);
    } else {
      const p = mark || at;
      point.set(p.x, p.y || 0.65, p.z);
    }
    point.project(camera);
    if (point.z < -1 || point.z > 1 || Math.abs(point.x) > 1.08 || point.y < -1.02) return;
    const x = THREE.MathUtils.clamp((1 + point.x) * width / 2, 18, width - 18);
    const y = THREE.MathUtils.clamp((1 - point.y) * height / 2, 64, height - 12);
    best = { key, hit, verb, x, y, score };
  };

  const select = () => {
    if (!available() || performance.now() < until) return null;
    width = stage.clientWidth;
    height = stage.clientHeight;
    model.getWorldDirection(facing);
    best = null;
    nearby(offer);
    return best;
  };
  const act = () => {
    if (!current) return;
    // The target may have moved or become unavailable between press and
    // release. Never apply the last press to its new neighbour.
    const next = select();
    if (!next || next.key !== current.key || next.verb !== current.verb) return;
    until = performance.now() + REACH.settle;
    current = null;
    button.hide();
    use(next.hit);
  };
  const button = makeActionButton(act);
  addEventListener("keydown", e => {
    if (e.repeat || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || !current) return;
    if (e.key.toLowerCase() !== "e" || e.target.closest?.("input,textarea,select,[contenteditable],dialog")) return;
    e.preventDefault();
    act();
  });

  return () => {
    const next = select();
    if (next) button.show(next.verb, next.x, next.y, next.key);
    else if (current) button.hide();
    current = next;
  };
};
