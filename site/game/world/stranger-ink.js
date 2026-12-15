/* Pen drawings on moving joints. Curves, outlines and little spots share
   one mesh per joint. The game's pen changes every wash at night. */
import * as THREE from "three";

// The four studies' own paints. Other names refer to the regular page colours.
const PAINT = {
  red: "light-dark(#c8574a, #8f4650)",
  light: "light-dark(#ffdc8c, #ffe6a8)",
  milk: "light-dark(#fdfcfa, #ece6dc)",
  charcoal: "light-dark(#23201d, #15141f)",
  wood: "light-dark(#7d5b3e, #4f3f44)",
  brass: "light-dark(#d9a93f, #e0b455)",
  bronze: "light-dark(#d18a4d, #b88d8f)",
  deep: "light-dark(#5f9f8f, #35667a)",
  bark: "light-dark(#ecdcc4, #6f6a94)",
  void: "light-dark(#15141f, #141830)",
  abyss: "light-dark(#1c2034, #141830)",
  signal: "light-dark(#c8574a, #ec9d86)",
  blue: "light-dark(#3c4f5f, #141933)",
  clayShade: "light-dark(#c96642, #b66c50)",
  accent: "light-dark(#7d5b3e, #ffe6a8)",
  edge: "light-dark(#23201d, #838ab1)",
  shell: "light-dark(#f4ead6, #b88d8f)",
  mineral: "light-dark(#4c7475, #233c54)",
  tarnish: "light-dark(#bd923f, #b59150)",
  fox: "light-dark(#e08f6c, #a97074)",
  foxShade: "light-dark(#d26b5b, #8f4d60)",
  cream: "light-dark(#fdfcfa, #cfc6ba)",
  hatch: "light-dark(#5f686e, #252a43)",
};
const SPACE = 0.000085;    // room in front of one wash for the next, in world units
const SMOOTH = 14;         // pieces of a curved pen stroke
const DEG = Math.PI / 180;

// The outlines in the studies are lines and two kinds of Bézier curve.
// A new move can start another patch of the very same colour.
const trace = d => {
  const commands = d.match(/[MLQCZ]|-?(?:\d+\.?\d*|\.\d+)/g);
  let p, i = 0;
  const paths = [], n = () => Number(commands[i++]);
  while (i < commands.length) {
    switch (commands[i++]) {
      case "M": p = new THREE.Path(); paths.push(p); p.moveTo(n(), n()); break;
      case "L": p.lineTo(n(), n()); break;
      case "Q": p.quadraticCurveTo(n(), n(), n(), n()); break;
      case "C": p.bezierCurveTo(n(), n(), n(), n(), n(), n()); break;
      case "Z": p.closePath(); break;
    }
  }
  return paths.map(p => p.getPoints(SMOOTH));
};
export const path = (d, tone = "none", weight = 1.9, line = "ink") => ({ loops: trace(d), tone, weight, line });
export const pen = (d, weight, line) => path(d, "none", weight, line);
export const wash = (d, tone) => path(d, tone, 0);
export const oval = (x, y, w, h, tone, weight = 1.7, line = "ink") => {
  const n = Math.max(w, h) > 20 ? 64 : 24;
  const loop = Array.from({ length: n }, (_, i) => {
    const a = i * 2 * Math.PI / n;
    return new THREE.Vector2(x + Math.cos(a) * w, y + Math.sin(a) * h);
  });
  return { loops: [[...loop, loop[0]]], tone, weight, line };
};
export const dot = (x, y, r, tone = "ink", weight = 0, line) => oval(x, y, r, r, tone, weight, line);
export const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const at = (x, y, s, parts, degrees = 0, sy = s) => ({
  parts, matrix: new THREE.Matrix3().makeTranslation(x, y)
    .multiply(new THREE.Matrix3().makeRotation(degrees * DEG)).multiply(new THREE.Matrix3().makeScale(s, sy)),
});
export const turn = (x, y, degrees, parts) => at(x, y, 1, at(-x, -y, 1, parts), degrees);
export const spark = (x, y, r, tone = "light") => at(x, y, r / 10,
  wash("M0 -10Q1 -1 6 0Q1 1 0 10Q-1 1 -6 0Q-1 -1 0 -10", tone));
export const planet = (x, y, r) => at(x, y, r / 40, [
  pen("M-77 0C-77 -10 77 -10 77 0", 1.3), dot(0, 0, 40, "peach", 1.6),
  wash("M-38 -11Q-14 -7 39 -8L39.8 -3Q-34 -4 -38 -11M-33 -21Q-13 -21 35 -17Q-16 -23 -33 -21M-39 6Q-15 9 39 7C34.62 25.15 18.27 37.86 -.4 37.62C-19.07 37.38 -35.09 24.26 -39 6", "rose"),
  oval(7, -1, 12, 3.8, "rose", 0), dot(0, 0, 40, "none", 1.6),
  pen("M-77 0C-77 10 77 10 77 0", 1.6), pen("M-68 1L-56 2M-40 3L-30 3.7M-19 4L-4 4.25M14 4L25 3.9M40 3L51 2.4M61 1.7L68 1", .85),
], 9);

// Short diagonal strokes across a shaded fold, trimmed to its edges.
export const hatch = d => {
  const [loop] = trace(d), cuts = [], tilt = Math.tan(34 * DEG);
  const u = loop.map(p => p.x + tilt * p.y);
  for (let x = Math.min(...u); x < Math.max(...u); x += 8.2) {
    const ends = [];
    for (let i = 1; i < loop.length; i++) {
      if ((u[i] < x) === (u[i - 1] < x)) continue;
      ends.push(loop[i - 1].clone().lerp(loop[i], (x - u[i - 1]) / (u[i] - u[i - 1])));
    }
    if (ends.length === 2) cuts.push(ends);
  }
  return { loops: cuts, tone: "none", weight: .77, line: "hatch" };
};

// A strip of ink with a round end. Round sharp joins too, or the long
// lines at the bow and at the ends of the legs taper away to nothing.
const stroke = (loop, radius, vertex, faces) => {
  const closed = loop[0].equals(loop.at(-1)), n = loop.length - Number(closed);
  const normal = (i, j) => {
    const a = loop[i], b = loop[j];
    return new THREE.Vector2(a.y - b.y, b.x - a.x).normalize();
  };
  const pair = (p, m, length = radius) => {
    const x = m.x * length, y = m.y * length;
    const first = vertex(p.x + x, p.y + y);
    vertex(p.x - x, p.y - y);
    return first;
  };
  const cap = p => {
    const first = vertex(p.x + radius, p.y);
    for (let i = 1; i < 8; i++) {
      const a = i * Math.PI / 4;
      const end = vertex(p.x + radius * Math.cos(a), p.y + radius * Math.sin(a));
      if (i > 1) faces.push(first, end - 1, end);
    }
  };
  const before = [], after = [];
  for (let i = 0; i < n; i++) {
    const p = loop[i], prev = normal((i + n - 1) % n, i), next = normal(i, (i + 1) % n);
    const m = prev.clone().add(next).normalize(), cosine = m.dot(next);
    if (cosine < .52 || !closed && (i === 0 || i === n - 1)) {
      before.push(pair(p, prev));
      after.push(pair(p, next));
      cap(p);
    } else {
      const joint = pair(p, m, radius / cosine);
      before.push(joint);
      after.push(joint);
    }
  }
  for (let i = 0; i < loop.length - 1; i++) {
    const a = after[i], b = before[(i + 1) % n];
    faces.push(a, b, b + 1, a, b + 1, a + 1);
  }
};

export const drawing = (kit, group, center, ground, scale) => {
  const root = new THREE.Group();
  root.position.set(-center * scale, ground * scale, 0);
  root.scale.set(scale, -scale, 1);
  group.add(root);
  const mat = kit.pen.hatch(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), { own: true, marks: false });
  const colours = new Map(), v = new THREE.Vector2();
  let depth = 0;
  const colour = name => {
    if (!colours.has(name)) {
      const token = PAINT[name] || name;
      const light = new THREE.Color(kit.token(token, "light")), dark = new THREE.Color(kit.token(token, "dark"));
      const quick = Math.abs(light.getHSL({}).l - dark.getHSL({}).l) > .45;
      colours.set(name, { light, dark, quick });
    }
    return colours.get(name);
  };
  const attach = (node, x, y, parent) => {
    node.position.set(x - (parent.userData.x || 0), y - (parent.userData.y || 0), 0);
    node.userData = { x, y };
    parent.add(node);
    return node;
  };
  const joint = (x, y, parent = root) => attach(new THREE.Group(), x, y, parent);
  const piece = (parts, x = 0, y = 0, parent = root) => {
    const xyz = [], faces = [], day = [], night = [], info = [];
    const paint = (item, matrix) => {
      if (Array.isArray(item)) {
        for (const p of item) paint(p, matrix);
        return;
      }
      if (item.parts) {
        const transform = matrix.clone().multiply(item.matrix);
        paint(item.parts, transform);
        return;
      }
      let dye;
      const vertex = (u, w) => {
        v.set(u, w).applyMatrix3(matrix);
        xyz.push(v.x, v.y, depth);
        day.push(dye.light.r, dye.light.g, dye.light.b);
        night.push(dye.dark.r, dye.dark.g, dye.dark.b);
        info.push(-1e6, -2, dye.quick ? 1 : 0);   // a moving joint has no stone number or sinking front
        return xyz.length / 3 - 1;
      };
      if (item.tone !== "none") {
        depth += SPACE;
        dye = colour(item.tone);
        for (const loop of item.loops) {
          const start = xyz.length / 3;
          for (const p of loop) vertex(p.x, p.y);
          for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(loop.slice(), [])) faces.push(start + a, start + b, start + c);
        }
      }
      if (item.weight) {
        depth += SPACE;
        dye = colour(item.line);
        for (const loop of item.loops) stroke(loop, item.weight / 2, vertex, faces);
      }
    };
    paint(parts, new THREE.Matrix3().makeTranslation(-x, -y));
    const geo = new THREE.BufferGeometry();
    geo.setIndex(faces);
    geo.setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3));
    geo.setAttribute("penDay", new THREE.Float32BufferAttribute(day, 3));
    geo.setAttribute("penNight", new THREE.Float32BufferAttribute(night, 3));
    geo.setAttribute("penInfo", new THREE.Float32BufferAttribute(info, 3));
    geo.setAttribute("penGlow", new THREE.BufferAttribute(new Float32Array(xyz.length / 3), 1));
    geo.setAttribute("penOrigin", geo.getAttribute("position"));
    geo.computeVertexNormals();
    return attach(new THREE.Mesh(geo, mat), x, y, parent);
  };
  return { piece, joint };
};

// Two bends of a piece of cloth, combined in changing amounts. Give every
// vertex the reach of each bend just once. The ink follows its wash.
export const flex = (part, reach) => {
  const p = part.geometry.attributes.position, rest = p.array.slice();
  const bend = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) bend.set(reach(p.getX(i) + part.userData.x, p.getY(i) + part.userData.y), 4 * i);
  return (a, b = 0) => {
    for (let i = 0, j = 0; i < p.array.length; i += 3, j += 4) {
      p.array[i] = rest[i] + a * bend[j] + b * bend[j + 2];
      p.array[i + 1] = rest[i + 1] + a * bend[j + 1] + b * bend[j + 3];
    }
    p.needsUpdate = true;
  };
};

export const ramp = (n, from, to) => THREE.MathUtils.clamp((n - from) / (to - from), 0, 1);
export const wave = (part, from, to, dx, dy, lag = 4, alongY = false) => {
  const bend = flex(part, (x, y) => {
    const q = ramp(alongY ? y : x, from, to);
    const a = q * Math.cos(q * lag), b = q * Math.sin(q * lag);
    return [dx * a, dy * a, dx * b, dy * b];
  });
  return t => bend(Math.sin(t), -Math.cos(t));
};
