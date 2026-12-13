/* The Worker: the few lines that run at Cloudflare beside the game's files (wrangler.jsonc, "main").

   The game is published under a path, liquidbrain.games/nirodha/ (assets.base_path), and Cloudflare serves its files
   from site/ without asking this script. Only an address outside that path comes here (and one under it that names
   a file the game does not have, which gets a plain "not found"). On the live site that is nearly
   never the case, because everything else on liquidbrain.games belongs to the start page (another project,
   over9kay/liquidbrain-start). But the Worker's own address and every pull request's preview have no start page:
   there the bare address would show an error, so it is sent on to the game. A hidden word behind the address
   (?reset) goes along. */

// the path the game answers at; the same as assets.base_path in wrangler.jsonc and GAME in tools/site.mjs
const HOME = "/nirodha/";
// the live site's name: its start page holds the Impressum for every game
const SITE = "liquidbrain.games";

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    // Keep the same origin for existing saves. During the gallery rollout its binding
    // may still send the old prefix, so serve those requests in place.
    if (url.pathname === "/liquidbrain" || url.pathname.startsWith("/liquidbrain/")) {
      url.pathname = HOME + url.pathname.slice("/liquidbrain/".length);
      if (url.hostname === "liquidbrain." + SITE) return env.ASSETS.fetch(new Request(url, request));
      return Response.redirect(url, 302);
    }
    // a file of the game that does not exist (a page that does not exist gets site/404.html from Cloudflare itself)
    if (url.pathname.startsWith(HOME)) return new Response("Not found", { status: 404 });
    // the Impressum is the start page's; where there is no start page, the game's link to it leads to the live one
    if (url.pathname === "/impressum.html" && url.hostname !== SITE) return Response.redirect(`https://${SITE}/impressum.html`, 302);
    return Response.redirect(`${url.origin}${HOME}${url.search}`, 302);
  },
};
