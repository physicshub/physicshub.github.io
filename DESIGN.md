---
name: PhysicsHub
description: Interactive physics, drawn like a good textbook. Flat, quiet, precise.
colors:
  accent-dark: "#00e6e6"
  accent-light: "#00747a"
  bg-dark: "#0b0f19"
  card-dark: "#131927"
  text-dark: "#e8eefb"
  muted-dark: "#a5b0c5"
  bg-light: "#ffffff"
  card-light: "#f3f6fa"
  text-light: "#121a28"
  muted-light: "#526078"
typography:
  body:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
---

# Design rules

The physics is the interesting part. Everything around it stays quiet, so the
drawing, the canvas or the formula is what people look at.

Values live in `app/(core)/styles/base/tokens.css`. This file says how to use
them; if the two disagree, the tokens win.

## Colour

- One accent: cyan on dark, petrol on light (cyan is unreadable on white). It
  marks what you can press, what is selected, and motion in a drawing. Nothing
  else.
- In drawings, colour is meaning: ink is matter, cyan is motion, orange is force
  or acceleration, grey is construction. The full table is in
  `.claude/skills/physics-diagram/STANDARD.md`.
- Status colours only for status. Every pair must pass WCAG AA in both themes.
- Badges (`community/Badges.tsx`) are small solid objects without a plate, each
  with its own outline and colour in flat tones (body, shade, light), to be told
  apart at a glance. Each level has its own drawing, where more happens
  around the same object; level two is silver, level three gold.
- No gradients, glow, glass or coloured shadows. Two exceptions: the header is
  translucent, because the page scrolls under it, and the pages lie on a neon
  backdrop in the accent colour (see Motion).

## Type

- The name is drawn in Gabarito ExtraBold, as outlines: use `Logo`, never type
  it in a font. Only the hero of the homepage is
  set in it.
- IBM Plex Sans everywhere else, weights 400, 500 and 600. It has the Greek letters
  and looks the same on every system. KaTeX for formulas and symbols, the
  monospace stack for live values and code.
- Nothing under 0.8125rem. Sentence case, no all-caps labels above titles.
- Long text is held to about 70 characters a line.

## Shape and space

- Radius 8px, 4px for small parts. In the header, the search and the section pill
  are fully round and what floats from it has 16px. Full circles only for round
  things.
- A surface is separated by its fill or a 1px border, not by a shadow. Shadows
  (`--shadow-pop`) are for what floats: menus, panels, dialogs.
- Don't put a card inside a card. If a heading and space are enough, use those.

## Components

One of each; extend it rather than writing another.

| Need        | Use                                                                      |
| ----------- | ------------------------------------------------------------------------ |
| Button      | `.ph-btn` + `--primary` (one per view), `--ghost`, `--quiet`, `--danger` |
| Bar control | `.ph-key`: icons, small links, menu triggers                             |
| Card        | `Chapter`, compact or `detailed`                                         |
| Filters     | `Search` + `useCatalogueFilter`                                          |
| Dialog      | `Popup` and the `.popup-*` primitives                                    |
| Label       | `Tag`                                                                    |
| Level       | `.level-chip`, `.level-dot` with `data-color` of the stage               |
| Difficulty  | `DifficultyBars`, with its name beside it                                |
| Parameter   | `inputs/DynamicInputs` (`.sim-field`)                                    |
| Picture     | `Cover`, a cover from `app/(core)/diagrams/`                             |
| Formula     | a Formulary card                                                         |
| Choice      | `Tiles`: big keys with a `Flag`                                          |
| Suggestion  | `Invitation`: floats, leaves by itself, never a dialog                   |
| GitHub      | `GitHubStars`                                                            |
| Avatar      | `account/AtomAvatar`                                                     |
| Badge       | `BadgeIcon`, `BadgeRow`, `BadgeCollection` (`community/Badges`)          |
| Logo        | `LogoMark`, or `public/Logo.svg`                                         |

What deletes something is always `--danger`, in red (`.ph-btn--danger`,
`.ph-key--danger`), including the button that confirms it. Parameters look like the front of an
instrument: sliders with a graduated scale, switches as keys with a lamp.

Buttons are keys: a 3px inner edge that disappears when pressed. Quiet
controls in a bar use `.ph-key`: flat until pointed at, then they pop out.

## Motion

- Motion shows physics or answers an action. No fade-in on scroll, no idle
  pulsing, no hover lift
  outside `.ph-key`.
- What moves on the landing page is computed, never an easing curve. Interface
  parts that travel use `--spring`, a damped oscillator.
- The homepage opens on a box of toys: things to grab and throw, letters that are
  keys and sink under them, a choice of gravity. The toys may use any colour,
  because they are toys and not diagrams.
- The homepage lies on neon lines (`backdrop.js`) that change shape from section to
  section with the scroll: squared paper that the toys bend, as mass bends space, a
  horizon, the orbits of the logo, a dipole field. Every shape is computed. The
  lines go out around text and drawings (`QUIET`), where cyan already has a meaning; bands (the simulations, the finale)
  are see-through `--card-bg`.
- Every other page has the quiet version (`styles/layout/backdrop.css`): the horizon
  under the header, squared paper and two slow lights in the margins, nothing
  behind the content. Don't add a background of its own to a page.
- After the hero, the homepage explains: each section moves to show what its text
  says, driven by the scroll and open to the reader's hand. Never a game.
- The header is alive: section glyphs move by their physics when pointed at, the
  moon turns into the sun, the avatar is an atom. Always an answer to the
  reader, never on its own.
- A cover moves while its card is pointed at, or crosses the middle of a touch
  screen. Only the simulation of the week moves by itself.
- `prefers-reduced-motion` gets a still frame that says the same thing.

## Layout

- Phone first in content, not only in width: controls stay visible and nothing
  scrolls sideways at 320px. Touch targets are at least 44px on touch screens.
- Give every element its final size on first paint. Narrow-screen behaviour is
  CSS, never a React branch that flips after mount.

## Words

Plain, short, specific. A button says what happens. No slogans, no exclamation
marks, no emoji as icons.
