// The header search's data, written once at build time as /search-index.json
// (a static handler, so the Pages export has it too). It is a file rather than
// an import because the articles and KaTeX must never reach the client bundle.
import katex from "katex";
import chapters from "@/app/(core)/data/chapters.js";
import { allBlogs } from "@/app/(core)/data/articles/index.js";
import { DOMAINS, formulaHref } from "@/app/(core)/data/formulas/index.js";
import { LEVELS, DIFFICULTIES } from "@/app/(core)/data/tags.js";
import { simulationCover } from "@/app/(core)/utils/coverName.js";
import { coverSvg } from "@/app/(core)/diagrams/covers.js";

export const dynamic = "force-static";

type Tag = { name: string };
type Article = { slug: string; name: string; desc?: string; tags?: Tag[] };
const labels = new Set<unknown>([
  ...Object.values(LEVELS),
  ...Object.values(DIFFICULTIES),
]);
const topics = (tags: Tag[] = []) =>
  tags.filter((tag) => !labels.has(tag)).map((tag) => tag.name);

export function GET() {
  return Response.json({
    simulations: chapters.map(({ name, desc, link, tags }) => {
      const cover = simulationCover(link);
      return {
        name,
        href: link,
        topics: topics(tags),
        keys: desc,
        art: cover ? coverSvg(cover, { texture: false }) : "",
      };
    }),
    formulas: DOMAINS.flatMap((domain) =>
      domain.formulas.map((formula) => ({
        name: formula.name,
        href: formulaHref(formula.id),
        topics: [domain.name],
        keys: [
          ...(formula.aka ?? []),
          ...formula.variables.map((variable) => variable.name),
          ...topics(formula.tags as Tag[]),
        ].join(" "),
        art: katex.renderToString(formula.latex, {
          output: "html",
          throwOnError: false,
        }),
      }))
    ),
    articles: (Object.values(allBlogs) as Article[]).map((article) => ({
      name: article.name,
      href: `/blog/${article.slug}`,
      topics: topics(article.tags),
      keys: article.desc ?? "",
      art: "",
    })),
  });
}
