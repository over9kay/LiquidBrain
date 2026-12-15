/* ------------------------------------------------------------------
   HOMEPAGE SCENE — the inked plain at dusk, as a place you can walk.
   Click the ground to walk there, or steer with W A S D; on a phone a
   held finger shows a small stick to steer with. Stones light up under the pointer,
   the planet in the sky switches between day and night, and a wilted
   flower near the start blooms again when you visit it. A lantern on a
   staff can be picked up; by its light, at night, a key is found south
   of the start, where the lens does not look, beside a plate that shows
   a house. It unlocks the cottage, and who comes out of it is the
   wanderer itself, as it stood at the door; he goes to the mountain.
   In the hollow trunk the rabbit runs to, a pocket watch is found.
   Behind the door in the rock is a dark room with a dial on its wall;
   the watch belongs in it. Once it is in, the dial has two hands of
   light that can be turned, and where they stand is a time: outside
   the door, the plain is then as it was at that time. The first other
   time is the one when the avenue was new; a small dial cut into the
   foot of the third tall stone tells how to set the hands for it.
   One of the front stones has four slots for the
   runestones that stand before it; spell the wind's name there and the
   wanderer flies instead of walking, for as long as the word stands:
   it spreads its cloak like the sail of a hang glider and is carried
   low over the sand, faster the longer it flies.
   Spell Ajal's name there and he is gone from under his tree; a wooden
   door lies in the ground where he stood. Spell it from the bottom up
   and he is back, and the door is gone. The open door's steps lead
   down to a second plain underneath the first: the same plain turned
   over, dark where the other is pale, with the underside of the plain
   above for a sky.
   Once its copy has come out, the cottage can be gone into: inside is
   a room with a stove, a table and a lamp, and the l lies on its rug.
   Its stairs lead up to an attic, where a figure all black stands in
   the mirror and does whatever the wanderer does.
   Three stones down the road open windows in turn, and a light flies
   from each to the next; the third opens a door into a room with four
   windows, which shuts behind the wanderer until all four are open.
   Behind the blue torch the cleft goes on into the mountain: a long
   dark passage. The deeper in, the darker it gets and the louder the
   whispers, until the wanderer passes out and wakes before the torch
   at another hour. A cold lantern carried to the torch by day catches
   its blue flame, and that light keeps the dark back all the way to
   the hall at the passage's end.
   Every door is gone through by clicking it, or by walking into it.
   An island of ruins hangs in the sky over the avenue, in view from
   the first picture; a cold stone bowl stands under it, and west of
   the torch a slab is set into the rock, shut: it is the way out of
   the first of the temples to come, and opens from inside.
   In the quarry on the far side of the mountain a stair goes down
   into the ground, to the first of them: the Lamp Well. A door there
   shows only in the lantern's light; behind it a great shaft opens,
   and in its east wing the lantern is set down in a ring in the floor
   so that a shadow it throws lies still, and carries over a gap. The
   wing's three rooms end on the well's lower gallery, where a ladder
   is let down: from then on the two galleries are one climb apart.
   From the lower gallery the west wing leads on: there a shadow on a
   wall is a door, the wanderer's own shadow is a key, and the last
   room ends on the low gallery, where a lift basket rises to the top.
   From the low gallery the north wing leads on: there the shadows
   turn. An arm carries the lantern round a pillar, and the pillar's
   shadow bridges the pit on the other side; then a stone turns by
   itself, and the moment to cross must be caught. The wing ends on
   the well's floor, and a stair in the shaft's wall leads back up.
   Under that floor burns the one flame that never went out. The
   lantern takes it and lights the bowl on the floor; the bowl's warm
   air lifts the wanderer up the shaft, where it lights the Great
   Lamp. The lamp's shadows stay, so every way in the temple is open
   for good, and its light throws a doorway on the top gallery: a
   long stair leads from there up to the slab west of the torch,
   which opens. From then on a warm light burns on the peak.
   The warm flame also lights the bowl under the island. Its warm air
   carries the wanderer up in one wide slow turn, to a stair that
   hangs from the island's tip. Up there it flies, whatever stands in
   the slots below: a tall obelisk holds the wind's name whole. Over
   empty air a flier sinks; sunk too far, it glides down to the bowl.
   In the island's middle lies the court of winds, before the dome's
   shut gate. East of it five small stones step away over the air:
   only a gust carries a flier from one to the next. On the last
   stands a great vane, which swings into the wind when the wanderer
   comes to it; its mark in the court's floor shines from then on.
   From that stone a long stair of slabs hangs on chains: the way
   back, out of the wind, under the stones and under the island to a
   stairwell, and up through a trapdoor into the court.

   This file is the game: it builds the world part by part, and holds
   the rules of play: what a click does, the notes, Ajal's
   embrace, when day turns to night, saving, and the loop that runs
   it all. What it builds with lives beside it:
     kit.js      the renderer, the pen, colours, helpers, sun and shadows, part()
     lens.js     the camera that follows the walker
     walker.js   the figure you walk with
     walking.js  how it finds its way
     steer.js    the keys and the touch stick that steer it by hand
     reset.js    the three fingers held on a touch screen that ask whether to start over
     sounds.js   the small noises: steps, stone on stone, the torch
   The parts of the world each have a file of their own in world/: sky.js,
   stones.js, ground.js, mountain.js, cottage.js, ajal.js, rabbit.js, flower.js, air.js, flora.js,
   lantern.js, key.js, keyplate.js, copy.js, windows.js, stoneroom.js, room.js, house.js, attic.js, passage.js, farside.js, island.js (with windcourt.js, windvane.js and chainwalk.js), lampdoor.js, lampwell.js, firstgap.js, tworings.js, turnslab.js (and lampkit.js, what those five share), flameclue.js, runes.js, runeclues.js, timeclue.js, trapdoor.js, underside.js, wake.js, sea.js, seagrass.js, seastair.js, tidestair.js, tidesill.js, tidecistern.js, tidelock.js, tidefloats.js, tidedeep.js (and tidekit.js, what those six share).
------------------------------------------------------------------- */
import { THREE, WORLD, TIMES, isHisHour, stage, reduceMotion, renderer, pen, nearClip, tinted, sinking, casters, lanternCasters, lanternShadeCut, scene, camera, tint, inkLine, lines, circleSegs,
  SHADE_INK, SHADOW_FILL, sunAt, placed, kit, editorStage, parts, build, part, smooth, daylight, setNight, setSun, wind, setWind } from "./kit.js";
import { sounds } from "./sounds.js";
import { LENS, lens, look, resize as fitLens, follow, zoomBy, comeClose, lookDown, lookAside } from "./lens.js";
import { makeWalker } from "./walker.js";
import { makeTitle } from "./title.js";
import { makeSanctum, makeThreshold } from "./world/sanctum.js";
import { makePilgrims } from "./world/pilgrims.js";
import { makeEncounter } from "./encounter.js";
import { NAMES, ALL, RIBBONS, hasGift, speak, tie, readStone } from "./tales.js";
import { makeActions } from "./actions.js";
import { makeSteer } from "./steer.js";
import { makeUnravel } from "./unravel.js";
import { R, WALK_SPEED, CAP_SPEED, swiftness, rushOf, makeWalking } from "./walking.js";
import { layout } from "./layout.js";
import { progress, returning, save, restart, reset } from "./progress.js";
import { makeReset } from "./reset.js";
import { makeSky } from "./world/sky.js";
import { makeHomeEchoes } from "./world/homeechoes.js";
import { makeShells } from "./world/shells.js";
import { GAP } from "./world/echostones.js";
import { makeOrrery } from "./world/orrery.js";
import { makeHarbour } from "./world/harbour.js";
import { makeSurface, MELODY } from "./world/surface.js";
import { makeUpwell } from "./world/upwell.js";
import { makeSea } from "./world/sea.js";
import { makeSeaGrass } from "./world/seagrass.js";
import { makeSeaStair } from "./world/seastair.js";
import { makeTideStair } from "./world/tidestair.js";
import { makeTideSill } from "./world/tidesill.js";
import { makeTideCistern } from "./world/tidecistern.js";
import { makeTideLock } from "./world/tidelock.js";
import { makeTideFloats } from "./world/tidefloats.js";
import { makeTideDeep } from "./world/tidedeep.js";
import { makeStones } from "./world/stones.js";
import { makeGround } from "./world/ground.js";
import { makeMountain } from "./world/mountain.js";
import { makeCottage } from "./world/cottage.js";
import { makeAjal } from "./world/ajal.js";
import { makeHourTrees } from "./world/hourtrees.js";
import { makeRabbitAndTree } from "./world/rabbit.js";
import { makeFlower } from "./world/flower.js";
import { makeAir } from "./world/air.js";
import { makeLantern } from "./world/lantern.js";
import { makeKey } from "./world/key.js";
import { makeClue } from "./world/clue.js";
import { makeKeyPlate } from "./world/keyplate.js";
import { makeCopy } from "./world/copy.js";
import { makeWindows } from "./world/windows.js";
import { makeStoneRoom } from "./world/stoneroom.js";
import { makeFarSide } from "./world/farside.js";
import { makeIsland } from "./world/island.js";
import { RING } from "./world/lampkit.js";
import { makeLampDoor } from "./world/lampdoor.js";
import { makeLampWell } from "./world/lampwell.js";
import { makeTwoRings } from "./world/tworings.js";
import { makeTurnSlab } from "./world/turnslab.js";
import { makeWallArch } from "./world/wallarch.js";
import { makeWallFigure } from "./world/wallfigure.js";
import { makeLongWall } from "./world/longwall.js";
import { makeTurnBeam } from "./world/turnbeam.js";
import { makeTwoHands } from "./world/twohands.js";
import { makeHearth } from "./world/hearth.js";
import { makeLongStair } from "./world/longstair.js";
import { makeClueBowl } from "./world/cluebowl.js";
import { makeHourRing } from "./world/hourring.js";
import { makeFirstGap } from "./world/firstgap.js";
import { makeFlora } from "./world/flora.js";
import { makeRoom } from "./world/room.js";
import { makeHouse } from "./world/house.js";
import { makeAttic } from "./world/attic.js";
import { makePassage } from "./world/passage.js";
import { makeFlameClue } from "./world/flameclue.js";
import { makeRunes } from "./world/runes.js";
import { makeObelisk } from "./world/obelisk.js";
import { makeRuneClues } from "./world/runeclues.js";
import { makeTimeClue } from "./world/timeclue.js";
import { makeTrapdoor } from "./world/trapdoor.js";
import { makeUnderside } from "./world/underside.js";
import { makeCloak } from "./world/cloak.js";
import { makeWake } from "./world/wake.js";

let title = null;   // the world clock waits for Begin or Continue
const tag = document.getElementById("tag");
const hint = document.getElementById("hint");
const touch = matchMedia("(pointer: coarse)").matches;
if (touch) hint.textContent = "Hold a finger down to walk.";
if (returning) hint.classList.add("gone"); // you have been here before

/* ---------- the parts of the world, each in a file of its own, each built through part() (kit.js) ---------- */
const sky = part("sky", "Sky", makeSky);                         // sky.js: the planet, its ring, the clouds, the stars
const sea = part("sea", "Sky", makeSea);                         // sea.js: the water's surface overhead and its net of light on the ground, in the fourth time
const avenue = part("stones", "Stones", makeStones);             // stones.js: the avenue of stones
const newAvenue = part("newstones", "Stones", makeStones, () => ({ whole: true, like: avenue }));   // stones.js once more: the avenue as it was when it was new, drawn only in that time ("the times" below)
let time = TIMES[progress.time] ? progress.time : "now";   // the time the plain is in ("the times" below); a game saved before there were times is in now
let below = !!progress.below && !editorStage.frame;   // the wanderer is on the plain underneath ("the plain underneath" below)
const rows = () => (below || time === "new" ? newAvenue : avenue);   // the avenue that stands here: underneath it is whole too
const land = part("ground", "Ground", makeGround, () => ({ avenueEnd: avenue.endZ }));   // ground.js: the plain they stand on
const mountain = part("mountain", "Mountain", makeMountain);     // mountain.js: the mountain in the north, its gate and its torch
const cottage = part("cottage", "Places", makeCottage);          // cottage.js
const south = part("ajal", "Places", makeAjal);   // ajal.js: the dry tree in the south and who waits under it
const { dryTree, ajal, at: AJAL } = south;

// air.js: what the wind carries: dust, fog, the wind's own lines, and the motes that rise around what glows
const air = part("air", "Air", makeAir, () => ({ lamps: () => [...rows().lamps, ...mountain.lamps] }));

/* ---------- the walker (walker.js) ---------- */
const { wanderer, walker, walkerShells, walkerShadow, walkerLampShadow, lampFrame } = makeWalker();
const fresh = !progress.walker;   // a new game: resize() puts the walker at the lens's start
walker.position.set(0, 0, LENS.wide.start);
if (progress.walker && Number.isFinite(progress.walker.x) && Number.isFinite(progress.walker.z)) walker.position.set(progress.walker.x, 0, progress.walker.z);
wanderer.update(0, 0, false, 0, 0, 0, wind);
const wake = part("wake", "Air", makeWake, () => ({ walker }));   // wake.js: the sand it kicks up when it flies, and the air it cuts through at great speed

/* ---------- the white rabbit and its tree (rabbit.js) ---------- */
const { tree, bunny, move: moveBunny, frame: trunkFrame, hide: hideBunny } = part("rabbit", "Places", makeRabbitAndTree);
if (progress.watch && !progress.dial) wanderer.watch(true);   // found in a game before: it hangs on the bedroll, unless it is in the dial by now
if (progress.pointer && !(progress.hours && progress.hours.dial)) wanderer.pointer(true);   // …and so does the sundial's pointer from the Wind Ruins, except while it stands in a sundial of the Ring of Hours
if (progress.hours && progress.hours.pod) wanderer.pod(true);   // …and a seed pod from the orchard there
if (progress.thirdHand && !progress.dialHand) wanderer.thirdHand(true);                    // …and the third hand from the hour chamber of its tower, until it is in the dial in the rock

/* ---------- the lantern on its staff, the key it shows with the plate beside it, and the wanderer's copy the key lets out (lantern.js, key.js, keyplate.js, copy.js) ---------- */
const lantern = part("lantern", "Places", makeLantern);
lantern.carriedBy(wanderer.model);   // a game in which it was taken before picks it up again
const key = part("key", "Places", makeKey, () => ({ cottage, lantern }));
lantern.key(key.taken() && !cottage.unlocked());   // found and not yet used: it hangs on the staff
const keyPlate = part("keyplate", "Places", makeKeyPlate, () => ({ lantern }));   // keyplate.js: the plate beside the key that shows what it is for
const clue = part("clue", "Places", makeClue, () => ({ lantern }));   // clue.js: an old stone whose carving shows only in the lantern's light

/* ---------- the small obelisk that holds the w (obelisk.js); the runestones themselves are built further down ---------- */
const obelisk = part("obelisk", "Places", makeObelisk);
const trapdoor = part("trapdoor", "Places", makeTrapdoor, () => ({ at: AJAL }));   // trapdoor.js: the door in the ground where Ajal stood, once his name is spelled
const treeMid = () => ({ x: (dryTree.box.minX + dryTree.box.maxX) / 2, z: (dryTree.box.minZ + dryTree.box.maxZ) / 2 });   // where the dry tree's trunk stands
const under = part("underside", "Underneath", makeUnderside, () => ({ avenue, door: trapdoor.at, tree: treeMid() }));
const cloak = part("cloak", "Underneath", makeCloak, () => ({ tree: treeMid() }));   // cloak.js: Ajal's empty cloak under the roots on the plain underneath, and his face beside it   // underside.js: what is overhead on the plain underneath, and the stairs down to it
const timeClue = part("timeclue", "Places", makeTimeClue, () => ({ avenue, lantern }));   // timeclue.js: a small dial at the foot of a front stone, seen by lantern light: how to set the great dial for another time
const runeClues = part("runeclues", "Places", makeRuneClues, () => ({ lantern, torch: mountain.lamps[0].at }));
const flameClue = part("flameclue", "Places", makeFlameClue, () => ({ torch: mountain.lamps[0].at }));   // flameclue.js: a plate by the torch whose picture shows how the lantern is lit at its flame

/* ---------- the wilted flower near the start (flower.js) ---------- */
const flower = part("flower", "Places", makeFlower);
const flora = part("flora", "Plants", makeFlora);   // flora.js: trees, cactus, ferns, grass and flowers in a few clusters
const homeEchoes = part("homeechoes", "Echoes on the plain", makeHomeEchoes);
const shells = part("shells", "Places", makeShells);   // three fossil shells on the plain
const seaStair = part("seastair", "Places", makeSeaStair, () => ({ gate: mountain.gate }));   // seastair.js: the head of the stair in the sea's bed and the paved way to it, in the fourth time
const seaGrass = part("seagrass", "Plants", makeSeaGrass, () => ({ boxes: [...avenue.obstacles, tree, ...cottage.blocks, dryTree].map(o => o.box),
  curtains: [{ x: mountain.gate.x, z: -WORLD + 0.15, wide: 5.2, tall: [3.5, 8] }, { x: mountain.slab.x, z: -WORLD + 1.1, wide: 4.6, tall: [3, 6] }] }));   // seagrass.js: the sea grass at the feet of the stones, the cottage and the trees, in the fourth time
const room = part("room", "Places", makeRoom, () => ({ door: mountain.door, lantern }));   // room.js: what lies behind the door in the rock
const house = part("house", "Places", makeHouse, () => ({ cottage }));   // house.js: the inside of the cottage
const attic = part("attic", "Places", makeAttic, () => ({ house, walker }));   // attic.js: up the cottage's stairs, the attic with the mirror
const passage = part("passage", "Places", makePassage, () => ({ gate: mountain.gate, lantern }));   // passage.js: the dark way behind the blue torch, and the hall at its end
// tidedeep.js: the deep chamber of the Tide Halls, the temple's last hall. It is made here, before the runestones, because
// one of them lies in it; the other halls follow further down ("the Tide Halls"). ride: its float carries the wanderer up
// its shaft ("the float in the shaft" below)
const tideDeep = part("tidedeep", "The Tide Halls", makeTideDeep, () => ({ gate: mountain.gate, ride: (up) => buoy(up) }));
// the rooms that can be gone into, by the name the saved game keeps for each, and the part that draws it
const ROOMS = { rock: { room, part: "room" }, house: { room: house, part: "house" }, attic: { room: attic, part: "attic", under: "house" }, passage: { room: passage, part: "passage" } };

/* ---------- the runestones and the slots for them in a front stone, and the plates that tell their word (runes.js, runeclues.js).
   The lost ones lie in the obelisk, by the flower, in the room, in the cottage and in the deep chamber of the Tide Halls, so these come after those ---------- */
const runes = part("runes", "Places", makeRunes, () => ({ avenue, clue, obelisk, flower, room, house, deep: tideDeep }));
runes.carriedBy(wanderer.model);   // a game in which a lost runestone was picked up carries it again
if (trapdoor.shown() && runes.word() !== "laja") ajal.leave();   // a game in which his name was spelled before: he is gone (unless it stands there from the bottom up: that calls him back, "the rune stone" below)
// copy.js: who comes out of the cottage is the wanderer as it stands at the door, with what it carries just then; he goes round the plants too
const copy = part("copy", "The wanderer's copy", makeCopy, () => ({ cottage, door: mountain.door, runes, obstacles: [...avenue.obstacles, tree, cottage, dryTree, ajal, clue, keyPlate, ...runeClues.obstacles, ...flora.obstacles],
  carrying: () => ({ lantern: lantern.held(), watch: hasWatch && !room.hasWatch(), runes: runes.carried(), flies: runes.word() === "wind" }) }));
const windows = part("windows", "Places", makeWindows, () => ({ avenue }));   // windows.js: three stones down the road with a window or a door in them, and the light that flies between them ("the stone windows" below)
const stoneRoom = part("stoneroom", "Places", makeStoneRoom, () => ({ door: windows.door }));   // stoneroom.js: the room behind the door in the third stone, with its four windows
ROOMS.stone = { room: stoneRoom, part: "stoneroom" };
const farSide = part("farside", "Places", makeFarSide, () => ({ hall: passage.opening.at }));   // farside.js: the quarry on the far side of the mountain, out through the hall's far opening
ROOMS.far = { room: farSide, part: "farside", under: "passage" };   // going back from there is going into the hall
/* ---------- the temple garden and the four roads that lead back to it ---------- */
const sanctum = part("sanctum", "Four roads home", makeSanctum);
const threshold = part("threshold", "Four roads home", makeThreshold);
ROOMS.sanctum = { room: sanctum, part: "sanctum" };
const pilgrims = part("pilgrims", "Four roads home", makePilgrims, () => ({ sanctum, threshold, tree, obelisk, farSide, runes, bunny, key, lantern }));
sanctum.meshes.push(...pilgrims.inRoom("sanctum"));
farSide.meshes.push(...pilgrims.inRoom("far"));
/* ---------- the Lamp Well, the temple under the quarry. Each room is a part and a place of its own,
   entered from the one before it ("the Lamp Well" below) ---------- */
const lampDoor = part("lampdoor", "The Lamp Well", makeLampDoor, () => ({ stair: farSide.stair, lantern }));   // the foot of the stair in the quarry, and the door the lantern's light draws
const lampWell = part("lampwell", "The Lamp Well", makeLampWell, () => ({ door: lampDoor.door, lantern }));    // the shaft with the Great Lamp, seen from its top gallery
const firstGap = part("firstgap", "The Lamp Well", makeFirstGap, () => ({ door: lampWell.east, lantern }));    // the east wing's first room: a gap, and the shadow that carries over it
ROOMS.foot = { room: lampDoor, part: "lampdoor", under: "far" };
ROOMS.well = { room: lampWell, part: "lampwell", under: "foot" };
const twoRings = part("tworings", "The Lamp Well", makeTwoRings, () => ({ door: firstGap.on, lantern }));    // its second room: two rings, and a shadow that falls where the lantern is set
const turnSlab = part("turnslab", "The Lamp Well", makeTurnSlab, () => ({ door: twoRings.on, lantern }));    // its last room: a slab that is turned, and the stair down to the well's lower gallery
ROOMS.gap = { room: firstGap, part: "firstgap", under: "well" };
ROOMS.rings = { room: twoRings, part: "tworings", under: "gap" };
ROOMS.slab = { room: turnSlab, part: "turnslab", under: "rings" };
ROOMS.mid = { room: lampWell.mid, part: "lampwell", under: "slab" };   // the well's lower gallery: the same part as the top one, seen from a gallery's height further down
const wallArch = part("wallarch", "The Lamp Well", makeWallArch, () => ({ door: lampWell.west, lantern }));    // the west wing's first room: an arch whose shadow is a doorway on the wall, and the cell behind that wall
const wallFigure = part("wallfigure", "The Lamp Well", makeWallFigure, () => ({ door: wallArch.cell.on, lantern }));   // its second room: the figure cut in the wall, which the wanderer's own shadow opens
const longWall = part("longwall", "The Lamp Well", makeLongWall, () => ({ door: wallFigure.on, lantern }));   // its last room: the arch on a rail, three frames on a long wall, and the stair down to the well's low gallery
ROOMS.arch = { room: wallArch, part: "wallarch", under: "mid" };
ROOMS.cell = { room: wallArch.cell, part: "wallarch", under: "arch" };   // the cell behind the arch's wall: the same part as the room before it
ROOMS.figure = { room: wallFigure, part: "wallfigure", under: "cell" };
ROOMS.frames = { room: longWall, part: "longwall", under: "figure" };
ROOMS.low = { room: lampWell.low, part: "lampwell", under: "frames" };   // the well's low gallery: the same part again, seen from two galleries' height further down
const turnBeam = part("turnbeam", "The Lamp Well", makeTurnBeam, () => ({ door: lampWell.north, lantern }));   // the north wing's first room: the lantern rides round on a beam, and the pillar's shadow sweeps round the pit
const twoHands = part("twohands", "The Lamp Well", makeTwoHands, () => ({ door: turnBeam.on, lantern }));   // its second room: a stone in two pieces turned by clockwork, whose two shadows carry only while they lie in one line; and the stair down to the well's floor
ROOMS.beam = { room: turnBeam, part: "turnbeam", under: "low" };
ROOMS.hands = { room: twoHands, part: "twohands", under: "beam" };
ROOMS.floor = { room: lampWell.floor, part: "lampwell", under: "hands" };   // the floor of the well: the same part as its galleries, seen from the shaft's bottom
const hearth = part("hearth", "The Lamp Well", makeHearth, () => ({ door: { at: lampWell.hearthStair.end }, lantern }));   // the low round room under the well's floor, with the one flame that never went out
ROOMS.hearth = { room: hearth, part: "hearth", under: "floor" };
const longStair = part("longstair", "The Lamp Well", makeLongStair, () => ({ door: { at: lampWell.out.at }, lantern }));   // the long stair from the top gallery up to the slab west of the blue torch
ROOMS.ascent = { room: longStair, part: "longstair" };   // (under nothing: its way out leads onto the plain, through the slab, like the room's in the rock)
/* ---------- the Tide Halls, the temple under the sea's bed (tidestair.js, tidesill.js, tidecistern.js, tidelock.js, tidefloats.js, tidedeep.js; what they share is in tidekit.js).
   Each hall is a part and a place of its own, entered from the one before it ("the Tide Halls" below). The deep chamber is made further up, before the runestones ---------- */
const tideStair = part("tidestair", "The Tide Halls", makeTideStair, () => ({ gate: mountain.gate, lift: tideDeep.lift, ride: (up) => buoy(up) }));   // the long stair down from the head in the sea's bed; at its foot the deep chamber's float comes up (lift, ride)
const tideSill = part("tidesill", "The Tide Halls", makeTideSill, () => ({ door: tideStair.foot }));     // the first hall: one tide wheel, the water's three levels, one float, the ledge
// the heart: the basin, the galleries on the back wall, the float, a wheel on every gallery (spill: whether the Lock's
// spill feeds it; chain: whether the windlass at the Float Stair's end holds its grating up; both wings are built after
// it, so until then the saved game says)
let tideLock = null, tideFloats = null;
const tideCistern = part("tidecistern", "The Tide Halls", makeTideCistern, () => ({ door: tideSill.ledgeDoor,
  spill: () => (tideLock ? tideLock.spilled() : !!(progress.tide && progress.tide.lock && progress.tide.lock.spill)),
  chain: () => (tideFloats ? tideFloats.chained() : !!(progress.tide && progress.tide.floats && progress.tide.floats.chain)) }));
tideLock = part("tidelock", "The Tide Halls", makeTideLock, () => ({ door: tideCistern.midDoor }));   // the east wing: two chambers with a gate between them, and the spill at the ledge's end
tideFloats = part("tidefloats", "The Tide Halls", makeTideFloats, () => ({ door: tideCistern.topDoor }));   // the west wing: the lift, the weir, the floats that lie as a stair, the gate on its chain, and the windlass
ROOMS.tidestair = { room: tideStair, part: "tidestair" };   // (under nothing: its way out leads up onto the sea's bed)
ROOMS.sill = { room: tideSill, part: "tidesill", under: "tidestair" };
ROOMS.cistern = { room: tideCistern, part: "tidecistern", under: "sill" };
ROOMS.lock = { room: tideLock, part: "tidelock", under: "cistern" };
ROOMS.floats = { room: tideFloats, part: "tidefloats", under: "cistern" };
ROOMS.deep = { room: tideDeep, part: "tidedeep", under: "cistern" };
const upwell = part("upwell", "Places", makeUpwell);   // a current under the sea
const surface = part("surface", "Above the sea", makeSurface);
ROOMS.surface = { room: surface, part: "surface" };
const harbour = part("harbour", "The Silent Harbour", makeHarbour);
ROOMS.harbour = { room: harbour, part: "harbour" };
const orrery = part("orrery", "Observatory", makeOrrery);
ROOMS.orrery = { room: orrery, part: "orrery" };
const clueBowl = part("cluebowl", "Places", makeClueBowl, () => ({ slab: mountain.slab }));   // cluebowl.js: the cold bowl outside the slab west of the torch, with the picture on its foot that points to the island
const hourRing = part("hours", "Places", makeHourRing);   // hourring.js: the Ring of Hours, the great round far in the north-east which the stone ring on the island looks at: one place in three times, with its sundial before the gate
let hour = hourRing.shown();   // the time the Ring of Hours is in: "then" (long ago), "now" or "ahead" (far ahead); see "the Ring of Hours" below
let grilleOpen = !!(progress.hours && progress.hours.grille);   // the orchard's grille has been unlatched from inside, long ago
let podHeld = !!(progress.hours && progress.hours.pod);         // the wanderer carries a seed pod from the orchard's tall tree
let seedSet = !!(progress.hours && progress.hours.seed);        // the seed lies in the bed by the pool: from then on something grows there in every time
let bridgeDown = !!(progress.hours && progress.hours.bridge);   // the hour tower's drawbridge has been let down from inside, long ago: it stays down there
let barLifted = !!(progress.hours && progress.hours.bar);       // the bar of the doors of the hall of marks has been lifted from inside, long ago: they stay open there
let topOpen = !!(progress.hours && progress.hours.top);         // the hour tower's top door has been opened by its four signs, long ago: it stays open there
let upTop = !!(progress.hours && progress.hours.up);            // the wanderer is up in the hour chamber, the tower's open top
let handHeld = !!progress.thirdHand;                            // the third hand has been taken from the great dial in the hour chamber: it lies across the bedroll
let poolDry = !!(progress.hours && progress.hours.dry);         // the pool there has been drained by the sluice wheel in the water house, long ago: it stays dry there
let underTower = !!(progress.hours && progress.hours.under);    // the wanderer is in the room under the hour tower, behind its lowest door
const island = part("island", "Places", makeIsland, () => ({ far: hourRing }));   // island.js: the island of ruins that hangs in the sky over the avenue, its shadow, the bowl under it, and the floors a flier finds up there
ROOMS.ruins = { get room() { return island.ruins; }, part: "island", outside: true };   // up on the island: a place like a room, but its part is the same rock that is seen from the plain, and the plain is seen from it ("the Wind Ruins" below)
part("start", "Places", () => null);   // nothing to draw: where a new game starts (see settle)
const hourTrees = part("hourtrees", "Places", makeHourTrees, () => ({ tree: south.dryTree, door: mountain.door }));
// where a new game starts, and where the flower stands when nobody has been here before: a few steps from the start
const startAt = () => { const at = placed("start"); return { x: at.dx, z: lens.start + at.dz }; };
const flowerHome = () => { const s = startAt(), at = placed("flower"); return { x: +(s.x + 2.4 + at.dx).toFixed(2), z: +(s.z - 3.5 + at.dz).toFixed(2) }; };
// put the walker and the flower in their places (each only if asked), and tell the editor where both are
const settle = (anew) => {
  const s = startAt(), saved = editorStage.frame ? null : progress.flower;
  if (anew.walker) walker.position.set(s.x, 0, s.z);
  if (anew.flower) { const at = saved && Number.isFinite(saved.x) && Number.isFinite(saved.z) ? saved : flowerHome(); flower.place(at.x, at.z); }
  parts.start.editables = [{ id: "start", label: "Where a new game starts", group: "Places", x: s.x, z: s.z, rot: 0, size: [1.2, 2.2, 1.2], can: "move" }];
  parts.flower.editables = [{ id: "flower", label: "Flower", group: "Places", x: flower.at.x, z: flower.at.z, rot: 0, size: [1.2, 1.4, 1.2], can: "move" }];
  runes.follow();   // the runestone a lies at the flower's foot: it goes where the flower went
};

/* where you clicked: a small inked ring that fades */
// circleSegs gives (x, y, 0); turn it into (x, 0, y) so it lies on the ground
const ringSegs = circleSegs(0.45, 0.45, 40), flatRing = [];
for (let i = 0; i < ringSegs.length; i += 3) flatRing.push(ringSegs[i], 0.03, ringSegs[i + 1]);
const marker = lines(flatRing, inkLine("ink", 1.6, { over: 0, wob: 0, opacity: 0 }));
scene.add(marker);
let markerAge = 9;

/* ---------- the times ----------
   The dial in the rock (world/room.js) can be set to a time (TIMES in kit.js), and the plain outside the door is then the plain
   of that time. Every time is the same ground under the same sky, with the same mountain; what differs is listed here.
   now: the game as everyone finds it.
   new: when the avenue was new. Every stone of the avenue stands whole and upright, each with its sign (the part "newstones"
        takes the place of "stones"). The dry tree is young: all its boughs are in leaf. Nobody stands under it yet, and there
        is no door in the ground. The key and its plate are not lost yet, nobody has cut the small dial into the stone's foot,
        and no copy of the wanderer is on its way. The cottage stands, shut: its key does not turn there.
   ajal: his hour, the hour it really is where the visitor sits (the hand in his face shows it). Dry trees stand across the
        plain, a dark figure beneath each. Underneath, Ajal's cloak is cloth ("the empty cloak" below).
   sea:  the fourth time, far ahead: the sea stands over the whole plain, higher than the avenue's tall stones (world/sea.js).
        The dial reaches it only with its third hand (TIMES.sea in kit.js has three numbers). The wanderer walks on the sea's
        bed as on land. Where the sky was there is water, far things are lost in it, its surface lies overhead and its net
        of light on the ground (seaLook() below). Nobody stands under the dry tree. There is no wind down there, so nothing
        flies (not by the wind's word, nor by the small obelisk; only the word SAIL, which the Tide Halls give, lifts the
        wanderer off the sea's bed there), and the hearth's warm flame is out: the lantern burns blue
        only, and lights no fire bowl. All of that holds out on the plain; in a room, and back in any other time, it is as
        ever. The sea has also washed bare an old paved way from the mountain's gate and, where it ends, the head of a
        stair in the sea's bed (world/seastair.js): both are there in this time only. The stair leads down into the
        Tide Halls ("the Tide Halls" below).
   What the wanderer carries, the runestones and the word in the slots, the rabbit, the flower and the planet are the same in
   every time. The time is saved with the game. With reduced motion nothing differs: the change happens out of sight, in the room */
const EMBRACES = 3;         // the tree is in full leaf after this many embraces ("meeting Ajal" below); more of them change nothing further
const AWAY = {   // the parts that are not there in a time, or on the plain underneath (by the names they are built under, above)
  now: ["newstones", "underside", "cloak", "sea", "seagrass", "seastair", "upwell", "hourtrees"],
  new: ["stones", "key", "keyplate", "timeclue", "copy", "windows", "trapdoor", "underside", "cloak", "sea", "seagrass", "seastair", "upwell", "hourtrees"],
  sea: ["pilgrims", "threshold", "newstones", "underside", "cloak", "flower", "hourtrees"],
  below: ["pilgrims", "threshold", "homeechoes", "shells", "stones", "key", "keyplate", "timeclue", "windows", "trapdoor", "ajal", "sky", "obelisk", "island", "hours", "sea", "seagrass", "seastair", "upwell", "hourtrees"],
};
AWAY.ajal = AWAY.now.filter(name => name !== "hourtrees");
const where = () => (below ? "below" : time);   // underneath there are no times: it is one place, whatever the dial says
const there = (name) => !AWAY[where()].includes(name);
// what stands in the walker's way. The list is filled anew when the time changes: another avenue stands then, and some things are not there
const inTheWay = [];
const applyTime = () => {
  ajal.notYet(where() !== "now" && where() !== "ajal");
  cloak.real(time === "ajal" || (progress.embraces || 0) >= EMBRACES);   // his hour on the dial makes his cloak cloth, and so does a tree in full leaf
  dryTree.young(time === "new");
  inTheWay.length = 0;
  inTheWay.push(...rows().obstacles, tree, ...cottage.blocks, clue, flameClue, clueBowl, ...runeClues.obstacles, ...flora.obstacles, ...house.obstacles, ...attic.obstacles, ...passage.obstacles, ...farSide.obstacles, ...lampWell.obstacles, ...firstGap.obstacles, ...twoRings.obstacles, ...turnSlab.obstacles, ...wallArch.obstacles, ...longWall.obstacles, ...turnBeam.obstacles, ...twoHands.obstacles, ...hearth.obstacles, ...longStair.obstacles, ...tideStair.obstacles, ...tideDeep.obstacles, ...tideSill.obstacles, ...tideCistern.obstacles, ...tideLock.obstacles, ...tideFloats.obstacles);   // the cottage's stove, table and stairs, the passage's rock and pillars, the quarry's stones and the Lamp Well's gaps and arches lie off the plain, in their rooms
  if (there("threshold")) inTheWay.push(...threshold.obstacles, ...pilgrims.obstacles);
  if (there("obelisk")) inTheWay.push(obelisk);
  if (there("island")) inTheWay.push(island);   // the bowl under it
  if (there("hours")) inTheWay.push(...hourRing.obstacles());   // what stands in the Ring of Hours in the time it is in, and the sundial before its gate
  if (there("ajal")) inTheWay.push(dryTree, ajal);
  if (there("hourtrees")) inTheWay.push(...hourTrees.obstacles);
  if (there("underside")) inTheWay.push(under);
  if (there("trapdoor")) inTheWay.push(trapdoor);
  if (there("shells")) inTheWay.push(...shells.stations);
  if (there("seastair")) inTheWay.push(seaStair);
  if (there("keyplate")) inTheWay.push(keyPlate);
  if (there("windows")) inTheWay.push(windows);   // the open door in the third stone stands out into the avenue
};
applyTime();
// which parts are drawn: out on the plain all that are there in this time, but not the rooms; in a room only that room and the
// lantern that is carried into it. A part that is not there throws no shadow in the lantern's light either. The map editor shows
// the rooms out on the plain as well (the one in the rock behind its door, the cottage's further north, behind the mountain), so that it can be
// seen where they lie
const aRoom = (p) => Object.values(ROOMS).some(r => !r.outside && parts[r.part] === p);
// under the open sky: out on the plain, or in a place that is not a room (the far side of the mountain). There the plain's own
// ground, sky and air are drawn as well: the ground follows the lens, so it lies under any place
const OPEN_AIR = ["ground", "sky", "air"];
const outdoors = () => !inside || !!ROOMS[inside].room.open;
// up on the island in the sky: a place of its own, but the whole plain is still there, far below it.
// (Asked as "exactly true": the room behind the rock door has something else of that name, its hands' over(ray).)
const isOver = (r) => r.over === true;
const overPlain = () => !!inside && isOver(ROOMS[inside].room);
const showParts = () => {
  for (const p of Object.values(parts)) {
    const away = !there(p.name);
    for (const c of p.lit) c.away = away;
    p.group.visible = underTower ? p === parts.hours || p === parts.lantern   // (in the room under the hour tower only that room is drawn, like a room in the rock: "the Ring of Hours")
      : inside && !overPlain() ? p === parts[ROOMS[inside].part] || p === parts.lantern || (outdoors() && OPEN_AIR.includes(p.name)) : (editorStage.frame || !aRoom(p)) && !away;
  }
  if (inside === "surface" || inside === "harbour") parts.ground.group.visible = parts.air.group.visible = false;
  if (inside === "sanctum") {
    parts.ground.group.visible = parts.air.group.visible = false;
  }
  if (inside === "sanctum" || inside === "far") parts.pilgrims.group.visible = true;
  lantern.underneath(below);
  cottage.young(where() === "new");
  mountain.young(where() === "new");
  hourTrees.shadows(parts.hourtrees.group.visible);
};
// the part a thing belongs to (null: none, it hangs on the wanderer or stands by itself)
const partOf = (o) => { for (; o; o = o.parent) for (const p of Object.values(parts)) if (p.group === o) return p.name; return null; };
// go to another time: the dial has been set to it
const setTime = (id) => { time = id; applyTime(); showParts(); seaLook(); };

/* ---------- moving around (walking.js) ---------- */
// a saved place may lie inside something (the boxes change when the stones do): makeWalking steps out of it before the first frame
const { walkTo: walkOn, step, lastMove, end, keepIn, flyBy, clearReach, letGo: endHold } = makeWalking(walker, inTheWay);
// every walk is sent through here, so that it is known where the walker was asked to go ("walking into a door", below)
let wanted = null;          // the place the walker was last sent to, as asked (before walking.js keeps it out of what stands there)
const walkTo = (pt, then, same, strength) => { wanted = pt ? new THREE.Vector3(pt.x, 0, pt.z) : null; return walkOn(pt, then, same, strength); };

// a game that was left in a room is picked up there (the map editor shows the plain and the rooms both). A game saved before
// the cottage had a room kept `true` for the room in the rock
const startInside = () => {
  showParts();   // out on the plain the rooms are not drawn, nor what belongs to another time
  seaLook();     // a game that was left under water is picked up there
  if (below) setBelow(true);   // a game that was left on the plain underneath is picked up there
  const which = progress.inside === true ? "rock" : ROOMS[progress.inside] ? progress.inside : null;
  if (editorStage.frame || !which) return;
  const p = walker.position, r = ROOMS[which].room, b = r.box;
  if (p.x < b.minX || p.x > b.maxX || p.z < b.minZ || p.z > b.maxZ) p.copy(r.entry);   // the room has moved since: come in by the door
  setInside(which);
  if (isOver(r)) landOnRuins();   // up on the island: on the floor that lies where it was left
};

/* ---------- picking ---------- */
const ray = new THREE.Raycaster(), ray2 = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const meshes = [...threshold.meshes, ...pilgrims.inRoom(false), upwell.hit, upwell.sign, ...homeEchoes.meshes, ...shells.meshes, under.mesh, ...cloak.meshes, tree.mesh, flower.mesh, lantern.mesh, key.mesh, copy.mesh, ...runes.meshes, trapdoor.mesh, seaStair.mesh, seaStair.ring.hit, room.doorway, mountain.slabway, island.fire.mesh, ...hourRing.meshes, ...cottage.meshes, ...dryTree.meshes, ...ajal.meshes];
// how far a block of stone has sunk into the ground (0 = stands, 1 = gone), as pen.js draws it (PEN_SINK)
const sunk = (front) => { const g = THREE.MathUtils.clamp((front - nearClip.constant) / 2.5 + 1, 0, 1); return g * g * (3 - 2 * g); };
// where a word over a thing floats: over its top as drawn (a sinking stone is lower than its shape)
const wordAt = (s) => { v3.copy(s.top); if (s.body) v3.y *= 1 - sunk(s.front); return v3.project(camera); };
const pick = (e) => {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  // in a room there is only the room: its dial (in the rock), the way out, a runestone that lies there, its floor
  if (inside) {
    const { room: chamber, part: name } = ROOMS[inside];
    const hits = ray.intersectObjects([...chamber.meshes, ...runes.meshes, lantern.mesh], false).filter(h => !h.object.userData.off && (h.point.y > -0.01 || h.object.userData.tide !== undefined) && (chamber.meshes.includes(h.object) || h.object === lantern.mesh || partOf(h.object) === name));   // (nothing is clicked through the floor: a shadow on a wall goes on under it, out of sight. But a wheel of the Tide Halls that hangs lower than the wanderer stands is in plain sight, its hall being cut open)
    // the lantern often stands in line with the doorway its own light throws on the wall: a click there means the doorway
    // Until the lantern is warm the empty bowl cannot answer. A stair seen over its lip still can.
    const beyondBowl = inside === "floor" && !lantern.warm() && !lampWell.bowl.isLit() && hits[0]?.object.userData.bowl
      && hits.find(h => h.object.userData.to === "hearth");
    const h = beyondBowl || (hits[0] && hits[0].object === lantern.mesh ? hits.find(h => h.object.userData.past) || hits[0] : hits[0]);
    const u = h ? h.object.userData : null;
    if (u?.story || u?.sanctum) return u;
    if (inside === "orrery" && u?.orrery) return { orrery: u.orrery };
    if (inside === "surface" || inside === "harbour") {
      if (u?.port) return { port: u.port };
      if (u && u.sounder !== undefined) return { sounder: u.sounder };
      const pl = sky.planet;
      if (pl && Math.hypot(e.clientX - r.left - pl.x, e.clientY - r.top - pl.y) < pl.r + (touch ? 10 : 2)) return { planet: true };
    }
    if (h) return u.rune ? { rune: u.rune } : u.lantern ? { lantern: true } : u.ring !== undefined ? { ring: u.ring } : u.to ? { to: u.to } : u.turn ? { turn: true } : u.bar ? { bar: true } : u.push ? { push: true } : u.capstan !== undefined ? { capstan: u.capstan } : u.tide !== undefined ? { tide: u.tide } : u.hearth ? { hearth: true } : u.bowl ? { bowl: true } : u.vane ? { vane: u.vane } : u.shaft ? { shaft: u.shaft } : u.liftbowl !== undefined ? { liftbowl: u.liftbowl } : u.courtbowl ? { courtbowl: true } : u.windring ? { windring: true } : u.sight !== undefined ? { sight: u.sight } : u.dial ? { dial: true } : u.up ? { up: true } : u.far ? { far: true } : u.pane !== undefined ? { pane: u.pane } : { way: true };
    const pt = ray.ray.intersectPlane(groundPlane, new THREE.Vector3());
    return pt ? { ground: pt } : null;
  }
  // ignore anything the near clip has cut away, and every block of stone that is on its way down…
  // …and what is not there in this time ("the times")
  const avenue = rows();
  let hit = ray.intersectObjects([avenue.mesh, ...meshes], false).find(h => h.object.userData.off || !there(partOf(h.object)) ? false : h.object === avenue.mesh ? sunk(avenue.frontAt(h.faceIndex)) === 0 : h.point.z <= nearClip.constant);
  // …those are tested as they are drawn: squashing a block toward the ground is the same as stretching the ray upward
  for (const front of avenue.fronts) {
    const g = sunk(front);
    if (g === 0 || g > 0.97) continue;
    ray2.ray.copy(ray.ray);
    ray2.ray.origin.y /= 1 - g; ray2.ray.direction.y /= 1 - g; ray2.ray.direction.normalize();
    const q = ray2.intersectObject(avenue.mesh, false).find(q => avenue.frontAt(q.faceIndex) === front);
    if (!q) continue;
    q.point.y *= 1 - g;
    q.distance = q.point.distanceTo(ray.ray.origin);
    if (!hit || q.distance < hit.distance) hit = q;
  }
  if (hit) {
    if (hit.object === avenue.mesh) return { stone: avenue.at(hit.faceIndex) };
    const u = hit.object.userData;
    if (u.story || u.sanctum) return u;
    if (u.homeEcho) return { homeEcho: u.homeEcho };
    return u.upwell ? { upwell: true } : u.shell !== undefined ? { shell: u.shell } : u.stairs ? { stairs: true } : u.cloak ? { cloak: true } : u.doorway ? { doorway: true } : u.slabway ? { slabway: true } : u.firebowl ? { firebowl: true } : u.hourdial ? { hourdial: u.hourdial } : u.hourgrille ? { hourgrille: true } : u.hourpod ? { hourpod: true } : u.hourbed ? { hourbed: true } : u.hourwinch ? { hourwinch: true } : u.hourbar ? { hourbar: true } : u.hoursign ? { hoursign: u.hoursign } : u.hourhand ? { hourhand: true } : u.hoursluice ? { hoursluice: true } : u.hourlow ? { hourlow: true } : u.lantern ? { lantern: true } : u.key ? { key: true } : u.copy ? { copy: true } : u.rune ? { rune: u.rune } : u.trapdoor ? { trapdoor: true } : u.searing ? { searing: true } : u.seastair ? { seastair: true } : u.tree ? { tree: true } : u.cottage ? { cottage: true } : u.flower ? { flower: true } : { ajal: true, himself: hit.object === ajal.meshes[0] };   // himself: the figure, not his tree
  }
  // the planet hangs in the sky behind everything: the pointer is on it when nothing stands in front
  const pl = sky.planet;
  if (pl && !below && Math.hypot(e.clientX - r.left - pl.x, e.clientY - r.top - pl.y) < pl.r + (touch ? 10 : 2)) return { planet: true };
  const pt = ray.ray.intersectPlane(groundPlane, new THREE.Vector3());
  return pt && pt.distanceTo(camera.position) < 600 ? { ground: pt } : null;
};

let tagStone = null, tagUntil = 0;
const hideTag = () => { tagStone = null; tag.hidden = true; };
const showNote = (at, html, ms = 3200) => {
  tagStone = at;
  tagUntil = performance.now() + ms;
  tag.innerHTML = html;
  tag.hidden = false;
};
const showCottageNote = () => showNote(cottage, `<b>A weathered cottage</b><span>The door is shut. No one answers.</span>`);

let hoverEv = null;
renderer.domElement.addEventListener("pointermove", e => { if (e.pointerType === "mouse") hoverEv = e; });
renderer.domElement.addEventListener("pointerleave", () => { hoverEv = null; if (!tagUntil) hideTag(); renderer.domElement.style.cursor = ""; });

let leaving = false;   // the game is ending (Ajal's embrace, or his cloak put on): no more walking
let touching = null;   // { t } while the wanderer kneels at the shadow of his cloak ("the empty cloak" below)
// the walker is in the middle of something that must not be interrupted: nothing can be clicked meanwhile
const busy = () => title || encounter.busy() || crossing || leaving || fetching || passing || riding || buoying || soaring || lifting || gliding || shafting || carried || wheeling || going || setting || touching || fainting || lighting || lantern.kindling() || stoneRoom.busy() || !!paling;

/* zooming: the mouse wheel (or two fingers on a touchpad) brings the lens a little closer or takes it further off, and so do
   two fingers on a phone's screen, moved apart or together. The limits are the lens's own (ZOOM in lens.js).
   The map editor has a wheel of its own, so there this one keeps still */
const WHEEL_ZOOM = 0.0011;   // how much one unit of wheel turning zooms: a usual notch (100 units) is about a ninth
const WHEEL_LINE = 33;       // some mice count in lines, not pixels: one line is worth this many units
renderer.domElement.addEventListener("wheel", e => {
  if (editorStage.frame) return;
  e.preventDefault();   // or holding Ctrl (a touchpad's pinch) would resize the whole page instead
  zoomBy(Math.exp(THREE.MathUtils.clamp(e.deltaY * (e.deltaMode ? WHEEL_LINE : 1), -300, 300) * WHEEL_ZOOM));
}, { passive: false });
const fingers = new Map();   // the fingers on the screen right now, and where each one is
let pinch = 0;               // how far apart two fingers were a moment ago (0: not pinching)
let pinchedAt = -1e9;        // when the last pinch ended: the tap that a lifted finger leaves behind is not a click
const PINCH_QUIET = 350;     // ms after a pinch in which a tap is ignored
let crowd = false;           // three or more fingers have lain on the screen since it was last bare: what they leave behind is not a tap either
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
renderer.domElement.addEventListener("pointerdown", e => {
  if (e.pointerType !== "touch" || editorStage.frame) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) { pinch = spread(); held = null; steer.lift(); }   // two fingers zoom; the walker does not head for either of them, and the stick goes
  if (fingers.size > 2) { pinch = 0; crowd = true; }   // three or more do not zoom: they may be asking to start over ("starting over" below)
});
renderer.domElement.addEventListener("pointermove", e => {
  if (!fingers.has(e.pointerId)) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size !== 2 || !pinch) return;
  const now = spread();
  if (now > 0) { zoomBy(pinch / now); pinch = now; }   // fingers apart: closer
});
const liftFinger = e => {
  if (!fingers.delete(e.pointerId)) return;
  if (pinch || crowd) pinchedAt = performance.now();
  pinch = 0;
  if (!fingers.size) crowd = false;
};
addEventListener("pointerup", liftFinger);
addEventListener("pointercancel", liftFinger);

/* the rune stone (world/runes.js): one of the front stones has four slots, and runestones stand before it. Click it, or come
   to a stop near it, and the lens comes close to it (comeClose in lens.js); there the runestones can be dragged into the slots
   and out again. A click on the ground or the sky, or walking off, takes the lens back to the wanderer; it then stays there
   until you click the stone again or come back to it from further off.
   The other tall stones at the front (the one with the planet's picture among them) can be looked at in the same way, but only
   when asked: click one and the wanderer goes to stand before it, at its left or its right, whichever side it comes from, and the lens comes close. Any click elsewhere but on the
   planet in the sky, or walking off, ends it.
   While the wind's name stands in the slots the wanderer flies instead of walking (FLIGHT in characters.js and walking.js):
   take a stone out, and it walks again. Under the sea of the fourth time the wind's name does nothing, and the word of
   the Tide Halls (s, a, i, l) does the same there: the wanderer leaves the sea's bed and moves through the water.
   Ajal's name: once it stands in the slots, Ajal is gone from under the dry tree and a wooden door lies in the ground where
   he stood (world/trapdoor.js). That stays so when the stones are taken out again, until a new game begins, or until his
   name is spelled there from the bottom up (l, a, j, a): then the door is gone and he stands under his tree again */
const STUDY = { near: 3.2, away: 5 };   // the lens comes close when the wanderer stands still within `near` of its place before the stone; sent away, it comes back once the wanderer has been further off than `away`
const DRAG_QUIET = 120;     // ms after a runestone is let go in which the click that follows is not a click
const FLIGHT_FADE = 1.6;    // the seconds it takes to leave the ground once the word stands, and to come down again
const FLIGHT_LAND = 0.45;   // …and to come down when it goes through a door: it lands as it steps into the doorway, and walks through
let studying = false;       // the lens is close to the rune stone
let dismissed = false;      // the player sent the lens back: it stays with the wanderer for now
let visiting = null;        // the other tall front stone the player clicked to look at
let looking = null;         // that stone, while the lens is close to it
let sighting = null;        // what the player clicked to look at under the dome of the island in the sky (island.sights)
let dragging = null;        // the pointer that drags a runestone just now
let draggedAt = -1e9;       // when the last one was let go
let flightK = progress.inside === "ruins" || (!progress.inside && (time === "sea" && !below ? !!progress.runes && runes.word() === "sail" : ((progress.runes && runes.word() === "wind") || obelisk.near(walker.position)))) ? 1 : 0;   // how much the wanderer flies (0..1); a game saved with the word standing, or near the small obelisk that still holds the w, flies at once (but not in a room; and under water only the word of the Tide Halls counts)
const pointerAt = (e) => { const r = renderer.domElement.getBoundingClientRect(); return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
const leaveStone = () => { dismissed = true; };
/* the dial in the rock (world/room.js), once the watch is in it: click it and the wanderer goes to stand beside it, and the lens
   comes close. There its two hands of light can be taken hold of and turned, each to one of the twelve marks. When both stand
   at a time (TIMES in kit.js) the dial answers and the plain outside is that time's ("the times" above); stone grinds as it
   changes. A click elsewhere, or walking off, takes the lens back */
let wantDial = false;       // the player clicked the dial to turn its hands
let dialSide = 0;           // which side of the dial the wanderer stands on: 0 left, 1 right; the one it was nearer when the dial was clicked
const sideOfDial = () => (walker.position.x < room.view.x ? 0 : 1);
let tuning = false;         // the lens is close to the dial: its hands can be turned
let turning = false;        // the pointer holds a hand of light just now
const rayAt = (e) => { ray.setFromCamera(pointerAt(e), camera); return ray.ray; };
const handsAt = ([short, long, third]) => {
  // a time of two numbers is answered wherever the third hand stands; a time of three needs the third hand on its mark too
  const id = Object.keys(TIMES).find(k => TIMES[k][0] === short && TIMES[k][1] === long && (TIMES[k].length < 3 || TIMES[k][2] === third)) || (isHisHour(short, long) ? "ajal" : null);
  if (!id) return;   // no time lies there: nothing happens
  room.arrive(id);
  if (id !== time) { setTime(id); sounds.grind(); }
};
const studyFrame = (dt, moving) => {
  const from = (at) => Math.hypot(walker.position.x - at.x, walker.position.z - at.z);
  const far = Math.min(...runes.host.stands.map(from)), still = !inside && !busy() && !moving;
  if (far > STUDY.away) dismissed = false;
  const want = still && !dismissed && !visiting && far < STUDY.near;
  if (want && !studying) {
    runes.arrive();
    if (!runes.word()) whisper(runes.inObelisk() ? "Three signs, four slots. Follow the red silk to the north-west." : "Drag the signs into the slots. Read from the top down.");
    store();
  }   // a runestone that was carried here is set down with the others
  if (!want && studying && dragging !== null) letGo();
  studying = want;
  looking = still && visiting && Math.min(...visiting.stands.map(from)) < STUDY.near ? visiting : null;
  // the dial: the lens is close while the wanderer stands still beside it, asked to
  tuning = wantDial && inside && !busy() && !moving && room.hasWatch() && walker.position.distanceTo(room.aside[dialSide]) < 0.6;
  if (!tuning && turning) letGo();
  // under the dome of the island in the sky: the stone, the relief or the stone ring that was clicked, while the
  // wanderer stands still before it
  const sight = sighting && inside === "ruins" && !busy() && !moving && Math.abs(high - sighting.top) < 0.5 && from(sighting.stand) < STUDY.near ? sighting : null;
  const speaker = pilgrims.sites[encounter.speaking()];
  if (speaker) wanderer.faceTo(Math.atan2(speaker.at.x - walker.position.x, speaker.at.z - walker.position.z), reduceMotion ? 1 : 1 - Math.exp(-dt * 6));
  const seen = tuning ? room.view : want ? runes.view : looking ? looking.view : sight ? sight.view : null;
  comeClose(encounter.view() || seen);
  if (seen) wanderer.faceTo(Math.atan2(seen.x - walker.position.x, seen.z - 1 - walker.position.z), 1 - Math.exp(-dt * 6));   // it looks at the stone
  // the wind's name in the slots: the wanderer leaves the ground, and comes down again when a stone is taken out. Within the ring
  // round the small obelisk that still holds the w it flies too, and comes down over the ring's edge or once the w is out.
  // In a room it walks, and on the way through a door, or down or up the stairs, it lands at once and walks through.
  // Up on the island it always flies: the tall obelisk there holds the wind's name whole ("the Wind Ruins" below)
  const through = !!(passing || going), up = inside === "ruins";
  // Under water (the fourth time) there is no wind: the wind's name and the small obelisk lift nobody there. The word of
  // the Tide Halls does: with SAIL in the slots the wanderer moves through the water as it flies through the air, its
  // cloak spread, a little higher over the sea's bed. Out of the water that word does nothing
  const lifted = underSea() ? runes.word() === "sail" : up || runes.word() === "wind" || (there("obelisk") && obelisk.near(walker.position));
  const aim = (up || !inside) && !through && lifted ? 1 : 0;
  flightK = reduceMotion ? aim : THREE.MathUtils.clamp(flightK + Math.sign(aim - flightK) * dt / (through ? FLIGHT_LAND : FLIGHT_FADE), 0, 1);
  flyBy(smooth(flightK));
  // Ajal's name in the slots: he is gone from under his tree for good, and a wooden door lies in the ground where he stood
  if (runes.word() === "ajal" && !trapdoor.shown() && !ending) { ajal.leave(); trapdoor.appear(); store(); }
  // his name from the bottom up: the door is gone, and he is back under his tree as if he had never left
  if (runes.word() === "laja" && trapdoor.shown()) { trapdoor.vanish(); ajal.comeBack(); store(); }
};

/* hold the mouse (or a finger) down and the walker keeps heading for the pointer */
let held = null; // { id, ev, since, next }
const HOLD_AFTER = 220;   // ms before a press counts as holding
renderer.domElement.addEventListener("pointerdown", e => {
  if (e.button !== 0 || busy() || fingers.size > 1) return;
  // before the rune stone, a press on a runestone takes hold of it; nobody walks anywhere meanwhile
  if (studying && runes.grab(pointerAt(e))) { dragging = e.pointerId; renderer.domElement.setPointerCapture(e.pointerId); return; }
  // before the dial, a press on a hand of light takes hold of that
  if (tuning && room.grab(rayAt(e))) { dragging = e.pointerId; turning = true; renderer.domElement.setPointerCapture(e.pointerId); return; }
  // a finger does not lead the walker by where it is: held down it shows the stick to steer with (steer.js, "steering by hand" below)
  if (e.pointerType === "touch") { if (!editorStage.frame) steer.press(e); return; }
  held = { id: e.pointerId, ev: e, since: performance.now(), next: 0, used: false };
});
renderer.domElement.addEventListener("pointermove", e => { steer.move(e); if (held && e.pointerId === held.id) held.ev = e; if (e.pointerId === dragging) { if (turning) room.dragTo(rayAt(e)); else runes.dragTo(pointerAt(e)); } });
const letGo = e => {
  if (dragging !== null && (!e || e.pointerId === dragging)) {
    if (turning) { turning = false; handsAt(room.drop()); } else runes.drop();
    dragging = null; draggedAt = performance.now(); store();
  }
  if (held && (!e || e.pointerId === held.id)) { if (held.used) { held.suppressUntil = performance.now() + 50; endHold(); } lastHold = held; held = null; }   // a flier glides out and comes to rest (walking.js)
  if (e && steer.lift(e)) stickQuiet = performance.now() + STICK_QUIET;   // the finger that steered is lifted: the tap it leaves behind is not a click
};
let lastHold = null;
addEventListener("pointerup", letGo);
addEventListener("pointercancel", letGo);
const followHold = (now) => {
  if (!held || busy() || now - held.since < HOLD_AFTER || now < held.next) return;
  held.next = now + 90;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((held.ev.clientX - r.left) / r.width) * 2 - 1, -((held.ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const pt = ray.ray.intersectPlane(groundPlane, new THREE.Vector3());
  if (!pt || pt.distanceTo(camera.position) > 600) return;
  held.used = true;
  visiting = sighting = null;   // walking off by hand: the stone that was being looked at is left behind
  wantDial = false;  // and so is the dial
  hint.classList.add("gone");
  walkTo(pt, null, true);
};

/* steering by hand (steer.js): the keys W A S D or the arrow keys, or the stick under a held finger on a touch screen. While
   it steers, the place the walker heads for is kept a little way ahead of it, the way it is steered, and moved on every frame;
   the way there is found as for a click (walking.js), so it still goes round what stands in the way. A flier is led as by a
   held mouse (FLIGHT.led in walking.js): the further ahead the place, the faster it may fly, so pushing the stick only part of
   the way flies slower. Let go, a walker stops where it is and a flier glides out. On a touch screen a tap on the ground no
   longer walks: only the stick does, and a tap on a thing still goes to it */
const STEER = { walk: 1.6, fly: 4.5 };   // how far ahead of the walker that place is kept: walking, and flying with the stick pushed all the way (units)
const STICK_QUIET = 350;   // ms after a stick is let go in which a tap is ignored
const steer = makeSteer();
let steering = false;      // the walker is steered by hand just now
let steerWay = null;       // …and which way: { x, z }, one unit long (null: not steered)
let stickQuiet = -1e9;     // until when a tap is ignored
let downBy = "mouse";      // what the last press on the picture was made with: a mouse, a pen or a finger ("touch")
renderer.domElement.addEventListener("pointerdown", e => { downBy = e.pointerType; }, true);
const steerFrame = (now) => {
  steer.frame(now);
  const way = steer.way();
  if (stays && !(way && way.k > 0)) stays = false;   // up on the island, after a crossing: the steering has been let go ("the Wind Ruins" below)
  const w = editorStage.frame || busy() || stays || rested > 0 ? null : way;
  if (!w || w.k === 0) {
    // let go: a walker stops at once, a flier glides out and comes to rest (walking.js)
    if (steering && !busy()) { if (flightK > 0) endHold(); else walkTo(walker.position.clone()); }
    steering = false;
    steerWay = null;
    return;
  }
  steering = true;
  steerWay = { x: w.x / (Math.hypot(w.x, w.y) || 1), z: w.y / (Math.hypot(w.x, w.y) || 1) };
  visiting = sighting = null;   // walking off by hand: the stone that was being looked at is left behind
  wantDial = false;  // and so is the dial
  if (!helpUntil) hint.classList.add("gone");
  const ahead = Math.max(STEER.walk, THREE.MathUtils.lerp(STEER.walk, STEER.fly * w.k, smooth(flightK)));
  // the lens looks north without turning (lens.js): up on the screen is north on the plain, right is east
  walkTo(new THREE.Vector3(walker.position.x + w.x * ahead, 0, walker.position.z + w.y * ahead), null, true, w.k);
};

/* ---------- four roads home ----------
   A new journey starts behind the arch. A save from before the garden
   can cross from the plain at any time, with its old hour and belongings. */
const tales = progress.tales;
const doors = { ...sanctum.sites, return: threshold };
const verbs = { pool: "Touch", tablets: "Read", gate: "Enter", chime: "Ring", return: "Return" };
const stopForStory = () => {
  hint.classList.add("gone");
  held = null;
  steer.release();
  steering = false;
  steerWay = null;
  hideTag();
  walkTo(walker.position.clone());
  markerAge = 1;
  hoverEv = null;
};
const encounter = makeEncounter({ stage, camera, nearClip, wanderer, reduceMotion, release: stopForStory, note: name => sounds.hour(name) });
const status = () => ({
  lamp: lantern.held(), watch: hasWatch || room.hasWatch(), key: key.taken(), unlocked: cottage.unlocked(),
  night: nightAim === 1, wind: runes.word() === "wind", loose: runes.inObelisk(),
});
const giftHints = {
  fox: "A star for the keeper of hours. A rabbit fled west with the time.",
  kite: "A star for the child who stole the wind. Follow the red silk beyond the first stone on the left.",
  boat: "A star for a sailor. The river that ran east to the cottage has gone to sand.",
  spider: "A star for a mother. Past the blue torch and through the mountain, she sews.",
};
const moveBetween = (to, room, opening = false) => {
  sounds.hour("orbit");
  cross(() => {
    setInside(room);
    walker.position.copy(to);
    if (room) { flightK = 0; flyBy(0); }
    sounds.hour("answer");
    if (opening) encounter.shot("door", to, () => whisper("A lantern waits straight ahead. White pawprints lead west."));
  });
};
const throughGate = id => {
  if (id === "return") {
    tales.gate = tales.outside = true;
    moveBetween(sanctum.entry, "sanctum");
  } else if (tales.gate) {
    const first = !tales.outside;
    tales.outside = true;
    moveBetween(threshold.step, false, first);
  } else encounter.say(id, "The sleeping door", doors.gate, [!tales.fox ?
    "A rust-red sleeper guards the threshold. Something stirs beneath its tail." : "A bell of bronze. A door of stone. One waits for the other."]);
};

const answer = id => {
  const s = pilgrims.sites[id] || doors[id], gift = tales.gifts, world = status();
  if (NAMES[id]) {
    const lines = speak(id, tales, world);
    const star = gift !== tales.gifts ? pilgrims.sites["in-" + id] : null;
    sounds.hour(star ? "homeChord" : "bead");
    encounter.say(id, NAMES[id], s, lines, () => {
      if (star) encounter.shot("star", id === "fox" ? pilgrims.sites["out-fox"].at : star.at);
    });
  } else if (id === "return" || id === "gate") throughGate(id);
  else if (id === "chime") {
    tales.chime = true;
    sanctum.ring(t);
    sounds.hour(tales.gifts === ALL ? "homeChord" : "treble");
    if (tales.gifts === ALL) {
      tales.chorus = true;
      nightAim = 1;
      encounter.shot("sky", doors.gate.at, () => encounter.say("fox", NAMES.fox, pilgrims.sites.fox,
        ["Once, four strangers passed this way. I thought I was waiting for them to come home.",
          "Listen. That fifth note is yours."]));
    } else if (tales.fox) tales.gate = true;
    else if (!tales.gate) encounter.say(id, "Bronze bell", s, ["One ear turns in the garden. The little fox can hear you."]);
  } else if (id === "tablets") {
    tales.tablets = true;
    encounter.say(id, "The worn stone", s, readStone(world));
  } else if (id === "pool") {
    const first = !tales.pool;
    tales.pool = true;
    if (world.watch && !tales.star) {
      tales.star = true;
      nightAim = 1;
      sounds.hour("stars");
      encounter.say(id, "Still water", s, ["A star slips between the hands of the watch. In the water, a second fox looks up."]);
    } else {
      nightAim = 1 - nightAim;
      sounds.hour(nightAim ? "glassDown" : "glassUp");
      if (first) encounter.say(id, "Still water", s, ["The pool turns over the sky. Outside, a touch of the ringed planet does the same."]);
    }
  } else if (id.includes("-")) {
    const [direction, name] = id.split("-");
    if (hasGift(tales, name)) {
      const other = pilgrims.sites[(direction === "out" ? "in-" : "out-") + name];
      tales.gate = true;
      moveBetween(other.step, other.room);
    } else encounter.say(id, "An empty socket", s, [giftHints[name]]);
  } else {
    const before = tales.bends + tales.seam;
    const lines = tie(tales, id);
    sounds.hour(tales.bends + tales.seam === before ? "bass" : lines.length ? "twoVoices" : "glassUp");
    if (lines.length) encounter.say(id, id.startsWith("moon") ? "The crossing" : "Red silk", s, lines);
  }
  store();
};
const approach = id => {
  const site = pilgrims.sites[id] || doors[id];
  const finish = () => {
    if (!busy() && !site.hit.userData.off && walker.position.distanceTo(site.step) < 1.05) answer(id);
  };
  if (walker.position.distanceTo(site.step) < 0.46) finish();
  else walkTo(site.step.clone(), finish);
};
const offerStory = (offer, mesh, u) => {
  const id = u.story || u.sanctum, s = pilgrims.sites[id] || doors[id];
  if (NAMES[id]) {
    // Whichever side you arrive from, you can get their attention.
    const facing = s.at.clone();
    facing.z += walker.position.z < facing.z ? -1.14 : 1.14;
    offer(mesh, u, "Talk", facing, mesh, 3.65);
    offer(mesh, u, "Talk", s.step, mesh, 3.65);
  } else offer(mesh, u, s.verb || verbs[id], s.step, mesh, 2.45);
};

// A first piece of practical guidance, then the picture belongs to the player.
// Leave the runes themselves to be read from the stone.
let helpUntil = 0;
const whisper = (line, seconds = 7) => {
  hint.textContent = line;
  hint.classList.remove("gone");
  helpUntil = t + seconds;
};
const takeLamp = () => {
  lantern.take();
  if (!tales.lamp && !inside && !below && !key.taken()) {
    tales.lamp = true;
    sounds.hour("glassUp");
    whisper("By night, carry the light south beyond the lone door. Touch the planet to turn the sky.", 10);
  }
  store();
};
const lastPlace = new THREE.Vector3();
const storyFrame = () => {
  if (!inside && there("pilgrims") && !busy() && runes.word() === "wind" && flightK > 0.5
      && lastPlace.distanceTo(walker.position) < 12 && pilgrims.catchWind(tales, lastPlace, walker.position)) {
    sounds.hour(tales.wind === RIBBONS ? "homeChord" : "glassUp");
    if (tales.wind === RIBBONS) whisper("A laugh above the little obelisk.");
    store();
  }
  lastPlace.copy(walker.position);
  if (helpUntil && t > helpUntil) { helpUntil = 0; hint.classList.add("gone"); }
};

/* Shells and stars carry the wanderer between places, with a dip to dark. */
const CROSSING = { half: 0.39, near: 0.9 };   // seconds to dip to dark, and how near a shell's lip to listen
let crossing = null;
const cross = (arrive, rising = false) => {
  held = null;
  hideTag();
  walkTo(walker.position.clone());
  crossing = { t: 0, arrive, rising };
};
const crossFrame = (dt) => {
  const c = crossing, first = c.stair ? surface.gangway.time : c.rising ? LISTEN.rise : CROSSING.half;
  c.t += dt;
  const k = reduceMotion ? 2 : c.t < first ? c.t / first : Math.min(2, 1 + (c.t - first) / CROSSING.half);
  if (c.rising && k < 1) walker.position.y = upwell.high * smooth(k);
  if (c.stair && k < 1) {
    const next = surface.gangway.path(k);
    lastMove.dx = next.x - walker.position.x;
    lastMove.dz = next.z - walker.position.z;
    lastMove.moved = Math.hypot(lastMove.dx, lastMove.dz);
    walker.position.copy(next);
  }
  if (k >= 1 && c.arrive) {
    c.arrive();
    c.arrive = null;
    lensAtOnce = arrived = true;
    walkTo(walker.position.clone());
    store();
  }
  const dim = c.stair && k < 1 ? THREE.MathUtils.smoothstep(k, 0.78, 1) : c.rising && k < 1 ? THREE.MathUtils.smoothstep(k, 0.62, 1) : smooth(1 - Math.abs(1 - k));
  if (shade) shade.style.opacity = dim.toFixed(3);
  if (k === 2) crossing = null;
  return !!c.stair && k < 1;
};
const listen = (index) => {
  const stations = shells.stations, from = stations[index];
  walkTo(from.step.clone(), () => {
    if (busy() || inside || below || walker.position.distanceTo(from.step) > CROSSING.near) return;
    sounds.hour("shell");
    if (!progress.shells?.[from.id]) {
      progress.shells = { ...progress.shells, [from.id]: true };
      for (const s of stations) s.refresh();
      store();
      return;
    }
    const n = stations.length;
    for (let i = 1; i < n; i++) {
      const other = stations[(index + n + (nightAim ? -i : i)) % n];
      if (!progress.shells[other.id]) continue;
      cross(() => { walker.position.copy(other.step); sounds.hour("answer"); });
      break;
    }
  });
};

/* The rabbit's gift comes home. Remember one walk at a time, keeping
   the harbour's last complete recording separate. A touched star holds
   its note as long as this duet lasts. No one has to beat a clock. */
const PLAIN_DUET = { contact: 0.96, forget: 20, listen: 1.15 };    // feet on a note, range of the echo, reach on a walk
let duet = null;
const onPlain = () => progress.harbour.gift && !inside && !below && !underTower && !high && !editorStage.frame;
const beginDuet = site => {
  const { stone } = site;
  homeEchoes.origin.copy(site.group.position);
  homeEchoes.memory().begin(stone.x, stone.z);
  duet = { site, voice: null, notes: new Set(), on: null, heard: false };
  sounds.hour("bead");
};
const visitEcho = id => {
  if (!onPlain()) return;
  const target = homeEchoes.targets.get(id);
  if (!target || target.hit.userData.off) return;
  const site = homeEchoes.sites[target.index];
  const walk = (item, then) => walkTo(item.at.clone(), () => {
    if (busy() || !onPlain() || walker.position.distanceTo(item.at) > PLAIN_DUET.listen) return;
    then();
  });
  // Each floating picture leads to the next shore, even in the sea.
  // Arrive far enough back to see the next carving before stepping on it.
  if (target === site.prize) {
    walk(site.stone, () => {
      const shores = homeEchoes.sites;
      const next = shores[(site.index + shores.length - 1) % shores.length];
      sounds.hour("orbit");
      cross(() => { walker.position.copy(next.landing); sounds.hour("answer"); });
    });
    return;
  }
  if (target === site.stone || site !== duet?.site) {
    walk(site.stone, () => {
      beginDuet(site);
      if (target !== site.stone) walkTo(target.at.clone());
    });
  } else walkTo(target.at.clone());
};
const duetFrame = (dt) => {
  if (!duet) return;
  const { site, notes } = duet, { bells, stars } = site;
  const p = walker.position, origin = site.group.position, memory = homeEchoes.memory();
  if (!onPlain() || p.distanceTo(origin) > PLAIN_DUET.forget) {
    memory.clear();
    duet = null;
    return;
  }
  if (busy()) return;
  const x = p.x - origin.x, z = p.z - origin.z;
  const near = item => Math.hypot(p.x - item.at.x, p.z - item.at.z) < PLAIN_DUET.contact;
  memory.sample(x, z, dt);
  for (const star of stars) if (!notes.has(star) && near(star)) {
    notes.add(star);
    sounds.hour("glassUp");
  }
  const bell = bells.find(near);
  if (bell && bell !== duet.on) {
    if (memory.recording()) {
      duet.voice = bell;
      memory.finish(x, z);
    }
    sounds.hour(musicSide(bell.x));
  }
  duet.on = bell;
  if (!memory.settled()) return;
  if (!duet.heard) {
    duet.heard = true;
    sounds.hour(musicSide(duet.voice.x));
  }
  if (!bell || bell === duet.voice || notes.size !== stars.length) return;
  progress.harbour.keeps |= 1 << site.index;
  sounds.hour(progress.harbour.keeps === 7 ? "homeChord" : "twoVoices");
  store();
  memory.clear();
  duet = null;
};

/* Through the fourth time's water. Follow the fish over the current or touch
   the picture to go up. The pool in the roof is always a way back down. */
const CHIMES = ["lowBell", "midBell", "highBell"];   // from west to east
const LISTEN = { beat: 0.94, rise: 1.65, near: 0.84, step: 0.98 };   // seconds per bell and for the ascent, reach and pool radius
let echo = null;
const sailing = () => underSea() && runes.word() === "sail";
const surfacing = () => {
  if (!sailing() || crossing) return;
  sounds.hour("current");
  sunShade(false);   // no floor between the water and the bell roof
  cross(() => {
    setInside("surface");
    walker.position.copy(surface.entry);
    flightK = 0;
    flyBy(0);
  }, true);
};
const dive = (ferry) => {
  if (inside !== "surface" || crossing || (ferry && progress.song !== MELODY.length)) return;
  echo = null;
  sounds.hour("current");
  cross(() => {
    setInside(false);
    walker.position.copy(ferry ? shells.stations[1].step : upwell.out);
    flightK = sailing() ? 1 : 0;
    flyBy(flightK);
  });
};
const playBell = (i) => { sounds.hour(CHIMES[i]); surface.strike(i); };
// The last safe place is under the ropes until the walker reaches the wharf.
const board = () => {
  if (inside !== "surface" || busy() || progress.song !== MELODY.length) return;
  echo = null;
  store();
  sounds.hour("whale");
  cross(() => {
    setInside("harbour");
    walker.position.copy(harbour.entry);
  });
  sunShade(false);   // the hanging stair casts nothing on the open sea
  crossing.stair = true;
};
const leaveQuay = () => {
  if (inside !== "harbour" || busy()) return;
  cross(() => {
    setInside("surface");
    walker.position.copy(surface.gangplank);
    walker.position.z += 1.8;
  });
};
/* Three echo stones remember walks across the deck. A replay holds its
   final note indefinitely. Only a deliberate touch of the stone erases it. */
const PAIR = { pad: 1.04, fork: 1.06, repeat: 1.1, bridge: 0.6 };  // contact radii and distance from the edge
let tracing = null, answering = 0, onSpan = false, ringing = null;
const musicSide = side => side < 0 ? "lowBell" : "highBell";
const localDeck = () => ({ x: walker.position.x - harbour.origin.x, z: walker.position.z - harbour.origin.z });
const markTrail = (i) => {
  const { courts, memory } = harbour.stones();
  tracing = i;
  ringing = null;
  answering = 0;
  // A cancelled walk or a reload keeps the last complete voice.
  onSpan = false;
  memory.begin(0, courts[i].start);
  sounds.hour("bead");
  store();
};
const pairMade = (i) => {
  const h = progress.harbour;
  if (h.scores & (1 << i)) return;
  h.scores |= 1 << i;
  sounds.hour(i === 2 ? "twoVoices" : "lockNote");
  store();
};
const returnVoice = (i, b) => {
  const h = progress.harbour, stones = harbour.stones(), row = stones.courts[i];
  const { memory } = stones;
  b.age = 0;
  sounds.hour(musicSide(b.side));
  if (tracing === i) {
    const { x, z } = localDeck();
    const path = memory.finish(x, z);
    h.trace = { row: i, side: b.side, path };
    tracing = null;
    answering = 0;
    ringing = b;
    store();
  } else if (h.trace?.row === i && b.side === h.trace.side) {
    memory.play(0, row.start, h.trace.path);
    ringing = b;
    answering = 0;
  }
};
const tapStone = (id) => {
  const stones = harbour.stones(), at = stones.spots.get(id);
  if (!at) return;
  const visit = (target, act) => walkTo(target.clone(), () => {
    if (busy() || inside !== "harbour" || walker.position.distanceTo(target) > PAIR.repeat) return;
    act();
  });
  const bell = stones.controls.find(b => b.name === id);
  const i = stones.courts.findIndex(row => row.bells.includes(bell));
  const chime = id === "low" || id === "high";
  const which = chime ? 2 : i;
  if (id.startsWith("stone")) return visit(at, () => markTrail(Number(id.at(-1))));
  const go = () => visit(at, () => { if (bell) returnVoice(i, bell); });
  // A direct tap from the bell must lead over the boards, not cut across a corner.
  const lip = GAP.z + GAP.d / 2;
  if (id === "pin" && localDeck().z >= lip && progress.harbour.trace?.row === 1) {
    visit(harbour.point(GAP.x, lip + PAIR.bridge), go);
  } else if (which >= 0 && tracing !== which && (tracing !== null || progress.harbour.trace?.row !== which)) {
    // Following the first bell also leads a newcomer over its memory stone.
    visit(stones.spots.get("stone" + which), () => { markTrail(which); go(); });
  } else go();
};
const streetFrame = (dt, t) => {
  if (inside !== "harbour" || busy()) return;
  const stones = harbour.stones(), { memory, courts } = stones, h = progress.harbour;
  const { x, z } = localDeck();
  if (tracing !== null) memory.sample(x, z, dt);
  memory.frame(dt, t);
  const shadow = memory.ghost.position;
  if (ringing && memory.settled()) {
    ringing.age = 0;
    sounds.hour(musicSide(ringing.side));
    ringing = null;
  }
  // The two inlaid chimes must both sound, one under each cloak.
  for (const [j, fork] of courts[2].forks.entries()) {
    const bit = 1 << j, f = fork.position;
    if (tracing === null && h.trace?.row === 2 && !(answering & bit)) {
      const by = (u, v) => Math.hypot(u - f.x, v - f.z) < PAIR.fork;
      const itsSide = h.trace.side === (j ? 1 : -1);
      const old = h.trace.path.some(([u, v]) => by(u, v + courts[2].start));
      if (itsSide ? by(shadow.x, shadow.z) || (memory.settled() && old) : by(x, z)) {
        answering |= bit;
        sounds.hour(j ? "treble" : "bass");
      }
    }
    stones.light(j, (h.scores & 4) || (answering & bit));
  }
  if (!h.trace || !memory.settled()) return;
  const { row, side } = h.trace;
  if (row === 1) {
    // Catch the span from above. Taking a back street to the far bank cannot latch it.
    const lip = GAP.z + GAP.d / 2;
    if (stones.lowered() && z > lip - PAIR.bridge && z <= lip && Math.abs(x - GAP.x) < GAP.w / 2) onSpan = true;
    if (onSpan && Math.hypot(x - GAP.x, z - stones.pinZ) < PAIR.pad) pairMade(1);
    if (z > lip || Math.abs(x - GAP.x) > GAP.w / 2 + PAIR.bridge) onSpan = false;
    return;
  }
  const other = courts[row].bells.find(b => b.side !== side);
  const pad = other.pad.position;
  if (Math.hypot(x - pad.x, z - pad.z) < PAIR.pad && (!row || answering === 3)) {
    if (!(h.scores & (1 << row))) {
      for (const bell of courts[row].bells) bell.age = 0;
    }
    pairMade(row);
  }
};
/* Four seas pass in order. A turn of the helm can call the next one early.
   Nobody travelling the arcades has to race a closing shutter. */
const SEASONS = ["evening", "forest", "storm", "stars"];
const SKIES = { passage: 78, rest: 2, near: 1.1 };  // seconds to a new horizon, rest before a crossing, reach
let passageTime = 0, portRest = 0;
const changeCourse = () => {
  if (inside !== "harbour" || busy()) return;
  const h = progress.harbour;
  passageTime = portRest = 0;
  cross(() => {
    h.region = (h.region + 1) % SEASONS.length;
    sounds.hour(SEASONS[h.region]);
  });
};
const courseFrame = (dt, moving) => {
  if (inside !== "harbour" || busy() || reduceMotion || document.hidden) return;
  passageTime += dt;
  portRest = moving ? 0 : portRest + dt;
  if (passageTime >= SKIES.passage && portRest > SKIES.rest && tracing === null) changeCourse();
};
/* The four lenses and the three pairs are inlaid in the door. If a pair
   is missing the tone is low. A missing lens answers in glass. */
const OBSERVATORY = { reach: 0.85, step: 0.58 };   // the last pace to a planet or to the way out
const domeReady = (h) => h.seen || (h.scores === 7 && h.charts === 15);
const admit = () => {
  const h = progress.harbour;
  if (!domeReady(h)) {
    sounds.hour(h.scores === 7 ? "bead" : "bass");
    return;
  }
  sounds.hour("stars");
  cross(() => {
    setInside("orrery");
    walker.position.copy(orrery.entry);
  });
};
const leaveDome = () => {
  if (inside !== "orrery" || busy()) return;
  cross(() => {
    setInside("harbour");
    walker.position.copy(harbour.helm().spot.get("dome"));
  });
};
const planets = (id) => {
  const at = orrery.step(id);
  walkTo(at.clone(), () => {
    if (busy() || inside !== "orrery" || walker.position.distanceTo(at) > OBSERVATORY.reach) return;
    if (id === "exit") return leaveDome();
    const h = progress.harbour, note = orrery.use(id, h);
    if (!note) return;
    if (note === "rabbit") h.gift = true;
    sounds.hour({ lift: "glassUp", swap: "glassDown", match: "lockNote", reveal: "orbit", rabbit: "hare" }[note]);
    store();
  });
};
const skyCase = (id) => {
  const { spot } = harbour.helm(), h = progress.harbour;
  const lens = id.startsWith("lens") ? Number(id.at(-1)) : -1;
  const closed = lens >= 0 && lens !== h.region;
  const at = spot.get(closed ? "helm" : id);
  if (!at) return;
  passageTime = 0;
  walkTo(at.clone(), () => {
    if (busy() || inside !== "harbour" || walker.position.distanceTo(at) > SKIES.near) return;
    if (id === "helm") return changeCourse();
    if (closed) { sounds.hour("bead"); return; }
    if (id === "dome") return admit();
    if (h.region !== lens) return;
    if (h.charts & (1 << lens)) { sounds.hour(SEASONS[lens]); return; }
    h.charts |= 1 << lens;
    sounds.hour(h.charts === 15 ? "twoVoices" : "lockNote");
    store();
  });
};
const visitPort = (i) => {
  if (harbour.helm().spot.has(i)) return skyCase(i);
  if (i !== "exit") return tapStone(i);
  if (i === "exit") walkTo(harbour.home.clone(), () => {
    if (walker.position.distanceTo(harbour.home) < LISTEN.near) leaveQuay();
  });
};
const soundRoof = (i) => {
  if (i === "board") {
    walkTo(surface.gangplank.clone(), () => {
      if (walker.position.distanceTo(surface.gangplank) < LISTEN.near) board();
    });
    return;
  }
  if (i === "listen") {
    echo = { index: 0, left: 0 };
    return;
  }
  const at = surface.step(i);
  walkTo(at.clone(), () => {
    if (busy() || inside !== "surface" || walker.position.distanceTo(at) > LISTEN.near) return;
    if (i === "dive" || i === "ferry") { dive(i === "ferry"); return; }
    echo = null;
    playBell(i);
    const n = progress.song;
    if (n === MELODY.length) return;
    // A wrong note that starts the tune is already the first note of another try.
    progress.song = i === MELODY[n] ? n + 1 : i === MELODY[0] ? 1 : 0;
    if (progress.song === MELODY.length) sounds.hour("whale");
    store();
  });
};
const roofFrame = (dt) => {
  if (busy() || ending) return;
  if (inside === "orrery" && walker.position.distanceTo(orrery.step("exit")) < OBSERVATORY.step) return leaveDome();
  if (inside === "harbour" && walker.position.distanceTo(harbour.home) < LISTEN.step) return leaveQuay();
  if (sailing() && walker.position.distanceTo(upwell.at) < upwell.near) surfacing();
  if (inside !== "surface") return;
  if (walker.position.distanceTo(surface.dive) < LISTEN.step) return dive(false);
  if (echo && (echo.left -= dt) <= 0) {
    playBell(MELODY[echo.index++]);
    echo.left = LISTEN.beat;
    if (echo.index === MELODY.length) echo = null;
  }
};

const FLOWER_NEAR = 0.95;   // how close the walker comes to the flower
const COPY_NEAR = 4.5;      // a click on the wanderer's copy from within this distance is answered (three dots); from further off it only walks you toward him
const COPY_BESIDE = 1.6;    // …to a spot this far from where he was when you clicked
const DOTS_LAST = 2600;     // ms the three dots stay above him
const TAKE_NEAR = 0.85;     // how close it comes to a thing it picks up (the lantern, the key)
// go and stand by a thing, on the side you come from; then do what you came for (at once, if you already stand there)
const reach = (at, near, then) => {
  const p = walker.position, dx = p.x - at.x, dz = p.z - at.z, d = Math.hypot(dx, dz) || 1;
  if (d < near + 0.3) then();
  else walkTo(new THREE.Vector3(at.x + dx / d * near, 0, at.z + dz / d * near), then);
};
let tapped = null;          // { stone, until }: the stone you clicked last
// where to stand to look at a tall front stone: at its left or at its right (`stands` in stones.js), whichever side you come from
const standBy = (stone) => stone.stands[walker.position.x < stone.view.x ? 0 : 1];
renderer.domElement.addEventListener("click", e => {
  if (busy()) return;
  // the click that ends a long press only lets go; it shouldn't also count as a click on what lies under it
  if (lastHold && lastHold.used && performance.now() < lastHold.suppressUntil) { lastHold = null; return; }
  if (performance.now() - pinchedAt < PINCH_QUIET) return;   // nor does a finger lifted after zooming
  if (performance.now() - draggedAt < DRAG_QUIET) return;    // nor does letting go of a runestone
  if (performance.now() < stickQuiet) return;                // nor does lifting the finger that steered with the stick
  interact(pick(e));
});
const interact = hit => {
  // close to the rune stone: a click on the sky or the ground sends the lens back to the wanderer
  if (studying && (!hit || hit.ground)) leaveStone();
  // and so does any click away from another tall stone that is being looked at, except one on the planet in the sky
  if (!hit || !(hit.planet || hit.stone === visiting)) visiting = null;
  if (!hit || !(hit.planet || (hit.sight !== undefined && island.sights[hit.sight] === sighting))) sighting = null;   // (and from what is looked at under the dome of the island in the sky)
  if (!hit || !hit.dial) wantDial = false;   // and one away from the dial ends the turning of its hands
  if (!hit) return;
  hint.classList.add("gone");
  // A fresh tap after landing is deliberate. Keep the guard against a held stick or key.
  if (inside === "ruins" && !steer.way()?.k) { stays = false; rested = 0; }
  if (hit.passage) {
    const at = new THREE.Vector3(mountain.gate.x, 0, -WORLD);
    walkTo(at, () => { if (!below && time !== "sea" && walker.position.distanceTo(at) < DOOR_NEAR.door) pass(true, "passage"); });
    return;
  }
  if (hit.story || hit.sanctum) { approach(hit.story || hit.sanctum); return; }
  if (hit.upwell) { walkTo(upwell.at.clone()); return; }
  if (hit.orrery) { planets(hit.orrery); return; }
  if (hit.port) { visitPort(hit.port); return; }
  if (hit.sounder !== undefined) { soundRoof(hit.sounder); return; }
  if (hit.homeEcho) { visitEcho(hit.homeEcho); return; }
  if (hit.shell !== undefined) { listen(hit.shell); return; }
  // the planet turns day into night and night into day, and answers (below); while the day turns and it rests, a click does nothing
  if (hit.planet) { if (planetReady()) { nightAim = nightAim ? 0 : 1; restFor = REST; sky.answer(); hail = { t: 0, right: sky.planet.x >= stage.clientWidth / 2 }; } return; }
  // the open door in the rock: go and stand before it, then walk in. Inside, the patch of light on the floor is the way out
  // the slab west of the torch, once it stands open: go to it and in, to the head of the long stair
  if (hit.slabway) { if (slabOpen() && time !== "sea") { const at = slabStep(); walkTo(at, () => { if (walker.position.distanceTo(at) < 0.6) pass(true, "ascent"); }); } return; }
  // the bowl under the island: to light it with the warm flame, or (once it burns) to rise on its warm air ("the Wind Ruins" below)
  if (hit.firebowl) { const v = island.fire; walkTo(v.step, () => { if (walker.position.distanceTo(v.step) > DOOR_NEAR.door) return; if (v.isLit()) lift(); else if (lantern.held() && lantern.warm() && !underSea()) lightFireBowl(); }); return; }
  // a sundial of the Ring of Hours: go and stand before it. Whoever carries the pointer sets it into the slot ("the Ring of Hours" below)
  if (hit.hourdial) { const d = hourRing.dials.find(d => d.name === hit.hourdial); const at = d.stand(hour); if (atDial(d)) walkTo(at.clone(), () => { if (walker.position.distanceTo(at) < HOURS.near && progress.pointer && !hourRing.dials.some(d => d.isSet()) && !busy()) setPointer(d); }); return; }
  // the orchard's grille: go and stand at it, on the side the wanderer is on (from inside, coming that close lifts its latch: hoursFrame())
  if (hit.hourgrille) { const G = hourRing.orchard.grille; walkTo((walker.position.distanceTo(G.inside) < walker.position.distanceTo(G.outside) ? G.inside : G.outside).clone()); return; }
  // the orchard's tall tree: go and take a seed pod from it. The empty bed by the pool: go and set the pod into it
  if (hit.hourpod) { const at = hourRing.orchard.tree.stand; walkTo(at.clone(), () => { if (walker.position.distanceTo(at) < HOURS.near && hour === "then" && !podHeld && !seedSet && !busy()) takePod(); }); return; }
  if (hit.hourwinch) { const at = hourRing.tower.wheel.stand; walkTo(at.clone(), () => { if (walker.position.distanceTo(at) < HOURS.near && hour === "then" && !bridgeDown && !busy()) lowerBridge(); }); return; }
  if (hit.hourbar) { const B = hourRing.hall.door; walkTo((walker.position.distanceTo(B.inside) < walker.position.distanceTo(B.outside) ? B.inside : B.outside).clone()); return; }
  // a sign over the tower's top door: whoever stands on the landing before it touches it; from elsewhere in the tower the wanderer goes toward it first
  // (from the middle floor to the foot of the stair that leads up to it: the straight way to the landing is no way)
  if (hit.hoursign) { const T = hourRing.tower; if (onLanding()) touchSign(hit.hoursign); else if (hour === "then" && towered && !upTop) walkTo((Math.abs(hourGround() - T.top) < HOURS.level ? T.stair : T.landing).clone()); return; }
  // the third hand on the great dial in the hour chamber: go and take it
  if (hit.hourhand) { const at = hourRing.tower.chamber.hand; walkTo(at.clone(), () => { if (walker.position.distanceTo(at) < HOURS.near && upTop && !handHeld && !busy()) takeHand(); }); return; }
  // the sluice wheel in the water house: go and turn it. The tower's lowest door, dry once the pool is: go to it (whoever comes that near is taken in: hoursFrame())
  if (hit.hoursluice) { const at = hourRing.water.wheel.stand; walkTo(at.clone(), () => { if (walker.position.distanceTo(at) < HOURS.near && hour === "then" && !poolDry && !busy()) drainPool(); }); return; }
  if (hit.hourlow) { walkTo(hourRing.low.step.clone()); return; }
  if (hit.hourbed) { const at = hourRing.seed.stand; walkTo(at.clone(), () => { if (walker.position.distanceTo(at) < HOURS.near && hour === "then" && podHeld && !busy()) setSeed(); }); return; }
  if (hit.doorway && below) return;   // underneath the door in the rock leads nowhere yet
  if (hit.doorway) { const at = rockStep(); walkTo(at, () => { if (walker.position.distanceTo(at) < 0.6) pass(true, "rock"); }); return; }
  if (hit.way) { const at = ROOMS[inside].room.entry; walkTo(at, () => { if (walker.position.distanceTo(at) < 0.6) leave(); }); return; }
  // the Lamp Well: a way on into its next room (go and stand before it, then through, if it is open); and a ring in the floor
  // (go to it, and set the lantern down in it)
  if (hit.to) { const w = LAMP_WAYS[hit.to], at = w.step(); walkTo(at, () => { if (walker.position.distanceTo(at) < DOOR_NEAR.door && w.open()) goOn(hit.to); }); return; }
  // the slab on its pivot in the east wing's last room: go and stand beside it, then push it a quarter round
  // a tide wheel in the Tide Halls: go and stand before it, where the wanderer is (on the floor, on the float, on the ledge), then turn it
  if (hit.tide !== undefined) { const v = ROOMS[inside].room.wheel, at = v.stand(hit.tide); if (at) walkTo(at, () => { if (walker.position.distanceTo(at) < v.near && v.turn(hit.tide)) store(); }); return; }
  if (hit.turn) { const v = ROOMS[inside].room.pivot; walkTo(v.stand, () => { if (walker.position.distanceTo(v.stand) < v.near) { v.push(); store(); } }); return; }
  if (hit.ring !== undefined) {
    const ring = ROOMS[inside].room.rings[hit.ring], room = inside;
    if (lantern.held()) reach(ring.at, RING.near, () => { if (lantern.held() && inside === room) { lantern.plant(room, ring.at, ring.north, ring.deep || 0); store(); } });
    return;
  }
  // the west wing: the bar across the real door, in the cell behind the arch's wall (go and stand before it, then lift it);
  // and the arch on its rail in the wing's last room (go and stand beside it, then push it one stop along)
  if (hit.bar) { const v = ROOMS[inside].room.bar; walkTo(v.stand, () => { if (walker.position.distanceTo(v.stand) < v.near) { v.lift(); store(); } }); return; }
  if (hit.push) { const v = ROOMS[inside].room.rail, plan = v.plan(walker.position); walkTo(plan.stand, () => { if (walker.position.distanceTo(plan.stand) < v.near) { v.push(plan.dir); store(); } }); return; }
  // the north wing: a capstan in the room with the turning beam (go and stand beside it, then push: the beam goes half round)
  if (hit.capstan !== undefined) { const r = ROOMS[inside].room, v = r.capstans[hit.capstan]; walkTo(v.stand, () => { if (walker.position.distanceTo(v.stand) < v.near) { r.push(); store(); } }); return; }
  // the hearth's niche: go and stand before it, then hold the lantern up to the flame (if it is carried, and has not caught it yet)
  // a great vane up on the island: go to it, if it stands on the floor the wanderer is on (coming near is what turns it, "the Wind Ruins" below)
  if (hit.vane) { const v = island.vanes.find(v => v.name === hit.vane); if (v && Math.abs(high - v.top) < 0.5) walkTo(v.at.clone()); return; }
  // the stairwell's doorway under the island, or the open trapdoor in the court: go to it (stepping there is what takes the wanderer through)
  // (and the well on the high terrace, the head of the shaft inside the drum)
  if (hit.shaft) { const e = hit.shaft === "up" ? island.shaft.below : hit.shaft === "well" ? island.flue.above : island.shaft.above; if (Math.abs(high - e.top) < 0.5) walkTo(e.step.clone()); return; }
  // a stone with a picture, the relief or the stone ring under the dome: go and stand before it, and the lens comes
  // close (studyFrame)
  if (hit.sight !== undefined) { const s = island.sights[hit.sight]; if (Math.abs(high - s.top) < 0.5) { sighting = s; walkTo(s.stand.clone()); } return; }
  // the bronze ring under the dome (or the pointer high on the rib, which only the ring reaches): go to its low side
  // (stepping there is what lets it take the wanderer along)
  if (hit.windring) { const r = island.ring; if (Math.abs(high - r.top) < 0.5) walkTo(r.step.clone()); return; }
  // the bowl in the court of winds, once its lid is off: go and stand before it, to light it with the warm flame (once it
  // burns, stepping there is what lets its warm air carry the wanderer into the gate and up)
  if (hit.courtbowl) { const b = island.court; if (Math.abs(high - b.top) < 0.5) walkTo(b.step.clone(), () => { if (walker.position.distanceTo(b.step) < DOOR_NEAR.door && island.gate.isOpen() && !b.isLit() && lantern.held() && lantern.warm() && !busy()) lightCourtBowl(); }); return; }
  // a bowl on the weather stairs: go and stand before it, if it stands on the stone the wanderer is on: to light it with the
  // warm flame (once it burns, stepping there is what lets its warm air carry the wanderer up)
  if (hit.liftbowl !== undefined) { const b = island.lifts[hit.liftbowl]; if (Math.abs(high - b.top) < 0.5) walkTo(b.step.clone(), () => { if (walker.position.distanceTo(b.step) < DOOR_NEAR.door && !b.isLit() && lantern.held() && lantern.warm() && !busy()) lightLiftBowl(b); }); return; }
  if (hit.hearth) { const v = hearth.flame; walkTo(v.stand, () => { if (walker.position.distanceTo(v.stand) < v.near && lantern.held() && !lantern.warm()) warmLantern(); }); return; }
  // the bowl on the well's floor: go and stand before it. A lantern that holds the hearth's flame lights it; once it
  // burns, its warm air carries the wanderer up the shaft
  if (hit.bowl) { const v = lampWell.bowl; walkTo(v.step, () => { if (walker.position.distanceTo(v.step) > DOOR_NEAR.door) return; if (v.isLit()) goOn("updraft"); else if (lantern.held() && lantern.warm()) lightBowl(); }); return; }
  // the cottage's stairs: go to their foot, then up into the attic
  // a window in the room behind the stone door: go and stand under it; the one that glows opens ("the stone room" below)
  if (hit.pane !== undefined) { const i = hit.pane, at = stoneRoom.standAt(i); walkTo(at, () => { if (walker.position.distanceTo(at) < 0.6 && stoneRoom.next(i)) openPane(i); }); return; }
  // the opening at the far end of the hall: go and stand before it, then out to the far side
  if (hit.far) { const at = passage.opening.step; walkTo(at, () => { if (walker.position.distanceTo(at) < DOOR_NEAR.door) pass(true, "far"); }); return; }
  if (hit.up) { const at = house.stairs.foot; walkTo(at, () => { if (walker.position.distanceTo(at) < DOOR_NEAR.door) pass(true, "attic"); }); return; }
  // the dial: go and stand before its middle, on the side you come from. With the watch on the bedroll and the hollow empty,
  // the wanderer sets it in. Once the watch is in: go and stand beside the dial; there the lens comes close and the hands can be turned.
  // The third hand from the Ring of Hours is set in the same way, the first time the dial is clicked with it on the bedroll
  if (hit.dial) {
    if (!tuning) dialSide = sideOfDial();
    const before = room.before[dialSide];
    if (room.hasWatch() && handHeld && !room.hasHand() && !tuning) walkTo(before, () => { if (walker.position.distanceTo(before) < 0.5) setting = { t: 0, hand: true }; });   // with the third hand on the bedroll: it is set into the dial's middle first
    else if (room.hasWatch()) { wantDial = true; if (!tuning) walkTo(room.aside[dialSide]); }
    else walkTo(before, () => { if (hasWatch && walker.position.distanceTo(before) < 0.5) setting = { t: 0 }; });
    return;
  }
  if (hit.flower) {
    // go and stand by it, facing it; then it comes back to life
    const p = walker.position, dx = p.x - flower.at.x, dz = p.z - flower.at.z, d = Math.hypot(dx, dz);
    if (d < FLOWER_NEAR + 0.3) flower.bloom();
    else walkTo(new THREE.Vector3(flower.at.x + dx / d * FLOWER_NEAR, 0, flower.at.z + dz / d * FLOWER_NEAR), () => flower.bloom());
    return;
  }
  if (hit.lantern) { reach(lantern.at, TAKE_NEAR, takeLamp); return; }
  // the key hangs on the lantern's staff from then on, where you can see that you have it
  if (hit.key) { reach(key.at, TAKE_NEAR, () => { key.take(); lantern.key(true); whisper("A house is cut into the brass. East, beyond the dry river."); store(); }); return; }
  if (hit.tree) {
    // go to the hole, on the side you come from; there the wanderer kneels and reaches in. Once the watch is out there is nothing more in it
    const side = walker.position.x < tree.hole.x ? -1 : 1, at = new THREE.Vector3(tree.hole.x + side * KNEEL_AT.beside, 0, tree.hole.z + KNEEL_AT.before);
    walkTo(at, hasWatch ? null : () => { if (walker.position.distanceTo(at) < 0.5) fetching = { t: 0, side, from: walker.position.clone() }; });
    return;
  }
  if (hit.ajal) {
    // from afar: go and stand before him. Already standing before him: step into his cloak
    if (hit.himself && Math.hypot(walker.position.x - AJAL.x, walker.position.z - AJAL.z) < EMBRACE_NEAR) embrace();
    else walkTo(new THREE.Vector3(AJAL.x + (walker.position.x < AJAL.x ? -1.6 : 1.6), 0, AJAL.z + 0.4));
    return;
  }
  if (hit.cottage) {
    // with the key the door is unlocked and swings open; without it the house stays shut. Once it stands open and the copy has
    // come out, the wanderer goes to the foot of the steps and in
    const foot = cottage.way[2];
    if (houseOpen()) walkTo(foot, () => { if (walker.position.distanceTo(foot) < DOOR_NEAR.door) pass(true, "house"); });
    else if (cottage.unlocked()) walkTo(cottage.front);
    else if (key.taken() && (where() === "now" || where() === "ajal")) walkTo(cottage.front, () => { cottage.unlock(); lantern.key(false); });   // in another time its key does not turn
    else { walkTo(cottage.front); showCottageNote(); }
    return;
  }
  // the wanderer's copy: he takes no notice of anyone. From close by, three dots float above him for a moment and go with him;
  // from further off the walker heads for where he is
  if (hit.copy) {
    if (Math.hypot(walker.position.x - copy.at.x, walker.position.z - copy.at.z) < COPY_NEAR) showNote(copy, `<b>• • •</b>`, DOTS_LAST);
    else reach(copy.at, COPY_BESIDE, () => {});
    return;
  }
  // the lost runestone: pick it up. It hangs on the bedroll until the wanderer comes to the stone with the slots
  if (hit.rune) { reach(runes.lostAt(hit.rune), TAKE_NEAR, () => { runes.take(hit.rune); if (hit.rune === "w") whisper("Carry this sign to the first stone on the left of the avenue."); store(); }); return; }
  // the door in the ground: go to its foot; there it swings open. Once it stands open, the wanderer goes down its steps
  if (hit.trapdoor) {
    walkTo(trapdoor.foot, () => {
      if (walker.position.distanceTo(trapdoor.foot) > 0.6) return;
      if (trapdoor.isOpen()) go(true); else { trapdoor.swing(); store(); }
    });
    return;
  }
  // the head of the stair in the sea's bed: go to its foot. It is shut, and stays so
  // the head of the stair in the sea's bed: while the lantern's blue light draws the way under its slab, go to it and down
  // into the Tide Halls; else only to its foot. The ring in the paving before it: go and set the lantern down in it
  if (hit.seastair) { if (seaWayOpen()) { const at = seaStair.way.step; walkTo(at, () => { if (walker.position.distanceTo(at) < DOOR_NEAR.door && seaWayOpen()) pass(true, "tidestair"); }); } else walkTo(seaStair.foot); return; }
  if (hit.searing) { if (lantern.held()) reach(seaStair.ring.at, RING.near, () => { if (lantern.held() && underSea()) { lantern.plant(SEA_RING, seaStair.ring.at, true); store(); } }); return; }
  // the stairs on the plain underneath: go to their foot, and up
  if (hit.stairs) { walkTo(under.foot, () => { if (walker.position.distanceTo(under.foot) < 0.6) go(false); }); return; }
  // Ajal's cloak underneath: kneel at its shadow, or, once it is cloth, put it on ("the empty cloak" below)
  if (hit.cloak) { walkTo(cloak.stand, () => { if (walker.position.distanceTo(cloak.stand) < 0.6) (cloak.isReal() ? putOn : kneelAt)(); }); return; }
  // the stone with the slots: go and stand before it, and the lens comes close
  if (hit.stone === runes.host) { dismissed = false; tapped = { stone: hit.stone, until: performance.now() + 1600 }; if (!studying) walkTo(standBy(hit.stone)); return; }
  // any other tall stone at the front: the same, to look at what is carved into it
  if (hit.stone && hit.stone.stand) { visiting = hit.stone; tapped = { stone: hit.stone, until: performance.now() + 1600 }; if (looking !== hit.stone) walkTo(standBy(hit.stone)); return; }
  // a stone with a window or a door in it, whose turn it is (world/windows.js): go and stand before the face it turns to the
  // avenue, and there it answers
  // the third stone, once its door stands open: go in
  if (hit.stone && there("windows") && windows.door && hit.stone === windows.door.stone && windows.door.isOpen()) {
    const at = stoneStep();
    walkTo(at, () => { if (walker.position.distanceTo(at) < DOOR_NEAR.door) pass(true, "stone"); });
    return;
  }
  if (hit.stone && there("windows") && windows.answers(hit.stone)) {
    const s = hit.stone, at = windows.standFor(s);
    tapped = { stone: s, until: performance.now() + 1600 };
    walkTo(at, () => { if (walker.position.distanceTo(at) < 0.6) { windows.answer(s); store(); } });
    return;
  }
  if (hit.stone) {
    const s = hit.stone, b = s.box;
    // an old stone: stand by its corner, on the side you come from
    const front = new THREE.Vector3(walker.position.x < (b.minX + b.maxX) / 2 ? b.minX - R - 0.4 : b.maxX + R + 0.4, 0, (b.minZ + b.maxZ) / 2 + 1.2);
    walkTo(front);
    tapped = { stone: s, until: performance.now() + 1600 };   // it lights up for a moment (a finger can't hover)
    return;
  }
  if (downBy === "touch") return;   // on a touch screen the stick walks, not a tap on the ground (steering by hand, above)
  walkTo(hit.ground);
  marker.position.set(end().x, 0, end().z);
  markerAge = 0;
};

/* ---------- a single action within reach ----------
   A target may have several click shapes. Offer its walking place once.
   The action goes through interact() just like a tap, including the last
   few steps to an object and its original checks on arrival. */
// While the walker finishes an approach the old verb has already been
// accepted. Wait for arrival, even on a slow screen. Steering is live
// throughout, so a player walking by can still use the second thumb.
const closeEnough = () => (!end() || steering || held?.used) && !editorStage.frame && !frozen && !ending && !busy() && !studying && !looking && !tuning
  && !sighting && !turning && dragging === null && !pinch && !crowd && !document.querySelector("dialog[open]");

const chooseAction = hit => {
  // A second thumb can use the button while the first is still steering.
  // Stop that gesture before it can replace the action's walk on arrival.
  held = null;
  steering = false;
  steerWay = null;
  steer.release();
  walkTo(walker.position.clone());
  markerAge = 1;
  interact(hit);
};

const offerBowl = (offer, mesh, bowl) => {
  if (bowl.isLit() || (lantern.held() && lantern.warm())) {
    offer(mesh, mesh.userData, bowl.isLit() ? "Rise" : "Light", bowl.step, mesh);
  }
};
const offerPickup = (offer, mesh) => {
  const u = mesh.userData;
  if (u.lantern && !lantern.held()) offer(mesh, u, "Take", lantern.at, lantern.lamps[0].at);
  if (u.rune) offer(mesh, u, "Take", runes.lostAt(u.rune), mesh);
};

// Only the visible face of the Ring of Hours, and only on its own floor.
// No hint as to which sign to touch next. They can still be tapped directly.
const offerHour = (offer, mesh) => {
  const u = mesh.userData, h = hourRing;
  if (u.hourdial) {
    const d = h.dials.find(d => d.name === u.hourdial);
    if (atDial(d) && progress.pointer && !h.dials.some(v => v.isSet())) offer(d, u, "Place", d.stand(hour), d.at);
  } else if (u.hourhand && upTop && !handHeld) offer(mesh, u, "Take", h.tower.chamber.hand, mesh);
  else if (hour === "then" && !upTop) {
    const ground = hourGround() < HOURS.level;
    if (u.hoursign && onLanding() && !topOpen && !missed) {
      offer(mesh, u, "Touch", u.approach, mesh, 4);
    }
    if (u.hourgrille && ground && !grilleOpen && walker.position.distanceTo(h.orchard.grille.inside) < walker.position.distanceTo(h.orchard.grille.outside)) offer(mesh, u, "Lift", h.orchard.grille.inside, mesh);
    if (u.hourbar && halled && !barLifted) offer(mesh, u, "Lift", h.hall.door.inside, mesh);
    if (u.hourpod && !podHeld && !seedSet) offer(mesh, u, "Take", h.orchard.tree.stand, mesh);
    if (u.hourbed && podHeld && !seedSet) offer(mesh, u, "Plant", h.seed.stand, mesh);
    if (u.hourwinch && towered && !bridgeDown) offer(mesh, u, "Turn", h.tower.wheel.stand, mesh);
    if (u.hoursluice && !poolDry) offer(mesh, u, "Turn", h.water.wheel.stand, mesh);
    if (u.hourlow && ground && poolDry && !towered) offer(mesh, u, "Enter", h.low.step, mesh);
  }
};
const plainTargets = meshes.map(mesh => ({ mesh, part: partOf(mesh) }));
const looseRunes = plainTargets.filter(({ mesh }) => mesh.userData.rune);
const onThePlain = offer => {
  for (const { mesh, part } of plainTargets) {
    const u = mesh.userData;
    if (u.off || !there(part) || (underTower && !u.lantern)) continue;
    if (u.story || u.sanctum) offerStory(offer, mesh, u);
    else if (u.rune || u.lantern) offerPickup(offer, mesh);
    else if (part === "hours") offerHour(offer, mesh);
    else if (u.flower && !flower.bloomed()) offer(mesh, u, "Touch", flower.at, mesh);
    else if (u.key && !key.taken()) offer(mesh, u, "Take", key.at, mesh);
    else if (u.copy) offer(mesh, u, "Greet", copy.at, mesh);
    else if (u.tree && !hasWatch) offer(mesh, u, "Examine", tree.hole, tree.hole, 3.6);
    else if (u.cottage && !below && (!cottage.unlocked() || houseOpen())) {
      const unlock = key.taken() && (where() === "now" || where() === "ajal");
      const at = houseOpen() ? cottage.way[2] : cottage.front;
      offer(cottage, u, houseOpen() ? "Enter" : unlock ? "Open" : "Look", at, cottage.front, 3.6);
    } else if (u.doorway && !below && mountain.door.isOpen()) offer(mesh, u, "Enter", rockStep(), mesh);
    else if (u.slabway && slabOpen() && time !== "sea") offer(mesh, u, "Enter", slabStep(), mesh);
    else if (u.trapdoor && trapdoor.shown()) offer(mesh, u, trapdoor.isOpen() ? "Descend" : "Open", trapdoor.foot, mesh);
    else if (u.stairs && below) offer(mesh, u, "Climb", under.foot);
    else if (u.firebowl && !underSea()) offerBowl(offer, mesh, island.fire);
    else if (u.searing && underSea() && lantern.held()) offer(mesh, u, "Place", seaStair.ring.at, mesh);
    else if (u.seastair && seaWayOpen()) offer(mesh, u, "Descend", seaStair.way.step, mesh);
    else if (u.upwell && sailing()) offer(upwell, u, "Rise", upwell.at);
    else if (u.shell !== undefined) {
      const shell = shells.stations[u.shell];
      const heard = progress.shells;
      const travel = heard?.[shell.id] && shells.stations.some(s => s !== shell && heard[s.id]);
      offer(mesh, u, travel ? "Travel" : "Listen", shell.step, mesh);
    } else if (u.homeEcho && onPlain()) {
      const v = homeEchoes.targets.get(u.homeEcho), site = homeEchoes.sites[v.index];
      if (v === site.prize) offer(mesh, u, "Travel", site.stone.at, mesh);
      else if (v !== site.stone || site.prize.hit.userData.off) {
        const name = v === site.stone ? "Record" : u.homeEcho.includes("star") ? "Touch" : "Ring";
        offer(mesh, u, name, v.at, mesh, 2.45);
      }
    }
    // Leave the two endings to a deliberate touch of the figure or cloak.
  }
  if (underTower) return;
  if (!below && time !== "sea") offer(mountain.gate, { passage: true }, "Enter", { x: mountain.gate.x, z: -WORLD });
  for (const s of rows().stones) {
    if (s.stand) offer(s, { stone: s }, "Examine", standBy(s), s.view, 3.6);
    else if (there("windows") && windows.door?.stone === s && windows.door.isOpen()) offer(s, { stone: s }, "Enter", stoneStep());
    else if (there("windows") && windows.answers(s)) offer(s, { stone: s }, "Examine", windows.standFor(s), s.center);
  }
};

// The puzzles on the whale use the very same landing spots as clicks.
// In particular, all the bells and all the planets are equally eligible.
const atSea = (offer, r) => {
  const h = progress.harbour;
  const lifted = inside === "orrery" && r.meshes.some(m => m.userData.lifted);
  for (const mesh of r.meshes) {
    const u = mesh.userData;
    if (u.off) continue;
    if (u.orrery) {
      const id = u.orrery;
      const name = id === "exit" ? "Leave" : id === "rabbit" ? "Greet" : u.lifted ? "Lower" : lifted ? "Swap" : "Lift";
      offer(mesh, u, name, orrery.step(id), id === "exit" ? null : mesh, id === "exit" ? 1.15 : 2.7);
    } else if (u.port) {
      const id = u.port, stones = harbour.stones(), helm = harbour.helm();
      if (id === "exit") offer(mesh, u, "Return", harbour.home);
      else if (id === "dome") {
        if (domeReady(h)) offer(mesh, u, "Enter", helm.spot.get(id), mesh);
      } else if (id === "helm") offer(mesh, u, "Turn", helm.spot.get(id), mesh);
      else if (id.startsWith("lens")) {
        if (id === "lens" + h.region) offer(mesh, u, h.charts & (1 << h.region) ? "Listen" : "Use", helm.spot.get(id), mesh);
      } else {
        const name = id.startsWith("stone") ? "Record" : id === "pin" ? "Cross" : "Ring";
        offer(mesh, u, name, stones.spots.get(id), mesh, 2.6);
      }
    } else if (u.sounder !== undefined) {
      const id = u.sounder;
      if (id === "board") offer(surface, u, "Board", surface.gangplank);
      else if (id === "listen") offer(mesh, u, "Listen", mesh.getWorldPosition(new THREE.Vector3()), mesh);
      else offer(mesh, u, id === "dive" ? "Dive" : id === "ferry" ? "Return" : "Ring", surface.step(id), mesh, id === "dive" ? 1.8 : 3);
    }
  }
};
const inTheWind = (offer, mesh) => {
  const u = mesh.userData;
  const here = target => Math.abs(high - target.top) < 0.5;
  if (u.sight !== undefined) {
    const s = island.sights[u.sight];
    if (here(s)) offer(mesh, u, "Look", s.stand, mesh);
  } else if (u.vane) {
    const v = island.vanes.find(v => v.name === u.vane);
    if (v && here(v)) offer(mesh, u, "Turn", v.at, mesh);
  } else if (u.shaft) {
    const e = u.shaft === "up" ? island.shaft.below : u.shaft === "well" ? island.flue.above : island.shaft.above;
    if (here(e)) offer(mesh, u, u.shaft === "up" ? "Rise" : "Descend", e.step);
  } else if (u.windring && here(island.ring)) offer(mesh, u, "Ride", island.ring.step);
  else if (u.courtbowl && island.gate.isOpen() && here(island.court)) offerBowl(offer, mesh, island.court);
  else if (u.liftbowl !== undefined && here(island.lifts[u.liftbowl])) offerBowl(offer, mesh, island.lifts[u.liftbowl]);
};
const nearby = offer => {
  if (!inside) return onThePlain(offer);
  const { room: r, part } = ROOMS[inside];
  if (!lantern.mesh.userData.off) offerPickup(offer, lantern.mesh);
  for (const { mesh, part: owner } of looseRunes) if (!mesh.userData.off && owner === part) offerPickup(offer, mesh);
  if (inside === "surface" || inside === "harbour" || inside === "orrery") return atSea(offer, r);

  for (const mesh of r.meshes) {
    const u = mesh.userData;
    if (u.off) continue;
    if (u.story || u.sanctum) offerStory(offer, mesh, u);
    else if (u.way) {
      // The room's arrival spot can be beside a lamp socket or a wheel.
      // Select the threshold itself, as walking out of the room does.
      if (!r.shut?.()) offer(mesh, u, "Leave", { x: r.entry.x, z: r.box.maxZ }, null, 2.1);
    } else if (u.to) {
      const w = LAMP_WAYS[u.to];
      if (w.from === inside && w.open()) offer(mesh, u, "Enter", w.step());
    } else if (u.dial && (hasWatch || room.hasWatch())) {
      const set = !room.hasWatch() || (handHeld && !room.hasHand());
      offer(mesh, u, set ? "Place" : "Turn", room.before[sideOfDial()], mesh, 3.8);
    } else if (u.up) offer(mesh, u, "Climb", house.stairs.foot);
    else if (u.far) offer(mesh, u, "Enter", passage.opening.step);
    else if (u.pane !== undefined) offer(mesh, u, "Touch", stoneRoom.standAt(u.pane), mesh);
    else if (u.ring !== undefined && lantern.held()) offer(mesh, u, "Place", r.rings[u.ring].at, mesh, 2.4);
    else if (u.turn) offer(mesh, u, "Turn", r.pivot.stand, mesh);
    else if (u.bar) offer(mesh, u, "Lift", r.bar.stand, mesh);
    else if (u.push) offer(mesh, u, "Push", r.rail.plan(walker.position).stand, mesh);
    else if (u.capstan !== undefined) offer(mesh, u, "Turn", r.capstans[u.capstan].stand, mesh);
    else if (u.tide !== undefined) {
      const at = r.wheel.stand(u.tide);
      if (at) offer(mesh, u, "Turn", at, mesh);
    } else if (u.hearth && lantern.held() && !lantern.warm()) offer(mesh, u, "Light", hearth.flame.stand, mesh);
    else if (u.bowl) offerBowl(offer, mesh, lampWell.bowl);
    else if (inside === "ruins") inTheWind(offer, mesh);
  }
};
const actionFrame = makeActions({ camera, walker, model: wanderer.model, stage, clearReach, available: closeEnough, nearby, use: chooseAction });

// words that float in the sky keep off the planet: a block that would lie on it hangs just below it instead
// (x, top: where the middle of its lower edge would be, 18 px under which the block's anchor sits: see .tag in styles.css)
const offPlanet = (el, x, top) => {
  const p = sky.planet;
  if (!p) return top;
  const hw = el.offsetWidth / 2, h = el.offsetHeight, nx = THREE.MathUtils.clamp(p.x, x - hw, x + hw), ny = THREE.MathUtils.clamp(p.y, top - 18 - h, top - 18);
  return Math.hypot(nx - p.x, ny - p.y) < p.r + 10 ? p.y + p.r + 14 + h + 18 : top;
};
/* the pocket watch in the hollow trunk. Click the trunk and the wanderer goes to the hole, kneels, reaches into the dark,
   feels about and draws out a pocket watch on its chain; it looks at it, gets up and ties it to the bedroll, where it hangs
   from then on. Nothing can be clicked while this goes on. With reduced motion there are only two pictures: kneeling with
   the watch held up, then standing with it on the back */
const KNEEL_AT = { beside: 1.15, before: 0.57, closer: 0.35, turn: 0.45 };   // where the wanderer kneels: this far beside the hole's middle and in front of the trunk; how much closer it shuffles as it reaches in; how far it turns from sideways toward the trunk (radians)
const FETCH = { kneel: 0.9, reach: 0.8, feel: 0.9, pull: 1.0, look: 1.3, rise: 1.2 };   // how long each step takes, in seconds
const FETCH_HELD = 0.6;     // how far the arm stays out while the watch is held up (1 = at full reach)
const FETCH_STILL = 1.6;    // with reduced motion: how long the kneeling picture is shown
let hasWatch = !!progress.watch;
let fetching = null;        // { t, side, from } while it goes on
const fetchFrame = (dt) => {
  const f = fetching;
  if (!f) return;
  f.t += dt;
  const F = FETCH, toHole = -f.side * (Math.PI / 2 + KNEEL_AT.turn);   // seen from the side, turned a little toward the trunk
  const found = () => { if (!hasWatch) { hasWatch = true; tree.emptied(); } };
  const done = () => { wanderer.kneel(0); wanderer.watch(true); walker.position.copy(f.from); fetching = null; store(); };
  if (reduceMotion) {
    found();
    wanderer.setHeading(toHole);
    if (f.t >= FETCH_STILL) { done(); return; }
    wanderer.kneel(1, FETCH_HELD, 1, f.side);
    wanderer.watch(true, 0);
    return;
  }
  // the steps, one after the other; each k runs from 0 to 1 while its step lasts
  let t = f.t;
  const k = (long) => { const v = smooth(t / long); t -= long; return v; };
  const down = k(F.kneel), out = k(F.reach), feel = THREE.MathUtils.clamp(t / F.feel, 0, 1);
  t -= F.feel;
  const pull = k(F.pull);
  t -= F.look;
  const rise = k(F.rise);
  wanderer.faceTo(toHole, 1 - Math.exp(-dt * 8));
  // it shuffles a little closer as it reaches in, and back as it gets up
  const closer = KNEEL_AT.closer * out * (1 - rise);
  walker.position.set(f.from.x + Math.sin(toHole) * closer, 0, f.from.z + Math.cos(toHole) * closer);
  // the arm: out into the hole, groping about, then back a little and up with the watch; under the cloak again as it gets up
  const grope = Math.sin(feel * Math.PI * 3) * 0.06 * (pull ? 0 : 1);
  wanderer.kneel(down * (1 - rise), (out + grope) * (1 - (1 - FETCH_HELD) * pull) * (1 - rise), pull, f.side);
  if (pull > 0) { found(); wanderer.watch(true, rise); }
  if (rise >= 1) done();
};

/* the rooms: the one behind the door in the rock (world/room.js), the cottage's (world/house.js) and its attic up the stairs
   (world/attic.js; out of the attic is down into the cottage, not onto the plain). Going in and out: the
   wanderer walks through the doorway (up the cottage's steps), the picture goes dark for a moment, and the other place is there.
   While you are in a room, everything of the plain is hidden and the walker keeps within the room's walls. In the rock the page
   behind the scene is the rock's dark and the lantern burns whatever the hour; in the cottage day and night go on as outside.
   With reduced motion the picture does not fade: it changes at once */
const PASS = { deep: 2.5, out: 1, dark: 3, indoors: 1.2, torch: 1.5 };   // through a door: how far behind the mountain's face the wanderer walks before the room appears, how far out on the plain it comes to a stop on its way back, over how many units of its way the picture goes dark and clears again, how far past the cottage's threshold it walks in before its room appears, and how far to the right of the blue torch it passes it on its way into the passage
const shade = document.getElementById("shade");   // the dark that covers the change (the map editor's page has none)
let inside = false;         // the room the wanderer is in just now (a name in ROOMS: "rock", "house", "attic", "passage", …), or false out on the plain
let passing = null;         // { into, path, then, next, far, rise } while the wanderer walks through a door
// under water: out on the plain in the fourth time ("the times" above). Not in a room, not on the plain underneath, and not in
// the map editor, whose lens looks down from far above the water
const underSea = () => time === "sea" && !below && !inside && !underTower && !editorStage.frame;
// what the water changes in the picture: far things are lost in it, its surface and its net of light are drawn (sea.js), the
// sky's clouds and stars are gone and the planet is a pale round (sky.js), the page behind the picture is water and its cast
// lies over everything (styles.css, .sea), and the lantern's warm flame is out, as is the fire in the bowl under the island
/* the Tide Halls: the temple under the sea's bed, below the stair in the avenue (world/seastair.js, tidestair.js, tidesill.js,
   tidecistern.js, tidelock.js, tidefloats.js, tidedeep.js, tidekit.js). Its rule is the tide: a wheel raises and lowers the water of a hall, and what floats rises with it.
   The way in is the Lamp Well's rule, used once outside it: a ring in the paving before the stair's foot takes the lantern's
   staff (a click on the ring). If the lantern holds the blue flame, its light draws the way under the slab, and the stair is
   open (seaWayOpen()): a click on the head, or walking into it, takes the wanderer down. The lantern stays above in its ring
   and holds nobody: the halls are lit by the sea. A click on the lantern takes it again, and the stair is stone once more.
   Below, each hall is a place like the Lamp Well's rooms (ROOMS, and the ways in LAMP_WAYS): the long stair down, then the
   Sill, from its ledge the Cistern, from the Cistern's middle gallery the Lock, from its top gallery the Float Stair, and
   (once the Float Stair's windlass has lifted the grating in its basin) down through the opening there the deep chamber. A click on a tide wheel sends the wanderer to the place before the wheel at its own height and turns it: the water
   goes one level on (hit.tide in the clicks above). Where the wanderer can walk there, how high it stands and how far the
   hall has sunk under it are the hall's own business (world/tidesill.js, tidecistern.js, tidelock.js, tidefloats.js, tidedeep.js): the scene only calls its frame(), and
   tells it how the wanderer comes in (arrive, where the places change in passFrame). In the Lock some wheels are
   sluice wheels, which open a gate, and the Float Stair has wheels for two waters and a windlass; which wheel was clicked
   goes to the hall with the click (hit.tide is its number).
   In the deep chamber lies the runestone S (world/runes.js: a click takes it), and a float in a shaft that comes up at
   the foot of the long stair: the short way out, and from then on in ("the float in the shaft" below).
   Nothing harms the wanderer, and a wheel is in reach from every place, so every level of the water can be undone.
   Saved: the lantern in the ring as lantern.planted with in: SEA_RING (it stands on the plain of the fourth time, in no room,
   and is drawn in that time only); the water of each hall as tide. With reduced motion the water stands at its new level at once */
const SEA_RING = "sea";
const seaPlace = () => (time === "sea" && !below ? SEA_RING : false);
// the lantern stands in that ring and holds the blue flame: then its light draws the way under the slab, and the stair is open
const seaWayOpen = () => { const s = lantern.planted(); return underSea() && !!s && s.in === SEA_RING && lantern.blue(); };
const seaLook = () => {
  const wet = underSea();
  if (!inside) lantern.seenIn(seaPlace());   // the lantern in the ring before the stair is seen in that time only
  sea.show(wet);
  sky.under(wet);
  lantern.wet(wet);
  island.fire.drown(wet);   // nor does the bowl under the island burn there
  cottage.drown(wet);       // nor the lamp in the cottage, and no smoke rises from it
  hideBunny(wet);           // the rabbit is not there (the flower neither: AWAY.sea)
  air.calm(wet);            // no wind blows down there: none of its lines in the air, and it is not heard (world() below)
  sounds.under(wet);        // and every small noise is dull
  const marks = document.documentElement.classList;
  marks.toggle("sea", wet);
  // the music belongs to the time, not to the water: it changes when the dial answers, and plays on in a room (music.js)
  const fourth = time === "sea" && !editorStage.frame;
  if (marks.contains("fourth") !== fourth) { marks.toggle("fourth", fourth); dispatchEvent(new CustomEvent("nirodha:place")); }
};
// under water the cloak and the scarf do not hang or fly: they drift. In place of the wind the wanderer is given a slow
// current that keeps turning (CURRENT: how strong it is, as a share of the wind's hardest gust, and how fast it turns)
const CURRENT = { force: 0.3, pace: 0.23 };
const current = { x: 1, z: 0, force: CURRENT.force, gone: 0 };
const drift = (t) => { const turn = reduceMotion ? 0.6 : Math.sin(t * CURRENT.pace) * 1.9 + 0.6; current.x = Math.cos(turn); current.z = Math.sin(turn); return current; };
const inRock = () => inside === "rock" || inside === "passage" || (!!inside && !!ROOMS[inside].room.dark);   // inside the mountain or under the quarry, where it is dark whatever the hour
let lensAtOnce = true;      // the place has just changed (the picture is dark): the lens takes its new height at once ("the Lamp Well" below)
const setInside = (which) => {
  inside = which || false;
  // A new wash made on a night visit must take the current colours on its first frame.
  if (inside ? ROOMS[inside].room.ensure?.() : progress.harbour.gift && homeEchoes.ensure()) {
    const k = daylight.shown;
    daylight.shown = -1;
    if (k >= 0) setNight(k);
  }
  if (inside === "harbour") {
    const { memory, courts } = harbour.stones(), trace = progress.harbour.trace;
    tracing = ringing = null;
    answering = 0;
    onSpan = false;
    memory.clear();
    if (trace) memory.play(0, courts[trace.row].start, trace.path, true);
  }
  showParts();   // only the room, and the lantern that is carried into it, are drawn inside; out on the plain the rooms are not
  sky.show(outdoors());
  for (const m of walkerShadow.userData.meshes) m.visible = outdoors() && !overPlain();   // the sun does not reach into a room (and up on the island the wanderer flies: its shadow is left out there)
  document.documentElement.classList.toggle("inside", inRock());   // the rock's dark behind the picture: in the rock, in the passage and in the Lamp Well
  document.documentElement.classList.toggle("house", inside === "house" || inside === "attic");   // the cottage's wood behind the picture, downstairs and up
  document.documentElement.dataset.theme = inRock() || nightNow > 0.5 ? "dark" : "light";   // the page's words stand on the dark in the rock
  lantern.inside(inside === "rock");
  lantern.seenIn(inside || seaPlace());   // a lantern left standing in another room is not drawn
  // In a gap both edges must exclude a point. On a landing any one
  // edge can exclude it. Cut light and shadow with the same rule.
  const gap = inside ? ROOMS[inside].room.cut || null : null;
  lantern.cut(gap);
  lanternShadeCut(gap, false, inRock() || below);
  seaLook();   // and in the fourth time the water is out on the plain only
  litNow = null;
  lensAtOnce = true;
  keepIn(inside ? ROOMS[inside].room.box : null, inside ? ROOMS[inside].room.own || null : null);   // (own: on the island only what stands on it is in the way, not what stands on the plain under it)
  if (inside === "attic") attic.enter();   // the one in the mirror is made afresh, carrying what the wanderer carries now
};
// where the wanderer stands before the open door in the rock, and whether the cottage can be gone into: its door stands open and
// the copy has come out of it (not from the plain underneath, where no door leads anywhere yet)
const rockStep = () => new THREE.Vector3(mountain.door.at.x, 0, -WORLD);
// where the wanderer stands before the slab west of the torch, and whether that slab has been opened (from inside, at the
// head of the long stair: world/longstair.js)
const slabStep = () => new THREE.Vector3(mountain.slab.x, 0, -WORLD);
const slabOpen = () => !below && !!(progress.well && progress.well.out);
const stoneStep = () => windows.door.foot.clone().addScaledVector(windows.door.out, R + 0.6);   // before the door in the third stone
const houseOpen = () => !below && cottage.unlocked() && cottage.opened() >= 1 && !!copy.saved();
// the cottage's steps: how high the wanderer stands at a spot on its way up or down them (cottage.way: inside the doorway, the
// threshold, the foot of the steps)
const onSteps = (at) => {
  const [, sill, foot] = cottage.way, dx = sill.x - foot.x, dz = sill.z - foot.z, long = Math.hypot(dx, dz);
  return sill.y * THREE.MathUtils.clamp(((at.x - foot.x) * dx + (at.z - foot.z) * dz) / (long * long), 0, 1);
};
// the ways on into the Lamp Well, each from the room before it: where the wanderer stands before it (step), where it leads
// (at), half its width, and whether it is open just now. foot: the stair in the quarry's floor; well: the door the lantern's
// light draws; gap: the doorway at the east end of the top gallery
const LAMP_WAYS = {
  foot: { from: "far", step: () => farSide.stair.head, at: () => farSide.stair.end, half: () => farSide.stair.half, open: () => true },
  well: { from: "foot", step: () => lampDoor.door.step, at: () => lampDoor.door.at, half: () => lampDoor.door.half, open: () => lampDoor.door.isOpen() },
  gap: { from: "well", step: () => lampWell.east.step, at: () => lampWell.east.at, half: () => lampWell.east.half, open: () => true },
  // on through the east wing: the doorway behind the first gap, the barred one behind the two rings, and the stair down
  // behind the turning slab (rise: how far down the wanderer is on it), which ends on the well's lower gallery
  rings: { from: "gap", step: () => firstGap.on.step, at: () => firstGap.on.at, half: () => firstGap.on.half, open: () => true },
  slab: { from: "rings", step: () => twoRings.on.step, at: () => twoRings.on.at, half: () => twoRings.on.half, open: () => twoRings.on.isOpen() },
  mid: { from: "slab", step: () => turnSlab.stair.head, at: () => turnSlab.stair.end, half: () => turnSlab.stair.half, open: () => true, rise: (at) => turnSlab.stair.rise(at) },
  // the ladder between the well's two galleries, once it has been let down: up it from the lower one, and down through the
  // hatch from the top one. These lead to no room of their own: go() says what happens
  // (into: the place such a way leads to, where that is not its own name)
  up: { from: "mid", into: "well", step: () => lampWell.ladder.foot, at: () => lampWell.ladder.head, half: () => lampWell.ladder.half, open: () => lampWell.ladder.isDown(), go: () => climb(true) },
  down: { from: "well", into: "mid", step: () => lampWell.ladder.off, at: () => lampWell.ladder.hatch, half: () => lampWell.ladder.half, open: () => lampWell.ladder.isDown(), go: () => climb(false) },
  // on through the west wing, from the lower gallery's west end: the room with the arch. Two ways lead from it into the
  // cell behind its wall: the doorway that the arch's shadow is while the lantern stands in its ring (shade, and back out
  // of the cell again; lit: the cell has a light of its own, so the lantern may stay behind), and the real door beside it,
  // once its bar has been lifted in the cell (cell)
  arch: { from: "mid", step: () => lampWell.west.step, at: () => lampWell.west.at, half: () => lampWell.west.half, open: () => true },
  shade: { from: "arch", into: "cell", lit: true, step: () => wallArch.shade.step(), at: () => wallArch.shade.at(), half: () => wallArch.shade.half(), open: () => wallArch.shade.isOpen(), go: () => throughShadow(true) },
  back: { from: "cell", into: "arch", step: () => wallArch.cell.shade.step, at: () => wallArch.cell.shade.wings, half: () => wallArch.cell.shade.half, open: () => wallArch.cell.shade.isOpen(), go: () => throughShadow(false) },
  cell: { from: "arch", step: () => wallArch.real.step, at: () => wallArch.real.at, half: () => wallArch.real.half, open: () => wallArch.real.isOpen(), go: () => throughReal(true) },
  room: { from: "cell", into: "arch", step: () => wallArch.cell.real.step, at: () => wallArch.cell.real.at, half: () => wallArch.cell.real.half, open: () => wallArch.real.isOpen(), go: () => throughReal(false) },
  // the figure in the wall, once the wanderer's shadow has opened it; the long wall behind it, where the doorway of shadow
  // opens onto black in two of the three frames (black: it leads nowhere, and nobody walks into it with the lantern left
  // standing), and the stair down behind the third frame, which ends on the well's low gallery
  figure: { from: "cell", step: () => wallArch.cell.on.step, at: () => wallArch.cell.on.at, half: () => wallArch.cell.on.half, open: () => true },
  frames: { from: "figure", step: () => wallFigure.on.step, at: () => wallFigure.on.at, half: () => wallFigure.on.half, open: () => wallFigure.on.isOpen() },
  black: { from: "frames", step: () => longWall.black.step(), at: () => longWall.black.at(), half: () => longWall.black.half(), open: () => longWall.black.isOpen(), go: () => swoon() },
  low: { from: "frames", step: () => longWall.stair.head, at: () => longWall.stair.end, half: () => longWall.stair.half, open: () => longWall.stair.isOpen(), rise: (at) => longWall.stair.rise(at) },
  // on through the north wing, from the low gallery's east end: the room with the turning beam
  // …the room of the two hands behind it, and the stair down behind that, which ends on the floor of the well
  beam: { from: "low", step: () => lampWell.north.step, at: () => lampWell.north.at, half: () => lampWell.north.half, open: () => true },
  hands: { from: "beam", step: () => turnBeam.on.step, at: () => turnBeam.on.at, half: () => turnBeam.on.half, open: () => true },
  floor: { from: "hands", step: () => twoHands.stair.head, at: () => twoHands.stair.end, half: () => twoHands.stair.half, open: () => true, rise: (at) => twoHands.stair.rise(at) },
  // the stair in the well's wall, between its floor and the low gallery: up from below, and (once it has been climbed) down from above
  rise: { from: "floor", into: "low", step: () => lampWell.wallStair.foot, at: () => lampWell.wallStair.first, half: () => lampWell.wallStair.half, open: () => true, go: () => wallStair(true) },
  sink: { from: "low", into: "floor", step: () => lampWell.wallStair.top, at: () => lampWell.wallStair.onto, half: () => lampWell.wallStair.half, open: () => lampWell.wallStair.known(), go: () => wallStair(false) },
  // down the stair at the foot of the floor's back wall, into the hearth; and, once the bowl in the middle of the floor
  // burns, up the shaft on its warm air to the top gallery (soar, below)
  hearth: { from: "floor", step: () => lampWell.hearthStair.head, at: () => lampWell.hearthStair.end, half: () => lampWell.hearthStair.half, open: () => true, rise: (at) => lampWell.hearthStair.rise(at) },
  updraft: { from: "floor", into: "well", step: () => lampWell.bowl.step, at: () => lampWell.bowl.at, half: () => lampWell.bowl.half, open: () => lampWell.bowl.isLit(), go: () => soar() },
  // once the Great Lamp burns: through the doorway its light throws on the top gallery's near wall, to the foot of the
  // long stair (ascent), and from there back down through the doorway in the stair's back wall (descent)
  ascent: { from: "well", step: () => lampWell.out.step, at: () => lampWell.out.at, half: () => lampWell.out.half, open: () => lampWell.out.isOpen(), go: () => longWay(true) },
  descent: { from: "ascent", into: "well", step: () => longStair.foot.step, at: () => longStair.foot.at, half: () => longStair.foot.half, open: () => true, go: () => longWay(false) },
  // the lift between the well's low gallery and its top one: up from below, and (once it has been up) down from above
  lift: { from: "low", into: "well", step: () => lampWell.lift.step, at: () => lampWell.lift.at, half: () => lampWell.lift.half, open: () => true, go: () => ride(true) },
  // the Tide Halls ("the Tide Halls" below): from the foot of the stair down into the Sill. Its halls are lit by the sea
  // (lit), so nobody needs the lantern there: it stays above, in its ring
  sill: { from: "tidestair", lit: true, step: () => tideStair.foot.step, at: () => tideStair.foot.at, half: () => tideStair.foot.half, open: () => true },
  // …and from the Sill's ledge, for whoever the float has carried up to it, through the doorway there into the Cistern
  cistern: { from: "sill", lit: true, step: () => tideSill.ledgeDoor.step, at: () => tideSill.ledgeDoor.at, half: () => tideSill.ledgeDoor.half, open: () => tideSill.ledgeDoor.isOpen() },
  // …and from the Cistern's middle gallery through the doorway there into the east wing, the Lock
  lock: { from: "cistern", lit: true, step: () => tideCistern.midDoor.step, at: () => tideCistern.midDoor.at, half: () => tideCistern.midDoor.half, open: () => tideCistern.midDoor.isOpen() },
  // …and from its top gallery through the doorway there into the west wing, the Float Stair
  floats: { from: "cistern", lit: true, step: () => tideCistern.topDoor.step, at: () => tideCistern.topDoor.at, half: () => tideCistern.topDoor.half, open: () => tideCistern.topDoor.isOpen() },
  // …and from the Cistern's floor down through the opening under the lifted grating in its basin, into the deep chamber
  // (a way down like a stair's: the wanderer sinks into it)
  deep: { from: "cistern", lit: true, step: () => tideCistern.deepDoor.step, at: () => tideCistern.deepDoor.at, half: () => tideCistern.deepDoor.half, open: () => tideCistern.deepDoor.isOpen(), rise: (at) => tideCistern.deepDoor.rise(at) },
  drop: { from: "well", into: "low", step: () => lampWell.lift.step, at: () => lampWell.lift.at, half: () => lampWell.lift.half, open: () => lampWell.lift.known(), go: () => ride(false) },
};
// the ways through each door: in from the plain to where the picture is dark (in), and out from there back onto the plain (out)
const doorWays = (which) => {
  if (which === "rock") {
    const x = mountain.door.at.x, z = mountain.door.at.z;
    return { in: [new THREE.Vector3(x, 0, z - PASS.deep)], out: [new THREE.Vector3(x, 0, -WORLD + PASS.out)] };
  }
  if (which === "ascent") {
    // in through the open slab west of the torch, to the head of the long stair, and out again to a little before it
    const { x, z } = mountain.slab;
    return { in: [new THREE.Vector3(x, 0, z - PASS.deep)], out: [new THREE.Vector3(x, 0, -WORLD + PASS.out)] };
  }
  if (which === "tidestair") {
    // in under the slab of the stair's head in the sea's bed, sinking as it goes, and out again to before its foot
    const { step, into, end, rise } = seaStair.way;
    return { in: [step.clone(), into.clone(), end.clone()], out: [into.clone(), step.clone()], rise };
  }
  if (which === "attic") {
    // up the cottage's stairs to under its ceiling, and (on the attic's side) up out of the opening in its floor
    const { foot, top, rise } = house.stairs;
    return { in: [foot.clone(), top.clone()], out: [foot.clone(), new THREE.Vector3(foot.x, 0, foot.z + PASS.out)], from: top.clone(), rise, riseIn: attic.sink };
  }
  if (which === "stone") {
    // in through the door at the stone's foot, and out again to a little before it
    const { foot, out } = windows.door;
    return { in: [foot.clone(), foot.clone().addScaledVector(out, -PASS.deep)], out: [stoneStep()] };
  }
  if (which === "far") {
    // from the hall out through the opening in its far wall, and (coming back) in through it into the hall
    const { step, at } = passage.opening;
    return { in: [step.clone(), new THREE.Vector3(at.x, 0, at.z - PASS.deep)], out: [new THREE.Vector3(step.x, 0, step.z + PASS.out)] };
  }
  if (which === "passage") {
    // to the foot of the steps on the torch's right, then straight up them past the torch, between it and the cleft's side,
    // into the dark (and the same way back down)
    const x = mountain.gate.x + PASS.torch, z = mountain.gate.z;
    return { in: [new THREE.Vector3(x, 0, -WORLD), new THREE.Vector3(x, 0, z - PASS.deep)], out: [new THREE.Vector3(x, 0, -WORLD), new THREE.Vector3(mountain.gate.x, 0, -WORLD + PASS.out)], rise: mountain.onSteps };
  }
  if (which === "foot") {
    // down the stair in the quarry's floor, sinking into it, into the dark under the bench (and back up the same way)
    const { head, end, rise } = farSide.stair;
    return { in: [head.clone(), end.clone()], out: [head.clone(), new THREE.Vector3(head.x, 0, head.z + PASS.out)], rise };
  }
  if (LAMP_WAYS[which]) {
    // through a doorway of the Lamp Well into its next room, and (coming back) out of it again to a little before it
    const step = LAMP_WAYS[which].step(), at = LAMP_WAYS[which].at(), rise = LAMP_WAYS[which].rise;
    if (rise) return { in: [step.clone(), at.clone()], out: [step.clone(), new THREE.Vector3(step.x, 0, step.z + PASS.out)], rise };   // a stair: down it, sinking into it (and back up the same way)
    return { in: [step.clone(), new THREE.Vector3(at.x, 0, at.z - PASS.deep)], out: [new THREE.Vector3(step.x, 0, step.z + PASS.out)] };
  }
  const [inner, sill, foot] = cottage.way, dx = inner.x - sill.x, dz = inner.z - sill.z, d = Math.hypot(dx, dz) || 1;
  const deep = new THREE.Vector3(inner.x + dx / d * PASS.indoors, 0, inner.z + dz / d * PASS.indoors);
  const out = new THREE.Vector3(foot.x - dx / d * PASS.out, 0, foot.z - dz / d * PASS.out);
  return { in: [foot.clone(), sill.clone(), deep], out: [sill.clone(), foot.clone(), out], from: deep, rise: onSteps };
};
// climbing: the steeper the wanderer rises or sinks on its way, the more it lifts its legs and leans into it (characters.js)
const CLIMB_STEEP = 0.35;   // rising (or sinking) this much for every unit walked is a full climb
const CLIMB_EASE = 5;       // how quickly the climbing comes and goes (per second): a stair's treads and edges run together into one climb
let climbK = 0, climbY = 0;
const climbFrame = (dt, moving) => {
  const y = walker.position.y, steep = moving && lastMove.moved > 1e-4 ? Math.abs(y - climbY) / lastMove.moved : 0;
  climbY = y;
  climbK += (Math.min(1, steep / CLIMB_STEEP) - climbK) * (1 - Math.exp(-dt * CLIMB_EASE));
  wanderer.climb(climbK);
};
// how far it is along a way, from where the walker stands
const wayLong = (from, path) => { let d = 0, p = from; for (const q of path) { d += Math.hypot(q.x - p.x, q.z - p.z); p = q; } return d; };
// walk through a door: into a room (which: "rock" or "house"), or (into false) out of the room it is in, back onto the plain
const pass = (into, which = into ? null : inside) => {
  held = null;
  hideTag();
  const w = doorWays(which), r = ROOMS[which].room;
  // a way in begins with the foot of the steps: from there it goes up them (one who already stands on that spot starts up at once)
  if (into && w.in.length > 1 && walker.position.distanceTo(w.in[0]) < 0.1) w.in.shift();
  // first to where the picture is dark, then (in the other place) from just out of sight to where it stops
  // (rise: how high it stands on the way, riseIn on the room's side of the door; out of the attic it comes down into the cottage)
  passing = into ? { into: which, path: w.in, then: r.wings, next: [r.entry], rise: w.rise, riseAfter: w.riseIn }
    : { into: ROOMS[which].under || false, path: [r.wings], then: w.from || w.in[w.in.length - 1], next: w.out, rise: w.riseIn, riseAfter: w.rise };
  passing.far = wayLong(walker.position, passing.path);
};
// walk on along a way laid out beforehand (path: the points still ahead, taken off as they are reached; rise: how high the
// wanderer stands at a spot on it, for steps and stairs)
const alongWay = (dt, path, rise) => {
  const at = walker.position, x0 = at.x, z0 = at.z;
  let go = WALK_SPEED * dt;
  while (go > 1e-6 && path.length) {
    const to = path[0], dx = to.x - at.x, dz = to.z - at.z, d = Math.hypot(dx, dz);
    if (d <= go) { at.x = to.x; at.z = to.z; go -= d; path.shift(); } else { at.x += dx / d * go; at.z += dz / d * go; go = 0; }
  }
  at.y = rise ? rise(at) : 0;
  lastMove.dx = at.x - x0; lastMove.dz = at.z - z0; lastMove.moved = Math.hypot(lastMove.dx, lastMove.dz);
  progress.distance += lastMove.moved;
};
// up or down the ladder between the Lamp Well's two galleries: up it until the picture is dark, then out of the hatch in the
// top gallery's floor (and the other way round). It is climbed more slowly than the wanderer walks, and the picture goes dark
// only over the last of the way, so that the climb is seen
const CLIMB_DARK = 0.7;     // over how many units of the way up or down the ladder the picture goes dark and clears again
const climb = (up) => {
  const L = lampWell.ladder;
  held = null;
  hideTag();
  passing = up ? { into: "well", path: [L.foot.clone(), L.head.clone()], then: L.hatch.clone(), next: [L.off.clone()], rise: L.rise, riseAfter: L.sink, pace: L.pace, dim: CLIMB_DARK }
    : { into: "mid", path: [L.off.clone(), L.hatch.clone()], then: L.head.clone(), next: [L.foot.clone()], rise: L.sink, riseAfter: L.rise, pace: L.pace, dim: CLIMB_DARK };
  passing.far = wayLong(walker.position, passing.path);
};
// up or down the stair in the well's wall. The two places are the same well, seen from the floor and seen from the low
// gallery, so the wanderer simply walks the stair, seen from the floor; near its head the picture goes dark for a moment and changes from the one to the other
const wallStair = (up) => {
  const S = lampWell.wallStair, w = S.way(up);
  held = null;
  hideTag();
  passing = { into: up ? "low" : "floor", path: w.path, then: w.then, next: w.next, rise: up ? S.rise.floor : S.rise.low, riseAfter: up ? S.rise.low : S.rise.floor, dim: S.dim };
  passing.far = wayLong(walker.position, passing.path);
  if (up) S.climbed();   // from now on its head on the low gallery is open
};
// between the well's top gallery and the foot of the long stair. The doorway is in the gallery's near wall, so the
// wanderer leaves the gallery toward you and comes out of the doorway in the stair's back wall (and the other way round)
const longWay = (up) => {
  const G = lampWell.out, F = longStair.foot;
  held = null;
  hideTag();
  passing = up ? { into: "ascent", path: [G.at.clone()], then: new THREE.Vector3(F.at.x, 0, F.at.z - PASS.deep), next: [F.landing.clone()] }
    : { into: "well", path: [F.step.clone(), new THREE.Vector3(F.at.x, 0, F.at.z - PASS.deep)], then: G.at.clone(), next: [G.back.clone()] };
  passing.far = wayLong(walker.position, passing.path);
};
// through the doorway that the arch's shadow is on the wall, into the cell behind it (north), and back out of the cell
// through it. It is a second way between the two, beside the real door, so it is laid out here by hand
const throughShadow = (north) => {
  const at = wallArch.shade.at(), step = wallArch.shade.step(), c = wallArch.cell.shade;
  held = null;
  hideTag();
  passing = north ? { into: "cell", path: [step, new THREE.Vector3(at.x, 0, at.z - PASS.deep)], then: c.wings.clone(), next: [c.entry.clone()] }
    : { into: "arch", path: [c.wings.clone()], then: new THREE.Vector3(at.x, 0, at.z - PASS.deep), next: [new THREE.Vector3(step.x, 0, step.z + PASS.out)] };
  passing.far = wayLong(walker.position, passing.path);
};
// …and so is the real door beside it: north through it from the room, and into the cell out of the doorway in its east wall
// (and back the same way)
const throughReal = (north) => {
  const r = wallArch.real, c = wallArch.cell.real;
  held = null;
  hideTag();
  passing = north ? { into: "cell", path: [r.step.clone(), new THREE.Vector3(r.at.x, 0, r.at.z - PASS.deep)], then: c.in.clone(), next: [new THREE.Vector3(c.step.x - PASS.out, 0, c.step.z)] }
    : { into: "arch", path: [c.step.clone(), new THREE.Vector3(c.at.x + PASS.out, 0, c.at.z)], then: new THREE.Vector3(r.at.x, 0, r.at.z - PASS.deep), next: [new THREE.Vector3(r.step.x, 0, r.step.z + PASS.out)] };
  passing.far = wayLong(walker.position, passing.path);
};
// the lift in the well: into the basket, up (or down) with it until the picture is dark, and at the other gallery out of
// the dark the last of the way and out of the basket. If the basket hangs at the other end, it comes first. With reduced
// motion the picture does not fade and the basket does not travel: it changes at once
const LIFT = { call: 3, show: 2.4, time: 1.5 };   // the seconds the basket takes to come from the other end; how far it is seen to rise or sink before the dark and after it (units); the seconds that takes each time
let riding = null;          // { up, stage, t, path } while the wanderer takes the lift
const ride = (up) => {
  held = null;
  hideTag();
  walkTo(walker.position.clone());
  riding = { up, stage: "call", t: 0, path: [lampWell.lift.at.clone()], from: lampWell.lift.level() };
};
const rideFrame = (dt) => {
  const r = riding, L = lampWell.lift, at = walker.position, home = r.up ? 0 : 1, span = LIFT.show / (L.rise("low") - L.rise("well")) * (r.up ? 1 : -1);
  const fade = (k) => { if (shade) shade.style.opacity = reduceMotion ? "0" : smooth(k).toFixed(3); };
  r.t += dt;
  if (r.stage === "call") {
    // the basket comes to this gallery, if it is not here
    const k = reduceMotion || r.from === home ? 1 : Math.min(1, r.t / LIFT.call);
    L.hang(r.from + (home - r.from) * smooth(k));
    if (k >= 1) { r.stage = "in"; r.t = 0; if (r.from !== home) sounds.grind(); }
    lastMove.moved = 0;
    return false;
  }
  if (r.stage === "in" || r.stage === "out") {
    alongWay(dt, r.path);
    if (r.path.length) return true;
    if (r.stage === "in") { r.stage = "go"; r.t = 0; sounds.grind(); return true; }
    riding = null;
    arrived = true;   // the lift does not take it straight back
    store();
    return false;
  }
  const k = reduceMotion ? 1 : Math.min(1, r.t / LIFT.time);
  if (r.stage === "go") {
    // it rises (or sinks) with the wanderer in it, and the picture goes dark
    L.hang(home + span * smooth(k));
    at.y = L.rise(inside);
    fade(k);
    if (k >= 1) { progress.well = { ...progress.well, lift: r.up ? "top" : "low" }; setInside(r.up ? "well" : "low"); r.stage = "come"; r.t = 0; L.hang(1 - home - span); at.y = L.rise(inside); }
  } else {
    // at the other gallery it comes the last of the way out of the dark
    L.hang(1 - home - span * (1 - smooth(k)));
    at.y = L.rise(inside);
    fade(1 - k);
    if (k >= 1) { at.y = 0; r.stage = "out"; r.path = [L.step.clone()]; }
  }
  lastMove.moved = 0;
  return false;
};
/* the float in the shaft, between the deep chamber of the Tide Halls and the foot of the stair down (world/tidedeep.js,
   tidestair.js). The two are places of their own, so the ride changes the place in the dark, as the Lamp Well's lift does.
   Up: the water of the chamber carries the float up its shaft with the wanderer on it (the hall's own doing); over the
   last of that way the picture goes dark, and at the stair's foot the float comes the last of the way up out of its
   mouth. Down: the float sinks into its mouth, the picture goes dark, and in the chamber it comes down the shaft out of
   the dark onto the floor. With reduced motion nothing fades and nothing travels: the place changes at once */
const BUOY = { dim: 0.3, time: 1.3 };   // over which last share of the float's way up in the chamber the picture goes dark (and over which first share of its way down it clears); the seconds the float takes at the stair's foot to sink into its mouth, or to come up out of it
let buoying = null;         // { up, there, t } while the float carries the wanderer between the two (there: the place has changed)
const buoy = (up) => { held = null; hideTag(); walkTo(walker.position.clone()); buoying = { up, there: false, t: 0 }; };
const buoyFrame = (dt) => {
  const b = buoying, L = tideDeep.lift, S = tideStair.shaft, at = walker.position;
  const dark = (k) => { if (shade) shade.style.opacity = reduceMotion ? "0" : smooth(k).toFixed(3); };
  const high = () => (L.k() - (1 - BUOY.dim)) / BUOY.dim;   // how far into the top of its shaft the float is, seen from the chamber (0: still in sight .. 1: at the top)
  b.t += dt;
  const k = reduceMotion ? 1 : Math.min(1, b.t / BUOY.time);
  lastMove.moved = 0;
  if (!b.there) {
    // the first place: up the shaft in the chamber, or into the mouth at the stair's foot, until the picture is dark
    if (b.up) dark(high()); else { S.carry(smooth(k)); dark(k); }
    if (b.up ? !L.up() : k < 1) return false;
    // the picture is dark: the other end
    setInside(b.up ? "tidestair" : "deep");
    if (b.up) { L.rose(); S.carry(1); at.copy(S.middle); } else { S.carry(0); tideDeep.arrive(true); at.copy(L.middle); L.turn(); }
    at.y = 0;
    b.there = true; b.t = 0;
    return false;
  }
  // the second place: the last of the way up out of the mouth, or down the shaft onto the chamber's floor
  if (b.up) { S.carry(1 - smooth(k)); dark(1 - k); } else dark(high());
  if (b.up ? k < 1 : L.moving()) return false;
  buoying = null;
  arrived = true;
  walkTo(at.clone());
  store();
  return false;
};
const passFrame = (dt) => {
  const p = passing, at = walker.position;
  alongWay(dt * (p.pace || 1), p.path, p.rise);   // up or down the cottage's steps, its stairs, or the steps before the torch
  const left = wayLong(at, p.path), dark = Math.min(p.dim || PASS.dark, p.far), k = p.then ? 1 - left / dark : p.dim ? 1 - (p.far - left) / dark : left / dark;   // (on the ladder it clears at once, so that the rest of the climb is seen)
  if (shade) shade.style.opacity = reduceMotion ? "0" : smooth(k).toFixed(3);
  if (p.path.length) return true;
  if (p.then) {
    // the picture is dark: change places
    const from = inside;
    setInside(p.into);
    // (in the Tide Halls a hall is told how the wanderer comes in: on the Sill's ledge from the Cistern, on the Cistern's
    // middle gallery from the Lock and on its top gallery from the Float Stair, else on the floor; in the deep chamber
    // on the floor)
    if (p.into === "sill") tideSill.arrive(from === "cistern");
    if (p.into === "cistern") tideCistern.arrive(from === "lock" ? "mid" : from === "floats" ? "top" : "floor");
    if (p.into === "lock") tideLock.arrive();
    if (p.into === "floats") tideFloats.arrive();
    if (p.into === "deep") tideDeep.arrive(false);
    if (p.into === "stone" && stoneRoom.shut()) sounds.grind();   // the door in the stone shuts behind the wanderer
    at.copy(p.then);
    passing = { into: p.into, path: p.next, then: null, rise: p.riseAfter, pace: p.pace, dim: p.dim };
    passing.far = wayLong(at, passing.path);
    at.y = passing.rise ? passing.rise(at) : 0;
    return true;
  }
  passing = null;
  at.y = 0;
  arrived = true;   // the door it came out of does not take it straight back ("walking into a door", below)
  if (shade) shade.style.opacity = "0";
  store();
  return false;
};

/* walking into a door. Every door that can be gone through opens by a click, and also when the wanderer walks right up to it
   and on into it: it has to come within `near` of the door's step and be heading through it, toward a place on the far side
   of the door's line, so that walking past a door, along a wall or away from it never takes anyone through. The doors: the one
   in the rock and the cottage's (in, and out of each room through the light on its floor), the door in the ground (down its
   stairs) and the stairs that lead back up from the plain underneath */
const DOOR_NEAR = { door: 1.3, out: 1, wide: 2 };   // how near the door's step the wanderer must come: a door out on the plain, and the way out of a room; wide: how far to either side of its middle the way out of a room reaches (the light on its floor)
const DOOR_INTO = 0.55;     // how straight it must be heading through it (1 = head on, 0.7 = slanting at 45 degrees)
const DOOR_BEYOND = 0.2;    // how far short of the door's line the place it heads for may lie, and still count as through it
const doorsHere = () => {
  const list = [];
  // a door: its step, the place it leads toward, how near the step one must come, and (wide) how far along the door's line the step reaches
  const doorOf = (at, toward, near, open, wide = 0) => { const dx = toward.x - at.x, dz = toward.z - at.z, d = Math.hypot(dx, dz) || 1; list.push({ at, n: [dx / d, dz / d], near, open, wide }); };
  if (inside) {
    const r = ROOMS[inside].room, at = new THREE.Vector3(r.entry.x, 0, r.box.maxZ);
    if (inside === "sanctum" && tales.gate) doorOf(doors.gate.step, doors.gate.at, 0.6, () => throughGate("gate"), 1.15);
    if (!r.shut || !r.shut()) doorOf(at, r.wings, DOOR_NEAR.out, leave, r.wide ?? DOOR_NEAR.wide);   // the stone room has no way out until its windows are open
    for (const [to, w] of Object.entries(LAMP_WAYS)) if (w.from === inside && w.open()) doorOf(w.step(), w.at(), DOOR_NEAR.door, () => goOn(to), w.half());   // the ways on into the Lamp Well
    if (inside === "harbour" && domeReady(progress.harbour)) {
      const step = harbour.helm().spot.get("dome");
      doorOf(step, step.clone().setZ(step.z - 1), DOOR_NEAR.door, admit, DOOR_NEAR.wide);
    }
    if (inside === "house") doorOf(house.stairs.foot, house.stairs.top, DOOR_NEAR.door, () => pass(true, "attic"));   // the stairs up into the attic
    if (inside === "passage") doorOf(passage.opening.step, passage.opening.at, DOOR_NEAR.door, () => pass(true, "far"), passage.opening.half);   // the opening in the hall's far wall
    return list;
  }
  if (there("threshold")) doorOf(threshold.at, threshold.step, 1, () => throughGate("return"), 1.1);
  if (!below && mountain.door.isOpen()) doorOf(rockStep(), mountain.door.at, DOOR_NEAR.door, () => pass(true, "rock"));
  // (in the fourth time the sea grass has grown across both of the mountain's ways into the Lamp Well, world/seagrass.js: nobody gets through)
  if (slabOpen() && time !== "sea") doorOf(slabStep(), mountain.slab, DOOR_NEAR.door, () => pass(true, "ascent"));   // the slab west of the torch, once it has been opened from inside
  if (seaWayOpen()) doorOf(seaStair.way.step, seaStair.way.end, DOOR_NEAR.door, () => pass(true, "tidestair"));   // the stair in the sea's bed, while the lantern's blue light draws the way under its slab
  if (!below && time !== "sea") doorOf(new THREE.Vector3(mountain.gate.x, 0, -WORLD), mountain.gate, DOOR_NEAR.door, () => pass(true, "passage"));   // the cleft behind the torch: open in every other time
  if (there("island") && island.fire.isLit()) doorOf(island.fire.step, island.fire.at, DOOR_NEAR.door, () => lift(), island.fire.half);   // the burning bowl under the island: whoever steps to it rises
  if (there("windows") && windows.door && windows.door.isOpen()) doorOf(stoneStep(), windows.door.foot, DOOR_NEAR.door, () => pass(true, "stone"));
  if (houseOpen()) doorOf(cottage.way[2], cottage.way[1], DOOR_NEAR.door, () => pass(true, "house"));
  if (!below && there("trapdoor") && trapdoor.shown() && trapdoor.isOpen()) doorOf(trapdoor.foot, trapdoor.at, DOOR_NEAR.door, () => go(true));
  if (below) doorOf(under.foot, under.onto, DOOR_NEAR.door, () => go(false));
  return list;
};
let arrived = true;         // it has just come through a door (or the game has just begun) and still stands at one: that door waits until it has stepped off its step, or a key still held down would take it straight back
const doorFrame = () => {
  if (busy() || ending) return;
  const p = walker.position, doors = doorsHere();
  // how far from a door's step it stands: from the nearest spot of the step
  const off = (d) => { const along = THREE.MathUtils.clamp((p.x - d.at.x) * -d.n[1] + (p.z - d.at.z) * d.n[0], -d.wide, d.wide); return Math.hypot(p.x - d.at.x + d.n[1] * along, p.z - d.at.z - d.n[0] * along); };
  if (arrived) { arrived = doors.some(d => off(d) <= d.near); return; }
  if (!wanted || !(steering || held || end())) return;   // only while it is on its way somewhere
  const hx = wanted.x - p.x, hz = wanted.z - p.z, h = Math.hypot(hx, hz);
  if (h < 0.05) return;
  for (const d of doors) {
    if (off(d) > d.near) continue;
    const heading = (hx * d.n[0] + hz * d.n[1]) / h, beyond = (wanted.x - d.at.x) * d.n[0] + (wanted.z - d.at.z) * d.n[1];
    if (heading < DOOR_INTO || beyond < -DOOR_BEYOND) continue;
    wanted = null;
    d.open();
    return;
  }
};

/* the dark passage (world/passage.js), and the blue flame that gets you through it. Behind the torch the cleft goes on into the
   mountain. The deeper the wanderer goes, the darker it gets around it and the more often the whispers come, and louder, until
   at the same depth every time the picture is black: it has passed out. It wakes a few steps before the torch, kneeling, and
   gets up; the hour has turned (day is night, night is day), for it has lain there a while. Nothing more is lost.
   The way through is the torch's own light. A lantern carried cold to the torch by day leans the flame toward it from afar, and
   close by the wanderer climbs the steps to the torch, holds the lantern up high under its bowl, and the blue flame spills over
   the rim into it; it lowers the lantern and climbs down again. From then on the lantern burns blue (world/lantern.js). In the passage that light keeps a round
   of the dark open around the wanderer, the whispers stay faint, and the hall at the end is reached. A warm lantern (at night)
   does not help: its light is the wrong one. In the hall the light from its far opening has won over the dark.
   The dark is drawn as the shade over the picture with a clear round around the wanderer, which grows smaller as it gets
   darker. With reduced motion the passing out and getting up are two still pictures */
const DARK = { faint: 56, open: 7, blue: 5.5, least: 0.3, most: 0.9, soft: [70, 0.9] };   // faint: how far in (units) it goes black, without the blue light; open: the clear round around the wanderer at the passage's mouth, and blue: the one the blue light keeps (units); least: how dark it is beyond the round at the mouth; most: how dark beyond the blue light's round deep in; soft: how soft the round's edge is (at least so many pixels, or this share of its size)
const WHISPERING = { slow: 2.6, fast: 0.35, faint: 0.3, blue: [4, 0.22] };   // the whispers in the passage: seconds between them at its mouth and just before it goes black, how loud they are at the mouth (louder deeper in); with the blue light: seconds between them, and how loud
const FAINT = { black: 2.6, clear: 2.4, kneel: 1.6, rise: 1.3, before: 6, still: [0.8, 1.4] };   // passing out: seconds the picture stays black; seconds it takes to clear again; seconds the wanderer kneels before it gets up, and how long getting up takes; how far before the torch it wakes (units); with reduced motion: seconds of black and of the kneeling picture
const KINDLE_NEAR = 5;      // how near the torch a cold lantern must be carried by day for the wanderer to go up and light it
const HOLD_AT = { aside: -0.25, before: 0.45 };   // where the wanderer stands to hold the lantern up to the flame: how far to the side of the torch's stand (less than 0: west, so the lantern, on its right hand, comes under the bowl's rim) and how far in front of it
const HOLD_UP = { turn: 0.5, lift: 1.3, hold: 0.9, lower: 1.1, still: 1.2 };   // seconds: to turn to the torch, to lift the lantern up high, to hold it there once it has caught, to lower it again; with reduced motion: how long it is simply held up
let fainting = null;        // { t, woke } from the moment it goes black until the wanderer has got up again
let whisperIn = 0, whisperSide = 1;   // seconds to the next whisper in the passage, and the side it is heard from
const onScreen = new THREE.Vector3();   // where the wanderer is on the screen, for the clear round in the dark
const darkFrame = (dt) => {
  if (!shade) return;
  const left = lampLeft();   // the lantern stands in a ring in this room of the Lamp Well ("the Lamp Well" below)
  if ((inside !== "passage" && !left) || passing || fainting) { if (shade.style.background) { shade.style.background = ""; shade.classList.remove("passage"); } return; }
  const p = walker.position, deep = left ? 0 : passage.deep(p), hall = left ? 0 : passage.lit(p), blue = !left && lantern.held() && lantern.blue();
  // how far it has gone toward black: in the passage by how deep in it is, in the Lamp Well by how far it has gone from its lantern
  const k = left ? THREE.MathUtils.clamp((Math.hypot(p.x - left.x, p.z - left.z) - LEFT.clear) / (LEFT.faint - LEFT.clear), 0, 1) : Math.min(1, deep / DARK.faint) * (1 - hall);
  const reach = blue ? DARK.blue * (1 - hall) + DARK.open * hall : DARK.open * (1 - k);
  const dark = left ? k : blue ? THREE.MathUtils.lerp(DARK.least, DARK.most, k) : THREE.MathUtils.lerp(DARK.least, 1, k);
  // the clear round around the wanderer, as big on the screen as `reach` is on the ground where it stands
  onScreen.set(p.x, 1, p.z).project(camera);
  const x = (onScreen.x + 1) / 2 * stage.clientWidth, y = (1 - onScreen.y) / 2 * stage.clientHeight;
  onScreen.set(p.x + reach, 1, p.z).project(camera);
  const r = Math.abs((onScreen.x + 1) / 2 * stage.clientWidth - x), soft = Math.max(DARK.soft[0], r * DARK.soft[1]);
  shade.classList.add("passage");
  shade.style.background = `radial-gradient(circle at ${x.toFixed(0)}px ${y.toFixed(0)}px, transparent ${(r * 0.6).toFixed(0)}px, var(--rock-dark) ${(r * 0.6 + soft).toFixed(0)}px)`;
  shade.style.opacity = (dark * (1 - hall)).toFixed(3);
  // the whispers: more often and louder the deeper in, faint and seldom in the blue light, none in the hall
  if ((whisperIn -= dt) <= 0 && hall < 0.5 && (!left || k > 0)) {
    whisperSide = -whisperSide;
    sounds.whisper(blue ? WHISPERING.blue[1] : THREE.MathUtils.lerp(WHISPERING.faint, 1, k), whisperSide);
    whisperIn = blue ? WHISPERING.blue[0] : THREE.MathUtils.lerp(WHISPERING.slow, WHISPERING.fast, k) * (0.8 + Math.random() * 0.4);
  }
  if (!blue && k >= 1) swoon();   // black: it has passed out
};
// it passes out: the picture goes black, as when going through a door. In the Lamp Well it wakes beside its lantern
const swoon = () => {
  fainting = { t: 0, woke: false, beside: wakeBeside() };
  held = null;
  hideTag();
  walkTo(walker.position.clone());
  if (!shade) return;
  shade.style.background = "";
  shade.classList.remove("passage");
  shade.style.opacity = "1";
};
const faintFrame = (dt) => {
  const f = fainting;
  if (!f) return;
  f.t += dt;
  if (!f.woke) {
    if (shade) shade.style.opacity = "1";
    if (f.t < (reduceMotion ? FAINT.still[0] : FAINT.black)) return;
    // in the Lamp Well it wakes where it left its lantern (in that room, if it had gone on from it), and no hour has passed
    if (f.beside) { if (f.beside.room !== inside) setInside(f.beside.room); walker.position.copy(f.beside.at); }
    else {
      // in the passage it has lain there a while: the hour has turned, and it wakes before the torch, out on the plain
      nightAim = nightNow = nightAim ? 0 : 1;
      setInside(false);
      walker.position.set(mountain.gate.x, 0, -WORLD + FAINT.before);
    }
    arrived = true;
    f.woke = true;
    f.t = 0;
    store();
  }
  const kneels = reduceMotion ? FAINT.still[1] : FAINT.kneel, long = kneels + (reduceMotion ? 0 : FAINT.rise);
  if (shade) shade.style.opacity = reduceMotion ? "0" : (1 - smooth(f.t / FAINT.clear)).toFixed(3);
  wanderer.kneel(f.t < kneels ? 1 : 1 - smooth((f.t - kneels) / FAINT.rise));
  if (f.t >= long) { wanderer.kneel(0); fainting = null; store(); }
};
/* the Lamp Well (world/lampdoor.js, lampwell.js, firstgap.js, tworings.js, turnslab.js): the temple under the quarry. Its rooms
   are places like the other rooms, each entered from the one before it (LAMP_WAYS, above) and left again through the pale patch
   on its floor. The east wing's last room ends on the well's lower gallery, and a ladder joins that to the top one (climb, above).
   Three things are its own. The lantern can be set down: a click on a ring in the floor sends the wanderer there, and the
   staff stands in the ring until the lantern is clicked and taken again. A lantern that stands still throws shadows that
   stand still, and such a shadow carries (each room works out its own, and says where its floor can be walked).
   And nobody stays where no light is: whoever goes too far from the lantern it has set down, or tries to leave the room it
   stands in, is caught by the dark as in the passage, passes out, and wakes kneeling beside the lantern. Nothing is lost;
   but the lantern cannot be left behind. In the well itself the lens rises and looks down the shaft (lookDown in lens.js).
   All this ends when the Great Lamp is lit ("the rise" below): its light is everywhere in the temple, nobody passes out
   any more, and the lantern may stand wherever it was left. */
const LEFT = { clear: 12, faint: 16 };   // with the lantern set down: up to how far from it the wanderer sees clearly, and how far from it the dark has closed (units)
// where the lantern stands, if it stands in a ring in the room the wanderer is in
// (once the Great Lamp burns there is light everywhere in the temple: the dark has nobody any more)
const lampLit = () => lampWell.lamp.isLit();
const lampLeft = () => { const s = lantern.planted(); return !lampLit() && s && s.in === inside ? s : null; };
// where the wanderer wakes when it has passed out in the Lamp Well: beside the ring the lantern stands in, in the room that
// is in ({ at, room }; null: the lantern is not set down anywhere)
const wakeBeside = () => {
  const s = lantern.planted(), rings = s && ROOMS[s.in] ? ROOMS[s.in].room.rings || [] : [];
  const ring = rings.find(r => Math.hypot(r.at.x - s.x, r.at.z - s.z) < 0.1);
  return s && ROOMS[s.in] ? { at: ring ? ring.wake.clone() : new THREE.Vector3(s.x - 1, 0, s.z + 0.6), room: s.in } : null;
};
// With the lantern set down somewhere, the only ways open are those that lead to the room it stands in, and those into a
// place with a light of its own (lit). into: the place a way leads to
// (a lantern that stands in the ring before the stair in the sea's bed is out on the plain, in no room: it holds nobody)
const mayGo = (into, lit) => { const s = lantern.planted(); return !s || !ROOMS[s.in] || lit || s.in === into || lampLit(); };
// out of a room, back the way it came; and on through a doorway into the next (to). Not without the lantern
const leave = () => (mayGo(ROOMS[inside].under) ? pass(false) : swoon());
const goOn = (to) => { const w = LAMP_WAYS[to]; return !mayGo(w.into || to, w.lit) ? swoon() : w.go ? w.go() : pass(true, to); };
// the lantern's light on the floor: in a room whose floors lie apart, only on the one the lantern is on (litAt, tworings.js)
let litNow = null;
const floorLight = () => {
  const r = inside ? ROOMS[inside].room : null;
  if (!r || !r.litAt) return;
  const planes = r.litAt(lantern.lamps[0].at);
  if (planes !== litNow) { litNow = planes; lantern.cut(planes, true); lanternShadeCut(planes, true, inRock()); }
};
// the lens: how much it looks down just now, by the room and by where the wanderer stands in it
// A little more of the landing in front of a float comes into view while the lift is above the floor.
const LANDING_VIEW = 0.38;   // share of the look down into the Lamp Well
const lensFrame = () => {
  const r = inside ? ROOMS[inside].room : null;
  const lift = r && r.wheel && r.state ? r.state() : null;
  const raised = lift?.on === "float" && lift.high > 0.5;
  lookDown(r && r.down ? r.down(walker.position, high) : raised ? LANDING_VIEW : 0, lensAtOnce);
  lookAside(gliding && gliding.far ? 1 : r && r.downwind && !lifting && !gliding ? r.downwind(walker.position, high) : 0, lensAtOnce);   // the crossings in the Wind Ruins and the boat on a narrow screen
  lensAtOnce = false;
};

// by day, a cold lantern carried toward the torch: the flame leans toward it, and close by the wanderer goes up to light it
// (the same holding up is used in the Lamp Well, at the hearth and at the bowl: "the rise" below. path: the way to where it
// stands for it; rise: how high it stands on that way; high: how far up it holds the lantern, 0..1; catch(done): what
// happens once it is up, done is called when the flame has gone over; out(): the way it goes afterwards; then(): what follows)
let lighting = null;        // { stage, t, path, … } while it goes up the steps, lights the lantern and comes down again
const kindleFrame = () => {
  const cold = lantern.held() && !lantern.blue() && !inside && !below && nightAim === 0 && nightNow === 0;
  mountain.lean(cold || (lighting && lighting.torch) ? lantern.lamps[0].at : null);
  if (!cold || busy() || Math.hypot(walker.position.x - mountain.gate.x, walker.position.z + WORLD) > KINDLE_NEAR) return;
  walkTo(walker.position.clone());   // it stops whatever it was walking to
  held = null;
  hideTag();
  const torch = mountain.torch, x = torch.foot.x + HOLD_AT.aside;
  lighting = {
    stage: "up", t: 0, torch: true, path: [new THREE.Vector3(x, 0, -WORLD), new THREE.Vector3(x, 0, torch.foot.z + HOLD_AT.before)], rise: mountain.onSteps, high: 1,
    // the blue flame spills over the bowl's rim on the lantern's side and goes down into it
    catch: (done) => { const side = Math.sign(lantern.lamps[0].at.x - torch.foot.x) || 1; lantern.kindle(new THREE.Vector3(torch.foot.x + side * torch.wide, torch.rim, torch.foot.z), done); },
    out: () => [new THREE.Vector3(walker.position.x, 0, -WORLD + PASS.out)],
  };
};
const handAt = new THREE.Vector3();
const lightFrame = (dt) => {
  const l = lighting, H = HOLD_UP;
  l.t += dt;
  const next = (stage) => { l.stage = stage; l.t = 0; };
  if (l.stage === "up" || l.stage === "down") {
    alongWay(dt, l.path, l.rise);
    if (l.path.length) return true;
    if (l.stage === "down") { lighting = null; walker.position.y = 0; walkTo(walker.position.clone()); store(); if (l.then) l.then(); return false; }
    next("turn");
    return false;
  }
  wanderer.faceTo(Math.PI, reduceMotion ? 1 : 1 - Math.exp(-dt * 8));   // it faces the flame (every one of them is to the north of where it stands)
  holdHigh(heldUp(l.stage, l.t) * l.high);
  if (l.stage === "turn" && l.t >= (reduceMotion ? 0 : H.turn)) next("lift");
  else if (l.stage === "lift" && l.t >= (reduceMotion ? 0 : H.lift)) { next("catch"); l.catch(() => { next("hold"); store(); }); }
  else if (l.stage === "hold" && l.t >= (reduceMotion ? H.still : H.hold)) next("lower");
  else if (l.stage === "lower" && l.t >= (reduceMotion ? 0 : H.lower)) {
    holdHigh(0);
    l.stage = "down";
    l.path = l.out();
  }
  return false;
};
// how far the lantern is held up at a stage of that: not yet while the wanderer turns, up while it lifts it, all the way
// while the flame goes over and a while after, down again (stage, and the seconds it has lasted)
const heldUp = (stage, t) => (stage === "turn" ? 0 : stage === "lift" ? (reduceMotion ? 1 : smooth(t / HOLD_UP.lift)) : stage === "lower" ? (reduceMotion ? 0 : 1 - smooth(t / HOLD_UP.lower)) : 1);
const holdHigh = (k) => { wanderer.holdUp(k); lantern.raise(k, k > 0 ? wanderer.hand(handAt) : undefined); };

/* the rise (world/hearth.js, world/lampwell.js): how the Great Lamp is lit, and the Lamp Well's end.
   In the hearth under the well's floor burns the one flame that never went out. The wanderer holds the lantern up to it
   (a click on the niche, or simply carrying the lantern close), and the lantern burns with a blue heart and a warm rim.
   With that flame the cold bowl in the middle of the well's floor is lit, in the same way. The warm air over the burning
   bowl fills the wanderer's cloak and carries it up the shaft: nothing can go wrong on the way. Before the Great Lamp it
   stops, holds the lantern up high as it did at the blue torch, and the Great Lamp burns again. Then the air carries it
   on, over the rail, and sets it down on the top gallery.
   The well is drawn as one place from its floor and as another from its top gallery, so the picture goes dark for a
   moment on the way up and changes from the one to the other (the wanderer has drifted from over the bowl toward the
   gallery meanwhile, and comes up between the lamp and the rail, where it is seen). While it hangs in the shaft the
   lens stays back by the rail, where it stands for whoever looks down from there, and the lantern throws no shadows:
   there is no ground under it for them to lie on. From then on the burning bowl is a way up for whoever steps to it.
   With reduced motion nothing glides and nothing fades: the wanderer is before the lamp at once, holds the lantern up
   for a moment, and stands on the gallery. */
const WARM_HOLD = { hearth: 0.4, bowl: 0.35, low: 0.2, draws: 3 };   // how far up the lantern is held to the hearth's flame, over the bowl's lip, and over the lip of one of the low bowls on the weather stairs (0..1; 1 is as high as at the blue torch), and how near the bowl a lantern with the hearth's flame must be carried for the wanderer to go and light it by itself
// the rise. show: how high over the well's floor the wanderer is seen to rise before the picture goes dark; deep: how far
// under the place where it stops it comes out of the dark, seen from the top gallery; hang: how high it hangs when it
// stops before the Great Lamp (its feet, from the top gallery's floor: low enough for the lantern, held up high, to
// come to the lamp's middle); clear: how far south of the lamp's line it hangs there; time: the seconds of the three
// ways (off the floor, up to the lamp, on to the gallery); watch: the seconds it stays to see the lamp's light grow;
// bob: how much it rocks on the air while it hangs there (units, and how fast); over: how high over the gallery's
// floor it crosses the rail; land: how far from the rail it is set down; rail: how far behind the rail the spot is
// that the lens stays over meanwhile; spread: how much of a flier's spread cloak it has in the air (0..1)
const SOAR = { show: 7, deep: 9, hang: -1.2, clear: 4.6, time: [3.4, 3.6, 4], watch: 2.4, bob: [0.14, 1.6], over: 2.1, land: 2.4, rail: 0.75, spread: 1 };
// the wanderer goes and holds the lantern up to the hearth's flame, which goes over into it
const warmLantern = () => {
  walkTo(walker.position.clone());   // it stops whatever it was walking to
  held = null;
  hideTag();
  lighting = { stage: "up", t: 0, path: [hearth.flame.stand.clone()], high: WARM_HOLD.hearth, catch: (done) => lantern.warmUp(hearth.flame.at, done), out: () => [] };
};
// …and holds it over the lip of the cold bowl on the well's floor: the flame goes over into the bowl, and its warm air takes the wanderer up
const lightBowl = () => {
  walkTo(walker.position.clone());
  held = null;
  hideTag();
  lighting = { stage: "up", t: 0, path: [lampWell.bowl.step.clone()], high: WARM_HOLD.bowl, catch: (done) => lampWell.bowl.light(lantern.lamps[0].at, done), out: () => [], then: () => goOn("updraft") };
};
// a lantern that could catch the hearth's flame, carried close to it, and one that holds it, carried close to the cold bowl: the wanderer goes by itself, as at the torch
const warmFrame = () => {
  if (busy() || !lantern.held()) return;
  if (inside === "hearth" && !lantern.warm() && walker.position.distanceTo(hearth.flame.stand) < hearth.flame.draws) warmLantern();
  else if (inside === "floor" && lantern.warm() && !lampWell.bowl.isLit() && walker.position.distanceTo(lampWell.bowl.step) < WARM_HOLD.draws) lightBowl();
  else if (!inside && !below && !underSea() && there("island") && lantern.warm() && !island.fire.isLit() && walker.position.distanceTo(island.fire.step) < WARM_HOLD.draws) lightFireBowl();   // and to the cold bowl under the island ("the Wind Ruins" below)
  else if (inside === "ruins" && lantern.warm()) {
    const near = (b) => !b.isLit() && Math.abs(high - b.top) < 0.5 && walker.position.distanceTo(b.step) < WARM_HOLD.draws, b = island.lifts.find(near);
    if (b) lightLiftBowl(b);
    else if (island.gate.isOpen() && near(island.court)) lightCourtBowl();   // …and to the court's bowl, once its lid is off
  }   // and to a cold bowl on the weather stairs
};
let soaring = null;         // { stage, t, … } while the warm air carries the wanderer up the shaft
const soarEye = { position: new THREE.Vector3() };   // where the lens looks from meanwhile (it stays back by the rail)
const soar = () => {
  held = null;
  hideTag();
  walkTo(walker.position.clone());
  soaring = { stage: "off", t: 0, from: walker.position.clone(), fly: 0 };
};
const soarFrame = (dt) => {
  const s = soaring, at = walker.position, x0 = at.x, z0 = at.z, bowl = lampWell.bowl.at, hang = SOAR.hang, before = bowl.z + SOAR.clear, H = HOLD_UP;
  const fade = (k) => { if (shade) shade.style.opacity = reduceMotion ? "0" : smooth(k).toFixed(3); };
  const next = (stage) => { s.stage = stage; s.t = 0; };
  const share = (seconds) => (reduceMotion ? 1 : Math.min(1, s.t / seconds));
  s.t += dt;
  if (s.stage === "off") {
    // off the floor: up, and in over the bowl's lip to its middle; the picture goes dark as it rises out of it
    const k = share(SOAR.time[0]), in_ = smooth((k - 0.3) / 0.5);
    at.set(s.from.x + (bowl.x - s.from.x) * in_, SOAR.show * k, s.from.z + (bowl.z - s.from.z) * in_);
    s.fly = SOAR.spread * smooth(k * 3);
    fade((k - 0.55) / 0.45);
    if (k >= 1) { setInside("well"); at.set(bowl.x, hang - SOAR.deep, before); next("come"); }
  } else if (s.stage === "come") {
    // seen from the top gallery: up out of the depth, slower and slower, to before the Great Lamp
    const k = share(SOAR.time[1]);
    at.y = hang - SOAR.deep * (1 - k) * (1 - k);
    s.fly = SOAR.spread;
    fade(1 - k * 3);
    if (k >= 1) next(!lampLit() && lantern.held() && lantern.warm() ? "turn" : "on");
  } else if (s.stage === "on") {
    // on: up, south over the rail, and down onto the gallery
    const k = share(SOAR.time[2]), land = lampWell.edge + SOAR.land;
    at.z = before + (land - before) * smooth((k - 0.1) / 0.9);
    at.y = (hang + (SOAR.over - hang) * smooth(k / 0.6)) * (1 - smooth((k - 0.7) / 0.3));
    s.fly = SOAR.spread * (1 - smooth((k - 0.82) / 0.18));
    if (k >= 1) { at.y = 0; soaring = null; lantern.aloft(false); arrived = true; walkTo(at.clone()); store(); return false; }
  } else {
    // before the lamp: it turns to it, lifts the lantern up high, the flame goes over, it stays to see the light grow, and lowers it
    wanderer.faceTo(Math.PI, reduceMotion ? 1 : 1 - Math.exp(-dt * 8));
    holdHigh(heldUp(s.stage, s.t));
    if (s.stage === "turn" && s.t >= (reduceMotion ? 0 : H.turn)) next("lift");
    else if (s.stage === "lift" && s.t >= (reduceMotion ? 0 : H.lift)) { next("catch"); lampWell.lamp.light(lantern.lamps[0].at, () => { next("hold"); store(); }); }
    else if (s.stage === "hold" && s.t >= (reduceMotion ? H.still : H.hold + SOAR.watch)) next("lower");
    else if (s.stage === "lower" && s.t >= (reduceMotion ? 0 : H.lower)) { holdHigh(0); next("on"); }
    s.hung = (s.hung || 0) + dt;
    at.y = hang + (reduceMotion ? 0 : SOAR.bob[0] * Math.sin(s.hung * SOAR.bob[1]));
  }
  // the lens: with the wanderer while it is over the gallery, but no further toward the shaft than the rail
  soarEye.position.set(at.x, 0, inside === "well" ? Math.max(at.z, lampWell.edge + SOAR.rail) : at.z);
  lantern.aloft(true);
  lastMove.dx = at.x - x0; lastMove.dz = at.z - z0; lastMove.moved = Math.hypot(lastMove.dx, lastMove.dz);
  return lastMove.moved > 1e-4;
};

/* the Wind Ruins (world/island.js): the island in the sky, as far as it is built: the way up, flying up there, and the way down.
   The cold bowl under the island is lit like the one on the Lamp Well's floor: a lantern that holds the hearth's warm flame
   is held over its lip (a click on the bowl, or simply carrying it close). Its warm air fills the wanderer's cloak and
   carries it up in one wide slow turn, to the foot of the stair that hangs from the island's tip. The bowl burns for good:
   from then on whoever steps to it rises.
   Nothing in this game is ever lifted: the lens keeps its height, and the ground the wanderer is on is always at height 0
   (the long stair in the Lamp Well does it the same way). So it is the world that sinks. Every part of it but the sky is
   lowered by as much as the wanderer has risen (`high`), the island with it, until the island's floor lies where the sand
   lay. The plain is still all there, far below, as it is that hour.
   Up there the island is a place like a room (ROOMS.ruins): only what stands on it is in the wanderer's way, and nothing
   of the plain can be clicked. The wanderer flies there, whatever stands in the slots down below: the tall obelisk at the
   head of the stair holds the wind's name whole. The rule of the place:
   over a floor the flier keeps to that floor's height. A floor a little higher it is lifted onto (RUIN.step: a stair's
   step); a higher one is a wall of rock. Over empty air it sinks, slowly at first and then faster, so a short gap costs
   little and a long one much; it lands on whatever floor it comes to that does not lie above it. Sunk too far with only
   air under it (RUIN.lost), it has left the ruin: it comes down to the plain in one long quiet turn and lands beside the
   bowl. Nothing is lost but the height.
   The wind (step 2b). The plain's one wind blows up there too, from the left, in gusts, and there it carries (GUST):
   while a gust blows, a flier over empty air is carried down the wind, straight east along the line of the lee stones,
   and sinks much less. So the lee stones, which lie too far apart to be reached in the calm, are crossed one gust at a
   time; against a gust nobody gets back west. On the island and east of it a gust moves nobody who is over a floor. The
   small wind plates on the island's east cape and on the lee stones lift as a gust comes, and the wind's own lines pass.
   Out east the lens draws back and looks down the wind, so that the next stone is in the picture (island.ruins.downwind).
   The great vane on the last lee stone swings round when the wanderer comes to it (saved as ruins.east).
   The way back (step 2b, second part; world/chainwalk.js). Floors lie under one another up there now: a floor is the
   flier's floor only if it does not lie above it, and a floor whose underside is over its head is a roof and nothing
   to it (island.ruins.floorAt(x, z, from)). From the last lee stone a railed stair of slabs leads down west, under the
   stones and under the island, to a stairwell: its dark doorway takes the wanderer up through a trapdoor into the
   court (SHAFT, shaftGo()), which then stands open as a way down too (saved as ruins.trap). No gust reaches the walk:
   a gust carries only over empty air. How high the wanderer stands is saved with its place (walker.h).
   The weather side (step 2c; world/weatherstairs.js). West of the island the wind has nothing before it (WEATHER). On
   the five stones out there a gust pushes a flier along the floor, east, wherever it is not in the lee of a stone's wall
   (island.ruins.exposed); a wall also holds whoever is pushed against its west face. And a flier that is in the air out
   there when a gust blows is taken by it and set down in the court (sweep()): so every gap is flown in the calm, and
   each landing is behind a wall or a quick way round one. The stones lie so that a calm crossing always goes down;
   twice a bowl lifts instead (lit like the bowl under the island; saved as ruins.lift1 and ruins.lift2), up to the
   next stone (warmLift()). On the highest stands the west vane (saved as ruins.west). Whoever leaves the highest stone
   on its east side is carried by the wind in one long glide down into the court, gust or no gust: the way back.
   A flier glides on a little when the steering is let go, and the stones are small: so up there it leaves a floor only
   where it is steered out over the air (RUIN.out), never by gliding on. Out west the lens looks up the wind.
   The dome (step 2d, first part; world/windcourt.js, world/winddome.js). Once both vanes are turned and the wanderer is
   in the court, the gate at the foot of the dome's drum opens and the lid tips off the court's bowl (saved as
   ruins.gate). The bowl is lit like the others (saved as ruins.court). Its warm air carries the wanderer into the gate
   (domeLift()), and the shaft inside the drum takes it up to the high terrace (shaftGo() with island.flue, the
   stairwell's own way of going). A low wall runs round the terrace: nobody leaves it for the ground below
   (island.ruins.walled). The way down is the well in its floor, which sets the wanderer down before the gate; the gate
   itself is a way up too, once the bowl burns.
   Under the dome a great ring of bronze turns (world/windring.js). Whoever steps to its low side is carried once round
   before it, up to the crown of the last standing rib, takes the sundial's pointer there in passing (saved as
   `pointer`; it shows on the bedroll from then on), and is set down again (WHEEL, wheelGo). The three stones and the
   relief there (world/winddial.js) and the stone ring on the north rim (world/sightring.js) can be clicked: the
   wanderer goes to stand beside the thing and the lens comes close to it (island.sights, studyFrame); through the
   stone ring it looks, turned to the north-east, at the round in the sand far away (world/hourring.js). Beside that
   ring a tongue of stone reaches out over the air: whoever walks to its end steps off the island and glides, in one
   long line, to that round (LEAP, leap).
   With reduced motion the rise and the way down are not shown: the wanderer is at the stair's foot, or beside the bowl,
   at once; and the wind does not gust: it carries evenly, enough to cross at any time (GUST.even). On the weather side
   it then neither pushes nor takes anyone: the stones are crossed at any time, and the bowls' lifts and the way back
   from the highest stone happen at once. */
// the rise. time: the seconds it takes; wide: how far out the turn swings (units); stays: for how much of the way it stays
// over the bowl before it drifts toward the stair's foot (0..1); over: how far above the stair's lowest slab it comes
// in; down: at how much of the way it is that high, to be set down from there (0..1); spread: how much of a flier's
// spread cloak it has in the air (0..1)
const RISE = { time: 20, wide: 13, stays: 0.5, over: 1.6, down: 0.86, spread: 1 };
// up on the island. step: how much higher than the flier a floor may lie and still be come onto (units); lift: how fast
// it is lifted onto such a floor (units a second); sink: over empty air, how much faster it sinks with every second
// (units a second, per second), and how fast at most; lost: how far under the floor it last was over it has left the ruin
// settle: onto a floor that lies under it, it is set down at least this fast (units a second); drop: a landing from more
// than this far up (units) is a landing after a crossing: the flier then stays where it came down until the keys (or the
// stick) are let go, and for at least `rest` seconds, or a key held a moment too long would carry it on over the far
// edge of a small stone; out: a flier leaves a floor only if it is steered to where, this far ahead of it, there is none
const RUIN = { step: 1.3, lift: 7, sink: [8, 12], lost: 14, settle: 12, drop: 1.5, rest: 0.4, out: 1.5 };
let rested = 0, stays = false;   // after such a landing: the seconds it still rests, and that it stays until the steering is let go
// the gusts up there (the wind is kit.js's one wind, which blows from the left over the whole plain; here it carries).
// from, full: how hard the wind must blow for a gust to begin to carry, and to carry fully (0..1, of wind.force);
// push: how fast a full gust carries a flier down the wind while it is over empty air (units a second); bears: how much
// of its sinking a full gust takes away (0..1); fades: the seconds a gust that has passed still carries, ever less;
// even: with reduced motion the wind does not gust, it carries evenly, this much of a full gust
const GUST = { from: 0.3, full: 0.5, push: 22, bears: 0.6, fades: 1.5, even: 0.75 };
let felt = 0;               // how much of a full gust blows just now (0..1)
// the weather side, west of the island (world/weatherstairs.js): there the wind has nothing before it.
// push: how fast a full gust moves a flier along the floor of one of the weather stairs, wherever it is not in a wall's
// lee (units a second); clear: how near a wall such a gust can push it (the wall holds whoever is pushed against it);
// takes: how hard a gust must blow to take a flier that is in the air out there (0..1): it carries it back to the court;
// pace, time: how fast it is carried there (units a second), and the seconds that takes at the least and at the most;
// arch: how much higher than a straight line the wind carries it, as a share of the way's length;
// near: how near the wanderer comes to a burning bowl's step to be taken up by its warm air; lift: the seconds that
// takes, for how much of them it only rises before it drifts across (0..1), after how much of them it is as high as
// the next stone (0..1), and how far over that stone it comes in
const WEATHER = { push: 14, clear: 0.45, takes: 0.5, pace: 26, time: [3, 8], arch: 0.05, near: 1, lift: { time: 6.5, waits: 0.3, up: 0.7, over: 2.4 } };
let carried = null;         // { t, from, to, h0, h1, time, arch, waits, up, then } while the wind, or a bowl's warm air, carries the wanderer through the air up there
// the dome (world/windcourt.js, world/winddome.js). sees: how near the court's middle the wanderer comes for the gate to
// open, once both vanes are turned; time, arch: the seconds the court's burning bowl takes to carry the wanderer into
// the gate, and how high over the court's floor that way rises
const DOME = { sees: 24, time: 5, arch: 4.5 };
// the bronze ring under the dome (world/windring.js). near: how near its low side the wanderer steps to be taken along;
// on, off: over how much of the turn (radians) it comes onto the band from where it stood, and off it again to where
// it is set down; rides: how far before the band's upper side it is carried (the ring stands steep: nobody could
// stand on it, and the wanderer flies up there as it is)
const WHEEL = { near: 1, on: 0.3, off: 0.3, rides: 1 };
let wheeling = null;        // { from, at, h } while the bronze ring carries the wanderer round: how far the ring had turned when it stepped on, and where it stood then
// the way down. sink: how fast it comes down (units a second); time: the seconds that takes at the least and at the
// most; wide: how far out its turn swings; by: where it lands, measured from where it stands to light the bowl (east,
// south); eases: how gently it is set down (1: at one even pace, more: fast first and ever slower); lands: over how
// much of the end of the way it folds its cloak again, if no wind's name stands in the slots (0..1)
const GLIDE = { sink: 8.5, time: [7, 16], wide: 16, by: [-4.5, 5], eases: 1.6, lands: 0.15 };
// the way on, off the end of the tongue of stone on the terrace's north rim: one long glide to the round in the sand
// far in the north-east. time: the seconds it takes; eases: how it comes down (1: along one straight line, more:
// steeper first and flatter toward the end); lands: as for the way down
const LEAP = { time: 30, eases: 1.25, lands: 0.06 };
let high = 0;               // how high above the plain the wanderer is just now: so far the world has sunk under it
let sunkBy = 0;             // …and how far it has been lowered for that already
let lifting = null;         // { t, from, fly } while the bowl's warm air carries the wanderer up to the island
let gliding = null;         // { t, from, to, high, time, fly, far } while it comes down from the island to the plain (far: on the long glide to the north-east)
let aired = 0, stood = 0;   // up there: for how many seconds it has been sinking, and how high the floor lies that it last was over
// the world sinks under the wanderer (every part but the sky and the air: the wind's lines pass where the wanderer is,
// up there too; a lantern that is carried is with the wanderer, and its light lies on the floor under it)
// the wanderer's own shadow from the sun lies on the ground it walks on: there is none while it is in the air
const sunShade = (yes) => { for (const m of walkerShadow.userData.meshes) m.visible = yes; };
const sinkWorld = () => {
  if (!lifting && !gliding && !carried && !overPlain()) high = hourGround();   // anywhere else it stands on the ground (which lies higher in a few places of the Ring of Hours)
  if (high === sunkBy) return;
  sunkBy = high;
  for (const p of Object.values(parts)) p.group.position.y = p.name === "sky" || p.name === "air" || (p.name === "lantern" && lantern.held()) ? 0 : -high;
};
// the wanderer goes and holds the lantern over the lip of the cold bowl under the island: the flame goes over, and the
// bowl's warm air takes it up
const lightFireBowl = () => {
  walkTo(walker.position.clone());
  held = null;
  hideTag();
  lighting = { stage: "up", t: 0, path: [island.fire.step.clone()], high: WARM_HOLD.bowl, catch: (done) => island.fire.light(lantern.lamps[0].at, done), out: () => [], then: () => lift() };
};
const lift = () => {
  held = null;
  hideTag();
  walkTo(walker.position.clone());
  lantern.aloft(true);   // no ground under it for its light and its shadows to lie on
  sunShade(false);
  lifting = { t: 0, from: walker.position.clone(), fly: 0 };
};
const liftFrame = (dt) => {
  const s = lifting, at = walker.position, x0 = at.x, z0 = at.z, bowl = island.fire.at, foot = island.ruins.foot, E = RISE;
  s.t += dt;
  const k = reduceMotion ? 1 : Math.min(1, s.t / E.time);
  // in over the bowl's lip to its middle, up over it, and (in the second half) over to the foot of the stair; round all
  // of that one wide turn, which ends coming in to the stair from the south
  const in_ = smooth(k / 0.1), on = smooth((k - E.stays) / (1 - E.stays)), turn = Math.min(1, k / 0.97), r = E.wide * Math.sin(Math.PI * turn), a = Math.PI / 2 - Math.PI * 2 * (1 - turn);
  at.set(s.from.x + (bowl.x - s.from.x) * in_ + (foot.at.x - bowl.x) * on + Math.cos(a) * r, 0, s.from.z + (bowl.z - s.from.z) * in_ + (foot.at.z - bowl.z) * on + Math.sin(a) * r);
  // up: to a little above the stair's lowest slab, and down onto it at the last
  high = k < E.down ? (foot.top + E.over) * smooth(k / E.down) : foot.top + E.over * (1 - smooth((k - E.down) / (1 - E.down)));
  s.fly = E.spread * smooth(k * 8);
  lastMove.dx = at.x - x0; lastMove.dz = at.z - z0; lastMove.moved = Math.hypot(lastMove.dx, lastMove.dz);
  if (k >= 1) {
    // set down on the stair: from here on it is up on the island, and flies
    lifting = null;
    at.copy(foot.at);
    setInside("ruins");
    landOnRuins();
    flightK = 1;
    arrived = true;
    store();
    return false;
  }
  return lastMove.moved > 1e-4;
};
// up on the island, on the floor that lies where the wanderer is (a game that was left over empty air is picked up at the head of the stair)
const landOnRuins = () => {
  const p = walker.position, R = island.ruins;
  const h = progress.walker && typeof progress.walker.h === "number" ? progress.walker.h + 0.5 : Infinity;   // the floor it was left on (a game saved before the chain walk knows no height: the highest floor)
  if (R.floorAt(p.x, p.z, h) === -Infinity) p.copy(R.entry);
  high = stood = R.floorAt(p.x, p.z, h);
  aired = 0;
};
// how much of a full gust carries just now (0..1), and its frame: a gust comes up with the wind and dies away a little after it
const gustNow = () => (reduceMotion ? GUST.even : felt);
const gustFrame = (dt) => { felt = Math.max(smooth((wind.force - GUST.from) / (GUST.full - GUST.from)), felt - dt / GUST.fades); };
// every frame up there: the floor under the flier, a wall of rock in its way, or the empty air
const ruinsFrame = (dt) => {
  if (inside !== "ruins" || lifting || gliding || shafting || carried || wheeling) return;
  const U = RUIN, p = walker.position, floorAt = island.ruins.floorAt;
  island.ruins.level(high);   // what stands on another level is not in the way (whoever is on the chain walk passes far under the court)
  let f = floorAt(p.x, p.z, high);
  // a floor that lies too high is a wall: the flier does not get into it. And the chain walk has a chain along both its
  // sides: whoever is on it does not get out over the air. It slides along either where it can
  // …and a flier leaves a floor only where it is steered out over the air: one that only glides on after the keys were
  // let go, or is steered another way while it still drifts, comes to rest at the rim (or the wind takes it over)
  const bx = p.x - lastMove.dx, bz = p.z - lastMove.dz, out = steerWay && floorAt(bx + steerWay.x * U.out, bz + steerWay.z * U.out, high) === -Infinity;
  // …and the high terrace has a low wall round it: nobody leaves it for the ground far below either
  const walled = f < high - U.step && island.ruins.walled(bx, bz, high);
  const onRail = (walled || (f === -Infinity && (island.ruins.railed(bx, bz, high) || !out))) && high - floorAt(bx, bz, high) < U.step;
  const shut = (x, z) => { const t = floorAt(x, z, high); return t > high + U.step || (onRail && (t === -Infinity || (walled && t < high - U.step))); };
  if (f > high + U.step || onRail) {
    if (!shut(p.x, bz)) p.z = bz;
    else if (!shut(bx, p.z)) p.x = bx;
    else { p.x = bx; p.z = bz; }
    lastMove.dx = p.x - bx; lastMove.dz = p.z - bz; lastMove.moved = Math.hypot(lastMove.dx, lastMove.dz);
    f = floorAt(p.x, p.z, high);
  }
  // the weather side: there the wind is the calm's and the gusts' as they come (for those who asked for less motion it
  // never gusts out there, so no crossing depends on timing)
  const gale = reduceMotion ? 0 : felt, L = island.ruins.lee, summit = island.ruins.summit;
  if (f >= high) {
    high = Math.min(f, high + U.lift * dt); aired = 0; stood = f;   // on a floor, or being lifted onto one that lies a step higher
    // on the weather stairs a gust pushes whoever is not in a wall's lee along the stone: against a wall, or over the rim
    if (gale > 0 && island.ruins.exposed(p.x, p.z, high)) {
      const by = WEATHER.push * gale * dt, nx = p.x + L.x * by, nz = p.z + L.z * by, c = WEATHER.clear;
      if (!island.ruins.own.some(({ box: b }) => nx > b.minX - c && nx < b.maxX + c && nz > b.minZ - c && nz < b.maxZ + c)) { p.x = nx; p.z = nz; }
    }
  } else if (f === -Infinity && ((gale > WEATHER.takes && island.ruins.windward(p.x, p.z)) || (Math.abs(stood - summit.top) < 0.01 && (p.x - summit.at.x) * L.x + (p.z - summit.at.z) * L.z > 0))) {
    // in the air out there a gust takes the flier back to the court; and whoever leaves the highest of the weather
    // stairs over its eastern rim goes the same way in any wind: one long glide down into the court
    sweep();
    return;
  } else {
    // air under it, or a floor further down: it sinks, faster the longer it has been sinking
    aired += dt;
    // over empty air a gust carries it down the wind and bears it up; over a floor, however far below, no gust moves it
    const blows = f === -Infinity && !island.ruins.windward(p.x, p.z) ? gustNow() : 0;
    if (blows > 0) {
      const B = island.ruins.box, L = island.ruins.lee, by = GUST.push * blows * dt;
      p.x = THREE.MathUtils.clamp(p.x + L.x * by, B.minX, B.maxX);
      p.z = THREE.MathUtils.clamp(p.z + L.z * by, B.minZ, B.maxZ);
    }
    high -= (f === -Infinity ? Math.min(U.sink[1], U.sink[0] * aired) * (1 - GUST.bears * blows) : Math.max(U.settle, U.sink[0] * aired)) * dt;
    if (high <= f) { if (stood - f > U.drop) { rested = U.rest; stays = true; walkTo(p.clone()); } high = f; aired = 0; stood = f; }   // landed (after a crossing: and stays there, see resting())
    else if (f === -Infinity && high < stood - U.lost) glide();
  }
  // the lantern throws no shadows up here (what could throw one stands far below), and its light lies only where a floor is
  lantern.aloft(true);
  lantern.floor(f !== -Infinity && high - f < 0.5);
  // a great vane that still stands across the wind swings round when the wanderer comes to it on its stone
  for (const v of island.vanes) if (!v.isTurned() && Math.abs(high - v.top) < 0.5 && Math.hypot(p.x - v.at.x, p.z - v.at.z) < v.near) { v.turn(); sounds.grind(); store(); }
  // the stairwell: whoever steps before its doorway on the landing underneath is taken up, and whoever steps onto the open trapdoor, down
  const S = island.shaft, by = (e) => Math.abs(high - e.top) < 0.5 && Math.hypot(p.x - e.step.x, p.z - e.step.z) < SHAFT.near;
  if (by(S.below)) shaftGo(true);
  else if (S.isOpen() && by(S.above)) shaftGo(false);
  // a burning bowl on the weather stairs: whoever steps before it is carried up to the next stone by its warm air
  if (!lighting) for (const b of island.lifts) if (b.isLit() && Math.abs(high - b.top) < 0.5 && Math.hypot(p.x - b.step.x, p.z - b.step.z) < WEATHER.near) { warmLift(b); break; }
  // the dome: once both vanes are turned into the wind, the gate opens before whoever comes into the court. Then the
  // court's bowl can be lit; when it burns, whoever steps before it is carried into the gate, and whoever steps before the
  // gate is drawn up the shaft; and the well on the terrace is the way back down
  const C = island.court, F = island.flue;
  if (!island.gate.isOpen() && island.vanes.every(v => v.isTurned()) && Math.abs(high - island.gate.top) < 0.5 && Math.hypot(p.x - island.gate.at.x, p.z - island.gate.at.z) < DOME.sees) { island.gate.open(); sounds.grind(); store(); }
  if (carried || shafting || lighting) return;
  if (C.isLit() && Math.abs(high - C.top) < 0.5 && Math.hypot(p.x - C.step.x, p.z - C.step.z) < WEATHER.near) domeLift();
  else if (C.isLit() && by(F.below)) shaftGo(true, F);
  else if (by(F.above)) shaftGo(false, F);
  // the bronze ring under the dome: whoever steps to its low side is taken along, once round
  else if (Math.abs(high - island.ring.top) < 0.5 && Math.hypot(p.x - island.ring.step.x, p.z - island.ring.step.z) < WHEEL.near) wheelGo();
  // the tongue of stone on the north rim: whoever walks to its end steps off, and glides to the round in the sand
  else if (Math.abs(high - island.leap.top) < 0.5 && island.leap.off(p)) leap();
};
// carried through the air up there: by the wind, from the weather side back into the court (sweep), or by the warm air
// of a bowl on the weather stairs, up to the next stone (warmLift). Nothing can go wrong on the way, and the game does
// not save meanwhile. With reduced motion the wanderer is there at once
const carry = (to, h1, time, arch, waits = 0, up = 1, then = null) => {
  held = null;
  hideTag();
  walkTo(walker.position.clone());
  lantern.aloft(true);
  lantern.floor(false);
  carried = { t: 0, from: walker.position.clone(), to: to.clone(), h0: high, h1, time, arch, waits, up, then };
};
const sweep = () => { const H = island.ruins.home, far = walker.position.distanceTo(H.at); carry(H.at, H.top, THREE.MathUtils.clamp(far / WEATHER.pace, ...WEATHER.time), far * WEATHER.arch); };
const warmLift = (b) => carry(b.to, b.lands, WEATHER.lift.time, WEATHER.lift.over, WEATHER.lift.waits, WEATHER.lift.up);
// the court's bowl: its warm air takes the wanderer up over the fire, the wind through the court carries it north into
// the open gate, and there the shaft draws it up to the high terrace
const domeLift = () => carry(island.flue.below.step, island.flue.below.top, DOME.time, DOME.arch, 0, 1, () => shaftGo(true, island.flue));
// the wanderer goes and holds the lantern over the lip of the court's cold bowl: the flame goes over, and its warm air
// takes it
const lightCourtBowl = () => {
  walkTo(walker.position.clone());
  held = null;
  hideTag();
  lighting = { stage: "up", t: 0, path: [island.court.step.clone()], high: WARM_HOLD.bowl, catch: (done) => island.court.light(lantern.lamps[0].at, done), out: () => [], then: () => domeLift() };
};
// the wanderer goes and holds the lantern over the lip of a cold bowl on the weather stairs: the flame goes over, and the
// bowl's warm air takes it up
const lightLiftBowl = (b) => {
  walkTo(walker.position.clone());
  held = null;
  hideTag();
  lighting = { stage: "up", t: 0, path: [b.step.clone()], high: WARM_HOLD.low, catch: (done) => b.light(lantern.lamps[0].at, done), out: () => [], then: () => warmLift(b) };
};
const carryFrame = (dt) => {
  const s = carried, at = walker.position, x0 = at.x, z0 = at.z;
  s.t += dt;
  const k = reduceMotion ? 1 : Math.min(1, s.t / s.time), e = smooth((k - s.waits) / (1 - s.waits));
  at.set(s.from.x + (s.to.x - s.from.x) * e, 0, s.from.z + (s.to.z - s.from.z) * e);
  high = s.h0 + (s.h1 - s.h0) * smooth(k / s.up) + s.arch * Math.sin(Math.PI * k);
  lastMove.dx = at.x - x0; lastMove.dz = at.z - z0; lastMove.moved = Math.hypot(lastMove.dx, lastMove.dz);
  if (k >= 1) {
    high = stood = s.h1; aired = 0; carried = null; rested = RUIN.rest; stays = true; arrived = true; walkTo(at.clone());
    if (s.then) s.then(); else store();   // (a way that goes on at once is not saved in between)
    return false;
  }
  return lastMove.moved > 1e-4;
};
// the bronze ring carries the wanderer once round: up its near side to the crown of the last standing rib, where the
// pointer sits (riding past, the wanderer takes it), and down the far side, back to the floor. The ring turns as it
// always does; the wanderer is only carried along before it. Nothing can go wrong on the way, and the game does not save meanwhile.
// With reduced motion the ring stands still: the turn is not shown, and the pointer is taken at once
const wheelGo = () => {
  held = null;
  hideTag();
  walkTo(walker.position.clone());
  lantern.aloft(true);
  lantern.floor(false);
  wheeling = { from: island.ring.angle(), at: walker.position.clone(), h: high };
};
const onRing = new THREE.Vector3();
const wheelFrame = () => {
  const s = wheeling, R = island.ring, at = walker.position, x0 = at.x, z0 = at.z, whole = Math.PI * 2;
  const ago = reduceMotion ? whole : R.angle() - s.from;
  if (ago >= Math.PI && !R.taken()) { R.take(); wanderer.pointer(true); }
  if (ago >= whole) {
    at.copy(R.out);
    high = stood = R.top; aired = 0; wheeling = null; rested = RUIN.rest; stays = true; arrived = true;
    walkTo(at.clone());
    store();
    return false;
  }
  // on the band; at the start it comes onto it from where it stood, at the end it leaves it for where it is set down
  R.rim(ago, onRing);
  const on = smooth(ago / WHEEL.on), off = smooth((ago - (whole - WHEEL.off)) / WHEEL.off);
  const mix = (a, b, k) => a + (b - a) * k;
  onRing.addScaledVector(R.face, WHEEL.rides);
  at.set(mix(mix(s.at.x, onRing.x, on), R.out.x, off), 0, mix(mix(s.at.z, onRing.z, on), R.out.z, off));
  high = mix(mix(s.h, onRing.y, on), R.top, off);
  lastMove.dx = at.x - x0; lastMove.dz = at.z - z0; lastMove.moved = Math.hypot(lastMove.dx, lastMove.dz);
  return lastMove.moved > 1e-4;
};
// after a crossing the flier stays where it landed, for a moment and for as long as the steering is still held
// (steerFrame() sees the steering let go, and steers nothing until then)
const resting = (dt) => {
  if (rested > 0) rested -= dt;
  if (rested <= 0 && !stays) return false;
  walkTo(walker.position.clone());
  return true;
};
// the stairwell between the chain walk's landing under the island and the trapdoor in the court of winds: in at one end, the
// picture goes dark, and out at the other. Coming up it the first time opens the trapdoor, for good (saved as ruins.trap);
// from then on the trapdoor is a way down too. time: the seconds the picture takes to go dark; clear: and to clear again;
// near: how close to its doorway, or to the open trapdoor, the wanderer comes to be taken. With reduced motion it changes at once
const SHAFT = { time: 0.6, clear: 0.6, near: 1.1 };
let shafting = null;        // { t, up, there, S } while the wanderer is on that way (S: which shaft, the stairwell, the one inside the drum, or the way up through the hour tower's top door)
const shaftGo = (up, S = island.shaft) => { held = null; hideTag(); walkTo(walker.position.clone()); shafting = { t: 0, up, there: false, S }; };
const shaftFrame = (dt) => {
  const s = shafting, S = s.S, at = walker.position;
  s.t += dt;
  if (!s.there) {
    const k = reduceMotion ? 1 : Math.min(1, s.t / SHAFT.time);
    if (shade) shade.style.opacity = reduceMotion ? "0" : smooth(k).toFixed(3);
    if (k < 1) return false;
    // the picture is dark: the other end
    const to = s.up ? S.above : S.below;
    if (s.up && !S.isOpen()) { S.open(); sounds.grind(); }
    at.copy(to.out);
    high = stood = to.top;
    if (S.pass) S.pass(s.up);   // (a way that changes what is shown at its other end: the hour tower's, "the Ring of Hours")
    aired = 0;
    lensAtOnce = true;
    s.there = true; s.t = 0;
    return false;
  }
  const k = reduceMotion ? 1 : Math.min(1, s.t / SHAFT.clear);
  if (shade) shade.style.opacity = reduceMotion ? "0" : (1 - smooth(k)).toFixed(3);
  if (k >= 1) { shafting = null; arrived = true; walkTo(at.clone()); store(); }
  return false;
};
// out of the ruin: down to the plain in one long quiet turn, to beside the bowl
const glide = () => {
  held = null;
  hideTag();
  const from = walker.position.clone(), to = island.fire.step.clone();
  to.x += GLIDE.by[0]; to.z += GLIDE.by[1];
  setInside(false);
  lantern.aloft(true);
  sunShade(false);
  gliding = { t: 0, from, to, high, time: THREE.MathUtils.clamp(high / GLIDE.sink, ...GLIDE.time), fly: 1 };
};
// off the tongue of stone on the north rim: one long glide, straight to the round in the sand. Nothing can go wrong on
// the way. With reduced motion the wanderer is there at once
const leap = () => {
  held = null;
  hideTag();
  sighting = null;
  setInside(false);
  lantern.aloft(true);
  sunShade(false);
  gliding = { t: 0, from: walker.position.clone(), to: island.leap.to.clone(), high, time: LEAP.time, fly: 1, far: true };
};
const glideFrame = (dt) => {
  const s = gliding, at = walker.position, x0 = at.x, z0 = at.z, G = GLIDE;
  s.t += dt;
  const k = reduceMotion ? 1 : Math.min(1, s.t / s.time), e = smooth(k), r = s.far ? 0 : G.wide * Math.sin(Math.PI * k), a = Math.PI / 2 + Math.PI * 2 * k;
  at.set(s.from.x + (s.to.x - s.from.x) * e + Math.cos(a) * r, 0, s.from.z + (s.to.z - s.from.z) * e + Math.sin(a) * r);
  // (the long glide comes down as it goes forward, along one line that flattens toward its end)
  high = s.far ? s.high * (1 - e) ** LEAP.eases : s.high * (1 - k) ** G.eases;
  const lands = s.far ? LEAP.lands : G.lands;
  s.fly = Math.max(smooth(flightK), 1 - smooth((k - (1 - lands)) / lands));   // it folds its cloak as it lands, unless the wind's name stands in the slots
  lastMove.dx = at.x - x0; lastMove.dz = at.z - z0; lastMove.moved = Math.hypot(lastMove.dx, lastMove.dz);
  if (k >= 1) { high = 0; gliding = null; lantern.aloft(false); sunShade(true); arrived = true; walkTo(at.clone()); store(); return false; }
  return lastMove.moved > 1e-4;
};

/* the plain underneath (world/underside.js). Under the open door in the ground lies a second plain: the same plain turned over.
   Going down and coming up work like the door in the rock: the wanderer walks onto the steps, the picture goes dark for a
   moment, and the other plain is there. Underneath, the whole picture is turned over (styles.css, .below: dark paper, pale ink;
   it is neither day nor night there), the sky is gone and the underside of the plain above hangs overhead, the avenue stands
   whole as when it was new, and nobody is under the dry tree, whose roots hang from the ceiling. The dial has no say there.
   Another music plays (music.js hears of the change). With reduced motion the picture does not fade: it changes at once */
const DESCENT = { walk: 1.6, clear: 1.1 };   // the seconds the wanderer walks onto the steps while the picture goes dark, and the seconds it takes to clear again
let going = null;           // { t, down, from, to, there } while the wanderer is on the stairs
const setBelow = (yes) => {
  below = yes;
  applyTime();
  showParts();
  document.documentElement.classList.toggle("below", yes);
  seaLook();
  dispatchEvent(new CustomEvent("nirodha:place"));   // music.js: another music plays down there
};
// take the stairs: down (true) or back up
const go = (down) => {
  held = null;
  hideTag();
  keepIn(null);   // a walk under way ends here
  going = { t: 0, down, from: walker.position.clone(), to: down ? trapdoor.at : under.onto, there: false };
};
const goFrame = (dt) => {
  const g = going, at = walker.position;
  g.t += dt;
  if (!g.there) {
    // onto the steps, into the dark
    const k = reduceMotion ? 1 : Math.min(1, g.t / DESCENT.walk), x = at.x, z = at.z;
    at.lerpVectors(g.from, g.to, k);
    lastMove.dx = at.x - x; lastMove.dz = at.z - z; lastMove.moved = Math.hypot(lastMove.dx, lastMove.dz);
    if (shade) shade.style.opacity = reduceMotion ? "0" : smooth(k).toFixed(3);
    if (k < 1) return true;
    // the picture is dark: change plains
    setBelow(g.down);
    at.copy(g.down ? under.foot : trapdoor.foot);
    g.there = true; g.t = 0;
    return false;
  }
  const k = reduceMotion ? 1 : Math.min(1, g.t / DESCENT.clear);
  if (shade) shade.style.opacity = (1 - smooth(k)).toFixed(3);
  if (k >= 1) { going = null; arrived = true; store(); }   // the stairs it came out of do not take it straight back ("walking into a door", above)
  return false;
};

/* setting the watch into the dial. Click the dial with the watch on the bedroll and the wanderer goes to stand before its
   middle, lifts an arm, takes the watch from its back and sets it into the hollow. That wakes the dial: two hands of light grow
   on it (room.js), which can be turned from then on ("the dial", above). Nothing can be clicked while this goes on. With reduced motion
   there is one picture: the arm held up to the watch in the wall.
   The third hand from the hour chamber of the Ring of Hours goes in the same way (setting.hand): the arm comes out, the hand
   leaves the bedroll, and a third hand of light grows on the dial (room.setHand) */
const SET = { reach: 0.8, take: 1.0, place: 0.8, back: 0.7 };   // how long each step takes, in seconds: the arm comes out, the watch comes from the back into the hand, it goes into the hollow, the arm sinks
const SET_STILL = 1.6;      // with reduced motion: how long that one picture is shown
const SET_HAND = { x: 0.05, y: -0.37, z: 0.1 };   // where the watch hangs from the lifted hand, measured from the hollow: from there it is lifted in (x: toward the side the wanderer stands on)
let setting = null;         // { t, hand } while it goes on (hand: it is the third hand that is set in, not the watch)
const NORTH = Math.PI;      // the heading of a wanderer that faces the back wall
const TOWARD = 0.55;        // how far it turns from there toward the hollow, which is to its right or left (radians)
const setFrame = (dt) => {
  const s = setting;
  if (!s) return;
  s.t += dt;
  // the hollow is to its right when it stands on the left (side -1), and the other way round; the arm nearer the hollow reaches
  const side = dialSide ? 1 : -1, heading = NORTH + side * TOWARD, arm = -side;
  // once it is in, the wanderer steps further aside, the way it stands, and the lens comes close to the dial: its hands are there to be turned
  const done = () => { wanderer.kneel(0); setting = null; wantDial = true; walkTo(room.aside[dialSide]); store(); };
  const runs = () => { if (s.runs) return; s.runs = true; if (s.hand) { wanderer.thirdHand(false); room.setHand(); } else { wanderer.watch(false); room.start(); } };
  if (reduceMotion) {
    wanderer.setHeading(heading);
    wanderer.kneel(0, 1, 1, arm);
    runs();
    if (s.t >= SET_STILL) done();
    return;
  }
  let t = s.t;
  const k = (long) => { const v = smooth(t / long); t -= long; return v; };
  const out = k(SET.reach), take = k(SET.take), place = k(SET.place), back = k(SET.back);
  wanderer.faceTo(heading, 1 - Math.exp(-dt * 8));
  wanderer.kneel(0, out * (1 - back), 1, arm);
  if (s.hand) { if (place >= 1) runs(); }   // the third hand lies across the bedroll until it is in the dial
  else if (place <= 0) wanderer.watch(true, 1 - take);
  else if (!s.runs) {
    // it leaves the hand: from here on it is the room's watch, lifted into the hollow
    wanderer.watch(false);
    room.place(place, v3.copy(room.hollow).add(SET_HAND).setX(room.hollow.x + side * SET_HAND.x));
    if (place >= 1) runs();
  }
  if (back >= 1) done();
};

/* meeting Ajal. He never speaks: come near and the pale round in his hood turns to you and he lifts a sleeve toward you;
   click him while you stand before him and you step into his embrace, which ends this game */
const MEET_NEAR = 6.5;      // within this distance he notices you
const EMBRACE_NEAR = 3;     // a click on him from within this distance is a step into his cloak; from further off, or on his tree, it only walks you up to him
let noticed = false;        // he has noticed you and is reaching out
let ending = null;
const EMBRACE_HEART = 1.9;  // how high on him the wanderer's lines are drawn to
const EMBRACE_FADE = 0.7;   // the wanderer's colours are gone after this many seconds; its lines stay a moment longer
const BLOOM_AT = 2.6;       // this many seconds into the embrace the tree's next bough begins to come into leaf
const BLOOM_LASTS = 3.8;    // and this long after that the game ends in white
const unravel = makeUnravel(wanderer);

const embrace = () => {
  hideTag();
  leaving = true;               // no more walking: this is the end of this game
  held = null;
  ending = { t: 0, from: null };
  walkTo(new THREE.Vector3(AJAL.x + ajal.face * 1.25, 0, AJAL.z + 0.15), () => { ending.from = walker.position.clone(); });
};

const walkerShades = [walkerShadow, walkerLampShadow, walkerShadow.userData.lantern];   // its shadows: the sun's, a lamp's, the lantern's
const walkerMats = [...wanderer.materials, ...walkerShades];
const meetFrame = (dt) => {
  const s = ajal, p = walker.position;
  const d = Math.hypot(p.x - AJAL.x, p.z - AJAL.z);
  // close enough: his face turns to the side you stand on and he lifts a sleeve toward you (ajal.js draws both)
  noticed = !ending && !trapdoor.shown() && s.here() && d < MEET_NEAR;
  if (!ending) s.face = p.x < AJAL.x ? -1 : 1;
  s.reachTo = noticed || ending ? 1 : 0;
  // the embrace: the wanderer's colours go, its lines are drawn into him and the rest blows off as dust (unravel.js);
  // then one bough of the tree comes into leaf, and everything goes white
  if (ending && ending.from) {
    if (!ending.t) {
      unravel.start(v3.set(AJAL.x, EMBRACE_HEART, AJAL.z));
      for (const sh of walkerShells) sh.visible = false;   // the pieces are the drawing now
      if (lantern.held()) lantern.hide();
    }
    ending.t += dt;
    unravel.frame(ending.t);
    for (const m of walkerMats) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = (walkerShades.includes(m) ? SHADOW_FILL.opacity : 1) * (1 - smooth(ending.t / EMBRACE_FADE)); }
    if (ending.t > EMBRACE_FADE) walker.visible = false;
    const g = ending.t - BLOOM_AT;   // leaves come to one more bough
    dryTree.bloom(g);
    if (g > BLOOM_LASTS && ending.t > unravel.lasts && !ending.white) {
      ending.white = true;
      whiteout.classList.add("on");
      setTimeout(() => newGame("embrace"), 2000);
    }
  }
};
const whiteout = document.getElementById("whiteout");
// a new game forgets everything but how often each ending was taken: the tree keeps its leaves, and Ajal his red scarf.
// how: "embrace" or "cloak", the ending that was just taken
const newGame = (how) => {
  const embraces = progress.embraces || 0, cloaks = progress.cloaks || 0;
  restart({ embraces: how === "embrace" ? Math.min(EMBRACES, embraces + 1) : embraces, cloaks: how === "cloak" ? cloaks + 1 : cloaks });
  location.reload();
};

/* ---------- the Ring of Hours ----------
   The great round far in the north-east (world/hourring.js) is one place in three times: long ago it is a walled garden
   ("then"), now it lies under sand, far ahead it is a grove of giant plants ("ahead"). Only one of them is there at a time,
   with its own walls and its own ways through them. The three times hold only in that round: the plain outside keeps its own.
   Time is turned at a sundial (world/hourdial.js); the first stands before the gate, on the south side. Click it and the
   wanderer goes to stand before it, and whoever carries the pointer from the Wind Ruins sets it into the dial's slot. It
   stands there while the wanderer is at the dial; walking away, the wanderer has it on the bedroll again (takePointer()),
   so it can be set into the next dial. From then on the carried lantern, wherever its light reaches the dial, throws the pointer's shadow across the
   drum, away from the lantern: walking round the dial turns it like a hand. Three small stones stand round the drum's north
   half: long ago in the north-west, now in the north, far ahead in the north-east. When the wanderer stands still and the
   shadow rests on a stone, the place turns to that stone's time: a ring of light swells round the drum, stone grinds, the
   picture goes pale as paper for a moment, and behind the pale the other look takes the place of the one before. The stone
   of the time it is in stays lit. With reduced motion the picture simply changes.
   The ground of the place is not flat everywhere: on the orchard's terrace, on its stair, on the dune that lies against
   its wall, and on the giant's root and bough and the tower's middle floor the wanderer stands higher (hourRing.heightAt()), and the world is lowered by as much, as up on the island
   (sinkWorld(), "the Wind Ruins"). A sundial is used only by whoever stands on its floor.
   The orchard (world/hourorchard.js) is the walled yard in the east of the round, with a second sundial on its terrace.
   Now a dune leads over its south wall onto that terrace. Whoever turns the dial there to long ago stands inside the
   locked orchard: down the stair, a click on the one tall tree takes a seed pod from it (takePod(); it hangs on the
   bedroll), and coming to the grille from inside lifts its latch (openGrille()): it stays open long ago. A click on the
   empty bed at the pool's east rim sets the pod into it (setSeed(); world/hourseed.js): from then on a sapling stands
   there long ago, a dead trunk now, and far ahead a giant whose bough reaches the tower. What is done long ago is so in
   the later times; nothing done later changes an earlier one.
   Far ahead that giant is the way into the tower (world/hourtower.js): up its root that is worn into steps, over the
   bough and in at the window, onto the tower's middle floor, where the third sundial stands. Whoever turns it stays on
   that floor in the other time; long ago the tower is whole, and is drawn cut open while the wanderer is inside it
   (inTower(), the `within` of the place's state). Long ago it has its stairs: one winds down to the doorway, where a
   click on the wheel on the wall lets the drawbridge down (lowerBridge()); it stays down long ago, so the tower is
   walked into from the garden from then on. The other winds up to the top door, which is shut. Over it are four round
   plates with the four signs of the hall of marks. A click touches one, for whoever stands on the landing before the
   door (touchSign()); a touched plate is lit. Touched in the order the hall's painting shows, they open the door, and
   it stays open long ago. A wrong one puts them all out again, and so does leaving the landing. Whoever steps into the
   open door is taken up through the dark to the hour chamber, the tower's open top (towerWay, shaftGo() as in the Wind
   Ruins; the `up` of the place's state), and the dark opening in its floor takes it down to the landing again. On the
   chamber's great dial lies the third hand: a click takes it (takeHand()), and it lies across the bedroll from then
   on, in every game time and place (saved as `thirdHand`, beside `pointer`).
   In the north of the round stands the hall of marks (world/hourhall.js) with the fourth sundial inside it. Long ago
   its doors are barred from inside and now it has no way in; far ahead roots have split its back wall, and that gap is
   the way to its sundial. Whoever turns it to long ago stands in the barred hall, before the painting of the four
   signs in their order (now only its lowest band is left), and is shown the hall cut open like the tower (inHall(),
   the `hall` of the place's state). Coming to the doors from inside lifts the bar (liftBar()): they stay open long ago.
   In the west of the round stands the water house (world/hourwater.js), a side way that nothing else depends on. Long
   ago a click on the sluice wheel on its back wall turns it (drainPool()): the pool runs dry through the runnel and
   stays dry long ago. Its bed is walked through the outlet in its rim, and at the tower's foot a low door stands dry.
   Whoever comes to that door is taken through the dark into the room under the tower (underWay, shaftGo(); the
   `under` of the place's state; world/hourunder.js). While the wanderer is there, only that room is drawn, before the
   rock's dark, as in a room in the rock (underLook()); the sill in its kerb takes the wanderer out into the pool's bed
   again.
   Saved as `hours` (dial: the name of the sundial the pointer stands in, time, grille, pod, seed, bridge, bar, top, up,
   dry, under) */
// near: how close to its standing place the wanderer must have come to set the pointer in (or to take a pod, or to set
// the seed); time: the seconds the picture takes to go pale and to clear again; pale: how pale it gets (1: nothing but
// paper); takes: how far from a sundial the wanderer walks before it has taken the pointer along again; level: how
// much higher or lower than a sundial's floor it may stand and still be at it
// miss: for how many seconds a wrongly touched sign over the tower's top door stays lit before all of them go dark;
// opens: for how many seconds that door, just opened, takes nobody up (whoever stands right at it sees it open first),
// and for how long it takes nobody up again who has just come down through it
const HOURS = { near: 0.7, time: 1.3, pale: 0.92, takes: 7, level: 0.5, miss: 0.5, opens: 1.2 };
let paling = null;   // { t, to, done } while the picture is pale: for how long, the time it turns to, and whether the look has been changed already
let hourArmed = false;   // the wanderer has taken a step since the game was loaded, or since it set the pointer in: a game that is opened again, or a pointer just set, with the shadow lying on another stone does not turn the time by itself
// how high the ground of the Ring of Hours lies under the wanderer: on the orchard's terrace, its stair and the dune (0 anywhere else on the plain)
const hourGround = () => !inside && !below ? hourRing.heightAt(walker.position.x, walker.position.z) : 0;
const atDial = (d) => Math.abs(hourGround() - d.top) < HOURS.level;   // the wanderer stands on the floor that sundial stands on
// the wanderer stands inside the hour tower (on its middle floor): long ago the tower is drawn cut open then (world/hourtower.js)
const inTower = () => !inside && !below && hourRing.tower.within(walker.position.x, walker.position.z);
const inHall = () => !inside && !below && hourRing.hall.within(walker.position.x, walker.position.z);   // and inside the hall of marks (world/hourhall.js): the same
let towered = inTower(), halled = inHall();   // whether the place is shown that way just now (a game that is opened again inside one of them: world/hourring.js shows it so from the first moment)
let touched = [], missed = 0, opened = 0;   // the signs over the tower's top door that have been touched so far, in the order they were touched; the seconds left until a wrong one puts them all out; and the seconds left until the door, just opened, takes the wanderer up
// the wanderer stands on the landing before the tower's top door, long ago
const onLanding = () => hour === "then" && towered && !upTop && Math.abs(hourGround() - hourRing.tower.high.landing) < HOURS.level;
const showHours = () => {
  towered = inTower(); halled = inHall();
  if (upTop && !(hour === "then" && towered)) upTop = false;   // (the hour chamber is there only long ago, and only for whoever is in the tower)
  if (underTower && !(hour === "then" && poolDry && towered)) underTower = false;   // (and so is the room under the tower, once the pool is dry)
  hourRing.show({ look: hour, grille: grilleOpen, seed: seedSet, within: towered, bridge: bridgeDown, hall: halled, bar: barLifted, top: topOpen, up: upTop, hand: handHeld, dry: poolDry, under: underTower });
  hourRing.tower.signs.light(topOpen ? hourRing.tower.signs.order : touched);   // (the open door's four signs stay lit)
  applyTime();
};   // the place as it is just now, and what stands in the way in it
const setHour = (look) => { hour = look; showHours(); store(); };
const setPointer = (d) => { d.set(true); d.lit(hour); wanderer.pointer(false); hourArmed = false; sounds.grind(); store(); };   // (nothing turns before the wanderer has taken a step with the pointer in)
const takePointer = (d) => { d.set(false); d.lit(hour); wanderer.pointer(true); store(); };
const openGrille = () => { grilleOpen = true; showHours(); sounds.hour("latch"); store(); };
const takePod = () => { podHeld = true; wanderer.pod(true); sounds.hour("pod"); store(); };
const setSeed = () => { podHeld = false; seedSet = true; wanderer.pod(false); showHours(); sounds.hour("seed"); store(); };
const lowerBridge = () => { bridgeDown = true; showHours(); hourRing.tower.fall(); sounds.grind(); store(); };
const liftBar = () => { barLifted = true; showHours(); sounds.hour("bar"); store(); };
// a sign over the tower's top door is touched: the right one in its turn stays lit, and the fourth opens the door; a
// wrong one is lit for a moment, then all of them go dark (hoursFrame())
const touchSign = (name) => {
  if (topOpen || missed || touched.includes(name)) return;
  const signs = hourRing.tower.signs, right = signs.order[touched.length] === name;
  touched = [...touched, name];
  signs.light(touched);
  sounds.hour(name);
  if (!right) { missed = HOURS.miss; return; }
  if (touched.length === signs.order.length) { topOpen = true; touched = []; opened = HOURS.opens; showHours(); sounds.grind(); store(); }
};
const takeHand = () => { handHeld = true; wanderer.thirdHand(true); showHours(); sounds.hour("hand"); store(); };
// the sluice wheel in the water house is turned: the pool runs dry through the runnel, and stays dry long ago
const drainPool = () => { poolDry = true; showHours(); hourRing.water.run(); sounds.hour("sluice"); store(); };
// in the room under the tower nothing of the plain is drawn, the sun lays no shadow, and the rock's dark stands behind
// the picture, as in the rooms in the rock
const underLook = () => {
  showParts();
  sky.show(!underTower && outdoors());
  sunShade(!underTower);
  lantern.cut(underTower ? hourRing.under.cut : null, underTower);   // (the lantern's light lies only on the room's floor, not on the dark round it)
  lanternShadeCut(underTower ? hourRing.under.cut : null, true, underTower);           // (nor do the shadows it throws)
  seaLook();   // (and in the fourth time the water stays outside)
  document.documentElement.classList.toggle("inside", underTower || inRock());
  document.documentElement.dataset.theme = underTower || inRock() || nightNow > 0.5 ? "dark" : "light";   // (the page's words: light on the dark in there, and as the hour has them again outside)
};
// the way between the tower's lowest door, out in the dry pool, and the room under the tower: through the dark as well
const underWay = {
  above: { out: hourRing.low.out, top: 0 }, below: { out: hourRing.under.arrive, top: 0 },
  isOpen: () => true, open: () => {},
  pass: (up) => { underTower = !up; opened = HOURS.opens; showHours(); underLook(); },
};
// the way between the landing before the tower's top door and the hour chamber: through the dark (shaftGo(), "the Wind Ruins")
const towerWay = {
  above: { out: hourRing.tower.chamber.arrive, top: hourRing.tower.high.chamber }, below: { out: hourRing.tower.door.out, top: hourRing.tower.high.landing },
  isOpen: () => true, open: () => {},
  pass: (up) => { upTop = up; if (!up) opened = HOURS.opens; showHours(); },   // in the dark the tower is drawn the other way: whole up to its open top, or cut open inside
};
// (a game that is opened again: the open door's signs are lit, and the hour chamber is there only for whoever was left in it)
if (topOpen) hourRing.tower.signs.light(hourRing.tower.signs.order);
if (upTop && !(hour === "then" && inTower())) upTop = false;
if (underTower && !(hour === "then" && poolDry && inTower())) underTower = false;
const turnHour = (look, d) => {
  d.answer();
  sounds.grind();
  if (reduceMotion || !shade) { setHour(look); return; }
  shade.classList.add("pale");
  paling = { t: 0, to: look, done: false };
};
// Nobody walks into the hour tower through its wall. The wall stops the walker with a ring of small boxes, and the walker
// is pushed out of one box at a time (walking.js): on a slow machine, a walker steered along the round wall from outside
// can be handed from box to box until it stands inside. So whoever was outside and comes nearer to the tower's middle than
// its wall allows is set back onto that round. Long ago, the drawbridge down, the doorway in its south side is left free;
// far ahead the way in is the window, high up, and nothing outside leads to the wall.
// clear: how far from the wall's outer face the walker's middle stays; step: moving further than this in one frame is no
// step but a place it was put at (a way through the dark, the debug window)
const TOWER_WALL = { clear: 0.45, step: 1.5 };
const stoodAt = { x: walker.position.x, z: walker.position.z };   // where the wanderer stood a frame ago
const keepOutOfTower = () => {
  const T = hourRing.tower, p = walker.position, dx = p.x - hourRing.at.x, dz = p.z - hourRing.at.z, r = Math.hypot(dx, dz), keep = T.round + TOWER_WALL.clear;
  const stepped = Math.hypot(p.x - stoodAt.x, p.z - stoodAt.z) < TOWER_WALL.step;
  const doorway = hour === "then" && bridgeDown && dz > 0 && Math.abs(dx) < T.gap;
  if (!inside && !below && !towered && !shafting && stepped && hour !== "ahead" && r < keep && r > 1e-6 && !doorway) { p.x = hourRing.at.x + dx / r * keep; p.z = hourRing.at.z + dz / r * keep; }
  stoodAt.x = p.x; stoodAt.z = p.z;
};
const hoursFrame = (dt, moving) => {
  const out = !inside && !below && !ending;
  if (moving) hourArmed = true;
  keepOutOfTower();
  if (inTower() !== towered || inHall() !== halled) showHours();
  // the signs over the tower's top door go dark a moment after a wrong one, and for whoever leaves the landing
  if (missed) missed = Math.max(0, missed - dt);
  if (opened) opened = Math.max(0, opened - dt);
  if (touched.length && !missed && (!onLanding() || touched.some((name, i) => hourRing.tower.signs.order[i] !== name))) { touched = []; hourRing.tower.signs.light(touched); }
  const light = out && lantern.held() && !underSea() ? lantern.light() : null;   // (under water the lantern's light throws no hand on a sundial: the Ring's time cannot be turned from the fourth time)
  const over = hourRing.frame(dt, (d) => light && atDial(d) ? light : null, !moving, hourGround());
  if (paling) {
    paling.t += dt;
    const k = Math.min(1, paling.t / HOURS.time);
    shade.style.opacity = (Math.sin(Math.PI * k) * HOURS.pale).toFixed(3);
    if (k >= 0.5 && !paling.done) { paling.done = true; setHour(paling.to); }   // behind the pale the place changes
    if (k >= 1) { shade.classList.remove("pale"); shade.style.opacity = "0"; paling = null; }
    return;
  }
  if (busy()) return;
  // the pointer does not stay behind: whoever walks away from the sundial it stands in has it on the bedroll again
  const d = hourRing.dials.find(d => d.isSet());
  if (d && (!out || !atDial(d) || Math.hypot(walker.position.x - d.at.x, walker.position.z - d.at.z) > HOURS.takes)) { takePointer(d); return; }
  if (!out) return;
  if (d && hourArmed && over && over !== hour) { turnHour(over, d); return; }
  // long ago, whoever comes to the orchard's grille from inside lifts its latch: it stands open from then on
  const G = hourRing.orchard.grille;
  if (hour === "then" && !grilleOpen && hourGround() < HOURS.level && walker.position.distanceTo(G.inside) < G.near) openGrille();
  // and whoever comes to the doors of the hall of marks from inside lifts their bar
  const B = hourRing.hall.door;
  if (hour === "then" && !barLifted && halled && walker.position.distanceTo(B.inside) < B.near) liftBar();
  // and whoever steps into the tower's open top door is taken up to the hour chamber; the dark opening in its floor takes it down again
  const T = hourRing.tower, p = walker.position;
  if (onLanding() && topOpen && !opened && T.door.is(p.x, p.z)) shaftGo(true, towerWay);
  else if (upTop && Math.hypot(p.x - T.chamber.hatch.x, p.z - T.chamber.hatch.z) < T.chamber.near) shaftGo(false, towerWay);
  // and, the pool dry, whoever comes to the tower's lowest door is taken into the room under the tower; the sill in that room's kerb takes it out again
  const U = hourRing.under;
  if (underTower) { if (!opened && Math.hypot(p.x - U.door.x, p.z - U.door.z) < U.near) shaftGo(true, underWay); }
  else if (hour === "then" && poolDry && !towered && !opened && !shafting && hourGround() < HOURS.level && hourRing.low.is(p.x, p.z)) shaftGo(false, underWay);
};

/* ---------- the empty cloak ----------
   On the plain underneath Ajal's cloak lies under the dry tree's roots (world/cloak.js), most of the time only as a shadow: the
   wanderer kneels at it and its hand goes through. Set the dial in the rock to his hour (TIMES.ajal in kit.js: the hour his
   face shows, which is the hour it really is), and the cloak is cloth; a tree in full leaf makes it cloth too. Then a click on
   it ends the game the other way: the wanderer kneels and takes hold of it, rises with it, and it falls over the red hood to
   the ground. What was the wanderer (the lantern, the watch, the pale cloak) comes apart into pen strokes that are drawn into
   it (unravel.js); only the tail of the red scarf still shows. The page goes white and a new game begins, in which the one
   under the dry tree wears a red scarf (progress.cloaks). Moodon plays from the moment it is taken hold of (music.js).
   With reduced motion the kneeling is one picture, the cloak is simply on, and the pieces fade where they are */
const TOUCH = { down: 0.7, hold: 0.9, up: 0.7 };   // kneeling at the shadow: seconds to go down with the hand out, to leave the hand in it, to get up
const TOUCH_STILL = 1.4;    // with reduced motion: how long the kneeling picture is shown
const WEAR_AT = { kneel: 0.8, lift: 0.6, fall: 1.1, gone: 0.5 };   // putting it on: seconds to kneel and take hold, to rise with it, for it to fall to the ground, and before the wanderer begins to come apart under it
const WHITE_AFTER = 1.2;    // seconds after the last piece is gone that the page goes white
const TO_CLOAK = Math.PI;      // the way the wanderer faces when it turns to the cloak (its back to the lens)
const kneelAt = () => { touching = { t: 0 }; };
const touchFrame = (dt) => {
  if (!touching) return;
  const T = TOUCH, t = (touching.t += dt), long = reduceMotion ? TOUCH_STILL : T.down + T.hold + T.up;
  wanderer.faceTo(TO_CLOAK, reduceMotion ? 1 : 1 - Math.exp(-dt * 8));
  if (t >= long) { wanderer.kneel(0); touching = null; return; }
  const pose = reduceMotion ? 1 : smooth(t / T.down) * (1 - smooth((t - T.down - T.hold) / T.up));
  wanderer.kneel(pose, pose, 0, 1);   // its hand goes down into the shadow, and through it
};
const putOn = () => {
  hideTag();
  leaving = true;               // no more walking: this is the end of this game
  held = null;
  ending = { t: 0, cloak: true, at: walker.position.clone(), pieces: null, white: false };
  dispatchEvent(new CustomEvent("nirodha:ending"));   // the music turns to Moodon (music.js)
};
const cloakFrame = (dt) => {
  const e = ending;
  if (!e || !e.cloak) return;
  const W = WEAR_AT, t = (e.t += dt), p = e.at;
  walker.position.copy(p);
  wanderer.faceTo(TO_CLOAK, reduceMotion ? 1 : 1 - Math.exp(-dt * 8));
  if (reduceMotion) cloak.wear(1, p.x, p.z);
  else {
    const down = smooth(t / W.kneel), rise = smooth((t - W.kneel) / W.lift), fall = smooth((t - W.kneel - W.lift) / W.fall);
    wanderer.kneel(down * (1 - rise), down, rise, 1);   // down to it with a hand out, and up again holding it high
    cloak.wear(t < W.kneel ? 0 : Math.max(0.001, fall), p.x, p.z);
  }
  if (e.pieces === null && (reduceMotion || t > W.kneel + W.lift + W.fall + W.gone)) {
    e.pieces = t;
    unravel.start(cloak.heart(p.x, p.z));
    for (const sh of walkerShells) sh.visible = false;   // the pieces are the drawing now
    if (lantern.held()) lantern.hide();
  }
  if (e.pieces === null) return;
  const since = t - e.pieces;
  unravel.frame(since);
  for (const m of walkerMats) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = (walkerShades.includes(m) ? SHADOW_FILL.opacity : 1) * (1 - smooth(since / EMBRACE_FADE)); }
  if (since > EMBRACE_FADE) walker.visible = false;
  if (since > unravel.lasts + WHITE_AFTER && !e.white) {
    e.white = true;
    whiteout.classList.add("on");
    setTimeout(() => newGame("cloak"), 2000);
  }
};

/* ---------- sizing ---------- */
const v3 = new THREE.Vector3();
// the lens fits itself to the screen (lens.js). The very first time, a new game's walker and the flower are put in their places
const resize = () => fitLens({ walker, settle: (first) => settle({ walker: fresh && first, flower: first }), backdrop: (horizon) => sky.place(horizon) });
new ResizeObserver(resize).observe(stage);
resize();

/* ---------- day and night ----------
   The world stays as it is until you click the planet in the sky: then day turns
   to night (the site's dark palette, with stars) or night to day, over DUSK seconds.
   A new game opens at night and the garden wakes to daylight. The chosen light is saved with the game. */
const DUSK = 3.5;
let nightAim = progress.night ? 1 : 0, nightNow = nightAim;   // where it is heading (0 day, 1 night) and how far along it is

/* the planet's answer to a click, so that nobody has to wonder whether it was clicked: a stroke of light runs once round the
   planet (sky.js, ANSWER) and the wanderer lifts an arm to it, as the figure on the planet's stone does (the third tall one, one row back on the right). Then the planet
   rests: while the day turns, and for REST seconds after, it takes no click, goes faint, and the pointer does not show a hand on it.
   With reduced motion the arm is simply up for a moment */
const REST = 2;             // seconds the planet rests after the day has turned
const HAIL = { up: 0.45, hold: 0.8, down: 0.6 };   // the arm: seconds to lift it, to hold it up, to let it sink
const HAIL_STILL = 1.2;     // with reduced motion: how long the arm is simply up
const HAIL_TURN = 0.45;     // standing still, the wanderer turns its back to you and this far toward the planet's side (radians)
let restFor = 0;            // seconds of rest left once the day has turned
let hail = null;            // { t, right } while the arm is up (right: the planet stands in the right half of the picture)
const planetReady = () => nightNow === nightAim && restFor <= 0;
const hailFrame = (dt, moving) => {
  if (nightNow === nightAim && restFor > 0) restFor -= dt;
  if (!hail) return;
  // something else wants the arm (the trunk, the dial), or it flies and its hands hold the cape: the greeting is dropped
  if (fetching || setting || flightK > 0) { if (!fetching && !setting) wanderer.kneel(0); hail = null; return; }
  hail.t += dt;
  const long = reduceMotion ? HAIL_STILL : HAIL.up + HAIL.hold + HAIL.down;
  if (hail.t >= long) { wanderer.kneel(0); hail = null; return; }
  const out = reduceMotion ? 1 : Math.min(smooth(hail.t / HAIL.up), smooth((long - hail.t) / HAIL.down));
  if (!moving) wanderer.faceTo(Math.PI - (hail.right ? HAIL_TURN : -HAIL_TURN), reduceMotion ? 1 : 1 - Math.exp(-dt * 8));
  wanderer.kneel(0, out, 1, hail.right ? 1 : -1);
};

/* the stone windows (world/windows.js): three stones down the road answer a click in turn. A window high in the first opens and
   a light flies out of it to the second, which then answers the same way and sends its light to the third; clicking the third
   opens a door at its foot, into the stone room. Meanwhile the wanderer watches the window, then follows the light, and the
   stone it goes into flares up */
const WATCH_NEAR = 12;      // the wanderer turns to what it watches only while that is within this distance of it
const watchFrame = (dt, moving, now) => {
  if (!there("windows")) return;
  const at = windows.watching();
  if (at && !moving && !inside) {
    const p = walker.position;
    if (Math.hypot(at.x - p.x, at.z - p.z) < WATCH_NEAR) wanderer.faceTo(Math.atan2(at.x - p.x, at.z - p.z), reduceMotion ? 1 : 1 - Math.exp(-dt * 6));
  }
  const to = windows.pointsAt();
  if (to) tapped = { stone: to, until: now + 250 };
};

/* the stone room (world/stoneroom.js): behind the door in the third stone. The door shuts behind the wanderer; one of the four
   windows high in the back wall glows. Click it and the wanderer goes to stand under it; the slab swings in, a light flies out
   to a stone in the view, and the wanderer points after it, as its copy once pointed out of the stones. Then the next one glows,
   and after the fourth the way out is open again */
const POINT_LIFT = 0.55;    // how high the arm is held as it points after the light (as characters.js counts it: 0 down, 1 high)
let pointed = false;        // the wanderer's arm is out after a light
const openPane = (i) => stoneRoom.open(i, store);
const paneFrame = () => {
  const i = stoneRoom.which();
  if (i < 0) { if (pointed) { wanderer.kneel(0); pointed = false; } return; }
  // it turns to the window, which is up beside it, and points with the arm on that side
  const at = stoneRoom.paneAt(i), p = walker.position, side = at.x > p.x ? 1 : -1;
  wanderer.faceTo(Math.atan2(at.x - p.x, at.z - p.z), 1);
  wanderer.kneel(0, stoneRoom.pointing(), POINT_LIFT, side);
  pointed = true;
};

let sunTime = 0;   // seconds of play the sun goes by; the map editor leaves it at 0, so there the sun stands at home

if (fresh && !editorStage.frame) {
  progress.inside = "sanctum";
  nightAim = 0;
  if (reduceMotion) nightNow = 0;
}
startInside();
if (underTower) underLook();   // (a game that was left in the room under the hour tower is picked up there: "the Ring of Hours")

/* ---------- saving ---------- */
let saveIn = 2;
let frozen = false;   // the debug window (further down) has rewritten the saved game, or the game is starting over, and the page is about to load again: nothing may save over it
const store = () => {
  if (ending || frozen || title || editorStage.frame) return;   // the game is over: a new one starts fresh (or the debug window, below, has just rewritten it)
  // caught on the way through the door, the game keeps the place it was last saved at
  // (up on the island also how high it is, h: a floor may lie under another there)
  if (!crossing?.arrive && !passing && !riding && !buoying && !soaring && !lifting && !gliding && !shafting && !carried && !wheeling && !going && !lighting) { progress.walker = { x: +walker.position.x.toFixed(2), z: +walker.position.z.toFixed(2), ...(inside === "ruins" ? { h: +high.toFixed(1) } : {}) }; progress.inside = inside; }
  // a rabbit caught on the run is saved where it was heading, sitting; one that is hopping about, at the spot it keeps to
  const at = bunny.state === "run" && bunny.target ? bunny.target : bunny.spot;
  progress.bunny = bunny.state === "gone" || bunny.state === "enter" ? { state: "gone" } : { state: "sit", x: +at.x.toFixed(2), z: +at.z.toFixed(2) };
  progress.distance = +progress.distance.toFixed(2);
  progress.playtime = +progress.playtime.toFixed(1);
  progress.night = nightAim === 1;
  progress.flower = { x: flower.at.x, z: flower.at.z, bloomed: flower.bloomed() };
  // the lantern: carried, or set down in a ring of the Lamp Well (planted: the room and the place); null: it still stands where it was found
  progress.lantern = lantern.held() ? { held: true, blue: lantern.blue(), warm: lantern.warm() } : lantern.planted() ? { held: false, blue: lantern.blue(), warm: lantern.warm(), planted: lantern.planted() } : null;
  progress.tide = { sill: tideSill.saved(), cistern: tideCistern.saved(), lock: tideLock.saved(), floats: tideFloats.saved(), deep: tideDeep.saved() };   // the Tide Halls: where the water of each hall stands, and where in it the wanderer was
  progress.key = key.taken();
  progress.door = cottage.unlocked();
  progress.elder = copy.saved();
  progress.gate = mountain.door.isOpen();
  progress.watch = hasWatch;
  progress.dial = room.hasWatch();
  progress.dialHand = room.hasHand();
  progress.dialThird = room.thirdAt();
  progress.time = time;
  if (!going) progress.below = below;   // caught on the stairs, the game keeps the plain it was last saved on
  progress.runes = runes.saved();
  progress.cellar = trapdoor.saved();
  progress.windows = windows.saved();
  progress.panes = stoneRoom.saved();
  const inDial = hourRing.dials.find(d => d.isSet());
  progress.hours = inDial || hour !== "now" || grilleOpen || podHeld || seedSet || bridgeDown || barLifted || topOpen || poolDry ? { dial: inDial ? inDial.name : null, time: hour, grille: grilleOpen, pod: podHeld, seed: seedSet, bridge: bridgeDown, bar: barLifted, top: topOpen, up: upTop, dry: poolDry, under: underTower } : null;
  progress.thirdHand = handHeld;
  save();
};
addEventListener("pagehide", store);
document.addEventListener("visibilitychange", () => { if (document.hidden) store(); });

/* ---------- starting over ----------
   On a touch screen three fingers held on the picture for a few seconds ask whether to start over (reset.js); a yes forgets the
   whole saved game, as on a very first visit, and loads the page again. Nothing may save over it on the way out. The map editor
   has no use for it. On any device ?reset at the end of the address does the same without asking (progress.js) */
if (!editorStage.frame) makeReset(renderer.domElement, () => { frozen = true; reset(); location.reload(); });

/* ---------- the pen's own inks follow day and night like every other colour ---------- */
tint({ color: pen.ink }, "ink");
tint({ color: pen.hatchInk }, SHADE_INK);

/* what the world does by itself, every frame, wherever the lens is: things near the lens sink away, the ground's small things
   are drawn around the spot looked at (look), the sky ends at the horizon, and each part moves in its own way.
   The game and the map editor both run this; a part's new per-frame work belongs in here. */
// Height just clear of the sand and the inlaid plates on the whale.
// The walking limits are inset from the edge of each deck.
const DECK_SHADE = { ground: 0.02, plates: 0.16, roof: 0.6, port: 0.5 };
const world = (dt, t, now, quiet, walking = 0, stride = 0, flying = 0, swift = 0, rush = 0) => {
  if (inside === "sanctum" || editorStage.frame) sanctum.frame(dt, t, tales, walker.position);
  if (parts.threshold.group.visible) threshold.frame(dt, t, walker.position);
  if (parts.pilgrims.group.visible) pilgrims.frame(dt, t, tales, daylight.shown, encounter.speaking(), inside, walker.position);
  land.far.position.set(camera.position.x, 0, camera.position.z);
  for (const s of sinking) {
    const gone = Math.min(smooth(1 - (nearClip.constant - s.south) / s.over), 1 - (s.least || 0));   // (least: a floor the wanderer has climbed to stands at least as high as the wanderer does, world/hourring.js)
    s.group.scale.y = s.y * Math.max(0.001, 1 - gone);
    s.group.visible = gone < 0.999;
    for (const sh of s.shadows) sh.visible = gone < 0.5;
  }
  pen.setCut(nearClip.constant);   // the stones are not cut: one that comes this close sinks into the ground whole
  // Underneath, the shadows, the dust and the waves in the grass run back. The player's clock still goes forward.
  const direction = below ? -1 : 1;
  setSun(...sunAt(direction * sunTime, Math.max(0, daylight.shown)));
  setWind(direction * dt, direction * t);
  land.update(look.x, look.z);
  sea.frame(look.x, look.z, t);
  if (underSea()) seaGrass.frame(t);

  // sky gradient ends where the ground begins: far ahead, the way the lens looks (in the game that is always north)
  camera.getWorldDirection(v3); v3.y = 0;
  if (v3.lengthSq() < 1e-4) v3.set(0, 0, -1);
  v3.normalize().multiplyScalar(-land.MESA_Z).add(camera.position).setY(0).project(camera);
  stage.style.setProperty("--horizon", `${THREE.MathUtils.clamp((1 - v3.y) / 2 * 100, 0, 100).toFixed(2)}%`);

  // Inside the Ring, the watch and the planet echo the position of its sundials.
  const mark = !inside && !underTower && !below && there("hours") ? hourRing.mark(walker.position) : null;
  wanderer.hour(mark);
  sky.hour(mark);
  document.documentElement.classList.toggle("at-ring", mark !== null);
  sky.frame(t, quiet, dt, !planetReady());   // the planet goes faint while it rests (see "the planet's answer")
  avenue.frame(t);
  newAvenue.frame(direction * t);
  if (cottage.frame) cottage.frame(t, below);
  flower.frame(dt, t);
  mountain.frame(t, now, !!inside);   // no whispers reach into a room
  room.frame(dt, t);
  house.frame(t);
  stoneRoom.frame(dt, t);
  attic.frame();   // the one in the mirror does what the wanderer has just done
  passage.frame(t);
  farSide.frame(t);
  gustFrame(dt);
  island.frame(dt, t, gustNow());
  lampDoor.frame(t);
  lampWell.frame(dt, t, inside, walker.position);
  hearth.frame(t);
  // The stair's drawing is a child of a hidden room. A step at the same x out on the plain must never open the slab.
  if (inside === "ascent" || editorStage.frame) longStair.frame(dt, t, walker.position);
  shells.frame(t);
  homeEchoes.frame(dt, t, walker.position, onPlain(), duet);
  upwell.frame(t, sailing() || !!editorStage.frame);
  surface.frame(dt, t, progress.song);
  orrery.frame(dt, t, progress.harbour, walker.position);
  if (inside === "harbour" || editorStage.frame) harbour.frame(t, walker.position, dt, progress.harbour, tracing);
  if (inside === "harbour") pen.setDeck(harbour.box, DECK_SHADE.port, DECK_SHADE.plates, harbour.stones().lowered() ? null : GAP, harbour.origin);
  else if (inside === "surface") pen.setDeck(surface.box, DECK_SHADE.roof, DECK_SHADE.ground);
  else pen.setDeck(null, 0, DECK_SHADE.ground);
  seaStair.frame(dt, t, seaWayOpen(), lantern.held());
  tideStair.frame(dt, t, walker.position);
  tideSill.frame(dt, t, walker.position);
  tideCistern.frame(dt, t, walker.position);
  tideLock.frame(dt, t, walker.position);
  tideFloats.frame(dt, t, walker.position);
  tideDeep.frame(dt, t, walker.position);
  wallArch.frame(dt, t, inside);
  // the rooms with rings of their own: the lantern is in a room if it is carried there or stands in one of its rings
  // (a room answers true while the wanderer has lost its footing in it: the shadow it stood on is gone. Then the dark has it)
  for (const [name, r] of [["gap", firstGap], ["rings", twoRings], ["slab", turnSlab], ["figure", wallFigure], ["frames", longWall], ["beam", turnBeam], ["hands", twoHands]]) { const s = lantern.planted(), set = !!s && s.in === name; if (r.frame(dt, t, lantern.held() || set, set, walker.position) && !fainting && !passing) swoon(); }
  south.frame(dt);
  cloak.frame(dt);
  air.frame(dt, t, look, below);
  wake.frame(dt, flying, swift, rush, !!inside || high > 0);   // no sand lies in a room, nor in the sky
  lantern.frame(dt, t, walking, stride, flying, swift);
  floorLight();
  key.frame(t);
  clue.frame();
  runes.frame(dt);
  obelisk.frame(dt, t, runes.inObelisk());
  trapdoor.frame(dt);
  runeClues.frame();
  timeClue.frame();
  keyPlate.frame();
  copy.frame(dt, t, below ? walker.position : null);
  windows.frame(dt, t);
  trunkFrame(t);
};

/* ---------- loop ---------- */
/* ---------- for the debug window (debug/, beside the site). The site itself never uses this ----------
   The window is a tool for testing on the owner's own computer: it is not published, and only the local servers (npm start, the
   map editor's) add it to the page. It sets the saved game to any point of the story, goes to places, turns day and night.
   What it needs from the game is handed over here. */
const BESIDE = 3;   // "go to" sets the wanderer down this far south of a thing, so it stands before it and not in it
export const debugTools = {
  // the saved game as it stands this moment, and a stop to all saving once the window has rewritten it
  current: () => { store(); return progress; },
  freeze: () => { frozen = true; },
  where: () => walker.position,
  height: () => high,   // how high above the plain the wanderer is ("the Wind Ruins")
  gust: () => gustNow(),   // …and how much of a full gust blows up there just now (0..1)
  floor: (x, z, from) => island.ruins.floorAt(x, z, from),   // …and how high the floor lies at a spot up there, for a flier at the height `from` (-Infinity: only air)
  exposed: (x, z, from) => island.ruins.exposed(x, z, from),   // …and whether a flier there stands on one of the weather stairs out of every wall's lee
  // the Ring of Hours: the time it is in, which sundial the pointer stands in and where its shadow points, how high the ground lies under the wanderer, and what has been done there
  hours: () => { const d = hourRing.dials.find(d => d.isSet()); return { time: hour, pointer: d ? d.name : null, hand: d ? d.hand() : null, ground: +hourGround().toFixed(2), grille: grilleOpen, pod: podHeld, seed: seedSet, bridge: bridgeDown, bar: barLifted, hall: halled, top: topOpen, up: upTop, third: handHeld, dry: poolDry, under: underTower, signs: [...touched], light: lantern.held() ? lantern.light() : null }; },
  tide: () => ({ sill: tideSill.state(), cistern: tideCistern.state(), lock: tideLock.state(), floats: tideFloats.state(), deep: tideDeep.state(), open: seaWayOpen() }),   // the Tide Halls: the water of each hall and where the wanderer stands in it, and whether the stair in the sea's bed is open
  seaRing: () => seaStair.ring.at,   // …and where the ring before that stair lies
  inWay: (x, z, r = 3) => inTheWay.filter(o => o.box.minX - r < x && o.box.maxX + r > x && o.box.minZ - r < z && o.box.maxZ + r > z).map(o => o.box),   // the boxes that stand in the walker's way within r of a spot
  isNight: () => nightAim === 1,
  night: (yes) => { nightAim = nightNow = yes ? 1 : 0; },   // at once, without the dusk
  times: () => Object.keys(TIMES),   // the times the dial knows, by name
  stairs: (down) => (down ? under.foot : trapdoor.foot),   // where the wanderer stands at the foot of the stairs underneath, and at the door in the ground above
  // the places it can go to. inside: the room behind the door in the rock
  places: () => {
    const south = (at, by = BESIDE) => ({ x: at.x, z: at.z + by });
    const old = clue.box;
    return [
      { name: "Start", ...startAt() },
      { name: "Lone door", ...south(threshold.step, 0) },
      ...Object.entries(NAMES).map(([id, name]) => ({ name, ...south(pilgrims.sites[id].step, 0), inside: pilgrims.sites[id].room })),
      ...homeEchoes.sites.map(s => ({ name: s.name + " echo", ...south(s.landing, 0), keepsake: true })),
      ...shells.stations.map(s => ({ name: "Fossil shell (" + s.id + ")", ...south(s.step, 6) })),
      { name: "Rising current (fourth time)", current: true, ...south(upwell.at, 12) },
      { name: "Above the sea (the bell roof)", ...south(surface.entry, 0), inside: "surface" },
      { name: "The whale’s helm", ...south(harbour.point(0, -31), 0), inside: "harbour" },
      { name: "The observatory of little worlds", ...south(orrery.entry, 0), inside: "orrery" },
      { name: "The Silent Harbour", ...south(harbour.entry, 0), inside: "harbour" },
      { name: "Rune stone", ...south(runes.stand, 0) },
      { name: "Flower", ...south(flower.at) },
      { name: "Lantern", ...south(lantern.at) },
      { name: "Key and its plate", ...south(key.at) },
      { name: "Small WIND obelisk", ...south(runes.lostAt("w")) },
      { name: "Old stone", ...south({ x: (old.minX + old.maxX) / 2, z: old.maxZ }) },
      { name: "Ajal's tree", ...south(AJAL, BESIDE * 3) },
      { name: "Hollow trunk", ...south(tree.hole) },
      { name: "Cottage", ...south(cottage.way[2], 0) },
      { name: "Door in the rock", ...south(mountain.door.at) },
      { name: "Blue torch at the gate", x: mountain.gate.x, z: -WORLD + BESIDE },
      { name: "Slab west of the torch, and the bowl outside it", ...south(mountain.slab, BESIDE * 2) },
      { name: "Head of the stair in the sea's bed (only there far ahead, under water: the fourth time)", x: seaStair.foot.x, z: seaStair.foot.z },
      { name: "Bowl under the island", ...south(island.bowl, BESIDE * 2) },
      { name: "Ring of Hours: before the gate and its sundial, far in the north-east", x: hourRing.lands.x, z: hourRing.lands.z },
      { name: "Ring of Hours: inside, on the way from the gate to the middle", x: hourRing.inside.x, z: hourRing.inside.z },
      { name: "Ring of Hours: at the foot of the dune that lies against the orchard's wall (now)", x: hourRing.orchard.foot.x, z: hourRing.orchard.foot.z },
      { name: "Ring of Hours: on the orchard's terrace, at its sundial", x: hourRing.orchard.terrace.x, z: hourRing.orchard.terrace.z },
      { name: "Ring of Hours: in the orchard's yard, by the tall tree", x: hourRing.orchard.yard.x, z: hourRing.orchard.yard.z },
      { name: "Ring of Hours: at the bed by the pool's east rim", x: hourRing.seed.stand.x, z: hourRing.seed.stand.z },
      { name: "Ring of Hours: at the foot of the giant's root that is climbed (far ahead, the seed set)", x: hourRing.seed.foot.x, z: hourRing.seed.foot.z },
      { name: "Ring of Hours: on the tower's middle floor, at its sundial", x: hourRing.tower.floor.x, z: hourRing.tower.floor.z },
      { name: "Ring of Hours: in the tower, at the wheel inside the doorway (long ago)", x: hourRing.tower.wheel.stand.x, z: hourRing.tower.wheel.stand.z },
      { name: "Ring of Hours: in the tower, on the landing before the top door (long ago)", x: hourRing.tower.landing.x, z: hourRing.tower.landing.z },
      { name: "Ring of Hours: before the tower's drawbridge (long ago)", x: hourRing.tower.doorway.x, z: hourRing.tower.doorway.z },
      { name: "Ring of Hours: in the tower's hour chamber, where the way up ends (long ago, with the box for the chamber ticked)", x: hourRing.tower.chamber.arrive.x, z: hourRing.tower.chamber.arrive.z },
      { name: "Ring of Hours: before the water house, in the west", x: hourRing.water.front.x, z: hourRing.water.front.z },
      { name: "Ring of Hours: before the tower's lowest door, in the pool's bed (long ago, the pool drained)", x: hourRing.low.out.x, z: hourRing.low.out.z },
      { name: "Ring of Hours: in the room under the tower (long ago, the pool drained, with the box for that room ticked)", x: hourRing.under.before.x, z: hourRing.under.before.z },
      { name: "Ring of Hours: north of the hall of marks, before the gap in its back wall (far ahead)", x: hourRing.hall.behind.x, z: hourRing.hall.behind.z },
      { name: "Ring of Hours: in the hall of marks, at its sundial", x: hourRing.hall.middle.x, z: hourRing.hall.middle.z },
      { name: "Ring of Hours: before the doors of the hall of marks", x: hourRing.hall.front.x, z: hourRing.hall.front.z },
      { name: "Wind Ruins: the head of the hanging stair", x: island.ruins.entry.x, z: island.ruins.entry.z, inside: "ruins" },
      { name: "Wind Ruins: the foot of the hanging stair", x: island.ruins.foot.at.x, z: island.ruins.foot.at.z, inside: "ruins" },
      ...Object.entries(island.ruins.spots).map(([name, s]) => ({ name: `Wind Ruins: ${name}`, x: s.at.x, z: s.at.z, inside: "ruins", ...(s.h === undefined ? {} : { h: s.h }) })),
      { name: "Inside the room", ...south(room.entry, 0), inside: "rock" },
      { name: "Inside the cottage", ...south(house.entry, 0), inside: "house" },
      { name: "Inside the third stone", ...south(stoneRoom.entry, 0), inside: "stone" },
      { name: "In the attic", ...south(attic.entry, 0), inside: "attic" },
      { name: "The dark passage", ...south(passage.entry, 0), inside: "passage" },
      { name: "The hall at the passage's end", x: passage.hall.x, z: passage.hall.z, inside: "passage" },
      { name: "The far side: the quarry", ...south(farSide.entry, 0), inside: "far" },
      { name: "Quarry: the stair into the ground", ...south(farSide.stair.head, BESIDE * 2), inside: "far" },
      { name: "Lamp Well: the foot of the stair", ...south(lampDoor.entry, 0), inside: "foot" },
      { name: "Lamp Well: the top gallery", ...south(lampWell.entry, 0), inside: "well" },
      { name: "Lamp Well: the first gap", ...south(firstGap.entry, 0), inside: "gap" },
      { name: "Lamp Well: the two rings", ...south(twoRings.entry, 0), inside: "rings" },
      { name: "Lamp Well: the turning slab", ...south(turnSlab.entry, 0), inside: "slab" },
      { name: "Lamp Well: the lower gallery", ...south(lampWell.mid.entry, 0), inside: "mid" },
      { name: "Lamp Well: the arch", ...south(wallArch.entry, 0), inside: "arch" },
      { name: "Lamp Well: the cell behind the arch's wall", ...south(wallArch.cell.shade.entry, 0), inside: "cell" },
      { name: "Lamp Well: the figure in the wall", ...south(wallFigure.entry, 0), inside: "figure" },
      { name: "Lamp Well: the long wall", ...south(longWall.entry, 0), inside: "frames" },
      { name: "Lamp Well: the low gallery", ...south(lampWell.low.entry, 0), inside: "low" },
      { name: "Lamp Well: the turning beam", ...south(turnBeam.entry, 0), inside: "beam" },
      { name: "Lamp Well: the two hands", ...south(twoHands.entry, 0), inside: "hands" },
      { name: "Lamp Well: the floor of the well", ...south(lampWell.floor.entry, 0), inside: "floor" },
      { name: "Lamp Well: the hearth under the floor", ...south(hearth.entry, 0), inside: "hearth" },
      { name: "Lamp Well: the foot of the long stair", x: longStair.foot.landing.x, z: longStair.foot.landing.z, inside: "ascent" },
      { name: "Lamp Well: the head of the long stair", ...south(longStair.entry, 0), inside: "ascent" },
      { name: "Tide Halls: the head of the stair down (far ahead, under water: the fourth time)", ...south(tideStair.entry, 0), inside: "tidestair" },
      { name: "Tide Halls: the foot of the stair down", x: tideStair.foot.landing.x, z: tideStair.foot.landing.z, inside: "tidestair" },
      { name: "Tide Halls: the Sill", ...south(tideSill.entry, 0), inside: "sill" },
      { name: "Tide Halls: the Cistern", ...south(tideCistern.entry, 0), inside: "cistern" },
      { name: "Tide Halls: the Lock (the east wing)", ...south(tideLock.entry, 0), inside: "lock" },
      { name: "Tide Halls: the Float Stair (the west wing)", ...south(tideFloats.entry, 0), inside: "floats" },
      { name: "Tide Halls: the deep chamber (under the Cistern)", ...south(tideDeep.entry, 0), inside: "deep" },
      ...windows.stands().map((at, k, all) => ({ name: k < all.length - 1 ? `Stone window ${k + 1}` : "Stone with the door", x: at.x, z: at.z })),
    ];
  },
};

let last = performance.now(), t = 0;
let litStone = null, litK = 0;   // the stone that is lit just now, and how far (0..1)
let stride = 0, walking = 0;   // how far along its step the walker is, and how much it is walking (0..1): the carried lantern swings by these
// a leg reaches furthest forward half way through each step: that is when it comes down, and when the step is heard
const footfalls = (s) => Math.floor(s / Math.PI - 0.5);
let fallen = footfalls(0);   // how many footfalls there have been (the count goes on from game to game, only a change in it matters)
const frame = (now) => {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));   // (never less than nothing: the very first frame can be stamped earlier than the moment this file was read)
  last = now;
  t += dt;
  // the local map editor (editor/) takes the game's place: no walking, no clock, its own camera.
  // What the world does by itself (world(), above) runs for both, so the editor shows the scene as the site draws it
  if (editorStage.frame) { editorStage.frame(dt, t, now); world(dt, t, now, false); renderer.render(scene, camera); requestAnimationFrame(frame); return; }
  // asked for first: should anything in this frame go wrong, the game still runs on with the next one and no picture stands frozen
  requestAnimationFrame(frame);
  if (title) return;
  progress.playtime += dt;
  sunTime = progress.playtime;
  if (Math.min(devicePixelRatio, 2) !== renderer.getPixelRatio()) resize();   // moved to a screen with another pixel density: no size changes, so nothing else tells us
  nightNow = reduceMotion ? nightAim : THREE.MathUtils.clamp(nightNow + Math.sign(nightAim - nightNow) * dt / DUSK, 0, 1);
  setNight(below ? 0 : smooth(nightNow));   // underneath it is neither day nor night: the day's picture, turned over
  if (inRock() || below || underTower) document.documentElement.dataset.theme = "dark";   // whatever the hour: the page's words stand on the dark
  if ((saveIn -= dt) <= 0) { saveIn = 2; store(); }
  steerFrame(now);
  const moving = crossing ? crossFrame(dt) : passing ? passFrame(dt) : riding ? rideFrame(dt) : buoying ? buoyFrame(dt) : soaring ? soarFrame(dt) : lifting ? liftFrame(dt) : gliding ? glideFrame(dt) : shafting ? shaftFrame(dt) : carried ? carryFrame(dt) : wheeling ? wheelFrame() : going ? goFrame(dt) : lighting ? lightFrame(dt) : resting(dt) ? false : step(dt);
  ruinsFrame(dt);   // up on the island: the floor under the flier, or the empty air ("the Wind Ruins")
  if (!crossing && !passing && !riding && !buoying && !soaring && !shafting && !going && !fainting && !paling && shade && shade.style.opacity !== "0") shade.style.opacity = "0";   // nobody is on the way through the door: the dark that covers the change is never left standing (the passage's own dark is laid anew below)
  if (inside === "tidestair" && !fainting) walker.position.y = tideStair.high(walker.position);   // and so on the stair down into the Tide Halls (world/tidestair.js)
  if (inside === "ascent" && !fainting) walker.position.y = longStair.high(walker.position);   // on the long stair the wanderer takes the steps, while the hall sinks under it (world/longstair.js)
  if (!moving) lastMove.moved = 0;
  // how much it flies, how near its max speed it is, and how far past that, on the way to the hard cap (each 0..1)
  // (on the bowl's warm air it spreads its cloak as a flier does)
  const flying = soaring ? soaring.fly : lifting ? lifting.fly : gliding ? gliding.fly : smooth(flightK), pace = dt > 0 ? lastMove.moved / dt : 0, swift = swiftness(pace), rush = rushOf(pace) * flying;
  wanderer.fly(flying, swift, rush, underSea() ? 1 : 0);   // (under the sea it is water it moves through: the word SAIL)
  climbFrame(dt, moving);
  wanderer.update(dt, t, moving, lastMove.dx, lastMove.dz, lastMove.moved, underSea() ? drift(t) : wind);
  moveBunny(dt, t, walker.position);
  followHold(now);
  fetchFrame(dt);
  setFrame(dt);
  hailFrame(dt, moving);
  meetFrame(dt);
  touchFrame(dt);
  cloakFrame(dt);
  roofFrame(dt);
  streetFrame(dt, t);
  courseFrame(dt, moving);
  duetFrame(dt);
  doorFrame();
  kindleFrame();
  warmFrame();
  darkFrame(dt);
  faintFrame(dt);
  studyFrame(dt, moving);
  hoursFrame(dt, moving);
  watchFrame(dt, moving, now);
  paneFrame();

  lensFrame();
  follow(dt, soaring ? soarEye : walker, moving && !soaring && !lifting && !gliding, lastMove, noticed, soaring || lifting || gliding ? 0 : flying, swift, rush);   // (on the bowl's warm air, and on the way down from the island, the lens neither draws back nor hurries)   // the lens goes with the walker, and tells of its speed when it flies fast (lens.js)
  if (crossing?.rising || crossing?.stair) camera.position.y += walker.position.y;   // rise with the swimmer, without tipping the view
  storyFrame();
  encounter.frame(dt);
  stride = wanderer.stride();   // the pace of the walker's own legs (characters.js)
  sounds.wind(underSea() ? 0 : wind.force, !outdoors());   // the wind is heard as hard as it blows; inside the rock only a rest of it
  sounds.rush(flying * pace / CAP_SPEED);   // and the air a flier cuts through, the louder the faster it flies
  if (footfalls(stride) !== fallen) { fallen = footfalls(stride); if (moving) sounds.step(inRock() || underTower || inside === "stone" || inside === "far" || inside === "ruins" ? "stone" : inside ? "wood" : "sand"); }   // sand out on the plain, the stone floor inside the rock and the passage, the cottage's planks
  walking += ((moving ? 1 : 0) - walking) * (1 - Math.exp(-dt * 8));
  sinkWorld();   // as high as the wanderer has risen, so far the plain lies under it ("the Wind Ruins")
  world(dt, t, now, !!tagStone, walking, stride, flying, swift, rush);   // while a note hangs in the sky, the clouds' pen lines step back
  lampFrame(dt);   // the lantern has taken its place for this step
  if (inside === "rock" || high > 0) for (const m of walkerLampShadow.userData.meshes) m.visible = false;

  markerAge += dt;
  marker.material.opacity = Math.max(0, 0.8 - markerAge * 0.9);
  marker.scale.setScalar(1 + markerAge * 0.4);
  marker.visible = markerAge < 0.9;

  // a stone lights up while the pointer is over it, and for a moment when you click it
  let over = null;
  if (hoverEv) {
    const hit = pick(hoverEv);
    renderer.domElement.style.cursor = dragging !== null ? "grabbing" : (studying && runes.over(pointerAt(hoverEv))) || (tuning && room.over(rayAt(hoverEv))) ? "grab" : hit && !(hit.planet && !planetReady()) ? "pointer" : "";
    if (hit && hit.stone) over = hit.stone;
  }
  if (tapped && now > tapped.until) tapped = null;
  if (!over && tapped) over = tapped.stone;
  if (leaving || studying) over = null;   // close to the rune stone the pointer is busy with the runestones: the stone does not flare up under it
  if (over !== litStone && litK < 0.03) litStone = over;   // one light at a time: the last one goes out first
  litK += ((over && over === litStone ? 1 : 0) - litK) * (1 - Math.exp(-dt * (over === litStone ? 9 : 16)));
  rows().light(litK > 0.004 ? litStone : null, litK);
  if (tagUntil && now > tagUntil) { tagUntil = 0; hideTag(); }
  if (tagStone) {
    wordAt(tagStone);
    const tw = tag.offsetWidth / 2, keepIn = (x) => THREE.MathUtils.clamp(x, Math.min(tw + 12, stage.clientWidth / 2), Math.max(stage.clientWidth - tw - 12, stage.clientWidth / 2));
    let tx = ((v3.x + 1) / 2) * stage.clientWidth;
    if (tagStone.above && Math.abs(keepIn(tx) - tx) > 6) tx = ((v3.copy(tagStone.above).project(camera).x + 1) / 2) * stage.clientWidth;   // no room beside it: the note goes above
    tx = keepIn(tx);
    const over = ((1 - v3.y) / 2) * stage.clientHeight, th = tag.offsetHeight;
    let top = offPlanet(tag, tx, Math.max(th + 70, over));   // a tall stone's top can be out of the picture: its name stays in
    if (tagStone.body && top - over > 8) {
      // close to a tall stone its name would be pushed down onto the stone itself: there it stands beside the stone, on the avenue's side
      const side = tagStone.top.x > 0 ? -1 : 1, b = tagStone.box;
      const px = (z) => ((v3.set(side < 0 ? b.minX : b.maxX, 0, z).project(camera).x + 1) / 2) * stage.clientWidth;
      const edge = side < 0 ? Math.min(px(b.minZ), px(b.maxZ)) : Math.max(px(b.minZ), px(b.maxZ));   // the stone's outline on that side: its front or its back corner
      tx = keepIn(edge + side * (tw + 16));
      top = offPlanet(tag, tx, Math.max(th + 70, over + th + 24));
    }
    tag.style.left = `${tx}px`;
    tag.style.top = `${top}px`;
  }

  renderer.render(scene, camera);
  encounter.place();
  actionFrame();
};
// The menu lives outside the canvas. No world time elapses and no save
// is written until the player accepts the invitation.
if (!editorStage.frame && document.getElementById("action-button")) {
  const START = "nirodha.start";   // a single return from the confirmed restart
  const begin = () => {
    title?.close();
    title = null;
    steer.release();
    if (fresh) {
      hint.classList.add("gone");
      encounter.shot("wake", walker.position, () => {
        nightNow = nightAim;
        whisper(touch ? "Hold and slide to walk. Tap Talk beside the fox." : "Walk with W A S D. Press E beside the fox.", 12);
      });
    }
  };
  let resume = false;
  try {
    resume = fresh && sessionStorage.getItem(START) === "yes";
    sessionStorage.removeItem(START);
  } catch { /* the title still works without storage */ }
  if (resume) begin();
  else title = makeTitle({ returning, begin, restart: () => {
    frozen = true;
    reset();
    try { sessionStorage.setItem(START, "yes"); } catch { /* begin from the title */ }
    location.reload();
  } });
}
requestAnimationFrame(frame);
document.body.classList.add("gl-ready");

/* ---------- for the local map editor (editor/). The site itself never uses this ----------
   The editor sets editorStage.frame and then drives the lens (camera, look, nearClip) itself; rebuild(name) builds a part again
   after layout.js changed in memory; night(k) shows the scene by day (0) or by night (1); show(id) shows one of the places
   in EDITOR_PLACES. A new time or a new place gets a line there, and the editor offers it by itself. */
const EDITOR_PLACES = [   // id, its name in the editor, the time it is, whether it is the plain underneath, whether it is the room behind the door in the rock
  { id: "now", name: "The plain, now", time: "now" },
  { id: "sanctum", name: "The overgrown Sanctum", time: "now", inside: "sanctum" },
  { id: "new", name: "The plain when the avenue was new", time: "new" },
  { id: "ajal", name: "The plain at Ajal's hour (the dry trees)", time: "ajal" },
  { id: "hours-then", name: "The plain, with the Ring of Hours long ago (the garden)", time: "now", hours: "then" },
  { id: "hours-ahead", name: "The plain, with the Ring of Hours far ahead (the grove)", time: "now", hours: "ahead" },
  { id: "sea", name: "The plain far ahead, under water (the fourth time; drawn dry here)", time: "sea" },
  { id: "below", name: "The plain underneath", time: "now", below: true },
  { id: "below-ajal", name: "Underneath, at Ajal's hour (his cloak is cloth)", time: "ajal", below: true },
  { id: "room", name: "The room behind the door in the rock", time: "now", inside: "rock" },
  { id: "house", name: "Inside the cottage", time: "now", inside: "house" },
  { id: "attic", name: "The cottage's attic, with the mirror", time: "now", inside: "attic" },
  { id: "stone", name: "The room behind the door in the third stone", time: "now", inside: "stone" },
  { id: "passage", name: "The dark passage behind the torch, and its hall", time: "now", inside: "passage" },
  { id: "far", name: "The far side of the mountain: the quarry", time: "now", inside: "far" },
  { id: "foot", name: "Lamp Well: the foot of the stair", time: "now", inside: "foot" },
  { id: "well", name: "Lamp Well: the shaft and its top gallery", time: "now", inside: "well" },
  { id: "gap", name: "Lamp Well, east wing: the first gap", time: "now", inside: "gap" },
  { id: "rings", name: "Lamp Well, east wing: the two rings", time: "now", inside: "rings" },
  { id: "slab", name: "Lamp Well, east wing: the turning slab", time: "now", inside: "slab" },
  { id: "mid", name: "Lamp Well: the lower gallery", time: "now", inside: "mid" },
  { id: "arch", name: "Lamp Well, west wing: the arch", time: "now", inside: "arch" },
  { id: "cell", name: "Lamp Well, west wing: the cell behind the arch's wall", time: "now", inside: "cell" },
  { id: "figure", name: "Lamp Well, west wing: the figure in the wall", time: "now", inside: "figure" },
  { id: "frames", name: "Lamp Well, west wing: the long wall", time: "now", inside: "frames" },
  { id: "low", name: "Lamp Well: the low gallery", time: "now", inside: "low" },
  { id: "beam", name: "Lamp Well, north wing: the turning beam", time: "now", inside: "beam" },
  { id: "hands", name: "Lamp Well, north wing: the two hands", time: "now", inside: "hands" },
  { id: "floor", name: "Lamp Well: the floor of the well", time: "now", inside: "floor" },
  { id: "hearth", name: "Lamp Well: the hearth under the floor", time: "now", inside: "hearth" },
  { id: "ascent", name: "Lamp Well: the long stair up to the slab", time: "now", inside: "ascent" },
  { id: "tidestair", name: "Tide Halls: the stair down from the sea's bed", time: "sea", inside: "tidestair" },
  { id: "sill", name: "Tide Halls: the Sill", time: "sea", inside: "sill" },
  { id: "cistern", name: "Tide Halls: the Cistern", time: "sea", inside: "cistern" },
  { id: "lock", name: "Tide Halls: the Lock", time: "sea", inside: "lock" },
  { id: "floats", name: "Tide Halls: the Float Stair", time: "sea", inside: "floats" },
  { id: "orrery", name: "The observatory of little worlds", time: "sea", inside: "orrery" },
  { id: "harbour", name: "The Silent Harbour", time: "sea", inside: "harbour" },
  { id: "surface", name: "Above the sea: the roof of the three bells", time: "sea", inside: "surface" },
  { id: "deep", name: "Tide Halls: the deep chamber", time: "sea", inside: "deep" },
];
Object.assign(editorStage, { THREE, scene, camera, renderer, pen, kit, parts, layout, walker, nearClip, look,
  places: EDITOR_PLACES.map(({ id, name }) => ({ id, name })),
  show: (id) => {
    const p = EDITOR_PLACES.find(e => e.id === id) || EDITOR_PLACES[0];
    time = p.time;
    hour = p.hours || "now";
    hourRing.show({ look: hour, grille: true, seed: true, bridge: true, bar: true });   // (with everything that can come to stand there)
    setInside(false);
    setBelow(!!p.below);   // this also lays out the time and draws only the parts that are there
    if (p.inside) setInside(p.inside);
    // where the lens should look in it: the rooms lie behind the mountain's face, everything else is out on the plain
    const b = p.inside ? ROOMS[p.inside].room.box : null;
    return b ? { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2, near: true } : null;
  },
  // what hangs over the plain underneath (its ceiling): hidden while the editor's lens is above it, or it would cover the map
  overhead: () => (below ? under.overhead : island.overhead),
  rebuild: (name) => {
    const p = parts[name];
    if (p.result.dispose) p.result.dispose();
    scene.remove(p.group);
    for (const e of p.tints) { const i = tinted.indexOf(e); if (i >= 0) tinted.splice(i, 1); }
    for (const e of p.sunk) { const i = sinking.indexOf(e); if (i >= 0) sinking.splice(i, 1); }
    for (const e of p.casts) { const i = casters.indexOf(e); if (i >= 0) casters.splice(i, 1); }
    for (const e of p.lit) { const i = lanternCasters.indexOf(e); if (i >= 0) lanternCasters.splice(i, 1); }
    build(name);
    settle({ walker: true, flower: true });
    showParts();   // a part built again is drawn only if it is there in the place shown
  },
  night: (k) => { daylight.shown = -1; setNight(k); } });
export { editorStage };
