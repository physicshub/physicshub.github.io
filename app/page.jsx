import katex from "katex";
import Landing from "./(core)/components/landing/Landing.tsx";
import chapters from "./(core)/data/chapters.js";
import { blogsArray } from "./(core)/data/articles/index.js";
import { formulas } from "./(core)/data/formulas/index.js";
import { coverSvg } from "./(core)/diagrams/covers.js";

// Same colours as the drawing: what you watch is cyan, what causes it orange.
// The .ld-n-* numbers are placeholders that Landing keeps up to date.
const n = (name, value) => String.raw`\htmlClass{ld-n ld-n-${name}}{${value}}`;
const formula = katex.renderToString(
  String.raw`\begin{aligned}
    R &= \frac{\htmlClass{ld-s-speed}{v_0}^2\,\sin 2\htmlClass{ld-s-angle}{\theta}}{\htmlClass{ld-s-g}{g}} \\[0.6em]
      &= \frac{${n("speed", "8.0")}^2\,\sin (2 \cdot ${n("angle", "25")}^\circ)}{${n("g", "9.8")}} = ${n("range", "5.0")}\ \mathrm{m}
  \end{aligned}`,
  { displayMode: true, strict: false, trust: true }
);

const sims = chapters.map(({ name, link }) => ({
  name,
  link,
  cover: coverSvg(link.split("/").pop()),
}));

const counts = {
  sims: chapters.length,
  formulas: formulas.length,
  articles: blogsArray.length,
};

export default function Home() {
  return <Landing sims={sims} counts={counts} formula={formula} />;
}
