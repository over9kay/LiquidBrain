/* ------------------------------------------------------------------
   MOUNTAIN — the wall at the north end, and its torch.
   Far beyond the last stones stands a mountain wall. From the start it
   is a low shape above the mesas; follow the avenue north and it grows
   until it fills the whole view. In the middle of the wall a blue torch
   flickers, and words in strange letters drift out of the flame.
------------------------------------------------------------------- */
import * as THREE from "three";

export const makeMountain = (kit) => {
  const { scene, camera, stage, flat, tint, inkLine, lines, hash, glowTex, reduceMotion, WORLD } = kit;
  const v3 = new THREE.Vector3();
  const WALL_Z = -WORLD - 6;
  const ridge = [[-2400, 0], [-2400, 60], [-1500, 60], [-1420, 95], [-900, 95], [-840, 120], [-420, 120], [-380, 150], [-120, 150], [-90, 170],
    [160, 170], [190, 148], [520, 148], [570, 118], [1050, 118], [1110, 88], [1650, 88], [1720, 58], [2400, 58], [2400, 0]];
  {
    const wall = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(ridge.map(([x, y]) => new THREE.Vector2(x, y)))), flat("lav"));
    wall.position.z = WALL_Z;
    scene.add(wall);
    const top = [], segs = [];
    for (let i = 1; i < ridge.length - 2; i++) top.push(ridge[i][0], ridge[i][1], WALL_Z + 0.3, ridge[i + 1][0], ridge[i + 1][1], WALL_Z + 0.3);
    // strata and cracks, so the face still reads as rock when you stand right in front of it
    for (let k = 0; k < 38; k++) {
      const x = (hash(k, 7, 1) - 0.5) * 520, y = 3 + hash(k, 7, 2) * 70, len = 3 + hash(k, 7, 3) * 14;
      segs.push(x, y, WALL_Z + 0.3, x + len, y + (hash(k, 7, 4) - 0.5) * 1.5, WALL_Z + 0.3);
    }
    for (let k = 0; k < 24; k++) {
      const x = (hash(k, 9, 1) - 0.5) * 300, y = hash(k, 9, 2) * 40, l = 2 + hash(k, 9, 3) * 7;
      if (Math.abs(x) < 4) continue;
      segs.push(x, y, WALL_Z + 0.3, x + (hash(k, 9, 4) - 0.5) * 2, y + l, WALL_Z + 0.3);
    }
    // the long contour is divided coarsely (see the mesa); the short marks on the face keep their taper and waver
    const rock = inkLine("ink", 1.5, { over: 0, wob: 0.8, breaks: 0.2, opacity: 0.5 });
    scene.add(lines(top, rock, { sub: 0.03 }), lines(segs, rock));
  }

  const torch = (() => {
    const z = WALL_Z + 0.4, g = new THREE.Group();
    g.position.set(0, 0.6, z);
    g.scale.setScalar(2.3); // big enough to read above the walker's head
    scene.add(g);
    // an iron bracket on the rock
    g.add(lines([0, 1.6, 0, 0, 2.7, 0, -0.28, 2.7, 0, 0.28, 2.7, 0, -0.28, 2.7, 0, -0.18, 2.95, 0, 0.28, 2.7, 0, 0.18, 2.95, 0, -0.18, 2.95, 0, 0.18, 2.95, 0, -0.2, 1.6, 0, 0.2, 1.6, 0], inkLine("ink", 2.1, { over: 0.03, wob: 0.6 })));
    const drop = (w, h) => {
      const sh = new THREE.Shape();
      sh.moveTo(0, h); sh.bezierCurveTo(w * 0.4, h * 0.55, w, h * 0.3, w * 0.55, 0.02);
      sh.quadraticCurveTo(0, -0.12, -w * 0.55, 0.02); sh.bezierCurveTo(-w, h * 0.3, -w * 0.4, h * 0.55, 0, h);
      return new THREE.ShapeGeometry(sh, 12);
    };
    const outer = new THREE.Mesh(drop(0.42, 1.05), tint(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), "light-dark(#6f8fd6, #8fb0ff)"));
    const inner = new THREE.Mesh(drop(0.2, 0.55), tint(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false }), "light-dark(#e6eeff, #eef3ff)"));
    const flame = new THREE.Group();
    flame.add(outer, inner);
    inner.position.z = 0.01;
    flame.position.set(0, 2.92, 0.05);
    g.add(flame);
    const glow = new THREE.Sprite(tint(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.4, depthWrite: false }), "#8fb0ff"));
    glow.position.set(0, 3.3, 0.1);
    glow.scale.set(7, 7, 1);
    g.add(glow);
    return { g, flame, outer, inner, glow };
  })();

  // the whispers: words in strange letters drift out of the flame and fade
  const whisperBox = document.createElement("div");
  whisperBox.className = "whispers";
  whisperBox.setAttribute("aria-hidden", "true");
  stage.append(whisperBox);
  const SCRIPTS = [
    "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ",          // runes
    "ⴰⴱⴳⴷⴹⴻⴼⴽⵀⵃⵄⵅⵇⵉⵊⵍⵎⵏⵓⵔⵕⵖⵙⵚⵛⵜⵟⵡⵢⵣ",     // tifinagh
    "აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ",     // georgian
    "աբգդեզէըթժիլխծկհձղճմյնշոչպջռսվտրցւփքօֆ", // armenian
    "αβγδεζηθικλμνξοπρστυφχψω",               // greek
    "אבגדהוזחטיכלמנסעפצקרשת",                 // hebrew
    "ᚁᚂᚃᚄᚅᚆᚇᚈᚉᚊᚋᚌᚍᚎᚏ",                        // ogham
    "ⰀⰁⰂⰃⰄⰅⰆⰇⰈⰉⰊⰋⰌⰍⰎⰏⰐⰑⰒⰓⰔⰕⰖⰗ",              // glagolitic
    "अआइईउऊएऐओऔकखगघचछजझटठडढणतथदधनपफबभमयरलवशसह", // devanagari
  ];
  const whispers = [];
  let nextWhisper = 0;
  const whisper = () => {
    const set = [...SCRIPTS[Math.floor(Math.random() * SCRIPTS.length)]];
    let word = "";
    const n = 2 + Math.floor(Math.random() * 3);
    for (let w = 0; w < n; w++) {
      const len = 2 + Math.floor(Math.random() * 5);
      for (let i = 0; i < len; i++) word += set[Math.floor(Math.random() * set.length)];
      word += " ";
    }
    const el = document.createElement("span");
    el.className = "whisper";
    el.textContent = word.trim();
    whisperBox.append(el);
    const a = Math.random() * Math.PI * 2;
    whispers.push({ el, born: performance.now(), life: 3200 + Math.random() * 1800,
      from: new THREE.Vector3(Math.cos(a) * 0.9, 7.8 + Math.random() * 1.2, WALL_Z + 0.6),
      drift: new THREE.Vector3((Math.random() - 0.5) * 12, 2 + Math.random() * 5, 0) });
  };
  const flicker = (t, now) => {
    const camDist = camera.position.z - WALL_Z;
    // flame: a restless, uneven flicker
    const f = 0.5 + 0.25 * Math.sin(t * 13.1) + 0.15 * Math.sin(t * 23.7 + 1.3) + 0.1 * Math.sin(t * 41.3 + 0.4);
    const still = reduceMotion ? 0.5 : f;
    torch.flame.scale.set(0.9 + still * 0.2, 0.8 + still * 0.45, 1);
    torch.flame.rotation.z = reduceMotion ? 0 : Math.sin(t * 7.3) * 0.06;
    torch.inner.scale.set(1, 0.85 + still * 0.3, 1);
    torch.glow.material.opacity = 0.25 + still * 0.3;
    torch.glow.scale.setScalar(6 + still * 2.2);
    // whispers only when you are close enough to hear them
    const W = stage.clientWidth, H = stage.clientHeight;
    if (camDist < 220 && now > nextWhisper) {
      whisper();
      nextWhisper = now + (reduceMotion ? 2600 : 700 + Math.random() * 1300);
    }
    for (let i = whispers.length - 1; i >= 0; i--) {
      const w = whispers[i], k = (now - w.born) / w.life;
      if (k >= 1 || camDist >= 260) { w.el.remove(); whispers.splice(i, 1); continue; }
      v3.copy(w.from).addScaledVector(w.drift, k).project(camera);
      w.el.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px, ${((1 - v3.y) / 2 * H).toFixed(1)}px) translate(-50%, -50%)`;
      w.el.style.opacity = (Math.min(1, k * 4, (1 - k) * 2.5) * 0.9).toFixed(2);
    }
  };

  return { frame: flicker };   // every frame: the flame and the whispers (t: seconds, now: the clock in ms)
};
