"use client";
import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faList, faTableCellsLarge } from "@fortawesome/free-solid-svg-icons";
import useTranslation from "../hooks/useTranslation";

// One preference for every catalogue: who likes descriptions on /simulations
// likes them on /blog too.
const STORAGE_KEY = "physicshub-catalogue-view";

export function useCatalogueView() {
  const [detailed, setDetailed] = useState(false);
  useEffect(() => {
    try {
      setDetailed(localStorage.getItem(STORAGE_KEY) === "detailed");
    } catch {
      // Storage blocked: keep the default view.
    }
  }, []);
  const change = (next: boolean) => {
    setDetailed(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "detailed" : "compact");
    } catch {
      // The choice still applies for this page view.
    }
  };
  return [detailed, change] as const;
}

export default function ViewToggle({
  detailed,
  onChange,
}: {
  detailed: boolean;
  onChange: (detailed: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="seg view-toggle" role="group" aria-label={t("View mode")}>
      <button
        type="button"
        aria-pressed={!detailed}
        aria-label={t("Grid")}
        title={t("Grid")}
        onClick={() => onChange(false)}
      >
        <FontAwesomeIcon icon={faTableCellsLarge} />
      </button>
      <button
        type="button"
        aria-pressed={detailed}
        aria-label={t("List with descriptions")}
        title={t("List with descriptions")}
        onClick={() => onChange(true)}
      >
        <FontAwesomeIcon icon={faList} />
      </button>
    </div>
  );
}
