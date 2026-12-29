"use client";
// The sections in the header bar, and the project's own pages behind "Project",
// so the bar stays short. One pill follows the pointer (or the
// focus) from link to link and goes back to the current page on a damped spring
// (--spring in tokens.css). Each section has a glyph that moves by its physics.

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import useDismiss from "../hooks/useDismiss.ts";
import useTranslation from "../hooks/useTranslation.ts";

export const SECTIONS = [
  { href: "/simulations", label: /* i18n */ "Simulations" },
  { href: "/formulas", label: /* i18n */ "Formulas" },
  { href: "/blog", label: /* i18n */ "Articles" },
  { href: "/community", label: /* i18n */ "Community" },
];
export const PROJECT = [
  {
    href: "/about",
    label: /* i18n */ "About",
    hint: /* i18n */ "What it is and who makes it",
  },
  {
    href: "/contribute",
    label: /* i18n */ "Contribute",
    hint: /* i18n */ "Add a simulation, fix a bug, translate",
  },
];

const GLYPHS = {
  // A pendulum: swings.
  "/simulations": (
    <>
      <path d="M5 3.5h10" />
      <g className="glyph-swing">
        <path d="M10 3.5v8.5" />
        <circle cx="10" cy="14" r="2.5" className="glyph-solid" />
      </g>
    </>
  ),
  // A wave on its axes: travels.
  "/formulas": (
    <>
      <path d="M3 3v14h14" />
      <svg x="4" y="3" width="13" height="13" viewBox="0 0 13 13">
        <path
          className="glyph-wave"
          d="M-12 6.5q3-9 6 0t6 0q3-9 6 0t6 0q3-9 6 0t6 0"
        />
      </svg>
    </>
  ),
  // A page: its lines get written.
  "/blog": (
    <>
      <path d="M4.5 2.5h11v15h-11z" />
      <path pathLength="1" className="glyph-write" d="M7.5 7h5" />
      <path pathLength="1" className="glyph-write" d="M7.5 10h5" />
      <path pathLength="1" className="glyph-write" d="M7.5 13h3" />
    </>
  ),
  // Two bodies on a spring: one moves the other.
  "/community": (
    <>
      <circle cx="4.5" cy="10" r="2.5" />
      <circle cx="15.5" cy="10" r="2.5" className="glyph-solid" />
      <path pathLength="1" className="glyph-write" d="M7 10l1-2 2 4 2-4 1 2" />
    </>
  ),
  // An orbit: turns around its nucleus.
  "/about": (
    <>
      <circle cx="10" cy="10" r="2" className="glyph-solid" />
      <g className="glyph-orbit">
        <circle cx="10" cy="10" r="7.5" />
        <circle cx="17.5" cy="10" r="1.6" className="glyph-solid" />
      </g>
    </>
  ),
  // A branch that joins the trunk.
  "/contribute": (
    <>
      <path d="M5.5 6v8" />
      <circle cx="5.5" cy="4" r="2" />
      <circle cx="5.5" cy="16" r="2" />
      <circle cx="14.5" cy="6" r="2" />
      <path
        pathLength="1"
        className="glyph-write"
        d="M14.500 8q0 4-7.500 6.500"
      />
    </>
  ),
  // Translating, on /contribute. A globe: its equator gets drawn.
  translate: (
    <>
      <circle cx="10" cy="10" r="7.5" />
      <ellipse cx="10" cy="10" rx="3.2" ry="7.5" />
      <path pathLength="1" className="glyph-write" d="M2.5 10h15" />
    </>
  ),
};

export const Glyph = ({ of }) => (
  <svg className="glyph" viewBox="0 0 20 20" aria-hidden="true">
    {GLYPHS[of]}
  </svg>
);

export function SectionLink({ href, label }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  return (
    <Link
      href={href}
      className="header-link"
      aria-current={pathname?.startsWith(href) ? "page" : undefined}
    >
      <Glyph of={href} />
      {t(label)}
    </Link>
  );
}

function ProjectMenu() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const triggerRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, panelRef, triggerRef);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="header-link"
        aria-expanded={open}
        aria-controls="project-menu"
        aria-current={
          PROJECT.some(({ href }) => pathname?.startsWith(href)) || undefined
        }
        onClick={() => setOpen((value) => !value)}
      >
        <Glyph of="/about" />
        {t("Project")}
        <svg className="header-link__caret" viewBox="0 0 10 6" aria-hidden>
          <path d="m1 1 4 4 4-4" />
        </svg>
      </button>
      <div
        id="project-menu"
        ref={panelRef}
        className="project-menu"
        hidden={!open}
      >
        {PROJECT.map(({ href, label, hint }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname?.startsWith(href) ? "page" : undefined}
            onClick={close}
          >
            <Glyph of={href} />
            <span>
              <b>{t(label)}</b>
              <small>{t(hint)}</small>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}

export default function HeaderNav() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const navRef = useRef(null);

  const moveTo = useCallback((link) => {
    const nav = navRef.current;
    if (!nav) return;
    if (!link) {
      delete nav.dataset.lit;
      return;
    }
    nav.style.setProperty("--pill-x", `${link.offsetLeft}px`);
    nav.style.setProperty("--pill-w", `${link.offsetWidth}px`);
    if ("lit" in nav.dataset) return;
    // Coming from nowhere: appear in place instead of flying in.
    void nav.offsetWidth;
    nav.dataset.lit = "";
  }, []);

  const rest = useCallback(
    () => moveTo(navRef.current?.querySelector(".header-link[aria-current]")),
    [moveTo]
  );

  // Also after a font or a translation changes the widths.
  useEffect(() => {
    rest();
    const observer = new ResizeObserver(rest);
    observer.observe(navRef.current);
    return () => observer.disconnect();
  }, [rest, pathname]);

  const follow = ({ target }) => {
    const link = target.closest(".header-link");
    if (link) moveTo(link);
  };

  return (
    <nav
      ref={navRef}
      className="header-nav"
      aria-label={t("Main")}
      onPointerOver={follow}
      onFocus={follow}
      onPointerLeave={rest}
      onBlur={rest}
    >
      <span className="header-nav__pill" aria-hidden="true" />
      {SECTIONS.map((section) => (
        <SectionLink key={section.href} {...section} />
      ))}
      <ProjectMenu />
    </nav>
  );
}
