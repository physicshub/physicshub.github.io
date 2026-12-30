// The second scene of the homepage: one launch, looked at in four ways. The page
// sets the state (from the scroll or the sliders) and reads the same functions
// for the numbers it shows, so drawing, data and formula cannot disagree. Marks
// follow .claude/skills/physics-diagram/STANDARD.md.

import { arrow, disc, line, stage, text } from "./scenes.js";

const RAD = Math.PI / 180;

export const LIMITS = {
  speed: { min: 5, max: 20, step: 0.1 },
  angle: { min: 10, max: 80, step: 1 },
  g: { min: 1.6, max: 25, step: 0.1 },
};
export const START = { speed: 8, angle: 25, g: 9.8, flight: 0 };

/** Everything about the launch, `flight` (0 to 1) of the way through it. */
export function launchAt({ speed, angle, g, flight }) {
  const vx = speed * Math.cos(angle * RAD);
  const vy = speed * Math.sin(angle * RAD);
  const total = (2 * vy) / g;
  const t = total * flight;
  return {
    t,
    total,
    x: vx * t,
    y: Math.max(0, vy * t - (g * t * t) / 2),
    vx,
    vy: vy - g * t,
    v: Math.hypot(vx, vy - g * t),
    range: (speed ** 2 * Math.sin(2 * angle * RAD)) / g,
    top: vy ** 2 / (2 * g),
  };
}

/** The round step (1, 2 or 5 times a power of ten) just above `least`. */
function niceStep(least) {
  const ten = 10 ** Math.floor(Math.log10(least));
  return ten * [1, 2, 5, 10].find((k) => k * ten >= least);
}

export function launch(canvas) {
  // top, bottom: the share of the canvas kept free above and below the plot.
  // reach: metres that must fit in the width. play: the body flies by itself.
  // detail: components, weight and past positions on the body.
  // base: the launch the range is compared with, or null.
  // sweep: the highest angle of the fan. wide: 1 when every angle must fit.
  let state = {
    ...START, top: 0, bottom: 0, reach: 0, play: false, detail: false,
    base: null, sweep: 0, wide: 0,
  }; // prettier-ignore
  let geo = {};
  let clock = 0;

  /** The camera: as close as it can be with the whole path in view. */
  const frame = ({ w, h }) => {
    const { speed, g, reach, wide } = state;
    const { range, top } = launchAt(state);
    const full = speed ** 2 / g; // the range at 45°; twice the height at 90°
    const small = w < 500;
    const x0 = small ? 32 : 44;
    const y1 = h * state.top + 12;
    const y0 = h * (1 - state.bottom) - 32;
    const m = Math.min(
      (w - x0 - 12) / Math.max(reach, 1.05 * (range + (full - range) * wide)),
      (y0 - y1) / (1.08 * (top + (full / 2 - top) * wide))
    );
    geo = { m, x0, y0, y1, small, r: small ? 8 : 11, k: small ? 4 : 6.5 };
  };
  const px = (x, y) => [geo.x0 + x * geo.m, geo.y0 - y * geo.m];
  const path = (inputs, from, to) =>
    Array.from({ length: 49 }, (_, i) => {
      const p = launchAt({ ...inputs, flight: from + ((to - from) * i) / 48 });
      return px(p.x, p.y);
    });

  const drawPlot = (view, font) => {
    const { w, c } = view;
    const { m, x0, y0, y1, small } = geo;
    const step = niceStep((small ? 48 : 74) / m);
    for (let d = step; x0 + d * m < w - 4; d += step) {
      const x = x0 + d * m;
      line(view, [[x, y0], [x, y1]], c.field, 1); // prettier-ignore
      if (x < w - 22) text(view, `${+d.toFixed(2)} m`, x, y0 + 17, c.reference, font); // prettier-ignore
    }
    for (let d = step; y0 - d * m > y1; d += step) {
      const y = y0 - d * m;
      line(view, [[x0, y], [w, y]], c.field, 1); // prettier-ignore
      text(view, String(+d.toFixed(2)), x0 - 16, y, c.reference, font);
    }
    text(view, "0", x0, y0 + 17, c.reference, font);
    line(view, [[x0, y1], [x0, y0], [w, y0]], c.reference, 2); // prettier-ignore
  };

  const drawAngle = (view) => {
    const { ctx, c } = view;
    const { x0, y0, small } = geo;
    const r = small ? 26 : 44;
    ctx.strokeStyle = c.reference;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x0, y0, r, -state.angle * RAD, 0);
    ctx.stroke();
    const mid = (-state.angle * RAD) / 2;
    text(view, "θ", x0 + Math.cos(mid) * (r + 14), y0 + Math.sin(mid) * (r + 14), c.ink); // prettier-ignore
  };

  /** The range as a bar, cut into pieces as long as the range of `base`. */
  const drawRatio = (view, range, bold) => {
    const { ctx, c } = view;
    const { m, x0, y0 } = geo;
    const one = launchAt(state.base).range;
    const y = y0 + 32;
    for (let k = 0; k * one < range - 0.01 * one; k++) {
      const len = Math.min(one, range - k * one) * m;
      ctx.globalAlpha = k % 2 ? 0.45 : 0.85;
      ctx.fillStyle = c.motion;
      ctx.fillRect(x0 + k * one * m, y, Math.max(1, len - 2), 12);
    }
    ctx.globalAlpha = 1;
    const label = `× ${(range / one).toFixed(1)}`;
    const x = Math.min(x0 + range * m + 34, view.w - 28);
    text(view, label, x, y + (x < x0 + range * m + 30 ? 28 : 6), c.ink, bold);
  };

  /** Below the plot, on the same metres: where each angle lands. */
  const drawCurve = (view, font) => {
    const { w, h, c } = view;
    const { m, x0, y0, small, r } = geo;
    const s = state;
    const y1 = y0 + 36;
    const deg = (h - 14 - y1) / 90;
    const at = (angle) => [
      x0 + launchAt({ ...s, angle }).range * m,
      y1 + angle * deg,
    ];
    for (const a of [0, 45, 90]) {
      line(view, [[x0, y1 + a * deg], [w, y1 + a * deg]], c.field, 1); // prettier-ignore
      text(view, `${a}°`, x0 - 18, y1 + a * deg, c.reference, font);
    }
    line(view, [[x0, y1], [x0, h - 14]], c.reference, 2); // prettier-ignore
    const n = Math.max(1, Math.round(s.sweep - LIMITS.angle.min));
    const curve = Array.from({ length: n + 1 }, (_, i) =>
      at(LIMITS.angle.min + ((s.sweep - LIMITS.angle.min) * i) / n)
    );
    line(view, curve, c.motion, 3.5);

    const points = s.sweep > 45 ? [90 - s.angle, s.angle] : [s.angle];
    const [x] = at(s.angle);
    const low = y1 + Math.max(...points) * deg;
    line(view, [[x, y0], [x, low]], c.ink, 2.5, 0.8, [0.1, 7]); // prettier-ignore
    for (const a of points) {
      disc(view, ...at(a), r * 0.7, c.ink);
      const side = x > w - 60 ? -34 : 30;
      text(view, `${Math.round(a)}°`, x + side, y1 + a * deg, c.ink, font);
    }
    if (s.sweep >= LIMITS.angle.max) {
      const [tx, ty] = [x0 + (small ? 44 : 70), y1 + 45 * deg];
      text(view, "sin 2", tx, ty, c.motion, "21px KaTeX_Main");
      text(view, "θ", tx + 28, ty, c.motion);
    }
  };

  const drawBody = (view, now) => {
    const { c } = view;
    const { r, k, y0, x0 } = geo;
    const s = state;
    const [x, y] = px(now.x, now.y);
    if (s.detail) {
      // Equal times apart: close together where it is slow.
      for (let f = 0; f < s.flight - 0.02; f += 0.1) {
        const p = launchAt({ ...s, flight: f });
        disc(view, ...px(p.x, p.y), r * 0.8, c.reference, 0.55);
      }
      line(view, [[x, y], [x, y0]], c.reference, 2, 1, [0.1, 7]); // prettier-ignore
      line(view, [[x, y], [x0, y]], c.reference, 2, 1, [0.1, 7]); // prettier-ignore
    }
    if (s.detail || s.play) {
      const len = s.g * k * 1.1;
      // On the ground there is no room for the letters under the arrow.
      arrow(view, x, y, 0, len, c.cause, y + len + 26 < view.h ? "mg" : "");
    }
    if (s.detail) arrow(view, x, y, now.vx * k, -now.vy * k, c.motion, "v");
    disc(view, x, y, r, c.ink);
  };

  const scene = stage(canvas, {
    step(dt) {
      if (!state.play) return;
      // Real time, with a short rest on the ground before the next launch.
      const { total } = launchAt(state);
      clock = clock > 1 + 0.5 / total ? 0 : clock + dt / total;
      state.flight = Math.min(1, clock);
    },
    draw(view) {
      const { c } = view;
      const s = state;
      const family = getComputedStyle(canvas).fontFamily;
      const font = `500 13px ${family}`;
      frame(view);
      const now = launchAt(s);
      drawPlot(view, font);

      for (let a = LIMITS.angle.min; a <= s.sweep; a += 5) {
        line(view, path({ ...s, angle: a }, 0, 1), c.reference, 2, 0.45);
      }
      if (s.sweep > 45) {
        // The other angle with the same range.
        line(view, path({ ...s, angle: 90 - s.angle }, 0, 1), c.motion, 3, 0.6);
      }
      if (s.base) line(view, path(s.base, 0, 1), c.reference, 2.5, 0.9);
      if (s.flight < 1) {
        line(view, path(s, s.flight, 1), c.reference, 3, 1, [0.1, 9]);
      }
      if (s.flight > 0) line(view, path(s, 0, s.flight), c.motion, 4);
      drawAngle(view);
      if (s.play) {
        disc(view, geo.x0, geo.y0, geo.r * 0.8, c.reference);
        const v = s.speed * geo.k;
        const [ux, uy] = [Math.cos(s.angle * RAD), Math.sin(s.angle * RAD)];
        arrow(view, geo.x0, geo.y0, ux * v, -uy * v, c.motion);
      }
      if (s.base) drawRatio(view, now.range, `600 20px ${family}`);
      if (s.wide === 1) drawCurve(view, `600 15px ${family}`);
      drawBody(view, now);
    },
  });
  return {
    ...scene,
    set(next) {
      if (next.play && !state.play) clock = 0;
      // While it plays, the flight belongs to the clock.
      const { flight } = state;
      state = { ...state, ...next };
      if (state.play) state.flight = flight;
      if (scene.view.reduced && scene.view.w) scene.paint();
    },
  };
}
