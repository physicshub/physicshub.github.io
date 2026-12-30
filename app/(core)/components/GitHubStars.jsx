"use client";
// The way to the repository: open source, and how many people starred it.

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGithub } from "@fortawesome/free-brands-svg-icons";
import { faStar } from "@fortawesome/free-solid-svg-icons";
import useTranslation from "../hooks/useTranslation.ts";
import useRepoStats from "../hooks/useRepoStats.ts";
import { REPO_URL } from "../constants/site.js";

export default function GitHubStars() {
  const { t } = useTranslation();
  const { stars } = useRepoStats();
  return (
    <a
      className="ph-key gh-stars"
      href={REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      title={t("Star the repo")}
    >
      <FontAwesomeIcon icon={faGithub} aria-hidden="true" />
      <span className="gh-stars__text">
        <b>
          <FontAwesomeIcon icon={faStar} aria-hidden="true" />
          {/* Its room is reserved: the number arrives after the first paint. */}
          <span className="gh-stars__count">{stars}</span>
          <span className="gh-stars__unit">{t("stars")}</span>
        </b>
        <small>{t("Open source")}</small>
      </span>
    </a>
  );
}
