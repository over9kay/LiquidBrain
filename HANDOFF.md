# Liquid Brain: handoff

This document is for whoever works on this site next, whether that's Kay, Claude, or another AI coding tool.
**Read it fully before you change anything.** The design rules in section 4 are what keep the site looking the way it does.

---

## 1. What this is

The portfolio and web-game hub of **Liquid Brain** (Kay Hrastnik), a game developer and designer in Graz, Austria.

- **Home (`index.html` + `scene.js` and one file per part of the world, see the file map):** a walkable 3D dusk plain. Click the ground to walk; every monolith is a project. Clicking a gold stone asks "Continue to <project>?"; on Yes the stone lights up and its light floods the screen as the transition into the project page.
- The plain is big: `WORLD` (1750 units) in every direction from the start, about 5 minutes of walking at `WALK_SPEED`. The avenue is `AVENUE` 18 (half width).
- **The stones (`stones.js`):** project stones stand at the front, in pairs `SPACING` 36 apart, and grow with age (`started`) and `size` from `projects.js`; each carries a small carved sign (there are six in `SIGNS`; from the seventh project on they come round again, so add a sign when you add a seventh project). At most 80 projects get a stone. Behind them the rows run on to the mountain as old empty stones, fewer and further apart the further you go (`FAR_ROWS`, `PAIR_ROWS`): standing, leaning, broken, half sunk and fallen ones, in the order of `EMPTY_KINDS`. A stone is a block with four corners on the ground and four on top (`form()` gives each kind its width, height, taper, lean and cut). All stones are one shape with one material: every corner brings its own colours for day and night, so the whole avenue, its outlines, carvings and shadows are a handful of draw calls (about 60 for the whole scene, from 740). A gold stone's light is drawn, not blurred: a pale patch on the ground with a rim of dashes and a crown of short rays (`rays`, `pool`), all breathing slowly. Each gold stone has its own light, so one can flare up while the others go on breathing; the rays step aside while a stone's name or the question floats over it, and fade when you stand right at the stone, where they would lie across the planet (`CROWN_HIGH`). At night the gold stones are lamps: their faces warm, the pool lies wider with a paler patch at the foot, and a second ring of rays grows out as the plain darkens (`GOLD_FACES`, `POOL_NIGHT`, `POOL_CORE`, `RAYS_NIGHT`). You can't walk through a stone, nor under one that hangs over at head height (`box`). The walker goes round one thing at a time (`detour` in `scene.js`): keep things you can't walk through at least 1.3 apart.
- **The ground (`ground.js`):** the plain is cut into tiles and only the tiles around you are drawn, each from a fixed pattern (`hash`), so every spot looks the same whenever you come back: pebble marks, small pale rocks with a dash of shadow, dry tufts, cracks (`MARKS`, `ROCKS`, `TUFTS`, `CRACKS` per tile) and, on bigger tiles, the long bowed dune lines (`DUNES`). The avenue and the ground you first see stay clean (`onAvenue`). Far away, three pale ranges of mesas and peaks follow you around the horizon; each one further back is paler, drawn with a thinner line, slides a little against the others as you walk east or west, and goes dark with the sky at dusk (`RANGES`, `RANGE_TONE`).
- **The white rabbit (`rabbit.js`):** off to the left (`BUNNY_START`) a rabbit sits; when you come within `SHY` it hops toward an old hollow trunk at a fixed spot (`TREE`) and finally slips inside. Clicking the trunk only says "You are not ready to follow yet."
- **The mountain (`mountain.js`):** the rows of stones run all the way north to the edge of the plain, and the whole north is closed by a mountain: a band of cliffs (`CLIFF`), a tower of rock with a tall dark cleft exactly where the avenue ends (`TOWER`, `GATE`), a massif of mesas behind it (`MASSIF`) and a peak behind that (`PEAK`). The rows stand at different depths, so they shift against each other as you come closer, until the wall fills the view. From far away the rock is pale, as if seen through air, and it gains its colour and its finer lines (ledges, beds, cracks) as you approach (`AIR`, `LINES`). At the foot of the cleft a blue torch burns between two carved posts on worn steps. Its light is drawn, not blurred: flat lighter shapes on rock and ground with a few rays, modest by day and strong at night (`LIGHT`), when it also shows from the very start as a small blue star at the end of the avenue (`SPARK`). Close up it whispers words in old scripts (runes, Ogham, Tifinagh, Georgian, Armenian, Glagolitic and more) that drift out of the flame to either side and fade (`SCRIPTS`, `HEAR`, `.whisper` in `styles.css`). The torch's blue is the one deliberate exception to the palette.
- **The cottage (`cottage.js`):** a weathered two-storey wooden house (`COTTAGE`, far east of the avenue): stone base, plank walls, rose corrugated roof, chimney, steps, leaning fence. Clicking it walks you to the door and says it is shut. At dusk someone lights a lamp inside: the upstairs windows turn warm behind their dark bars (`LAMP`, `LAMP_LIT`), their light fans out across the ground in front of the house (`SPILL_FRONT`, `SPILL_SIDE`, `SPILL_STRENGTH`) and smoke climbs from the chimney in a few broken strokes (`SMOKE`). By day the house stands shut and quiet.
- **The lens (`LENS` in `scene.js`):** the camera stands close behind the walker (`near`: 15 on wide screens, 19 on phones), so the wanderer is the subject of the picture, and looks north without tilting (`horizon` sets where the horizon sits). While you walk south, toward the lens, it draws back to `far` so you see where you are going; walking north brings it close again. It also draws back while a gold stone asks its question, so the stone and the words stand in clear sky. Out on the plain it keeps toward the avenue (`side`: nearly half the picture on wide screens, a fifth on phones, so that what you walk up to stays in view). A new game starts at the lens's `start`, far enough south for the front pair of stones to stand in the opening picture; a phone's screen is narrow, so there the game starts further south. Between a tall and a wide screen the two lenses are mixed (`LENS_MIX`), so a window dragged narrower never jumps. Words that float in the sky (a stone's name, the question, the stranger's lines) keep off the planet (`offPlanet`), and while they hang there the clouds' pen lines step back (`CLOUD.hush` in `sky.js`).
- **Hold to walk:** keeping the mouse or finger down makes the walker keep following the pointer (`held`, `followHold`).
- **In-world text:** every label, question and hint floats without a box, in italic Cormorant like the whispers, drifting slightly (`float`/`appear` keyframes in `styles.css`).
- **Near clip:** solid objects (trunk, cottage, dry tree, stranger) are cut by a clipping plane just in front of the camera (`nearClip`), so nothing blocks the view, like near-plane clipping in Unity. Clicks ignore the clipped part. The stones are not cut: a stone that comes this close sinks into the ground whole, with its lines, its shadow and its light, and so do the small rocks and tufts of the plain (`pen.setCut`, `PEN_SINK` in `pen.js`), over the last 2.5 units of the way.
- **Saved progress:** `progress.js` keeps the walker's spot, the rabbit (sitting where, or gone into the trunk), total distance walked and in-game time in `localStorage` (`liquidbrain.progress.v1`). It saves every 2 s and when the page is hidden or closed. Returning visitors don't see the hint again. Distance and play time are never shown; they are there for later mechanics (`import { progress } from "./progress.js"`).
- **Day and night:** in-game time drives the palette. The first 10 minutes are day (the light tokens), the next 10 night (the dark tokens, stars, and the night's own light: the gold stones, the cottage's lamp and the torch), and so on, with a 40 s dusk/dawn (`DAY`, `DUSK`, `setNight`). Every tinted colour stores both versions; ink swaps quickly mid-dusk so lines never fade out. A part of the world that needs more than a change of colour returns a `night(k)` function (k: 0 day to 1 night) and `setNight` calls it. On the homepage this replaces following the system dark mode; the other pages still follow it.
- **Cottage** now stands at x 240, out of the starting view. Its front details sit in separate depth layers and the camera's near plane is 1, which stopped the window and door lines flickering.
- **The stranger (`stranger.js`):** about 45 s walk south (toward the camera) stands a dead desert tree (`DRY`) with a figure in its shadow (`STRANGER`): a standing shadow drawn by a shader on a flat card, a cloaked outline with crawling edges, full of triangles, circles and bars that slowly drift and turn. He has no face and no ink outline; his arm is part of the same shape (`uReach`). Both are flat cut-outs facing the camera, like the rabbit, and stay hidden behind the near clip until you're close. Within `MEET_NEAR` he reaches out and the words appear one by one (`#meet` in `index.html`): "my embrace is final." … "life is eternal." Embrace him and the walker sinks into the tree's shadow, the tree leafs out, the screen goes white (`.whiteout`) and `newGame()` clears the save and reloads. "Turn away" hides the words until you leave and come back.
- **The pen (`pen.js`):** how the homepage is inked. Nothing is a filter over the finished picture; the scene is drawn once per frame with the browser's own anti-aliasing. (1) *Strokes*: every line is a thin ribbon built from points (`pen.strokes(segs, material)`, wrapped as `lines()` / `inkLine()` in `scene.js`). It swells and thins, tapers at its ends, sometimes runs a little past a corner, and is heavier near and finer far (and a little finer overall on tall phone screens, where the lens is wider: `resize()` sets `pen.shared.uRef` and `uSky`). A line finer than one pixel is drawn lighter, never broken into dots. Pairs of points that follow on without a sharp corner become one stroke. Widths are CSS pixels at full weight; `OUTLINE` and `FINE` in `scene.js` are the two usual pens, `SKY` is for the backdrop. (2) *Shells*: the wanderer and the rabbit get their outline from a slightly larger ink shape behind each rounded part (`pen.shell`). (3) *Hatching*: a sheet of pen marks is drawn once at load; `pen.hatch(material, …)` lets a flat material show it. `shaded()` faces are hatched only where the light (from the left) doesn't reach, `hollow()` is the crossed hatching of the doorway and the trunk's hollow, and cast shadows use `SHADOW_PEN`. The marks keep pen size on the page and are pinned to the thing they belong to, so they travel with it and never shimmer. Lines hold still; nothing is redrawn over time. Two things to know when adding lines: a line that leads away from the viewer (like the avenue's ground lines) must be given in short pieces, and a set of strokes that is rebuilt as you walk (the pebble marks) takes `{ byPlace: true }` so each stroke looks the same whenever it comes back. Many things in one shape: `pen.hatch(material, { own: true })` reads each corner's colours, place and number from the geometry (`penDay`, `penNight`, `penOrigin`, `penInfo`), `{ cast: true }` is the same for their shadows (`penCast`), and `pen.strokeMat({ whole: true })` with `pen.strokes(…, { fronts })` ties lines to their thing; `pen.light(number, k)` turns one of them to light (the gold stone you enter). `style-test.html` is the first trial of this look and is not linked from the site.
- **Characters (`characters.js`):** the walker is a small cloaked 3D wanderer (pale cloak, red hood and scarf, bedroll) and the rabbit a round 3D rabbit. They are drawn in two flat tones (`figure()` in `scene.js`) and outlined by ink shells; the small hard-edged bits (boots, hood tip, scarf tail) go without. `makeWanderer().update()` drives the walk cycle (leg swing, bob, lean, cloak hem trailing and fluttering, scarf tail, head looking around after standing 2.5 s, breathing); `makeRabbit().update()` does the hop stretch, ear flicks, nose twitch and look-around. Both turn to face where they move.
- **Homepage palette:** `index.html` has `class="home"` on `<html>`, and `:root.home` in `styles.css` overrides the colour tokens for the scene: a teal sky fading through pale green to warm yellow (`--sky-top`, `--sky-mid`, `--sky-low`), pale sand ground, cool blue-grey shade, coral accents. The dark half of each `light-dark()` pair is the night. Work, Play, About and Impressum keep the original dusk-rose tokens.
- **Work / Play (`work.html`, `play.html`):** card lists built from `projects.js` by `lists.js`.
- **About, Impressum & Datenschutz:** plain pages. The Impressum is in German.
- **Games:** each in its own folder under `games/`.

Plain HTML, CSS and JavaScript modules, **no build step, no npm**. three.js is vendored in `vendor/three/` (no CDN). Keep it that way unless there's a real reason to change.

Repo: `github.com/over9kay/LiquidBrain` (branch `main`). Local copy: `C:\AIProjects\portfolio-site\LiquidBrain`, committed and pushed with GitHub Desktop. Changes also arrive as pull requests from other sessions, so **pull before you start working**.
Contact email used on the site: **liquidbraindesign@gmail.com**.

## 2. File map

```
index.html                 Homepage shell (header, 3D stage, hint, fallback links)
scene.js                   The homepage's stage: camera, colours, shared helpers (the `kit`), the walker,
                           walking, picking, the questions, day and night, saving, the loop
sky.js                     The planet, its ring, the clouds, the stars
stones.js                  The avenue of stones (projects and the old empty ones)
ground.js                  The plain: ground, three far ranges, ground lines, rocks, tufts, cracks, dune lines
mountain.js                The mountain in the north: cliffs, massif and peak, its gate, the torch and its drawn light, whispers
cottage.js                 The cottage in the east, its lamp and smoke
stranger.js                The dry tree in the south and the stranger under it
rabbit.js                  The white rabbit and its hollow trunk
pen.js                     The homepage's pen: strokes, ink shells, hatching
characters.js              The wanderer and the rabbit
style-test.html, .js       First trial of the pen look (not linked, noindex)
projects.js                THE one list of projects — homepage stones + Work/Play cards
lists.js                   Builds Work/Play cards and their inked thumbnails
work.html, play.html       Card pages
about.html, impressum.html Plain pages
styles.css                 Shared styles + colour tokens
games/<slug>/index.html    One folder per web game
vendor/three/              three.js (don't edit)
wrangler.jsonc             Cloudflare config: serves the repo root as static assets
.assetsignore              Files that are not published (README, HANDOFF, config…)
```

### How content is added
- Everything comes from `projects.js` (see the comment at its top): `title`, `section` ("work" or "play"), `text`, `meta`, `started`, `size`, optional `url`, `thumb`, `art`, `stone`.
- A web game: make `games/<slug>/index.html` (a Unity WebGL build works too), then add an entry with `section: "play"` and `url: "games/<slug>/"`.
- To try it locally, run `python -m http.server` in the folder and open http://localhost:8000. Double-clicking the file doesn't work, because modules need a server.

## 3. Status and open tasks

Done: site live-ready with real name, Graz, contact email; Cloudflare config; 3D homepage with animated sky; Canal Drift.

Still to do:
- [ ] Make sure Cloudflare deploys from the repo on each push (Workers & Pages → connect `over9kay/LiquidBrain`).
- Cloudflare has twice missed a merge to main (PR #6, PR #10): no Workers Builds check appears on the merge commit. Fix: retry the latest build under the Worker's Deployments, or merge any small commit to main.
- [ ] Optional: self-host the two fonts instead of Google Fonts, then update the Datenschutz text.
- [ ] Optional: playtest Canal Drift fully on desktop and phone.
- [ ] Later: real thumbnails (`thumb`), more games, a custom domain. If the site becomes commercial (selling), the Impressum needs a full postal address (§ 5 ECG).

---

## 4. Design rules: keep it looking like this

### The idea
The site should read like **a page from an illustrated album or comic**: thin ink outlines, flat watercolour-like washes, lots of paper and sky. The influence is the *ligne claire* look of European comics (Moebius in particular): clean, even line work, calm dusk colours, and wide, quiet, slightly dreamlike space.
It is **inspired by** that tradition. **Never copy or trace an existing artwork, character, panel or signature.** Every illustration must be original.

The overall feel is **minimal, airy and quiet**: few words, few elements, lots of space.

### Colour tokens (in `styles.css` `:root`)
Always use the variables; never hard-code new colours into components.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#fdfcfa` | `#1f1e2e` | Page and panel background |
| `--ink` | `#23201d` | `#ece6dc` | Text, all outlines |
| `--soft` | `#5d5750` | `#b9b3c9` | Secondary text, nav, meta |
| `--rose` | `#efb2a6` | `#8a5f86` | Sky (middle), accents |
| `--peach` | `#f7d7b5` | `#c98e86` | Sky (horizon), buttons, lit faces |
| `--lav` | `#a9a8d0` | `#4b4a74` | Shadow faces, distant hills |
| `--lav-lt` | `#cfcde6` | `#6a6896` | Upper sky, light planes |
| `--ochre` | `#dcc493` | `#7a6a55` | Ground |
| `--ochre-dk` | `#c4a872` | `#5e5144` | Cast shadows on the ground |

Rules:
- The palette is **dusk**: rose, peach, lavender, ochre. Don't add new hues (no greens, saturated blues, neon or pure black). If you really need a new tone, mix it from these.
- Skies are vertical gradients: `--lav-lt` → `--rose` → `--peach` (top to bottom). This is the only place gradients are used, plus the About wash, which runs rose → peach.
- Everything else is a **flat fill**, the way a watercolour wash sits inside an ink line. Use no glossy gradients, glows or drop shadows. Light is drawn the same way: a flat paler shape with a clean or dashed rim and a few short rays (the gold stones, the cottage's windows, the torch).
- Shadows are **shapes**, not blur: a darker flat polygon (`--ochre-dk` on ground, `--lav` on stone).
- Light comes from the left: left or front faces are lighter, side faces facing the vanishing point are darker, and cast shadows fall to the right.
- **Dark mode** is the same scene at night. Every token has a dark value via `light-dark()`. Text on peach or rose fills is always `#23201d`, in both modes.

### Line
- On the pages, one line weight everywhere: **1.4px** (`--line`), in `--ink`. Panel borders, thumbnails and buttons all use the same pen, with `stroke-linejoin: round`.
- On the homepage the line is a pen stroke (`pen.js`): firm outlines around solid things, a thinner broken line for surface detail, heavier near and finer far. Lines stay clean and hold still; no scribble, no texture, no flicker.
- Thin ink lines can also stand alone as detail: cloud strokes, cracks in stone, rain, ripples. Use them sparingly.

### Panels (the main layout device)
- Content sits in `.panel` boxes: a **1.4px ink border with square corners and no shadow**, like comic panels.
- Panels sit on a grid with **14px gutters**, like the white gutters of a comic page.
- No rounded corners, card shadows or hover lifts anywhere.
- Max content width is 1240px. Side padding is `max(5vw, 16px)`.
- Thumbnails sit at the top of a panel, separated from the text by a single ink line.
- The empty "Next game" panel uses faint diagonal hatching. Reuse that for any empty or "coming soon" state.

### Illustrations
- The homepage is a **three.js scene** (`scene.js`) drawn in the same rules: flat unlit fills (`MeshBasicMaterial`) in the palette tokens, ink outlines as pen strokes (`pen.js`), hand hatching only on shade sides and cast shadows, no lighting, no shadows except flat shadow shapes. Colours come from the CSS tokens, so dark mode carries over.
- Card thumbnails on Work and Play are **inline SVG generated in code** (`arts` in `lists.js`). Fills use `style="fill:var(--token)"`, strokes use `currentColor` (= ink).
- The style is simple geometric forms with clear perspective (one vanishing point), flat fills, ink outlines, a cast shadow and one small human figure or object for scale.
- Favour **big empty space**: sky takes at least half of a scene, and the ground is a flat ochre plane.
- Good motifs: monoliths, arches, distant mesas, ringed planets, lone walkers, canals, rooftops, lamplight. Keep each one simple.
- New project thumbnails: add a function to `arts` in `lists.js` (viewBox `0 0 400 200`), or set `thumb` in `projects.js`. Drawn ones must follow the same rules. Real screenshots are fine too: put them in an ink-bordered panel and leave them unfiltered.

### Typography
- **Cormorant Garamond 500**: page titles, section headings, project and game titles, the logo. It's elegant and thin, like a pen line.
- **Work Sans 400/500**: everything else.
- Sizes: hero 40–72px, section headings 32–44px, card titles 28px, body 16–17px, meta 14px. Don't go below 13px.
- Headings use sentence case and `line-height: 1.05`. **No ALL-CAPS labels, letter-spaced eyebrows, monospace, or colouring single words in a headline.**
- Keep body text under ~70 characters per line.

### Motion
- The pages are still, like a printed page. Motion lives only in the homepage sky and in games.
- **Homepage sky:** the planet turns slowly and its ring spins and leans a little. Behind it long flat clouds drift very slowly (`CLOUD`, and one line per cloud in `CLOUDS`, at the top of `sky.js`): white by day, peach, rose and plum through the dusk, and dark quiet bands at night that hide the stars they pass over. The stars are dots of different sizes with a few larger ones drawn as small crossed pen strokes (`STARS`, `BIG_STARS`); none sits beside the title or the menu, and the planet moves aside if the menu would lie over it. The walking figure, the torch's flame, the cottage's smoke and the slow breathing of the gold stones' light are the only other movement.
- **Entering a project:** the stone fades to a warm light while its rays and its patch of light grow (`glowUp` in `scene.js`, `glow` in `stones.js`), a light bloom grows from it (`.flash` in `styles.css`), then the paper veil, then the new page (~1.9 s total). Keep this as the only page transition.
- With `prefers-reduced-motion` nothing drifts, flickers or pulses: the planet, its ring and the clouds stand still, the flame, its light and the gold stones' light hold one size, the smoke stands, and the whispers only fade in place.
- Don't add fade-in-on-scroll, parallax or hover animations to the pages.

### Copy voice
- Short, plain and calm, in the first person ("I make games and small worlds."). Avoid marketing language, exclamation marks and emojis.
- Buttons say exactly what happens: "Play Canal Drift", "Start", "Try again".
- Status labels are short, in sentence case: "In planning", "Early concept", "Playable demo".
- The site is in English, and the Impressum is in German.

### Game pages
Every game in `games/<slug>/` should:
- link `../../styles.css` and the same Google Fonts, and use the same header (logo → home, "All games" → `../../#games`);
- put the game inside an ink-bordered `.panel`, with the title in Cormorant above it and a one-line control hint below it;
- draw with the palette tokens (read them via a hidden probe element, as Canal Drift does, because canvas can't parse `light-dark()`);
- use start and game-over overlays: semi-transparent paper, a Cormorant heading, one peach button;
- support keyboard and touch where possible, and store high scores only in `localStorage` (wrapped in try/catch).
- Unity WebGL builds: the default Unity template can stay, but if possible use a minimal template on a `--paper` background with an ink border around the canvas.

### Accessibility and quality floor
- Visible focus outline (2px ink) on links and buttons, with targets of at least 44px.
- The 3D scene has plain-link fallbacks if WebGL can't start (`no-gl` class) — keep them working. Decorative thumbnails are `aria-hidden`.
- Check every change at **360px, 768px and 1280px wide**, and in both light and dark mode.
- Below 600px card grids become a single column; tall phone screens get a lens of their own (`LENS.tall`, chosen in `resize()` in `scene.js`).

### Things that would break the look (don't)
- Rounded cards, drop shadows, glassmorphism, blur.
- Stock photos, 3D renders or gradient blobs as decoration.
- New fonts, icon libraries or emoji icons.
- Bright accent colours, pure black (`#000`) or pure white text on colour.
- Busy sections: if a section needs more than one panel row of text, it probably needs fewer words.
- Copying any real Moebius (or other artist's) drawing, character or signature.

---

## 5. Working on it with an AI tool
- Give the tool this file first, and say "follow HANDOFF.md section 4".
- Pull first: other sessions open pull requests on GitHub.
- Change content through `projects.js`, not by hand-writing cards.
- After changes: run a local server, check the homepage, Work and Play at phone and desktop width and in dark mode, then commit and push.

## The map editor (local only)

`editor/` holds a small editor for moving, turning and resizing the things on the plain (stones, cottage, both trees, the rabbit's first seat). It is never published: `.assetsignore` lists the folder. Start it with `editor/start-editor.cmd` (or `node editor/server.mjs`); how to use it is in `editor/README.md`.

- What it changes is `layout.js`: one entry per thing, as offsets from where the code puts it (`dx`, `dz`, `rot`, `sx`, `sy`, `sz`). Empty means the scene is exactly what the code builds. Names: `project:<title>`, `old:<number from the front>`, `cottage`, `rabbit-tree`, `rabbit`, `dry-tree`.
- Every part reads its entry through `kit.placed(id)` and lists what can be edited in `editables` on what it returns. To make a new thing editable: read `placed("its-name")` where it is positioned, and return an `editables` entry (`id`, `label`, `group`, `x`, `z`, `rot`, `size`, `can`).
- The editor runs the real `scene.js`. `scene.js` exports `editorStage` for it, builds each part into a group of its own (`into("name")`) so the editor can rebuild one, and hands its frame over when `editorStage.frame` is set. The site itself never sets it.
- Not editable yet: the mountain and its torch, the ground, the sky, and where a new game starts.
