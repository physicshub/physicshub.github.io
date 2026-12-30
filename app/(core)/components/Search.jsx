"use client";
// The catalogue filter bar shared by /simulations, /blog and /formulas: the
// school levels as a staircase of buttons, then one bar that stays on screen
// (search, Level, Topic, Difficulty, Sort; on phones the
// search scrolls away and the rest open as sheets), then the count and the picked filters as removable chips.
// The state belongs to the page: useCatalogueFilter, which keeps it in the URL.
//
// The levels are the stages of the reader's curriculum (Year 12 / A-Level,
// Class 11, Sec 3…), so `getFacets` must return stage ids for that curriculum —
// pages build it with getSimulationFacets/getBlogFacets(item, curriculumId). A
// stage id that the active curriculum doesn't have (a shared link from another
// country, or a curriculum switch) is dropped from the selection.

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMagnifyingGlass,
  faXmark,
  faChevronDown,
  faCheck,
} from "@fortawesome/free-solid-svg-icons";
import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import useTranslation from "../hooks/useTranslation.ts";
import useMobile from "../hooks/useMobile.ts";
import useCurriculum from "../hooks/useCurriculum.ts";
import TAGS, { DIFFICULTIES } from "../data/tags.js";
import { SORT_OPTIONS, EMPTY_FILTER } from "../utils/catalogFilters.js";
import DifficultyBars from "./DifficultyBars.jsx";
import { stageYears } from "./SchoolSteps.jsx";

const TAGS_MAP = Object.values(TAGS).reduce((acc, tag) => {
  acc[tag.name] = tag;
  return acc;
}, {});

// ─── One popover (dropdown on desktop, bottom sheet on phones) ────────────────
function FilterPopover({
  id,
  openId,
  setOpenId,
  label,
  value,
  activeCount,
  isMobile,
  children,
  t,
}) {
  const isOpen = openId === id;
  const close = useCallback(() => setOpenId(null), [setOpenId]);

  return (
    <div className={`filterbar__control filterbar__control--${id}`}>
      <button
        type="button"
        className={`filterbar__trigger${
          activeCount ? " filterbar__trigger--active" : ""
        }`}
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={() => setOpenId(isOpen ? null : id)}
      >
        <span>
          {label}
          {value ? <span className="filterbar__value">: {value}</span> : null}
        </span>
        {activeCount ? (
          <span className="filterbar__count">{activeCount}</span>
        ) : null}
        <FontAwesomeIcon
          icon={faChevronDown}
          className="filterbar__trigger-caret"
        />
      </button>

      {isOpen && (
        <>
          {isMobile && (
            <div
              className="filterbar__backdrop"
              onClick={close}
              aria-hidden="true"
            />
          )}
          <div
            className={`filterbar__pop filterbar__pop--${id}`}
            role="dialog"
            aria-label={label}
          >
            <div className="filterbar__pop-head">
              <span className="filterbar__pop-title">{label}</span>
              <button
                type="button"
                className="filterbar__pop-done"
                onClick={close}
              >
                {t("Done")}
              </button>
            </div>
            <div className="filterbar__pop-body">{children}</div>
          </div>
        </>
      )}
    </div>
  );
}

// A single checkable row inside a popover.
// `mark` is the option's own sign: a level's colour, a difficulty's bars.
function OptionRow({
  tag,
  sub,
  mark,
  count,
  selected,
  disabled,
  radio,
  onClick,
  t,
}) {
  return (
    <button
      type="button"
      className="filterbar__opt"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      <span
        className={`filterbar__opt-mark${
          radio ? " filterbar__opt-mark--radio" : ""
        }${selected ? " is-on" : ""}`}
        aria-hidden="true"
      >
        {selected && <FontAwesomeIcon icon={faCheck} />}
      </span>
      {mark}
      <span className="filterbar__opt-main">
        <span className="filterbar__opt-name">{t(tag ? tag.name : sub)}</span>
        {tag && sub ? (
          <span className="filterbar__opt-sub">{t(sub)}</span>
        ) : null}
      </span>
      {count !== undefined && (
        <span className="filterbar__opt-count">{count}</span>
      )}
    </button>
  );
}

export function Search({
  dataset = [],
  getFacets,
  filter,
  onChange,
  extraButton,
  itemNoun = "results",
  resultCount,
  // A surface can drop sorts it can't honour (the Formulary has no dates).
  sortOptions = SORT_OPTIONS,
}) {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const isMobile = useMobile();
  const { stages, ready: curriculumReady } = useCurriculum();
  const [openId, setOpenId] = useState(null);
  const wrapperRef = useRef(null);
  const {
    text: searchText,
    tags: selectedTags,
    levels: selectedLevels,
    difficulties: selectedDifficulties,
    sort,
  } = filter;
  const change = (patch) => onChange({ ...filter, ...patch });

  // Drop selected levels the active curriculum doesn't have. Waits for the
  // client's curriculum: until then the stages are the server's default ones and
  // a level from a shared URL would be thrown away too early.
  useEffect(() => {
    if (!curriculumReady) return;
    const valid = new Set(stages.map((stage) => stage.id));
    if (selectedLevels.every((id) => valid.has(id))) return;
    change({ levels: selectedLevels.filter((id) => valid.has(id)) });
  }, [curriculumReady, stages, selectedLevels]);

  // Dismiss an open popover on outside click / Escape.
  useEffect(() => {
    if (!openId) return;
    const onDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpenId(null);
      }
    };
    const onKey = (e) => e.key === "Escape" && setOpenId(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openId]);

  // Lock the page behind a bottom sheet.
  useEffect(() => {
    if (!openId || !isMobile) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [openId, isMobile]);

  // How many catalogue items sit behind each option, so the popovers can show
  // counts and grey out choices that would land on an empty page.
  const counts = useMemo(() => {
    const level = {};
    const difficulty = {};
    const topic = {};
    for (const item of dataset) {
      const f = getFacets(item);
      for (const id of new Set(f.levels)) level[id] = (level[id] || 0) + 1;
      for (const id of new Set(f.difficulties))
        difficulty[id] = (difficulty[id] || 0) + 1;
      for (const name of new Set(f.topics))
        topic[name] = (topic[name] || 0) + 1;
    }
    return { level, difficulty, topic };
  }, [dataset, getFacets]);

  const activeChips = [
    ...selectedLevels.map((id) => ({
      key: `level:${id}`,
      data: stages.find((stage) => stage.id === id),
      remove: () => toggleLevel(id),
    })),
    ...selectedDifficulties.map((id) => ({
      key: `diff:${id}`,
      data: DIFFICULTIES[id],
      remove: () => toggleDifficulty(id),
    })),
    ...selectedTags.map((name) => ({
      key: `tag:${name}`,
      data: TAGS_MAP[name],
      remove: () => toggleTopic(name),
    })),
  ].filter((chip) => chip.data);

  const hasAnyFilter =
    searchText.trim() !== "" ||
    selectedTags.length > 0 ||
    selectedLevels.length > 0 ||
    selectedDifficulties.length > 0;

  const total = dataset.length;
  const shown = resultCount ?? total;
  const noun = t(itemNoun);
  const countLabel =
    shown === total ? `${total} ${noun}` : `${shown} / ${total} ${noun}`;

  // ── mutators ──────────────────────────────────────────────────────────────
  const toggleIn = (list, value) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const toggleLevel = (id) => change({ levels: toggleIn(selectedLevels, id) });
  const toggleDifficulty = (id) =>
    change({ difficulties: toggleIn(selectedDifficulties, id) });
  const toggleTopic = (name) => change({ tags: toggleIn(selectedTags, name) });
  const changeSort = (id) => {
    change({ sort: id });
    setOpenId(null);
  };
  const clearAll = () => onChange(EMPTY_FILTER);

  const sortLabel = t(
    sortOptions.find((o) => o.id === sort)?.label || "Recommended"
  );

  const difficultyOptions = Object.values(DIFFICULTIES).map((difficulty) => (
    <OptionRow
      key={difficulty.id}
      tag={difficulty}
      mark={<DifficultyBars id={difficulty.id} />}
      count={counts.difficulty[difficulty.id] || 0}
      selected={selectedDifficulties.includes(difficulty.id)}
      disabled={!counts.difficulty[difficulty.id]}
      onClick={() => toggleDifficulty(difficulty.id)}
      t={t}
    />
  ));
  const schoolStages = stages.filter((stage) => stage.band !== "tool");
  const levelOptions = schoolStages.map((stage) => (
    <OptionRow
      key={stage.id}
      tag={stage}
      sub={stage.age}
      mark={<span className="level-dot" data-color={stage.color} />}
      count={counts.level[stage.id] || 0}
      selected={selectedLevels.includes(stage.id)}
      disabled={!counts.level[stage.id] && !selectedLevels.includes(stage.id)}
      onClick={() => toggleLevel(stage.id)}
      t={t}
    />
  ));
  const topicOptions = Object.values(TAGS)
    .slice()
    .sort((a, b) => (counts.topic[b.name] || 0) - (counts.topic[a.name] || 0))
    .map((topic) => (
      <OptionRow
        key={topic.name}
        tag={topic}
        count={counts.topic[topic.name] || 0}
        selected={selectedTags.includes(topic.name)}
        disabled={!counts.topic[topic.name]}
        onClick={() => toggleTopic(topic.name)}
        t={t}
      />
    ));

  return (
    <div
      className={`filterbar ${isCompleted ? "notranslate" : ""}`}
      ref={wrapperRef}
    >
      <div
        className="filterbar__levels"
        role="group"
        aria-label={t("School level")}
      >
        {schoolStages.map((stage, i) => {
          const count = counts.level[stage.id] || 0;
          const selected = selectedLevels.includes(stage.id);
          return (
            <button
              key={stage.id}
              type="button"
              className="level-step"
              data-color={stage.color}
              style={{ "--i": i }}
              aria-pressed={selected}
              aria-label={`${t(stage.name)}, ${stageYears(stage)}: ${count}`}
              title={stage.grades ?? undefined}
              disabled={!count && !selected}
              onClick={() => toggleLevel(stage.id)}
            >
              <span className="level-step__name">{t(stage.name)}</span>
              <span className="level-step__years">{stageYears(stage)}</span>
              <span className="level-step__count">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="filterbar__bar">
        <div className="filterbar__search">
          <FontAwesomeIcon
            icon={faMagnifyingGlass}
            className="filterbar__search-icon"
          />
          <input
            type="search"
            name="query"
            placeholder={t("Search by name, topic or level…")}
            aria-label={t("Search")}
            value={searchText}
            onChange={(e) => change({ text: e.target.value })}
          />
          {searchText && (
            <button
              type="button"
              className="filterbar__search-clear"
              onClick={() => change({ text: "" })}
              aria-label={t("Clear search")}
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          )}
        </div>

        <div className="filterbar__controls">
          <FilterPopover
            id="levels"
            openId={openId}
            setOpenId={setOpenId}
            label={t("Level")}
            activeCount={selectedLevels.length}
            isMobile={isMobile}
            t={t}
          >
            {levelOptions}
          </FilterPopover>

          <FilterPopover
            id="topics"
            openId={openId}
            setOpenId={setOpenId}
            label={t("Topic")}
            activeCount={selectedTags.length}
            isMobile={isMobile}
            t={t}
          >
            {topicOptions}
          </FilterPopover>

          <FilterPopover
            id="difficulty"
            openId={openId}
            setOpenId={setOpenId}
            label={t("Difficulty")}
            activeCount={selectedDifficulties.length}
            isMobile={isMobile}
            t={t}
          >
            {difficultyOptions}
          </FilterPopover>

          <FilterPopover
            id="sort"
            openId={openId}
            setOpenId={setOpenId}
            label={t("Sort")}
            value={sortLabel}
            activeCount={0}
            isMobile={isMobile}
            t={t}
          >
            {sortOptions.map((option) => (
              <OptionRow
                key={option.id}
                sub={option.label}
                radio
                selected={sort === option.id}
                onClick={() => changeSort(option.id)}
                t={t}
              />
            ))}
          </FilterPopover>
        </div>
      </div>

      <div className="filterbar__meta">
        <span className="filterbar__result-count">{countLabel}</span>

        {activeChips.map((chip) => (
          <span key={chip.key} className="filterbar__chip">
            {t(chip.data.name)}
            <button
              type="button"
              className="filterbar__chip-remove"
              onClick={chip.remove}
              aria-label={`${t("Remove filter")} ${t(chip.data.name)}`}
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          </span>
        ))}

        {hasAnyFilter && (
          <button type="button" className="filterbar__clear" onClick={clearAll}>
            {t("Clear all")}
          </button>
        )}
        {extraButton ? (
          <span className="filterbar__extra">{extraButton}</span>
        ) : null}
      </div>
    </div>
  );
}

export default Search;
