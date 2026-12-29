// app/(core)/components/theory/TheoryCodeBlock.tsx
import React, { useState, useEffect } from "react";
import useTranslation from "../../../../../app/(core)/hooks/useTranslation.ts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy, faCheck } from "@fortawesome/free-solid-svg-icons";
import SyntaxHighlighter from "react-syntax-highlighter";
import {
  stackoverflowDark,
  stackoverflowLight,
} from "react-syntax-highlighter/dist/esm/styles/hljs";
import { EditableProps } from "../types.ts";

interface TheoryCodeBlockProps extends EditableProps {
  code: string;
  language?: string;
}

export const TheoryCodeBlock: React.FC<TheoryCodeBlockProps> = ({
  code,
  language = "",
  isEditing,
  onContentUpdate,
  sectionIndex,
  blockIndex,
}) => {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const [copied, setCopied] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [currentCode, setCurrentCode] = useState(code);
  const [currentLanguage, setCurrentLanguage] = useState(language);

  useEffect(() => {
    setCurrentCode(code);
  }, [code]);
  useEffect(() => {
    setCurrentLanguage(language);
  }, [language]);

  const isBlockEditable =
    isEditing &&
    onContentUpdate &&
    sectionIndex !== undefined &&
    blockIndex !== undefined;

  const handleCodeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCurrentCode(e.target.value);
  };

  const handleCodeBlur = () => {
    if (isBlockEditable && currentCode !== code) {
      onContentUpdate(sectionIndex, blockIndex, "code", currentCode);
    }
  };

  const handleLanguageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newLang = e.target.value;
    setCurrentLanguage(newLang);

    if (isBlockEditable && newLang !== language) {
      onContentUpdate(sectionIndex, blockIndex, "language", newLang);
    }
  };

  useEffect(() => {
    const updateTheme = () => {
      const currentTheme = document.body.dataset.theme as "light" | "dark";
      setTheme(currentTheme || "dark");
    };

    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {
      console.error("Failed to copy:", e);
    }
  };

  if (isBlockEditable) {
    return (
      <div
        className={`theory-codeblock editable-block ${isCompleted ? "notranslate" : ""}`}
      >
        <textarea
          value={currentCode}
          onChange={handleCodeChange}
          onBlur={handleCodeBlur}
          className="editor-code"
          rows={8}
          spellCheck={false}
          aria-label={t("Code")}
          placeholder={t("Code, only in articles about programming")}
        />
        <input
          type="text"
          value={currentLanguage}
          onChange={handleLanguageChange}
          placeholder={t("language")}
          aria-label={t("language")}
          className="popup-input"
        />
      </div>
    );
  }

  return (
    <div className={`theory-codeblock ${isCompleted ? "notranslate" : ""}`}>
      <div className="code-actions">
        <span className="code-lang">{language}</span>
        <button
          type="button"
          className="copy-btn"
          onClick={handleCopy}
          aria-pressed={copied}
          title={copied ? t("Copied") : t("Copy code")}
        >
          <FontAwesomeIcon icon={copied ? faCheck : faCopy} />
        </button>
      </div>
      <SyntaxHighlighter
        language={language}
        style={theme === "light" ? stackoverflowLight : stackoverflowDark}
        customStyle={{ padding: "1rem", fontSize: "15px", borderRadius: "8px" }}
        wrapLongLines={false}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
};
