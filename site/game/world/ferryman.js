/* The Ferryman. Woven hat, folded lapels and the folds of a paper boat.
   The pole plants in the sand, pivots in both hands and comes free. */
import { at, dot, flex, hatch, many, oval, path, pen, planet, ramp, spark, wash, wave } from "./stranger-ink.js";

const OAR = { pace: 1.52, tilt: .115, lift: 31, x: 630, y: 202 };    // stroke and centre of the grip
const KEEL = { x: 509, y: 500 };                                    // pivot of the hull
const TIP = { x: 470, y: 530 };                                      // tip in the sand

export const ferryman = ({ piece, joint }) => {
  const sailcloth = [
    path("M419 212C383 273 343 290 266 277L299 297Q231 308 167 274Q182 322 287 333Q390 347 456 291Z", "deep", 3),
    wash("M176 283Q282 347 406 286L358 341L207 320Z", "blue"),
    pen("M190 299C283 349 388 302 403 272M279 307L322 308", 2.4, "light"),
  ];
  const robe = [
    path("M506 165Q407 153 371 265C347 341 308 348 272 415L559 433Q509 362 542 288L535 199Z", "blue", 3),
    wash("M452 178Q396 227 402 296L328 379L289 390Q340 331 365 284Q392 203 452 178", "deep"),
    path("M439 184Q477 151 527 191L550 217L529 318Q490 390 388 394Q449 354 456 293Z", "sea-far", 2.6),
    wash("M465 376Q529 313 514 238L547 221L533 311Z", "deep"),
    pen("M432 315Q414 350 367 372M434 322L415 352M535 252Q475 310 488 372", 2.4, "sea-top"),
    path("M451 307L472 294Q525 305 539 286L536 311Q492 329 451 307Z", "brass", 2.1),
    path("M453 304Q388 315 340 402L403 405Q418 350 459 315Z", "clayShade", 2.2),
    pen("M446 312Q403 329 363 402M439 324Q416 341 397 378", 1.65, "light"),
  ];
  const farArm = [
    path("M527 212Q573 245 619 174L646 195Q616 254 611 278L522 284Z", "deep", 2.7),
    path("M599 196L620 168L653 189L632 222Z", "cream", 2.4), pen("M604 191L637 215", 3.3, "brass"),
  ];
  const shoulder = [
    path("M484 167Q410 149 369 223L332 263Q394 282 426 253L409 281Q462 259 490 230L515 202Z", "sea-top", 2.6),
    path("M387 227C378 294 431 356 492 363Q532 277 590 286L567 244C524 269 470 258 450 226", "deep", 2.9),
    wash("M388 234Q409 300 469 320Q507 278 538 266L571 290Q514 315 492 361Q390 340 388 234Z", "blue"),
    path("M539 251L564 240L593 285L561 298Z", "cream", 2.45),
    pen("M548 249L572 293M401 266Q404 319 489 348Q505 316 527 299", 3, "brass"),
    pen("M421 265Q457 300 505 279M440 262Q472 277 490 274M418 290L462 312", 1.6, "sea-top"),
    spark(490, 326, 10),
  ];
  const pole = [
    path("M749 24L764 29L474 526L462 519Z", "bark", 2.9),
    wash("M757 29L762 30L473 524L468 520Z", "wood"),
    path("M739 39L749 20Q761 19 767 29L755 48ZM493 469L507 478L478 529Q465 532 458 519Z", "brass", 2.55),
    many(4, i => pen(`M${705 - 4 * i} ${100 + 7 * i}L${721 - 4 * i} ${109 + 7 * i}`, 2.3, "red")),
    path("M729 74C779 79 778 127 852 91Q814 140 771 111L727 78Z", "red", 2),
    pen("M726 78Q771 128 802 123M742 90Q807 154 866 94", 1.35),
  ];
  const hands = [
    path("M621 174L628 157Q644 151 645 169L655 157Q668 146 681 155Q691 161 684 174L667 196L645 192L638 188Z", "peach", 2.5),
    path("M568 244L578 227L595 229Q602 214 612 221Q632 217 638 234L617 265Q608 279 581 273Z", "peach", 2.4),
    pen("M671 163L663 179M681 166L672 185M659 159L652 175M621 229L609 248M630 232L619 251M612 228L600 244", 1.4),
  ];
  const hair = [
    dot(432, 106, 32, "blue", 2.6), path("M514 107C456 74 395 140 353 110Q373 147 420 146Q376 197 276 160C329 232 427 158 484 194Z", "blue", 2.8),
    pen("M333 181C391 195 443 150 458 146M372 185Q418 171 433 157", 1.55, "lav"),
    path("M428 135C366 149 348 86 274 127Q300 127 316 139Q264 160 219 117C265 184 331 149 349 142L416 158Z", "red", 2.2),
  ];
  const face = [
    path("M465 123L546 111Q534 154 555 166L565 174L548 179L548 194Q523 218 492 190L467 174Z", "peach", 2.5),
    pen("M506 153L537 157M517 163Q526 169 535 163", 2.8, "charcoal"),
    pen("M540 172L549 176M508 165L501 172M513 172L508 176", 1.4, "wood"),
    path("M455 136Q477 149 490 159L488 181Q513 206 540 182L554 193L540 199Q554 210 574 204Q559 221 536 222Q520 244 481 248L490 228Q465 224 464 187Z", "cream", 2.4),
    path("M476 175Q476 277 390 216Q447 238 461 181Z", "cream", 1.7),
    wash("M488 184Q521 226 568 208Q535 232 513 214L523 226L489 244Q511 219 488 184", "lav"),
    pen("M526 192Q548 175 562 194M526 206L542 212M473 196Q478 209 487 212", 1.55),
    dot(476, 166, 10, "peach", 1.8), dot(475, 181, 5.6, "brass", 1.45),
  ];
  const hat = at(476, 114, 1, [
    oval(0, 7, 152, 19, "wood", 2.5),
    path("M-154 6Q-75 -25 -18 -81Q-5 -90 19 -81Q63 -40 154 6Q20 24 -154 6Z", "bark", 2.6),
    wash("M6 -83L20 -82Q68 -37 152 5L40 14Z", "bronze"),
    many(13, i => pen(`M${-17 + i * 2.9} -80Q${-43 + i * 7.7} -30 ${-136 + i * 22} ${6 + Math.sin(i * .27) * 6}`, 1.1, "wood")),
    path("M-129 -4Q-3 10 126 -5L154 6Q7 24 -154 6Z", "light", 2.25),
    path("M-29 -70L-16 -84Q-3 -91 17 -83L30 -70Q4 -65 -29 -70Z", "red", 2.35),
    pen("M-77 -33Q0 -21 75 -33", 1.8, "red"),
  ], 9);
  const hull = [
    path("M74 329L407 385L493 320L589 385L944 299L710 495L301 510Z", "cream", 3.1),
    path("M351 385L486 297L592 385Z", "milk", 2.5),
    path("M486 297L482 384L587 389Z", "lav", 2.35),
    path("M74 329L561 395L302 510Z", "lav-lt", 2.65),
    wash("M76 330L470 410L556 394Z", "lav"),
    path("M302 510L944 299L710 495Z", "cream", 3.1),
    path("M302 510L491 448L710 495Z", "lav", 2.3), hatch("M315 507L492 450L698 494Z"),
    path("M713 495L944 299L839 374L660 466Z", "peach", 2.3),
    pen("M433 478L888 329M233 429L365 448M288 448L322 453", 1.6, "bronze"),
    at(203, 385, .67, planet(0, 0, 38), -2),
    pen("M636 440Q663 449 682 422Q693 443 723 405M647 448Q674 455 692 434M697 438Q717 435 729 420", 2.35, "deep"),
  ];

  const boat = joint(KEEL.x, KEEL.y);
  const hem = wave(piece(sailcloth, 419, 212, boat), 405, 159, -2, 12, 3);
  piece(robe, 432, 222, boat);
  // Only the cuffs follow the grip all the way. Let the sleeves give
  // a little less the closer they come to his shoulders.
  const sleeve = (parts, start, end) => flex(piece(parts, 460, 224, boat), x => {
    const w = ramp(x, start, end);
    return [w, 0, 0, w];
  });
  const upper = sleeve(farArm, 536, 621), lower = sleeve(shoulder, 457, 569);
  const staff = piece([pole, hands], OAR.x, OAR.y, boat);
  const flag = wave(staff, 758, 859, 2, 9);
  const head = joint(475, 184, boat);
  const wind = wave(piece(hair, 432, 106, head), 426, 232, 4, 12);
  const beard = wave(piece(face, 479, 175, head), 182, 249, -4.5, .8, 2.2, true);
  const brim = piece(hat, 476, 114, head);
  piece(hull, KEEL.x, KEEL.y, boat);

  return (t, night, speaking, complete, still) => {
    head.rotation.z = .052 * speaking - .047 * complete;
    if (still) return;
    const phase = t * OAR.pace, swing = Math.sin(phase), a = swing * OAR.tilt;
    const drift = 9 * Math.sin(phase - 1.2), heave = 2.4 * Math.sin(phase * 2);
    boat.position.set(KEEL.x + drift, KEEL.y + heave, 0);
    // Rotate about the hands. On the return stroke alone, lift the tip.
    const lift = Math.max(0, swing) * OAR.lift;
    const x = Math.cos(phase) * 7;
    const y = (TIP.y - OAR.y) * (1 - Math.cos(a)) - (TIP.x - OAR.x) * Math.sin(a) - lift - heave;
    staff.position.set(OAR.x - KEEL.x + x, OAR.y - KEEL.y + y, 0);
    staff.rotation.z = a;
    upper(x + 27 * a, y + 20 * a);
    lower(x - 43 * a, y - 25 * a);
    head.rotation.z += -.24 * a + speaking * .037 * Math.sin(3.9 * t);
    brim.rotation.z = -.15 * a;
    wind(2.07 * t);
    beard(t * 2.27 + .15);
    hem(t * 1.89);
    flag(t * 2.91);
  };
};
