// The drafts kept in this browser, one localStorage entry each. The copies in the
// account go through lib/community.ts.
import type { BlogContent } from "@/app/(core)/components/theory/types";
import { slugify } from "@/app/(core)/utils/blogHandling";
import { downloadJson } from "@/app/(core)/utils/downloadJson";
import { OUTLINE, toArticle } from "./article";

export interface Draft {
  id: string;
  article: BlogContent;
  /** When it was last edited. */
  updatedAt: string;
  /** `updated_at` of the copy in the account this one comes from or was saved
   *  as; null if it never was in an account. */
  cloudAt: string | null;
  /** Edited since then. */
  dirty: boolean;
}

const PREFIX = "physicshub-draft:";
const CURRENT_KEY = "physicshub-draft-current";

export const draftKey = (id: string) => PREFIX + id;

export const newDraft = (article: BlogContent = OUTLINE): Draft => ({
  id: crypto.randomUUID(),
  article,
  updatedAt: new Date().toISOString(),
  cloudAt: null,
  dirty: true,
});

export function parseDraft(text: string | null): Draft | null {
  try {
    const draft = JSON.parse(text ?? "null");
    const article = toArticle(draft?.article);
    if (!article || typeof draft.id !== "string") return null;
    return {
      id: draft.id,
      article,
      updatedAt: String(draft.updatedAt),
      cloudAt: typeof draft.cloudAt === "string" ? draft.cloudAt : null,
      dirty: draft.dirty !== false,
    };
  } catch {
    return null;
  }
}

export function readLocal(id: string): Draft | null {
  try {
    return parseDraft(localStorage.getItem(draftKey(id)));
  } catch {
    return null; // storage blocked
  }
}

/** False when the browser refuses it: storage full or blocked. */
export function writeLocal(draft: Draft): boolean {
  try {
    localStorage.setItem(draftKey(draft.id), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function removeLocal(id: string) {
  try {
    localStorage.removeItem(draftKey(id));
  } catch {
    // Storage blocked: nothing was stored.
  }
}

export function listLocal(): Draft[] {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .flatMap((key) => parseDraft(localStorage.getItem(key)) ?? []);
  } catch {
    return [];
  }
}

/** The draft open last time. */
export function readCurrent(): Draft | null {
  try {
    return readLocal(localStorage.getItem(CURRENT_KEY) ?? "");
  } catch {
    return null;
  }
}

export function setCurrent(id: string) {
  try {
    localStorage.setItem(CURRENT_KEY, id);
  } catch {
    // The next visit starts from an empty article.
  }
}

export const downloadArticle = (article: BlogContent) =>
  downloadJson(article, `${slugify(article.title.trim()) || "article"}.json`);
