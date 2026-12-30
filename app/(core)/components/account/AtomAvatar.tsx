// The account's picture: an atom with the initial as its nucleus. Tilt and
// number of electrons come from the name, so each person keeps their own.
// Without a name (signed out) the nucleus is empty. `image`, the picture the
// signed-in user uploaded, takes its place; only its owner ever sees it.

const ORBIT = "M15 0A15 5.6 0 1 1-15 0A15 5.6 0 1 1 15 0";

const hash = (text: string) =>
  [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);

export default function AtomAvatar({
  name,
  image,
}: {
  name?: string | null;
  image?: string | null;
}) {
  if (image) {
    // A data URL: there is nothing for next/image to optimise.
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="atom atom--image" src={image} alt="" />;
  }
  const label = (name ?? "").trim();
  const seed = hash(label);
  const electrons = label ? 1 + (seed % 3) : 0;
  const tilt = label ? seed % 60 : 30;
  return (
    <svg className="atom" viewBox="-17 -17 34 34" aria-hidden="true">
      {[0, 60, 120].map((angle, i) => (
        <g key={angle} transform={`rotate(${tilt + angle})`}>
          <path className="atom__orbit" d={ORBIT} />
          {i < electrons ? (
            <circle
              className="atom__electron"
              r="1.9"
              style={{ offsetPath: `path("${ORBIT}")` }}
            />
          ) : null}
        </g>
      ))}
      <circle
        className="atom__nucleus"
        data-empty={!label || undefined}
        r="7"
      />
      {label ? (
        <text className="notranslate" textAnchor="middle" y="3.3">
          {label.charAt(0).toUpperCase()}
        </text>
      ) : null}
    </svg>
  );
}
