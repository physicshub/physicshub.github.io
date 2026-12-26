import { kineticEnergy } from "../../engine/formulas.js";
import { EARTH_G_SI } from "../../constants/Config.js";
import { oscillation } from "./SpringConnection.js";

/** Only the friction needs it: the motion is horizontal. */
export const G = EARTH_G_SI;

// Initial values (SI units, Y-up physics coordinates)
export const INITIAL_INPUTS = {
  attached: true,
  initialDisplacement: -0.5,
  bobMass: 1,
  bobDamping: 0.5,
  frictionMu: 0,
  springK: 200,
  springRestLength: 1.5,
  minCompressionLength: 0.1,
  bobColor: "#7f7f7f",
  anchorColor: "#7f7f7f",
  springColor: "#00e6e6",
  bobSize: 0.5,
};

// Fields for DynamicInputs
export const INPUT_FIELDS = [
  {
    name: "attached",
    label: "Block fixed to the spring",
    type: "checkbox",
  },
  {
    name: "initialDisplacement",
    label: "Starting displacement",
    symbol: "x₀",
    unit: "m",
    type: "number",
    min: -1.5,
    max: 2,
    step: 0.05,
  },
  {
    name: "bobMass",
    label: "Block mass",
    symbol: "m",
    unit: "kg",
    type: "number",
    min: 0.1,
    max: 20,
    step: 0.1,
  },
  {
    name: "bobSize",
    label: "Block size",
    symbol: "d",
    unit: "m",
    type: "number",
    min: 0.05,
    max: 1,
    step: 0.05,
  },
  {
    name: "bobDamping",
    label: "Damping coefficient",
    symbol: "c",
    unit: "N·s/m",
    type: "number",
    min: 0,
    max: 10,
    step: 0.1,
  },
  {
    name: "frictionMu",
    label: "Friction coefficient",
    symbol: "μ",
    type: "number",
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    name: "springK",
    label: "Spring constant",
    symbol: "k",
    unit: "N/m",
    type: "number",
    min: 1,
    max: 500,
    step: 1,
  },
  {
    name: "springRestLength",
    label: "Rest length",
    symbol: "L₀",
    unit: "m",
    type: "number",
    min: 0,
    max: 5,
    step: 0.1,
  },
  {
    name: "minCompressionLength",
    label: "Minimum spring length",
    symbol: "Lₘᵢₙ",
    unit: "m",
    type: "number",
    min: 0.05,
    max: 2, // the simulation never lets it exceed the rest length
    step: 0.01,
  },

  { name: "bobColor", label: "Block color", type: "color" },
  { name: "anchorColor", label: "Anchor color", type: "color" },
  { name: "springColor", label: "Spring color", type: "color" },
];

export const SimInfoMapper = (state) => {
  const { vel, mass, k, damping, attached, displacement, length } = state;
  const kinetic = kineticEnergy(mass, vel.x);
  const totalEnergy = state.potentialEnergyElastic + kinetic;

  return {
    "L (spring length)": `${(attached ? length : length - Math.max(0, displacement)).toFixed(2)} m`,
    "x (displacement from rest)": `${displacement.toFixed(2)} m`,
    "v (velocity)": `${vel.x.toFixed(2)} m/s`,
    "Fₛ (spring force)": `${state.springForce.toFixed(2)} N`,
    Friction: `${state.friction.toFixed(2)} N`,
    // Launched, the block leaves the spring: there is no period to speak of.
    ...(attached
      ? {
          "A (amplitude, √(2E/k))": `${Math.sqrt((2 * totalEnergy) / k).toFixed(2)} m`,
          ...oscillation(mass, k, damping),
        }
      : { Spring: displacement < 0 ? "pushing" : "free, the block has left" }),
    "Eₑ (elastic energy)": `${state.potentialEnergyElastic.toFixed(2)} J`,
    "Eₖ (kinetic energy)": `${kinetic.toFixed(2)} J`,
    "Eₜₒₜ (total energy)": `${totalEnergy.toFixed(2)} J`,
  };
};
