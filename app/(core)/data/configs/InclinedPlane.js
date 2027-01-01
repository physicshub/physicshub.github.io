// app/(core)/data/configs/InclinedPlane.js
import { kineticEnergy, potentialEnergy } from "../../engine/formulas.js";
import { gravityTypes, EARTH_G_SI } from "../../constants/Config.js";

export const INITIAL_INPUTS = {
  mass: 2.0,
  size: 0.4,
  angle: 30,
  gravity: EARTH_G_SI,
  frictionStatic: 0.5,
  frictionKinetic: 0.3,
  appliedForce: 0,
  appliedAngle: 0,
  blockColor: "#3b82f6",
  planeColor: "#64748b",
  trailEnabled: true,
  showForces: true,
  showComponents: true,
};

export const INPUT_FIELDS = [
  {
    name: "mass",
    label: "Mass",
    symbol: "m",
    unit: "kg",
    type: "number",
    min: 0.5,
    max: 10,
    step: 0.1,
  },
  {
    name: "size",
    label: "Block size",
    symbol: "d",
    unit: "m",
    type: "number",
    min: 0.2,
    max: 1.0,
    step: 0.05,
  },
  {
    name: "angle",
    label: "Plane angle",
    symbol: "θ",
    unit: "°",
    type: "number",
    min: 0,
    max: 60,
    step: 1,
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
    name: "frictionStatic",
    label: "Static friction",
    symbol: "μₛ",
    type: "number",
    min: 0,
    max: 1.5,
    step: 0.05,
  },
  {
    name: "frictionKinetic",
    label: "Kinetic friction",
    symbol: "μₖ",
    type: "number",
    min: 0,
    max: 1.5,
    step: 0.05,
  },
  {
    name: "appliedForce",
    label: "Applied force",
    symbol: "F",
    unit: "N",
    type: "number",
    min: 0,
    max: 50,
    step: 0.5,
  },
  {
    name: "appliedAngle",
    label: "Push angle, into the ramp",
    symbol: "α",
    unit: "°",
    type: "number",
    min: -90,
    max: 90,
    step: 5,
  },
  { name: "trailEnabled", label: "Enable trail", type: "checkbox" },
  { name: "showForces", label: "Show forces", type: "checkbox" },
  { name: "showComponents", label: "Show components", type: "checkbox" },
  { name: "blockColor", label: "Block color", type: "color" },
  { name: "planeColor", label: "Plane color", type: "color" },
];

export const SimInfoMapper = (state, context) => {
  const { posAlongPlane, vel, acc, mass, atEnd } = state;
  const { gravity, angle, muStatic, forces } = context;

  const height = posAlongPlane * Math.sin((angle * Math.PI) / 180);
  const kinetic = kineticEnergy(mass, vel);
  const potential = potentialEnergy(mass, gravity, height);

  const moving = Math.abs(vel) > 1e-3;
  const rubbing = forces.friction > 0.01;
  const pressed = forces.normal > 0;

  return {
    State: moving
      ? vel > 0
        ? "sliding up"
        : "sliding down"
      : atEnd
        ? "at the end of the ramp"
        : pressed
          ? "at rest"
          : "not pressed on the ramp (N = 0)",
    "mg sin θ (along the ramp)": `${forces.weight.parallel.toFixed(2)} N`,
    "N (normal force)": `${forces.normal.toFixed(2)} N`,
    "f (friction)": rubbing
      ? `${forces.friction.toFixed(2)} N, ${moving ? "kinetic" : "static"}`
      : "0.00 N",
    "μₛN (most it can hold)": `${(muStatic * forces.normal).toFixed(2)} N`,
    // Without a push, the block slips above this angle, whatever its mass.
    "Angle of repose, arctan μₛ": `${((Math.atan(muStatic) * 180) / Math.PI).toFixed(1)}°`,
    "Fₙₑₜ (along the ramp)": `${forces.netParallel.toFixed(2)} N`,
    "a (acceleration)": `${acc.toFixed(2)} m/s²`,
    "v (velocity)": `${vel.toFixed(2)} m/s`,
    "s (from the foot)": `${posAlongPlane.toFixed(2)} m`,
    "h (height)": `${height.toFixed(2)} m`,
    "Eₖ (kinetic)": `${kinetic.toFixed(2)} J`,
    "Eₚ (potential)": `${potential.toFixed(2)} J`,
    "Eₜₒₜ (total)": `${(kinetic + potential).toFixed(2)} J`,
  };
};
