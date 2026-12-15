/* ------------------------------------------------------------------
   DEBUG — a window for testing the game, on this computer only.

   This folder lies beside site/ and is not published: the live site
   holds nothing of it. The two local servers (npm start, and the map
   editor's) add this file to the game's page when they hand it out.

   Open and close it with the key left of the 1 (^ on a German
   keyboard, ` on an English one). The game itself uses no keys. Esc
   or the × closes it too. While it is open it stays open over reloads.

   What it does:
     Story      one tick box for each thing the saved game remembers
     Runes      where the five lost runestones are, and a word in the slots
     Go to      set the wanderer down at a place
     Time       the time the dial in the rock is set to
     Day/night  switch at once, without the dusk
     Game       start a new one, or copy a saved game out and put one in

   How it works: the world reads the saved game once, when the page
   loads. So a change here is written into the saved game and the page
   loads again: what you then see is exactly what a player with that
   saved game would see. Only day and night change without a reload.

   What it needs from the game, scene.js hands over as debugTools.
------------------------------------------------------------------- */
import { debugTools as tools } from "/game/scene.js";
import { save, restart, reset } from "/game/progress.js";

const KEY = "Backquote";   // the key that opens and closes it: the one left of the 1, whatever is printed on it
const OPEN = "liquidbrain.debug";   // kept for this browser tab only (sessionStorage) while the window is open: how far down it is scrolled
const EMBRACES = 3;        // the dry tree is in full leaf after this many embraces (as in scene.js)
const FAR = 1e6;           // the way of the wanderer's copy, set further than it is long: he has arrived (copy.js cuts it to the real length)
const READ_EVERY = 500;    // ms between two looks at where the wanderer stands, while the window is open
const WORDS = {            // the words the slots know (runes.js), as the names of the runestones, top to bottom; "a2" is the second a
  wind: ["w", "i", "n", "d"],
  ajal: ["a", "j", "a2", "l"],
  laja: ["l", "a", "j", "a2"],
  sail: ["s", "a", "i", "l"],
};
const LOST = [             // the lost runestones (runes.js): their names in the saved game and in this window
  { key: "w", label: "Lost w (in the small obelisk)" },
  { key: "a", label: "Lost a (by the flower)" },
  { key: "j", label: "Lost j (in the room)" },
  { key: "l", label: "Lost l (in the cottage)" },
  { key: "a2", label: "Lost second a" },
  { key: "s", label: "Lost s (in the deep chamber of the Tide Halls)" },
];
const TIME_NAMES = { now: "now", new: "when the avenue was new", sea: "far ahead: the sea stands over the plain (the fourth time)", ajal: "his hour (the hour it is): cloak is cloth" };   // the times (TIMES in kit.js), as this window calls them
const WHERE = [            // where a lost runestone can be: its word in the saved game and in this window
  ["sand", "still lost"],
  ["carried", "on the bedroll"],
  ["here", "at the rune stone"],
];

// a cottage that can no longer be gone into: a game that was in it is set down at the foot of its steps
const outOfHouse = (p) => { if (p.inside !== "house" && p.inside !== "attic") return; p.inside = false; const at = tools.places().find(x => x.name === "Cottage"); if (at) p.walker = { x: +at.x.toFixed(2), z: +at.z.toFixed(2) }; };

/* the tick boxes. get: is it so in this saved game; set: make it so (or not). Where one thing cannot be without another, setting
   it sets the other too: an unlocked door means the key was found, a watch in the dial means it was taken out of the trunk */
const FLAGS = [
  ...Object.entries({ chime: "Bell rung", tablets: "Inscription read", pool: "Pool touched", gate: "Lone door open",
    outside: "First crossing", lamp: "First lantern", chorus: "Last peal" }).map(([id, name]) => ({
    label: "Sanctum: " + name,
    get: p => p.tales?.[id],
    set: (p, on) => {
      const t = p.tales ||= {};
      t[id] = on;
      if (id === "gate" && !on) t.chime = false;
      if (id === "chorus" && on) t.gifts = 15;
    },
  })),
  ...["fox", "kite", "boat", "spider"].flatMap((id, i) => {
    const name = ["Little Eclipse", "Kite Thief", "Ferryman", "Seamstress"][i];
    const bit = 1 << i, part = ["star", "wind", "bends", "seam"][i];
    return [
      { label: name + ": met", get: p => p.tales?.[id], set: (p, on) => {
        const t = p.tales ||= {};
        t[id] = on;
        if (!on) { t.gifts &= ~bit; t.chorus = false; }
      } },
      { label: name + ": riddle solved", get: p => p.tales?.[part] === [true, 3, 4, 3][i], set: (p, on) => {
        const t = p.tales ||= {};
        t[part] = on ? [true, 3, 4, 3][i] : i ? 0 : false;
      } },
      { label: name + ": road home", get: p => !!(p.tales?.gifts & bit), set: (p, on) => {
        const t = p.tales ||= {};
        t.gifts = on ? t.gifts | bit : t.gifts & ~bit;
        if (!on) t.chorus = false;
      } },
    ];
  }),
  ...["Paper boat", "Lamp moth", "Little whale"].map((name, i) => ({
    label: "Echo on the plain: " + name,
    get: p => !!(p.harbour?.keeps & (1 << i)),
    set: (p, on) => {
      const h = p.harbour ||= {};
      if (on) { h.seen = h.gift = true; h.orbs = "0123"; }
      h.keeps = on ? h.keeps | (1 << i) : h.keeps & ~(1 << i);
    },
  })),
  { label: "Observatory: the four worlds in place", get: p => p.harbour?.seen, set: (p, on) => {
    const h = p.harbour ||= {};
    h.orbs = on ? "0123" : "2031";
    h.seen = on;
    if (!on) h.gift = false;
  } },
  { label: "Observatory: the gift of the rabbit", get: p => p.harbour?.gift, set: (p, on) => {
    const h = p.harbour ||= {};
    if (on) { h.seen = true; h.orbs = "0123"; }
    h.gift = on;
  } },
  ...["Sunset", "Floating trees", "Storm", "Stars"].flatMap((name, i) => [
    { label: "Whale's course: " + name, get: p => p.harbour?.region === i, set: (p, on) => { (p.harbour ||= {}).region = on ? i : 0; } },
    { label: "Glass chart: " + name, get: p => !!(p.harbour?.charts & (1 << i)), set: (p, on) => {
      const h = p.harbour ||= {};
      h.charts = on ? h.charts | (1 << i) : h.charts & ~(1 << i);
    } },
  ]),
  ...["Market gate", "Falling span", "Duet in the two towers"].map((name, i) => ({
    label: "Silent Harbour: " + name,
    get: p => !!(p.harbour?.scores & (1 << i)),
    set: (p, on) => {
      const h = p.harbour ||= {};
      h.scores = on ? h.scores | (1 << i) : h.scores & ~(1 << i);
      if (!on) h.trace = null;
    },
  })),
  { label: "Silent Harbour: a voice at the market bell", get: p => !!p.harbour?.trace,
    set: (p, on) => { (p.harbour ||= {}).trace = on ? { row: 0, side: -1, path: [[0, 0, 0], [-2, -2, 0.44], [-4.25, -4.58, 0.44]] } : null; } },
  { label: "Above the sea: all three bells sounded and the whale awake", get: p => p.song === 3, set: (p, on) => { p.song = on ? 3 : 0; } },
  ...["avenue", "rock", "hours"].map(id => ({ label: "Fossil shell heard by the " + id, get: p => !!p.shells?.[id], set: (p, on) => { p.shells = { ...p.shells, [id]: on }; } })),
  { label: "Lantern picked up", get: p => !!(p.lantern && p.lantern.held), set: (p, on) => { p.lantern = on ? { held: true } : null; } },
  { label: "Lantern holds the blue flame", get: p => !!(p.lantern && p.lantern.blue), set: (p, on) => { p.lantern = on ? { held: true, blue: true } : p.lantern ? { held: true } : null; } },
  { label: "Lantern holds the hearth's warm flame too (blue heart, warm rim)", get: p => !!(p.lantern && p.lantern.warm), set: (p, on) => { p.lantern = on ? { held: true, blue: true, warm: true } : p.lantern ? { held: true, blue: !!p.lantern.blue } : null; } },
  // the Lamp Well under the quarry: what has been opened there for good (a lantern set down in one of its rings is picked up again by "Lantern picked up")
  { label: "Lamp Well: stone bridge over the first gap is out", get: p => !!(p.well && p.well.gap), set: (p, on) => { p.well = { ...p.well, gap: on }; } },
  { label: "Lamp Well: stone bridge in the room of the two rings is out", get: p => !!(p.well && p.well.rings), set: (p, on) => { p.well = { ...p.well, rings: on }; } },
  { label: "Lamp Well: the bars of the door behind the two rings are down", get: p => !!(p.well && p.well.bars), set: (p, on) => { p.well = { ...p.well, bars: on }; } },
  { label: "Lamp Well: the turning slab stands broadside", get: p => !!(p.well && p.well.turned), set: (p, on) => { p.well = { ...p.well, turned: on }; } },
  { label: "Lamp Well: stone bridge behind the turning slab is out", get: p => !!(p.well && p.well.slab), set: (p, on) => { p.well = { ...p.well, slab: on }; } },
  { label: "Lamp Well: the ladder between the galleries is down", get: p => !!(p.well && p.well.ladder), set: (p, on) => { p.well = { ...p.well, ladder: on }; } },
  { label: "Lamp Well: the bar of the real door behind the arch is up", get: p => !!(p.well && p.well.bar), set: (p, on) => { p.well = { ...p.well, bar: on }; } },
  { label: "Lamp Well: the figure in the wall is open", get: p => !!(p.well && p.well.figure), set: (p, on) => { p.well = { ...p.well, figure: on }; } },
  { label: "Lamp Well: the arch on its rail stands before the third frame", get: p => !!(p.well && p.well.rail === 2), set: (p, on) => { p.well = { ...p.well, rail: on ? 2 : 1 }; } },
  { label: "Lamp Well: the third frame on the long wall is open", get: p => !!(p.well && p.well.frame), set: (p, on) => { p.well = { ...p.well, frame: on }; } },
  { label: "Lamp Well: the lift basket has come up to the top gallery", get: p => !!(p.well && p.well.lift === "top"), set: (p, on) => { p.well = { ...p.well, lift: on ? "top" : undefined }; } },
  { label: "Lamp Well: the arm in the beam room holds its plate over the far side", get: p => !!(p.well && p.well.beam === "n"), set: (p, on) => { p.well = { ...p.well, beam: on ? "n" : "s" }; } },
  { label: "Lamp Well: the stone bridge in the room of the two hands is out", get: p => !!(p.well && p.well.hands), set: (p, on) => { p.well = { ...p.well, hands: on }; } },
  { label: "Lamp Well: the stair in the well's wall has been climbed (no bar across its head)", get: p => !!(p.well && p.well.stair), set: (p, on) => { p.well = { ...p.well, stair: on }; } },
  { label: "Lamp Well: the bowl on the well's floor burns (a way up to the top gallery)", get: p => !!(p.well && p.well.bowl), set: (p, on) => { p.well = { ...p.well, bowl: on }; } },
  { label: "Lamp Well: the Great Lamp burns (every way in the temple is open for good)", get: p => !!(p.well && p.well.lamp), set: (p, on) => { p.well = { ...p.well, lamp: on }; } },
  { label: "Lamp Well: the slab west of the torch is open (the way out, and a way in)", get: p => !!(p.well && p.well.out), set: (p, on) => { p.well = { ...p.well, out: on }; } },
  { label: "Wind Ruins: the bowl under the island burns (a way up to the island)", get: p => !!(p.ruins && p.ruins.bowl), set: (p, on) => { p.ruins = { ...p.ruins, bowl: on }; } },
  { label: "Wind Ruins: the east vane is turned into the wind (its mark in the court shines)", get: p => !!(p.ruins && p.ruins.east), set: (p, on) => { p.ruins = { ...p.ruins, east: on }; } },
  { label: "Wind Ruins: the trapdoor in the court stands open (a way down to the chain walk)", get: p => !!(p.ruins && p.ruins.trap), set: (p, on) => { p.ruins = { ...p.ruins, trap: on }; } },
  { label: "Wind Ruins: the bowl on the second stone of the weather stairs burns (lifts to the third)", get: p => !!(p.ruins && p.ruins.lift1), set: (p, on) => { p.ruins = { ...p.ruins, lift1: on }; } },
  { label: "Wind Ruins: the bowl on the fourth stone of the weather stairs burns (lifts to the highest)", get: p => !!(p.ruins && p.ruins.lift2), set: (p, on) => { p.ruins = { ...p.ruins, lift2: on }; } },
  { label: "Wind Ruins: the west vane is turned into the wind (its mark in the court shines)", get: p => !!(p.ruins && p.ruins.west), set: (p, on) => { p.ruins = { ...p.ruins, west: on }; } },
  { label: "Wind Ruins: the gate in the court stands open, and the bowl's lid is off (both vanes do this)", get: p => !!(p.ruins && p.ruins.gate), set: (p, on) => { p.ruins = { ...p.ruins, gate: on, ...(on ? {} : { court: false }) }; } },
  { label: "Wind Ruins: the court's bowl burns (a way up through the gate to the high terrace)", get: p => !!(p.ruins && p.ruins.court), set: (p, on) => { p.ruins = { ...p.ruins, court: on, ...(on ? { gate: true } : {}) }; } },
  { label: "Key found", get: p => !!p.key, set: (p, on) => { p.key = on; if (!on) { p.door = false; p.elder = null; outOfHouse(p); } } },
  { label: "Cottage door unlocked", get: p => !!p.door, set: (p, on) => { p.door = on; if (on) p.key = true; else { p.elder = null; outOfHouse(p); } } },
  { label: "Copy has come out of the cottage", get: p => !!p.elder, set: (p, on) => { p.elder = on ? p.elder || { d: 0, done: false } : null; if (on) p.key = p.door = true; else outOfHouse(p); } },
  // a copy that flies is at the mountain in under two minutes. Ticked here, it changes the copy that is already out, or the next one
  { label: "Copy flies", get: p => !!(p.elder && p.elder.flies), set: (p, on) => { p.elder = { d: 0, done: false, ...p.elder, flies: on }; p.key = p.door = true; } },
  { label: "Copy gone into the mountain", get: p => !!(p.elder && p.elder.done), set: (p, on) => { p.elder = on ? { d: FAR, done: true } : { d: 0, done: false }; if (on) p.key = p.door = p.gate = true; } },
  { label: "Door in the rock open", get: p => !!p.gate, set: (p, on) => { p.gate = on; if (!on && (p.inside === "rock" || p.inside === true)) p.inside = false; } },
  { label: "Rabbit gone into the trunk", get: p => !!(p.bunny && p.bunny.state === "gone"), set: (p, on) => { p.bunny = on ? { state: "gone" } : null; } },
  { label: "Wind Ruins: the sundial's pointer is taken from the rib (it lies on the bedroll)", get: p => !!p.pointer, set: (p, on) => { p.pointer = on; if (!on && p.hours) p.hours = { ...p.hours, dial: null }; } },
  // the Ring of Hours, far in the north-east: the time the place is in, and what has been done in its orchard (the
  // pointer is carried: it stands in a sundial only while the wanderer is at it)
  { label: "Ring of Hours: it is long ago there (the garden)", get: p => !!(p.hours && p.hours.time === "then"), set: (p, on) => { p.hours = { ...p.hours, dial: null, time: on ? "then" : "now" }; } },
  { label: "Ring of Hours: it is far ahead there (the grove)", get: p => !!(p.hours && p.hours.time === "ahead"), set: (p, on) => { p.hours = { ...p.hours, dial: null, time: on ? "ahead" : "now" }; } },
  { label: "Ring of Hours: the orchard's grille has been unlatched (it stands open long ago)", get: p => !!(p.hours && p.hours.grille), set: (p, on) => { p.hours = { time: "now", ...p.hours, grille: on }; } },
  { label: "Ring of Hours: a seed pod from the orchard's tall tree hangs on the bedroll", get: p => !!(p.hours && p.hours.pod), set: (p, on) => { p.hours = { time: "now", ...p.hours, pod: on }; } },
  { label: "Ring of Hours: the seed is set into the bed by the pool (sapling, dead trunk, giant tree)", get: p => !!(p.hours && p.hours.seed), set: (p, on) => { p.hours = { time: "now", ...p.hours, seed: on }; } },
  { label: "Ring of Hours: the tower's drawbridge has been let down (it lies over the pool long ago)", get: p => !!(p.hours && p.hours.bridge), set: (p, on) => { p.hours = { time: "now", ...p.hours, bridge: on }; } },
  { label: "Ring of Hours: the bar of the hall of marks has been lifted (its doors stand open long ago)", get: p => !!(p.hours && p.hours.bar), set: (p, on) => { p.hours = { time: "now", ...p.hours, bar: on }; } },
  { label: "Ring of Hours: the tower's top door has been opened by its four signs (it stands open long ago)", get: p => !!(p.hours && p.hours.top), set: (p, on) => { p.hours = { time: "now", ...p.hours, top: on }; } },
  { label: "Ring of Hours: the wanderer is up in the tower's hour chamber (long ago, and only where it stands inside the tower)", get: p => !!(p.hours && p.hours.up), set: (p, on) => { p.hours = { time: "now", ...p.hours, up: on }; } },
  { label: "Ring of Hours: the pool has been drained by the sluice wheel in the water house (it stays dry long ago)", get: p => !!(p.hours && p.hours.dry), set: (p, on) => { p.hours = { time: "now", ...p.hours, dry: on }; } },
  { label: "Ring of Hours: the wanderer is in the room under the tower (long ago, the pool drained, and only where it stands inside the tower)", get: p => !!(p.hours && p.hours.under), set: (p, on) => { p.hours = { time: "now", ...p.hours, under: on }; } },
  { label: "Ring of Hours: the third hand is taken from the hour chamber's dial (it lies across the bedroll)", get: p => !!p.thirdHand, set: (p, on) => { p.thirdHand = on; if (!on) { p.dialHand = false; if (p.time === "sea") p.time = "now"; } } },
  { label: "Pocket watch taken", get: p => !!p.watch, set: (p, on) => { p.watch = on; if (!on) { p.dial = p.dialHand = false; p.time = "now"; } } },
  { label: "Watch in the dial", get: p => !!p.dial, set: (p, on) => { p.dial = on; if (on) p.watch = p.gate = true; else { p.dialHand = false; p.time = "now"; } } },
  { label: "Third hand in the dial in the rock (a third hand of light: with it the dial reaches the fourth time)", get: p => !!p.dialHand, set: (p, on) => { p.dialHand = on; if (on) p.thirdHand = p.dial = p.watch = p.gate = true; else if (p.time === "sea") p.time = "now"; } },
  // the Tide Halls under the sea's bed: the lantern in the ring before the stair's head (which opens the stair, in the fourth time), and where the water of the Sill stands
  { label: "Tide Halls: the lantern stands in the ring before the stair in the sea's bed, with the blue flame (the stair is open, far ahead under water)", get: p => !!(p.lantern && p.lantern.planted && p.lantern.planted.in === "sea"), set: (p, on) => { const at = tools.seaRing(), warm = !!(p.lantern && p.lantern.warm); p.lantern = on ? { held: false, blue: true, warm, planted: { in: "sea", x: +at.x.toFixed(2), z: +at.z.toFixed(2), north: true, deep: 0 } } : { held: true, blue: true, warm }; } },
  { label: "Tide Halls, the Sill: the water stands at half", get: p => !!(p.tide && p.tide.sill && p.tide.sill.level === 1), set: (p, on) => { p.tide = { ...p.tide, sill: { level: on ? 1 : 0, dir: 1, on: "floor" } }; } },
  { label: "Tide Halls, the Sill: the water stands high (the float lies level with the ledge)", get: p => !!(p.tide && p.tide.sill && p.tide.sill.level === 2), set: (p, on) => { p.tide = { ...p.tide, sill: { level: on ? 2 : 0, dir: 1, on: "floor" } }; } },
  { label: "Tide Halls, the Cistern: the water stands at half (the float lies level with the middle gallery)", get: p => !!(p.tide && p.tide.cistern && p.tide.cistern.level === 1), set: (p, on) => { p.tide = { ...p.tide, cistern: { level: on ? 1 : 0, dir: 1, on: "floor" } }; } },
  { label: "Tide Halls, the Lock: the gate between the chambers is open (the west chamber stands full, the float lies level with the ledge)", get: p => !!(p.tide && p.tide.lock && p.tide.lock.gate), set: (p, on) => { p.tide = { ...p.tide, lock: { level: 1, dir: 1, gate: on, spill: !!(p.tide && p.tide.lock && p.tide.lock.spill), on: "floor" } }; } },
  { label: "Tide Halls: the spill at the Lock's end runs (the Cistern's water reaches high, up to its top gallery)", get: p => !!(p.tide && p.tide.lock && p.tide.lock.spill), set: (p, on) => { p.tide = { ...p.tide, lock: { level: 0, dir: 1, gate: false, on: "floor", ...(p.tide && p.tide.lock), spill: on } }; } },
  { label: "Tide Halls, the Float Stair: the floats lie as a stair (high water in the second chamber; the gate at its top is open while the first chamber's water is low)", get: p => !!(p.tide && p.tide.floats && p.tide.floats.stair && p.tide.floats.stair.level === 2), set: (p, on) => { p.tide = { ...p.tide, floats: { lift: { level: 0, dir: 1 }, chain: !!(p.tide && p.tide.floats && p.tide.floats.chain), stair: { level: on ? 2 : 0, dir: 1 }, on: "floor" } }; } },
  { label: "Tide Halls: the windlass at the Float Stair's end is turned (the grating in the Cistern's basin stands lifted)", get: p => !!(p.tide && p.tide.floats && p.tide.floats.chain), set: (p, on) => { p.tide = { ...p.tide, floats: { on: "floor", ...(p.tide && p.tide.floats), chain: on } }; } },
  { label: "Tide Halls, the deep chamber: its float has carried the wanderer up once (the lid at the stair's foot stands open, and the wheel beside it is free)", get: p => !!(p.tide && p.tide.deep && p.tide.deep.risen), set: (p, on) => { p.tide = { ...p.tide, deep: { level: 0, dir: 1, on: "floor", ...(p.tide && p.tide.deep), risen: on } }; } },
  { label: "Tide Halls, the deep chamber: the water stands high (its float is up at the stair's foot, where it shows once it has carried the wanderer up)", get: p => !!(p.tide && p.tide.deep && p.tide.deep.level === 1), set: (p, on) => { p.tide = { ...p.tide, deep: { risen: !!(p.tide && p.tide.deep && p.tide.deep.risen), level: on ? 1 : 0, dir: 1, on: "floor" } }; } },
  { label: "Flower in bloom", get: p => !!(p.flower && p.flower.bloomed), set: (p, on) => { if (p.flower) p.flower.bloomed = on; } },
  // spelled out again in the slots, Ajal's name would bring the door straight back: so the slots are emptied with it
  { label: "Ajal gone, door in the ground", get: p => !!p.cellar, set: (p, on) => { p.cellar = on ? p.cellar || { open: false } : null; if (!on) p.below = false; if (!on && p.runes) p.runes.slots = [null, null, null, null]; } },
  { label: "Door in the ground open", get: p => !!(p.cellar && p.cellar.open), set: (p, on) => { p.cellar = { open: on }; if (!on) p.below = false; } },
  // ticked, it also sets the wanderer down at the foot of the stairs there; unticked, at the door above
  // from the first time on, the one under the dry tree wears a red scarf (the saved count is set to 1, or to 0)
  // the stone windows down the road answer in turn: ticking one ticks those before it, unticking it unticks those after
  { label: "First stone window has answered", get: p => (p.windows || 0) >= 1, set: (p, on) => { p.windows = on ? Math.max(1, p.windows || 0) : 0; } },
  { label: "Second stone window has answered", get: p => (p.windows || 0) >= 2, set: (p, on) => { p.windows = on ? Math.max(2, p.windows || 0) : Math.min(1, p.windows || 0); } },
  { label: "Door in the third stone open", get: p => (p.windows || 0) >= 3, set: (p, on) => { p.windows = on ? 3 : Math.min(2, p.windows || 0); if (!on && p.inside === "stone") { p.inside = false; p.panes = 0; } } },
  // the four windows in the room behind that door are opened in turn; ticked, all four are open and the way out is there
  { label: "All four windows in the stone room open", get: p => (p.panes || 0) >= 4, set: (p, on) => { p.panes = on ? 4 : 0; if (on) p.windows = 3; } },
  { label: "Cloak put on in a game before", get: p => (p.cloaks || 0) > 0, set: (p, on) => { p.cloaks = on ? Math.max(1, p.cloaks || 0) : 0; } },
  { label: "On the plain underneath", get: p => !!p.below, set: (p, on) => { p.below = on; p.inside = false; if (on) p.cellar = { open: true }; const at = tools.stairs(on); p.walker = { x: +at.x.toFixed(2), z: +at.z.toFixed(2) }; } },
];

/* how the window looks: added to the page when it first opens. Its colours are the page's own tokens (styles.css), so it follows day and night like the title does */
const STYLE = `
.debug{position:fixed;top:12px;right:12px;z-index:20;box-sizing:border-box;width:min(300px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;
  padding:10px 14px 14px;background:var(--paper);color:var(--ink);border:var(--line) solid var(--ink);border-radius:6px;
  font:13px/1.35 "Work Sans",system-ui,sans-serif;pointer-events:auto;user-select:none}
.debug[hidden]{display:none}
.debug h2{display:flex;justify-content:space-between;align-items:center;font-size:20px;margin:0 0 2px}
.debug h3{font:500 11px/1 "Work Sans",system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--soft);margin:14px 0 6px}
.debug label{display:flex;align-items:center;gap:8px;padding:3px 0;cursor:pointer}
.debug input[type=checkbox]{width:15px;height:15px;margin:0;accent-color:var(--ink)}
.debug .row{display:flex;flex-wrap:wrap;gap:6px}
.debug .row + .row{margin-top:6px}
.debug button,.debug select{font:inherit;color:var(--ink);background:none;border:var(--line) solid var(--ink);border-radius:4px;padding:4px 8px;cursor:pointer}
.debug select{padding:3px 4px;margin-left:auto;max-width:60%}
.debug option{color:var(--ink);background:var(--paper)}
.debug button:hover{background:var(--ochre)}
.debug h2 button{border:0;font-size:20px;line-height:1;padding:2px 6px}
.debug textarea{box-sizing:border-box;width:100%;height:64px;margin:6px 0;font:11px/1.3 ui-monospace,Consolas,monospace;color:var(--ink);background:none;border:var(--line) solid var(--ink);border-radius:4px;padding:4px;resize:vertical;user-select:text}
.debug p{margin:6px 0 0;color:var(--soft)}
`;

// one element of the page: its tag, what to set on it, and what goes inside
const el = (tag, set = {}, ...inside) => {
  const e = Object.assign(document.createElement(tag), set);
  e.append(...inside);
  return e;
};

// kept over a reload: that the window is open, and how far down it was scrolled (null: it was closed)
const remember = (scrolled) => { try { if (scrolled === null) sessionStorage.removeItem(OPEN); else sessionStorage.setItem(OPEN, String(scrolled)); } catch { /* no storage: it closes with the next reload */ } };
const remembered = () => { try { return sessionStorage.getItem(OPEN); } catch { return null; } };

/* build the window (hidden at first). Returns its toggle(): open it, or close it */
const makeDebug = () => {
  // write a change into the saved game and load the page again, so the world is built from it
  const rewrite = (change) => {
    const p = tools.current();
    change(p);
    save();
    leave();
  };
  // put a whole other saved game in the place of this one (null: none at all, a very first visit)
  const replace = (game) => {
    if (game) restart(game); else reset();
    leave();
  };
  // load the page again: nothing saves over what was just written, and the window comes back scrolled to where it was
  const leave = () => {
    tools.freeze();
    remember(panel.scrollTop);
    location.reload();
  };
  const button = (label, click) => el("button", { type: "button", textContent: label, onclick: click });
  const heading = (text) => el("h3", { textContent: text });
  const p = tools.current();

  // the story so far
  const flags = FLAGS.map(f => {
    const box = el("input", { type: "checkbox", checked: f.get(p) });
    box.onchange = () => rewrite(g => f.set(g, box.checked));
    return el("label", {}, box, f.label);
  });
  const leaves = el("select", {}, ...Array.from({ length: EMBRACES + 1 }, (_, n) => el("option", { value: n, textContent: n })));
  leaves.value = Math.min(EMBRACES, p.embraces || 0);
  leaves.onchange = () => rewrite(g => { g.embraces = +leaves.value; });

  // the time: another one than now needs the watch in the dial
  const times = el("select", {}, ...tools.times().map(value => el("option", { value, textContent: TIME_NAMES[value] || value })));
  times.value = tools.times().includes(p.time) ? p.time : "now";
  times.onchange = () => rewrite(g => { g.time = times.value; if (g.time !== "now") g.dial = g.watch = g.gate = true; });

  // the runestones
  const runesOf = (g) => { g.runes = { lost: {}, slots: [null, null, null, null], ...g.runes }; return g.runes; };
  const lost = LOST.map(l => {
    const pick = el("select", {}, ...WHERE.map(([value, textContent]) => el("option", { value, textContent })));
    pick.value = (p.runes && p.runes.lost && p.runes.lost[l.key]) || "sand";
    // a stone that is not at the rune stone cannot sit in a slot
    pick.onchange = () => rewrite(g => { const r = runesOf(g); r.lost[l.key] = pick.value; if (pick.value !== "here") r.slots = r.slots.map(k => (k === l.key ? null : k)); });
    return el("label", {}, l.label, pick);
  });
  // a word in the slots needs its lost runestone at the rune stone
  const spell = (word) => rewrite(g => { const r = runesOf(g); r.slots = word ? [...WORDS[word]] : [null, null, null, null]; for (const k of r.slots) if (LOST.some(l => l.key === k)) r.lost[k] = "here"; });

  // going to places
  // into a room: the room in the rock needs its door open, the cottage its door unlocked and the copy come out of it
  const go = (place) => rewrite(g => {
    g.walker = { x: +place.x.toFixed(2), z: +place.z.toFixed(2), ...(place.h === undefined ? {} : { h: place.h }) };   // (h: how high, for a place on the island in the sky that lies under another floor)
    g.inside = place.inside || false;
    if (place.inside) g.below = false;
    if (place.keepsake) {
      g.below = false;
      g.harbour = { ...g.harbour, scores: 7, charts: 15, orbs: "0123", seen: true, gift: true };
    }
    if (place.inside === "orrery") g.harbour = { ...g.harbour, scores: 7, charts: 15 };
    if (place.inside === "harbour" || place.inside === "orrery") g.song = 3;
    if (place.inside === "surface" || place.inside === "harbour" || place.inside === "orrery" || place.current) {
      g.time = "sea";
      g.thirdHand = g.dialHand = g.dial = g.gate = g.watch = true;
      g.below = false;
      g.runes = { lost: { ...g.runes?.lost, s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] };
    }
    if (place.inside === "rock") g.gate = true;
    if (place.inside === "stone") g.windows = 3;
    if (place.inside === "house" || place.inside === "attic") { g.key = g.door = true; g.elder = g.elder || { d: 0, done: false }; }
  });

  // day and night: the one thing that changes without loading the page again
  const night = el("input", { type: "checkbox", checked: tools.isNight() });
  night.onchange = () => tools.night(night.checked);

  // the saved game as text: to keep a moment of the game for later, or to try one from somewhere else
  const text = el("textarea", { spellcheck: false, placeholder: "A saved game, as text" });
  const said = el("p");
  const copy = () => {
    text.value = JSON.stringify(tools.current());
    text.select();
    const done = () => { said.textContent = "Copied. Keep it in a text file to come back to this moment."; };
    if (navigator.clipboard) navigator.clipboard.writeText(text.value).then(done, () => { said.textContent = "It is in the box: copy it from there."; });
    else said.textContent = "It is in the box: copy it from there.";
  };
  const load = () => {
    let game = null;
    try { game = JSON.parse(text.value); } catch { /* not a saved game: said below */ }
    if (!game || typeof game !== "object" || Array.isArray(game)) { said.textContent = "That is not a saved game. Paste the text that Copy gave you."; return; }
    replace(game);
  };

  const readout = el("p");
  const read = () => {
    const at = tools.where();
    readout.textContent = `The wanderer stands at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`;
  };

  const close = button("×", () => toggle());
  close.setAttribute("aria-label", "Close");
  const panel = el("div", { className: "debug", hidden: true },
    el("h2", {}, "Debug", close),
    readout,
    heading("Story"), ...flags, el("label", {}, "Embraces (boughs in leaf)", leaves), el("label", {}, "Time", times),
    heading("Runes"), ...lost,
    el("div", { className: "row" }, button("Spell WIND", () => spell("wind")), button("Spell AJAL", () => spell("ajal")), button("Spell LAJA", () => spell("laja")), button("Spell SAIL", () => spell("sail")), button("Empty the slots", () => spell(null))),
    heading("Go to"), el("div", { className: "row" }, ...tools.places().map(place => button(place.name, () => go(place)))),
    heading("Day and night"), el("label", {}, night, "Night"),
    heading("Game"),
    el("div", { className: "row" }, button("New game (the tree keeps its leaves, Ajal his scarf)", () => replace({ embraces: tools.current().embraces || 0, cloaks: tools.current().cloaks || 0 })), button("Forget everything", () => replace(null))),
    text,
    el("div", { className: "row" }, button("Copy this game", copy), button("Load the text above", load)),
    said);
  document.head.append(el("style", { textContent: STYLE }));
  document.body.append(panel);
  addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) toggle(); });

  let reading = 0;
  const toggle = () => {
    panel.hidden = !panel.hidden;
    clearInterval(reading);
    if (panel.hidden) { remember(null); return; }
    panel.scrollTop = +remembered() || 0;
    remember(panel.scrollTop);
    night.checked = tools.isNight();   // the planet may have been clicked since
    read();
    reading = setInterval(read, READ_EVERY);
  };
  return toggle;
};

// it is only built when it is first asked for, and at once if it was open before the page loaded again
let flip = null;
const turn = () => { flip = flip || makeDebug(); flip(); };
addEventListener("keydown", e => {
  if (e.code !== KEY || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.("input, textarea, select")) return;
  e.preventDefault();
  turn();
});
if (remembered() !== null) turn();
