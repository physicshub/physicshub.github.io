# The PhysicsHub diagram standard

Reference for the marks in `app/(core)/diagrams/primitives.js`, styled by
`app/(core)/styles/components/diagrams.css`. Those two files are the source of
truth for exact values; this file says what each mark means and why.

## Colour: what kind of thing is it?

| Token            | Dark      | Light     | Means                                                                                                 |
| ---------------- | --------- | --------- | ----------------------------------------------------------------------------------------------------- |
| `--dg-ink`       | `#e8eefb` | `#121a28` | **Matter and givens.** Bodies, ropes, walls, wires, given vectors.                                    |
| `--dg-motion`    | `#00e6e6` | `#00747a` | **What you watch happen.** Velocity, path travelled, current, reflected ray, computed curve or value. |
| `--dg-cause`     | `#ffb14a` | `#b45a00` | **Why it happens.** Every force and every acceleration.                                               |
| `--dg-reference` | `#64718a` | `#7c879b` | **Construction.** Axes, measures, angles, past positions, predictions, hatching.                      |
| `--dg-fill`      | `#0b0f19` | `#ffffff` | Inside of extended objects. It hides what is behind them.                                             |
| `--dg-field`     | faint     | faint     | Background texture only.                                                                              |

- Weight, tension and friction are all orange. They are told apart by their
  **label and direction**, which is also how a student must tell them apart on
  paper. A colour per force would need a legend.
- Cyan and orange stay distinct for the common forms of colour blindness, and
  shape repeats the message: no meaning depends on colour alone.
- Never use colour to decorate, to brighten a corner or to separate two bodies.
  Two bodies are separated by their labels (`m₁`, `m₂`).

## Shape: what is it?

| Mark                 | Function                     | Means                                        | Drawn as                                 |
| -------------------- | ---------------------------- | -------------------------------------------- | ---------------------------------------- |
| Filled disc          | `body`                       | The subject, now; its size does not matter   | r 13; 11 or less when there are several  |
| Faint disc           | `past`                       | The subject at earlier, **equal** time steps | r 11, oldest faintest                    |
| Outlined rectangle   | `block`                      | Extended body                                | area ∝ mass; its name in the centre      |
| Outlined circle      | `disc`                       | Round extended body: wheel, pulley, sphere   | true size                                |
| Outlined polygon     | `solid`                      | Any other solid, such as a ramp              |                                          |
| Edge with hatching   | `fixed`, `ground`, `ceiling` | **Cannot move**                              | hatch on the far side from the action    |
| Small ring           | `pivot`                      | Fixed point that lets things turn            | r 5                                      |
| Thick line           | `rod`                        | Rigid link: pushes and pulls                 | 4 px                                     |
| Thin line            | `rope`                       | Rope or wire: only pulls, or only conducts   | 2 px                                     |
| Zigzag               | `spring`                     | Spring, and nothing else                     | always 10 coils; stretching spreads them |
| Box on a wire        | `resistor`                   | Resistor (IEC symbol)                        | 48×18                                    |
| Long and short plate | `battery`                    | Source; the long plate is positive           |                                          |
| Small dot on a wire  | `node`                       | Wires connected here                         | r 4                                      |
| Eye                  | `observer`                   | Where the scene is seen from                 |                                          |
| Cursor               | `pointer`                    | **You**: this follows the reader's pointer   |                                          |

## Line: is it real, and has it happened?

| Mark                | Function    | Means                                                        |
| ------------------- | ----------- | ------------------------------------------------------------ |
| Solid cyan          | `travelled` | Already happened: path covered, or a computed curve          |
| Dotted grey         | `predicted` | Not yet, or not material: prediction, projection, rest level |
| Thin solid grey     | `reference` | Axis or level                                                |
| Grey with end ticks | `measure`   | A length                                                     |
| Grey arc            | `angle`     | An angle, starting from its reference direction              |

## Arrows: vectors only

An arrow is always a vector. Never use one to point at something or to show a
sequence.

| Arrow              | Function       | Means                                                    |
| ------------------ | -------------- | -------------------------------------------------------- |
| Cyan, solid head   | `velocity`     | Velocity, current, light ray                             |
| Orange, solid head | `force`        | Force                                                    |
| Orange, open head  | `acceleration` | Acceleration. Same family as force: it is F per kilogram |
| Ink, solid head    | `quantity`     | A given vector that is neither, such as `a` and `b`      |

- **Length** is proportional to magnitude, with one scale per kind in a drawing.
- **Tail** on the centre of the body. If the block carries its name in the
  centre, start from the edge. If the arrow would lie on top of its own cause (a
  spring force along the spring), shift it sideways, parallel and level with the
  body.
- **Forces on a body at rest close to zero.** On the ramp, N = mg cos α and
  f = mg sin α, so their sum cancels mg on the drawing too.
- **Label** past the head (`"tip"`), or beside the shaft (`"left"`, `"right"`,
  seen walking along the arrow) when something else is there.

## Position: where does it go?

- The plate is **480×300**, with a 24 px margin that only the texture crosses.
- **Gravity points down. Time and motion go left to right.** A drawing that goes
  the other way needs a physical reason (the big block of `PiCollisions` moves
  towards its wall).
- The floor is at y 244, or 224 when only blocks stand on it. The support things
  hang from is at y 48. Sharing these lines keeps a grid of covers level.
- **The subject is where the eye lands**: the brightest mark, near the centre or
  just right of it, drawn last. Its past is on the left, its future on the right.
- Causes start from the subject. Measures stay outside the figure, on the side
  where they cross the fewest lines.
- At most **five labels**. If you need a sixth, the drawing says two things.

## Moving covers

A simulation's cover is a function of time. `draw()` is the still picture and
`draw(t)` the same drawing `t` seconds later; the homepage redraws it at every
frame (`coverFrame`).

- `draw(0)` or `draw()` gives the picture with the rules above; motion starts
  from there, computed from the equations and never eased.
- Every mark follows: an arrow changes with its quantity, past positions stay at
  equal times. A vector shorter than its own head (12 px) is not drawn.
- It loops, or stops, rests about a second and starts again.

## Labels

Italic letters are quantities and upright digits are numbers, in the KaTeX faces,
so `θ` looks the same in the drawing and in the formula. Use the symbol of the
matching Formulary card. No words, except units and names of functions.

## Texture: which field are we in?

One very faint texture per topic, behind everything. It must disappear when you
look at the drawing and be recognisable when you look at the grid.

| Topic          | Texture               | Because it is                              |
| -------------- | --------------------- | ------------------------------------------ |
| `motion`       | dots, every 20 px     | positions sampled in space                 |
| `forces`       | short vertical dashes | the lines of a uniform gravitational field |
| `oscillations` | rows of waves         | the same oscillation, repeated             |
| `waves`        | concentric arcs       | wavefronts leaving a source                |
| `maths`        | squared paper         | the plane you compute on                   |

## On the canvas

| Meaning           | Engine call                                  |
| ----------------- | -------------------------------------------- |
| Subject, extended | a `Body` (the renderer draws it)             |
| Path travelled    | `trail` on the body                          |
| Prediction        | `drawPath` with `dashed`                     |
| Forces            | `ForceVectors`, never computed a second time |
| Velocity, others  | `Vectors`                                    |
| Spring, rope, rod | drawn by `Spring`, `Rope`, `Distance`        |
| Floor, anchor     | `Ground`, `drawAnchor`                       |

The engine's palette (`engine/render/colors.js`) follows the colour table: every
force is orange, motion is cyan, construction is grey, in both themes.

**Known gaps** (do not copy them):

- A few simulations give bodies or curves a colour of their own to tell them
  apart (`ThreeBody`, `TrigonometricCircle`, `KirchhoffCircuit`), and
  `RayTracing` draws on its own dark panel in both themes.
- The engine's floor and anchors have no hatching, and accelerations have the
  same head as forces.

## Wrong, and why

| Don't                                      | Because                                         |
| ------------------------------------------ | ----------------------------------------------- |
| Glow, gradients, shadows, 3D               | They say nothing and hide the lines that do     |
| Generated or photographic images           | They show false physics and unreadable formulas |
| A formula written on the cover             | The title and the Formulary say it better       |
| Past positions evenly spaced along a curve | Spacing is speed: it would claim constant speed |
| An arrow with no body at its tail          | A force always acts on something                |
| A zigzag resistor                          | Here a zigzag is a spring                       |
