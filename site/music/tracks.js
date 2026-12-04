/* The music the game plays, in this order, and then around again.
   Written by  npm run music  (tools/compress-music.mjs): don't edit it by hand.
   Each track has two files: Opus (.ogg) for current browsers, MP3 for those that cannot play Opus. */
export const TRACKS = [
  { ogg: new URL("./harumachimusic-relaxing-by-the-campfire-382937.ogg", import.meta.url).href, mp3: new URL("./harumachimusic-relaxing-by-the-campfire-382937.mp3", import.meta.url).href },
];
