"use client";
// Moon to sun: the shadow slides off the disc, the disc shrinks and the rays pop
// out one by one. Driven by [data-theme] in CSS, so the first paint is right.

import { useId } from "react";
import useTranslation from "../hooks/useTranslation.ts";

const RAYS = [0, 60, 120, 180, 240, 300];

export default function ThemeToggle({ onToggle }) {
  const { t } = useTranslation();
  const mask = useId();
  return (
    <button
      type="button"
      className="ph-key theme-toggle"
      aria-label={t("Toggle theme")}
      title={t("Toggle theme")}
      onClick={onToggle}
    >
      <svg viewBox="0 0 18 18" aria-hidden="true">
        <mask id={mask}>
          <rect x="-1" y="-1" width="20" height="20" fill="#fff" />
          <circle className="theme-toggle__shadow" cx="10" cy="2" r="8" />
        </mask>
        <g mask={`url(#${mask})`}>
          <circle className="theme-toggle__disc" cx="9" cy="9" r="8" />
        </g>
        {RAYS.map((angle, i) => (
          <g key={angle} transform={`rotate(${angle} 9 9)`}>
            <circle
              className="theme-toggle__ray"
              cx="17"
              cy="9"
              r="1.5"
              style={{ "--i": i }}
            />
          </g>
        ))}
      </svg>
    </button>
  );
}
