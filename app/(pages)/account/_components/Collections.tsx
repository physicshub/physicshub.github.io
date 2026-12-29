"use client";
// The lists of /account: presets published, presets liked, setups saved.

import { useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCloudArrowUp,
  faEyeSlash,
  faHeart,
  faStar,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import Chapter from "@/app/(core)/components/Chapter.jsx";
import Popup from "@/app/(core)/components/Popup";
import {
  configOf,
  Failure,
  Likes,
  MemberLink,
  nameOf,
  Row,
  simulationOf,
  useList,
} from "@/app/(core)/components/community/PresetList";
import chapters from "@/app/(core)/data/chapters.js";
import useTranslation from "@/app/(core)/hooks/useTranslation";
import {
  deleteCloudConfig,
  deletePreset,
  deleteSetup,
  listLikedPresets,
  listMyPresets,
  listSavedSimulations,
  listSetups,
  saveCloudConfig,
  setLiked,
  type Preset,
  type PresetInputs,
  type Setup,
} from "@/app/(core)/lib/community";
import { notifyPresetsChanged } from "@/app/(core)/utils/simulationEvents.js";
import {
  sanitizeInputs,
  simIdFromPath,
} from "@/app/(core)/utils/simulationUrl.js";

/** Where createSimulation keeps a simulation's values on this device. */
const localKey = (simId: string) => `simulations${simId}`;

function DeleteKey({ name, onClick }: { name: string; onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="ph-key ph-key--danger account-delete"
      onClick={onClick}
      aria-label={`${t("Delete")}: ${name}`}
      title={t("Delete")}
    >
      <FontAwesomeIcon icon={faTrash} />
    </button>
  );
}

type Doomed = { name: string; remove: () => Promise<void> };

function ConfirmDelete({
  title,
  doomed,
  onClose,
}: {
  title: string;
  doomed: Doomed | null;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Popup
      isOpen={doomed !== null}
      onClose={onClose}
      size="sm"
      icon={faTrash}
      popupContent={{
        title,
        buttons: [
          { label: "Cancel", onClick: onClose },
          {
            label: "Delete",
            type: "danger",
            disabled: busy,
            onClick: async () => {
              setBusy(true);
              await doomed?.remove();
              setBusy(false);
              onClose();
            },
          },
        ],
      }}
    >
      <p className="notranslate" data-clarity-mask="True">
        {doomed?.name}
      </p>
    </Popup>
  );
}

export function MyPresets({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const { items, error, setError, drop } = useList<Preset>(
    listMyPresets,
    userId
  );
  const [doomed, setDoomed] = useState<Doomed | null>(null);

  const remove = async (preset: Preset) => {
    const { error } = await deletePreset(preset.id, preset.sim_id);
    setError(error);
    if (error) return;
    drop(preset.id);
    notifyPresetsChanged(preset.sim_id);
  };

  return (
    <section id="presets">
      <h2>{t("Your presets")}</h2>
      <Failure error={error} />
      {items === null ? (
        error ? null : (
          <p className="account-empty">{t("Loading…")}</p>
        )
      ) : items.length === 0 ? (
        <p className="account-empty">
          {t("You haven't published any presets yet. Open a")}{" "}
          <Link href="/simulations">{t("simulation")}</Link>
          {t(", set it up the way you like and press “Share your setup”.")}
        </p>
      ) : (
        <ul className="account-list">
          {items.map((preset) => (
            <Row
              key={preset.id}
              title={preset.title}
              simId={preset.sim_id}
              href={preset.href}
              facts={
                <>
                  <Likes count={preset.likes_count} />
                  {preset.featured ? (
                    <span>
                      <FontAwesomeIcon icon={faStar} aria-hidden="true" />{" "}
                      {t("Featured")}
                    </span>
                  ) : null}
                  {preset.hidden ? (
                    <span className="account-list__hidden">
                      <FontAwesomeIcon icon={faEyeSlash} aria-hidden="true" />{" "}
                      {t("Hidden after reports — under review")}
                    </span>
                  ) : null}
                </>
              }
            >
              <DeleteKey
                name={preset.title}
                onClick={() =>
                  setDoomed({
                    name: preset.title,
                    remove: () => remove(preset),
                  })
                }
              />
            </Row>
          ))}
        </ul>
      )}
      <ConfirmDelete
        title={/* i18n */ "Delete this preset for good?"}
        doomed={doomed}
        onClose={() => setDoomed(null)}
      />
    </section>
  );
}

export function LikedPresets({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const { items, error, setError, drop } = useList<Preset>(
    listLikedPresets,
    userId
  );

  const unlike = async (preset: Preset) => {
    const { error } = await setLiked(preset.id, false, userId);
    setError(error);
    if (!error) drop(preset.id);
  };

  return (
    <section id="liked">
      <h2>{t("Presets you like")}</h2>
      <Failure error={error} />
      {items === null ? (
        error ? null : (
          <p className="account-empty">{t("Loading…")}</p>
        )
      ) : items.length === 0 ? (
        <p className="account-empty">
          {t("Press the heart on a preset to find it here.")}
        </p>
      ) : (
        <ul className="account-list">
          {items.map((preset) => (
            <Row
              key={preset.id}
              title={preset.title}
              simId={preset.sim_id}
              href={preset.href}
              facts={
                <>
                  <MemberLink name={preset.author?.display_name} />
                  <Likes count={preset.likes_count} />
                </>
              }
            >
              <button
                type="button"
                className="ph-key account-unlike"
                onClick={() => unlike(preset)}
                aria-label={`${t("Unlike")}: ${preset.title}`}
                title={t("Unlike")}
              >
                <FontAwesomeIcon icon={faHeart} />
              </button>
            </Row>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Simulations with values saved on this device only. */
function onlyHere(saved: string[]) {
  try {
    return chapters
      .map((chapter) => simIdFromPath(chapter.link))
      .filter(
        (id) => !saved.includes(id) && localStorage.getItem(localKey(id))
      );
  } catch {
    return []; // storage blocked
  }
}

export function SavedSetups({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState<string[] | null>(null);
  const [local, setLocal] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [doomed, setDoomed] = useState<Doomed | null>(null);
  const named = useList<Setup>(listSetups, userId);

  useEffect(() => {
    let cancelled = false;
    const failed = () =>
      !cancelled &&
      setError(/* i18n */ "Your saved setups couldn't be loaded.");
    listSavedSimulations(userId).then(({ data, error }) => {
      if (error) return failed();
      if (cancelled) return;
      setSaved(data);
      setLocal(onlyHere(data));
    }, failed);
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Values saved before signing in, or on a device that wasn't signed in.
  const addToAccount = async () => {
    setBusy(true);
    setError(null);
    for (const id of local) {
      try {
        const { INITIAL_INPUTS, INPUT_FIELDS } = await configOf(id);
        const inputs = sanitizeInputs(
          JSON.parse(localStorage.getItem(localKey(id)) ?? "null"),
          INITIAL_INPUTS,
          INPUT_FIELDS
        ) as PresetInputs;
        const { error } = await saveCloudConfig(userId, id, inputs);
        if (error) {
          setError(error);
          break;
        }
        setLocal((current) => current.filter((other) => other !== id));
        setSaved((current) => [id, ...(current ?? [])]);
      } catch {
        // Unreadable values: the others can still be added.
        setError(/* i18n */ "Some setups couldn't be added to your account.");
      }
    }
    setBusy(false);
  };

  const removeSaved = async (id: string) => {
    const { error } = await deleteCloudConfig(userId, id);
    setError(error);
    if (error) return;
    // As the simulation's own Delete does, or it would come back from here.
    localStorage.removeItem(localKey(id));
    setSaved((current) => current?.filter((other) => other !== id) ?? null);
  };

  const removeNamed = async (id: string) => {
    const { error } = await deleteSetup(id);
    named.setError(error);
    if (!error) named.drop(id);
  };

  const cards = saved?.flatMap((id) => simulationOf(id) ?? []) ?? [];

  return (
    <section id="saved">
      <h2>{t("Saved setups")}</h2>
      <Failure error={error} />
      {local.length ? (
        <div className="account-local">
          <p>
            {t("Saved only on this device:")}{" "}
            {local.map((id) => t(nameOf(id))).join(", ")}
          </p>
          <button
            type="button"
            className="ph-btn ph-btn--ghost"
            disabled={busy}
            onClick={addToAccount}
          >
            <FontAwesomeIcon icon={faCloudArrowUp} /> {t("Add to your account")}
          </button>
        </div>
      ) : null}
      {cards.length ? (
        <div className="card-grid">
          {cards.map((chapter) => {
            const name = t(chapter.shortName ?? chapter.name);
            return (
              <div key={chapter.id} className="account-saved">
                <Chapter {...chapter} />
                <DeleteKey
                  name={name}
                  onClick={() =>
                    setDoomed({
                      name,
                      remove: () => removeSaved(simIdFromPath(chapter.link)),
                    })
                  }
                />
              </div>
            );
          })}
        </div>
      ) : error ? null : (
        <p className="account-empty" role="status">
          {saved === null
            ? t("Loading…")
            : t("Press Save under a simulation to find it here.")}
        </p>
      )}

      <h3>{t("With a name")}</h3>
      <Failure error={named.error} />
      {named.items?.length ? (
        <ul className="account-list">
          {named.items.map((setup) => (
            <Row
              key={setup.id}
              title={setup.name}
              simId={setup.sim_id}
              href={setup.href}
            >
              <DeleteKey
                name={setup.name}
                onClick={() =>
                  setDoomed({
                    name: setup.name,
                    remove: () => removeNamed(setup.id),
                  })
                }
              />
            </Row>
          ))}
        </ul>
      ) : named.error ? null : (
        <p className="account-empty">
          {named.items === null
            ? t("Loading…")
            : t(
                "Open “My setups” in a simulation's menu to keep several setups of it, each with a name."
              )}
        </p>
      )}
      <ConfirmDelete
        title={/* i18n */ "Delete this setup for good?"}
        doomed={doomed}
        onClose={() => setDoomed(null)}
      />
    </section>
  );
}
