"use client";
// The line under the title of /simulations: what the page is for, or, for who
// comes back, their last simulations and their streak. Both fit the same
// reserved height (.catalogue__resume), so the swap after hydration moves
// nothing.
import Link from "next/link";
import Streak from "../../../(core)/components/Streak";
import Cover from "../../../(core)/components/Cover.jsx";
import chapters from "../../../(core)/data/chapters.js";
import useActivity from "../../../(core)/hooks/useActivity.ts";
import useTranslation from "../../../(core)/hooks/useTranslation.ts";
import { simulationCover } from "../../../(core)/utils/coverName.js";

export default function Resume() {
  const { t } = useTranslation();
  const { recent } = useActivity();
  const simulations = recent.flatMap(
    (id) => chapters.find(({ link }) => link === `/simulations/${id}`) ?? []
  );
  return (
    <div className="catalogue__resume">
      {simulations.length ? (
        <nav aria-label={t("Continue")}>
          <Streak withWeek />
          <span className="catalogue__resume-label">{t("Continue")}</span>
          {simulations.map(({ link, name, shortName }) => (
            <Link key={link} href={link}>
              <span aria-hidden="true">
                <Cover name={simulationCover(link)} title={name} />
              </span>
              {t(shortName ?? name)}
            </Link>
          ))}
        </nav>
      ) : (
        <p>{t("Pick one, change its variables and watch what happens.")}</p>
      )}
    </div>
  );
}
