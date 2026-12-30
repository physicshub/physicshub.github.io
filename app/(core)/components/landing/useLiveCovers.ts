import { useEffect } from "react";

/**
 * Moves the covers inside `ref`: every `[data-cover="<Simulation>"]` on screen
 * is redrawn at each frame by its own function of time (diagrams/covers.js,
 * loaded only when the first one shows up). With `data-paused` it waits.
 */
export default function useLiveCovers(
  ref: React.RefObject<HTMLElement | null>
) {
  useEffect(() => {
    const root = ref.current;
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const clocks = new Map<HTMLElement, number>();
    const shown = new Set<HTMLElement>();
    let draw: ((name: string, t: number) => string) | null = null;
    let raf = 0;
    let last = 0;
    let gone = false;

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      for (const el of shown) {
        if ("paused" in el.dataset) continue;
        const t = (clocks.get(el) ?? 0) + dt;
        clocks.set(el, t);
        el.querySelector(".dg-live")!.innerHTML = draw!(el.dataset.cover!, t);
      }
      raf = shown.size ? requestAnimationFrame(frame) : 0;
    };
    const run = () => {
      if (raf || gone || !draw || !shown.size) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        shown[isIntersecting ? "add" : "delete"](target as HTMLElement);
      }
      if (!shown.size) return;
      if (draw) run();
      else {
        import("../../diagrams/covers.js").then((covers) => {
          draw = covers.coverFrame;
          run();
        });
      }
    });
    root.querySelectorAll("[data-cover]").forEach((el) => io.observe(el));
    return () => {
      gone = true;
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [ref]);
}
