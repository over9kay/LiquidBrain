/* npm run music: make the small web versions of the music.

   Put the original track (mp3, wav, flac, m4a, ogg, ...) into the folder Music/ beside site/ and run
   npm run music. Every track there gets two small files in site/music/:

     name.ogg   Opus, the small one that current browsers play
     name.mp3   for older iPhones and Macs, which cannot play Opus

   Each small file is labelled as coming from the site (FROM below; a music player shows it as the artist),
   with the original's file name as its title, set apart into words (SleepingDemon.mp3 becomes "Sleeping Demon"). If the same track lies in Music/ in two formats
   (Moodon.wav and Moodon.mp3), the uncompressed one is used and the other left alone.

   A track named in FADES below also comes in softly and goes out softly.

   Tracks that are already done are skipped, so the command can be run again and again. At the end it
   writes site/music/tracks.js, the list the game plays from, out of what lies in site/music/. The tracks
   play in the order of their names; a number in front of the name ("02-evening.mp3") sets the order.
   PLAYS below can name the tracks the game plays, in their order; the others are then kept ready in
   site/music/ (and listed under KEPT in tracks.js) but not played, until they are given a use.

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
// what the small files say about themselves when opened in a music player: where the song is from
const FROM = "liquidbrain.games";
// the tracks the game plays, in this order, by the names of their small files (without .ogg or .mp3); one alone repeats.
// The other tracks in site/music/ are kept but not played. An empty list ([]) plays every track, in the order of the names
const PLAYS = ["sleepingdemon"];
// tracks that come in softly and go out softly, by the names of their small files: seconds of fading at the beginning
// and at the end. A track that repeats alone then sinks away and rises again at every turn, and does not jump.
// After a change here, delete that track's two files in site/music/ and run the command again
const FADES = { sleepingdemon: { in: 1.5, out: 2.5 } };
// formats that have lost nothing, best first: if a track lies in Music/ twice, the copy in one of these is the one used
const LOSSLESS = ["wav", "flac", "aiff", "aif"];

const ffmpeg = (args) => spawnSync("ffmpeg", ["-hide_banner", "-nostdin", ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const mb = (file) => `${(fs.statSync(file).size / 1048576).toFixed(2)} MB`;
// a name that is safe in a web address: small letters, digits and hyphens
// the name a music player shows: the file's name without a number in front, its joined words set apart
const titleOf = (name) => name.replace(/^\d+[-_ ]*/, "").replace(/[-_]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim() || name;
const slug = (name) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

if (ffmpeg(["-version"]).error) {
  console.error("\nffmpeg was not found. Install it once (on Windows:  winget install Gyan.FFmpeg), open a new window and run this again.\n");
  process.exit(2);
}

// how much louder or quieter the track must be turned to reach LOUDNESS (in decibels)
// ... and how long the track is, in seconds (0 if it cannot be told): a fade at the end needs to know where the end is
const measure = (file) => {
  const out = ffmpeg(["-i", file, "-map", "0:a:0", "-af", "loudnorm=print_format=json", "-f", "null", "-"]).stderr || "";
  const loud = +/"input_i"\s*:\s*"([-\d.]+)"/.exec(out)?.[1], peak = +/"input_tp"\s*:\s*"([-\d.]+)"/.exec(out)?.[1];
  const length = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(out);
  return {
    gain: Number.isFinite(loud) && Number.isFinite(peak) ? Math.min(LOUDNESS - loud, HEADROOM - peak) : 0,
    seconds: length ? length[1] * 3600 + length[2] * 60 + +length[3] : 0,
  };
};

fs.mkdirSync(OUT, { recursive: true });
const found = fs.existsSync(ORIGINALS) ? fs.readdirSync(ORIGINALS).filter(f => SOURCES.test(f)).sort() : [];
// the same track in two formats would make the same two small files twice: keep the copy that has lost nothing
const rank = (name) => { const at = LOSSLESS.indexOf(path.extname(name).slice(1).toLowerCase()); return at < 0 ? LOSSLESS.length : at; };
const best = new Map();
for (const name of found) {
  const base = slug(path.parse(name).name), other = best.get(base);
  if (other === undefined || rank(name) < rank(other)) best.set(base, name);
}
const originals = found.filter(name => best.get(slug(path.parse(name).name)) === name);
for (const name of found) if (!originals.includes(name)) console.log(`left alone  ${name} (using ${best.get(slug(path.parse(name).name))} instead)`);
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
  const { gain, seconds } = measure(from);
  // the loudness first, then the fades (only for a track named in FADES, and only if it is long enough to hold both)
  const fade = FADES[base];
  const sound = [`volume=${gain.toFixed(2)}dB`];
  if (fade && seconds > fade.in + fade.out) sound.push(`afade=t=in:d=${fade.in}`, `afade=t=out:st=${(seconds - fade.out).toFixed(2)}:d=${fade.out}`);
  else if (fade) { failed = true; console.error(`FAILED  ${name}: its length could not be told, so it cannot be faded`); continue; }
  for (const t of todo) {
    // only the sound: no cover picture and none of the original's tags, just its name and where it is from
    const tags = ["-metadata", `title=${titleOf(path.parse(name).name)}`, "-metadata", `artist=${FROM}`, "-metadata", `comment=From ${FROM}`];
    const run = ffmpeg(["-y", "-i", from, "-map", "0:a:0", "-map_metadata", "-1", ...tags, "-af", sound.join(","), "-ac", "2", ...t.codec, t.file]);
    if (run.status !== 0) { failed = true; console.error(`FAILED  ${name} -> ${path.basename(t.file)}\n${(run.stderr || "").trim().split("\n").slice(-4).join("\n")}`); fs.rmSync(t.file, { force: true }); continue; }
    console.log(`compressed  ${name} (${mb(from)}) -> ${path.basename(t.file)} (${mb(t.file)})`);
  }
}

// the list the game plays from: every track that has both of its files
const have = fs.readdirSync(OUT);
const tracks = have.filter(f => f.endsWith(".ogg")).map(f => f.slice(0, -4)).filter(b => have.includes(`${b}.mp3`)).sort();
// what plays, and what is only kept
const plays = PLAYS.length ? PLAYS.filter(b => tracks.includes(b)) : tracks;
const kept = tracks.filter(b => !plays.includes(b));
for (const b of PLAYS) if (!tracks.includes(b)) { failed = true; console.error(`PLAYS names "${b}", but site/music/ has no such track`); }
const entry = (b) => `  { ogg: new URL("./${b}.ogg", import.meta.url).href, mp3: new URL("./${b}.mp3", import.meta.url).href },`;
const list = `/* The music the game plays, in this order, and then around again (one track alone repeats).
   Written by  npm run music  (tools/compress-music.mjs): don't edit it by hand.
   Each track has two files: Opus (.ogg) for current browsers, MP3 for those that cannot play Opus. */
export const TRACKS = [
${plays.map(entry).join("\n")}
];
/* Tracks that lie ready but are not played yet: nothing fetches them until the game gives them a use. */
export const KEPT = [
${kept.map(entry).join("\n")}
];
`;
fs.writeFileSync(path.join(OUT, "tracks.js"), list);
console.log(`\nsite/music/tracks.js: plays ${plays.join(", ") || "nothing"}; kept but not played: ${kept.join(", ") || "none"}`);
if (failed) process.exit(1);
