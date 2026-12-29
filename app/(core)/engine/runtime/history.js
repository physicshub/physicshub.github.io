/**
 * The recent past of a simulation, so it can be stepped back in time.
 *
 * The engine is not reversible (friction, collisions, inputs that changed), so
 * going back means restoring a picture of the state: every body, the world's
 * clock, and what the simulation keeps in `refs` and `infoRefs`. Only plain data
 * is copied; functions, canvases and p5 objects are left as they are. Inputs are
 * the reader's and are never rewound.
 */

const LIMIT = 900; // half a minute at one picture every 1/30 s
const EPSILON = 1e-6;
const SKIP = Symbol("not plain data");
const VECTORS = ["position", "velocity", "acceleration", "previousPosition"];
const SCALARS = ["rotation", "angularVelocity", "torque"];

function copy(value) {
  if (typeof value === "function") return SKIP;
  if (value === null || typeof value !== "object") return value;
  // Their items are replaced, never edited, so the list alone is enough.
  if (Array.isArray(value)) return value.slice();
  if (Object.getPrototypeOf(value) !== Object.prototype) return SKIP;
  const result = {};
  for (const key of Object.keys(value)) {
    result[key] = copy(value[key]);
    if (result[key] === SKIP) return SKIP;
  }
  return result;
}

function save(target) {
  const saved = Object.keys(target)
    .map((key) => [key, copy(target[key])])
    .filter(([, value]) => value !== SKIP);
  return () => {
    for (const [key, value] of saved) {
      const fresh = copy(value);
      const live = target[key];
      // Objects are filled in place: two names may point at the same one.
      if (fresh && live && !Array.isArray(fresh) && typeof fresh === "object")
        Object.assign(live, fresh);
      else target[key] = fresh;
    }
  };
}

function saveBody(body) {
  const { state, trail } = body;
  const vectors = VECTORS.map((key) => [key, state[key].x, state[key].y]);
  const scalars = SCALARS.map((key) => [key, state[key]]);
  const points = trail.points.slice();
  const forces = [...body.appliedForces];
  return () => {
    for (const [key, x, y] of vectors) state[key].set(x, y);
    for (const [key, value] of scalars) state[key] = value;
    trail.points = points.slice();
    body.appliedForces = new Map(forces);
  };
}

/**
 * @param {import("../World.js").World} world
 * @param {object[]} stores - Objects holding the simulation's own state.
 * @param {number} interval - Simulated seconds between two pictures.
 */
export function createHistory(world, stores, interval) {
  let past = [];

  /** `exact` keeps this very instant, however close the last picture is. */
  const record = (exact = false) => {
    const elapsed = world.time - (past.at(-1)?.time ?? -Infinity);
    if (elapsed < (exact ? EPSILON : interval - EPSILON)) return;
    past.push({
      time: world.time,
      restore: [...world.bodies.map(saveBody), ...stores.map(save)],
    });
    if (past.length > LIMIT) past.shift();
  };

  /** Go back at least `interval`. Returns whether there is more past. */
  const back = () => {
    const wanted = world.time - interval + EPSILON;
    while (past.length > 1 && past.at(-1).time > wanted) past.pop();
    const picture = past.at(-1);
    if (!picture) return false;
    for (const restore of picture.restore) restore();
    world.time = picture.time;
    return past.length > 1;
  };

  return { record, back };
}
