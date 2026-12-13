/* npm run check:live: is the live game (liquidbrain.games/liquidbrain/) the same as this folder?

   Cloudflare publishes main by itself, and a few times it has missed a merge without saying so.
   This fetches every published file from the live site and compares it with the file here.
   Right after a merge the new version needs a few minutes, so it keeps trying for a while. */
import fs from "node:fs";
import path from "node:path";
import { SITE, LIVE, RULES, published } from "./site.mjs";

const TRIES = +process.env.LIVE_TRIES || 12;        // how often to look
const PAUSE = +process.env.LIVE_PAUSE || 60;        // seconds between two looks
const base = (process.env.LIVE_URL || LIVE).replace(/\/+$/, "");
const TEXT = /\.(html|js|mjs|css|txt|json|svg)$/;
// line endings may differ between a Windows clone and the server; that is not a difference
const same = (file, a, b) => TEXT.test(file) ? a.toString("utf8").replace(/\r\n/g, "\n") === b.toString("utf8").replace(/\r\n/g, "\n") : a.equals(b);

const look = async () => {
  const differs = [];
  for (const file of published().filter(f => !RULES.includes(f))) {
    try {
      const res = await fetch(`${base}/${file}`, { cache: "no-store", redirect: "follow", headers: { "user-agent": "liquidbrain-live-check" } });
      if (!res.ok) { differs.push(`${file}: the live site answers ${res.status}`); continue; }
      if (!same(file, Buffer.from(await res.arrayBuffer()), fs.readFileSync(path.join(SITE, file)))) differs.push(`${file}: differs`);
    } catch (e) { differs.push(`${file}: ${e.cause?.code || e.message}`); }
  }
  return differs;
};

let differs = [];
for (let i = 1; i <= TRIES; i++) {
  differs = await look();
  if (!differs.length) { console.log(`The live site at ${base} matches this folder.`); process.exit(0); }
  console.log(`Look ${i} of ${TRIES}: ${differs.length} file${differs.length > 1 ? "s" : ""} not the same yet.`);
  if (i < TRIES) await new Promise(r => setTimeout(r, PAUSE * 1000));
}
console.error(`\nThe live site at ${base} is not what is on main:\n\n- ${differs.join("\n- ")}\n
If every changed file is listed, Cloudflare probably missed the merge: retry the latest build under the Worker's Deployments
in the Cloudflare dashboard, or merge any small commit to main (docs/how-it-works.md, "Publishing").\n`);
process.exit(1);
