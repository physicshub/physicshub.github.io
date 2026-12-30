import { pendulumPeriod, pendulumPeriodAt } from "../../engine/formulas.js";

// app/data/configs/SimplePendulum.js

// Valori iniziali della simulazione (SI)
export const INITIAL_INPUTS = {
  length: 3,
  mass: 1,
  gravity: 9.81,
  damping: 0.1,
  initialAngle: 45,
  showForces: true,
  showComponents: false,
  trailEnabled: true,
  bobColor: "#3b82f6",
  ropeColor: "#9ca3af",
};

// Campi per DynamicInputs
export const INPUT_FIELDS = [
  {
    name: "length",
    label: "Length",
    symbol: "L",
    unit: "m",
    type: "number",
    min: 1,
    max: 5,
    step: 0.1,
  },
  {
    name: "mass",
    label: "Mass",
    symbol: "m",
    unit: "kg",
    type: "number",
    min: 0.5,
    max: 5,
    step: 0.1,
  },
  {
    name: "gravity",
    label: "Gravity",
    symbol: "g",
    unit: "m/s²",
    type: "number",
    min: 0,
    max: 25,
    step: 0.1,
  },
  {
    name: "damping",
    label: "Damping",
    symbol: "b",
    unit: "s⁻¹",
    type: "number",
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    name: "initialAngle",
    label: "Initial angle",
    symbol: "θ₀",
    unit: "°",
    type: "number",
    min: -170,
    max: 170,
    step: 1,
  },
  {
    name: "showForces",
    label: "Show forces",
    type: "checkbox",
  },
  {
    name: "showComponents",
    label: "Show components",
    type: "checkbox",
  },
  {
    name: "trailEnabled",
    label: "Show trail",
    type: "checkbox",
  },
  {
    name: "bobColor",
    label: "Bob color",
    type: "color",
  },
  {
    name: "ropeColor",
    label: "Rope color",
    type: "color",
  },
];

export const SimInfoMapper = (state, { gravity, tension }) => {
  const { kineticEnergy, potentialEnergy, mass, length } = state;
  const energy = kineticEnergy + potentialEnergy;

  // The swing turns back where all the energy is potential: E = mgL(1 − cos θₘₐₓ).
  const cosMax = gravity > 0 ? 1 - energy / (mass * gravity * length) : 1;
  const swings = gravity > 0 && cosMax > -1;
  const amplitude = swings ? Math.acos(Math.min(1, cosMax)) : 0;

  return {
    "θ (angle)": `${((state.angleRad * 180) / Math.PI).toFixed(1)}°`,
    "θₘₐₓ (amplitude)": swings
      ? `${((amplitude * 180) / Math.PI).toFixed(1)}°`
      : "– (goes all the way round)",
    "T (small swings, 2π√(L/g))":
      gravity > 0 ? `${pendulumPeriod(length, gravity).toFixed(3)} s` : "–",
    "T (at this amplitude)": swings
      ? `${pendulumPeriodAt(length, gravity, amplitude).toFixed(3)} s`
      : "–",
    "ω (angular velocity)": `${state.angularVel.toFixed(2)} rad/s`,
    "v (speed)": `${state.velocity.mag().toFixed(2)} m/s`,
    "h (above the lowest point)": `${state.height.toFixed(2)} m`,
    "Fₜ (tension)": `${tension.toFixed(2)} N`,
    "Eₖ (kinetic energy)": `${kineticEnergy.toFixed(2)} J`,
    "Eₚ (potential energy)": `${potentialEnergy.toFixed(2)} J`,
    "Eₜₒₜ (total energy)": `${energy.toFixed(2)} J`,
  };
};
