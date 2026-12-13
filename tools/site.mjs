/* What the site is made of, for the tools in this folder: where the published files are,
   which of them are published at all (.assetsignore), and a small server that serves them. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// the folder Cloudflare publishes (assets.directory in wrangler.jsonc)
export const SITE = path.join(REPO, "site");
// the path the game answers at on the live site: liquidbrain.games/nirodha/ (assets.base_path and the route in
// wrangler.jsonc). The files stay at the root of site/; the site's start page is another project (over9kay/liquidbrain-start)
export const GAME = "nirodha";
// The gallery rewrites links on the game host. Compare unchanged files on the path instead.
export const PUBLIC = `https://${GAME}.liquidbrain.games`;
export const LIVE = `https://liquidbrain.games/${GAME}`;
// files in the site's folder that are rules for Cloudflare: it reads them and never serves them
export const RULES = ["_headers", "_redirects"];

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8",
  ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };

// the names .assetsignore keeps off the site (it is read like a .gitignore; this project only uses plain names)
export const ignored = () => {
  let text = "";
  try { text = fs.readFileSync(path.join(SITE, ".assetsignore"), "utf8"); } catch { /* no list: everything in the folder is published */ }
  return text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith("#"));
};

// every file Cloudflare would publish, as paths from the site's root ("fonts/x.woff2")
export const published = () => {
  const skip = new Set(ignored()), out = [];
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(e.name)) continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), r); else out.push(r);
    }
  };
  walk(SITE, "");
  return out.sort();
};

// the debug window (debug/, see the top of debug/debug.js): one line a local server adds to the game's page. The live site never gets it
export const DEBUG_TAG = '<script type="module" src="/debug/debug.js"></script>';
export const withDebug = (html) => String(html).replace("</body>", `${DEBUG_TAG}\n</body>`);

/* serve the site on this computer only, the way the live site answers. beside: folders of the repository that are
   not published but are served next to the site here, under their own name ("editor" answers at /editor/).
   debug: add the debug window to the game's page (the folder debug/ is then served too) */
export const serve = ({ port = 0, beside = [], debug = false } = {}) => new Promise((resolve, reject) => {
  if (debug) beside = [...beside, "debug"];
  const skip = new Set(ignored());
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
    const parts = rel.split("/").filter(Boolean);
    // the game answers at the root here, and under its live path too (/nirodha/), as Cloudflare serves it
    if (parts[0] === GAME) parts.shift();
    const send = (code, text) => { res.writeHead(code, { "content-type": "text/plain; charset=utf-8" }); res.end(text); };
    const extra = beside.includes(parts[0]);
    if (parts.some(p => p === ".." || p.startsWith(".") || (!extra && skip.has(p))) || (parts.length === 1 && RULES.includes(parts[0]))) return send(404, "not found");
    let file = path.join(extra ? REPO : SITE, ...parts);
    fs.stat(file, (err, st) => {
      if (!err && st.isDirectory()) {
        if (rel && !rel.endsWith("/")) { res.writeHead(302, { location: `/${rel}/${url.search}` }); return res.end(); }
        file = path.join(file, "index.html");
      }
      fs.readFile(file, (e, data) => {
        if (e) return send(404, "not found");
        if (debug && file === path.join(SITE, "index.html")) data = withDebug(data);
        res.writeHead(200, { "content-type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
        res.end(data);
      });
    });
  });
  server.on("error", reject);
  server.listen(port, "127.0.0.1", () => resolve({ server, url: `http://localhost:${server.address().port}`, close: () => new Promise(r => server.close(r)) }));
});
