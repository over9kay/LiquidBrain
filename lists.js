/* Work and Play pages: cards with thumbnails, built from projects.js */
import { projects } from "./projects.js";

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const S = 'stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"';
const f = v => `style="fill:var(--${v})"`;

/* little inked thumbnails, used when a project has no `thumb` image */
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
    <path d="M250 120V40h36v80" ${f("lav-lt")} ${S}/>
  </svg>`,
};

const card = p => {
  const thumb = p.thumb
    ? `<img src="${esc(p.thumb)}" alt="" loading="lazy">`
    : (arts[p.art] || arts.plain)();
  const isGame = p.section === "play";
  const inner = `<div class="art">${thumb}</div><div class="txt"><h2>${esc(p.title)}</h2><p>${esc(p.text || "")}</p>
    ${p.url ? `<span class="play">${isGame ? "Play" : "Open"} ${esc(p.title)}</span>` : ""}<span class="meta">${esc(p.meta || "")}</span></div>`;
  return p.url
    ? `<a class="panel item" href="${esc(p.url)}">${inner}</a>`
    : `<article class="panel item">${inner}</article>`;
};

const list = document.getElementById("list");
const section = list.dataset.section;
const mine = projects.filter(p => (p.section || "work") === section);
list.innerHTML = mine.map(card).join("") +
  `<div class="panel empty"><h2>${section === "play" ? "Next game" : "Next project"}</h2>Being sketched. New things land here first.</div>`;

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();
