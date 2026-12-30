import React, { useState, useRef, useEffect } from "react";
import useTranslation from "../../../../../app/(core)/hooks/useTranslation.ts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy, faCheck } from "@fortawesome/free-solid-svg-icons";
import { BlockMath, InlineMath } from "react-katex";
import Link from "next/link";
import { EditableProps } from "../types";
import {
  DOMAINS,
  getFormula,
  formulaHref,
} from "../../../data/formulas/index.js";

interface TheoryFormulaProps extends EditableProps {
  latex: string;
  // Id of the Formulary card this formula belongs to; adds a link to it.
  formulaRef?: string;
  inline?: boolean;
}

export const TheoryFormula: React.FC<TheoryFormulaProps> = ({
  latex,
  formulaRef,
  inline,
  isEditing,
  onContentUpdate,
  sectionIndex,
  blockIndex,
}) => {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const [copied, setCopied] = useState(false);
  const liveRef = useRef<HTMLSpanElement | null>(null);
  const [currentLatex, setCurrentLatex] = useState(latex);
  const card = formulaRef ? getFormula(formulaRef) : null;

  useEffect(() => {
    setCurrentLatex(latex);
  }, [latex]);

  const isBlockEditable =
    isEditing &&
    onContentUpdate &&
    sectionIndex !== undefined &&
    blockIndex !== undefined;

  const handleLatexChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCurrentLatex(e.target.value);
  };

  const handleLatexBlur = () => {
    if (isBlockEditable && currentLatex !== latex) {
      onContentUpdate(sectionIndex, blockIndex, "latex", currentLatex);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(latex);
      setCopied(true);
      if (liveRef.current) liveRef.current.textContent = t("Copied");
      setTimeout(() => {
        setCopied(false);
        if (liveRef.current) liveRef.current.textContent = "";
      }, 1500);
    } catch (e) {
      console.error("Failed to copy:", e);
    }
  };

  if (isBlockEditable) {
    return (
      <div
        className={`theory-formula editable-block ${isCompleted ? "notranslate" : ""}`}
      >
        <select
          value={formulaRef ?? ""}
          onChange={(e) => {
            const picked = getFormula(e.target.value);
            onContentUpdate?.(sectionIndex!, blockIndex!, "ref", picked?.id);
            if (picked)
              onContentUpdate?.(
                sectionIndex!,
                blockIndex!,
                "latex",
                picked.latex
              );
          }}
          className="editor-select"
          aria-label={t("Take it from the Formulary")}
        >
          <option value="">{t("Take it from the Formulary")}</option>
          {DOMAINS.map((domain) => (
            <optgroup key={domain.id} label={t(domain.name)}>
              {domain.formulas.map((formula) => (
                <option key={formula.id} value={formula.id}>
                  {formula.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <textarea
          value={currentLatex}
          onChange={handleLatexChange}
          onBlur={handleLatexBlur}
          className="editor-code"
          rows={2}
          spellCheck={false}
          aria-label="LaTeX"
          placeholder={t("or write it in LaTeX, such as F = m a")}
        />
        {currentLatex && (
          <div className="formula-preview">
            {inline ? (
              <InlineMath math={currentLatex} />
            ) : (
              <BlockMath math={currentLatex} />
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`theory-formula ${isCompleted ? "notranslate" : ""}`}>
      <button
        type="button"
        className="copy-btn"
        onClick={handleCopy}
        aria-pressed={copied}
        aria-label={copied ? t("Copied") : t("Copy formula")}
        title={copied ? t("Copied!") : t("Copy formula")}
      >
        <FontAwesomeIcon icon={copied ? faCheck : faCopy} />
      </button>
      {latex ? (
        inline ? (
          <InlineMath math={latex} />
        ) : (
          <BlockMath math={latex} />
        )
      ) : null}
      {card && (
        <Link className="theory-formula__card-link" href={formulaHref(card.id)}>
          {card.name} · {t("formula card")} →
        </Link>
      )}
      <span aria-live="polite" className="visually-hidden" ref={liveRef}></span>
    </div>
  );
};
