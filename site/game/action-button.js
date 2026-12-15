/* A word and a little drawing on a slip of paper. The open ring follows
   the thing in the picture. The slip stays within reach of a free thumb. */

const SPACE = 8;    // room in pixels between a steering thumb and the slip

// Each sign has a peach wash followed by a few strokes of ink.
const SIGNS = [
  [/^(Examine|Look|Read)\b/i,
    "M18 14a4.2 4.2 0 1 1-8.4 0a4.2 4.2 0 1 1 8.4 0Z",
    "M2 14Q13.4.4 26 13.7Q14.3 27.1 2 14ZM14 13v2M14 5V2.8M6.4 7.3 4.9 5.6M21.5 7.1 23 5.1"],
  [/^(Enter|Open)\b/i,
    "M9 23V10a7 7 0 0 1 14 0v13Z",
    "M4 23.8h21M3 15.1l13.6-.3M13 11.6l3.6 3.2-3.5 3.6M19.5 8v3"],
  [/^(Leave|Exit)\b/i,
    "M9 23V10a7 7 0 0 1 14 0v13Z",
    "M5 23.6h20M16.5 14.5 2.8 15M6.1 11.4 2.8 15l3.8 3.2M19.5 8v3"],
  [/^(Climb|Ascend|Rise)\b/i,
    "M3 24v-4h7v-5h7v-5h7v14Z",
    "M4 14 14.6 3.3M9 3.5l5.6-.2.2 5.5"],
  [/^(Descend|Dive)\b/i,
    "M3 24v-4h7v-5h7v-5h7v14Z",
    "M14.4 3.1 4 14M3.9 8.5 4 14l5.5-.3"],
  [/^(Take|Pick|Collect)\b/i,
    "M18.5 8.2a4.4 4.4 0 1 1-8.8 0a4.4 4.4 0 1 1 8.8 0Z",
    "M3.2 16.5 8 15l7.2.6q2.5 1 .5 3.1l-5 .3M16.3 18.3l6.6-4q3-.8 1.5 2.1l-8.2 6.4-8 .1L4 24M5.2 6.1l1.5 1M22.4 5.4 21 6.6"],
  [/^(Light|Kindle)\b/i,
    "M13 2C23 10 21 17 14 18Q6 17 8 9Q11 12 13 2Z",
    "M13 17q-1-3 1.7-5.3M4 19.5q10.5 10 20-.3ZM14 23v2M10.8 25h6.4M4 11l-2-1M23 10l2-1.6"],
  [/^(Turn|Spin|Steer)\b/i,
    "M22 14a8 8 0 1 1-16 0a8 8 0 1 1 16 0Z",
    "M14 2.5v23M2.5 14h23M6 6l16 16M6 22 22 6M16.1 14a2.1 2.1 0 1 1-4.2 0a2.1 2.1 0 1 1 4.2 0"],
  [/^Ring\b/i,
    "M5 20C10 16 5.5 6 14 6S18 16 23 20Z",
    "M12 6q0-5.7 4 0M9 17h10M12 21q2 6 4 0M5.5 7.5 3 10.8M22 7.2l2.8 3.3"],
  [/^(Board|Sail)\b/i,
    "M13.5 2.5Q19 11 22 15.3L13.5 16Z",
    "M13.5 16v3M10.8 8 5 16h5.8ZM2 19h24l-4.8 5H7.4ZM6 26h8M17 26h3"],
  [/^(Listen|Hear)\b/i,
    "M17 19Q15 25 6 22C-1 13 6 3 13 6Q20 9 17 19Z",
    "M7 17c-2-7 9-9 7-2q-.8 3-3.7 1.4M6.5 20l5 2.9M21 10q3 4 0 8M23.7 7.4q5 6.9.4 13"],
  [/^Plant\b/i,
    "M13 13C6 13 5 9 4.5 6Q13 4.5 13 13ZM14 15C13.5 8 18 5 24 4Q24 14 14 15Z",
    "M14 22q1-8-5.3-12.5M14 16l5.6-7.5M3 24q9-4.2 22-.1"],
  [/^(Place|Set|Put|Drop)\b/i,
    "M3 21a11 3.5 0 1 1 22 0a11 3.5 0 1 1-22 0Z",
    "M13.8 3 14 15.4M8.8 10.2l5.2 5.2 5.3-5.5M9 21h10"],
  [/^(Lift|Pull|Raise)\b/i,
    "M5.5 18 14 15l8.4 3-.1 4-8.3 3-8.5-3Z",
    "M14 11V2.7M9.3 7.6 14 2.7l5 4.8M6 18l8 3 8-3M14 21v4"],
  [/^(Return|Back)\b/i,
    "M3 10 11 4v4C27 7 30 23 13 24C24 20 21 12 11 12v4Z",
    "M6 20l2.6.1M7 23h3"],
  [/^(Travel|Cross|Ride)\b/i,
    "M22 14a8 8 0 1 1-16 0a8 8 0 1 1 16 0Z",
    "M18.8 7.6C34 1 23.6 14 12 18S-2 21 6.4 14M6 3v4M4 5h4M22 21v3M20.5 22.5h3"],
  [/^Swap\b/i,
    "M4 10Q12 4 20 8l1-3 4 7-8 .6 2-2ZM24 18Q16 24 8 20l-1 3-4-7 8-.6-2 2Z",
    "M12 3h4M12 25h4"],
  // Touch, reach and use.
  [/.*/,
    "M9 23 4 16q-.3-3 2-2l4 4V8q1.7-3 3 0l.1 6 3-1 2.8.8 3.2 1.6Q24 19 20 25H10Z",
    "M11.5 2v1.6M4 5l2 1.1M18.7 4.6l-2 1.4M16 13v3M19 14v2.8"],
];

export const makeActionButton = use => {
  const button = document.getElementById("action-button"), mark = document.getElementById("action-mark");
  if (!button) return { show: () => {}, hide: () => {} };    // the map editor has no slip
  const word = button.querySelector("span");
  const [wash, ink] = button.querySelectorAll(".sign path");
  let action = null, press = null, space = null;

  // A moving traveller may have walked on to the next thing before the
  // finger lifts. Even two bells with the very same word are different.
  button.addEventListener("pointerdown", e => {
    if (e.button === 0) press = { id: e.pointerId, action };
  });
  button.addEventListener("pointercancel", () => { press = null; });
  button.addEventListener("pointerup", e => {
    // A second thumb, while the first steers, gets no ordinary click.
    if (e.pointerType !== "touch" || e.isPrimary || press?.id !== e.pointerId) return;
    const same = press.action === action;
    press = null;
    if (same && action && document.elementFromPoint(e.clientX, e.clientY) === button) use();
  });
  button.addEventListener("keydown", e => {
    if (e.repeat && (e.key === " " || e.key === "Enter")) e.preventDefault();
    else if (e.key === " ") space = action;
  });
  button.addEventListener("keyup", e => {
    if (e.key === " " && space !== action) e.preventDefault();
  });
  button.addEventListener("click", e => {
    const same = !e.detail || press?.action === action;    // keyboard clicks have no pointer
    press = null;
    if (same && action) use();
  });

  // Measure only when the stick first appears or the word changes. On a
  // narrow phone a stick in the middle can reach both corners.
  let stick, steering = false;
  const beside = () => {
    const r = stick.getBoundingClientRect();
    button.classList.toggle("left", r.left + r.width / 2 > innerWidth / 2);
    button.style.bottom = "";
    const b = button.getBoundingClientRect();
    if (r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) {
      button.style.bottom = `${innerHeight - r.top + SPACE}px`;
    }
  };
  const show = (label, x, y, key = label) => {
    const changed = action?.label !== label;
    if (changed) {
      word.textContent = label;
      const [, fill, lines] = SIGNS.find(([verb]) => verb.test(label));
      wash.setAttribute("d", fill);
      ink.setAttribute("d", lines);
    }
    if (changed || action?.key !== key) action = { key, label };
    if (button.hidden) button.hidden = false;
    stick ??= document.querySelector(".stick");
    const held = stick?.classList.contains("on");
    if (held && (!steering || changed)) beside();
    if (!held && !press && steering) {
      button.classList.remove("left");
      button.style.bottom = "";
    }
    steering = held;
    mark.hidden = !Number.isFinite(x) || !Number.isFinite(y);
    if (!mark.hidden) mark.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  };
  const hide = () => {
    if (!action) return;
    action = press = space = null;
    steering = false;
    button.classList.remove("left");
    button.hidden = mark.hidden = true;
    button.style.bottom = "";
  };
  return { show, hide };
};
