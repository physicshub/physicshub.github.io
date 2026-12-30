"use client";

import { createSimulation, MutualGravity } from "../app/(core)/engine/index.js";
import { toMeters } from "../app/(core)/constants/Utils.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
} from "../app/(core)/data/configs/ThreeBody.js";

/** Chenciner–Montgomery figure-eight orbit, in its canonical normalised units. */
const FIGURE_EIGHT = {
  positions: [
    [-0.97000436, 0.24308753],
    [0, 0],
    [0.97000436, -0.24308753],
  ],
  velocities: [
    [0.46620368, 0.43236573],
    [-0.93240737, -0.86473146],
    [0.46620368, 0.43236573],
  ],
  halfWidth: 0.97,
};

/**
 * Softening (m) only has to defuse the r → 0 singularity; keep it far below the
 * closest approach of the figure-eight or the orbit stops closing.
 */
const SOFTENING = 0.01;
/** Sub-step, as a fraction of the time scale of the closest pair. */
const STEP_FRACTION = 0.01;

/**
 * The three-body problem.
 *
 * Chaotic and stiff: close approaches produce enormous accelerations. With steps of
 * a fixed length two bodies that graze each other are flung away with energy that
 * comes from nowhere, so each sub-step is a small fraction of the time the closest
 * pair needs to fall together, √(r³/GM).
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },
  world: {
    substeps: 40,
    maxStep: ({ bodies, inputs }) =>
      STEP_FRACTION *
      Math.sqrt(
        (closestDistance(bodies) ** 2 + SOFTENING ** 2) ** 1.5 /
          Math.max(1e-9, 2 * inputs.G * inputs.mass)
      ),
  },
  simInfoRefs: () => ({ startRef: { current: 0 } }),
  // G and m also set the speeds of an exact orbit, so they start a new one.
  restartOn: ["configuration", "mass", "G", "chaos"],

  build({ world, p, inputs, bounds, infoRefs }) {
    // The same settings give the same run: chaos is deterministic, and a shared
    // link has to show what its author saw.
    p.randomSeed(1);
    const centre = { x: bounds.width / 2, y: bounds.height / 2 };
    const extent = toMeters(Math.min(p.width, p.height));

    const { positions, velocities } = initialConditions(
      inputs,
      centre,
      extent,
      () => p.random(-0.5, 0.5)
    );

    // Cancel the net drift so the system stays on screen: with no external
    // force the centre of mass moves at a constant velocity forever.
    const count = positions.length;
    const driftX = velocities.reduce((s, v) => s + v[0], 0) / count;
    const driftY = velocities.reduce((s, v) => s + v[1], 0) / count;

    const bodies = positions.map((position, i) =>
      world.addBody({
        label: `body-${i + 1}`,
        mass: () => inputs.mass,
        size: () => inputs.size,
        color: () => inputs[`color${i + 1}`],
        draggable: false,
        at: position,
        velocity: [velocities[i][0] - driftX, velocities[i][1] - driftY],
        trail: () => inputs.trailEnabled,
        trailLength: 800,
      })
    );

    world.add(MutualGravity({ G: () => inputs.G, softening: SOFTENING }));

    infoRefs.startRef.current = measure(bodies, inputs.G).energy;
    return { bodies };
  },

  info({ handles, inputs, infoRefs, world }) {
    return {
      state: {
        ...measure(handles.bodies, inputs.G),
        startEnergy: infoRefs.startRef.current,
        time: world.time,
      },
    };
  },
});

function closestDistance(bodies) {
  let closest = Infinity;
  bodies.forEach(({ state: { position: a } }, i) => {
    for (const { state } of bodies.slice(i + 1))
      closest = Math.min(
        closest,
        Math.hypot(state.position.x - a.x, state.position.y - a.y)
      );
  });
  return closest;
}

/** The conserved quantities, and how close the two nearest bodies are. */
function measure(bodies, G) {
  let kinetic = 0;
  let potential = 0;
  let angularMomentum = 0;

  const cx = bodies.reduce((sum, b) => sum + b.state.position.x, 0) / 3;
  const cy = bodies.reduce((sum, b) => sum + b.state.position.y, 0) / 3;
  bodies.forEach((a, i) => {
    const { position, velocity } = a.state;
    kinetic += a.getKineticEnergy();
    angularMomentum +=
      a.params.mass *
      ((position.x - cx) * velocity.y - (position.y - cy) * velocity.x);
    for (const b of bodies.slice(i + 1)) {
      const r = Math.hypot(
        b.state.position.x - position.x,
        b.state.position.y - position.y
      );
      // The potential of the softened force, or energy would not be conserved.
      potential -=
        (G * a.params.mass * b.params.mass) / Math.hypot(r, SOFTENING);
    }
  });
  return {
    kinetic,
    potential,
    energy: kinetic + potential,
    angularMomentum,
    closest: closestDistance(bodies),
  };
}

/**
 * Positions and velocities for the chosen preset, scaled to the canvas.
 * The first two are exact solutions; `chaos` nudges them (`random()` is in ±0.5) to
 * show which one survives it: the figure-eight does, the triangle doesn't.
 */
function initialConditions(inputs, centre, extent, random) {
  const { configuration, G, mass, chaos } = inputs;
  let positions;
  let velocities;

  if (configuration === "figure8") {
    const scale = (extent * 0.35) / FIGURE_EIGHT.halfWidth;
    // The orbit is defined for G = m = 1; rescaling space by s rescales
    // velocity by √(Gm/s) to keep it a solution.
    const vScale = Math.sqrt((G * mass) / scale);

    positions = FIGURE_EIGHT.positions.map(([x, y]) => [
      centre.x + x * scale,
      centre.y + y * scale,
    ]);
    velocities = FIGURE_EIGHT.velocities.map(([vx, vy]) => [
      vx * vScale,
      vy * vScale,
    ]);
  } else {
    const R = extent * 0.3;
    positions = [0, 1, 2].map((i) => {
      const theta = (2 * Math.PI * i) / 3 + Math.PI / 2;
      return [centre.x + R * Math.cos(theta), centre.y + R * Math.sin(theta)];
    });

    if (configuration === "lagrange") {
      // Equilateral (Lagrange) rotation for three equal masses at circumradius
      // R: the two pulls combine to Gm²/(√3R²) toward the centre, and setting
      // that equal to mω²R gives ω² = Gm / (√3·R³).
      const omega = Math.sqrt((G * mass) / (Math.sqrt(3) * R * R * R));
      velocities = positions.map(([x, y]) => [
        -omega * (y - centre.y),
        omega * (x - centre.x),
      ]);
    } else {
      // Free fall from rest, with a small kick to break the exact symmetry.
      const kick = Math.sqrt((G * mass) / R) * 0.08;
      velocities = positions.map(() => [random() * kick, random() * kick]);
    }
  }

  if (chaos > 0) {
    const positionJitter = chaos * extent * 0.04;
    const velocityJitter = chaos * Math.sqrt(G * mass) * 0.2;
    positions = positions.map(([x, y]) => [
      x + random() * positionJitter,
      y + random() * positionJitter,
    ]);
    velocities = velocities.map(([vx, vy]) => [
      vx + random() * velocityJitter,
      vy + random() * velocityJitter,
    ]);
  }

  return { positions, velocities };
}
