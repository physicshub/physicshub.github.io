// The site's own events, sent to the two analytics tools app/layout.tsx loads.
// Name what was done, never who did it or what they typed: no ids, nicknames,
// titles or input values.

type Tools = {
  gtag?: (command: "event", name: string, params?: object) => void;
  clarity?: (command: "event", name: string) => void;
};

export type TrackedEvent =
  | "simulation_start"
  | "parameter_change"
  | "preset_try"
  | "preset_publish"
  | "share"
  | "sign_up";

export function track(name: TrackedEvent, params?: Record<string, string>) {
  if (typeof window === "undefined") return;
  const { gtag, clarity } = window as unknown as Tools; // absent when blocked
  gtag?.("event", name, params);
  clarity?.("event", name);
}
