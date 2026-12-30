"use client";
import { useEffect, type RefObject } from "react";

/**
 * Closes something that floats on Escape (giving the focus back to its trigger)
 * or on a press outside both. `close` must be stable (a state setter wrapped in
 * useCallback).
 */
export default function useDismiss(
  open: boolean,
  close: () => void,
  panel: RefObject<HTMLElement | null>,
  trigger: RefObject<HTMLElement | null>
) {
  useEffect(() => {
    if (!open) return;
    const onPointer = ({ target }: PointerEvent) => {
      if (
        !panel.current?.contains(target as Node) &&
        !trigger.current?.contains(target as Node)
      )
        close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, panel, trigger]);
}
