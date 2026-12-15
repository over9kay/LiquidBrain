/* The first page. The opening in the stone shows the same plain by night.
   Both skies use the game's colours. All the drawing lives on this page
   and goes away when the walk begins. */

// Measurements are in a drawing 1000 high. The gate has its own origin at
// the threshold, so it can stand beside or below the lettering.
const H = 1000, ARCH = 240, SPRING = -402;
const INK = "#302a2c", SLATE = "#444256", BLUE = "#41516a";
const BONE = "#fff1ce", CHALK = "#fff8e4", GOLD = "#ffda83", RED = "#c84940";
const COOL = "#a8bdc9", SHALE = "#74899d", LEAF = "#3e7472", MINT = "#9bc5a7";
const ANGLE = Math.PI / 180;
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const group = (x, y, scale, body, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${body}</g>`;
const cut = (d, fill, width = 0, stroke = INK) => `<path d="${d}" fill="${fill}"${width ? ` stroke="${stroke}" stroke-width="${width}"` : ""}/>`;
const pen = (d, width = 1.4, stroke = INK) => cut(d, "none", width, stroke);
const dot = (x, y, r, fill, width = 0, stroke = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${width ? ` stroke="${stroke}" stroke-width="${width}"` : ""}/>`;
const glint = (x, y, r, fill = GOLD) => group(x, y, r / 10, cut("M0-10Q1-1 7 0Q1 1 0 10Q-1 1-7 0Q-1-1 0-10Z", fill));
const shade = (d, fill = COOL) => cut(d, fill) + cut(d, "url(#title-lines)");
const between = (lo, hi, t) => lo + (hi - lo) * t;
const random = i => { const u = Math.sin(i * 296.71 + 17) * 11464.17; return u - Math.floor(u); };

const definitions = horizon => `<defs>
  <linearGradient id="title-day" x2="0" y2="1">
    <stop stop-color="var(--sky-top)"/><stop offset=".54" stop-color="var(--sky-mid)"/>
    <stop offset="1" stop-color="var(--sky-low)"/>
  </linearGradient>
  <linearGradient id="title-night" x2="0" y2="1">
    <stop stop-color="#151b38"/><stop offset=".56" stop-color="#37467b"/>
    <stop offset="1" stop-color="#b58a9f"/>
  </linearGradient>
  <pattern id="title-lines" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
    <path d="M1 0V7" stroke="#26263e" stroke-width=".92" opacity=".58"/>
  </pattern>
  <clipPath id="title-globe"><circle r="116"/></clipPath>
  <clipPath id="title-opening"><path d="M-193 2V-400a193 193 0 0 1 386 0V2Z"/></clipPath>
</defs><rect width="100%" height="${horizon}" fill="url(#title-day)"/>`;

// The bands and cloud inside the planet turn with it. The near half of
// the ring crosses its face and reaches out past both jambs of the gate.
const world = () => `<g transform="translate(0 -362) rotate(-17)">
  ${dot(0, 0, 162, "none", 1.45, "#d9957f")}
  ${pen("M-154-66A168 168 0 0 1-32-164M44 162A168 168 0 0 0 157 60", 1.4, GOLD)}
  ${dot(0, 0, 116, "#f5a085")}
  <g clip-path="url(#title-globe)">
    ${cut("M-119-128H118V-9Q40 8-89-17L-119-20Z", "#ffdbab")}
    ${cut("M-119 18Q38 58 122 22L112 84Q6 110-119 33Z", "#de716b")}
    ${cut("M-93 55Q2 103 111 75L76 112L-12 122L-75 87Z", "#af5c72")}
    ${cut("M-120-75Q-11-46 93-72Q-14-42-126-67Z", "#ee9277")}
    ${cut("M-110-36Q-74-22-20-26C27-29 44-21 25-18Q50-13 111-28Q51-7-60-17Q-81-19-110-36", "#ed8c6c")}
    ${cut("M-119-120L-55-120C65-102 103 63-28 122L102 134L149-88L70-126Z", "rgb(169 74 104/.18)")}
    ${pen("M-102-67Q-24-44 32-54M38-55L50-56M-109-38Q-82-24-43-25M20 65Q67 70 107 49", 2.2, BONE)}
    ${pen("M-110 8Q-15 39 104 18M-69 79Q-18 110 57 95M13-73Q62-74 95-84", 1.22, "#af5464")}
  </g>
  ${dot(0, 0, 116, "none", 2.8, BONE)}
  <g class="title-moon">${dot(58, -151, 15, "#a9c5e1", 1.7, CHALK)}
    ${cut("M60-165A14 14 0 0 1 60-137Q76-151 60-165", "#6279a6")}
    ${dot(-159, -28, 4.7, GOLD)}${glint(99, 128, 13, BONE)}
  </g></g>`;

const ring = () => `<g transform="translate(0 -362) rotate(-17)">
  ${cut("M-116-19C-199-18-263-12-263-1C-263 38 258 45 264 1Q264-12 116-18C279-16 319-2 248 16C152 41-146 45-245 16C-321-4-258-18-116-19Z", BONE, 1.5)}
  ${pen("M-116-18C-199-16-242-10-241-3C-236 33 240 30 242-2Q244-11 116-16", 1.85, GOLD)}
  ${pen("M-230 10Q-164 28-68 29M184 22L202 20M-43 45Q48 48 132 38", 1.5, GOLD)}
  ${glint(-219, 17, 15, CHALK)}${glint(179, 25, 10)}${dot(168, 27, 2.4, CHALK)}
</g>`;

const beyond = () => `<g clip-path="url(#title-opening)">
  <rect x="-200" y="-600" width="400" height="602" fill="url(#title-night)"/>
  ${repeat(124, i => dot(between(-193, 193, random(i)), -600 + random(i + 156) * 460, 0.52 + random(i + 33) * 1.55, CHALK))}
  <g class="title-stars">${glint(-71,-527,11)}${glint(-138,-437,8)}${glint(143,-329,9)}${glint(-146,-267,14)}${glint(67,-208,10)}</g>
  ${world()}
  ${cut("M-198-208L-176-223L-134-216L-108-185H-66L-22-160L23-159L58-174L85-175L114-203L136-207L159-246L194-252V12H-198Z", "#62618a", 1.4, "#d6c3df")}
  ${cut("M-164-220L-134-216L-108-185L-85-176H-129ZM158-244L194-251L195-210L135-179Z", "#8981a7")}
  ${cut("M-194-183L-122-176L-88-148L36-150L97-169L147-171L196-207V12H-194Z", "#303253", 1.3, "#e1cde3")}
  ${cut("M-193 5L-5-147L10-147L193 5Z", "#9d8da6")}
  ${cut("M-91 3L-2-147L0-147L-67 3Z", "#c5b9c9")}
  ${pen("M-155-138L-58-140M-64-126L-123-123M66-112L102-111M-93-109L-162-105M-97-128L-86-128M45-138L82-139", 1.5, "#a3a8df")}
  ${repeat(5, i => {
    const k = [1, 0.57, 0.32, 0.18, 0.1][i];
    return [-1, 1].map(s => group(s * 161 * k, -147 + 90 * k, k,
      cut("M-19 0V-159L9-167L21-159V-2L10 3Z", "#222642", 1.6, "#e5d7d0") +
      cut("M8-165L20-158V-2L8 1Z", "#414569") +
      pen("M-9-147V-110M-9-91V-84M-9-72V-60M-9-52V-36", 2.1, GOLD) + glint(-9, -101, 9))).join("");
  })}
</g>`;

// The same carved slab occurs on both sides. A little turn at each joint,
// some chipped edges and a single sun over the opening.
const carving = () => {
  const edge = (angle, r) => `${Math.round(Math.cos(angle * ANGLE) * r)} ${Math.round(SPRING + Math.sin(angle * ANGLE) * r)}`;
  const voussoirs = repeat(13, i => {
    const a = i * 180 / 13 + 180, b = a + 180 / 13;
    const r = ARCH + [1, 2, 0, 3, 5, 5, 10, 4, 3, 1, 4, 2, 3][i];
    return cut(`M${edge(a, r)}A${r} ${r} 0 0 1 ${edge(b, r)}L${edge(b, 191)}A191 191 0 0 0 ${edge(a, 191)}Z`,
      [BONE, "#f7debb", BONE, "#f7e3bb"][i % 4], 2.2);
  });
  const jamb = [-1, 1].map(s => `<g transform="scale(${s} 1)">
    ${cut("M188-397H241L247-9L188-1Z", BONE, 2.7)}
    ${cut("M191-391L243-390L243-364L213-371L190-363Z", "#d9ad84")}
    ${cut("M214-369L228-368L230-92L217-92Z", "#debc8e", 1.15)}
    ${pen("M198-371L199-88M233-366L235-234M235-218L237-111M216-327L216-212", 1.3, "#967151")}
    ${pen("M189-206L200-206L207-214M207-204L228-204L244-201M194-190L198-192M232-205L235-212L245-214", 1.34)}
    ${cut("M178-412H249V-391L244-385H187L178-394Z", COOL, 2.35)}
    ${cut("M174-417H254V-406L206-405L174-407Z", BONE, 2.4)}
    ${pen("M183-396H212M217-396H233M241-396H245", 1.4)}
    ${cut("M181-96H249V-72L260-64L261-9L178-5Z", "#f7dab3", 2.4)}
    ${cut("M176-99H252L254-87L176-88Z", BONE, 2.4)}
    ${pen("M182-69L246-71M207-59L238-60M188-64V-32", 1.4)}
    ${dot(221, -279, 19, GOLD, 2.25)}
    ${dot(221, -279, 13, BLUE, 1.3)}
    ${glint(221, -279, 12)}
    ${pen("M221-253V-227M223-185V-111M221-312V-349", 1.75)}
    ${dot(221,-317,3, BONE, 1.3)}${dot(222,-242,3, BONE, 1.3)}
  </g>`).join("");
  return shade("M-237-390A240 240 0 0 1 43-642Q274-613 278-401L279-10H245V-401A241 241 0 0 0-237-390Z") +
    pen("M42-642Q274-613 278-401L279-10H240", 3.1) +
    cut("M245-405L278-407M239-215L278-205M243-88L279-85", "none", 2.1) +
    cut("M247-418L285-412L286-392L247-384ZM251-99L282-94L294-76L294-12L251-8Z", SHALE, 2.45) +
    jamb + voussoirs +
    pen("M-231-417A231 231 0 0 1 231-417M-199-417A199 199 0 0 1 199-417", 1.3, "#a6754c") +
    pen("M-210-471L-211-465L-218-458M-124-580L-120-590L-124-596M67-607L74-618L88-617M143-570L152-571L164-581M184-520L190-518L194-508", 1.45) +
    cut("M-61-634L-49-653L-24-655L0-681L24-655L50-654L61-635L20-598L0-573L-21-599Z", "#edb365", 2.7) +
    cut("M-46-639L0-664L44-638L0-588Z", BLUE, 2) +
    dot(0,-631,23,BLUE,1.4,GOLD) + glint(0,-631,24) +
    pen("M-15-603L0-587L18-606M0-657V-666", 1.65) +
    dot(0,-683,6,GOLD,2.1) + pen("M0-689V-711", 2.1) + glint(0,-716,14,INK) +
    ring();
};

// Almond leaves, windblown boughs and the brass drops hanging among them.
const leaf = (x, y, angle, scale, colour) => group(x, y, scale,
  cut("M0 0Q-16-26 1-49Q19-21 0 0Z", colour, 2.2) + pen("M0-2Q3-11 0-34", 1.3), angle);

const leaves = (x, y, scale, start = -80) => group(x, y, scale, repeat(6, i => {
  const k = [0.64, 0.95, 1.14, 0.84, 0.97, 0.73][i];
  return leaf(0, 0, start + i * 30, k, [MINT, LEAF, MINT, "#568985", "#85ac8c", LEAF][i]);
}));

const flower = (x, y, scale) => group(x, y, scale,
  pen("M0 0C-2-26 27-48 17-62Q12-67 9-57M0 0Q-5-51-23-50", 2.05) +
  dot(18,-63,5.7,RED,1.6) + dot(-23,-50,4.55,"#ed8879",1.7) +
  leaf(1,0,66,0.65,MINT) + leaf(0,0,-52,0.68,LEAF));

const ivy = () => {
  const cords = [[-131,-548,62], [-96,-573,82], [-63,-580,44], [152,-503,68]].map(([x,y,d], i) => group(x,y,1,
    pen(`M0-10V${d}`, 1.2, GOLD) + dot(0,d-15,2.5,BONE) +
    group(0,d,1,cut("M0-10L6 0L0 10L-6 0Z", i % 2 ? GOLD : BONE, 1.2)))).join("");
  return cords +
    pen("M-210-92C-144-129-245-163-195-257C-166-314-264-383-200-480C-182-507-226-560-145-581C-97-593-49-584-23-623M-202-480Q-262-435-272-493Q-278-531-254-521Q-240-511-254-507", 8.5) +
    pen("M-210-92C-144-129-245-163-195-257C-166-314-264-383-200-480C-182-507-226-560-145-581C-97-593-49-584-23-623M-202-480Q-262-435-272-493Q-278-531-254-521Q-240-511-254-507", 5.2,LEAF) +
    pen("M-205-99Q-173-121-172-155C-173-175-155-180-154-165M-198-430Q-152-500-133-466Q-120-437-139-433M-181-570Q-199-614-138-627C-76-640-112-679-119-659", 2.65) +
    leaves(-193,-465,0.83,-112) + leaves(-175,-573,1.01,-83) +
    leaves(-191,-251,0.7,-110) + leaves(-242,-466,0.6,-135) +
    leaf(-100,-587,-8,0.74,MINT) + leaf(-67,-594,63,0.58,LEAF) +
    leaf(-191,-129,-34,0.92,MINT) + leaf(-204,-187,56,0.57,LEAF) +
    leaf(-131,-628,29,0.51,LEAF) + leaf(-202,-523,49,0.75,MINT) +
    dot(-136,-432,5.1,RED,1.9) + dot(-120,-660,4.5,RED,1.8) + dot(-155,-164,4.2,RED,1.6) +
    pen("M-257-399C-274-376-249-280-267-267M-253-399Q-241-346-259-330",2.3) +
    dot(-267,-266,5.8,RED,1.8) + leaf(-259,-354,-42,0.65,LEAF) +
    leaves(219,-403,0.92,-92) + leaves(253,-402,0.65,-51) +
    pen("M246-404Q313-323 317-413C320-485 365-467 351-446M234-405C204-364 271-335 227-315Q196-301 202-272", 3.4) +
    dot(351,-446,6.1,RED,2.1) + dot(201,-269,5.5,RED,1.8) +
    leaf(317,-409,-37,0.85,MINT) + leaf(303,-374,68,0.89,LEAF) +
    leaf(248,-340,37,0.71,MINT) + leaf(223,-316,-51,0.66,LEAF) +
    leaves(106,-601,0.76,-90) + flower(134,-584,0.79);
};

// The traveller is seen almost from the back. A little of the opening
// of the hood shows on the side where the rabbit is waiting.
const traveller = () => {
  const scarf = "M18-109C65-97 77-160 140-136Q113-136 106-129Q123-131 130-123C82-140 82-80 19-97Z";
  return shade("M-12 0L42-4L140 3L156 8L132 12L38 8Z","#c6ae88") +
    pen("M-12-47Q-9-26-14 0M12-45L14-24L12 0", 5.35) +
    cut("M-21-99Q-22-79-39-29Q-5-17 42-27Q29-63 21-99Q2-108-21-99Z",CHALK,3.8) +
    cut("M7-96L21-97L39-29L13-25Q23-28 15-55Q9-79 7-96Z",COOL) +
    pen("M-27-36L-16-67M22-71Q25-48 30-38",1.56,BLUE) +
    cut("M-10-126L-12-80H-8L-5-126M13-128L7-82H13L17-126","#a7644d",1.9) +
    cut("M-24-87Q-24-98-14-97L17-96Q28-95 27-85Q26-75 18-75L-14-76Q-23-76-24-87", "#ba825b", 2.95) +
    cut("M-22-87L16-86L21-78L-17-78Z","#784b45") +
    dot(19,-86,10, "#e1b572", 2.7) + pen("M20-80Q10-86 18-91Q25-94 24-86Q21-81 17-86", 1.65) +
    cut("M-17-96L-11-97L-12-76H-18ZM3-96L8-96L7-75H1Z",GOLD,1.9) +
    `<g class="title-scarf">${cut(scarf,RED,3.1)}${pen("M50-103Q73-111 83-123",1.63,"#fcafa0")}</g>` +
    cut("M-22-116Q-30-104-19-100L22-99Q34-105 24-116L19-122Z",RED,3.3) +
    cut("M-22-116Q-31-132-24-146Q-17-161 1-160C24-160 35-133 24-115Q2-106-22-116Z",RED,3.7) +
    cut("M-22-118C-4-114 19-116 18-145L24-131L23-116Q2-109-22-118Z","#9d373e") +
    cut("M27-139Q14-137 14-120Q19-115 25-118Q30-130 27-139", "#472d35",2.5) +
    pen("M-18-145Q-13-152-5-152M-10-105L4-105",1.9,"#f9b37e");
};

const rabbit = () =>
  shade("M-17-2L2-4Q28-1 48 4Q29 7 11 4L-15 2Z","#beb7ad") +
  cut("M-10 0Q-25-3-15-17Q-14-27-21-32L-27-48Q-27-52-23-51Q-20-52-14-34L-13-54Q-7-60-8-34Q-3-32-3-25Q12-22 13-9Q13 1-10 0Z",CHALK,2.7) +
  cut("M-8-23Q-2-26 4-20Q16-9 5-4L-5-2Q4-8-8-23Z",COOL) +
  dot(11,-9,5, CHALK,2) + dot(-17,-27,1.94,INK) + pen("M-24-47L-19-37M-11-49L-11-36",1.7,"#da8c7d");

const steps = () => {
  const stair = repeat(5, i => {
    const x = 186 + i * 18, y = 17 * i, edge = i % 2 ? -28 : 74;
    return cut(`M${-x} ${y-1}h${x*2}l19 8v11h${-38-x*2}v-11Z`, BONE,2.1) +
      shade(`M${-x-18} ${y+7}H${x+18}v10H${-x-18}Z`, "#b3c2c9") +
      pen(`M${-x-18} ${y+7}H${x+18}M${edge} ${y}l-6 7v11M${x-70} ${y+8}l4 4`, 1.45);
  });
  const bases = [-1,1].map(s => `<g transform="scale(${s} 1)">
    ${cut("M168-29L267-30L302-19L342 66L334 84H270L266 68L207 12L166 8Z", BONE,2.65)}
    ${shade("M264-27L301-17L340 66L330 82H307L289 47Z")}
    ${pen("M182-8L279-6M281-17L303 47M301 53L313 82M228-22L256-22M172-3L203-1",1.55)}
    ${leaves(240,-24,1.16,-91)}
    ${flower(265,-15,1.24)}
  </g>`).join("");
  return bases + stair + group(36,58,0.94,rabbit()) + group(-114,111,1.18,traveller());
};

const rock = (x,y,k) => group(x, y, k,
  cut("M-39-3L-32-27L-8-42L22-34L42-3L12 1Z", "#d0d5cd", 2.36) +
  shade("M-8-40L19-33L40-4L16-2Z", COOL) +
  pen("M-25-24L-16-33M-21-8L-13-9M5-26L11-20",1.3));

const gate = () => shade("M-247-2H259L698 115L148 85L-277 74Z","#c8b692") +
  beyond() + carving() + ivy() + steps() +
  rock(-337,74,1.28) + rock(-374,101,0.62) + rock(-292,106,0.24) +
  leaves(-297,84,1.87) + flower(-351,99,1.26) + flower(-258,105,0.93) +
  rock(279,87,1.17) + rock(331,92,0.54) + leaves(343,81,1.66) +
  flower(253,95,1.27) + flower(320,106,0.71) +
  pen("M-382 110L-354 111M-341 117L-319 116M-305 113L-292 114M216 109Q248 106 255 112M275 105L308 107M370 93L401 94",1.77);

// Distant mesas are drawn in two passes, the second a little closer and cooler.
const mesas = (width, y, scale, salt, colours) => {
  const ranges = Math.ceil(width / (scale * 240)) + 1;
  return group(-70,y,scale, repeat(ranges, i => {
    const x = i * 240, underName = width >= 1070 && x * scale < width * 0.46;
    const h = Math.round(30 + random(i + salt) ** 2 * (underName ? 12 : 69)), low = h * 0.62;
    return cut(`M${x-25} 2v-19l41-7 32-${h-26}l49-2 17 10 5 26 61 ${h-low-14} 19 ${low-31} 48 7 4 22Z`, colours[0],1.3,colours[2]) +
      cut(`M${x+97} ${-h}l17 10 5 26 61 ${h-low-14} 19 ${low-31} -66 1 -21 -19Z`,colours[1]);
  }));
};

const cloud = (x, y, k) => group(x, y, k,
  cut("M-169 0Q-151-9-125-9Q-98-27-68-22Q-42-21-25-37Q18-63 55-29Q71-31 86-17Q143-16 169-2Z", "#fffbe5") +
  pen("M-154 0H-96M-73-1H-34M82-1H145M-21 7H76",1.34, "#7ca2a1"));
const birds = () => repeat(4, i => {
  const x = [0, 27, -42, 75][i], y = [0, 22, -9, 29][i];
  return group(x,y,[1,0.78,0.57,0.48][i],cut("M-23-11Q-8-10 0-3Q9-15 23-14Q9-11 0 4Q-9-8-23-11Z", SLATE));
});

// The road loses its edges in the dunes. A few old stones and seed heads
// sit at the two margins of the picture.
const plain = (w, horizon, x, y, k) => {
  const d = H - horizon;
  const tower = (u, v, size) => group(u,v,size,
    cut("M-26 0L-18-138L-6-158L14-164L27-150L31 0Z", "#d0d5c7",1.85,SLATE) +
    shade("M13-161L26-149L30-1H16Z", COOL) +
    pen("M-14-115L-12-138L-4-147M0-120V-85M-7-74L0-82L7-74L0-65ZM0-64V-23",1.37,BLUE));
  return mesas(w,horizon,0.93,15,["#ece6be","#cad0b3","#acaa94"]) +
    mesas(w,horizon,0.57,3,["#c2d0c8","#adc1bf","#8a9d99"]) +
    cut(`M-2 ${horizon-26}Q${w*0.17} ${horizon+18} ${w*0.45} ${horizon-4}T${w+2} ${horizon-16}V1002H-2Z`, "#ecd9ab",1.4,"#87765e") +
    group(0,horizon,1,
      tower(w*0.054,31,0.61) + tower(w*0.08,36,0.45) +
      tower(w*0.34,26,0.275) + tower(w*0.37,17,0.174) +
      tower(w*0.94,15,0.51) + tower(w*0.97,16,0.31)) +
    cut(`M-2 ${horizon-9}Q${w*0.19} ${horizon+75} ${w*0.59} ${horizon+11}Q${w*0.9} ${horizon-12} ${w+2} ${horizon+17}V1002H-2Z`, "var(--ochre)",1.32,"#766959") +
    pen(`M0 ${horizon+10}Q${w*0.19} ${horizon+62} ${w*0.46} ${horizon+32}M${w*0.14} ${horizon+54}q${w*0.14} 21 ${w*0.28} 5`,1.25, "#aa9572") +
    cut(`M0 ${horizon+d*0.62}Q${w*0.17} ${horizon+d*0.29} ${w*0.42} ${horizon+d*0.48}L0 ${horizon+d*0.77}Z`, "#e6ce9f") +
    cut(`M0 ${horizon+d*0.61}Q${w*0.15} ${horizon+d*0.47} ${w*0.42} ${horizon+d*0.48}Q${w*0.12} ${horizon+d*0.65} 0 ${horizon+d*0.86}Z`, "#f8eaca") +
    pen(`M0 ${horizon+d*0.61}Q${w*0.15} ${horizon+d*0.47} ${w*0.42} ${horizon+d*0.48}`,1.55,"#9f815c") +
    cut(`M${x+215*k} ${y+75*k}C${x-50*k} ${y+146*k} ${x-334*k} 921 ${x+82*k} 1000H${x-360*k}Q${x-451*k} ${y+172*k} ${x-217*k} ${y+67*k}Z`, "#fff2d6") +
    repeat(88, i => {
      const px = random(i + 214) * w, py = horizon + 27 + random(i + 63) * (d-21);
      const n = random(i + 77) * 18 + 4;
      return pen(`M${px} ${py}q${n/2} -2 ${n} 0${i%7 ? "" : "m7 1h5"}`, 0.94 + random(i) * 0.6, "#b6a281");
    }) +
    group(w*0.079, horizon+d*0.76, k, leaves(0,0,1.58) + flower(23,2,1.36) + rock(-48,3,0.61) + rock(51,7,0.36)) +
    group(w*0.274, horizon+d*0.47, k, flower(0,0,0.86) + rock(17,1,0.24)) +
    group(w*0.177, horizon+d*0.91, k, flower(0,0,0.59) + rock(-31,5,0.37));
};

const landscape = width => {
  const tall = width <= 1070;
  const x = width * (tall ? 0.506 : 0.723);
  const k = tall ? Math.min(width / 766, 0.616) : Math.min(width / 1440, 0.974);
  const y = tall ? 852 : 782;
  const horizon = y - 110 * k;
  return `<svg class="title-plain" viewBox="0 0 ${width} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    ${definitions(horizon)}
    <g class="title-clouds" opacity=".66">
      ${cloud(width*0.018, tall ? 434 : 214, 0.68)}
      ${cloud(width*0.435, tall ? 503 : 113, 0.54)}
      ${cloud(width*0.976, horizon*0.41, 0.85)}
      ${cloud(width*0.448, horizon*0.73, 0.44)}
      ${cloud(width*0.065, horizon*0.79, 0.35)}
    </g>
    <g class="title-birds">
      ${group(x - k * (tall ? 329 : 352),y - k * 594,k*0.76,birds())}
      ${group(x + k * 348,y - k * 262,k * 0.68,birds())}
    </g>
    ${plain(width,horizon,x,y,k)}
    ${group(x,y,k,gate())}
  </svg>`;
};

// The gilt thread above the name also runs around the button.
const ornament = `<svg class="title-seal" viewBox="-160 -28 320 56" aria-hidden="true">
  ${pen("M-153 0Q-121-2-75 0M-50 0H-29M29 0H50M73 0Q108-1 153 0",1.57)}
  ${dot(-48,0,2.1,INK)}${dot(48,0,2.1,INK)}${dot(-79,0,2.8,INK)}${dot(79,0,2.8,INK)}
  ${glint(-63,0,9,INK)}${glint(63,0,9,INK)}
  ${dot(0,0,19,"none",1.55)}
  ${dot(0,0,13,"#ee966e",1.45)}
  ${cut("M-12 0Q3-2 12-6Q5-16-6-11Q-14-7-12 0",BONE)}
  ${pen("M-12-1C-54 2-17 10 24-3Q37-8 12-6",1.7)}
  ${glint(17,-14,8,INK)}
</svg>`;
const inset = `<svg viewBox="0 0 270 72" preserveAspectRatio="none" aria-hidden="true">
  ${cut("M5 36Q21 27 31 7Q114 4 238 7Q246 23 265 36Q244 50 238 65Q138 67 31 65Q21 47 5 36Z","currentColor",2)}
  ${pen("M26 27Q31 20 34 12Q118 10 234 12Q238 22 245 27M26 45Q32 51 35 60Q139 62 234 60Q237 52 244 45",1.25,GOLD)}
  ${glint(29,36,10)}${glint(241,36,10)}
  ${dot(48,36,2,GOLD)}${dot(222,36,2,GOLD)}
</svg>`;
const directions = `<svg viewBox="0 0 28 28" width="23" height="23" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
  <circle cx="14" cy="14" r="10.9"/><path d="M8.8 20L12 12 20 8l-4 8zM12 12l4 4"/>
</svg>`;

// The gallery and sound links are ordinary page controls. Leave them
// available above the picture, including to a visitor using Tab.
export const makeTitle = ({ returning, begin, restart }) => {
  const page = document.createElement("section");
  page.id = "title-screen";
  page.setAttribute("aria-labelledby","title-name");
  const mark = document.querySelector(".top .mark");
  const name = mark?.textContent;
  if (mark) mark.textContent = "All games";
  page.innerHTML = `<div class="title-picture" aria-hidden="true"></div>
    <div class="title-type">
      ${ornament}
      <h1 id="title-name">Nirodha</h1>
      <button type="button" id="begin">${inset}<span>${returning ? "Continue" : "Begin"}</span></button>
      <div class="title-options">
        ${returning ? `<button type="button" id="title-new">New journey</button><svg aria-hidden="true" width="10" height="16" viewBox="-7 -10 14 20">${glint(0,0,10,INK)}</svg>` : ""}
        <button type="button" id="title-help">${returning ? "" : directions}Controls</button>
      </div>
    </div>
    <dialog aria-labelledby="title-question"></dialog>`;
  document.body.classList.add("on-title");
  document.body.append(page);
  const picture = page.querySelector(".title-picture");
  let drawn = 0;
  const draw = () => {
    const { clientWidth: w, clientHeight: h } = page;
    if (!w || !h) return;
    const width = Math.round(H * w / h);
    if (drawn === width) return;
    picture.innerHTML = landscape(width);
    drawn = width;
  };
  draw();
  const resize = new ResizeObserver(draw);
  resize.observe(page);
  const dialog = page.querySelector("dialog");
  const ask = (question, text, buttons) => {
    dialog.innerHTML = `${ornament}<h2 id="title-question">${question}</h2>${text}<form method="dialog">${buttons}</form>`;
    dialog.returnValue = "";
    dialog.showModal();
  };
  page.querySelector("#title-help").addEventListener("click", () => {
    const touch = matchMedia("(pointer:coarse)").matches;
    ask("Controls", `<dl>
      <dt>Move</dt><dd>${touch ? "Hold and slide a finger." : "Click the ground, or use WASD or the arrow keys."}</dd>
      <dt>Interact</dt><dd>${touch ? "Tap an object or the action button when it appears." : "Click an object, or press E when an action appears."}</dd>
      <dt>Zoom</dt><dd>${touch ? "Pinch with two fingers." : "Scroll or pinch."}</dd>
      </dl>`, `<button>Back</button>`);
  });
  page.querySelector("#title-new")?.addEventListener("click", () => {
    ask("Start a new journey?", "<p>This will replace your saved journey on this device.</p>",
      `<button autofocus>Cancel</button><button value="restart">Start over</button>`);
  });
  dialog.addEventListener("close", () => { if (dialog.returnValue === "restart") restart(); });
  page.querySelector("#begin").addEventListener("click", () => begin());
  return {
    close() {
      resize.disconnect();
      page.remove();
      document.body.classList.remove("on-title");
      if (mark) mark.textContent = name;
    },
  };
};
