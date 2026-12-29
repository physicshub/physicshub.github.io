import chapters from "../data/chapters.js";
import { ARTICLE_COVERS, COVERS } from "../diagrams/covers.js";

/** Name of the drawing for a simulation link, or null. */
export const simulationCover = (link) => {
  const name = link?.split("/").pop();
  return COVERS[name] ? name : null;
};

/** An article's own drawing, else the one of the simulation it explains. */
export const articleCover = (slug) =>
  ARTICLE_COVERS[slug]
    ? slug
    : simulationCover(chapters.find((c) => c.relatedBlogSlug === slug)?.link);

/** "SimplePendulum" → "/covers/simple-pendulum.webp", the file search engines
    index. Written by `npm run generate:og`; `light` is the light theme's. */
export const coverImage = (name, light = false) =>
  `/covers/${name.replace(/\B[A-Z]/g, "-$&").toLowerCase()}${light ? "-light" : ""}.webp`;

/** The drawing in words. */
export const coverAlt = (name) => (COVERS[name] ?? ARTICLE_COVERS[name]).alt;
