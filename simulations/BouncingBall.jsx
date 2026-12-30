"use client";

import {
  createSimulation,
  Gravity,
  Bounds,
  Dragging,
  ForceVectors,
  RESTING_SPEED,
  formulas,
} from "../app/(core)/engine/index.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
} from "../app/(core)/data/configs/BouncingBall.js";

/**
 * A ball bouncing in a box.
 *
 * `Bounds` compensates for the work gravity does while the ball is overlapping
 * the floor within a step, so restitution = 1 really is lossless and the ball
 * returns to its release height indefinitely.
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },
  simInfoRefs: () => ({ dropRef: { current: null } }),
  restartOn: ["velocityX"],

  build({ world, inputs, bounds, infoRefs }) {
    /** What is measured since the ball was last let go. */
    const newDrop = () =>
      (infoRefs.dropRef.current = { maxHeight: 0, bounces: 0, rebound: null });
    newDrop();

    const ball = world.addBody({
      label: "ball",
      mass: () => inputs.mass,
      size: () => inputs.size,
      color: () => inputs.ballColor,
      restitution: () => inputs.restitution,
      // Released just under the ceiling.
      at: [bounds.width / 2, bounds.height - (inputs.size / 2 + 0.3)],
      velocity: [inputs.velocityX, 0],
      trail: () => inputs.trailEnabled,
      trailLength: 200,
    });

    world.add(
      Gravity({ g: () => inputs.gravity }),
      Bounds(),

      // Grabbing the ball starts a new drop.
      Dragging({ onGrab: newDrop }),

      ForceVectors({
        bodies: ball,
        // Up to 150 px for the weight, so it stays on the canvas on any planet.
        scale: () =>
          Math.min(10, 150 / Math.max(1e-6, inputs.mass * inputs.gravity)),
      })
    );

    world.on("bounce", ({ side, speed }) => {
      if (side !== "bottom" || speed < RESTING_SPEED) return;
      const drop = infoRefs.dropRef.current;
      drop.bounces += 1;
      // It leaves at e·v, and rises until that speed is spent: h = (e·v)² / 2g.
      drop.rebound =
        inputs.gravity > 0
          ? (ball.params.restitution * speed) ** 2 / (2 * inputs.gravity)
          : null;
    });

    return { ball };
  },

  info({ handles, inputs, infoRefs }) {
    const { ball } = handles;
    const drop = infoRefs.dropRef.current;
    const height = ball.state.position.y - ball.radius;
    drop.maxHeight = Math.max(drop.maxHeight, height);
    const net = formulas.netForce([...ball.appliedForces.values()]);
    return {
      state: {
        ...drop,
        height,
        vel: ball.state.velocity,
        acceleration: ball.isDragged
          ? 0
          : Math.hypot(net.x, net.y) / ball.params.mass,
        mass: ball.params.mass,
        kineticEnergy: ball.getKineticEnergy(),
      },
      context: { gravity: inputs.gravity },
    };
  },
});
