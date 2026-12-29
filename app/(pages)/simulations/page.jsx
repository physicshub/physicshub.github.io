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

const simulations = chapters.filter(({ level }) => level !== "tool");
for (const { name, section } of simulations)
  if (!SECTIONS.some(({ id }) => id === section))
    throw new Error(`${name}: unknown section "${section}" in chapters.js`);

// The first formula of each simulation's overview, by link.
const formulas = Object.fromEntries(
  simulations.map(({ link }) => {
    const { latex } = resolveFormulaRef(
      overviews[link.split("/").pop()].formulas[0]
    );
    return [
      link,
      katex.renderToString(latex, { output: "html", throwOnError: false }),
    ];
  })
);

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: simulations.map(({ name, link }, i) => ({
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
