/* The Kite Thief. A sail tugging west, a child hanging from its line
   and three streams of cloth and hair carried the other way. */
import { dot, many, at, oval, path, pen, spark, wash, wave } from "./stranger-ink.js";

const KNOT = { x: 243, y: 171 };           // the bridle meets the flying line
const HAND = { x: 492, y: 243, lift: 16 }; // point of support on the leading hand
const GUST = { pace: .87, pull: 25, lift: 26 };   // how far the wind can lift the drawing
const sticks = (d, w) => [pen(d, w + .85), pen(d, w, "charcoal")];

export const thief = ({ piece, joint }) => {
  const ties = [
    path("M115 251C135 385 370 279 373 400Q373 450 330 455Q366 440 359 405C344 303 104 405 115 251Z", "red", 2.4),
    path("M310 237C307 340 522 307 459 412L457 401L447 410Q466 381 447 358C418 325 297 318 310 237Z", "rose", 2.15),
    pen("M350 368C284 300 48 414 105 473Q119 490 157 478M434 349Q474 359 473 391", 1.3),
  ];
  const knots = many(3, i => at(141 + i * 34, 306 + i * 13 - 2 * i * i, 1.04,
    path("M-12 -7Q0 3 12 -7L9 7L0 2L-10 9Z", "light", 1.6), i * 12));
  const canopy = "M89 67Q223 95 421 49L310 253L224 196L110 276Q151 159 89 67Z";
  const sail = [
    path(canopy, "red", 3.1),
    path("M89 67L222 179L421 49Q265 154 89 67Z", "light", 2),
    wash("M92 69Q167 88 232 79L223 169Z", "rose"),
    path("M110 276Q179 182 225 157L309 252L224 196Z", "clayShade", 2.25),
    path("M131 245Q159 188 162 145L204 174Z M250 173L372 110L313 216Z", "peach", 1.85),
    pen("M211 83L222 179M111 275L222 179L309 251M118 109Q250 135 385 87", 1.7),
    pen("M110 114Q129 156 125 202M388 96L318 220M131 251L163 230", 2.5, "milk"),
    path("M155 129Q199 60 286 125Q204 204 155 129Z", "cream", 2.6),
    dot(221, 127, 30, "blue", 2.3), dot(221, 127, 20, "void", 1.5, "brass"), spark(220, 126, 17, "light"),
    path("M181 102L173 76L209 91L222 59L235 92L265 77L253 104Q213 84 181 102Z", "brass", 2.2),
    pen(canopy, 3),
  ];
  const rope = [
    pen("M90 69L202 169L243 171L418 52M310 251L243 171", 1.9),
    dot(243, 171, 4.5, "light", 1.7),
  ];
  const legs = [
    sticks("M665 396L724 449Q744 455 791 450M625 412L641 471L686 523", 8.7),
    pen("M766 446L768 456M667 495L660 502", 3.8, "brass"),
    path("M623 340Q572 367 588 433L647 444L651 417L674 436L722 401Q698 347 653 344Z", "brass", 2.9),
    wash("M678 371Q679 400 645 400L611 426L586 418L589 432L645 443L651 414L674 436L721 400Z", "bronze"),
    pen("M657 375Q629 404 632 419M639 375L606 404M685 387L700 408M648 417L660 394", 1.45),
    pen("M589 421L648 432M670 424L717 393", 4, "light"),
  ];
  const sash = [
    path("M642 350C746 379 784 261 893 322L954 348Q909 346 869 331C788 304 781 429 645 376Z", "red", 2.6),
    path("M673 359C789 340 767 441 924 369L895 394L905 402Q819 433 767 392Q745 373 673 379Z", "rose", 2.25),
    pen("M737 354C814 331 806 271 967 338M711 368Q771 408 796 411", 1.55, "wood"),
    pen("M797 334Q848 302 900 334", 2.7, "light"),
  ];
  const coat = [
    path("M605 268Q625 279 634 314L655 355L598 379L570 297L518 275L532 250Z", "deep", 3),
    path("M601 268Q576 283 519 245L495 258Q503 293 539 305Q570 311 602 297Z", "sea-top", 2.5),
    path("M620 299Q597 334 563 312L537 337Q547 368 597 363Q622 361 646 337", "sea-far", 2.7),
    path("M562 310L548 298L522 320L535 343ZM526 246L516 235L491 249L498 266Z", "blue", 2.5),
    pen("M557 306L532 337M523 242L495 258", 3.6, "light"),
    path("M493 256Q478 252 478 241Q478 235 490 235Q493 226 502 233L512 240Z M529 317Q511 314 515 303L521 299Q518 287 534 294L543 305Z", "peach", 2.5),
    pen("M532 275L555 287M555 331Q578 347 601 341M596 308L607 311M484 238L489 243M521 302L526 306", 1.6),
    path("M584 360Q638 360 650 337L675 357Q644 382 592 383Z", "red", 2.5),
    dot(636, 363, 10, "brass", 2.1), spark(635, 362, 7, "milk"),
  ];
  const stream = [
    path("M619 222C719 134 770 266 870 195Q855 218 844 226Q890 226 919 188C892 274 758 263 732 245Q787 273 828 259C791 307 728 244 666 257Z", "blue", 2.7),
    wash("M659 203C732 167 766 238 850 206Q803 246 752 221Q707 198 659 221Z", "mineral"),
    pen("M686 216C776 218 781 267 881 226M675 228Q713 216 758 247", 1.7, "deep"),
    pen("M710 188C773 180 781 242 892 166M720 200Q803 211 820 194M731 260Q803 306 852 262", 1.4),
  ];
  const head = [
    path("M606 293L600 273Q574 278 565 256L553 253L565 235Q557 195 611 197Q659 203 643 246L627 266L627 288Z", "peach", 2.5),
    path("M576 230Q593 220 614 237L619 266Q647 268 658 231Q663 172 594 175Q572 183 553 230Z", "blue", 2.6),
    path("M571 227Q584 223 593 210Q579 232 565 234M589 223Q612 254 601 278Q620 268 619 239", "blue", 1.8),
    pen("M569 245Q579 248 584 237", 3.6, "charcoal"),
    dot(619, 250, 8, "peach", 2.1), oval(620, 265, 7, 10, "none", 3.5, "brass"),
    path("M551 223C550 149 641 143 662 213Q599 196 551 223Z", "brass", 2.8),
    path("M550 213Q611 188 661 205L668 221Q616 208 545 233Z", "cream", 2.25),
    pen("M564 202Q572 179 593 170M603 164L600 197M625 172Q642 187 643 199", 1.55),
    dot(604, 162, 6.8, "red", 2), dot(640, 209, 9, "red", 1.7),
    path("M605 276Q637 263 651 284L630 303L595 288Z", "red", 2.4),
  ];

  const air = joint(0, 0), kite = joint(KNOT.x, KNOT.y, air);
  const trail = wave(piece([ties, knots], 0, 0, kite), 250, 466, 19, -10, 4.5, true);
  piece([sail, rope], KNOT.x, KNOT.y, kite);
  const child = joint(HAND.x, HAND.y, air);
  const hair = wave(piece(stream, 619, 222, child), 642, 908, 3, 21, 4.9);
  const feet = piece(legs, 650, 388, child);
  const ribbon = wave(piece(sash, 642, 350, child), 648, 947, 4, 24, 5.2);
  piece(coat, 520, 285, child);
  const face = piece(head, 620, 276, child);
  piece(pen("M492 243L530 302M530 302Q549 329 563 312", 2.15), HAND.x, HAND.y, child);
  const length = Math.hypot(HAND.x - KNOT.x, HAND.y - HAND.lift - KNOT.y);
  const string = piece(pen("M0 0L" + length + " 0", 2.1), 0, 0, air);

  return (t, night, speaking, complete, still) => {
    const current = t * GUST.pace;
    const wind = still ? 0 : Math.sin(current) * .74 + Math.sin(current * 1.91) * .26;
    const pull = GUST.pull * (wind + .56 * complete);
    air.position.set(-pull, -GUST.lift * (wind + .44 * complete), 0);
    kite.position.y = KNOT.y - .54 * pull;
    kite.rotation.z = .087 * wind - .043 * speaking;
    child.position.y = HAND.y - HAND.lift + (still ? 0 : 7 * Math.sin(current - .67));
    child.rotation.z = -.072 * wind - .053 * complete;
    face.rotation.z = .074 * speaking + .033 * Math.sin(t * 1.45);
    // Both ends stay tied while the line swings about the bridle.
    const dx = child.position.x - kite.position.x, dy = child.position.y - kite.position.y;
    string.position.copy(kite.position);
    string.rotation.z = Math.atan2(dy, dx);
    const reach = Math.hypot(dx, dy) / length;
    string.scale.set(reach, reach, 1);
    if (still) return;
    feet.rotation.z = .107 * Math.sin(current - 1.06);
    hair(t * 3.25);
    ribbon(t * 2.86 + .47);
    trail(t * 2.71);
    face.rotation.z += .06 * speaking * Math.sin(t * 4.7);
  };
};
