"use client";
// The cover as a real picture (public/covers, one file per theme, written by
// `npm run generate:og`), so image search can index it. A simulation's cover
// also moves: the live drawing (diagrams/covers.js) is laid over the picture
// while its card is pointed at or focused, or crosses the middle of a touch
// screen, and stays where it stopped. With `autoplay` it moves while on screen.
import { useEffect, useRef } from "react";
import useTranslation from "../hooks/useTranslation.ts";
import { COVERS, coverFrame, coverSvg } from "../diagrams/covers.js";
import { coverAlt, coverImage } from "../utils/coverName.js";

export default function Cover({ name, title, autoplay = false }) {
  const { t, language } = useTranslation();
  const ref = useRef(null);
  // The descriptions exist in English only: elsewhere the translated title.
  const alt = language === "en" ? coverAlt(name) : t(title);

  useEffect(() => {
    if (!COVERS[name] || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const el = ref.current;
    const card = el.closest("article") ?? el;
    let [svg, raf, last, time] = [null, 0, 0, 0];

    const frame = (now) => {
      time += Math.min((now - last) / 1000, 1 / 30);
      last = now;
      svg.querySelector(".dg-live").innerHTML = coverFrame(name, time);
      raf = requestAnimationFrame(frame);
    };
    const play = () => {
      if (raf) return;
      if (!svg) {
        el.insertAdjacentHTML("beforeend", coverSvg(name));
        svg = el.lastElementChild;
      }
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const listeners = new AbortController();
    let observer;
    if (autoplay || !matchMedia("(hover: hover)").matches) {
      observer = new IntersectionObserver(
        ([entry]) => (entry.isIntersecting ? play() : stop()),
        autoplay ? {} : { rootMargin: "-50% 0px" }
      );
      observer.observe(card);
    } else {
      const { signal } = listeners;
      card.addEventListener("pointerenter", play, { signal });
      card.addEventListener("focusin", play, { signal });
      card.addEventListener("pointerleave", stop, { signal });
      card.addEventListener("focusout", stop, { signal });
    }
    return () => {
      listeners.abort();
      observer?.disconnect();
      stop();
      svg?.remove();
    };
  }, [name, autoplay]);

  // CSS shows the picture of the current theme; a hidden lazy one isn't fetched.
  return (
    <div className="cover" ref={ref}>
      {[false, true].map((light) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={String(light)}
          className={light ? "cover__light" : "cover__dark"}
          src={coverImage(name, light)}
          alt={alt}
          width={1200}
          height={750}
          loading="lazy"
          decoding="async"
        />
      ))}
    </div>
  );
}
