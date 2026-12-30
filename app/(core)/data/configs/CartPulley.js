import { EARTH_G_SI } from "../../constants/Config.js";

export const INITIAL_INPUTS = {
  cartMass: 0.4,
  hangingMass: 0.1,
  gravity: EARTH_G_SI,
  showForces: true,
  cartColor: "#3b82f6",
  hangerColor: "#f59e0b",
};

// A single minimum is a hard limit, including typed and shared values.
export const INPUT_FIELDS = [
  {
    name: "cartMass",
    label: "Cart mass",
    symbol: "M",
    unit: "kg",
    type: "number",
    min: 0.01,
    step: 0.1,
  },
  {
    name: "hangingMass",
    label: "Hanging mass",
    symbol: "m",
    unit: "kg",
    type: "number",
    min: 0.01,
    step: 0.1,
  },
  {
    name: "gravity",
    label: "Gravity",
    symbol: "g",
    unit: "m/s²",
    type: "number",
    min: 0,
    step: 0.1,
  },
  { name: "showForces", label: "Show forces", type: "checkbox" },
  { name: "cartColor", label: "Cart color", type: "color" },
  { name: "hangerColor", label: "Hanging mass color", type: "color" },
];

export const SimInfoMapper = (state) => {
  const { stopped, weight } = state;
  // Against the stop nothing accelerates, and the string carries the whole weight.
  const acceleration = stopped ? 0 : state.acceleration;
  const tension = stopped ? weight : state.tension;
  return {
    Status: stopped ? "At the stop: restart to run again" : "Moving",
    "a (acceleration)": `${acceleration.toFixed(3)} m/s²`,
    "T (string tension)": `${tension.toFixed(3)} N`,
    "mg (hanging weight)": `${weight.toFixed(3)} N`,
    "T / mg": weight > 0 ? (tension / weight).toFixed(3) : "–",
    "v (speed)": `${state.speed.toFixed(3)} m/s`,
    "s (distance)": `${state.travelled.toFixed(2)} of ${state.travel.toFixed(2)} m`,
  };
};
