/* ------------------------------------------------------------------
   The map editor's local server. Start it with start-editor.cmd
   (Windows) or `node editor/server.mjs`, then the editor opens at
   http://localhost:4173/editor/ and the site itself at http://localhost:4173/

   It does two things, and only for this computer (it listens on
   127.0.0.1): it hands out the site (the folder site/) and, beside
   it, this folder as /editor/, and when the editor's Save button is
   pressed it writes site/game/layout.js and, beside the notes for
   Claude, docs/map-notes.json (the notes on things; never published:
   they are not in site/). The game's own page gets
   the debug window (the folder debug/, see debug/debug.js) added.
   No packages to install; plain Node.
------------------------------------------------------------------- */
import http from "node:http";
import { readFile, writeFile, stat, rename } from "node:fs/promises";
import { exec } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fileText, notesText } from "./layout-file.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
// the published site is the folder site/; this folder is served beside it as /editor/, so the editor page can load the real scene
const SITE = path.resolve(HERE, "..", "site");
const LAYOUT = path.join(SITE, "game", "layout.js");
// the notes on things (what a thing is, what should be done with it): read by the owner and by Claude, never by the game
const NOTES = path.resolve(HERE, "..", "docs", "map-notes.json");
// the debug window: its folder is served as /debug/, and this line is added to the game's page (as tools/site.mjs does for npm start)
const DEBUG = path.resolve(HERE, "..", "debug");
const DEBUG_TAG = '<script type="module" src="/debug/debug.js"></script>';
const PORT = +process.env.PORT || 4173;
const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff", ".txt": "text/plain; charset=utf-8", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wasm": "application/wasm" };

const send = (res, code, body, type = "text/plain; charset=utf-8") => { res.writeHead(code, { "content-type": type, "cache-control": "no-store" }); res.end(body); };

const save = async (req, res) => {
  // only the editor page served by this very server may save: a plain form on some other website can't send JSON, and its origin wouldn't match
  const origin = req.headers.origin;
  if ((origin && !HOSTS.has(origin.replace(/^http:\/\//, ""))) || !/^application\/json\b/.test(req.headers["content-type"] || "")) return send(res, 403, "not allowed");
  let body = "";
  for await (const chunk of req) { body += chunk; if (body.length > 1e6) return send(res, 413, "too large"); }
  let layout, notes;
  try {
    const got = JSON.parse(body);
    layout = fileText(got.layout);
    notes = notesText(got.notes || {});
  } catch (e) { return send(res, 400, `That can't be saved: ${e.message}`); }
  // all or nothing: never half a file
  for (const [file, text] of [[LAYOUT, layout], [NOTES, notes]]) { await writeFile(file + ".tmp", text); await rename(file + ".tmp", file); }
  console.log(`${new Date().toLocaleTimeString()}  saved site/game/layout.js and docs/map-notes.json`);
  send(res, 200, JSON.stringify({ ok: true }), "application/json");
};
// the notes as they are on disk (none yet: an empty list)
const notes = async (res) => send(res, 200, await readFile(NOTES, "utf8").catch(() => "{}"), "application/json");

const server = http.createServer(async (req, res) => {
  try {
    if (!HOSTS.has(req.headers.host)) return send(res, 403, "This server only answers on localhost.");
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (req.method === "POST" && url.pathname === "/editor/save") return await save(req, res);
    if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "not allowed");
    if (url.pathname === "/editor/notes") return await notes(res);
    let rel = decodeURIComponent(url.pathname);
    if (rel.split("/").some(part => part.startsWith("."))) return send(res, 404, "not found");   // .git and friends stay private
    const inEditor = rel === "/editor" || rel.startsWith("/editor/");
    const inDebug = rel.startsWith("/debug/");
    const root = inEditor ? HERE : inDebug ? DEBUG : SITE;
    let file = path.join(root, inEditor ? rel.slice("/editor".length) : inDebug ? rel.slice("/debug".length) : rel);
    if (file !== root && !file.startsWith(root + path.sep)) return send(res, 404, "not found");
    let info = await stat(file).catch(() => null);
    if (info && info.isDirectory()) {
      if (!rel.endsWith("/")) { res.writeHead(302, { location: rel + "/" + url.search }); return res.end(); }
      file = path.join(file, "index.html");
      info = await stat(file).catch(() => null);
    }
    if (!info || !info.isFile()) return send(res, 404, "not found");
    let data = await readFile(file);
    if (file === path.join(SITE, "liquidbrain", "index.html")) data = String(data).replace("</body>", `${DEBUG_TAG}\n</body>`);
    res.writeHead(200, { "content-type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, "Something went wrong: " + e.message); else res.end();
  }
});

server.on("error", (e) => {
  if (e.code === "EADDRINUSE") console.error(`\nPort ${PORT} is already in use. The editor is probably running already: open http://localhost:${PORT}/editor/\n(or close the other window and start again).`);
  else console.error(e);
  process.exit(1);
});
server.listen(PORT, "127.0.0.1", () => {
  const url = `http://localhost:${PORT}/editor/`;
  console.log(`\nMap editor:  ${url}\nThe game:    http://localhost:${PORT}/liquidbrain/\n\nLeave this window open while you work. Close it (or press Ctrl+C) to stop.\n`);
  if (process.argv.includes("--no-open")) return;
  const cmd = process.platform === "win32" ? `start "" "${url}"` : process.platform === "darwin" ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
});
