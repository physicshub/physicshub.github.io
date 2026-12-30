// app/(core)/data/configs/TrigonometricCircle.js

export const INITIAL_INPUTS = {
  model: "sin",
  initialAngle: 30,
  autoRotate: true,
  rotationSpeed: 30,
  snapSpecial: true,
  angleUnit: "deg",
  amplitude: 1,
  frequency: 1,
  phase: 0,
  showTriangle: true,
  showSix: false,
  showProjections: true,
  showAngles: true,
  showTangent: false,
  showAsymptotes: true,
  showGrid: true,
  pointColor: "#f472b6",
};

export const INPUT_FIELDS = [
  {
    name: "model",
    label: "Function",
    type: "select",
    options: [
      { value: "sin", label: "sin θ" },
      { value: "cos", label: "cos θ" },
      { value: "tan", label: "tan θ" },
      { value: "cot", label: "cot θ" },
      { value: "sec", label: "sec θ" },
      { value: "csc", label: "csc θ" },
      { value: "arcsin", label: "arcsin x" },
      { value: "arccos", label: "arccos x" },
      { value: "arctan", label: "arctan x" },
      { value: "arccot", label: "arccot x" },
    ],
  },
  {
    // The key is older than its meaning: it is the current angle whenever the
    // point is not turning by itself, and links and presets already use it.
    name: "initialAngle",
    label: "Angle",
    symbol: "θ",
    unit: "°",
    type: "number",
    min: 0,
    max: 360,
    step: 1,
  },
  {
    name: "autoRotate",
    label: "Auto-rotate",
    type: "checkbox",
  },
  {
    name: "snapSpecial",
    label: "Snap to 15°",
    type: "checkbox",
  },
  {
    name: "rotationSpeed",
    label: "Rotation speed",
    unit: "°/s",
    type: "number",
    min: -180,
    max: 180,
    step: 5,
  },
  {
    name: "angleUnit",
    label: "Angle labels",
    type: "select",
    options: [
      { value: "deg", label: "Degrees" },
      { value: "rad", label: "Radians" },
    ],
  },
  {
    name: "amplitude",
    label: "Amplitude",
    symbol: "A",
    type: "number",
    min: 0.1,
    max: 3,
    step: 0.1,
  },
  {
    name: "frequency",
    label: "Frequency",
    symbol: "ω",
    type: "number",
    min: 0.25,
    max: 4,
    step: 0.25,
  },
  {
    name: "phase",
    label: "Phase",
    symbol: "φ",
    unit: "rad",
    type: "number",
    min: -3.14,
    max: 3.14,
    step: 0.01, // fine enough to reach π/2 ≈ 1.57
  },
  {
    name: "showTriangle",
    label: "Show reference triangle",
    type: "checkbox",
  },
  {
    name: "showSix",
    label: "Show all 6 functions",
    type: "checkbox",
  },
  {
    name: "showProjections",
    label: "Show projections",
    type: "checkbox",
  },
  {
    name: "showAngles",
    label: "Show special angles",
    type: "checkbox",
  },
  {
    name: "showTangent",
    label: "Show slope of the curve",
    type: "checkbox",
  },
  {
    name: "showAsymptotes",
    label: "Show asymptotes",
    type: "checkbox",
  },
  {
    name: "showGrid",
    label: "Show grid",
    type: "checkbox",
  },
  {
    name: "pointColor",
    label: "Point color",
    type: "color",
  },
];

// --- Numbers and angles as text, shared by the readout and the canvas --------

const EXACT = [
  [0, "0"],
  [1 / 2, "1/2"],
  [Math.SQRT1_2, "√2/2"],
  [Math.sqrt(3) / 2, "√3/2"],
  [1, "1"],
  [Math.sqrt(3) / 3, "√3/3"],
  [Math.SQRT2, "√2"],
  [Math.sqrt(3), "√3"],
  [(2 * Math.sqrt(3)) / 3, "2√3/3"],
  [2, "2"],
];

/** "√3/2" for 0.8660…, or null when `value` is not one of the known ones. */
const exactName = (value) => {
  const found = EXACT.find(([v]) => Math.abs(Math.abs(value) - v) < 1e-9);
  return found ? (value < -1e-9 ? "−" : "") + found[1] : null;
};

const decimal = (value, digits) =>
  // `|| 0` turns a rounded −0 into 0.
  (Number(value.toFixed(digits)) || 0).toFixed(digits).replace("-", "−");

/**
 * @param {number|null} value - null where the function has no value.
 * @param {boolean} exact - Use "√3/2" where there is one. Off while the point
 *   turns, or the text would flash each time it crosses a special angle.
 */
export const formatValue = (value, exact) =>
  value === null || !Number.isFinite(value)
    ? "undefined"
    : ((exact && exactName(value)) ?? decimal(value, 3));

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** An angle in radians as "30°" or, with unit "rad", as "π/6". */
export const formatAngle = (angle, unit, exact) => {
  if (angle === null) return "undefined";
  const degrees = (angle * 180) / Math.PI;
  if (unit !== "rad")
    return `${exact ? String(Number(degrees.toFixed(1)) || 0).replace("-", "−") : decimal(degrees, 0)}°`;

  const twelfths = Math.round(degrees / 15); // 15° = π/12
  if (!exact || Math.abs(degrees - twelfths * 15) > 1e-6)
    return `${decimal(angle / Math.PI, 2)}π`;
  if (twelfths === 0) return "0";
  const common = gcd(Math.abs(twelfths), 12);
  const top = Math.abs(twelfths) / common;
  const bottom = 12 / common;
  return `${twelfths < 0 ? "−" : ""}${top === 1 ? "" : top}π${bottom === 1 ? "" : `/${bottom}`}`;
};

/** "0.8660 (√3/2)": both forms, for the readout. */
const both = (value, exact) => {
  if (value === null || !Number.isFinite(value)) return "undefined";
  const name = exact ? exactName(value) : null;
  return name?.includes("/") || name?.includes("√")
    ? `${decimal(value, 4)} (${name})`
    : decimal(value, 4);
};

export const SimInfoMapper = (state) => {
  const { theta, exact, sin, cos } = state;
  const half = theta % Math.PI;
  const quarters = theta / (Math.PI / 2);
  const onAxis = Math.abs(quarters - Math.round(quarters)) < 1e-9;
  const angleOut = (angle) =>
    angle === null
      ? "undefined"
      : `${decimal((angle * 180) / Math.PI, 1)}° (${formatAngle(angle, "rad", exact)})`;

  return {
    "θ (degrees)": `${decimal((theta * 180) / Math.PI, 1)}°`,
    "θ (radians)": exact
      ? `${decimal(theta, 3)} (${formatAngle(theta, "rad", true)})`
      : decimal(theta, 3),
    Quadrant: onAxis
      ? "on an axis"
      : ["I", "II", "III", "IV"][Math.floor(quarters)],
    "Reference angle": `${decimal((Math.min(half, Math.PI - half) * 180) / Math.PI, 1)}°`,
    "sin θ": both(sin, exact),
    "cos θ": both(cos, exact),
    "tan θ": both(state.tan, exact),
    "cot θ": both(state.cot, exact),
    "sec θ": both(state.sec, exact),
    "csc θ": both(state.csc, exact),
    "sin²θ + cos²θ": `${decimal(sin * sin, 3)} + ${decimal(cos * cos, 3)} = 1`,
    "y (on the graph)": state.inverse
      ? angleOut(state.y)
      : both(state.y, exact),
    "Slope of the curve": both(state.slope, false),
  };
};
