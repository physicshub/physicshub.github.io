"use client";
// "My setups" in the simulation's "…" menu: keep the current values on the
// account under a name, and load or delete the ones already kept.
import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBookmark, faTrash } from "@fortawesome/free-solid-svg-icons";
import Popup from "../Popup.tsx";
import useTranslation from "../../hooks/useTranslation.ts";
import useAuth, { openSignIn } from "../../hooks/useAuth.ts";
import {
  SETUP_NAME_MAX,
  deleteSetup,
  listSetups,
  saveSetup,
} from "../../lib/community.ts";
import { applyInputs } from "../../utils/simulationEvents.js";

export default function NamedSetups({ inputs, simId }) {
  const { t } = useTranslation();
  const { enabled, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [setups, setSetups] = useState(null); // null: loading
  const [name, setName] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!enabled) return null;

  const show = async () => {
    if (!user) return openSignIn();
    setOpen(true);
    setSetups(null);
    const { data, error } = await listSetups(user.id);
    setSetups(data.filter((setup) => setup.sim_id === simId));
    setError(error);
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    const { data, error } = await saveSetup(simId, name, inputs);
    setBusy(false);
    setError(error);
    if (error) return;
    setSetups((current) => [data, ...(current ?? [])]);
    setName("");
  };

  const remove = async (id) => {
    setBusy(true);
    const { error } = await deleteSetup(id);
    setBusy(false);
    setError(error);
    if (!error)
      setSetups((current) => current.filter((setup) => setup.id !== id));
  };

  return (
    <>
      <button type="button" className="ph-btn ph-btn--quiet" onClick={show}>
        <FontAwesomeIcon icon={faBookmark} fixedWidth />
        <span>{t("My setups")}</span>
      </button>
      <Popup
        isOpen={open && Boolean(user)}
        onClose={() => setOpen(false)}
        size="sm"
        icon={faBookmark}
        popupContent={{
          title: "My setups",
          description:
            "Keep the current values under a name. Only you can see them.",
        }}
      >
        <div className="popup-stack">
          <form className="popup-inline" onSubmit={save}>
            <input
              className="popup-input"
              type="text"
              required
              maxLength={SETUP_NAME_MAX}
              autoComplete="off"
              aria-label={t("Name of the setup")}
              placeholder={t("Name of the setup")}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <button
              type="submit"
              className="ph-btn ph-btn--primary popup__action"
              disabled={busy || !name.trim()}
            >
              {t("Save")}
            </button>
          </form>
          {error ? (
            <p className="account-error" role="alert">
              {t(error)}
            </p>
          ) : null}
          {setups === null ? (
            <p className="popup-note" role="status">
              {t("Loading…")}
            </p>
          ) : (
            <ul className="setup-list" data-clarity-mask="True">
              {setups.map((setup) => (
                <li key={setup.id}>
                  <span className="notranslate">{setup.name}</span>
                  <button
                    type="button"
                    className="ph-btn ph-btn--ghost ph-btn--sm"
                    aria-label={`${t("Load")}: ${setup.name}`}
                    onClick={() => {
                      applyInputs(setup.inputs);
                      setOpen(false);
                    }}
                  >
                    {t("Load")}
                  </button>
                  <button
                    type="button"
                    className="ph-btn ph-btn--quiet ph-btn--danger ph-btn--sm"
                    aria-label={`${t("Delete")}: ${setup.name}`}
                    title={t("Delete")}
                    disabled={busy}
                    onClick={() => remove(setup.id)}
                  >
                    <FontAwesomeIcon icon={faTrash} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Popup>
    </>
  );
}
