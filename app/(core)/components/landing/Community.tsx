"use client";
// Who makes PhysicsHub: the repository as a tree. The trunk is what is online;
// each branch is a real pull request that leaves it, is reviewed and comes back
// while the page scrolls. Their covers start moving once they are merged.

import Link from "next/link";
import { useCallback, useRef } from "react";
import { REPO_URL } from "../../constants/site.js";
import useRepoStats from "../../hooks/useRepoStats";
import AtomAvatar from "../account/AtomAvatar";
import Flag from "../Flag.jsx";
import { Glyph } from "../HeaderNav.jsx";
import type { LandingSim } from "./Landing";
import useLiveCovers from "./useLiveCovers";
import useScrollProgress, { lerp } from "./useScrollProgress";

const REASONS = [
  {
    href: "/simulations",
    glyph: "/simulations",
    title: /* i18n */ "Free for every class",
    body: /* i18n */ "No account and nothing to install: open a page and teach with it.",
  },
  {
    href: REPO_URL,
    glyph: "/contribute",
    title: /* i18n */ "Open to checking",
    body: /* i18n */ "Code, physics and texts are public under the MIT licence. Anyone can correct them.",
  },
  {
    href: "/simulations",
    glyph: "/about",
    title: /* i18n */ "Set-ups to share",
    body: /* i18n */ "Found an interesting case? Publish your values, and others open them with one click.",
  },
];

// Merged pull requests, oldest first: a simulation, or a language of the site.
const MERGED = [
  { pr: 295, by: "joaomenkdev-cloud", sim: "DoublePendulum" },
  { pr: 334, by: "czjzpz", sim: "PiCollisions" },
  { pr: 380, by: "wonganjatan", language: "id", name: "Bahasa Indonesia" },
  { pr: 395, by: "charlenenicer", sim: "RayTracing" },
  { pr: 408, by: "rayw-lab", sim: "CartPulley" },
];

const BRANCH = "M8 0C8 60 56 40 56 96V176C56 232 8 212 8 272";

const Branch = ({ name }: { name?: string }) => (
  <>
    <svg className="ld-branch" viewBox="0 0 80 272" aria-hidden="true">
      <path className="ld-branch__trunk" d="M8 0V272" />
      <path className="ld-branch__path" d={BRANCH} />
      <path className="ld-branch__done" pathLength="1" d="M8 0V272" />
      <path className="ld-branch__done" pathLength="1" d={BRANCH} />
      <circle className="ld-branch__fork" cx="8" cy="3" r="6" />
    </svg>
    <span className="ld-branch__who">
      <AtomAvatar name={name} />
    </span>
  </>
);

export default function Community({
  t,
  sims,
}: {
  t: (key: string) => string;
  sims: LandingSim[];
}) {
  const section = useRef<HTMLElement>(null);
  const { stars, contributors } = useRepoStats();
  useLiveCovers(section);

  const onProgress = useCallback(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const vh = window.innerHeight;
    section.current?.querySelectorAll<HTMLElement>(".ld-pr").forEach((li) => {
      const { top } = li.getBoundingClientRect();
      const p = still ? 1 : lerp(vh - top, 0.12 * vh, 0.62 * vh);
      li.style.setProperty("--p", p.toFixed(3));
      li.dataset.state = p < 0.35 ? "open" : p < 1 ? "review" : "live";
      li.querySelector("[data-cover]")?.toggleAttribute("data-paused", p < 1);
    });
  }, []);
  useScrollProgress(section, onProgress, false);

  return (
    <section ref={section} className="ld-community ld-wrap">
      <div className="ld-community__copy">
        <h2 className="ld-title">
          {t("Built in the open, by the people who use it")}
        </h2>
        <p className="ld-lead">
          {t(
            "PhysicsHub is an open-source educational project. Students, teachers and developers propose a change, others review it, and then it is online for everyone."
          )}
        </p>
        <ul className="ld-reasons">
          {REASONS.map(({ href, glyph, title, body }) => (
            <li key={title}>
              <Link href={href}>
                <Glyph of={glyph} />
                <span>
                  <b>{t(title)}</b>
                  <small>{t(body)}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <dl className="ld-numbers">
          <div>
            <dd>{contributors ?? "–"}</dd>
            <dt>{t("contributors")}</dt>
          </div>
          <div>
            <dd>{stars ?? "–"}</dd>
            <dt>{t("stars on GitHub")}</dt>
          </div>
        </dl>
      </div>

      <ol className="ld-tree">
        {MERGED.map(({ pr, by, sim, language, name }) => {
          const link = `/simulations/${sim}`;
          const found = sims.find((s) => s.link === link);
          return (
            <li key={pr} className="ld-pr" data-state="live">
              <Branch name={by} />
              <div className="ld-pr__card">
                {found ? (
                  <span
                    className="ld-pr__art"
                    data-cover={sim}
                    dangerouslySetInnerHTML={{ __html: found.cover }}
                  />
                ) : (
                  <span className="ld-pr__art ld-pr__art--flag">
                    <Flag code={language} />
                  </span>
                )}
                <div>
                  <h3>
                    {found ? (
                      <Link href={link}>{t(found.name)}</Link>
                    ) : (
                      <span lang={language}>{name}</span>
                    )}
                  </h3>
                  <p>
                    {t(
                      found ? "A new simulation" : "The site in a new language"
                    )}
                  </p>
                  <p>
                    <a
                      href={`${REPO_URL}/pull/${pr}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span className="notranslate">
                        @{by} · #{pr}
                      </span>
                    </a>
                  </p>
                  <p className="ld-pr__state">
                    <span data-when="open">{t("Proposed")}</span>
                    <span data-when="review">{t("In review")}</span>
                    <span data-when="live">{t("Online for everyone")}</span>
                  </p>
                </div>
              </div>
            </li>
          );
        })}
        <li className="ld-pr ld-pr--next">
          <Branch />
          <div className="ld-pr__card">
            <div>
              <h3>{t("The next branch can be yours")}</h3>
              <p>
                {t(
                  "Add a simulation, correct a formula, translate a page. The guide takes you from the idea to the pull request."
                )}
              </p>
              <Link href="/contribute" className="ph-btn ph-btn--ghost">
                {t("How to contribute")}
              </Link>
            </div>
          </div>
        </li>
      </ol>
    </section>
  );
}
