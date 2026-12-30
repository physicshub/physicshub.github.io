"use client";

import {
  createSimulation,
  collide1D,
  Vectors,
  toScreen,
  SCENE_COLORS,
} from "../app/(core)/engine/index.js";
import { toMeters, toPixels } from "../app/(core)/constants/Utils.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
} from "../app/(core)/data/configs/PiCollisions.js";

const EPSILON = 1e-12;
const CONTACT_EPSILON = 1e-10;
/** Past this many in one step the blocks only lag behind the clock: none is skipped. */
const MAX_EVENTS_PER_FRAME = 10000;

const number = (value, fallback = 0) =>
  Number.isFinite(Number(value)) ? Number(value) : fallback;
const positive = (value, fallback) =>
  Math.max(EPSILON, number(value, fallback));

/**
 * The π collision counter.
 *
 * With a perfectly elastic wall and a mass ratio of 100ⁿ, the number of
 * collisions is the first n+1 digits of π. That result is exact, so the
 * simulation has to be exact too: an impulse solver stepping through time would
 * miss collisions and quietly change the count. Instead this advances the blocks
 * *event by event* — solve for the next contact time, jump straight to it,
 * resolve it analytically, repeat — so no collision can ever be missed and no
 * energy is lost to integration error.
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },
  simInfoRefs: () => ({
    statsRef: { current: { collisions: 0 } },
  }),
  // The count only means something if the run is made from start to end with the
  // same blocks.
  restartOn: [
    "smallBlockMass",
    "largeBlockMass",
    "smallBlockVelocityInitial",
    "largeBlockVelocityInitial",
    "smallBlockSize",
    "largeBlockSize",
    "wallGap",
  ],

  build({ world, p, inputs, infoRefs }) {
    const smallSize = positive(inputs.smallBlockSize, 0.5);
    const largeSize = positive(inputs.largeBlockSize, 1);
    const gap = Math.max(0, number(inputs.wallGap, INITIAL_INPUTS.wallGap));

    const smallStartX = smallSize / 2 + gap;
    const largeStartX = Math.max(
      smallStartX + smallSize / 2 + largeSize / 2 + 0.5,
      toMeters(p.width * 0.72)
    );

    // Blocks rest on the floor, so their centres sit half a side above it.
    const small = world.addBody({
      label: "m₁",
      shape: "square",
      kinematic: true,
      mass: () => positive(inputs.smallBlockMass, 1),
      size: smallSize,
      color: () => inputs.smallBlockColor,
      draggable: false,
      at: [smallStartX, smallSize / 2],
      velocity: [number(inputs.smallBlockVelocityInitial, 0), 0],
    });

    const large = world.addBody({
      label: "m₂",
      shape: "square",
      kinematic: true,
      mass: () => positive(inputs.largeBlockMass, 100),
      size: largeSize,
      color: () => inputs.largeBlockColor,
      draggable: false,
      at: [largeStartX, largeSize / 2],
      velocity: [number(inputs.largeBlockVelocityInitial, -1), 0],
    });

    infoRefs.statsRef.current = { collisions: 0 };

    world.add(
      eventDrivenCollisions(small, large, infoRefs.statsRef),

      Vectors({
        bodies: [small, large],
        show: ["velocity"],
        // The small block gets √(m₂/m₁) times faster than the large one: 120 px at most.
        scale: () => {
          const v = Math.max(small.speed, large.speed);
          return Math.min(45, 120 / Math.max(1e-6, v));
        },
        labels: false,
        enabled: () => inputs.showVectors,
      }),

      wallAndFloor(),
      blockLabels([small, large])
    );

    return { small, large };
  },

  info({ handles, inputs, infoRefs }) {
    return {
      state: {
        m1: handles.small.params.mass,
        m2: handles.large.params.mass,
        v1: handles.small.state.velocity.x,
        v2: handles.large.state.velocity.x,
        collisions: infoRefs.statsRef.current.collisions,
        // The π count assumes the small block waits at rest for the large one.
        countsPi:
          inputs.smallBlockVelocityInitial === 0 &&
          inputs.largeBlockVelocityInitial < 0,
      },
    };
  },
});

/**
 * Exact event-driven integration of the two blocks.
 *
 * Replaces the whole force/integrate pipeline for these bodies: between
 * collisions they move at constant velocity, so the trajectory is known in
 * closed form and only the contact times need solving.
 */
function eventDrivenCollisions(small, large, statsRef) {
  const leftEdge = (body) => body.state.position.x - body.radius;
  const rightEdge = (body) => body.state.position.x + body.radius;

  /** Time until the small block reaches the wall at x = 0, or Infinity. */
  const timeToWall = () => {
    const v = small.state.velocity.x;
    if (v >= 0) return Infinity;
    const edge = leftEdge(small);
    return edge <= 0 ? 0 : -edge / v;
  };

  /** Time until the two blocks touch, or Infinity if they are not closing. */
  const timeToContact = () => {
    const closingSpeed = small.state.velocity.x - large.state.velocity.x;
    if (closingSpeed <= EPSILON) return Infinity;
    const separation = leftEdge(large) - rightEdge(small);
    return separation <= CONTACT_EPSILON ? 0 : separation / closingSpeed;
  };

  const advance = (dt) => {
    small.state.position.x += small.state.velocity.x * dt;
    large.state.position.x += large.state.velocity.x * dt;
  };

  return {
    type: "integrator",

    beforeStep(ctx) {
      let remaining = ctx.dt;
      let events = 0;

      while (remaining > EPSILON && events < MAX_EVENTS_PER_FRAME) {
        const wall = timeToWall();
        const contact = timeToContact();
        const next = Math.min(wall, contact);

        if (!Number.isFinite(next) || next > remaining) {
          advance(remaining);
          return;
        }

        advance(Math.max(0, next));
        remaining -= Math.max(0, next);

        if (wall <= contact) {
          // Perfectly elastic reflection off an immovable wall.
          small.state.position.x = small.radius;
          if (small.state.velocity.x < 0) {
            small.state.velocity.x *= -1;
            statsRef.current.collisions += 1;
          }
        } else {
          const { v1, v2 } = collide1D(
            small.params.mass,
            small.state.velocity.x,
            large.params.mass,
            large.state.velocity.x,
            1
          );
          small.state.velocity.x = v1;
          large.state.velocity.x = v2;
          // Place them exactly in contact, never overlapping.
          large.state.position.x =
            small.state.position.x + small.radius + large.radius;
          statsRef.current.collisions += 1;
        }

        events += 1;
      }
    },

    /** Keep both blocks sitting on the floor as their sizes change. */
    afterStep() {
      small.state.position.y = small.radius;
      large.state.position.y = large.radius;
      small.state.velocity.y = 0;
      large.state.velocity.y = 0;
    },
  };
}

function wallAndFloor() {
  return {
    zIndex: -2,
    render(ctx) {
      const { p } = ctx;
      const floorY = toScreen({ x: 0, y: 0 }).y;

      p.push();
      p.stroke(SCENE_COLORS.ground);
      p.strokeWeight(4);
      p.line(0, floorY, p.width, floorY);
      p.strokeWeight(5);
      p.line(0, floorY - 220, 0, floorY);
      p.pop();
    },
  };
}

function blockLabels(bodies) {
  return {
    zIndex: 11,
    render(ctx) {
      const { p } = ctx;
      p.push();
      p.fill(SCENE_COLORS.ink);
      p.noStroke();
      p.textAlign(p.CENTER);
      p.textSize(p.width < 600 ? 12 : 16);
      p.textFont("sans-serif");
      for (const body of bodies) {
        const screen = toScreen(body.state.position);
        p.text(body.label, screen.x, screen.y - (toPixels(body.radius) + 14));
      }
      p.pop();
    },
  };
}
