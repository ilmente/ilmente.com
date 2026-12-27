# 0006. Virtual filesystem and window manager

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

The desktop icons, Start menu, My Computer, the Bin, the page builder ([0004](0004-static-prerendering.md)) and the router ([0005](0005-url-model.md)) all need the same list of what exists. Windows need shared state: position, size, which one is in front, minimized and maximized.

## Decision

### Virtual filesystem (`src/os/fs.ts`)

One typed list of nodes. Each node has:

- `id` and `path` (its URL)
- `name` (for example `hello.txt`) and `icon`; `file`: its name as a file in a folder, when that isn't `name` (a game is `play.exe` in its own folder, [0020](0020-games-folders.md))
- `kind`: `file`, `folder`, `app`, `dialog` or `link`
- `app`: which window type opens it
- `parent` (for example `desktop`, `my-computer`, `documents` or `hidden`)
- `title`, `description` and `size`: for the page builder, the window and the status bar
- `content`: a lazy component for the window; `dialog` for a dialog box; `links`: shortcuts a folder shows
- `page: false` for nodes with no pre-built page of their own

Everything else is derived from this list: desktop icons, menus, folder contents, the pages to build and the sitemap.

### Window manager (`src/os/wm.ts`)

- A plain TypeScript store: a reducer plus a subscribe function. React reads it through `useSyncExternalStore`.
- **Actions:** `open`, `focus`, `blur`, `close`, `closeAll`, `minimize`, `toggleMaximize`, `move`, `resize`.
- The router only ever talks to the store, and the store only ever talks to the router through the "window in front" value.

### Folder layout

```
src/os/        the system: fs, wm, router, power, storage, source (C:), the highlighter, textFile,
              welcome (when the Welcome window shows)
src/ui/        Desktop, Window, Taskbar, Menu, FileIcon, Icon and the pixel icons (icons.ts)
src/apps/      AppHost (Notepad, Explorer, dialog boxes, the game's frame), Welcome and the Tape Deck
src/content/   copy, vary (rotating copy), hello and readme, the site files, the cheat codes, the DOS
              shutdown screen, the archived CV (see 0008)
src/game/      the games, in plain TypeScript and canvas: Thrust Issues in thrust/, Super Ale in
              super/; what both use (frame.ts, stage.ts, Touch.tsx)
src/build/     the favicons and the share card, drawn at build time; the songs, read at build time
              (see 0021)
src/styles/    global CSS (see 0007)
scripts/       prerender.ts
docs/adr/      this
```

### Desktop icon positions (added 2026-12-12)

- **Moving icons:** desktop icons can be dragged with a mouse or pen, on a grid of cells (`src/ui/iconLayout.ts`). Dropping an icon on a taken cell swaps the two icons. Dropping it on the Bin deletes it, with the results in [0014](0014-power-and-crashes.md).
- **Remembering positions:** they are saved in `localStorage` (`finestre.desktop.icons.v1`, via `src/os/storage.ts`, the one helper for everything the desktop remembers; the keys keep the site's first name, Finestre, so nothing saved is lost) as cells, not pixels, so they survive resizes and zoom steps. Cells that no longer fit are pulled back onto the screen.
- **The pre-built page** uses the plain CSS grid. The browser then moves icons to their saved cells. With no saved positions, both layouts are identical, so nothing jumps.
- **Phones** keep the home-screen grid and have no dragging.

## Consequences

- Adding a file is one entry in `fs.ts` plus its content.
- The reducer is pure, so it can be tested without a browser.

## Addendum: links (2026-12-13)

- **A node can be a `link`:** a shortcut to another website. Its `path` is that site's address.
  - Opening it (double-click, Enter, a tap) opens the address in a new browser tab, through `useOs().open`. No window is created and the address bar of this site does not change.
  - Its icon is a real `<a target="_blank">`, so Ctrl-click and the middle button also work.
  - Links get no pre-built page (`page: false`).
- **The first three:** LinkedIn, GitHub and Terrazza Bellini (terrazzabellini.party, a rooftop party in Pistoia) on the desktop. Their addresses live once, in `SITE.links` (`copy.ts`), which the archived CV uses too. The Bellini icon is our own drawing: a Bellini cocktail with confetti.
- **Square Duck** (squareduck.ink, words and their definitions to frame) joined them on 2026-12-13. Its icon is the site's own mark as pixels: a pink square with two eyes and a beak sticking out of it.

## Addendum: files that open a program (2026-12-27)

- **A song opens the Tape Deck** ([0021](0021-tape-deck.md)): its `path` is the program's address with a query string, and `useOs().open` opens the program with it instead of a window for the file.
- **A window counts what it is asked for** (`asked`), so opening the same song twice starts it twice, while Back and Forward change the address and start nothing.
