/* ------------------------------------------------------------------
   PROGRESS — what the game remembers between visits.

   Saved in the browser (localStorage), so it survives reloads and
   closing the browser, on this device only.

   walker    { x, z }  where the figure stands
   bunny     { x, z, state }  "sit" or "gone" (it went into the trunk)
   night     true while it is night (the planet in the sky switches it)
   flower    { x, z, bloomed }  the flower near the start, and whether it blooms again
   lantern   { held }  true once the lantern on its staff has been picked up
   key       true once the key by the cottage has been found
   door      true once the cottage's door has been unlocked
   elder     { d, done }  the old wanderer: how far along his way he is, and whether he has gone into the mountain
   gate      true once the door in the mountain stands open
   distance  units walked in total (WALK_SPEED is 5.5 units per second)
   playtime  seconds of in-game time (only counts while the page is open)

   distance and playtime are never shown. They are here for later
   mechanics: import { progress } from "./progress.js" and read them.
------------------------------------------------------------------- */
const KEY = "liquidbrain.progress.v1";

const fresh = () => ({ walker: null, bunny: null, night: false, flower: null, lantern: null, key: false, door: false, elder: null, gate: false, distance: 0, playtime: 0 });

const load = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const p = { ...fresh(), ...JSON.parse(raw) };
    if (!Number.isFinite(p.distance) || p.distance < 0) p.distance = 0;
    if (!Number.isFinite(p.playtime) || p.playtime < 0) p.playtime = 0;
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

/* start over (handy while testing): reset() in the console via import, or clear site data */
export const reset = () => {
  try { localStorage.removeItem(KEY); } catch { /* nothing to remove */ }
};
