// app/(core)/data/configs/VectorsOperations.js

/** Lengths are centimetres and angles are measured anticlockwise from the x axis. */
export const INITIAL_INPUTS = {
  operation: "+",
  visualizeMode: "triangle",
  vectorAMag: 150,
  vectorAAngle: 30,
  vectorBMag: 200,
  vectorBAngle: 110,
  multiVector: 2,
  lengthUnit: "cm",
  showComponents: true,
  physicsEnabled: false,
  massKg: 5,
  pxPerNewton: 100,
  strokeWeight: 3,
  strokeColor: "#3b82f6",
};

/** Scaling and normalising work on A alone. */
export const usesB = ({ operation }) =>
  operation !== "x" && operation !== "normalize";

const hasTwoDrawings = ({ operation }) =>
  operation === "+" || operation === "-";

/** Dot and cross give a number: nothing that can push a body. */
const givesVector = ({ operation }) =>
  operation !== "dot" && operation !== "cross";

export const INPUT_FIELDS = [
  {
    type: "select",
    name: "operation",
    label: "Vector operation",
    options: [
      { value: "+", label: "Addition (A + B)" },
      { value: "-", label: "Subtraction (A − B)" },
      { value: "x", label: "Scalar multiplication (s·A)" },
      { value: "normalize", label: "Unit vector (Â)" },
      { value: "dot", label: "Dot product (A·B)" },
      { value: "cross", label: "Cross product (A×B)" },
    ],
  },
  {
    type: "select",
    name: "visualizeMode",
    label: "Visualization",
    options: [
      { value: "triangle", label: "Triangle" },
      { value: "parallelogram", label: "Parallelogram" },
    ],
    showCondition: hasTwoDrawings,
  },
  {
    type: "number",
    name: "vectorAMag",
    label: "Vector A magnitude",
    symbol: "|A|",
    unit: "cm",
    min: 0,
    max: 300,
    step: 5,
  },
  {
    type: "number",
    name: "vectorAAngle",
    label: "Vector A angle",
    symbol: "∠A",
    unit: "°",
    min: -180,
    max: 180,
    step: 5,
  },
  {
    type: "number",
    name: "vectorBMag",
    label: "Vector B magnitude",
    symbol: "|B|",
    unit: "cm",
    min: 0,
    max: 300,
    step: 5,
    showCondition: usesB,
  },
  {
    type: "number",
    name: "vectorBAngle",
    label: "Vector B angle",
    symbol: "∠B",
    unit: "°",
    min: -180,
    max: 180,
    step: 5,
    showCondition: usesB,
  },
  {
    type: "number",
    name: "multiVector",
    label: "Scalar",
    symbol: "s",
    min: -3,
    max: 3,
    step: 0.1,
    showCondition: ({ operation }) => operation === "x",
  },
  {
    type: "select",
    name: "lengthUnit",
    label: "Length unit",
    options: [
      { value: "cm", label: "Centimetres (cm)" },
      { value: "m", label: "Metres (m)" },
    ],
  },
  { type: "checkbox", name: "showComponents", label: "Show components" },
  {
    type: "checkbox",
    name: "physicsEnabled",
    label: "Use the result as a force",
    showCondition: givesVector,
  },
  {
    type: "number",
    name: "massKg",
    label: "Mass of the body",
    symbol: "m",
    unit: "kg",
    min: 0.1,
    max: 20,
    step: 0.1,
    showCondition: (inputs) => inputs.physicsEnabled && givesVector(inputs),
  },
  {
    type: "number",
    name: "pxPerNewton",
    label: "Length that stands for one newton",
    unit: "cm/N",
    min: 1,
    max: 400,
    step: 1,
    showCondition: (inputs) => inputs.physicsEnabled && givesVector(inputs),
  },
  {
    type: "number",
    name: "strokeWeight",
    label: "Vector line weight",
    unit: "px",
    min: 1,
    max: 12,
    step: 1,
  },
  { type: "color", name: "strokeColor", label: "Vectors color" },
];

const polar = (magnitude, degrees) => ({
  x: magnitude * Math.cos((degrees * Math.PI) / 180),
  y: magnitude * Math.sin((degrees * Math.PI) / 180),
});

/** A, B and the resulting vector R (null when the result is a number). */
export function solve(inputs) {
  const A = polar(inputs.vectorAMag, inputs.vectorAAngle);
  const B = polar(inputs.vectorBMag, inputs.vectorBAngle);
  const length = Math.hypot(A.x, A.y);
  const s = inputs.multiVector;
  const results = {
    "+": { x: A.x + B.x, y: A.y + B.y },
    "-": { x: A.x - B.x, y: A.y - B.y },
    x: { x: s * A.x, y: s * A.y },
    // The zero vector has no direction, so no unit vector.
    normalize: length > 0 ? { x: A.x / length, y: A.y / length } : A,
  };
  return { A, B, R: results[inputs.operation] ?? null };
}

export const SimInfoMapper = (inputs) => {
  const { operation, lengthUnit } = inputs;
  const { A, B, R } = solve(inputs);

  const perCm = lengthUnit === "m" ? 0.01 : 1;
  const digits = lengthUnit === "m" ? 3 : 1;
  const len = (v) => `${(v * perCm).toFixed(digits)} ${lengthUnit}`;
  const area = (v) => `${(v * perCm ** 2).toFixed(digits)} ${lengthUnit}²`;
  const pair = (v) =>
    `(${(v.x * perCm).toFixed(digits)}, ${(v.y * perCm).toFixed(digits)}) ${lengthUnit}`;
  const size = (v) => Math.hypot(v.x, v.y);
  const direction = (v) =>
    size(v) < 1e-9
      ? "–"
      : `${((Math.atan2(v.y, v.x) * 180) / Math.PI).toFixed(1)}°`;

  const info = { "A (Aₓ, Aᵧ)": pair(A), "|A|": len(size(A)) };
  if (usesB(inputs)) {
    info["B (Bₓ, Bᵧ)"] = pair(B);
    info["|B|"] = len(size(B));
  }

  if (operation === "normalize") {
    info["Â = A / |A|"] =
      size(A) > 0 ? `(${R.x.toFixed(3)}, ${R.y.toFixed(3)})` : "undefined";
    info["|Â|"] = size(A) > 0 ? "1" : "–";
  } else if (R) {
    const name = { "+": "A + B", "-": "A − B", x: "s·A" }[operation];
    info[name] = pair(R);
    info[`|${name}|`] = len(size(R));
    info[`Angle of ${name}`] = direction(R);
    // The lengths add up only when the vectors point the same way.
    if (operation === "+") info["|A| + |B|"] = len(size(A) + size(B));
  } else {
    const dot = A.x * B.x + A.y * B.y;
    const cross = A.x * B.y - A.y * B.x;
    const lengths = size(A) * size(B);
    info["θ (angle between A and B)"] =
      lengths > 0
        ? `${((Math.atan2(Math.abs(cross), dot) * 180) / Math.PI).toFixed(1)}°`
        : "–";
    if (operation === "dot") {
      info["A·B = AₓBₓ + AᵧBᵧ"] = area(dot);
      info["cos θ = A·B / |A||B|"] =
        lengths > 0 ? (dot / lengths).toFixed(3) : "–";
      info["Projection of B on A"] = size(A) > 0 ? len(dot / size(A)) : "–";
    } else {
      info["(A×B)_z = AₓBᵧ − AᵧBₓ"] = area(cross);
      info["Area of the parallelogram"] = area(Math.abs(cross));
      info["From A to B"] =
        Math.abs(cross) < 1e-6
          ? "parallel"
          : cross > 0
            ? "anticlockwise: out of the screen"
            : "clockwise: into the screen";
    }
  }

  if (inputs.physicsEnabled && R)
    info["F (force on the body)"] =
      `${(size(R) / Math.max(1, inputs.pxPerNewton)).toFixed(2)} N`;
  return info;
};
