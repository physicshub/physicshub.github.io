// app/(core)/data/configs/ParabolicMotion.js
import { gravityTypes, EARTH_G_SI } from "../../constants/Config.js";

export const INITIAL_INPUTS = {
  v0: 10,
  angle: 45,
  h0: 0,
  mass: 1,
  size: 0.25,
  gravity: EARTH_G_SI,
  dragCoeff: 0,
  wind: 0,
  trailEnabled: true,
  showGuides: true,
  showVectors: true,
  ballColor: "#7f7f7f",
};

export const INPUT_FIELDS = [
  {
    name: "v0",
    label: "Launch speed",
    symbol: "v₀",
    unit: "m/s",
    type: "number",
    placeholder: "Insert speed...",
    min: 0,
    max: 60,
    step: 0.1,
  },
  {
    name: "angle",
    label: "Launch angle",
    symbol: "θ",
    unit: "°",
    type: "number",
    placeholder: "Insert angle...",
    min: 0,
    max: 180,
    step: 1,
  },
  {
    name: "h0",
    label: "Start height",
    symbol: "h₀",
    unit: "m",
    type: "number",
    placeholder: "Insert height...",
    min: 0,
    max: 50,
    step: 0.1,
  },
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
    placeholder: "Insert diameter...",
    min: 0.05,
    max: 2,
    step: 0.01,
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
    name: "dragCoeff",
    label: "Quadratic drag",
    symbol: "c_d",
    unit: "kg/m",
    type: "number",
    placeholder: "Insert drag coeff...",
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    name: "wind",
    label: "Wind acceleration",
    symbol: "a_w",
    unit: "m/s²",
    type: "number",
    placeholder: "Insert wind accel...",
    // Negative is a headwind for a throw to the right.
    min: -20,
    max: 20,
    step: 0.1,
  },
  { name: "trailEnabled", label: "Enable trail", type: "checkbox" },
  { name: "showGuides", label: "Show guide", type: "checkbox" },
  {
    name: "showVectors",
    label: "Show vectors",
    type: "checkbox",
  },
  { name: "ballColor", label: "Ball color", type: "color" },
];

/**
 * Drag-free projectile analytics.
 *
 * `h0` is the drop height: how far the projectile falls between launch and
 * landing. The simulation passes the ball's *centre* height above its resting
 * centre height, so the predicted flight time ends when the ball touches the
 * floor rather than when its centre reaches y = 0.
 *
 * Everything returned is measured from the landing level, so `apexHeight` is
 * directly comparable with the live height readout.
 */
export const computeProjectileAnalytics = ({ v0, angleDeg, h0, gravity }) => {
  const speed = Math.max(0, v0);
  const g = Math.abs(gravity ?? EARTH_G_SI);
  const rad = ((angleDeg ?? 0) * Math.PI) / 180;
  const vx0 = speed * Math.cos(rad);
  const vy0 = speed * Math.sin(rad); // upward-positive reference frame
  const safeH0 = Math.max(0, h0);
  // The angle of the longest range: 45° on level ground, flatter from a height.
  const bestAngle =
    (Math.atan2(speed, Math.sqrt(speed * speed + 2 * g * safeH0)) * 180) /
    Math.PI;

  if (g === 0) {
    return {
      vx0,
      vy0,
      angleRad: rad,
      bestAngle,
      flightTime: Infinity,
      range: Infinity,
      // Without gravity nothing ever falls back: a projectile launched upward
      // rises forever, one launched level or downward peaks at the start.
      apexTime: vy0 <= 0 ? 0 : Infinity,
      apexHeight: vy0 <= 0 ? safeH0 : Infinity,
    };
  }

  const discriminant = vy0 * vy0 + 2 * g * safeH0;
  const timeOfFlight = (vy0 + Math.sqrt(Math.max(discriminant, 0))) / g;
  const apexTime = vy0 <= 0 ? 0 : vy0 / g;
  const apexHeight = safeH0 + (vy0 * vy0) / (2 * g);
  const range = timeOfFlight === Infinity ? Infinity : vx0 * timeOfFlight;

  return {
    vx0,
    vy0,
    angleRad: rad,
    bestAngle,
    flightTime: timeOfFlight,
    range,
    apexTime,
    apexHeight,
  };
};

export const SimInfoMapper = (state) => {
  const { height, vel, distance, elapsed, landed, apex, stats } = state;
  const finite = (value, unit) =>
    Number.isFinite(value) ? `${value.toFixed(2)} ${unit}` : "∞";

  return {
    Status: landed ? "landed" : "in flight",
    "t (time)": `${elapsed.toFixed(2)} s`,
    "x (distance)": `${distance.toFixed(2)} m`,
    "h (height)": `${height.toFixed(2)} m`,
    "h, highest so far": `${apex.toFixed(2)} m`,
    "v (speed)": `${vel.mag().toFixed(2)} m/s`,
    vₓ: `${vel.x.toFixed(2)} m/s`,
    // Positive vᵧ means rising: same convention as the physics.
    vᵧ: `${vel.y.toFixed(2)} m/s`,
    // The closed-form answers, to compare with what drag and wind really do.
    ...(stats && {
      "Without air: range R": finite(stats.range, "m"),
      "Without air: time of flight": finite(stats.flightTime, "s"),
      "Without air: highest point": finite(stats.apexHeight, "m"),
      "Without air: best angle for the range": `${stats.bestAngle.toFixed(1)}°`,
    }),
  };
};
