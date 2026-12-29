/**
 * The canvas half of the drawing standard (physics-diagram/STANDARD.md): colour
 * says what KIND of thing an arrow is, its label says which one.
 *   orange  causes: forces and accelerations
 *   cyan    motion: velocities, trajectories, marked points
 *   ink     matter and text
 *   grey    construction: guides, components, supports
 *
 * Same values as styles/components/diagrams.css. They are getters because the
 * reader can switch theme while a simulation runs.
 */
const isLight = () =>
  typeof document !== "undefined" && document.body.dataset.theme === "light";

const cause = () => (isLight() ? "#b45a00" : "#ffb14a");
const motion = () => (isLight() ? "#00747a" : "#00e6e6");
const reference = () => (isLight() ? "#66728a" : "#8b97ad");

const ink = () => (isLight() ? "#121a28" : "#e8eefb");
const paper = () => (isLight() ? "#f3f6fa" : "#131927"); // the stage, --card-bg

const palette = (kinds) =>
  Object.defineProperties(
    {},
    Object.fromEntries(
      Object.entries(kinds).map(([key, get]) => [
        key,
        { get, enumerable: true },
      ])
    )
  );

export const FORCE_COLORS = palette({
  weight: cause,
  gravity: cause,
  normal: cause,
  friction: cause,
  applied: cause,
  tension: cause,
  spring: cause,
  drag: cause,
  damping: cause,
  wind: cause,
  buoyancy: cause,
  centripetal: cause,
  net: cause,
  component: reference, // used dashed
  velocity: motion,
  acceleration: cause,
});

/** Scene furniture (anchors, ground, guides) and marked points. */
export const SCENE_COLORS = palette({
  anchor: reference,
  rope: reference,
  ground: reference,
  guide: reference,
  marker: motion,
  ink, // matter and text; for a lighter line append an alpha: `${ink}80`
  paper, // behind a label that crosses a line
});

export default FORCE_COLORS;
