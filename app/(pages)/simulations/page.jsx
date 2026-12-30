// Server half of /simulations: renders the formulas (so KaTeX stays out of the
// client bundle) and the structured data. The page itself is Catalogue.
import katex from "katex";
import Catalogue from "./_components/Catalogue.jsx";
import chapters, { SECTIONS } from "../../(core)/data/chapters.js";
import overviews from "../../(core)/data/simulationOverviews.js";
import { resolveFormulaRef } from "../../(core)/data/formulas/index.js";
import { SITE_URL } from "../../(core)/constants/site.js";
import {
  coverAlt,
  coverImage,
  simulationCover,
} from "../../(core)/utils/coverName.js";

for (const { name, section } of chapters)
  if (!SECTIONS.some(({ id }) => id === section))
    throw new Error(`${name}: unknown section "${section}" in chapters.js`);

// The first formula of each simulation's overview, by link (the benchmark has
// none).
const formulas = Object.fromEntries(
  chapters.flatMap(({ link }) => {
    const [first] = overviews[link.split("/").pop()].formulas;
    if (!first) return [];
    const { latex } = resolveFormulaRef(first);
    return [
      [
        link,
        katex.renderToString(latex, { output: "html", throwOnError: false }),
      ],
    ];
  })
);

// The benchmark's page is noindex, so it stays out of the structured data.
const indexed = chapters.filter(({ level }) => level !== "tool");
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: indexed.map(({ name, link }, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "LearningResource",
      "@id": `${SITE_URL}${link}#resource`,
      name,
      url: `${SITE_URL}${link}`,
      image: {
        "@type": "ImageObject",
        url: `${SITE_URL}${coverImage(simulationCover(link))}`,
        caption: coverAlt(simulationCover(link)),
      },
    },
  })),
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Catalogue formulas={formulas} builtAt={Date.now()} />
    </>
  );
}
