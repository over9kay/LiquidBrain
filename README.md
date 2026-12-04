# Liquid Brain

The start-screen game at https://liquidbrain.games/: a small inked world you walk through. Plain HTML, CSS and JavaScript. No build step, and the game uses no packages.

## What you can do in the game

- Click the ground to walk; hold the button down to keep walking.
- Stones light up under the pointer (old, worn ones only faintly).
- Click the planet to switch between day and night.
- Click the wilted flower near the start: the walker goes to it and it blooms again.
- Out on the plain: a white rabbit, a cottage, a dry tree with a stranger, and a mountain with a torch at the end of the avenue.

## Start it on your own computer

Browsers don't load the game from a double-clicked file; it needs a small local server. With Node.js installed, either:

- double-click `editor/start-editor.cmd` (Windows). It opens the map editor, and the game itself is at http://localhost:4173/ while the black window stays open; or
- run `node editor/server.mjs` in this folder and open http://localhost:4173/.

## What's where

```
index.html            The homepage: title, the 3D stage, the hint, the Impressum link
impressum.html        Impressum & Datenschutz (German)
styles.css            Styles and colour tokens (day and night)
scene.js              The stage: camera, colours, shared helpers, the walker, input,
                      day and night, saving, the loop
sky.js                The planet, its ring, the clouds, the stars
stones.js             The avenue of stones and their light under the pointer
ground.js             The plain, its marks, and the far ranges
mountain.js           The mountain in the north, its gate, the torch, the whispers
cottage.js            The cottage in the east, its lamp and smoke
stranger.js           The dry tree in the south and the stranger under it
rabbit.js             The white rabbit and its hollow trunk
flower.js             The wilted flower near the start
pen.js                How everything is inked: strokes, ink shells, hatching
characters.js         The wanderer and the rabbit
progress.js           The saved game (kept in the visitor's browser)
layout.js             Where things stand, as written by the map editor
style-test.html, .js  First trial of the pen look (not linked from the site)
fonts/                Cormorant Garamond and Work Sans, with their licences
vendor/three/         three.js r170 (don't edit)
editor/               The local map editor (never published), see editor/README.md
docs/                 How the game works, and the design rules
CLAUDE.md             The rules for working on this project
wrangler.jsonc        Cloudflare setup
.assetsignore         What is not published
```

## How it gets online

Cloudflare publishes this repository by itself: what is merged to `main` goes live at liquidbrain.games, and every other branch gets a preview address, posted on its pull request. Nothing is uploaded by hand. More in `docs/how-it-works.md` under "Publishing".

## Working on it

- Rules for changes: `CLAUDE.md`.
- The look: `docs/design-rules.md`.
- How each part works and what its settings are called: `docs/how-it-works.md`.

## Fonts and licences

Cormorant Garamond and Work Sans are served from `fonts/` under the SIL Open Font License; three.js is under the MIT licence (`vendor/three/LICENSE`). Nothing is loaded from Google or any other outside service; keep it that way, the Impressum says so.
