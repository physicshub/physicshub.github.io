// Checks every cover against the diagram standard.
//   node scripts/check-diagrams.mjs                 → rules only, exits 1 on error
//   node scripts/check-diagrams.mjs --preview f.html → also writes a contact sheet
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import chapters from "../app/(core)/data/chapters.js";
import { blogsArray } from "../app/(core)/data/articles/index.js";
import {
  ARTICLE_COVERS,
  COVERS,
  coverSvg,
} from "../app/(core)/diagrams/covers.js";
import { coverImage } from "../app/(core)/utils/coverName.js";
import { PLATE, TEXTURES } from "../app/(core)/diagrams/primitives.js";

const MAX_LABELS = 5;
const errors = [];
const names = chapters.map((c) => c.link.split("/").pop());
const css = readFileSync(
  new URL("../app/(core)/styles/components/diagrams.css", import.meta.url),
  "utf8"
);

for (const name of names)
  if (!COVERS[name]) errors.push(`${name}: no cover in diagrams/covers.js`);
for (const name of Object.keys(COVERS))
  if (!names.includes(name)) errors.push(`${name}: not in data/chapters.js`);

for (const slug of Object.keys(ARTICLE_COVERS))
  if (!blogsArray.some((article) => article.slug === slug))
    errors.push(`${slug}: no such article`);

const all = { ...COVERS, ...ARTICLE_COVERS };
for (const [name, { topic, draw, alt }] of Object.entries(all)) {
  const fail = (message) => errors.push(`${name}: ${message}`);
  if (!alt) fail("no alt text");
  for (const light of [false, true])
    if (!existsSync(`public${coverImage(name, light)}`))
      fail(`no picture: npm run generate:og -- ${name}`);
  if (!TEXTURES[topic]) {
    fail(`unknown topic "${topic}"`);
    continue;
  }
  const svg = draw();
  if (/NaN|undefined|Infinity/.test(svg)) fail("a coordinate is not a number");
  if (/style=|#[0-9a-f]{3,8}\b|rgb|stroke=|fill=/i.test(svg))
    fail("colours belong to diagrams.css, not to a drawing");
  for (const [, list] of svg.matchAll(/class="([^"]+)"/g))
    for (const cls of list.split(" "))
      if (
        !css.includes(`.${cls}`) &&
        cls !== "dg-label--ink" &&
        cls !== "dg-head"
      )
        fail(`unknown class ${cls}`);

  const { width, height, margin } = PLATE;
  const inside = (x, y, r = 0) =>
    x - r >= margin &&
    x + r <= width - margin &&
    y - r >= margin &&
    y + r <= height - margin;
  for (const [, cls, x, y, r] of svg.matchAll(
    /<circle class="([^"]+)" cx="([-\d.]+)" cy="([-\d.]+)" r="([\d.]+)"/g
  ))
    if (!inside(+x, +y, +r)) fail(`${cls} at ${x},${y} is outside the margin`);
  const labels = [...svg.matchAll(/<text [^>]*x="([-\d.]+)" y="([-\d.]+)"/g)];
  for (const [, x, y] of labels)
    if (!inside(+x, +y, 8)) fail(`label at ${x},${y} is outside the margin`);
  if (labels.length > MAX_LABELS)
    fail(`${labels.length} labels, at most ${MAX_LABELS}`);
}

const out = process.argv[process.argv.indexOf("--preview") + 1];
if (process.argv.includes("--preview")) {
  if (!out) throw new Error("--preview needs a file name");
  const katex = pathToFileURL("node_modules/katex/dist/katex.min.css");
  const sheet = (theme, bg) =>
    `<div data-theme="${theme}" style="background:${bg};padding:24px;display:grid;grid-template-columns:repeat(4,1fr);gap:16px">${Object.keys(
      all
    )
      .map(
        (name) =>
          `<div style="background:${theme === "dark" ? "#131927" : "#f3f6fa"}">${coverSvg(name)}</div>`
      )
      .join("")}</div>`;
  writeFileSync(
    out,
    `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${katex}"><style>body{margin:0}${css}</style>${sheet("dark", "#0b0f19")}${sheet("light", "#fff")}`
  );
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`${Object.keys(all).length} covers follow the standard`);
