"use client";
// The site header. From 1024px: logo, sections, search, GitHub, settings, account. Below, a hamburger opens a full-screen menu with everything else. It
// is one panel with two contents, switched in CSS so nothing shifts.

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import useTranslation from "../hooks/useTranslation.ts";
import useDismiss from "../hooks/useDismiss.ts";
import { useSticky } from "../hooks/useSticky";
import { useTheme } from "../hooks/useTheme";
import { Logo } from "./Logo";
import HeaderNav, { PROJECT, SECTIONS, SectionLink } from "./HeaderNav.jsx";
import HeaderSearch from "./HeaderSearch.jsx";
import GitHubStars from "./GitHubStars.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import LanguageSwitcher from "./LanguageSwitcher.jsx";
import CurriculumSelector from "./CurriculumSelector.jsx";
import AccountMenu from "./account/AccountMenu";

export default function Header() {
  const { t, meta } = useTranslation();
  const isSticky = useSticky(50);
  const { toggleMode } = useTheme();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const triggerRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, panelRef, triggerRef);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (open) setOpen(false);
  }

  // On a phone the tiles are a sliding row: open it on the chosen one.
  useEffect(() => {
    if (!open) return;
    for (const input of panelRef.current.querySelectorAll(".tile :checked")) {
      const tile = input.parentElement;
      const row = tile.parentElement;
      row.scrollLeft =
        tile.offsetLeft - (row.clientWidth - tile.offsetWidth) / 2;
    }
  }, [open]);

  return (
    <header
      className={`header ${isSticky ? "sticky" : ""} ${meta?.completed ? "notranslate" : ""}`}
    >
      <div className="header-inner">
        <Logo />
        <HeaderNav />
        <HeaderSearch />
        <GitHubStars />
        <button
          ref={triggerRef}
          type="button"
          className="ph-key header-trigger"
          aria-expanded={open}
          aria-controls="header-panel"
          onClick={() => setOpen((value) => !value)}
        >
          <svg
            className="glyph glyph--sliders"
            viewBox="0 0 20 20"
            aria-hidden="true"
          >
            <path d="M3 5h14M3 10h14M3 15h14" />
            <circle cx="7" cy="5" r="2" />
            <circle cx="13" cy="10" r="2" />
            <circle cx="7" cy="15" r="2" />
          </svg>
          <svg
            className="glyph glyph--burger"
            viewBox="0 0 20 20"
            aria-hidden="true"
          >
            <path d="M2.500 5h15" />
            <path d="M2.500 10h15" />
            <path d="M2.500 15h15" />
          </svg>
          {/* One of the two is display: none, so it names the button right. */}
          <span className="header-trigger__settings">
            <span className="sr-only">{t("Settings")}</span>
          </span>
          <span className="header-trigger__menu">
            <span className="sr-only">{t("Menu")}</span>
          </span>
        </button>
        <AccountMenu />

        <div
          id="header-panel"
          ref={panelRef}
          className="header-panel"
          hidden={!open}
        >
          <div className="header-panel__menu">
            <HeaderSearch onNavigate={close} />
            <nav aria-label={t("Menu")}>
              {[...SECTIONS, ...PROJECT].map((section) => (
                <SectionLink key={section.href} {...section} />
              ))}
            </nav>
            <GitHubStars />
          </div>
          <div className="setting setting__row">
            {t("Theme")}
            <ThemeToggle onToggle={toggleMode} />
          </div>
          <CurriculumSelector />
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
