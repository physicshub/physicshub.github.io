"use client";
// The same simulations, sorted by one country's school after another. Scrolling
// goes through the countries; a flag jumps to its own and saves it, like the
// header's settings. What changes place flies there.

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import chapters from "../../data/chapters.js";
import {
  CURRICULA,
  CURRICULUM_ORDER,
  getPlacement,
} from "../../data/curricula.js";
import useCurriculum, { type Stage } from "../../hooks/useCurriculum";
import Tiles from "../Tiles.jsx";
import type { LandingSim } from "./Landing";
import useScrollProgress from "./useScrollProgress";

const LAST = CURRICULUM_ORDER.length;
const FOLLOWED = "/simulations/KirchhoffCircuit"; // changes school the most
const taught = chapters.filter((c) => c.level !== "tool");

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function School({
  t,
  sims,
}: {
  t: (key: string) => string;
  sims: LandingSim[];
}) {
  const section = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const before = useRef(new Map<string, DOMRect>());
  const { setCurriculum, curriculumId, ready } = useCurriculum();
  const [country, setCountry] = useState(CURRICULUM_ORDER[0]);
  const [followed, setFollowed] = useState(FOLLOWED);

  /** Remembers where everything is, then changes country. */
  const show = useCallback((id: string) => {
    before.current.clear();
    board.current?.querySelectorAll<HTMLElement>("[data-sim]").forEach((el) => {
      before.current.set(el.dataset.sim!, el.getBoundingClientRect());
    });
    board.current?.querySelectorAll<HTMLElement>("[data-bar]").forEach((el) => {
      before.current.set(el.dataset.bar!, el.getBoundingClientRect());
    });
    setCountry(id);
  }, []);

  const shown = useRef(country);
  const onProgress = useCallback(
    (p: number) => {
      if (reduced()) return;
      const id = CURRICULUM_ORDER[Math.min(LAST - 1, Math.floor(p * LAST))];
      if (id === shown.current) return;
      shown.current = id;
      show(id);
    },
    [show]
  );
  useScrollProgress(section, onProgress, true);

  // Without motion nothing is pinned: the reader's own country, from the start.
  useEffect(() => {
    if (reduced()) setCountry(curriculumId);
  }, [curriculumId]);

  useLayoutEffect(() => {
    const root = board.current;
    if (!root || reduced()) return;
    const easing = getComputedStyle(root).getPropertyValue("--spring");
    root.querySelectorAll<HTMLElement>("[data-sim]").forEach((el) => {
      const from = before.current.get(el.dataset.sim!);
      if (!from) return;
      const to = el.getBoundingClientRect();
      const [dx, dy] = [from.left - to.left, from.top - to.top];
      if (Math.abs(dx) + Math.abs(dy) < 1) return;
      el.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
        { duration: 700, easing: easing || "ease-out" }
      );
    });
    // The bars slide to their new place and length, like the settings' steps.
    root.querySelectorAll<HTMLElement>("[data-bar]").forEach((el) => {
      const from = before.current.get(el.dataset.bar!);
      if (!from) return;
      const to = el.getBoundingClientRect();
      const move = `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
      el.animate(
        [
          { transform: move, width: `${from.width}px` },
          { transform: "none", width: `${to.width}px` },
        ],
        { duration: 700, easing: easing || "ease-out" }
      );
    });
    // On a phone the flags are a sideways row: keep the current one in sight.
    const row = section.current?.querySelector(".tiles");
    const tile = row?.querySelector<HTMLElement>(".tile:has(:checked)");
    if (row && tile) {
      row.scrollLeft =
        tile.offsetLeft - (row.clientWidth - tile.offsetWidth) / 2;
    }
  }, [country]);

  const pick = (id: string) => {
    setCurriculum(id);
    const el = section.current;
    if (!el || reduced()) return setCountry(id);
    const i = CURRICULUM_ORDER.indexOf(id);
    const top = el.getBoundingClientRect().top + window.scrollY;
    const run = el.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: top + (run * (i + 0.5)) / LAST,
      behavior: "instant",
    });
  };

  const stages = CURRICULA[country as keyof typeof CURRICULA].stages as Stage[];
  const columns = stages
    .map((stage) => ({
      stage,
      list: taught.filter(
        (c) => getPlacement(c, country)?.stage.id === stage.id
      ),
    }))
    .filter(({ list }) => list.length > 0);
  const one = taught.find((c) => c.link === followed)!;
  const place = getPlacement(one, country)!;

  return (
    <section ref={section} className="ld-school">
      <div className="ld-school__pin ld-wrap">
        <div className="ld-school__head">
          <h2 className="ld-title">{t("Where do you study?")}</h2>
          <p className="ld-lead">
            {t(
              "Every country cuts school its own way. Pick yours, and every simulation, formula and article moves to the year you study it in."
            )}
          </p>
        </div>
        <Tiles
          label={t("School curriculum")}
          options={CURRICULUM_ORDER.map((id) => ({
            id,
            name: t(CURRICULA[id as keyof typeof CURRICULA].name),
          }))}
          value={country}
          onChange={pick}
        >
          {null}
        </Tiles>
        <p className="ld-school__one">
          <b>{t(one.name)}</b>
          <span className="ld-step" data-color={place.stage.color}>
            {t(place.stage.name)}
            {place.grades ? ` · ${t(place.grades)}` : ""}
          </span>
        </p>
        <div
          // New elements at every country: they fly by transform, and nothing
          // counts as a layout shift.
          key={country}
          ref={board}
          className="ld-school__board"
        >
          {columns.map(({ stage, list }, i) => (
            <div
              key={stage.id}
              style={{ "--n": list.length } as React.CSSProperties}
            >
              <span className="ld-step" data-color={stage.color} data-bar={i}>
                {stage.age.replace("Ages", t("Ages"))}
              </span>
              <h3>{t(stage.name)}</h3>
              {stage.grades ? <p>{t(stage.grades)}</p> : null}
              <ul>
                {list.map((c) => (
                  <li key={c.link} data-sim={c.link}>
                    <Link
                      href={c.link}
                      data-followed={c.link === followed || undefined}
                      onPointerEnter={() => setFollowed(c.link)}
                      onFocus={() => setFollowed(c.link)}
                    >
                      <span
                        dangerouslySetInnerHTML={{
                          // Not in the server HTML: the wall already has them.
                          __html: ready
                            ? sims.find((s) => s.link === c.link)!.cover
                            : "",
                        }}
                      />
                      <b>{t(c.name)}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
