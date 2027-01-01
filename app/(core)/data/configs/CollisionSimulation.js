import { kineticEnergy } from "../../engine/formulas.js";

// Default simulation inputs
export const INITIAL_INPUTS = {
  // Mass of both collision bodies
  mass1: 1, // kg
  mass2: 1, // kg

  // Ball diameter in simulation units
  size1: 0.55,
  size2: 0.55,

  // Initial velocities
  velocity1: 2,
  velocity2: 2,

  // Coefficient of restitution
  restitution: 1,

  // Visual effects
  trailEnabled: true,
  showVectors: true,

  // Ball colors
  ballColor1: "#ff4444",
  ballColor2: "#4488ff",
};

// Dynamic input configuration
export const INPUT_FIELDS = [
  // Mass controls
  {
    name: "mass1",
    label: "Ball 1 mass",
    symbol: "m₁",
    unit: "kg",
    type: "number",
    min: 0.1,
    max: 20,
    step: 0.1,
    placeholder: "Enter mass of ball 1",
  },

  {
    name: "mass2",
    label: "Ball 2 mass",
    symbol: "m₂",
    unit: "kg",
    type: "number",
    placeholder: "Enter mass of ball 2",
    min: 0.1,
    max: 20,
    step: 0.1,
  },

  // Velocity controls
  {
    name: "velocity1",
    label: "Ball 1 velocity, to the right",
    symbol: "u₁",
    unit: "m/s",
    type: "number",
    min: -10,
    max: 10,
    step: 0.1,
    placeholder: "Enter velocity of ball 1",
  },

  {
    name: "velocity2",
    label: "Ball 2 velocity, to the left",
    symbol: "u₂",
    unit: "m/s",
    type: "number",
    min: -10,
    max: 10,
    step: 0.1,
    placeholder: "Enter velocity of ball 2",
  },

  // Elasticity control
  {
    name: "restitution",
    label: "Restitution",
    symbol: "e",
    type: "number",
    min: 0,
    max: 1,
    step: 0.05,
    placeholder: "0 to 1",
  },

  // Trail rendering toggle
  {
    name: "trailEnabled",
    label: "Enable trail",
    type: "checkbox",
  },

  // Velocity vector toggle
  {
    name: "showVectors",
    label: "Show vectors",
    type: "checkbox",
  },

  // Ball color controls
  {
    name: "ballColor1",
    label: "1st ball",
    type: "color",
  },

  {
    name: "ballColor2",
    label: "2nd ball",
    type: "color",
  },
];

/**
 * Signed velocities, rightwards positive. Before the first hit "before" is what the
 * balls are doing now and "after" is still to come.
 */
export const SimInfoMapper = ({ body1, body2, hit }) => {
  const m1 = body1.params.mass;
  const m2 = body2.params.mass;
  const v1 = body1.state.velocity.x;
  const v2 = body2.state.velocity.x;

  const momentum = ([a, b]) => m1 * a + m2 * b;
  const energy = ([a, b]) => kineticEnergy(m1, a) + kineticEnergy(m2, b);
  const change = (value, unit) =>
    hit
      ? `${value(hit.before).toFixed(2)} → ${value(hit.after).toFixed(2)} ${unit}`
      : `${value([v1, v2]).toFixed(2)} → … ${unit}`;
  const lost =
    hit && energy(hit.before) > 0
      ? 1 - energy(hit.after) / energy(hit.before)
      : null;

  return {
    "v₁ (velocity)": `${v1.toFixed(2)} m/s`,
    "v₂ (velocity)": `${v2.toFixed(2)} m/s`,
    "p₁ (momentum)": `${(m1 * v1).toFixed(2)} kg·m/s`,
    "p₂ (momentum)": `${(m2 * v2).toFixed(2)} kg·m/s`,
    "Eₖ₁ (kinetic energy)": `${kineticEnergy(m1, v1).toFixed(2)} J`,
    "Eₖ₂ (kinetic energy)": `${kineticEnergy(m2, v2).toFixed(2)} J`,
    "v₁, last collision": change(([a]) => a, "m/s"),
    "v₂, last collision": change(([, b]) => b, "m/s"),
    "Total momentum, last collision": change(momentum, "kg·m/s"),
    "Total kinetic energy, last collision": change(energy, "J"),
    "Kinetic energy lost":
      lost === null ? "–" : `${Math.max(0, lost * 100).toFixed(0)} %`,
    "Centre-of-mass velocity": `${((m1 * v1 + m2 * v2) / (m1 + m2)).toFixed(2)} m/s`,
  };
};
