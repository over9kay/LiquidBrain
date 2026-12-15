/* npm run check:game: open the real game in a hidden browser and make sure it starts.

   It starts a new journey at desktop and phone size, continues saved games by day and by night, then tries
   the game under its path and the local map editor. A page fails if it reports an error, asks for a file that is missing,
   or (for the game and the editor) never gets as far as drawing. In three views the wanderer also has to fly a stretch
   (the wind's name stands in the slots, or under the sea the word SAIL, and the ground ahead of it is held down): what
   is only worked out while it flies runs there, so an error in it shows here and not first on a visitor's screen.

   With --shots it also saves a picture of each view to tools/shots/, with the motion held
   still so two runs can be compared by eye. The hidden browser draws without a graphics card:
   the pictures are for looking at, not for measuring, and say nothing about speed.

   Needs Playwright (npm install, then npx playwright install chromium). */
import "./check-tales.mjs";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { REPO, GAME, serve } from "./site.mjs";

const SHOTS = process.argv.includes("--shots");
const OUT = path.join(REPO, "tools", "shots");
const KEY = "liquidbrain.progress.v1";   // the saved game (progress.js)
const DESKTOP = { width: 1280, height: 720 }, PHONE = { width: 360, height: 740 };
const WAIT = 30000;                       // how long a page may take to start, in ms
const SETTLE = 1500;                      // time for the first frames before the picture is taken
const FLY = { ahead: 130, far: 60 };      // a view that flies: the pointer is held down this many pixels above the walker (the ground north of it) until the walker has come this many units: far enough to be past its max speed, where the sand is a plume and the air shows its streaks

// each view: a saved game to start from, so the walker stands where the picture should be taken. A view is by day unless it
// says night: true. A new visitor has nothing saved at all. The original views of the plain use the two
// opening positions from lens.js, so they still cover that part of the world after the new opening.
const VIEWS = [
  { name: "11a-new-journey", size: DESKTOP, save: null },
  { name: "11b-new-journey-phone", size: PHONE, phone: true, save: null },
  { name: "10a-walk-by", size: DESKTOP, action: "none", save: { walker: { x: 0, z: 12 } } },
  { name: "10b-keyboard-take", size: DESKTOP, action: "Take", save: { walker: { x: 0, z: 6 } } },
  { name: "10c-touch-take", size: PHONE, action: "Take", phone: true, save: { walker: { x: 0, z: 6 }, night: true } },
  { name: "1-start-day", size: DESKTOP, confirm: true, save: { walker: { x: 0, z: 26 } } },
  { name: "2-start-night", size: DESKTOP, save: { walker: { x: 0, z: 26 }, night: true } },
  { name: "3-among-the-stones", size: DESKTOP, save: { walker: { x: 0, z: -60 } } },
  { name: "4-cottage-at-night", size: DESKTOP, save: { walker: { x: 217, z: -22 }, night: true } },   // south of the cottage, where layout.js has it now
  { name: "5-mountain-gate", size: DESKTOP, save: { walker: { x: 0, z: -1640 }, night: true } },
  { name: "3a-lantern-picture-on-a-stone", size: DESKTOP, save: { walker: { x: 12, z: 6 } } },   // before the front right stone, which shows the wanderer with the lantern
  { name: "3b-planet-picture-on-a-stone", size: DESKTOP, save: { walker: { x: 12, z: -30 } } },   // before the third tall stone, one row further down the road, which shows the planet's picture
  { name: "5b-lantern-standing", size: DESKTOP, save: { walker: { x: -3, z: 13 }, night: true } },
  { name: "5c-key-by-lantern-light", size: DESKTOP, save: { walker: { x: -7.6, z: 86.2 }, night: true, lantern: { held: true } } },
  { name: "5g-old-stone-by-lantern-light", size: DESKTOP, save: { walker: { x: 4.83, z: 185.6 }, night: true, lantern: { held: true } } },
  { name: "5d-copy-on-his-way", size: DESKTOP, save: { walker: { x: 3.5, z: -252 }, lantern: { held: true }, key: true, door: true, watch: true, elder: { d: 420, lantern: true, watch: true } } },
  { name: "5d2-copy-at-night", size: DESKTOP, save: { walker: { x: 3.5, z: -252 }, night: true, lantern: { held: true }, key: true, door: true, elder: { d: 420, lantern: true } } },
  { name: "5d3-copy-flying", size: DESKTOP, save: { walker: { x: 3.5, z: -252 }, lantern: { held: true }, key: true, door: true, elder: { d: 400, lantern: true, flies: true } } },
  { name: "5e-door-in-the-rock", size: DESKTOP, save: { walker: { x: 27, z: -1738 }, night: true, lantern: { held: true }, key: true, door: true, elder: { d: 0, done: true }, gate: true } },
  { name: "5f-hollow-trunk-and-watch", size: DESKTOP, save: { walker: { x: -119.83, z: 143.97 }, bunny: { state: "gone" }, watch: true } },   // by the rabbit's trunk, where layout.js has it now, the pocket watch on the bedroll
  // in the room behind the door in the rock (where layout.js has the door now): as you come in, before the dial with the watch still on the bedroll, and with the watch running in the wall
  { name: "5h-room-coming-in", size: DESKTOP, save: { walker: { x: 22.42, z: -1761.8 }, inside: true, lantern: { held: true }, key: true, door: true, elder: { d: 0, done: true }, gate: true } },
  { name: "5i-room-dial-by-lantern-light", size: DESKTOP, save: { walker: { x: 21.92, z: -1768.15 }, inside: true, lantern: { held: true }, key: true, door: true, elder: { d: 0, done: true }, gate: true, watch: true } },
  { name: "5j-room-watch-in-the-dial", size: DESKTOP, save: { walker: { x: 20.4, z: -1766.6 }, inside: true, lantern: { held: true }, key: true, door: true, elder: { d: 0, done: true }, gate: true, watch: true, dial: true } },
  { name: "5k-room-phone", size: PHONE, save: { walker: { x: 22.42, z: -1767 }, inside: true, lantern: { held: true }, key: true, door: true, elder: { d: 0, done: true }, gate: true, watch: true, dial: true } },
  // the dial set to the time when the avenue was new: the start by day, further up the avenue at night, and the dry tree in full leaf with nobody under it
  { name: "5u-new-avenue", size: DESKTOP, save: { walker: { x: 0, z: 30 }, lantern: { held: true }, gate: true, watch: true, dial: true, time: "new" } },
  { name: "5v-new-avenue-night", size: DESKTOP, save: { walker: { x: 0, z: -60 }, night: true, lantern: { held: true }, gate: true, watch: true, dial: true, time: "new" } },
  { name: "5w-new-avenue-young-tree", size: DESKTOP, save: { walker: { x: 7.02, z: 212.92 }, gate: true, watch: true, dial: true, time: "new" } },
  // in now, beside the third tall stone at night with the lantern: the small dial cut into its foot
  { name: "5x-small-dial-by-lantern-light", size: DESKTOP, save: { walker: { x: 16.5, z: -33.4 }, night: true, lantern: { held: true } } },
  // the plain underneath, down the steps of the door in the ground: at the foot of the stairs, and at the start of the avenue
  { name: "5y-underneath-stairs", size: DESKTOP, save: { walker: { x: 4, z: 238 }, below: true, lantern: { held: true }, runes: { lost: { d: "here", a2: "here" }, slots: ["a", "j", "a2", "l"] }, cellar: { open: true } } },
  { name: "5z-underneath-avenue", size: DESKTOP, save: { walker: { x: 0, z: 30 }, below: true, runes: { lost: { d: "here", a2: "here" }, slots: ["a", "j", "a2", "l"] }, cellar: { open: true } } },
  { name: "5z3-empty-cloak", size: DESKTOP, save: { walker: { x: -2, z: 216 }, below: true, time: "ajal", watch: true, dial: true, gate: true, runes: { lost: { d: "here", a2: "here" }, slots: ["a", "j", "a2", "l"] }, cellar: { open: true } } },
  { name: "5z4-red-scarf", size: DESKTOP, save: { walker: { x: 5, z: 246 }, cloaks: 1 } },
  { name: "5z2-underneath-phone", size: PHONE, save: { walker: { x: 4, z: 238 }, below: true, runes: { lost: { d: "here", a2: "here" }, slots: ["a", "j", "a2", "l"] }, cellar: { open: true } } },
  // before the front stone with the slots, where the lens comes close: two runestones set in, then the wind's name whole (the stones lit, the wanderer floating), and on a phone
  { name: "5l-rune-stone", size: DESKTOP, save: { walker: { x: -16.5, z: -4.4 } } },   // a new game: only i, n and d stand before it
  // the small obelisk that holds the w, among the curl trees: at night and by day (the wanderer flies within its ring), and dark once the w is out
  { name: "5l2-small-obelisk-night", size: DESKTOP, save: { walker: { x: -52, z: -77 }, night: true } },
  { name: "5l3-small-obelisk-day", size: DESKTOP, save: { walker: { x: -52, z: -77 } } },
  { name: "5l4-small-obelisk-spent", size: DESKTOP, save: { walker: { x: -52, z: -77 }, runes: { lost: { w: "carried" }, slots: [null, null, null, null] } } },
  { name: "5l5-a-by-the-flower", size: DESKTOP, save: { walker: { x: 17.2, z: 19.6 }, flower: { x: 18.04, z: 16.55, bloomed: true } } },
  { name: "5l6-inside-the-cottage", size: DESKTOP, save: { walker: { x: 219.22, z: -1832 }, inside: "house", key: true, door: true, elder: { d: 0, done: true } } },
  { name: "5l7-inside-the-cottage-night", size: DESKTOP, save: { walker: { x: 219.22, z: -1832 }, inside: "house", night: true, lantern: { held: true }, key: true, door: true, elder: { d: 0, done: true } } },
  // up the cottage's stairs: the attic, and the black one in its mirror (world/attic.js)
  { name: "5l7a-attic", size: DESKTOP, save: { walker: { x: 221.4, z: -1894 }, inside: "attic", key: true, door: true, elder: { d: 0, done: true } } },
  { name: "5l7b-attic-night-phone", size: PHONE, save: { walker: { x: 223.44, z: -1893 }, inside: "attic", night: true, lantern: { held: true }, key: true, door: true, elder: { d: 0, done: true } } },
  // the dark passage behind the blue torch (world/passage.js, scene.js "the dark passage")
  { name: "5l8-torch-leans-to-cold-lantern", size: DESKTOP, save: { walker: { x: 0, z: -1734 }, lantern: { held: true } } },
  { name: "5l9-plate-by-the-torch", size: DESKTOP, save: { walker: { x: 6.6, z: -1738 } } },
  { name: "5l10-passage-mouth", size: DESKTOP, save: { walker: { x: 0, z: -1762 }, inside: "passage" } },
  { name: "5l11-passage-dark-closes-in", size: DESKTOP, save: { walker: { x: 0, z: -1800 }, inside: "passage", lantern: { held: true } } },
  { name: "5l12-passage-blue-lantern", size: DESKTOP, save: { walker: { x: 0, z: -1850 }, inside: "passage", lantern: { held: true, blue: true } } },
  { name: "5l13-hall-at-the-end", size: DESKTOP, save: { walker: { x: 0, z: -1996 }, inside: "passage", lantern: { held: true, blue: true } } },
  { name: "5l14-passage-phone", size: PHONE, save: { walker: { x: 0, z: -1850 }, inside: "passage", lantern: { held: true, blue: true } } },
  // the room behind the door in the third stone (world/stoneroom.js)
  { name: "5l15-stone-door-open", size: DESKTOP, save: { walker: { x: -18.36, z: -578.8 }, windows: 3 } },
  { name: "5l16-stone-room-first-window-glows", size: DESKTOP, save: { walker: { x: -21.07, z: -1972 }, windows: 3, inside: "stone" } },
  { name: "5l17-stone-room-two-open", size: DESKTOP, save: { walker: { x: -21.07, z: -1974 }, windows: 3, inside: "stone", panes: 2 } },
  { name: "5l18-stone-room-all-open-phone", size: PHONE, save: { walker: { x: -21.07, z: -1972 }, windows: 3, inside: "stone", panes: 4 } },
  // the far side of the mountain, out through the hall's far opening (world/farside.js)
  { name: "5l19-far-side-quarry", size: DESKTOP, save: { walker: { x: 0, z: -2090 }, inside: "far" } },
  { name: "5l20-far-side-quarry-night-phone", size: PHONE, save: { walker: { x: 0, z: -2100 }, inside: "far", night: true } },
  // the Lamp Well under the quarry: the stair down to it, the door the lantern draws (world/lampdoor.js), the shaft from its
  // top gallery (world/lampwell.js), and the first gap with the lantern carried, and set down in its ring (world/firstgap.js)
  { name: "5l21-quarry-stair-and-lamp-posts", size: DESKTOP, save: { walker: { x: 0, z: -2126 }, inside: "far", lantern: { held: true, blue: true } } },
  { name: "5l22-lamp-door-drawn", size: DESKTOP, save: { walker: { x: 1.5, z: -2200 }, inside: "foot", lantern: { held: true, blue: true } } },
  { name: "5l23-lamp-well-from-the-rail", size: DESKTOP, save: { walker: { x: -3, z: -2242.2 }, inside: "well", lantern: { held: true, blue: true } } },
  { name: "5l24-lamp-well-phone", size: PHONE, save: { walker: { x: 0, z: -2242.2 }, inside: "well", lantern: { held: true, blue: true } } },
  { name: "5l25-first-gap-lantern-carried", size: DESKTOP, socket: true, save: { walker: { x: 62, z: -2251.5 }, inside: "gap", lantern: { held: true, blue: true } } },
  { name: "5l26-first-gap-shadow-carries", size: DESKTOP, save: { walker: { x: 61.5, z: -2252 }, inside: "gap", lantern: { held: false, blue: true, planted: { in: "gap", x: 63.2, z: -2252.5, north: true } } } },
  { name: "5l27-first-gap-stone-bridge-phone", size: PHONE, save: { walker: { x: 60.3, z: -2262.3 }, inside: "gap", well: { gap: true }, lantern: { held: false, blue: true, planted: { in: "gap", x: 63.2, z: -2252.5, north: true } } } },
  // the rest of its east wing: the two rings with the lantern in the west one (world/tworings.js), the turning slab broadside
  // (world/turnslab.js), and the well's lower gallery with the ladder drawn up, and let down (world/lampwell.js)
  { name: "5l28-two-rings-shadow-east", size: DESKTOP, save: { walker: { x: 62, z: -2305 }, inside: "rings", lantern: { held: false, blue: true, planted: { in: "rings", x: 63.4, z: -2308, north: false } } } },
  { name: "5l29-two-rings-bridge-and-open-door-phone", size: PHONE, save: { walker: { x: 68, z: -2316 }, inside: "rings", well: { rings: true, bars: true }, lantern: { held: true, blue: true } } },
  { name: "5l30-turning-slab-broadside", size: DESKTOP, save: { walker: { x: 68, z: -2357.5 }, inside: "slab", well: { turned: true }, lantern: { held: false, blue: true, planted: { in: "slab", x: 70.2, z: -2358.1, north: true } } } },
  { name: "5l31-lower-gallery-ladder-drawn-up", size: DESKTOP, save: { walker: { x: 0, z: -2240 }, inside: "mid", lantern: { held: true, blue: true } } },
  { name: "5l32-lower-gallery-ladder-down-phone", size: PHONE, save: { walker: { x: 6, z: -2239.5 }, inside: "mid", well: { ladder: true }, lantern: { held: true, blue: true } } },
  { name: "5l33-top-gallery-hatch-open", size: DESKTOP, save: { walker: { x: 5, z: -2240 }, inside: "well", well: { ladder: true }, lantern: { held: true, blue: true } } },
  // its west wing: the arch whose shadow is a doorway, and the cell behind that wall (world/wallarch.js); the figure in the
  // wall with the wanderer's shadow on it, and open (world/wallfigure.js); the long wall with the doorway of shadow in its
  // middle frame, and with its third frame open (world/longwall.js); the well's low gallery with the lift basket, and the
  // top gallery once the basket has come up (world/lampwell.js)
  { name: "5l34-arch-shadow-is-a-doorway", size: DESKTOP, save: { walker: { x: -18.3, z: -2283.5 }, inside: "arch", lantern: { held: false, blue: true, planted: { in: "arch", x: -20.2, z: -2282.3, north: true } } } },
  { name: "5l35-cell-behind-the-wall", size: DESKTOP, save: { walker: { x: -20.2, z: -2330.1 }, inside: "cell", lantern: { held: false, blue: true, planted: { in: "arch", x: -20.2, z: -2282.3, north: true } } } },
  { name: "5l36-figure-shadow-on-the-wall", size: DESKTOP, save: { walker: { x: -19.09, z: -2377.85 }, inside: "figure", well: { bar: true }, lantern: { held: false, blue: true, planted: { in: "figure", x: -20.2, z: -2375.1, north: true, deep: 1.7 } } } },
  { name: "5l37-figure-open-phone", size: PHONE, save: { walker: { x: -16.5, z: -2378 }, inside: "figure", well: { bar: true, figure: true }, lantern: { held: true, blue: true } } },
  { name: "5l38-long-wall-doorway-in-the-middle-frame", size: DESKTOP, save: { walker: { x: -13.5, z: -2426.5 }, inside: "frames", well: { bar: true, figure: true }, lantern: { held: false, blue: true, planted: { in: "frames", x: -15.2, z: -2425.3, north: true } } } },
  { name: "5l39-long-wall-third-frame-open", size: DESKTOP, save: { walker: { x: -12, z: -2430 }, inside: "frames", well: { bar: true, figure: true, rail: 2, frame: true }, lantern: { held: true, blue: true } } },
  { name: "5l40-low-gallery-lift-phone", size: PHONE, save: { walker: { x: -5.6, z: -2239.1 }, inside: "low", well: { bar: true, figure: true, rail: 2, frame: true }, lantern: { held: true, blue: true } } },
  { name: "5l41-top-gallery-lift-up", size: DESKTOP, save: { walker: { x: -6, z: -2240.5 }, inside: "well", well: { ladder: true, lift: "top" }, lantern: { held: true, blue: true } } },
  { name: "5l42-beam-room", size: DESKTOP, save: { walker: { x: 115.6, z: -2251.3 }, inside: "beam", well: { lift: "top" }, lantern: { held: false, blue: true, planted: { in: "beam", x: 117.2, z: -2253.7, north: true, deep: 0 } } } },
  { name: "5l43-beam-room-lantern-across", size: DESKTOP, save: { walker: { x: 118.8, z: -2252.6 }, inside: "beam", well: { lift: "top", beam: "n" }, lantern: { held: false, blue: true, planted: { in: "beam", x: 117.2, z: -2265.7, north: true, deep: 0 } } } },
  { name: "5l44-two-hands", size: DESKTOP, save: { walker: { x: 116, z: -2311 }, inside: "hands", well: { lift: "top", beam: "n" }, lantern: { held: false, blue: true, planted: { in: "hands", x: 117.2, z: -2307.7, north: true, deep: 0 } } } },
  { name: "5l45-two-hands-bridge-out-phone", size: PHONE, save: { walker: { x: 117.2, z: -2322 }, inside: "hands", well: { lift: "top", beam: "n", hands: true }, lantern: { held: true, blue: true } } },
  { name: "5l46-well-floor", size: DESKTOP, save: { walker: { x: -5, z: -2248 }, inside: "floor", well: { lift: "top", beam: "n", hands: true }, lantern: { held: true, blue: true } } },
  { name: "5l47-well-floor-stair-phone", size: PHONE, save: { walker: { x: 12, z: -2257 }, inside: "floor", well: { lift: "top", beam: "n", hands: true }, lantern: { held: true, blue: true } } },
  { name: "5l48-low-gallery-stair-head-open", size: DESKTOP, save: { walker: { x: 9, z: -2241.5 }, inside: "low", well: { lift: "top", beam: "n", hands: true, stair: true }, lantern: { held: true, blue: true } } },
  { name: "5l49-hearth", size: DESKTOP, save: { walker: { x: -100, z: -2283.5 }, inside: "hearth", well: { lift: "top", beam: "n", hands: true, stair: true }, lantern: { held: true, blue: true } } },
  { name: "5l50-hearth-lantern-warm-phone", size: PHONE, save: { walker: { x: -101.5, z: -2287.5 }, inside: "hearth", well: { lift: "top", beam: "n", hands: true, stair: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5l51-well-floor-bowl-burns", size: DESKTOP, save: { walker: { x: -5, z: -2248 }, inside: "floor", well: { lift: "top", beam: "n", hands: true, stair: true, bowl: true, lamp: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5l52-top-gallery-great-lamp-burns", size: DESKTOP, save: { walker: { x: 0, z: -2240.7 }, inside: "well", well: { lift: "top", beam: "n", hands: true, stair: true, bowl: true, lamp: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5l53-first-gap-great-lamps-shadow-phone", size: PHONE, save: { walker: { x: 63.2, z: -2254 }, inside: "gap", well: { bowl: true, lamp: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5l54-top-gallery-doorway-to-the-long-stair", size: DESKTOP, save: { walker: { x: -6, z: -2239.5 }, inside: "well", well: { lift: "top", bowl: true, lamp: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5l55-long-stair-climbing", size: DESKTOP, save: { walker: { x: -62, z: -2238.6 }, inside: "ascent", well: { bowl: true, lamp: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5l56-long-stair-head-open-phone", size: PHONE, save: { walker: { x: -88, z: -2238.6 }, inside: "ascent", well: { bowl: true, lamp: true, out: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5m-rune-stone-wind", size: DESKTOP, save: { walker: { x: -16.5, z: -4.4 }, night: true, runes: { lost: { d: "here", a2: "sand" }, slots: ["w", "i", "n", "d"] } } },
  { name: "5n-rune-stone-phone", size: PHONE, save: { walker: { x: -16.5, z: -4.4 }, runes: { lost: { d: "here", a2: "here" }, slots: [null, null, null, null] } } },
  { name: "5o-lost-runestone", size: DESKTOP, save: { walker: { x: -49.2, z: -78.5 } } },   // by the curl trees
  { name: "5p-rune-plate-by-lantern-light", size: DESKTOP, save: { walker: { x: 60, z: 67 }, night: true, lantern: { held: true }, runes: { lost: { d: "carried", a2: "sand" }, slots: [null, null, null, null] } } },
  // where Ajal stood, once his name has been spelled in the slots: the door in the ground shut, and open at night
  { name: "5q-door-in-the-ground", size: DESKTOP, save: { walker: { x: 7.02, z: 212.92 }, runes: { lost: { d: "here", a2: "here" }, slots: ["a", "j", "a2", "l"] }, cellar: { open: false } } },
  // his name from the bottom up in the slots, in a game where the door lay open: the door is gone and he stands under his tree again
  { name: "5r2-ajal-called-back", size: DESKTOP, save: { walker: { x: 7.02, z: 212.92 }, runes: { lost: { d: "here", a2: "here" }, slots: ["l", "a", "j", "a2"] }, cellar: { open: true } } },
  { name: "5r-door-in-the-ground-open", size: DESKTOP, save: { walker: { x: 7.02, z: 212.92 }, night: true, lantern: { held: true }, runes: { lost: { d: "here", a2: "here" }, slots: ["a", "j", "a2", "l"] }, cellar: { open: true } } },
  // the wind's name stands in the slots and the wanderer flies north up the avenue, the lantern carried before it (fly: the ground
  // ahead is held down). Once with the motion held still like every other view: that gives the picture. And once with the motion
  // running and no picture, so that what only moves then is worked out too: the cape's cloth, the scarf's tail, the sand it kicks up
  { name: "5s-flying", size: DESKTOP, fly: true, save: { walker: { x: 0, z: 40 }, lantern: { held: true }, runes: { lost: { d: "here", a2: "sand" }, slots: ["w", "i", "n", "d"] } } },
  { name: "5t-flying-in-motion", size: DESKTOP, fly: true, motion: true, shot: false, save: { walker: { x: 0, z: 40 }, lantern: { held: true }, runes: { lost: { d: "here", a2: "sand" }, slots: ["w", "i", "n", "d"] } } },
  // the promises of the temples to come: the island in the sky (it is in every view that looks up the avenue), its shadow and the
  // cold bowl under it, the island's underside from the avenue, and the shut slab west of the torch (world/island.js, world/mountain.js)
  { name: "5s2-bowl-under-the-island", size: DESKTOP, save: { walker: { x: -27, z: -84.65 } } },
  { name: "5s3-bowl-at-night-phone", size: PHONE, save: { walker: { x: -28, z: -80.65 }, night: true, lantern: { held: true } } },
  { name: "5s4-under-the-island", size: DESKTOP, save: { walker: { x: 0, z: 41.35 } } },
  { name: "5s5-shut-slab-west-of-the-torch", size: DESKTOP, save: { walker: { x: -33, z: -1742 } } },
  { name: "5s6-open-slab-and-the-bowl-outside", size: DESKTOP, save: { walker: { x: -36, z: -1741 }, well: { bowl: true, lamp: true, out: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5s7-light-on-the-peak-night-phone", size: PHONE, save: { walker: { x: 0, z: 58 }, night: true, well: { lamp: true } } },
  // the Wind Ruins, as far as they are built (world/island.js, "the Wind Ruins" in scene.js): the bowl under the island burning,
  // the wanderer on the stair that hangs from the island's tip, up on the island by the tall obelisk that holds the wind's name,
  // among the ruins at night; then the court of winds before the dome's shut gate, the east cape with the first lee stone down the
  // wind, and the last lee stone with its great vane turned (the east mark in the court's floor then shines: 5w8, by night);
  // then the way back underneath (world/chainwalk.js): on the chain walk below the lee stones, on its landing under the island
  // before the stairwell's dark doorway, and in the court beside the trapdoor that stands open once the wanderer has come up
  // then the weather stairs west of the island (world/weatherstairs.js): on the first stone in the lee of its wall, on the second
  // beside its burning bowl at night, and on the highest with the west vane turned into the wind; then the dome
  // (world/windcourt.js, world/winddome.js): the court with its gate open and its bowl burning, the high terrace with
  // what is left of the dome, and the terrace at night on a phone
  { name: "5w1-bowl-under-the-island-burning", size: DESKTOP, save: { walker: { x: -24, z: -85.65 }, ruins: { bowl: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w2-on-the-hanging-stair", size: DESKTOP, save: { walker: { x: -30, z: -101.65 }, inside: "ruins", ruins: { bowl: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w3-on-the-island-phone", size: PHONE, save: { walker: { x: -30, z: -130.65 }, inside: "ruins", ruins: { bowl: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w4-among-the-ruins-at-night", size: DESKTOP, save: { walker: { x: -8, z: -154.65 }, inside: "ruins", night: true, ruins: { bowl: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w5-court-of-winds", size: DESKTOP, save: { walker: { x: -12, z: -154.65 }, inside: "ruins", ruins: { bowl: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w6-east-cape-and-first-lee-stone", size: DESKTOP, save: { walker: { x: 34, z: -184.65 }, inside: "ruins", ruins: { bowl: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w7-great-vane-turned-phone", size: PHONE, save: { walker: { x: 190, z: -185.65 }, inside: "ruins", ruins: { bowl: true, east: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w8-court-east-mark-shines-at-night", size: DESKTOP, save: { walker: { x: -5, z: -170.65 }, inside: "ruins", night: true, ruins: { bowl: true, east: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w9-chain-walk-under-the-lee-stones", size: DESKTOP, save: { walker: { x: 106, z: -175.45, h: 90 }, inside: "ruins", ruins: { bowl: true, east: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w10-landing-under-the-island-phone", size: PHONE, save: { walker: { x: -19.4, z: -173.65, h: 66 }, inside: "ruins", ruins: { bowl: true, east: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w11-open-trapdoor-in-the-court-at-night", size: DESKTOP, save: { walker: { x: -17, z: -175.5, h: 122 }, inside: "ruins", night: true, ruins: { bowl: true, east: true, trap: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w12-weather-stairs-in-the-lee-of-a-wall", size: DESKTOP, save: { walker: { x: -76, z: -186.65, h: 117 }, inside: "ruins", ruins: { bowl: true, east: true, trap: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w13-burning-bowl-on-the-second-stone-at-night-phone", size: PHONE, save: { walker: { x: -93.5, z: -184.15, h: 112 }, inside: "ruins", night: true, ruins: { bowl: true, east: true, trap: true, lift1: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w14-west-vane-turned-on-the-highest-stone", size: DESKTOP, save: { walker: { x: -164.5, z: -186.65, h: 138 }, inside: "ruins", ruins: { bowl: true, east: true, trap: true, lift1: true, lift2: true, west: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w15-court-gate-open-and-bowl-burning", size: DESKTOP, save: { walker: { x: -12, z: -160.65, h: 122 }, inside: "ruins", ruins: { bowl: true, east: true, trap: true, lift1: true, lift2: true, west: true, gate: true, court: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w16-high-terrace-under-the-dome", size: DESKTOP, save: { walker: { x: -12, z: -206.65, h: 150 }, inside: "ruins", ruins: { bowl: true, east: true, trap: true, lift1: true, lift2: true, west: true, gate: true, court: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w17-high-terrace-at-night-phone", size: PHONE, save: { walker: { x: -18, z: -212.65, h: 150 }, inside: "ruins", night: true, ruins: { bowl: true, east: true, trap: true, lift1: true, lift2: true, west: true, gate: true, court: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w18-north-rim-stone-ring-and-tongue", size: DESKTOP, save: { walker: { x: -8.8, z: -237.65, h: 150 }, inside: "ruins", pointer: true, ruins: { bowl: true, east: true, trap: true, lift1: true, lift2: true, west: true, gate: true, court: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w19-round-in-the-sand-from-the-ground", size: DESKTOP, save: { walker: { x: 760, z: -954 }, pointer: true, ruins: { bowl: true, east: true, trap: true, lift1: true, lift2: true, west: true, gate: true, court: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5w20-round-in-the-sand-at-night-phone", size: PHONE, save: { walker: { x: 760, z: -940 }, night: true, pointer: true, ruins: { bowl: true, east: true, trap: true, lift1: true, lift2: true, west: true, gate: true, court: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h1-ring-of-hours-now-the-sundial-before-the-choked-gate", size: DESKTOP, save: { walker: { x: 758.7, z: -957 }, pointer: true, hours: { dial: true, time: "now" }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h2-ring-of-hours-long-ago-the-open-gate", size: DESKTOP, save: { walker: { x: 761.3, z: -957.4 }, pointer: true, hours: { dial: true, time: "then" }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h3-ring-of-hours-far-ahead-the-arch-of-root", size: DESKTOP, save: { walker: { x: 756.6, z: -957.6 }, pointer: true, hours: { dial: true, time: "ahead" }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h4-ring-of-hours-long-ago-inside-at-night-phone", size: PHONE, save: { walker: { x: 760, z: -1002 }, night: true, pointer: true, hours: { dial: true, time: "then" }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h5-ring-of-hours-now-the-dune-against-the-orchards-wall", size: DESKTOP, save: { walker: { x: 801, z: -1015 }, pointer: true, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h6-ring-of-hours-long-ago-on-the-orchards-terrace-at-its-sundial", size: DESKTOP, save: { walker: { x: 801, z: -1038.6 }, pointer: true, hours: { dial: "orchard", time: "then" }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h7-ring-of-hours-long-ago-in-the-orchard-by-the-stair", size: DESKTOP, save: { walker: { x: 799, z: -1048 }, pointer: true, hours: { dial: null, time: "then", pod: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h8-ring-of-hours-far-ahead-the-giant-that-holds-the-towers-top", size: DESKTOP, save: { walker: { x: 760, z: -988 }, pointer: true, hours: { dial: null, time: "ahead", grille: true, seed: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h9-ring-of-hours-far-ahead-on-the-giants-root-worn-into-steps", size: DESKTOP, save: { walker: { x: 783, z: -1047.5 }, pointer: true, hours: { dial: null, time: "ahead", grille: true, seed: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h10-ring-of-hours-far-ahead-on-the-towers-middle-floor-at-its-sundial", size: DESKTOP, save: { walker: { x: 761, z: -1046.9 }, pointer: true, hours: { dial: "tower", time: "ahead", grille: true, seed: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h11-ring-of-hours-long-ago-inside-the-tower-drawn-cut-open", size: DESKTOP, save: { walker: { x: 761, z: -1046.9 }, pointer: true, hours: { dial: "tower", time: "then", grille: true, seed: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h12-ring-of-hours-long-ago-on-the-towers-stair-down-to-the-doorway", size: DESKTOP, save: { walker: { x: 755.3, z: -1047.9 }, pointer: true, hours: { dial: null, time: "then", grille: true, seed: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h13-ring-of-hours-long-ago-before-the-towers-top-door", size: DESKTOP, save: { walker: { x: 760, z: -1055.2 }, pointer: true, hours: { dial: null, time: "then", grille: true, seed: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h14-ring-of-hours-long-ago-the-drawbridge-down", size: DESKTOP, save: { walker: { x: 760, z: -1036 }, pointer: true, hours: { dial: null, time: "then", grille: true, seed: true, bridge: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h15-ring-of-hours-far-ahead-before-the-gap-in-the-halls-back-wall", size: DESKTOP, save: { walker: { x: 764.2, z: -1107 }, pointer: true, hours: { dial: null, time: "ahead" }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h16-ring-of-hours-long-ago-in-the-barred-hall-before-the-painting", size: DESKTOP, save: { walker: { x: 762.9, z: -1089.56 }, pointer: true, hours: { dial: "hall", time: "then" }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h17-ring-of-hours-now-the-hall-from-outside-the-lowest-band", size: DESKTOP, save: { walker: { x: 760, z: -1075 }, pointer: true, hours: { dial: null, time: "now" }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h18-ring-of-hours-long-ago-on-the-landing-before-the-top-door-and-its-four-signs", size: DESKTOP, save: { walker: { x: 760, z: -1055.1 }, pointer: true, hours: { dial: null, time: "then", bridge: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h19-ring-of-hours-long-ago-up-in-the-hour-chamber-the-third-hand-on-the-great-dial", size: DESKTOP, save: { walker: { x: 758.2, z: -1048.2 }, pointer: true, hours: { dial: null, time: "then", bridge: true, top: true, up: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h20-ring-of-hours-long-ago-in-the-hour-chamber-before-the-painting-the-hand-taken", size: PHONE, save: { walker: { x: 759, z: -1051.7 }, pointer: true, thirdHand: true, hours: { dial: null, time: "then", bridge: true, top: true, up: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h21-ring-of-hours-long-ago-the-water-house-and-its-sluice-wheel", size: DESKTOP, save: { walker: { x: 721, z: -1040 }, pointer: true, hours: { dial: null, time: "then" }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h22-ring-of-hours-long-ago-the-pool-drained-before-the-towers-lowest-door", size: DESKTOP, save: { walker: { x: 751, z: -1042 }, pointer: true, hours: { dial: null, time: "then", dry: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h23-ring-of-hours-long-ago-in-the-room-under-the-tower", size: PHONE, save: { walker: { x: 761.4, z: -1049.4 }, pointer: true, hours: { dial: null, time: "then", dry: true, under: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "5h24-ring-of-hours-now-the-water-house-in-the-sand", size: DESKTOP, save: { walker: { x: 723, z: -1040 }, pointer: true, hours: { dial: null, time: "now", dry: true }, lantern: { held: true, blue: true, warm: true } } },
  // the fourth time: the dial in the rock with its third hand of light, set as the painting shows (short 5, long 1, third 9), and the
  // plain under water: before the door in the rock, among the avenue's stones by day and at night, and at the start on a phone.
  { name: "5a1-fourth-time-the-dial-with-three-hands", size: DESKTOP, save: { walker: { x: 19.82, z: -1772.65 }, inside: "rock", key: true, door: true, lantern: { held: true, blue: true, warm: true }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5a2-fourth-time-the-sea-before-the-door-in-the-rock", size: DESKTOP, save: { walker: { x: 22.4, z: -1746 }, key: true, door: true, lantern: { held: true, blue: true, warm: true }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5a3-fourth-time-the-avenue-under-water", size: DESKTOP, save: { walker: { x: 0, z: -60 }, lantern: { held: true, blue: true, warm: true }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5a4-fourth-time-the-avenue-under-water-at-night", size: DESKTOP, save: { walker: { x: 0, z: -60 }, night: true, lantern: { held: true, blue: true, warm: true }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5a5-fourth-time-the-start-under-water-phone", size: PHONE, save: { walker: { x: 0, z: -20 }, lantern: { held: true, blue: true, warm: true }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  // what the water did: the cottage at night with its lamp out and sea grass at its foot, and the cleft behind the blue torch grown shut
  { name: "5a6-fourth-time-the-cottage-under-water-at-night", size: DESKTOP, save: { walker: { x: 217.8, z: -36 }, night: true, lantern: { held: true, blue: true, warm: true }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5a7-fourth-time-the-cleft-behind-the-torch-grown-shut", size: DESKTOP, save: { walker: { x: 0, z: -1744 }, lantern: { held: true, blue: true, warm: true }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  // …and what the sea has washed bare (step 4c): the paved way from the gate, and the head of the stair it leads to, shut
  { name: "5a8-fourth-time-the-paved-way-from-the-gate", size: DESKTOP, save: { walker: { x: 1, z: -1700 }, lantern: { held: true, blue: true, warm: true }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5a9-fourth-time-the-head-of-the-stair-in-the-seas-bed", size: DESKTOP, save: { walker: { x: 2, z: -1661.9 }, lantern: { held: true, blue: true, warm: true }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  // the Tide Halls, the temple under that stair (step 5a): the lantern in the ring before the head and its light under the slab,
  // the head of the long stair down, and the Sill with its water low, at half (seen from the floor) and high (from the float and from the ledge)
  { name: "5b1-tide-halls-the-lantern-in-the-ring-opens-the-stair", size: DESKTOP, save: { walker: { x: 2.4, z: -1660.2 }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5b2-tide-halls-the-head-of-the-stair-down", size: DESKTOP, save: { walker: { x: 377.4, z: -1908 }, inside: "tidestair", lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5b3-tide-halls-the-sill-at-low-water", size: DESKTOP, save: { walker: { x: 420, z: -1928 }, inside: "sill", lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5b4-tide-halls-the-sill-at-half-water-from-the-floor", size: DESKTOP, save: { walker: { x: 421.75, z: -1933.7 }, inside: "sill", tide: { sill: { level: 1, dir: 1, on: "floor" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5b5-tide-halls-the-sill-at-high-water-on-the-float", size: DESKTOP, save: { walker: { x: 419.45, z: -1933.7 }, inside: "sill", tide: { sill: { level: 2, dir: 1, on: "float" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5b6-tide-halls-the-sill-on-the-ledge-phone", size: PHONE, save: { walker: { x: 419.5, z: -1937 }, inside: "sill", tide: { sill: { level: 2, dir: 1, on: "ledge" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  // …the Cistern (step 5b): at low water, at half water seen from the floor and from the float, and on its middle gallery
  { name: "5c1-tide-halls-the-cistern-at-low-water", size: DESKTOP, save: { walker: { x: 424.3, z: -1955.5 }, inside: "cistern", tide: { sill: { level: 2, dir: 1, on: "ledge" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5c2-tide-halls-the-cistern-at-half-water-from-the-floor", size: DESKTOP, save: { walker: { x: 421.9, z: -1965.6 }, inside: "cistern", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 1, dir: 1, on: "floor" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5c3-tide-halls-the-cistern-on-the-float-at-half-water", size: DESKTOP, save: { walker: { x: 419.3, z: -1963.7 }, inside: "cistern", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 1, dir: 1, on: "float" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5c4-tide-halls-the-cistern-on-the-middle-gallery-phone", size: PHONE, save: { walker: { x: 421.9, z: -1965.6 }, inside: "cistern", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 1, dir: 1, on: "mid" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  // …the Lock, the east wing (step 5c): dry beside the full chamber, on the float at half water, with the gate open, and at the
  // spill; and the Cistern once the spill feeds it: at high water, and on its top gallery
  { name: "5d1-tide-halls-the-lock-dry-beside-the-full-chamber", size: DESKTOP, save: { walker: { x: 429.4, z: -1984.5 }, inside: "lock", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 1, dir: 1, on: "mid" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5d2-tide-halls-the-lock-on-the-float-at-half-water", size: DESKTOP, save: { walker: { x: 433.4, z: -1990.2 }, inside: "lock", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 1, dir: 1, on: "mid" }, lock: { level: 1, dir: 1, on: "float" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5d3-tide-halls-the-lock-the-gate-open-the-float-at-the-ledge", size: DESKTOP, save: { walker: { x: 433.4, z: -1990.2 }, inside: "lock", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 1, dir: 1, on: "mid" }, lock: { level: 1, dir: 1, gate: true, on: "float" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5d4-tide-halls-the-lock-the-spill-runs", size: DESKTOP, save: { walker: { x: 439.85, z: -1995 }, inside: "lock", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 1, dir: 1, on: "mid" }, lock: { level: 1, dir: 1, gate: true, spill: true, on: "ledge" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5d5-tide-halls-the-cistern-at-high-water-under-the-spill", size: DESKTOP, save: { walker: { x: 424.3, z: -1955.5 }, inside: "cistern", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 2, dir: 1, on: "floor" }, lock: { level: 0, dir: 1, spill: true, on: "floor" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5d6-tide-halls-the-cistern-on-the-top-gallery-phone", size: PHONE, save: { walker: { x: 421.9, z: -1965.6 }, inside: "cistern", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 2, dir: 1, on: "top" }, lock: { level: 0, dir: 1, spill: true, on: "floor" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  // …the Float Stair, the west wing (step 5d): as one comes in, on the weir with the floats lying flat at half water, on the stair
  // at high water before the shut gate, and on the landing with the gate drawn up; and the Cistern after it: the grating
  // lifted in the basin, and the window over the top gallery
  { name: "5e1-tide-halls-the-float-stair-as-one-comes-in", size: DESKTOP, save: { walker: { x: 412.6, z: -1984.5 }, inside: "floats", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 2, dir: 1, on: "top" }, lock: { level: 0, dir: 1, spill: true, on: "floor" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5e2-tide-halls-the-float-stair-on-the-weir-the-floats-flat", size: DESKTOP, save: { walker: { x: 402.8, z: -1991 }, inside: "floats", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 2, dir: 1, on: "top" }, lock: { level: 0, dir: 1, spill: true, on: "floor" }, floats: { lift: { level: 1, dir: 1 }, stair: { level: 1, dir: 1 }, on: "weir" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5e3-tide-halls-the-float-stair-on-the-stair-the-gate-shut", size: DESKTOP, save: { walker: { x: 396.9, z: -1990.5 }, inside: "floats", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 2, dir: 1, on: "top" }, lock: { level: 0, dir: 1, spill: true, on: "floor" }, floats: { lift: { level: 1, dir: 1 }, stair: { level: 2, dir: 1 }, on: "row" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5e4-tide-halls-the-float-stair-on-the-landing-phone", size: PHONE, save: { walker: { x: 391.4, z: -1990.5 }, inside: "floats", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 2, dir: 1, on: "top" }, lock: { level: 0, dir: 1, spill: true, on: "floor" }, floats: { lift: { level: 0, dir: -1 }, stair: { level: 2, dir: 1 }, chain: true, on: "land" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5e5-tide-halls-the-cistern-the-grating-lifted", size: DESKTOP, save: { walker: { x: 420, z: -1956 }, inside: "cistern", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 0, dir: 1, on: "floor" }, lock: { level: 0, dir: 1, spill: true, on: "floor" }, floats: { lift: { level: 0, dir: -1 }, stair: { level: 2, dir: 1 }, chain: true, on: "floor" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5e6-tide-halls-the-cistern-the-window-over-the-top-gallery", size: DESKTOP, save: { walker: { x: 424.5, z: -1966 }, inside: "cistern", tide: { sill: { level: 2, dir: 1, on: "ledge" }, cistern: { level: 2, dir: 1, on: "top" }, lock: { level: 0, dir: 1, spill: true, on: "floor" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5f1-tide-halls-the-deep-chamber-as-one-comes-in", size: DESKTOP, save: { walker: { x: 406.6, z: -2010 }, inside: "deep", tide: { sill: { level: 0, dir: -1, on: "floor" }, cistern: { level: 0, dir: -1, on: "floor" }, lock: { level: 0, dir: 1, spill: true, on: "floor" }, floats: { lift: { level: 0, dir: -1 }, stair: { level: 2, dir: 1 }, chain: true, on: "floor" }, deep: { level: 0, dir: 1, risen: false, on: "floor" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5f2-tide-halls-the-deep-chamber-the-stone-and-the-picture", size: DESKTOP, save: { walker: { x: 411.4, z: -2012.6 }, inside: "deep", tide: { sill: { level: 0, dir: -1, on: "floor" }, cistern: { level: 0, dir: -1, on: "floor" }, lock: { level: 0, dir: 1, spill: true, on: "floor" }, floats: { lift: { level: 0, dir: -1 }, stair: { level: 2, dir: 1 }, chain: true, on: "floor" }, deep: { level: 0, dir: 1, risen: false, on: "floor" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5f3-tide-halls-the-deep-chamber-the-float-gone-up-its-shaft", size: DESKTOP, save: { walker: { x: 414, z: -2013 }, inside: "deep", tide: { sill: { level: 0, dir: -1, on: "floor" }, cistern: { level: 0, dir: -1, on: "floor" }, lock: { level: 0, dir: 1, spill: true, on: "floor" }, floats: { lift: { level: 0, dir: -1 }, stair: { level: 2, dir: 1 }, chain: true, on: "floor" }, deep: { level: 1, dir: 1, risen: false, on: "floor" } }, runes: { lost: { s: "carried" }, slots: [null, null, null, null] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5f4-tide-halls-the-stairs-foot-the-lid-shut-phone", size: PHONE, save: { walker: { x: 421.5, z: -1909.6 }, inside: "tidestair", tide: { sill: { level: 0, dir: -1, on: "floor" }, cistern: { level: 0, dir: -1, on: "floor" }, lock: { level: 0, dir: 1, spill: true, on: "floor" }, floats: { lift: { level: 0, dir: -1 }, stair: { level: 2, dir: 1 }, chain: true, on: "floor" }, deep: { level: 0, dir: 1, risen: false, on: "floor" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5f5-tide-halls-the-stairs-foot-come-up-on-the-float", size: DESKTOP, save: { walker: { x: 424.35, z: -1910.5 }, inside: "tidestair", tide: { sill: { level: 0, dir: -1, on: "floor" }, cistern: { level: 0, dir: -1, on: "floor" }, lock: { level: 0, dir: 1, spill: true, on: "floor" }, floats: { lift: { level: 0, dir: -1 }, stair: { level: 2, dir: 1 }, chain: true, on: "floor" }, deep: { level: 1, dir: 1, risen: true, on: "float" } }, runes: { lost: { s: "carried" }, slots: [null, null, null, null] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  // the word of the Tide Halls stands in the slots, under the sea of the fourth time: the wanderer moves through the water up the
  // avenue (fly: "sail"), once for the picture and once with the motion running, as with the wind's name above
  { name: "5g1-sail-in-the-slots-under-the-sea", size: DESKTOP, fly: "sail", save: { walker: { x: 0, z: 40 }, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5g2-sail-in-motion", size: DESKTOP, fly: "sail", motion: true, shot: false, save: { walker: { x: 0, z: 40 }, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "5g3-the-winds-name-under-the-sea-lifts-nobody", size: DESKTOP, save: { walker: { x: 0, z: 40 }, runes: { lost: { w: "here" }, slots: ["w", "i", "n", "d"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  // His hour above, his copy beneath, and the light on the two sides of the world.
  { name: "5i1-hour-trees", size: DESKTOP, save: { time: "ajal", walker: { x: 0, z: 26 } } },
  { name: "5i2-hour-trees-phone", size: PHONE, save: { time: "ajal", night: true, walker: { x: 0, z: 26 } } },
  { name: "5i3-return-to-cottage", size: DESKTOP, save: { below: true, door: true, walker: { x: 214, z: -27 }, elder: { d: 134, done: true, lantern: true }, lantern: { held: true } } },
  { name: "5i4-return-in-motion", size: PHONE, motion: true, shot: false, save: { below: true, door: true, walker: { x: 214, z: -27 }, elder: { d: 134, done: false }, lantern: { held: true, blue: true } } },
  { name: "5i5-young-cottage", size: DESKTOP, save: { time: "new", walker: { x: 221, z: -35 } } },
  { name: "5i6-new-posts", size: DESKTOP, save: { time: "new", walker: { x: 0, z: -1746 }, night: true } },
  { name: "5i7-dune-crest", size: DESKTOP, save: { walker: { x: 736, z: -987.45 }, hours: { time: "now" }, watch: true } },
  { name: "5i8-pods-at-night", size: PHONE, save: { walker: { x: 756.6, z: -957.6 }, watch: true, night: true, hours: { time: "ahead" } } },
  { name: "6a-shaft-at-night", size: PHONE, save: { night: true, walker: { x: -3, z: -2242.2 }, inside: "well", lantern: { held: true, blue: true } } },
  { name: "6b-mills-in-motion", size: DESKTOP, motion: true, save: { walker: { x: -12, z: -154.65 }, inside: "ruins", ruins: { bowl: true }, lantern: { held: true, blue: true, warm: true } } },
  { name: "6c-grove-at-night", size: PHONE, save: { night: true, walker: { x: 756.6, z: -957.6 }, pointer: true, hours: { dial: true, time: "ahead" }, lantern: { held: true, blue: true, warm: true } } },
  { name: "6d-shoal-in-motion", size: DESKTOP, motion: true, save: { walker: { x: 421.75, z: -1933.7 }, inside: "sill", tide: { sill: { level: 1, dir: 1, on: "floor" } }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "7a-fossil-at-night", size: PHONE, shell: true, save: { walker: { x: 13.77, z: 10 }, night: true, shells: { avenue: true, rock: true, hours: true } } },
  { name: "7b-pearls-by-the-mountain", size: DESKTOP, motion: true, save: { walker: { x: 13.37, z: -1716 }, shells: { avenue: true, rock: true } } },
  { name: "8a-ascending-shoal", size: DESKTOP, rise: true, save: { walker: { x: 0, z: -58 }, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "8b-the-bell-roof", size: DESKTOP, roof: true, save: { inside: "surface", walker: { x: -420, z: -2164.8 }, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "8c-one-note-remembered", size: PHONE, save: { night: true, inside: "surface", song: 1, walker: { x: -420, z: -2174.85 }, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "8d-the-town-awake", size: DESKTOP, save: { inside: "surface", song: 3, night: true, walker: { x: -425.45, z: -2171.95 }, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "8e-the-ship-in-motion", size: PHONE, motion: true, shot: false, save: { inside: "surface", song: 3, walker: { x: -420, z: -2164.8 }, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9a-board-by-the-steps", size: DESKTOP, board: true, save: { inside: "surface", walker: { x: -420, z: -2164.8 }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9a-landing-on-the-whale", size: PHONE, save: { inside: "harbour", night: true, walker: { x: -560, z: -2252 }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9b-the-empty-market", size: DESKTOP, save: { inside: "harbour", walker: { x: -570, z: -2264 }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9b-the-watchers-lane", size: PHONE,  motion: true, shot: false, save: { inside: "harbour", night: true, walker: { x: -560, z: -2271 }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9c-two-travellers", size: DESKTOP, pair: true, save: { inside: "harbour", walker: { x: -560, z: -2256 }, harbour: { scores: 0, trace: { row: 0, side: -1, path: [[0, 0, 0], [-2, -2, 0.4], [-4.25, -4.58, 0.42]] } }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9c-a-falling-span", size: PHONE, save: { inside: "harbour", walker: { x: -560, z: -2268 }, harbour: { scores: 1 }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9c-the-two-towers", size: DESKTOP, save: { night: true, inside: "harbour", walker: { x: -560, z: -2279 }, harbour: { scores: 3 }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9d-sunset", size: DESKTOP, helm: true, save: { inside: "harbour", night: false, walker: { x: -560, z: -2289 }, harbour: { scores: 7, region: 0 }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9d-floating-grove", size: DESKTOP, save: { inside: "harbour", night: false, walker: { x: -560, z: -2252 }, harbour: { scores: 7, region: 1 }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9d-rain", size: PHONE,  motion: true, shot: false, save: { inside: "harbour", night: true, walker: { x: -560, z: -2252 }, harbour: { scores: 7, region: 2 }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9d-stars", size: PHONE, save: { inside: "harbour", night: true, walker: { x: -560, z: -2252 }, harbour: { scores: 7, region: 3 }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9e-the-worlds", size: DESKTOP, dome: true, save: { inside: "orrery", walker: { x: -720, z: -2296 }, harbour: { scores: 7, charts: 15 }, night: false, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9e-one-among-many", size: PHONE, save: { inside: "orrery", walker: { x: -720, z: -2296 }, harbour: { scores: 7, charts: 15, seen: true }, night: true, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9f-the-old-road", size: DESKTOP, homeEcho: true, save: { walker: { x: 8, z: 1.5 }, harbour: { scores: 7, charts: 15, seen: true, gift: true }, night: false, song: 3 } },
  { name: "9f-the-paper-boat", size: PHONE, save: { walker: { x: 8, z: 1.5 }, harbour: { scores: 7, charts: 15, seen: true, gift: true, keeps: 3 }, night: true, song: 3 } },
  { name: "9f-the-lamp-moth", size: PHONE, save: { walker: { x: 25, z: -1721.5 }, night: false, harbour: { scores: 7, charts: 15, seen: true, gift: true, keeps: 2 }, song: 3, runes: { lost: { s: "here", a: "here", l: "here" }, slots: ["s", "a", "i", "l"] }, lantern: { held: false, blue: true, warm: true, planted: { in: "sea", x: -1.2, z: -1661.51, north: true, deep: 0 } }, gate: true, watch: true, dial: true, thirdHand: true, dialHand: true, dialThird: 9, time: "sea" } },
  { name: "9f-the-little-whale", size: DESKTOP, save: { walker: { x: 737, z: -941.5 }, harbour: { scores: 7, charts: 15, seen: true, gift: true, keeps: 7 }, night: true, song: 3 } },
  { name: "6-phone-day", size: PHONE, phone: true, save: { walker: { x: 0, z: 58 } } },
  { name: "7-phone-night", size: PHONE, phone: true, save: { walker: { x: 0, z: 58 }, night: true } },
];

let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error("Playwright is not installed. Run:  npm install  and then  npx playwright install chromium"); process.exit(2); }

const site = await serve();                 // as visitors get it
// the map editor is started with its own server, exactly as start-editor.cmd does on the owner's computer
const EDITOR_PORT = 4100 + Math.floor(Math.random() * 800);
const editor = spawn(process.execPath, [path.join(REPO, "editor", "server.mjs"), "--no-open"], { env: { ...process.env, PORT: String(EDITOR_PORT) }, stdio: ["ignore", "pipe", "inherit"] });
await new Promise((ok, no) => { editor.stdout.once("data", ok); editor.once("exit", () => no(new Error("the editor's server did not start"))); });
const local = { url: `http://localhost:${EDITOR_PORT}`, close: () => editor.kill() };
const browser = await chromium.launch();
const failures = [];
if (SHOTS) fs.mkdirSync(OUT, { recursive: true });

// a view that flies: hold the ground ahead of the walker down until it has flown a stretch. The pointer stays down, so a picture
// taken afterwards shows the wanderer under way. word: the word that must stand in the slots for it ("wind"; under the sea of
// the fourth time "sail"). Answers what went wrong, or nothing
const flight = async (page, word) => {
  const look = () => page.evaluate(async () => {
    const { editorStage: e } = await import("/game/scene.js");
    const at = e.walker.position, seen = at.clone().project(e.camera), picture = e.renderer.domElement.getBoundingClientRect();
    return { x: at.x, z: at.z, left: picture.left + (seen.x + 1) / 2 * picture.width, top: picture.top + (1 - seen.y) / 2 * picture.height, word: e.parts.runes.result.word() };
  });
  const from = await look();
  if (from.word !== word) return `the word "${word}" does not stand in the slots, so the wanderer would only walk`;
  await page.mouse.move(from.left, from.top - FLY.ahead);
  await page.mouse.down();
  for (const until = Date.now() + WAIT; Date.now() < until;) {
    await page.waitForTimeout(200);
    const now = await look();
    if (Math.hypot(now.x - from.x, now.z - from.z) >= FLY.far) return null;
  }
  return `did not fly ${FLY.far} units in ${WAIT / 1000} seconds`;
};

// Enter through the same screen a visitor sees. A look at Controls must leave a fresh game fresh.
const fromTitle = async (page, { name, save, phone, shot, motion, confirm }) => {
  const press = button => phone ? button.tap({ timeout: WAIT }) : button.click({ timeout: WAIT });
  const begin = page.locator("#begin");
  await begin.waitFor({ timeout: WAIT });
  if ((await begin.textContent()).trim() !== (save ? "Continue" : "Begin")) throw Error("wrong title action for this save");
  if (!save) {
    if (await page.locator("#title-new").isVisible()) throw Error("offered to replace a journey that does not exist");
    if (shot) await page.screenshot({ path: path.join(OUT, `${name}-title.png`) });
    if (!motion) {
      await press(page.locator("#title-help"));
      // Check one title for longer than the game's two-second autosave interval.
      if (!phone) await page.waitForTimeout(2100);
      await press(page.getByRole("button", { name: "Back", exact: true }));
    }
    if (await page.evaluate(key => localStorage.getItem(key) !== null, KEY)) throw Error("progress saved before Begin");
  } else if (confirm) {
    await press(page.locator("#title-new"));
    await press(page.getByRole("button", { name: "Cancel", exact: true }));
    if (!await begin.isVisible()) throw Error("cancelling New journey left the menu");
  }
  await press(begin);
  if (!save && motion) await press(page.locator("#skip-scene"));
  await page.locator("#title-screen").waitFor({ state: "hidden", timeout: WAIT });
  if (!save) {
    if (await page.locator("#skip-scene").isVisible()) throw Error("the opening is still playing");
    await page.locator("#action-button").filter({ hasText: "Talk" }).waitFor({ timeout: WAIT });
    const room = await page.evaluate(async () => (await import("./game/scene.js")).debugTools.current().inside);
    if (room !== "sanctum") throw Error(`new journey started in ${room}`);
    if (!phone && !motion) {
      // The place you arrive at must also be a place you can walk back to.
      // In particular, keep the quarry shortcut clear of the block on rollers.
      const blocked = await page.evaluate(async () => {
        const { editorStage: { parts }, debugTools } = await import("./game/scene.js");
        const garden = parts.sanctum.result;
        const stops = { ...parts.pilgrims.result.sites, ...garden.sites, threshold: parts.threshold.result };
        return Object.keys(stops).filter(id => {
          const { step: { x, z }, room } = stops[id];
          const near = 0.45;
          if (room === "sanctum" || garden.sites[id]) {
            return garden.own.some(({ box: b }) => x > b.minX - near && x < b.maxX + near && z > b.minZ - near && z < b.maxZ + near);
          }
          return debugTools.inWay(x, z, near).length > 0;
        });
      });
      if (blocked.length) throw Error("Blocked approach to " + blocked.join(", "));
    }
    if (!motion) {
      if (phone) await press(page.locator("#action-button"));
      else await page.keyboard.press("e");
      const line = page.locator("#speech");
      await line.filter({ hasText: "Little Eclipse" }).waitFor({ timeout: WAIT });
      const first = await line.textContent();
      if (phone) await press(line);
      else await page.keyboard.press("Space");
      if (await line.textContent() === first) throw Error("the first line did not advance");
      await page.keyboard.press("Escape");
      await line.waitFor({ state: "hidden", timeout: WAIT });
      if (!(await page.evaluate(key => JSON.parse(localStorage.getItem(key))?.tales?.fox, KEY))) throw Error("the first encounter did not persist");
    }
  } else if (confirm) {
    const { inside, walker } = await page.evaluate(async () => (await import("./game/scene.js")).debugTools.current());
    if (inside || walker.x !== save.walker.x || walker.z !== save.walker.z) throw Error("cancelling New journey lost the saved position on the plain");
  }
};

const visit = async ({ name, url, size = DESKTOP, save, ready, action, confirm = false, phone = false, socket = false, shot = SHOTS, shell = false, rise = false, roof = false, board = false, pair = false, helm = false, dome = false, homeEcho = false, fly = false, motion = false, inside = "/" }) => {
  const context = await browser.newContext({ viewport: size, hasTouch: phone, reducedMotion: motion ? "no-preference" : "reduce", deviceScaleFactor: 1 });
  if (save !== undefined) await context.addInitScript(([key, value]) => {
    try { value ? localStorage.setItem(key, value) : localStorage.removeItem(key); } catch { /* no storage: a new game */ }
  }, [KEY, save && JSON.stringify({ night: false, ...save })]);
  const page = await context.newPage();
  const found = [];
  page.on("console", m => { if (m.type() === "error") found.push(`error in the console: ${m.text()}`); });
  // once a script has failed the page will never draw: no use waiting for it
  let giveUp;
  const broken = new Promise((_, no) => { giveUp = () => setTimeout(() => no(new Error("a script failed while it was starting")), 500); });
  broken.catch(() => {});
  page.on("pageerror", e => { found.push(`script error: ${e.message}`); giveUp(); });
  page.on("requestfailed", r => found.push(`could not load ${r.url()}`));
  page.on("response", r => { if (r.status() >= 400) found.push(`${r.status()} for ${r.url()}`); });
  page.on("request", r => {
    if (/^(data|blob|about):/.test(r.url())) return;
    if (!r.url().startsWith("http://localhost")) found.push(`asks for something outside the site: ${r.url()}`);
    else if (!new URL(r.url()).pathname.startsWith(inside)) found.push(`asks for ${new URL(r.url()).pathname}, which is not under ${inside}`);
  });
  try {
    await page.goto(url, { waitUntil: "load", timeout: WAIT });
    if (save !== undefined) await Promise.race([fromTitle(page, { name, save, phone, shot, motion, confirm }), broken]);
    if (ready) await Promise.race([page.waitForFunction(ready, null, { timeout: WAIT }), broken]);
    await page.waitForTimeout(SETTLE);
    const grounded = fly && await flight(page, fly === true ? "wind" : fly);   // (fly: true for the wind's name, or the word itself)
    if (grounded) found.push(grounded);
    if (shot) await page.screenshot({ path: path.join(OUT, `${name}.png`) });
    if (save === undefined && await page.locator("#title-screen").isVisible()) found.push("the title covers the editor");
    // At the start of the walk the first traveller can be spoken to either way.
    if (save === null && !motion) {
      if (phone) await page.locator("#action-button").tap();
      else await page.keyboard.press("e");
      const speech = page.locator("#speech");
      await speech.waitFor({ timeout: WAIT });
      if (!(await speech.locator("span").textContent()).trim()) throw Error("the first traveller has no words");
      if (shot) await page.screenshot({ path: path.join(OUT, `${name}-talk.png`) });
    }
    // The nearby exit used to win over this socket. Try both ways
    // with the same button and check that neither takes us outside.
    if (socket) {
      const button = page.locator("#action-button");
      if (await button.locator("span").textContent() !== "Place") throw Error("the exit hides the floor socket");
      await button.click();
      await button.filter({ hasText: "Take" }).waitFor({ timeout: WAIT });
      await page.keyboard.press("e");
      await button.filter({ hasText: "Place" }).waitFor({ timeout: WAIT });
    }
    if (action) {
      const button = page.locator("#action-button"), word = button.locator("span");
      if (action === "none") {
        if (await button.isVisible() || await page.locator("#action-mark").isVisible()) found.push("an action is offered out of reach");
      } else {
        await button.waitFor({ state: "visible", timeout: WAIT });
        if ((await word.textContent()) !== action || !(await page.locator("#action-mark").isVisible())) found.push("wrong or unmarked nearby action");
        const bounds = await button.boundingBox(), legal = await page.locator(".corner").boundingBox();
        if (!bounds || bounds.y < size.height / 2 || bounds.height < 44 || bounds.x + bounds.width > size.width || (legal && bounds.y + bounds.height > legal.y)) found.push("action button misses the lower corner or covers the legal link");
        if (phone) {
          if (await button.locator("kbd").isVisible()) found.push("keyboard hint on a touch screen");
          await button.tap();
        } else {
          await page.keyboard.down("w");
          await page.keyboard.press("e");
          await page.keyboard.up("w");
        }
        // Wait for the real approach and pickup, including the last step after
        // letting go of a direction. The button goes away with the lantern.
        await page.evaluate(async () => { globalThis.actionTest = (await import("./game/scene.js")).debugTools; });
        await page.waitForFunction(() => globalThis.actionTest.current().lantern?.held, null, { timeout: WAIT });
        await button.waitFor({ state: "hidden", timeout: WAIT });
      }
    }
    // A real click can start the walk and the answering bell reveals the boat.
    if (homeEcho) {
      await page.evaluate(async () => { globalThis.homeTest = (await import("./game/scene.js")).editorStage; });
      for (const id of ["avenue-west", "avenue-east"]) {
        const xy = await page.evaluate(id => {
          const e = globalThis.homeTest;
          const m = e.parts.homeechoes.result.targets.get(id).hit;
          const v = m.getWorldPosition(new e.THREE.Vector3()).project(e.camera);
          return [v.x, v.y];
        }, id);
        await page.mouse.click((xy[0] + 1) * size.width / 2, (1 - xy[1]) * size.height / 2);
        await page.waitForFunction(id => {
          const e = globalThis.homeTest;
          return e.walker.position.distanceTo(e.parts.homeechoes.result.targets.get(id).at) < 0.1;
        }, id, { timeout: WAIT });
      }
      await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).harbour.keeps === 1, KEY, { timeout: WAIT });
    }
    // Lift the moon, then exchange it for the sun. The first engraving lights up.
    if (dome) {
      await page.evaluate(async () => { globalThis.domeTest = (await import("./game/scene.js")).editorStage; });
      for (const id of ["orb0", "orb1"]) {
        const xy = await page.evaluate(id => {
          const e = globalThis.domeTest;
          const m = e.parts.orrery.result.meshes.find(o => o.userData.orrery === id);
          const v = m.getWorldPosition(new e.THREE.Vector3()).project(e.camera);
          return [v.x, v.y];
        }, id);
        await page.mouse.click((xy[0] + 1) * size.width / 2, (1 - xy[1]) * size.height / 2);
        // The last step can still be cancelled. Wait for the first planet
        // to be in the air before asking the walker to go to the second.
        await page.waitForFunction(id => {
          const e = globalThis.domeTest, room = e.parts.orrery.result;
          const there = e.walker.position.distanceTo(room.step(id)) < 0.1;
          return there && (id !== "orb0" || room.meshes.some(m => m.userData.orrery === id && m.userData.lifted));
        }, id, { timeout: WAIT });
      }
      await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).harbour.orbs === "0231", KEY, { timeout: WAIT });
    }
    // Even in the still version a turn of the wheel can always call the next sky.
    if (helm) {
      const centre = await page.evaluate(async () => {
        const { editorStage: e } = await import("./game/scene.js");
        const m = e.parts.harbour.result.meshes.find(o => o.userData.port === "helm");
        const v = m.getWorldPosition(new e.THREE.Vector3()).project(e.camera);
        return { x: v.x, y: v.y };
      });
      await page.mouse.click((centre.x + 1) * size.width / 2, (1 - centre.y) * size.height / 2);
      await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).harbour.region === 1, KEY, { timeout: WAIT });
    }
    // The voice is restored from a save. Only the walker needs to cross to the east.
    if (pair) {
      const bell = await page.evaluate(async () => {
        const { editorStage: e } = await import("./game/scene.js");
        const m = e.parts.harbour.result.meshes.find(o => o.userData.port === "bell0e");
        const v = m.getWorldPosition(new e.THREE.Vector3()).project(e.camera);
        return { x: v.x, y: v.y };
      });
      await page.mouse.click((bell.x + 1) * size.width / 2, (1 - bell.y) * size.height / 2);
      await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).harbour.scores === 1, KEY, { timeout: WAIT });
    }
    // The hanging stair must carry a visitor to the new room even with motion off.
    if (board) {
      await page.mouse.click(740, 402);
      await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).inside === "harbour", KEY, { timeout: WAIT });
    }
    // The painted sail beside the bubbles should be as good as the current itself.
    if (rise) {
      const point = await page.evaluate(async () => {
        const { editorStage: e } = await import("./game/scene.js");
        const v = e.parts.upwell.result.sign.getWorldPosition(new e.THREE.Vector3()).project(e.camera);
        return { x: v.x, y: v.y };
      });
      await page.mouse.click((point.x + 1) * size.width / 2, (1 - point.y) * size.height / 2);
      await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).inside === "surface", KEY, { timeout: WAIT });
    }
    // The pool must work even before the first note. Walking into it returns the swimmer outside the current.
    if (roof) {
      const expected = await page.evaluate(async () => {
        const { editorStage } = await import("./game/scene.js");
        const out = editorStage.parts.upwell.result.out;
        return { x: out.x, z: out.z };
      });
      await page.mouse.click(640, 628);
      await page.waitForFunction(({ key, expected }) => {
        const p = JSON.parse(localStorage.getItem(key));
        return p.inside === false && p.time === "sea" && p.song === 0 && Math.hypot(p.walker.x - expected.x, p.walker.z - expected.z) < 1;
      }, { key: KEY, expected }, { timeout: WAIT });
    }
    // This phone view starts by three lit pearls. At night the next stop is the Ring.
    if (shell) {
      await page.mouse.click(144, 489);
      const shore = await page.evaluate(async () => {
        const d = (await import("./game/scene.js")).debugTools;
        return d.places().find(p => p.name === "Fossil shell (hours)");
      });
      await page.waitForFunction(({ key, shore }) => {
        const at = JSON.parse(localStorage.getItem(key)).walker;
        return Math.abs(at.x - shore.x) < 1 && Math.abs(at.z - shore.z + 6) < 1;
      }, { key: KEY, shore }, { timeout: WAIT });
    }
  } catch (e) {
    found.push(`did not start: ${e.message.split("\n")[0]}`);
  }
  await context.close();
  console.log(`${found.length ? "FAILED" : "ok    "}  ${name}`);
  for (const f of new Set(found)) failures.push(`${name}: ${f}`);
};

const gameReady = () => document.body.classList.contains("gl-ready") && !document.body.classList.contains("no-gl") && !!document.querySelector("#stage canvas");
for (const v of VIEWS) await visit({ ...v, url: `${site.url}/`, ready: gameReady });
// on the live site the game answers under a path (liquidbrain.games/nirodha/), beside the start page and the other games.
// There it must ask for nothing outside its own path: a file named from the root ("/game/x.js") would be the start page's
await visit({ name: "0-under-its-path", url: `${site.url}/${GAME}/`, ready: gameReady, inside: `/${GAME}/`, save: null, motion: true, shot: false });
// the editor runs the real scene: if a change to the scene breaks it, this is where it shows
// (and it must have the field that raises and lowers a thing in the air, the island: the owner moves it there)
await visit({ name: "8-map-editor", url: `${local.url}/editor/`, ready: () => document.querySelector("#ed-list")?.children.length > 0 && !document.querySelector("#ed-fail")?.textContent.trim() && !!document.querySelector("canvas") && !!document.querySelector("#f-y") });

await browser.close();
await site.close();
await local.close();

if (failures.length) {
  console.error(`\nGame start check: ${failures.length} problem${failures.length > 1 ? "s" : ""}\n\n- ${failures.join("\n- ")}\n`);
  process.exit(1);
}
console.log(`\nGame start check passed.${SHOTS ? ` Pictures are in tools/shots/.` : ""}`);
