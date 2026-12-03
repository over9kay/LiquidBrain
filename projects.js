/* ------------------------------------------------------------------
   YOUR PROJECTS — the one list the whole site is built from.

   Every entry becomes a monolith on the homepage (first entry = the big
   stone at the front right, then front left, then the next pair back…)
   and a card on the Work or Play page. Behind the projects' rows the
   avenue runs on as old, empty stones; they move back by themselves
   as you add projects.

   title    name of the project
   section  "play" (browser games, Play page) or "work" (Work page)
   text     one or two sentences for the card
   meta     small line under the card, e.g. "In planning"
   url      the project's page. If set, its monolith glows gold and
            clicking it opens this page. Leave it out and the monolith
            just shows the name.
   thumb    optional thumbnail image, e.g. "thumbs/canal-drift.png"
            (any size, it is cropped to fit). Without it a little inked
            drawing is used instead:
   art      "canal" | "smoke" | "space" | "plain"
   started  when you started it, "YYYY-MM". The older the project, the
            taller its monolith grows (it keeps growing over the years).
   size     how big the project is, 1 (small) to 5 (huge). Bigger
            projects get taller monoliths too.
   stone    optional: put the project on a specific monolith number
            (1 = front right, 2 = front left, 3 = second right, …)
------------------------------------------------------------------- */
export const projects = [
  {
    title: "Canal Drift",
    started: "2026-11",
    size: 1,
    section: "play",
    text: "Steer a little boat down a narrow canal and slip between the mooring poles.",
    meta: "Keyboard or touch · about a minute",
    url: "games/canal-drift/",
    art: "canal",
  },
  {
    title: "Heavy Smoke",
    started: "2026-06",
    size: 3,
    section: "work",
    text: "A noir stealth game. Rain, lamplight and long shadows — you stay unseen or you don't get out.",
    meta: "In planning",
    art: "smoke",
  },
  {
    title: "Untitled space sim",
    started: "2026-09",
    size: 2,
    section: "work",
    text: "A VR flight through several solar systems, built at the scale of real distances.",
    meta: "Early concept",
    art: "space",
  },
];
