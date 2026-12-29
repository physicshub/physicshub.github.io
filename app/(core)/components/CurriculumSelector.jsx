"use client";
// The reader's school curriculum, a row of the header's settings panel. Levels
// across the site (cards, filters, the banner on a simulation) are worded in
// this system: "Year 12 · A-Level" in the UK, "Class 11" in India. It is picked
// automatically from the browser (utils/detectCurriculum.js); a manual choice is
// saved and wins over detection.

import useTranslation from "../hooks/useTranslation.ts";
import useCurriculum from "../hooks/useCurriculum.ts";
import { CURRICULA, CURRICULUM_ORDER } from "../data/curricula.js";
import SchoolSteps from "./SchoolSteps.jsx";
import Tiles from "./Tiles.jsx";

export default function CurriculumSelector() {
  const { t } = useTranslation();
  const { curriculumId, stages, source, setCurriculum, resetCurriculum } =
    useCurriculum();

  return (
    <Tiles
      label={t("School curriculum")}
      options={CURRICULUM_ORDER.map((id) => ({
        id,
        name: t(CURRICULA[id].name),
      }))}
      value={curriculumId}
      onChange={setCurriculum}
    >
      <SchoolSteps stages={stages} />
      {source === "manual" ? (
        <button
          type="button"
          className="setting__reset"
          onClick={resetCurriculum}
        >
          {t("Detect automatically")}
        </button>
      ) : null}
    </Tiles>
  );
}
