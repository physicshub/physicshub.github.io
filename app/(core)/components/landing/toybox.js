// The hero of the homepage: things to grab and throw, a headline that gives way
// under them, and a choice of gravity. Rigid discs with impulses, plain canvas,
// no engine and no p5 (see scenes.js for why). Pixels, y down, 240 px = 1 m.

import { stage, text, arrow } from "./scenes.js";
import { bendWith } from "./backdrop.js";
import { TOYS, drawToy } from "./toys.js";

const PX = 240; // pixels per metre
const H = 1 / 240; // substep, s
const ROUNDS = 10; // solver iterations
const FRICTION = 0.45;
const FASTEST = 3400; // px/s: under one radius per substep, so nothing tunnels
const MOST = 20; // toys on screen
const LEAVE = 0.4; // s: how long a toy over that number takes to pop away

// A letter is a key on a damped spring: it moves only up and down.
const LETTER = { mass: 1.2, k: 1100, damping: 18 };

export const WORLDS = [
  { id: "space", name: /* i18n */ "Space", g: 0 },
  { id: "moon", name: /* i18n */ "Moon", g: 1.6 },
  { id: "mars", name: /* i18n */ "Mars", g: 3.7 },
  { id: "earth", name: /* i18n */ "Earth", g: 9.8 },
  { id: "jupiter", name: /* i18n */ "Jupiter", g: 24.8 },
];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Contact of a disc with a box, or null. `n` points from the disc to the box. */
function touch(b, box, y0 = 0) {
  const top = box.top + y0;
  const cx = clamp(b.x, box.left, box.right);
  const cy = clamp(b.y, top, box.bottom);
  const dx = cx - b.x;
  const dy = cy - b.y;
  const d = Math.hypot(dx, dy);
  if (d >= b.r) return null;
  if (d > 0.001) return { nx: dx / d, ny: dy / d, depth: b.r - d };
  // Centre inside the box: leave by the nearest of the top and the two sides.
  const out = [b.y - top, b.x - box.left, box.right - b.x];
  const i = out.indexOf(Math.min(...out));
  return { nx: [0, 1, -1][i], ny: i ? 0 : 1, depth: out[i] + b.r };
}

/** The path of a fast toy, as one tapering shape. */
function streak({ ctx, c }, { trail, r }) {
  const n = trail.length;
  if (n < 3) return;
  const side = (i, s) => {
    const [a, b] = [trail[Math.max(0, i - 1)], trail[Math.min(n - 1, i + 1)]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const k = (s * r * 0.4 * i) / n / (Math.hypot(dx, dy) || 1);
    return [trail[i][0] - dy * k, trail[i][1] + dx * k];
  };
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = c.motion;
  ctx.beginPath();
  for (let i = 0; i < n; i++) ctx.lineTo(...side(i, 1));
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(...side(i, -1));
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * @param canvas   covers the whole hero, above the text, without pointer events
 * @param options  { hero, title, block, floor } — the elements the toys meet.
 *                 Letters are the `[data-letter]` spans inside `title`.
 */
export function toybox(canvas, { hero, title, block, floor }) {
  let g = 9.8;
  let balls = [];
  let leaving = []; // popping away: drawn, but nothing touches them any more
  let letters = [];
  let solids = [];
  let ground = 0;
  let left = 0;
  let width = 0;
  let next = 0;
  let carry = 0;
  let held = null; // { ball, x, y, dx, dy, id }

  /* --- What the page looks like, in canvas pixels --------------------------- */

  const measure = () => {
    const o = canvas.getBoundingClientRect();
    const narrow = o.width < 700;
    const css = getComputedStyle(title);
    const pen = document.createElement("canvas").getContext("2d");
    pen.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    const old = letters;
    letters = [...title.querySelectorAll("[data-letter]")].map((el, i) => {
      const was = old[i]?.el === el ? old[i] : { y: 0, v: 0 };
      const r = el.getBoundingClientRect();
      const ink = pen.measureText(el.textContent);
      const line = ink.fontBoundingBoxAscent + ink.fontBoundingBoxDescent;
      const top = r.top - o.top - was.y;
      const base = top + (r.height - line) / 2 + ink.fontBoundingBoxAscent;
      const x = r.left - o.left;
      return {
        el,
        y: was.y,
        v: was.v,
        shown: null,
        left: x - Math.min(0, ink.actualBoundingBoxLeft),
        right: x + ink.actualBoundingBoxRight,
        top: base - ink.actualBoundingBoxAscent,
        bottom: top + r.height * 1.3,
        // How far it can go down: the side drawn under it (--side in the CSS).
        travel: parseFloat(css.fontSize) * 0.085,
      };
    });
    const b = block.getBoundingClientRect();
    solids = [
      {
        left: narrow ? -999 : b.left - o.left - 8,
        right: narrow ? 9999 : b.right - o.left + 16,
        top: b.top - o.top,
        bottom: b.bottom - o.top + 999,
      },
    ];
    ground = floor.getBoundingClientRect().top - o.top;
    // A gutter too thin for the toys would only trap them.
    left = !narrow && b.left - o.left < 200 ? b.left - o.left - 8 : 0;
    if (width && width !== o.width) {
      for (const ball of balls) ball.x *= o.width / width;
    }
    width = o.width;
  };

  const spawn = (view, x, y) => {
    const toy = TOYS[next++ % TOYS.length];
    const r = toy.r * (view.w < 700 ? 0.6 : clamp(view.w / 1150, 0.85, 1.35));
    if (balls.length >= MOST) {
      const [old] = balls.splice(held?.ball === balls[0] ? 1 : 0, 1);
      if (!view.reduced) leaving.push({ ...old, gone: 0 });
    }
    balls.push({
      toy,
      r,
      x: clamp(x, left + r, view.w - r),
      y,
      vx: (Math.random() - 0.5) * 120,
      vy: 0,
      a: Math.random() * 0.8 - 0.4,
      w: (Math.random() - 0.5) * 4,
      // Real masses go from 60 g to 5 kg; the lightest are padded, or the solver
      // would let a bowling ball sink into a tennis ball.
      m: Math.max(0.3, toy.mass),
      inside: false,
      trail: [],
    });
  };

  const fill = (view) => {
    const n = view.w < 700 ? 6 : 13;
    for (let i = 0; i < n; i++) {
      // One after the other, over the whole width in a scrambled order.
      const x = view.w * (0.1 + (0.84 * ((i * 7) % n)) / (n - 1));
      spawn(view, x, -80 - i * 130);
    }
  };

  /* --- One substep ---------------------------------------------------------- */

  const contacts = (view) => {
    const list = [];
    const add = (a, hit, b, letter, e) => {
      const { nx, ny } = hit;
      const im = 1 / a.m;
      const ib = b ? 1 / b.m : letter ? (ny * ny) / LETTER.mass : 0;
      const vb = b ? b.vx * nx + b.vy * ny : letter ? letter.v * ny : 0;
      const closing = a.vx * nx + a.vy * ny - vb;
      list.push({
        a, b, letter, nx, ny, depth: hit.depth,
        bounce: closing > 70 ? e * closing : 0,
        kn: 1 / (im + ib),
        // A disc also turns: its rim is three times as easy to move.
        kt: 1 / (3 * im + (b ? 3 / b.m : 0)),
        jn: 0,
        jt: 0,
      }); // prettier-ignore
    };
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      const e = a.toy.bounce;
      const wall = (nx, ny, depth) =>
        depth > 0 && add(a, { nx, ny, depth }, null, null, e);
      wall(0, 1, a.y + a.r - ground);
      wall(-1, 0, left + a.r - a.x);
      wall(1, 0, a.x + a.r - view.w);
      if (a.y > a.r) a.inside = true;
      if (a.inside) wall(0, -1, a.r - a.y);
      for (const s of solids) {
        const hit = touch(a, s);
        if (hit) add(a, hit, null, null, e);
      }
      for (const l of letters) {
        const hit = touch(a, l, l.y);
        if (hit) add(a, hit, null, l, e);
      }
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const depth = a.r + b.r - d;
        if (depth > 0) {
          add(a, { nx: dx / d, ny: dy / d, depth }, b, null, Math.min(e, b.toy.bounce)); // prettier-ignore
        }
      }
    }
    return list;
  };

  const push = (c, jx, jy, spin) => {
    const { a, b, letter } = c;
    a.vx -= jx / a.m;
    a.vy -= jy / a.m;
    a.w -= (2 * spin) / (a.m * a.r);
    if (b) {
      b.vx += jx / b.m;
      b.vy += jy / b.m;
      b.w -= (2 * spin) / (b.m * b.r);
    } else if (letter) letter.v += jy / LETTER.mass;
  };

  const substep = (view) => {
    for (const b of balls) {
      if (held?.ball === b) {
        // The hand: it follows the pointer, and still cannot go through things.
        b.vx = clamp((held.x + held.dx - b.x) * 28, -FASTEST, FASTEST);
        b.vy = clamp((held.y + held.dy - b.y) * 28, -FASTEST, FASTEST);
      } else b.vy += g * PX * H;
    }
    for (const l of letters) {
      l.v -= ((LETTER.k * l.y + LETTER.damping * l.v) / LETTER.mass) * H;
    }
    const list = contacts(view);
    for (let n = 0; n < ROUNDS; n++) {
      for (const c of list) {
        const { a, b, letter, nx, ny } = c;
        let rx = a.vx - (b ? b.vx : 0);
        let ry = a.vy - (b ? b.vy : letter ? letter.v : 0);
        const jn = Math.max(0, c.jn + (rx * nx + ry * ny + c.bounce) * c.kn);
        push(c, nx * (jn - c.jn), ny * (jn - c.jn), 0);
        c.jn = jn;
        // Friction, at the rim: sliding turns into rolling.
        rx = a.vx - (b ? b.vx : 0);
        ry = a.vy - (b ? b.vy : letter ? letter.v : 0);
        const slip = -rx * ny + ry * nx + a.w * a.r + (b ? b.w * b.r : 0);
        const max = FRICTION * c.jn;
        const jt = clamp(c.jt + slip * c.kt, -max, max);
        push(c, -ny * (jt - c.jt), nx * (jt - c.jt), jt - c.jt);
        c.jt = jt;
      }
    }
    for (const c of list) {
      const fix = Math.max(0, c.depth - 0.4) * 0.25;
      const { a, b, nx, ny } = c;
      const share = b ? b.m / (a.m + b.m) : 1;
      a.x -= nx * fix * share;
      a.y -= ny * fix * share;
      if (b) {
        b.x += nx * fix * (1 - share);
        b.y += ny * fix * (1 - share);
      }
      // Rolling resistance: soft things come to rest.
      a.w *= 1 - 1.2 * H;
      if (b) b.w *= 1 - 1.2 * H;
    }
    for (const b of balls) {
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > FASTEST) {
        b.vx *= FASTEST / speed;
        b.vy *= FASTEST / speed;
      }
      b.x += b.vx * H;
      b.y += b.vy * H;
      b.a += b.w * H;
    }
    for (const l of letters) {
      l.y += l.v * H;
      if (l.y > l.travel || l.y < -l.travel) {
        l.y = clamp(l.y, -l.travel, l.travel);
        l.v *= -0.2;
      }
    }
  };

  const advance = (dt, view) => {
    carry += dt;
    for (; carry >= H; carry -= H) substep(view);
  };

  const showLetters = () => {
    for (const l of letters) {
      const y = l.y.toFixed(1);
      if (y === l.shown) continue;
      l.shown = y;
      l.el.style.setProperty("--y", `${y}px`);
    }
  };

  /** Reduced motion: the same toys, already at rest. */
  const settle = (view) => {
    for (let i = 0; i < 7 / H; i++) substep(view);
    showLetters();
  };

  /* --- Drawing --------------------------------------------------------------- */

  const scene = stage(canvas, {
    resize(view) {
      measure();
      if (!balls.length) fill(view);
    },
    still: settle,
    step(dt, view) {
      advance(dt, view);
      showLetters();
      for (const b of balls) {
        const fast = Math.hypot(b.vx, b.vy) > 750;
        if (fast) b.trail.push([b.x, b.y]);
        if (!fast || b.trail.length > 16) b.trail.shift();
      }
      for (const b of leaving) {
        b.gone += dt / LEAVE;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += b.w * dt;
      }
      leaving = leaving.filter((b) => b.gone < 1);
    },
    draw(view) {
      const { ctx, c } = view;
      bendWith(canvas, [...leaving, ...balls]);
      for (const b of balls) {
        streak(view, b);
      }
      for (const b of [...leaving, ...balls]) {
        // Going away, it swells a little (to 1.16), then shrinks to nothing.
        const t = b.gone ?? 0;
        const size = b.r * (1 - t) * (1 + 2.2 * t);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(size, size);
        drawToy(ctx, b.toy, b.a);
        ctx.restore();
      }
      if (!held) return;
      // In the hand you feel its weight: a force, so orange, from the centre.
      const { x, y, toy, r } = held.ball;
      const newton = toy.mass * g;
      if (newton) {
        const len = r + 14 + 34 * Math.log10(1 + newton);
        arrow(view, x, y, 0, len, c.cause);
      }
      ctx.lineWidth = 5;
      ctx.strokeStyle = c.fill;
      const label = `${newton < 10 ? newton.toFixed(1) : Math.round(newton)} N`;
      const font = "600 17px " + getComputedStyle(canvas).fontFamily;
      const lx = x + (x > view.w - r - 80 ? -r - 34 : r + 34);
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeText(label, lx, y + r * 0.6);
      text(view, label, lx, y + r * 0.6, c.cause, font);
    },
  });
  const { view } = scene;

  /* --- The hand -------------------------------------------------------------- */

  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const under = ([x, y], extra) =>
    balls.findLast((b) => Math.hypot(b.x - x, b.y - y) < b.r + extra);
  const onDown = (e) => {
    if (view.reduced || held || e.button) return;
    const p = at(e);
    const ball = under(p, e.pointerType === "touch" ? 12 : 2);
    if (!ball) return;
    held = {
      ball,
      id: e.pointerId,
      x: p[0],
      y: p[1],
      dx: ball.x - p[0],
      dy: ball.y - p[1],
    };
    hero.style.cursor = "grabbing";
  };
  const onMove = (e) => {
    const p = at(e);
    if (held) {
      if (e.pointerId === held.id) [held.x, held.y] = p;
      return;
    }
    if (view.reduced || e.pointerType === "touch") return;
    hero.style.cursor = under(p, 2) ? "grab" : "";
  };
  const onUp = (e) => {
    if (e.pointerId !== held?.id) return;
    held = null;
    hero.style.cursor = "";
  };
  // Only a finger on a toy stops the page from scrolling, only a mouse on a toy
  // stops it from selecting text.
  const onStart = (e) => {
    const p = e.touches ? e.touches[0] : e;
    if (!view.reduced && under(at(p), e.touches ? 12 : 2)) e.preventDefault();
  };
  // Pointing at a letter presses it.
  const onOver = (e) => {
    if (held || view.reduced) return;
    const l = letters.find((l) => l.el === e.target);
    if (l) l.v += 260;
  };
  hero.addEventListener("pointerdown", onDown);
  hero.addEventListener("mousedown", onStart);
  hero.addEventListener("touchstart", onStart, { passive: false });
  title.addEventListener("pointerover", onOver);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);

  const refresh = () => {
    if (view.reduced) settle(view);
    if (view.w) scene.paint();
  };
  document.fonts?.ready.then(() => view.w && measure());

  return {
    /** The text or its place changed. */
    measure,
    setGravity(value) {
      g = value;
      // Without weight, the slightest push is enough to drift off.
      if (!g) {
        for (const b of balls) {
          b.vx += (Math.random() - 0.5) * 160;
          b.vy -= 40 + Math.random() * 120;
          b.w += (Math.random() - 0.5) * 2;
        }
      }
      refresh();
    },
    drop() {
      spawn(view, view.w * (0.3 + Math.random() * 0.6), -60);
      if (!g) balls.at(-1).vy = 200;
      refresh();
    },
    destroy() {
      hero.removeEventListener("pointerdown", onDown);
      hero.removeEventListener("mousedown", onStart);
      hero.removeEventListener("touchstart", onStart);
      title.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      hero.style.cursor = "";
      scene.destroy();
      bendWith(null, []);
    },
  };
}
