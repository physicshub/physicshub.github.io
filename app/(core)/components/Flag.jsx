// Flags, redrawn as toys: few big shapes on a 40 × 30 field, no fine detail.
// Rounding and the thick bottom edge are CSS (.flag in header.css).

/** A star of `n` points centred on (x, y). */
const star = (x, y, r, n = 5) =>
  `M${Array.from({ length: n * 2 }, (_, i) => {
    const angle = (i * Math.PI) / n - Math.PI / 2;
    const radius = i % 2 ? r * 0.45 : r;
    return `${(x + radius * Math.cos(angle)).toFixed(2)} ${(y + radius * Math.sin(angle)).toFixed(2)}`;
  }).join("L")}Z`;

const columns = (...colors) =>
  colors.map((fill, i) => (
    <path
      key={i}
      fill={fill}
      d={`M${(40 / colors.length) * i} 0h${40 / colors.length + 0.1}v30H${(40 / colors.length) * i}z`}
    />
  ));

const rows = (...bands) => {
  let y = 0;
  return bands.map(([fill, height]) => {
    const band = <path key={y} fill={fill} d={`M0 ${y}h40v${height}H0z`} />;
    y += height;
    return band;
  });
};

const unionJack = (
  <>
    <path fill="#2b57c4" d="M0 0h40v30H0z" />
    <path stroke="#fff" strokeWidth="7" d="M0 0l40 30M40 0L0 30" />
    <path stroke="#ef4452" strokeWidth="2.6" d="M0 0l40 30M40 0L0 30" />
    <path stroke="#fff" strokeWidth="11" d="M20 0v30M0 15h40" />
    <path stroke="#ef4452" strokeWidth="6" d="M20 0v30M0 15h40" />
  </>
);

const FLAGS = {
  intl: (
    <>
      <path fill="#3fb8f5" d="M0 0h40v30H0z" />
      <path
        fill="#62d16b"
        d="M3 6q4-5 10-3t5 6-5 4-3 6-4-2-1-5-2-6zM12 19q5-1 6 3t-3 8h-3q-2-6 0-11zM24 5q6-4 11-2t5 5v7q-4 3-7 1t-5 2 1 7-4 3-3-7 0-9 2-7zM32 21q5-2 6 2t-4 4-2-6z"
      />
    </>
  ),
  us: (
    <>
      <path fill="#fff" d="M0 0h40v30H0z" />
      <path
        stroke="#ef4452"
        strokeWidth="4.3"
        d="M0 2.15h40M0 10.7h40M0 19.3h40M0 27.9h40"
      />
      <path fill="#2b57c4" d="M0 0h21v17.1H0z" />
      <path
        fill="#fff"
        d={[
          [5.5, 5],
          [15.5, 5],
          [10.5, 9],
          [5.5, 13],
          [15.5, 13],
        ]
          .map(([x, y]) => star(x, y, 2.7))
          .join("")}
      />
    </>
  ),
  uk: unionJack,
  in: (
    <>
      {rows(["#ff9f40", 10], ["#fff", 10], ["#2fae5c", 10])}
      <circle cx="20" cy="15" r="3.6" stroke="#2b57c4" strokeWidth="1.5" />
      <path
        stroke="#2b57c4"
        strokeWidth="1"
        d="M20 11.4v7.2M16.4 15h7.2M17.5 12.5l5 5M22.5 12.5l-5 5"
      />
    </>
  ),
  au: (
    <>
      <path fill="#2b57c4" d="M0 0h40v30H0z" />
      <svg width="20" height="15" viewBox="0 0 40 30">
        {unionJack}
      </svg>
      <path
        fill="#fff"
        d={
          star(10, 22.5, 4.2, 7) +
          star(30, 6, 2.6, 7) +
          star(35, 13, 2.6, 7) +
          star(25.5, 14, 2.6, 7) +
          star(30, 24, 2.6, 7)
        }
      />
    </>
  ),
  it: columns("#2fae5c", "#fff", "#ef4452"),
  sg: (
    <>
      {rows(["#ef4452", 15], ["#fff", 15])}
      <path fill="#fff" d="M11 2.2a5.6 5.6 0 1 0 0 11 6.6 6.6 0 0 1 0-11z" />
      <path
        fill="#fff"
        d={
          star(16, 4.2, 1.7) +
          star(19.6, 6.8, 1.7) +
          star(18.2, 11, 1.7) +
          star(13.8, 11, 1.7) +
          star(12.4, 6.8, 1.7)
        }
      />
    </>
  ),
  es: (
    <>
      {rows(["#ef4452", 7.5], ["#ffcb2e", 15], ["#ef4452", 7.5])}
      <path fill="#ef4452" d="M8 11h8v5q0 3-4 4-4-1-4-4z" />
      <path fill="#ffcb2e" d="M11 13h2v4h-2z" />
    </>
  ),
  fr: columns("#2b57c4", "#fff", "#ef4452"),
  de: rows(["#3a3a44", 10], ["#ef4452", 10], ["#ffcb2e", 10]),
  // A language of many countries: its letter ayn instead of one of their flags.
  ar: (
    <>
      <path fill="#2fae5c" d="M0 0h40v30H0z" />
      <path
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        d="M24.5 7.5q-6-3-7.5 1.500t4.500 4.500l4-1q-10 2-10 8t10 4.500"
      />
    </>
  ),
  rw: (
    <>
      {rows(["#3fb8f5", 15], ["#ffcb2e", 7.5], ["#2fae5c", 7.5])}
      <path fill="#ffcb2e" d={star(31, 7.5, 5, 10)} />
    </>
  ),
  id: rows(["#ef4452", 15], ["#fff", 15]),
};
FLAGS.en = FLAGS.uk;

export default function Flag({ code }) {
  return (
    <span className="flag" aria-hidden="true">
      <svg viewBox="0 0 40 30" fill="none">
        {FLAGS[code]}
      </svg>
    </span>
  );
}
