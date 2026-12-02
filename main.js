{
/* ------------------------------------------------------------------
   YOUR CONTENT — edit these two lists to update the site.
   art: "smoke" | "space" | "canal" | "plain"  (little inked thumbnail)
   size: "w-4" (wide), "w-3" (half), "w-2" (narrow) — a row adds up to 6
------------------------------------------------------------------- */
const projects = [
  { title: "Heavy Smoke", text: "A noir stealth game. Rain, lamplight and long shadows — you stay unseen or you don't get out.", meta: "In planning", art: "smoke", size: "w-4" },
  { title: "Untitled space sim", text: "A VR flight through several solar systems, built at the scale of real distances.", meta: "Early concept", art: "space", size: "w-2" },
];

const games = [
  { title: "Canal Drift", text: "Steer a little boat down a narrow canal and slip between the mooring poles.", meta: "Keyboard or touch · about a minute", url: "games/canal-drift/", art: "canal", size: "w-4" },
];

/* ------------------------------------------------------------------ */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const S = 'stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"';
const f = v => `style="fill:var(--${v})"`;

const arts = {
  smoke: () => `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="400" height="200" ${f("lav")}/>
    <rect y="0" width="400" height="120" ${f("lav-lt")}/>
    <path d="M0 120V60h40v-20h30v80M90 120V30h50v90M160 120V70h40V50h30v70M250 120V20h60v100M330 120V80h70v40" ${f("lav")} ${S}/>
    <rect y="120" width="400" height="80" ${f("ochre-dk")} ${S}/>
    <path d="M300 200V105M292 105h16" fill="none" ${S}/><circle cx="300" cy="100" r="5" ${f("peach")} ${S}/>
    <path d="M300 100 L230 200 L370 200Z" style="fill:var(--peach);opacity:.45"/>
    <path d="M30 140l-6 14M80 135l-6 14M140 145l-6 14M200 132l-6 14M250 150l-6 14M360 138l-6 14" fill="none" ${S}/>
  </svg>`,
  space: () => `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="400" height="200" ${f("lav")}/>
    <circle cx="230" cy="110" r="62" ${f("peach")} ${S}/>
    <path d="M168 110a62 62 0 0 0 124 0" ${f("rose")}/>
    <circle cx="230" cy="110" r="62" fill="none" ${S}/>
    <ellipse cx="230" cy="110" rx="120" ry="22" fill="none" ${S}/>
    <circle cx="70" cy="50" r="2" fill="currentColor"/><circle cx="350" cy="40" r="1.6" fill="currentColor"/><circle cx="110" cy="160" r="1.6" fill="currentColor"/><circle cx="370" cy="170" r="2" fill="currentColor"/>
  </svg>`,
  canal: () => `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="400" height="200" ${f("rose")}/>
    <path d="M0 0h150l40 110v90H0Z" ${f("peach")} ${S}/>
    <path d="M400 0H250l-40 110v90h190Z" ${f("lav-lt")} ${S}/>
    <path d="M190 110h20l70 90H120Z" ${f("lav")} ${S}/>
    <path d="M178 175c10-14 34-14 44 0l-22 8Z" ${f("ochre")} ${S}/>
    <path d="M150 120v60M250 120v60" fill="none" ${S}/>
  </svg>`,
  plain: () => `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="400" height="200" ${f("peach")}/><rect y="120" width="400" height="80" ${f("ochre")} ${S}/>
  </svg>`,
};

const card = (p, isGame) => {
  const art = (arts[p.art] || arts.plain)();
  const inner = `<div class="art">${art}</div><div class="txt"><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>
    ${isGame ? `<span class="play">Play ${esc(p.title)}</span>` : ""}<span class="meta">${esc(p.meta || "")}</span></div>`;
  return isGame
    ? `<a class="panel item ${esc(p.size || "w-3")}" href="${esc(p.url)}">${inner}</a>`
    : `<article class="panel item ${esc(p.size || "w-3")}">${inner}</article>`;
};

document.getElementById("projects").innerHTML = projects.length
  ? projects.map(p => card(p, false)).join("")
  : `<div class="panel empty w-4">The first project is on the drawing board.</div>`;

document.getElementById("gamelist").innerHTML =
  games.map(g => card(g, true)).join("") +
  `<div class="panel empty w-2"><h3 style="font-size:24px;margin-bottom:6px">Next game</h3>Being sketched. New games land here first.</div>`;

document.getElementById("year").textContent = new Date().getFullYear();

/* ------------------------------------------------------------------
   HERO — an inked plain at dusk, drawn in code so it stays crisp
------------------------------------------------------------------- */
const scene = document.getElementById("scene");
const VP = [600, 430]; // vanishing point on the horizon
let out = `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--lav-lt)"/>
      <stop offset=".55" style="stop-color:var(--rose)"/>
      <stop offset="1" style="stop-color:var(--peach)"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="430" fill="url(#sky)"/>
  <g style="color:var(--ink)">
  <circle cx="900" cy="170" r="78" style="fill:var(--peach)" ${S}/>
  <path d="M822 170a78 78 0 0 0 156 0" style="fill:var(--rose);opacity:.7"/>
  <circle cx="900" cy="170" r="78" fill="none" ${S}/>
  <ellipse cx="900" cy="176" rx="150" ry="20" transform="rotate(-8 900 176)" fill="none" ${S}/>
  <path d="M420 92h170M470 104h150M960 300h170M1010 312h120" fill="none" ${S} stroke-linecap="round"/>
  <path d="M0 430v-26h70l14-18h90l12 18h120l10-12h60l8 12H520l10-8 40 0 8 8H700l14-20h110l12 20h120l16-30h120l14 30h94v26Z" style="fill:var(--lav)" ${S}/>
  <rect y="430" width="1200" height="270" style="fill:var(--ochre)" ${S}/>`;

// ground lines converging on the horizon
for (const x of [-600, -150, 250, 950, 1350, 1800]) out += `<path d="M${VP[0]} ${VP[1]}L${x} 700" fill="none" ${S} stroke-width="1" opacity=".45"/>`;

// monoliths, far to near so near ones overlap
const scales = [0.06, 0.09, 0.14, 0.21, 0.32, 0.5, 0.78];
const toward = (p, k) => [p[0] + (VP[0] - p[0]) * k, p[1] + (VP[1] - p[1]) * k];
const pt = p => p.map(n => n.toFixed(1)).join(" ");
for (const s of scales) {
  for (const side of [-1, 1]) {
    if (side < 0 && s >= 0.5) continue; // keep the sky open behind the title
    const base = VP[1] + 270 * s, h = 560 * s, w = 110 * s;
    const outer = VP[0] + side * 720 * s;
    const x0 = side < 0 ? outer : outer - w, x1 = x0 + w;
    // inner edge (facing the path) recedes toward the vanishing point
    const ix = side < 0 ? x1 : x0;
    const a = [ix, base], b = [ix, base - h], c = toward(b, 0.14), d = toward(a, 0.14);
    // long shadow falling right
    out += `<path d="M${pt([x0, base])}L${pt([x1, base])}L${pt([x1 + 520 * s, base + 40 * s])}L${pt([x0 + 470 * s, base + 40 * s])}Z" style="fill:var(--ochre-dk);opacity:.75"/>`;
    out += `<path d="M${pt(a)}L${pt(b)}L${pt(c)}L${pt(d)}Z" style="fill:var(${side < 0 ? "--lav" : "--lav-lt"})" ${S}/>`;
    out += `<rect x="${x0.toFixed(1)}" y="${(base - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" style="fill:var(${side < 0 ? "--lav-lt" : "--peach"})" ${S}/>`;
    if (s > 0.3) out += `<path d="M${(x0 + w * 0.2).toFixed(1)} ${(base - h * 0.82).toFixed(1)}v${(h * 0.12).toFixed(1)}M${(x0 + w * 0.2).toFixed(1)} ${(base - h * 0.5).toFixed(1)}v${(h * 0.05).toFixed(1)}" fill="none" ${S}/>`;
  }
}

// the walker and their shadow
out += `<path d="M612 566 L700 574 L700 577 L612 571Z" style="fill:var(--ochre-dk)"/>
  <g ${S} fill="none" stroke-linecap="round">
    <circle cx="612" cy="528" r="4.5" style="fill:var(--paper)"/>
    <path d="M612 533v18M612 551l-5 16M612 551l6 15M612 538l-7 10M612 538l7 9"/>
    <path d="M605 548 l-2 6" />
  </g>
  </g>`;
scene.innerHTML = out;
}
