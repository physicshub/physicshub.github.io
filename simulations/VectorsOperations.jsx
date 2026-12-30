"use client";

import {
  createSimulation,
  Constant,
  Bounds,
  SCENE_COLORS,
} from "../app/(core)/engine/index.js";
import { SCALE } from "../app/(core)/constants/Config.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
  solve,
  usesB,
} from "../app/(core)/data/configs/VectorsOperations.js";

const PX_PER_CM = SCALE / 100;
const ORIGIN = { x: 0, y: 0 };
/** How close (px) the pointer must be to a tip to grab it. */
const REACH = 22;
/** Drawn length of a unit vector: it has no unit, so it has no real size. */
const UNIT_PX = 100;

const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
const scaled = (v, s) => ({ x: v.x * s, y: v.y * s });

/**
 * Vector operations.
 *
 * A geometry lesson: two vectors in centimetres, Y-up, from the centre of the
 * canvas (1 cm = 1 px). Their tips can be dragged and the sliders follow. The
 * optional body turns the result into a real force (F = R / cm per newton), so the
 * arithmetic has a visible consequence.
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },
  restartOn: ["physicsEnabled"],

  build({ world, inputs, bounds, refs, setInput }) {
    refs.dragging = null;

    const probe = world.addBody({
      label: "probe",
      mass: () => Math.max(0.01, inputs.massKg),
      size: 0.4,
      color: () => inputs.strokeColor,
      visible: () => inputs.physicsEnabled,
      draggable: false,
      restitution: 0.2,
      at: [bounds.width / 2, bounds.height / 2],
    });

    const newtons = (axis) => () =>
      (solve(inputs).R?.[axis] ?? 0) / Math.max(1, inputs.pxPerNewton);

    world.add(
      Constant({
        enabled: () => inputs.physicsEnabled,
        x: newtons("x"),
        y: newtons("y"),
        bodies: probe,
      }),
      Bounds({ enabled: () => inputs.physicsEnabled }),

      {
        onPointerDown({ p }) {
          const at = pointer(p);
          const { A, B } = solve(inputs);
          const tips = { A, B: add(tailOfB(inputs, A), B) };
          refs.dragging =
            (usesB(inputs) ? ["B", "A"] : ["A"]).find(
              (name) =>
                Math.hypot(at.x - tips[name].x, at.y - tips[name].y) *
                  PX_PER_CM <=
                REACH
            ) ?? null;
        },
        onPointerMove({ p }) {
          const name = refs.dragging;
          if (!name) return;
          const tail = name === "B" ? tailOfB(inputs, solve(inputs).A) : ORIGIN;
          const at = pointer(p);
          const x = at.x - tail.x;
          const y = at.y - tail.y;
          setInput(`vector${name}Mag`, Math.round(Math.hypot(x, y)));
          setInput(
            `vector${name}Angle`,
            Math.round((Math.atan2(y, x) * 180) / Math.PI)
          );
        },
        onPointerUp: () => (refs.dragging = null),
      }
    );

    return {};
  },

  draw({ p, inputs }) {
    p.push();
    p.translate(p.width / 2, p.height / 2);
    drawAxes(p);
    drawOperation(p, inputs);
    p.pop();
  },

  info: ({ inputs }) => ({ state: inputs }),
});

/** The pointer in centimetres from the centre, Y-up. */
const pointer = (p) => ({
  x: (p.mouseX - p.width / 2) / PX_PER_CM,
  y: (p.height / 2 - p.mouseY) / PX_PER_CM,
});

/** Tip to tail, B starts where A ends; otherwise both start from the centre. */
const tailOfB = ({ operation, visualizeMode }, A) =>
  operation === "+" && visualizeMode === "triangle" ? A : ORIGIN;

// -----------------------------------------------------------------------------
// Drawing: vectors in centimetres, turned into pixels only here.
// -----------------------------------------------------------------------------

const px = (v) => ({ x: v.x * PX_PER_CM, y: -v.y * PX_PER_CM });

function drawAxes(p) {
  p.push();
  p.stroke(`${SCENE_COLORS.guide}80`);
  p.strokeWeight(1);
  p.line(-p.width / 2, 0, p.width / 2, 0);
  p.line(0, -p.height / 2, 0, p.height / 2);
  // One mark every 50 cm.
  const every = 50 * PX_PER_CM;
  for (let x = every; x < p.width / 2; x += every)
    for (const side of [-x, x]) p.line(side, -3, side, 3);
  for (let y = every; y < p.height / 2; y += every)
    for (const side of [-y, y]) p.line(-3, side, 3, side);
  p.pop();
}

function dashed(p, from, to) {
  const a = px(from);
  const b = px(to);
  p.push();
  p.stroke(SCENE_COLORS.guide);
  p.strokeWeight(1.5);
  p.drawingContext.setLineDash([6, 6]);
  p.line(a.x, a.y, b.x, b.y);
  p.drawingContext.setLineDash([]);
  p.pop();
}

/** An arrow with its name beside the middle, on the outer side. */
function arrow(p, tail, vector, name, color, weight) {
  const a = px(tail);
  const b = px(add(tail, vector));
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length < 1) return;

  const head = Math.min(length, 8 + weight * 2.5);
  const ux = (b.x - a.x) / length;
  const uy = (b.y - a.y) / length;
  const neck = { x: b.x - ux * head, y: b.y - uy * head };

  p.push();
  p.stroke(color);
  p.strokeWeight(weight);
  p.line(a.x, a.y, neck.x, neck.y);
  p.noStroke();
  p.fill(color);
  p.triangle(
    b.x,
    b.y,
    neck.x - uy * head * 0.45,
    neck.y + ux * head * 0.45,
    neck.x + uy * head * 0.45,
    neck.y - ux * head * 0.45
  );
  p.fill(SCENE_COLORS.ink);
  p.textSize(16);
  p.textAlign(p.CENTER, p.CENTER);
  p.text(name, (a.x + b.x) / 2 + uy * 18, (a.y + b.y) / 2 - ux * 18);
  p.pop();
}

/** Marks a tip that can be dragged. */
function handle(p, tip) {
  const { x, y } = px(tip);
  p.push();
  p.noFill();
  p.stroke(SCENE_COLORS.guide);
  p.strokeWeight(1.5);
  p.circle(x, y, 22);
  p.pop();
}

/** Arc from angle `from` to `to`, the short way round, with a label. */
function angleArc(p, from, to, label) {
  let sweep = to - from;
  if (sweep > Math.PI) sweep -= 2 * Math.PI;
  if (sweep < -Math.PI) sweep += 2 * Math.PI;
  // p5 angles grow clockwise on screen, ours anticlockwise.
  const [start, end] =
    sweep > 0 ? [-from - sweep, -from] : [-from, -from - sweep];

  p.push();
  p.noFill();
  p.stroke(SCENE_COLORS.guide);
  p.strokeWeight(1.5);
  if (Math.abs(sweep) > 0.01) p.arc(0, 0, 80, 80, start, end);
  p.noStroke();
  p.fill(SCENE_COLORS.ink);
  p.textSize(14);
  p.textAlign(p.CENTER, p.CENTER);
  const middle = from + sweep / 2;
  p.text(label, Math.cos(middle) * 58, -Math.sin(middle) * 58);
  p.pop();
}

function drawOperation(p, inputs) {
  const { operation, visualizeMode, strokeWeight: weight } = inputs;
  const { A, B, R } = solve(inputs);
  const tail = tailOfB(inputs, A);
  const tipOfB = add(tail, B);
  const result = SCENE_COLORS.marker;
  const parallelogram = visualizeMode === "parallelogram";

  if (inputs.showComponents) {
    const corners = usesB(inputs)
      ? [
          [ORIGIN, A],
          [tail, tipOfB],
        ]
      : [[ORIGIN, A]];
    for (const [from, to] of corners) {
      const corner = { x: to.x, y: from.y };
      dashed(p, from, corner);
      dashed(p, corner, to);
    }
  }

  if (operation === "cross") {
    // |A×B| is the area of this parallelogram.
    p.push();
    p.noStroke();
    p.fill(`${result}33`);
    p.beginShape();
    for (const corner of [ORIGIN, A, add(A, B), B]) {
      const { x, y } = px(corner);
      p.vertex(x, y);
    }
    p.endShape(p.CLOSE);
    p.pop();
  }
  if (operation === "cross" || (operation === "+" && parallelogram)) {
    dashed(p, A, add(A, B));
    dashed(p, B, add(A, B));
  }

  if (operation === "dot") {
    // The projection of B on A: A·B is |A| times its (signed) length.
    const share = (A.x * B.x + A.y * B.y) / Math.max(1e-9, A.x ** 2 + A.y ** 2);
    const foot = scaled(A, share);
    dashed(p, B, foot);
    arrow(p, ORIGIN, foot, "", result, weight + 4);
  }

  if (operation === "normalize") {
    p.push();
    p.noFill();
    p.stroke(SCENE_COLORS.guide);
    p.strokeWeight(1.5);
    p.circle(0, 0, UNIT_PX * 2);
    p.pop();
  }

  // The scaled vector lies on A: the wider one goes under.
  if (operation === "x") arrow(p, ORIGIN, R, "s·A", result, weight + 4);

  arrow(p, ORIGIN, A, "A", inputs.strokeColor, weight);
  handle(p, A);
  if (usesB(inputs)) {
    arrow(p, tail, B, "B", inputs.strokeColor, weight);
    handle(p, tipOfB);
  }

  switch (operation) {
    case "+":
      arrow(p, ORIGIN, R, "A + B", result, weight + 1);
      break;
    case "-":
      if (parallelogram) {
        // A − B built as A + (−B).
        const minusB = scaled(B, -1);
        arrow(p, ORIGIN, minusB, "−B", SCENE_COLORS.guide, weight);
        dashed(p, A, R);
        dashed(p, minusB, R);
        arrow(p, ORIGIN, R, "A − B", result, weight + 1);
      } else {
        // What has to be added to B to get A: from the tip of B to the tip of A.
        arrow(p, B, R, "A − B", result, weight + 1);
      }
      break;
    case "normalize":
      arrow(p, ORIGIN, scaled(R, UNIT_PX / PX_PER_CM), "Â", result, weight + 1);
      break;
    case "dot":
    case "cross":
      angleArc(p, Math.atan2(A.y, A.x), Math.atan2(B.y, B.x), "θ");
      break;
  }
}
