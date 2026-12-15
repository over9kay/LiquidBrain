# Handoff: taking over Nirodha

For an AI (or a person) picking up this project without having seen the work so far. Written 14 December 2026. It is a map: the full rules are in `CLAUDE.md`, how every part works is in `docs/how-it-works.md`, the look is in `docs/design-rules.md`. Read those three before you change anything.

## What it is

Nirodha is a small browser game: an inked plain, drawn like ink on paper, that a little cloaked wanderer walks through. An illustrated title page leads into play. The player learns by exploring, listening to travellers and trying things in the world. It is the owner's game (Kay Hrastnik, a game designer in Graz, Austria), who works on Windows and is not a programmer by trade.

- Live: https://nirodha.liquidbrain.games/ (the game's own address, given out by the start page) and https://liquidbrain.games/nirodha/ (the path on the gallery domain; a browser keeps a separate saved game for each of the two).
- Repository: `over9kay/Nirodha` (this one). Only the game.
- Built with plain HTML, CSS and JavaScript modules and a bundled copy of three.js (`site/vendor/three/`, r170). No build step, no packages in the game, nothing loaded from other sites. Every figure, plant and stone is made from numbers and curves in code; no models or stored drawings.

## The owner's other projects (each in its own repository)

- **`over9kay/liquidbrain-start`**: the start page of liquidbrain.games, where a visitor picks a game, and the site's Impressum (German legal notice and privacy text) for every game. Its Worker holds the domain and the games' own addresses (`<name>.liquidbrain.games`). Its `README.md` explains the routing and how a game is added. If this game ever loads something from outside the site, the privacy text there must change.
- **`over9kay/bennikay`**: "Harald gets high", a game the owner shares with a second developer. It has its own `AGENTS.md` with stricter rules, its own merge rule among them: read and follow it there.
- Other games on the start page (Sunbreak, SpaceZer0) live elsewhere and are not part of this handoff.

The owner has a local clone of each on a Windows PC. Leave each on `main` when you finish; the owner's map editor writes into the Nirodha folder, so never discard changes found there (back them up and ask). That PC has no `gh` command.

## Where the files are

- `site/` is the website, and only it is published. `site/index.html` is the game's page.
- `site/game/scene.js` is the game itself: it builds the world part by part and holds the rules of play (clicks, saving, day and night, rooms, the loop). Beside it: `kit.js` (shared helpers, colours, sun, shadows), `lens.js` (camera), `walker.js` and `walking.js` (the figure and how it finds its way, walks and flies), `pen.js` (how every line is inked), `characters.js`, `progress.js` (the saved game), `sounds.js`, `music.js`, `steer.js`, `reset.js`, `unravel.js`.
- `site/game/world/` has one file per thing in the world, each exporting `makeX(kit)`. The file map in `README.md` says what each one is.
- `site/game/layout.js` and `docs/map-notes.json` are written by the owner's local map editor (`editor/`). Never edit them by hand. "Adopt my map changes" means taking both files from the owner's clone.
- `debug/` is the owner's local test window (key left of the 1, local servers only). Never published.
- `tools/` holds the local server and the checks; `worker/index.js` is the small script Cloudflare runs in front of the game.

## Running and checking

```
npm start            the game at http://localhost:8080/ (start-game.cmd does this on Windows, after updating the folder)
npm run editor       the map editor at http://localhost:4173/editor/
npm install          once, then: npx playwright install chromium
npm run check        file check, linter, flight check, game start check: all four must pass
npm run shots        pictures of fixed views in tools/shots/, to show the owner
```

GitHub runs the same checks on every pull request ("Check" workflow). A failing check is fixed, never switched off.

The game start check opens the game from about 190 saved views, one after the other, and takes 15 to 20 minutes on a slow machine and about 15 on GitHub (the workflow's limit is 30 minutes; every new view adds a few seconds). Don't change files while it runs: it serves them as they are.

## How changes land and go live

1. Work on a branch, open a pull request, run `npm run check`.
2. Show the owner pictures (by day and by night, phone and desktop, and the still version if it moves). Cloudflare posts a preview address on the pull request.
3. Squash-merge once the checks are green. The owner said on 13 December 2026: "dont ask for merging anymore, just merge whenever you think is right". Tell them what went live.
4. Cloudflare Workers Builds publishes `main` by itself (Worker `liquidbrain`). Look for the "Workers Builds: liquidbrain" check on the merge commit and the "Live site" workflow. Cloudflare has missed merges before; the fix is under "Publishing" in `docs/how-it-works.md`.
5. Anything in the Cloudflare dashboard is done by the owner by hand: they use the Vivaldi browser, where browser automation does not reach. Give them exact click steps (for example Workers & Pages > the Worker > Settings > Domains & Routes).

Update `docs/how-it-works.md` and `README.md` in the same pull request as the change they describe.

## How the owner likes to work

- **Short asks, your best reading.** The owner often writes one line. Take the most likely reading, build it, and say which reading you chose and what was your own call.
- **Open questions as choices.** When a decision is the owner's, ask with a few multiple-choice options and a recommendation, not an open question.
- **"pause" and "continue".** "pause" (for example "pause after 4b") means finish the current step or pull request, then build nothing more until the owner writes "continue". A "checkpoint" is the merged commit on `main`; name it to the owner.
- **One step, one pull request, with pictures.** Larger work is split into numbered steps (1a, 1b, ...) from a plan the owner has approved.
- **Plain words.** Explain in plain language; the owner judges by pictures and by playing the preview.

## The owner's design rules for the game

These are decided. Don't reopen them without being asked (the full list is "What the owner has decided" in `docs/how-it-works.md`).

- Ink on paper: every line is a pen stroke that holds still; hatching on shade sides only; colours from tokens in `site/styles.css`, always as a day and night pair.
- The illustrated title page and its controls go away when play begins. Keep the view clear apart from the title, hint, Impressum link, words in the world, sound button and volume lines. The nearby action, speech balloon, Skip button, touch stick and three-finger start-over question appear only when needed.
- The lens (camera) always looks north and never tilts. The owner designs with what is in and out of view: "the real progress lies outside his view".
- The game should grow "incredibly big over time" with "larger and more bizzare secrets". Much is reachable from the start but usable only by a player who knows how; progress is slow unless the player thinks about the clues.
- "Player must always be free to go anywhere; without progress it is just long and hard; steer without dictating." Guide by what is seen, never by blocking or telling.
- Day and night matter: some things show only by day, some only at night or by lantern light.
- The temples follow Dark Souls 1 and 3 level design: connected places, shortcuts back. Level design and visuals come first.
- The wanderer has no feet and no swinging hand. Ajal, the dark figure under the dry tree, never speaks and is never named by the game.
- Every new animation has a still version for visitors who ask for reduced motion.
- The saved game (`liquidbrain.progress.v1`) must keep loading old saves: a new field gets a default.
- Music is the owner's own; it is added with `npm run music` from the `Music/` folder on the owner's PC (never committed), and each file is labelled as coming from liquidbrain.games.
- No new game in this project; other games get their own repository.

## The game's progression so far

The main journey follows the walkthrough below. The newer stories also lead back to the opening court.

A first journey begins in the Sanctum. Meet Little Eclipse and ring the bronze bell in either order to open the gate. A lone arch in the avenue leads back. Continue resumes an existing game where it was left. Four travellers each offer a story and an optional shortcut home. See “The Sanctum and the four travellers” in `docs/how-it-works.md`.

1. **The plain.** The avenue of stones, the planet that switches day and night, the flower, the lantern, the key and the cottage, the wanderer's copy, the rabbit and the pocket watch, the door in the rock and its dial, the times of the plain (the avenue when it was new), the runestones and the words spelled in the front stone's slots (WIND to fly; AJAL for the door in the ground where Ajal stood; LAJA to call him back), Ajal and his embrace (one ending), the plain underneath and the empty cloak (the other ending), the stone windows and the stone room, the dark passage and the blue flame.
2. **The quarry** on the mountain's far side, and **the Lamp Well** under it (temple 1): the lantern's shadows are solid; it gives the warm flame.
3. **The Wind Ruins** on the island in the sky (temple 2): reached on the warm air of a bowl that the warm flame lights; it gives the sundial's pointer, and a stone ring up there looks at the round in the north-east.
4. **The Ring of Hours** in the north-east (temple 3): one place in three times, turned by setting the pointer into its sundials; it gives the third clock hand.
5. **The fourth time**: the third hand on the dial reaches a time when the sea stands over the plain. **The Tide Halls** (temple 4) lie under a stair in the sea's bed, which opens when the lantern with the blue flame is set into the ring before it (the lantern stays up there). Their rule is the tide: wheels raise and lower the water, and floats rise with it. They give the runestone S, and SAIL in the slots moves the wanderer through the water of the fourth time, and nowhere else.
6. **Above the sea.** Swim up through the shoal in the avenue with SAIL. A town rides on a whale. The bells wake it and call a ferry back to the mountain. The pool leads down even before any bell has sounded. See Above the sea in the technical guide.
7. **The Silent Harbour.** Board the whale by its hanging stair. The striped southern landing leads back to the roof.

Phase 6 gives each temple a distinct drawing. The room names, puzzle rules and save format stay the same. See the four temples in ink in the technical guide.

## The plans and the walkthrough (outside the repository)

The owner holds these as Claude Docs (claude.ai). Another tool may not be able to open them; ask the owner for a copy if you need one.

- Game progression and puzzle ideas: https://claude.ai/artifact/K51oqjZWeL49tNf6wvpCB6
- The three temples: https://claude.ai/artifact/Xc8KwdJgwLhCHQBXSGPdPa
- The fourth time: https://claude.ai/artifact/2rqk4QLCrXFtvLFsmzG8rs
- The temple under the sea: https://claude.ai/artifact/LQzywKbZnfGFbqgsAQpRfh
- Walkthrough (the full solution in play order): https://claude.ai/artifact/HZUKyhpw8toNtBYiUU6efz

Each plan has an "Open calls" table: what is still Claude's proposal and not yet confirmed by the owner.

## Recent changes

Nirodha keeps the original progress and sound keys. Progress stays in the browser on each origin. The old subdomain's /nirodha/ path still opens the game with saves kept there. The game has the reversed plain, the returning copy, the lantern’s shade, the trees at his hour and the newly built cottage and torch posts. In the Ring, check the sundial against the watch and the planet. The first dune can be crossed on foot. The new sounds obey the effects volume. The shells and the bell tune have their own fields. Older games begin with those two discoveries still ahead.

Phase 7 added optional return journeys between three fossil shells. A new game keeps no lit pearls. Older saves still work. The temple entrances, clues and click targets have had a playtest pass. See Discovery and return journeys in the technical guide.

Phase 9 continues beyond the bell roof. A stair leads up to the Silent Harbour. The echo stones, changing skies and four glass charts open the observatory. The rabbit there gives the traveller echoes at three places near the fossil shells. All six steps are described in “The Silent Harbour” in `docs/how-it-works.md`. The current save key remains unchanged. The new fields live together in `progress.harbour`. No local recordings or images are uploaded. Start on the roof or at any new location using the local debug window.

## Open ends

- The blank stone in the room under the hour tower may become a runestone for a later word; which rune and which word is the owner's to decide.
- The dial room behind the door in the rock: whether the dial should be larger and whether the room leads anywhere is open.
- Distance walked and play time are saved for later mechanics and must never be shown.
- Many details are Claude's guesses that the owner has not confirmed; they are listed under "Loose ends" at the end of `docs/how-it-works.md`. Don't treat them as decided, and don't change them unasked either.
