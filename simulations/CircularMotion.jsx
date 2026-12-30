"use client";

import {
  createSimulation,
  CircularPath,
  ForceVectors,
  Vectors,
} from "../app/(core)/engine/index.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
} from "../app/(core)/data/configs/CircularMotion.js";

/**
 * Uniform circular motion.
 *
 * The trajectory is prescribed by a CircularPath rather than emerging from an
 * integrated centripetal force: with ω = v/r fixed by the inputs, the motion is
 * exactly uniform and cannot drift, which is what "uniform" is supposed to mean.
 * The constraint still publishes the force it implies (F = mω²r, inward), so the
 * force diagram shows the real centripetal force. Switch that force off and nothing
 * bends the path any more: the ball leaves along the tangent.
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },

  build({ world, inputs, bounds }) {
    const centre = world.addAnchor(bounds.width / 2, bounds.height / 2);

    const ball = world.addBody({
      label: "ball",
      mass: () => inputs.mass,
      size: () => inputs.size,
      color: () => inputs.color,
      draggable: false,
      at: [bounds.width / 2 + inputs.radius, bounds.height / 2],
      trail: () => inputs.trailEnabled,
      trailLength: 200,
    });

    world.add(
      CircularPath(ball, centre, () => inputs.radius, {
        // ω = v / r keeps the tangential speed equal to the requested value.
        omega: () => (inputs.radius > 0 ? inputs.speed / inputs.radius : 0),
        enabled: () => inputs.forceOn,
      }),

      ForceVectors({
        bodies: ball,
        // Up to 120 px, so a fast tight circle keeps its arrow on the canvas.
        scale: () =>
          Math.min(
            10,
            (120 * inputs.radius) /
              Math.max(1e-6, inputs.mass * inputs.speed ** 2)
          ),
        enabled: () => inputs.showVectors,
      }),
      Vectors({
        bodies: ball,
        show: ["velocity"],
        scale: () => Math.min(15, 120 / Math.max(1e-6, inputs.speed)),
        enabled: () => inputs.showVectors,
      })
    );

    return { ball, centre };
  },

  info({ handles, inputs }) {
    const { ball, centre } = handles;
    const dx = ball.state.position.x - centre.state.position.x;
    const dy = ball.state.position.y - centre.state.position.y;
    return {
      state: {
        angle: (Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI),
        distance: Math.hypot(dx, dy),
        speed: ball.speed,
        radius: inputs.radius,
        mass: inputs.mass,
        forceOn: inputs.forceOn,
      },
      context: {},
    };
  },
});
