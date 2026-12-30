// app/(core)/components/inputs/SelectInput.jsx
import React from "react";
import useTranslation from "../../hooks/useTranslation.ts";
import FieldSymbol from "./FieldSymbol.jsx";
import PropTypes from "prop-types";

function SelectInput({
  label,
  name,
  options,
  value,
  onChange,
  placeholder,
  unit,
  symbol,
}) {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  return (
    <div
      className={`sim-field sim-field--select ${isCompleted ? "notranslate" : ""}`}
    >
      <FieldSymbol symbol={symbol} />
      <label htmlFor={name} className="sim-field__label">
        {t(label)}
        {unit ? ` (${unit})` : null}
      </label>
      <select
        id={name}
        name={name}
        className="sim-field__select"
        value={value}
        onChange={onChange}
      >
        {placeholder && (
          <option value="" disabled>
            {t(placeholder)}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {t(opt.label)}
          </option>
        ))}
      </select>
    </div>
  );
}

SelectInput.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string.isRequired,
  options: PropTypes.arrayOf(
    PropTypes.shape({ value: PropTypes.any, label: PropTypes.string })
  ).isRequired,
  value: PropTypes.any,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  unit: PropTypes.string,
  symbol: PropTypes.string,
};

SelectInput.defaultProps = {
  label: "",
  placeholder: "",
};

export default SelectInput;
