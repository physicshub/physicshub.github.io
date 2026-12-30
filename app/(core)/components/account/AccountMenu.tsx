"use client";
// Header control for the community account. Renders nothing when the deploy has
// no Supabase configured (a build-time constant, so no layout shift). The
// trigger is a fixed-size icon button in every state — signed out, loading,
// signed in — so the header never moves when the session resolves.

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import useTranslation from "../../hooks/useTranslation";
import useAuth, { openSignIn, signOut } from "../../hooks/useAuth";
import useDismiss from "../../hooks/useDismiss";
import { listSavedSimulations } from "../../lib/community";
import { loadIndex } from "../HeaderSearch.jsx";
import Streak from "../Streak";
import AtomAvatar from "./AtomAvatar";
import { MemberDetailsDialog } from "./MemberDetails";
import NicknameDialog from "./NicknameDialog";
import Notifications, { useNotifications } from "./Notifications";
import SignInDialog from "./SignInDialog";

export default function AccountMenu() {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const { enabled, ready, user, displayName, avatar } = useAuth();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const { items: news, unread, markRead } = useNotifications(user?.id);
  useDismiss(open, close, panelRef, triggerRef);

  if (!enabled) return null;

  const label = user
    ? `${t("Account")}: ${displayName ?? ""}${unread ? ` (${t("News")}: ${unread})` : ""}`.trim()
    : t("Sign in");

  return (
    <div className={`account-menu ${isCompleted ? "notranslate" : ""}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        className="ph-key account-menu__trigger"
        aria-label={label}
        title={label}
        aria-haspopup={user ? undefined : "dialog"}
        aria-expanded={user ? open : undefined}
        aria-busy={!ready}
        // The red count on the atom (CSS); the label above says it in words.
        data-unread={unread > 9 ? "9+" : unread || undefined}
        onClick={() => {
          if (!user) return openSignIn();
          if (!open) markRead();
          setOpen(!open);
        }}
      >
        <AtomAvatar name={user ? displayName : null} image={avatar} />
      </button>

      {open && user ? (
        // data-clarity-mask: keep the email and nickname out of Microsoft
        // Clarity session recordings (app/layout.tsx loads Clarity).
        <div
          ref={panelRef}
          className="account-menu__panel"
          data-clarity-mask="True"
        >
          <div className="account-menu__head">
            <AtomAvatar name={displayName} image={avatar} />
            <div>
              <p className="account-menu__name notranslate">{displayName}</p>
              {user.email ? (
                <p className="account-menu__email notranslate">{user.email}</p>
              ) : null}
              <Streak />
            </div>
          </div>

          <Notifications items={news} onNavigate={close} />

          {displayName ? (
            <Link
              href={`/community?by=${encodeURIComponent(displayName)}`}
              className="account-menu__item"
              onClick={close}
            >
              <svg className="glyph" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="10" cy="7" r="3.2" />
                <path d="M3.5 17a6.5 6.5 0 0 1 13 0" />
              </svg>
              <span>
                <b>{t("Your public page")}</b>
                <small>{t("How the others see you")}</small>
              </span>
            </Link>
          ) : null}
          <Link
            href="/account#presets"
            className="account-menu__item"
            onClick={close}
          >
            <svg className="glyph" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 6h14M3 14h14" />
              <circle className="account-menu__knob" cx="7" cy="6" r="2.2" />
              <circle className="account-menu__knob" cx="13" cy="14" r="2.2" />
            </svg>
            <span>
              <b>{t("Your presets")}</b>
              <small>{t("The setups you published")}</small>
            </span>
          </Link>
          <Link href="/account" className="account-menu__item" onClick={close}>
            <svg className="glyph" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M2.5 4.5h15v11h-15z" />
              <circle cx="7" cy="10" r="1.8" className="glyph-solid" />
              <path pathLength="1" className="glyph-write" d="M11 8.5h4" />
              <path pathLength="1" className="glyph-write" d="M11 11.5h3" />
            </svg>
            <span>
              <b>{t("Nickname and data")}</b>
              <small>{t("Change your name, download or delete")}</small>
            </span>
          </Link>
          <button
            type="button"
            className="account-menu__item account-menu__item--danger"
            onClick={() => {
              close();
              signOut();
            }}
          >
            <svg className="glyph" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M11 3H4v14h7" />
              <path className="account-menu__exit" d="M8 10h9m-3-3 3 3-3 3" />
            </svg>
            <b>{t("Sign out")}</b>
          </button>

          <SavedSetups userId={user.id} onNavigate={close} />
        </div>
      ) : null}

      <SignInDialog />
      <NicknameDialog />
      <MemberDetailsDialog />
    </div>
  );
}

type Saved = { name: string; href: string; art: string };

// The simulations saved with the Save button; opening one loads the saved
// values. Last in the panel, so nothing moves when the list arrives.
function SavedSetups({
  userId,
  onNavigate,
}: {
  userId: string;
  onNavigate: () => void;
}) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState<Saved[] | "loading" | "failed">("loading");

  useEffect(() => {
    let cancelled = false;
    Promise.all([listSavedSimulations(userId), loadIndex()]).then(
      ([{ data, error }, index]) => {
        if (cancelled) return;
        const byHref = new Map<string, Saved>(
          index.simulations.map((item: Saved) => [item.href, item])
        );
        setSaved(
          error
            ? "failed"
            : data.flatMap((id) => byHref.get(`/simulations/${id}`) ?? [])
        );
      },
      () => !cancelled && setSaved("failed")
    );
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return (
    <section className="account-menu__saved" aria-labelledby="saved-setups">
      <h2 id="saved-setups" className="suggest__title">
        {t("Saved setups")}
      </h2>
      {Array.isArray(saved) && saved.length ? (
        <ul>
          {saved.map(({ name, href, art }) => (
            <li key={href}>
              <Link href={href} className="suggest__item" onClick={onNavigate}>
                {/* Our own build output: a cover from diagrams/. */}
                <span
                  className="suggest__art suggest__art--simulations"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{ __html: art }}
                />
                <span className="suggest__text">
                  <b>{t(name)}</b>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status">
          {saved === "loading"
            ? t("Loading…")
            : saved === "failed"
              ? t("Your saved setups couldn't be loaded.")
              : t("Press Save under a simulation to find it here.")}
        </p>
      )}
    </section>
  );
}
