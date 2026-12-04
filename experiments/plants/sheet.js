/* ------------------------------------------------------------------
   PLANT SHEET — every kind of plant from the game's flora.js, side by side.

   Two of each kind stand on a bare piece of the plain, drawn with the
   game's own pen, colours, sun and wind, with the walker beside them
   for size. "Grow others" grows every plant again from another seed;
   "Day and night" shows both palettes; the arrows (or the buttons)
   look along the rows.

   Add ?night to the address to open it by night, and ?seed=3 to open
   it with other plants.
------------------------------------------------------------------- */
import { THREE, stage, reduceMotion, renderer, scene, camera, flat, kit, setNight, setSun, sunAt, setWind, smooth } from "/game/kit.js";
import { lens, resize as fitLens } from "/game/lens.js";
import { makeWalker } from "/game/walker.js";
import { growFlora, kinds } from "/game/world/flora.js";

/* tweak freely */
const EACH = 2;                 // how many of each kind stand on the sheet
const BACK = { z: -7, gap: 6.6 };    // the row of tall kinds: how far back it stands, and the room between two plants
const FRONT = { z: 2, gap: 3.4 };    // the row of low kinds
const LENS_BACK = 16;           // how far in front of the sheet the lens stands
const PAN = 11;                 // how far "look left" and "look right" move it
const NAME_UP = 9.2;            // how high over the ground the names of the tall kinds float
const DUSK = 1.6;               // seconds from day to night

const args = new URLSearchParams(location.search);
let seed = +args.get("seed") || 1, nightAim = args.has("night") ? 1 : 0, nightNow = nightAim;

// a bare piece of the plain
const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), flat("ochre", { polygonOffset: false, depthWrite: false }));
ground.rotation.x = -Math.PI / 2;
ground.renderOrder = -1;
scene.add(ground);

// the walker, for size
const { wanderer, walker } = makeWalker();
walker.position.set(0, 0, 0.4);
wanderer.setHeading(0.6);
wanderer.update(0, 0, false, 0, 0, 0, kit.wind);

// the plants: the tall kinds in a row at the back, the low kinds in front
const names = [];
let flora = null, sheet = [];
const plant = () => {
  if (flora) {
    scene.remove(flora.group);
    flora.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  }
  sheet = [];
  for (const [row, tall] of [[BACK, true], [FRONT, false]]) {
    const mine = kinds.filter(k => k.tall === tall), count = mine.length * EACH;
    mine.forEach((k, i) => { for (let n = 0; n < EACH; n++) sheet.push({ kind: k.id, name: k.name, seed: seed * 100 + i * 10 + n, x: (i * EACH + n - (count - 1) / 2) * row.gap, z: row.z, first: n === 0, gap: row.gap }); });
  }
  flora = growFlora(kit, sheet);
  scene.add(flora.group);
};
plant();
for (const p of sheet.filter(p => p.first)) {
  const el = document.createElement("div");
  el.className = "sheet-name";
  el.textContent = p.name;
  stage.append(el);
  names.push({ el, x: p.x + p.gap * (EACH - 1) / 2, z: p.z, tall: kinds.find(k => k.id === p.kind).tall });
}

let lookX = 0, lookAim = 0;
const resize = () => fitLens({ walker, settle: () => {}, backdrop: () => {} });
new ResizeObserver(resize).observe(stage);
resize();

document.getElementById("sheet-night").addEventListener("click", () => { nightAim = nightAim ? 0 : 1; });
document.getElementById("sheet-seeds").addEventListener("click", () => { seed++; plant(); });
document.getElementById("sheet-left").addEventListener("click", () => { lookAim -= PAN; });
document.getElementById("sheet-right").addEventListener("click", () => { lookAim += PAN; });
addEventListener("keydown", e => { if (e.key === "ArrowLeft") lookAim -= PAN; if (e.key === "ArrowRight") lookAim += PAN; });

const v = new THREE.Vector3();
let last = performance.now(), t = 0;
const frame = (now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now; t += dt;
  nightNow = reduceMotion ? nightAim : THREE.MathUtils.clamp(nightNow + Math.sign(nightAim - nightNow) * dt / DUSK, 0, 1);
  setNight(smooth(nightNow));
  setSun(...sunAt(0, smooth(nightNow)));
  flora.sun();   // the sheet is not a part of the world, so nobody else tells its shadows that the sun has moved
  setWind(dt, t);
  wanderer.update(dt, t, false, 0, 0, 0, kit.wind);
  lookX += (lookAim - lookX) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 4));
  camera.position.set(lookX, lens.y, LENS_BACK);
  camera.updateMatrixWorld();
  // the sky ends where the ground does: far ahead
  v.set(lookX, 0, -3000).project(camera);
  stage.style.setProperty("--horizon", `${THREE.MathUtils.clamp((1 - v.y) / 2 * 100, 0, 100).toFixed(2)}%`);
  for (const n of names) {
    v.set(n.x, n.tall ? NAME_UP : 0, n.z).project(camera);   // the tall kinds have their names over them: under them the front row stands in the way
    n.el.style.left = `${(v.x + 1) / 2 * stage.clientWidth}px`;
    n.el.style.top = `${(1 - v.y) / 2 * stage.clientHeight}px`;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
document.body.classList.add("gl-ready");
