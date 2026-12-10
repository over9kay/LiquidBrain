/* ------------------------------------------------------------------
   THE LENS — the camera that follows the walker.

   It stands close behind the walker and looks north without tilting.
   It fits itself to the screen (resize), and every frame it keeps
   the walker in the middle of the picture, draws back while you walk
   toward it and comes close again when you walk away (follow).
   Scrolling, or two fingers on a phone, brings it a little closer
   or takes it a little further off (zoomBy). It can also leave the
   walker for a while and come close to one thing (comeClose); for
   one thing only, the stone ring on the island in the sky, it then
   turns away from the north, to look where that ring looks.
   Where the floor ends at a depth (the Lamp Well) it rises and looks
   down into it, still without tilting (lookDown).
   When the wanderer flies fast the lens tells of the speed (RUSH).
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
/* flying fast (FLIGHT in walking.js), the lens tells of the speed in two ways.
   It opens wider, so that the ground at the picture's edges runs past more quickly. opens: by how many degrees at the flight's
   max speed, and at its hard cap; eases: how quickly it opens and closes again (per second).
   And when the flier picks up speed it pulls ahead of the lens for a moment, and the lens catches up. lag: how far it pulls
   ahead, in units, for each unit a second it gains in a second; most: never further than this; back: when it brakes, the lens
   runs on past it by no more than this; catches: how quickly the lens catches up (per second); notes: how quickly it takes
   note of a change of speed (per second), so that one uneven frame does not jolt it.
   With reduced motion the lens does neither: it stays as it is and goes with the flier step for step */
const RUSH = { opens: [4, 9], eases: 1.5, lag: 0.13, most: 1.5, back: 0.45, catches: 3, notes: 5 };
const rushing = { open: 0, vx: 0, vz: 0, ax: 0, az: 0, x: 0, z: 0 };   // how many degrees wider the lens is open just now; the flier's speed in the last frame, and how quickly it changes; how far the flier is ahead of the lens
// the lens's opening as it is just now. A wider lens (tall phone screens, great speed) draws everything smaller: the pen goes finer with it, part of the way
const openLens = () => {
  camera.fov = lens.fov + rushing.open;
  if (close.at && close.at.fov) camera.fov += (THREE.MathUtils.lerp(close.at.fov[0], close.at.fov[1], close.wide) - camera.fov) * smooth(close.k);   // close to a thing that is looked through (below)
  camera.updateProjectionMatrix();
  pen.shared.uRef.value = 34 * Math.sqrt(Math.tan(THREE.MathUtils.degToRad(25)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
};
/* coming close to one thing (a tall stone at the front of the avenue): the lens leaves the walker and stands before
   that thing, low enough for the sand at its foot to be in the picture. back: how far before it, on a tall screen and on a
   wide one; y: how high; time: the seconds the way there and back takes; clip: how far before the lens things are cut away meanwhile */
const CLOSE = { back: [9.4, 10], y: 2.3, time: 1.1, clip: 1.2 };
const close = { at: null, aim: 0, k: 0, wide: 1, set: 0 };   // what the lens comes close to ({ x, z }), whether it should, how far along it is, how wide the screen is (0 tall .. 1 wide), and for how far along the lens's opening and turn were last set
// comeClose({ x, z }): stand before that spot; comeClose(null): go back to the walker.
// Asked for another spot while it is still close to one, it first goes all the way back to the walker: it never hops from thing to thing.
// A thing that is looked through, at something far away (the stone ring on the island in the sky), says more:
// { x, z, y, back, turn, fov, dip }. y: how high the lens stands; back: how far behind the thing; turn: how far it turns
// from the north to the east (radians: the one time the lens does not look north; it still does not tilt); fov: how wide
// it opens then, on a tall screen and on a wide one; dip: how far under the level line the far thing lies (radians): the
// picture is shifted, as it is to look down a depth, until the lens looks along that line
const comeClose = (at) => { if (at && close.k > 0 && close.at !== at) at = null; close.aim = at ? 1 : 0; if (at) close.at = at; };

/* looking down into a depth (the Lamp Well's shaft): the lens rises, and its picture is shifted the other way, so that the walker
   keeps its place on the screen while what lies below its floor comes into view. The lens still does not tilt: upright things stay
   upright. horizon: where the horizon sits then, from the top of the screen (the lens's own `horizon` is its place otherwise);
   ease: how quickly the lens rises and sinks (per second) */
const DOWN = { horizon: 0.24, ease: 1.4 };
const down = { aim: 0, now: 0, set: -1 };   // how far it should look down (0..1), how far it does, and what the picture was last shifted for
// lookDown(k): look down this far (0: not at all, 1: all the way); at once: without the glide (the picture is dark just then)
const lookDown = (k, atOnce = false) => { down.aim = k; if (atOnce) down.now = k; };
const horizonNow = () => {
  const h = lens.horizon + (DOWN.horizon - lens.horizon) * smooth(down.now);
  if (!close.at || close.at.dip === undefined || !close.k) return h;
  // close to a thing that is looked through: the far thing it looks at comes to the middle of the picture
  return h + (0.5 - Math.tan(close.at.dip) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) - h) * smooth(close.k);
};
// shift the lens instead of tilting the camera, so monoliths stay upright like in the drawing
const shift = () => { const w = stage.clientWidth, h = stage.clientHeight; camera.setViewOffset(w, h, 0, -(horizonNow() - 0.5) * h, w, h); down.set = down.now; };

/* looking down the wind (the east side of the island in the sky, where the way on lies to the right, out of the picture): the
   lens draws back and stands to the east of the walker, so that the walker stands in the left of the picture and what lies
   downwind of it is seen. back: how many times further off it stands then, on a tall screen and on a wide one; east: how far
   to the side, as a share of half the picture's width where the walker stands; ease: how quickly it gets there (per second).
   On the island's west side, where the way on lies up the wind, to the left, it does the same the other way round */
const ASIDE = { back: [2.8, 1.8], east: [0.8, 0.6], ease: 1.2 };
const aside = { aim: 0, now: 0 };   // how far it should look down the wind (0..1; less than 0: up the wind), and how far it does
// lookAside(k): look down the wind this far (0: not at all, 1: all the way; -1: all the way up the wind); at once: without the glide
const lookAside = (k, atOnce = false) => { aside.aim = k; if (atOnce) aside.now = k; };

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
  shift();
  openLens();
  // and the sky's lines follow the size of the planet on screen (117 px across half of it is full weight)
  pen.shared.uSky.value = THREE.MathUtils.clamp(Math.sqrt(Math.min(1, aspect) * (aspect < 1 ? 0.3 : 0.26) * h / 234), 0.6, 1);
  // the backdrop sits at a fixed spot on screen
  backdrop(lens.horizon);
};

/* one frame of following the walker. moving and lastMove: this frame's step; asked: Ajal has noticed you;
   flying: how much the walker flies (0..1); swift: how near the flight's max speed it is (0..1); rush: how far past it, toward the hard cap (0..1) */
const follow = (dt, walker, moving, lastMove, asked, flying = 0, swift = 0, rush = 0) => {
  // the lens draws back while you walk toward it and comes close again when you walk away; standing still it stays where it is.
  // It also draws back while Ajal reaches out to you, so he and his tree stand whole in the picture
  if (asked || (moving && lastMove.moved > 0)) {
    const south = asked ? 1 : smooth((lastMove.dz / lastMove.moved - 0.15) / 0.6);
    cam.back += (lens.near + (lens.far - lens.near) * south - cam.back) * (1 - Math.exp(-dt * 1.1));
  }
  // with reduced motion a new zoom is simply there
  zoom.now = reduceMotion ? zoom.aim : zoom.now + (zoom.aim - zoom.now) * (1 - Math.exp(-dt * ZOOM.ease));
  // the lens goes with the walker step for step, so the walker stays in the middle of the picture
  // looking down the wind (ASIDE): further off, as a zoom is, and to the east of the walker
  aside.now = reduceMotion ? aside.aim : aside.now + (aside.aim - aside.now) * (1 - Math.exp(-dt * ASIDE.ease));
  if (Math.abs(aside.aim - aside.now) < 0.002) aside.now = aside.aim;
  const wind = smooth(Math.abs(aside.now)), off = zoom.now * (1 + (THREE.MathUtils.lerp(ASIDE.back[0], ASIDE.back[1], close.wide) - 1) * wind);
  const dist = cam.back * off;
  // looking down (DOWN): as much higher as the picture is shifted, so that the walker's feet stay where they were on the screen
  down.now = reduceMotion ? down.aim : down.now + (down.aim - down.now) * (1 - Math.exp(-dt * DOWN.ease));
  if (Math.abs(down.aim - down.now) < 0.002) down.now = down.aim;
  if (down.now !== down.set) shift();
  const lift = (lens.horizon - horizonNow()) * 2 * Math.tan(THREE.MathUtils.degToRad(lens.fov / 2)) * dist;
  const east = Math.sign(aside.now) * wind * THREE.MathUtils.lerp(ASIDE.east[0], ASIDE.east[1], close.wide) * Math.tan(THREE.MathUtils.degToRad(lens.fov / 2)) * camera.aspect * dist;
  camera.position.set(walker.position.x + east, lens.y * off + lift, walker.position.z + dist);
  // flying fast: the lens opens wider, and a flier that picks up speed pulls ahead of it for a moment (RUSH)
  if (!reduceMotion && dt > 0) {
    const R = RUSH, open = flying * (R.opens[0] * swift + (R.opens[1] - R.opens[0]) * rush);
    if (Math.abs(open - rushing.open) > 1e-4) { rushing.open += (open - rushing.open) * (1 - Math.exp(-dt * R.eases)); openLens(); }
    const vx = moving ? lastMove.dx / dt : 0, vz = moving ? lastMove.dz / dt : 0, note = 1 - Math.exp(-dt * R.notes);
    rushing.ax += ((vx - rushing.vx) / dt - rushing.ax) * note; rushing.az += ((vz - rushing.vz) / dt - rushing.az) * note;
    rushing.vx = vx; rushing.vz = vz;
    // ahead in the way its speed grows; braking and come to rest, that is back the way it came, and only a little
    const far = Math.hypot(rushing.ax, rushing.az) * R.lag, most = rushing.ax * vx + rushing.az * vz > 0 ? R.most : R.back;
    const k = flying * (far > most ? most / far : 1) * R.lag, catches = 1 - Math.exp(-dt * R.catches);
    rushing.x += (rushing.ax * k - rushing.x) * catches; rushing.z += (rushing.az * k - rushing.z) * catches;
    camera.position.x -= rushing.x; camera.position.z -= rushing.z;
  }
  nearClip.constant = camera.position.z - dist * 0.55;
  look.x = camera.position.x; look.z = camera.position.z - dist;
  // coming close to a thing: the lens glides from its place behind the walker to its place before that thing, and back
  close.k = reduceMotion ? close.aim : THREE.MathUtils.clamp(close.k + Math.sign(close.aim - close.k) * dt / CLOSE.time, 0, 1);
  if (close.k > 0 && close.at) {
    const A = close.at, k = smooth(close.k), back = A.back || THREE.MathUtils.lerp(CLOSE.back[0], CLOSE.back[1], close.wide), turn = A.turn || 0, mix = (a, b) => a + (b - a) * k;
    const south = A.z + Math.cos(turn) * back;   // (a lens that is turned stands behind the thing along its own line)
    camera.position.set(mix(camera.position.x, A.x - Math.sin(turn) * back), mix(camera.position.y, A.y === undefined ? CLOSE.y : A.y), mix(camera.position.z, south));
    nearClip.constant = mix(nearClip.constant, south - CLOSE.clip);
    look.x = camera.position.x; look.z = mix(look.z, A.z);
  }
  // a thing that is looked through: the lens turns, narrows and shifts its picture on the way there, and back again
  if (close.k !== close.set && close.at && (close.at.turn || close.at.fov || close.at.dip !== undefined)) {
    close.set = close.k;
    camera.rotation.y = -(close.at.turn || 0) * smooth(close.k);
    openLens();
    shift();
  }
};

export { LENS, lens, cam, look, resize, follow, zoomBy, comeClose, lookDown, lookAside };
