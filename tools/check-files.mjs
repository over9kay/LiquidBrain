/* npm run check:files: what can be checked without opening a browser.

   1. every script is valid JavaScript
   2. every file a page, a stylesheet or a script refers to exists and is published
   3. nothing is loaded from outside the site (the Impressum promises that)
   4. every published file is used by something (or is on the short list below)
   5. tools and notes have not ended up inside site/, where they would be published */
import assert from "node:assert/strict";
import worker from "../worker/index.js";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { REPO, SITE, PUBLIC, GAME, published } from "./site.mjs";

// published on purpose although no page refers to them
const STANDALONE = [/^index\.html$/, /^fonts\/OFL-.*\.txt$/, /^vendor\/three\/LICENSE$/, /^(robots\.txt|404\.html|favicon\.ico|_headers|_redirects)$/];
// never for visitors: if one of these turns up inside site/, it was put in the wrong place
const PRIVATE = [/^tools\//, /^docs\//, /^editor\//, /^debug\//, /^worker\//, /^experiments\//, /^node_modules\//, /\.md$/, /^package(-lock)?\.json$/, /^eslint\.config\./, /^wrangler\./, /(^|\/)\.[^/]+$/];
const problems = [];
const bad = (file, what) => problems.push(`${file}: ${what}`);

const files = published();
const have = new Set(files);
const used = new Set();
const read = (rel) => fs.readFileSync(path.join(SITE, rel), "utf8");
const outside = (ref) => /^(https?:)?\/\//i.test(ref);
const skipRef = (ref) => !ref || /^(data:|blob:|mailto:|tel:|#|javascript:)/i.test(ref);

// a reference in `from`, resolved the way a browser would
const refer = (from, ref, { loads = true } = {}) => {
  if (skipRef(ref)) return;
  if (outside(ref)) { if (loads) bad(from, `loads from outside the site: ${ref}`); return; }
  let clean = ref.split(/[?#]/)[0];
  if (!clean) return;
  // the game answers under /nirodha/ on the live site: an address from the site's root that begins so is the game's own.
  // Any other address from the root, and any that climbs above the game's folder ("../"), is the start page's, which is
  // another project (over9kay/liquidbrain-start): a link there is fine, loading a file from there is not
  const own = `/${GAME}/`;
  if (clean.startsWith(own)) clean = clean.slice(own.length - 1);
  else if (clean.startsWith("/") || path.posix.normalize(path.posix.join(path.posix.dirname(from), clean)).startsWith("..")) {
    if (loads) bad(from, `loads ${ref}, which is not the game's own: on the live site the game's files lie under ${own}`);
    return;
  }
  let target = path.posix.normalize(clean.startsWith("/") ? clean.slice(1) : path.posix.join(path.posix.dirname(from), clean));
  if (target === "." || target.endsWith("/")) target = path.posix.join(target, "index.html");
  if (!have.has(target)) return bad(from, `refers to ${ref}, which is missing or not published`);
  used.add(target);
};

// 1. syntax (and collect what each file is)
const scripts = files.filter(f => f.endsWith(".js") && !f.startsWith("vendor/"));
for (const f of scripts) {
  try { execFileSync(process.execPath, ["--check", path.join(SITE, f)], { stdio: "pipe" }); }
  catch (e) { bad(f, `is not valid JavaScript:\n${String(e.stderr).trim().split("\n").slice(0, 6).join("\n")}`); }
}

// 2 and 3. references
const importMap = {};
for (const f of files.filter(f => f.endsWith(".html"))) {
  const html = read(f).replace(/<!--[\s\S]*?-->/g, "");
  for (const m of html.matchAll(/<script[^>]*type="importmap"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { for (const [name, to] of Object.entries(JSON.parse(m[1]).imports || {})) { importMap[name] = { from: f, to }; refer(f, to); } }
    catch { bad(f, "has an import map that is not valid JSON"); }
  }
  for (const m of html.matchAll(/<(script|img|iframe|source|video|audio|embed|track)\b[^>]*?\ssrc="([^"]*)"/g)) refer(f, m[2]);
  for (const m of html.matchAll(/<link\b[^>]*>/g)) {
    const href = /\shref="([^"]*)"/.exec(m[0])?.[1], rel = /\srel="([^"]*)"/.exec(m[0])?.[1] || "";
    refer(f, href, { loads: !/^(canonical|alternate|me|author|license)$/.test(rel) });
  }
  for (const m of html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) refer(f, m[1], { loads: false });
  // the picture for shared links must be a full address: it is this site's own file all the same
  for (const m of html.matchAll(/<meta\b[^>]*?\s(?:property|name)="(?:og:image|twitter:image)"[^>]*?\scontent="([^"]*)"/g)) {
    if (m[1].startsWith(`${PUBLIC}/`)) refer(f, m[1].slice(PUBLIC.length + 1)); else bad(f, `the share picture must be an address under ${PUBLIC}/: ${m[1]}`);
  }
  for (const m of html.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) refer(f, m[1]);
}
for (const f of files.filter(f => f.endsWith(".css"))) {
  const css = read(f).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) refer(f, m[1]);
  for (const m of css.matchAll(/@import\s+["']([^"']+)["']/g)) refer(f, m[1]);
}
for (const f of scripts) {
  const js = read(f);
  for (const m of js.matchAll(/(?:^|[\s;])(?:import|export)\s[^"'`;]*?from\s*["']([^"']+)["']|(?:^|[\s;])import\s*["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/gm)) {
    const spec = m[1] || m[2] || m[3];
    if (/^\.{0,2}\//.test(spec) || outside(spec)) refer(f, spec);
    else if (importMap[spec]) refer(importMap[spec].from, importMap[spec].to);
    else bad(f, `imports "${spec}", which no page's import map knows`);
  }
  // a file a script names beside itself (the music's tracks): new URL("./file", import.meta.url)
  for (const m of js.matchAll(/\bnew\s+URL\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url\s*\)/g)) refer(f, m[1]);
  for (const m of js.matchAll(/\b(?:fetch|importScripts|Worker|EventSource|WebSocket)\(\s*["'`]((?:https?:|wss?:)?\/\/[^"'`]+)/g)) bad(f, `loads from outside the site: ${m[1]}`);
}

// 4. published but unused
for (const f of files) if (!used.has(f) && !STANDALONE.some(r => r.test(f)) && !PRIVATE.some(r => r.test(f))) bad(f, "is published, but nothing on the site uses it (remove it, or move it out of site/)");

// 5. private things that would go online
for (const f of files) if (PRIVATE.some(r => r.test(f))) bad(f, "would be published, but it is not for visitors: move it out of site/");

// the Cloudflare setup the previews depend on
try {
  const w = fs.readFileSync(path.join(REPO, "wrangler.jsonc"), "utf8");
  const dir = /"directory"\s*:\s*"([^"]*)"/.exec(w)?.[1];
  if (!dir || path.resolve(REPO, dir) !== SITE) bad("wrangler.jsonc", `publishes "${dir}", but the site is the folder site/`);
  if (!w.includes('"base_path": "/' + GAME + '"') || !w.includes('"pattern": "liquidbrain.games/' + GAME + '*"')) bad("wrangler.jsonc", "the game path and route must match tools/site.mjs");
  if (!/"previews"\s*:/.test(w)) bad("wrangler.jsonc", 'has lost its "previews" block; branch previews fail without it');
} catch { bad("wrangler.jsonc", "is missing"); }

// Old bookmarks must keep the original save origin, file path and query.
for (const suffix of ["", "?reset", "game/scene.js?v=3"]) {
  const request = new Request("https://liquidbrain.games/liquidbrain/" + suffix);
  const response = await worker.fetch(request);
  assert.equal(response.headers.get("Location"), "https://liquidbrain.games/" + GAME + "/" + suffix);
}
for (const tag of ['rel="canonical" href="', 'property="og:url" content="']) {
  if (!read("index.html").includes(tag + PUBLIC + '/"')) bad("index.html", "incorrect game address for " + tag);
}

if (problems.length) {
  console.error(`File check: ${problems.length} problem${problems.length > 1 ? "s" : ""}\n\n- ${problems.join("\n- ")}\n`);
  process.exit(1);
}
console.log(`File check passed: ${files.length} published files, ${scripts.length} scripts, nothing loaded from outside.`);
