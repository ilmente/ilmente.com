# 0003. Toolchain: Node 26 LTS, npm, TypeScript, React, Vite

- **Status:** Accepted (stack chosen by the owner); version details Proposed
- **Date:** 2026-12-12

## Context

The owner wants a modern standard stack: latest Node, npm instead of Yarn, TypeScript and React. Beyond that, plain code ("vanilla") with as few dependencies as possible. Where something must be built, any tool that generates the code is fine. Where nothing needs building, the code should run as it is.

Versions on 2026-12-12: Node 26.15 (LTS "Lithium"; 27 is still alpha), npm 11, TypeScript 7.0 (the native compiler), React 19.3, Vite 8.4.

## Decision

- **Runtime:** Node 26 LTS, pinned in `.nvmrc` and `package.json#engines`.
- **Package manager:** npm, pinned with `packageManager`. No Yarn or pnpm.
- **Language:** TypeScript 7 in `strict` mode.
  - Scripts in `scripts/` are `.ts` files run directly by Node 26, which strips the types itself. They need no build step.
- **UI:** React 19 with function components and hooks.
  - No router library, no state library and no CSS framework. Routing and window state are small hand-written modules (see [0005](0005-url-model.md) and [0006](0006-virtual-filesystem-and-window-manager.md)).
  - The game is plain TypeScript on a `<canvas>`. React only provides its window.
- **Bundler and dev server:** Vite 8 with `@vitejs/plugin-react`.
- **Dependency rule:** a runtime dependency needs a reason written in an ADR. The planned set is `react` and `react-dom` only.

## Options considered

- **Astro with React islands:** builds static pages very well. But the site is one long-lived app (windows stay open while you move between files), which works against Astro's page-by-page model.
- **Next.js (static export):** heavy for a site with no server, and it brings its own router.
- **React Router v7 (framework mode):** can pre-build pages. But our URL model ("the URL is the window in front") is custom anyway, so its router would mostly get in the way.
- **No build at all (ES modules in the browser):** React components without JSX are awkward to write, and the browser cannot run TypeScript.

## Consequences

- The local machine needs Node 26 (it currently has Node 16): `nvm install 26`.
- Each file must have a real HTML page without a framework doing it for us. That is the job of [0004](0004-static-prerendering.md).
