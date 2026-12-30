import useTranslation from "../../hooks/useTranslation.ts";
import FieldSymbol from "./FieldSymbol.jsx";

/**
 * The unified numeric parameter control.
 *
 * - When the field declares BOTH `min` and `max` it renders as a slider with an
 *   editable value box. The range bounds the slider only: a typed value may go
 *   beyond it (the thumb pins to the nearest end).
 * - Otherwise it renders as a value box flanked by −/+ stepper buttons.
 *
 * The unit of measure is shown once, right after the value (`unit` prop), never
 * inside the value box or the label.
 */
function NumberInput({
  label,
  val,
  min,
  max,
  step,
  unit,
  symbol,
  disabled = false,
  placeholder,
  onChange,
  onBlur,
  onSlider,
  onStep,
  name,
}) {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;

  const hasRange = typeof min === "number" && typeof max === "number";

  const displayValue =
    val === "" || val === undefined || val === null ? "" : String(val);

  const numeric = Number(val);
  const isNum = Number.isFinite(numeric);
  const fill =
    hasRange && max > min
      ? Math.min(1, Math.max(0, (numeric - min) / (max - min)))
      : 0;

  const valueInput = (
    <input
      type="text"
      inputMode="decimal"
      id={name}
      value={displayValue}
      placeholder={t(placeholder)}
      className="sim-field__value"
      onChange={onChange}
      onBlur={onBlur}
      disabled={disabled}
      autoComplete="off"
    />
  );

  return (
    <div
      className={`sim-field ${hasRange ? "sim-field--range" : "sim-field--stepper"} ${
        disabled ? "is-disabled" : ""
      } ${isCompleted ? "notranslate" : ""}`}
    >
      <FieldSymbol symbol={symbol} />
      <label className="sim-field__label" htmlFor={name}>
        {t(label)}
      </label>
      {hasRange ? (
        <input
          type="range"
          className="sim-field__slider"
          style={{ "--fill": fill }}
          min={min}
          max={max}
          step={step || 1}
          value={isNum ? numeric : min}
          onChange={(e) => onSlider?.(e.target.value)}
          disabled={disabled}
          aria-label={t(label)}
        />
      ) : null}
      <div className="sim-field__reading">
        {hasRange ? null : (
          <button
            type="button"
            className="sim-field__step"
            onClick={() => onStep?.(-1)}
            disabled={disabled}
            aria-label={t("Decrease")}
            tabIndex={-1}
          >
            −
          </button>
        )}
        {/* A press anywhere on the readout, unit included, edits the value. */}
        <label className="sim-field__readout">
          {valueInput}
          {unit ? <span className="sim-field__unit">{unit}</span> : null}
        </label>
        {hasRange ? null : (
          <button
            type="button"
            className="sim-field__step"
            onClick={() => onStep?.(1)}
            disabled={disabled}
            aria-label={t("Increase")}
            tabIndex={-1}
          >
            +
          </button>
        )}
      </div>
    </div>
  );
}

export default NumberInput;
