"use client";
// The streak as resonance: every active day pushes an oscillator in step, so
// its swing grows with the streak and dies down without it. The curve is
// computed (amplitudesOf in utils/streak.js); the orange marks are the pushes.

import { useMemo } from "react";
import { badgeById } from "../../data/badges.js";
import useTranslation from "../../hooks/useTranslation";
import { amplitudesOf, dayOf, lastDays } from "../../utils/streak.js";

const SHOWN = 35;
/** Days computed before the first one shown: an older swing arrives with its size. */
const BEFORE = 35;
const DAY = 10; // width of a day
const MIDDLE = 40;
const HEIGHT = 34;
const SAMPLES = 12; // points per day

function curve(active: boolean[]) {
  const amplitudes = amplitudesOf(active).slice(BEFORE - 1);
  const points: string[] = [];
  for (let i = 0; i <= SHOWN * SAMPLES; i++) {
    const day = i / SAMPLES;
    const from = Math.min(Math.floor(day), SHOWN - 1);
    const amplitude =
      amplitudes[from] +
      (amplitudes[from + 1] - amplitudes[from]) * (day - from);
    const y = MIDDLE - HEIGHT * amplitude * Math.sin(2 * Math.PI * day);
    points.push(`${(day * DAY).toFixed(1)} ${y.toFixed(1)}`);
  }
  return `M${points.join("L")}`;
}

export default function StreakPanel({
  days,
  streak,
  longest,
  latestOnly = false,
}: {
  /** The active ones, YYYY-MM-DD. */
  days: string[];
  streak: number;
  longest: number;
  /** `days` leaves out the runs before the latest one. */
  latestOnly?: boolean;
}) {
  const { t } = useTranslation();
  const { path, marks } = useMemo(() => {
    const used = new Set(days);
    const active = lastDays(dayOf(), BEFORE + SHOWN).map((day) =>
      used.has(day)
    );
    return { path: curve(active), marks: active.slice(BEFORE) };
  }, [days]);
  const goal = badgeById.resonance.goals?.find(
    (goal: number) => goal > longest
  );

  return (
    <div className="streak-panel">
      <dl className="ld-numbers">
        <div>
          <dt>{t("Current streak")}</dt>
          <dd>{streak}</dd>
        </div>
        <div>
          <dt>{t("Longest streak")}</dt>
          <dd>{longest}</dd>
        </div>
        {goal ? (
          <div>
            <dt>{t("Next badge")}</dt>
            <dd>
              {streak}
              <small>/{goal}</small>
            </dd>
          </div>
        ) : null}
      </dl>
      <figure>
        <svg viewBox={`0 0 ${SHOWN * DAY} 92`} aria-hidden="true">
          <path
            className="streak-panel__rest"
            d={`M0 ${MIDDLE}H${SHOWN * DAY}`}
          />
          <path className="streak-panel__swing" d={path} />
          {marks.map((pushed, i) => (
            <circle
              key={i}
              className="streak-panel__day"
              data-active={pushed || undefined}
              data-today={i === SHOWN - 1 || undefined}
              cx={(i + 0.5) * DAY}
              cy="86"
              r="2.6"
            />
          ))}
        </svg>
        <figcaption>
          {latestOnly
            ? t("The latest run of days in a row, over the last five weeks.")
            : t("Your last five weeks.")}{" "}
          {t(
            "Each day with a simulation is a push in step: the swing grows, and dies down when the pushes stop."
          )}
        </figcaption>
      </figure>
    </div>
  );
}
