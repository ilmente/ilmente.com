# 0002. Rewrite from scratch; treat the current code as legacy

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

The current site runs on SvelteKit 2, a pre-release Svelte 5 (`5.0.0-next`), Yarn 4 and Node 20. The new site is a desktop-style app with a different structure. Very little of the current code would survive the change, and the stack is being replaced (see [0003](0003-toolchain.md)).

## Decision

We start a new codebase in the same repository. From the current site we keep only:

- **The content:** the intro text and the CV. The CV is also rewritten (see [0008](0008-cv-single-source-ai-and-print.md)).
- **The assets:** the favicons, `site.webmanifest` and `static/_redirects`.
- **Public URLs that already work:** `/` and `/resume`, including `/resume?phone=…&email=…`.

Since then (2026-12-13): the favicons and the web manifest are drawn at build time ([0016](0016-icons-and-share-card.md)), and `/resume` redirects to LinkedIn ([0008](0008-cv-single-source-ai-and-print.md)). `static/` holds only `_redirects` and, since 2026-12-27, the songs ([0021](0021-tape-deck.md)).

Everything else is removed: SvelteKit, Svelte, Yarn and its files (`.yarn/`, `.yarnrc.yml`, `yarn.lock`), and the old CSS.

## Consequences

- No migration work: nothing has to stay compatible with the old code.
- The rewrite happens on a branch and replaces `master` in one merge, so the live site is never half-migrated.
