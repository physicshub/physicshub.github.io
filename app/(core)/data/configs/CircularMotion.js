export const INITIAL_INPUTS = {
  radius: 1,
  speed: 2,
  mass: 1,
  size: 0.2,
  forceOn: true,
  showVectors: true,
  trailEnabled: true,
  color: "#3b82f6",
};

export const INPUT_FIELDS = [
  {
    type: "number",
    name: "radius",
    label: "Radius",
    symbol: "r",
    unit: "m",
    min: 0.1,
    max: 3,
    step: 0.1,
  },
  {
    type: "number",
    name: "speed",
    label: "Tangential speed",
    symbol: "v",
    unit: "m/s",
    min: 0,
    max: 20,
    step: 0.1,
  },
  {
    type: "number",
    name: "mass",
    label: "Mass",
    symbol: "m",
    unit: "kg",
    min: 0.1,
    max: 10,
    step: 0.1,
  },
  {
    type: "number",
    name: "size",
    label: "Ball diameter",
    symbol: "d",
    unit: "m",
    min: 0.05,
    max: 2,
    step: 0.1,
  },
  { name: "forceOn", label: "Centripetal force", type: "checkbox" },
  { name: "showVectors", label: "Show vectors", type: "checkbox" },
  { name: "trailEnabled", label: "Enable trail", type: "checkbox" },
  {
    type: "color",
    name: "color",
    label: "Ball color",
  },
];

export const SimInfoMapper = (state) => {
  const { angle, distance, speed, radius, mass, forceOn } = state;
  if (!forceOn)
    return {
      Motion: "straight line along the tangent",
      "Distance from the centre": `${distance.toFixed(2)} m`,
      "v (speed)": `${speed.toFixed(2)} m/s`,
      "F (centripetal force)": "0 N",
    };

  const omega = radius > 0 ? speed / radius : 0;
  const acceleration = omega * speed; // v²/r
  const turning = omega > 1e-9;

  return {
    Motion: turning ? "uniform circular" : "at rest",
    "θ (angle)": `${((angle * 180) / Math.PI).toFixed(0)}°`,
    "v (speed)": `${speed.toFixed(2)} m/s`,
    "ω (angular velocity)": `${omega.toFixed(3)} rad/s`,
    "a (centripetal acceleration)": `${acceleration.toFixed(2)} m/s²`,
    "F (centripetal force)": `${(mass * acceleration).toFixed(2)} N`,
    "T (period)": turning ? `${((2 * Math.PI) / omega).toFixed(3)} s` : "–",
    "f (frequency)": `${(omega / (2 * Math.PI)).toFixed(3)} Hz`,
  };
};
