"use client";

import {
  createSimulation,
  PointAttraction,
  SpeedLimit,
  Bounds,
  Vectors,
  toScreen,
  SCENE_COLORS,
} from "../app/(core)/engine/index.js";
import { toMeters, screenYToPhysicsY } from "../app/(core)/constants/Utils.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
} from "../app/(core)/data/configs/BallAcceleration.js";

/**
 * Constant acceleration toward a moving target.
 *
 * The pull does not weaken with distance — `falloff: "constant"` — so the ball
 * always overshoots and orbits the cursor, which is the point: it shows that
 * acceleration sets the *change* in velocity, not the velocity itself.
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },

  build({ world, inputs, bounds, refs }) {
    // Until the pointer enters the canvas there is still something to chase.
    refs.target = { x: bounds.width * 0.75, y: bounds.height * 0.7 };

    const ball = world.addBody({
      label: "ball",
      mass: 1,
      size: () => inputs.size,
      color: () => inputs.color,
      restitution: 1,
      at: [bounds.width / 2, bounds.height / 2],
      trail: () => inputs.trailEnabled,
      trailLength: 200,
    });

    world.add(
      PointAttraction({
        center: () => refs.target,
        strength: () => inputs.acceleration,
        falloff: "constant",
        label: "applied",
      }),

      SpeedLimit(ball, () => inputs.maxspeed),
      Bounds(),

      Vectors({
        bodies: ball,
        show: ["velocity", "acceleration"],
        scale: 10,
      }),

      crosshair(refs)
    );

    return { ball };
  },

  // The target stays where the pointer left the canvas, so adjusting a slider
  // doesn't drag the ball away.
  update({ p, refs }) {
    const { mouseX: x, mouseY: y } = p;
    if (x > 0 && x < p.width && y > 0 && y < p.height)
      refs.target = { x: toMeters(x), y: screenYToPhysicsY(y) };
  },

  info({ handles, inputs, refs }) {
    const { position, velocity } = handles.ball.state;
    return {
      state: {
        position,
        velocity,
        distance: Math.hypot(
          refs.target.x - position.x,
          refs.target.y - position.y
        ),
        acceleration: inputs.acceleration,
        maxspeed: inputs.maxspeed,
      },
      context: {},
    };
  },
});

/** Marks the target the ball is accelerating toward. */
function crosshair(refs) {
  return {
    zIndex: 12,
    render({ p }) {
      const { x, y } = toScreen(refs.target);
      p.push();
      p.noFill();
      p.stroke(SCENE_COLORS.guide);
      p.strokeWeight(2);
      p.circle(x, y, 20);
      p.line(x - 10, y, x + 10, y);
      p.line(x, y - 10, x, y + 10);
      p.pop();
    },
  };
}
