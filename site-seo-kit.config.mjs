// site-seo-kit (https://github.com/mattqdev/site-seo-kit): sitemap-main.xml, routes.js,
// robots.txt, feed.xml, llms.txt + llms-full.txt and the IndexNow key file, written
// by `npm run generate:seo` before every build. Data imports stay inside the
// functions so `submit` / `indexnow` / `doctor` never load the app.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { SITE_NAME, SITE_URL } from "./app/(core)/constants/site.js";

const TAGLINE =
  "Free, open-source interactive physics simulations with written theory for students, teachers and developers.";

const data = async () => {
  const [articles, chapters, overviews, authors, tags, formulas] =
    await Promise.all([
      import("./app/(core)/data/articles/index.js"),
      import("./app/(core)/data/chapters.js"),
      import("./app/(core)/data/simulationOverviews.js"),
      import("./app/(core)/data/authors.js"),
      import("./app/(core)/data/tags.js"),
      import("./app/(core)/data/formulas/index.js"),
    ]);
  const getSimId = (link) =>
    link.split("/simulations/")[1]?.split(/[?#]/)[0] || "";
  return {
    blogs: articles.blogsArray,
    chapters: chapters.default,
    indexable: chapters.default.filter(
      (c) => c.level !== "tool" && getSimId(c.link) !== "test"
    ),
    overviews: overviews.default,
    resolveAuthor: authors.resolveAuthor,
    LEVELS: tags.LEVELS,
    DIFFICULTIES: tags.DIFFICULTIES,
    ...formulas,
    getSimId,
  };
};

// Newest DD/MM/YYYY date of a list, as YYYY-MM-DD.
const latest = (items) =>
  items
    .map(({ updated, date }) => updated || date)
    .filter(Boolean)
    .map((day) => day.split("/").reverse().join("-"))
    .sort()
    .at(-1);

/** @type {import("site-seo-kit").Config} */
export default {
  site: SITE_URL,
  name: SITE_NAME,
  description: TAGLINE,
  publicDir: "public",
  mirrorDirs: ["out"],

  routes: {
    // `lastmod` is written by hand: without it the build date is used, and every
    // build would tell search engines that an unchanged page is new.
    static: [
      {
        path: "/",
        component: "Home",
        changefreq: "weekly",
        priority: 1,
        lastmod: "2026-12-29",
      },
      {
        path: "/contribute",
        component: "Contribute",
        changefreq: "monthly",
        priority: 0.8,
        lastmod: "2026-12-29",
      },
      {
        path: "/simulations",
        component: "Simulations",
        changefreq: "weekly",
        priority: 0.9,
      },
      {
        path: "/about",
        component: "About",
        changefreq: "monthly",
        priority: 0.7,
        lastmod: "2026-12-29",
      },
      {
        path: "/privacy",
        component: "Privacy",
        changefreq: "yearly",
        priority: 0.3,
        lastmod: "2026-12-30",
      },
      {
        path: "/community",
        component: "Community",
        changefreq: "weekly",
        priority: 0.5,
      },
      { path: "/blog", component: "Blog", changefreq: "weekly", priority: 0.9 },
      {
        path: "/formulas",
        component: "Formulas",
        changefreq: "weekly",
        priority: 0.8,
        lastmod: "2026-12-29",
      },
    ],
    sources: [
      async () => {
        const { blogs } = await data();
        return blogs.map((blog) => ({
          path: `/blog/${blog.slug}`,
          changefreq: "monthly",
          priority: 0.8,
          lastmod: blog.updated || blog.date,
        }));
      },
      async () => {
        const { chapters } = await data();
        return chapters.map((chapter) => ({
          path: chapter.link,
          changefreq: "weekly",
          priority: 0.7,
          lastmod: chapter.updated,
        }));
      },
      // The two listings change when something in them does.
      async () => {
        const { blogs, chapters } = await data();
        return [
          { path: "/blog", lastmod: latest(blogs) },
          { path: "/simulations", lastmod: latest(chapters) },
        ];
      },
    ],
    exclude: ["/blog/create", "/simulations/test", "/account"],
    manifest: "routes.js",
  },

  // Not "sitemap.xml": Search Console's scheduled fetch of that exact name keeps failing ("Couldn't fetch") on *.github.io, a renamed file is fetched fine.
  sitemap: { file: "sitemap-main.xml" },

  robots: {
    aiCrawlers: "allow",
    disallowExcluded: true,
  },

  feed: {
    title: "PhysicsHub Blog",
    link: "/blog",
    id: `${SITE_URL}/blog`,
    items: async () => {
      const { blogs, resolveAuthor } = await data();
      return blogs.map((blog) => ({
        title: blog.name,
        path: `/blog/${blog.slug}`,
        summary: blog.desc,
        published: blog.date,
        updated: blog.updated || blog.date,
        author: resolveAuthor(blog.author).name,
        categories: (blog.tags || []).map((tag) => tag?.name),
      }));
    },
  },

  llms: {
    sections: async ({ feedItems }) => {
      const {
        indexable,
        overviews,
        formulas,
        formulaHref,
        plainText,
        getSimId,
      } = await data();
      const [about, contribute] = await Promise.all([
        import("./app/(pages)/about/_components/content.js"),
        import("./app/(pages)/contribute/_components/content.js"),
      ]);
      return [
        {
          text: `PhysicsHub hosts ${indexable.length} browser-based physics simulations built on a custom, in-house physics engine, each paired with a written explainer. Physics is in SI units, Y-up. All content is free and released under the MIT licence.`,
        },
        {
          title: "Articles",
          links: feedItems.map((item) => ({
            title: item.title,
            url: item.url,
            description: item.summary,
          })),
        },
        {
          title: "Simulations",
          links: indexable.map((c) => ({
            title: c.name,
            path: c.link,
            description: c.desc,
          })),
        },
        {
          title: "Simulation concepts",
          links: indexable
            .map((c) => {
              const ov = overviews[getSimId(c.link)];
              return (
                ov?.intro && {
                  title: `${c.name} — concept`,
                  path: c.link,
                  description: ov.intro,
                }
              );
            })
            .filter(Boolean),
        },
        {
          title: "Formulary",
          links: formulas.map((f) => ({
            title: f.name,
            path: formulaHref(f.id),
            description: plainText(f.summary),
            suffix: `\`${f.latex}\``,
          })),
        },
        {
          title: "About",
          links: [
            {
              title: "About PhysicsHub",
              path: "/about",
              description: about.DESCRIPTION,
            },
            {
              title: "Contribute",
              path: "/contribute",
              description: contribute.DESCRIPTION,
            },
          ],
        },
        {
          title: "Frequently asked questions",
          text: [...about.FAQ, ...contribute.FAQ]
            .map(({ q, a }) => `### ${q}\n${a}`)
            .join("\n\n"),
        },
      ];
    },
    files: {
      "llms-full.txt": {
        title: "Full simulation context",
        description:
          "Concepts, controls, and formulas for every indexed simulation.",
        build: async () => {
          const {
            indexable,
            overviews,
            LEVELS,
            DIFFICULTIES,
            resolveFormulaRef,
            formulaHref,
            getSimId,
          } = await data();
          const simulations = indexable
            .map((chapter) => {
              const id = getSimId(chapter.link);
              const overview = overviews[id];
              if (!overview)
                throw new Error(`Missing simulation overview for ${id}`);
              const levels = [chapter.level, ...(chapter.alsoFor || [])].map(
                (level) => {
                  const label = LEVELS[level]?.name;
                  if (!label)
                    throw new Error(`Unknown level "${level}" for ${id}`);
                  return label;
                }
              );
              const difficulty = DIFFICULTIES[chapter.difficulty]?.name;
              if (!difficulty)
                throw new Error(
                  `Unknown difficulty "${chapter.difficulty}" for ${id}`
                );
              const topics = chapter.tags.map((tag) => tag.name).join(", ");
              const controls = overview.controls
                .map((c) => `- ${c}`)
                .join("\n");
              const concepts = overview.concepts
                .map((c) => `- ${c}`)
                .join("\n");
              const keyFormulas = overview.formulas
                .map(resolveFormulaRef)
                .filter(Boolean)
                .map(
                  (f) =>
                    `- ${f.name}: \`${f.latex}\` (${SITE_URL}${formulaHref(f.id)})`
                )
                .join("\n");
              return `## [${chapter.name}](${SITE_URL}${chapter.link})

${overview.intro}

- Educational levels: ${levels.join(", ")}
- Difficulty: ${difficulty}
- Topics: ${topics}

### Controls
${controls}

### Key concepts
${concepts}

### Governing formulas
${keyFormulas}`;
            })
            .join("\n\n");
          return `# PhysicsHub simulation context

> Expanded educational context for the interactive simulations listed in [llms.txt](${SITE_URL}/llms.txt). This file is generated from the same catalogue and overview data rendered by the site.

${simulations}
`;
        },
      },
    },
  },

  hooks: {
    beforeGenerate: async () => {
      const [{ validateFormulas }, { default: overviews }, { blogsArray }] =
        await Promise.all([
          import("./app/(core)/utils/formulaUsage.js"),
          import("./app/(core)/data/simulationOverviews.js"),
          import("./app/(core)/data/articles/index.js"),
        ]);
      const errors = validateFormulas({ overviews, articles: blogsArray });
      if (errors.length)
        throw new Error(
          `Formulary validation failed:\n${errors.map((e) => `  - ${e}`).join("\n")}`
        );
    },
    // site-seo-kit writes no image entries: add each page's cover to its <url>.
    afterGenerate: async ({ config }) => {
      const [{ blogs, chapters }, covers] = await Promise.all([
        data(),
        import("./app/(core)/utils/coverName.js"),
      ]);
      const pages = [
        ...chapters.map((c) => [c.link, covers.simulationCover(c.link)]),
        ...blogs.map((b) => [`/blog/${b.slug}`, covers.articleCover(b.slug)]),
      ].filter(([, cover]) => cover);
      for (const dir of ["public", "out"]) {
        const file = `${dir}/${config.sitemap.file}`;
        if (!existsSync(file)) continue;
        let xml = readFileSync(file, "utf8").replace(
          "<urlset ",
          '<urlset xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" '
        );
        for (const [path, cover] of pages) {
          const loc = `<loc>${SITE_URL}${path}</loc>`;
          xml = xml.replace(
            loc,
            `${loc}\n    <image:image><image:loc>${SITE_URL}${covers.coverImage(cover)}</image:loc></image:image>`
          );
        }
        writeFileSync(file, xml);
      }
    },
  },

  indexing: {
    google: true,
    indexnow: { key: "43c4a699f8b33ad61be925817684bdd4" },
  },
};
