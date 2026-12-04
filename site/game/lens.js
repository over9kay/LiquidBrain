/* ------------------------------------------------------------------
   THE LENS — the camera that follows the walker.

   It stands close behind the walker and looks north without tilting.
   It fits itself to the screen (resize), and every frame it keeps
   toward the avenue, draws back while you walk toward it and comes
   close again when you walk away (follow).
------------------------------------------------------------------- */
import { THREE, AVENUE, stage, renderer, pen, camera, nearClip, smooth } from "./kit.js";

/* the lens, for wide screens and for tall ones (phones). It stands close behind the walker, so the walker is the subject;
   near: how far behind, while you stand or walk away from it. far: it draws back while you walk toward it, so you see where you are going.
   y: its height. horizon: where the horizon sits, from the top of the screen (0–1). fov: the widest it opens, top to bottom, in degrees.
   start: where a new game begins (z), far enough south for the front pair of stones to stand in the opening
   picture; a tall screen is narrow, so there the game begins further south. side: out on the plain the lens keeps toward the avenue
   by this share of half the picture; a narrow screen has less to spare, or what you walk up to would stand outside it.
   A tall screen also opens the lens wider (fov), to keep some width in the picture */
const LENS = { wide: { near: 15, far: 29, y: 3.3, horizon: 0.6, fov: 50, start: 26, side: 0.45 }, tall: { near: 19, far: 33, y: 3.5, horizon: 0.6, fov: 66, start: 58, side: 0.2 } };
const LENS_MIX = [0.8, 1.2];   // width / height of the screen: the tall lens up to the first, the wide lens from the second, a mix between
const lens = { ...LENS.wide };   // the lens in use: resize() mixes it from the two, so a window dragged narrower changes the picture little by little
const cam = { back: 0 };   // how far behind the walker the lens is: set in resize(), eased in follow()
const look = { x: 0, z: 0 };   // the spot on the ground the lens is looking at

/* fit the lens to the screen. walker: the figure it follows. settle(first): called once the lens knows where a game starts on
   this screen and before it takes its distance (first: true the very first time); backdrop(horizon): where the sky's horizon sits */
const resize = ({ walker, settle, backdrop }) => {
  const w = stage.clientWidth, h = stage.clientHeight, aspect = w / h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));   // follows browser zoom; frame() calls in for a move to another screen
  renderer.setSize(w, h, false);
  pen.setSize(w, h, renderer.getPixelRatio());
  camera.aspect = aspect;
  const wide = THREE.MathUtils.smoothstep(aspect, LENS_MIX[0], LENS_MIX[1]), back = cam.back ? (cam.back - lens.near) / (lens.far - lens.near) : 0;
  for (const key of ["near", "far", "y", "horizon", "fov", "start", "side"]) lens[key] = THREE.MathUtils.lerp(LENS.tall[key], LENS.wide[key], wide);
  // a game that is picked up in the south (where the stranger waits) opens with the lens drawn back, as if you had walked there
  // the flower stands a few steps from where the game began, wherever that was on this screen; from then on it keeps its place
  settle(!cam.back);
  cam.back = cam.back ? lens.near + back * (lens.far - lens.near) : walker.position.z > lens.start + 60 ? lens.far : lens.near;
  camera.fov = lens.fov;
  // shift the lens instead of tilting the camera, so monoliths stay upright like in the drawing
  camera.setViewOffset(w, h, 0, -(lens.horizon - 0.5) * h, w, h);
  camera.updateProjectionMatrix();
  // a wider lens (tall phone screens) draws everything smaller: the pen goes finer with it, part of the way
  pen.shared.uRef.value = 34 * Math.sqrt(Math.tan(THREE.MathUtils.degToRad(25)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  // and the sky's lines follow the size of the planet on screen (117 px across half of it is full weight)
  pen.shared.uSky.value = THREE.MathUtils.clamp(Math.sqrt(Math.min(1, aspect) * (aspect < 1 ? 0.3 : 0.26) * h / 234), 0.6, 1);
  // the backdrop sits at a fixed spot on screen
  backdrop(lens.horizon);
};

/* one frame of following the walker. moving and lastMove: this frame's step; asked: the stranger has noticed you */
const camTarget = new THREE.Vector3();
const follow = (dt, walker, moving, lastMove, asked) => {
  // the lens keeps toward the middle of the avenue: out on the plain the walker stands up to 30% of the way to the side of the picture
  const wx = walker.position.x, half = cam.back * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
  const lag = THREE.MathUtils.clamp(wx / (AVENUE * 1.5), -1, 1) * lens.side * half;
  // the lens draws back while you walk toward it and comes close again when you walk away; standing still it stays where it is.
  // It also draws back while the stranger reaches out to you, so he and his tree stand whole in the picture
  if (asked || (moving && lastMove.moved > 0)) {
    const south = asked ? 1 : smooth((lastMove.dz / lastMove.moved - 0.15) / 0.6);
    cam.back += (lens.near + (lens.far - lens.near) * south - cam.back) * (1 - Math.exp(-dt * 1.1));
  }
  camTarget.set(wx - lag, lens.y, walker.position.z + cam.back);
  if (!camera.userData.placed) { camera.position.copy(camTarget); camera.userData.placed = true; }
  camera.position.lerp(camTarget, 1 - Math.exp(-dt * 3));
  nearClip.constant = camera.position.z - cam.back * 0.55;
  look.x = camera.position.x; look.z = camera.position.z - cam.back;
};

export { LENS, lens, cam, look, resize, follow };
