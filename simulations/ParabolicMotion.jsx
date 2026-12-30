"use client";

import {
  createSimulation,
  Gravity,
  Wind,
  Drag,
  Ground,
  Dragging,
  ForceVectors,
  drawPath,
  drawSegment,
  toScreen,
  SCENE_COLORS,
  formulas,
} from "../app/(core)/engine/index.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
  computeProjectileAnalytics,
} from "../app/(core)/data/configs/ParabolicMotion.js";

/**
 * Projectile motion.
 *
 * The ball is launched analytically (the predicted parabola comes from the
 * closed-form solution) but flies numerically, so switching on quadratic drag
 * or wind makes the real path visibly depart from the ideal guide.
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },
  world: { substeps: 8 }, // only for the drag: without it one step is exact
  simInfoRefs: () => ({ flightRef: { current: null } }),
  // Everything that changes the flight; looks and toggles leave it alone.
  restartOn: [
    "v0",
    "angle",
    "h0",
    "mass",
    "size",
    "gravity",
    "dragCoeff",
    "wind",
  ],

  build({ world, inputs, bounds, refs, infoRefs }) {
    const ball = world.addBody({
      label: "ball",
      mass: () => Math.max(inputs.mass, 0.1),
      size: () => inputs.size,
      color: () => inputs.ballColor,
      restitution: 0,
      // Positioned by launch() at the end of build, which owns the whole
      // launch state so there is only one definition of where the ball starts.
      at: [0, 0],
      trail: () => inputs.trailEnabled,
      trailLength: 200,
    });

    const fire = () => launch({ ball, world, inputs, bounds, refs, infoRefs });

    const dragging = Dragging({
      // Let go somewhere else, it falls from there: measured from scratch, and the
      // prediction made for the launch no longer applies.
      onRelease: (body) => {
        const { x, y } = body.state.position;
        infoRefs.flightRef.current = newFlight({ x, y }, world.time, null);
        refs.predictedPath = [];
      },
    });

    world.add(
      Gravity({ g: () => inputs.gravity }),
      Drag({ c: () => inputs.dragCoeff }),
      // The input is an acceleration (m/s²), so it has to scale with mass to
      // become a force — otherwise a heavier ball would drift just as far.
      Wind({ strength: () => inputs.wind, perMass: true }),

      // Only a floor: the projectile is meant to be able to fly off screen. It
      // stops where it lands, so the distance on screen is the range.
      Ground({ y: 0, friction: 1 }),

      dragging,
      ForceVectors({
        bodies: ball,
        // Up to 120 px for the weight, so it stays on the canvas on any planet.
        scale: () =>
          Math.min(10, 120 / Math.max(1e-6, inputs.mass * inputs.gravity)),
        enabled: () => inputs.showVectors,
      }),

      trajectoryGuide(refs, inputs),

      // Double-clicking anywhere fires the projectile again.
      { onDoubleClick: fire }
    );

    world.on("bounce", ({ time }) => {
      const flight = infoRefs.flightRef.current;
      if (flight.landed) return;
      flight.landed = { x: ball.state.position.x, time };
    });
    fire();

    return { ball };
  },

  info({ handles, world, infoRefs }) {
    const { ball } = handles;
    const flight = infoRefs.flightRef.current;
    const { x, y } = ball.state.position;
    flight.apex = Math.max(flight.apex, y - ball.radius);
    return {
      state: {
        height: y - ball.radius,
        vel: ball.state.velocity,
        distance: (flight.landed?.x ?? x) - flight.start.x,
        elapsed: (flight.landed?.time ?? world.time) - flight.startTime,
        landed: flight.landed !== null,
        apex: flight.apex,
        stats: flight.stats,
      },
    };
  },
});

/** What the readout measures about one flight. */
const newFlight = (start, startTime, stats) => ({
  start,
  startTime,
  stats,
  apex: 0,
  landed: null,
});

/** Reset the ball to the launch state implied by the current inputs. */
function launch({ ball, world, inputs, bounds, refs, infoRefs }) {
  const radius = inputs.size / 2;
  // Close to the edge it is thrown away from, to leave room for the flight.
  const margin = radius + 0.3;
  const startX = inputs.angle > 90 ? bounds.width - margin : margin;

  // h₀ is the height of the ball above the ground, so its centre sits one
  // radius higher. This keeps the input, the height readout and the drop
  // height used below all measuring the same thing.
  const dropHeight = Math.max(0, inputs.h0);
  const startY = dropHeight + radius;

  const analytics = computeProjectileAnalytics({
    v0: inputs.v0,
    angleDeg: inputs.angle,
    // The ball lands when it *touches* the floor, i.e. when its centre is back
    // at y = radius — the fall is measured between those two centres, not down
    // to y = 0. Using startY here overstated both flight time and range.
    h0: dropHeight,
    gravity: inputs.gravity,
  });

  ball.setPosition(startX, startY);
  ball.setVelocity(analytics.vx0, analytics.vy0);
  ball.clearTrail();

  infoRefs.flightRef.current = newFlight(
    { x: startX, y: startY },
    world.time,
    analytics
  );

  refs.predictedPath = formulas.projectilePath(
    { x: startX, y: startY },
    analytics,
    inputs.gravity
  );
}

/** The ideal, drag-free parabola plus a landing marker. */
function trajectoryGuide(refs, inputs) {
  return {
    zIndex: -1,
    render(ctx) {
      const path = refs.predictedPath;
      if (!inputs.showGuides || !path || path.length < 2) return;

      drawPath(ctx.p, path, { color: SCENE_COLORS.guide });

      const landing = path[path.length - 1];
      const screen = toScreen(landing);

      drawSegment(
        ctx.p,
        landing,
        { x: landing.x, y: 0 },
        { color: SCENE_COLORS.marker, weight: 1, dashed: true }
      );

      ctx.p.push();
      ctx.p.stroke(SCENE_COLORS.marker);
      ctx.p.strokeWeight(2);
      ctx.p.line(screen.x - 8, screen.y, screen.x + 8, screen.y);
      ctx.p.pop();
    },
  };
}
