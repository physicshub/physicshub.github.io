"use client";
// The last step of /blog/create: what the article is about, then sending it.
// Where the site has a server (Vercel, `next dev`) it opens the pull request for
// the signed-in contributor; on the static export, where /api doesn't exist, it
// hands over the file and the GitHub page to paste it in.
import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCircleCheck,
  faCircleInfo,
  faCopy,
  faImage,
  faPaperPlane,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { faGithub } from "@fortawesome/free-brands-svg-icons";
import Popup, { type PopupButton } from "@/app/(core)/components/Popup";
import useTranslation from "@/app/(core)/hooks/useTranslation";
import TAGS, { DIFFICULTIES, LEVEL_ORDER } from "@/app/(core)/data/tags.js";
import { REPO_URL } from "@/app/(core)/constants/site.js";
import { imageDataUrl } from "@/app/(core)/utils/imageDataUrl";
import { slugify } from "@/app/(core)/utils/blogHandling";
import type { BlogContent } from "@/app/(core)/components/theory/types";
import { checkArticle, cleanArticle } from "./article";

type Session =
  | { kind: "loading" }
  | { kind: "static" }
  | { kind: "signedOut" }
  | { kind: "signedIn"; username: string };

const LEVELS = LEVEL_ORDER.filter((level) => level.id !== "tool");

interface PublishDialogProps {
  isOpen: boolean;
  onClose: () => void;
  article: BlogContent;
  onChange: (change: Partial<BlogContent>) => void;
  /** Why the GitHub sign-in failed, when coming back from it. */
  signInError: string | null;
}

export default function PublishDialog({
  isOpen,
  onClose,
  article,
  onChange,
  signInError,
}: PublishDialogProps) {
  const { t } = useTranslation();
  const [session, setSession] = useState<Session>({ kind: "loading" });
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sentUrl, setSentUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let current = true;
    fetch("/api/auth/me")
      .then((res) => {
        if (!res.ok) throw new Error(`/api/auth/me returned ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!current) return;
        setSession(
          data.authenticated
            ? { kind: "signedIn", username: data.username }
            : { kind: "signedOut" }
        );
      })
      .catch(() => {
        if (current) setSession({ kind: "static" });
      });
    return () => {
      current = false;
    };
  }, [isOpen]);

  const missing = checkArticle(article).filter(
    (check) => check.required && !check.done
  );

  const close = () => {
    setSentUrl(null);
    setError(null);
    setCopied(false);
    onClose();
  };

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonContent: cleanArticle(article) }),
      });
      const result = await response.json();
      if (result.success) {
        setSentUrl(result.url);
      } else if (result.requiresAuth) {
        setSession({ kind: "signedOut" });
        setError(/* i18n */ "Your sign-in has expired. Sign in again.");
      } else {
        throw new Error(result.error);
      }
    } catch (cause) {
      console.error("Publishing failed:", cause);
      setError(
        /* i18n */ "The article could not be sent. Your draft is still here: try again in a moment."
      );
    }
    setSending(false);
  };

  const signOut = async () => {
    await fetch("/api/auth/github/logout", { method: "POST" });
    setSession({ kind: "signedOut" });
  };

  const slug = slugify(article.title.trim());
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify({ slug, ...cleanArticle(article) }, null, 2)
      );
      setCopied(true);
      setError(null);
    } catch {
      setError(
        /* i18n */ "The browser did not allow copying. Open the JSON view and copy the text from there."
      );
    }
  };

  const pickCover = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      onChange({ thumbnail: await imageDataUrl(file) });
      setError(null);
    } catch {
      setError(/* i18n */ "This file could not be read. Try another image.");
    }
    input.value = "";
  };

  const buttons: PopupButton[] = [];
  if (sentUrl) {
    buttons.push({
      label: /* i18n */ "Open the pull request",
      href: sentUrl,
      icon: faGithub,
      type: "primary",
    });
  } else if (session.kind === "signedIn") {
    buttons.push(
      { label: /* i18n */ "Sign out", onClick: signOut },
      {
        label: sending ? /* i18n */ "Sending..." : /* i18n */ "Send for review",
        icon: faPaperPlane,
        type: "primary",
        disabled: sending || missing.length > 0,
        onClick: send,
      }
    );
  } else if (session.kind === "signedOut") {
    buttons.push({
      label: /* i18n */ "Sign in with GitHub",
      icon: faGithub,
      type: "primary",
      onClick: () => window.location.assign("/api/auth/github"),
    });
  } else if (session.kind === "static") {
    buttons.push({
      label: copied ? /* i18n */ "Copied" : /* i18n */ "Copy the article",
      icon: faCopy,
      type: copied ? "secondary" : "primary",
      disabled: missing.length > 0,
      onClick: copy,
    });
    if (copied) {
      buttons.push({
        label: /* i18n */ "Open GitHub",
        icon: faGithub,
        type: "primary",
        href: `${REPO_URL}/new/main/content/blogs?filename=${encodeURIComponent(slug || "article")}.json`,
      });
    }
  } else {
    // Holds the footer's place while the session is looked up.
    buttons.push({
      label: /* i18n */ "Publish",
      icon: faPaperPlane,
      type: "primary",
      disabled: true,
    });
  }

  const shownError = error ?? signInError;

  const choice = (
    key: string,
    name: string,
    pressed: boolean,
    onClick: () => void
  ) => (
    <button
      key={key}
      type="button"
      className={`tag ${pressed ? "tag-selected" : ""}`}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {t(name)}
    </button>
  );

  return (
    <Popup
      isOpen={isOpen}
      onClose={close}
      icon={sentUrl ? faCircleCheck : faPaperPlane}
      popupContent={{
        title: sentUrl
          ? /* i18n */ "Article sent"
          : /* i18n */ "Publish the article",
        description: sentUrl
          ? /* i18n */ "It is now a pull request. The maintainers read it, may suggest changes there, and then put it online."
          : /* i18n */ "Say what it is about. The maintainers read every article before it goes online.",
        buttons,
      }}
    >
      {sentUrl ? null : (
        <div className="popup-stack">
          {shownError && (
            <p className="popup-alert popup-alert--error" role="alert">
              <FontAwesomeIcon icon={faTriangleExclamation} />
              <span>{t(shownError)}</span>
            </p>
          )}

          <div className="popup-field" role="group" aria-labelledby="ed-topics">
            <div className="popup-field__head">
              <span id="ed-topics" className="popup-field__label">
                {t("Topics")}
              </span>
              <span className="popup-field__count">{t("at least two")}</span>
            </div>
            <div className="editor-choices">
              {Object.entries(TAGS).map(([key, tag]) => {
                const on = article.tags.includes(key);
                return choice(key, tag.name, on, () =>
                  onChange({
                    tags: on
                      ? article.tags.filter((other) => other !== key)
                      : [...article.tags, key],
                  })
                );
              })}
            </div>
          </div>

          <div className="popup-field" role="group" aria-labelledby="ed-level">
            <span id="ed-level" className="popup-field__label">
              {t("School level")}
            </span>
            <div className="editor-choices">
              {LEVELS.map((level) =>
                choice(level.id, level.name, article.level === level.id, () =>
                  onChange({ level: level.id })
                )
              )}
            </div>
          </div>

          <div
            className="popup-field"
            role="group"
            aria-labelledby="ed-difficulty"
          >
            <span id="ed-difficulty" className="popup-field__label">
              {t("Difficulty")}
            </span>
            <div className="editor-choices">
              {Object.values(DIFFICULTIES).map((difficulty) =>
                choice(
                  difficulty.id,
                  difficulty.name,
                  article.difficulty === difficulty.id,
                  () => onChange({ difficulty: difficulty.id })
                )
              )}
            </div>
          </div>

          <div className="popup-field">
            <span className="popup-field__label">
              {t("Cover picture")}
              <span className="popup-field__optional">{t("optional")}</span>
            </span>
            <div className="editor-cover">
              {article.thumbnail && (
                // A data URL, or any address pasted in the JSON view.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={article.thumbnail} alt="" />
              )}
              <label className="ph-btn ph-btn--ghost ph-btn--sm">
                <FontAwesomeIcon icon={faImage} /> {t("Upload an image")}
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  onChange={pickCover}
                />
              </label>
              {article.thumbnail && (
                <button
                  type="button"
                  className="ph-btn ph-btn--quiet ph-btn--danger ph-btn--sm"
                  onClick={() => onChange({ thumbnail: "" })}
                >
                  {t("Remove")}
                </button>
              )}
            </div>
          </div>

          {missing.length > 0 && (
            <div className="popup-alert popup-alert--info">
              <FontAwesomeIcon icon={faCircleInfo} />
              <div>
                {t("Still missing:")}
                <ul className="editor-missing">
                  {missing.map((check) => (
                    <li key={check.label}>{t(check.label)}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <p className="popup-note" role="status">
            {session.kind === "signedIn" && (
              <>
                {t("Publishing as")} <strong>@{session.username}</strong>
              </>
            )}
            {session.kind === "signedOut" &&
              t(
                "Articles are sent from your GitHub account. Your draft stays in this browser while you sign in."
              )}
            {session.kind === "static" &&
              t(
                "Copy the article, open GitHub, paste it in the page that opens and confirm. You need a free GitHub account."
              )}
          </p>
        </div>
      )}
    </Popup>
  );
}
