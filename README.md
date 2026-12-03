# Your portfolio site

Plain HTML, CSS and JavaScript. No build step, no dependencies.

## What's where
- `index.html` + `scene.js` — the homepage: a walkable 3D version of the dusk plain (three.js, bundled in `vendor/three/`, no CDN). Each part of the world has a file of its own: `sky.js`, `stones.js`, `ground.js`, `mountain.js`, `cottage.js`, `stranger.js`, `rabbit.js`.
- `work.html`, `play.html` — project lists with thumbnails, built by `lists.js`.
- `about.html`, `impressum.html` — plain pages.
- `projects.js` — **the one list of projects**. Everything above is built from it.

## Add or change a project
Open `projects.js` and add an entry to the list:
{ title: "My game", section: "play", text: "One sentence about it.", meta: "In development", url: "games/my-game/", art: "plain" }
- `section` "play" puts it on the Play page, "work" on the Work page.
- With a `url`, its monolith on the homepage glows gold and clicking it opens that page. Without one, the monolith just shows the name.
- `thumb: "thumbs/my-game.png"` uses your own thumbnail image instead of the little drawing.
- Projects fill the monoliths in list order (1 = front right, 2 = front left, …). Use `stone: 5` to pick a specific one. The old, empty stones stand behind the projects' rows and move back by themselves as you add projects.

## Add a web game
1. Make a folder: games/my-game/ with an index.html inside (Unity WebGL builds work too: copy the whole build folder there).
2. Add an entry to `projects.js` with section: "play" and url: "games/my-game/".

## The homepage sky
The planet turns, its ring spins and long flat clouds drift slowly (see `sky.js`). At night the stars come out, the gold stones and the cottage's windows are lit, and the torch at the mountain shows from far away. Visitors who switched off animations in their system settings (on Windows: Accessibility → Visual effects → Animation effects) see a still sky on purpose.

## Try it locally
The pages use JavaScript modules, which browsers don't load from a double-clicked file. Run a tiny server in this folder, e.g. `python3 -m http.server`, and open http://localhost:8000.

## Put it online (Cloudflare Pages, free)
1. Create a free account at dash.cloudflare.com.
2. Workers & Pages → Create → Pages → "Upload assets" (direct upload).
3. Drag this whole folder in. You get a free address like your-name.pages.dev.
4. Optional: connect your own domain under "Custom domains".
To update the site later, upload the folder again as a new deployment.

## No Google Fonts (optional, privacy)
Download Cormorant Garamond and Work Sans from fonts.google.com, put them in a fonts/ folder, and replace the <link> font tags with @font-face rules in styles.css.
