import katex from "katex";
import chapters, { SECTIONS } from "../../(core)/data/chapters.js";
import { blogsArray } from "../../(core)/data/articles/index.js";
import { formulas } from "../../(core)/data/formulas/index.js";
import { ORG_ID } from "../../(core)/constants/site.js";
import { pageSchema } from "../../(core)/utils/pageSchema.js";
import About from "./_components/About.jsx";
import { DESCRIPTION, FAQ } from "./_components/content.js";

const formula = katex.renderToString(String.raw`T = 2\pi\sqrt{\frac{L}{g}}`, {
  displayMode: true,
});

const jsonLd = pageSchema({
  type: "AboutPage",
  path: "/about",
  name: "About PhysicsHub",
  crumb: "About",
  description: DESCRIPTION,
  faq: FAQ,
  mainEntity: { "@id": ORG_ID },
});

// Counted and grouped here, so the articles, the Formulary, the catalogue and
// KaTeX stay out of the bundle. Tools are not simulations: they have no section.
const topics = SECTIONS.map(({ id, name, desc }) => ({
  name,
  desc,
  sims: chapters
    .filter((c) => c.section === id)
    .map((c) => ({ name: c.shortName ?? c.name, link: c.link })),
}));

export default function AboutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <About
        formula={formula}
        topics={topics}
        counts={{
          simulations: topics.flatMap(({ sims }) => sims).length,
          formulas: formulas.length,
          articles: blogsArray.length,
        }}
      />
    </>
  );
}
