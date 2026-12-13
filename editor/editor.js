/* ------------------------------------------------------------------
   MAP EDITOR — runs only on your own computer (see README.md here).

   It loads the real homepage scene (site/game/scene.js), takes over its
   frame, and lets you move, turn, resize and copy the things on the
   plain. Every change is an entry in site/game/layout.js: the scene's
   own code reads that file, so what you see here is built by the same
   code as the live site. A thing can also be given a note (what it
   is, what should be done with it); notes go to docs/map-notes.json,
   for the owner and for Claude, and never into the game. Save writes
   both files through server.mjs. The places of the game (the times,
   the plain underneath, the room in the rock) are picked under Scene.
------------------------------------------------------------------- */
import { TransformControls } from "./vendor/TransformControls.js";
import { FIELDS, COPY_MARK, NOTE_FIELDS, isCopy, clean, cleanNotes, fileText, notesText } from "./layout-file.js";

const $ = (id) => document.getElementById(id);
const fail = (msg) => { const f = $("ed-fail"); f.textContent = msg; f.style.display = "grid"; throw new Error(msg); };
if (location.protocol === "file:") fail("The editor can't run from a double-clicked HTML file.\n\nStart it with start-editor.cmd in the editor folder\n(or: node editor/server.mjs) and it opens by itself.");

/* ---------- the game's own stage: its markup is taken from the game's page (liquidbrain/index.html), so the two can't drift apart ---------- */
const over = $("ed-over");
try {
  const doc = new DOMParser().parseFromString(await (await fetch("../liquidbrain/index.html", { cache: "no-store" })).text(), "text/html");
  for (const el of [...doc.body.children]) if (!/^(SCRIPT|NOSCRIPT)$/.test(el.tagName)) over.before(document.importNode(el, true));
} catch (e) { fail("Couldn't load the game's page (liquidbrain/index.html).\n" + e.message); }
let S;
try { ({ editorStage: S } = await import("../game/scene.js")); } catch (e) { console.error(e); fail("The scene didn't start:\n" + e.message); }
if (!S) fail("This version of scene.js has no hook for the editor (editorStage).");
const { THREE, scene, camera, renderer, kit, layout } = S;

/* ---------- the layout and the notes: what is saved, and what you are working on ---------- */
const DRAFT = "liquidbrain-map-editor-draft";
const PLACE = "liquidbrain-map-editor-scene";   // the scene that was shown last, so a reload comes back to it
const COPY_STEP = 1.5;   // a new copy stands beside the thing it copies: this far east of it, beyond its width
const notes = {};        // id → { description, instructions }
try { const r = await fetch("notes", { cache: "no-store" }); if (r.ok) Object.assign(notes, cleanNotes(await r.json())); } catch { /* not started through server.mjs: no notes on disk to read */ }
for (const n of Object.values(notes)) delete n.label;   // the file carries the names for whoever reads it; here they come from the scene
const both = (l, n) => JSON.stringify({ layout: clean(l), notes: cleanNotes(n) });
let savedText = both(layout, notes);                       // what layout.js and the notes file hold on disk
const workText = () => both(layout, notes);
const setWork = (text) => {
  const w = JSON.parse(text), l = w.layout && typeof w.layout === "object" ? w.layout : w;   // a draft from before there were notes holds the layout alone
  for (const k of Object.keys(layout)) delete layout[k];
  Object.assign(layout, l);
  for (const k of Object.keys(notes)) delete notes[k];
  Object.assign(notes, w.notes || {});
};
const entry = (id) => ({ ...FIELDS, ...layout[id] });
const setEntry = (id, e) => { layout[id] = layout[id]?.of ? { ...e, of: layout[id].of } : e; };   // a copy keeps saying what it copies
try { const d = localStorage.getItem(DRAFT); if (d) { const w = JSON.parse(d); setWork(both(w.layout && typeof w.layout === "object" ? w.layout : w, w.notes || notes)); } } catch { /* a broken draft is no draft */ }
const history = [workText()];
let at = 0;

/* ---------- building a part of the world again ----------
   The scene keeps a list of its parts (scene.js, part()); the editor only ever goes through that list,
   so a part or a thing added to the scene later shows up here without any change to this file. */
const P = S.parts;
const editableParts = () => Object.keys(P).filter(n => P[n].editables.length);
// materials the parts share with the rest of the scene must outlive a rebuild
const keep = new Set([kit.shadowMat]);
{
  const own = new Set();
  for (const n in P) P[n].group.traverse(o => own.add(o));
  scene.traverse(o => { if (o.material && !own.has(o)) for (const m of [].concat(o.material)) keep.add(m); });
}
let night = 0;
// parts that are handed other parts stand by them (the key lies by the cottage): once a thing has been moved, they are built again
const follow = (name) => { for (const n of editableParts()) if (n !== name && P[n].more) rebuild(n); };
const rebuild = (name) => {
  P[name].group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) if (!keep.has(m)) m.dispose(); });
  S.rebuild(name);
  S.night(night);   // a new part comes in day colours: paint the hour again
  syncProxies();
};

/* ---------- handles: an unseen box around each thing, to click on and to hang the gizmo on ---------- */
const proxies = new Map();   // id → { mesh, line, e, part }
const boxGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), edgeGeo = new THREE.EdgesGeometry(boxGeo);
const pickMat = new THREE.MeshBasicMaterial({ visible: false });
const handles = new THREE.Group();
scene.add(handles);
let selected = null, hovered = null, drag = null;
const paint = () => {
  for (const [id, p] of proxies) {
    p.line.visible = id === selected || id === hovered;
    p.line.material.opacity = id === selected ? 1 : 0.5;
  }
};
function syncProxies() {
  const seen = new Set();
  for (const name in P) for (const e of P[name].editables) {
    seen.add(e.id);
    let p = proxies.get(e.id);
    if (!p) {
      const mesh = new THREE.Mesh(boxGeo, pickMat), line = new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({ color: 0x1757ff, depthTest: false, transparent: true }));
      mesh.rotation.order = "YXZ";
      mesh.userData.id = e.id;
      line.renderOrder = 10; line.visible = false;
      mesh.add(line);
      handles.add(mesh);
      proxies.set(e.id, p = { mesh, line });
    }
    p.e = e; p.part = name;
    p.mesh.visible = P[name].group.visible;   // a thing that is not there in the scene shown can't be clicked
    if (drag && drag.id === e.id) continue;   // the one being dragged follows the mouse, not the other way round
    p.mesh.position.set(e.x, e.y || 0, e.z);   // (a thing that hangs in the air has its handle up there)
    p.mesh.rotation.set(0, e.rot, 0);
    p.mesh.scale.set(...e.size);
  }
  for (const [id, p] of proxies) if (!seen.has(id)) { handles.remove(p.mesh); p.line.material.dispose(); proxies.delete(id); if (selected === id) select(null); }
  if (selected && !proxies.get(selected)?.mesh.visible) select(null);
}

/* ---------- the gizmo ---------- */
const tc = new TransformControls(camera, over);
tc.setSize(0.9);
scene.add(tc.getHelper());
let mode = "translate";
const can = (id, what) => { const p = proxies.get(id); return !!p && p.e.can.includes(what); };
const WHAT = { translate: "move", rotate: "turn", scale: "size" };
const setMode = (m) => {
  if (selected && !can(selected, WHAT[m])) m = "translate";
  mode = m;
  tc.setMode(m);
  tc.setSpace(m === "translate" ? "world" : "local");
  const flatThing = selected && proxies.get(selected).e.flat;
  const slides = selected && proxies.get(selected).e.slide;   // a thing fixed to a wall: east and west only
  const lifts = selected && proxies.get(selected).e.lift;     // a thing that hangs in the air: up and down too
  tc.showX = m !== "rotate"; tc.showY = m !== "translate" || !!lifts; tc.showZ = (m === "translate" && !slides) || (m === "scale" && !flatThing);
  for (const b of $("ed-modes").children) { b.classList.toggle("on", b.dataset.mode === m); b.disabled = !!selected && !can(selected, WHAT[b.dataset.mode]); }
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
tc.addEventListener("dragging-changed", (ev) => {
  if (ev.value && selected) {
    const m = proxies.get(selected).mesh;
    drag = { id: selected, from: entry(selected), x: m.position.x, y: m.position.y, z: m.position.z, rot: m.rotation.y, s: m.scale.clone() };
  } else if (drag) {
    const moved = proxies.get(drag.id).part;
    drag = null;
    if (stale.size) { for (const n of stale) rebuild(n); stale.clear(); }
    follow(moved);
    syncProxies();
    commit();
  }
});
tc.addEventListener("objectChange", () => {
  if (!drag) return;
  const p = proxies.get(drag.id), m = p.mesh, f = drag.from, lim = (v) => Math.max(0.05, v);
  m.position.y = p.e.lift ? Math.max(0, m.position.y) : drag.y;   // only a thing that hangs in the air is raised or lowered, and never into the ground
  m.scale.set(Math.max(0.02, Math.abs(m.scale.x)), Math.max(0.02, Math.abs(m.scale.y)), Math.max(0.02, Math.abs(m.scale.z)));
  setEntry(drag.id, { dx: f.dx + m.position.x - drag.x, dy: f.dy + m.position.y - drag.y, dz: p.e.slide ? f.dz : f.dz + m.position.z - drag.z, rot: f.rot + wrap(m.rotation.y - drag.rot),
    sx: lim(f.sx * m.scale.x / drag.s.x), sy: lim(f.sy * m.scale.y / drag.s.y), sz: p.e.flat ? 1 : lim(f.sz * m.scale.z / drag.s.z) });
  stale.add(p.part);
});
const stale = new Set();   // parts to build again before the next picture

/* ---------- selecting ---------- */
const fields = { x: $("f-x"), z: $("f-z"), rot: $("f-rot"), w: $("f-w"), h: $("f-h"), d: $("f-d"), y: $("f-y") };
function select(id, look = false) {
  selected = id && proxies.has(id) ? id : null;
  if (selected) tc.attach(proxies.get(selected).mesh); else tc.detach();
  setMode(mode);
  paint();
  showSelected();
  if (selected && look) lookAt(selected);
}
const showSelected = () => {
  const p = selected && proxies.get(selected);
  $("ed-name").textContent = p ? p.e.label : "Nothing selected";
  const changed = clean(layout);
  for (const b of $("ed-list").querySelectorAll("button")) { b.classList.toggle("sel", b.dataset.id === selected); b.classList.toggle("changed", b.dataset.id in changed); }
  const on = { x: p, z: p && !p.e.slide, rot: p && can(selected, "turn"), w: p && can(selected, "size"), h: p && can(selected, "size"), d: p && can(selected, "size") && !p.e.flat, y: p && p.e.lift };
  const val = p ? { x: p.e.x, z: p.e.z, rot: p.e.rot * 180 / Math.PI, w: p.e.size[0], h: p.e.size[1], d: p.e.size[2], y: p.e.y || 0 } : {};
  for (const k in fields) { fields[k].disabled = !on[k]; if (document.activeElement !== fields[k]) fields[k].value = p ? +val[k].toFixed(2) : ""; }
  const copy = !!p && isCopy(selected);
  $("ed-reset").textContent = copy ? "Remove copy" : "Back to original";
  $("ed-reset").title = copy ? "Take this copy away (Delete)" : "Put the selected thing back where the code places it (Delete)";
  $("ed-reset").disabled = !p || !(selected in changed);
  $("ed-copy").disabled = !p || !p.e.copies;
  $("ed-copy").title = p && !p.e.copies ? "This thing can't be copied yet" : "Put a copy of it beside it (Ctrl+D)";
  $("ed-focus").disabled = !p;
  for (const k of NOTE_FIELDS) {
    const box = $(`n-${k}`);
    box.disabled = !p;
    if (document.activeElement !== box) box.value = (p && notes[selected]?.[k]) || "";
  }
  for (const b of $("ed-list").querySelectorAll("button")) b.classList.toggle("noted", b.dataset.id in notes);
};
// a note is kept as it is typed, and becomes a step that Undo can take back once the box is left
for (const k of NOTE_FIELDS) {
  const box = $(`n-${k}`);
  box.addEventListener("input", () => {
    if (!selected) return;
    const n = { ...notes[selected], [k]: box.value };
    if (NOTE_FIELDS.some(f => n[f]?.trim())) notes[selected] = n; else delete notes[selected];
    refresh();
  });
  box.addEventListener("change", () => commit());
}
for (const k in fields) fields[k].addEventListener("change", () => {
  const p = selected && proxies.get(selected), v = parseFloat(fields[k].value);
  if (!p || !Number.isFinite(v)) return showSelected();
  const e = entry(selected), size = (now, was) => Math.max(0.05, now) / was;
  if (k === "x") e.dx += v - p.e.x;
  if (k === "z") e.dz += v - p.e.z;
  if (k === "y") e.dy += Math.max(0, v) - (p.e.y || 0);
  if (k === "rot") e.rot += v * Math.PI / 180 - p.e.rot;
  if (k === "w") e.sx *= size(v, p.e.size[0]);
  if (k === "h") e.sy *= size(v, p.e.size[1]);
  if (k === "d") e.sz *= size(v, p.e.size[2]);
  setEntry(selected, e);
  rebuild(p.part);
  follow(p.part);
  commit();
});

const buildList = () => {
  const list = $("ed-list"), heads = {};
  list.textContent = "";
  const head = (title) => heads[title] || (heads[title] = list.appendChild(Object.assign(document.createElement("section"), { innerHTML: "<div class='g'></div>" })), heads[title].firstChild.textContent = title, heads[title]);
  for (const name in P) for (const e of P[name].editables) {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.id = e.id;
    b.append(e.label, Object.assign(document.createElement("span"), { className: "marks" }));
    b.lastChild.append(Object.assign(document.createElement("i"), { className: "note", textContent: "✎", title: "has a note" }), Object.assign(document.createElement("i"), { className: "dot", textContent: "●", title: "moved, turned, resized or copied" }));
    b.addEventListener("click", () => select(e.id, true));
    b.hidden = !P[name].group.visible;   // only what is there in the scene shown
    head(e.group).append(b);
  }
  for (const sec of list.querySelectorAll("section")) sec.hidden = ![...sec.querySelectorAll("button")].some(b => !b.hidden);
  // parts of the scene that list nothing: there to see, but not to move (yet)
  const fixed = Object.keys(P).filter(n => !P[n].editables.length).map(n => P[n].title);
  if (fixed.length) head("Not editable yet").append(Object.assign(document.createElement("div"), { className: "fixed", textContent: [...new Set(fixed)].join(", ") }));
};

/* ---------- undo, drafts, saving ---------- */
const status = (text, kind = "") => { const s = $("ed-status"); s.textContent = text; s.className = kind; };
const refresh = () => {
  const dirty = workText() !== savedText;
  $("ed-save").disabled = !dirty;
  $("ed-save").textContent = dirty ? "Save changes" : "Saved";
  $("ed-discard").disabled = !dirty;
  $("ed-undo").disabled = at === 0;
  $("ed-redo").disabled = at === history.length - 1;
  try { if (dirty) localStorage.setItem(DRAFT, workText()); else localStorage.removeItem(DRAFT); } catch { /* private window: no drafts */ }
  showSelected();
};
function commit() {
  const text = workText();
  if (text !== history[at]) { history.length = ++at; history.push(text); status(""); }
  refresh();
}
const rebuildAll = () => { for (const n of editableParts()) rebuild(n); };
const jump = (text) => { setWork(text); rebuildAll(); buildList(); select(selected); refresh(); };
const undo = () => { if (at > 0) jump(history[--at]); };
const redo = () => { if (at < history.length - 1) jump(history[++at]); };
const save = async () => {
  const text = workText(), time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), work = JSON.parse(text);
  // each note carries the name the thing has here, so that the file can be read without the editor
  for (const id in work.notes) if (proxies.has(id)) work.notes[id] = { label: proxies.get(id).e.label, ...work.notes[id] };
  $("ed-save").disabled = true;
  try {
    const r = await fetch("save", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(work) });
    if (r.status === 400) return status(await r.text(), "bad"), refresh();
    if (!r.ok) throw new Error(String(r.status));
    savedText = text;
    status(`Saved to layout.js and the notes at ${time}. To put it on the live site, tell Claude: “adopt my map changes”.`, "good");
  } catch {
    // not started through server.mjs (some other local server): hand the files over as downloads instead
    for (const [name, body, type] of [["layout.js", fileText(work.layout), "text/javascript"], ["map-notes.json", notesText(work.notes), "application/json"]]) {
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([body], { type })), download: name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
    savedText = text;
    status("This page wasn't started with start-editor.cmd, so it can't write the files itself. They were downloaded instead: move layout.js into the folder site/game and map-notes.json into the folder docs, replacing the old ones.", "bad");
  }
  refresh();
};
$("ed-save").addEventListener("click", save);
$("ed-undo").addEventListener("click", undo);
$("ed-redo").addEventListener("click", redo);
$("ed-discard").addEventListener("click", () => { setWork(savedText); rebuildAll(); buildList(); select(selected); commit(); status("Back to what is saved. (Undo brings your changes back.)"); });
$("ed-reset").addEventListener("click", () => resetSelected());
const resetSelected = () => {
  if (!selected || !(selected in layout)) return;
  const part = proxies.get(selected).part;
  if (isCopy(selected)) delete notes[selected];   // a copy taken away takes its note with it
  delete layout[selected];
  rebuild(part); follow(part);
  buildList();
  select(selected);
  commit();
};
// a copy: a new entry in layout.js that names the thing it copies. It starts as the selected thing stands (moved, turned and sized
// alike), a little to the east of it, and is selected so that it can be dragged at once. A copy of a copy is one more copy of the original
const copySelected = () => {
  const p = selected && proxies.get(selected);
  if (!p || !p.e.copies) return;
  const of = layout[selected]?.of || selected;
  let n = 1;
  while (`${of}${COPY_MARK}${n}` in layout) n++;
  const id = `${of}${COPY_MARK}${n}`, from = entry(selected);
  layout[id] = { ...from, of, dx: from.dx + p.e.size[0] + COPY_STEP };
  rebuild(p.part); follow(p.part);
  buildList();
  select(id);
  commit();
  status("A copy stands beside it. Drag it where you want it.");
};
$("ed-copy").addEventListener("click", copySelected);
for (const b of $("ed-modes").children) b.addEventListener("click", () => setMode(b.dataset.mode));

/* ---------- the view: a camera that circles a spot on the ground ---------- */
const HIGH_BACK = 2;   // looking at a thing that hangs in the air: this many times its height away, so that it is in the picture
const view = { x: 0, z: 6, dist: 46, az: 0, pol: 1.5 }, POL = [0.02, 1.5], LEVEL = 1.47;   // LEVEL: from here up the view is the game's own, looking along the plain
let topBack = null;
const lookAt = (id) => {
  const e = proxies.get(id).e;
  view.x = e.x; view.z = e.z; view.dist = THREE.MathUtils.clamp(Math.max(...e.size) * 4.5, 14, Math.max(view.dist, 14));
  if (e.y) view.dist = Math.max(view.dist, e.size[2] / 2 + (e.y + e.size[1]) * HIGH_BACK);   // a thing that hangs in the air: far enough back to have it in the picture
};
$("ed-focus").addEventListener("click", () => selected && lookAt(selected));
$("ed-top").addEventListener("click", () => {
  if (topBack) { Object.assign(view, topBack); topBack = null; } else { topBack = { pol: view.pol, dist: view.dist, az: view.az }; view.pol = POL[0]; view.az = 0; view.dist = Math.max(view.dist, 120); }
  $("ed-top").classList.toggle("on", !!topBack);
});
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const hit = (ev) => {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(handles.children.filter(m => m.visible), false)[0];
  return h ? h.object.userData.id : null;
};
let press = null;   // { x, y, button, moved }
over.addEventListener("contextmenu", (ev) => ev.preventDefault());
over.addEventListener("pointerdown", (ev) => {
  over.focus({ preventScroll: true });
  if (tc.dragging || tc.axis) return;   // the gizmo has it
  press = { x: ev.clientX, y: ev.clientY, button: ev.button, moved: 0 };
  over.setPointerCapture(ev.pointerId);
});
over.addEventListener("pointermove", (ev) => {
  if (!press) { if (!tc.dragging) { const h = tc.axis ? null : hit(ev); if (h !== hovered) { hovered = h; paint(); } over.style.cursor = h || tc.axis ? "pointer" : ""; } return; }
  const dx = ev.clientX - press.x, dy = ev.clientY - press.y;
  press.x = ev.clientX; press.y = ev.clientY;
  press.moved += Math.abs(dx) + Math.abs(dy);
  if (press.moved < 4) return;
  over.classList.add("grab");
  if (press.button === 0 && !ev.altKey) {
    // drag the ground: the spot under the mouse roughly stays under it
    const k = view.dist * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / renderer.domElement.clientHeight, kf = k / Math.max(0.3, Math.cos(view.pol));
    view.x += -Math.cos(view.az) * dx * k - Math.sin(view.az) * dy * kf;
    view.z += Math.sin(view.az) * dx * k - Math.cos(view.az) * dy * kf;
  } else {
    view.az -= dx * 0.005;
    view.pol = THREE.MathUtils.clamp(view.pol - dy * 0.005, ...POL);
    if (topBack) { topBack = null; $("ed-top").classList.remove("on"); }
  }
});
const release = (ev) => {
  if (!press) return;
  const p = press;
  press = null;
  over.classList.remove("grab");
  if (p.moved < 4 && p.button === 0 && ev.type === "pointerup") select(hit(ev));
};
over.addEventListener("pointerup", release);
over.addEventListener("pointercancel", release);
over.addEventListener("wheel", (ev) => { ev.preventDefault(); view.dist = THREE.MathUtils.clamp(view.dist * Math.exp(ev.deltaY * 0.0012), 4, 2600); }, { passive: false });

const held = new Set();
addEventListener("keydown", (ev) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  const k = ev.key.toLowerCase();
  if (ev.ctrlKey || ev.metaKey) {
    if (k === "s") { ev.preventDefault(); if (!$("ed-save").disabled) save(); }
    else if (typing) return;
    else if (k === "z" && !ev.shiftKey) { ev.preventDefault(); undo(); }
    else if (k === "y" || (k === "z" && ev.shiftKey)) { ev.preventDefault(); redo(); }
    else if (k === "d") { ev.preventDefault(); copySelected(); }
    return;
  }
  if (ev.key === "Shift") { tc.setTranslationSnap(1); tc.setRotationSnap(Math.PI / 12); tc.setScaleSnap(0.1); }
  if (typing) { if (ev.key === "Escape" || ev.key === "Enter") document.activeElement.blur(); return; }
  if (k === "1") setMode("translate");
  else if (k === "2") setMode("rotate");
  else if (k === "3") setMode("scale");
  else if (k === "f") { if (selected) lookAt(selected); }
  else if (k === "escape") select(null);
  else if (k === "delete" || k === "backspace") resetSelected();
  else if (/^(arrow(up|down|left|right)|[wasd])$/.test(k)) { held.add(k); ev.preventDefault(); }
});
addEventListener("keyup", (ev) => {
  held.delete(ev.key.toLowerCase());
  if (ev.key === "Shift") { tc.setTranslationSnap(null); tc.setRotationSnap(null); tc.setScaleSnap(null); }
});
addEventListener("blur", () => held.clear());

$("ed-night").addEventListener("click", () => { night = night ? 0 : 1; S.night(night); $("ed-night").classList.toggle("on", !!night); });

/* ---------- the scene: which of the game's places is shown (the scene's own list, editorStage.places) ---------- */
const sceneBox = $("ed-scene");
for (const p of S.places) sceneBox.append(Object.assign(document.createElement("option"), { value: p.id, textContent: p.name }));
const showPlace = (id, look = true) => {
  const at = S.show(id);
  S.night(night);   // the room and the plain underneath have a page of their own: paint the hour again over it
  sceneBox.value = id;
  try { localStorage.setItem(PLACE, id); } catch { /* private window: it starts on the plain */ }
  syncProxies();
  buildList();
  showSelected();
  if (look && at) { Object.assign(view, { x: at.x, z: at.z, dist: 22, pol: 0.9 }); topBack = null; $("ed-top").classList.remove("on"); }
};
sceneBox.addEventListener("change", () => { showPlace(sceneBox.value); sceneBox.blur(); });

/* ---------- start ---------- */
S.frame = () => {};   // from here on the scene builds as the editor wants it (a new visitor's map)
rebuildAll();
let firstPlace = "now";
try { firstPlace = localStorage.getItem(PLACE) || "now"; } catch { /* private window */ }
showPlace(S.places.some(p => p.id === firstPlace) ? firstPlace : "now");
setMode("translate");
refresh();
if (workText() !== savedText) status("Picked up your unsaved changes from last time.");
$("hint")?.classList.add("gone");

// the editor's part of a frame: only the lens. Everything the world does by itself is the scene's own code (scene.js, world())
S.frame = (dt) => {
  // keys move the view
  const go = (a, b) => (held.has(a) || held.has(b) ? 1 : 0), fx = go("arrowright", "d") - go("arrowleft", "a"), fz = go("arrowup", "w") - go("arrowdown", "s");
  if (fx || fz) { const sp = view.dist * 0.9 * dt; view.x += (Math.cos(view.az) * fx - Math.sin(view.az) * fz) * sp; view.z += (-Math.sin(view.az) * fx - Math.cos(view.az) * fz) * sp; }
  const sp = Math.sin(view.pol);
  camera.position.set(view.x + view.dist * sp * Math.sin(view.az), Math.max(1.2, view.dist * Math.cos(view.pol)), view.z + view.dist * sp * Math.cos(view.az));
  camera.up.set(0, 1, 0);
  camera.lookAt(view.x, view.pol > LEVEL ? camera.position.y : 0, view.z);
  camera.updateMatrixWorld();
  // nothing sinks away or is cut off near the lens in here
  S.nearClip.constant = 1e9;
  S.look.x = view.x; S.look.z = view.z;
  // the sky's drawing (planet, clouds, stars) is laid out for a lens that looks along the plain: looking down, it would lie across the map
  for (const o of camera.children) o.visible = view.pol > LEVEL;
  // the ceiling of the plain underneath, and the island in the sky: seen from above they would cover the map (the island is
  // shown from above too while it is the thing selected, so that it is seen where it is being moved to)
  const ceiling = S.overhead && S.overhead();
  if (ceiling) for (const o of ceiling.objects) o.visible = camera.position.y < ceiling.y || (!!ceiling.id && ceiling.id === selected);
  if (stale.size) { for (const n of stale) rebuild(n); stale.clear(); showSelected(); }
};
