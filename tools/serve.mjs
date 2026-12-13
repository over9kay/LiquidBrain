/* npm start: serve the game on this computer, the way the live site serves it
   (plus the experiments/ folder, which is not published, at /experiments/,
   and the debug window from debug/, which opens with the key left of the 1).
   Leave the window open while you look at it; Ctrl+C stops it.
   With --open (start-game.cmd passes it) the game is opened in the browser too. */
import { exec } from "node:child_process";
import { GAME, serve } from "./site.mjs";

const PORT = +process.env.PORT || 8080;
const OPEN = process.argv.includes("--open");
const show = (url) => { if (OPEN) exec(process.platform === "win32" ? `start "" "${url}"` : process.platform === "darwin" ? `open "${url}"` : `xdg-open "${url}"`, () => {}); };
try {
  const { url } = await serve({ port: PORT, beside: ["experiments"], debug: true });
  console.log(`\nThe start page:  ${url}/\nThe game:        ${url}/${GAME}/\n\nLeave this window open while you look at it. Press Ctrl+C to stop.\n`);
  show(`${url}/${GAME}/`);
} catch (e) {
  console.error(e.code === "EADDRINUSE" ? `\nPort ${PORT} is already in use. It is probably running already: open http://localhost:${PORT}/\n` : e);
  if (e.code === "EADDRINUSE") show(`http://localhost:${PORT}/`);   // started twice: the first one still serves it
  process.exit(1);
}
