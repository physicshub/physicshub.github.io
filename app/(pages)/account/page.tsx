"use client";
// /account — who you are on the site (nickname, and its atom or your picture),
// the presets you published or like, the setups you saved, and your data
// rights: download everything we store, or delete the account for good.

import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCamera,
  faDownload,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import Popup from "@/app/(core)/components/Popup";
import AtomAvatar from "@/app/(core)/components/account/AtomAvatar";
import { MemberDetailsSection } from "@/app/(core)/components/account/MemberDetails";
import { BadgeCollection } from "@/app/(core)/components/community/Badges";
import StreakPanel from "@/app/(core)/components/community/StreakPanel";
import useActivity from "@/app/(core)/hooks/useActivity";
import useTranslation from "@/app/(core)/hooks/useTranslation";
import useAuth, {
  openSignIn,
  refreshProfile,
  signOut,
  type AuthUser,
} from "@/app/(core)/hooks/useAuth";
import {
  deleteMyAccount,
  exportMyData,
  getMemberProfile,
  saveAvatar,
  setAvatarShared,
  setShowStreak,
  updateDisplayName,
  type MemberProfile,
} from "@/app/(core)/lib/community";
import { toAvatar } from "@/app/(core)/utils/avatarImage";
import { longestOf } from "@/app/(core)/utils/streak.js";
import {
  LikedPresets,
  MyPresets,
  SavedSetups,
} from "./_components/Collections";
import { downloadJson } from "@/app/(core)/utils/downloadJson";

export default function AccountPage() {
  const { t, meta } = useTranslation();
  const { enabled, ready, user } = useAuth();

  return (
    // data-clarity-mask: the whole page is personal data; keep it out of
    // Microsoft Clarity session recordings (loaded in app/layout.tsx).
    <main
      className={`pj account ${meta?.completed ? "notranslate" : ""}`.trim()}
      data-clarity-mask="True"
    >
      {user ? (
        <Profile key={user.id} user={user} />
      ) : (
        <Hero title={t("Your account")}>
          <p className="pj-lead">
            {!enabled
              ? t("Accounts aren't available on this version of the site.")
              : !ready
                ? t("Loading…")
                : t(
                    "Sign in to publish presets, like the community's and keep your saved configurations on every device."
                  )}
          </p>
          {enabled && ready ? (
            <div className="account-actions">
              <button
                type="button"
                className="ph-btn ph-btn--primary"
                onClick={openSignIn}
              >
                {t("Sign in")}
              </button>
            </div>
          ) : null}
        </Hero>
      )}

      {user ? (
        <>
          <Achievements key={`badges-${user.id}`} userId={user.id} />
          <MyPresets key={`presets-${user.id}`} userId={user.id} />
          <SavedSetups key={`saved-${user.id}`} userId={user.id} />
          <LikedPresets key={`liked-${user.id}`} userId={user.id} />
          <MemberDetailsSection key={`details-${user.id}`} />
        </>
      ) : null}

      <YourData userId={user?.id} />
    </main>
  );
}

function Hero({
  name,
  picture = <AtomAvatar />,
  title,
  children,
}: {
  name?: string;
  picture?: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <header className="account-hero">
      {picture}
      <div>
        <h1 className={name ? "notranslate" : undefined}>{title}</h1>
        {children}
      </div>
    </header>
  );
}

// The atom, or the picture that takes its place.
function Picture({ userId, name }: { userId: string; name: string }) {
  const { t } = useTranslation();
  const { avatar, avatarShared } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: Promise<{ error: string | null }>) => {
    setBusy(true);
    const { error } = await action;
    if (!error) await refreshProfile();
    setError(error);
    setBusy(false);
  };

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    let image: string;
    try {
      image = await toAvatar(file);
    } catch {
      setError(
        /* i18n */ "This file can't be read as a picture. Try a JPEG or a PNG."
      );
      return;
    } finally {
      input.value = ""; // the same file can be picked again
    }
    // A first picture is shown; a new one keeps the choice made before.
    await run(saveAvatar(userId, image, avatarShared ?? true));
  };

  return (
    <div className="account-picture">
      <AtomAvatar name={name} image={avatar} />
      <div className="account-actions">
        <label className="ph-btn ph-btn--ghost ph-btn--sm" aria-busy={busy}>
          <FontAwesomeIcon icon={faCamera} />{" "}
          {avatar ? t("Change picture") : t("Upload a picture")}
          <input
            className="sr-only"
            type="file"
            accept="image/*"
            disabled={busy}
            aria-describedby="picture-hint"
            onChange={upload}
          />
        </label>
        {avatar ? (
          <button
            type="button"
            className="ph-btn ph-btn--quiet ph-btn--danger ph-btn--sm"
            disabled={busy}
            onClick={() => run(saveAvatar(userId, null, false))}
          >
            {t("Remove")}
          </button>
        ) : null}
      </div>
      {avatar ? (
        <label className="popup-check">
          <input
            type="checkbox"
            checked={avatarShared ?? false}
            disabled={busy}
            onChange={(event) =>
              run(setAvatarShared(userId, event.target.checked))
            }
          />
          <span>{t("Show my picture on my public page")}</span>
        </label>
      ) : null}
      <p
        id="picture-hint"
        className={`account-hint ${error ? "account-error" : ""}`}
        role="status"
      >
        {error
          ? t(error)
          : avatar && !avatarShared
            ? t("Only you see your picture.")
            : t(
                "Everyone can see your picture. Under 16, don't use a photo of yourself."
              )}
      </p>
    </div>
  );
}

// The atom and the title follow the nickname while it is being typed.
function Profile({ user }: { user: AuthUser }) {
  const { t } = useTranslation();
  const { displayName } = useAuth();
  const [draft, setDraft] = useState<string | null>(null); // null: not edited
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const name = draft ?? displayName ?? "";

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const { error } = await updateDisplayName(user.id, name);
    if (!error) {
      await refreshProfile();
      setDraft(null);
    }
    setBusy(false);
    setStatus({ text: error ? t(error) : t("Saved."), ok: !error });
  };

  return (
    <Hero
      name={name}
      picture={<Picture userId={user.id} name={name} />}
      title={name.trim() || t("Your account")}
    >
      {user.email ? (
        <p className="account-email">
          {t("You're signed in as")}{" "}
          <span className="notranslate">{user.email}</span>,{" "}
          {t("your email is never shown to anyone.")}
        </p>
      ) : null}
      <form className="account-actions" onSubmit={save}>
        <label htmlFor="nickname">{t("Public nickname")}</label>
        <input
          id="nickname"
          className="popup-input"
          type="text"
          minLength={2}
          maxLength={32}
          required
          autoComplete="off"
          aria-describedby="nickname-hint"
          disabled={displayName === null}
          value={name}
          onChange={(e) => {
            setDraft(e.target.value);
            setStatus(null);
          }}
        />
        <button
          type="submit"
          className="ph-btn ph-btn--primary"
          disabled={busy || name.trim() === (displayName ?? "")}
        >
          {t("Save")}
        </button>
        <button
          type="button"
          className="ph-btn ph-btn--quiet"
          onClick={() => signOut()}
        >
          {t("Sign out")}
        </button>
      </form>
      {/* One line of help, replaced by the outcome of saving. */}
      <p
        id="nickname-hint"
        className={`account-hint ${status && !status.ok ? "account-error" : ""}`}
        role="status"
      >
        {status?.text ??
          t(
            "Shown next to the presets you publish. Don't use your full real name."
          )}
      </p>
      <p className="account-empty">
        {displayName ? (
          <Link href={`/community?by=${encodeURIComponent(displayName)}`}>
            {t("See your public page")}
          </Link>
        ) : null}
      </p>
    </Hero>
  );
}

// The streak and the badges, with everything there is to get.
function Achievements({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const { displayName } = useAuth();
  const { days, streak } = useActivity();
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!displayName) return;
    let stale = false;
    getMemberProfile(displayName).then(
      ({ data, error }) => {
        if (stale) return;
        setProfile(data);
        setError(error);
      },
      () => !stale && setError(/* i18n */ "Your badges couldn't be loaded.")
    );
    return () => {
      stale = true;
    };
  }, [displayName]);

  const show = async (on: boolean) => {
    setBusy(true);
    const { error } = await setShowStreak(userId, on);
    setBusy(false);
    setError(error);
    if (!error)
      setProfile((current) => current && { ...current, show_streak: on });
  };

  return (
    <>
      <section id="streak">
        <h2>{t("Your streak")}</h2>
        {/* This device may know days the account doesn't, and the other way round. */}
        <StreakPanel
          days={days}
          streak={streak}
          longest={Math.max(longestOf(days), profile?.streak?.longest ?? 0)}
        />
        <label className="popup-check streak-panel__share">
          <input
            type="checkbox"
            checked={profile?.show_streak ?? false}
            disabled={!profile || busy}
            onChange={(event) => show(event.target.checked)}
          />
          <span>{t("Show my streak and its badge on my public page")}</span>
        </label>
        {error ? (
          <p className="account-error" role="alert">
            {t(error)}
          </p>
        ) : null}
      </section>
      <section id="badges">
        <h2>{t("Badges")}</h2>
        <BadgeCollection badges={profile?.badges ?? null} />
      </section>
    </>
  );
}

const PRIVACY = [
  [
    /* i18n */ "Public",
    /* i18n */ "Your nickname, the presets you publish, your badges and the month you joined. Your picture and your streak, unless you hide them.",
  ],
  [
    /* i18n */ "Private",
    /* i18n */ "Your email, likes, reports, saved setups, article drafts, answers about you and the days you used a simulation.",
  ],
  [
    /* i18n */ "Sign-in",
    /* i18n */ "We store your email (or the GitHub / Google account you sign in with) to sign you in. It is never shown publicly or sold, and we write to you only if you allow it under “About you”.",
  ],
  [
    /* i18n */ "About you",
    /* i18n */ "Your optional answers are kept only if you agree. Partners may see totals, never your answers.",
  ],
  [
    /* i18n */ "Storage",
    /* i18n */ "Data is stored with Supabase (our database provider). You can download it or delete everything at any time from this page.",
  ],
  [
    /* i18n */ "Under 16",
    /* i18n */ "If you are under 16, ask a parent, guardian or teacher before creating an account.",
  ],
];

function YourData({ userId }: { userId?: string }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const download = async (id: string) => {
    setFailed(false);
    try {
      const data = await exportMyData(id);
      downloadJson(data, "physicshub-my-data.json");
    } catch {
      setFailed(true);
    }
  };

  return (
    <section id="privacy">
      <h2>{t("Privacy & your data")}</h2>
      <p className="pj-lead">
        {t(
          "An account is optional: every simulation works without one. Accounts only add publishing presets, likes and syncing your saved configurations and article drafts."
        )}
      </p>
      <dl className="pj-rows">
        {PRIVACY.map(([term, text]) => (
          <div key={term}>
            <dt>{t(term)}</dt>
            <dd>{t(text)}</dd>
          </div>
        ))}
      </dl>
      <p className="account-empty">
        {t("The full details are in our")}{" "}
        <Link href="/privacy">{t("Privacy Policy")}</Link>.
      </p>
      {userId ? (
        <>
          <div className="account-actions">
            <button
              type="button"
              className="ph-btn ph-btn--ghost"
              onClick={() => download(userId)}
            >
              <FontAwesomeIcon icon={faDownload} /> {t("Download my data")}
            </button>
            <button
              type="button"
              className="ph-btn ph-btn--quiet ph-btn--danger"
              onClick={() => setDeleteOpen(true)}
            >
              <FontAwesomeIcon icon={faTrash} /> {t("Delete my account")}
            </button>
          </div>
          {failed ? (
            <p className="account-error" role="alert">
              {t("Your data couldn't be downloaded. Try again in a moment.")}
            </p>
          ) : null}
          <DeleteAccountDialog
            open={deleteOpen}
            onClose={() => setDeleteOpen(false)}
          />
        </>
      ) : null}
    </section>
  );
}

const CONFIRM_WORD = "DELETE";
const DELETE_FORM_ID = "delete-account";

function DeleteAccountDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setTyped("");
    setError(null);
    onClose();
  };

  // On success the session ends, and this dialog goes with the signed-in page.
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (typed !== CONFIRM_WORD || busy) return;
    setBusy(true);
    const { error } = await deleteMyAccount();
    setBusy(false);
    setError(error);
  };

  return (
    <Popup
      isOpen={open}
      onClose={close}
      size="sm"
      icon={faTrash}
      popupContent={{
        title: "Delete account",
        buttons: [
          { label: "Cancel", onClick: close },
          {
            label: "Delete my account",
            type: "danger",
            form: DELETE_FORM_ID,
            disabled: typed !== CONFIRM_WORD || busy,
          },
        ],
      }}
    >
      <form id={DELETE_FORM_ID} className="popup-stack" onSubmit={submit}>
        <p>
          {t(
            "Deletes your account, your nickname, every preset you published, your likes, your saved configurations and your article drafts. This can't be undone. Type"
          )}{" "}
          <strong className="notranslate">{CONFIRM_WORD}</strong>{" "}
          {t("to confirm.")}
        </p>
        <input
          className="popup-input"
          type="text"
          autoComplete="off"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          aria-label={t("Type DELETE to confirm")}
        />
        {error ? (
          <p className="account-error" role="alert">
            {t(error)}
          </p>
        ) : null}
      </form>
    </Popup>
  );
}
