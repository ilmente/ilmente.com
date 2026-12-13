# 0010. Quality tooling: Biome, Vitest, Playwright, GitHub Actions

- **Status:** Accepted in part: Biome and Vitest are set up; Playwright and GitHub Actions are still to do
- **Date:** 2026-12-12

## Context

The old project only had Prettier. The new one has real logic (window manager, router, page builder, game physics) that deserves tests.

## Decision

- **Biome** for formatting and linting: one fast tool replacing Prettier and ESLint.
- **`tsc --noEmit`** (TypeScript 7) for type checking.
- **Vitest** for unit tests: the window-manager reducer, the URL mapping, the CV generators and the game physics.
- **Playwright** for end-to-end tests:
  - Open a file directly by its URL.
  - Back and Forward between windows.
  - The 404 dialog.
  - ~~The A4 print layout of the CV~~ (the CV left the site, 2026-12-13).
  - Keyboard-only navigation.
- **GitHub Actions** runs all of it on each pull request. Deploys from `master` go to the host chosen in [0011](0011-hosting.md).

## Options considered

- **ESLint + Prettier:** more plugins, but two tools and many more dependencies.

## Consequences

These are dev-only dependencies. Nothing is added to what visitors download.
