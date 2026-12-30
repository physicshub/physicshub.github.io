"use client";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCheck,
  faFlag,
  faHeart,
  faLink,
} from "@fortawesome/free-solid-svg-icons";
import AtomAvatar from "@/app/(core)/components/account/AtomAvatar";
import Cover from "@/app/(core)/components/Cover.jsx";
import Popup from "@/app/(core)/components/Popup";
import {
  BadgeCollection,
  BadgeRow,
} from "@/app/(core)/components/community/Badges";
import PresetChanges from "@/app/(core)/components/community/PresetChanges";
import StreakPanel from "@/app/(core)/components/community/StreakPanel";
import {
  Failure,
  MemberLink,
  nameOf,
  simulationOf,
  useList,
  type Linked,
} from "@/app/(core)/components/community/PresetList";
import { SECTIONS } from "@/app/(core)/data/chapters.js";
import useAuth, { openSignIn } from "@/app/(core)/hooks/useAuth";
import useTranslation from "@/app/(core)/hooks/useTranslation";
import {
  findMembers,
  getMemberProfile,
  getMyLikes,
  invalidatePresets,
  listCommunityPresets,
  listMemberPresets,
  reportPicture,
  setLiked,
  sortPresets,
  type MemberFound,
  type MemberProfile,
  type Preset,
  type PresetSort,
} from "@/app/(core)/lib/community";
import { isCommunityEnabled } from "@/app/(core)/lib/supabase";
import { simulationCover } from "@/app/(core)/utils/coverName.js";
import { dayOf, lastDays, streakOf } from "@/app/(core)/utils/streak.js";

export default function Community() {
  const { t, meta } = useTranslation();
  const by = useSearchParams().get("by");
  return (
    <main
      className={`pj account ${meta?.completed ? "notranslate" : ""}`.trim()}
    >
      {!isCommunityEnabled ? (
        <>
          <CommunityHead />
          <p className="account-empty">
            {t("Accounts aren't available on this version of the site.")}
          </p>
        </>
      ) : by ? (
        <Member key={by} nickname={by} />
      ) : (
        <Feed />
      )}
    </main>
  );
}

export function CommunityHead() {
  const { t } = useTranslation();
  return (
    <header>
      <h1>{t("Community")}</h1>
      <p className="pj-lead">
        {t(
          "Setups published by the people who use PhysicsHub. Open one, change its values and share your own version."
        )}
      </p>
    </header>
  );
}

/** The list in the order the reader picks. */
function useSorted(items: Linked<Preset>[] | null) {
  const { t } = useTranslation();
  const [sort, setSort] = useState<PresetSort>("new");
  const sorted = useMemo(
    () => items && sortPresets(items, sort),
    [items, sort]
  );
  const control = (
    <div
      className="community-presets__sort"
      role="group"
      aria-label={t("Order")}
    >
      {(["new", "top"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={sort === option}
          className={sort === option ? "is-active" : ""}
          onClick={() => setSort(option)}
        >
          {option === "top" ? t("Top") : t("New")}
        </button>
      ))}
    </div>
  );
  return { sorted, control };
}

function Feed() {
  const { t } = useTranslation();
  const list = useList<Preset>(listCommunityPresets, "");
  const { sorted, control } = useSorted(list.items);
  return (
    <>
      <CommunityHead />
      <div className="member-body">
        <Members />
        <section>
          <div className="member-bar">
            <h2>{t("Published presets")}</h2>
            {control}
          </div>
          <Presets {...list} items={sorted} withAuthor />
        </section>
      </div>
    </>
  );
}

// The most active members, or those with the nickname being typed.
function Members() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState<MemberFound[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const query = search.trim();

  useEffect(() => {
    let stale = false;
    const timer = setTimeout(
      () =>
        findMembers(query).then(
          ({ data, error }) => {
            if (stale) return;
            setError(error);
            if (!error) setMembers(data);
          },
          () => !stale && setError(/* i18n */ "The members couldn't be loaded.")
        ),
      query ? 300 : 0
    );
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <section data-clarity-mask="True">
      <div className="member-bar">
        <h2>{t("Members")}</h2>
        <input
          className="popup-input"
          type="search"
          maxLength={32}
          autoComplete="off"
          placeholder={t("Find a member")}
          aria-label={t("Find a member")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <Failure error={error} />
      {members?.length === 0 ? (
        <p className="account-empty" role="status">
          {t("Nobody here has this nickname.")}
        </p>
      ) : null}
      <ul className="member-list" aria-busy={!members && !error}>
        {members
          ? members.map(({ nickname, presets, picture }) => (
              <li key={nickname}>
                <Link href={`/community?by=${encodeURIComponent(nickname)}`}>
                  <AtomAvatar name={nickname} image={picture} />
                  <span>
                    <b className="notranslate">{nickname}</b>
                    <small>
                      {t("Presets")}: {presets}
                    </small>
                  </span>
                </Link>
              </li>
            ))
          : !error &&
            Array.from({ length: 8 }, (_, i) => (
              <li key={i} aria-hidden="true">
                <div className="member-list__empty" />
              </li>
            ))}
      </ul>
    </section>
  );
}

function Member({ nickname }: { nickname: string }) {
  const { t, language } = useTranslation();
  const { displayName } = useAuth();
  const list = useList<Preset>(listMemberPresets, nickname);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const { items } = list;
  const { sorted, control } = useSorted(items);
  const mine = displayName === nickname;

  useEffect(() => {
    let stale = false;
    getMemberProfile(nickname).then(
      ({ data, error }) => {
        if (stale) return;
        setProfile(data);
        setFailure(
          error ?? (data ? null : /* i18n */ "Nobody here has this nickname.")
        );
      },
      () => !stale && setFailure(/* i18n */ "This profile couldn't be loaded.")
    );
    return () => {
      stale = true;
    };
  }, [nickname]);

  const back = (
    <Link className="member-back" href="/community">
      <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
      {t("See the whole community")}
    </Link>
  );
  if (failure)
    return (
      <>
        {back}
        <h1 className="notranslate" data-clarity-mask="True">
          {nickname}
        </h1>
        <Failure error={failure} />
      </>
    );

  const numbers = [
    [t("Published presets"), items?.length],
    [t("Simulations"), items && new Set(items.map((p) => p.sim_id)).size],
    [t("Likes received"), items?.reduce((sum, p) => sum + p.likes_count, 0)],
    [t("Remixes made by others"), profile?.remixes],
  ] as const;
  // The owner receives the private streak too: here they see what others see.
  const shown = profile?.show_streak ? profile.streak : null;
  const badges =
    profile?.badges.filter(
      ({ badge }) => badge !== "resonance" || profile.show_streak
    ) ?? null;
  const joined =
    profile &&
    new Date(`${profile.joined}-15T00:00:00Z`).toLocaleDateString(
      language || "en",
      { year: "numeric", month: "long" }
    );

  return (
    <>
      {back}
      {/* Clarity never records nicknames (see the privacy policy). */}
      <header className="member-head" data-clarity-mask="True">
        <AtomAvatar name={nickname} image={profile?.picture} />
        <div>
          <h1 className="notranslate">{nickname}</h1>
          <p>{joined ? `${t("Member since")} ${joined}` : t("Loading…")}</p>
          <BadgeRow badges={badges ?? []} />
        </div>
        <div className="account-actions">
          <CopyLink />
          {mine ? (
            <Link className="ph-btn ph-btn--ghost" href="/account">
              {t("Your account")}
            </Link>
          ) : profile?.picture ? (
            <ReportPicture memberId={profile.id} />
          ) : null}
        </div>
      </header>
      <dl className="member-stats">
        {numbers.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value ?? "–"}</dd>
          </div>
        ))}
      </dl>
      <div className="member-body">
        <div className="member-columns">
          <section>
            <h2>{t("Badges")}</h2>
            {badges?.length === 0 ? (
              <p className="account-empty">{t("No badges yet.")}</p>
            ) : (
              <BadgeCollection badges={badges} ownedOnly />
            )}
          </section>
          <section>
            <h2>{t("Favourite topics")}</h2>
            <Topics presets={items} />
          </section>
        </div>
        {shown ? <PublicStreak streak={shown} /> : null}
        <section>
          <div className="member-bar">
            <h2>{t("Published presets")}</h2>
            {items && items.length > 1 ? control : null}
          </div>
          <Presets {...list} items={sorted} mine={mine} />
        </section>
      </div>
    </>
  );
}

// What they publish about, by the sections of /simulations.
function Topics({ presets }: { presets: Preset[] | null }) {
  const { t } = useTranslation();
  const topics = SECTIONS.map(({ id, name }) => ({
    id,
    name,
    count:
      presets?.filter((p) => simulationOf(p.sim_id)?.section === id).length ??
      0,
  }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);
  if (topics.length === 0)
    return (
      <p className="account-empty">
        {presets ? t("No presets yet.") : t("Loading…")}
      </p>
    );
  return (
    <ul className="member-topics">
      {topics.map(({ id, name, count }) => (
        <li
          key={id}
          style={{ "--share": count / topics[0].count } as CSSProperties}
        >
          <span>{t(name)}</span>
          <b>{count}</b>
          <i aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
}

function CopyLink() {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      // Clipboard can be blocked (insecure context, permissions); nothing to do.
    }
  };
  return (
    <button type="button" className="ph-btn ph-btn--ghost" onClick={copy}>
      <FontAwesomeIcon icon={copied ? faCheck : faLink} aria-hidden="true" />{" "}
      {copied ? t("Link copied!") : t("Copy link")}
    </button>
  );
}

function ReportPicture({ memberId }: { memberId: string }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reported, setReported] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setOpen(false);
    setError(null);
  };
  const report = async () => {
    setBusy(true);
    const { error } = await reportPicture(memberId);
    setBusy(false);
    setError(error);
    if (error) return;
    setReported(true);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className="ph-btn ph-btn--quiet"
        disabled={reported}
        onClick={() => (user ? setOpen(true) : openSignIn())}
      >
        <FontAwesomeIcon
          icon={reported ? faCheck : faFlag}
          aria-hidden="true"
        />{" "}
        {reported ? t("Reported") : t("Report picture")}
      </button>
      <Popup
        isOpen={open}
        onClose={close}
        size="sm"
        icon={faFlag}
        popupContent={{
          title: "Report picture",
          description:
            "Report this picture as inappropriate? Pictures reported by several people are hidden.",
          buttons: [
            { label: "Cancel", onClick: close },
            {
              label: "Report",
              type: "primary",
              onClick: report,
              disabled: busy,
            },
          ],
        }}
      >
        {error ? (
          <p className="account-error" role="alert">
            {t(error)}
          </p>
        ) : null}
      </Popup>
    </>
  );
}

// Only the latest run of days is public, not every day.
function PublicStreak({
  streak: { last_day, days: length, longest },
}: {
  streak: NonNullable<MemberProfile["streak"]>;
}) {
  const { t } = useTranslation();
  const days = useMemo(() => lastDays(last_day, length), [last_day, length]);
  return (
    <section>
      <h2>{t("Streak")}</h2>
      <StreakPanel
        days={days}
        streak={streakOf(days, dayOf())}
        longest={longest}
        latestOnly
      />
    </section>
  );
}

/** The hearts: which are the reader's, and pressing one. */
function useLikes({
  items,
  patch,
  setError,
}: Pick<ReturnType<typeof useList<Preset>>, "items" | "patch" | "setError">) {
  const { user } = useAuth();
  const userId = user?.id;
  const [liked, setLikedIds] = useState<Set<string>>(new Set());
  const pending = useRef(new Set<string>());

  // One request per list, not one per like.
  const ids = useMemo(
    () =>
      (items ?? [])
        .map(({ id }) => id)
        .sort()
        .join(","),
    [items]
  );
  useEffect(() => {
    let stale = false;
    if (userId && ids)
      getMyLikes(ids.split(",")).then(
        ({ data }) => !stale && setLikedIds(data)
      );
    else setLikedIds(new Set());
    return () => {
      stale = true;
    };
  }, [userId, ids]);

  const toggle = async ({ id, sim_id }: Preset) => {
    if (!userId) return openSignIn();
    if (pending.current.has(id)) return;
    pending.current.add(id);
    const like = !liked.has(id);
    // Shown at once, taken back if the database refuses.
    const show = (on: boolean) => {
      setLikedIds((current) => {
        const next = new Set(current);
        if (on) next.add(id);
        else next.delete(id);
        return next;
      });
      patch(id, ({ likes_count }) => ({
        likes_count: Math.max(0, likes_count + (on ? 1 : -1)),
      }));
    };
    show(like);
    const { error } = await setLiked(id, like, userId);
    pending.current.delete(id);
    setError(error);
    if (error) show(!like);
    else invalidatePresets(sim_id); // the list on the simulation's page
  };

  return { liked, toggle, userId };
}

function Presets({
  items,
  error,
  setError,
  patch,
  withAuthor = false,
  mine = false,
}: ReturnType<typeof useList<Preset>> & {
  withAuthor?: boolean;
  /** The reader's own page. */
  mine?: boolean;
}) {
  const { t } = useTranslation();
  const { liked, toggle, userId } = useLikes({ items, patch, setError });

  // A link to one of them (the news): it exists only now.
  const loaded = items !== null;
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (loaded && id)
      document.getElementById(id)?.scrollIntoView({ block: "center" });
  }, [loaded]);

  if (!items)
    return error ? (
      <Failure error={error} />
    ) : (
      <ul className="community-grid" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <li key={i} className="preset-card preset-card--skeleton" />
        ))}
      </ul>
    );
  return (
    <>
      <Failure error={error} />
      <ul className="community-grid">
        {items.map((preset) => (
          <Card
            key={preset.id}
            preset={preset}
            original={items.find(({ id }) => id === preset.remix_of)?.title}
            withAuthor={withAuthor}
            liked={liked.has(preset.id)}
            own={preset.author_id === userId}
            onLike={() => toggle(preset)}
          />
        ))}
        {withAuthor || mine || items.length === 0 ? (
          <li className="preset-card preset-card--invite">
            <p>
              {items.length === 0
                ? t("No presets yet.")
                : t("Found a setup worth showing?")}{" "}
              {withAuthor || mine
                ? t("Open a simulation and press “Share your setup”.")
                : null}
            </p>
            {withAuthor || mine ? (
              <Link className="ph-btn ph-btn--ghost" href="/simulations">
                {t("Browse simulations")}
              </Link>
            ) : null}
          </li>
        ) : null}
      </ul>
    </>
  );
}

function Card({
  preset,
  original,
  withAuthor,
  liked,
  own,
  onLike,
}: {
  preset: Linked<Preset>;
  /** Title of the preset this one was made from, when it is in the list. */
  original?: string;
  withAuthor: boolean;
  liked: boolean;
  own: boolean;
  onLike: () => void;
}) {
  const { t, language } = useTranslation();
  const cover = simulationCover(simulationOf(preset.sim_id)?.link);
  const author = preset.author?.display_name;
  const likeLabel = own ? t("Likes received") : liked ? t("Unlike") : t("Like");
  return (
    <li id={preset.id}>
      <article className="preset-card preset-card--cover">
        {cover ? <Cover name={cover} title={nameOf(preset.sim_id)} /> : null}
        <h2 className="preset-card__title">
          {/* Not a Link: a simulation reads its values from the address while
              it renders, before a client navigation has changed it. */}
          <a className="notranslate" href={preset.href}>
            {preset.title}
          </a>
        </h2>
        <p className="preset-card__meta">
          {t(nameOf(preset.sim_id))} ·{" "}
          <time dateTime={preset.created_at}>
            {new Date(preset.created_at).toLocaleDateString(language || "en", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </time>
          {preset.remix_of ? (
            <>
              {" "}
              · {t("Remix")}
              {original ? (
                <span className="notranslate">: “{original}”</span>
              ) : null}
            </>
          ) : null}
        </p>
        {preset.description ? (
          <p className="preset-card__description notranslate">
            {preset.description}
          </p>
        ) : null}
        <PresetChanges changes={preset.changes} />
        <div className="preset-card__actions">
          {withAuthor ? (
            <span className="preset-card__author">
              <AtomAvatar name={author ?? null} />
              <MemberLink name={author} />
            </span>
          ) : null}
          <button
            type="button"
            className={`preset-card__icon-btn ${liked ? "is-liked" : ""}`}
            onClick={onLike}
            disabled={own}
            aria-pressed={own ? undefined : liked}
            aria-label={`${likeLabel}: ${preset.title} (${preset.likes_count})`}
            title={likeLabel}
          >
            <FontAwesomeIcon icon={faHeart} />
            {preset.likes_count}
          </button>
        </div>
      </article>
    </li>
  );
}
