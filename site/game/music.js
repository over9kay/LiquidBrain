/* ------------------------------------------------------------------
   MUSIC — the quiet music under the game, and the small control for it
   beside the title: a button that turns the sound on and off, and two
   sliders below it, one for how loud the music is and one for the
   world's small noises. The sliders show only while the pointer is
   over the control (styles.css); on a touch screen, where nothing
   hovers, they show for a moment after the control was touched.

   Browsers let a page make sound only after the visitor has clicked or
   pressed a key, so the music starts with the first click, softly.
   The tracks are listed in ../music/tracks.js, which  npm run music
   writes; they play one after the other and then around again (a single
   track simply repeats). Whether the sound is on and how loud each
   of the two is are remembered in the browser, apart from the saved
   game, so a new game keeps them.

   The world's small noises (steps, the torch, stone on stone) are made
   in sounds.js, which this file plugs in. All of them go out through
   one volume there, and the second slider sets it.

   This file is loaded by index.html, not by scene.js: the map editor
   runs the scene and has no music, and no other sound either.
------------------------------------------------------------------- */
import { TRACKS, KEPT } from "../music/tracks.js";
import { plugSounds, soundLevel } from "./sounds.js";

// where the choice (on or off, how loud) is kept in the browser
const KEY = "liquidbrain.sound.v1";
// where the music's slider stands for a new visitor (0 silent, 1 as loud as it goes)
const VOLUME = 0.7;
// where the slider of the small noises stands for a new visitor
const EFFECTS = 0.7;
// how loud the top of a slider is (1 would be the track as it was recorded)
const LOUDEST = 1;
// seconds the music takes to come in when its first track starts
const FADE_IN = 3;
// seconds a change of loudness takes, so that it never clicks
const TURN = 0.25;
// the slider counts in these steps
const STEPS = 100;
// the track of the plain underneath (scene.js, "the plain underneath"): it plays alone down there, around and around
const BELOW = KEPT.filter(track => track.ogg.includes("satanicus"));
// the track of the fourth time, when the sea stands over the plain (scene.js, "the times"): it plays alone there, around and around,
// from the moment the dial in the rock answers that time until it answers another (the owner's choice, December 2026)
const SEA = KEPT.filter(track => track.ogg.includes("moodon"));
// where the wanderer is, as far as the music goes: scene.js marks the page while it is on the plain underneath ("below") and while
// the plain is in the fourth time ("fourth"). Underneath there are no times, so that plain's music wins
const place = () => { const marks = document.documentElement.classList; return marks.contains("below") && BELOW.length ? "below" : marks.contains("fourth") && SEA.length ? "sea" : "plain"; };
// seconds the music takes to go quiet when the wanderer changes plains, before the other music comes
const CROSS = 1.5;
// the track of the ending (scene.js, "the empty cloak"): it comes in when the cloak is put on and plays on into the first night of
// the new game, once; after it the plain's own music comes again
const ENDING = KEPT.filter(track => track.ogg.includes("moodon"));
// where the page remembers, across the new game's loading, that the ending's music is to go on (only for this visit to the site)
const ENDING_KEY = "liquidbrain.ending";
// seconds the sliders stay in view on a touch screen after the control was last touched
const SHOW_FOR = 4;

const box = document.getElementById("sound");
const button = document.getElementById("sound-button");
// the two sliders, each named after the part of the choice it sets
const sliders = { volume: document.getElementById("sound-music"), effects: document.getElementById("sound-effects") };
const Context = window.AudioContext || window.webkitAudioContext;

const load = () => {
  // volume is the music's (it keeps the name it had when there was one slider), effects the small noises'
  const fresh = { on: true, volume: VOLUME, effects: EFFECTS };
  const sound = (v) => Number.isFinite(v) && v >= 0 && v <= 1;
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) || "{}");
    const s = { ...fresh, ...kept };
    if (typeof s.on !== "boolean") s.on = fresh.on;
    if (!sound(s.volume)) s.volume = fresh.volume;
    // a choice kept from the time of one slider has no second value: the small noises stay as loud as that one made them
    if (!sound(s.effects)) s.effects = sound(kept.volume) ? kept.volume : fresh.effects;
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

// a slider's place as loudness: squared, because the ear hears steps of loudness, not of power
const level = (place) => LOUDEST * place * place;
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

// the ending's music is wanted: from the moment the cloak is put on until it has played once in the new game
let ending = (() => { try { return sessionStorage.getItem(ENDING_KEY) === "1"; } catch { return false; } })();
const endingDone = () => { ending = false; try { sessionStorage.removeItem(ENDING_KEY); } catch { /* nothing kept */ } };
const playNext = async () => {
  // which music: the ending's, the plain's own list, or the one track of the plain underneath or of the fourth time
  const end = ending && ENDING.length > 0, where = end ? "plain" : place(), own = where !== "plain";
  const list = end ? ENDING : where === "below" ? BELOW : where === "sea" ? SEA : TRACKS;
  if (fetching || playing || !list.length) return;
  fetching = true;
  const buffer = await fetchTrack(list[end || own ? 0 : next % list.length]);
  fetching = false;
  // no file of this track could be played: stay silent, the game goes on without music
  if (!buffer) { if (end) endingDone(); return; }
  // the wanderer changed plains while the track was on its way: it is the other music that is wanted now
  if (!end && where !== place()) { playNext(); return; }
  if (!end && !own) next += 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = !end && list.length === 1;
  source.place = where;
  source.ending = end;
  source.connect(gain);
  // the ending's music plays once, in the new game (the page that ends a game is gone long before it ends there)
  source.onended = () => { playing = null; if (source.ending) endingDone(); playNext(); };
  source.start();
  playing = source;
  // the fetching took a moment, and the visitor may have turned the music off meanwhile
  fadeTo(wanted() ? level(choice.volume) : 0, begun ? TURN : FADE_IN);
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
      plugSounds(ctx);   // the world's small noises (sounds.js) use the same sound, with a volume of their own
    }
    ctx.resume().catch(() => {});
    playNext();
    // until the first track has begun there is nothing to turn up: it comes in by itself when it starts
    if (begun) fadeTo(level(choice.volume), TURN);
    soundLevel(level(choice.effects), TURN);
  } else if (ctx) {
    fadeTo(0, TURN);
    soundLevel(0, TURN);
    // stopped clocks use no power: the track waits where it is
    pause = setTimeout(() => ctx.suspend().catch(() => {}), TURN * 1000 + 50);
  }
};

// the wanderer has changed plains, or the dial has turned the plain to or from the fourth time: the music that plays goes quiet
// and stops, and the other music comes
addEventListener("liquidbrain:place", () => {
  const old = playing;
  // (the ending's music plays on wherever the wanderer goes)
  if (!ctx || !old || old.ending || old.place === place()) return;
  fadeTo(0, CROSS);
  setTimeout(() => { try { old.stop(); } catch { /* it had ended by itself */ } }, CROSS * 1000);
});
// the cloak has been put on: whatever plays goes quiet, and Moodon comes. The page that comes next (the new game) plays it again
// from its first click, and only after that does the plain's own music come back
addEventListener("liquidbrain:ending", () => {
  ending = true;
  try { sessionStorage.setItem(ENDING_KEY, "1"); } catch { /* the new game will simply start with its own music */ }
  const old = playing;
  if (!ctx || !old || old.ending) return;
  old.onended = () => { playing = null; playNext(); };
  fadeTo(0, CROSS);
  setTimeout(() => { try { old.stop(); } catch { /* it had ended by itself */ } }, CROSS * 1000);
});

const show = () => {
  box.classList.toggle("off", !choice.on);
  button.setAttribute("aria-pressed", String(choice.on));
  for (const [what, slider] of Object.entries(sliders)) slider.value = String(Math.round(choice[what] * STEPS));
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
  for (const slider of Object.values(sliders)) slider.max = String(STEPS);
  show();
  box.hidden = false;
  addEventListener("click", touch, true);
  addEventListener("keydown", touch, true);
  button.addEventListener("click", () => {
    allowed = true;
    choice.on = !choice.on;
    // turned on with both sliders at the bottom would stay silent: lift them to where they start
    if (choice.on && choice.volume === 0 && choice.effects === 0) { choice.volume = VOLUME; choice.effects = EFFECTS; }
    keep(); show(); tune();
  });
  // moving a slider turns the sound on; with both at the bottom there is nothing left to hear, and the button shows it as off
  const slide = (what) => () => {
    allowed = true;
    choice[what] = sliders[what].value / STEPS;
    choice.on = choice.volume > 0 || choice.effects > 0;
    keep(); show(); tune();
  };
  for (const [what, slider] of Object.entries(sliders)) {
    slider.addEventListener("input", slide(what));
    slider.addEventListener("change", slide(what));
    slider.addEventListener("input", () => { if (box.classList.contains("open")) open(); });
  }
  // a finger cannot hover: touching the control brings the sliders out, and they go again a moment after the last touch, or at a touch elsewhere
  const open = () => {
    box.classList.add("open");
    clearTimeout(hide);
    hide = setTimeout(() => box.classList.remove("open"), SHOW_FOR * 1000);
  };
  // reached with the Tab key, the sliders show as long as the control has the focus (so that Tab can go on from the button to them)
  box.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) box.classList.add("keys"); });
  box.addEventListener("focusout", (e) => { if (!box.contains(e.relatedTarget)) box.classList.remove("keys"); });
  let finger = false;
  addEventListener("pointerdown", (e) => {
    finger = e.pointerType !== "mouse";
    if (finger && !box.contains(e.target)) { clearTimeout(hide); box.classList.remove("open"); }
  }, true);
  // only once the tap is over: a tap on the place where a hidden slider lies must not move it
  box.addEventListener("click", () => { if (finger) open(); });
  document.addEventListener("visibilitychange", tune);
}
