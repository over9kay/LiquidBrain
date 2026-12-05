/* ------------------------------------------------------------------
   MUSIC — the quiet music under the game, and the small control for it
   beside the title: a button that turns it on and off, and a slider
   below it for how loud it is. The slider shows only while the pointer
   is over the control (styles.css); on a touch screen, where nothing
   hovers, it shows for a moment after the control was touched.

   Browsers let a page make sound only after the visitor has clicked or
   pressed a key, so the music starts with the first click, softly.
   The tracks are listed in ../music/tracks.js, which  npm run music
   writes; they play one after the other and then around again (a single
   track simply repeats). Whether the music is on and how loud it is
   are remembered in the browser, apart from the saved game, so a new
   game keeps them.

   The same button and slider rule the world's small noises (steps,
   the torch, stone on stone): those are made in sounds.js, which this
   file plugs in and turns up and down together with the music.

   This file is loaded by index.html, not by scene.js: the map editor
   runs the scene and has no music, and no other sound either.
------------------------------------------------------------------- */
import { TRACKS } from "../music/tracks.js";
import { plugSounds, soundLevel } from "./sounds.js";

// where the choice (on or off, how loud) is kept in the browser
const KEY = "liquidbrain.sound.v1";
// where the slider stands for a new visitor (0 silent, 1 as loud as it goes)
const VOLUME = 0.7;
// how loud the top of the slider is (1 would be the track as it was recorded)
const LOUDEST = 1;
// seconds the music takes to come in when its first track starts
const FADE_IN = 3;
// seconds a change of loudness takes, so that it never clicks
const TURN = 0.25;
// the slider counts in these steps
const STEPS = 100;
// seconds the slider stays in view on a touch screen after the control was last touched
const SHOW_FOR = 4;

const box = document.getElementById("sound");
const button = document.getElementById("sound-button");
const slider = document.getElementById("sound-volume");
const Context = window.AudioContext || window.webkitAudioContext;

const load = () => {
  const fresh = { on: true, volume: VOLUME };
  try {
    const s = { ...fresh, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
    if (typeof s.on !== "boolean") s.on = fresh.on;
    if (!Number.isFinite(s.volume) || s.volume < 0 || s.volume > 1) s.volume = fresh.volume;
    return s;
  } catch {
    return fresh;
  }
};
const choice = load();
const keep = () => {
  try { localStorage.setItem(KEY, JSON.stringify(choice)); } catch { /* private mode or storage off: it holds until the page is closed */ }
};

// the sound itself: made at the first click, because a browser will not make it sooner
let ctx = null, gain = null;
// true once the visitor has clicked or pressed a key somewhere
let allowed = false;
// the track that plays, and the one that comes next
let playing = null, next = 0;
// true while a track is being fetched, so that a second click does not fetch it twice
let fetching = false;
// true once the first track has begun: only that one comes in slowly
let begun = false;
let pause = 0;
let hide = 0;

// old iPhones and Macs cannot play Opus: they get the MP3
const opus = !!document.createElement("audio").canPlayType('audio/ogg; codecs="opus"');
const filesOf = (track) => opus ? [track.ogg, track.mp3] : [track.mp3];

// the slider's place as loudness: squared, because the ear hears steps of loudness, not of power
const level = () => LOUDEST * choice.volume * choice.volume;
const wanted = () => allowed && choice.on && !document.hidden;

const decode = (data) => new Promise((ok, no) => ctx.decodeAudioData(data, ok, no));
const fetchTrack = async (track) => {
  for (const file of filesOf(track)) {
    try {
      const answer = await fetch(file);
      if (answer.ok) return await decode(await answer.arrayBuffer());
    } catch { /* this file would not load or play: try the next one */ }
  }
  return null;
};

const fadeTo = (value, seconds) => {
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(value, now + seconds);
};

const playNext = async () => {
  if (fetching || playing || !TRACKS.length) return;
  fetching = true;
  const buffer = await fetchTrack(TRACKS[next % TRACKS.length]);
  fetching = false;
  // no file of this track could be played: stay silent, the game goes on without music
  if (!buffer) return;
  next += 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = TRACKS.length === 1;
  source.connect(gain);
  source.onended = () => { playing = null; playNext(); };
  source.start();
  playing = source;
  // the fetching took a moment, and the visitor may have turned the music off meanwhile
  fadeTo(wanted() ? level() : 0, begun ? TURN : FADE_IN);
  begun = true;
};

// bring the sound in line with what is wanted: on or off, how loud, and silent while the page is hidden
const tune = () => {
  clearTimeout(pause);
  if (wanted()) {
    if (!ctx) {
      ctx = new Context();
      gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);
      plugSounds(ctx);   // the world's small noises (sounds.js) go out through the same sound
    }
    ctx.resume().catch(() => {});
    playNext();
    // until the first track has begun there is nothing to turn up: it comes in by itself when it starts
    if (begun) fadeTo(level(), TURN);
    soundLevel(level(), TURN);
  } else if (ctx) {
    fadeTo(0, TURN);
    soundLevel(0, TURN);
    // stopped clocks use no power: the track waits where it is
    pause = setTimeout(() => ctx.suspend().catch(() => {}), TURN * 1000 + 50);
  }
};

const show = () => {
  box.classList.toggle("off", !choice.on);
  button.setAttribute("aria-pressed", String(choice.on));
  slider.value = String(Math.round(choice.volume * STEPS));
};

/* The first click or key anywhere lets the music start; one on the control itself is the control's business.
   A browser may also stop the sound later (a phone call, a long time in the background): then the next click starts it again. */
const touch = (e) => {
  if (box.contains(e.target)) return;
  allowed = true;
  if (wanted() && (!ctx || ctx.state !== "running")) tune();
};

// (with no track in the list the control still shows: it rules the world's small noises too)
if (box && Context) {
  slider.max = String(STEPS);
  show();
  box.hidden = false;
  addEventListener("click", touch, true);
  addEventListener("keydown", touch, true);
  button.addEventListener("click", () => {
    allowed = true;
    choice.on = !choice.on;
    // turned on with the slider at the bottom would stay silent: lift it to where it starts
    if (choice.on && choice.volume === 0) choice.volume = VOLUME;
    keep(); show(); tune();
  });
  const slide = () => {
    allowed = true;
    choice.volume = slider.value / STEPS;
    choice.on = choice.volume > 0;
    keep(); show(); tune();
  };
  slider.addEventListener("input", slide);
  slider.addEventListener("change", slide);
  // a finger cannot hover: touching the control brings the slider out, and it goes again a moment after the last touch, or at a touch elsewhere
  const open = () => {
    box.classList.add("open");
    clearTimeout(hide);
    hide = setTimeout(() => box.classList.remove("open"), SHOW_FOR * 1000);
  };
  // reached with the Tab key, the slider shows as long as the control has the focus (so that Tab can go on from the button to it)
  box.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) box.classList.add("keys"); });
  box.addEventListener("focusout", (e) => { if (!box.contains(e.relatedTarget)) box.classList.remove("keys"); });
  let finger = false;
  addEventListener("pointerdown", (e) => {
    finger = e.pointerType !== "mouse";
    if (finger && !box.contains(e.target)) { clearTimeout(hide); box.classList.remove("open"); }
  }, true);
  // only once the tap is over: a tap on the place where the hidden slider lies must not move it
  box.addEventListener("click", () => { if (finger) open(); });
  slider.addEventListener("input", () => { if (box.classList.contains("open")) open(); });
  document.addEventListener("visibilitychange", tune);
}
