"use client";
// Asked once, at the first sign-in: every member has a nickname they chose. It
// can't be dismissed, only answered or left by signing out. The database holds
// the same rule (nothing can be published without one). Mounted by AccountMenu.

import { useState, type FormEvent } from "react";
import { faUserAstronaut } from "@fortawesome/free-solid-svg-icons";
import Popup from "../Popup";
import useTranslation from "../../hooks/useTranslation";
import useAuth, { refreshProfile, signOut } from "../../hooks/useAuth";
import { updateDisplayName } from "../../lib/community";
import { track } from "../../utils/track";

const FORM_ID = "choose-nickname";
const PSEUDONYM = /^physicist-[0-9a-f]{6,8}$/i; // what sign-up assigns

export default function NicknameDialog() {
  const { t } = useTranslation();
  const { user, displayName, nicknameChosen } = useAuth();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // An embedded simulation has no header to manage an account from.
  if (
    !user ||
    nicknameChosen !== false ||
    document.body.dataset.embed === "1"
  ) {
    return null;
  }

  // A GitHub handle is offered as it is; a pseudonym is not a choice.
  const suggestion =
    displayName && !PSEUDONYM.test(displayName) ? displayName : "";
  const name = draft ?? suggestion;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const { error } = await updateDisplayName(user.id, name);
    if (!error) {
      track("sign_up");
      await refreshProfile();
    }
    setBusy(false);
    setError(error);
  };

  return (
    <Popup
      isOpen
      size="sm"
      icon={faUserAstronaut}
      popupContent={{
        title: "Choose your nickname",
        description:
          "Shown next to the presets you publish. Don't use your full real name.",
        buttons: [
          { label: "Sign out", onClick: () => signOut() },
          {
            label: "Continue",
            type: "primary",
            form: FORM_ID,
            disabled: busy || name.trim().length < 2,
          },
        ],
      }}
    >
      <form
        id={FORM_ID}
        className="popup-stack"
        onSubmit={save}
        data-clarity-mask="True"
      >
        <label className="popup-field">
          <span className="popup-field__label">{t("Public nickname")}</span>
          <input
            className="popup-input"
            type="text"
            required
            minLength={2}
            maxLength={32}
            autoComplete="off"
            value={name}
            onChange={(e) => {
              setDraft(e.target.value);
              setError(null);
            }}
          />
        </label>
        {error ? (
          <p className="account-error" role="alert">
            {t(error)}
          </p>
        ) : null}
      </form>
    </Popup>
  );
}
