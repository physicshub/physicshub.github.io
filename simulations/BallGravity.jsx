"use client";

import {
  createSimulation,
  Gravity,
  Wind,
  SurfaceFriction,
  Bounds,
  Dragging,
  ForceVectors,
  formulas,
} from "../app/(core)/engine/index.js";
import {
  INITIAL_INPUTS,
  INPUT_FIELDS,
  SimInfoMapper,
} from "../app/(core)/data/configs/BallGravity.js";
import useTranslation from "../app/(core)/hooks/useTranslation.ts";

/**
 * A ball falling under gravity, with wind while the canvas is pressed, ground friction and
 * bouncing walls — four independent elements acting on one body.
 */
export default createSimulation({
  config: { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper },
  simInfoRefs: () => ({ maxHeightRef: { current: 0 } }),

  build({ world, p, inputs, bounds, refs, infoRefs, setOverlay }) {
    infoRefs.maxHeightRef.current = 0;

    const ball = world.addBody({
      label: "ball",
      mass: () => inputs.mass,
      size: () => inputs.size,
      color: () => inputs.color,
      restitution: () => Math.max(0, Math.min(1, inputs.restitution)),
      // Spawns high up: 7/8 of the canvas height in Y-up coordinates.
      at: [bounds.width / 2, bounds.height * 0.875],
      trail: () => inputs.trailEnabled,
      trailLength: 150,
    });

    const dragging = Dragging({
      // A new drop: the highest point is measured from here.
      onGrab: () => (infoRefs.maxHeightRef.current = 0),
    });

    world.add(
      Gravity({ g: () => inputs.gravity }),

      // Wind only blows while the canvas is pressed somewhere other than the ball.
      Wind({
        strength: () => (refs.blowing && p.mouseIsPressed ? inputs.wind : 0),
      }),

      SurfaceFriction({
        mu: () => inputs.frictionMu,
        g: () => inputs.gravity,
      }),

      Bounds(),
      dragging,
      ForceVectors({
        bodies: ball,
        // Up to 150 px for the weight, so it stays on the canvas on any planet.
        scale: () =>
          Math.min(5, 150 / Math.max(1e-6, inputs.mass * inputs.gravity)),
      })
    );

    // The wind indicator is DOM, so the sketch pushes it out through overlay state.
    world.add({
      onPointerDown: () => {
        if (dragging.isDragging) return;
        refs.blowing = true;
        setOverlay("blowing");
      },
      onPointerUp: () => {
        refs.blowing = false;
        setOverlay(null);
      },
    });

    return { ball };
  },

  info({ handles, inputs, infoRefs }) {
    const { ball } = handles;
    const { maxHeightRef } = infoRefs;
    const height = ball.state.position.y - ball.radius;
    maxHeightRef.current = Math.max(maxHeightRef.current, height);
    const net = formulas.netForce([...ball.appliedForces.values()]);
    return {
      state: {
        height,
        maxHeight: maxHeightRef.current,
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

  overlay: ({ state }) => <WindIndicator blowing={state === "blowing"} />,
});

function WindIndicator({ blowing }) {
  const { t } = useTranslation();
  return (
    <div className={`wind-overlay ${blowing ? "blowing" : ""}`}>
      <svg
        className="wind-icon"
        viewBox="0 0 64 32"
        width="80"
        height="40"
        aria-hidden="true"
      >
        <path
          d="M2 10 Q18 5, 30 10 T62 10"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M8 20 Q22 15, 34 20 T62 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="58" cy="10" r="2" fill="currentColor" />
        <circle cx="56" cy="20" r="2" fill="currentColor" />
      </svg>
      <p>{t("Press and hold to blow")}</p>
    </div>
  );
}
