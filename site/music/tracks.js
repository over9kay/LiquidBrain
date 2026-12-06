/* The music the game plays, in this order, and then around again (one track alone repeats).
   Written by  npm run music  (tools/compress-music.mjs): don't edit it by hand.
   Each track has two files: Opus (.ogg) for current browsers, MP3 for those that cannot play Opus. */
export const TRACKS = [
  { ogg: new URL("./sleepingdemon.ogg", import.meta.url).href, mp3: new URL("./sleepingdemon.mp3", import.meta.url).href },
];
/* Tracks that lie ready but are not played yet: nothing fetches them until the game gives them a use. */
export const KEPT = [
  { ogg: new URL("./moodon.ogg", import.meta.url).href, mp3: new URL("./moodon.mp3", import.meta.url).href },
  { ogg: new URL("./satanicus.ogg", import.meta.url).href, mp3: new URL("./satanicus.mp3", import.meta.url).href },
];
