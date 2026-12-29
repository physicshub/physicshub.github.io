"use client";
// Asks before loading Google Analytics and Microsoft Clarity, and loads them
// only after a yes. Refusing is as easy as accepting, and changes nothing else.
// Never in an embed: the page around it is someone else's. Nothing is loaded
// meanwhile, so there is no hurry: it waits until the reader has scrolled or
// opened a second page, and doesn't cover the first thing they came for.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Script from "next/script";
import useAnalyticsConsent, {
  answerAnalytics,
} from "../hooks/useAnalyticsConsent";
import useTranslation from "../hooks/useTranslation";

const SCROLLED = 400; // px

/** Has the reader settled in? */
function useSettled() {
  const [settled, setSettled] = useState(false);
  const pathname = usePathname();
  const first = useRef(pathname);
  useEffect(() => {
    if (settled) return;
    const check = () => {
      if (pathname !== first.current || window.scrollY > SCROLLED)
        setSettled(true);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, [settled, pathname]);
  return settled;
}

export default function AnalyticsConsent() {
  const { t, meta } = useTranslation();
  const consent = useAnalyticsConsent();
  const settled = useSettled();

  if (consent === "pending" || consent === "no") return null;
  if (document.body.dataset.embed === "1") return null;

  if (consent === "yes")
    return (
      <>
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
              (function(c,l,a,r,i,t,y){
                  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "xpg8g0yoq0");
              clarity('consent');
            `}
        </Script>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-ELZTKTE86N"
          strategy="afterInteractive"
        />
        <Script id="ga-init" strategy="afterInteractive">
          {`
              window.dataLayer = window.dataLayer || [];
              window.gtag = function(){dataLayer.push(arguments);};
              gtag('js', new Date());
              gtag('config', 'G-ELZTKTE86N');
            `}
        </Script>
      </>
    );

  if (consent === "unasked" && !settled) return null;

  return (
    <section
      className={`consent ${meta?.completed ? "notranslate" : ""}`.trim()}
      aria-label={t("Cookies for statistics")}
    >
      <p>
        {t(
          "May we use Google Analytics and Microsoft Clarity cookies to see which pages help? The site is the same if you say no."
        )}{" "}
        <Link href="/privacy">{t("Privacy Policy")}</Link>
      </p>
      <div>
        <button
          type="button"
          className="ph-btn ph-btn--ghost"
          onClick={() => answerAnalytics("no")}
        >
          {t("No, thanks")}
        </button>
        <button
          type="button"
          className="ph-btn ph-btn--ghost"
          onClick={() => answerAnalytics("yes")}
        >
          {t("Yes, that's fine")}
        </button>
      </div>
    </section>
  );
}
