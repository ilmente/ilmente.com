# 0011. Hosting: Netlify or the owner's Hetzner server

- **Status:** Accepted (every record approved by the owner, 2026-12-16)
- **Date:** 2026-12-12

## Context

The site is static files ([0004](0004-static-prerendering.md)). It is on Netlify today (`_redirects`, deploy badge). The owner also has a Hetzner server that could host it. Later features might want a small backend: a shared high-score board for the game ([0009](0009-game-gravity-flyer.md)), analytics that collect nothing personal, or a contact form.

## Options considered

### A. Stay on Netlify

**Pros**

- Nothing to maintain.
- Global CDN.
- A preview site for every pull request.
- HTTPS and redirects already set up.

**Cons**

- Any backend means Netlify Functions, which ties the site to Netlify.
- Less control over the server.

### B. The Hetzner server

**How it would work**

- Caddy serves `dist/` with automatic HTTPS.
- Old domains are redirected in the `Caddyfile`, replacing `_redirects`.
- Strict security headers (CSP, HSTS).
- GitHub Actions builds the site and copies it over with `rsync` (SSH deploy key).
- Each deploy goes into its own folder, and a symlink points to the live one, so going live and rolling back are instant.

**Pros**

- Full control.
- A plain Node 26 service can run next to the site for the high-score board, without being tied to any vendor.
- Self-hosted analytics (for example Umami) on the same machine.
- No extra cost.

**Cons**

- We look after operating-system updates, uptime and backups.
- One location, no CDN (Bunny or Cloudflare can be added in front later).
- No automatic previews per pull request.

### C. Both

Netlify serves the static site and pull-request previews. Hetzner runs only the small backend (`api.ilmente.com`) once a feature needs it.

## Recommendation

- **Now:** start with **C**: the site on Netlify, with the Hetzner server reserved for backend features. The build is host-neutral either way, so moving later is cheap.
- **Later:** if the owner prefers one place they control, move to **B**. Only the deploy job and the redirects change.

## Decision

**C, as recommended** (approved by the owner with every ADR, 2026-12-16): the site stays on Netlify, and the Hetzner server is kept for backend features when one is needed. (The game nights' room server first planned for it became an app anyone runs on their own computer, [0019](0019-multiplayer.md).)

**Later:** moving everything to B stays open.

## Addendum: caching and new versions (2026-12-13)

The owner saw the live site stay on an old version and suspected caching. Checked:

- **Already in place:**
  - Every JS and CSS file has a hash of its content in its name (Vite's default), so each build that changes a file gives it a new name. `/assets/*` is cached for a year as `immutable`, which is safe because a name never changes content.
  - The HTML pages point to those files and are revalidated on every visit (`max-age=0, must-revalidate`, checked on the live site). A new deploy therefore reaches visitors on their next page load.
  - There is no service worker, so nothing old keeps serving pages.
- **Added:** a page left open across a deploy still points at the old file names, which are gone. Loading something on demand (a file, the game) then fails. The page now reloads once when that happens (`vite:preloadError` in `src/entry-client.tsx`), at most once a minute.
- **The real cause, that time:** Netlify had not published the latest push (commit 5013e41). The live site still served the one before, although a clean build of 5013e41 works. That needs checking in Netlify's dashboard: a failed or skipped build, locked auto-publishing, or used-up build minutes.
