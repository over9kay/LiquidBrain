# Nirodha

Nirodha is a small game, an inked plain you walk through. It is one of the owner's games on liquidbrain.games and answers there under its own path, liquidbrain.games/nirodha/, and at its own address, nirodha.liquidbrain.games (the start page's Worker hands that one on to this game). This repository is the game and nothing else: the site's start page, where a visitor chooses a game, and the site's Impressum are another project (`over9kay/liquidbrain-start`). This file holds the rules for working on it. Read `docs/design-rules.md` before changing anything a visitor sees, and `docs/how-it-works.md` to find where a thing is built and what its settings are called. If you are new to the project, also read "Picking up the work" at the end of `docs/how-it-works.md`: it says where the work stands and what the owner has already decided. `HANDOFF.md` is the short version for someone (or another AI) taking the project over.

## What this is, and is not

- The game's page is `site/index.html`. Nothing in the game's world links to a project; the title beside the sound button leads back to the site's start page.
- The Impressum must stay reachable from the game (Austrian law expects it): the link in the corner leads to the start page's `impressum.html`.
- **Everything is built in code.** No imported models and no stored drawings; a figure, a plant or a stone is grown from numbers and curves in its file.
- **Keep the view clear during play.** The illustrated title page offers Begin or Continue, Controls and a confirmed restart for returning players. It goes away when play begins. Keep the title, first-visit hint, Impressum link, words in the world and sound button with separate volume lines for music and effects. Show the nearby action and marker only within reach (E or press the button), the speech balloon during conversations, and Skip during short scenes. On touch screens, holding one finger steers and holding three asks whether to start over.
- The wanderer has no feet and no swinging hand. Ajal never speaks and the game never says his name. These and the owner's other decisions are listed in `docs/how-it-works.md` under "Picking up the work".
- The owner works on Windows and is not a programmer by trade. Explain changes in plain words, and judge visible changes from pictures.

## Technical rules

- **No build step and no packages in the game.** Plain HTML, CSS and JavaScript modules, served as they are written. Packages are allowed for tools only (`package.json` holds the tools' packages and commands), never for anything the visitor's browser loads.
- **Nothing is loaded from outside the site.** No CDN, no web fonts from elsewhere, no analytics. The privacy text in the Impressum promises this. three.js is the bundled copy in `site/vendor/three/` (r170); don't edit or replace it without being asked, the pen's shaders depend on it.
- **Only the folder `site/` is published**, and everything in it goes online. What visitors' browsers load lives there; tools, notes, the editor, the debug window and experiments live beside it and never inside it.
- **The game is served under a path, so it names its own files beside itself** (`game/scene.js`, `styles.css`), never from the root (`/game/scene.js`): on the live site the root is the start page's. The game start check opens the game under its path and fails on a file asked for outside it.
- Leave `"previews": {}` in `wrangler.jsonc`; branch previews fail without it. The path `/nirodha` stands there (`base_path`, the route) and in four more places that must say the same: `GAME` in `tools/site.mjs`, `HOME` in `worker/index.js`, `site/404.html` and `site/_headers`.

## How the code is organised

- The game's code is in `site/game/`. `scene.js` is the game itself: it builds the world part by part and holds the rules of play (clicks, notes, Ajal, day and night, saving, the loop). What it builds with lives beside it: `kit.js` (renderer, colours, the shared helpers handed to every part as `kit`, the sun and the shadows, `part()`), `lens.js` (the camera), `walker.js` (the figure), `walking.js` (finding the way) and `unravel.js` (how the figure comes apart at the game's end). Beside these: `pen.js` (how every line, outline and hatching is inked), `characters.js` (the shapes and movements of the wanderer and the rabbit), `progress.js` (the saved game), `sounds.js` (the world's small noises, made in code and asked for through `kit.sounds`) and `music.js` (the music and the button that rules it and the sounds; loaded by `index.html`, not by `scene.js`, so the map editor stays silent). A new rule of play goes into `scene.js`; a new helper that parts share goes into `kit.js`.
- **One file per part of the world**, in `site/game/world/`, each exporting a `makeX(kit)` function (`sky.js`, `stones.js`, `flower.js`, …). A new thing in the world gets a file of its own there. The two sides of the same gate share `sanctum.js`. Keep the travellers’ stories in `tales.js`, the title page in `title.js` and the speech and short scenes in `encounter.js`.
- **Every part is built in `scene.js` through `part(name, title, make)` (from `kit.js`), and every thing that stands somewhere is placed with `put()`** (or `placed()` + `editable()` for merged shapes). What a part does each frame is called from `world()` in `scene.js`. This is what lets the local map editor list new things by itself; the details are in `docs/how-it-works.md` under "Keeping the editor in step". After changing the scene, start the editor once and check that the new thing is listed.
- The editor (`editor/`) runs the real `scene.js` and reads names from it and from the kit. Don't rename something the editor uses without changing the editor in the same pull request.
- The debug window (`debug/`, opened with the key left of the 1 when the game is served locally) is the owner's tool for testing and is never published. It reads `debugTools` from `scene.js`. A new field in the saved game gets a tick box there (`FLAGS`); see "The debug window" in `docs/how-it-works.md`.
- `site/game/layout.js` is written by the map editor. Don't edit it by hand; "adopt my map changes" means taking that file from the owner's clone, together with `docs/map-notes.json`.
- **The owner's notes on things** are in `docs/map-notes.json`, written by the map editor: for a thing (by its name in `layout.js`, with its label) a `description` of what it is and `instructions` for what should be done with it. Before working on a thing, read its note; an instruction there is the owner's wish for that thing, to be done when the owner asks for work on it, not by itself.

## How the code is written

- Follow the style of the file you are in: `const` and arrow functions, two spaces, double quotes, semicolons. There is no formatter; don't reformat lines you are not changing.
- **Settings are named constants in capitals at the top of the file**, each with a comment saying what it does. No unexplained numbers in the middle of a function.
- Every file starts with a comment that says what it draws or does.
- Comments explain why, in plain words a non-programmer can follow. No leftover `console.log`, no commented-out code.
- **Colours come from the tokens in `site/styles.css`**, always as a day and a night pair. See `docs/design-rules.md` for the one exception.
- **Every new animation has a still version** for visitors with reduced motion (`reduceMotion` in the kit).
- **The saved game** (`site/game/progress.js`, key `liquidbrain.progress.v1`): a new field gets a default so old saves still load. A change that old saves cannot survive needs a new version in the key and the owner's OK. Distance and play time are saved for later mechanics and are never shown. The music's on/off and volume are kept apart from the game, under `liquidbrain.sound.v1`, so a new game does not reset them.
- **Music** is added with `npm run music` from the originals in `Music/`, a folder that is not in git and exists only on the owner's PC. Don't put original music files into `site/`, and note every track's source and licence in `README.md`.

## Before a merge

1. Run `npm run check` (after `npm install` once, and `npx playwright install chromium` if no test browser is there). It runs the file check, the linter, the flight check (the wanderer's flight, held to the numbers in `FLIGHT` at the top of `walking.js`) and the game start check: the game at phone and desktop size, by day and by night, the game under its path and the map editor. All four must pass. GitHub runs the same on every pull request (the "Check" workflow).
2. For a visible change, look at it yourself: `npm start` serves the game at http://localhost:8080/ (opening `index.html` directly does not work). `npm run shots` saves pictures of fixed views to `tools/shots/`; show the owner the ones that changed.
3. If the scene changed, check in the editor (`npm run editor`, http://localhost:4173/editor/) that the new thing is listed.
4. Update `docs/how-it-works.md` and `README.md` when what they describe has changed.

A check that fails is fixed, never switched off or loosened to get it green. If a check itself is wrong, say so and change it in the open.

## How changes land

- Work on a branch and open a pull request. Cloudflare builds a preview for it; its address is posted on the pull request by Cloudflare's bot.
- **Squash-merge once GitHub's checks on the pull request are green.** The owner said on 13 December 2026 not to ask before each merge any more ("just merge whenever you think is right"); before that, every merge waited for the owner's word. Still say in the thread what was merged, with pictures of what changed.
- After a merge to `main`, a "Workers Builds: liquidbrain" check should appear on the merge commit. The "Live site" workflow on GitHub then compares liquidbrain.games/nirodha/ with `main`. If either is missing or red, Cloudflare missed the merge; see "Publishing" in `docs/how-it-works.md`.
