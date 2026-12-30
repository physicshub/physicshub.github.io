"use client";
// The header's search: suggestions while typing, grouped in simulations (with
// their cover), formulas (typeset) and articles. The index is one static file,
// fetched the first time a search field gets the focus. Without it, or without
// JS, this is a plain GET form: every catalogue page reads ?q=.

import { useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import useTranslation from "../hooks/useTranslation.ts";
import { searchItems, splitMatches } from "../utils/siteSearch.js";

const GROUPS = [
  {
    id: "simulations",
    label: /* i18n */ "Simulations",
    page: "/simulations",
    max: 5,
  },
  { id: "formulas", label: /* i18n */ "Formulas", page: "/formulas", max: 3 },
  { id: "articles", label: /* i18n */ "Articles", page: "/blog", max: 3 },
];

let request;
/** Also read by the account menu, for the covers of the saved setups. */
export const loadIndex = () =>
  (request ??= fetch("/search-index.json")
    .then((response) => {
      if (!response.ok) throw new Error(`search index: ${response.status}`);
      return response.json();
    })
    .catch((error) => {
      request = undefined; // the next focus tries again
      throw error;
    }));

export default function HeaderSearch({ onNavigate }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const id = useId();
  const listRef = useRef(null);
  const [index, setIndex] = useState(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const groups = useMemo(() => {
    if (!index) return [];
    let position = 0;
    return GROUPS.map((group) => {
      const found = searchItems(index[group.id], query, t);
      const items = found
        .slice(0, group.max)
        .map((item) => ({ ...item, position: position++ }));
      const more = found.length > group.max ? position++ : null;
      return { ...group, items, more, total: found.length };
    }).filter((group) => group.total);
  }, [index, query, t]);

  const typed = query.trim();
  const shown = open && Boolean(index) && typed.length > 0;

  const close = () => {
    setOpen(false);
    setActive(-1);
  };
  const go = () => {
    close();
    onNavigate?.();
  };

  const onKeyDown = (event) => {
    if (!shown) return;
    if (event.key === "Escape") {
      event.preventDefault(); // keep the text: the browser would clear it
      close();
      return;
    }
    const options = listRef.current?.querySelectorAll('[role="option"]') ?? [];
    if (event.key === "Enter" && options[active]) {
      event.preventDefault();
      options[active].click();
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || !options.length) return;
    event.preventDefault();
    // -1 is the text field itself, one stop of the cycle.
    const next =
      ((active + 1 + step + options.length + 1) % (options.length + 1)) - 1;
    setActive(next);
    options[next]?.scrollIntoView({ block: "nearest" });
  };

  const option = (position) => ({
    id: `${id}-${position}`,
    role: "option",
    tabIndex: -1,
    "aria-selected": position === active,
    onPointerMove: () => position !== active && setActive(position),
    onClick: go,
  });

  const renderItem = (group, item) => {
    // On /formulas a card opens on `hashchange`, which only a plain link fires.
    const Anchor =
      group.id === "formulas" && pathname?.startsWith(group.page) ? "a" : Link;
    return (
      <Anchor
        key={item.href}
        href={item.href}
        className="suggest__item"
        {...option(item.position)}
      >
        {item.art ? (
          // Our own build output: a cover from diagrams/ or KaTeX.
          <span
            className={`suggest__art suggest__art--${group.id}`}
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: item.art }}
          />
        ) : null}
        <span className="suggest__text">
          <b>
            {splitMatches(t(item.name), query).map((part, i) =>
              i % 2 ? <mark key={i}>{part}</mark> : part
            )}
          </b>
          <small>{item.topics.slice(0, 2).map(t).join(" · ")}</small>
        </span>
      </Anchor>
    );
  };

  const renderGroup = (group) => (
    <div
      key={group.id}
      role="group"
      aria-labelledby={`${id}-${group.id}`}
      className={`suggest__group suggest__group--${group.id}`}
    >
      <p id={`${id}-${group.id}`} className="suggest__title">
        {t(group.label)} <span>{group.total}</span>
      </p>
      {group.items.map((item) => renderItem(group, item))}
      {group.more === null ? null : (
        // A full load: the catalogue reads ?q= only when it mounts.
        <a
          href={`${group.page}?q=${encodeURIComponent(typed)}`}
          className="suggest__more"
          {...option(group.more)}
        >
          {t("See all")} {group.total}
        </a>
      )}
    </div>
  );

  return (
    <form
      className="header-search"
      // Enter lands where there is something to see.
      action={groups[0]?.page ?? "/simulations"}
      role="search"
      onBlur={({ currentTarget, relatedTarget }) =>
        !currentTarget.contains(relatedTarget) && close()
      }
    >
      <svg className="header-search__lens" viewBox="0 0 20 20" aria-hidden>
        <circle cx="8.5" cy="8.5" r="5.75" />
        <path d="m13 13 4.5 4.5" />
      </svg>
      <input
        type="search"
        name="q"
        autoComplete="off"
        placeholder={t("Search")}
        aria-label={t("Search")}
        role="combobox"
        aria-expanded={shown}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={
          shown && active >= 0 ? `${id}-${active}` : undefined
        }
        value={query}
        onChange={({ target }) => {
          setQuery(target.value);
          setActive(-1);
          setOpen(true);
        }}
        onFocus={() => {
          setOpen(true);
          loadIndex().then(setIndex, () => {}); // offline: the form still works
        }}
        onKeyDown={onKeyDown}
      />
      {/* notranslate: Google Translate rewrites text nodes, and React then
          fails to update a list that changes at every key. mousedown would
          blur the field and close the list before the click arrives. */}
      <div
        className="suggest notranslate"
        hidden={!shown}
        onMouseDown={(event) => event.preventDefault()}
      >
        <div
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-label={t("Suggestions")}
          className="suggest__list"
        >
          {shown ? groups.map(renderGroup) : null}
        </div>
        <p role="status" className="suggest__empty">
          {shown && !groups.length
            ? `${t("Nothing here matches")} “${typed}”.`
            : null}
        </p>
      </div>
    </form>
  );
}
