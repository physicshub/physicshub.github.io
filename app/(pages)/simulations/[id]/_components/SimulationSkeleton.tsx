// What the server sends while the client-only simulation chunk loads.
//
// The simulation itself is `ssr:false` (p5 needs a browser), so this skeleton is
// all the initial HTML contains of the stage. It reuses the real layout classes
// (`.simulation-stage`, the canvas frame, the bar, the parameters grid) so
// the boxes it reserves are the boxes the live simulation fills. Swapping one
// for the other must not move anything: that swap is what used to score a CLS
// above 0.25 on every /simulations/* page.
//
// No hooks and no translated text on purpose: it renders identically on the
// server and the client, and never flashes a string that then changes.

/** The box of each field: a slider's two lines, one line, or half a line. */
export type SkeletonField = "range" | "line" | "tile";

export default function SimulationSkeleton({
  fields = [],
}: {
  fields?: SkeletonField[];
}) {
  return (
    <div
      className="simulation-skeleton"
      role="status"
      aria-busy="true"
      aria-label="Loading simulation"
    >
      <div className="simulation-stage">
        <div className="simulation-stage__canvas">
          <div className="screen simulation-skeleton__pulse" />
        </div>

        <div className="simulation-controls" />
        <aside className="simulation-stage__panel">
          {fields.length > 0 && (
            <div className="inputs-container">
              {fields.map((kind, i) => (
                <div key={i} className={`sim-field sim-field--${kind}`} />
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
