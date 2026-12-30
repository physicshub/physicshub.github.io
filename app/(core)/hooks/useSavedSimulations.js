"use client";
// Which of these simulations (ids) have a setup kept with the Save button, on
// this device or on the account.
import { useEffect, useState } from "react";
import useAuth from "./useAuth.ts";
import { listSavedSimulations } from "../lib/community.ts";

export default function useSavedSimulations(ids) {
  const { user } = useAuth();
  const userId = user?.id;
  const [saved, setSaved] = useState([]);
  useEffect(() => {
    let stale = false;
    let local = [];
    try {
      // The key createSimulation saves under: the path without slashes.
      local = ids.filter((id) => localStorage.getItem(`simulations${id}`));
    } catch {
      // Storage blocked: only the account's.
    }
    setSaved(local);
    if (userId)
      listSavedSimulations(userId).then(
        ({ data }) => !stale && setSaved([...local, ...(data ?? [])]),
        () => {} // offline: what is on this device still shows
      );
    return () => {
      stale = true;
    };
  }, [ids, userId]);
  return saved;
}
