/* Little Eclipse. Even when its shadow sits up, the sleeping fox never
   opens an eye. Leave a strip of sky between the planet and the brush. */
import * as THREE from "three";
import { dot, flex, path, pen, planet, ramp, spark, turn, wash, wave } from "./stranger-ink.js";

const ORBIT = { x: 551, y: 216, radius: 55 };    // centre of the stars inside the brush
const WAKE = [.36, .86];    // from first dusk to the dark of night

export const eclipse = ({ joint, piece }) => {
  const halo = [
    dot(551, 216, 109, "none", 1.3, "accent"),
    pen("M480 124Q521 93 586 105M664 196Q673 238 653 268", 1.35, "accent"),
    spark(468, 145, 13, "milk"), spark(618, 130, 9, "light"),
    spark(628, 294, 13, "milk"), dot(511, 115, 4, "light", 1.2), dot(656, 245, 3.8, "milk", 1.15),
  ];
  const plume = "M584 430C758 326 725 104 546 83C483 75 447 115 396 108Q430 103 449 79Q418 96 385 85C466 79 458 28 599 41C786 58 927 309 708 469Q646 507 582 477Z";
  const tail = [
    path(plume, "milk", 3.1),
    wash("M585 429C783 295 691 139 618 108Q691 126 733 220Q730 187 718 164C793 258 764 382 659 444Z", "rose"),
    wash("M661 402C746 365 813 254 716 126Q740 145 766 181Q745 113 665 69C836 147 867 368 708 469Q655 501 629 490Z", "foxShade"),
    path("M650 491Q805 401 807 254Q826 378 722 464Q690 489 650 491Z", "cream", 1.7),
    pen("M416 83C490 78 514 12 631 56M460 100Q514 59 576 74M598 79Q634 84 663 106M682 117Q709 138 720 163M744 162Q758 178 763 191", 1.65, "clayShade"),
    pen("M705 404Q782 337 768 234M735 395Q791 320 784 258", 2.4, "light"),
    pen("M636 462Q752 390 746 292", 2.1, "red"),
    spark(764, 301, 17), spark(747, 343, 9), dot(768, 265, 3, "light"),
    pen(plume, 3.1),
  ];
  const body = [
    path("M287 424C343 306 514 297 594 332C748 399 703 528 554 511L324 505Z", "fox", 3.2),
    wash("M527 318C626 351 655 436 567 468L604 431Q562 477 427 486L415 508Q681 538 685 442Q674 341 527 318", "foxShade"),
    pen("M475 346Q532 324 585 349M595 355Q613 362 628 382M525 352Q547 344 578 360", 1.45, "cream"),
    path("M650 461C583 493 600 445 496 447L346 459L462 511C492 520 611 521 650 461Z", "cream", 2.4),
    wash("M579 477Q604 488 645 466Q627 504 554 514L481 513Z", "lav"),
  ];
  const paws = [
    path("M291 464Q234 473 202 492Q180 524 270 514L410 506Q460 499 468 451L356 432Z", "blue", 2.8),
    path("M390 476Q361 498 317 488Q271 476 254 504Q249 526 317 519L414 503L440 472Z", "cream", 2.8),
    pen("M273 516Q277 499 294 500M302 517Q302 504 316 504", 1.7),
  ];
  const ruff = [
    path("M343 322Q427 286 506 334L493 349Q527 339 551 358L527 365Q573 386 585 410L556 407Q562 453 600 461Q562 479 508 465L525 478Q472 507 428 479L430 494Q373 502 354 475Z", "cream", 2.7),
    wash("M382 465Q478 409 458 351Q503 404 473 437L504 419Q493 447 475 453Q523 475 573 458Q550 476 500 463L517 477Q467 499 425 474L429 489Z", "lav"),
    pen("M508 384Q529 388 541 411M489 373L514 389M541 447L526 435", 1.5),
  ];
  const backEar = [
    path("M245 389Q206 312 226 207Q285 238 321 339Z", "foxShade", 3.2),
    wash("M239 250Q262 272 286 334L260 349Q234 300 239 250", "blue"),
    wash("M226 209L249 225L240 224L234 244L224 226Z", "charcoal"),
  ];
  const ear = [
    path("M321 336Q360 235 468 195Q472 276 389 369Z", "fox", 3.35),
    path("M353 338Q389 261 451 219Q439 273 379 354Z", "blue", 2.2),
    wash("M370 348L394 302L385 324L416 287L390 336L390 317Z", "milk"),
    wash("M422 218Q439 208 467 196L462 235L453 221L445 234L446 218Z", "charcoal"),
  ];
  const face = [
    path("M168 449Q202 422 214 379Q236 300 307 320L329 302L325 326Q366 313 389 341L413 338L404 357Q456 375 468 414L445 406Q447 421 471 433Q426 470 370 463L382 478Q285 521 194 476Z", "fox", 3.05),
    wash("M170 450Q204 437 221 409Q247 430 301 422Q343 422 378 380Q376 414 423 425L407 434L451 435Q423 454 356 459L372 478Q286 515 193 473Z", "cream"),
    wash("M334 454Q392 443 423 422L405 434L451 435Q403 461 356 458L372 477Q306 511 220 486Q312 495 340 471L321 470Z", "lav"),
    path("M233 383Q260 414 299 389Q257 430 233 383Z", "charcoal", 1.7, "charcoal"),
    path("M161 447Q173 430 197 447L185 465Q171 465 161 447Z", "charcoal", 2.7),
    pen("M185 464Q196 475 211 466M219 447Q197 437 151 440M218 456Q174 453 138 472M227 461Q179 475 175 484", 1.45, "wood"),
    pen("M239 371Q254 352 274 358M295 360L309 350", 2.6, "light"),
    spark(336, 379, 11), dot(314, 394, 3.2, "light"), dot(354, 365, 2.4, "light"),
  ];
  const shade = [
    path("M550 510C720 495 624 421 775 353Q825 314 808 219L797 189L852 232L886 187L884 246L904 250L954 228Q946 273 897 296Q870 342 893 456L906 491L934 502L933 511L867 511L830 429L846 509Q751 521 550 510Z", "void", 2, "lav"),
    path("M867 263L886 252Q881 265 867 263Z", "light", .9),
  ];
  const gaze = [
    spark(944, 156, 15), pen("M899 210L921 180M930 173L935 166M902 203L905 199", 1.4, "milk"),
  ];
  const fur = [
    pen("M875 325Q866 364 879 396M885 449L896 487", 1.5, "mineral"),
  ];

  const shadow = piece([shade, fur], 629, 514);
  const star = piece(gaze, 944, 156);
  shadow.userData.air = star.userData.air = true;    // the shadow itself casts none
  shadow.position.y = 518;
  const look = flex(shadow, (x, y) => {
    const turn = ramp(y, 443, 306);    // pivot at the throat, feet still on the ground
    return [(330 - y) * turn, (x - 854) * turn];
  });
  const plumeWave = wave(piece(tail), 450, 49, -5, 6, 2.5, true);
  const orbit = piece(halo, ORBIT.x, ORBIT.y);
  const globe = piece(turn(ORBIT.x, ORBIT.y, -26, planet(ORBIT.x, ORBIT.y, ORBIT.radius)), ORBIT.x, ORBIT.y);
  const ribs = piece(body, 555, 508);
  piece(paws);
  const collar = piece(ruff, 450, 471);
  const chin = joint(254, 480);
  const far = piece(backEar, 274, 347, chin);
  const near = piece(ear, 335, 335, chin);
  piece(face, 254, 480, chin);
  return (t, night, speaking, complete, still) => {
    const k = still ? Number(night > .5) : THREE.MathUtils.smoothstep(night, ...WAKE);
    shadow.visible = k > .001;
    shadow.scale.y = k;
    if (shadow.visible) look(-.04 * (1 - k) - speaking * .03 + (.038 + .046 * speaking) * Math.sin(t * 1.72));
    star.visible = k > .94;
    star.scale.setScalar(1 + .14 * speaking + .15 * complete);
    near.rotation.z = -Math.PI / 20;
    if (still) return;

    const breath = Math.sin(t * 1.52), twitch = Math.pow(Math.max(0, Math.sin(t * .81)), 16);
    ribs.scale.y = 1 + .035 * breath;
    collar.scale.y = 1 + .042 * Math.sin(t * 1.52 - .38);
    chin.position.y = 480 - breath * 1.8;
    far.rotation.z = .11 * twitch * Math.sin(12 * t);
    near.rotation.z += .02 * breath - .045 * twitch;
    plumeWave(1.05 * t);
    orbit.rotation.z = .12 * Math.sin(t * .51) + complete * .3;
    globe.rotation.z = .24 * Math.sin(t * .69) + .22 * speaking;
    globe.position.y = ORBIT.y + 4 * Math.sin(t * .91);
    star.scale.multiplyScalar(1 + Math.sin(t * 2.6) * .085);
  };
};
