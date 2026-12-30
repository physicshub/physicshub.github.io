// A difficulty as one, two or three bars. Decorative: write its name beside it.
import { DIFFICULTIES } from "../data/tags.js";

const ORDER = Object.keys(DIFFICULTIES);

export default function DifficultyBars({ id }) {
  return (
    <i
      className="difficulty-bars"
      data-rank={ORDER.indexOf(id) + 1}
      aria-hidden="true"
    >
      <u />
      <u />
      <u />
    </i>
  );
}
