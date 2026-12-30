"use client";

import {
  createSimulation,
  Spring,
  Strut,
  LockAxis,
  Bounds,
  SurfaceFriction,
  Dragging,
  Damping,
  ForceVectors,
  toScreen,
  drawCoil,
  drawAnchor,
  SCENE_COLORS,
} from "../app/(core)/engine/index.js";
import { toPixels } from "../app/(core)/constants/Utils.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
  G,
} from "../app/(core)/data/configs/HorizontalSpring.js";

/** Height of the floor the block slides on, in metres. */
const GROUND_Y = 0.5;
/** Horizontal position of the wall the spring is bolted to, in metres. */
const WALL_X = 0.2;

/**
 * A block on a horizontal spring.
 *
 * Bolted to the block, the spring pulls and pushes: simple harmonic motion. Not
 * bolted, it can only push, so the block is launched when it passes the rest
 * length, coasts to the bumper on the right and comes back.
 *
 * Two different losses: a dashpot (F = −c·v, the swings shrink exponentially) and
 * dry friction with the floor (F = μmg, they shrink by the same amount each time).
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },
  restartOn: ["initialDisplacement", "attached"],
  // A light block on a stiff spring swings many times a second.
  world: { substeps: 8 },

  build({ world, inputs, bounds }) {
    const shortest = () =>
      Math.min(inputs.minCompressionLength, inputs.springRestLength);
    /** Where the block's centre is when the spring is `length` long. */
    const centreAt = (length) => WALL_X + length + block.radius;

    const block = world.addBody({
      label: "block",
      mass: () => inputs.bobMass,
      size: () => inputs.bobSize,
      shape: "square",
      color: () => inputs.bobColor,
    });
    const start = Math.max(
      shortest(),
      inputs.springRestLength + inputs.initialDisplacement
    );
    block.setPosition(
      Math.min(centreAt(start), bounds.width - block.radius),
      GROUND_Y + block.radius
    );

    // The spring ends on the block's left face. Moving its fixed end by the same
    // half side makes the distance between the two centres the spring's length.
    const anchor = () => ({
      x: WALL_X + block.radius,
      y: GROUND_Y + block.radius,
    });

    const spring = world.add(
      Spring(block, anchor, () => inputs.springRestLength, {
        k: () => inputs.springK,
        oneWay: () => (inputs.attached ? undefined : "push"),
        // Drawn by springVisual below, which leaves it at rest once the block is gone.
        render: "none",
      })
    );

    world.add(
      Damping({ bodies: block, c: () => inputs.bobDamping }),
      // After the forces it opposes.
      SurfaceFriction({
        mu: () => inputs.frictionMu,
        surfaceY: GROUND_Y,
        g: G,
      }),

      LockAxis(block, { y: () => GROUND_Y + block.radius }),

      // The coil cannot be compressed past its solid length.
      Strut(block, anchor, shortest, { render: "none", restitution: 1 }),
      Bounds({ sides: ["right"], restitution: 1 }),

      Dragging({
        project: (body, ctx) => ({
          x: Math.min(
            Math.max(centreAt(shortest()), ctx.target.x),
            ctx.bounds.width - block.radius
          ),
          y: GROUND_Y + block.radius,
        }),
      }),

      ForceVectors({
        bodies: block,
        // Up to 150 px for the force at the start.
        scale: () =>
          Math.min(
            5,
            150 /
              Math.max(1, inputs.springK * Math.abs(inputs.initialDisplacement))
          ),
      }),

      scenery(),
      springVisual(block, spring, inputs)
    );

    return { block, spring };
  },

  info({ handles, inputs }) {
    const { block, spring } = handles;
    const inContact = inputs.attached || spring.displacement() < 0;

    return {
      state: {
        vel: block.state.velocity,
        mass: block.params.mass,
        k: inputs.springK,
        damping: inputs.bobDamping,
        attached: inputs.attached,
        displacement: spring.displacement(),
        // Both are zero once the block has separated from the spring.
        potentialEnergyElastic: inContact ? spring.potentialEnergy() : 0,
        springForce: inContact ? spring.force() : 0,
        friction: Math.abs(block.appliedForces.get("friction")?.x ?? 0),
        length: spring.currentLength,
      },
    };
  },
});

/** Hatched wall and floor, and the bumper on the right edge. */
function scenery() {
  return {
    zIndex: -3,
    render({ p }) {
      const groundY = toScreen({ x: 0, y: GROUND_Y }).y;
      const wallX = toPixels(WALL_X);

      p.push();
      p.stroke(SCENE_COLORS.ground);
      p.strokeWeight(1);
      for (let x = 18; x < p.width + 18; x += 18)
        p.line(x, groundY, x - 14, groundY + 14);
      for (let y = 0; y < groundY; y += 18) p.line(0, y + wallX, wallX, y);

      p.strokeWeight(3);
      p.line(0, groundY, p.width, groundY);
      p.line(wallX, 0, wallX, groundY);
      p.line(p.width - 1, 0, p.width - 1, groundY);
      p.pop();
    },
  };
}

/**
 * The coil follows the block while it touches it, and stays at its rest length
 * once a block that isn't bolted to it has left.
 */
function springVisual(block, spring, inputs) {
  return {
    zIndex: -1,
    render({ p }) {
      const y = GROUND_Y + block.radius;
      const rest = inputs.springRestLength;
      const length = inputs.attached
        ? spring.currentLength
        : Math.min(spring.currentLength, rest);
      const wall = { x: WALL_X, y };

      // Where the force is zero.
      p.push();
      p.stroke(SCENE_COLORS.guide);
      p.strokeWeight(1);
      p.drawingContext.setLineDash([5, 5]);
      const mark = toScreen({ x: WALL_X + rest, y: GROUND_Y });
      p.line(mark.x, mark.y, mark.x, mark.y - toPixels(block.params.size) - 24);
      p.drawingContext.setLineDash([]);
      p.pop();

      drawCoil(
        p,
        wall,
        { x: WALL_X + length, y },
        { color: inputs.springColor }
      );
      drawAnchor(p, wall, { color: inputs.anchorColor, bracket: false });
    },
  };
}
