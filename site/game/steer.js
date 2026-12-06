/* ------------------------------------------------------------------
   STEERING BY HAND — walking without pointing at a place.
   On a computer the keys W A S D (or the arrow keys) steer the
   walker: W is away into the picture (north), S toward you, A left,
   D right, and two together go slant.
   On a touch screen a finger held down shows a small stick under it:
   an ink ring with a bead in it, which the finger pushes about.
   How far and which way the bead is pushed is how fast and which
   way the walker goes. A quick tap shows no stick and stays a tap,
   so tapping a thing still works as it always did.

   This file only reads the keys and the finger and draws the stick;
   what the walker does with it is in scene.js ("steering by hand").
------------------------------------------------------------------- */
import { stage } from "./kit.js";

/* the stick, in screen pixels: ring, how far the bead may go from the middle (and the ring's size); knob, the bead's size;
   slack, how far a finger may move and still be a tap; hold, how long a still finger must stay down (ms) before the stick
   shows; dead, the part of the way to the ring near the middle in which the bead is still (0..1), so a resting thumb
   does not creep */
const STICK = { ring: 46, knob: 16, slack: 10, hold: 300, dead: 0.16 };
const TICK = 7;              // the four short marks inside the ring, at north, east, south and west, like a compass's (px)
// the keys and the way each one steers (x: right, y: down the screen), by where they sit on the keyboard, so the keys
// in the same places work on any layout
const KEYS = { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

const SVG = "http://www.w3.org/2000/svg";
const make = (tag, attrs) => { const n = document.createElementNS(SVG, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

const makeSteer = () => {
  /* ---------- the keys ---------- */
  const down = new Set();   // the steering keys held just now
  addEventListener("keydown", e => {
    if (!KEYS[e.code] || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    down.add(e.code);
    if (e.code.startsWith("Arrow")) e.preventDefault();   // the page has nothing to scroll; an arrow key only steers
  });
  addEventListener("keyup", e => { down.delete(e.code); });
  addEventListener("blur", () => down.clear());   // a key let go while the window was not looking would otherwise stay down for good

  /* ---------- the stick ---------- */
  const size = (STICK.ring + STICK.knob) * 2 + 4, mid = size / 2;
  const svg = make("svg", { class: "stick", width: size, height: size, viewBox: `0 0 ${size} ${size}`, "aria-hidden": "true" });
  svg.append(make("circle", { class: "ring", cx: mid, cy: mid, r: STICK.ring }));
  for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    svg.append(make("line", { class: "tick", x1: mid + x * STICK.ring, y1: mid + y * STICK.ring, x2: mid + x * (STICK.ring - TICK), y2: mid + y * (STICK.ring - TICK) }));
  }
  const stem = make("line", { class: "stem", x1: mid, y1: mid, x2: mid, y2: mid });
  const knob = make("circle", { class: "knob", cx: mid, cy: mid, r: STICK.knob });
  svg.append(stem, knob);
  stage.append(svg);

  let finger = null;   // { id, x0, y0, x, y, since, shown } while a finger that may become a stick is down
  const place = () => {
    const r = stage.getBoundingClientRect();
    svg.style.left = `${finger.x0 - r.left - mid}px`;
    svg.style.top = `${finger.y0 - r.top - mid}px`;
  };
  // the bead follows the finger, but never out of the ring
  const drawKnob = () => {
    let dx = finger.x - finger.x0, dy = finger.y - finger.y0;
    const d = Math.hypot(dx, dy);
    if (d > STICK.ring) { dx *= STICK.ring / d; dy *= STICK.ring / d; }
    knob.setAttribute("cx", mid + dx); knob.setAttribute("cy", mid + dy);
    stem.setAttribute("x2", mid + dx); stem.setAttribute("y2", mid + dy);
  };
  const show = () => { finger.shown = true; place(); drawKnob(); svg.classList.add("on"); };
  const hide = () => { svg.classList.remove("on"); };

  // a finger came down where nothing else took it (a runestone, a hand of the dial): it may become a stick
  const press = (e) => { finger = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, since: performance.now(), shown: false }; };
  // it moved: once it has gone further than a tap may, the stick shows where it came down
  const move = (e) => {
    if (!finger || e.pointerId !== finger.id) return;
    finger.x = e.clientX; finger.y = e.clientY;
    if (finger.shown) drawKnob();
    else if (Math.hypot(finger.x - finger.x0, finger.y - finger.y0) > STICK.slack) show();
  };
  // it is lifted (or the stick is taken away, e.pointerId undefined): true if it was a stick, and not a tap
  const lift = (e) => {
    if (!finger || (e && e.pointerId !== finger.id)) return false;
    const was = finger.shown;
    finger = null;
    hide();
    return was;
  };
  // each frame: a finger held still long enough shows the stick too
  const frame = (now) => { if (finger && !finger.shown && now - finger.since > STICK.hold) show(); };

  /* which way to go just now, on the screen (x: right, y: down), and how strongly (0..1); null when nothing steers */
  const way = () => {
    if (finger && finger.shown) {
      const dx = finger.x - finger.x0, dy = finger.y - finger.y0, d = Math.hypot(dx, dy) / STICK.ring;
      if (d <= STICK.dead) return { x: 0, y: 0, k: 0 };   // held, not pushed: the stick shows and the walker stands
      return { x: dx / (d * STICK.ring), y: dy / (d * STICK.ring), k: Math.min(1, (d - STICK.dead) / (1 - STICK.dead)) };
    }
    let x = 0, y = 0;
    for (const c of down) { x += KEYS[c][0]; y += KEYS[c][1]; }
    const d = Math.hypot(x, y);
    return d ? { x: x / d, y: y / d, k: 1 } : null;
  };
  return { press, move, lift, frame, way, held: () => !!(finger && finger.shown) };
};

export { STICK, makeSteer };
