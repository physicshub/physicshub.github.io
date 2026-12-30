import Link from "next/link";
import { WORDMARK_PATH, WORDMARK_VIEWBOX } from "./wordmark.js";

/** The mark: three orbits, 1.9 on a 32 grid. Files for print and social live
    in public/ (Logo.svg, Logo.png). */
export function LogoMark(props) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <g fill="none" stroke="currentColor" strokeWidth="1.9">
        <ellipse cx="16" cy="16" rx="5.6" ry="14.2" />
        <ellipse
          cx="16"
          cy="16"
          rx="5.6"
          ry="14.2"
          transform="rotate(60 16 16)"
        />
        <ellipse
          cx="16"
          cy="16"
          rx="5.6"
          ry="14.2"
          transform="rotate(-60 16 16)"
        />
      </g>
      <circle cx="16" cy="16" r="2.7" fill="currentColor" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="PhysicsHub">
      <LogoMark />
      <svg
        className="logo__name"
        viewBox={WORDMARK_VIEWBOX}
        fill="currentColor"
        aria-hidden="true"
      >
        <path d={WORDMARK_PATH} />
      </svg>
    </Link>
  );
}
