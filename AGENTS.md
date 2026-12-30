# AGENTS.md

PhysicsHub — free, open-source interactive physics simulations + written theory.
Next.js 15 App Router, React 19, p5.js rendering, Tailwind v4. `CLAUDE.md` is the
canonical architecture doc — read it before building anything, and update it when
you change the project structure.

## Commands & verification

```bash
npm run dev           # next dev + generate:seo on config / data changes
npm run build         # generate:seo, then next build (server mode, API live)
npm run build:static  # Pages export: strips app/api, exports to out/, restores
npm run lint          # eslint (lint:fix to autofix)
npm run format:check  # prettier --check .  — CI parity
npm run check:physics # every simulation against its conservation laws and formulas
npm run format        # prettier --write .
```

CI (`.github/workflows/prchecks.yml`) runs `prettier --check .`, `eslint .` and
`npm run check:physics` — run all three before proposing a PR. Husky
pre-commit runs `scripts/check-package-lock.js` and lint-staged. Node >= 24 (see `.nvmrc`).

## Gotchas

- **Never edit `version` in package.json** — semantic-release owns it. PR titles
  must be conventional commits (`feat:`, `fix:`, `ci:` …); the squashed title is the changelog.
- **`routes.js` at the repo root is generated** — site-seo-kit (`npm run generate:seo`,
  configured in `site-seo-kit.config.mjs`) rewrites it and writes `public/sitemap-main.xml`,
  `public/robots.txt`, `public/feed.xml` (Atom), `public/llms.txt`, `public/llms-full.txt`
  and the IndexNow key file. It runs before every `next build`; all are build
  output — don't hand-edit them (change the config instead).
- **Two build modes, switched by `app/api` presence** (see `next.config.js`):
  - `npm run build` — API present → normal Next.js app (Vercel, local dev).
  - `npm run build:static` — strips `app/api` via `scripts/strip-api-for-static-export.js`, exports to `out/`.
  - If a static build crashes mid-way, `app/api` shows as deleted in `git status` — it's a rename away; the next `build:static` (or `git checkout app/api`) restores it.
  - Anything under `app/api` (OAuth, blog publishing) does **not** exist on `physicshub.app`; the article editor sends pull requests only on Vercel or in `next dev`, and on the static site it hands over the JSON to paste on GitHub.
- Node/Next env: OAuth and publishing need `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET` in `.env.local` (gitignored); the committed `.env` only holds a webhook URL and contributors-token placeholder.

## Architecture

- **Import alias `@/*` → repo root.** Simulations under `simulations/` use relative paths instead.
- `app/(core)/` — shared code (engine, components, data, hooks, lib, utils, locales), not a route segment.
- `app/(pages)/` — actual pages (`about`, `blog`, `contribute`, `simulations`).

### Simulations

Adding or porting a simulation: **load the `new-simulation` skill first**
(`.claude/skills/new-simulation/SKILL.md`) — step-by-step for the four files that
must agree on one `<Name>`:

1. `simulations/<Name>.jsx` (`"use client"`, loaded dynamically, `ssr: false`)
2. `app/(core)/data/configs/<Name>.js` — form schema + readout only, never forces
3. `app/(core)/data/chapters.js` — catalog entry; **a simulation missing here 404s in the static export** (`dynamicParams = false`)
4. optionally `app/(core)/data/articles/<slug>.js`

### Diagrams

Drawing a cover, an article figure or anything on a canvas: **load the
`physics-diagram` skill first** (`.claude/skills/physics-diagram/SKILL.md`). Every
shape, colour and position has one fixed meaning (`STANDARD.md`); compose from
`app/(core)/diagrams/` and check with `node scripts/check-diagrams.mjs`.

### Articles / blog

Writing or restructuring an article: **load the `new-article` skill first**
(`.claude/skills/new-article/SKILL.md`). Answer-first house style — a
question-shaped `name`, the answer in the first two sentences, a `key` callout +
`takeaways` box + a `faq` block, then depth. `code` blocks only in articles
tagged `TAGS.PROGRAMMING`. Articles are JS modules in `app/(core)/data/articles/`,
registered in `articles/index.js` (position = listing + prev/next order). Theory
blocks render via `components/theory/`; the `faq` block also emits `FAQPage`
JSON-LD server-side through `app/(core)/utils/blogSchema.ts`. Author bylines:
`app/(core)/data/authors.js`.

### Formulary (`/formulas`)

Every formula shown on the site is a card in `app/(core)/data/formulas/`
(one file per domain; name, LaTeX, variables with units, when it holds, an
optional calculator via `solve`, related formulas). Simulations reference cards
by id from `simulationOverviews.js`. Articles reference them with
`{ type: "formula", ref }` blocks and inline `[[id]]`. Where each card is used is
derived by `utils/formulaUsage.js`, never written by hand, and an unknown id
fails the build. See `CLAUDE.md` → "Formulary".

### Engine (`app/(core)/engine/`) — the only physics core

Bodies hold state; everything else is an element (plain object with hooks), composed by addition. Rules that keep it composable:

- Every numeric option accepts a **getter**: `Gravity({ g: () => inputs.gravity })` — never hand-re-sync params or rebuild the world on slider change.
- Forces only call `body.applyForce(f, label)`; the integrator converts to motion. Never recompute a force for rendering — `ForceVectors` draws the recorded `appliedForces`.
- Coordinates are **meters, Y-up, origin bottom-left**; conversion to pixels happens only at render time (`constants/Utils.js`, `engine/render/Shapes.js`).
- Time is owned by `constants/Time.js` (`FIXED_DT = 1/120`, `computeSteps(p)`); a simulation never touches time directly.

See `CLAUDE.md` → “How a simulation is wired” for the full `createSimulation(spec)` contract and which simulations bypass the pipeline (and why the reasons are physical, not convenience).

## Conventions

- Visual rules are in `DESIGN.md`, values in `styles/base/tokens.css`. Reuse `.ph-btn`, `Chapter`, `Search`, `Popup`, `Tag`; no glow, gradients or per-page restyling.
- Pictures are computed covers (`app/(core)/diagrams/`, `physics-diagram` skill). After adding a simulation or article run `npm run generate:og -- <name>` and commit the images (`public/covers`, `public/og`).
- Mixed JS/TS by design: new shared code → `.tsx`/`.ts`, simulations stay `.jsx`, the engine stays `.js` with JSDoc types.
- Some comments are in Italian — fine to keep; write new ones in English.
- i18n is **custom, not a library**: `hooks/useTranslation.ts` reads the `googtrans` cookie, loads `app/(core)/locales/<lang>.json`; `locales/meta.json` marks completed languages. Extract new keys with `npm run i18n:extract` — don't introduce next-intl/i18next.
- Changing the engine or how simulations are written: update `CLAUDE.md` **and** `.claude/skills/new-simulation/SKILL.md` in the same change.
- Changing the theory block types, the article object shape, or the blog schema pipeline: update `CLAUDE.md` **and** `.claude/skills/new-article/SKILL.md` in the same change.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
