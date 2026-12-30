/**
 * The PhysicsHub diagram vocabulary. Every function is named after what the
 * mark MEANS, not what it looks like, and returns an SVG string with classes
 * only: colours and stroke widths live in styles/components/diagrams.css.
 *
 * The rules behind each mark: .claude/skills/physics-diagram/STANDARD.md
 * Coordinates are SVG pixels (Y down) on a 480×300 plate.
 */

export const PLATE = {
  width: 480,
  height: 300,
  margin: 24, // nothing but the texture goes past it
  ground: 244, // y of the floor, when there is one
  ceiling: 48, // y of the support things hang from
  body: 13, // radius of the subject
};

const n = (v) => +v.toFixed(1);
const line = (cls, x1, y1, x2, y2) =>
  `<line class="${cls}" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"/>`;
const circle = (cls, x, y, r, extra = "") =>
  `<circle class="${cls}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"${extra}/>`;
const path = (cls, points, close = false) =>
  `<path class="${cls}" d="M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}${close ? "Z" : ""}"/>`;

/* --- Text ---------------------------------------------------------------- */

/** Letters are italic (quantities), digits upright; "₀"…"₉" become subscripts. */
export function label(text, x, y, kind = "ink") {
  const body = text
    .replace(
      /[₀-₉]/g,
      (d) =>
        `<tspan class="dg-digit" dy="5" font-size="14">${d.codePointAt(0) - 0x2080}</tspan>`
    )
    .replace(/^[\d.…]+/, (d) => `<tspan class="dg-digit">${d}</tspan>`);
  return `<text class="dg-label dg-label--${kind}" x="${n(x)}" y="${n(y)}">${body}</text>`;
}

/* --- Matter: what exists ------------------------------------------------- */

/** The subject, now. A filled disc: a body whose size does not matter. */
export const body = (x, y, r = PLATE.body) => circle("dg-body", x, y, r);

/** Where the subject was, at equal time steps, oldest first. Older is fainter. */
export const past = (points, r = PLATE.body - 2) =>
  points
    .map(([x, y], i) =>
      circle(
        "dg-past",
        x,
        y,
        r,
        ` opacity="${n(0.2 + (0.6 * (i + 1)) / points.length)}"`
      )
    )
    .join("");

/** An extended object. Draw its area proportional to its mass. */
export const block = (x, y, w, h, text = "") =>
  `<rect class="dg-object" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="2"/>` +
  (text ? label(text, x + w / 2, y + h / 2) : "");

/** A round extended object: a wheel, a pulley, a sphere. */
export const disc = (x, y, r) => circle("dg-object", x, y, r);

/** Any other solid outline, e.g. a ramp. */
export const solid = (points) => path("dg-object", points, true);

/* --- Constraints: what cannot move, and what ties things together -------- */

/**
 * Something fixed to the world. Hatching always means "this cannot move" and
 * sits on the far side: to the right-hand side walking from the first point.
 */
export function fixed(x1, y1, x2, y2) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  let hatch = "";
  for (let s = 8; s <= length; s += 12) {
    const [x, y] = [x1 + ux * s, y1 + uy * s];
    hatch += line("dg-hatch", x, y, x - uy * 8 - ux * 8, y + ux * 8 - uy * 8);
  }
  return hatch + line("dg-edge", x1, y1, x2, y2);
}
export const ground = (x1 = 40, x2 = 440, y = PLATE.ground) =>
  fixed(x1, y, x2, y);
export const ceiling = (x1, x2, y = PLATE.ceiling) => fixed(x2, y, x1, y);

/** A point fixed to the world that lets things turn around it. */
export const pivot = (x, y) => circle("dg-pivot", x, y, 5);

/** Rigid: pushes and pulls. Thick. */
export const rod = (x1, y1, x2, y2) => line("dg-rod", x1, y1, x2, y2);

/** Only pulls. Thin. */
export const rope = (...points) => path("dg-rope", points);

/** Zigzag means spring and nothing else: ten coils, wider apart when stretched. */
export function spring(x1, y1, x2, y2) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  const [lead, half, coils] = [12, 11, 10];
  const points = [[x1, y1]];
  for (let i = 0; i <= 2 * coils; i++) {
    const s = lead + ((length - 2 * lead) * i) / (2 * coils);
    const o = i === 0 || i === 2 * coils ? 0 : i % 2 ? half : -half;
    points.push([x1 + ux * s - uy * o, y1 + uy * s + ux * o]);
  }
  return path("dg-rope", [...points, [x2, y2]]);
}

/* --- Vectors: length is proportional to the magnitude, tail on the body --- */

/** `at`: "tip" puts the label past the head; "left"/"right" beside the shaft. */
function vector(kind, x, y, dx, dy, text, at, openHead) {
  const length = Math.hypot(dx, dy);
  if (length < 12) return ""; // shorter than its own head: as good as zero
  const [ux, uy] = [dx / length, dy / length];
  const [tx, ty] = [x + dx, y + dy];
  const [bx, by] = [tx - ux * 11, ty - uy * 11];
  const wing = (s) => [bx - uy * 5.5 * s, by + ux * 5.5 * s];
  const head = [wing(1), [tx, ty], wing(-1)];
  // Clearance grows with the text only in the direction the text extends.
  const half = 5 * text.length;
  const past = 9 + Math.abs(ux) * half + Math.abs(uy) * 7;
  const side = 9 + Math.abs(uy) * half + Math.abs(ux) * 7;
  const [lx, ly] =
    at === "tip"
      ? [tx + ux * past, ty + uy * past]
      : at === "left"
        ? [x + dx / 2 + uy * side, y + dy / 2 - ux * side]
        : [x + dx / 2 - uy * side, y + dy / 2 + ux * side];
  return (
    line(`dg-${kind}`, x, y, openHead ? tx : bx, openHead ? ty : by) +
    (openHead
      ? path(`dg-${kind}`, head)
      : path(`dg-head dg-head--${kind}`, head, true)) +
    (text ? label(text, lx, ly, kind) : "")
  );
}

/** Velocity, current, a light ray: the thing you watch happen. */
export const velocity = (x, y, dx, dy, text = "", at = "tip") =>
  vector("motion", x, y, dx, dy, text, at, false);
/** A force: solid head. */
export const force = (x, y, dx, dy, text = "", at = "tip") =>
  vector("cause", x, y, dx, dy, text, at, false);
/** An acceleration: same colour as a force (it is its effect per kilogram), open head. */
export const acceleration = (x, y, dx, dy, text = "", at = "tip") =>
  vector("cause", x, y, dx, dy, text, at, true);
/** A given vector that is neither motion nor cause. */
export const quantity = (x, y, dx, dy, text = "", at = "tip") =>
  vector("ink", x, y, dx, dy, text, at, false);

/* --- Paths and measures --------------------------------------------------- */

/** Already happened: the path travelled, or a computed curve. */
export const travelled = (points) => path("dg-motion", points);
/** Has not happened yet, or never materialises: prediction, projection. */
export const predicted = (points, close = false) =>
  path("dg-predicted", points, close);
/** An axis or a reference level. */
export const reference = (x1, y1, x2, y2) =>
  line("dg-reference", x1, y1, x2, y2);

/** A length, between two end ticks. The label goes on the left-hand side. */
export function measure(x1, y1, x2, y2, text) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  const tick = (x, y) =>
    line("dg-reference", x - uy * 6, y + ux * 6, x + uy * 6, y - ux * 6);
  return (
    line("dg-reference", x1, y1, x2, y2) +
    tick(x1, y1) +
    tick(x2, y2) +
    label(text, (x1 + x2) / 2 + uy * 14, (y1 + y2) / 2 - ux * 14)
  );
}

/** An angle between two directions, in radians, counter-clockwise from +x. */
export function angle(x, y, r, from, to, text) {
  const at = (a, d) => [x + d * Math.cos(a), y - d * Math.sin(a)];
  const arc = Array.from({ length: 17 }, (_, i) =>
    at(from + ((to - from) * i) / 16, r)
  );
  return (
    path("dg-reference", arc) + label(text, ...at((from + to) / 2, r + 13))
  );
}

/* --- Symbols -------------------------------------------------------------- */

/** You: this point follows the reader's pointer. */
export const pointer = (x, y) =>
  `<path class="dg-object" d="M${n(x)} ${n(y)}v34l8-7 6 14 7-3-6-14h11z"/>`;
/** Whoever is looking: the camera of an optics scene. */
export const observer = (x, y) =>
  `<path class="dg-object" d="M${n(x - 28)} ${n(y)}q28-30 56 0q-28 30-56 0z"/>` +
  circle("dg-body", x, y, 7);
/** IEC resistor: a box on the wire, never a zigzag (that is a spring). */
export const resistor = (x, y, vertical = false) =>
  vertical
    ? `<rect class="dg-object" x="${n(x - 9)}" y="${n(y - 24)}" width="18" height="48"/>`
    : `<rect class="dg-object" x="${n(x - 24)}" y="${n(y - 9)}" width="48" height="18"/>`;
/** Battery on a vertical wire, long plate = positive, on top. */
export const battery = (x, y) =>
  line("dg-rod", x - 22, y - 7, x + 22, y - 7) +
  line("dg-rod", x - 11, y + 7, x + 11, y + 7);
/** Where wires meet. */
export const node = (x, y) => circle("dg-node", x, y, 4);

/* --- Background: the medium the physics happens in ------------------------ */

const range = (from, to, step) =>
  Array.from(
    { length: Math.floor((to - from) / step) + 1 },
    (_, i) => from + i * step
  );

/** One very faint texture per topic. It says which field you are in. */
export const TEXTURES = {
  // Positions sampled in space.
  motion: (w, h) =>
    range(20, h - 1, 20)
      .map((y) =>
        range(20, w - 1, 20)
          .map((x) => `M${x} ${y}h.01`)
          .join("")
      )
      .map((d) => `<path class="dg-field dg-field--dot" d="${d}"/>`)
      .join(""),
  // Lines of a uniform gravitational field, pointing down.
  forces: (w, h) =>
    `<path class="dg-field" d="${range(20, w - 1, 20)
      .map((x, i) =>
        range(i % 2 ? 6 : 26, h, 40)
          .map((y) => `M${x} ${y}v12`)
          .join("")
      )
      .join("")}"/>`,
  // The same oscillation, repeated.
  oscillations: (w, h) =>
    `<path class="dg-field" d="${range(12, h, 24)
      .map(
        (y) =>
          `M-20 ${y}` +
          range(0, w, 40)
            .map(() => "q10-10 20 0t20 0")
            .join("")
      )
      .join("")}"/>`,
  // Wavefronts leaving a source.
  waves: (w, h) =>
    range(24, Math.hypot(w, h), 24)
      .map((r) => `<circle class="dg-field" cx="0" cy="${h}" r="${r}"/>`)
      .join(""),
  // Squared paper.
  maths: (w, h) =>
    `<path class="dg-field" d="${range(20, w - 1, 20)
      .map((x) => `M${x} 0V${h}`)
      .join("")}${range(20, h - 1, 20)
      .map((y) => `M0 ${y}H${w}`)
      .join("")}"/>`,
};

/* --- Numerics shared by the drawings -------------------------------------- */

/** `count` points spread evenly along a polyline: equal times at constant speed. */
export function along(points, count) {
  const lengths = points
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  return Array.from({ length: count }, (_, k) => {
    let s = (total * k) / count;
    let i = 0;
    while (s > lengths[i]) s -= lengths[i++];
    const t = s / lengths[i];
    return points[i].map((v, axis) => v + (points[i + 1][axis] - v) * t);
  });
}

/** Fixed-step RK4 over a plain state array. Returns every state. */
export function integrate(derivative, state, dt, steps) {
  const step = (a, b, k) => a.map((v, i) => v + b[i] * k);
  const states = [state];
  for (let i = 0; i < steps; i++) {
    const k1 = derivative(state);
    const k2 = derivative(step(state, k1, dt / 2));
    const k3 = derivative(step(state, k2, dt / 2));
    const k4 = derivative(step(state, k3, dt));
    state = state.map(
      (v, j) => v + (dt / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j])
    );
    states.push(state);
  }
  return states;
}
