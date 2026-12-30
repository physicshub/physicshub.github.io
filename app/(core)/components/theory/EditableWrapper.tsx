// app/(core)/components/theory/EditableWrapper.tsx
import React from "react";
import { EditableProps, Children, ElementTag } from "./types";
import { parseBoldText, useEditableBlock } from "./utils";
import useTranslation from "../../../(core)/hooks/useTranslation.ts";

interface EditableWrapperProps extends EditableProps, Children {
  as: ElementTag;
  className: string;
  id?: string;
  /** Shown in the editor while the block is empty. */
  placeholder?: string;
}

export const EditableWrapper: React.FC<EditableWrapperProps> = ({
  children,
  as,
  className,
  id,
  fieldToUpdate = "text",
  placeholder,
  ...props
}) => {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const Tag = as as React.ElementType;
  const initialContent = typeof children === "string" ? children : "";
  const { isEditable, handleEditEnd } = useEditableBlock(
    { ...props, fieldToUpdate },
    initialContent
  );

  const suppressWarning = !!(
    isEditable &&
    props.onContentUpdate &&
    props.sectionIndex !== undefined &&
    props.blockIndex !== undefined
  );

  if (isEditable) {
    return (
      <Tag
        id={id}
        className={`${className} editable-block ${isCompleted ? "notranslate" : ""}`}
        contentEditable="true"
        data-placeholder={placeholder && t(placeholder)}
        suppressContentEditableWarning={suppressWarning}
        onBlur={handleEditEnd}
      >
        {initialContent}
      </Tag>
    );
  }

  return (
    <Tag id={id} className={`${className} ${isCompleted ? "notranslate" : ""}`}>
      {parseBoldText(t(initialContent))}
    </Tag>
  );
};
