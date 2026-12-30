"use client";
// Questions and answers at the end of a page. The same items feed the page's
// FAQPage data (utils/pageSchema.js), so what crawlers read is what is shown.
import useTranslation from "../hooks/useTranslation.ts";

export default function FaqSection({ items }) {
  const { t } = useTranslation();
  return (
    <section id="faq">
      <h2>{t("Frequently asked questions")}</h2>
      <div className="pj-faq">
        {items.map(({ q, a }) => (
          <div key={q}>
            <h3>{t(q)}</h3>
            <p>{t(a)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
