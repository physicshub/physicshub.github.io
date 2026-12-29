// The neon background of the homepage: one bundle of lines behind every
// section, which changes shape as the page scrolls. It is squared paper under
// the toys, a horizon, the orbits of the logo, the field of a dipole. A shape
// says where point u (0 → 1) of line k goes; between two sections every line
// travels from one shape to the next, and the lights keep running along it.

import { stage } from "./scenes.js";

// The shape behind each section, from top to bottom.
const SCENES = [
  [".ld-hero", "grid"],
  [".ld-story", "horizon"],
  [".ld-wall", "orbits"],
  [".ld-community", "field"],
  [".ld-school", "grid"],
  [".ld-finale", "horizon"],
];
const WIDTH = { grid: 0.8, horizon: 1.3, orbits: 1.2, field: 1 };

// What people read, and the drawings where cyan already means motion: the lines
// go out around these. A new block of text or a new drawing belongs here.
const QUIET = [
  ".ld-hero__hint, .ld-hero__pitch, .ld-hero__free",
  ".ld-story__pin > *",
  ".ld-wall__head > *",
  ".ld-community__copy, .ld-pr__card",
  ".ld-school__pin > *",
  ".ld-finale__copy > *, .ld-finale__canvas",
].join();
const BLUR = 24; // px of the page in one pixel of the mask: its soft edge

const CELL = 48; // px, a square of the paper
const POINTS = 96; // per line
const LEVELS = 24; // of brightness: one stroke each, not one per segment
const TAU = Math.PI * 2;
const { cos, sin, hypot, floor, ceil, max, min } = Math;

const clamp = (x) => min(1, max(0, x));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (x) => x * x * x * (x * (6 * x - 15) + 10);
const rand = (a, b) => a + Math.random() * (b - a);
const wrap = (x, n) => ((x % n) + n) % n;

// The toys bend the paper, and the hero owns them: toybox.js says where they are.
let toys = { canvas: null, list: [] };
let repaint = null;
export function bendWith(canvas, list) {
  toys = { canvas, list };
  repaint?.();
}

/** Draws on `canvas`, fixed behind `root`, which holds the sections. */
export function backdrop(canvas, root) {
  const scenes = SCENES.map(([selector, shape]) => ({
    el: root.querySelector(selector),
    shape,
  }));
  const pointer = { x: -999, y: -999 };
  const comets = Array.from({ length: 6 }, (_, i) => ({ wait: i * 0.9 }));
  const photons = [];
  const mask = document.createElement("canvas").getContext("2d");
  let ctx;
  let w = 0;
  let h = 0;
  let t = 6;
  let shown = null; // which scene is on screen: 1.5 is halfway from 1 to 2
  let dark = true;
  let rgb = "";
  let hot = "";

  /* --- Light ---------------------------------------------------------------- */

  const glowing = (a) => `rgb(${rgb} / ${a})`;
  const core = (a) => `rgb(${hot} / ${a})`;

  /** A neon tube: a wide faint halo, a narrow one, then the wire. */
  const tube = (path, light, width, glow) => {
    const halos = dark
      ? [
          [16, 0.045],
          [7, 0.1],
          [2.6, 0.32],
        ]
      : [
          [7, 0.05],
          [2.6, 0.16],
        ];
    if (glow) {
      for (const [size, a] of halos) {
        ctx.lineWidth = size * width;
        ctx.strokeStyle = glowing(a * light * glow);
        ctx.stroke(path);
      }
    }
    ctx.lineWidth = 1.1 * width;
    ctx.strokeStyle = core((dark ? 0.75 : 0.4) * light);
    ctx.stroke(path);
  };

  /** A light and its trail: at(s) is a point, s from 0 (end) to 1 (head). */
  const tail = (at, n, width, a) => {
    let p = at(0);
    for (let i = 1; i <= n; i++) {
      const q = at(i / n);
      const k = (i / n) ** 2;
      // A closed line is open while it changes shape: don't bridge the gap.
      if (hypot(q[0] - p[0], q[1] - p[1]) < 150) {
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
        if (dark) {
          ctx.lineWidth = width * 5 * k;
          ctx.strokeStyle = glowing(0.12 * a * k);
          ctx.stroke();
        }
        ctx.lineWidth = max(0.5, width * k);
        ctx.strokeStyle = core(0.9 * a * k);
        ctx.stroke();
      }
      p = q;
    }
    const [x, y] = p;
    const r = width * 0.9;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 7);
    g.addColorStop(0, glowing(0.6 * a));
    g.addColorStop(0.25, glowing(0.18 * a));
    g.addColorStop(1, glowing(0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = core(a);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };

  /** Rubs the lines out around QUIET. The mask is tiny: stretched over the page,
      it blurs by itself. */
  const hush = () => {
    mask.canvas.width = ceil(w / BLUR); // also clears it
    mask.canvas.height = ceil(h / BLUR);
    mask.scale(1 / BLUR, 1 / BLUR);
    const boxes = [...root.querySelectorAll(QUIET)]
      .map((el) => [el.getBoundingClientRect(), el])
      .filter(([r]) => r.width && r.bottom > -60 && r.top < h + 60)
      // What fades away, like the tip of the hero, gives its place back.
      .map(([r, el]) => [r, clamp(getComputedStyle(el).opacity / 0.4)]);
    for (const [pad, alpha] of [
      [52, 0.5],
      [28, 1],
    ]) {
      for (const [r, seen] of boxes) {
        mask.globalAlpha = alpha * seen;
        mask.fillRect(
          r.left - pad,
          r.top - pad,
          r.width + 2 * pad,
          r.height + 2 * pad
        );
      }
    }
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 0.95;
    ctx.drawImage(
      mask.canvas,
      0,
      0,
      mask.canvas.width * BLUR,
      mask.canvas.height * BLUR
    );
    ctx.globalAlpha = 1;
  };

  const drawComets = (dt, alpha) => {
    for (const c of comets) {
      if (c.x === undefined) {
        c.wait -= dt;
        if (c.wait > 0 || !dt) continue;
        const angle = rand(0.35, 0.6);
        const v = rand(380, 760);
        c.x = rand(-0.2, 0.85) * w;
        c.y = -60;
        c.vx = cos(angle) * v;
        c.vy = sin(angle) * v;
        c.length = rand(0.25, 0.45); // s
        c.size = rand(1.2, 2.2);
      }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.y > h + 200 || c.x > w + 300) {
        c.x = undefined;
        c.wait = rand(0.4, 3);
        continue;
      }
      tail(
        (s) => [
          c.x - c.vx * c.length * (1 - s),
          c.y - c.vy * c.length * (1 - s),
        ],
        10,
        c.size,
        0.7 * alpha * max(0, 1 - c.y / h)
      );
    }
  };

  /** Lights at constant speed on the paper; at a crossing they may turn. */
  const drawPhotons = (dt, scroll, bend, x0, alpha) => {
    const cols = ceil(w / CELL) + 2;
    const rows = ceil(h / CELL) + 3;
    while (photons.length < Math.round((w * h) / 75000)) {
      photons.push({
        i: floor(rand(0, cols)),
        j: floor(rand(0, rows)),
        d: floor(rand(0, 4)),
        s: Math.random(),
        path: [],
      });
    }
    const ways = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
    for (const p of photons) {
      p.s += dt * 8;
      while (p.s >= 1) {
        p.path.push([p.i, p.j]);
        if (p.path.length > 7) p.path.shift();
        p.i += ways[p.d][0];
        p.j += ways[p.d][1];
        p.s -= 1;
        if (Math.random() < 0.28)
          p.d = (p.d + (Math.random() < 0.5 ? 1 : 3)) % 4;
      }
      if (p.i < -8 || p.i > cols + 6) p.d = p.i < 0 ? 0 : 2;
      const [di, dj] = ways[p.d];
      const track = [...p.path, [p.i, p.j], [p.i + di, p.j + dj]];
      const end = track.length - 2 + p.s;
      const length = min(5, end);
      // The rows repeat, so there are lights at any point of the scroll.
      const shift = floor((p.j - floor(scroll / CELL)) / rows) * rows;
      tail(
        (s) => {
          const u = max(0, end - length * (1 - s));
          const i = min(track.length - 2, floor(u));
          const [a, b] = [track[i], track[i + 1]];
          return bend(
            x0 + mix(a[0], b[0], u - i) * CELL,
            (mix(a[1], b[1], u - i) - shift) * CELL - scroll
          );
        },
        22,
        1.7,
        0.9 * alpha
      );
    }
  };

  /* --- Shapes --------------------------------------------------------------- */

  /** Moves a point towards each toy by the field of a softened mass,
      k R³ d / (d² + R²)^(3/2). Hugely exaggerated; also returns how far. */
  const paper = () => {
    const box = toys.canvas?.getBoundingClientRect();
    const wells =
      box && box.bottom > 0
        ? toys.list.map(({ x, y, r, toy, gone = 0 }) => {
            const k = (0.15 + (0.3 * toy.mass) / (toy.mass + 1)) * (1 - gone);
            const R = 2.2 * r;
            return {
              x: x + box.left,
              y: y + box.top,
              R2: R * R,
              s: k * R ** 3,
            };
          })
        : [];
    return (x, y) => {
      let px = x;
      let py = y;
      for (const well of wells) {
        const dx = well.x - x;
        const dy = well.y - y;
        const q = dx * dx + dy * dy + well.R2;
        const f = well.s / (q * Math.sqrt(q));
        px += dx * f;
        py += dy * f;
      }
      return [px, py, hypot(px - x, py - y)];
    };
  };

  /** at(k, u) → point; lit(k, point) → brightness, 0 for the lines to spare. */
  const shapesAt = (scroll, bend) => {
    const x0 = ((w / 2) % CELL) - CELL;
    const rows = ceil(h / CELL) + 3; // lines 0 … rows - 1, the others are columns
    const n = rows + ceil(w / CELL) + 2;

    // A row leaving one edge comes back at the other, still the same line.
    const top = floor(scroll / CELL) - 1;
    const rowY = (k) => (top + wrap(k - top, rows)) * CELL - scroll;

    // Neighbours share a curve, `m` curves in all; the first of them lights it.
    const curveOf = (k, m) => floor((k * m) / n);
    const first = (curve, m) => ceil((curve * n) / m);
    const leads = (k, m) => k === first(curveOf(k, m), m);

    const R = max(1.5 * w, 1400);
    const low = 74; // px: just under the header, above any text
    const spread = Math.asin((0.6 * w) / R) / 0.6;
    const limb = (x) => {
      const a = (x / w - 0.5) * spread;
      return [w / 2 + R * sin(a), low - R + R * cos(a)];
    };

    const orbit = { x: w * 0.76, y: h * 0.46, a: max(h * 0.78, w * 0.4) };
    const dipole = { x: w * 0.79, y: h * 0.44, size: max(w, h) * 0.1 };
    const turn = -0.45 + 0.1 * sin(t * 0.25) + scroll * 0.0005;
    const [c, s] = [cos(turn), sin(turn)];

    return {
      n, x0, first, orbit, horizon: { R, low },
      shapes: {
        grid: {
          at: (k, u) =>
            k < rows
              ? bend(x0 + u * (w + 2 * CELL), rowY(k))
              : bend(x0 + (k - rows) * CELL, -CELL + u * (h + 2 * CELL)),
          lit(k, [x, y, strain]) {
            const near = max(0, 1 - hypot(x - pointer.x, y - pointer.y) / 230);
            const light = 0.2 + 0.75 * min(1, (strain / 44) ** 1.5 + near * 0.6);
            if (k >= rows) return light;
            const edge = rowY(k) / CELL + 1; // dark where it changes edge
            return light * clamp(edge) * clamp(rows - edge);
          },
        },
        // The rows bend into it, the columns are drawn up into it.
        horizon: {
          at: (k, u) =>
            limb(
              k < rows
                ? (u * 1.2 - 0.1) * w
                : x0 + (k - rows + (u - 0.5) * 0.9) * CELL
            ),
          lit: (k) => (k ? 0 : 1),
        },
        // The logo: x = B cos, y = A sin, three times.
        orbits: {
          at(k, u) {
            const r = 0.28 + scroll * 0.0004 + (curveOf(k, 3) * Math.PI) / 3;
            const x = orbit.a * (5.6 / 14.2) * cos(u * TAU);
            const y = orbit.a * sin(u * TAU);
            return [
              orbit.x + x * cos(r) - y * sin(r),
              orbit.y + x * sin(r) + y * cos(r),
            ];
          },
          lit: (k) => (leads(k, 3) ? 0.55 : 0),
        },
        // The lines of a dipole: r = L sin²θ.
        field: {
          at(k, u) {
            const curve = curveOf(k, 16);
            const th = u * Math.PI;
            const r = dipole.size * 1.5 ** (curve >> 1) * sin(th) ** 2;
            const x = (curve % 2 ? -1 : 1) * r * sin(th);
            const y = -r * cos(th);
            return [dipole.x + x * c - y * s, dipole.y + x * s + y * c];
          },
          lit: (k) => (leads(k, 16) ? 0.72 * 0.8 ** (curveOf(k, 16) >> 1) : 0),
        },
      },
    }; // prettier-ignore
  };

  /* --- A frame -------------------------------------------------------------- */

  /** One step for each border between sections, made while it crosses the screen. */
  const target = () =>
    scenes
      .slice(1)
      .reduce(
        (sum, { el }) =>
          sum + clamp((0.92 * h - el.getBoundingClientRect().top) / (0.7 * h)),
        0
      );

  let elapsed = 0;
  const draw = (view) => {
    // Leaving the page, a last frame may come after the canvas is gone.
    if (!canvas.isConnected) return;
    ({ ctx, w, h } = view);
    const dt = elapsed;
    elapsed = 0;
    dark = document.body.dataset.theme !== "light";
    const accent = getComputedStyle(canvas).color.match(/\d+/g).slice(0, 3);
    rgb = accent.join(" ");
    hot = dark
      ? accent.map((v) => Math.round(mix(+v, 255, 0.75))).join(" ")
      : rgb;
    ctx.globalCompositeOperation = dark ? "lighter" : "source-over";

    if (view.reduced) shown = Math.round(target());
    else shown ??= target();
    const i = min(scenes.length - 1, floor(shown));
    const f = shown - i;
    const from = scenes[i].shape;
    const to = scenes[min(i + 1, scenes.length - 1)].shape;
    const weight = (name) =>
      (from === name ? 1 - f : 0) + (to === name ? f : 0);
    const settled = (name) => clamp(weight(name) * 2 - 1);
    const between = 4 * f * (1 - f);

    const scroll = window.scrollY;
    const bend = paper();
    const { n, x0, first, orbit, horizon, shapes } = shapesAt(scroll, bend);

    const atom = weight("orbits");
    const [a, b] = [shapes[from], shapes[to]];
    const paths = [];
    const lines = [];
    for (let k = 0; k < n; k++) {
      if (!f && from !== "grid" && !a.lit(k)) continue;
      // One line after the other; halfway they turn and sway together.
      const e = smooth(clamp(f * 1.5 - (0.5 * k) / n));
      const mid = 4 * e * (1 - e);
      const [c, s] = [cos(0.4 * mid), sin(0.4 * mid)];
      const pts = [];
      let before = 0;
      for (let q = 0; q <= POINTS; q++) {
        const u = q / POINTS;
        const p0 = e < 1 ? a.at(k, u) : null;
        const p1 = e > 0 ? b.at(k, u) : null;
        const light =
          (p0 ? a.lit(k, p0) * (1 - e) : 0) +
          (p1 ? b.lit(k, p1) * e : 0) +
          0.2 * mid;
        let p = p0 || p1;
        if (p0 && p1) {
          const wave = 40 * mid * sin(u * 6 + k * 0.12 + t * 1.2);
          const x = mix(p0[0], p1[0], e) - w / 2;
          const y = mix(p0[1], p1[1], e) - h / 2 + wave;
          p = [w / 2 + x * c - y * s, h / 2 + x * s + y * c];
        }
        if (q) {
          const level = Math.round(clamp((light + before) / 2) * (LEVELS - 1));
          if (level) {
            const path = (paths[level] ??= new Path2D());
            path.moveTo(pts[q - 1][0], pts[q - 1][1]);
            path.lineTo(p[0], p[1]);
          }
        }
        before = light;
        pts.push(p);
      }
      lines[k] = pts;
    }
    const width = mix(WIDTH[from], WIDTH[to], f);
    paths.forEach((path, level) => {
      const light = level / (LEVELS - 1);
      tube(path, light, width, clamp((light - 0.24) / 0.25));
    });

    /** A light at u on line k, whatever its shape is now. */
    const ride = (k, u, length, size, alpha, closed) => {
      const pts = lines[k];
      if (!pts || alpha < 0.01) return;
      tail(
        (s) => {
          const v = u - length * (1 - s);
          const at = (closed ? wrap(v, 1) : clamp(v)) * POINTS;
          const q = min(POINTS - 1, floor(at));
          const [o, z] = [pts[q], pts[q + 1]];
          return [mix(o[0], z[0], at - q), mix(o[1], z[1], at - q)];
        },
        30,
        size,
        alpha
      );
    };
    for (let k = 0; k < 3; k++) {
      const u = (t * (0.55 + 0.09 * k) + k * 2.1) / TAU;
      ride(first(k, 3), u, 0.175, 3.4, atom, true);
      ride(first(k, 3), u + 0.5, 0.175, 3.4, atom, true);
    }
    const field = weight("field");
    for (let k = 0; k < 16; k++) {
      const j = k >> 1;
      const lights = j < 3 ? 1 : 2;
      for (let q = 0; q < lights; q++) {
        const u =
          (t * (0.16 / (1 + 0.28 * j)) + q / lights + j * 0.37 + (k % 2) / 2) %
          1;
        const alpha = sin(u * Math.PI) * min(1, 0.95 * 0.8 ** j + 0.25);
        ride(first(k, 16), u, 0.1, 1.8, field * alpha);
      }
    }
    for (let q = 0; q < 14; q++) {
      const u = (t * 0.45 + q * 0.618) % 1;
      ride((q * 11) % n, u, 0.12, 2, between * sin(u * Math.PI));
    }
    if (settled("grid") > 0) drawPhotons(dt, scroll, bend, x0, settled("grid"));
    if (settled("horizon") > 0) drawComets(dt, settled("horizon"));
    hush();

    // The glow has no edges to read through, so it stays behind the text too.
    ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
    const dawn = weight("horizon");
    if (dawn > 0) {
      const { R, low } = horizon;
      const k = dawn * (dark ? 1 : 0.55);
      const g = ctx.createRadialGradient(
        w / 2, low - R, R, w / 2, low - R, R + h * 0.85
      ); // prettier-ignore
      g.addColorStop(0, glowing(0.24 * k));
      g.addColorStop(0.12, glowing(0.13 * k));
      g.addColorStop(0.45, glowing(0.05 * k));
      g.addColorStop(1, glowing(0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.arc(w / 2, low - R, R, 0, TAU, true);
      ctx.fill();
    }
    if (atom > 0) {
      const { x, y, a } = orbit;
      const g = ctx.createRadialGradient(x, y, 0, x, y, a);
      g.addColorStop(0, glowing((dark ? 0.14 : 0.08) * atom));
      g.addColorStop(0.4, glowing((dark ? 0.06 : 0.04) * atom));
      g.addColorStop(1, glowing(0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  };

  const scene = stage(canvas, {
    step(dt) {
      t += dt;
      elapsed = dt;
      // It follows the scroll with a short delay, so a jump is still a journey.
      if (shown !== null) {
        const goal = target();
        shown = mix(shown, goal, 1 - Math.exp(-6 * dt));
        if (Math.abs(goal - shown) < 0.001) shown = goal;
      }
    },
    draw,
    pointer([x, y]) {
      pointer.x = x;
      pointer.y = y;
    },
  });

  // Under reduced motion nothing runs: draw again only when the page moves.
  const still = () => {
    if (scene.view.reduced && scene.view.w) scene.paint();
  };
  repaint = still;
  window.addEventListener("scroll", still, { passive: true });
  root.addEventListener("animationend", still); // the tip is gone

  return () => {
    if (repaint === still) repaint = null;
    window.removeEventListener("scroll", still);
    root.removeEventListener("animationend", still);
    scene.destroy();
  };
}
