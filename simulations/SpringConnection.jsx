"use client";

import {
  createSimulation,
  Gravity,
  Damping,
  Spring,
  Rope,
  Strut,
  Dragging,
  ForceVectors,
} from "../app/(core)/engine/index.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
} from "../app/(core)/data/configs/SpringConnection.js";

/**
 * A mass hanging from a spring.
 *
 * Gravity sets the equilibrium extension (x₀ = mg/k) and the spring provides the
 * restoring force around it, so the bob oscillates about a point below the rest
 * length — the standard vertical mass–spring oscillator.
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },
  // A light bob on a stiff spring swings many times a second.
  world: { substeps: 8 },

  build({ world, inputs, bounds }) {
    const anchor = world.addAnchor(bounds.width / 2, bounds.height - 0.2);
    // It starts 1 m below the equilibrium, or less if on the way up it would then
    // hit the shortest length allowed.
    const equilibrium =
      inputs.springRestLength +
      (inputs.bobMass * inputs.gravity) / inputs.springK;
    const pull = Math.min(1, 0.95 * (equilibrium - inputs.minLength));
    const start = Math.min(equilibrium + Math.max(0, pull), inputs.maxLength);

    const bob = world.addBody({
      label: "bob",
      mass: () => inputs.bobMass,
      size: () => inputs.bobSize,
      color: () => inputs.bobColor,
      at: [anchor.state.position.x, anchor.state.position.y - start],
    });

    const spring = world.add(
      Spring(bob, anchor, () => inputs.springRestLength, {
        k: () => inputs.springK,
        color: () => inputs.springColor,
        anchorColor: () => inputs.anchorColor,
      })
    );

    world.add(
      Gravity({ g: () => inputs.gravity }),
      Damping({ c: () => inputs.bobDamping }),

      // Hard travel limits, so extreme stiffness cannot fling the bob offscreen.
      // They bounce it back, so energy is only ever lost to the damping.
      Rope(bob, anchor, () => inputs.maxLength, {
        render: "none",
        restitution: 1,
      }),
      Strut(bob, anchor, () => inputs.minLength, {
        render: "none",
        restitution: 1,
      }),

      Dragging(),
      ForceVectors({
        bodies: bob,
        // Up to 120 px for the weight, so a heavy bob keeps its arrows in view.
        scale: () =>
          Math.min(5, 120 / Math.max(1e-6, inputs.bobMass * inputs.gravity)),
      })
    );

    return { bob, anchor, spring };
  },

  info({ handles, inputs }) {
    const { bob, anchor, spring } = handles;
    return {
      state: {
        pos: bob.state.position,
        vel: bob.state.velocity,
        mass: bob.params.mass,
        k: inputs.springK,
        damping: inputs.bobDamping,
        restLength: inputs.springRestLength,
        potentialEnergyElastic: spring.potentialEnergy(),
        springForceMag: spring.force(),
        currentLengthM: spring.currentLength,
        anchorHeight: anchor.state.position.y,
      },
      context: { gravity: inputs.gravity },
    };
  },
});
