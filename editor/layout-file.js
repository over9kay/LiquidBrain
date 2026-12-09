/* What layout.js and the notes file hold and how they are written. Shared by the editor page (browser) and the local server (Node). */
export const FIELDS = { dx: 0, dy: 0, dz: 0, rot: 0, sx: 1, sy: 1, sz: 1 };   // moved east, raised (only a thing that hangs in the air), moved south, turned, resized
// a copy is named after the thing it copies: "old:3~1" is the first copy of "old:3"
export const COPY_MARK = "~";
export const isCopy = (id) => id.includes(COPY_MARK);
// what a note on a thing holds (written by the editor into docs/map-notes.json), and how long each may be
export const NOTE_FIELDS = ["description", "instructions"];
const NOTE_LONGEST = 20000;

// keep only real changes: known fields, finite numbers, rounded; entries that change nothing are dropped
export const clean = (layout) => {
  const out = {};
  if (!layout || typeof layout !== "object" || Array.isArray(layout)) throw new Error("the layout must be a list of named entries");
  for (const id of Object.keys(layout).sort()) {
    const e = layout[id], o = {};
    if (!e || typeof e !== "object") throw new Error(`entry "${id}" is not a set of numbers`);
    if (id.length > 200) throw new Error("a name is too long");
    // a copy says what it copies; it is kept even when it stands exactly on the original's place
    if (isCopy(id)) {
      if (typeof e.of !== "string" || !e.of || isCopy(e.of) || !id.startsWith(e.of + COPY_MARK)) throw new Error(`the copy "${id}" does not say what it copies`);
      o.of = e.of;
    }
    for (const k of Object.keys(FIELDS)) {
      if (!(k in e)) continue;
      const v = e[k];
      if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`"${id}".${k} is not a number`);
      const r = +v.toFixed(k === "rot" ? 4 : 3);
      if (r !== FIELDS[k]) o[k] = r;
    }
    if (Object.keys(o).length) out[id] = o;
  }
  return out;
};

// keep only notes that say something: known fields, trimmed text; a note may carry the thing's name in the editor (label), for whoever reads the file
export const cleanNotes = (notes) => {
  const out = {};
  if (!notes || typeof notes !== "object" || Array.isArray(notes)) throw new Error("the notes must be a list of named entries");
  for (const id of Object.keys(notes).sort()) {
    const n = notes[id], o = {};
    if (!n || typeof n !== "object") throw new Error(`the note on "${id}" is not text`);
    for (const k of NOTE_FIELDS) {
      if (n[k] === undefined) continue;
      if (typeof n[k] !== "string") throw new Error(`the note on "${id}" (${k}) is not text`);
      const v = n[k].replace(/\r\n?/g, "\n").trim();
      if (v.length > NOTE_LONGEST) throw new Error(`the note on "${id}" is too long`);
      if (v) o[k] = v;
    }
    if (!Object.keys(o).length) continue;
    if (typeof n.label === "string" && n.label.trim()) out[id] = { label: n.label.trim().slice(0, 200), ...o };
    else out[id] = o;
  }
  return out;
};

// the whole text of the notes file
export const notesText = (notes) => JSON.stringify(cleanNotes(notes), null, 2) + "\n";

const HEAD = `/* ------------------------------------------------------------------
   LAYOUT — where the things on the plain were moved to by hand.

   This file is written by the local map editor (editor/, see
   editor/README.md): don't edit it by hand unless you know the names.
   Every entry moves, turns or resizes one thing, measured from the
   place the scene's own code gives it:

   dx, dz      moved this far east / south (world units)
   rot         turned by this much (radians, around the upright axis)
   sx, sy, sz  made this many times wider / taller / deeper
   of          only for a copy ("old:3~1"): the thing it copies; its
               numbers are measured from the place the code gives
               that thing

   An empty list means: everything stands where the code puts it.
------------------------------------------------------------------- */
`;

// the whole text of layout.js for a layout
export const fileText = (layout) => {
  const l = clean(layout), ids = Object.keys(l);
  if (!ids.length) return HEAD + "export const layout = {};\n";
  return HEAD + "export const layout = {\n" + ids.map(id => `  ${JSON.stringify(id)}: ${JSON.stringify(l[id]).replace(/"(\w+)":/g, "$1: ").replace(/,/g, ", ").replace("{", "{ ").replace("}", " }")},`).join("\n") + "\n};\n";
};
