"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faHeart } from "@fortawesome/free-solid-svg-icons";
import AtomAvatar from "@/app/(core)/components/account/AtomAvatar";
import Cover from "@/app/(core)/components/Cover.jsx";
import PresetChanges from "@/app/(core)/components/community/PresetChanges";
import {
  Failure,
  MemberLink,
  nameOf,
  simulationOf,
  useList,
  type Linked,
} from "@/app/(core)/components/community/PresetList";
import useAuth, { openSignIn } from "@/app/(core)/hooks/useAuth";
import useTranslation from "@/app/(core)/hooks/useTranslation";
import {
  getMyLikes,
  invalidatePresets,
  listCommunityPresets,
  listMemberPresets,
  setLiked,
  sortPresets,
  type Preset,
  type PresetSort,
} from "@/app/(core)/lib/community";
import { isCommunityEnabled } from "@/app/(core)/lib/supabase";
import { simulationCover } from "@/app/(core)/utils/coverName.js";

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

function Feed() {
  const { t } = useTranslation();
  const [sort, setSort] = useState<PresetSort>("new");
  const list = useList<Preset>(listCommunityPresets, "");
  const { items } = list;
  const sorted = useMemo(
    () => items && sortPresets(items, sort),
    [items, sort]
  );
  return (
    <>
      <CommunityHead />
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
      <Presets {...list} items={sorted} withAuthor />
    </>
  );
}

async function loadMember(nickname: string) {
  const { data, error } = await listMemberPresets(nickname);
  return {
    data: data ?? [],
    error: error ?? (data ? null : /* i18n */ "Nobody here has this nickname."),
  };
}

function Member({ nickname }: { nickname: string }) {
  const { t } = useTranslation();
  const { displayName } = useAuth();
  const list = useList<Preset>(loadMember, nickname);
  const { items, error } = list;
  const likes = items?.reduce((sum, preset) => sum + preset.likes_count, 0);
  const mine = displayName === nickname;
  return (
    <>
      <Link className="member-back" href="/community">
        <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
        {t("See the whole community")}
      </Link>
      {/* Clarity never records nicknames (see the privacy policy). */}
      <header className="member-head" data-clarity-mask="True">
        <AtomAvatar name={nickname} />
        <div>
          <h1 className="notranslate">{nickname}</h1>
          <p>
            {items ? (
              <>
                <span>
                  {t("Published presets")}: <b>{items.length}</b>
                </span>
                <span>
                  {t("Likes received")}: <b>{likes}</b>
                </span>
              </>
            ) : error ? null : (
              t("Loading…")
            )}
          </p>
        </div>
        {mine ? (
          <Link className="ph-btn ph-btn--ghost" href="/account">
            {t("Your account")}
          </Link>
        ) : null}
      </header>
      <Presets {...list} mine={mine} />
    </>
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
