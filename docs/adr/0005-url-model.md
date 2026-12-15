# 0005. URL model: every file has its own URL; `/` is the desktop

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

The site looks like a desktop where several windows can be open at once. A browser has only one URL. Links to a file (for example hello.txt) must open that file directly.

## Decision

- **`/` is the desktop** with no window open.
- **Each file, folder and app has one clean URL** (no file extension): `/hello`, `/programs/<slug>`, `/my-computer`, `/bin`. The window title shows the "file name" (for example `hello.txt`).
- **The URL is the window in front.**
  - Opening a file adds a history step (`pushState`).
  - Bringing another open window to the front replaces the current step (`replaceState`).
  - Closing the window in front replaces the URL with the next window in front, or `/` if none is left.
  - Back and Forward open (or focus) the window that matches the URL, even if it was closed in the meantime.
- **Opening a file by its URL** shows the desktop with that window open and in front. On narrow screens it opens full-screen.
- **Unknown URLs** show a "File not found" error dialog on the desktop, served as a 404.
- **Files inside C:, Documents and the Bin** (added 2026-12-13, [0017](0017-my-computer-c-drive.md)) keep their real names in the URL, extension included (`/c/src/os/fs.ts`, `/documents/llms.txt`, `/bin/website_final.txt`): they are real files. They share their folder's pre-built page, so an unknown address under those folders comes back as HTTP 200 and the desktop then shows "File not found".
- **Query strings belong to the file.** A file's window keeps its own query string, and it is never stored or logged. The CV used it for `?phone=…&email=…` until the CV left the site ([0008](0008-cv-single-source-ai-and-print.md)).

## Consequences

- Routing is a small module on top of the History API (`src/os/router.ts`, with the history in `src/os/os.tsx`), no router library.
- Which windows are open is kept only in memory. Only the window in front is in the URL.
- **Back to `/`** (2026-12-16): the windows stay open, but none has focus, so the address and the tab's title are the bare desktop's. Clicking a window brings its own back. `/about` redirects to `/hello` (301), since about.txt became hello.txt.
