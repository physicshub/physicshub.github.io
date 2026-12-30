// node scripts/check-physics.mjs — runs every simulation without a browser and
// compares it with what physics says: conserved quantities stay constant, and
// periods, ranges and collisions match their formulas. A new simulation adds its
// own case to CHECKS; one without a case fails.
import { readdirSync } from "node:fs";
import { DT, start } from "./helpers/headless-simulation.mjs";
import * as formulas from "../app/(core)/engine/formulas.js";

let failures = 0;
const fail = (message) => {
  failures += 1;
  console.error(`  ✗ ${message}`);
};
/** `value` is within `percent` of `expected`. */
const near = (what, value, expected, percent = 0.2) => {
  const error = Math.abs(value - expected) / Math.max(1e-9, Math.abs(expected));
  if (!(error * 100 <= percent))
    fail(`${what}: ${value}, expected ${expected} (±${percent}%)`);
};
/** `measure()` stays at its first value for the whole run. */
const constant = (what, run, measure, seconds = 60, percent = 0.2) => {
  const first = measure();
  let worst = first;
  run.advance(seconds, () => {
    const now = measure();
    if (!(Math.abs(now - first) <= Math.abs(worst - first))) worst = now;
  });
  near(`${what} over ${seconds} s`, worst, first, percent);
};
/** Mean time between two upward crossings of zero. */
const period = (run, measure, seconds = 20) => {
  const times = [];
  let before = measure();
  run.advance(seconds, (time) => {
    const now = measure();
    if (before < 0 && now >= 0) times.push(time - (DT * now) / (now - before));
    before = now;
  });
  return (times.at(-1) - times[0]) / (times.length - 1);
};
/** Heights of the successive peaks of a bouncing ball. */
const peaks = (run, ball, seconds) => {
  const heights = [];
  let before = 0;
  run.advance(seconds, () => {
    const now = ball.state.velocity.y;
    if (before > 0 && now <= 0)
      heights.push(ball.state.position.y - ball.radius);
    before = now;
  });
  return heights;
};
const radians = (degrees) => (degrees * Math.PI) / 180;
const kinetic = (run) =>
  run.world.bodies.reduce((sum, body) => sum + body.getKineticEnergy(), 0);

async function bouncing(name) {
  for (const gravity of [1.61865, 9.80665, 24.79968]) {
    const run = await start(name, { restitution: 1, gravity });
    const { ball } = run.handles;
    constant(
      `energy, e = 1, g = ${gravity}`,
      run,
      () =>
        ball.getKineticEnergy() +
        ball.params.mass * gravity * (ball.state.position.y - ball.radius)
    );
  }
  const run = await start(name, { restitution: 0.8 });
  const heights = peaks(run, run.handles.ball, 8);
  for (let i = 1; i < 5; i++)
    near(`rebound ${i}`, heights[i] / heights[i - 1], 0.64, 1);
}

const CHECKS = {
  async BallAcceleration() {
    const run = await start("BallAcceleration", { acceleration: 2 });
    run.advance(0.5);
    near("speed after 0.5 s", run.handles.ball.speed, 1);
  },

  async BallGravity() {
    await bouncing("BallGravity");
    const run = await start("BallGravity", { restitution: 0, frictionMu: 0.3 });
    const { ball } = run.handles;
    ball.setPosition(3, ball.radius);
    ball.setVelocity(4, 0);
    run.advance(4);
    near(
      "stopping distance",
      ball.state.position.x - 3,
      16 / (2 * 0.3 * run.values.gravity)
    );
  },

  BouncingBall: () => bouncing("BouncingBall"),

  async CartPulley() {
    const run = await start("CartPulley");
    const { acceleration, travel } = run.info().state;
    let arrival;
    run.advance(20, (time) => {
      arrival = time;
      return !run.handles.mechanism.stopped;
    });
    near(
      "time to the stop",
      arrival,
      Math.sqrt((2 * travel) / acceleration),
      1
    );
  },

  async CircularMotion() {
    const run = await start("CircularMotion", { radius: 1, speed: 2 });
    const { ball, centre } = run.handles;
    const height = () => ball.state.position.y - centre.state.position.y;
    near("period", period(run, height), Math.PI);
  },

  async CollisionSimulation() {
    for (const e of [1, 0.5, 0]) {
      const run = await start("CollisionSimulation", {
        mass1: 10,
        mass2: 1,
        velocity1: 2,
        velocity2: 2,
        restitution: e,
      });
      run.advance(20, () => !run.infoRefs.hitRef.current);
      const [v1, v2] = run.infoRefs.hitRef.current.after;
      near(`v₁ after, e = ${e}`, v1, (18 - 4 * e) / 11);
      near(`v₂ after, e = ${e}`, v2, (18 + 40 * e) / 11);
      if (e === 1) constant("energy", run, () => kinetic(run));
    }
  },

  async DoublePendulum() {
    const wild = [
      { initialAngle1: 179, initialAngle2: 180 },
      // A light arm whipped round by a heavy bob: the stiffest case.
      { mass1: 0.1, mass2: 10, length1: 0.5, length2: 2, initialAngle1: 150 },
    ];
    for (const inputs of wild) {
      const run = await start("DoublePendulum", { damping: 0, ...inputs });
      constant(`energy ${JSON.stringify(inputs)}`, run, () => {
        const { state } = run.info();
        return state.kineticEnergy + state.potentialEnergy;
      });
    }
    const equal = { mass1: 1, mass2: 1, length1: 2, length2: 2, damping: 0 };
    const run = await start("DoublePendulum", {
      ...equal,
      initialAngle1: 1,
      initialAngle2: Math.SQRT2,
    });
    near(
      "slow normal mode",
      period(run, () => run.info().state.angle1),
      2 * Math.PI * Math.sqrt(2 / ((2 - Math.SQRT2) * run.values.gravity))
    );
  },

  async HorizontalSpring() {
    for (const inputs of [
      {},
      { springK: 500, bobMass: 0.1 },
      { attached: false },
    ]) {
      const run = await start("HorizontalSpring", { bobDamping: 0, ...inputs });
      const energy = () =>
        run.info().state.potentialEnergyElastic + kinetic(run);
      constant(`energy ${JSON.stringify(inputs)}`, run, energy);
    }
    const free = await start("HorizontalSpring", {
      bobDamping: 0,
      springK: 39.4784,
    });
    near(
      "period",
      period(free, () => free.info().state.displacement),
      1
    );

    // Dry friction takes 2F/k off the swing at every half cycle.
    const rough = await start("HorizontalSpring", {
      bobDamping: 0,
      springK: 50,
      frictionMu: 0.2,
    });
    let furthest = 0;
    rough.advance(0.6, () => {
      furthest = Math.max(furthest, rough.info().state.displacement);
    });
    const loss = (2 * 0.2 * 9.80665) / 50;
    near("first swing with friction", furthest, 0.5 - loss, 0.5);
    rough.advance(20);
    if (kinetic(rough) !== 0) fail("friction does not bring the block to rest");
  },

  async InclinedPlane() {
    const run = await start("InclinedPlane", {
      angle: 30,
      frictionStatic: 0.3,
      frictionKinetic: 0.2,
    });
    run.advance(0.4);
    const pull = Math.sin(radians(30)) - 0.2 * Math.cos(radians(30));
    near(
      "sliding speed",
      run.info().state.vel,
      -run.values.gravity * pull * 0.4
    );
    for (const [angle, slides] of [
      [26, false],
      [27, true],
    ]) {
      const block = await start("InclinedPlane", {
        angle,
        frictionStatic: 0.5,
      });
      const from = block.info().state.posAlongPlane;
      block.advance(3);
      const moved = Math.abs(block.info().state.posAlongPlane - from) > 1e-6;
      if (moved !== slides)
        fail(`at ${angle}° it ${moved ? "slides" : "holds"}`);
    }
  },

  async KirchhoffCircuit() {
    for (const [preset, current] of [
      ["single", 12 / 4.5],
      ["series", 12 / 13.5],
      ["parallel", 12 / (0.5 + 1 / (1 / 4 + 1 / 6 + 1 / 3))],
    ]) {
      const run = await start("KirchhoffCircuit", { preset });
      run.step();
      near(`current, ${preset}`, run.info().state.branches[0].I, current, 1e-6);
    }
    const run = await start("KirchhoffCircuit", { preset: "twoLoop" });
    run.step();
    for (const { residual } of run.info().state.kcl)
      if (Math.abs(residual) > 1e-9) fail("currents at a node don't add up");
    for (const { sum } of run.info().state.loops)
      if (Math.abs(sum) > 1e-9) fail("voltages round a loop don't add up");
  },

  async ParabolicMotion() {
    for (const inputs of [
      { v0: 8, angle: 45 },
      { v0: 5, angle: 29, h0: 3 },
      { v0: 8, angle: 120 },
    ]) {
      const run = await start("ParabolicMotion", inputs);
      run.advance(20, () => !run.info().state.landed);
      const { distance, elapsed, apex, stats } = run.info().state;
      const label = JSON.stringify(inputs);
      near(`range ${label}`, distance, stats.range);
      near(`time ${label}`, elapsed, stats.flightTime);
      near(`highest point ${label}`, apex, stats.apexHeight);
    }
    // Strong drag on a light, fast ball slows it down: it never turns it back.
    const run = await start("ParabolicMotion", {
      v0: 60,
      mass: 0.1,
      dragCoeff: 1,
    });
    run.advance(0.2, () => {
      if (!(run.handles.ball.state.velocity.x >= 0))
        fail("drag reverses motion");
    });
  },

  async PiCollisions() {
    for (const [largeBlockMass, count] of [
      [1, 3],
      [100, 31],
      [10_000, 314],
      [1_000_000, 3141],
    ]) {
      const run = await start("PiCollisions", {
        smallBlockMass: 1,
        largeBlockMass,
      });
      run.advance(60);
      near(
        `collisions at 1:${largeBlockMass}`,
        run.infoRefs.statsRef.current.collisions,
        count,
        0
      );
      near("energy", kinetic(run), largeBlockMass / 2);
    }
  },

  async RayTracing() {
    const run = await start("RayTracing");
    run.render();
    const ray = run.info().state;
    const { center, radius } = {
      center: [run.values.sphereX, run.values.sphereY, run.values.sphereZ],
      radius: run.values.radius,
    };
    near(
      "hit point on the sphere",
      Math.hypot(...ray.P.map((x, i) => x - center[i])),
      radius
    );
    near("inverse square", ray.E * ray.d ** 2, run.values.intensity);
    const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
    near("angle of reflection", dot(ray.Rv, ray.N), -dot(ray.D, ray.N));
  },

  async SimplePendulum() {
    for (const [length, initialAngle, gravity] of [
      [3, 45, 9.81],
      [1, 170, 9.81],
      [1, 90, 25],
    ]) {
      const inputs = { length, initialAngle, gravity, damping: 0 };
      const label = `${length} m, ${initialAngle}°, g = ${gravity}`;
      const run = await start("SimplePendulum", inputs);
      constant(`energy ${label}`, run, () => {
        const { state } = run.info();
        return state.kineticEnergy + state.potentialEnergy;
      });
      const again = await start("SimplePendulum", inputs);
      near(
        `period ${label}`,
        period(again, () => again.info().state.angleRad),
        formulas.pendulumPeriodAt(length, gravity, radians(initialAngle))
      );
    }
  },

  async SpringConnection() {
    for (const inputs of [
      {},
      { springK: 500, bobMass: 0.1 },
      { springK: 50, bobMass: 5 },
    ]) {
      const run = await start("SpringConnection", { bobDamping: 0, ...inputs });
      const { bob, anchor } = run.handles;
      const { springK: k, bobMass: m, gravity, springRestLength } = run.values;
      const middle =
        anchor.state.position.y - springRestLength - (m * gravity) / k;
      const offset = () => bob.state.position.y - middle;
      const label = JSON.stringify(inputs);
      constant(
        `energy ${label}`,
        run,
        () => bob.getKineticEnergy() + 0.5 * k * offset() ** 2
      );
      near(`period ${label}`, period(run, offset), formulas.springPeriod(m, k));
    }
  },

  async ThreeBody() {
    for (const configuration of ["figure8", "lagrange", "chaotic"]) {
      const run = await start("ThreeBody", { configuration });
      // The free fall goes through encounters a thousand times tighter.
      const percent = configuration === "chaotic" ? 2 : 0.2;
      constant(
        `energy, ${configuration}`,
        run,
        () => run.info().state.energy,
        30,
        percent
      );
    }
  },

  async TrigonometricCircle() {
    const run = await start("TrigonometricCircle", { initialAngle: 210 });
    const shown = (key) => Number(run.readout()[key].replace("−", "-"));
    near("sin 210°", shown("sin θ"), -0.5);
    near("cos 210°", shown("cos θ"), -0.866);
    near("tan 210°", shown("tan θ"), 0.5774);
  },

  async VectorsOperations() {
    const vectors = {
      vectorAMag: 30,
      vectorAAngle: 0,
      vectorBMag: 40,
      vectorBAngle: 90,
    };
    const show = async (operation) =>
      (await start("VectorsOperations", { ...vectors, operation })).readout();
    near("|A + B|", parseFloat((await show("+"))["|A + B|"]), 50);
    near("|A − B|", parseFloat((await show("-"))["|A − B|"]), 50);
    near("A·B", 1 + parseFloat((await show("dot"))["A·B = AₓBₓ + AᵧBᵧ"]), 1);
    near(
      "A×B",
      parseFloat((await show("cross"))["(A×B)_z = AₓBᵧ − AᵧBₓ"]),
      1200
    );
  },

  async test() {
    const run = await start("test", { restitution: 1 });
    constant(
      "energy",
      run,
      () =>
        kinetic(run) +
        run.world.bodies.reduce(
          (sum, { params, state }) =>
            sum + params.mass * run.values.gravity * state.position.y,
          0
        ),
      5,
      1
    );
  },
};

/** At the ends of every control nothing breaks and the readout has no NaN. */
async function limits(name) {
  const seconds = name === "test" || name === "RayTracing" ? 0.05 : 1;
  const inputs = [{}];
  for (const field of (await start(name)).fields) {
    const values =
      field.type === "number"
        ? [0, field.min, field.max]
        : field.type === "checkbox"
          ? [true, false]
          : (field.options ?? []).map((option) => option.value);
    for (const value of values)
      if (value !== undefined) inputs.push({ [field.name]: value });
  }
  for (const input of inputs) {
    const label = JSON.stringify(input);
    try {
      const run = await start(name, input);
      run.render();
      run.advance(seconds);
      run.render();
      for (const [key, value] of Object.entries(run.readout()))
        if (/NaN|Infinity|null/.test(value))
          fail(`${label}: ${key} = ${value}`);
      for (const { label: body, state } of run.world.bodies)
        if (!Number.isFinite(state.position.x + state.position.y))
          fail(`${label}: ${body} has no position`);
    } catch (error) {
      fail(`${label}: ${error.stack.split("\n").slice(0, 2).join(" ")}`);
    }
  }
}

const names = readdirSync(new URL("../simulations", import.meta.url))
  .filter((file) => file.endsWith(".jsx"))
  .map((file) => file.slice(0, -4));
const only = process.argv.slice(2);
for (const name of only.length ? only : names) {
  console.log(name);
  if (!CHECKS[name]) fail("no physics check: add one to CHECKS");
  await CHECKS[name]?.();
  await limits(name);
}
if (failures) {
  console.error(`physics: ${failures} failed`);
  process.exit(1);
}
console.log("physics: ok");
