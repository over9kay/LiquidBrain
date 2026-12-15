/* ------------------------------------------------------------------
   PROGRESS — what the game remembers between visits.

   Saved in the browser (localStorage), so it survives reloads and
   closing the browser, on this device only.

   walker    { x, z, h }  where the figure stands; h: how high, only up on the island in the sky, where one floor lies under another
   bunny     { x, z, state }  "sit" or "gone" (it went into the trunk)
   night     true while it is night (the planet in the sky switches it). A new game begins at night
   flower    { x, z, bloomed }  the flower near the start, and whether it blooms again
   lantern   { held, blue, warm, planted }  held: true once the lantern on its staff has been picked up; blue: it holds the torch's
             blue flame; warm: it holds the warm flame of the Lamp Well's hearth too (world/hearth.js); planted: { in, x, z, north, deep } while it stands in a floor ring of the Lamp Well (in: the
             room, as `inside` names it; deep: how far its staff has gone down into the ring), and held is false then
   key       true once the key south of the start has been found
   door      true once the cottage's door has been unlocked
   elder     { d, done, lantern, watch, runes, flies }  the wanderer's copy that comes out of the cottage (the name is from when he
             was an old man; it stays so that older saved games still load): how far along his way he is, whether he has gone
             into the mountain, and what the wanderer had when it unlocked the door, which he has too: the lantern, the watch
             on the bedroll, the lost runestones it carried (by name), and whether it was flying
   gate      true once the door in the mountain stands open
   watch     true once the pocket watch has been taken out of the hollow trunk (it hangs on the bedroll)
   inside    the room the walker is in: "rock" (the room behind the door in the mountain; a game saved before the cottage
             had a room keeps true for it), "house" (inside the cottage), "attic" (up its stairs), "passage" (the dark way
             behind the blue torch), "far" (the quarry on the far side), "foot", "well", "gap", "rings", "slab" or "mid" (the Lamp
             Well under it: the foot of its stair, its top gallery, the east wing's three rooms, the well's lower gallery),
             "arch", "cell", "figure", "frames" or "low" (its west wing: the room with the arch, the cell behind its wall,
             the figure in the wall, the long wall; and the well's low gallery), "ruins" (up on the island in the sky),
             "surface" (the bell roof above the fourth time), "harbour" (the town carried by the whale),
             "orrery" (its observatory), or false out on the plain
   dial      true once the pocket watch has been set into the dial in that room: the dial's two hands can be turned
   time      the time the dial is set to, and so the time the plain is in: "now", "new" (when the avenue was new), "sea"
             (far ahead, the sea over the plain: only with the third hand, dialHand below), or "ajal" (his hour: the
             hour it really is, which makes his cloak on the plain underneath cloth)
   dialHand  true once the third hand from the Ring of Hours has been set into that dial: it has a third hand of light,
             and with all three hands set the dial reaches a fourth time, "sea" (far ahead, the sea over the plain).
             A game saved before there was such a hand reads it as not so
   dialThird the mark that third hand stands on (0 to 11, 0 = straight up); absent: straight up
   below     true while the walker is on the plain underneath, down the steps of the door in the ground
   runes     { lost, slots }  the runestones: where each lost one is ({ d, a2, s }: "sand", "carried" on the bedroll, or
             "here" at the front stone), and which stone sits in each of the front stone's four slots, top to bottom
             (its letter, "a2" for the second a, null: empty)
   cellar    { open }  set once Ajal's name has been spelled in the slots: he is gone, and a wooden door lies in the
             ground where he stood; open: true once it has been opened. null again once his name has been spelled
             there from the bottom up: he is back, and the door is gone
   windows   how far the chain of stone windows down the road has come (world/windows.js): 0 nothing yet, 1 the first
             window has answered (its light went to the second stone), 2 the second has, 3 the door in the third is open
   panes     how many of the four windows in the room behind that door are open (world/stoneroom.js), 0 to 4; at 4 the
             way out of it is open again
   well      { gap, rings, bars, slab, turned, ladder, bar, figure, rail, frame, lift, beam, hands, stair, bowl, lamp, out }  the Lamp Well under the quarry:
             what has been opened there for good.
             gap: true once the stone bridge over the first gap is out (world/firstgap.js); rings: the same in the room of
             the two rings, and bars: its door's bars are down (world/tworings.js); slab: the stone bridge in the last
             room is out, and turned: the slab on its pivot stands broadside just now (world/turnslab.js); ladder: the
             ladder between the well's two galleries has been let down (world/lampwell.js); bar: the bar of the real
             door behind the arch has been lifted (world/wallarch.js); figure: the figure in the wall is a doorway
             (world/wallfigure.js); rail: the stop the arch on its rail stands at just now (0 to 2), and frame: the
             third frame on the long wall is a doorway (world/longwall.js); lift: where the well's lift basket hangs
             ("low" or "top") once it has been ridden; until then it hangs at the low gallery (world/lampwell.js);
             beam: on which side the arm in the beam room holds its plate ("s" or "n"; world/turnbeam.js); hands: the
             stone bridge in the room of the two hands is out (world/twohands.js); stair: the stair in the well's
             wall has been climbed; bowl: the bowl on the well's floor burns; lamp: the Great Lamp burns, and with it
             every way in the temple is open for good (world/lampwell.js); out: the slab west of the blue torch has been
             opened from inside, at the head of the long stair (world/longstair.js): the way out, and from then on a way in
   ruins     { bowl, east, west, trap, lift1, lift2, gate, court }  the Wind Ruins, the island in the sky. bowl: the bowl under the
             island burns, and its warm air carries whoever steps to it up to the island (world/island.js); east, west:
             the great vane on the outermost stone of that side has been turned into the wind (world/windvane.js); trap:
             the trapdoor in the court of winds has been opened from below, and is a way down from then on
             (world/chainwalk.js); lift1, lift2: the bowl on the second and on the fourth stone of the weather stairs
             burns, and its warm air carries up to the next stone (world/weatherstairs.js); gate: the gate in the
             court of winds has opened and the lid is off the court's bowl (both vanes turned, and the wanderer came
             into the court); court: that bowl burns, and its warm air carries up the shaft inside the drum to the
             high terrace (world/windcourt.js, world/winddome.js)
   pointer   the pointer of a sundial has been taken from the last standing rib under the dome of the Wind Ruins
             (world/windring.js): it is carried on the bedroll, a tool for the temple that comes after
   hours     { dial, time, grille, pod, seed, bridge, bar, top, up, dry, under }  the Ring of Hours, the great round far in the north-east
             (world/hourring.js). dial: the name of the sundial the pointer stands in just now ("gate", "orchard", "tower" or "hall",
             world/hourdial.js; a game saved earlier says true for the one before the gate), or null while it is on the
             bedroll; time: the time that place is in: "then" (long ago, the garden), "now" (under sand) or "ahead" (far
             ahead, the grove); grille: the orchard's grille has been unlatched from inside (world/hourorchard.js); pod: a
             seed pod from the orchard's tall tree is carried; seed: it has been set into the bed by the pool
             (world/hourseed.js); bridge: the tower's drawbridge has been let down from inside, long ago
             (world/hourtower.js); bar: the bar of the doors of the hall of marks has been lifted from inside, long ago
             (world/hourhall.js); top: the tower's top door has been opened by its four signs, long ago; up: the
             wanderer is up in the hour chamber, the tower's open top (world/hourtower.js); dry: the pool has been
             drained by the sluice wheel in the water house, long ago (world/hourwater.js); under: the wanderer is in
             the room under the tower, behind its lowest door (world/hourunder.js). A game saved before one of these
             was there reads it as not so. null: nothing has been done there yet, and it is now
   thirdHand the third hand has been taken from the great dial in that tower's hour chamber: it is carried across the
             bedroll, a tool for what comes after the three temples
   tales     the sanctum, four encounters, knots on the wind, the river crossing, the thread and the roads home (tales.js)
   harbour   paired mechanisms in the town, and the walk the last stone heard, current sky, four glass charts,
             the order of the four little worlds, the gift of the rabbit and three home duets
   song      how many bells of the surface tune have sounded in order. At three, the whale is awake for good
   shells    the fossil shells heard on the plain, by name (avenue, rock and hours). null until the first is touched
   tide      the Tide Halls under the sea's bed, { sill, cistern, lock, floats, deep }: for each hall { level, dir, on }: at which
             of its levels the water stands (0 low, 1 half, 2 high), which way the tide wheel last sent it (1 up,
             -1 down), and where in the hall the wanderer stood when the game was left ("floor" or "float", in the
             Sill and the Lock "ledge", in the Cistern "mid" or "top" for its galleries; world/tidesill.js,
             tidecistern.js, tidelock.js). The Lock also keeps gate (the gate between its chambers is open) and
             spill (the spill at its end runs, for good: the Cistern's water reaches high). The Float Stair
             (floats; world/tidefloats.js) has two waters, so it keeps { lift: { level, dir }, stair: { level,
             dir }, chain, on }: its first chamber's water (0 low, 1 level with the weir), its second
             chamber's (0 low, 1 level with the weir, 2 the floats lie as a stair), chain (the windlass at
             its end is turned, for good: the grating in the Cistern's basin stands lifted), and on: "floor",
             "float", "weir", "row" (on the floats of the stair) or "land" (on the landing).
             The deep chamber (deep; world/tidedeep.js) keeps { level, dir, risen, on }: its water (0 low, 1
             high: its float is up in its shaft, at the foot of the stair down), risen (the float has carried
             the wanderer up once: the lid at the stair's foot stands open, for good), and on: "floor" or
             "float".
             null: nothing has been turned there yet, the water is low
             (a lantern set down in the ring before the stair in the sea's bed is saved as lantern.planted with
             in: "sea": it stands out on the plain of the fourth time, in no room)
   embraces  how often Ajal's embrace has been taken (0 to 3): so many boughs of the dry tree are in leaf.
   cloaks    how often a wanderer has put on Ajal's empty cloak on the plain underneath: from the first time on, the one under
             the dry tree wears a red scarf. It and embraces are the two things a new game keeps from the games before it
   distance  units walked in total (WALK_SPEED is 3.3 units per second)
   playtime  seconds of in-game time (only counts while the page is open)

   distance and playtime are never shown. They are here for later
   mechanics: import { progress } from "./progress.js" and read them.
------------------------------------------------------------------- */
import { readTales } from "./tales.js";
import { goodTrail } from "./world/memory.js";

const KEY = "liquidbrain.progress.v1";
const RESET_WORD = "reset";   // liquidbrain.games/?reset forgets the saved game before it loads (see below)

const fresh = () => ({ walker: null, tales: readTales(), bunny: null, night: true, flower: null, lantern: null, key: false, door: false, elder: null, gate: false, watch: false, inside: false, dial: false, dialHand: false, dialThird: 0, time: "now", below: false, runes: null, cellar: null, windows: 0, panes: 0, well: null, ruins: null, pointer: false, thirdHand: false, hours: null, tide: null, shells: null, song: 0, harbour: { scores: 0, trace: null, region: 0, charts: 0, orbs: "2031", seen: false, gift: false, keeps: 0 }, embraces: 0, cloaks: 0, distance: 0, playtime: 0 });

/* start over from nothing, as on a very first visit: everything is forgotten, the tree's leaves and the red scarf too.
   Used by the three-finger hold on a touch screen (reset.js), the debug window, and the ?reset link below */
export const reset = () => {
  try { localStorage.removeItem(KEY); } catch { /* nothing to remove */ }
};

/* the hidden way to start over on any device: open the site with ?reset at the end of its address. The game forgets what
   it saved before it loads anything, and the word is taken out of the address again, so a reload (or a bookmark made
   afterwards) does not start over a second time. No question is asked: typing the address is asking */
const resetAsked = () => {
  try {
    const url = new URL(location.href);
    if (!url.searchParams.has(RESET_WORD)) return false;
    url.searchParams.delete(RESET_WORD);
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    return true;
  } catch {
    return false;   // no address to read (not a page): nothing was asked
  }
};
if (resetAsked()) reset();

const load = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const p = { ...fresh(), ...JSON.parse(raw) };
    p.tales = readTales(p.tales);
    if (!Number.isFinite(p.distance) || p.distance < 0) p.distance = 0;
    if (!Number.isFinite(p.playtime) || p.playtime < 0) p.playtime = 0;
    if (!Number.isInteger(p.song) || p.song < 0 || p.song > 3) p.song = 0;
    const h = p.harbour = { ...fresh().harbour, ...p.harbour };
    if (!Number.isInteger(h.scores) || h.scores < 0 || h.scores > 7) h.scores = 0;
    if (!Number.isInteger(h.region) || h.region < 0 || h.region > 3) h.region = 0;
    if (!Number.isInteger(h.charts) || h.charts < 0 || h.charts > 15) h.charts = 0;
    if (typeof h.orbs !== "string" || h.orbs.length !== 4 || h.orbs.split("").sort().join("") !== "0123") h.orbs = "2031";
    h.seen = h.seen === true || h.orbs === "0123";
    if (h.seen) h.orbs = "0123";
    h.gift = h.seen && h.gift === true;
    if (!Number.isInteger(h.keeps) || h.keeps < 0 || h.keeps > 7) h.keeps = 0;
    const r = h.trace;
    if (!r || ![0, 1, 2].includes(r.row) || ![-1, 1].includes(r.side) || (r.row === 1 && r.side === 1) || !goodTrail(r.path)) h.trace = null;
    return p;
  } catch {
    return fresh();
  }
};

export const progress = load();
export const returning = progress.walker !== null;

export const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch { /* private mode or storage off: play on without saving */ }
};


/* an ending ends a game: everything is forgotten except what `keep` holds (how often the embrace was taken, and the cloak put on) */
export const restart = (keep) => {
  try { localStorage.setItem(KEY, JSON.stringify(keep)); } catch { /* nothing to keep it in: the next game starts from nothing */ }
};
