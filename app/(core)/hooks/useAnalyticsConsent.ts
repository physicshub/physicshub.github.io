"use client";
// The reader's answer to the analytics question, kept on the device. Google
// Analytics and Clarity are not loaded until it is "yes" (AnalyticsConsent).
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "physicshub-analytics";
// What the two tools leave behind: _ga, _ga_<id>, _clck, _clsk.
const COOKIES = /^(_ga(_\w+)?|_clck|_clsk)$/;

type Answer = "yes" | "no";
/** "pending" on the server and until storage has been read; "asking" once the
 *  reader opened the question from the footer. */
type Consent = Answer | "unasked" | "asking" | "pending";

let state: Consent = "pending";
const listeners = new Set<() => void>();

function read(): Consent {
  if (state !== "pending") return state;
  state = "unasked";
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "yes" || stored === "no") state = stored;
  } catch {
    // Storage blocked: ask, for this page only.
  }
  return state;
}

function set(next: Consent) {
  state = next;
  listeners.forEach((listener) => listener());
}

function deleteCookies() {
  const parts = location.hostname.split(".");
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim();
    if (!COOKIES.test(name)) continue;
    const gone = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    document.cookie = gone;
    // They are set on the widest domain the browser allows.
    parts.forEach((_, i) => {
      document.cookie = `${gone}; domain=.${parts.slice(i).join(".")}`;
    });
  }
}

export function answerAnalytics(answer: Answer) {
  let before: string | null = null;
  try {
    before = localStorage.getItem(STORAGE_KEY);
    localStorage.setItem(STORAGE_KEY, answer);
  } catch {
    // Storage blocked: it asks again on the next page.
  }
  if (answer === "no" && before === "yes") {
    deleteCookies();
    // The scripts already running can only be stopped by leaving the page.
    location.reload();
    return;
  }
  set(answer);
}

/** Ask again (the footer). The stored answer holds until a new one. */
export const reopenAnalyticsQuestion = () => set("asking");

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export default function useAnalyticsConsent() {
  return useSyncExternalStore<Consent>(subscribe, read, () => "pending");
}
