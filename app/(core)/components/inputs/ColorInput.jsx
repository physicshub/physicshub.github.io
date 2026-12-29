import React from "react";
import useTranslation from "../../hooks/useTranslation.ts";
import PropTypes from "prop-types";

function ColorInput({ label, name, value, onChange }) {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  return (
    <label
      htmlFor={name}
      className={`sim-field sim-field--tile ${isCompleted ? "notranslate" : ""}`}
    >
      <input
        id={name}
        type="color"
        name={name}
        className="sim-field__swatch"
        value={value}
        onChange={onChange}
      />
      <span className="sim-field__label">{t(label)}</span>
    </label>
  );
}

ColorInput.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
};

ColorInput.defaultProps = {
  label: "",
};

export default ColorInput;
