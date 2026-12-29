"use client";
// Every draft of the reader: the ones in this browser and, when signed in, the
// ones in the account. A draft in both places is one row, unless both copies were
// edited: then there are two, and opening either keeps the other.
import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faDownload,
  faFileImport,
  faFolderOpen,
  faPlus,
  faTrash,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import Popup from "@/app/(core)/components/Popup";
import useAuth, { openSignIn } from "@/app/(core)/hooks/useAuth";
import useTranslation from "@/app/(core)/hooks/useTranslation";
import {
  deleteCloudDraft,
  getCloudDraft,
  listCloudDrafts,
  type CloudDraft,
} from "@/app/(core)/lib/community";
import { toArticle } from "./article";
import {
  downloadArticle,
  listLocal,
  newDraft,
  readLocal,
  removeLocal,
  writeLocal,
  type Draft,
} from "./drafts";

interface Row {
  key: string;
  id: string;
  title: string;
  updatedAt: string;
  local?: Draft;
  remote?: CloudDraft;
  /** The copy in the account is the one to open. */
  fromCloud: boolean;
}

function toRows(locals: Draft[], cloud: CloudDraft[]): Row[] {
  const rows: Row[] = [];
  for (const local of locals) {
    const remote = cloud.find(({ id }) => id === local.id);
    const changedElsewhere = remote && remote.updated_at !== local.cloudAt;
    // Untouched here and newer in the account: only the newer one matters.
    if (changedElsewhere && !local.dirty) continue;
    rows.push({
      key: `local-${local.id}`,
      id: local.id,
      title: local.article.title,
      updatedAt: local.updatedAt,
      local,
      remote: changedElsewhere ? undefined : remote,
      fromCloud: false,
    });
  }
  for (const remote of cloud) {
    const local = locals.find(({ id }) => id === remote.id);
    if (local?.cloudAt === remote.updated_at) continue;
    rows.push({
      key: `cloud-${remote.id}`,
      id: remote.id,
      title: remote.title,
      updatedAt: remote.updated_at,
      local: local?.dirty ? undefined : local,
      remote,
      fromCloud: true,
    });
  }
  return rows.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

interface DraftsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentId: string;
  onOpen: (draft: Draft) => void;
  /** A draft was deleted from this browser. */
  onDeleted: (id: string) => void;
}

export default function DraftsDialog({
  isOpen,
  onClose,
  currentId,
  onOpen,
  onDeleted,
}: DraftsDialogProps) {
  const { t, language } = useTranslation();
  const { enabled, ready, user } = useAuth();
  const userId = user?.id;
  const [locals, setLocals] = useState<Draft[]>([]);
  const [cloud, setCloud] = useState<CloudDraft[] | "loading" | "failed">([]);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLocals(listLocal());
    setConfirming(null);
    setError(null);
    if (!userId) {
      setCloud([]);
      return;
    }
    let cancelled = false;
    setCloud("loading");
    listCloudDrafts().then(
      ({ data, error }) => !cancelled && setCloud(error ? "failed" : data),
      () => !cancelled && setCloud("failed")
    );
    return () => {
      cancelled = true;
    };
  }, [isOpen, userId]);

  const rows = toRows(locals, Array.isArray(cloud) ? cloud : []);

  // Every action that may reach the account: one at a time, errors shown here.
  const run = async (action: () => Promise<string | null>) => {
    setBusy(true);
    setError(null);
    try {
      setError(await action());
    } catch {
      setError(
        /* i18n */ "Your account could not be reached. Try again in a moment."
      );
    }
    setBusy(false);
  };

  const fetchDraft = async (id: string): Promise<Draft | string> => {
    const { data, error } = await getCloudDraft(id);
    if (error) return error;
    const article = toArticle(data?.content);
    if (!data || !article) return /* i18n */ "This draft could not be opened.";
    return {
      id,
      article,
      updatedAt: data.updated_at,
      cloudAt: data.updated_at,
      dirty: false,
    };
  };

  const open = (draft: Draft) => {
    onOpen(draft);
    onClose();
  };

  const openRow = (row: Row) => {
    if (!row.fromCloud) {
      if (row.local) open(row.local);
      return;
    }
    run(async () => {
      const draft = await fetchDraft(row.id);
      if (typeof draft === "string") return draft;
      // The copy edited here steps aside instead of being replaced.
      const edited = readLocal(row.id);
      if (
        edited?.dirty &&
        !writeLocal({ ...edited, id: crypto.randomUUID(), cloudAt: null })
      )
        return /* i18n */ "This browser has no room left. Download or delete a draft first.";
      open(draft);
      return null;
    });
  };

  const downloadRow = (row: Row) => {
    if (!row.fromCloud) {
      if (row.local) downloadArticle(row.local.article);
      return;
    }
    run(async () => {
      const draft = await fetchDraft(row.id);
      if (typeof draft === "string") return draft;
      downloadArticle(draft.article);
      return null;
    });
  };

  const deleteRow = (row: Row) =>
    run(async () => {
      if (row.remote) {
        const { error } = await deleteCloudDraft(row.id);
        if (error) return error;
        setCloud((prev) =>
          Array.isArray(prev) ? prev.filter(({ id }) => id !== row.id) : prev
        );
      }
      if (row.local) {
        removeLocal(row.id);
        onDeleted(row.id);
        setLocals(listLocal());
      }
      setConfirming(null);
      return null;
    });

  const importFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    let article = null;
    try {
      article = toArticle(JSON.parse(await file.text()));
    } catch {
      // Not JSON: said below.
    }
    input.value = "";
    if (article) open(newDraft(article));
    else setError(/* i18n */ "This file is not an article saved from here.");
  };

  const place = (row: Row) =>
    row.fromCloud || (row.remote && !row.local)
      ? t("In your account")
      : row.remote
        ? row.local?.dirty
          ? t("In this browser, with changes not yet in your account")
          : t("In this browser and in your account")
        : t("In this browser");

  return (
    <Popup
      isOpen={isOpen}
      onClose={onClose}
      icon={faFolderOpen}
      popupContent={{ title: "Your drafts" }}
    >
      <div className="popup-stack">
        <div className="editor-drafts__new">
          <button
            type="button"
            className="ph-btn ph-btn--ghost"
            onClick={() => open(newDraft())}
          >
            <FontAwesomeIcon icon={faPlus} /> {t("New article")}
          </button>
          <label className="ph-btn ph-btn--ghost">
            <FontAwesomeIcon icon={faFileImport} /> {t("Open a file")}
            <input
              type="file"
              accept=".json,application/json"
              className="visually-hidden"
              onChange={importFile}
            />
          </label>
        </div>

        {error && (
          <p className="popup-alert popup-alert--error" role="alert">
            <FontAwesomeIcon icon={faTriangleExclamation} />
            <span>{t(error)}</span>
          </p>
        )}

        {rows.length > 0 ? (
          // Unpublished writing: kept out of Clarity recordings.
          <ul className="editor-drafts" data-clarity-mask="True">
            {rows.map((row) => {
              const title = row.title || t("Untitled");
              return (
                <li key={row.key}>
                  <button
                    type="button"
                    className="editor-drafts__open"
                    disabled={busy}
                    onClick={() => openRow(row)}
                  >
                    <b className="notranslate">{title}</b>
                    <small>
                      {row.id === currentId && !row.fromCloud
                        ? `${t("Open now")} · `
                        : ""}
                      {new Date(row.updatedAt).toLocaleString(language, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                      {" · "}
                      {place(row)}
                    </small>
                  </button>
                  {confirming === row.key ? (
                    <button
                      type="button"
                      className="ph-btn ph-btn--ghost ph-btn--danger ph-btn--sm"
                      disabled={busy}
                      onClick={() => deleteRow(row)}
                    >
                      {t("Delete for good")}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="ph-key"
                        disabled={busy}
                        title={t("Download")}
                        aria-label={`${t("Download")}: ${title}`}
                        onClick={() => downloadRow(row)}
                      >
                        <FontAwesomeIcon icon={faDownload} />
                      </button>
                      <button
                        type="button"
                        className="ph-key ph-key--danger"
                        disabled={busy}
                        title={t("Delete")}
                        aria-label={`${t("Delete")}: ${title}`}
                        onClick={() => setConfirming(row.key)}
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        ) : cloud !== "loading" ? (
          <p className="popup-note">
            {t("No drafts yet. What you write is saved here by itself.")}
          </p>
        ) : null}

        {cloud === "loading" && (
          <p className="popup-note" role="status">
            {t("Loading the drafts in your account...")}
          </p>
        )}
        {cloud === "failed" && (
          <p className="popup-alert popup-alert--error" role="alert">
            <FontAwesomeIcon icon={faTriangleExclamation} />
            <span>{t("The drafts in your account could not be loaded.")}</span>
          </p>
        )}
        {enabled && ready && !user && (
          <p className="popup-note">
            {t(
              "These drafts are only in this browser. Sign in to keep them in your account too."
            )}{" "}
            <button
              type="button"
              className="editor-drafts__sign-in"
              onClick={() => {
                onClose();
                openSignIn();
              }}
            >
              {t("Sign in")}
            </button>
          </p>
        )}
      </div>
    </Popup>
  );
}
