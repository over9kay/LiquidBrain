# Liquid Brain

The start-screen game: a small inked world you walk through. Plain HTML, CSS and JavaScript. No build step, no dependencies.

## What's where
- `index.html` + `scene.js`: the homepage, a walkable 3D plain (three.js, bundled in `vendor/three/`, no CDN). Each part of the world has a file of its own: `sky.js`, `stones.js`, `ground.js`, `mountain.js`, `cottage.js`, `stranger.js`, `rabbit.js`, `flower.js`.
- `impressum.html`: Impressum & Datenschutz, linked from the corner of the homepage.
- `layout.js` and `editor/`: where things stand, and the local map editor that moves them (see `editor/README.md`).
- `HANDOFF.md`: how everything works and the design rules.

## What you can do in the game
- Click the ground to walk; hold the button down to keep walking.
- Stones light up under the pointer (old, worn ones only faintly).
- Click the planet to switch between day and night.
- Click the wilted flower near the start: the walker goes to it and it blooms again.

## The homepage sky
The planet turns, its ring spins and long flat clouds drift slowly (see `sky.js`). At night (click the planet) the stars come out, the cottage's windows are lit, and the torch at the mountain shows from far away. Visitors who switched off animations in their system settings (on Windows: Accessibility → Visual effects → Animation effects) see a still sky on purpose.

## Try it locally
The pages use JavaScript modules, which browsers don't load from a double-clicked file. Run a tiny server in this folder, e.g. `python3 -m http.server`, and open http://localhost:8000.

## Put it online (Cloudflare Pages, free)
1. Create a free account at dash.cloudflare.com.
2. Workers & Pages → Create → Pages → "Upload assets" (direct upload).
3. Drag this whole folder in. You get a free address like your-name.pages.dev.
4. Optional: connect your own domain under "Custom domains".
To update the site later, upload the folder again as a new deployment.

## Fonts
Cormorant Garamond and Work Sans are served from the `fonts/` folder (`@font-face` rules at the top of `styles.css`). Nothing is loaded from Google or any other outside service; keep it that way, the Impressum says so.
