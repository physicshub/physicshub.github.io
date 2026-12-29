"use client";
// The simulations index: one simulation of the week, then a section per topic.
// Any search, filter or sort turns it into a single grid of results.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBookmark } from "@fortawesome/free-solid-svg-icons";
import Chapter from "../../../(core)/components/Chapter.jsx";
import Cover from "../../../(core)/components/Cover.jsx";
import { Search } from "../../../(core)/components/Search";
import ViewToggle, {
  useCatalogueView,
} from "../../../(core)/components/ViewToggle";
import chapters, { SECTIONS } from "../../../(core)/data/chapters.js";
import { DIFFICULTIES } from "../../../(core)/data/tags.js";
import useCatalogueFilter from "../../../(core)/hooks/useCatalogueFilter.js";
import useCurriculum from "../../../(core)/hooks/useCurriculum.ts";
import useSavedSimulations from "../../../(core)/hooks/useSavedSimulations.js";
import useTranslation from "../../../(core)/hooks/useTranslation.ts";
import {
  DEFAULT_SORT,
  EMPTY_FILTER,
  facetMatches,
  getSimulationFacets,
  hasActiveFacets,
  searchCatalog,
  sortCatalog,
} from "../../../(core)/utils/catalogFilters.js";
import { simulationCover } from "../../../(core)/utils/coverName.js";
import Resume from "./Resume.jsx";

const simulations = chapters.filter(({ level }) => level !== "tool");
const benchmark = chapters.find(({ level }) => level === "tool");
const idOf = ({ link }) => link.split("/").pop();
const IDS = simulations.map(idOf);
const SMALL_SECTION = 2; // cards: fits in half a row

const WEEK = 7 * 24 * 60 * 60 * 1000;
const ofTheWeek = (time) =>
  simulations[Math.floor(time / WEEK) % simulations.length];

export default function Catalogue({ formulas, builtAt }) {
  const { t, meta } = useTranslation();
  const { curriculumId, stages } = useCurriculum();
  const [filter, setFilter] = useCatalogueFilter();
  const [savedOnly, setSavedOnly] = useState(false);
  const [detailed, setDetailed] = useCatalogueView();
  const saved = useSavedSimulations(IDS);

  // The page is static: the server only knows the week it was built in.
  const [featured, setFeatured] = useState(() => ofTheWeek(builtAt));
  useEffect(() => setFeatured(ofTheWeek(Date.now())), []);

  // Level facets are stage ids of the reader's curriculum.
  const getFacets = useCallback(
    (chap) => getSimulationFacets(chap, curriculumId),
    [curriculumId]
  );
  const find = useCallback(
    (wanted, onlySaved) =>
      searchCatalog(simulations, wanted.text, { curriculumId, t }).filter(
        (chap) =>
          facetMatches(getFacets(chap), wanted) &&
          (!onlySaved || saved.includes(idOf(chap)))
      ),
    [curriculumId, getFacets, saved, t]
  );
  const results = useMemo(
    () =>
      sortCatalog(find(filter, savedOnly), filter.sort, {
        getFacets,
        curriculumId,
        getName: (chap) => chap.shortName ?? chap.name,
        getRecency: (chap) => chap.id,
      }),
    [find, filter, savedOnly, getFacets, curriculumId]
  );

  const browsing =
    !hasActiveFacets(filter) && !savedOnly && filter.sort === DEFAULT_SORT;

  const grid = (items) => (
    <div className={`card-grid ${detailed ? "card-grid--detailed" : ""}`}>
      {items.map((chap) => (
        <Chapter
          key={chap.id}
          {...chap}
          formula={formulas[chap.link]}
          saved={saved.includes(idOf(chap))}
          detailed={detailed}
        />
      ))}
    </div>
  );

  // Nothing found: each filter that, taken away, brings results back.
  const waysOut = () =>
    [
      filter.text.trim() && {
        label: `“${filter.text.trim()}”`,
        without: { ...filter, text: "" },
      },
      filter.levels.length > 0 && {
        label: filter.levels
          .map((id) => t(stages.find((stage) => stage.id === id)?.name ?? id))
          .join(", "),
        without: { ...filter, levels: [] },
      },
      filter.difficulties.length > 0 && {
        label: filter.difficulties
          .map((id) => t(DIFFICULTIES[id]?.name ?? id))
          .join(", "),
        without: { ...filter, difficulties: [] },
      },
      ...filter.tags.map((name) => ({
        label: t(name),
        without: { ...filter, tags: filter.tags.filter((tag) => tag !== name) },
      })),
      savedOnly && { label: t("Saved"), without: filter, keepSaved: false },
    ]
      .filter(Boolean)
      .map(({ keepSaved = savedOnly, ...way }) => ({
        ...way,
        keepSaved,
        count: find(way.without, keepSaved).length,
      }))
      .filter(({ count }) => count > 0);

  // The three simulations that satisfy most of the filters, taken one by one.
  const closest = () => {
    const alone = [
      ...filter.text.split(/\s+/).map((text) => ({ text })),
      { levels: filter.levels },
      { difficulties: filter.difficulties },
      ...filter.tags.map((name) => ({ tags: [name] })),
    ].map((part) => find({ ...EMPTY_FILTER, ...part }, false));
    const points = (chap) =>
      alone.filter((found) => found.includes(chap)).length;
    return simulations.toSorted((a, b) => points(b) - points(a)).slice(0, 3);
  };

  const clear = () => {
    setFilter(EMPTY_FILTER);
    setSavedOnly(false);
  };

  return (
    <main
      className={`catalogue ${meta?.completed ? "notranslate" : ""}`.trim()}
    >
      <h1>{t("Interactive Physics Simulations")}</h1>
      <Resume />
      <Search
        dataset={simulations}
        getFacets={getFacets}
        filter={filter}
        onChange={setFilter}
        itemNoun="simulations"
        resultCount={results.length}
        extraButton={
          <>
            {saved.length > 0 || savedOnly ? (
              <button
                type="button"
                className="filterbar__trigger"
                aria-pressed={savedOnly}
                onClick={() => setSavedOnly(!savedOnly)}
              >
                <FontAwesomeIcon icon={faBookmark} aria-hidden="true" />
                {t("Saved")}
              </button>
            ) : null}
            <ViewToggle detailed={detailed} onChange={setDetailed} />
          </>
        }
      />

      {browsing ? (
        <>
          <article className="featured">
            <Cover
              key={featured.id}
              name={simulationCover(featured.link)}
              title={featured.shortName ?? featured.name}
              autoplay
            />
            <div className="featured__text">
              <p className="featured__when">{t("Simulation of the week")}</p>
              <h2>{t(featured.shortName ?? featured.name)}</h2>
              <p className="featured__desc">{t(featured.desc)}</p>
              <div
                className="featured__formula notranslate"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: formulas[featured.link] }}
              />
              <Link href={featured.link} className="ph-btn ph-btn--primary">
                {t("Open the simulation")}
              </Link>
            </div>
          </article>

          <div className="catalogue__sections" data-list={detailed || null}>
            {SECTIONS.map(({ id, name, desc }) => {
              const items = simulations.filter((chap) => chap.section === id);
              return (
                <section
                  key={id}
                  aria-labelledby={`section-${id}`}
                  data-small={items.length <= SMALL_SECTION || null}
                >
                  <h2 id={`section-${id}`}>{t(name)}</h2>
                  <p>{t(desc)}</p>
                  {grid(items)}
                </section>
              );
            })}
            <aside data-small>
              <h2>{t("Not physics, but useful")}</h2>
              <p>
                {t(
                  "How many moving balls can your browser draw before it slows down?"
                )}
              </p>
              <Link href={benchmark.link} className="ph-btn ph-btn--ghost">
                {t("Run the stress test")}
              </Link>
            </aside>
          </div>
        </>
      ) : results.length ? (
        grid(results)
      ) : (
        <section className="catalogue__empty">
          <h2>{t("No simulations found")}</h2>
          <p>{t("Take one filter away, or start again.")}</p>
          <div className="catalogue__ways">
            {waysOut().map(({ label, without, keepSaved, count }) => (
              <button
                key={label}
                type="button"
                className="ph-btn ph-btn--ghost"
                onClick={() => {
                  setFilter(without);
                  setSavedOnly(keepSaved);
                }}
              >
                {t("Remove")} {label} ({count})
              </button>
            ))}
            <button
              type="button"
              className="ph-btn ph-btn--quiet"
              onClick={clear}
            >
              {t("Clear all")}
            </button>
          </div>
          <h2>{t("Close to what you asked for")}</h2>
          {grid(closest())}
        </section>
      )}
    </main>
  );
}
