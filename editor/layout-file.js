/* What layout.js holds and how it is written. Shared by the editor page (browser) and the local server (Node). */
export const FIELDS = { dx: 0, dz: 0, rot: 0, sx: 1, sy: 1, sz: 1 };

// keep only real changes: known fields, finite numbers, rounded; entries that change nothing are dropped
export const clean = (layout) => {
  const out = {};
  if (!layout || typeof layout !== "object" || Array.isArray(layout)) throw new Error("the layout must be a list of named entries");
  for (const id of Object.keys(layout).sort()) {
    const e = layout[id], o = {};
    if (!e || typeof e !== "object") throw new Error(`entry "${id}" is not a set of numbers`);
    if (id.length > 200) throw new Error("a name is too long");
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

const HEAD = `/* ------------------------------------------------------------------
   LAYOUT — where the things on the plain were moved to by hand.

   This file is written by the local map editor (editor/, see
   editor/README.md): don't edit it by hand unless you know the names.
   Every entry moves, turns or resizes one thing, measured from the
   place the scene's own code gives it:

   dx, dz      moved this far east / south (world units)
   rot         turned by this much (radians, around the upright axis)
   sx, sy, sz  made this many times wider / taller / deeper

   An empty list means: everything stands where the code puts it.
------------------------------------------------------------------- */
`;

// the whole text of layout.js for a layout
export const fileText = (layout) => {
  const l = clean(layout), ids = Object.keys(l);
  if (!ids.length) return HEAD + "export const layout = {};\n";
  return HEAD + "export const layout = {\n" + ids.map(id => `  ${JSON.stringify(id)}: ${JSON.stringify(l[id]).replace(/"(\w+)":/g, "$1: ").replace(/,/g, ", ").replace("{", "{ ").replace("}", " }")},`).join("\n") + "\n};\n";
};
