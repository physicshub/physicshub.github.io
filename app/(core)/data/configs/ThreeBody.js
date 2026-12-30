export const INITIAL_INPUTS = {
  mass: 10,
  G: 1,
  size: 0.5,
  trailEnabled: true,
  chaos: 0,
  configuration: "figure8",
  color1: "#ef4444",
  color2: "#3b82f6",
  color3: "#22c55e",
};

export const INPUT_FIELDS = [
  {
    name: "configuration",
    label: "Configuration",
    type: "select",
    options: [
      { value: "figure8", label: "Figure-eight (stable)" },
      { value: "lagrange", label: "Lagrange triangle (unstable)" },
      { value: "chaotic", label: "Free fall (chaotic)" },
    ],
  },
  {
    name: "mass",
    label: "Mass of each body",
    symbol: "m",
    type: "number",
    min: 0.1,
    max: 50,
    step: 0.1,
  },
  {
    name: "G",
    label: "Gravitational constant",
    symbol: "G",
    type: "number",
    min: 0.01,
    max: 5,
    step: 0.01,
  },
  {
    name: "size",
    label: "Body size",
    symbol: "d",
    unit: "m",
    type: "number",
    min: 0.01,
    max: 2,
    step: 0.01,
  },
  {
    name: "chaos",
    label: "Randomness",
    type: "number",
    min: 0,
    max: 1,
    step: 0.01,
  },
  { name: "trailEnabled", label: "Enable trails", type: "checkbox" },
  { name: "color1", label: "Body 1 color", type: "color" },
  { name: "color2", label: "Body 2 color", type: "color" },
  { name: "color3", label: "Body 3 color", type: "color" },
];

/** Simulation units: with G chosen freely, joules would mean nothing here. */
export const SimInfoMapper = (state) => {
  const { kinetic, potential, energy, startEnergy, closest } = state;
  const drift = startEnergy ? Math.abs(energy / startEnergy - 1) * 100 : 0;
  return {
    "t (time)": `${state.time.toFixed(1)} s`,
    "Kinetic energy": kinetic.toFixed(1),
    "Potential energy": potential.toFixed(1),
    "Total energy (constant)": energy.toFixed(1),
    // How far the numerical solution can be trusted.
    "Energy error": drift < 0.001 ? "< 0.001 %" : `${drift.toFixed(3)} %`,
    "Angular momentum (constant)": state.angularMomentum.toFixed(1),
    "Closest pair": `${closest.toFixed(2)} m`,
  };
};
