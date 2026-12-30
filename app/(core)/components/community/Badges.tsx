"use client";
// A member's badges: the row next to a nickname, and on /account the whole
// collection, with what is still missing and how to get it.

import type { ReactNode } from "react";
import { BADGES, badgeById } from "../../data/badges.js";
import useTranslation from "../../hooks/useTranslation";
import type { MemberBadge } from "../../lib/community";

type Definition = { id: string; name: string; how: string; goals?: number[] };

// Each badge is its own object, in flat tones of one colour (24 × 24 box). A
// shape with no class is the body; `__bar` is a thick line of the same colour,
// `__shade` the side away from the light, `__light` and `__line` the details.
const GLYPHS: Record<string, ReactNode> = {
  owner: (
    <>
      <path d="M2.5 7.5l5 4L12 4l4.5 7.5 5-4-2 12.5h-15z" />
      <path className="badge__shade" d="M12 4l4.5 7.5 5-4-2 12.5H12z" />
      <path className="badge__light" d="M4 15.5h16l-.4 2.4H4.4z" />
    </>
  ),
  moderator: (
    <>
      <path d="M12 2l8.5 3v6.5c0 5-3.4 8.6-8.5 10.5-5.1-1.9-8.5-5.5-8.5-10.5V5z" />
      <path
        className="badge__shade"
        d="M12 2l8.5 3v6.5c0 5-3.4 8.6-8.5 10.5z"
      />
      <path className="badge__line" d="M7.8 11.8l3 3 5.4-5.8" />
    </>
  ),
  // A branch merged into another.
  contributor: (
    <>
      <path className="badge__bar" d="M6.5 6v12M6.5 15.5c0-5 11-2 11-8" />
      <circle cx="6.5" cy="5.2" r="2.8" />
      <circle cx="6.5" cy="18.8" r="2.8" />
      <circle cx="17.5" cy="6.8" r="2.8" />
      <circle className="badge__light" cx="6.5" cy="5.2" r="1.4" />
      <circle className="badge__light" cx="6.5" cy="18.8" r="1.4" />
      <circle className="badge__light" cx="17.5" cy="6.8" r="1.4" />
    </>
  ),
  author: (
    <>
      <path d="M3 21l1.2-5.6L15.6 4a2 2 0 0 1 2.8 0L20 5.6a2 2 0 0 1 0 2.8L8.6 19.8z" />
      <path
        className="badge__shade"
        d="M3 21L19.2 4.8l.8.8a2 2 0 0 1 0 2.8L8.6 19.8z"
      />
      <path className="badge__light" d="M3 21l1.2-5.6 4.4 4.4z" />
      <path className="badge__line" d="M13.6 6.6l3.8 3.8" />
    </>
  ),
  bug_hunter: (
    <>
      <path
        className="badge__bar"
        d="M7 10.5l-4-2M6.5 14.5h-4M7.5 18l-3.5 2.5M17 10.5l4-2M17.5 14.5h4M16.5 18l3.5 2.5M10 4L8.5 2M14 4l1.5-2"
      />
      <circle cx="12" cy="6.2" r="2.8" />
      <ellipse cx="12" cy="14.5" rx="5" ry="6.5" />
      <path className="badge__shade" d="M12 8a5 6.5 0 0 1 0 13z" />
      <circle className="badge__light" cx="9.6" cy="12.6" r="1.2" />
      <circle className="badge__light" cx="14.4" cy="12.6" r="1.2" />
      <circle className="badge__light" cx="10" cy="17" r="1.2" />
      <circle className="badge__light" cx="14" cy="17" r="1.2" />
    </>
  ),
  supporter: (
    <>
      <path
        className="badge__bar"
        d="M17 9.7h1.2a2.9 2.9 0 0 1 0 5.8H17M7.8 2.5v1.8M12.2 2.5v1.8"
      />
      <path d="M3 7.5h14v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" />
      <path className="badge__shade" d="M10 7.5h7v8a5 5 0 0 1-5 5h-2z" />
      <path
        className="badge__light"
        d="M10 17.4l-3.5-3.5A2.2 2.2 0 0 1 10 11.2a2.2 2.2 0 0 1 3.5 2.7z"
      />
    </>
  ),
  // The sun coming up.
  early: (
    <>
      <path
        className="badge__bar"
        d="M12 3v2.5M4.2 6.7L6 8.5M19.8 6.7L18 8.5M2.5 20.2h19"
      />
      <path d="M5.5 16a6.5 6.5 0 0 1 13 0z" />
      <path className="badge__shade" d="M12 9.5a6.5 6.5 0 0 1 6.5 6.5H12z" />
      <path className="badge__line" d="M8.4 14a3.8 3.8 0 0 1 1.8-2" />
    </>
  ),
};

const FLASK = (
  <>
    <path d="M9 2.5h6v6l5.2 9.3a2.4 2.4 0 0 1-2.1 3.7H5.9a2.4 2.4 0 0 1-2.1-3.7L9 8.5z" />
    <path
      className="badge__shade"
      d="M12 2.5h3v6l5.2 9.3a2.4 2.4 0 0 1-2.1 3.7H12z"
    />
    <path
      className="badge__light"
      d="M7.3 14.2h9.4l2.2 4a1.2 1.2 0 0 1-1 1.8H6.1a1.2 1.2 0 0 1-1-1.8z"
    />
    <circle className="badge__shade" cx="10" cy="17.4" r="1.2" />
    <circle className="badge__shade" cx="14" cy="16.4" r="0.9" />
  </>
);

const MAGNET = (
  <>
    <path d="M3.5 3h6v9.5a2.5 2.5 0 0 0 5 0V3h6v9.5a8.5 8.5 0 0 1-17 0z" />
    <path
      className="badge__shade"
      d="M12 15a2.5 2.5 0 0 0 2.5-2.5V3h6v9.5A8.5 8.5 0 0 1 12 21z"
    />
    <path className="badge__light" d="M3.5 3h6v4h-6zM14.5 3h6v4h-6z" />
  </>
);

const TUNING_FORK = (
  <>
    <path d="M6.5 2.5h3v8a2.5 2.5 0 0 0 5 0v-8h3v8a5.5 5.5 0 0 1-4 5.3v5.7h-3v-5.7a5.5 5.5 0 0 1-4-5.3z" />
    <path
      className="badge__shade"
      d="M12 13a2.5 2.5 0 0 0 2.5-2.5v-8h3v8a5.5 5.5 0 0 1-4 5.3v5.7H12z"
    />
    <path className="badge__light" d="M6.5 2.5h3v3h-3zM14.5 2.5h3v3h-3z" />
  </>
);

/** A nucleus and those it hits. */
const nuclei = (
  x: number,
  r: number,
  hit: [number, number][],
  size: number
) => (
  <>
    <path
      className="badge__bar"
      d={hit.map(([hx, hy]) => `M${x} 12L${hx} ${hy}`).join("")}
    />
    <circle cx={x} cy="12" r={r} />
    <path
      className="badge__shade"
      d={`M${x} ${12 - r}a${r} ${r} 0 0 1 0 ${2 * r}z`}
    />
    {hit.map(([hx, hy]) => (
      <g key={`${hx} ${hy}`}>
        <circle cx={hx} cy={hy} r={size} />
        <circle className="badge__light" cx={hx} cy={hy} r={size / 2} />
      </g>
    ))}
  </>
);

// The badges with levels: the same object, and more happens around it.
const LEVEL_GLYPHS: Record<string, ReactNode[]> = {
  // A test tube, a flask, a flask that boils.
  experimenter: [
    <>
      <path d="M8.5 3h7v14a3.5 3.5 0 0 1-7 0z" />
      <path className="badge__shade" d="M12 3h3.5v14a3.5 3.5 0 0 1-3.5 3.5z" />
      <path className="badge__bar" d="M7 3h10" />
      <path className="badge__light" d="M9.8 11h4.4v6a2.2 2.2 0 0 1-4.4 0z" />
    </>,
    FLASK,
    <>
      <g transform="translate(2.4 5) scale(.8)">{FLASK}</g>
      <circle cx="12" cy="3.4" r="1.4" />
      <circle cx="8" cy="5.4" r="0.7" />
      <circle cx="16.2" cy="4.8" r="0.9" />
      <path d="M19.7 8.2q.4 2.4 2.8 2.8-2.4.4-2.8 2.8-.4-2.4-2.8-2.8 2.4-.4 2.8-2.8zM4.3 8.2q.4 2.4 2.8 2.8-2.4.4-2.8 2.8-.4-2.4-2.8-2.8 2.4-.4 2.8-2.8z" />
    </>,
  ],
  // A magnet, its field, what it has caught.
  attractor: [
    MAGNET,
    <>
      <path className="badge__bar" d="M7.2 4.8a5 3.4 0 0 1 9.6 0" />
      <g transform="translate(2.2 5.4) scale(.82)">{MAGNET}</g>
    </>,
    <>
      <path
        className="badge__bar badge__bar--thin"
        d="M4.8 5L3.4 2.4M19.2 5l1.4-2.6"
      />
      <g transform="translate(2.2 5.4) scale(.82)">{MAGNET}</g>
      <path d="M12 1.4q.5 3.3 3.8 3.8-3.3.5-3.8 3.8-.5-3.3-3.8-3.8 3.3-.5 3.8-3.8z" />
    </>,
  ],
  // One nucleus hits two, then three, then all those around it.
  chain_reaction: [
    nuclei(
      6.5,
      4.2,
      [
        [18, 6],
        [18, 18],
      ],
      3
    ),
    nuclei(
      6,
      3.8,
      [
        [18.5, 4.8],
        [18.5, 12],
        [18.5, 19.2],
      ],
      2.2
    ),
    nuclei(
      12,
      3.4,
      [
        [12, 3.2],
        [19.6, 7.6],
        [19.6, 16.4],
        [12, 20.8],
        [4.4, 16.4],
        [4.4, 7.6],
      ],
      1.8
    ),
  ],
  // A tuning fork that sounds louder and louder.
  resonance: [
    TUNING_FORK,
    <>
      <path
        className="badge__bar"
        d="M3.6 3.5a6 6 0 0 0 0 6.5M20.4 3.5a6 6 0 0 1 0 6.5"
      />
      {TUNING_FORK}
    </>,
    <>
      <path
        className="badge__bar badge__bar--thin"
        d="M6 5a5 5 0 0 0 0 6M18 5a5 5 0 0 1 0 6M2.8 3a13 13 0 0 0 0 10M21.2 3a13 13 0 0 1 0 10"
      />
      <g transform="translate(3.6 3.5) scale(.7)">{TUNING_FORK}</g>
    </>,
  ],
};

/** The drawing alone. Each level has its own, and its colour: the badge's, then
 *  silver, then gold. */
export function BadgeIcon({ id, level = 1 }: { id: string; level?: number }) {
  return (
    <svg
      className="badge"
      viewBox="0 0 24 24"
      data-badge={id}
      data-level={badgeById[id]?.goals ? level : undefined}
      aria-hidden="true"
    >
      {LEVEL_GLYPHS[id]?.[Math.max(level, 1) - 1] ?? GLYPHS[id]}
    </svg>
  );
}

const LEVELS = ["I", "II", "III"];

/** "Resonance II": the level only where there is more than one. */
export function useBadgeName() {
  const { t } = useTranslation();
  return (id: string, level: number) => {
    const badge: Definition | undefined = badgeById[id];
    if (!badge) return id;
    return badge.goals
      ? `${t(badge.name)} ${LEVELS[level - 1] ?? ""}`
      : t(badge.name);
  };
}

/** Next to the nickname. Buttons, so that a tap or the keyboard opens the note. */
export function BadgeRow({ badges }: { badges: MemberBadge[] }) {
  const { t } = useTranslation();
  const nameOfBadge = useBadgeName();
  const levels = new Map(badges.map(({ badge, level }) => [badge, level]));
  const owned = (BADGES as Definition[]).filter(({ id }) => levels.has(id));
  if (owned.length === 0) return null;
  return (
    <ul className="badge-row" aria-label={t("Badges")}>
      {owned.map(({ id, how, goals }) => {
        const level = levels.get(id) ?? 1;
        return (
          <li key={id}>
            <button type="button">
              <BadgeIcon id={id} level={level} />
              <span className="badge-row__note">
                <b>{nameOfBadge(id, level)}</b>
                <small>
                  {t(how)}
                  {goals ? `: ${goals[level - 1]}` : null}
                </small>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Every badge, also the ones to get. `badges` is null until loaded. */
export function BadgeCollection({
  badges,
  ownedOnly = false,
}: {
  badges: MemberBadge[] | null;
  ownedOnly?: boolean;
}) {
  const { t } = useTranslation();
  const nameOfBadge = useBadgeName();
  const levels = new Map(badges?.map(({ badge, level }) => [badge, level]));
  return (
    <ul className="badge-collection" aria-busy={badges === null}>
      {(BADGES as Definition[]).map(({ id, how, goals }) => {
        const level = levels.get(id) ?? 0;
        if (ownedOnly && level === 0) return null;
        return (
          <li key={id} data-owned={level > 0 || undefined}>
            <BadgeIcon id={id} level={level} />
            <div>
              <h3>{nameOfBadge(id, Math.max(level, 1))}</h3>
              <p>
                {t(how)}
                {goals
                  ? `: ${ownedOnly ? goals[level - 1] : goals.join(" · ")}`
                  : null}
              </p>
              {badges && level === 0 ? (
                <span className="sr-only">{t("Not earned yet")}</span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
