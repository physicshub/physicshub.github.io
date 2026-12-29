import { useEffect } from "react";

export const lerp = (p: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (p - from) / (to - from)));

/** Calls back with 0 → 1 while `ref` scrolls through the viewport. */
export default function useScrollProgress(
  ref: React.RefObject<HTMLElement | null>,
  onProgress: (p: number) => void,
  pinned: boolean
) {
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const { top, height } = el.getBoundingClientRect();
      const vh = window.innerHeight;
      onProgress(
        pinned
          ? lerp(-top, 0, Math.max(1, height - vh))
          : lerp(vh - top, 0, vh + height)
      );
    };
    const queue = () => {
      raf ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [ref, onProgress, pinned]);
}
