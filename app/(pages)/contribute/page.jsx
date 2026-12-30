import en from "../../(core)/locales/en.json";
import languages from "../../(core)/locales/meta.json";
import { ORG_ID, REPO_URL, SITE_URL } from "../../(core)/constants/site.js";
import { pageSchema } from "../../(core)/utils/pageSchema.js";
import Contribute from "./_components/Contribute.jsx";
import { DESCRIPTION, FAQ, SETUP } from "./_components/content.js";

const jsonLd = pageSchema({
  type: ["WebPage", "TechArticle"],
  path: "/contribute",
  name: "Contribute to PhysicsHub",
  crumb: "Contribute",
  description: DESCRIPTION,
  faq: FAQ,
  headline: "Contribute to PhysicsHub: the guide for developers",
  image: `${SITE_URL}/og/home.jpg`,
  author: { "@id": ORG_ID },
  about: { "@id": `${SITE_URL}/contribute#code` },
  nodes: [
    {
      "@type": "SoftwareSourceCode",
      "@id": `${SITE_URL}/contribute#code`,
      name: "PhysicsHub",
      codeRepository: REPO_URL,
      programmingLanguage: ["JavaScript", "TypeScript"],
      license: "https://opensource.org/licenses/MIT",
      author: { "@id": ORG_ID },
    },
    {
      "@type": "HowTo",
      "@id": `${SITE_URL}/contribute#setup`,
      name: "How to run PhysicsHub on your computer",
      step: SETUP.map(({ title, body, code }, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        name: title,
        text: `${body}\n${code}`,
      })),
    },
  ],
});

// How much of the site each language covers, counted at build time from the
// locale files, so the page shows where a translation is needed.
async function getLocales() {
  const keys = Object.keys(en);
  const codes = Object.keys(languages).filter((code) => code !== "en");
  return Promise.all(
    codes.map(async (code) => {
      const { default: locale } = await import(
        `../../(core)/locales/${code}.json`
      );
      const missing = keys.filter((key) => !locale[key]).length;
      return {
        code,
        name: languages[code].name,
        missing,
        done: Math.floor((1 - missing / keys.length) * 100),
      };
    })
  );
}

export default async function ContributePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Contribute locales={await getLocales()} />
    </>
  );
}
