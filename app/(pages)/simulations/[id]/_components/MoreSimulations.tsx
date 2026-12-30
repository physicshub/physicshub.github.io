"use client";

// The other simulations of the same topic, as the cards of /simulations.
import Chapter from "@/app/(core)/components/Chapter.jsx";
import useTranslation from "@/app/(core)/hooks/useTranslation";

export type MoreCard = {
  id: number;
  name: string;
  shortName?: string;
  link: string;
  level?: string;
  alsoFor?: string[];
  difficulty?: string;
};

export default function MoreSimulations({
  simulations,
}: {
  simulations: MoreCard[];
}) {
  const { t, meta } = useTranslation();
  if (!simulations.length) return null;

  return (
    <section
      className={`simulation-more ${meta?.completed ? "notranslate" : ""}`}
      aria-labelledby="more-heading"
    >
      <header className="simulation-related__header">
        <h2 id="more-heading" className="simulation-related__title">
          {t("Other simulations")}
        </h2>
      </header>
      <div className="card-grid">
        {simulations.map((simulation) => (
          <Chapter key={simulation.id} {...simulation} />
        ))}
      </div>
    </section>
  );
}
