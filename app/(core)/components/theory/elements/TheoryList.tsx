// app/(core)/components/theory/TheoryList.tsx
import React, { useMemo } from "react";
import useTranslation from "../../../../../app/(core)/hooks/useTranslation.ts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { EditableProps } from "../types.ts";
import { parseBoldText, normalizeItems, readText } from "../utils.tsx";

interface TheoryListProps extends EditableProps {
  items: string[] | string | null;
  ordered?: boolean;
}

export const TheoryList: React.FC<TheoryListProps> = ({
  items: rawItems,
  ordered = false,
  isEditing,
  onContentUpdate,
  sectionIndex,
  blockIndex,
}) => {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const items = useMemo(() => normalizeItems(rawItems), [rawItems]);
  const isBlockEditable =
    isEditing &&
    onContentUpdate &&
    sectionIndex !== undefined &&
    blockIndex !== undefined;
  const suppressWarning = isBlockEditable;

  const handleItemBlur = (
    e: React.FocusEvent<HTMLLIElement>,
    index: number
  ) => {
    if (!isBlockEditable) return;

    const newText = readText(e.target);
    if (newText !== items[index]) {
      const newItems = [...items];
      newItems[index] = newText;
      onContentUpdate(sectionIndex, blockIndex, "items", newItems);
    }
  };

  const handleAddItem = () => {
    if (!isBlockEditable) return;
    onContentUpdate(sectionIndex, blockIndex, "items", [...items, ""]);
  };

  const ListTag = ordered ? "ol" : "ul";

  return (
    <div
      className={`theory-list-container ${isCompleted ? "notranslate" : ""}`}
    >
      <ListTag className="theory-list">
        {items.map((it, i) => (
          <li
            key={i}
            className={isBlockEditable ? "editable-block list-item-editor" : ""}
            contentEditable={isBlockEditable}
            suppressContentEditableWarning={suppressWarning}
            onBlur={(e) => handleItemBlur(e, i)}
            data-placeholder={t("List item")}
          >
            {isBlockEditable ? it : parseBoldText(t(it))}
          </li>
        ))}
      </ListTag>
      {isBlockEditable && (
        <button
          type="button"
          onClick={handleAddItem}
          className="ph-btn ph-btn--quiet ph-btn--sm add-item-btn"
        >
          <FontAwesomeIcon icon={faPlus} /> {t("Add Item")}
        </button>
      )}
    </div>
  );
};
