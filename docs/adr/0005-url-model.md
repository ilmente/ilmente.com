# 0005. URL model: every file has its own URL; `/` is the desktop

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

The site looks like a desktop where several windows can be open at once. A browser has only one URL. Links to a file (for example the CV) must open that file directly.

## Decision

- **`/` is the desktop** with no window open.
- **Each file, folder and app has one clean URL** (no file extension): `/about`, `/resume`, `/games/<slug>`, `/my-computer`, `/bin`. The window title shows the "file name" (for example `resume.doc`).
- **The URL is the window in front.**
  - Opening a file adds a history step (`pushState`).
  - Bringing another open window to the front replaces the current step (`replaceState`).
  - Closing the window in front replaces the URL with the next window in front, or `/` if none is left.
  - Back and Forward open (or focus) the window that matches the URL, even if it was closed in the meantime.
- **Opening a file by its URL** shows the desktop with that window open and in front. On narrow screens it opens full-screen.
- **Unknown URLs** show a "File not found" error dialog on the desktop, served as a 404.
- **Query strings belong to the file.** For example `/resume?phone=…&email=…` keeps working and is never stored or logged.

## Consequences

- Routing is a small module on top of the History API: about 50 lines, no router library.
- Which windows are open is kept only in memory (and maybe `sessionStorage`). Only the window in front is in the URL.
