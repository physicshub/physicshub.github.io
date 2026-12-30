// The article being written: its blocks, its starting outline, and what has to be
// true before it is sent. Plain data and functions, no React.
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faCircleInfo,
  faCircleQuestion,
  faCode,
  faEyeSlash,
  faHeading,
  faImage,
  faKey,
  faListCheck,
  faListUl,
  faParagraph,
  faPencil,
  faSquareRootVariable,
  faTable,
  faTextHeight,
} from "@fortawesome/free-solid-svg-icons";
import TAGS from "@/app/(core)/data/tags.js";
import type {
  BlockData,
  BlogContent,
} from "@/app/(core)/components/theory/types";
import { getWordCount } from "@/app/(core)/utils/blogHandling";

interface BlockKind {
  label: string;
  icon: IconDefinition;
  block: BlockData;
}

// Blocks start empty: their hints are placeholders, so no sample text can end up
// in a published article.
const KEY_FACT: BlockData = {
  type: "callout",
  calloutType: "key",
  title: "Key fact",
  text: "",
};
const TAKEAWAYS: BlockData = { type: "takeaways", items: ["", "", ""] };
const FAQ: BlockData = { type: "faq", items: [{ q: "", a: "" }] };

export const BLOCK_KINDS: BlockKind[] = [
  {
    label: /* i18n */ "Paragraph",
    icon: faParagraph,
    block: { type: "paragraph", text: "" },
  },
  {
    label: /* i18n */ "Section",
    icon: faHeading,
    block: { type: "sectionTitle", text: "" },
  },
  {
    label: /* i18n */ "Subsection",
    icon: faTextHeight,
    block: { type: "subheading", text: "" },
  },
  {
    label: /* i18n */ "Small heading",
    icon: faTextHeight,
    block: { type: "subtitle", text: "", level: 1 },
  },
  {
    label: /* i18n */ "List",
    icon: faListUl,
    block: { type: "list", items: [""], ordered: false },
  },
  {
    label: /* i18n */ "Formula",
    icon: faSquareRootVariable,
    block: { type: "formula", latex: "", inline: false },
  },
  {
    label: /* i18n */ "Image",
    icon: faImage,
    block: { type: "image", src: "", alt: "", caption: "", size: "large" },
  },
  {
    label: /* i18n */ "Table",
    icon: faTable,
    block: {
      type: "table",
      columns: ["Column 1", "Column 2"],
      data: [
        { "Column 1": "", "Column 2": "" },
        { "Column 1": "", "Column 2": "" },
      ],
    },
  },
  { label: /* i18n */ "Key fact", icon: faKey, block: KEY_FACT },
  {
    label: /* i18n */ "Note",
    icon: faCircleInfo,
    block: { type: "callout", calloutType: "info", title: "", text: "" },
  },
  {
    label: /* i18n */ "Example",
    icon: faPencil,
    block: { type: "example", title: "", content: "" },
  },
  {
    label: /* i18n */ "Hidden detail",
    icon: faEyeSlash,
    block: { type: "toggle", title: "", content: "" },
  },
  { label: /* i18n */ "Takeaways", icon: faListCheck, block: TAKEAWAYS },
  { label: /* i18n */ "Questions", icon: faCircleQuestion, block: FAQ },
  {
    label: /* i18n */ "Code",
    icon: faCode,
    block: { type: "code", code: "", language: "javascript" },
  },
];

// The order of a good article (see the new-article skill).
export const OUTLINE: BlogContent = {
  title: "",
  desc: "",
  thumbnail: "",
  tags: [],
  sections: [
    {
      blocks: [
        { type: "sectionTitle", text: "" },
        { type: "paragraph", text: "" },
        KEY_FACT,
        TAKEAWAYS,
        { type: "sectionTitle", text: "" },
        { type: "paragraph", text: "" },
        FAQ,
      ],
    },
  ],
};

// --- Reading an article from outside (saved draft, pasted JSON) ---------------

const isText = (v: unknown) => v === undefined || typeof v === "string";
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isListOf = (v: unknown, test: (item: unknown) => boolean) =>
  v === undefined || (Array.isArray(v) && v.every(test));

const TEXT_FIELDS = [
  "text",
  "title",
  "content",
  "latex",
  "ref",
  "code",
  "language",
  "src",
  "alt",
  "caption",
  "href",
];

function isBlock(block: unknown): block is BlockData {
  return (
    isRecord(block) &&
    typeof block.type === "string" &&
    TEXT_FIELDS.every((field) => isText(block[field])) &&
    isListOf(block.items, (item) =>
      block.type === "faq" ? isRecord(item) : typeof item === "string"
    ) &&
    isListOf(block.columns, (column) => typeof column === "string") &&
    isListOf(
      block.data,
      (row) => isRecord(row) && Object.values(row).every((c) => !isRecord(c))
    )
  );
}

/** The value as an article the editor can show, or null if it isn't one. */
export function toArticle(value: unknown): BlogContent | null {
  if (!isRecord(value) || !Array.isArray(value.sections)) return null;
  const sections = value.sections as unknown[];
  const valid = sections.every(
    (section) =>
      isRecord(section) &&
      Array.isArray(section.blocks) &&
      section.blocks.every(isBlock)
  );
  if (!valid || !isText(value.title) || !isText(value.desc)) return null;
  if (!isText(value.thumbnail)) return null;
  return {
    ...value,
    title: value.title ?? "",
    desc: value.desc ?? "",
    tags: Array.isArray(value.tags)
      ? value.tags.filter((tag) => Object.hasOwn(TAGS, String(tag)))
      : [],
    sections: sections.length ? sections : [{ blocks: [] }],
  } as BlogContent;
}

// --- What gets published --------------------------------------------------------

const isEmpty = (v: unknown): boolean =>
  typeof v === "object" && v !== null
    ? Object.values(v).every(isEmpty)
    : v === undefined || v === null || v === "";

// The titles of the other blocks are ready-made, so they don't count as content.
const hasContent = (block: BlockData) =>
  !isEmpty([
    block.text,
    block.content,
    block.items,
    block.latex,
    block.ref,
    block.code,
    block.src,
    block.data,
    ["example", "toggle"].includes(block.type) && block.title
      ? block.title
      : "",
  ]);

/** The article without the blocks and list items left empty. */
export function cleanArticle(article: BlogContent): BlogContent {
  const sections = article.sections
    .map((section) => ({
      ...section,
      blocks: section.blocks
        .map((block) =>
          Array.isArray(block.items)
            ? {
                ...block,
                items: (block.items as unknown[]).filter(
                  (item) => !isEmpty(item)
                ) as string[],
              }
            : block
        )
        .filter(hasContent),
    }))
    .filter((section) => section.blocks.length > 0);
  return { ...article, sections };
}

interface Check {
  label: string;
  done: boolean;
  /** Without it the article can't be sent. */
  required?: boolean;
}

export function checkArticle(article: BlogContent): Check[] {
  const clean = cleanArticle(article);
  const blocks = clean.sections.flatMap((section) => section.blocks);
  return [
    {
      label: /* i18n */ "A title",
      done: Boolean(clean.title.trim()),
      required: true,
    },
    {
      label: /* i18n */ "A summary of one or two sentences",
      done: Boolean(clean.desc.trim()),
      required: true,
    },
    {
      label: /* i18n */ "Some text",
      done: getWordCount(clean) > 0,
      required: true,
    },
    {
      label: /* i18n */ "At least two topics",
      done: clean.tags.length >= 2,
      required: true,
    },
    {
      label: /* i18n */ "A school level and a difficulty",
      done: Boolean(clean.level && clean.difficulty),
    },
    {
      label: /* i18n */ "A key fact that answers the question",
      done: blocks.some((block) => block.calloutType === "key"),
    },
    {
      label: /* i18n */ "Three questions with their answers",
      done: blocks.some(
        (block) => block.type === "faq" && (block.items?.length ?? 0) >= 3
      ),
    },
    {
      label: /* i18n */ "A link to a simulation",
      done: JSON.stringify(blocks).includes("](/simulations/"),
    },
  ];
}
