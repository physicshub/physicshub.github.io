"use client";

import {
  createSimulation,
  rk4,
  drawSegment,
  drawAnchor,
  drawPath,
  toScreen,
  SCENE_COLORS,
} from "../app/(core)/engine/index.js";
import {
  toMeters,
  toPixels,
  screenYToPhysicsY,
} from "../app/(core)/constants/Utils.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
} from "../app/(core)/data/configs/DoublePendulum.js";

/**
 * Most that an arm may turn in one RK4 step, in radians. A light arm driven by a heavy
 * bob whips round so fast that steps of a fixed length would lose its energy.
 */
const MAX_TURN = 0.01;
/** How far apart the pendulum and its twin start, in degrees. */
const TWIN_OFFSET = 0.1;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

/**
 * Double pendulum.
 *
 * The one simulation that is not built from bodies and constraints. Two rigid
 * rods leave only two degrees of freedom, θ₁ and θ₂, and the exact Lagrangian
 * equations for them are far more accurate than a constraint solver acting on
 * free point masses — which matters here, because the system is chaotic and any
 * numerical slop is amplified exponentially. The state is integrated with RK4;
 * the world is used only to draw.
 *
 * The physics always uses the lengths the reader asked for. When the two arms are
 * longer than the canvas allows, only the drawing is scaled down.
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },
  restartOn: ["initialAngle1", "initialAngle2"],

  build({ world, inputs, refs }) {
    const start = [
      toRadians(inputs.initialAngle1),
      toRadians(inputs.initialAngle2),
      0,
      0,
    ];
    release(refs, start);
    world.add(pendulumRenderer(refs, inputs), grabbing(refs, inputs));
    return {};
  },

  update({ refs, inputs, dt, steps }) {
    if (!inputs.trailEnabled) refs.trail = [];
    if (!steps || refs.dragged) return;

    const p = parameters(inputs);
    refs.state = advance(refs.state, p, dt * steps);
    refs.twin = advance(refs.twin, p, dt * steps);

    if (inputs.trailEnabled)
      refs.trail = [...refs.trail.slice(-599), joints(refs.state, p)[1]];
  },

  info({ refs, inputs }) {
    const [angle1, angle2, omega1, omega2] = refs.state;
    const p = parameters(inputs);
    const { m1, m2, L1, L2, g } = p;

    // v₁² = (L₁ω₁)², v₂² adds the second arm plus the cross term.
    const v1sq = (L1 * omega1) ** 2;
    const v2sq =
      v1sq +
      (L2 * omega2) ** 2 +
      2 * L1 * L2 * omega1 * omega2 * Math.cos(angle1 - angle2);

    // Heights above the lowest position, so the potential energy is never negative.
    const h1 = L1 * (1 - Math.cos(angle1));
    const h2 = h1 + L2 * (1 - Math.cos(angle2));

    const [, tip] = joints(refs.state, p);
    const [, twinTip] = joints(refs.twin, p);

    return {
      state: {
        angle1,
        angle2,
        omega1,
        omega2,
        tipSpeed: Math.sqrt(Math.max(0, v2sq)),
        kineticEnergy: 0.5 * m1 * v1sq + 0.5 * m2 * v2sq,
        potentialEnergy: m1 * g * h1 + m2 * g * h2,
        separation: inputs.showTwin
          ? Math.hypot(tip.x - twinTip.x, tip.y - twinTip.y)
          : null,
      },
    };
  },
});

/** Integrate for `time` seconds, in steps as short as the motion needs. */
function advance(state, p, time) {
  for (let left = time; left > 1e-12; ) {
    const [, , alpha1, alpha2] = derivatives(state, p);
    const speed = Math.max(Math.abs(state[2]), Math.abs(state[3]));
    const pull = Math.max(Math.abs(alpha1), Math.abs(alpha2));
    const step = Math.min(
      left,
      1 / 960,
      Math.max(1e-6, MAX_TURN / (speed + Math.sqrt(pull * MAX_TURN) + 1e-9))
    );
    state = rk4(state, (y) => derivatives(y, p), step);
    left -= step;
  }
  return state;
}

/** Start a run from a state, with the twin almost in the same place. */
function release(refs, state) {
  const [angle1, angle2, ...speeds] = state;
  refs.state = state;
  refs.twin = [angle1, angle2 + toRadians(TWIN_OFFSET), ...speeds];
  refs.trail = [];
  refs.dragged = null;
}

/** Nothing that is zero or negative ever reaches a denominator. */
const parameters = (inputs) => ({
  m1: Math.max(0.01, inputs.mass1),
  m2: Math.max(0.01, inputs.mass2),
  L1: Math.max(0.05, inputs.length1),
  L2: Math.max(0.05, inputs.length2),
  g: inputs.gravity,
  damping: Math.max(0, inputs.damping),
});

/**
 * Equations of motion for the double pendulum, from the Lagrangian.
 * State is [θ₁, θ₂, ω₁, ω₂]; angles are measured from the downward vertical.
 *
 * With δ = θ₁ − θ₂ they are linear in the accelerations, M·α = Q:
 *   M = [ (m₁+m₂)L₁²       m₂L₁L₂ cos δ ]   Q₁ = −m₂L₁L₂ sin δ ω₂² − (m₁+m₂)gL₁ sin θ₁ − bω₁
 *       [ m₂L₁L₂ cos δ     m₂L₂²        ]   Q₂ =  m₂L₁L₂ sin δ ω₁² − m₂gL₂ sin θ₂ − bω₂
 * where b is a viscous torque on each arm. det M = m₂L₁²L₂²(m₁ + m₂ sin²δ) > 0.
 */
function derivatives([angle1, angle2, omega1, omega2], p) {
  const { m1, m2, L1, L2, g, damping } = p;
  const delta = angle1 - angle2;
  const coupling = m2 * L1 * L2;

  const M11 = (m1 + m2) * L1 * L1;
  const M12 = coupling * Math.cos(delta);
  const M22 = m2 * L2 * L2;
  const Q1 =
    -coupling * Math.sin(delta) * omega2 ** 2 -
    (m1 + m2) * g * L1 * Math.sin(angle1) -
    damping * omega1;
  const Q2 =
    coupling * Math.sin(delta) * omega1 ** 2 -
    m2 * g * L2 * Math.sin(angle2) -
    damping * omega2;

  const det = M11 * M22 - M12 * M12;
  return [
    omega1,
    omega2,
    (M22 * Q1 - M12 * Q2) / det,
    (M11 * Q2 - M12 * Q1) / det,
  ];
}

/** Both bobs, in metres from the pivot (Y-up). */
function joints([angle1, angle2], { L1, L2 }) {
  const joint = { x: L1 * Math.sin(angle1), y: -L1 * Math.cos(angle1) };
  return [
    joint,
    { x: joint.x + L2 * Math.sin(angle2), y: joint.y - L2 * Math.cos(angle2) },
  ];
}

const bobRadius = (mass) => Math.min(36, 10 + mass * 4); // px

/** Pivot at the centre, everything scaled so that stretched arms stay in view. */
function view(p, inputs) {
  const pivot = { x: toMeters(p.width / 2), y: toMeters(p.height / 2) };
  const margin = bobRadius(inputs.mass2) + 8;
  const room = toMeters(Math.max(20, Math.min(p.width, p.height) / 2 - margin));
  const { L1, L2 } = parameters(inputs);
  const scale = Math.min(1, room / (L1 + L2));
  return {
    pivot,
    scale,
    place: ({ x, y }) => ({ x: pivot.x + x * scale, y: pivot.y + y * scale }),
  };
}

/** Rods, bobs, pivot, the tip's trace and the twin. */
function pendulumRenderer(refs, inputs) {
  return {
    zIndex: 0,
    render({ p }) {
      const { pivot, scale, place } = view(p, inputs);
      const arms = parameters(inputs);

      if (inputs.trailEnabled)
        drawPath(p, refs.trail.map(place), {
          color: inputs.bob2Color,
          weight: 1.5,
        });

      if (inputs.showTwin) {
        const [joint, tip] = joints(refs.twin, arms).map(place);
        const ghost = { color: SCENE_COLORS.guide, dashed: true };
        drawSegment(p, pivot, joint, ghost);
        drawSegment(p, joint, tip, ghost);
        p.push();
        p.noFill();
        p.stroke(SCENE_COLORS.guide);
        p.strokeWeight(2);
        for (const point of [joint, tip]) {
          const { x, y } = toScreen(point);
          p.circle(x, y, 16);
        }
        p.pop();
      }

      const [joint, tip] = joints(refs.state, arms).map(place);
      drawSegment(p, pivot, joint, { color: inputs.ropeColor });
      drawSegment(p, joint, tip, { color: inputs.ropeColor });
      drawAnchor(p, pivot, { bracket: false });

      p.push();
      p.noStroke();
      for (const [point, color, mass] of [
        [joint, inputs.bob1Color, inputs.mass1],
        [tip, inputs.bob2Color, inputs.mass2],
      ]) {
        const { x, y } = toScreen(point);
        p.fill(color);
        p.circle(x, y, bobRadius(mass) * 2);
      }
      if (scale < 1) {
        p.fill(SCENE_COLORS.guide);
        p.textSize(12);
        p.textAlign(p.LEFT, p.TOP);
        p.text(`${Math.round(scale * 100)}%`, 10, 10);
      }
      p.pop();
    },
  };
}

/** Pick up either bob, put it where you like and let it go from rest. */
function grabbing(refs, inputs) {
  const pointer = (p) => {
    const { pivot, scale } = view(p, inputs);
    return {
      x: (toMeters(p.mouseX) - pivot.x) / scale,
      y: (screenYToPhysicsY(p.mouseY) - pivot.y) / scale,
      scale,
    };
  };
  const angleOf = (from, to) => Math.atan2(to.x - from.x, from.y - to.y);

  return {
    onPointerDown({ p }) {
      const at = pointer(p);
      const bobs = joints(refs.state, parameters(inputs));
      const reach = [inputs.mass1, inputs.mass2].map(
        (mass) => bobRadius(mass) + 8
      );
      const hit = [1, 0].find(
        (i) =>
          toPixels(Math.hypot(at.x - bobs[i].x, at.y - bobs[i].y)) * at.scale <=
          reach[i]
      );
      if (hit === undefined) return;
      release(refs, [refs.state[0], refs.state[1], 0, 0]);
      refs.dragged = hit + 1;
    },
    onPointerMove({ p }) {
      if (!refs.dragged) return;
      const [joint] = joints(refs.state, parameters(inputs));
      const from = refs.dragged === 1 ? { x: 0, y: 0 } : joint;
      const next = [...refs.state];
      next[refs.dragged - 1] = angleOf(from, pointer(p));
      const { dragged } = refs;
      release(refs, next);
      refs.dragged = dragged;
    },
    onPointerUp() {
      refs.dragged = null;
    },
  };
}
