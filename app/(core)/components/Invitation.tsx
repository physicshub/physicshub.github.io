"use client";
// A suggestion that must not interrupt: publish this setup, sign in to keep it.
// It floats over the empty corner of the canvas, never over the values or the
// bar, and leaves by itself, unless it is being read (pointer or focus on it).

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import useTranslation from "../hooks/useTranslation";

const STAY_MS = 15_000;

/** No place for it now: nobody is looking, full screen hides it, or the cookie
 *  question, a dialog or another invitation is already there. */
export const cannotInvite = () =>
  document.hidden ||
  Boolean(
    document.fullscreenElement ||
    document.querySelector(".consent, .popup-overlay, .invitation")
  );

export default function Invitation({
  title,
  text,
  action,
  onAccept,
  onClose,
}: {
  title: string;
  text: string;
  action: string;
  onAccept: () => void;
  onClose: () => void;
}) {
  const { t, meta } = useTranslation();
  const [held, setHeld] = useState(false);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => close.current(), STAY_MS);
    return () => clearTimeout(timer);
  }, [held]);

  return createPortal(
    <div
      className={`invitation ${meta?.completed ? "notranslate" : ""}`.trim()}
      role="status"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <p>
        <b>{t(title)}</b>
        <span>{t(text)}</span>
      </p>
      <button
        type="button"
        className="ph-btn ph-btn--ghost ph-btn--sm"
        onClick={onAccept}
      >
        {t(action)}
      </button>
      <button
        type="button"
        className="ph-key"
        onClick={onClose}
        aria-label={t("Close")}
      >
        <FontAwesomeIcon icon={faXmark} />
      </button>
    </div>,
    // Its measurements are those of the page (--sim-panel-width).
    document.querySelector(".simulation-page") ?? document.body
  );
}
