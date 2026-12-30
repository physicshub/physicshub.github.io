"use client";
// The way out of every page: the sections again, the reader's own school years
// (useCurriculum), the project and where its people are.

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDiscord, faXTwitter } from "@fortawesome/free-brands-svg-icons";
import { faMugHot } from "@fortawesome/free-solid-svg-icons";
import BackToTopButton from "./BackToTop";
import GitHubStars from "./GitHubStars.jsx";
import { Glyph, PROJECT, SECTIONS } from "./HeaderNav.jsx";
import { Logo } from "./Logo";
import { DISCORD_URL, KOFI_URL, REPO_URL } from "../constants/site.js";
import { useFeedback } from "../context/FeedbackProvider";
import { reopenAnalyticsQuestion } from "../hooks/useAnalyticsConsent";
import useCurriculum from "../hooks/useCurriculum.ts";
import useTranslation from "../hooks/useTranslation";

const SOCIALS = [
  { name: "Discord", icon: faDiscord, href: DISCORD_URL },
  { name: "X", icon: faXTwitter, href: "https://x.com/mattqdev" },
];

export default function Footer() {
  const { openFeedback } = useFeedback();
  const { stages } = useCurriculum();
  const { t, meta } = useTranslation();
  const version = process.env.NEXT_PUBLIC_APP_VERSION;

  return (
    <footer className={`footer ${meta?.completed ? "notranslate" : ""}`.trim()}>
      <div className="footer-top">
        <div>
          <Logo />
          <p>
            {t(
              "Free, open-source physics simulations, with the theory behind them."
            )}
          </p>
        </div>
        <div className="footer-people">
          <GitHubStars />
          {SOCIALS.map(({ name, icon, href }) => (
            <a
              key={name}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social ph-key"
              aria-label={name}
            >
              <FontAwesomeIcon icon={icon} aria-hidden="true" />
            </a>
          ))}
          <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ph-btn ph-btn--ghost ph-btn--sm"
          >
            <FontAwesomeIcon icon={faMugHot} aria-hidden="true" />
            {t("Support us on Ko-fi")}
          </a>
        </div>
      </div>
      <div className="footer-content">
        <nav aria-label={t("Learn")}>
          <h2>{t("Learn")}</h2>
          {SECTIONS.map(({ href, label }) => (
            <Link key={href} href={href}>
              <Glyph of={href} />
              {t(label)}
            </Link>
          ))}
        </nav>
        <nav aria-label={t("Project")}>
          <h2>{t("Project")}</h2>
          {PROJECT.map(({ href, label }) => (
            <Link key={href} href={href}>
              <Glyph of={href} />
              {t(label)}
            </Link>
          ))}
        </nav>
        <nav aria-label={t("Simulations by school level")}>
          <h2>{t("Simulations by school level")}</h2>
          {stages
            .filter(({ band }) => band !== "tool" && band !== "elementary")
            .map(({ id, name, color }) => (
              <Link key={id} href={`/simulations?levels=${id}`}>
                <i className="footer-step" data-color={color} />
                {t(name)}
              </Link>
            ))}
        </nav>
        <div>
          <h2>{t("What do you think?")}</h2>
          <p>
            {t(
              "Ideas, suggestions, mistakes or any other thought: we read everything."
            )}
          </p>
          <button
            type="button"
            className="ph-btn ph-btn--ghost"
            onClick={openFeedback}
          >
            {t("Send feedback")}
          </button>
        </div>
      </div>
      <div className="footer-bottom">
        <p>
          &copy; {new Date().getFullYear()}{" "}
          <a href="https://github.com/mattqdev">@mattqdev</a>.{" "}
          {t("Released under the")}{" "}
          <a href="https://opensource.org/licenses/MIT">{t("MIT License")}</a>.{" "}
          {t("Credits to")} <a href="https://p5js.org/">p5.js</a> {t("and")}{" "}
          <a href="https://natureofcode.com/">Nature of Code</a>{" "}
          {t("for some simulations concepts.")}
        </p>
        <p>
          <Link href="/privacy">{t("Privacy Policy")}</Link>
          <button type="button" onClick={reopenAnalyticsQuestion}>
            {t("Cookies")}
          </button>
          {version ? <a href={`${REPO_URL}/releases`}>v{version}</a> : null}
        </p>
      </div>
      <BackToTopButton />
    </footer>
  );
}
