/**
 * Integrators — how accumulated forces become motion.
 *
 * World.substep moves every body with a drift–kick–drift leapfrog: half a step at
 * the old velocity, the forces there, a full kick, half a step at the new velocity.
 * It costs one force evaluation like Euler's method, but
 *   - under a constant force it is exact: free fall and projectiles land where and
 *     when the formulas say;
 *   - it is symplectic: with no losses, a spring or an orbit keeps its energy;
 *   - position and velocity belong to the same instant, so the energies shown are
 *     the energies of that instant.
 */

/** Move at the current velocity for `dt`. */
export function drift({ state }, dt) {
  state.position.x += state.velocity.x * dt;
  state.position.y += state.velocity.y * dt;
}

/**
 * Turn the accumulated force into velocity, and clear it. `appliedForces` survives
 * the step, so the force renderer draws exactly what was integrated.
 */
export function kick(body, dt) {
  const { state, inverseMass } = body;
  state.acceleration.set(
    state.force.x * inverseMass,
    state.force.y * inverseMass
  );
  state.velocity.x += state.acceleration.x * dt;
  state.velocity.y += state.acceleration.y * dt;
  state.force.set(0, 0);
}

/**
 * Classical RK4 over an arbitrary first-order ODE system.
 *
 * Used by simulations whose state is not a set of independent point masses
 * (double pendulum: [θ₁, θ₂, ω₁, ω₂]), where per-body integration does not apply.
 *
 * @param {number[]} y - State vector.
 * @param {(y: number[]) => number[]} derivative - dy/dt.
 * @param {number} dt
 * @returns {number[]} New state vector.
 */
export function rk4(y, derivative, dt) {
  const add = (a, b, scale) => a.map((v, i) => v + b[i] * scale);

  const k1 = derivative(y);
  const k2 = derivative(add(y, k1, dt / 2));
  const k3 = derivative(add(y, k2, dt / 2));
  const k4 = derivative(add(y, k3, dt));

  return y.map(
    (v, i) => v + ((k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) * dt) / 6
  );
}
