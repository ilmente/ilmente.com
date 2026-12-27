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
- **Under Programs too** (2026-12-18, [0020](0020-games-folders.md)): each game has a folder, `/programs/<game>/files`, holding `play.exe`, `cheat-codes.txt` and, for Thrust Issues, `host.exe`, at `/programs/<game>/<file>`. The game itself keeps `/programs/<game>`, with its own page; the folders and the other files share the Programs page (`/programs/*`), so an unknown address there is also a 200 with "File not found". A game's window title is its name ("Thrust Issues"), not `play.exe`: a file's name and a program's name are two things ([0020](0020-games-folders.md)).
- **A song's address is the player's, with the song in it** (2026-12-27, [0021](0021-tape-deck.md)): `/programs/tape-deck?song=<title>`. The player has a page of its own, `/programs/tape-deck`, and so does the Music folder, `/music`, whose page its two text files share (`/music/readme.txt`, `/music/license.txt`).
- **Query strings belong to the file.** A file's window keeps its own query string, and it is never stored or logged. The CV used it for `?phone=…&email=…` until the CV left the site ([0008](0008-cv-single-source-ai-and-print.md)).

## Consequences

- Routing is a small module on top of the History API (`src/os/router.ts`, with the history in `src/os/os.tsx`), no router library.
- Which windows are open is kept only in memory. Only the window in front is in the URL.
- **Back to `/`** (2026-12-16): the windows stay open, but none has focus, so the address and the tab's title are the bare desktop's. Clicking a window brings its own back. `/about` redirects to `/hello` (301), since about.txt became hello.txt.
