"use client";
// The last simulations used on this device and the days a simulation was used:
// "Continue" on /simulations and the streak. The simulations never leave the
// device; the days are also kept on the account, so the streak follows its
// owner. A store without provider, like useCurriculum.

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import useAuth from "./useAuth";
import { addActiveDay, listActiveDays } from "../lib/community";
import { dayOf, lastDays, streakOf } from "../utils/streak.js";
import { track } from "../utils/track";

const STORAGE_KEY = "physicshub-activity";
const SENT_KEY = "physicshub-activity-sent"; // "<user id> <day>": last day saved on the account
const MAX_DAYS = 100;
const MAX_RECENT = 4;

interface Activity {
  /** Latest first. */
  recent: string[];
  /** Latest first, YYYY-MM-DD. */
  days: string[];
}

const EMPTY: Activity = { recent: [], days: [] };

let state: Activity | null = null; // null: not read yet
const listeners = new Set<() => void>();

const strings = (value: unknown, pattern: RegExp) =>
  Array.isArray(value)
    ? value.filter((item) => typeof item === "string" && pattern.test(item))
    : [];

function read(): Activity {
  if (state) return state;
  state = EMPTY;
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    state = {
      recent: strings(stored?.recent, /^[A-Za-z0-9]+$/),
      days: strings(stored?.days, /^\d{4}-\d{2}-\d{2}$/),
    };
  } catch {
    // Storage blocked or unreadable: this visit only.
  }
  return state;
}

const latest = (item: string, list: string[], max: number) =>
  [item, ...list.filter((other) => other !== item)].slice(0, max);

const started = new Set<string>();
let sending = false;

async function sendDay(userId: string, day: string) {
  const mark = `${userId} ${day}`;
  if (sending) return;
  try {
    if (localStorage.getItem(SENT_KEY) === mark) return;
    sending = true;
    const { error } = await addActiveDay(day);
    if (!error) localStorage.setItem(SENT_KEY, mark);
  } catch {
    // Offline or storage blocked: the next use tries again.
  } finally {
    sending = false;
  }
}

/** The reader touched a simulation: its canvas, its bar or its parameters. */
export function noteActivity(simId: string, userId?: string) {
  if (!simId || document.body.dataset.embed === "1") return;
  if (!started.has(simId)) {
    started.add(simId);
    track("simulation_start", { simulation: simId });
  }
  const today = dayOf();
  const { recent, days } = read();
  if (recent[0] !== simId || days[0] !== today) {
    state = {
      recent: latest(simId, recent, MAX_RECENT),
      days: latest(today, days, MAX_DAYS),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage blocked: this visit only.
    }
    listeners.forEach((listener) => listener());
  }
  if (userId) sendDay(userId, today);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// One request per page load, shared by every place that shows the streak.
let cloud: { userId: string; days: Promise<string[]> } | null = null;

function cloudDays(userId: string) {
  if (cloud?.userId !== userId)
    cloud = {
      userId,
      days: listActiveDays().then(
        ({ data }) => data,
        () => []
      ),
    };
  return cloud.days;
}

export default function useActivity() {
  const { user } = useAuth();
  const userId = user?.id;
  const { recent, days } = useSyncExternalStore(subscribe, read, () => EMPTY);
  const [saved, setSaved] = useState<string[]>([]);

  useEffect(() => {
    let stale = false;
    setSaved([]);
    if (userId) cloudDays(userId).then((days) => !stale && setSaved(days));
    return () => {
      stale = true;
    };
  }, [userId]);

  return useMemo(() => {
    const today = dayOf();
    return {
      recent,
      /** Every day known, from this device and the account, in no order. */
      days: [...days, ...saved],
      streak: streakOf([...days, ...saved], today),
      /** The last seven days, today last: was a simulation used? */
      week: lastDays(today, 7).map(
        (day) => days.includes(day) || saved.includes(day)
      ),
      activeToday: days.includes(today) || saved.includes(today),
    };
  }, [recent, days, saved]);
}
