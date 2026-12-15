/* Keep the words attached to the speaker. Only the player turns a page.
   The same view can linger on an inscription or a newly lit road. */
import * as THREE from "three";

const CUTS = { wake: 6.4, door: 3.3, star: 3.6, sky: 5.2 };  // seconds to hold each shot
const PEAL = ["lowBell", "midBell", "treble", "highBell", "homeChord"]; // one voice per traveller, and the fifth
const MARGIN = 14;       // safe space beside the words on a phone
const BAR = 0.065;       // paper borders across the ends of an illustrated panel
const GLIDE = 0.95;      // seconds coming out of the picture
const clamp = THREE.MathUtils.clamp;
const ease = (n, a, b) => THREE.MathUtils.smoothstep(n, a, b);

export const makeEncounter = ({ stage, camera, nearClip, wanderer, reduceMotion, release, note }) => {
  const box = document.createElement("section");
  box.id = "encounter";
  box.hidden = true;
  box.innerHTML = `<button id="skip-scene" type="button">Skip</button>
    <button type="button" id="speech" aria-live="polite" aria-atomic="true">
      <small></small><span></span><i></i>
    </button>`;
  stage.append(box);
  const skip = box.querySelector("#skip-scene"), speech = box.querySelector("#speech");
  const name = speech.querySelector("small"), text = speech.querySelector("span"), more = speech.querySelector("i");
  let words = null, cut = null;
  const point = new THREE.Vector3();

  const close = () => {
    const after = cut?.after || words?.after;
    if (cut?.id === "wake") wanderer.kneel(0);
    cut = words = null;
    box.hidden = true;
    box.classList.remove("picture");
    release();
    after?.();
  };
  const page = () => {
    const { lines, index } = words;
    text.textContent = lines[index];
    more.textContent = (index === lines.length - 1 ? "Close" : "Next") + (matchMedia("(pointer: coarse)").matches ? "  ›" : "  ·  E");
  };
  const next = () => {
    if (cut) close();
    else if (words && ++words.index < words.lines.length) page();
    else if (words) close();
  };
  skip.addEventListener("click", close);
  speech.addEventListener("click", next);
  box.addEventListener("click", e => { if (e.target === box && words) next(); });
  addEventListener("keydown", e => {
    if (!(words || cut) || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.target.closest?.("input,dialog")) return;
    if (!["e", "enter", " ", "escape"].includes(e.key.toLowerCase())) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (!e.repeat) { if (e.key === "Escape") close(); else next(); }
  }, true);
  const say = (id, label, site, lines, after) => {
    if (!lines.length) return;
    release();
    const { at, step, tall = 2 } = site;
    // Leave room either side of the larger travellers for the wanderer.
    const back = Math.max(5.8, tall * 2.45, Math.max((tall + 1.4) * 1.06, (step.x - at.x) * 1.95) / camera.aspect);
    const view = { x: at.x * 0.76 + step.x * 0.24, y: tall * 0.65 + 0.46, z: at.z, back, dip: -0.07 };
    words = { id, lines, after, index: 0, at, tall, view };
    name.textContent = label;
    box.hidden = speech.hidden = false;
    skip.hidden = true;
    page();
    speech.focus({ preventScroll: true });
  };
  const shot = (id, at, after) => {
    if (reduceMotion) { after?.(); return; }
    release();
    cut = { id, at: at.clone(), after, t: 0, notes: 0 };
    box.classList.add("picture");
    box.hidden = skip.hidden = false;
    speech.hidden = true;
    skip.focus({ preventScroll: true });
  };

  // After normal camera placement. No tilt, so the verticals of the
  // temple stay straight. Ease back to the exact play camera on exit.
  const frame = dt => {
    if (!cut) return;
    const { id, at } = cut, time = cut.t += dt, left = CUTS[id] - time;
    if (left <= 0) { close(); return; }
    const wide = ease(camera.aspect, 0.52, 1.3);
    const hold = ease(left, 0, GLIDE);
    let x = at.x, y, z;
    if (id === "wake") {
      const wake = ease(time, 1.2, 4.7);
      x += -1.96 + wake * 1.52;
      y = 1.22 + 1.2 * wake;
      z = at.z + 4.3 + 2.8 * (1 - wide) + 3.4 * wake;
      wanderer.kneel(1 - ease(time, 2.3, 4.45), 0, 0, 1);
    } else if (id === "door") {
      z = at.z + 13.5 + 6 * (1 - wide) + 2 * time;
      y = 3.15;
    } else if (id === "sky") {
      y = 4.9;
      z = at.z + 10 + 7 * (1 - wide) + time * 0.42;
    } else {
      y = 1.78;
      z = at.z + 5.4 + (1 - wide) * 3 + time * 0.38;
    }
    if (id === "sky") {
      if (cut.notes < PEAL.length && time > 0.65 + cut.notes * 0.76) note(PEAL[cut.notes++]);
    } else if (time >= 0.85 && !cut.notes) { note("stars"); cut.notes++; }
    const fade = id === "wake" || id === "door" ? hold : hold * ease(time, 0, GLIDE);
    camera.position.lerp(point.set(x, y, z), fade);
    nearClip.constant = THREE.MathUtils.lerp(nearClip.constant, z - 1.3, fade);
    box.style.setProperty("--border", (BAR * 100 * hold).toFixed(2) + "%");
  };
  const place = () => {
    if (!words) return;
    const { at, tall } = words;
    point.copy(at);
    point.y += tall;
    point.project(camera);
    const w = stage.clientWidth, h = stage.clientHeight, hw = speech.offsetWidth / 2 + MARGIN;
    const x = clamp((point.x + 1) * w / 2, hw, w - hw);
    const y = Math.max(speech.offsetHeight + (h > 510 ? 60 : MARGIN), (1 - point.y) * h / 2 - 20);
    speech.style.left = Math.round(x) + "px";
    speech.style.top = Math.round(y) + "px";
  };
  return { say, shot, frame, place, busy: () => !!(words || cut), speaking: () => words?.id, view: () => words?.view };
};
