# 0016. Favicons and the share card

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

The favicons in `static/` were the old site's. Shared links showed no picture. The owner wanted the door as the icon, and a share preview that says what the site is (ilmente.com, Alessandro Bellini, running on Doors 95), to send to friends.

## Decision

- **Drawn at build time.** The images are not hand-made files:
  - The pre-render draws them from the same pixel drawings as the site's icons (`src/build/images.ts`), with a small PNG and ICO writer that needs no dependencies (`src/build/png.ts`).
  - Change the logo, and the icons and the card follow.
  - The old icon files were removed from `static/`.
- **Favicons:**
  - The small door (`icons.logo`) at 16 and 32 pixels, as PNGs and in `favicon.ico`.
  - Home-screen icons (Apple 180, Android 192 and 512) use the big door (`bootLogo`) on the desktop's teal, because see-through icons look broken on a phone's home screen.
  - `site.webmanifest` is generated alongside.
- **The share card** (`share.png`, 1200×630):
  - It shows the teal desktop with a Welcome window: the big door, "ILMENTE.COM", "Alessandro Bellini's website" a step smaller, and "Running on Doors 95" smaller again: the system is never more important than the name (owner, 2026-12-13).
  - Below is a taller taskbar with a small Start button.
  - No mention of the game: it stays a thing to find.
  - The text is in a 5×7 pixel font drawn for just those letters. A build check fails if a line no longer fits the window.
- **Tags:**
  - Every page has `og:image` (the card) with its type, size and alt text, `og:site_name`, and `twitter:card = summary_large_image`.
  - The bare desktop is shared as "ilmente.com · Alessandro Bellini, running on Doors 95".
  - Other pages keep their own titles and descriptions. All the text is in `copy.share`.

## Sharing in chat apps, and installing on Windows (2026-12-13)

The owner shares the link on WhatsApp, Slack, Teams and Telegram, and wants to install the site on Windows.

- **Previews:** all four read the same Open Graph tags.
  - The card is a full `https://` address, PNG (`og:image:type`), 1200×630, with its size given. It is about 15 KB, well under WhatsApp's limit of roughly 300 KB.
  - The pages are pre-rendered, so the apps' crawlers see the tags without running JavaScript.
- **The card's address carries a hash** of the picture (`share.png?v=…`). Apps remember previews by address, so a changed card gets a new address and is fetched again.
- **Installing:**
  - `site.webmanifest` has everything Edge and Chrome need to offer "Install this site as an app": `id`, `name`, `short_name`, `description`, `start_url`, `scope`, `display: standalone`, and the 192 and 512 icons.
  - Installed, the site opens in its own window and can be pinned to the taskbar and Start. The page also names itself for that (`application-name`, `apple-mobile-web-app-title`).
  - **No service worker:** current Edge and Chrome do not need one to install a site, and a cache that keeps old pages is the last thing this site wants ([0011](0011-hosting.md)).
