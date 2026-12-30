// SEO / learning content rendered server-side above the interactive canvas on
// each /simulations/<id> page. Keyed by the URL segment (the `id` produced from
// chapter.link).
//
// - `intro`    : 2–3 plain sentences describing the simulation and the concept.
// - `controls` : the physical quantities a visitor can change (kept in sync by
//                hand with the matching config's INPUT_FIELDS).
// - `concepts` : the physics ideas the simulation demonstrates.
// - `formulas` : ids of Formulary cards (data/formulas/). An entry can also be
//                `{ ref, label?, latex? }` to show the simulation's own form of
//                the formula (vector form, a special case) while still linking
//                the card. Unknown ids fail the build.

/**
 * @typedef {string | { ref: string, label?: string, latex?: string }} FormulaRef
 * @typedef {{ intro: string, controls: string[], concepts: string[],
 *   formulas: FormulaRef[] }} SimulationOverview
 * @type {Record<string, SimulationOverview>}
 */
const simulationOverviews = {
  CartPulley: {
    intro:
      "A hanging mass pulls a cart along a horizontal track. Adjust the masses to compare the tension in the string with the hanging weight. The model assumes a frictionless track and a light, inextensible string over a massless, frictionless pulley. The cart reaches a fixed stop, where the animation stops both bodies; the impact itself is not modelled. Restart to run again.",
    controls: ["Cart mass", "Hanging mass", "Gravity", "Force arrows"],
    concepts: [
      "Newton's second law",
      "Connected bodies share an acceleration",
      "String tension is less than hanging weight",
    ],
    formulas: ["newtons-second-law"],
  },

  BouncingBall: {
    intro:
      "A ball falls, bounces and drifts sideways between two walls. Each bounce returns a fraction e of the speed, so the ball climbs back to e² of the height: the readout compares the two. Set gravity to zero and what is left is uniform motion, a straight line at constant speed, with one velocity component flipping at every wall.",
    controls: [
      "Mass",
      "Ball diameter",
      "Horizontal speed",
      "Gravity",
      "Coefficient of restitution",
    ],
    concepts: [
      "Velocity as a vector",
      "Uniform (constant-velocity) motion",
      "Elastic reflection off a surface",
      "Coefficient of restitution",
    ],
    formulas: [
      "uniform-motion",
      {
        ref: "coefficient-of-restitution",
        label: "Bounce off a vertical wall",
        latex: "v_x \\rightarrow -e\\,v_x",
      },
    ],
  },

  VectorsOperations: {
    intro:
      "Vectors are the language of physics: force, velocity, acceleration and displacement are all vectors. Drag the tips of two vectors and see their sum, difference, dot product or cross product change with them, together with components, magnitudes and angles. You can also scale a vector, reduce it to a unit vector, or let the result push a body as a real force.",
    controls: [
      "Vector A magnitude",
      "Vector A angle",
      "Vector B magnitude",
      "Vector B angle",
      "Operation (add, subtract, scale, unit vector, dot, cross)",
      "Triangle or parallelogram drawing",
      "Scalar multiplier",
      "Length unit (cm or m)",
    ],
    concepts: [
      "Vector magnitude and direction",
      "Tip-to-tail addition and subtraction",
      "Components along x and y",
      "The dot product and the angle between vectors",
    ],
    formulas: ["vector-magnitude", "vector-sum", "dot-product"],
  },

  BallAcceleration: {
    intro:
      "A ball is pulled toward your cursor: the further away the cursor, the longer the ball accelerates and the faster it is moving when it arrives. This is a hands-on picture of Newton's second law — a constant force produces a constant acceleration, and acceleration is the rate at which velocity changes, not the velocity itself.",
    controls: ["Ball diameter", "Maximum speed", "Acceleration"],
    concepts: [
      "Acceleration as the rate of change of velocity",
      "Newton's second law, F = ma",
      "Uniformly accelerated motion",
      "Why velocity and acceleration can point in different directions",
    ],
    formulas: [
      "newtons-second-law",
      "velocity-constant-acceleration",
      "displacement-constant-acceleration",
    ],
  },

  BallGravity: {
    intro:
      "A ball falls under gravity, bounces off the floor and loses a little energy on every impact. Adjust the gravitational acceleration, the ball's mass, the wind, the friction and the restitution to see how each one changes the motion. It connects free fall, Newton's laws and the coefficient of restitution in a single scene.",
    controls: [
      "Mass",
      "Ball diameter",
      "Gravity",
      "Wind force",
      "Friction coefficient",
      "Coefficient of restitution",
    ],
    concepts: [
      "Free fall and gravitational acceleration g",
      "Weight versus mass",
      "Coefficient of restitution",
      "Kinetic and gravitational potential energy",
    ],
    formulas: [
      "weight",
      "free-fall-speed",
      {
        ref: "coefficient-of-restitution",
        label: "Restitution at a bounce",
        latex: "e = \\dfrac{v_{\\text{after}}}{v_{\\text{before}}}",
      },
    ],
  },

  SpringConnection: {
    intro:
      "A mass hangs from a spring and oscillates. The spring pulls back with a force proportional to how far it is stretched (Hooke's law), and that linear restoring force is exactly what produces simple harmonic motion. Change the mass, the spring constant or the damping and watch the period and decay respond.",
    controls: [
      "Bob mass",
      "Spring constant",
      "Damping coefficient",
      "Rest length",
      "Gravity",
    ],
    concepts: [
      "Hooke's law",
      "Simple harmonic motion",
      "Angular frequency, period and frequency",
      "Damped oscillation",
    ],
    formulas: ["hookes-law", "spring-angular-frequency", "spring-period"],
  },

  SimplePendulum: {
    intro:
      "A bob on a string swings back and forth about its lowest point. For small swings the motion is simple harmonic and the period depends only on the string length and gravity — not on the mass, and only weakly on the amplitude, the property Galileo called isochronism. Increase the initial angle to see the small-angle approximation break down.",
    controls: ["Length", "Mass", "Gravity", "Damping", "Initial angle"],
    concepts: [
      "Restoring torque of gravity",
      "Small-angle approximation, sin θ ≈ θ",
      "Isochronism for small amplitudes",
      "Energy conservation between the top and bottom of the swing",
    ],
    formulas: [
      "pendulum-period",
      "pendulum-equation-of-motion",
      "pendulum-speed-bottom",
    ],
  },

  ParabolicMotion: {
    intro:
      "Launch a projectile and watch its path. With gravity as the only force, horizontal and vertical motion are independent: the horizontal velocity stays constant while the vertical velocity changes at g, and the combination traces a parabola. Add drag or wind to see how the ideal trajectory deforms.",
    controls: [
      "Launch speed",
      "Launch angle",
      "Start height",
      "Gravity",
      "Quadratic drag",
      "Wind acceleration",
    ],
    concepts: [
      "Independence of horizontal and vertical motion",
      "Parabolic trajectory",
      "Range, maximum height and time of flight",
      "Effect of launch angle (45° for maximum range in a vacuum)",
    ],
    formulas: [
      "projectile-trajectory",
      "projectile-range",
      "projectile-max-height",
    ],
  },

  InclinedPlane: {
    intro:
      "A block rests on a ramp. Gravity still points straight down, but the surface splits it into a component along the slope that drives sliding and a component into the slope that sets the normal force — and therefore the maximum friction. Change the angle to find the point where static friction can no longer hold the block.",
    controls: [
      "Mass",
      "Plane angle",
      "Static friction μₛ",
      "Kinetic friction μₖ",
      "Applied force",
      "Gravity",
    ],
    concepts: [
      "Resolving weight into components",
      "Normal force as a constraint",
      "Static versus kinetic friction",
      "The angle of repose, tan θ = μₛ",
    ],
    formulas: [
      "incline-parallel-force",
      "incline-normal-force",
      {
        ref: "static-friction-max",
        latex: "f_{s,\\max} = \\mu_s N = \\mu_s m g \\cos\\theta",
      },
    ],
  },

  CircularMotion: {
    intro:
      "An object moves around a circle at constant speed. Its velocity is constant in size but always changing direction, so it is always accelerating — toward the centre. That centripetal acceleration needs a real inward force; switch it off here and the object leaves along the tangent, not outward.",
    controls: [
      "Radius",
      "Tangential speed",
      "Mass",
      "Ball diameter",
      "Centripetal force on or off",
    ],
    concepts: [
      "Uniform circular motion",
      "Centripetal acceleration points to the centre",
      "Centripetal force comes from a real force (tension, gravity, friction)",
      "Angular velocity and period",
    ],
    formulas: [
      "centripetal-acceleration",
      "centripetal-force",
      "circular-period",
    ],
  },

  ThreeBody: {
    intro:
      "Three masses attract each other through Newtonian gravity. Unlike the two-body problem, this system has no general closed-form solution: most motions are chaotic, and tiny changes in the starting positions or velocities lead to completely different futures. The figure-eight is a rare stable exception, while the Lagrange triangle falls apart at the first nudge. The simulation integrates the equations numerically with small sub-steps to stay accurate through close approaches.",
    controls: [
      "Starting configuration",
      "Body mass",
      "Gravitational constant",
      "Body size",
      "Randomness",
    ],
    concepts: [
      "Newton's law of universal gravitation",
      "Superposition of forces from multiple bodies",
      "Sensitivity to initial conditions (deterministic chaos)",
      "Numerical integration and conservation checks",
    ],
    formulas: [
      {
        ref: "newtons-law-of-gravitation",
        label: "Gravitational force between two bodies",
        latex:
          "\\vec{F}_{ij} = -\\,G\\,\\dfrac{m_i m_j}{|\\vec{r}_{ij}|^{2}}\\,\\hat{r}_{ij}",
      },
      "gravitational-superposition",
    ],
  },

  HorizontalSpring: {
    intro:
      "A block on a horizontal surface is tied to a wall by a spring. Gravity plays no part along the motion, so the spring force alone governs the oscillation: Hooke's law and simple harmonic motion at their simplest. Drag the block to set an amplitude and release it, compare damping with dry friction, or unfix the block and let the spring launch it.",
    controls: [
      "Block mass",
      "Spring constant",
      "Starting displacement",
      "Damping coefficient",
      "Friction coefficient",
      "Rest length",
      "Block fixed to the spring, or launched by it",
    ],
    concepts: [
      "Hooke's law on a horizontal axis",
      "Simple harmonic motion",
      "Amplitude, period and phase",
      "Total mechanical energy stays constant without friction",
    ],
    formulas: [
      "hookes-law",
      "shm-position",
      {
        ref: "elastic-potential-energy",
        label: "Total energy",
        latex: "E = \\tfrac{1}{2} k A^{2}",
      },
    ],
  },

  DoublePendulum: {
    intro:
      "A second pendulum hangs from the end of the first. The system has just two degrees of freedom, yet its motion is famously chaotic: switch on the twin, started a tenth of a degree away, and watch the two soon part ways. This simulation integrates the exact Lagrangian equations for the two angles rather than using a constraint solver, so the chaos is physical and not a numerical artefact.",
    controls: [
      "Length 1 and 2",
      "Mass 1 and 2",
      "Gravity",
      "Damping",
      "Initial angles, or drag the bobs",
      "A twin started 0.1° away",
    ],
    concepts: [
      "Coupled oscillators",
      "Degrees of freedom and generalized coordinates",
      "Deterministic chaos and sensitivity to initial conditions",
      "Energy conservation in the absence of damping",
    ],
    formulas: ["lagrangian", "euler-lagrange"],
  },

  CollisionSimulation: {
    intro:
      "Two bodies move along a line and collide. Momentum is always conserved in the collision; kinetic energy is conserved only if the collision is perfectly elastic. Set the masses, the initial velocities and the restitution, then read off the momentum and kinetic energy before and after to see which quantities survive.",
    controls: [
      "Ball 1 mass and velocity",
      "Ball 2 mass and velocity",
      "Coefficient of restitution",
    ],
    concepts: [
      "Conservation of linear momentum",
      "Elastic versus inelastic collisions",
      "Coefficient of restitution",
      "Centre-of-mass frame",
    ],
    formulas: [
      "momentum-conservation",
      {
        ref: "elastic-collision",
        label: "Elastic collision, final velocity of body 1",
        latex:
          "v_1 = \\dfrac{m_1 - m_2}{m_1 + m_2}\\,u_1 + \\dfrac{2 m_2}{m_1 + m_2}\\,u_2",
      },
      "coefficient-of-restitution",
    ],
  },

  test: {
    intro:
      "How many moving objects can your browser handle? Raise the number of balls, up to 1,000, and watch the live values: around 60 fps means your device is keeping up, while a growing share of slow frames means it has reached its limit. Every ball really falls, bounces and collides, and the starting scene is always the same, so you can compare two browsers or two devices: use the same settings and a window of the same size. The work grows with the square of the number of balls, because each one is checked against all the others: 100 balls make 4,950 pairs, 1,000 balls make 499,500.",
    controls: [
      "Number of bodies",
      "Gravity",
      "Base diameter",
      "Base mass",
      "Restitution",
      "Friction coefficient",
      "Enable trail",
    ],
    concepts: [
      "Frames per second and frame time: 60 fps leaves 16.7 ms for each frame",
      "Why the slowest 5% of frames (P95) says more than the average",
      "Why the cost of collisions grows with the square of the number of bodies",
      "Elastic and inelastic collisions, set by the restitution",
    ],
    formulas: ["coefficient-of-restitution", "momentum-conservation"],
  },

  PiCollisions: {
    intro:
      "Two blocks slide on a frictionless floor with a wall on one side. When the block coming in is 100ᴺ times heavier than the one waiting by the wall, the total number of collisions spells the first N+1 digits of π. It is a startling link between elastic-collision conservation laws and geometry — the collisions trace out an angle on a circle in velocity space.",
    controls: [
      "Mass of small block",
      "Mass of large block",
      "Initial velocities",
      "Block sizes",
    ],
    concepts: [
      "Perfectly elastic collisions in one dimension",
      "Conservation of momentum and kinetic energy",
      "Configuration/velocity space and rotations",
      "Why the count is exact (no collision may be missed)",
    ],
    formulas: ["pi-collision-count", "momentum-conservation", "kinetic-energy"],
  },

  TrigonometricCircle: {
    intro:
      "Drag the angle θ around the unit circle and watch any trigonometric function appear as a real length: sine and cosine as the coordinates of the point, tangent on the vertical line x = 1, and their reciprocals as related segments. The graph alongside follows the same angle: the sine wave is exactly level with the point, and A·sin(ωθ + φ) is drawn over the plain curve so you can see what each parameter changes. Stop on a special angle to read exact values such as √3/2.",
    controls: [
      "Function shown, direct or inverse",
      "Angle θ (slider, or drag it on the circle or the graph)",
      "Rotation speed and direction",
      "Degrees or radians",
      "Amplitude A",
      "Frequency ω",
      "Phase φ",
    ],
    concepts: [
      "The unit circle definition of sine and cosine",
      "Tangent, cotangent, secant and cosecant as segments",
      "Amplitude, angular frequency and phase of a sine wave",
      "Exact values at the special angles, quadrants and reference angles",
      "Inverse trigonometric functions and their principal branch",
    ],
    formulas: ["pythagorean-identity", "tangent-ratio", "sine-wave"],
  },

  RayTracing: {
    intro:
      "A ray tracer makes an image by following rays of light backwards: from the camera, through each pixel, into the scene. At the first surface a ray hits, the laws of geometric optics decide the colour — how squarely the surface faces the light, how far away the light is, whether something casts a shadow, and what the surface reflects. Click any pixel to follow its ray and see every equation with its live numbers.",
    controls: [
      "Camera, sphere and light positions (drag them in the diagram)",
      "Field of view",
      "Sphere radius",
      "Light intensity I₀",
      "Ambient, diffuse and specular coefficients",
      "Shininess n and reflectivity ρ",
    ],
    concepts: [
      "Rays as the model of geometric optics",
      "Ray–sphere intersection and the discriminant",
      "Lambert's cosine law",
      "The inverse-square law for a point source",
      "Shadows as blocked straight-line paths",
      "The law of reflection and specular highlights",
    ],
    formulas: [
      "ray-equation",
      "ray-sphere-intersection",
      "inverse-square-law",
      "lamberts-cosine-law",
      "law-of-reflection",
    ],
  },

  KirchhoffCircuit: {
    intro:
      "Four DC circuits — a single loop, three resistors in series, three in parallel, and a two-loop network driven by two cells — solved live by Kirchhoff's laws. Charge carriers drift along each wire at a speed set by that branch's current, resistors glow with the power they dissipate, and the readout walks each loop term by term so you can watch the voltages add up to exactly zero.",
    controls: [
      "Circuit layout",
      "EMF of each cell",
      "Internal resistance of each cell",
      "The three resistances",
    ],
    concepts: [
      "Kirchhoff's current law (junction rule) as charge conservation",
      "Kirchhoff's voltage law (loop rule) as energy conservation",
      "Ohm's law and equivalent resistance in series and parallel",
      "EMF, internal resistance and terminal voltage",
      "Power delivered by a cell and dissipated as heat",
      "Sign conventions: a negative branch current means a cell is charging",
    ],
    formulas: [
      "ohms-law",
      { ref: "kirchhoffs-current-law", label: "Junction rule (KCL)" },
      { ref: "kirchhoffs-voltage-law", label: "Loop rule (KVL)" },
      {
        ref: "ohms-law",
        label: "Current in a branch of EMF E and resistance R",
        latex: "I = \\dfrac{V_{\\text{from}} - V_{\\text{to}} + E}{R}",
      },
      {
        ref: "emf-terminal-voltage",
        latex: "V_{\\text{term}} = E - I r",
      },
      "joule-heating",
    ],
  },
};

export default simulationOverviews;
