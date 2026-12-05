/* npm start: serve the game on this computer, the way the live site serves it
   (plus the experiments/ folder, which is not published, at /experiments/,
   and the debug window from debug/, which opens with the key left of the 1).
   Leave the window open while you look at it; Ctrl+C stops it. */
import { serve } from "./site.mjs";

const PORT = +process.env.PORT || 8080;
try {
  const { url } = await serve({ port: PORT, beside: ["experiments"], debug: true });
  console.log(`\nThe game:  ${url}/\n\nLeave this window open while you look at it. Press Ctrl+C to stop.\n`);
} catch (e) {
  console.error(e.code === "EADDRINUSE" ? `\nPort ${PORT} is already in use. It is probably running already: open http://localhost:${PORT}/\n` : e);
  process.exit(1);
}
