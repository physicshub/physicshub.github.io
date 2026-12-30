// controls/SaveButton.jsx
import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faFloppyDisk } from "@fortawesome/free-solid-svg-icons";
import useTranslation from "../../hooks/useTranslation.ts";
import Invitation, { cannotInvite } from "../Invitation.tsx";
import useAuth, { openSignIn } from "../../hooks/useAuth.ts";
import { saveCloudConfig } from "../../lib/community.ts";

const INVITED_KEY = "physicshub-save-invited"; // asked once per device
const PENDING_KEY = "physicshub-save-pending"; // to add to the account after sign-in

export default function SaveButton({ inputs, simulation, simId }) {
  const { t } = useTranslation();
  const { enabled, signedIn, user } = useAuth();
  const [inviting, setInviting] = useState(false);
  // The inputs as they were when saved: changing any of them un-saves.
  const [savedInputs, setSavedInputs] = useState(null);
  const saved = savedInputs === inputs;

  // Back from the sign-in the invitation led to: the save it was about.
  useEffect(() => {
    if (!user) return;
    try {
      if (localStorage.getItem(PENDING_KEY) !== simId) return;
      // First, so that the bar's second Save button finds nothing to do.
      localStorage.removeItem(PENDING_KEY);
      const kept = JSON.parse(localStorage.getItem(simulation) ?? "null");
      if (kept) saveCloudConfig(user.id, simId, kept).catch(() => {});
    } catch {
      // Storage blocked: Save still works by hand.
    }
  }, [user, simId, simulation]);

  const handleSave = async () => {
    localStorage.setItem(simulation, JSON.stringify(inputs));
    // Signed in: also keep it on the account, so it follows the user around.
    if (user && simId) {
      const { error } = await saveCloudConfig(user.id, simId, inputs);
      if (error) {
        alert(t("Saved on this device, but not to your account: ") + t(error));
        return;
      }
    }
    setSavedInputs(inputs);
    if (
      enabled &&
      !user &&
      !cannotInvite() &&
      !localStorage.getItem(INVITED_KEY)
    ) {
      localStorage.setItem(INVITED_KEY, "1");
      setInviting(true);
    }
  };

  const signIn = () => {
    localStorage.setItem(PENDING_KEY, simId);
    setInviting(false);
    openSignIn();
  };

  return (
    <>
      <button
        type="button"
        onClick={handleSave}
        className="ph-btn ph-btn--quiet"
        title={
          signedIn
            ? t("Save inputs to this device and your account")
            : t("Save inputs to local memory")
        }
      >
        <FontAwesomeIcon icon={saved ? faCheck : faFloppyDisk} fixedWidth />
        <span aria-live="polite">{saved ? t("Saved") : t("Save")}</span>
      </button>
      {inviting ? (
        <Invitation
          title={/* i18n */ "Saved on this device"}
          text={/* i18n */ "Sign in to find it on every device you use."}
          action={/* i18n */ "Sign in"}
          onClose={() => setInviting(false)}
          onAccept={signIn}
        />
      ) : null}
    </>
  );
}
