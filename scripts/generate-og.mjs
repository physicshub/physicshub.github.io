// Every picture made from the simulation covers: `npm run generate:og`.
//   public/covers/<name>.webp and <name>-light.webp (1200×750): the cards, and
//   what image search indexes
//   public/og/<Simulation>.jpg, public/og/blog/<slug>.jpg, public/og/library.jpg
//   (1200×630): the social images
// Run it after adding a simulation or an article, and commit the result. Pass
// names or slugs to redo only those. public/og/home.jpg is drawn by hand.
import { mkdirSync, readFileSync } from "node:fs";
import puppeteer from "puppeteer";
import chapters from "../app/(core)/data/chapters.js";
import { blogsArray } from "../app/(core)/data/articles/index.js";
import {
  ARTICLE_COVERS,
  COVERS,
  coverSvg,
} from "../app/(core)/diagrams/covers.js";
import * as d from "../app/(core)/diagrams/primitives.js";
import {
  WORDMARK_PATH,
  WORDMARK_VIEWBOX,
} from "../app/(core)/components/wordmark.js";
import {
  articleCover,
  coverImage,
  simulationCover,
} from "../app/(core)/utils/coverName.js";

const [W, H] = [1200, 630];
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const mark = read("../public/Logo.svg").replace(/<rect[^>]*>/, "");

const plate = (inner) =>
  `<svg class="dg" viewBox="0 0 ${W} ${H}">${inner}</svg>`;
const page = (inner) =>
  `<div class="og"><div class="logo">${mark}<svg class="name" viewBox="${WORDMARK_VIEWBOX}"><path fill="currentColor" d="${WORDMARK_PATH}"/></svg></div>${inner}</div>`;
const title = (text, size, style) =>
  `<h1 style="font-size:${size}px;${style}">${text}</h1>`;

/* A: the cover, out of scale. */
function outOfScale(cover, text) {
  const { topic } = COVERS[cover] ?? ARTICLE_COVERS[cover];
  const size = text.length < 24 ? 68 : text.length < 48 ? 56 : 46;
  return page(
    plate(d.TEXTURES[topic](W, H)) +
      `<div class="big">${coverSvg(cover, { texture: false })}</div>` +
      title(text, size, "left:64px;bottom:60px;width:400px")
  );
}

/* B: a question, and the drawing that answers it. */
const swing = (x, y, l, amp, T, dt, n) => {
  const at = (phase) => {
    const a = -amp * Math.cos(phase);
    return [x + l * Math.sin(a), y + l * Math.cos(a)];
  };
  const now = (dt * n * 2 * Math.PI) / T;
  const steps = (count, end) =>
    Array.from({ length: count }, (_, i) => at((end * i) / count));
  return (
    d.travelled([...steps(60, now), at(now)]) +
    d.past(steps(n, now), 15) +
    d.rope([x, y], at(now)) +
    d.body(...at(now), 18)
  );
};
const REACH = 960; // px travelled at 45°
const throwAt = (degrees) => {
  const a = (degrees * Math.PI) / 180;
  const v = Math.sqrt(REACH); // g = 1
  return Array.from({ length: 81 }, (_, i) => {
    const t = (2 * v * Math.sin(a) * i) / 80;
    return [100 + v * Math.cos(a) * t, 556 - v * Math.sin(a) * t + (t * t) / 2];
  });
};
const QUESTIONS = {
  SimplePendulum: () =>
    page(
      plate(
        d.TEXTURES.oscillations(W, H) +
          d.ceiling(600, 1140, 84) +
          swing(720, 84, 106, 0.6, 1, 0.05, 9) +
          swing(910, 84, 424, 0.42, 2, 0.05, 9) + // 4× longer, T ∝ √L
          d.measure(632, 190, 632, 84, "") +
          d.label("L", 606, 137) +
          d.measure(1124, 84, 1124, 508, "") +
          d.label("4L", 1154, 296)
      ) +
        title(
          "Four times longer.<br>How much slower?",
          62,
          "left:64px;bottom:60px"
        )
    ),
  ParabolicMotion: () =>
    page(
      plate(
        d.TEXTURES.motion(W, H) +
          d.ground(60, 1140, 569) +
          [30, 45, 60]
            .map((degrees) => {
              const a = (degrees * Math.PI) / 180;
              const arc = throwAt(degrees);
              const [x, y] = arc[40];
              return (
                d.predicted(arc) +
                d.label(`${degrees}°`, x, y - 30) +
                d.velocity(100, 556, 110 * Math.cos(a), -110 * Math.sin(a))
              );
            })
            .join("") +
          d.body(100, 556, 18)
      ) +
        title(
          "Same speed.<br>Which angle goes furthest?",
          50,
          "left:560px;top:54px"
        )
    ),
};

/* E: the whole motion in one picture. */
const EXPOSURES = {
  "physics-of-pendulum-explained": (text) => {
    const [x, y, l] = [760, -50, 570];
    const at = (phase) => {
      const a = -1.02 * Math.cos(phase);
      return [x + l * Math.sin(a), y + l * Math.cos(a)];
    };
    const n = 24;
    const frames = Array.from({ length: n }, (_, i) => {
      const p = at((1.98 * i) / n);
      return `<g opacity="${(0.2 + (0.75 * i) / n).toFixed(2)}">${d.rope([x, y], p)}${d.past([p], 22)}</g>`;
    });
    return page(
      plate(
        d.TEXTURES.oscillations(W, H) +
          frames.join("") +
          d.rope([x, y], at(1.98)) +
          d.body(...at(1.98), 26)
      ) + title(text, 64, "left:64px;bottom:60px;width:480px")
    );
  },
  "projectile-parabolic-motion": (text) =>
    page(
      plate(
        d.TEXTURES.motion(W, H) +
          d.ground(60, 1140, 569) +
          Array.from({ length: 12 }, (_, i) => 6 + i * 7.3)
            .map(
              (a) =>
                `<g opacity="${(1 - Math.abs(a - 45) / 62).toFixed(2)}">${d.travelled(throwAt(a))}</g>`
            )
            .join("") +
          d.body(100, 556, 20)
      ) + title(text, 56, "left:760px;top:56px;width:400px")
    ),
};

/* G: the wall of drawings, for listings and pages without one of their own. */
const wall = () =>
  page(
    `<div class="wall">${chapters
      .slice(0, 16)
      .map(({ link }) => `<div>${coverSvg(simulationCover(link))}</div>`)
      .join("")}</div>` +
      title(
        `${chapters.length} simulations.<br>Change<br>anything.`,
        54,
        "left:64px;bottom:60px"
      )
  );

const jobs = [
  ["library", wall],
  ...chapters.map(({ name, link }) => {
    const cover = simulationCover(link);
    return [cover, QUESTIONS[cover] ?? (() => outOfScale(cover, name))];
  }),
  ...blogsArray
    .filter(({ slug }) => articleCover(slug))
    .map(({ slug, name }) => [
      `blog/${slug}`,
      () => EXPOSURES[slug]?.(name) ?? outOfScale(articleCover(slug), name),
    ]),
];
const only = process.argv.slice(2);
const wanted = only.length
  ? jobs.filter(([file]) => only.includes(file.replace("blog/", "")))
  : jobs;
const covers = Object.keys({ ...COVERS, ...ARTICLE_COVERS }).filter(
  (name) => !only.length || only.includes(name)
);
if (!wanted.length && !covers.length)
  throw new Error(`Nothing called ${only.join(", ")}`);

const css = `
@import url("https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@600&display=block");
${read("../app/(core)/styles/components/diagrams.css")}
* { box-sizing: border-box; margin: 0; }
.og { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: #0b0f19; color: #e8eefb; font-family: "IBM Plex Sans", sans-serif; }
.og > .dg { position: absolute; inset: 0; width: ${W}px; height: ${H}px; --dg-reference: #a5b0c5; }
.og > .dg .dg-label { font-size: 32px; }
.og > .dg :is(.dg-edge, .dg-motion, .dg-cause, .dg-rope, .dg-ink) { stroke-width: 3.5; }
.og > .dg .dg-predicted { stroke-width: 4; stroke-dasharray: 0.1 12; }
.og > .dg :is(.dg-reference, .dg-hatch) { stroke-width: 2; }
.og h1 { position: absolute; line-height: 1.04; font-weight: 600; letter-spacing: -0.03em; text-wrap: balance; }
.logo { position: absolute; z-index: 1; left: 64px; top: 56px; display: flex; align-items: center; gap: 14px; }
.logo svg { width: 56px; height: 56px; margin: -8px; scale: 1.15; }
.logo .name { width: auto; height: 46px; margin: 0; scale: 1; }
.big { position: absolute; left: 430px; top: 70px; width: 800px; }
.wall { position: absolute; left: 452px; top: -34px; width: 1010px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.wall div { border-radius: 8px; overflow: hidden; background: #131927; }
.wall svg, .big svg { display: block; width: 100%; }
.cover { width: 1200px; height: 750px; background: #131927; }
[data-theme="light"] .cover { background: #f3f6fa; }`;

const out = new URL("../public/og/", import.meta.url);
mkdirSync(new URL("blog/", out), { recursive: true });
const browser = await puppeteer.launch();
const tab = await browser.newPage();
await tab.setViewport({ width: W, height: H });
// The page lives next to KaTeX's own stylesheet, so its fonts resolve.
await tab.goto(
  new URL("../node_modules/katex/README.md", import.meta.url).href
);
await tab.setContent(
  `<link rel="stylesheet" href="dist/katex.min.css"><style>${css}</style><body data-theme="dark"></body>`,
  { waitUntil: "networkidle0" }
);
for (const [file, draw] of wanted) {
  await tab.evaluate(async (html) => {
    document.body.innerHTML = html;
    await document.fonts.ready;
  }, draw());
  await tab.screenshot({
    path: new URL(`${file}.jpg`, out).pathname.replaceAll("%20", " "),
    type: "jpeg",
    quality: 86,
  });
}

const root = new URL("../public", import.meta.url).pathname;
mkdirSync(`${root}/covers`, { recursive: true });
await tab.setViewport({ width: 1200, height: 750 });
for (const name of covers)
  for (const theme of ["dark", "light"]) {
    await tab.evaluate(
      async (html, theme) => {
        document.body.dataset.theme = theme;
        document.body.innerHTML = html;
        await document.fonts.ready;
      },
      `<div class="cover">${coverSvg(name)}</div>`,
      theme
    );
    await tab.screenshot({
      path: root + coverImage(name, theme === "light"),
      type: "webp",
      quality: 100, // the background must equal --card-bg
    });
  }
await browser.close();
console.log(
  `${wanted.length} social images in public/og, ${covers.length} covers in public/covers`
);
