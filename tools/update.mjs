/* Brings this folder up to the newest version of the game before it is started.
   start-game.cmd and editor/start-editor.cmd run it first; `npm run update` runs it alone.

   It only ever moves the folder forward to what is on GitHub's main, and only when
   that is safe. Files you have changed yourself (the map editor's layout.js, say)
   are never overwritten, set aside or thrown away: if the newest version would touch
   one of them, nothing is updated at all, and a line says why. Whatever happens here,
   the game or the editor starts afterwards. */
import { spawnSync } from "node:child_process";
import { REPO } from "./site.mjs";

// the branch on GitHub that holds the newest version, and the only local branch that follows it
const BRANCH = "main";
// how long to wait for GitHub before starting without the update (milliseconds)
const WAIT = 20000;
// how many of the new changes are named in the window, at most
const SHOWN = 8;

// git must never stop and ask for a password in a window nobody is watching
const QUIET = { ...process.env, GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never" };
// the time limit is for asking GitHub only: stopping Git while it writes files would leave the folder half updated
const git = (...args) => {
  const r = spawnSync("git", args, { cwd: REPO, env: QUIET, encoding: "utf8", timeout: args[0] === "fetch" ? WAIT : undefined, windowsHide: true });
  return { ok: r.status === 0, out: (r.stdout || "").trim(), missing: r.error?.code === "ENOENT" };
};
const say = (text) => console.log(`\n${text}`);
const lines = (text) => text.split("\n").map(l => l.trim()).filter(Boolean);

const update = () => {
  const branch = git("symbolic-ref", "--short", "-q", "HEAD");
  if (branch.missing) return say("Not checked for a newer version: Git is not installed on this computer.");
  if (!git("rev-parse", "--is-inside-work-tree").ok) return;   // a copy without Git's history: nothing to update from
  if (branch.out !== BRANCH) return say(`Not updated: this folder is on "${branch.out || "no branch"}", not on ${BRANCH}. Somebody is working on something here.`);

  if (!git("fetch", "--quiet", "origin", BRANCH).ok) return say("Not checked for a newer version: GitHub could not be reached. Starting what is here.");
  const newest = `origin/${BRANCH}`;
  const news = lines(git("log", "--format=%s", `HEAD..${newest}`).out);
  if (!news.length) return say("This is the newest version.");

  // only forward: Git itself refuses this, and changes nothing, when it would touch a file changed here
  if (git("merge", "--ff-only", "--quiet", newest).ok) {
    say(`Updated to the newest version. New since last time:\n${news.slice(0, SHOWN).map(s => `  - ${s}`).join("\n")}${news.length > SHOWN ? `\n  ... and ${news.length - SHOWN} more` : ""}`);
    return;
  }
  const mine = new Set(lines(git("diff", "--name-only", "HEAD").out));
  const both = lines(git("diff", "--name-only", `HEAD...${newest}`).out).filter(f => mine.has(f));
  say(both.length
    ? `Not updated: the newest version changes files you have changed here too:\n${both.map(f => `  - ${f}`).join("\n")}\nYour changes are untouched. Tell Claude in the project: "adopt my map changes", then start again.`
    : "Not updated: this folder holds work that is not on GitHub yet. Nothing was changed. Ask Claude in the project to look at it.");
};

update();
console.log("");
