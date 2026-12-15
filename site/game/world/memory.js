/* A short walk, remembered as a string of beads. Time along the string
   keeps the walker's pace, but a long stop never traps someone in a wait.
   One ghost and one instanced drawing serve the whole street. */
import * as THREE from "three";
import { makeWanderer } from "../characters.js";

const TRACK = { gap: 0.24, max: 180, pause: 0.46, pace: 1.24, inset: 0.09 }; // spacing, capacity, rest, replay rate, height
const MIST = "light-dark(#267d80, #8ee3de)";   // the old traveller, like reflected sky
const THREAD = "light-dark(#196276, #fee295)";  // the beads left along a walk

// Saved coordinates are relative to the carved stone, so moving a room is harmless.
export const goodTrail = (path) => Array.isArray(path) && path.length > 1 && path.length <= TRACK.max &&
  path.every(p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) &&
    Math.abs(p[0]) <= 64 && Math.abs(p[1]) <= 64 && p[2] >= 0 && p[2] <= TRACK.pause);

export const makeMemory = (kit, group) => {
  const { flat, reduceMotion } = kit;
  const shade = makeWanderer({ reduceMotion, flat: (name, more = {}) => kit.figure(name === "ink" ? "ink" : name.includes("#c8574a") ? "peach" : MIST,
    { ...more, transparent: true, opacity: name === "ink" ? 0.85 : 0.54, depthWrite: false }) });
  const ghost = shade.group, ground = new THREE.Vector3();
  const shadow = kit.figureShadow(shade.solids, ground);
  shadow.opacity *= 0.45;
  shadow.userData.lantern.opacity *= 0.45;
  group.add(ghost);
  ghost.visible = false;
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), flat(THREAD), TRACK.max);
  beads.count = 0;
  beads.frustumCulled = false;
  group.add(beads);
  const mark = new THREE.Object3D();
  let path = [], startX = 0, startZ = 0, recording = false, age = 0, index = 0;
  const bead = (i) => {
    const [x, z] = path[i], r = i % 3 === 0 ? 0.094 : 0.045;
    mark.position.set(startX + x, TRACK.inset, startZ + z);
    mark.scale.set(r, r * 0.44, r);
    mark.updateMatrix();
    beads.setMatrixAt(i, mark.matrix);
    beads.count = i + 1;
    beads.instanceMatrix.needsUpdate = true;
  };
  const reset = (x, z) => {
    startX = x; startZ = z;
    ghost.visible = recording = false;
    age = index = beads.count = 0;
    path = [];
  };
  const begin = (x, z) => {
    reset(x, z);
    recording = true;
    path.push([0, 0, 0]);
    bead(0);
  };
  const sample = (x, z, dt, last = false) => {
    if (!recording) return;
    age += dt;
    const a = path.at(-1), u = x - startX, v = z - startZ;
    if (!last && Math.hypot(u - a[0], v - a[1]) < TRACK.gap) return;
    // A very long detour can lose a little detail without losing the beginning.
    if (path.length >= TRACK.max) {
      path = path.filter((_, i) => i % 2 === 0);
      path.forEach((p, i) => { p[2] = Math.min(TRACK.pause, p[2] * 2); bead(i); });
    }
    path.push([+u.toFixed(2), +v.toFixed(2), Math.min(TRACK.pause, +age.toFixed(3))]);
    bead(path.length - 1);
    age = 0;
  };
  const play = (x, z, saved, holding = false) => {
    reset(x, z);
    if (!goodTrail(saved)) return;
    path = saved;
    path.forEach((_, i) => bead(i));
    ghost.position.set(x, 0, z);
    ghost.visible = true;
    index = holding ? path.length : 1;
    if (holding) ghost.position.set(x + path.at(-1)[0], 0, z + path.at(-1)[1]);
  };
  const finish = (x, z) => {
    sample(x, z, 0, true);
    play(startX, startZ, path);
    return path;
  };
  const frame = (dt, t) => {
    if (!ghost.visible) return;
    age += dt * TRACK.pace;
    while (index < path.length && (reduceMotion || age >= path[index][2])) age -= path[index++][2];
    const a = path[index - 1], b = path[index] || a, k = index < path.length ? age / b[2] : 0;
    const x = startX + a[0] + (b[0] - a[0]) * k, z = startZ + a[1] + (b[1] - a[1]) * k;
    const dx = x - ghost.position.x, dz = z - ghost.position.z, d = Math.hypot(dx, dz);
    ghost.position.set(x, 0, z);
    ghost.getWorldPosition(ground);
    shade.update(dt, t, !reduceMotion && d > 0.001, dx, dz, reduceMotion ? 0 : d);
  };
  return { begin, sample, finish, play, frame, clear: () => reset(0, 0),
    recording: () => recording, settled: () => ghost.visible && index === path.length, ghost };
};
