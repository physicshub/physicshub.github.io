"use client";
// When to ask for feedback: once the reader knows the page and has just stopped.
// In a simulation, a pause after two minutes of use; in an article, its end.

import { useCallback, useEffect, useRef } from "react";
import { useFeedback } from "../context/FeedbackProvider";

const USED_MS = 120_000;
const TOUCHES = 5;
const PAUSE_MS = 8_000;
const READ_MS = 60_000;

/** Call the result at every touch of the simulation `id`. */
export function useFeedbackAfterUse(id: string) {
  const { inviteFeedback } = useFeedback();
  const usage = useRef({ since: 0, touches: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    usage.current = { since: 0, touches: 0 };
    return () => clearTimeout(timer.current);
  }, [id]);

  return useCallback(() => {
    if (document.body.dataset.embed === "1") return;
    const now = Date.now();
    usage.current.since ||= now;
    usage.current.touches += 1;
    clearTimeout(timer.current);
    if (usage.current.touches < TOUCHES) return;
    const left = USED_MS - (now - usage.current.since);
    timer.current = setTimeout(inviteFeedback, Math.max(PAUSE_MS, left));
  }, [inviteFeedback]);
}

/** Put the ref on what closes the article. */
export function useFeedbackAtEnd() {
  const { inviteFeedback } = useFeedback();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!end.current) return;
    const opened = Date.now();
    const observer = new IntersectionObserver(([entry]) => {
      // Sooner than that it was skimmed, not read.
      if (entry.isIntersecting && Date.now() - opened > READ_MS)
        inviteFeedback();
    });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [inviteFeedback]);

  return end;
}
