"use client";
// The live values of a simulation: beside the canvas, under the parameters, from
// 1080px; over the canvas, closed at first, on narrower screens and in full screen
// (all CSS, see simulation.css). "Edit" picks which values to show.
import { useState, useEffect, useRef } from "react";
import useTranslation from "../hooks/useTranslation.ts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";

export default function SimInfoPanel({ data, cooldown = 100 }) {
  const { t, meta } = useTranslation();
  const [displayData, setDisplayData] = useState({});
  // Client-only component. Over the canvas the open panel would cover the sketch.
  const [open, setOpen] = useState(() => window.innerWidth >= 1080);
  const [choosing, setChoosing] = useState(false);
  const [hiddenKeys, setHiddenKeys] = useState(new Set());

  useEffect(() => {
    const onChange = () =>
      setOpen(!document.fullscreenElement && window.innerWidth >= 1080);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data || {};
  }, [data]);

  // At most one update every `cooldown` ms. A reset empties the data for a
  // moment: keep the rows, so the panel doesn't jump.
  useEffect(() => {
    const interval = setInterval(() => {
      const next = dataRef.current;
      setDisplayData((shown) =>
        Object.keys(next).length
          ? next
          : Object.fromEntries(Object.keys(shown).map((key) => [key, "–"]))
      );
    }, cooldown);
    return () => clearInterval(interval);
  }, [cooldown]);

  const toggleKey = (key) =>
    setHiddenKeys((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  const entries = Object.entries(displayData);
  if (!entries.length) return null;

  return (
    <section
      className={`sim-info ${meta?.completed ? "notranslate" : ""}`}
      data-open={open}
      aria-label={t("Live values")}
    >
      <div className="sim-info__head">
        <button
          type="button"
          className="sim-info__title"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {t("Live values")}
          <FontAwesomeIcon icon={faChevronDown} aria-hidden="true" />
        </button>
        {open ? (
          <button
            type="button"
            className="sim-info__edit"
            title={t("Choose which values to show")}
            onClick={() => setChoosing(!choosing)}
          >
            {choosing ? t("Done") : t("Edit")}
          </button>
        ) : null}
      </div>

      {open ? (
        <dl className="sim-info__rows">
          {entries
            .filter(([key]) => choosing || !hiddenKeys.has(key))
            .map(([key, value]) => {
              const hidden = hiddenKeys.has(key);
              return (
                <div key={key} className={hidden ? undefined : "is-on"}>
                  <dt>{t(key)}</dt>
                  <dd>
                    {value}
                    {choosing ? (
                      <button
                        type="button"
                        aria-pressed={!hidden}
                        aria-label={`${t("Show")} ${t(key)}`}
                        onClick={() => toggleKey(key)}
                      >
                        <span className="sim-field__lamp" aria-hidden="true" />
                      </button>
                    ) : null}
                  </dd>
                </div>
              );
            })}
        </dl>
      ) : null}
    </section>
  );
}
