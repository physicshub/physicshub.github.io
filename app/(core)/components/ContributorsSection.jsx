"use client";
// Everyone with a commit in the repository, from the GitHub API. Until the list
// arrives the grid holds as many empty cards as there are people (useRepoStats),
// each a real .contributor-card with bars for text, so nothing moves.
import { useEffect, useState } from "react";
import Image from "next/image";
import useTranslation from "../hooks/useTranslation.ts";
import useRepoStats from "../hooks/useRepoStats.ts";
import { REPO_URL } from "../constants/site.js";

const PAGE = 100;
// On a first visit, before GitHub has told the number of contributors.
const FALLBACK_COUNT = 12;

async function getContributors() {
  const all = [];
  for (let page = 1; ; page++) {
    const res = await fetch(
      `https://api.github.com/repos/physicshub/physicshub.github.io/contributors?per_page=${PAGE}&page=${page}`
    );
    if (!res.ok) throw new Error(`GitHub API: ${res.status}`);
    const batch = await res.json();
    all.push(...batch);
    if (batch.length < PAGE) return all.filter((c) => c.type !== "Bot");
  }
}

const Bar = ({ width }) => (
  <span className="contributor-bar" style={{ width }}>
    &nbsp;
  </span>
);

export default function ContributorsSection() {
  const { t } = useTranslation();
  const { contributors: knownCount } = useRepoStats();
  const [people, setPeople] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getContributors()
      .then(setPeople)
      .catch(() => setFailed(true));
  }, []);

  return (
    <section id="contributors" aria-busy={!people && !failed}>
      <h2>
        {t("Project Contributors")} ({people?.length ?? knownCount ?? "–"})
      </h2>
      {failed ? (
        <p className="pj-lead">
          {t("GitHub did not send the list.")}{" "}
          <a href={`${REPO_URL}/graphs/contributors`}>
            {t("See it on GitHub")}
          </a>
        </p>
      ) : (
        <ul className="contributors-grid">
          {people
            ? people.map((c) => (
                <li key={c.id}>
                  <a
                    className="contributor-card ph-key"
                    href={c.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Image src={c.avatar_url} alt="" width={44} height={44} />
                    <span>
                      <b translate="no">{c.login}</b>
                      <small>
                        {c.contributions}{" "}
                        {c.contributions === 1 ? t("commit") : t("commits")}
                      </small>
                    </span>
                  </a>
                </li>
              ))
            : Array.from({ length: knownCount ?? FALLBACK_COUNT }, (_, i) => (
                <li key={i} className="contributor-card" aria-hidden="true">
                  <i />
                  <span>
                    <b>
                      <Bar width={`${6 + (i % 4)}ch`} />
                    </b>
                    <small>
                      <Bar width="9ch" />
                    </small>
                  </span>
                </li>
              ))}
        </ul>
      )}
    </section>
  );
}
