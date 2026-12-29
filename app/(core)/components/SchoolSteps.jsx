"use client";
// A school system as a staircase: one step per school, placed and sized by the
// ages it covers, so two countries can be compared at a glance.

import useTranslation from "../hooks/useTranslation.ts";

const OPEN_ENDED_YEARS = 4; // "18+" is drawn as long as a degree

/** "Ages 11-14" → "11–14", "Ages 18+" → "18+". */
export const stageYears = ({ age }) => {
  const [from, to] = age.match(/\d+/g);
  return to ? `${from}–${to}` : `${from}+`;
};

export default function SchoolSteps({ stages }) {
  const { t } = useTranslation();
  const steps = stages
    .filter((stage) => stage.band !== "tool")
    .map((stage) => {
      const [from, to] = stage.age.match(/\d+/g).map(Number);
      return {
        ...stage,
        from,
        to: to ?? from + OPEN_ENDED_YEARS,
        years: stageYears(stage),
      };
    });
  const first = steps[0].from;
  const span = steps.at(-1).to - first;

  return (
    <ol className="steps" aria-label={t("School levels by age")}>
      {steps.map((step, i) => (
        <li
          // By position: on a change of country the same step slides to its
          // new ages.
          key={i}
          data-side={
            (step.from + step.to) / 2 - first > span / 2 ? "end" : "start"
          }
          style={{
            "--from": (step.from - first) / span,
            "--size": (step.to - step.from) / span,
          }}
        >
          <b data-color={step.color}>{step.years}</b>
          <span>{t(step.name)}</span>
        </li>
      ))}
    </ol>
  );
}
