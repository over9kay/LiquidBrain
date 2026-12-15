# Nirodha: design rules

What keeps the game looking the way it does. Read this before changing anything a visitor can see.

## The idea

The game should read like **a page from an illustrated album or comic**: thin ink outlines, flat washes of colour, lots of paper and sky. The influence is the *ligne claire* look of European comics (Moebius in particular): clean line work, calm colours, and wide, quiet, slightly dreamlike space.

It is **inspired by** that tradition. **Never copy or trace an existing artwork, character, panel or signature.** Every drawing must be original.

The overall feel is **minimal, airy and quiet**: few words, few things, lots of space.

## Colour

All colours are tokens in `styles.css`. Each token is a pair written with `light-dark()`: the first value is the day, the second the night.

- **The game** uses the tokens under `:root.home`: a teal sky fading through pale green to warm yellow (`--sky-top`, `--sky-mid`, `--sky-low`), pale sand ground (`--ochre`, `--ochre-dk`), cool blue-grey shade (`--lav`, `--lav-lt`), warm accents (`--peach`, `--rose`), and `--ink` for every line.
- **The 404 page** keeps the older dusk tones under `:root` (paper, rose, peach, lavender, ochre). The Impressum is no longer in this project; it belongs to the start page (`over9kay/liquidbrain-start`), which has its own look.

Rules:

- Use the tokens. Don't write a new colour into a part of the world. The one exception is a thing with a palette of its own, declared as named constants at the top of its file with a day and a night value each (as `flower.js` does). The plain underneath (`.below` in `styles.css`) is the other: there the finished picture is turned over as a whole, dark for pale and pale for dark with the hues kept, so nothing down there needs a third value; a thing drawn only down there still uses the tokens, chosen for how they look turned over.
- If a new tone is needed, mix it from the existing ones. No neon, no pure black (`#000`), no pure white text on colour.
- The sky is the only gradient. Everything else is a **flat fill**, the way a wash sits inside an ink line. No glossy gradients, glows, blur or drop shadows.
- **Light is drawn**: a flat paler shape with a clean or dashed rim and a few short rays (the cottage's windows, the torch, the glowing stones). A thing that gives off light turns a flat step paler itself; nothing blurs or blooms.
- **Shadows are shapes**, not blur: a darker flat shape on the ground, hatched with pen lines. A moving figure's shadow has the figure's own shape.
- Light comes from the left: left and front faces are lighter, the faces turned away are darker and hatched, and cast shadows fall to the right. The sun moves, slowly, but it stays on the left: shadows turn, stretch and pale, and never fall to the left.
- **Night is the same scene in the dark values.** Every tinted colour stores both versions. Ink for shade marks stays dark at night.

## Line

- Every line in the game is a pen stroke (`pen.js`): firm outlines around solid things, a thinner broken line for surface detail, heavier near and finer far.
- Lines stay clean and **hold still**: no scribble, no texture, no flicker, no filter over the finished picture.
- Hatching appears only on shade sides and cast shadows. It is fixed to the surface it lies on.
- Thin ink lines can stand alone as detail (cracks in stone, dune lines, cloud streaks). Use them sparingly.
- On the 404 page, lines and borders are `--line` (1.4px) in `--ink`.

## The scene

- Flat, unlit fills (`MeshBasicMaterial`) in the palette tokens, ink outlines as pen strokes, no lighting and no shadows except drawn ones.
- Simple geometric forms with clear perspective, and one small figure for scale. Everything is built in code; there are no imported models.
- Figures are drawn as simply as the rest: two flat tones and an ink outline. The wanderer's legs are two thin sticks of ink with a knee and no feet, and no hand swings as it walks. In flight its cloak is a cape with a rim of light along the hem: a flat paler band with a clean edge, like every light here, never a glow. Ajal is its opposite: a dark cloak, a hood, and a pale empty round for a face with one thin line in it.
- Favour **big empty space**: the sky takes a large part of the picture and the ground is a quiet plain.
- Good motifs: monoliths, distant mesas, a ringed planet, a lone walker, lamplight. Keep each one simple.
- Plants are drawn with long, curving lines: stems that bend, branches and tendrils that end in a curl, leaves like almonds, crowns with a scalloped edge. They stand in a few clusters with wide empty plain between them; the avenue itself stays bare.

## Type

- **Cormorant Garamond 500**: the title, headings, and every text that floats in the world (in its italic, which has font files of its own).
- **Work Sans 400/500**: everything else.
- Both are served from `fonts/`. No new fonts, no icon fonts, no emoji as icons.
- When there is something to use within reach, the owner wants a single verb on a small slip of paper, drawn in ink with a folded corner and a sign beside the word. It belongs at lower right, clear of the legal link and the steering thumb. An open ink ring picks out the object. Show the E key beside the word on a computer. Both the ring and the slip go away when nothing is within reach. Leave hidden secrets unmarked.
- Keep the rest of the picture free of controls and readouts except for the following. The music's small sound button sits left of the title with two thin lines below it, each with a bead, for the volume of the music and of the world's small noises (a small note and small wind lines under them say which is which); they show only while the pointer is over that corner (or, on a phone, for a moment after a tap). It is drawn like everything else: ink lines of `--line`, a flat fill, no box, no glow. On a touch screen a held finger also shows a steering stick under it (`.stick`): an ink ring with four short compass marks and a faint flat wash, a peach bead with an ink rim and a short ink line to it from the middle. It is gone the moment the finger lifts. Three fingers held on a touch screen bring up a question whether to start over (`.again`): a few lines of italic Cormorant over a flat pale wash of the paper colour, no box, its two answers words with an ink line under them; it is there only when asked for.
- The first page shows the plain by day and a night sky through the lone gate. Leave space for the name and controls beside the gate, or above it on a phone. Keep the whole illustration on this page so it goes away when the walk begins.
- Notes and whispers float without a box. A traveller speaks one line at a time in a paper balloon above the speaker. Leave the line in place until the reader advances it. Headings use sentence case. No all-caps labels and no monospace.
- Don't go below 13px. Keep running text under about 70 characters per line.

## Motion

- The sky moves slowly: the planet turns, its ring spins and leans a little, long flat clouds drift. Shadows turn slowly with the sun, and the stones' glow swells and sinks a little. There is one wind, from the left, in gusts: dust drifts as short pen dashes, a curling wind line passes now and then, low banks of fog drift far off, the dry tufts, the cloak and the scarf bend with it, and at night small motes rise around what glows. All of it is drawn as flat marks with clean edges, never as a blur or a soft cloud of dots. The walker, the rabbit, the torch's flame, the cottage's smoke, the flower in bloom, Ajal's turning face and lifting sleeve, the wanderer's lines coming apart in his embrace, the whispers, the runestones gliding to their places, the lens coming close to their stone, the door in the ground swinging open, and the wanderer's flight (its cloak spread like the sail of a hang glider, cape and scarf carried by the air, sand kicked up behind it as flat puffs and short pen dashes; and at great speed thin pen strokes that hang in the air beside its way, a long plume of sand, and a lens that opens a little wider and lets the flier pull ahead for a moment) are the only other movement. Speed is shown with the pen, as in a drawing: strokes along the way, never a smear. Cloth moves slowly: a cloak, a cape or a scarf swings, streams and settles in waves the eye can follow; nothing in it flutters or trembles.
- With `prefers-reduced-motion` nothing drifts, flickers or pulses: the planet, its ring, the clouds and the sun stand still, the flame and its light hold one size, the flower and the smoke stand still, the air stands still (dust, fog and motes hang where they are, the wind's lines are left out, tufts and cloak lean a little and hold), Ajal's face and sleeve do not glide (and in his embrace the wanderer's lines fade where they are), the whispers only fade in place, the lens and the runestones are simply where they belong, and a flying wanderer floats at one height, tips forward by one fixed amount while it is under way, holds its cape, its scarf and its legs in one pose each, kicks up no sand and leaves no strokes in the air, and the lens neither opens wider nor falls behind (the flight's speeds are the same). **Every new animation must have a still version for this setting.**
- The 404 page is still, like a printed page. No fade-in on scroll, no parallax, no hover animations.

On the plain underneath, wind strokes retrace their paths and smoke curls into the cottage chimney. The copy backs up the steps. With reduced motion the smoke and the copy hold still. The moon that marks the time of the Ring moves only when the time changes for a visitor using reduced motion. The title uses the mountain gate’s thin paper edge in the Ring too, where a stem can pass behind it.

In the four temples, keep moving details close to their source. The old bronze, windmills and plants belong to the architecture. A shoal follows the depth of its own pool and the long swimmers stay behind their own glass. In reduced motion the sails and sea life hold a pose and the water still answers a turn of the wheel.

A fossil shell shows the places it remembers in three small pearls of light. Its visitor holds its wings open for reduced motion. The wind at the last vane is drawn with three drifting leaves. With reduced motion they hang in the direction of travel.

Above the sea, the tune can be read on the cloth with the sound off. Bell shapes and matching signs on the cloth carry the order. The current lifts the lens without turning it. With reduced motion the view changes at once, the bells change colour in place and the whale opens its eye without moving its fins. Fish, bubbles, clouds, sails and the water hold still.

On boarding, the steps unfold from the town to the roof. The pennants follow the breeze. With reduced motion the stair appears complete, the pennants hold still and the landing changes at once.

In the harbour the windows light one after another as you draw close. The mills and bunting stay in the same pose for reduced motion and a figure round a corner disappears as the walker approaches.

A string of beads marks the way a traveller actually walked. The second traveller wears a translucent cloak. In still mode the full trail and the last pose appear together. The plates, metal and moving parts change colour or position even when sound is off.

On the whale, a shape on the helm and the matching open shutter identify the sky. Each change waits until the traveller rests, and with reduced motion it waits for a deliberate turn of the wheel. Draw distant thunder with rain and a forked line. Never flash the screen.

In the observatory each shape is a clue. Lifting a planet shows two arrows. A match lights the engraving below it. The rings and the planets move out of the way to show the little plain. With reduced motion all these changes happen in place in one frame.

Back on the plain the paired cloaks always mean the start of a recording. A star can be lit by either traveller and stays lit until the duet ends. The picture revealed by each duet is also the way to the next place. In the still version show it at its full size at once.

The waking, the view through the doorway and the short scenes of the stars have a Skip button. With reduced motion leave those shots out, open the gate in place and show the bell’s answer with a mark. Use a star as well as a change of colour when a wind knot is caught. Matching beads identify both ends of a road home.

## Words

- Short, plain and calm. No marketing language, no exclamation marks, no emojis.
- The game is in English. The Impressum (on the start page) is in German.

## Accessibility and quality floor

- Visible focus outline (2px ink) on links and buttons, with targets of at least 44px.
- If WebGL can't start, the page says so (`no-gl` class in `index.html`). Keep that working.
- Check every visible change at **360px, 768px and 1280px wide**, by day and by night (click the planet). Tall phone screens have a lens of their own (`LENS.tall` in `lens.js`).

## Things that would break the look

- Rounded cards, drop shadows, glass effects, blur.
- Stock photos, glossy 3D renders or gradient blobs as decoration.
- New fonts, icon libraries or emoji icons.
- Bright accent colours or pure black.
- Lines that wobble, shimmer or crawl.
- Copying any real Moebius (or other artist's) drawing, character or signature.
