"use client";
// What happened to the user's presets: likes (only how many, they are private)
// and new versions made from them; and the badges the user got. Loaded once per
// page load by AccountMenu, which also shows the unread count on its button.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCodeBranch, faHeart } from "@fortawesome/free-solid-svg-icons";
import useTranslation from "../../hooks/useTranslation";
import { BadgeIcon, useBadgeName } from "../community/Badges";
import {
  listNotifications,
  markNotificationsRead,
  type Notification,
} from "../../lib/community";

export function useNotifications(userId?: string) {
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let stale = false;
    setItems([]);
    setUnread(0);
    if (userId && document.body.dataset.embed !== "1")
      listNotifications().then(
        ({ data }) => {
          if (stale) return;
          setItems(data);
          setUnread(data.filter((item) => item.unread).length);
        },
        () => {} // offline: no news
      );
    return () => {
      stale = true;
    };
  }, [userId]);

  /** The list keeps its marks: they say what is new while it is being read. */
  const markRead = useCallback(() => {
    if (unread === 0) return;
    setUnread(0);
    markNotificationsRead().catch(() => {});
  }, [unread]);

  return { items, unread, markRead };
}

/** "2 hours ago", in the reader's language. */
function ago(date: string, language: string) {
  const minutes = (Date.parse(date) - Date.now()) / 60_000;
  const format = new Intl.RelativeTimeFormat(language || "en", {
    numeric: "auto",
  });
  if (minutes > -60) return format.format(Math.round(minutes), "minute");
  if (minutes > -60 * 24)
    return format.format(Math.round(minutes / 60), "hour");
  const days = Math.round(minutes / 60 / 24);
  return days > -30
    ? format.format(days, "day")
    : format.format(Math.round(days / 30), "month");
}

const hrefOf = ({ kind, actor, preset_id }: Notification) =>
  kind === "remix"
    ? `/community?by=${encodeURIComponent(actor ?? "")}#${preset_id}`
    : kind === "badge"
      ? "/account#badges"
      : "/account#presets";

export default function Notifications({
  items,
  onNavigate,
}: {
  items: Notification[];
  onNavigate: () => void;
}) {
  const { t, language } = useTranslation();
  const badgeName = useBadgeName();
  const fresh = items.filter((item) => item.unread).length;
  return (
    <section className="account-menu__news" aria-labelledby="account-news">
      <h2 id="account-news" className="suggest__title">
        {t("News")}
        {fresh ? (
          <span>
            {t("New")}: {fresh}
          </span>
        ) : null}
      </h2>
      {items.length === 0 ? (
        <p>{t("Likes, remixes and new badges will appear here.")}</p>
      ) : null}
      <ul>
        {items.map((item) => (
          <li
            key={`${item.kind} ${item.preset_id ?? item.badge} ${item.level}`}
          >
            <Link
              href={hrefOf(item)}
              className="account-menu__item"
              data-unread={item.unread || undefined}
              onClick={onNavigate}
            >
              {item.kind === "badge" ? (
                <BadgeIcon id={item.badge ?? ""} level={item.level ?? 1} />
              ) : (
                <i className="account-menu__kind" data-kind={item.kind}>
                  <FontAwesomeIcon
                    icon={item.kind === "remix" ? faCodeBranch : faHeart}
                  />
                </i>
              )}
              <span>
                <b>
                  {item.kind === "remix" ? (
                    <>
                      {t("New version by")}{" "}
                      <span className="notranslate">{item.actor}</span>
                    </>
                  ) : item.kind === "badge" ? (
                    badgeName(item.badge ?? "", item.level ?? 1)
                  ) : (
                    <>
                      {t("Likes received")}: {item.likes}
                    </>
                  )}
                </b>
                <small>
                  {item.kind === "badge" ? (
                    <span>{t("New badge")}</span>
                  ) : (
                    <span className="notranslate">{item.title}</span>
                  )}
                  <time dateTime={item.happened_at}>
                    {ago(item.happened_at, language)}
                  </time>
                </small>
              </span>
              {item.unread ? (
                <i className="account-menu__new">
                  <span className="sr-only">{t("New")}</span>
                </i>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
