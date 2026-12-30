"use client";
// For the people who use the site: our mission, what we do and who we are.
// How the project is built belongs to /contribute.
import Link from "next/link";
import Cover from "../../../(core)/components/Cover.jsx";
import FaqSection from "../../../(core)/components/FaqSection.jsx";
import Flag from "../../../(core)/components/Flag.jsx";
import { DISCORD_URL } from "../../../(core)/constants/site.js";
import { useFeedback } from "../../../(core)/context/FeedbackProvider";
import { CURRICULA } from "../../../(core)/data/curricula.js";
import useRepoStats from "../../../(core)/hooks/useRepoStats.ts";
import useTranslation from "../../../(core)/hooks/useTranslation.ts";
import { FAQ } from "./content.js";

const PROMISES = [
  {
    title: /* i18n */ "Always free",
    body: /* i18n */ "No ads and no subscription. You need no account to use a simulation.",
  },
  {
    title: /* i18n */ "Easy to open",
    body: /* i18n */ "It works in the browser, at school and at home, with nothing to install.",
  },
  {
    title: /* i18n */ "Made for understanding",
    body: /* i18n */ "Next to every simulation you find its formulas and an explanation in plain words.",
  },
];

export default function About({ counts, formula, topics }) {
  const { t, meta } = useTranslation();
  const { openFeedback } = useFeedback();
  const { stars, contributors } = useRepoStats();

  const work = [
    {
      href: "/simulations",
      picture: <Cover name="SimplePendulum" title="Simple Pendulum" />,
      title: `${counts.simulations} ${t("simulations")}`,
      body: t(
        "Experiments on motion, forces, oscillations, light and circuits. You change the values and the physics responds."
      ),
      link: t("Browse simulations"),
    },
    {
      href: "/formulas",
      picture: (
        <div
          className="pj-formula notranslate"
          dangerouslySetInnerHTML={{ __html: formula }}
        />
      ),
      title: `${counts.formulas} ${t("formulas")}`,
      body: t(
        "The laws behind the simulations, each with its symbols, its units and the cases where it holds."
      ),
      link: t("See the formulas"),
    },
    {
      href: "/blog",
      picture: <Cover name="ThreeBody" title="Three-Body Problem" />,
      title: `${counts.articles} ${t("articles")}`,
      body: t(
        "Clear answers to the questions physics raises, from why the sky is blue to how three bodies move in space."
      ),
      link: t("See the articles"),
    },
  ];

  return (
    <div className={`pj ${meta?.completed ? "notranslate" : ""}`.trim()}>
      <header>
        <h1>{t("About PhysicsHub: free physics simulations you can try")}</h1>
        <p className="pj-lead">
          {t(
            "PhysicsHub is a free, open-source website for learning physics, with interactive simulations, formulas and articles. You change a value, watch what happens, and read the theory that explains it."
          )}
        </p>
      </header>

      <section>
        <h2>{t("Our mission")}</h2>
        <p className="pj-mission">
          {t(
            "Help every student understand physics by seeing it happen, wherever they study and whatever they can spend."
          )}
        </p>
        <div className="pj-columns">
          {PROMISES.map(({ title, body }) => (
            <div key={title}>
              <h3>{t(title)}</h3>
              <p>{t(body)}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>{t("Why learn physics with simulations?")}</h2>
        <div className="pj-prose">
          <p>
            {t(
              "Physics is about things that move, but most people meet it as still pictures and formulas on a page. It is easy to learn a formula by heart without ever seeing what it describes."
            )}
          </p>
          <p>
            {t(
              "In a simulation you can ask your own questions. Make a pendulum longer, and it swings more slowly. Make its bob heavier, and the time of a swing stays the same. You see the motion, read the numbers and compare them with the formula, and the formula starts to mean something."
            )}
          </p>
          <p>
            {t(
              "Good software for this already exists, but it often costs money, has to be installed or is hard to use. We think that a curious student should need only a browser."
            )}
          </p>
        </div>
      </section>

      <section>
        <h2>{t("What we do")}</h2>
        <div className="pj-columns">
          {work.map(({ href, picture, title, body, link }) => (
            <article key={href} className="pj-work">
              {picture}
              <h3>{title}</h3>
              <p>{body}</p>
              <Link href={href}>{link}</Link>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2>{t("What can you learn on PhysicsHub?")}</h2>
        <dl className="pj-rows">
          {topics.map(({ name, desc, sims }) => (
            <div key={name}>
              <dt>{t(name)}</dt>
              <dd>
                <p>{t(desc)}</p>
                <p className="pj-links">
                  {sims.map((sim) => (
                    <Link key={sim.link} href={sim.link}>
                      {t(sim.name)}
                    </Link>
                  ))}
                </p>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>{t("How do we keep the physics correct?")}</h2>
        <div className="pj-prose">
          <p>
            {t(
              "Our simulations are not animations made by hand. A physics engine that we wrote calculates the motion from the forces, in the units you use at school: metres, seconds, kilograms and newtons."
            )}
          </p>
          <p>
            {t(
              "Each formula has a card that says what its symbols mean and when it holds."
            )}{" "}
            {t(
              "The code and the texts are public, so teachers, students and developers can check them and correct our mistakes."
            )}
          </p>
        </div>
      </section>

      <section>
        <h2>{t("For teachers too")}</h2>
        <div className="pj-columns">
          <div>
            <h3>{t("In the years of your school")}</h3>
            <p>
              {t(
                "Choose your country in the settings, and every simulation shows the school years it is for."
              )}
            </p>
            <div className="pj-flags" aria-hidden="true">
              {Object.keys(CURRICULA).map((id) => (
                <Flag key={id} code={id} />
              ))}
            </div>
          </div>
          <div>
            <h3>{t("Ready for your lesson")}</h3>
            <p>
              {t(
                "Prepare a simulation with your values and send the link to the class, or put it inside your own page."
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="pj-people">
        <div>
          <h2>{t("Who we are")}</h2>
          <p className="pj-lead">
            {t(
              "We are not a company. We are students, teachers and developers who build PhysicsHub together, in the open."
            )}
          </p>
          <p className="pj-lead">
            <a href="https://github.com/mattqdev">@mattqdev</a>{" "}
            {t(
              "started the project and looks after it. Everyone else joined by proposing something: a simulation, an article, a translation, a correction."
            )}
          </p>
          <div className="pj-links">
            <Link href="/contribute#contributors">
              {t("See everyone who helped")}
            </Link>
            <Link href="/contribute">{t("How to contribute")}</Link>
          </div>
        </div>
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
      </section>

      <FaqSection items={FAQ} />

      <section>
        <h2>{t("Talk to us")}</h2>
        <p className="pj-lead">
          {t(
            "Tell us what is missing, what is not clear or what you would like to see. You don't need to know how to code."
          )}
        </p>
        <div className="ld-actions">
          <button
            type="button"
            className="ph-btn ph-btn--primary"
            onClick={openFeedback}
          >
            {t("Send feedback")}
          </button>
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ph-btn ph-btn--ghost"
          >
            {t("Join our Discord")}
          </a>
        </div>
      </section>
    </div>
  );
}
