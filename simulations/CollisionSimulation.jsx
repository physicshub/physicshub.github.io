"use client";

import {
  createSimulation,
  Collisions,
  Bounds,
  LockAxis,
  Dragging,
  Vectors,
  toScreen,
  SCENE_COLORS,
} from "../app/(core)/engine/index.js";
import { toPixels } from "../app/(core)/constants/Utils.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
} from "../app/(core)/data/configs/CollisionSimulation.js";

/**
 * Head-on collision between two balls on a track.
 *
 * With the motion locked to one axis, the engine's impulse solver reduces
 * exactly to the textbook 1-D result
 *   v₁ = ((m₁ − e·m₂)u₁ + (1 + e)m₂u₂) / (m₁ + m₂)
 * so momentum is conserved for any restitution, and kinetic energy too at e = 1.
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },
  simInfoRefs: () => ({ hitRef: { current: null } }),
  restartOn: ["velocity1", "velocity2"],

  build({ world, p, inputs, bounds, infoRefs }) {
    // Balls shrink on narrow screens so the track stays readable.
    const screenScale = p.width < 600 ? 0.7 : 1;

    const trackY = bounds.height / 2;
    const left = bounds.width * 0.2;
    const right = bounds.width * 0.8;
    const span = right - left;

    const ball1 = world.addBody({
      label: "m₁",
      mass: () => inputs.mass1,
      size: () => inputs.size1 * screenScale,
      color: () => inputs.ballColor1,
      restitution: () => inputs.restitution,
      at: [left + span * 0.25, trackY],
      velocity: [inputs.velocity1, 0],
      trail: () => inputs.trailEnabled,
      trailLength: 200,
    });

    const ball2 = world.addBody({
      label: "m₂",
      mass: () => inputs.mass2,
      size: () => inputs.size2 * screenScale,
      color: () => inputs.ballColor2,
      restitution: () => inputs.restitution,
      at: [left + span * 0.75, trackY],
      // The input counts leftwards as positive: towards the other ball.
      velocity: [-inputs.velocity2, 0],
      trail: () => inputs.trailEnabled,
      trailLength: 200,
    });

    /** Velocities just before and just after the last collision. */
    infoRefs.hitRef.current = null;
    let before;
    const velocities = () => [ball1.state.velocity.x, ball2.state.velocity.x];
    world.on("collision", ({ speed }) => {
      if (speed < 1e-6) return; // stuck together and still touching
      infoRefs.hitRef.current = { before, after: velocities() };
    });

    world.add(
      { beforeStep: () => (before = velocities()) },
      LockAxis([ball1, ball2], { y: trackY }),
      Collisions(),
      // Elastic bumpers, so energy is only ever lost between the two balls.
      Bounds({ left, right, sides: ["left", "right"], restitution: 1 }),
      Dragging(),

      Vectors({
        bodies: [ball1, ball2],
        show: ["velocity"],
        scale: 20,
        labels: false,
        enabled: () => inputs.showVectors,
      }),

      trackWalls(left, right),
      labels([ball1, ball2], p)
    );

    return { ball1, ball2 };
  },

  info({ handles, infoRefs }) {
    return {
      state: {
        body1: handles.ball1,
        body2: handles.ball2,
        hit: infoRefs.hitRef.current,
      },
      context: {},
    };
  },
});

/** The two vertical bumpers the balls rebound from. */
function trackWalls(left, right) {
  return {
    zIndex: -2,
    render(ctx) {
      const { p } = ctx;
      p.push();
      p.stroke(SCENE_COLORS.ground);
      p.strokeWeight(5);
      for (const x of [left, right]) {
        const screen = toScreen({ x, y: 0 });
        p.line(screen.x, 0, screen.x, p.height);
      }
      p.pop();
    },
  };
}

/** Draws each ball's name above it. */
function labels(bodies, p) {
  return {
    zIndex: 11,
    render() {
      p.push();
      p.fill(SCENE_COLORS.ink);
      p.noStroke();
      p.textAlign(p.CENTER);
      p.textSize(p.width < 600 ? 14 : 22);
      p.textFont("sans-serif");
      for (const body of bodies) {
        const screen = toScreen(body.state.position);
        p.text(body.label, screen.x, screen.y - toPixels(body.radius) - 12);
      }
      p.pop();
    },
  };
}
