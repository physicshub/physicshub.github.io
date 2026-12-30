"use client";
// The guide for developers: run the project, choose what to work on, how it is
// built, the engine, the pull request, and who has already made one. Every kind
// of work is in the HTML: the choice only hides the rest.
import { useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDiscord, faGithub } from "@fortawesome/free-brands-svg-icons";
import { faMugHot } from "@fortawesome/free-solid-svg-icons";
import ContributorsSection from "../../../(core)/components/ContributorsSection.jsx";
import FaqSection from "../../../(core)/components/FaqSection.jsx";
import Flag from "../../../(core)/components/Flag.jsx";
import { Glyph } from "../../../(core)/components/HeaderNav.jsx";
import {
  DISCORD_URL,
  KOFI_URL,
  REPO_URL,
} from "../../../(core)/constants/site.js";
import { useFeedback } from "../../../(core)/context/FeedbackProvider";
import useTranslation from "../../../(core)/hooks/useTranslation.ts";
import { FAQ, SETUP } from "./content.js";

const ISSUE = {
  href: `${REPO_URL}/issues/new/choose`,
  label: /* i18n */ "Open an issue",
};
const guide = (skill) => ({
  href: file(`.claude/skills/${skill}/SKILL.md`),
  label: /* i18n */ "Read the guide",
});
const file = (path) => `${REPO_URL}/blob/main/${path}`;
const localeFile = (code, action = "edit") =>
  `${REPO_URL}/${action}/main/app/(core)/locales/${code}.json`;

const WAYS = [
  {
    id: "simulation",
    glyph: "/simulations",
    title: /* i18n */ "Build a simulation",
    needs: /* i18n */ "You need some JavaScript",
    steps: [
      {
        title: /* i18n */ "Choose what to show",
        body: /* i18n */ "One idea for each simulation. See what is missing, then open an issue, so that two people don't build the same one.",
        links: [
          { href: "/simulations", label: /* i18n */ "Browse simulations" },
          ISSUE,
        ],
      },
      {
        title: /* i18n */ "Create the files",
        body: /* i18n */ "The simulation, its inputs and its entry in the catalogue must use the same name.",
        code: `simulations/WaveTank.jsx
app/(core)/data/configs/WaveTank.js
app/(core)/data/chapters.js`,
      },
      {
        title: /* i18n */ "Build it on our engine",
        body: /* i18n */ "Forces, constraints, collisions and controls are ready to use. The guide lists them all, with the files to write.",
        links: [guide("new-simulation")],
      },
      {
        title: /* i18n */ "Check the physics",
        body: /* i18n */ "Compare it with a case you can solve by hand, and try the smallest and largest value of every input.",
      },
      {
        title: /* i18n */ "Draw its cover",
        body: /* i18n */ "The picture on the card is made with our own diagram library, where every mark has one meaning.",
        links: [guide("physics-diagram")],
      },
    ],
  },
  {
    id: "code",
    glyph: "/contribute",
    title: /* i18n */ "Improve the code",
    needs: /* i18n */ "You need React and CSS",
    steps: [
      {
        title: /* i18n */ "Pick an issue",
        body: /* i18n */ "Take one from the list or bring your own idea. Before a big change, open an issue, so that we can agree on it.",
        links: [
          {
            href: `${REPO_URL}/issues`,
            label: /* i18n */ "See the open issues",
          },
        ],
      },
      {
        title: /* i18n */ "Find the right place",
        body: /* i18n */ "CLAUDE.md is the map of the code: what each part does and the rules it follows. It is written for people too.",
        links: [
          { href: file("CLAUDE.md"), label: /* i18n */ "Open CLAUDE.md" },
        ],
      },
      {
        title: /* i18n */ "Use the parts we have",
        body: /* i18n */ "Buttons, cards, dialogs and colours already exist. DESIGN.md says which one to use and when.",
        links: [
          { href: file("DESIGN.md"), label: /* i18n */ "Open DESIGN.md" },
        ],
      },
    ],
  },
  {
    id: "article",
    glyph: "/blog",
    title: /* i18n */ "Write an article",
    needs: /* i18n */ "You need to know the topic well",
    steps: [
      {
        title: /* i18n */ "Choose a question",
        body: /* i18n */ "A good article answers one question that students ask, such as why the sky is blue.",
        links: [{ href: "/blog", label: /* i18n */ "See the articles" }],
      },
      {
        title: /* i18n */ "Answer it at once",
        body: /* i18n */ "Put the answer in the first lines, then explain it step by step. The guide shows the structure and the blocks you can use.",
        links: [guide("new-article")],
      },
      {
        title: /* i18n */ "Send it",
        body: /* i18n */ "Open a pull request with the article. If you have never used Git, ask for help on Discord.",
        links: [{ href: DISCORD_URL, label: /* i18n */ "Join our Discord" }],
      },
    ],
  },
  {
    id: "translation",
    glyph: "translate",
    title: /* i18n */ "Translate the site",
    needs: /* i18n */ "No code, only a GitHub account",
    steps: [
      {
        title: /* i18n */ "Choose a language",
        body: /* i18n */ "Each one opens its file on GitHub. If yours is not here, ask for it in an issue.",
        locales: true,
        links: [ISSUE],
      },
      {
        title: /* i18n */ "Write the translations",
        body: /* i18n */ "Each line has the English text on the left and the translation on the right: change only the right side. Copy the lines that are missing from the English file.",
        links: [
          {
            href: localeFile("en", "blob"),
            label: /* i18n */ "Open the English file",
          },
        ],
      },
      {
        title: /* i18n */ "Propose the change",
        body: /* i18n */ "Press the green button. GitHub makes your own copy of the project and guides you to the pull request.",
      },
    ],
  },
];

const FOLDERS = [
  {
    path: "simulations",
    what: /* i18n */ "One file for each simulation",
  },
  {
    path: "app/(core)/engine",
    what: /* i18n */ "The physics: bodies, forces, constraints and collisions",
  },
  {
    path: "app/(core)/data",
    what: /* i18n */ "The catalogue, the inputs, the formulas and the articles",
  },
  {
    path: "app/(core)/components",
    what: /* i18n */ "The parts that the pages share",
  },
  {
    path: "app/(core)/diagrams",
    what: /* i18n */ "The drawings on the covers",
  },
  {
    path: "app/(core)/locales",
    what: /* i18n */ "The translations",
  },
  {
    path: "app/(pages)",
    what: /* i18n */ "The pages of the site",
  },
];

const PENDULUM = `build({ world, inputs, bounds }) {
  const pivot = world.addAnchor(bounds.width / 2, bounds.height * 0.9);
  const bob = world.addBody({ mass: () => inputs.mass, at: [2, 1] });

  world.add(
    Gravity({ g: () => inputs.gravity }),
    Distance(bob, pivot, () => inputs.length)
  );
}`;

const BEFORE = [
  {
    title: /* i18n */ "Format and check",
    body: /* i18n */ "The same checks run on GitHub, and all must pass.",
    code: `npm run format
npm run lint
npm run check:physics`,
  },
  {
    title: /* i18n */ "Write a clear title",
    body: /* i18n */ "It becomes a line of the changelog. Start with feat:, fix: or docs:.",
    code: "feat: add a wave tank simulation",
  },
  {
    title: /* i18n */ "Show what changes",
    body: /* i18n */ "Add screenshots if you change the interface, and a short clip for a simulation.",
  },
  {
    title: /* i18n */ "Leave the version alone",
    body: /* i18n */ "The number in package.json changes by itself at every release.",
  },
];

const AFTER = [
  {
    title: /* i18n */ "Proposed",
    body: /* i18n */ "Your pull request is public. Automatic checks look at the style of the code.",
  },
  {
    title: /* i18n */ "In review",
    body: /* i18n */ "A maintainer reads it, tries it and may ask you for changes.",
  },
  {
    title: /* i18n */ "Online for everyone",
    body: /* i18n */ "It goes online with the next release. Your name joins the list below, and you get a role on Discord.",
  },
];

const StepLink = ({ href, children }) =>
  href.startsWith("/") ? (
    <Link href={href}>{children}</Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );

function Locales({ t, locales }) {
  return (
    <ul className="pj-locales">
      {locales.map(({ code, name, missing, done }) => (
        <li key={code}>
          <a
            className="ph-key"
            href={localeFile(code)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Flag code={code} />
            <span>
              <b className="notranslate">{name}</b>
              <small>
                {missing ? `${missing} ${t("lines missing")}` : t("Complete")}
              </small>
              <i style={{ "--done": `${done}%` }} />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const Code = ({ children }) => (
  <pre className="notranslate" tabIndex={0}>
    <code>{children}</code>
  </pre>
);

function Steps({ t, steps, locales }) {
  return (
    <ol className="pj-steps">
      {steps.map((step) => (
        <li key={step.title}>
          <h3>{t(step.title)}</h3>
          <p>{t(step.body)}</p>
          {step.code ? <Code>{step.code}</Code> : null}
          {step.locales ? <Locales t={t} locales={locales} /> : null}
          {step.links ? (
            <div className="pj-links">
              {step.links.map(({ href, label }) => (
                <StepLink key={href} href={href}>
                  {t(label)}
                </StepLink>
              ))}
            </div>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

export default function Contribute({ locales }) {
  const { t, meta } = useTranslation();
  const { openFeedback } = useFeedback();
  const [chosen, setChosen] = useState(WAYS[0].id);

  return (
    <div className={`pj ${meta?.completed ? "notranslate" : ""}`.trim()}>
      <header>
        <h1>{t("Contribute to PhysicsHub")}</h1>
        <p className="pj-lead">
          {t(
            "PhysicsHub is an open-source physics project written in JavaScript. This is the guide for developers: how to run it, what you can work on, how it is built, and how your code gets online."
          )}
        </p>
        <div className="ld-actions">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ph-btn ph-btn--primary"
          >
            <FontAwesomeIcon icon={faGithub} aria-hidden="true" />
            {t("Open the repository")}
          </a>
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ph-btn ph-btn--ghost"
          >
            <FontAwesomeIcon icon={faDiscord} aria-hidden="true" />
            {t("Join our Discord")}
          </a>
        </div>
      </header>

      <section>
        <h2>{t("How do you run PhysicsHub on your computer?")}</h2>
        <Steps t={t} steps={SETUP} />
      </section>

      <section>
        <h2>{t("What can you work on?")}</h2>
        <div className="pj-ways">
          {WAYS.map(({ id, glyph, title, needs }) => (
            <button
              key={id}
              type="button"
              className="ph-key"
              aria-pressed={chosen === id}
              aria-controls={`way-${id}`}
              onClick={() => setChosen(id)}
            >
              <Glyph of={glyph} />
              <b>{t(title)}</b>
              <small>{t(needs)}</small>
            </button>
          ))}
        </div>
        {WAYS.map(({ id, steps }) => (
          <div key={id} id={`way-${id}`} hidden={chosen !== id}>
            <Steps t={t} steps={steps} locales={locales} />
          </div>
        ))}
      </section>

      <section>
        <h2>{t("How is the project built?")}</h2>
        <p className="pj-lead">
          {t(
            "Next.js and React make the pages, p5.js draws the simulations, Tailwind CSS helps with the style. The site is exported as static files to GitHub Pages."
          )}
        </p>
        <dl className="pj-rows pj-rows--code">
          {FOLDERS.map(({ path, what }) => (
            <div key={path}>
              <dt className="notranslate">
                <StepLink href={`${REPO_URL}/tree/main/${path}`}>
                  {path}/
                </StepLink>
              </dt>
              <dd>{t(what)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>{t("The physics engine")}</h2>
        <p className="pj-lead">
          {t(
            "A world holds the bodies; forces and constraints act on them. You describe the set-up and the engine calculates the motion. This is a pendulum:"
          )}
        </p>
        <div className="pj-steps">
          <Code>{PENDULUM}</Code>
        </div>
        <div className="pj-links">
          <StepLink href={file("simulations/SimplePendulum.jsx")}>
            {t("See the whole file")}
          </StepLink>
          <StepLink href={guide("new-simulation").href}>
            {t("Read the guide")}
          </StepLink>
        </div>
      </section>

      <section>
        <h2>{t("Before you open the pull request")}</h2>
        <div className="pj-columns pj-before">
          {BEFORE.map(({ title, body, code }) => (
            <div key={title}>
              <h3>{t(title)}</h3>
              <p>{t(body)}</p>
              {code ? <Code>{code}</Code> : null}
            </div>
          ))}
        </div>
        <div className="pj-links">
          <StepLink href={file("CONTRIBUTING.md")}>
            {t("Read all the rules in CONTRIBUTING.md")}
          </StepLink>
        </div>
      </section>

      <section>
        <h2>{t("What happens to your proposal")}</h2>
        <ol className="pj-steps pj-steps--row">
          {AFTER.map(({ title, body }) => (
            <li key={title}>
              <h3>{t(title)}</h3>
              <p>{t(body)}</p>
            </li>
          ))}
        </ol>
      </section>

      <ContributorsSection />

      <FaqSection items={FAQ} />

      <section>
        <h2>{t("Not a developer?")}</h2>
        <p className="pj-lead">
          {t(
            "Your eye helps as much as code. Report what is wrong or not clear: we read everything."
          )}
        </p>
        <div className="ld-actions">
          <button
            type="button"
            className="ph-btn ph-btn--ghost"
            onClick={openFeedback}
          >
            {t("Send feedback")}
          </button>
          <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ph-btn ph-btn--ghost"
          >
            <FontAwesomeIcon icon={faMugHot} aria-hidden="true" />
            {t("Support us on Ko-fi")}
          </a>
        </div>
      </section>
    </div>
  );
}
