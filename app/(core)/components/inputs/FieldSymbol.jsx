const SUBSCRIPT = /_\w+|[₀-₉ₐ-ₜᵢ-ᵥⱼ]+/;

/** A parameter's physics symbol, with "v₀" and "a_w" set as real subscripts. */
export default function FieldSymbol({ symbol }) {
  const sub = symbol?.match(SUBSCRIPT)?.[0];
  return (
    <span className="sim-field__symbol">
      {sub ? symbol.replace(sub, "") : symbol}
      {sub ? <sub>{sub.replace("_", "").normalize("NFKC")}</sub> : null}
    </span>
  );
}
