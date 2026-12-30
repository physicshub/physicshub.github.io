// app/(core)/components/theory/types.ts
import * as React from "react";

// Element tag type for HTML elements
export type ElementTag = keyof React.JSX.IntrinsicElements;

export interface EditableProps {
  isEditing?: boolean;
  onContentUpdate?: (
    sectionIndex: number,
    blockIndex: number,
    field: string,
    newValue: unknown
  ) => void;
  sectionIndex?: number;
  blockIndex?: number;
  fieldToUpdate?: string;
}

export interface Children {
  children?: React.ReactNode;
}

export type ImageSize = "xsmall" | "small" | "medium" | "large" | "full";

export interface BlockData {
  type: string;
  text?: string;
  level?: number;
  // string[] for `list` / `takeaways`; {q,a}[] for `faq`; a JSON string of
  // either when a value is round-tripped through the editor.
  items?: string[] | string | Array<{ q: string; a: string }>;
  ordered?: boolean;
  latex?: string;
  // `formula` block: id of a Formulary card (data/formulas/). Supplies the
  // LaTeX when `latex` is omitted and adds a link to the card.
  ref?: string;
  inline?: boolean;
  code?: string;
  language?: string;
  calloutType?: "info" | "warning" | "tip" | "success" | "key";
  title?: string;
  content?: string;
  columns?: string[];
  data?: Array<Record<string, unknown>>;
  src?: string;
  alt?: string;
  caption?: string;
  size?: ImageSize;
  href?: string;
  [key: string]: unknown;
}

export interface SectionData {
  title?: string;
  blocks: BlockData[];
}

export interface BlogContent {
  title: string;
  desc: string;
  thumbnail?: string;
  // Ids from LEVELS and DIFFICULTIES (data/tags.js), set in /blog/create.
  level?: string;
  difficulty?: string;
  tags: string[];
  sections: SectionData[];
}

export type OnContentUpdate = (
  sectionIndex: number,
  blockIndex: number,
  field: string,
  newValue: unknown
) => void;
export type OnDeleteBlock = (sectionIndex: number, blockIndex: number) => void;
export type OnDuplicateBlock = (
  sectionIndex: number,
  blockIndex: number
) => void;
export type OnDeleteSectionTitle = (sectionIndex: number) => void;
export type OnDropBlock = (
  dragIndex: number,
  dropIndex: number,
  dragSection: number,
  dropSection: number
) => void;

export interface BlockControlsProps {
  id: string;
  sectionIndex: number;
  blockIndex: number;
  onDeleteBlock?: OnDeleteBlock;
  onDuplicateBlock?: OnDuplicateBlock;
  children: React.ReactNode;
  isEditing: boolean;
}

export interface TheoryRendererProps {
  theory: BlogContent;
  isEditing: boolean;
  onContentUpdate: OnContentUpdate;
  onDeleteBlock?: OnDeleteBlock;
  onDuplicateBlock?: OnDuplicateBlock;
  onDeleteSectionTitle?: OnDeleteSectionTitle;
}
