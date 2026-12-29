"use client";
// Days in a row with a simulation, and on request the last seven as dots, today
// last. Nothing without at least one.
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFire } from "@fortawesome/free-solid-svg-icons";
import useActivity from "../hooks/useActivity";
import useTranslation from "../hooks/useTranslation";

export default function Streak({ withWeek = false }) {
  const { t } = useTranslation();
  const { streak, week, activeToday } = useActivity();
  if (streak === 0) return null;
  return (
    <span
      className="streak"
      data-today={activeToday || undefined}
      title={
        activeToday
          ? t("You used a simulation today.")
          : t("Use a simulation today to continue your streak.")
      }
    >
      <FontAwesomeIcon icon={faFire} aria-hidden="true" />
      {streak}{" "}
      <span className="streak__unit">
        {streak === 1 ? t("active day") : t("days in a row")}
      </span>
      {withWeek ? (
        <span className="streak__week" aria-hidden="true">
          {week.map((active, i) => (
            <i key={i} data-active={active || undefined} />
          ))}
        </span>
      ) : null}
    </span>
  );
}
