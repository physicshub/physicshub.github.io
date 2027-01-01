// app/data/configs/BallGravity.js

import { potentialEnergy } from "../../engine/formulas.js";
import { gravityTypes, EARTH_G_SI } from "../../constants/Config.js";

// Valori iniziali
export const INITIAL_INPUTS = {
  mass: 5, // kg
  size: 0.5, // m (diametro)
  gravity: EARTH_G_SI, // m/s²
  wind: 4, // N
  frictionMu: 0, // coefficiente di attrito
  restitution: 1, // coefficiente di rimbalzo (0-1)
  color: "#7f7f7f",
  trailEnabled: true,
};

// Campi per DynamicInputs
export const INPUT_FIELDS = [
  {
    name: "mass",
    label: "Mass",
    symbol: "m",
    unit: "kg",
    type: "number",
    min: 0.1,
    max: 20,
    step: 0.1,
  },
  {
    name: "size",
    label: "Ball diameter",
    symbol: "d",
    unit: "m",
    type: "number",
    min: 0.1,
    max: 2,
    step: 0.1,
  },
  {
    name: "gravity",
    label: "Gravity",
    symbol: "g",
    unit: "m/s²",
    type: "select",
    options: gravityTypes,
  },
  {
    name: "wind",
    label: "Wind force",
    symbol: "F_w",
    unit: "N",
    type: "number",
    min: 0,
    max: 50,
    step: 0.5,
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
    name: "restitution",
    label: "Restitution",
    symbol: "e",
    type: "number",
    min: 0,
    max: 1,
    step: 0.05,
  },
  { name: "trailEnabled", label: "Enable trail", type: "checkbox" },
  { name: "color", label: "Ball color", type: "color" },
];

export const SimInfoMapper = (state, { gravity }) => {
  const { height, maxHeight, vel, acceleration, mass, kineticEnergy } = state;
  const potential = potentialEnergy(mass, gravity, height);

  return {
    "h (height above the floor)": `${height.toFixed(2)} m`,
    "hₘₐₓ (height max)": `${maxHeight.toFixed(2)} m`,
    "v (speed)": `${vel.mag().toFixed(2)} m/s`,
    "vₓ (horizontal)": `${vel.x.toFixed(2)} m/s`,
    "a (acceleration)": `${acceleration.toFixed(2)} m/s²`,
    "W (weight)": `${(mass * gravity).toFixed(2)} N`,
    "t (free fall from hₘₐₓ)":
      gravity > 0
        ? `${Math.sqrt((2 * Math.max(0, maxHeight)) / gravity).toFixed(2)} s`
        : "–",
    "Eₖ (kinetic energy)": `${kineticEnergy.toFixed(2)} J`,
    "Eₚ (potential energy)": `${potential.toFixed(2)} J`,
    "Eₜₒₜ (total energy)": `${(kineticEnergy + potential).toFixed(2)} J`,
  };
};
