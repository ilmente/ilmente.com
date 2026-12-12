# 0011. Hosting: Netlify or the owner's Hetzner server

- **Status:** Proposed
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

Pending the owner's choice.
