/**
 * One cover per simulation, keyed by its URL segment. A cover is a true
 * statement about the physics: positions come from the equations, never from
 * the eye. Compose only the vocabulary in primitives.js.
 *
 * A simulation's drawing is a function of time, `t` in seconds. Without it, it
 * is the still cover; with it, the same drawing moves by the same physics (the
 * homepage draws it at every frame, see coverFrame).
 */
import * as d from "./primitives.js";

const { PLATE } = d;
const G = 9.81;

/** Runs once: orbits are integrated the first time they are drawn. */
const once = (make) => {
  let value;
  return () => (value ??= make());
};
/** There and back between two walls, at constant speed. */
const between = (from, to, start, distance) => {
  const span = to - from;
  const s = (((start - from + distance) % (2 * span)) + 2 * span) % (2 * span);
  return from + (s < span ? s : 2 * span - s);
};
/** 0 → `length`, a rest of `pause`, then again. */
const cycle = (t, length, pause) => Math.min(length, t % (length + pause));

function bouncingBall(t) {
  const box =
    d.fixed(64, 240, 416, 240) +
    d.fixed(416, 240, 416, 60) +
    d.fixed(416, 60, 64, 60) +
    d.fixed(64, 60, 64, 240);
  if (t !== undefined) {
    const [vx, vy] = [100, -148];
    const at = (s) => [
      between(77, 403, 360, vx * s),
      between(73, 227, 138.8, vy * s),
    ];
    const [[x, y], [x1, y1]] = [at(t), at(t + 0.001)];
    const back = (n, dt) => Array.from({ length: n }, (_, i) => at(t - (n - i) * dt)); // prettier-ignore
    return (
      box +
      d.travelled([...back(100, 0.02), [x, y]]) +
      d.past(back(9, 0.22)) +
      d.velocity(x, y, (x1 - x) * 300, (y1 - y) * 300) +
      d.body(x, y)
    );
  }
  const track = [
    [110, 200],
    [196, 73],
    [300.3, 227],
    [360, 138.8],
  ];
  return (
    box +
    d.travelled(track) +
    d.past(d.along(track, 9)) +
    d.velocity(360, 138.8, 30, -44.3) +
    d.body(360, 138.8)
  );
}

function vectors(t = 0) {
  const [x, y] = [110, 244];
  const turn = 0.55 * Math.sin(t);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const [a, b] = [
    [190, -40],
    [70 * c + 140 * s, 70 * s - 140 * c],
  ];
  const sum = [a[0] + b[0], a[1] + b[1]];
  return (
    d.reference(60, y, 430, y) +
    d.reference(x, 272, x, 36) +
    d.predicted([
      [x + a[0], y + a[1]],
      [x + sum[0], y + sum[1]],
      [x + b[0], y + b[1]],
    ]) +
    d.quantity(x, y, ...a, "a", "left") +
    d.quantity(x, y, ...b, "b", "left") +
    d.velocity(x, y, ...sum, "a + b")
  );
}

function ballAcceleration(t) {
  const at = (k) => [80 + 8.6 * k * k, 226 - 4.2 * k * k]; // constant a, from rest
  const k = t === undefined ? 5 : cycle(5 + 2.4 * t, 6, 1.5);
  const now = at(k);
  return (
    d.predicted([at(0), [392, 73.6]]) +
    d.travelled([at(0), now]) +
    d.past([0, 1, 2, 3, 4, 5].filter((i) => i < k).map(at)) +
    d.acceleration(...now, 63, -30.8, "a", "left") +
    d.body(...now) +
    d.pointer(392, 73.6)
  );
}

function ballGravity(t) {
  const [g, vx, floor] = [420, 78, PLATE.ground - PLATE.body];
  const points = [];
  let [height, start, x0, fall] = [170, 0, 66, true];
  // Each bounce keeps 60% of the height; sampled every 1/60 s across bounces.
  for (let arc = 0; arc < 4; arc++) {
    const u = Math.sqrt(2 * g * height);
    const duration = (fall ? 1 : 2) * (u / g);
    let s = start;
    for (; s < duration; s += 1 / 60) {
      const y = fall
        ? floor - height + (g * s * s) / 2
        : floor - u * s + (g * s * s) / 2;
      points.push([x0 + vx * s, y]);
    }
    start = s - duration;
    x0 += vx * duration;
    height *= 0.6;
    fall = false;
  }
  const now =
    t === undefined
      ? 100
      : Math.floor(cycle(100 + 60 * t, points.length - 1, 50));
  return (
    d.ground() +
    d.predicted(points.slice(now)) +
    d.travelled(points.slice(0, now + 1)) +
    d.past(
      points.slice(0, Math.max(0, now - 8)).filter((_, i) => i % 10 === 0)
    ) +
    d.force(...points[now], 0, 56, "mg", "left") +
    d.body(...points[now])
  );
}

function hangingSpring(t = 0) {
  const [x, natural, now] = [240, 128, 156 + 16 * Math.cos(4 * t)];
  return (
    d.ceiling(180, 300) +
    d.spring(x, PLATE.ceiling, x, now) +
    d.predicted([
      [150, natural],
      [208, natural],
    ]) +
    d.predicted([
      [150, now],
      [208, now],
    ]) +
    d.measure(160, now, 160, natural, "x") +
    d.block(x - 30, now, 60, 60, "m") +
    d.force(x + 56, now + 30, 0, (natural - now) * (64 / 44), "kx")
  );
}

function pendulum(t = 0) {
  const [x, y, length, swing] = [240, PLATE.ceiling, 178, 0.62];
  const at = (a, l = length) => [x + l * Math.sin(a), y + l * Math.cos(a)];
  // Small-angle motion sampled at equal times: close together where it is slow.
  const phase = 2.6 * t;
  const positions = [6, 5, 4, 3, 2, 1].map((k) =>
    at(swing * Math.cos(phase - (Math.PI * k) / 6))
  );
  const theta = swing * Math.cos(phase);
  const now = at(theta);
  const arc = Array.from({ length: 41 }, (_, i) =>
    at(-swing + (2 * swing * i) / 40)
  );
  return (
    d.ceiling(190, 290) +
    d.predicted([
      [x, y],
      [x, y + 206],
    ]) +
    d.travelled(arc) +
    d.past(positions) +
    d.rope([x, y], now) +
    d.angle(x, y, 52, -Math.PI / 2, -Math.PI / 2 + theta, "θ") +
    d.label("L", ...at(theta + 0.13, 112)) +
    d.force(...now, 0, 52, "mg") +
    d.body(...now)
  );
}

function projectile(time) {
  const [x0, y0, vx, vy, g] = [72, PLATE.ground - PLATE.body, 122, 158, 111];
  const at = (t) => [x0 + vx * t, y0 - vy * t + (g * t * t) / 2];
  const flight = (2 * vy) / g;
  const still = flight * 0.625;
  const now = time === undefined ? still : cycle(still + time, flight, 0.6);
  const curve = (a, b) =>
    Array.from({ length: 41 }, (_, i) => at(a + ((b - a) * i) / 40));
  return (
    d.ground() +
    d.predicted(curve(now, flight)) +
    d.travelled(curve(0, now)) +
    d.past(
      Array.from({ length: Math.ceil((now * 5) / still - 0.01) }, (_, k) =>
        at((still * k) / 5)
      )
    ) +
    d.angle(x0, y0, 44, 0, Math.atan2(vy, vx), "θ") +
    d.velocity(...at(now), vx * 0.5, (-vy + g * now) * 0.5, "v") +
    d.force(...at(now), 0, 54, "mg") +
    d.body(...at(now))
  );
}

function incline(t = 0) {
  const [ax, bx, base] = [84, 396, PLATE.ground];
  const top = base - 156 * (0.7 + 0.3 * Math.cos(0.9 * t));
  const a = Math.atan2(base - top, bx - ax);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [half, tall] = [30, 20];
  const [px, py] = [ax + (bx - ax) * 0.56, base - (base - top) * 0.56];
  const [x, y] = [px - tall * s, py - tall * c];
  const corner = (u, v) => [x + u * c - v * s, y - u * s - v * c];
  const weight = 100; // N and f follow from it, so the three arrows close
  return (
    d.fixed(ax, base, bx, base) +
    d.solid([
      [ax, base],
      [bx, base],
      [bx, top],
    ]) +
    d.solid([
      corner(-half, -tall),
      corner(half, -tall),
      corner(half, tall),
      corner(-half, tall),
    ]) +
    d.angle(ax, base, 56, 0, a, "α") +
    d.force(x, y, 0, weight, "mg", "left") +
    d.force(x, y, -weight * c * s, -weight * c * c, "N") +
    d.force(x, y, weight * s * c, -weight * s * s, "f")
  );
}

function circular(t = 0) {
  const [cx, cy, r, now] = [240, 156, 92, 0.75 + 1.6 * t];
  const at = (a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  const arc = (from, to) =>
    Array.from({ length: 49 }, (_, i) => at(from + ((to - from) * i) / 48));
  const [x, y] = at(now);
  return (
    d.predicted(arc(now, now + Math.PI)) +
    d.travelled(arc(now - Math.PI, now)) +
    d.past([6, 5, 4, 3, 2, 1].map((k) => at(now - k * 0.42))) +
    d.pivot(cx, cy) +
    d.velocity(x, y, -66 * Math.sin(now), -66 * Math.cos(now), "v") +
    d.acceleration(
      x,
      y,
      -48 * Math.cos(now),
      48 * Math.sin(now),
      "a",
      "right"
    ) +
    d.body(x, y)
  );
}

// Chenciner–Montgomery figure-eight orbit, one whole period.
const figureEight = once(() => {
  const derivative = (s) => {
    const a = Array(6).fill(0);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        if (i === j) continue;
        const dx = s[2 * j] - s[2 * i];
        const dy = s[2 * j + 1] - s[2 * i + 1];
        const r3 = Math.hypot(dx, dy) ** 3;
        a[2 * i] += dx / r3;
        a[2 * i + 1] += dy / r3;
      }
    return [...s.slice(6), ...a];
  };
  return d.integrate(
    derivative,
    [
      0.97000436, -0.24308753, -0.97000436, 0.24308753, 0, 0, 0.466203685,
      0.43236573, 0.466203685, 0.43236573, -0.93240737, -0.86473146,
    ],
    0.01,
    633
  );
});

function threeBody(t = 0) {
  const states = figureEight();
  const k = 172;
  const at = (s, i) => [240 + s[2 * i] * k, 150 - s[2 * i + 1] * k];
  const now = (130 + Math.round(75 * t)) % 632;
  const trail = Array.from(
    { length: 71 },
    (_, i) => states[(now - 70 + i + 632) % 632]
  );
  return (
    d.predicted(
      states.map((s) => at(s, 0)),
      true
    ) +
    [0, 1, 2]
      .map((i) => {
        const [x, y] = at(states[now], i);
        const [vx, vy] = states[now].slice(6 + 2 * i, 8 + 2 * i);
        return (
          d.travelled(trail.map((s) => at(s, i))) +
          d.velocity(x, y, vx * 48, -vy * 48) +
          d.body(x, y, 11)
        );
      })
      .join("")
  );
}

function horizontalSpring(t = 0) {
  const [floor, natural] = [PLATE.ground - 20, 204];
  const x = 64 * Math.cos(3 * t);
  const now = natural + x;
  return (
    d.fixed(76, 120, 76, floor) +
    d.ground(76, 430, floor) +
    d.spring(76, floor - 34, now, floor - 34) +
    d.predicted([
      [natural, 90],
      [natural, floor],
    ]) +
    d.predicted([
      [now, 90],
      [now, floor - 68],
    ]) +
    (Math.abs(x) > 14 ? d.measure(natural, 100, now, 100, "x") : "") +
    d.block(now, floor - 68, 68, 68, "m") +
    d.force(now + 34, 140, (-92 / 64) * x, 0, "F")
  );
}

const doublePendulumStates = once(() => {
  const derivative = ([a, b, w, v]) => {
    const [c, s] = [Math.cos(a - b), Math.sin(a - b)];
    const k = 2 - c * c;
    return [
      w,
      v,
      (-2 * G * Math.sin(a) + G * Math.sin(b) * c - s * (v * v + w * w * c)) /
        k,
      (2 * G * Math.sin(a) * c -
        2 * G * Math.sin(b) +
        s * (2 * w * w + v * v * c)) /
        k,
    ];
  };
  return d.integrate(derivative, [2.1, 2.7, 0, 0], 0.01, 6000);
});

function doublePendulum(t = 0) {
  const [x, y, l] = [240, 146, 62];
  const at = ([a, b]) => {
    const elbow = [x + l * Math.sin(a), y + l * Math.cos(a)];
    return [elbow, [elbow[0] + l * Math.sin(b), elbow[1] + l * Math.cos(b)]];
  };
  const states = doublePendulumStates();
  const now = 900 + (Math.round(100 * t) % 5100);
  const [elbow, end] = at(states[now]);
  return (
    d.travelled(states.slice(now - 420, now + 1).map((s) => at(s)[1])) +
    d.rod(x, y, ...elbow) +
    d.rod(...elbow, ...end) +
    d.pivot(x, y) +
    d.body(...elbow) +
    d.body(...end)
  );
}

function collision(t = 0) {
  const y = PLATE.ground - 20;
  // Total momentum is zero, so an elastic collision turns both velocities round.
  const hit = (300 - 148) / (84 + 42);
  const s = t % (2 * hit);
  const [run, way] = [hit - Math.abs(hit - s), s < hit ? 1 : -1];
  const [x1, x2] = [92 + 84 * run, 300 - 42 * run];
  const [from1, from2] = way > 0 ? [x1 + 56, x2] : [x1, x2 + 79];
  return (
    d.ground(48, 432, y) +
    d.block(x1, y - 56, 56, 56, "m₁") + // area ∝ mass: m₂ = 2 m₁
    d.block(x2, y - 79, 79, 79, "m₂") +
    d.velocity(from1, y - 28, 84 * way, 0, "v₁", way > 0 ? "left" : "right") +
    d.velocity(from2, y - 28, -42 * way, 0, "v₂", way > 0 ? "right" : "left")
  );
}

function stressTest(t = 0) {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bodies = Array.from({ length: 54 }, (_, i) => {
    const [x, y] = [48 + random() * 384, 44 + random() * 120];
    const turn = i * 2.4;
    return d.body(
      between(48, 432, x, 60 * Math.cos(turn) * t),
      between(44, 164, y, 60 * Math.sin(turn) * t),
      5
    );
  }).join("");
  const frames = Array.from({ length: 49 }, (_, i) => [
    48 + i * 8,
    236 - (i < 30 ? 28 : 28 - (i - 30) * 1.2) - random() * 5,
  ]);
  return (
    bodies +
    d.reference(48, 256, 432, 256) +
    d.reference(48, 256, 48, 196) +
    d.travelled(frames) +
    d.label("fps", 414, 200, "motion")
  );
}

/** Left edges of the two blocks, contact by contact (mass ratio 100). */
function piBlocks(t) {
  const [wall, small] = [76, 28];
  let [x1, x2, v1, v2, left] = [150, 276, 0, -62, t];
  while (left > 0) {
    const toWall = v1 < 0 ? (wall - x1) / v1 : Infinity;
    const toBlock = v1 > v2 ? (x2 - x1 - small) / (v1 - v2) : Infinity;
    const dt = Math.max(0, Math.min(left, toWall, toBlock));
    x1 += v1 * dt;
    x2 += v2 * dt;
    left -= dt;
    if (left <= 0) break;
    if (toWall < toBlock) v1 = -v1;
    else [v1, v2] = [(-99 * v1 + 200 * v2) / 101, (2 * v1 + 99 * v2) / 101];
  }
  return [x1, x2, v2];
}

function piCollisions(t = 0) {
  const y = PLATE.ground - 20;
  const [x1, x2, v] = piBlocks(t % 6.5);
  return (
    d.fixed(76, 96, 76, y) +
    d.ground(76, 430, y) +
    d.block(x1, y - 28, 28, 28) +
    d.block(x2, y - 112, 112, 112, "100ⁿ m") +
    d.velocity(v > 0 ? x2 + 112 : x2, y - 56, v, 0, "v") +
    d.label("3.14159…", 164, 74, "motion")
  );
}

function trigonometric(t = 0) {
  const [cx, cy, r] = [130, 150, 78];
  const a = (0.85 + 1.1 * t) % (2 * Math.PI);
  const [x, y] = [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  const wave = Array.from({ length: 61 }, (_, i) => [
    244 + i * 3.3,
    cy - r * Math.sin(a + (i * Math.PI) / 30),
  ]);
  return (
    d.reference(32, cy, 446, cy) +
    d.reference(cx, 56, cx, 244) +
    d.disc(cx, cy, r) +
    d.reference(cx, cy, cx + r, cy) +
    d.rod(cx, cy, x, y) +
    d.angle(cx, cy, 26, 0, a, "θ") +
    d.predicted([[x, y], wave[0]]) +
    d.velocity(x, cy, 0, y - cy) +
    d.travelled(wave) +
    d.label("sin θ", 372, 58, "motion")
  );
}

function rayTracing(t = 0) {
  const [cx, cy, r] = [326, 150, 74];
  const [ex, ey] = [66, 150 + 84 * Math.sin(0.8 * t)];
  const aim = Math.atan2(cy - ey, cx - ex);
  const rays = [-0.22, -0.11, 0.11, 0.22].map((offset) => {
    const a = aim + offset;
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const b = (ex - cx) * dx + (ey - cy) * dy;
    const far = b * b - ((ex - cx) ** 2 + (ey - cy) ** 2 - r * r);
    const s = -b - Math.sqrt(Math.max(0, far));
    const [hx, hy] = [ex + dx * s, ey + dy * s];
    const [nx, ny] = [(hx - cx) / r, (hy - cy) / r];
    const k = 2 * (dx * nx + dy * ny); // specular reflection
    return (
      d.reference(ex, ey, hx, hy) +
      d.velocity(hx, hy, (dx - k * nx) * 74, (dy - k * ny) * 74)
    );
  });
  return d.disc(cx, cy, r) + rays.join("") + d.observer(ex, ey);
}

function circuit(t) {
  const [left, mid, right, top, bottom] = [96, 270, 384, 76, 240];
  const y = (top + bottom) / 2;
  // Charge along a wire. R₂ = R₃, so each branch carries half of I: same
  // spacing, half the speed.
  const charge = (points, speed) => {
    if (t === undefined) return "";
    const gap = 38;
    const lengths = points.slice(1).map(([x1, y1], i) => Math.hypot(x1 - points[i][0], y1 - points[i][1])); // prettier-ignore
    const total = lengths.reduce((a, b) => a + b, 0);
    let dots = "";
    for (let s = (speed * t) % gap; s < total; s += gap) {
      let [i, rest] = [0, s];
      while (rest > lengths[i]) rest -= lengths[i++];
      const f = rest / lengths[i];
      const [px, py] = [0, 1].map(
        (k) => points[i][k] + (points[i + 1][k] - points[i][k]) * f
      );
      dots += d.travelled([[px - 2, py], [px + 2, py]]); // prettier-ignore
    }
    return dots;
  };
  return (
    d.rope(
      [left, y - 7],
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
      [left, y + 7]
    ) +
    d.rope([mid, top], [mid, bottom]) +
    charge(
      [
        [left, y - 7],
        [left, top],
        [mid, top],
      ],
      44
    ) +
    charge(
      [
        [mid, top],
        [mid, bottom],
      ],
      22
    ) +
    charge(
      [
        [mid, top],
        [right, top],
        [right, bottom],
        [mid, bottom],
      ],
      22
    ) +
    charge(
      [
        [mid, bottom],
        [left, bottom],
        [left, y + 7],
      ],
      44
    ) +
    d.battery(left, y) +
    d.resistor(183, top) +
    d.resistor(mid, y, true) +
    d.resistor(right, y, true) +
    d.node(mid, top) +
    d.node(mid, bottom) +
    d.label("ε", left - 38, y) +
    d.label("R₁", 183, top - 26) +
    d.label("R₂", mid + 30, y) +
    d.label("R₃", right + 30, y) +
    d.velocity(114, top + 22, 48, 0, "I", "right")
  );
}

function cartPulley(t) {
  const [table, px, py] = [172, 372, 160];
  // From rest at constant acceleration: the rope moves both by the same s.
  const fall = t === undefined ? 1.6 : cycle(1.6 + t, 1.6, 1);
  const s = (44 / 1.6 ** 2) * fall ** 2 - 44;
  const rope = py - 18;
  return (
    d.fixed(52, table, 340, table) +
    d.rod(340, table, px, py) +
    d.disc(px, py, 18) +
    d.pivot(px, py) +
    d.rope([222 + s, rope], [px, rope]) +
    d.rope([px + 18, py], [px + 18, 206 + s]) +
    d.block(130 + s, 118, 92, 40, "M") +
    d.disc(150 + s, 163, 8) +
    d.disc(202 + s, 163, 8) +
    d.block(px, 206 + s, 36, 36, "m") +
    d.force(222 + s, rope, 58, 0, "T", "left") +
    d.force(px + 18, 242 + s, 0, 34, "mg", "left")
  );
}

/** Newton's cannon: the same throw, faster and faster, until the fall misses. */
function orbit() {
  const [cx, cy, earth, r] = [240, 156, 78, 102];
  const mu = 1; // units where the circular speed at r is √(µ/r)
  const circularSpeed = Math.sqrt(mu / r);
  const path = (factor, steps) =>
    d
      .integrate(
        ([x, y, vx, vy]) => {
          const k = -mu / Math.hypot(x, y) ** 3;
          return [vx, vy, k * x, k * y];
        },
        [0, r, factor * circularSpeed, 0],
        (2 * Math.PI * r) / circularSpeed / 240,
        steps
      )
      .map(([x, y]) => [cx + x, cy - y]);
  const untilGround = (points) =>
    points.slice(
      0,
      points.findIndex(([x, y]) => Math.hypot(x - cx, y - cy) < earth)
    );
  return (
    d.disc(cx, cy, earth) +
    d.predicted(untilGround(path(0.45, 240))) +
    d.predicted(untilGround(path(0.75, 240))) +
    d.travelled(path(1, 240)) +
    d.velocity(cx, cy - r, 66, 0, "v") +
    d.force(cx, cy - r, 0, 58, "mg") +
    d.body(cx, cy - r)
  );
}

/** Level flight at constant speed: four forces in two equal pairs. */
function wing() {
  const [x0, y0, chord] = [130, 150, 220];
  const [m, p, t] = [0.04, 0.4, 0.14]; // NACA 4414
  const side = (sign) =>
    Array.from({ length: 41 }, (_, i) => {
      const x = (1 - Math.cos((Math.PI * i) / 40)) / 2;
      const half =
        5 *
        t *
        (0.2969 * Math.sqrt(x) -
          0.126 * x -
          0.3516 * x ** 2 +
          0.2843 * x ** 3 -
          0.1036 * x ** 4);
      const camber =
        x < p
          ? (m / p ** 2) * (2 * p * x - x ** 2)
          : (m / (1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x ** 2);
      return [x0 + chord * x, y0 - chord * (camber + sign * half)];
    });
  const [x, y] = [x0 + chord / 4, 146]; // forces act at the quarter chord
  return (
    d.solid([...side(1), ...side(-1).reverse()]) +
    d.force(x, y, 0, -88, "L") +
    d.force(x, y, 0, 88, "mg") +
    d.force(x, y, -72, 0, "T") +
    d.force(x, y, 72, 0, "D") +
    d.node(x, y)
  );
}

/** One flash: its light is already here, its sound covers 343 m each second. */
function thunder() {
  const [x, y, second] = [70, 84, 80];
  const front = (seconds) =>
    Array.from({ length: 25 }, (_, i) => {
      const a = -0.42 + (1.12 * i) / 24;
      return [
        x + seconds * second * Math.cos(a),
        y + seconds * second * Math.sin(a),
      ];
    });
  const mark = (s) => {
    const [mx, my] = front(s).at(-1);
    return d.label(`${s}s`, mx - 4, my + 16);
  };
  return (
    d.velocity(x, y, 296, 100, "c") +
    d.predicted(front(3)) +
    d.travelled(front(1)) +
    d.travelled(front(2)) +
    mark(1) +
    mark(2) +
    mark(3) +
    d.body(x, y) +
    d.observer(416, 200)
  );
}

/** Rayleigh: scattered light goes as 1/λ⁴, over the visible 400–700 nm. */
function skyBlue() {
  const [x0, y0] = [90, 236];
  const at = (nm) => [x0 + (nm - 380) * 0.95, y0 - 176 * (400 / nm) ** 4];
  const spectrum = Array.from({ length: 61 }, (_, i) => at(400 + 5 * i));
  const drop = (nm) => {
    const [x, y] = at(nm);
    return d.predicted([
      [x0, y],
      [x, y],
      [x, y0],
    ]);
  };
  return (
    d.reference(x0, y0, 420, y0) +
    d.reference(x0, y0, x0, 40) +
    drop(450) +
    drop(650) +
    d.travelled(spectrum) +
    d.body(...at(450), 7) +
    d.body(...at(650), 7) +
    d.label("I", x0 - 18, 50) +
    d.label("λ", 414, y0 + 20) +
    d.label("450", at(450)[0], y0 + 20) +
    d.label("650", at(650)[0], y0 + 20)
  );
}

/**
 * Skin at 34 °C touching steel and wood at 20 °C, two seconds in: temperature
 * against depth, from the contact of two semi-infinite solids.
 */
function touch() {
  const erf = (z) => Math.tanh(1.202 * z); // within 2% where it is drawn
  const [skin, steel, wood] = [
    { e: 1200, alpha: 1e-7 }, // thermal effusivity, diffusivity (SI)
    { e: 13000, alpha: 1.2e-5 },
    { e: 400, alpha: 1.2e-7 },
  ];
  const [seconds, pxPerMm, x0] = [2, 20, 250];
  const y = (celsius) => 236 - (celsius - 18) * 11;
  const profile = (object) => {
    const contact = (skin.e * 34 + object.e * 20) / (skin.e + object.e);
    return Array.from({ length: 81 }, (_, i) => {
      const mm = -9 + (17 * i) / 80;
      const { alpha } = mm < 0 ? object : skin;
      const far = mm < 0 ? 20 : 34;
      const z = Math.abs(mm) / 1000 / (2 * Math.sqrt(alpha * seconds));
      return [x0 + mm * pxPerMm, y(contact + (far - contact) * erf(z))];
    });
  };
  return (
    d.reference(60, 250, 420, 250) +
    d.reference(x0, 250, x0, 40) +
    d.travelled(profile(steel)) +
    d.travelled(profile(wood)) +
    d.label("steel", 160, y(20) - 18) +
    d.label("wood", 196, y(29)) +
    d.label("skin", 370, y(34) + 18)
  );
}

/** topic → which texture sits behind it; alt → the drawing in words. */
export const COVERS = {
  BouncingBall: {
    topic: "motion",
    draw: bouncingBall,
    alt: "A ball bouncing off the four walls of a box, with its zigzag path and velocity arrow",
  },
  BallAcceleration: {
    topic: "motion",
    draw: ballAcceleration,
    alt: "A ball speeding up from rest toward the cursor, its earlier positions further and further apart",
  },
  ParabolicMotion: {
    topic: "motion",
    draw: projectile,
    alt: "A projectile on its parabolic path, with launch angle, velocity and weight",
  },
  CircularMotion: {
    topic: "motion",
    draw: circular,
    alt: "An object moving in a circle, with velocity along the tangent and acceleration toward the centre",
  },
  BallGravity: {
    topic: "forces",
    draw: ballGravity,
    alt: "A ball falling under gravity and bouncing lower each time",
  },
  InclinedPlane: {
    topic: "forces",
    draw: incline,
    alt: "A block on an inclined plane with its weight, normal force and friction",
  },
  CartPulley: {
    topic: "forces",
    draw: cartPulley,
    alt: "A cart on a table pulled over a pulley by a hanging mass, with tension and weight",
  },
  CollisionSimulation: {
    topic: "forces",
    draw: collision,
    alt: "Two blocks sliding toward each other just before a one-dimensional collision",
  },
  PiCollisions: {
    topic: "forces",
    draw: piCollisions,
    alt: "A heavy block sliding toward a small block near a wall: their collisions count the digits of pi",
  },
  ThreeBody: {
    topic: "forces",
    draw: threeBody,
    alt: "Three bodies chasing each other along a figure-eight orbit",
  },
  SpringConnection: {
    topic: "oscillations",
    draw: hangingSpring,
    alt: "A mass hanging from a spring, with its displacement and the spring force",
  },
  HorizontalSpring: {
    topic: "oscillations",
    draw: horizontalSpring,
    alt: "A block on a horizontal spring fixed to a wall, with its displacement and the restoring force",
  },
  SimplePendulum: {
    topic: "oscillations",
    draw: pendulum,
    alt: "A simple pendulum with its length, angle, weight and the arc it swings along",
  },
  DoublePendulum: {
    topic: "oscillations",
    draw: doublePendulum,
    alt: "A double pendulum and the chaotic path traced by its lower end",
  },
  RayTracing: {
    topic: "waves",
    draw: rayTracing,
    alt: "Rays of light from a camera reaching a sphere and reflecting off its surface",
  },
  KirchhoffCircuit: {
    topic: "waves",
    draw: circuit,
    alt: "An electric circuit with a battery, three resistors and the current flowing from the battery",
  },
  VectorsOperations: {
    topic: "maths",
    draw: vectors,
    alt: "Two vectors a and b and their sum, drawn with the parallelogram rule",
  },
  TrigonometricCircle: {
    topic: "maths",
    draw: trigonometric,
    alt: "The unit circle with an angle, and the sine wave it generates",
  },
  test: {
    topic: "maths",
    draw: stressTest,
    alt: "Dozens of balls and a graph of the frames drawn each second",
  },
};

/** Articles no simulation covers, by slug (the others use their simulation's). */
export const ARTICLE_COVERS = {
  "coding-a-bouncing-ball-simulation": COVERS.BouncingBall,
  "simulating-a-pendulum-in-code": COVERS.SimplePendulum,
  "simulating-air-resistance-in-code": COVERS.BallGravity,
  "why-do-astronauts-float-in-space": {
    topic: "forces",
    draw: orbit,
    alt: "Newton's cannon: faster and faster throws around the Earth, until one becomes an orbit",
  },
  "how-do-airplanes-fly": {
    topic: "forces",
    draw: wing,
    alt: "A wing section with lift, weight, thrust and drag in balance",
  },
  "why-do-we-see-lightning-before-thunder": {
    topic: "waves",
    draw: thunder,
    alt: "A lightning flash whose light reaches the observer at once while its sound is still one, two, three seconds away",
  },
  "why-is-the-sky-blue": {
    topic: "waves",
    draw: skyBlue,
    alt: "Graph of scattered light against wavelength: blue at 450 nm scatters far more than red at 650 nm",
  },
  "why-does-metal-feel-colder-than-wood": {
    topic: "maths",
    draw: touch,
    alt: "Graph of the temperature inside skin touching steel and wood: steel cools it much more",
  },
};

/** The whole cover as an inline SVG string: texture, then drawing. */
export function coverSvg(name, { texture = true } = {}) {
  const cover = COVERS[name] ?? ARTICLE_COVERS[name];
  if (!cover) throw new Error(`No cover for "${name}" in diagrams/covers.js`);
  const { width, height } = PLATE;
  return (
    `<svg class="dg" viewBox="0 0 ${width} ${height}" aria-hidden="true">` +
    (texture ? d.TEXTURES[cover.topic](width, height) : "") +
    `<g class="dg-live">${cover.draw()}</g></svg>`
  );
}

/** What goes inside `.dg-live` at time `t`, for a simulation. */
export const coverFrame = (name, t) => COVERS[name].draw(t);
