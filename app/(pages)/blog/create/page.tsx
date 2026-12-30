"use client";
// The article editor. The sheet looks like the published article and is written
// in place; what is typed is stored when a field is left (see theory/*). Every
// draft saves itself in this browser (_components/drafts.ts), so signing in with
// GitHub loses nothing; "Save to account" copies it to the community account.
import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCircle,
  faCircleCheck,
  faCloudArrowUp,
  faDownload,
  faFolderOpen,
  faPaperPlane,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import TheoryRenderer from "@/app/(core)/components/theory/TheoryRenderer";
import { readText } from "@/app/(core)/components/theory/utils";
import type {
  BlockData,
  BlogContent,
} from "@/app/(core)/components/theory/types";
import Tag from "@/app/(core)/components/Tag.jsx";
import TAGS from "@/app/(core)/data/tags.js";
import useAuth, { openSignIn } from "@/app/(core)/hooks/useAuth";
import useTranslation from "@/app/(core)/hooks/useTranslation";
import { DRAFT_MAX_BYTES, saveCloudDraft } from "@/app/(core)/lib/community";
import {
  getPlainText,
  getReadingTime,
  getWordCount,
} from "@/app/(core)/utils/blogHandling";
import {
  BLOCK_KINDS,
  OUTLINE,
  checkArticle,
  cleanArticle,
  toArticle,
} from "./_components/article";
import {
  downloadArticle,
  draftKey,
  newDraft,
  parseDraft,
  readCurrent,
  removeLocal,
  setCurrent,
  writeLocal,
  type Draft,
} from "./_components/drafts";
import DraftsDialog from "./_components/DraftsDialog";
import PublishDialog from "./_components/PublishDialog";

const JsonEditor = dynamic(() => import("@/app/(core)/components/Editor"), {
  ssr: false,
});

// What the server renders; the first effect puts a real draft in its place.
const BLANK: Draft = {
  id: "",
  article: OUTLINE,
  updatedAt: "",
  cloudAt: null,
  dirty: true,
};

const NOT_SAVED =
  /* i18n */ "Not saved to your account. The draft is still in this browser: try again in a moment.";

const SIGN_IN_ERRORS: Record<string, string> = {
  state_mismatch:
    /* i18n */ "Sign-in failed a security check. Please try again.",
  missing_code:
    /* i18n */ "GitHub didn't return an authorization code. Please try again.",
  server_not_configured:
    /* i18n */ "GitHub sign-in isn't configured on this server yet.",
  token_exchange_failed:
    /* i18n */ "Couldn't complete sign-in with GitHub. Please try again.",
};

type Mode = "write" | "preview" | "json";
interface Position {
  section: number;
  block: number;
}

// Blocks have the ids TheoryRenderer gives them: "s<section>-b<block>".
const blockId = ({ section, block }: Position) => `s${section}-b${block}`;
const parseId = (id: unknown): Position | null => {
  const match = /^s(\d+)-b(\d+)$/.exec(String(id));
  return match && { section: Number(match[1]), block: Number(match[2]) };
};
const positionOf = (element: Element) =>
  parseId(element.closest<HTMLElement>("[data-block]")?.dataset.block);

// Where the caret goes when a block is reached: its text, not its ready-made title.
const FIELD =
  ':is([contenteditable="true"]:not([data-title]), textarea, .popup-input)';

// Blocks that are a single run of text: Enter splits them, Backspace on an empty
// one removes it.
const TEXT_BLOCKS = [
  "paragraph",
  "sectionTitle",
  "subheading",
  "subtitle",
  "note",
];

const insertAt = <T,>(list: T[], index: number, items: T[]) => [
  ...list.slice(0, index),
  ...items,
  ...list.slice(index),
];

/** Removes what follows the caret and returns it. */
function cutAfterCaret(element: HTMLElement): string {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return "";
  const range = selection.getRangeAt(0);
  range.deleteContents();
  range.setEnd(element, element.childNodes.length);
  return range.extractContents().textContent?.trim() ?? "";
}

export default function CreateArticlePage() {
  const { t, meta } = useTranslation();
  const { enabled, user } = useAuth();
  const [draft, setDraft] = useState<Draft>(BLANK);
  const { article } = draft;
  const [mode, setMode] = useState<Mode>("write");
  const [active, setActive] = useState<Position | null>(null);
  const [removed, setRemoved] = useState<{
    block: BlockData;
    at: Position;
  } | null>(null);
  const [saved, setSaved] = useState<boolean | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const nextFocus = useRef<{ selector: string; atEnd?: boolean } | null>(null);

  // --- Draft ---------------------------------------------------------------

  // Every edit goes through here. Handing back the same article is no edit.
  const setArticle = useCallback(
    (next: BlogContent | ((prev: BlogContent) => BlogContent)) => {
      setNotice(null);
      setDraft((prev) => {
        const article = typeof next === "function" ? next(prev.article) : next;
        if (article === prev.article) return prev;
        return {
          ...prev,
          article,
          updatedAt: new Date().toISOString(),
          dirty: true,
        };
      });
    },
    []
  );

  useEffect(() => {
    setDraft(readCurrent() ?? newDraft());

    // The sign-in callback comes back here with ?auth_error=<code>.
    const url = new URL(window.location.href);
    const code = url.searchParams.get("auth_error");
    if (code) {
      setSignInError(
        SIGN_IN_ERRORS[code] ??
          /* i18n */ "Something went wrong during sign-in. Please try again."
      );
      setPublishing(true);
      url.searchParams.delete("auth_error");
      window.history.replaceState(null, "", url);
    }
  }, []);

  useEffect(() => {
    if (draft.article === OUTLINE) return;
    setSaved(writeLocal(draft));
    setCurrent(draft.id);
  }, [draft]);

  // The same draft open in another tab: follow it, or the last tab to save would
  // undo the other's work.
  useEffect(() => {
    const follow = (event: StorageEvent) => {
      if (event.key !== draftKey(draft.id)) return;
      const next = parseDraft(event.newValue);
      // Only the newer one, or two tabs editing at once would swap texts forever.
      if (next)
        setDraft((prev) => (next.updatedAt >= prev.updatedAt ? next : prev));
    };
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, [draft.id]);

  // Leaving the page while typing: leaving the field is what stores its text.
  useEffect(() => {
    const commit = () => (document.activeElement as HTMLElement | null)?.blur();
    window.addEventListener("pagehide", commit);
    return () => window.removeEventListener("pagehide", commit);
  }, []);

  const openDraft = (next: Draft) => {
    setDraft(next);
    setMode("write");
    setActive(null);
    setRemoved(null);
    setSaved(null);
    setNotice(null);
  };

  const saveToAccount = async () => {
    if (!user) {
      openSignIn();
      return;
    }
    const size = new Blob([JSON.stringify(article)]).size;
    if (size > DRAFT_MAX_BYTES) {
      setNotice(
        /* i18n */ "Too big for your account: use fewer or smaller pictures, or download it."
      );
      return;
    }
    setUploading(true);
    setNotice(null);
    try {
      let { id } = draft;
      const content = { id, title: article.title, content: article };
      let result = await saveCloudDraft({ ...content, cloudAt: draft.cloudAt });
      if (!result.data && !result.error) {
        // Changed or deleted from another device: keep both versions.
        id = crypto.randomUUID();
        result = await saveCloudDraft({ ...content, id, cloudAt: null });
      }
      const { data: cloudAt, error } = result;
      if (error || !cloudAt) {
        setNotice(error ?? NOT_SAVED);
      } else {
        setDraft((prev) => ({
          ...prev,
          id,
          cloudAt,
          // Something may have been written meanwhile.
          dirty: prev.article !== article,
        }));
        if (id !== draft.id) {
          removeLocal(draft.id);
          setNotice(
            /* i18n */ "This draft had changed in your account, so yours was saved next to it as a separate one."
          );
        }
      }
    } catch (cause) {
      console.error("Saving the draft failed:", cause);
      setNotice(NOT_SAVED);
    }
    setUploading(false);
  };

  // --- Editing ---------------------------------------------------------------

  const change = useCallback(
    (fields: Partial<BlogContent>) =>
      setArticle((prev) => ({ ...prev, ...fields })),
    [setArticle]
  );

  const editBlocks = useCallback(
    (section: number, edit: (blocks: BlockData[]) => BlockData[]) =>
      setArticle((prev) => ({
        ...prev,
        sections: prev.sections.map((s, i) =>
          i === section ? { ...s, blocks: edit(s.blocks) } : s
        ),
      })),
    [setArticle]
  );

  const updateField = useCallback(
    (section: number, block: number, field: string, value: unknown) =>
      setArticle((prev) => {
        // Leaving a field without touching it is not an edit.
        if ((prev.sections[section].blocks[block]?.[field] ?? "") === value)
          return prev;
        const sections = prev.sections.map((s, i) =>
          i === section
            ? {
                ...s,
                blocks: s.blocks.map((b, j) =>
                  j === block ? { ...b, [field]: value } : b
                ),
              }
            : s
        );
        return { ...prev, sections };
      }),
    [setArticle]
  );

  const editItems = (at: Position, edit: (items: unknown[]) => unknown[]) =>
    editBlocks(at.section, (blocks) =>
      blocks.map((b, i) =>
        i === at.block && Array.isArray(b.items)
          ? { ...b, items: edit(b.items) as string[] }
          : b
      )
    );

  const focusBlock = (at: Position, inside = FIELD, atEnd = false) => {
    nextFocus.current = {
      selector: `[data-block="${blockId(at)}"] ${inside}`,
      atEnd,
    };
  };

  useEffect(() => {
    const target = nextFocus.current;
    if (!target) return;
    nextFocus.current = null;
    const element = sheetRef.current?.querySelector<HTMLElement>(
      target.selector
    );
    if (!element) return;
    element.focus();
    element.scrollIntoView({ block: "nearest" });
    if (target.atEnd && element.isContentEditable) {
      const selection = window.getSelection();
      selection?.selectAllChildren(element);
      selection?.collapseToEnd();
    }
  }, [article]);

  const insertAfter = (at: Position, blocks: BlockData[]) => {
    editBlocks(at.section, (list) => insertAt(list, at.block + 1, blocks));
    focusBlock({ ...at, block: at.block + blocks.length });
  };

  // After the block being written, or at the end.
  const addBlock = (block: BlockData) => {
    const section = article.sections.length - 1;
    insertAfter(
      active ?? {
        section,
        block: article.sections[section].blocks.length - 1,
      },
      [block]
    );
  };

  const removeBlock = (section: number, block: number) => {
    setRemoved({
      block: article.sections[section].blocks[block],
      at: { section, block },
    });
    editBlocks(section, (blocks) => blocks.filter((_, i) => i !== block));
    setActive(null);
  };

  const undoRemove = () => {
    if (!removed) return;
    const { block, at } = removed;
    editBlocks(at.section, (blocks) => insertAt(blocks, at.block, [block]));
    focusBlock(at);
    setRemoved(null);
  };

  const duplicateBlock = (section: number, block: number) =>
    insertAfter({ section, block }, [
      structuredClone(article.sections[section].blocks[block]),
    ]);

  const handleDragEnd = ({ active: dragged, over }: DragEndEvent) => {
    const from = parseId(dragged.id);
    const to = parseId(over?.id);
    if (!from || !to || dragged.id === over?.id) return;
    setArticle((prev) => {
      const sections = prev.sections.map((s) => ({
        ...s,
        blocks: [...s.blocks],
      }));
      const [moved] = sections[from.section].blocks.splice(from.block, 1);
      sections[to.section].blocks.splice(to.block, 0, moved);
      return { ...prev, sections };
    });
    setActive(null);
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Enter and Backspace work as in any text editor. No field holds a line break,
  // because the article renderer has none.
  const handleKeyDown = (event: React.KeyboardEvent) => {
    const element = event.target as HTMLElement;
    if (!element.isContentEditable || event.nativeEvent.isComposing) return;
    const at = positionOf(element);
    const type = at && article.sections[at.section].blocks[at.block].type;
    const empty = !readText(element);

    // The list item or the question the caret is in, if any.
    const row = element.closest("li, .faq-item");
    const rows = row
      ? Array.from(row.parentElement!.children).filter((sibling) =>
          sibling.matches("li, .faq-item")
        )
      : [];
    const index = row ? rows.indexOf(row) : -1;
    const isItem = row?.tagName === "LI";

    if (event.key === "Enter") {
      event.preventDefault();
      if (!at || !type) return;
      if (isItem && empty && rows.length > 1) {
        // Enter on an empty item leaves the list.
        editItems(at, (items) => items.filter((_, i) => i !== index));
        insertAfter(at, [{ type: "paragraph", text: "" }]);
      } else if (isItem) {
        const rest = cutAfterCaret(element);
        element.blur();
        editItems(at, (items) => insertAt(items, index + 1, [rest]));
        focusBlock(at, `li:nth-child(${index + 2})`);
      } else if (TEXT_BLOCKS.includes(type)) {
        const rest = cutAfterCaret(element);
        element.blur();
        insertAfter(at, [{ type: "paragraph", text: rest }]);
      }
      return;
    }

    if (event.key !== "Backspace" || !empty || !at || !type) return;
    if (isItem || element.matches(".faq-question")) {
      if (rows.length < 2) return;
      event.preventDefault();
      editItems(at, (items) => items.filter((_, i) => i !== index));
      if (isItem) focusBlock(at, `li:nth-child(${Math.max(index, 1)})`, true);
    } else if (TEXT_BLOCKS.includes(type)) {
      event.preventDefault();
      editBlocks(at.section, (blocks) =>
        blocks.filter((_, i) => i !== at.block)
      );
      setActive(null);
      if (at.block > 0) focusBlock({ ...at, block: at.block - 1 }, FIELD, true);
    }
  };

  // Plain text only. In a paragraph, each pasted line becomes its own paragraph.
  const handlePaste = (event: React.ClipboardEvent) => {
    const element = (event.target as HTMLElement).closest<HTMLElement>(
      '[contenteditable="true"]'
    );
    if (!element) return;
    event.preventDefault();
    const lines = event.clipboardData
      .getData("text/plain")
      .split(/\s*\n\s*/)
      .filter(Boolean);
    const at = positionOf(element);
    const splits =
      at &&
      lines.length > 1 &&
      article.sections[at.section].blocks[at.block].type === "paragraph";
    // execCommand keeps the browser's own undo working.
    document.execCommand(
      "insertText",
      false,
      splits ? lines[0] : lines.join(" ")
    );
    if (splits) {
      element.blur();
      insertAfter(
        at,
        lines.slice(1).map((text) => ({ type: "paragraph", text }))
      );
    }
  };

  // Browsers leave a <br> in an emptied field, which would hide its hint.
  const handleBlur = (event: React.FocusEvent) => {
    const element = event.target as HTMLElement;
    if (element.isContentEditable && !readText(element))
      element.textContent = "";
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setActive(null);
  };

  // --- Page ---------------------------------------------------------------------

  const clean = cleanArticle(article);
  const words = getWordCount(clean);
  const checks = checkArticle(article);

  const titleField = (
    field: "title" | "desc",
    className: string,
    placeholder: string
  ) => (
    <div
      className={className}
      role="textbox"
      aria-label={placeholder}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onFocus={() => setActive(null)}
      onBlur={(e) => {
        const text = readText(e.currentTarget);
        if (text !== article[field]) change({ [field]: text });
      }}
    >
      {article[field]}
    </div>
  );

  return (
    // Unpublished writing: kept out of Clarity recordings.
    <main
      className={`editor ${meta?.completed ? "notranslate" : ""}`.trim()}
      data-clarity-mask="True"
    >
      <h1>{t("Write an article")}</h1>
      <p className="editor__lead">
        {t(
          "Explain one piece of physics. Write on the page as it will look, then send it for review."
        )}
      </p>

      <div className="editor__bar">
        <div className="seg" role="group" aria-label={t("View mode")}>
          {(
            [
              ["write", t("Write")],
              ["preview", t("Preview")],
              ["json", "JSON"],
            ] as [Mode, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => switchMode(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="editor__status" role="status">
          {removed ? (
            <>
              {t("Block deleted")}
              <button
                type="button"
                className="ph-btn ph-btn--quiet ph-btn--sm"
                onClick={undoRemove}
              >
                {t("Undo")}
              </button>
            </>
          ) : notice ? (
            t(notice)
          ) : saved === false ? (
            <>
              <FontAwesomeIcon icon={faTriangleExclamation} />
              {t("Draft not saved: this browser has no room for it")}
            </>
          ) : saved ? (
            user && draft.cloudAt && !draft.dirty ? (
              t("Draft saved in your account")
            ) : (
              t("Draft saved in this browser")
            )
          ) : null}
        </div>

        <button
          type="button"
          className="ph-btn ph-btn--quiet"
          disabled={uploading}
          onClick={() => setChoosing(true)}
        >
          <FontAwesomeIcon icon={faFolderOpen} />
          {t("Drafts")}
        </button>
        <button
          type="button"
          className="ph-btn ph-btn--quiet"
          disabled={article === OUTLINE}
          onClick={() => downloadArticle(article)}
        >
          <FontAwesomeIcon icon={faDownload} />
          {t("Download")}
        </button>
        {enabled && (
          <button
            type="button"
            className="ph-btn ph-btn--ghost"
            disabled={article === OUTLINE || uploading}
            onClick={saveToAccount}
          >
            <FontAwesomeIcon icon={faCloudArrowUp} />
            {uploading ? t("Saving...") : t("Save to account")}
          </button>
        )}
        <button
          type="button"
          className="ph-btn ph-btn--primary"
          onClick={() => setPublishing(true)}
        >
          <FontAwesomeIcon icon={faPaperPlane} />
          {t("Publish")}
        </button>
      </div>

      {mode === "write" && (
        <div key={draft.id} className="editor__layout">
          <div
            ref={sheetRef}
            className="editor__sheet blog-content"
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onBlur={handleBlur}
            onFocus={(event) => {
              const at = positionOf(event.target);
              if (at) setActive(at);
            }}
          >
            {titleField(
              "title",
              "blog-title",
              t("Title: the question the article answers")
            )}
            {titleField(
              "desc",
              "blog-desc",
              t("Summary: the answer in one or two sentences")
            )}
            <DndContext
              id="article"
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={article.sections.flatMap((s, section) =>
                  s.blocks.map((_, block) => blockId({ section, block }))
                )}
                strategy={verticalListSortingStrategy}
              >
                <TheoryRenderer
                  theory={article}
                  isEditing
                  onContentUpdate={updateField}
                  onDeleteBlock={removeBlock}
                  onDuplicateBlock={duplicateBlock}
                />
              </SortableContext>
            </DndContext>
          </div>

          <aside className="editor__rail">
            <section className="editor__palette" aria-labelledby="ed-add">
              <h2 id="ed-add">{t("Add a block")}</h2>
              <div className="editor__keys">
                {BLOCK_KINDS.map(({ label, icon, block }) => (
                  <button
                    key={label}
                    type="button"
                    className="ph-key"
                    onClick={() => addBlock(block)}
                  >
                    <FontAwesomeIcon icon={icon} fixedWidth />
                    {t(label)}
                  </button>
                ))}
              </div>
            </section>

            <section className="editor__checks" aria-labelledby="ed-checks">
              <h2 id="ed-checks">{t("A good article has")}</h2>
              <ul>
                {checks.map(({ label, done }) => (
                  <li key={label} className={done ? "is-done" : ""}>
                    <FontAwesomeIcon icon={done ? faCircleCheck : faCircle} />
                    {t(label)}
                    {done && (
                      <span className="visually-hidden">{t("done")}</span>
                    )}
                  </li>
                ))}
              </ul>
              <p>
                {words} {t("words")} · {getReadingTime(getPlainText(clean))}{" "}
                {t("min")}
              </p>
            </section>

            <details className="editor__help">
              <summary>{t("Formatting text")}</summary>
              <ul>
                <li>
                  <code>**{t("bold")}**</code>
                </li>
                <li>
                  <code>$E = mc^2$</code> {t("a formula in the line")}
                </li>
                <li>
                  <code>[{t("text")}](/simulations/SimplePendulum)</code>{" "}
                  {t("a link")}
                </li>
              </ul>
            </details>
          </aside>
        </div>
      )}

      {mode === "preview" && (
        <article className="editor__sheet blog-content">
          <div>
            {clean.tags.map((key) => (
              <Tag key={key} tag={TAGS[key as keyof typeof TAGS]} />
            ))}
          </div>
          <h2 className="blog-title">{clean.title || t("Untitled")}</h2>
          <p className="blog-desc">{clean.desc}</p>
          {clean.sections.length > 0 ? (
            <TheoryRenderer
              theory={clean}
              isEditing={false}
              onContentUpdate={() => {}}
            />
          ) : (
            <p className="editor__note">{t("Nothing written yet.")}</p>
          )}
        </article>
      )}

      {mode === "json" && (
        <JsonView key={draft.id} article={article} onChange={setArticle} />
      )}

      <PublishDialog
        isOpen={publishing}
        onClose={() => {
          setPublishing(false);
          setSignInError(null);
        }}
        article={article}
        onChange={change}
        signInError={signInError}
      />

      <DraftsDialog
        isOpen={choosing}
        onClose={() => setChoosing(false)}
        currentId={draft.id}
        onOpen={openDraft}
        onDeleted={(id) => {
          if (id === draft.id) openDraft(newDraft());
        }}
      />
    </main>
  );
}

function JsonView({
  article,
  onChange,
}: {
  article: BlogContent;
  onChange: (article: BlogContent) => void;
}) {
  const { t } = useTranslation();
  // Its own copy of the text, so that typing never reformats it under the caret.
  const [text, setText] = useState(() => JSON.stringify(article, null, 2));
  const [valid, setValid] = useState(true);

  const handleChange = (next: string) => {
    setText(next);
    let parsed: BlogContent | null = null;
    try {
      parsed = toArticle(JSON.parse(next));
    } catch {
      // Half-typed JSON: said below.
    }
    setValid(parsed !== null);
    if (parsed) onChange(parsed);
  };

  return (
    <div className="editor__json">
      <p className="editor__note">
        {t(
          "The article as a file. Copy it to keep it, or paste one here to go on writing it."
        )}
      </p>
      <JsonEditor value={text} onChange={handleChange} />
      {!valid && (
        <p className="popup-alert popup-alert--error" role="alert">
          <FontAwesomeIcon icon={faTriangleExclamation} />
          {t(
            "This is not a valid article, so the last changes are not kept yet."
          )}
        </p>
      )}
    </div>
  );
}
