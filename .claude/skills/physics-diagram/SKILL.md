---
name: physics-diagram
description: The PhysicsHub drawing standard — what every shape, colour, line and position in a physics diagram means, and how to compose one from app/(core)/diagrams. Use whenever creating or changing a simulation cover, a diagram in an article, a social image, or the way a simulation draws bodies, forces, vectors, trails or labels on its canvas.
---

# Drawing physics on PhysicsHub

A diagram here is a sentence, not a decoration. Someone who has read one of our
drawings must be able to read all of them. So **nothing is chosen by taste**:
every mark comes from a fixed vocabulary, and each mark has exactly one meaning.

[`STANDARD.md`](STANDARD.md) is the full reference (meaning, size and reason of
every mark). Read it before your first drawing. This file is the procedure.

## The five rules

1. **Colour is a kind of quantity.** White/black = matter. Cyan = what you watch
   happen (velocity, path, current, reflected ray, result). Orange = why it
   happens (forces, accelerations). Grey = construction. There is no fifth colour.
2. **One shape, one meaning.** Zigzag is a spring, so a resistor is a box.
   Hatching is "cannot move". Dotted is "not material, or not yet".
3. **Positions are computed.** Trajectories, equal-time positions, reflections
   and force lengths come from the equations. Never place them by eye.
4. **Time and motion read left to right, gravity points down.** The bright disc
   is now; faint discs are the past; the dotted line is the future.
5. **If a mark can be removed without losing physics, remove it.**

## Making a cover for a simulation

Every entry of `data/chapters.js` needs one. Covers live in
`app/(core)/diagrams/covers.js`; the vocabulary is `primitives.js`.

1. **Write the sentence first**, as a comment above the function if it is not
   obvious: "The spring pulls the block back, harder the further it is." One
   subject, one relation. That sentence decides what is drawn; the rest goes out.
2. **Choose the moment** that shows the relation: the pendulum at its extreme,
   the projectile just past the top, the spring stretched.
3. **Compute the geometry** from the physics, in a few constants at the top of
   the function. Use `integrate` (RK4) when there is no closed form and `along`
   for equal steps at constant speed.
4. **Compose, back to front:** fixed things → predicted → travelled → past →
   objects → measures and angles → vectors → the subject's `body` last.
5. **Register it** in `COVERS` with its `topic`: `motion`, `forces`,
   `oscillations`, `waves` or `maths`. The topic picks the background texture.
6. **Check it:**

   ```bash
   node scripts/check-diagrams.mjs --preview /tmp/covers.html
   ```

   The script enforces what can be measured (every simulation has a cover, no
   colours in the drawing, margins, at most five labels). Then open the preview
   and look at your cover next to the others, dark and light, and at 120 px wide.

If the vocabulary lacks something (a lens, a magnet), **add a function to
`primitives.js`, named after its meaning**, plus its row in `STANDARD.md`. Never
write raw SVG inside a cover, and first check that no existing mark already
carries that meaning.

```js
// The spring pulls the block back towards its natural length.
function horizontalSpring() {
  const [floor, natural, now] = [PLATE.ground - 20, 204, 268];
  return (
    d.fixed(76, 120, 76, floor) +
    d.ground(76, 430, floor) +
    d.spring(76, floor - 34, now, floor - 34) +
    d.measure(natural, 100, now, 100, "x") +
    d.block(now, floor - 68, 68, 68, "m") +
    d.force(now + 34, 140, -92, 0, "F")
  );
}
```

## Making a cover for an article

Only when no simulation explains it: an article whose slug is some simulation's
`relatedBlogSlug` already shows that cover. Otherwise add an entry to
`ARTICLE_COVERS` in `covers.js`, keyed by slug, under the same rules. Then run
`npm run generate:og -- <Name or slug>` for its pictures (`public/covers`, `public/og`).
Every cover needs an `alt`: one sentence saying what the drawing shows.

## Drawing inside a simulation (canvas)

The same meanings apply to p5 drawings. Use the engine's elements
(`ForceVectors`, `Vectors`, `drawCoil`, `drawGround`, `drawPath`, …) and take
colours from `engine/render/colors.js`; never write a colour in a simulation.
`STANDARD.md` › "On the canvas" maps every mark to its engine call and lists
where the engine does not follow the standard yet.

## Before you call it done

- [ ] You can say the drawing's sentence, and it is true.
- [ ] Every mark is in `STANDARD.md`, used with that meaning.
- [ ] Vectors of the same kind have lengths in the ratio of their magnitudes.
- [ ] Forces on a body at rest visibly close to zero.
- [ ] Labels are quantities (`v`, `mg`, `θ`), not words or sentences.
- [ ] `node scripts/check-diagrams.mjs` passes and you looked at the preview.
