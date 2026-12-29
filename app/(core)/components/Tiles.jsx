"use client";
// One choice out of a few, as big keys with a flag. Native radio buttons
// underneath, so the arrow keys work. On a phone the row slides sideways.

import { useId } from "react";
import Flag from "./Flag.jsx";

export default function Tiles({ label, options, value, onChange, children }) {
  const name = useId();
  return (
    <fieldset className="setting">
      <legend>{label}</legend>
      <div className="tiles">
        {options.map((option) => (
          <label key={option.id} className="tile">
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={option.id === value}
              onChange={() => onChange(option.id)}
            />
            <Flag code={option.id} />
            <span>{option.name}</span>
          </label>
        ))}
      </div>
      {children}
    </fieldset>
  );
}
