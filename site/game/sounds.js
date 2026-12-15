/* ------------------------------------------------------------------
   SOUNDS — the small noises of the world: the wanderer's steps in the
   sand (and on the stone floor inside the rock), a stone grinding into
   a stone socket, the wind over the plain, the air that rushes past
   the wanderer when it flies, and the blue torch: the hush of its
   flame and the whispers that come out of it.

   Like everything else here they are made in code. The wind, the
   steps and the whispers are stretches of hiss, cut to shape and
   coloured. A knock, or a plate ringing in the Ring of Hours, adds
   a quiet tone.

   The game asks for a sound by name, through the kit:
     sounds.step("sand")        one footfall ("stone" inside the rock, "wood" in the cottage)
     sounds.grind()             a stone is pushed into a socket and settles
     sounds.grind(false)        a stone is pulled out again (no settling knock)
     sounds.hour(name)          a small sound in the Ring of Hours, named below
     sounds.whisper(near, side) one whisper; near 0..1, side -1 left .. 1 right
     sounds.torch(near)         how near the torch is just now, 0..1 (called every frame)
     sounds.wind(force, inside) how hard the wind blows just now, 0..1, and whether one is inside the rock (called every frame)
     sounds.rush(speed)         how fast the wanderer flies just now: 0 = it walks or stays in one place, 1 = the flight's hard cap (called every frame)
     sounds.under(yes)          the wanderer is under water (the fourth time): every noise is heard dull, as through water

   Nothing sounds until music.js plugs this in: that file owns the sound
   button and the two volume lines; the button and the second line rule
   these sounds. The map
   editor does not load music.js, so there every call here does nothing.
------------------------------------------------------------------- */

// seconds of hiss that are made once and then cut from, again and again
const HISS_SECONDS = 2;

/* a footfall, for each kind of ground:
   loud: how loud (1 would be as loud as it goes); rise, fade: seconds it takes to come and to go;
   low, high: the part of the hiss that is let through, in hertz (sand is a soft "shff", stone a short dull tap, the planks a lower, hollower knock);
   apart: how far left and right the two feet are set from each other (0 = both in the middle, 1 = one in each ear) */
const STEP = {
  sand: { loud: 0.09, rise: 0.03, fade: 0.17, low: 700, high: 3200, apart: 0.12 },
  stone: { loud: 0.18, rise: 0.004, fade: 0.07, low: 250, high: 1300, apart: 0.12 },
  wood: { loud: 0.15, rise: 0.005, fade: 0.1, low: 140, high: 900, apart: 0.12 },
};
// how much one step differs from the next in loudness and colour (0 = all the same)
const STEP_VARIES = 0.25;

/* stone grinding on stone:
   loud: how loud; lasts: seconds; catches: how many times a second the stone catches and slips;
   high: nothing above this (hertz) is left of the rumble; grit, gritAt: how much of a higher, sandy scrape lies over it, and where (hertz);
   knock, knockAt: how loud the stone settles at the end, and how deep that knock is (hertz) */
const GRIND = { loud: 0.4, lasts: 0.7, catches: 45, high: 800, grit: 0.25, gritAt: 2300, knock: 0.22, knockAt: 85 };

/* The Ring of Hours. Each sound is a few strokes, laid one over another:
   [seconds from the start, pitch in hertz, loudness, seconds to rise, seconds to fade, narrowness].
   With a narrowness the stroke is hiss let through at that pitch. Without one it is a clear tone. */
const HOURS = {
  // Inside the dome. The glass sings as it leaves a cradle and as it settles.
  glassUp: [[0, 523, 0.046, 0.05, 0.41], [0.09, 784, 0.037, 0.04, 0.76]],
  glassDown: [[0, 587, 0.056, 0.03, 0.53], [0.12, 392, 0.045, 0.04, 0.8]],
  orbit: [[0, 110, 0.082, 0.38, 2.56], [0.32, 220, 0.05, 0.3, 2.2], [0.58, 330, 0.041, 0.35, 2.24], [0.88, 523, 0.06, 0.32, 2.91], [1.32, 784, 0.042, 0.27, 3]],
  // Three bells, and the rabbit's falling phrase answered an octave above.
  homeChord: [[0, 196, 0.06, 0.21, 3], [0.24, 294, 0.06, 0.3, 3], [0.48, 392, 0.05, 0.22, 3],
    [0.85, 659, 0.036, 0.02, 1.1], [1.01, 784, 0.038, 0.02, 1.2], [1.32, 659, 0.032, 0.02, 1.5], [1.96, 1318, 0.02, 0.11, 2.5]],
  hare: [[0, 659, 0.033, 0.014, 0.38], [0.13, 784, 0.052, 0.02, 0.62], [0.45, 659, 0.028, 0.12, 0.62]],
  // A pair of gulls, hollow wood, distant rain, then two glass tones.
  evening: [[0, 730, 0.036, 0.14, 0.45], [0.26, 540, 0.033, 0.12, 0.41], [0.6, 732, 0.02, 0.08, 0.41]],
  forest: [[0, 240, 0.068, 0.022, 0.6], [0.09, 361, 0.048, 0.016, 0.45], [0.32, 481, 0.062, 0.018, 0.77]],
  storm: [[0, 106, 0.17, 0.22, 1.72, 0.93], [0.16, 2150, 0.046, 0.29, 1.83, 0.42]],
  stars: [[0, 881, 0.048, 0.18, 2.62], [0.29, 1320, 0.034, 0.13, 2.8]],
  // A stamped bead, an answering pair, the two peals of the tower duet.
  bead: [[0, 586, 0.046, 0.01, 0.48], [0.11, 881, 0.029, 0.04, 0.52]],
  bass: [[0, 220, 0.076, 0.027, 1.4], [0.04, 660, 0.032, 0.12, 0.95]],
  treble: [[0, 554, 0.07, 0.027, 1.3], [0.07, 1107, 0.026, 0.09, 0.67]],
  lockNote: [[0, 147, 0.074, 0.06, 1.02], [0.24, 294, 0.064, 0.037, 1.2], [0.28, 441, 0.035, 0.08, 1.29]],
  twoVoices: [[0, 294, 0.064, 0.03, 1.9], [0.04, 494, 0.053, 0.05, 2.2], [0.42, 392, 0.05, 0.02, 2], [0.52, 588, 0.046, 0.04, 2.4]],
  // The roof. Three bells and a much lower answer from the town above them.
  lowBell: [[0, 294, 0.068, 0.007, 1.7], [0, 605, 0.032, 0.012, 0.9], [0, 1470, 0.016, 0.004, 0.52]],
  midBell: [[0, 392, 0.067, 0.007, 1.7], [0, 806, 0.028, 0.012, 0.9], [0, 1960, 0.015, 0.004, 0.52]],
  highBell: [[0, 494, 0.059, 0.007, 1.7], [0, 1018, 0.026, 0.012, 0.9], [0, 2470, 0.012, 0.004, 0.52]],
  whale: [[0.38, 98, 0.088, 0.64, 3.28], [0.57, 196, 0.05, 0.6, 2.94], [0.92, 293, 0.032, 0.83, 2.45]],
  current: [[0, 460, 0.13, 0.22, 0.77, 0.86], [0.2, 880, 0.049, 0.28, 0.68, 0.61]],

  // An empty shell rings first. A second answers a fifth above it from the other shore.
  shell: [[0, 330, 0.052, 0.022, 1.25], [0.11, 660, 0.027, 0.045, 1.3]],
  answer: [[0, 495, 0.045, 0.04, 1.5], [0.18, 990, 0.017, 0.08, 1.67]],
  // the stem snaps, the dry seeds rattle in the pod
  pod: [[0, 3400, 0.09, 0.003, 0.06, 1.4], [0.05, 1650, 0.09, 0.009, 0.12, 3], [0.105, 2200, 0.065, 0.01, 0.13, 3]],
  // the pod settles into the bed and earth brushes over it
  seed: [[0, 175, 0.055, 0.006, 0.16], [0.035, 950, 0.11, 0.08, 0.39, 0.7]],
  // the orchard's metal latch lifts and clicks back against the grille
  latch: [[0, 1850, 0.1, 0.01, 0.16, 2], [0.13, 720, 0.12, 0.004, 0.1, 1], [0.13, 1310, 0.032, 0.002, 0.3]],
  // the hall's wooden bar slides out of its posts and lands on the floor
  bar: [[0, 580, 0.13, 0.07, 0.37, 1.1], [0.25, 330, 0.18, 0.005, 0.2, 0.7], [0.25, 123, 0.065, 0.004, 0.22]],
  // the long bronze hand rings as it comes off the stone
  hand: [[0, 2300, 0.075, 0.01, 0.19, 2], [0.04, 440, 0.042, 0.008, 1.6], [0.04, 1128, 0.018, 0.004, 0.91]],
  // teeth catching behind the wheel, then water running out through the sluice
  sluice: [[0, 420, 0.16, 0.004, 0.12, 0.7], [0.19, 490, 0.15, 0.004, 0.11, 0.7], [0.38, 390, 0.15, 0.004, 0.15, 0.7],
    [0.42, 460, 0.11, 0.5, 2.8, 0.6], [0.55, 1900, 0.038, 0.54, 2.1, 1.4]],
};
// Each sign has its own pitch, even on a wrong touch. The notes give away no order.
const PLATES = { flame: 392, curl: 587, fin: 330, wave: 494 };
const plate = (hz) => [[0, 1200, 0.08, 0.004, 0.09, 2], [0, hz, 0.04, 0.006, 0.66], [0, hz * 2.03, 0.012, 0.004, 0.26]];

/* a whisper from the torch: a voice with no tone in it, only breath, saying words one cannot quite make out.
   A whisper is breath shaped by the mouth: the vowels are the hiss let through at three narrow places at once (as a mouth
   saying "a" or "o" lets it through), and the hissing sounds between them ("s", "sh", "f", a soft "t" or "k") are short,
   brighter puffs. So each whisper is strung together from made-up syllables.
   loud: how loud right at the gate; lasts: seconds, shortest and longest; syllable: seconds one vowel is held, shortest and longest;
   gap: seconds of quiet between two words; sounds: how many syllables start with a hissing sound (0..1);
   speaker: how high the voice sits, lowest and highest (1 = a grown man; each whisper picks one, so they seem to come from many mouths);
   narrow: how sharp the mouth's three places are (higher = clearer vowels, lower = more plain breath);
   breath, breathAt: how much plain breath lies over the vowels, and from where up (hertz); aside: how far to its side it is heard (0..1) */
const WHISPER = { loud: 0.14, lasts: [0.9, 1.7], syllable: [0.08, 0.2], gap: [0.05, 0.16], sounds: 0.7, speaker: [0.95, 1.3], narrow: 8, breath: 0.05, breathAt: 3500, aside: 0.5 };
/* the vowels a whisper is made of: where the mouth lets the breath through for each (hertz, for a grown man), "a", "e", "i", "o", "u" and the dull "uh" */
const VOWELS = [[750, 1250, 2600], [500, 1850, 2600], [320, 2250, 3000], [500, 900, 2500], [370, 850, 2400], [550, 1450, 2500]];
// how strongly each of the three places is heard (in a whisper the lowest is weak, the middle one carries the word)
const FORMANT_LOUD = [2.2, 3, 1.8];
/* the hissing sounds between the vowels: at, sharp: where the puff sits (hertz) and how narrow it is; lasts: seconds; loud: next to a vowel;
   often: how often it comes up (the "s" most, as in every whisper one overhears) */
const HISSES = [
  { at: 6200, sharp: 2.5, lasts: 0.13, loud: 0.5, often: 4 },   // s
  { at: 3000, sharp: 1.8, lasts: 0.13, loud: 0.55, often: 2 },  // sh
  { at: 5500, sharp: 0.5, lasts: 0.08, loud: 0.3, often: 1 },   // f
  { at: 1800, sharp: 0.6, lasts: 0.07, loud: 0.35, often: 2 },  // h
  { at: 4200, sharp: 1.2, lasts: 0.025, loud: 0.8, often: 1 },  // t
  { at: 2000, sharp: 1.2, lasts: 0.03, loud: 0.8, often: 1 },   // k
];

/* the hush of the torch's flame, heard under the whispers:
   loud: how loud right at the gate; pitch: where it sits (hertz); flutter: how many times a second it wavers (two waves, as the drawn flame has);
   depth: how much it wavers (0 = steady); turn: seconds it takes to follow as you come nearer or go */
const TORCH = { loud: 0.08, pitch: 420, flutter: [5.1, 8.3], depth: 0.3, turn: 0.4 };

/* the wind over the plain, which swells and sinks with the same gusts that bend the tufts and the cloak (kit.js):
   loud: how loud between gusts and in the hardest gust; pitch: how dull it is between gusts and how bright in the hardest one (hertz);
   ring: how much of a tone it has (higher = more of a whistle); turn: seconds it takes to follow the gusts;
   inside: how much of it is left inside the rock (0 = none) */
const WIND = { loud: [0.02, 0.07], pitch: [240, 700], ring: 1.1, turn: 0.7, inside: 0.2 };

/* the air that rushes past the flying wanderer: a soft hiss of its own over the wind, which comes up with its speed.
   loud: how loud at the flight's hard cap (the wind's hardest gust is 0.07); swell: how the loudness comes up with the speed:
   1 = evenly, more = little at first and most of it near the cap; pitch: how dull it is just under way and how bright at the cap (hertz);
   ring: how much of a tone it has; turn: seconds it takes to follow the speed */
const RUSH = { loud: 0.075, swell: 1.4, pitch: [320, 1250], ring: 0.9, turn: 0.3 };

/* under water every noise is dull: only what lies below `cut` (hertz) is let through, where in the air everything up to `open` is;
   turn: seconds the change takes when the wanderer steps into the water or out of it */
const DULL = { cut: 520, open: 20000, turn: 0.4 };

// what music.js hands over: the browser's sound, the one line everything here goes out through, and the hiss
let ctx = null, out = null, hiss = null;
// what dulls that line under water, and whether the wanderer is under water just now (asked before there is any sound, it is kept for when there is)
let muffle = null, wet = false;
// the torch's hush, once it has been heard for the first time; the wind, once it has blown; and the air past a flier, once it has flown
let bed = null, air = null, draught = null;
// which foot comes next (-1 left, 1 right)
let foot = 1;

// a browser stops the sound while the page is hidden or switched off: a sound asked for then is dropped, not kept for later
const live = () => ctx && ctx.state === "running";
const vary = (v, by) => v * (1 + (Math.random() * 2 - 1) * by);
const between = ([a, b]) => a + Math.random() * (b - a);
// up from nothing and down to nothing again, once (k: 0..1)
const swell = (k) => Math.sin(Math.PI * k);

const chain = (...nodes) => { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); };
const filter = (type, frequency, Q = 0.7) => {
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = frequency; f.Q.value = Q;
  return f;
};
const volume = (value) => { const g = ctx.createGain(); g.gain.value = value; return g; };
// to one side (-1 left .. 1 right); a browser too old for that plays it in the middle
const pan = (side) => {
  if (!ctx.createStereoPanner) return volume(1);
  const p = ctx.createStereoPanner();
  p.pan.value = side;
  return p;
};
// a stretch of the hiss from a place picked by chance; rate below 1 plays it slower, which makes it deeper and coarser
const cut = (at, seconds, rate = 1) => {
  const s = ctx.createBufferSource();
  s.buffer = hiss; s.loop = true; s.playbackRate.value = rate;
  s.start(at, Math.random() * HISS_SECONDS);
  if (seconds) s.stop(at + seconds + 0.05);
  return s;
};

const step = (ground = "sand") => {
  if (!live()) return;
  const S = STEP[ground] || STEP.sand, at = ctx.currentTime, fade = vary(S.fade, STEP_VARIES);
  const g = volume(0);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vary(S.loud, STEP_VARIES), at + S.rise);
  g.gain.exponentialRampToValueAtTime(0.0001, at + S.rise + fade);
  foot = -foot;
  chain(cut(at, S.rise + fade), filter("highpass", S.low), filter("lowpass", vary(S.high, STEP_VARIES)), g, pan(foot * S.apart), out);
};

const grind = (settles = true) => {
  if (!live()) return;
  const G = GRIND, at = ctx.currentTime, lasts = vary(G.lasts, 0.15);
  // the stone does not slide evenly: it catches and slips, many times a second
  const shape = new Float32Array(Math.ceil(lasts * G.catches) + 1);
  for (let i = 1; i < shape.length - 1; i++) shape[i] = G.loud * Math.pow(swell(i / (shape.length - 1)), 0.6) * (0.35 + 0.65 * Math.random());
  const g = volume(0);
  g.gain.setValueCurveAtTime(shape, at, lasts);
  const stone = cut(at, lasts, 0.5), grit = volume(G.grit);
  chain(stone, filter("lowpass", G.high), g, out);
  chain(stone, filter("bandpass", G.gritAt, 1.2), grit, g);
  if (!settles) return;
  // it settles: a short deep knock, with a dull tap over it for small loudspeakers that cannot play the deep part
  const then = at + lasts - 0.04, k = volume(0), tone = ctx.createOscillator();
  tone.frequency.setValueAtTime(G.knockAt, then);
  tone.frequency.exponentialRampToValueAtTime(G.knockAt * 0.55, then + 0.12);
  k.gain.setValueAtTime(0, then);
  k.gain.linearRampToValueAtTime(G.knock, then + 0.005);
  k.gain.exponentialRampToValueAtTime(0.0001, then + 0.18);
  chain(tone, k, out);
  tone.start(then); tone.stop(then + 0.22);
  chain(cut(then, 0.18, 0.5), filter("lowpass", 500), k);
};

const hour = (name) => {
  if (!live()) return;
  const start = ctx.currentTime, strokes = Object.hasOwn(PLATES, name) ? plate(PLATES[name]) : HOURS[name];
  for (const [delay, hz, loud, rise, fade, narrow] of strokes) {
    const at = start + delay, end = at + rise + fade, g = volume(0);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    if (narrow) chain(cut(at, rise + fade), filter("bandpass", hz, narrow), g, out);
    else {
      const tone = ctx.createOscillator();
      tone.frequency.value = hz;
      chain(tone, g, out);
      tone.start(at); tone.stop(end);
    }
  }
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const pickHiss = () => {
  let k = Math.random() * HISSES.reduce((sum, h) => sum + h.often, 0);
  for (const h of HISSES) if ((k -= h.often) < 0) return h;
  return HISSES[0];
};

const whisper = (near = 1, side = 0) => {
  if (!live() || near <= 0) return;
  const W = WHISPER, start = ctx.currentTime, end = start + between(W.lasts), who = between(W.speaker), loud = W.loud * near;
  const src = cut(start, end - start + 0.3), vowel = volume(0), hissing = volume(0), mouth = volume(1);
  // the mouth's three places, each a narrow part of the hiss; they glide from one vowel to the next as a mouth would
  const places = FORMANT_LOUD.map((strength) => { const f = filter("bandpass", 1000, W.narrow); chain(src, f, volume(strength), vowel); return f; });
  chain(src, filter("highpass", W.breathAt), volume(W.breath), vowel);
  const puff = filter("bandpass", 5000, 1);
  chain(src, puff, hissing);
  chain(vowel, mouth); chain(hissing, mouth);
  chain(mouth, pan(Math.max(-1, Math.min(1, side)) * W.aside), out);
  let was = pick(VOWELS);
  places.forEach((f, i) => f.frequency.setValueAtTime(was[i] * who, start));
  // word after word, syllable after syllable, until the whisper's time is up; the first syllable of a word is the strongest
  let t = start + 0.02;
  while (t < end) {
    const syllables = 1 + Math.floor(Math.random() * 3);
    for (let n = 0; n < syllables && t < end; n++) {
      const stress = loud * (n === 0 ? 1 : between([0.5, 0.8]));
      if (Math.random() < W.sounds) {
        const h = pickHiss(), lasts = vary(h.lasts, 0.25);
        puff.frequency.setValueAtTime(h.at * Math.sqrt(who), t);
        puff.Q.setValueAtTime(h.sharp, t);
        hissing.gain.setValueAtTime(0, t);
        hissing.gain.linearRampToValueAtTime(stress * h.loud, t + Math.min(0.03, lasts * 0.4));
        hissing.gain.linearRampToValueAtTime(0, t + lasts);
        t += lasts * 0.75;
      }
      const v = pick(VOWELS), lasts = between(W.syllable);
      places.forEach((f, i) => {
        f.frequency.setValueAtTime(was[i] * who, t);
        f.frequency.linearRampToValueAtTime(v[i] * who, t + Math.min(0.05, lasts * 0.4));
      });
      was = v;
      vowel.gain.setValueAtTime(0, t);
      vowel.gain.linearRampToValueAtTime(stress, t + 0.025);
      vowel.gain.linearRampToValueAtTime(stress * 0.6, t + lasts * 0.7);
      vowel.gain.linearRampToValueAtTime(0, t + lasts);
      t += lasts;
    }
    t += between(W.gap);
  }
};

const torch = (near) => {
  if (!live()) return;
  if (!bed) {
    if (near <= 0) return;
    const waver = volume(1), level = volume(0);
    for (const hz of TORCH.flutter) {
      const wave = ctx.createOscillator();
      wave.frequency.value = hz;
      chain(wave, volume(TORCH.depth / TORCH.flutter.length), waver.gain);
      wave.start();
    }
    chain(cut(ctx.currentTime, 0, 0.6), filter("bandpass", TORCH.pitch, 0.6), waver, level, out);
    bed = { level, near: 0 };
  }
  // this is asked every frame: only a real change is passed on
  if (Math.abs(near - bed.near) < 0.01 && (near > 0 || bed.near === 0)) return;
  bed.near = near;
  bed.level.gain.setTargetAtTime(TORCH.loud * near, ctx.currentTime, TORCH.turn);
};

const wind = (force, inside = false) => {
  if (!live()) return;
  if (!air) {
    const tone = filter("lowpass", WIND.pitch[0], WIND.ring), level = volume(0);
    chain(cut(ctx.currentTime, 0, 0.5), tone, level, out);
    air = { tone, level, force: -1, inside };
  }
  // this is asked every frame: only a real change is passed on
  if (Math.abs(force - air.force) < 0.01 && inside === air.inside) return;
  air.force = force; air.inside = inside;
  const at = ctx.currentTime, mix = ([a, b]) => a + (b - a) * force;
  air.tone.frequency.setTargetAtTime(mix(WIND.pitch), at, WIND.turn);
  air.level.gain.setTargetAtTime(mix(WIND.loud) * (inside ? WIND.inside : 1), at, WIND.turn);
};

const rush = (speed) => {
  if (!live()) return;
  if (!draught) {
    if (speed <= 0) return;
    const tone = filter("lowpass", RUSH.pitch[0], RUSH.ring), level = volume(0);
    chain(cut(ctx.currentTime, 0, 0.5), tone, level, out);
    draught = { tone, level, speed: 0 };
  }
  // this is asked every frame: only a real change is passed on
  if (Math.abs(speed - draught.speed) < 0.01 && (speed > 0 || draught.speed === 0)) return;
  draught.speed = speed;
  draught.tone.frequency.setTargetAtTime(RUSH.pitch[0] + (RUSH.pitch[1] - RUSH.pitch[0]) * speed, ctx.currentTime, RUSH.turn);
  draught.level.gain.setTargetAtTime(RUSH.loud * speed ** RUSH.swell, ctx.currentTime, RUSH.turn);
};

/* music.js calls these two: plugSounds once, with the browser's sound, as soon as there is one;
   soundLevel whenever the button or the small noises' volume line changes (0 = silent), over so many seconds so that it never clicks */
const plugSounds = (context) => {
  if (ctx) return;
  ctx = context;
  out = volume(0);
  muffle = filter("lowpass", wet ? DULL.cut : DULL.open);
  chain(out, muffle, ctx.destination);
  hiss = ctx.createBuffer(1, Math.ceil(HISS_SECONDS * ctx.sampleRate), ctx.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
};
const soundLevel = (value, seconds) => {
  if (!ctx) return;
  const now = ctx.currentTime;
  out.gain.cancelScheduledValues(now);
  out.gain.setValueAtTime(out.gain.value, now);
  out.gain.linearRampToValueAtTime(value, now + seconds);
};

const under = (yes) => {
  if (yes === wet) return;
  wet = yes;
  if (muffle) muffle.frequency.setTargetAtTime(yes ? DULL.cut : DULL.open, ctx.currentTime, DULL.turn / 3);
};

const sounds = { step, grind, hour, whisper, torch, wind, rush, under };

export { sounds, plugSounds, soundLevel };
