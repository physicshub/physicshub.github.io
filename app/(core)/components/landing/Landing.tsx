"use client";
// The homepage. Everything that moves is physics computed in scenes.js; the
// text is server-rendered and readable without JavaScript. page.jsx passes the
// drawings and the formula as ready HTML, so covers.js and KaTeX stay out of
// the client bundle.

import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faPlus } from "@fortawesome/free-solid-svg-icons";
import { faDiscord, faGithub } from "@fortawesome/free-brands-svg-icons";
import { DISCORD_URL, REPO_URL } from "../../constants/site.js";
import chapters from "../../data/chapters.js";
import { getPlacement } from "../../data/curricula.js";
import { Glyph } from "../HeaderNav.jsx";
import useCurriculum from "../../hooks/useCurriculum";
import useTranslation from "../../hooks/useTranslation";
import { backdrop } from "./backdrop.js";
import { perpetual } from "./scenes.js";
import { LIMITS, START, launch, launchAt } from "./launch.js";
import { WORLDS, toybox } from "./toybox.js";
import Community from "./Community";
import School from "./School";
import useLiveCovers from "./useLiveCovers";
import useScrollProgress, { lerp } from "./useScrollProgress";

export interface LandingSim {
  name: string;
  link: string;
  cover: string;
}

type T = (key: string) => string;

export default function Landing({
  sims,
  counts,
  formula,
}: {
  sims: LandingSim[];
  counts: Counts;
  formula: string;
}) {
  const { t, meta } = useTranslation();
  const root = useRef<HTMLDivElement>(null);
  const neon = useRef<HTMLCanvasElement>(null);
  useEffect(() => backdrop(neon.current, root.current), []);
  return (
    <div
      ref={root}
      className={`ld ${meta?.completed ? "notranslate" : ""}`.trim()}
    >
      <canvas ref={neon} className="ld-backdrop" aria-hidden="true" />
      <Hero t={t} counts={counts} />
      <Story t={t} formula={formula} />
      <Wall t={t} sims={sims} />
      <Community t={t} sims={sims} />
      <School t={t} sims={sims} />
      <Finale t={t} />
    </div>
  );
}

/* --- Hero ------------------------------------------------------------------ */

/** One span per letter, so each can be pressed; words never break in two. */
const Letters = ({ text }: { text: string }) =>
  text.split(" ").map((word, w) => (
    <Fragment key={w}>
      {w ? " " : null}
      <span className="ld-hero__word">
        {[...word].map((letter, i) => (
          <span key={i} data-letter="">
            {letter}
          </span>
        ))}
      </span>
    </Fragment>
  ));

/** A section of the site, as a key inside the sentence. */
const Key = ({
  href,
  label,
  n,
}: {
  href: string;
  label: string;
  n: number;
}) => (
  <Link href={href} className="ph-key ld-key">
    <Glyph of={href} />
    <b>{n}</b> {label}
  </Link>
);

interface Counts {
  sims: number;
  formulas: number;
  articles: number;
}

function Hero({ t, counts }: { t: T; counts: Counts }) {
  const hero = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const block = useRef<HTMLDivElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof toybox> | null>(null);
  const [world, setWorld] = useState("earth");
  const lines = [t("Physics you can"), t("play with")];
  const heading = lines.join(" ");

  useEffect(() => {
    const s = toybox(canvas.current, {
      hero: hero.current,
      title: title.current,
      block: block.current,
      floor: floor.current,
    });
    scene.current = s;
    return () => s.destroy();
  }, []);
  // Another language, other letters to land on.
  useEffect(() => scene.current?.measure(), [heading]);

  return (
    <section ref={hero} className="ld-hero">
      <p className="ld-hero__hint">
        {t("Grab anything and throw it. Then change the gravity.")}
      </p>
      <div className="ld-hero__copy">
        <h1 ref={title} className="ld-hero__title notranslate">
          <span className="sr-only">{heading}</span>
          {lines.map((text, i) => (
            <span key={i} className="ld-hero__line" aria-hidden="true">
              <Letters text={text} />
            </span>
          ))}
        </h1>
        <div ref={block} className="ld-hero__block">
          <p className="ld-hero__pitch">
            {t("Play with")}{" "}
            <span className="ld-hero__word">
              <Key
                href="/simulations"
                label={t("simulations")}
                n={counts.sims}
              />
              ,
            </span>{" "}
            {t("look up")}{" "}
            <Key href="/formulas" label={t("formulas")} n={counts.formulas} />{" "}
            {t("and read")}{" "}
            <Key href="/blog" label={t("articles")} n={counts.articles} />
          </p>
          <p className="ld-hero__free">
            {t("Free, open source, no account needed.")}
          </p>
          <div className="ld-actions">
            <Link
              href="/simulations"
              className="ph-btn ph-btn--primary main-btn"
            >
              {t("Browse simulations")}
              <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
            </Link>
            <a href="#how" className="ph-btn ph-btn--ghost main-btn">
              {t("See how it works")}
            </a>
          </div>
        </div>
      </div>
      <canvas ref={canvas} className="ld-hero__canvas" aria-hidden="true" />
      <div ref={floor} className="ld-floor">
        <div className="ld-worlds" role="group" aria-label={t("Gravity")}>
          {WORLDS.map(({ id, name, g }) => (
            <button
              key={id}
              type="button"
              className="ph-key ld-world"
              aria-pressed={world === id}
              onClick={() => {
                setWorld(id);
                scene.current?.setGravity(g);
              }}
            >
              <WorldIcon id={id} />
              <b>{t(name)}</b>
              <small className="notranslate">
                {g} <abbr title="m/s²">m/s²</abbr>
              </small>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="ph-btn ph-btn--ghost"
          onClick={() => scene.current?.drop()}
        >
          <FontAwesomeIcon icon={faPlus} aria-hidden="true" />
          {t("Drop another")}
        </button>
      </div>
    </section>
  );
}

/** The five places you can play in, drawn like the toys. */
function WorldIcon({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      {id === "space" ? (
        <g fill="#f7c65b">
          <path d="M15 3q1.5 9 10 10.5-8.5 1.5-10 10.5-1.5-9-10-10.500Q13.5 12 15 3Z" />
          <circle cx="25" cy="24" r="2.5" />
          <circle cx="25.5" cy="6.5" r="1.7" />
        </g>
      ) : (
        <>
          <circle cx="16" cy="16" r="13" fill={WORLD_FILL[id]} />
          {id === "moon" ? (
            <g fill="#a9b3c8">
              <circle cx="11" cy="12" r="3.5" />
              <circle cx="21" cy="17" r="2.5" />
              <circle cx="14" cy="22" r="2" />
            </g>
          ) : null}
          {id === "mars" ? (
            <g fill="#c9502c">
              <path d="M4 12.500q7 3 12 0t10.5 0a13 13 0 0 1 2 4q-7-2-12 1T3 17a13 13 0 0 1 1-4.500Z" />
              <circle cx="19" cy="23" r="2" />
            </g>
          ) : null}
          {id === "earth" ? (
            <path
              fill="#54cf72"
              d="M4.5 10C7 4.5 14 2.5 17 4.500s-1 5-4 6 0 5-4 5-4-3-4.5-5.500Zm13 7c3-3 9-2 11 1-1 5-5 9-8 9.5-3-2-5-8-3-10.500Z"
            />
          ) : null}
          {id === "jupiter" ? (
            <g fill="#c98a5a">
              <path d="M4.8 9.300h22.400a13 13 0 0 1 1.3 3.200H3.500a13 13 0 0 1 1.3-3.200Z" />
              <path d="M3.4 19h25.200a13 13 0 0 1-1.2 3.200H4.600A13 13 0 0 1 3.4 19Z" />
              <ellipse cx="20.5" cy="20.6" rx="4" ry="2.7" fill="#e2563c" />
            </g>
          ) : null}
          <path
            d="M29 16a13 13 0 0 1-26 0 13 11 0 0 0 26 0Z"
            fill="#0a0e28"
            opacity="0.2"
          />
        </>
      )}
    </svg>
  );
}

const WORLD_FILL: Record<string, string> = {
  moon: "#cfd6e4",
  mars: "#f07a4b",
  earth: "#3aa0ff",
  jupiter: "#f3d3a4",
};

/* --- How it works: inputs, motion, data, formula ----------------------------- */

const STEPS = [
  {
    title: /* i18n */ "Change an input",
    body: /* i18n */ "Every simulation has its real variables next to it. Angle, speed, gravity: change one while it runs, and the motion changes with it.",
  },
  {
    title: /* i18n */ "Read the data live",
    body: /* i18n */ "Every instant of the motion becomes a number and a point on a graph. Distance, height and speed are plotted while the body moves.",
  },
  {
    title: /* i18n */ "See the formula at work",
    body: /* i18n */ "The same values go into the formula you study, and the result is the distance you see. Double v₀ and it goes four times as far. Double g and it goes half as far.",
  },
  {
    title: /* i18n */ "Understand why",
    body: /* i18n */ "Try every angle and plot where it lands: the curve is sin 2θ. That is why 45° goes furthest, and why two angles that add up to 90° land in the same place.",
  },
];

type InputKey = "speed" | "angle" | "g";
type Launch = Record<InputKey | "flight", number>;

const INPUTS: { key: InputKey; label: string; symbol: string; unit: string }[] =
  [
    { key: "speed", label: /* i18n */ "Speed", symbol: "v", unit: " m/s" },
    { key: "angle", label: /* i18n */ "Launch angle", symbol: "θ", unit: "°" },
    { key: "g", label: /* i18n */ "Gravity", symbol: "g", unit: " m/s²" },
  ];

// The launch the third step starts from: half the speed of the one before it.
const BASE = { speed: 7, angle: 60, g: 3.7 };

/** What the page shows at every point of the scroll: a quarter for each step. */
function storyAt(p: number) {
  const mix = (a: number, b: number, from: number, to: number) =>
    a + (b - a) * lerp(p, from, to);
  const base = {
    flight: 1, top: 0, bottom: 0, reach: 0, play: false, detail: false,
    base: null as typeof BASE | null, sweep: 0, wide: 0,
    step: 0, filled: 4, active: "" as InputKey | "",
  }; // prettier-ignore
  if (p < 0.25) {
    return {
      ...base,
      angle: mix(START.angle, 60, 0.01, 0.07),
      speed: mix(START.speed, 14, 0.08, 0.14),
      g: mix(START.g, 3.7, 0.15, 0.22),
      reach: 7.5,
      play: true,
      bottom: mix(0.06, 0.44, 0.22, 0.25),
      active: (p < 0.075 ? "angle" : p < 0.145 ? "speed" : "g") as InputKey,
    };
  }
  if (p < 0.5) {
    return {
      ...base,
      step: 1,
      angle: 60,
      speed: 14,
      g: 3.7,
      flight: lerp(p, 0.265, 0.46),
      detail: true,
      top: mix(0, 0.4, 0.47, 0.5),
      bottom: mix(0.44, 0.14, 0.47, 0.5),
    };
  }
  if (p < 0.75) {
    // One value at a time goes into the formula, then the result comes out.
    const filled = [0.55, 0.57, 0.59, 0.61].filter((at) => p >= at).length;
    const keys: (InputKey | "")[] = ["speed", "speed", "angle", "g", ""];
    return {
      ...base,
      step: 2,
      angle: 60,
      speed: p < 0.6 ? mix(14, 7, 0.5, 0.54) : mix(7, 14, 0.625, 0.67),
      g: mix(3.7, 7.4, 0.69, 0.725),
      reach: 48.2, // 14 m/s at 3.7 m/s²: the scale stays put, so lengths compare
      base: p >= 0.61 ? BASE : null,
      top: mix(0.4, 0, 0.735, 0.75),
      bottom: mix(0.14, 0.48, 0.735, 0.75),
      filled,
      active: p < 0.62 ? keys[filled] : p < 0.68 ? "speed" : ("g" as const),
    };
  }
  const { min, max } = LIMITS.angle;
  const sweep = mix(min, max, 0.79, 0.9);
  return {
    ...base,
    step: 3,
    angle:
      p < 0.785
        ? mix(60, min, 0.75, 0.78)
        : p < 0.905
          ? sweep
          : mix(max, 45, 0.91, 0.98),
    speed: 14,
    g: 7.4,
    reach: mix(48.2, 0, 0.75, 0.78),
    bottom: 0.48,
    wide: lerp(p, 0.75, 0.78),
    sweep: p < 0.785 ? 0 : sweep,
    active: "angle" as const,
  };
}

/** A quantity against time, drawn up to now. */
function Graph({ points }: { points: [number, number][] }) {
  const d = points
    .map(([x, y]) => `${(x * 100).toFixed(2)} ${(100 - y * 100).toFixed(2)}`)
    .join("L");
  const last = d.slice(d.lastIndexOf("L") + 1);
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path className="ld-graph__axes" d="M0 0V100H100" />
      <path className="ld-graph__line" d={`M${d}`} />
      <path className="ld-graph__now" d={`M${last}h0.01`} />
    </svg>
  );
}

/** Scrolling moves the inputs; the drawing, the data and the formula follow. */
function Story({ t, formula }: { t: T; formula: string }) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof launch> | null>(null);
  const [step, setStep] = useState(0);
  const [active, setActive] = useState<InputKey | "">("angle");
  const [filled, setFilled] = useState(4);
  const [inputs, setInputs] = useState<Launch>(START);

  useEffect(() => {
    const s = launch(canvas.current);
    scene.current = s;
    return () => s.destroy();
  }, []);

  const onProgress = useCallback((p: number) => {
    // Without motion there is no pinning either: the last frame says it all.
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const {
      step: n,
      active: key,
      filled: count,
      ...state
    } = storyAt(still ? 1 : p);
    const { speed, angle, g, flight } = state;
    scene.current?.set(state);
    bar.current?.style.setProperty("--p", String(still ? 1 : p));
    setStep(n);
    setActive(key);
    setFilled(count);
    setInputs({ speed, angle: Math.round(angle), g, flight });
  }, []);
  useScrollProgress(section, onProgress, true);

  const now = launchAt(inputs);
  // KaTeX drew the formula on the server; only its numbers change.
  useEffect(() => {
    const put = (name: string, value: string) => {
      const el = live.current?.querySelector(`.ld-n-${name}`);
      if (el) el.textContent = value;
    };
    put("speed", inputs.speed.toFixed(1));
    put("angle", String(inputs.angle));
    put("g", inputs.g.toFixed(1));
    put("range", now.range.toFixed(1));
  }, [inputs, now.range]);

  const change = (key: InputKey, value: number) => {
    setActive(key);
    setInputs((old) => ({ ...old, [key]: value }));
    scene.current?.set({ [key]: value });
  };

  // The graphs share the time axis: the whole flight.
  const peak = { x: now.range, y: now.top, v: inputs.speed };
  const past = Array.from({ length: 41 }, (_, i) =>
    launchAt({ ...inputs, flight: (inputs.flight * i) / 40 })
  );
  const graph = (key: "x" | "y" | "v") =>
    past.map((q): [number, number] => [q.t / now.total, q[key] / peak[key]]);
  const data = [
    { label: t("Distance"), value: now.x, unit: "m", points: graph("x") },
    { label: t("Height"), value: now.y, unit: "m", points: graph("y") },
    { label: t("Speed"), value: now.v, unit: "m/s", points: graph("v") },
  ];

  return (
    <section
      ref={section}
      id="how"
      className="ld-story"
      aria-label={t("How it works")}
    >
      <div className="ld-story__pin" data-step={step}>
        <div className="ld-story__text">
          <div ref={bar} className="ld-story__bar" aria-hidden="true">
            {STEPS.map((s) => (
              <i key={s.title} />
            ))}
          </div>
          <ol className="ld-story__steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className={i === step ? "is-on" : undefined}>
                <h2 className="ld-title">{t(s.title)}</h2>
                <p className="ld-lead">{t(s.body)}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="ld-story__inputs">
          {INPUTS.map(({ key, label, symbol, unit }) => {
            const { min, max, step: by } = LIMITS[key];
            const value = inputs[key];
            return (
              <div
                key={key}
                className="ld-input"
                data-key={key}
                data-on={active === key || undefined}
              >
                <label htmlFor={`ld-${key}`}>
                  <span>{t(label)}</span>{" "}
                  <i className="notranslate">
                    {symbol}
                    {key === "speed" ? <sub>0</sub> : null}
                  </i>
                </label>
                <output htmlFor={`ld-${key}`}>
                  {key === "angle" ? value : value.toFixed(1)}
                  <small>{unit}</small>
                </output>
                <input
                  id={`ld-${key}`}
                  type="range"
                  min={min}
                  max={max}
                  step={by}
                  value={value}
                  style={
                    {
                      "--fill": `${((value - min) / (max - min)) * 100}%`,
                    } as React.CSSProperties
                  }
                  onChange={(e) => change(key, Number(e.target.value))}
                />
              </div>
            );
          })}
        </div>

        <div className="ld-story__stage">
          <canvas ref={canvas} aria-hidden="true" />
          <div
            ref={live}
            className="ld-story__formula notranslate"
            data-on={active}
            data-filled={filled}
            dangerouslySetInnerHTML={{ __html: formula }}
          />
          <dl className="ld-story__data">
            <div>
              <dt>{t("Time")}</dt>
              <dd>
                {now.t.toFixed(2)} <small>s</small>
              </dd>
            </div>
            {data.map(({ label, value, unit, points }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {value.toFixed(1)} <small>{unit}</small>
                </dd>
                <dd>
                  <Graph points={points} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="ld-links ld-story__links">
          <Link href="/simulations/ParabolicMotion">
            {t("Open this simulation")}
          </Link>
          <Link href="/formulas#projectile-range">{t("See the formula")}</Link>
        </p>
      </div>
    </section>
  );
}

/* --- The wall of simulations ------------------------------------------------ */

const levelOf = (link: string, curriculumId: string) =>
  getPlacement(
    chapters.find((c) => c.link === link),
    curriculumId
  )?.stage.name ?? "";

function Wall({ t, sims }: { t: T; sims: LandingSim[] }) {
  const section = useRef<HTMLElement>(null);
  const rows = useRef<(HTMLUListElement | null)[]>([]);
  // Once the reader takes over a row, scrolling the page stops moving it.
  const held = useRef(false);

  const onProgress = useCallback((p: number) => {
    if (held.current) return;
    rows.current.forEach((row, i) => {
      if (!row) return;
      const max = row.scrollWidth - row.clientWidth;
      row.scrollLeft = max * (i % 2 ? 1 - p : p);
    });
  }, []);
  useScrollProgress(section, onProgress, false);
  useLiveCovers(section);
  const { curriculumId } = useCurriculum();

  const hold = () => {
    held.current = true;
  };
  const half = Math.ceil(sims.length / 2);

  return (
    <section ref={section} className="ld-wall">
      <div className="ld-wall__head ld-wrap">
        <div>
          <h2 className="ld-title">
            {sims.length} {t("simulations, all running in your browser")}
          </h2>
          <p className="ld-lead">
            {t(
              "Mechanics, waves, optics, circuits. Each drawing here moves by the same laws as the simulation behind it."
            )}
          </p>
        </div>
        <Link href="/simulations" className="ph-btn ph-btn--ghost">
          {t("See them all")}
        </Link>
      </div>
      {[sims.slice(0, half), sims.slice(half)].map((row, i) => (
        <ul
          key={i}
          ref={(el) => {
            rows.current[i] = el;
          }}
          className="ld-wall__row"
          onPointerDown={hold}
          onWheel={(e) => Math.abs(e.deltaX) > Math.abs(e.deltaY) && hold()}
          onFocus={hold}
        >
          {row.map((s) => (
            <li key={s.link}>
              <Link href={s.link} className="ld-tile ph-key" draggable={false}>
                <span
                  data-cover={s.link.split("/").pop()}
                  dangerouslySetInnerHTML={{ __html: s.cover }}
                />
                <b>{t(s.name)}</b>
                <small>{t(levelOf(s.link, curriculumId))}</small>
              </Link>
            </li>
          ))}
        </ul>
      ))}
    </section>
  );
}

/* --- Finale ----------------------------------------------------------------- */

function Finale({ t }: { t: T }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const energy = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const s = perpetual(canvas.current, {
      onEnergy: (kinetic: number) =>
        energy.current?.style.setProperty("--k", kinetic.toFixed(3)),
    });
    return () => s.destroy();
  }, []);

  return (
    <section className="ld-finale">
      <div className="ld-wrap ld-finale__copy">
        <h2 className="ld-title ld-title--xl">
          {t("No friction, so it never stops")}
        </h2>
        <p className="ld-lead">
          {t(
            "No account, no installation, nothing to pay. Open a simulation, change a number and see what happens."
          )}
        </p>
        <div className="ld-ctas">
          <Link
            href="/simulations/SimplePendulum"
            className="ph-btn ph-btn--primary"
          >
            <Glyph of="/simulations" />
            <span>
              <b>{t("Run your first simulation")}</b>
              <small>{t("A pendulum, ready to swing")}</small>
            </span>
            <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
          </Link>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ph-btn ph-btn--ghost"
          >
            <FontAwesomeIcon icon={faGithub} aria-hidden="true" />
            <span>
              <b>{t("Contribute on GitHub")}</b>
              <small>{t("Add a simulation, fix a bug, translate")}</small>
            </span>
          </a>
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ph-btn ph-btn--ghost"
          >
            <FontAwesomeIcon icon={faDiscord} aria-hidden="true" />
            <span>
              <b>{t("Join our Discord")}</b>
              <small>{t("Ask, discuss, show what you made")}</small>
            </span>
          </a>
        </div>
        <div ref={energy} className="ld-energy" aria-hidden="true">
          <i />
          <p>
            <b className="notranslate">K</b> {t("Kinetic energy")}
          </p>
          <p>
            <b className="notranslate">U</b> {t("Potential energy")}
          </p>
          <p className="notranslate">
            <b>K + U</b> = {t("constant")}
          </p>
        </div>
      </div>
      <canvas ref={canvas} className="ld-finale__canvas" aria-hidden="true" />
    </section>
  );
}
