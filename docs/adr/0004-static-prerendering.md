# 0004. Static pre-rendering with a hand-written script

- **Status:** Accepted (built)
- **Date:** 2026-12-12

## Context

Every file on the desktop has its own URL ([0005](0005-url-model.md)). Those URLs must return real HTML for search engines, link previews, AI crawlers and people without JavaScript. The site has no server-side data, so it can be built entirely ahead of time.

## Decision

- **Two builds.** Vite builds the browser bundle and a server-side render entry (`src/entry-server.tsx`).
- **`scripts/prerender.ts`** (plain Node, [0003](0003-toolchain.md)):
  - Reads the list of files from the virtual filesystem ([0006](0006-virtual-filesystem-and-window-manager.md)).
  - Renders each one with React's `prerender` from `react-dom/static`.
  - Writes `dist/<path>.html`, with that file's title, description and Open Graph tags. (The JSON-LD it once added described the CV, and left with it, [0008](0008-cv-single-source-ai-and-print.md).)
- **Extra outputs** from the same script: `sitemap.xml`, `robots.txt`, `llms.txt`, `404.html`, the icons, the share card and the web manifest ([0016](0016-icons-and-share-card.md)), and `resume.json`, the archived CV ([0008](0008-cv-single-source-ai-and-print.md)).
- **In the browser,** `hydrateRoot` takes over the pre-built HTML. From then on the site works as a single app. The files on C:, in Documents, in the Bin and in a game's folder in Programs share their folder's page, so for them the browser draws the page afresh instead (`createRoot`, [0017](0017-my-computer-c-drive.md)). So does the 404 page.
- **The output is plain static files in `dist/`.** Any static host can serve them. Where they are hosted is decided in [0011](0011-hosting.md).

## Options considered

- **A framework's static export:** see the options in [0003](0003-toolchain.md).
- **Browser-only rendering (an empty page filled in by JavaScript):** rejected. The pages must be readable as plain HTML, by people and by search engines. (The first reason given was the CV, which has since left the site.)

## Consequences

- A short build script (about 50 lines) that we own and maintain.
- Code that runs in both places (server and browser) must not touch `window` while rendering. Anything that does goes inside `useEffect`.
