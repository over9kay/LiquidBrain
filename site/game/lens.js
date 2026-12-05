/* ------------------------------------------------------------------
   THE LENS — the camera that follows the walker.

   It stands close behind the walker and looks north without tilting.
   It fits itself to the screen (resize), and every frame it keeps
   the walker in the middle of the picture, draws back while you walk
   toward it and comes close again when you walk away (follow).
   Scrolling, or two fingers on a phone, brings it a little closer
   or takes it a little further off (zoomBy). It can also leave the
   walker for a while and come close to one thing (comeClose).
------------------------------------------------------------------- */
import { THREE, stage, reduceMotion, renderer, pen, camera, nearClip, smooth } from "./kit.js";

/* the lens, for wide screens and for tall ones (phones). It stands close behind the walker, so the walker is the subject;
   near: how far behind, while you stand or walk away from it. far: it draws back while you walk toward it, so you see where you are going.
   y: its height. horizon: where the horizon sits, from the top of the screen (0–1). fov: the widest it opens, top to bottom, in degrees.
   start: where a new game begins (z), far enough south for the front pair of stones to stand in the opening
   picture; a tall screen is narrow, so there the game begins further south.
   A tall screen also opens the lens wider (fov), to keep some width in the picture */
const LENS = { wide: { near: 15, far: 29, y: 3.3, horizon: 0.6, fov: 50, start: 26 }, tall: { near: 19, far: 33, y: 3.5, horizon: 0.6, fov: 66, start: 58 } };
const LENS_MIX = [0.8, 1.2];   // width / height of the screen: the tall lens up to the first, the wide lens from the second, a mix between
const lens = { ...LENS.wide };   // the lens in use: resize() mixes it from the two, so a window dragged narrower changes the picture little by little
const cam = { back: 0 };   // how far behind the walker the lens is before zooming: set in resize(), eased in follow()
/* zooming: the lens's distance and height are both multiplied by the same number, so it moves along its line of sight to the
   walker's feet and the walker keeps its place in the picture. closest and furthest: the limits (1 is the lens as it was built;
   below 1 is closer). ease: how quickly it glides to a newly asked distance, per second */
const ZOOM = { closest: 0.72, furthest: 1.3, ease: 7 };
const zoom = { now: 1, aim: 1 };   // the zoom in use, and the one asked for: follow() glides from one to the other
// ask for a zoom this many times the one asked for so far (above 1: further off), kept within the limits
const zoomBy = (times) => { zoom.aim = THREE.MathUtils.clamp(zoom.aim * times, ZOOM.closest, ZOOM.furthest); };
const look = { x: 0, z: 0 };   // the spot on the ground the lens is looking at
/* coming close to one thing (a tall stone at the front of the avenue): the lens leaves the walker and stands before
   that thing, low enough for the sand at its foot to be in the picture. back: how far before it, on a tall screen and on a
   wide one; y: how high; time: the seconds the way there and back takes; clip: how far before the lens things are cut away meanwhile */
const CLOSE = { back: [9.4, 10], y: 2.3, time: 1.1, clip: 1.2 };
const close = { at: null, aim: 0, k: 0, wide: 1 };   // what the lens comes close to ({ x, z }), whether it should, how far along it is, and how wide the screen is (0 tall .. 1 wide)
// comeClose({ x, z }): stand before that spot; comeClose(null): go back to the walker.
// Asked for another spot while it is still close to one, it first goes all the way back to the walker: it never hops from thing to thing
const comeClose = (at) => { if (at && close.k > 0 && close.at !== at) at = null; close.aim = at ? 1 : 0; if (at) close.at = at; };

/* fit the lens to the screen. walker: the figure it follows. settle(first): called once the lens knows where a game starts on
   this screen and before it takes its distance (first: true the very first time); backdrop(horizon): where the sky's horizon sits */
const resize = ({ walker, settle, backdrop }) => {
  const w = stage.clientWidth, h = stage.clientHeight, aspect = w / h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));   // follows browser zoom; frame() calls in for a move to another screen
  renderer.setSize(w, h, false);
  pen.setSize(w, h, renderer.getPixelRatio());
  camera.aspect = aspect;
  close.wide = THREE.MathUtils.smoothstep(aspect, LENS_MIX[0], LENS_MIX[1]);
  const wide = THREE.MathUtils.smoothstep(aspect, LENS_MIX[0], LENS_MIX[1]), back = cam.back ? (cam.back - lens.near) / (lens.far - lens.near) : 0;
  for (const key of ["near", "far", "y", "horizon", "fov", "start"]) lens[key] = THREE.MathUtils.lerp(LENS.tall[key], LENS.wide[key], wide);
  // a game that is picked up in the south (where Ajal waits) opens with the lens drawn back, as if you had walked there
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

/* one frame of following the walker. moving and lastMove: this frame's step; asked: Ajal has noticed you */
const follow = (dt, walker, moving, lastMove, asked) => {
  // the lens draws back while you walk toward it and comes close again when you walk away; standing still it stays where it is.
  // It also draws back while Ajal reaches out to you, so he and his tree stand whole in the picture
  if (asked || (moving && lastMove.moved > 0)) {
    const south = asked ? 1 : smooth((lastMove.dz / lastMove.moved - 0.15) / 0.6);
    cam.back += (lens.near + (lens.far - lens.near) * south - cam.back) * (1 - Math.exp(-dt * 1.1));
  }
  // with reduced motion a new zoom is simply there
  zoom.now = reduceMotion ? zoom.aim : zoom.now + (zoom.aim - zoom.now) * (1 - Math.exp(-dt * ZOOM.ease));
  // the lens goes with the walker step for step, so the walker stays in the middle of the picture
  const dist = cam.back * zoom.now;
  camera.position.set(walker.position.x, lens.y * zoom.now, walker.position.z + dist);
  nearClip.constant = camera.position.z - dist * 0.55;
  look.x = camera.position.x; look.z = camera.position.z - dist;
  // coming close to a thing: the lens glides from its place behind the walker to its place before that thing, and back
  close.k = reduceMotion ? close.aim : THREE.MathUtils.clamp(close.k + Math.sign(close.aim - close.k) * dt / CLOSE.time, 0, 1);
  if (close.k > 0 && close.at) {
    const k = smooth(close.k), back = THREE.MathUtils.lerp(CLOSE.back[0], CLOSE.back[1], close.wide), mix = (a, b) => a + (b - a) * k;
    camera.position.set(mix(camera.position.x, close.at.x), mix(camera.position.y, CLOSE.y), mix(camera.position.z, close.at.z + back));
    nearClip.constant = mix(nearClip.constant, close.at.z + back - CLOSE.clip);
    look.x = camera.position.x; look.z = mix(look.z, close.at.z);
  }
};

export { LENS, lens, cam, look, resize, follow, zoomBy, comeClose };
