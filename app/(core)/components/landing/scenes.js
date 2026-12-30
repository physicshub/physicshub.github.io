// The landing page's live scenes: plain canvas 2D, no p5 and no engine, so the
// homepage stays light. Every motion is computed physics, never an easing curve,
// and every mark follows .claude/skills/physics-diagram/STANDARD.md.
//
// A scene is `mount(canvas, options)` and returns a controller with destroy()
// plus whatever the page can call on it. Loops run only while the canvas is on
// screen; under prefers-reduced-motion each scene draws one still frame.
// The first two have their own files, toybox.js and launch.js. The closing one
// is here.

const G = 9.81;
const TAU = Math.PI * 2;

/** Canvas plumbing shared by every scene: size, theme colours, loop, pointer. */
export function stage(canvas, { resize, step, draw, still, pointer }) {
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const view = { ctx, w: 0, h: 0, c: {}, reduced: reduced.matches };
  let raf = 0;
  let last = 0;
  let visible = false;

  const colours = () => {
    const css = getComputedStyle(canvas);
    for (const k of ["ink", "reference", "fill", "motion", "cause", "field"]) {
      view.c[k] = css.getPropertyValue(`--dg-${k}`).trim();
    }
  };
  const paint = () => {
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    draw(view);
  };
  const frame = (now) => {
    // A stalled tab must not fast-forward the physics.
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    step?.(dt, view);
    paint();
    raf = requestAnimationFrame(frame);
  };
  const sync = () => {
    const run = visible && !document.hidden && !view.reduced;
    if (run && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const fit = () => {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = width;
    view.h = height;
    resize?.(view);
    if (view.reduced) still?.(view);
    paint();
  };

  colours();
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    sync();
  });
  io.observe(canvas);
  const theme = new MutationObserver(() => {
    colours();
    paint();
  });
  theme.observe(document.body, { attributeFilter: ["data-theme"] });
  const onMotion = () => {
    view.reduced = reduced.matches;
    sync();
    fit();
  };
  reduced.addEventListener("change", onMotion);
  document.addEventListener("visibilitychange", sync);
  document.fonts?.load("italic 20px KaTeX_Math").then(() => view.w && paint());

  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const onMove = (e) => pointer?.(at(e), e, view);
  if (pointer) window.addEventListener("pointermove", onMove);

  return {
    view,
    paint,
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      theme.disconnect();
      reduced.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onMove);
    },
  };
}

/* --- Marks (the canvas twins of app/(core)/diagrams/primitives.js) -------- */

export function line({ ctx }, pts, colour, width, alpha = 1, dash) {
  if (pts.length < 2) return;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash || []);
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

export function disc({ ctx }, x, y, r, colour, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function arrow(view, x, y, dx, dy, colour, label) {
  const len = Math.hypot(dx, dy);
  if (len < 12) return;
  const [ux, uy] = [dx / len, dy / len];
  const [tx, ty] = [x + dx, y + dy];
  const { ctx } = view;
  line(view, [[x, y], [tx - ux * 9, ty - uy * 9]], colour, 2.5); // prettier-ignore
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - ux * 12 - uy * 5.5, ty - uy * 12 + ux * 5.5);
  ctx.lineTo(tx - ux * 12 + uy * 5.5, ty - uy * 12 - ux * 5.5);
  ctx.fill();
  if (label) text(view, label, tx + ux * 18, ty + uy * 18, colour);
}

export function text(
  { ctx },
  s,
  x,
  y,
  colour,
  font = "italic 21px KaTeX_Math"
) {
  ctx.font = `${font}, serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s, x, y);
}

/** Hatching below a polyline: whatever it touches cannot move. */
function hatch(view, pts, size = 9, gap = 13) {
  const { ctx, c } = view;
  ctx.strokeStyle = c.reference;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (; carry < l; carry += gap) {
      const [x, y] = [a[0] + ux * carry, a[1] + uy * carry];
      ctx.moveTo(x, y);
      ctx.lineTo(x - (uy + ux) * size, y + (ux - uy) * size);
    }
    carry -= l;
  }
  ctx.stroke();
}

/* --- One ball, forever ---------------------------------------------------- */

const bezier = (a, b, c, d) =>
  Array.from({ length: 61 }, (_, i) => {
    const t = i / 60;
    const u = 1 - t;
    return [0, 1].map(
      (k) =>
        u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k] // prettier-ignore
    );
  });

/**
 * Ramp, flight, loop, spring. Nothing dissipates energy, so v = √(2gΔh) at every
 * point and the motion is reversible: the spring sends the ball back the way it
 * came, and it reaches the top again.
 */
export function perpetual(canvas, { onEnergy } = {}) {
  let track = null;
  let time = 0;

  const resize = (view) => {
    const { w, h } = view;
    const r = w < 700 ? 8 : 13;
    const wall = w - (w < 700 ? 16 : 56);
    const x0 = w < 700 ? 16 : 56;
    // Ramp + flight + landing + loop + spring take about 5.2 drops of width.
    const D = Math.min(h * 0.68, (wall - x0) / 5.2);
    const floor = h - 72;
    const yG = floor - r;
    const y0 = yG - D;
    const up = Math.PI / 6;
    const S = [x0 + r, y0];
    const lip = [S[0] + 1.15 * D, y0 + 0.62 * D];
    const ramp = bezier(
      S,
      [S[0] + 0.12 * D, y0 + 0.62 * D],
      [lip[0] - 0.6 * D * Math.cos(up), lip[1] + 0.6 * D * Math.sin(up)],
      lip
    );
    // Units: px, and g = 1 px/u², rescaled to seconds below.
    const v = Math.sqrt(1.24 * D);
    const [vx, vy] = [v * Math.cos(up), v * Math.sin(up)];
    const air = vy + Math.sqrt(vy * vy + 0.36 * D);
    const fly = Array.from({ length: 61 }, (_, i) => {
      const t = (air * i) / 60;
      return [lip[0] + vx * t, lip[1] - vy * t + (t * t) / 2];
    });
    const L = fly.at(-1);
    const slope = Math.atan2(air - vy, vx);
    const F = [L[0] + 0.5 * D, yG];
    const land = bezier(
      L,
      [L[0] + 0.16 * D * Math.cos(slope), L[1] + 0.16 * D * Math.sin(slope)],
      [F[0] - 0.25 * D, yG],
      F
    );
    const rest = Math.max(70, 0.62 * D);
    const end = wall - rest - r;
    const R = 0.3 * D;
    const cx = (F[0] + end) / 2;
    const loop = Array.from({ length: 121 }, (_, i) => {
      const p = (TAU * i) / 120;
      return [cx + R * Math.sin(p), yG - R + R * Math.cos(p)];
    });
    const tail = [...land, ...loop, [end, yG]];
    const path = [...ramp, ...fly.slice(1), ...tail.slice(1)];
    const T = [0];
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]];
      const drop = Math.max((a[1] + b[1]) / 2 - y0, 0.4);
      T.push(
        T[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.sqrt(2 * drop)
      );
    }
    // Spring compressed by 60% of its length: ½kx² = mgD, half a period of SHM.
    const squash = rest * 0.6;
    const omega = Math.sqrt(2 * D) / squash;
    const rail = (pts) =>
      pts.map((p, i) => {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [p[0] - ((b[1] - a[1]) / l) * r, p[1] + ((b[0] - a[0]) / l) * r];
      });
    track = {
      r, D, y0, yG, wall, floor, end, path, T, squash, omega,
      ramp: rail(ramp),
      tail: [...rail(tail), [wall, floor]],
      // The drop stands for 2.4 m, so one unit of time is this many seconds.
      unit: Math.sqrt(2.4 / G / D),
    }; // prettier-ignore
  };

  const place = (sec) => {
    const { T, path, end, yG, squash, omega, unit } = track;
    const run = T.at(-1);
    const hold = Math.PI / omega;
    const cycle = 2 * run + hold;
    let t = (sec / unit) % cycle;
    let dir = 1;
    if (t >= run && t <= run + hold) {
      const x = squash * Math.sin(omega * (t - run));
      const vx = squash * omega * Math.cos(omega * (t - run));
      return { p: [end + x, yG], v: [vx, 0], spring: x };
    }
    if (t > run + hold) {
      t = cycle - t;
      dir = -1;
    }
    let lo = 1;
    let hi = T.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (T[mid] < t) lo = mid + 1;
      else hi = mid;
    }
    const f = (t - T[lo - 1]) / (T[lo] - T[lo - 1] || 1);
    const [a, b] = [path[lo - 1], path[lo]];
    const p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const s = (dir * Math.sqrt(2 * Math.max(p[1] - track.y0, 0))) / l;
    return { p, v: [(b[0] - a[0]) * s, (b[1] - a[1]) * s], spring: 0 };
  };

  return stage(canvas, {
    resize,
    still: () => (time = 1.7),
    step: (dt) => (time += dt),
    draw(view) {
      if (!track) return;
      const { c } = view;
      const { ramp, tail, wall, floor, yG, r, D, end } = track;
      hatch(view, ramp);
      hatch(view, tail);
      line(view, track.path, c.reference, 2, 0.8, [0.1, 9]);
      line(view, ramp, c.ink, 2.5);
      line(view, tail, c.ink, 2.5);
      const post = [[wall, floor], [wall, floor - r * 4]]; // prettier-ignore
      hatch(view, post);
      line(view, post, c.ink, 2.5);

      const now = place(time);
      // Of the 1·g·D it starts with, the part that is motion now.
      onEnergy?.(Math.min(1, Math.hypot(...now.v) ** 2 / (2 * D)));
      const trail = [];
      for (let i = 40; i >= 0; i--) {
        if (time - i * 0.012 >= 0) trail.push(place(time - i * 0.012).p);
      }
      for (let i = 1; i < trail.length; i++) {
        line(view, [trail[i - 1], trail[i]], c.motion, 3, (i / trail.length) ** 2); // prettier-ignore
      }
      for (let i = 5; i >= 1; i--) {
        const t = time - i * 0.09;
        if (t > 0) disc(view, ...place(t).p, r, c.reference, 0.6 - i * 0.09);
      }

      const from = end + r + now.spring;
      const coils = [[from, yG]];
      for (let i = 0; i <= 20; i++) {
        const side = i === 0 || i === 20 ? 0 : i % 2 ? -1 : 1;
        coils.push([
          from + ((wall - from) * (i + 1)) / 22,
          yG + side * r * 0.85,
        ]);
      }
      coils.push([wall, yG]);
      line(view, coils, c.ink, 2);

      const k = (view.w < 700 ? 40 : 74) / Math.sqrt(2 * D);
      arrow(view, ...now.p, now.v[0] * k, now.v[1] * k, c.motion, "v");
      arrow(view, ...now.p, 0, view.w < 700 ? 34 : 56, c.cause, "mg");
      disc(view, ...now.p, r, c.ink);
    },
  });
}
