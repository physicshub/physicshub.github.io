"use client";
// Once per visit, after the reader has made the simulation their own (two
// different parameters changed, then a pause): an invitation to publish it.

import { useEffect, useRef, useState } from "react";
import Invitation, { cannotInvite } from "@/app/(core)/components/Invitation";
import { onInputChanged } from "@/app/(core)/utils/simulationEvents.js";

const SEEN_KEY = "physicshub-publish-invited";
const CHANGES = 2;
const PAUSE_MS = 4000;

const seen = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) !== null;
  } catch {
    return true; // storage blocked: it would come back on every page
  }
};

export default function PublishInvitation({
  onAccept,
}: {
  onAccept: () => void;
}) {
  const [shown, setShown] = useState(false);
  const changed = useRef(new Set<string>());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const stop = onInputChanged((name: string) => {
      changed.current.add(name);
      if (changed.current.size < CHANGES || seen()) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (cannotInvite()) return; // the next change tries again
        sessionStorage.setItem(SEEN_KEY, "1");
        setShown(true);
      }, PAUSE_MS);
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, []);

  if (!shown) return null;
  return (
    <Invitation
      title={/* i18n */ "Nice setup"}
      text={/* i18n */ "Publish it, and others can try it."}
      action={/* i18n */ "Share your setup"}
      onClose={() => setShown(false)}
      onAccept={() => {
        setShown(false);
        onAccept();
      }}
    />
  );
}
