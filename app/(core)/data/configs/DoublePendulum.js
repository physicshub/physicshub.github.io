// app/(core)/data/configs/DoublePendulum.js

export const INITIAL_INPUTS = {
  length1: 2,
  length2: 2,
  mass1: 1,
  mass2: 1,
  gravity: 9.81,
  damping: 0,
  initialAngle1: 90,
  initialAngle2: 90,
  showTwin: false,
  trailEnabled: true,
  bob1Color: "#3b82f6",
  bob2Color: "#ef4444",
  ropeColor: "#9ca3af",
};

export const INPUT_FIELDS = [
  {
    name: "length1",
    label: "Length 1",
    symbol: "L₁",
    unit: "m",
    type: "number",
    min: 0.5,
    max: 4,
    step: 0.1,
  },
  {
    name: "length2",
    label: "Length 2",
    symbol: "L₂",
    unit: "m",
    type: "number",
    min: 0.5,
    max: 4,
    step: 0.1,
  },
  {
    name: "mass1",
    label: "Mass 1",
    symbol: "m₁",
    unit: "kg",
    type: "number",
    min: 0.1,
    max: 5,
    step: 0.1,
  },
  {
    name: "mass2",
    label: "Mass 2",
    symbol: "m₂",
    unit: "kg",
    type: "number",
    min: 0.1,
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
    unit: "N·m·s",
    type: "number",
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    name: "initialAngle1",
    label: "Initial angle 1",
    symbol: "θ₁",
    unit: "°",
    type: "number",
    min: -180,
    max: 180,
    step: 1,
  },
  {
    name: "initialAngle2",
    label: "Initial angle 2",
    symbol: "θ₂",
    unit: "°",
    type: "number",
    min: -180,
    max: 180,
    step: 1,
  },
  {
    name: "showTwin",
    label: "Twin started 0.1° away",
    type: "checkbox",
  },
  {
    name: "trailEnabled",
    label: "Show trail",
    type: "checkbox",
  },
  {
    name: "bob1Color",
    label: "Bob 1 color",
    type: "color",
  },
  {
    name: "bob2Color",
    label: "Bob 2 color",
    type: "color",
  },
  {
    name: "ropeColor",
    label: "Rod color",
    type: "color",
  },
];

export const SimInfoMapper = (state) => {
  const { kineticEnergy, potentialEnergy, separation } = state;
  // Whole turns are taken out, so an arm that went round still reads ±180°.
  const degrees = (angle) =>
    `${((Math.atan2(Math.sin(angle), Math.cos(angle)) * 180) / Math.PI).toFixed(1)}°`;

  return {
    "θ₁ (angle 1)": degrees(state.angle1),
    "θ₂ (angle 2)": degrees(state.angle2),
    "ω₁ (angular velocity)": `${state.omega1.toFixed(2)} rad/s`,
    "ω₂ (angular velocity)": `${state.omega2.toFixed(2)} rad/s`,
    "v₂ (speed of the lower bob)": `${state.tipSpeed.toFixed(2)} m/s`,
    ...(separation === null
      ? {}
      : { "Distance from the twin": `${separation.toFixed(3)} m` }),
    "Eₖ (kinetic energy)": `${kineticEnergy.toFixed(2)} J`,
    "Eₚ (potential energy)": `${potentialEnergy.toFixed(2)} J`,
    "Eₜₒₜ (total energy)": `${(kineticEnergy + potentialEnergy).toFixed(2)} J`,
  };
};
