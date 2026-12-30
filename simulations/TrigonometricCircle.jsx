"use client";

import { createSimulation, SCENE_COLORS } from "../app/(core)/engine/index.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
  formatAngle,
  formatValue,
} from "../app/(core)/data/configs/TrigonometricCircle.js";

/**
 * Trigonometric Circle — a pure-math laboratory, not a physics sim.
 *
 * First panel: the unit circle with a draggable, turning point P at angle θ.
 * The selected function is the cyan segment (sin and cos are the legs of the
 * reference triangle; tan, cot, sec, csc are read where the line OP meets the
 * tangents x = 1 and y = 1, the classic construction).
 *
 * Second panel: its graph over one turn, A·f(ωθ + φ), or an inverse function
 * over its principal branch. For a bounded function one unit is as long as the
 * radius of the circle, so a plain sin θ is level with P: the wave is the
 * height of the point.
 *
 * No physics runs here: there is no force to integrate, so the whole sim is
 * drawn in pixel space by the draw hook and the angle lives in refs, advanced
 * by the fixed dt the runtime provides (like VectorsOperations).
 */

const TURN = 2 * Math.PI;
const toRadians = (degrees) => (degrees * Math.PI) / 180;
const wrap = (value, period) => ((value % period) + period) % period;

/** An input as a number: while the reader is typing it can be "", "-" or "2.". */
const number = (inputs, name) => {
  const value = parseFloat(inputs[name]);
  return Number.isFinite(value) ? value : INITIAL_INPUTS[name];
};

export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },

  build({ world, inputs, refs }) {
    const degrees = number(inputs, "initialAngle");
    refs.theta = wrap(toRadians(degrees), TURN);
    refs.dragging = null;

    world.add({
      onPointerDown(ctx) {
        refs.dragging = panelAt(ctx.p, inputs);
        if (!refs.dragging) return;
        ctx.handles.turning = false; // nothing left to stop, see update
        // Whoever takes the point wants to look at an angle: let it stay there.
        if (inputs.autoRotate) ctx.setInput("autoRotate", false);
        followPointer(ctx);
      },
      onPointerMove(ctx) {
        if (refs.dragging) followPointer(ctx);
      },
      onPointerUp() {
        refs.dragging = null;
      },
    });

    // The angle and rotation last read from the inputs, to notice when the
    // reader changes them. Not in refs: stepping back never rewinds the inputs.
    return { asked: degrees, turning: inputs.autoRotate };
  },

  update(ctx) {
    const { inputs, refs, handles, setInput, dt, steps } = ctx;
    const asked = parseFloat(inputs.initialAngle);

    // While dragging, the inputs may still be a render behind the pointer.
    if (refs.dragging) return;

    if (Number.isFinite(asked) && asked !== handles.asked) {
      handles.asked = asked;
      refs.theta = wrap(toRadians(asked), TURN);
      if (inputs.autoRotate) setInput("autoRotate", false);
    } else if (handles.turning && !inputs.autoRotate) {
      // Stopped: the slider, and so a shared link, takes the angle on screen.
      setAngle(ctx, (refs.theta * 180) / Math.PI);
    }
    handles.turning = inputs.autoRotate;

    if (inputs.autoRotate) {
      const speed = toRadians(number(inputs, "rotationSpeed"));
      refs.theta = wrap(refs.theta + speed * dt * steps, TURN);
    }
  },

  draw({ p, inputs, refs }) {
    const area = layout(p);
    const scene = readScene(inputs, refs.theta);

    p.push();
    p.textFont("sans-serif");
    drawCirclePanel(p, area, scene);
    drawGraphPanel(p, area, scene);
    p.pop();

    p.cursor(
      refs.dragging ? "grabbing" : panelAt(p, inputs) ? "grab" : "default"
    );
  },

  info({ refs, inputs }) {
    const { theta } = refs;
    const scene = readScene(inputs, theta);
    const values = Object.fromEntries(
      Object.entries(FUNCTIONS).map(([name, { f }]) => [name, f(theta)])
    );
    return {
      state: {
        ...values,
        ...scene.point,
        theta,
        exact: scene.exact,
        inverse: Boolean(scene.inverse),
      },
      context: {},
    };
  },
});

// -----------------------------------------------------------------------------
// Pointer interaction
// -----------------------------------------------------------------------------

/** Which panel the pointer can move the angle from: "circle", "graph" or null. */
function panelAt(p, inputs) {
  const { cx, cy, R, graph } = layout(p);
  const { mouseX: x, mouseY: y } = p;
  if (Math.hypot(x - cx, y - cy) <= R * LABEL_RADIUS) return "circle";
  const inGraph =
    x >= graph.x0 && x <= graph.x1 && y >= graph.y0 && y <= graph.y1;
  // The x axis of an inverse function is not an angle.
  return inGraph && !INVERSES[inputs.model] ? "graph" : null;
}

function followPointer(ctx) {
  const { p, inputs, refs } = ctx;
  const { cx, cy, graph } = layout(p);
  let degrees;
  if (refs.dragging === "circle") {
    // p5's y points down, the plane's points up.
    degrees = (Math.atan2(cy - p.mouseY, p.mouseX - cx) * 180) / Math.PI;
  } else {
    const along = (p.mouseX - graph.x0) / (graph.x1 - graph.x0);
    degrees = Math.min(1, Math.max(0, along)) * 360;
  }
  if (inputs.snapSpecial) degrees = Math.round(degrees / 15) * 15;
  setAngle(ctx, degrees);
}

/** Put P at an angle and write it to its slider, to a tenth of a degree. */
function setAngle({ inputs, refs, handles, setInput }, degrees) {
  const angle = wrap(Math.round(degrees * 10) / 10, 360);
  refs.theta = toRadians(angle);
  handles.asked = angle;
  if (inputs.initialAngle !== angle) setInput("initialAngle", angle);
}

// -----------------------------------------------------------------------------
// Functions
// -----------------------------------------------------------------------------

const { sin, cos } = Math;
/** a / b, or null where the function has no value. */
const over = (a, b) => (Math.abs(b) < 1e-9 ? null : a / b);

/** `pole`: where its first asymptote is; the others follow every π. */
const FUNCTIONS = {
  sin: { ratio: "opposite / hypotenuse", f: sin, df: cos },
  cos: { ratio: "adjacent / hypotenuse", f: cos, df: (t) => -sin(t) },
  tan: {
    ratio: "opposite / adjacent",
    pole: Math.PI / 2,
    f: (t) => over(sin(t), cos(t)),
    df: (t) => 1 / cos(t) ** 2,
  },
  cot: {
    ratio: "adjacent / opposite",
    pole: 0,
    f: (t) => over(cos(t), sin(t)),
    df: (t) => -1 / sin(t) ** 2,
  },
  sec: {
    ratio: "hypotenuse / adjacent",
    pole: Math.PI / 2,
    f: (t) => over(1, cos(t)),
    df: (t) => sin(t) / cos(t) ** 2,
  },
  csc: {
    ratio: "hypotenuse / opposite",
    pole: 0,
    f: (t) => over(1, sin(t)),
    df: (t) => -cos(t) / sin(t) ** 2,
  },
};

/** `branch`: the angles it can answer. `x` and `y`: the window of its graph. */
const INVERSES = {
  arcsin: {
    of: "sin",
    branch: [-Math.PI / 2, Math.PI / 2],
    domain: [-1, 1],
    x: [-1.2, 1.2],
    y: [-1.9, 1.9],
    f: Math.asin,
    df: (x) => 1 / Math.sqrt(1 - x * x),
  },
  arccos: {
    of: "cos",
    branch: [0, Math.PI],
    domain: [-1, 1],
    x: [-1.2, 1.2],
    y: [-0.4, 3.5],
    f: Math.acos,
    df: (x) => -1 / Math.sqrt(1 - x * x),
  },
  arctan: {
    of: "tan",
    branch: [-Math.PI / 2, Math.PI / 2],
    domain: [-4, 4],
    x: [-4, 4],
    y: [-1.9, 1.9],
    f: Math.atan,
    df: (x) => 1 / (1 + x * x),
  },
  arccot: {
    of: "cot",
    branch: [0, Math.PI],
    domain: [-4, 4],
    x: [-4, 4],
    y: [-0.4, 3.5],
    f: (x) => Math.atan2(1, x),
    df: (x) => -1 / (1 + x * x),
  },
};

/** Everything the two panels need, from the inputs and the angle. */
function readScene(inputs, theta) {
  const inverse = INVERSES[inputs.model];
  const name = inverse ? inverse.of : inputs.model;
  const scene = {
    inputs,
    theta,
    inverse,
    name, // the function drawn as a segment on the circle
    value: FUNCTIONS[name].f(theta),
    A: number(inputs, "amplitude"),
    w: number(inputs, "frequency"),
    phi: number(inputs, "phase"),
    exact: !inputs.autoRotate,
  };
  return { ...scene, point: graphPoint(scene) };
}

/** A·f(ωx + φ), or null at an asymptote. */
function generalized({ name, A, w, phi }, x) {
  const y = FUNCTIONS[name].f(w * x + phi);
  return y === null ? null : A * y;
}

/** The point of the graph for the current angle, and the slope there. */
function graphPoint(scene) {
  const { inverse, name, value, theta, A, w, phi } = scene;
  if (inverse) {
    if (value === null) return { x: null, y: null, slope: null };
    return { x: value, y: inverse.f(value), slope: inverse.df(value) };
  }
  const y = generalized(scene, theta);
  const slope = y === null ? null : A * w * FUNCTIONS[name].df(w * theta + phi);
  return { x: theta, y, slope };
}

// -----------------------------------------------------------------------------
// Layout and marks
// -----------------------------------------------------------------------------

/** Where the names of the special angles sit, in radii. */
const LABEL_RADIUS = 1.28;

/** Side by side, or the graph under the circle on a phone. */
function layout({ width, height }) {
  const wide = width > height * 1.15;
  const split = wide ? width * 0.46 : height * 0.58;
  const circle = wide
    ? { x0: 0, x1: split, y0: 32, y1: height - 32 }
    : { x0: 0, x1: width, y0: 28, y1: split - 26 };
  const graph = wide
    ? { x0: split + 52, x1: width - 20, y0: 40, y1: height - 40 }
    : // Below it, on phones, is the button of the live values.
      { x0: 44, x1: width - 16, y0: split + 26, y1: height - 76 };
  const room = Math.min(circle.x1 - circle.x0, circle.y1 - circle.y0) / 2;
  return {
    circle,
    graph,
    cx: (circle.x0 + circle.x1) / 2,
    cy: (circle.y0 + circle.y1) / 2,
    R: Math.max(20, (room - 14) / LABEL_RADIUS),
  };
}

function drawLine(p, from, to, color, weight = 1, dash = []) {
  p.stroke(color);
  p.strokeWeight(weight);
  p.drawingContext.setLineDash(dash);
  p.line(from.x, from.y, to.x, to.y);
  p.drawingContext.setLineDash([]);
}

/** Counterclockwise arc between two angles of the plane. */
function drawArc(p, x, y, r, from, to, color, weight) {
  p.stroke(color);
  p.strokeWeight(weight);
  const ctx = p.drawingContext;
  ctx.beginPath();
  ctx.arc(x, y, r, -from, -to, true);
  ctx.stroke();
}

function drawText(p, text, x, y, options = {}) {
  const { size = 13, color = SCENE_COLORS.ink, align = p.CENTER } = options;
  p.noStroke();
  p.textSize(size);
  p.textAlign(align, p.CENTER);
  if (options.plate) {
    const w = p.textWidth(text) + 6;
    const left = align === p.CENTER ? x - w / 2 : align === p.LEFT ? x - 3 : x - w + 3; // prettier-ignore
    p.fill(SCENE_COLORS.paper);
    p.rect(left, y - size / 2 - 2, w, size + 4, 3);
  }
  p.fill(color);
  p.text(text, x, y);
}

/** The end of a segment that may run to infinity, stopped at the panel's edge. */
function stopAt(box, from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  let t = 1;
  if (dx) t = Math.min(t, ((dx > 0 ? box.x1 : box.x0) - from.x) / dx);
  if (dy) t = Math.min(t, ((dy > 0 ? box.y1 : box.y0) - from.y) / dy);
  return { x: from.x + dx * t, y: from.y + dy * t };
}

const between = (a, b, t) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

// -----------------------------------------------------------------------------
// Circle panel
// -----------------------------------------------------------------------------

function drawCirclePanel(p, area, scene) {
  const { cx, cy, R, circle } = area;
  const { inputs, theta, inverse, name, exact } = scene;
  const { guide, ink, marker, paper } = SCENE_COLORS;
  const [c, s] = [cos(theta), sin(theta)];
  const at = (u, v) => ({ x: cx + u * R, y: cy - v * R });
  const O = at(0, 0);
  const P = at(c, s);

  drawLine(p, at(-1.15, 0), at(1.15, 0), guide);
  drawLine(p, at(0, -1.15), at(0, 1.15), guide);
  p.noFill();
  p.stroke(ink);
  p.strokeWeight(2);
  p.circle(cx, cy, 2 * R);

  for (let deg = 0; deg < 360; deg += 15) {
    const a = toRadians(deg);
    const special = deg % 30 === 0 || deg % 45 === 0;
    const tick = special ? 0.05 : 0.025;
    const [u, v] = [cos(a), sin(a)];
    drawLine(p, at(u * (1 - tick), v * (1 - tick)), at(u * (1 + tick), v * (1 + tick)), guide); // prettier-ignore
    if (special && inputs.showAngles) {
      const { x, y } = at(u * LABEL_RADIUS, v * LABEL_RADIUS);
      const text = formatAngle(a, inputs.angleUnit, true);
      drawText(p, text, x, y, { size: 11, color: guide });
    }
  }

  if (inputs.showTriangle) {
    const F = at(c, 0);
    p.noStroke();
    p.fill(`${ink}14`);
    p.triangle(O.x, O.y, F.x, F.y, P.x, P.y);
    // The right angle, while there is room for its mark.
    if (Math.min(Math.abs(c), Math.abs(s)) * R > 16) {
      const [dx, dy] = [-Math.sign(c) * 8, -Math.sign(s) * 8];
      drawLine(p, { x: F.x + dx, y: F.y }, { x: F.x + dx, y: F.y + dy }, guide);
      drawLine(p, { x: F.x, y: F.y + dy }, { x: F.x + dx, y: F.y + dy }, guide);
    }
  }

  if (inputs.showProjections) {
    drawLine(p, P, at(c, 0), guide, 1, [4, 4]);
    drawLine(p, P, at(0, s), guide, 1, [4, 4]);
  }

  // An inverse only answers with angles of its principal branch.
  if (inverse) {
    drawArc(p, cx, cy, R, ...inverse.branch, marker, 4);
    const answer = scene.point.y;
    if (answer !== null) {
      const Q = at(cos(answer), sin(answer));
      drawLine(p, O, Q, marker, 1.5, [4, 4]);
      p.stroke(marker);
      p.strokeWeight(2);
      p.fill(paper);
      p.circle(Q.x, Q.y, 12);
    }
  }

  drawLine(p, O, P, ink, 2);
  drawSegments(p, area, scene, at);

  drawArc(p, cx, cy, R * 0.22, 0, theta, guide, 1.5);
  const label = at(0.34 * cos(theta / 2), 0.34 * sin(theta / 2));
  drawText(p, "θ", label.x, label.y);

  p.stroke(paper);
  p.strokeWeight(3);
  p.fill(inputs.pointColor);
  p.circle(P.x, P.y, 20);

  const angle = ["deg", "rad"].map((unit) => formatAngle(theta, unit, exact));
  drawText(
    p,
    `θ = ${angle.join(" = ")}   P = (${formatValue(c, exact)}, ${formatValue(s, exact)})`,
    cx,
    circle.y0 - 14
  );
  const ratio = inputs.showTriangle ? `${FUNCTIONS[name].ratio} = ` : "";
  drawText(
    p,
    `${name} θ = ${ratio}${formatValue(scene.value, exact)}`,
    cx,
    circle.y1 + 16
  );
}

/** The functions as lengths; the selected one is cyan and drawn last. */
function drawSegments(p, { circle, R }, { inputs, theta, name }, at) {
  const { guide, ink, marker } = SCENE_COLORS;
  const [c, s] = [cos(theta), sin(theta)];
  const [tan, cot] = [FUNCTIONS.tan.f(theta), FUNCTIONS.cot.f(theta)];
  const O = at(0, 0);
  const F = at(c, 0);
  // Where the line OP meets the tangents x = 1 and y = 1, if it does.
  const T = tan === null ? null : at(1, tan);
  const C = cot === null ? null : at(cot, 1);
  const ends = {
    sin: [F, at(c, s)],
    cos: [O, F],
    tan: [at(1, 0), T],
    cot: [at(0, 1), C],
    sec: [O, T],
    csc: [O, C],
  };

  const shown = new Set(
    inputs.showSix
      ? Object.keys(ends)
      : inputs.showTriangle
        ? ["sin", "cos"]
        : []
  );
  shown.delete(name); // added again at the end, to be drawn on top
  shown.add(name);

  const onRight = shown.has("tan") || shown.has("sec");
  if (onRight) drawLine(p, at(1, -1.15), at(1, 1.15), guide);
  if (shown.has("cot") || shown.has("csc"))
    drawLine(p, at(-1.15, 1), at(1.15, 1), guide);
  if (name === "tan" && T) drawLine(p, O, stopAt(circle, O, T), guide, 1, [4, 4]); // prettier-ignore
  if (name === "cot" && C) drawLine(p, O, stopAt(circle, O, C), guide, 1, [4, 4]); // prettier-ignore

  const visible = [...shown]
    .filter((key) => ends[key][1])
    .map((key) => [key, ends[key][0], stopAt(circle, ...ends[key])]);
  for (const [key, from, to] of visible)
    drawLine(p, from, to, key === name ? marker : ink, key === name ? 4 : 2);

  for (const [key, from, to] of visible) {
    // Nothing to name when the segment has shrunk to a point.
    if (Math.hypot(to.x - from.x, to.y - from.y) < 0.08 * R) continue;
    const mid = between(from, to, 0.5);
    const style = {
      plate: true,
      size: 12,
      color: key === name ? marker : ink,
    };
    const text = `${key} θ`;
    if (key === "sin") {
      // Outside the triangle, unless the tangent x = 1 needs that place.
      const side = (c >= 0 ? 1 : -1) * (onRight ? -1 : 1);
      style.align = side > 0 ? p.LEFT : p.RIGHT;
      drawText(p, text, mid.x + side * 9, mid.y, style);
    } else if (key === "cos") {
      drawText(p, text, mid.x, mid.y + (s >= 0 ? 14 : -14), style);
    } else if (key === "tan") {
      drawText(p, text, mid.x + 9, mid.y, { ...style, align: p.LEFT });
    } else if (key === "cot") {
      drawText(p, text, mid.x, mid.y - 13, style);
    } else {
      // sec and csc lie on the same line: name them at different points of it.
      const { x, y } = between(from, to, key === "sec" ? 0.85 : 0.6);
      drawText(p, text, x, y, style);
    }
  }
}

// -----------------------------------------------------------------------------
// Graph panel
// -----------------------------------------------------------------------------

function drawGraphPanel(p, { graph, cx, cy, R }, scene) {
  const { inputs, inverse, name, point, theta, exact, A, w, phi } = scene;
  const { guide, ink, marker, paper } = SCENE_COLORS;
  const { pole } = FUNCTIONS[name];
  const plain = A === 1 && w === 1 && phi === 0;
  const width = graph.x1 - graph.x0;
  const height = graph.y1 - graph.y0;

  // Bounded functions share the circle's scale while they fit in the panel.
  const half =
    pole === undefined
      ? Math.max(height / 2 / R, Math.abs(A) * 1.1)
      : Math.max(4, Math.abs(A) * 2);
  const [xMin, xMax] = inverse ? inverse.x : [0, TURN];
  const [yMin, yMax] = inverse ? inverse.y : [-half, half];
  const mapX = (x) => graph.x0 + ((x - xMin) / (xMax - xMin)) * width;
  const mapY = (y) => graph.y1 - ((y - yMin) / (yMax - yMin)) * height;

  // Scales: angles by quarter turns, plain numbers by round steps.
  const angleText = (a) => formatAngle(a, inputs.angleUnit, true);
  const numberText = (v) => String(Number(v.toPrecision(3))).replace("-", "−");
  const quarter = Math.PI / 2;
  for (const x of ticks(
    xMin,
    xMax,
    inverse || width > 240 ? (inverse ? 1 : quarter) : Math.PI
  )) {
    const px = mapX(x);
    if (inputs.showGrid)
      drawLine(p, { x: px, y: graph.y0 }, { x: px, y: graph.y1 }, `${guide}38`);
    drawText(p, (inverse ? numberText : angleText)(x), px, graph.y1 + 12, {
      size: 11,
      color: guide,
    });
  }
  for (const y of ticks(yMin, yMax, inverse ? quarter : roundStep(half))) {
    const py = mapY(y);
    if (inputs.showGrid)
      drawLine(p, { x: graph.x0, y: py }, { x: graph.x1, y: py }, `${guide}38`);
    drawText(p, (inverse ? angleText : numberText)(y), graph.x0 - 7, py, {
      size: 11,
      color: guide,
      align: p.RIGHT,
    });
  }
  drawLine(p, { x: graph.x0, y: mapY(0) }, { x: graph.x1, y: mapY(0) }, guide);
  drawLine(p, { x: mapX(0), y: graph.y0 }, { x: mapX(0), y: graph.y1 }, guide);

  // Everything steep is cut at the edge of the panel.
  const ctx = p.drawingContext;
  p.push();
  ctx.beginPath();
  ctx.rect(graph.x0, graph.y0, width, height);
  ctx.clip();

  if (inverse) {
    drawCurve(p, inverse.f, inverse.domain, mapX, mapY, marker, 2.5);
  } else {
    if (inputs.showAsymptotes && pole !== undefined)
      for (const x of asymptotes(pole, w, phi, width))
        drawLine(p, { x: mapX(x), y: graph.y0 }, { x: mapX(x), y: graph.y1 }, guide, 1, [4, 4]); // prettier-ignore

    // The function before A, ω and φ, to see what they change.
    if (!plain) {
      const { f } = FUNCTIONS[name];
      drawCurve(p, f, [xMin, xMax], mapX, mapY, guide, 1.5, [2, 4], pole);
    }
    const f = (x) => generalized(scene, x);
    drawCurve(p, f, [xMin, xMax], mapX, mapY, marker, 2.5, [], pole, w, phi);
  }

  if (point.x !== null) {
    const px = mapX(point.x);
    drawLine(p, { x: px, y: graph.y0 }, { x: px, y: graph.y1 }, guide, 1, [2, 4]); // prettier-ignore
    if (point.y !== null) {
      const py = mapY(point.y);
      drawLine(p, { x: graph.x0, y: py }, { x: px, y: py }, guide, 1, [2, 4]);
      if (inputs.showTangent && Number.isFinite(point.slope)) {
        const dx = width / (xMax - xMin);
        const dy = (-point.slope * height) / (yMax - yMin);
        const k = 55 / Math.hypot(dx, dy); // always as long on screen
        drawLine(p, { x: px - dx * k, y: py - dy * k }, { x: px + dx * k, y: py + dy * k }, ink, 2); // prettier-ignore
      }
      p.stroke(paper);
      p.strokeWeight(2);
      p.fill(inputs.pointColor);
      p.circle(px, py, 13);
    }
  }
  p.pop();

  // sin θ is the height of P: join the two when they are level.
  const P = { x: cx + R * cos(theta), y: cy - R * sin(theta) };
  if (!inverse && name === "sin" && plain && Math.abs(mapY(point.y) - P.y) < 1)
    drawLine(p, P, { x: graph.x0, y: P.y }, guide, 1, [2, 4]);

  const title = inverse
    ? `${inputs.model}(${name} θ) = ${inputs.model}(${formatValue(point.x, exact)}) = ${formatAngle(point.y, inputs.angleUnit, exact)}`
    : `y = ${formula(scene)} = ${formatValue(point.y, exact)}`;
  drawText(p, title, (graph.x0 + graph.x1) / 2, graph.y0 - 14);
}

/** Multiples of `step` inside a range. */
function ticks(min, max, step) {
  const first = Math.ceil(min / step - 1e-9);
  const count = Math.floor(max / step + 1e-9) - first + 1;
  return Array.from({ length: count }, (_, i) => (first + i) * step);
}

/** A step of 1, 2 or 5 × 10ⁿ that gives an axis from −half to half 4 to 9 ticks. */
function roundStep(half) {
  const power = 10 ** Math.floor(Math.log10(half / 2));
  return power * [1, 2, 5, 10].find((m) => m * power >= half / 4);
}

/** Angles of one turn where ωx + φ = pole + kπ; none if too close to see. */
function asymptotes(pole, w, phi, width) {
  const gap = Math.PI / Math.abs(w);
  if (!Number.isFinite(gap) || (gap / TURN) * width < 4) return [];
  const first = wrap((pole - phi) / w, gap);
  return ticks(0, TURN - first, gap).map((x) => first + x);
}

/** A curve sampled at every pixel and lifted across its asymptotes. */
function drawCurve(
  p,
  f,
  [from, to],
  mapX,
  mapY,
  color,
  weight,
  dash = [],
  pole,
  w = 1,
  phi = 0
) {
  // prettier-ignore
  const samples = Math.ceil(mapX(to) - mapX(from));
  const branch = (x) =>
    pole === undefined ? 0 : Math.floor((w * x + phi - pole) / Math.PI);
  const ctx = p.drawingContext;
  p.stroke(color);
  p.strokeWeight(weight);
  ctx.setLineDash(dash);
  ctx.beginPath();
  let last = null; // the branch being drawn, null when the pen is up
  for (let i = 0; i <= samples; i++) {
    const x = from + (i / samples) * (to - from);
    const y = f(x);
    if (y === null) {
      last = null;
      continue;
    }
    if (last === branch(x)) ctx.lineTo(mapX(x), mapY(y));
    else ctx.moveTo(mapX(x), mapY(y));
    last = branch(x);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

/** "1.5 sin(2θ + 0.5)", without the parts that change nothing. */
function formula({ name, A, w, phi }) {
  const text = (v) => String(Number(v.toFixed(3))).replace("-", "−");
  const factor = (v) => (v === 1 ? "" : v === -1 ? "−" : text(v));
  const angle = `${factor(w)}θ`;
  const shift = phi && ` ${phi < 0 ? "−" : "+"} ${text(Math.abs(phi))}`;
  const before = factor(A) && `${factor(A)}${A === -1 ? "" : " "}`;
  return shift || angle !== "θ"
    ? `${before}${name}(${angle}${shift || ""})`
    : `${before}${name} θ`;
}
