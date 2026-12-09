# Map editor (only on your own computer)

A small editor for the homepage scene: pick a stone, the cottage, a tree, the rabbit, the flower, the lantern, the key, the old stone with the name, a cluster of plants or the starting point, then move it, turn it, change its size, copy it or write a note on it. Switch between the game's places (the times, the plain underneath, the room in the rock) under **Scene**. It is not part of the published site.

## Start it

1. Open the site's folder on your PC and go into `editor`.
2. Double-click `start-editor.cmd`. A black window opens and stays open, and the editor opens in your browser at http://localhost:4173/editor/
3. When you are done, close the black window.

Before the editor starts, the folder is brought up to the newest version of the game when that is safe. Map changes you have saved but not yet handed over are never overwritten: if the newest version changes `layout.js` too, nothing is updated and the black window says so.

It needs Node.js. If the black window says Node.js is missing, install the LTS version from https://nodejs.org and double-click again.

## Use it

- Click a thing in the picture, or pick it from the list on the right (the view jumps to it).
- **Move / Turn / Size** (keys 1, 2, 3) choose what the coloured handles do. Drag a handle. Hold Shift while dragging to snap to whole steps.
- Or type exact numbers into the fields: X and Z are the place on the map, Turn is in degrees, Width / Height / Depth are the size.
- **The island in the sky** is clicked where you see it, up in the air. It has a third arrow (green, up and down) and the field **Up**: how high above the ground its underside hangs. From the top view it is hidden so that it does not cover the map, and shown while it is the thing selected.
- **Drag the ground** to move the view, **right-drag** to look around, **mouse wheel** to zoom, arrow keys or WASD to slide. **Top view** looks straight down. F looks at the selected thing.
- **Undo / Redo**: Ctrl+Z / Ctrl+Y. **Back to original** (or Delete) puts the selected thing back where the code places it.
- A dot in the list marks everything you have changed, a ✎ everything that has a note.
- **Scene** (at the top) shows another of the game's places: the plain now, the plain when the avenue was new, the plain underneath (also at Ajal's hour, when his cloak there is cloth), or the room behind the door in the rock. The list then holds only what is there.

## Copy

**Copy** (Ctrl+D) puts a copy of the selected thing beside it, turned and sized like it, and selects the copy so you can drag it straight away. Today stones and clusters of plants can be copied; for other things the button stays grey. A copy is a whole stone or cluster of its own: it throws its shadow, glows, and the wanderer walks round it. **Remove copy** (or Delete) takes a copy away again.

## Notes

Under the selected thing are two boxes: **Description** (what it is) and **Instructions** (what should be done with it). Anything you write there is saved with Save into `docs/map-notes.json`, which Claude reads before working on that thing. Notes are never shown in the game. Undo takes a note back once you have left its box.

## Save

**Save changes** (Ctrl+S) writes your changes into `layout.js` (in the folder `site/game`) and your notes into `map-notes.json` (in the folder `docs`). Unsaved work survives a reload of the editor page.

To walk through the result as a visitor would, open http://localhost:4173/ (the link "the site itself" in the editor) and reload it after saving.

To put the changes on the live site, tell Claude in the project: "adopt my map changes". Claude takes that `layout.js` from your folder and puts it into the site (or commit and push `layout.js` yourself).

## Good to know

- Ajal always stands in the shadow of the dry tree: move the tree and he comes along.
- The flower stands a few steps from where a new game starts: move the start and the flower comes along. Someone who has played before keeps their flower where it was.
- The three tall stones at the front are "Front stone 1 to 3"; the others are numbered from the front.
- **Night** shows the scene by night, so you can place things by their night look too.
- The first view is the game's own. As soon as you look down at the map, the planet and the clouds step aside.
- "Not editable yet" at the end of the list names what can't be moved here: the sky, the ground, the air and the wanderer's copy that comes out of the cottage. Of the mountain only its door can be moved, east and west along the wall.
- The key and the plate beside it stand south of the start, each to be moved by itself. The footprints by the key point toward the cottage: move the cottage or the key and they turn with it.
- The editor shows the map as a new visitor finds it.
- New things added to the scene later appear in the list by themselves.
