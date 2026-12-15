/* The Seamstress. Eight legs and two bone needles. When she bows over
   a stitch the stars above her mask stay exactly where they were. */
import { at, dot, flex, hatch, many, oval, path, pen, ramp, spark, wash, wave } from "./stranger-ink.js";

const EYES = [[-25, 2, 16], [0, -5, 9.5], [-48, -10, 8], [-34, -22, 5.6],
  [-15, -23, 6.1], [12, -18, 4.7], [-23, 29, 5.8], [29, -26, 4.2]];    // position on mask and radius
const SEW = { x: 505, y: 277, angle: 13, pace: 2.28 };   // mask hinge, tilt in degrees and speed of a stitch

// Each pair of bones is measured between its hip, knuckle and planted tip.
const limb = (hx, hy, kx, ky, fx, fy, width, near = false) => {
  const bone = (x, y, a, b, end) => {
    const l = Math.hypot(b - y, a - x), angle = Math.atan2(b - y, a - x) * 180 / Math.PI;
    const d = end ?
      `M-9 -6Q9 -19 57 -11C${l * .56} -4 ${l * .56} -9 ${l} 0Q${l * .66} -1 ${l * .4} 6L68 11L50 20L52 11Q12 16 -9 7Z` :
      `M-7 -13L35 -18L50 -15L78 -27L72 -15Q${l * .74} -16 ${l} -11L${l + 9} 3Q${l * .44} 23 14 15Z`;
    const facet = end ?
      `M-4 -6Q9 -18 57 -10L${l * .74} -4L56 1L18 6Z` :
      `M-3 -11L34 -16L50 -13L74 -24L69 -13L${l} -9L${l - 19} -3L23 3Z`;
    return at(x, y, 1, [
      path(d, "abyss", 2.4, "edge"), wash(facet, near ? "blue" : "mineral"),
      pen(end ? `M10 -10Q30 -13 65 -9L${l * .58} -5` : `M53 -13L${l - 22} -10`, 1.9, near ? "shell" : "lav"),
      end ? pen("M25 -7L30 0M33 -8L38 0M42 -9L46 -2", 1.12, "lav") : pen("M20 -14L22 11M29 -14L31 12", 1.5, "tarnish"),
    ], angle, width);
  };
  return [bone(hx, hy, kx, ky, false), bone(kx, ky, fx, fy, true), at(kx, ky, width, [
    path("M-12 9L-8 -8L3 -21L13 7L3 15Z", "abyss", 2, "edge"),
    wash("M-9 5L-7 -9L2 -18L1 0Z", "shell"), dot(3, 5, 3.8, "signal"),
  ], kx < hx ? -12 : 12)];
};

export const seamstress = ({ joint, piece }) => {
  const far = [
    limb(588, 260, 457, 83, 398, 456, .69), limb(625, 247, 761, 104, 803, 443, .72),
    limb(524, 275, 340, 143, 242, 452, .78), limb(652, 250, 852, 163, 954, 451, .87),
  ];
  const cords = [
    pen("M342 145Q373 207 455 84M458 83Q482 197 520 156M760 107Q801 218 852 164M853 163Q871 253 914 338M286 317Q321 275 340 142", 1.18, "accent"),
    pen("M452 95Q425 142 424 202M838 183Q836 197 840 235M364 160L369 194", 1.05, "tarnish"),
    dot(424, 202, 3, "signal", 1), dot(369, 197, 2.4, "light", 1),
  ];
  // A cut in the carapace opens on a night sky. The ribs curl around it.
  const shell = "M515 255C475 169 518 50 635 50C731 50 774 160 724 248Q692 316 570 313Z";
  const abdomen = [
    path(shell, "abyss", 3.3, "edge"),
    wash("M508 192Q494 77 611 53Q536 90 540 196L520 227Z", "mineral"),
    path("M539 194C524 116 594 65 642 57Q699 76 717 145Q709 104 684 89Q734 201 610 257Q551 229 539 194Z", "void", 1.6, "mineral"),
    many(35, i => {
      const a = i * 2.613, r = Math.sqrt(i) * 13;
      return dot(625 + Math.cos(a) * r, 156 + Math.sin(a) * r, i % 3 * .45 + .7, i % 5 ? "milk" : "light");
    }),
    dot(630, 146, 50, "none", 1.3, "tarnish"), dot(630, 146, 43, "signal", 1.3, "light"),
    dot(641, 138, 39, "void"),
    pen("M557 165Q626 117 699 132M556 170Q617 128 700 133", 1.65, "light"),
    spark(577, 127, 11), spark(677, 177, 7), spark(611, 94, 5),
    path("M501 217Q488 87 601 55Q524 87 534 161L558 148Q529 189 590 223L616 192Q594 248 577 286Z", "blue", 2.3, "edge"),
    wash("M502 209Q499 105 570 71Q514 108 518 179L534 164L525 189L566 229Z", "mineral"),
    path("M602 282C728 240 714 119 691 76C761 128 764 285 625 303L680 253L633 270L680 218L660 227Q700 185 699 146Q672 232 602 282Z", "blue", 2.2, "edge"),
    pen("M512 160Q523 93 578 69M546 179Q553 201 578 213M680 216Q717 169 707 123M698 250Q736 206 730 162", 1.9, "shell"),
    pen("M509 197Q526 132 545 112M515 211Q519 190 535 169M672 267Q727 214 723 173", 1.1, "tarnish"),
    many(5, i => dot(519 + 4 * i, 134 - i * 9, 2.8 - i * .33, "light")),
  ];
  const body = [
    path("M419 262Q442 185 524 213C597 182 710 241 662 313C628 363 520 369 431 318Z", "abyss", 2.6, "edge"),
    many(4, i => at(587 + 26 * i, 287 - i * 4, 1, path("M-10 -25Q38 5 4 49Q17 5 -10 -25Z", "mineral", 1.2, "edge"), i * 6)),
  ];
  const front = [
    limb(491, 276, 289, 213, 269, 510, 1.08, true), limb(598, 306, 712, 181, 703, 510, .99, true),
    limb(532, 308, 385, 192, 389, 487, .83, true), limb(623, 293, 821, 237, 862, 495, 1, true),
  ];
  // Long palps overlap in loose coils below the rigid face.
  const curls = [
    path("M477 313C506 402 414 391 433 442C443 464 481 438 457 427C473 440 443 454 441 433C436 402 526 405 508 317Z", "blue", 2.2, "edge"),
    path("M545 308C568 405 664 389 641 440C627 472 588 433 614 431C595 447 629 455 633 433C638 404 524 398 522 329Z", "mineral", 2.25, "edge"),
    path("M543 308C629 310 600 383 662 352Q656 373 633 374C586 380 603 335 548 350Z", "abyss", 2.2, "edge"),
    path("M518 325C569 367 487 440 546 462Q513 463 510 427C502 390 534 372 492 331Z", "abyss", 2, "edge"),
    path("M455 308C407 354 456 373 416 397Q430 379 416 357Q408 322 453 286Z", "mineral", 2.15, "edge"),
    pen("M486 342C489 398 412 398 438 449M548 341Q565 382 608 397M527 362Q534 386 518 416M566 330Q595 326 610 354", 1.9, "shell"),
    many(5, i => dot(557 + 8 * i, 375 + 6 * i - i * i * .4, 2.7 - i * .23, "light")),
  ];
  const mask = [
    path("M-77 -5Q-81 -80 -34 -92L-39 -67Q-7 -78 2 -114L14 -78L55 -104L50 -58Q81 -68 104 -94Q113 -42 82 -8L106 -14Q95 37 40 56L-51 63Z", "abyss", 2.6, "edge"),
    path("M-70 -12Q-77 -54 -40 -72L-44 -49Q-13 -50 2 -91Q9 -61 0 -43Q29 -54 48 -84Q52 -48 25 -30Q65 -41 90 -73Q85 -25 52 3L35 33L-25 74Q-68 39 -70 -12Z", "shell", 2.8, "edge"),
    wash("M16 -31Q28 -36 38 -43L25 -29Q59 -37 86 -66Q69 -29 47 -14L28 25L-24 72L-15 36L2 -2Z", "lav"),
    hatch("M12 0L42 -15L31 19L-24 65Z"),
    path("M-65 -18Q-49 -36 -25 -33Q9 -37 39 -5Q15 -11 2 24L-22 52L-44 24Q-43 3 -65 -18Z", "abyss", 1.8, "edge"),
    pen("M-56 -27L-42 -34M-26 -45L-22 -29M14 29L24 10M5 -31L25 -54M45 -11L69 -32", 1.6, "mineral"),
    path("M-60 13Q-58 43 -28 66L-32 99Q-53 77 -60 13ZM9 24Q4 58 -12 66L-13 95Q11 69 9 24Z", "milk", 1.75, "edge"),
  ];
  // Polished bone on the feeding limbs ends in two sewing needles.
  const left = [
    path("M450 299C394 322 383 377 357 417L307 504L378 420Q404 354 454 342Q473 324 450 299Z", "abyss", 2.6, "edge"),
    path("M359 413L308 503L378 417L380 394Z", "shell", 1.8, "edge"),
    pen("M442 316Q400 338 379 398", 2.2, "lav"), oval(365, 419, 3.2, 6, "void", 1, "edge"),
  ];
  const right = [
    path("M544 319Q583 353 588 413L532 508L570 414Q551 358 512 351Z", "abyss", 2.6, "edge"),
    path("M569 413L532 508L587 414L579 400Z", "shell", 1.85, "edge"),
    pen("M546 337Q570 369 577 398", 2.2, "lav"), oval(578, 415, 2.9, 6.1, "void", 1, "edge"),
  ];
  const feelers = [
    path("M474 316C488 370 398 384 425 438C391 408 438 362 450 350L445 346L464 320Z", "mineral", 2, "edge"),
    path("M527 318C619 374 541 411 530 441C520 411 597 365 506 345Z", "blue", 2.25, "edge"),
    path("M502 326C469 381 520 425 498 470Q493 482 484 483Q505 468 487 421C475 397 469 359 479 339Z", "abyss", 2.1, "edge"),
    pen("M473 339Q466 367 428 392M518 334Q582 372 547 402M502 424Q512 453 500 467", 1.3, "lav"),
    many(7, j => dot(486 + Math.sin(j * .9) * 3, 369 + j * 8, 2.4 - j * .15, "shell", .65, "abyss")),
    pen("M407 364C393 416 390 443 409 459Q425 474 426 459M520 401C504 503 617 473 633 449", 1.5, "edge"),
  ];
  const silk = [
    pen("M650 320C682 492 493 471 578 415C557 412 477 523 395 474Q359 453 365 420C343 450 349 503 303 511", 3.8, "signal"),
  ];
  const gold = [
    pen("M670 298C683 399 806 408 859 491M681 340Q734 399 787 366Q828 361 846 393", 1.1, "tarnish"),
  ];

  piece([cords, far, abdomen]);
  const chest = piece(body, 555, 249);
  const knees = flex(piece(front), (x, y) => [0, 5 * ramp(y, 487, 265)]);
  const curl = wave(piece(curls), 312, 461, -12, 4, 3, true);
  const feel = wave(piece(feelers), 320, 472, 15, 5, 3.4, true);
  const a = piece(left, 450, 318), b = piece(right, 534, 327);
  const head = joint(SEW.x, SEW.y);
  const onMask = marks => piece(at(SEW.x, SEW.y, 1, marks, SEW.angle), SEW.x, SEW.y, head);
  onMask([mask, EYES.map(([x, y, r]) => [
    dot(x, y, r, "signal", 2.4, "abyss"), dot(x, y, r * .77, "none", .75, "light"),
  ])]);
  const pupils = onMask(EYES.map(([x, y, r]) => [
    oval(x - 1, y, r * .23, r * .9, "void", 0), dot(x - r * .35, y - r * .35, r * .15, "light"),
  ]));
  piece(gold);
  // A length of red silk follows the eye of each needle and falls slack
  // between them. The very last stitch stays pinned to the sand.
  const thread = flex(piece(silk), (x, y) => {
    const l = ramp(Math.hypot(x - 365, y - 420), 105, 10);
    const r = ramp(Math.hypot(x - 578, y - 415), 95, 10);
    return [-4.25 * l, -16.3 * l, 2.2 * r, -14.1 * r];
  });
  return (t, night, speaking, complete, still) => {
    const focus = speaking * (1 - complete * .55);
    head.position.y = SEW.y + 13 * focus;
    head.rotation.z = -.095 * focus;
    if (still) return;
    const rhythm = t * SEW.pace, breath = Math.sin(.93 * t);
    const reach = (.68 + .32 * focus) * (1 - .63 * complete);
    const l = reach * Math.max(0, Math.sin(rhythm)), r = reach * Math.max(0, -Math.sin(rhythm));
    chest.position.y = 249 + breath * 4;
    knees(breath);
    curl(t * 1.8);
    feel(t * 2.38 + .4);
    head.position.y += breath * 5 + focus * Math.sin(t * 4.56) * 3;
    head.rotation.z += .041 * Math.sin(t * 1.19);
    pupils.position.x = .86 * Math.sin(t * 1.29) - focus * .44;
    pupils.position.y = .65 * Math.cos(t * .93) + focus * .35;
    a.scale.set(1 + .05 * l, 1 - .16 * l, 1);
    b.scale.set(1 + .05 * r, 1 - .16 * r, 1);
    thread(l, r);
  };
};
