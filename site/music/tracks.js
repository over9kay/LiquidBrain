/* The music the game plays, in this order, and then around again.
   Written by  npm run music  (tools/compress-music.mjs): don't edit it by hand.
   Each track has two files: Opus (.ogg) for current browsers, MP3 for those that cannot play Opus. */
export const TRACKS = [
  { ogg: new URL("./absolutesound-acoustic-guitar-chill-516783.ogg", import.meta.url).href, mp3: new URL("./absolutesound-acoustic-guitar-chill-516783.mp3", import.meta.url).href },
];
