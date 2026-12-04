/* npm run music: make the small web versions of the music.

   Put the original track (mp3, wav, flac, m4a, ogg, ...) into the folder Music/ beside site/ and run
   npm run music. Every track there gets two small files in site/music/:

     name.ogg   Opus, the small one that current browsers play
     name.mp3   for older iPhones and Macs, which cannot play Opus

   Tracks that are already done are skipped, so the command can be run again and again. At the end it
   writes site/music/tracks.js, the list the game plays from, out of what lies in site/music/. The tracks
   play in the order of their names; a number in front of the name ("02-evening.mp3") sets the order.

   To take a track out of the game, delete its two files in site/music/ and run the command again.
   The originals in Music/ are big and stay on this computer (the folder is not put into git).

   It needs ffmpeg (https://ffmpeg.org/; on Windows:  winget install Gyan.FFmpeg). */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { REPO, SITE } from "./site.mjs";

// where the originals lie, and where the small versions go
const ORIGINALS = path.join(REPO, "Music");
const OUT = path.join(SITE, "music");
// what counts as an original
const SOURCES = /\.(mp3|wav|flac|m4a|aac|ogg|opus|aiff?|wma)$/i;
// Opus: kilobits per second. 64 is hard to tell from the original for calm music; lower is smaller and duller
const OPUS_KBPS = 64;
// MP3: LAME's quality step, 0 (best, biggest) to 9. 6 is about 115 kilobits per second
const MP3_QUALITY = 6;
// every track is brought to this loudness (LUFS), so one is not louder than the next. Background music sits low
const LOUDNESS = -20;
// ... but never so far that its loudest moment would come closer to the limit than this (decibels), or it would crackle
const HEADROOM = -1.5;

const ffmpeg = (args) => spawnSync("ffmpeg", ["-hide_banner", "-nostdin", ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const mb = (file) => `${(fs.statSync(file).size / 1048576).toFixed(2)} MB`;
// a name that is safe in a web address: small letters, digits and hyphens
const slug = (name) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

if (ffmpeg(["-version"]).error) {
  console.error("\nffmpeg was not found. Install it once (on Windows:  winget install Gyan.FFmpeg), open a new window and run this again.\n");
  process.exit(2);
}

// how much louder or quieter the track must be turned to reach LOUDNESS (in decibels)
const gainFor = (file) => {
  const out = ffmpeg(["-i", file, "-map", "0:a:0", "-af", "loudnorm=print_format=json", "-f", "null", "-"]).stderr || "";
  const loud = +/"input_i"\s*:\s*"([-\d.]+)"/.exec(out)?.[1], peak = +/"input_tp"\s*:\s*"([-\d.]+)"/.exec(out)?.[1];
  if (!Number.isFinite(loud) || !Number.isFinite(peak)) return 0;
  return Math.min(LOUDNESS - loud, HEADROOM - peak);
};

fs.mkdirSync(OUT, { recursive: true });
const originals = fs.existsSync(ORIGINALS) ? fs.readdirSync(ORIGINALS).filter(f => SOURCES.test(f)).sort() : [];
if (!originals.length) console.log("No originals in Music/. The list is written from what is in site/music/.");

let failed = false;
for (const name of originals) {
  const from = path.join(ORIGINALS, name), base = slug(path.parse(name).name);
  const targets = [
    { file: path.join(OUT, `${base}.ogg`), codec: ["-c:a", "libopus", "-b:a", `${OPUS_KBPS}k`, "-vbr", "on"] },
    { file: path.join(OUT, `${base}.mp3`), codec: ["-c:a", "libmp3lame", "-q:a", `${MP3_QUALITY}`, "-ar", "44100"] },
  ];
  const todo = targets.filter(t => !fs.existsSync(t.file) || fs.statSync(t.file).mtimeMs < fs.statSync(from).mtimeMs);
  if (!todo.length) { console.log(`done already  ${name}`); continue; }
  const gain = gainFor(from);
  for (const t of todo) {
    // only the sound: no cover picture, no tags
    const run = ffmpeg(["-y", "-i", from, "-map", "0:a:0", "-map_metadata", "-1", "-af", `volume=${gain.toFixed(2)}dB`, "-ac", "2", ...t.codec, t.file]);
    if (run.status !== 0) { failed = true; console.error(`FAILED  ${name} -> ${path.basename(t.file)}\n${(run.stderr || "").trim().split("\n").slice(-4).join("\n")}`); fs.rmSync(t.file, { force: true }); continue; }
    console.log(`compressed  ${name} (${mb(from)}) -> ${path.basename(t.file)} (${mb(t.file)})`);
  }
}

// the list the game plays from: every track that has both of its files
const have = fs.readdirSync(OUT);
const tracks = have.filter(f => f.endsWith(".ogg")).map(f => f.slice(0, -4)).filter(b => have.includes(`${b}.mp3`)).sort();
const list = `/* The music the game plays, in this order, and then around again.
   Written by  npm run music  (tools/compress-music.mjs): don't edit it by hand.
   Each track has two files: Opus (.ogg) for current browsers, MP3 for those that cannot play Opus. */
export const TRACKS = [
${tracks.map(b => `  { ogg: new URL("./${b}.ogg", import.meta.url).href, mp3: new URL("./${b}.mp3", import.meta.url).href },`).join("\n")}
];
`;
fs.writeFileSync(path.join(OUT, "tracks.js"), list);
console.log(`\nsite/music/tracks.js lists ${tracks.length} track${tracks.length === 1 ? "" : "s"}: ${tracks.join(", ") || "none"}`);
if (failed) process.exit(1);
