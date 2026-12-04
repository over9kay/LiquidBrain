/* What the site is made of, for the tools in this folder: where the published files are,
   which of them are published at all (.assetsignore), and a small server that serves them. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// the folder Cloudflare publishes (assets.directory in wrangler.jsonc)
export const SITE = path.join(REPO, "site");
// the address the site is live at
export const LIVE = "https://liquidbrain.games";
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

/* serve the site on this computer only, the way the live site answers. beside: folders of the repository that are
   not published but are served next to the site here, under their own name ("editor" answers at /editor/) */
export const serve = ({ port = 0, beside = [] } = {}) => new Promise((resolve, reject) => {
  const skip = new Set(ignored());
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    let rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
    const parts = rel.split("/").filter(Boolean);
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
        res.writeHead(200, { "content-type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
        res.end(data);
      });
    });
  });
  server.on("error", reject);
  server.listen(port, "127.0.0.1", () => resolve({ server, url: `http://localhost:${server.address().port}`, close: () => new Promise(r => server.close(r)) }));
});
