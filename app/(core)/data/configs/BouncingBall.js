// app/data/configs/bouncingBall.js
import { gravityTypes, EARTH_G_SI } from "../../constants/Config.js";

export const INITIAL_INPUTS = {
  mass: 1,
  size: 0.5,
  velocityX: 1.5,
  trailEnabled: true,
  ballColor: "#7f7f7f",
  restitution: 1,
  gravity: EARTH_G_SI,
};

export const INPUT_FIELDS = [
  {
    name: "mass",
    label: "Mass",
    symbol: "m",
    unit: "kg",
    type: "number",
    placeholder: "Insert mass...",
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
    placeholder: "Insert ball size...",
    min: 0.1,
    max: 2,
    step: 0.1,
  },
  {
    name: "velocityX",
    label: "Horizontal speed",
    symbol: "vₓ",
    unit: "m/s",
    type: "number",
    min: 0,
    max: 10,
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
    name: "restitution",
    label: "Restitution",
    symbol: "e",
    type: "number",
    min: 0,
    // Just above 1 on purpose: a ball that gains energy at every bounce.
    max: 1.1,
    step: 0.05,
  },
  { name: "trailEnabled", label: "Enable trail", type: "checkbox" },
  { name: "ballColor", label: "Ball color", type: "color" },
];

export const SimInfoMapper = (state, { gravity }) => {
  const { height, maxHeight, vel, acceleration, mass, kineticEnergy } = state;
  const potentialEnergy = mass * gravity * height;

  return {
    "h (height above the floor)": `${height.toFixed(2)} m`,
    "hₘₐₓ (height max)": `${maxHeight.toFixed(2)} m`,
    Bounces: `${state.bounces}`,
    // Compared with hₘₐₓ or the previous bounce, it is e² times as high.
    "Height of the last bounce":
      state.rebound === null ? "–" : `${state.rebound.toFixed(2)} m`,
    "v (speed)": `${vel.mag().toFixed(2)} m/s`,
    "v(x, y)": `(${vel.x.toFixed(2)}, ${vel.y.toFixed(2)}) m/s`,
    "a (acceleration)": `${acceleration.toFixed(2)} m/s²`,
    "t (free fall from hₘₐₓ)":
      gravity > 0
        ? `${Math.sqrt((2 * Math.max(0, maxHeight)) / gravity).toFixed(2)} s`
        : "–",
    "Eₖ (kinetic energy)": `${kineticEnergy.toFixed(2)} J`,
    "Eₚ (potential energy)": `${potentialEnergy.toFixed(2)} J`,
    "Eₜₒₜ (total energy)": `${(kineticEnergy + potentialEnergy).toFixed(2)} J`,
  };
};
