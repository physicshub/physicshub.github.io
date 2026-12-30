// app/data/configs/PiCollisions.js

export const INITIAL_INPUTS = {
  smallBlockSize: 0.5,
  largeBlockSize: 1,
  smallBlockMass: 1,
  largeBlockMass: 100,
  smallBlockVelocityInitial: 0,
  largeBlockVelocityInitial: -1,
  smallBlockColor: "#ff0000",
  largeBlockColor: "#002fff",
  showVectors: true,
  wallGap: 1,
};

export const INPUT_FIELDS = [
  {
    name: "smallBlockMass",
    label: "Small block mass",
    symbol: "m₁",
    unit: "kg",
    type: "number",
    min: 1,
    max: 100,
    step: 1,
  },
  {
    name: "largeBlockMass",
    label: "Large block mass",
    symbol: "m₂",
    unit: "kg",
    type: "number",
    min: 100,
    // Type it for more: 1 kg against 1,000,000 kg gives 3141.
    max: 10000,
    step: 100,
  },
  {
    name: "smallBlockVelocityInitial",
    label: "Small block velocity",
    symbol: "v₁",
    unit: "m/s",
    type: "number",
    min: -5,
    max: 5,
    step: 0.1,
  },
  {
    name: "largeBlockVelocityInitial",
    label: "Large block velocity",
    symbol: "v₂",
    unit: "m/s",
    type: "number",
    // Negative is towards the wall: otherwise the blocks never meet.
    min: -5,
    max: 0,
    step: 0.1,
  },
  {
    name: "smallBlockSize",
    label: "Small block size",
    symbol: "d₁",
    unit: "m",
    type: "number",
    min: 0.1,
    max: 2,
    step: 0.1,
  },
  {
    name: "largeBlockSize",
    label: "Large block size",
    symbol: "d₂",
    unit: "m",
    type: "number",
    min: 0.1,
    max: 3,
    step: 0.1,
  },
  {
    name: "wallGap",
    label: "Small block wall gap",
    symbol: "Δx",
    unit: "m",
    type: "number",
    min: 0,
    max: 4,
    step: 0.1,
  },
  {
    name: "showVectors",
    label: "Show vectors",
    type: "checkbox",
  },
  {
    name: "smallBlockColor",
    label: "Small block color",
    type: "color",
  },
  {
    name: "largeBlockColor",
    label: "Large block color",
    type: "color",
  },
];

/**
 * How many collisions there will be. In the plane (√m₁·v₁, √m₂·v₂) every collision
 * turns the state by 2θ with tan θ = √(m₁/m₂), so ⌈π/θ⌉ − 1 of them fit.
 */
const expectedCollisions = (m1, m2) =>
  Math.ceil(Math.PI / Math.atan(Math.sqrt(m1 / m2)) - 1e-9) - 1;

export const SimInfoMapper = ({ m1, m2, v1, v2, collisions, countsPi }) => {
  const ratio = m2 / m1;
  const digits = Math.log10(ratio) / 2;
  const givesPi = digits >= 0 && Math.abs(digits - Math.round(digits)) < 1e-9;
  // Both move away from the wall and the large one is not caught: it's over.
  const over = v1 >= 0 && v2 >= v1;

  return {
    Collisions: `${collisions}`,
    ...(countsPi && {
      "Expected collisions": `${expectedCollisions(m1, m2)}`,
    }),
    "m₂ / m₁ (mass ratio)": givesPi
      ? `${Math.round(ratio)} = 100^${Math.round(digits)}: digits of π, ${Math.round(digits) + 1} of them`
      : `${ratio.toFixed(2)}: not a power of 100, no digits of π`,
    Status: over ? "no more collisions" : "still colliding",
    "v₁ (small block)": `${v1.toFixed(3)} m/s`,
    "v₂ (large block)": `${v2.toFixed(3)} m/s`,
    "Eₖ (total, constant)": `${(0.5 * (m1 * v1 * v1 + m2 * v2 * v2)).toFixed(2)} J`,
  };
};
