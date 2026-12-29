// app/(core)/components/theory/ExampleToggle.tsx
import React, { useState } from "react";
import useTranslation from "../../../../../app/(core)/hooks/useTranslation.ts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown, faChevronUp } from "@fortawesome/free-solid-svg-icons";
import { EditableProps, Children } from "../types.ts";
import { parseBoldText, readText } from "../utils.tsx";

// TheoryExample
interface TheoryExampleProps extends EditableProps, Children {
  title?: string;
}

export const TheoryExample: React.FC<TheoryExampleProps> = ({
  title,
  children,
  isEditing,
  onContentUpdate,
  sectionIndex,
  blockIndex,
}) => {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const isEditable =
    isEditing &&
    onContentUpdate &&
    sectionIndex !== undefined &&
    blockIndex !== undefined;
  const suppressWarning = isEditable;
  const content = typeof children === "string" ? children : "";

  const handleTitleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (isEditable && readText(e.target) !== title) {
      onContentUpdate(sectionIndex, blockIndex, "title", readText(e.target));
    }
  };

  const handleContentBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (isEditable) {
      onContentUpdate(sectionIndex, blockIndex, "content", readText(e.target));
    }
  };

  return (
    <div
      className={[
        "theory-example",
        isEditable ? "editable-block" : "",
        isCompleted ? "notranslate" : "",
      ].join(" ")}
    >
      {(title || isEditable) && (
        <div
          className="example-title"
          data-placeholder={t("What the example shows")}
          contentEditable={isEditable}
          suppressContentEditableWarning={suppressWarning}
          onBlur={handleTitleBlur}
        >
          {isEditable ? title : t(title ?? "")}
        </div>
      )}
      <div
        className="example-body"
        data-placeholder={t("The worked example")}
        contentEditable={isEditable}
        suppressContentEditableWarning={suppressWarning}
        onBlur={handleContentBlur}
      >
        {isEditable ? content : parseBoldText(t(content))}
      </div>
    </div>
  );
};

// TheoryToggle
interface TheoryToggleProps extends EditableProps, Children {
  title?: string;
}

export const TheoryToggle: React.FC<TheoryToggleProps> = ({
  title,
  children,
  isEditing,
  onContentUpdate,
  sectionIndex,
  blockIndex,
}) => {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const [open, setOpen] = useState(false);
  const isEditable =
    isEditing &&
    onContentUpdate &&
    sectionIndex !== undefined &&
    blockIndex !== undefined;
  const content = typeof children === "string" ? children : "";

  const handleTitleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (isEditable && readText(e.target) !== title) {
      onContentUpdate(sectionIndex, blockIndex, "title", readText(e.target));
    }
  };

  const handleContentBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (isEditable) {
      onContentUpdate(sectionIndex, blockIndex, "content", readText(e.target));
    }
  };

  // In the editor it is always open, and the title is text rather than a button:
  // a space typed inside a <button> would press it.
  if (isEditable) {
    return (
      <div
        className={`theory-toggle open editable-block ${isCompleted ? "notranslate" : ""}`}
      >
        <div className="toggle-btn">
          <div
            className="toggle-title"
            contentEditable
            suppressContentEditableWarning
            onBlur={handleTitleBlur}
            data-placeholder={t("What is hidden here")}
          >
            {title}
          </div>
          <FontAwesomeIcon icon={faChevronUp} />
        </div>
        <div
          className="toggle-panel"
          contentEditable
          suppressContentEditableWarning
          onBlur={handleContentBlur}
          data-placeholder={t("What the reader sees after opening it")}
        >
          {content}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`theory-toggle ${open ? "open" : ""} ${isCompleted ? "notranslate" : ""}`}
    >
      <button
        className="toggle-btn"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        type="button"
      >
        <span className="toggle-title">{t(title || "Details")}</span>
        <FontAwesomeIcon icon={open ? faChevronUp : faChevronDown} />
      </button>
      <div
        className="toggle-panel"
        style={{ maxHeight: open ? "1000px" : 0 }}
        aria-hidden={!open}
      >
        {parseBoldText(t(content))}
      </div>
    </div>
  );
};
