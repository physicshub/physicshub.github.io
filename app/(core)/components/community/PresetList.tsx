"use client";
// Lists of presets and setups as rows: /account and /community.

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faHeart, faLink } from "@fortawesome/free-solid-svg-icons";
import Cover from "../Cover.jsx";
import chapters from "../../data/chapters.js";
import useTranslation from "../../hooks/useTranslation";
import type { PresetInputs } from "../../lib/community";
import { simulationCover } from "../../utils/coverName.js";
import {
  buildSimulationUrl,
  sanitizeInputs,
} from "../../utils/simulationUrl.js";
import { describeChanges, type PresetChange } from "./presetFormat";

export const simulationOf = (simId: string) =>
  chapters.find((chapter) => chapter.link === `/simulations/${simId}`);

export const nameOf = (simId: string) => {
  const simulation = simulationOf(simId);
  return simulation?.shortName ?? simulation?.name ?? simId;
};

export const configOf = (simId: string) =>
  import(`@/app/(core)/data/configs/${simId}.js`);

type WithInputs = { id: string; sim_id: string; inputs: PresetInputs };

// Adds to each item what it changes and the link that opens its simulation
// with its values. The
// defaults come from the configs, loaded only for the simulations in the list.
const withLinks = <T extends WithInputs>(items: T[]) =>
  Promise.all(
    items.map(async (item) => {
      const path = `/simulations/${item.sim_id}`;
      try {
        const { INITIAL_INPUTS, INPUT_FIELDS } = await configOf(item.sim_id);
        const url = new URL(
          buildSimulationUrl(path, item.inputs, INITIAL_INPUTS)
        );
        // A preset names itself, so that a new version of it can credit it.
        if ("author_id" in item) url.searchParams.set("preset", item.id);
        const changes = describeChanges(
          sanitizeInputs(item.inputs, INITIAL_INPUTS, INPUT_FIELDS),
          INITIAL_INPUTS,
          INPUT_FIELDS
        );
        return { ...item, href: url.toString(), changes };
      } catch {
        return {
          ...item,
          href: window.location.origin + path,
          changes: [] as PresetChange[],
        };
      }
    })
  );

export type Linked<T> = T & { href: string; changes: PresetChange[] };

/** One of the lists: loaded once, then edited in place. */
export function useList<T extends WithInputs>(
  load: (userId: string) => Promise<{ data: T[]; error: string | null }>,
  userId: string
) {
  const [items, setItems] = useState<Linked<T>[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await load(userId);
      const linked = await withLinks(data);
      if (cancelled) return;
      setError(error);
      if (!error) setItems(linked);
    })();
    return () => {
      cancelled = true;
    };
  }, [load, userId]);
  const drop = (id: string) =>
    setItems((current) => current?.filter((item) => item.id !== id) ?? null);
  const patch = (id: string, change: (item: Linked<T>) => Partial<T>) =>
    setItems(
      (current) =>
        current?.map((item) =>
          item.id === id ? { ...item, ...change(item) } : item
        ) ?? null
    );
  return { items, error, setError, drop, patch };
}

export function Failure({ error }: { error: string | null }) {
  const { t } = useTranslation();
  return error ? (
    <p className="account-error" role="alert">
      {t(error)}
    </p>
  ) : null;
}

export function Row({
  title,
  simId,
  href,
  facts,
  children,
}: {
  title: string;
  simId: string;
  href: string;
  facts?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const cover = simulationCover(simulationOf(simId)?.link);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
    } catch {
      // Clipboard can be blocked (insecure context, permissions); nothing to do.
    }
  };

  const copyLabel = copied ? t("Link copied!") : t("Copy link");
  return (
    <li>
      <article>
        {cover ? <Cover name={cover} title={nameOf(simId)} /> : null}
        <div>
          <h3>
            {/* Not a Link: a simulation reads its values from the address while
                it renders, before a client navigation has changed it. */}
            <a className="notranslate" href={href}>
              {title}
            </a>
          </h3>
          <p>
            <span>{t(nameOf(simId))}</span>
            {facts}
          </p>
        </div>
        <button
          type="button"
          className="ph-key"
          onClick={copy}
          aria-label={`${copyLabel}: ${title}`}
          title={copyLabel}
        >
          <FontAwesomeIcon icon={copied ? faCheck : faLink} />
        </button>
        {children}
      </article>
    </li>
  );
}

export function Likes({ count }: { count: number }) {
  const { t } = useTranslation();
  return (
    <span title={t("Like")}>
      <FontAwesomeIcon icon={faHeart} aria-hidden="true" /> {count}
      <span className="sr-only"> {t("Like")}</span>
    </span>
  );
}

/** A nickname that opens its owner's public page. */
export function MemberLink({ name }: { name?: string | null }) {
  const { t } = useTranslation();
  if (!name) return <span>{t("Anonymous")}</span>;
  return (
    <Link
      className="member-link notranslate"
      href={`/community?by=${encodeURIComponent(name)}`}
    >
      {name}
    </Link>
  );
}
