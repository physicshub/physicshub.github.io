"use client";

// The head of a simulation page: where you are, the name, the level in the
// reader's own school system, and the neighbouring simulations. The server
// renders the international level (what search engines index); the client
// re-words it. The level is one line at every width, so that swap can never
// move the page (see "No layout shift on simulation pages").
import Link from "next/link";
import useCurriculum, { type Stage } from "@/app/(core)/hooks/useCurriculum";
import Cover from "@/app/(core)/components/Cover.jsx";
import DifficultyBars from "@/app/(core)/components/DifficultyBars.jsx";
import { DIFFICULTIES } from "@/app/(core)/data/tags";
import { simulationCover } from "@/app/(core)/utils/coverName.js";
import useTranslation from "@/app/(core)/hooks/useTranslation";
import { getPlacement, describePlacement } from "@/app/(core)/data/curricula";

type Neighbour = { name: string; link: string };
type Props = {
  chapter: { name: string; link: string; level?: string; alsoFor?: string[] };
  difficulty?: keyof typeof DIFFICULTIES;
  previous: Neighbour;
  next: Neighbour;
};

export default function SimulationHead({
  chapter,
  difficulty,
  previous,
  next,
}: Props) {
  const { t, meta } = useTranslation();
  const { curriculumId } = useCurriculum();
  const placement = getPlacement(chapter, curriculumId);
  const stage = placement?.stage as Stage | undefined;
  const years = curriculumId === "intl" ? stage?.age : placement?.grades;

  return (
    <header
      className={`simulation-head ${meta?.completed ? "notranslate" : ""}`}
    >
      <div>
        <nav className="simulation-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">{t("Home")}</Link>
          <span aria-hidden="true">/</span>
          <Link href="/simulations">{t("Simulations")}</Link>
        </nav>
        <h1>{t(chapter.name)}</h1>
        {stage ? (
          <p
            className="simulation-head__level"
            title={describePlacement(placement, t)}
          >
            <span className="level-chip" data-color={stage.color}>
              {t(stage.name)}
            </span>
            {years && years !== stage.name ? <span>{t(years)}</span> : null}
            {difficulty ? (
              <>
                <DifficultyBars id={difficulty} />
                <span>{t(DIFFICULTIES[difficulty].name)}</span>
              </>
            ) : null}
          </p>
        ) : null}
      </div>
      <nav className="simulation-head__nav" aria-label={t("Other simulations")}>
        {(
          [
            ["prev", previous, "Previous"],
            ["next", next, "Next"],
          ] as const
        ).map(([rel, { name, link }, label]) => (
          <article key={rel}>
            <Link href={link} rel={rel} className="ph-key">
              <Cover name={simulationCover(link)} title={name} />
              <span>
                <small>{t(label)}</small>
                {t(name)}
              </span>
            </Link>
          </article>
        ))}
      </nav>
    </header>
  );
}
