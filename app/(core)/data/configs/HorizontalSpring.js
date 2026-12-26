import * as formulas from "../../engine/formulas.js";

// Initial values (SI units, Y-up physics coordinates)
export const INITIAL_INPUTS = {
  bobMass: 1,
  bobDamping: 0.5,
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
    name: "bobMass",
    label: "Bob mass",
    symbol: "m",
    unit: "kg",
    type: "number",
    min: 0.1,
    max: 20,
    step: 0.1,
  },
  {
    name: "bobSize",
    label: "Bob radius",
    symbol: "r",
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
    max: 5, // UI allows full range; physics clamps it to <= rest length
    step: 0.01,
  },

  { name: "bobColor", label: "Bob color", type: "color" },
  { name: "anchorColor", label: "Anchor color", type: "color" },
  { name: "springColor", label: "Spring color", type: "color" },
];

export const SimInfoMapper = (state) => {
  const {
    pos,
    vel,
    mass,
    k,
    restLength,
    potentialEnergyElastic,
    springForceMag,
    currentLengthM,
    anchorX,
  } = state;

  if (!pos || !vel) return {};

  const posXM = pos.x;
  const speedMs = Math.abs(vel.x); // horizontal only

  const kineticEnergy = formulas.kineticEnergy(mass, speedMs);

  const displacement = currentLengthM - restLength;

  // Natural frequency: ω = sqrt(k / m)
  const angularFrequency = Math.sqrt(k / mass);
  const period = (2 * Math.PI) / angularFrequency;

  const totalEnergy = potentialEnergyElastic + kineticEnergy;

  return {
    "Position (x)": `${posXM.toFixed(2)} m`,
    "Distance from wall": `${(posXM - anchorX).toFixed(2)} m`,
    "L (spring length)": `${currentLengthM.toFixed(2)} m`,
    "L₀ (rest length)": `${restLength.toFixed(2)} m`,
    "Δx (displacement)": `${displacement.toFixed(2)} m`,
    "v (velocity)": `${speedMs.toFixed(2)} m/s`,
    "k (spring constant)": `${k.toFixed(0)} N/m`,
    "Fₛ (spring force)": `${Math.abs(springForceMag).toFixed(2)} N`,
    "ω (angular frequency)": `${angularFrequency.toFixed(2)} rad/s`,
    "T (period)": `${period.toFixed(2)} s`,
    "Eₑ (elastic PE)": `${potentialEnergyElastic.toFixed(2)} J`,
    "Eₖ (kinetic energy)": `${kineticEnergy.toFixed(2)} J`,
    "Eₜₒₜ (total energy)": `${totalEnergy.toFixed(2)} J`,
  };
};
