# Development

AI Roadmap is a static site built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build), with React islands for the interactive parts and KaTeX for maths. Live site: https://ai-roadmap-course.netlify.app

## Requirements

- Node.js 24 or newer (`.nvmrc` pins 24; `package.json` requires `>=24`)
- npm

```sh
npm install
```

## Running locally

| Command | What it does |
| --- | --- |
| `npm start` | Builds the site, then previews it on http://localhost:4321 (`scripts/start.mjs`) |
| `npm run serve` | Previews the existing `dist/` build on port 4321 without rebuilding |
| `npm run dev` | Astro dev server on port 4321 |
| `npm run build` | Static build into `dist/` |

Learner progress is stored in `localStorage` for `http://localhost:4321`, so the start script never falls back to another port: if 4321 is already in use it exits and asks you to stop the other server. `astro preview` runs with `--ignore-lock` so it stays in the foreground (Astro 7 auto-backgrounds it under coding agents).

## Checks and tests

| Command | What it does |
| --- | --- |
| `npm run check` | Full pipeline: `check:mdx`, `build`, `check:content`, `check:links`, `check:coverage` |
| `npm run check:mdx` | Compiles every lesson MDX the way the site does (GFM tables + math) to catch syntax errors without a full build. Accepts paths or dirs (default `src/content/docs`) |
| `npm run check:content` | Cross-file content checks Zod schemas can't express: unique ids, references, prerequisite cycles, reserved slugs, MDX component ids (`--root src/content`) |
| `npm run check:links` | Every site-internal link, image, stylesheet and script in the build must resolve to a file in `dist` (`--dist dist`) |
| `npm run check:coverage` | Every module with lessons has at least 6 quiz items per lesson; `--strict` also requires every module to have lessons |
| `npm test` | Unit tests with Vitest (`tests/unit/**/*.test.ts`) |
| `npm run e2e` | End-to-end tests with Playwright (`tests/e2e`, Chromium) |

Playwright builds into a separate `dist-e2e/` and serves it on port 4322, so tests never replace or collide with the learner's `dist/` on 4321 (`playwright.config.ts`). Install the browser once with `npx playwright install chromium`.

## Project layout

```
astro.config.mjs        Starlight config: sidebar, page overrides, KaTeX (via the unified markdown processor)
src/content.config.ts   Content collections and schemas
src/content/
  docs/<course>/<module>/*.mdx   Lessons (courses: foundations, mle, research, llm)
  modules/*.yaml                 Module metadata: title, order, prerequisites, objectives
  quizzes/<course>/**/*.yaml     Quiz question pools per lesson
  glossary/*.yaml                Glossary terms
  resources/*.yaml               "Go deeper" links
src/pages/              Dashboard, roadmap, review, playground, insights, glossary, settings
src/components/islands/ React islands (quiz, roadmap map, study, mastery check, playground, ...)
src/components/overrides/  Starlight overrides: PageTitle, Footer, Search
src/lib/                Progress, grading, mastery, spaced repetition (ts-fsrs), roadmap logic
src/styles/theme.css    Course theme (light and dark)
scripts/                start script and content/link/coverage/MDX checks
tests/unit, tests/e2e   Vitest and Playwright tests
public/favicon.svg      Site icon (same artwork as logo.svg at the repo root)
```

A course appears in the sidebar only once its directory under `src/content/docs/` has content, because Starlight's autogenerate fails on a missing or empty directory.

## Deployment

Netlify builds the site with `npm run build` and publishes `dist` (`netlify.toml`); Node comes from `.nvmrc`.
