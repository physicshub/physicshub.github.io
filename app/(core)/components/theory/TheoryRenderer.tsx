// app/(core)/components/theory/TheoryRenderer.tsx
"use client";
import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrash,
  faClone,
  faGripVertical,
} from "@fortawesome/free-solid-svg-icons";
import { slugify } from "../../../(core)/utils/blogHandling.ts";
import useTranslation from "../../../(core)/hooks/useTranslation.ts";
import {
  TheoryRendererProps,
  BlockData,
  BlockControlsProps,
  OnContentUpdate,
} from "./types";
import { TheorySection, TheorySectionTitle } from "./BasicComponents";
import {
  TheoryParagraph,
  TheorySubheading,
  TheorySubtitle,
  TheoryNote,
} from "./BasicComponents";
import { TheoryList } from "./elements/TheoryList";
import { TheoryFormula } from "./elements/TheoryFormula";
import { TheoryCodeBlock } from "./elements/TheoryCodeBlock";
import { TheoryCallout } from "./elements/TheoryCallout";
import { TheoryExample, TheoryToggle } from "./elements/TheoryToggle";
import { TheoryTable } from "./elements/TheoryTable";
import { TheoryImage } from "./elements/TheoryImage";
import { TheoryTakeaways } from "./elements/TheoryTakeaways";
import { TheoryFAQ, FaqItem } from "./elements/TheoryFAQ";
import { getFormula } from "../../data/formulas/index.js";

// Block Editor Controls with Drag & Drop
const BlockEditorControls: React.FC<BlockControlsProps> = ({
  id,
  sectionIndex,
  blockIndex,
  onDeleteBlock,
  onDuplicateBlock,
  children,
  isEditing,
}) => {
  const { t } = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  if (!isEditing) {
    return <>{children}</>;
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="theory-block-wrapper"
      data-block={id}
    >
      <div className="theory-block-controls">
        <button
          type="button"
          className="ph-key drag-handle"
          title={t("Drag to move")}
          aria-label={t("Drag to move")}
          {...attributes}
          {...listeners}
        >
          <FontAwesomeIcon icon={faGripVertical} />
        </button>
        {onDuplicateBlock && (
          <button
            onClick={() => onDuplicateBlock(sectionIndex, blockIndex)}
            className="ph-key"
            title={t("Duplicate Block")}
            aria-label={t("Duplicate Block")}
            type="button"
          >
            <FontAwesomeIcon icon={faClone} />
          </button>
        )}
        {onDeleteBlock && (
          <button
            onClick={() => onDeleteBlock(sectionIndex, blockIndex)}
            className="ph-key ph-key--danger"
            title={t("Delete Block")}
            aria-label={t("Delete Block")}
            type="button"
          >
            <FontAwesomeIcon icon={faTrash} />
          </button>
        )}
      </div>
      <div className="theory-block-content">{children}</div>
    </div>
  );
};

// Render Block Logic with proper null/undefined handling
const renderBlock = (
  block: BlockData,
  sectionIndex: number,
  blockIndex: number,
  isEditing: boolean,
  onContentUpdate: OnContentUpdate,
  t: (key: string) => string
) => {
  // Prepariamo l'id se il blocco è un titolo
  const blockId =
    block.type === "sectionTitle" ? slugify(block.text || "") : undefined;

  const commonProps = {
    isEditing,
    onContentUpdate,
    sectionIndex,
    blockIndex,
    id: blockId, // Passiamo l'id ai componenti base
  };

  switch (block.type) {
    case "sectionTitle":
      return (
        <TheorySectionTitle {...commonProps}>
          {block.text || ""}
        </TheorySectionTitle>
      );

    case "paragraph":
      return (
        <TheoryParagraph {...commonProps}>{block.text || ""}</TheoryParagraph>
      );

    case "subheading":
      return (
        <TheorySubheading {...commonProps}>{block.text || ""}</TheorySubheading>
      );

    case "subtitle":
      return (
        <TheorySubtitle {...commonProps} level={block.level || 1}>
          {block.text || ""}
        </TheorySubtitle>
      );

    case "note":
      return <TheoryNote {...commonProps}>{block.text || ""}</TheoryNote>;

    case "list":
      return (
        <TheoryList
          {...commonProps}
          items={(block.items as string[] | string) || []}
          ordered={block.ordered || false}
        />
      );

    case "takeaways":
      return (
        <TheoryTakeaways
          {...commonProps}
          title={block.title}
          items={(block.items as string[] | string) || []}
        />
      );

    case "faq":
      return (
        <TheoryFAQ
          {...commonProps}
          title={block.title}
          items={(block.items as FaqItem[] | string) || []}
        />
      );

    case "formula":
      return (
        <TheoryFormula
          {...commonProps}
          latex={block.latex || getFormula(block.ref)?.latex || ""}
          formulaRef={block.ref}
          inline={block.inline || false}
        />
      );

    case "code":
      return (
        <TheoryCodeBlock
          {...commonProps}
          code={block.code || ""}
          language={block.language || ""}
        />
      );

    case "callout":
      return (
        <TheoryCallout
          {...commonProps}
          type={block.calloutType || "info"}
          title={block.title}
        >
          {block.text || ""}
        </TheoryCallout>
      );

    case "example":
      return (
        <TheoryExample {...commonProps} title={block.title}>
          {block.content || ""}
        </TheoryExample>
      );

    case "toggle":
      return (
        <TheoryToggle {...commonProps} title={block.title}>
          {block.content || ""}
        </TheoryToggle>
      );

    case "table":
      return (
        <TheoryTable
          {...commonProps}
          columns={block.columns || []}
          data={block.data || []}
        />
      );

    case "image":
      return (
        <TheoryImage
          {...commonProps}
          src={block.src || ""}
          alt={block.alt}
          caption={block.caption}
          size={block.size}
          href={block.href}
        />
      );

    default:
      return (
        <TheoryParagraph {...commonProps}>
          {"Unknown block type"}: {block.type}
        </TheoryParagraph>
      );
  }
};

// Main Renderer
export const TheoryRenderer: React.FC<TheoryRendererProps> = ({
  theory,
  isEditing,
  onContentUpdate,
  onDeleteBlock,
  onDuplicateBlock,
}) => {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;

  if (!theory || !theory.sections || !Array.isArray(theory.sections)) {
    return (
      <div className="error-message">
        {t("Error: Invalid content structure.")}
      </div>
    );
  }

  return (
    <div className={`theory-renderer ${isCompleted ? "notranslate" : ""}`}>
      {theory.sections.map((section, i) => (
        <TheorySection
          key={i}
          id={section.title ? slugify(section.title) : undefined}
        >
          {section.blocks.map((block, j) => {
            const blockId = `s${i}-b${j}`;

            return (
              <BlockEditorControls
                key={blockId}
                id={blockId}
                sectionIndex={i}
                blockIndex={j}
                onDeleteBlock={onDeleteBlock}
                onDuplicateBlock={onDuplicateBlock}
                isEditing={isEditing}
              >
                {renderBlock(block, i, j, isEditing, onContentUpdate, t)}
              </BlockEditorControls>
            );
          })}
        </TheorySection>
      ))}
    </div>
  );
};

export default TheoryRenderer;
