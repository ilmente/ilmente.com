# 0006. Virtual filesystem and window manager

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

The desktop icons, Start menu, My Computer, the Bin, the page builder ([0004](0004-static-prerendering.md)) and the router ([0005](0005-url-model.md)) all need the same list of what exists. Windows need shared state: position, size, which one is in front, minimized and maximized.

## Decision

### Virtual filesystem (`src/os/fs.ts`)

One typed list of nodes. Each node has:

- `id` and `path` (its URL)
- `name` (for example `resume.doc`) and `icon`
- `kind`: `file`, `folder`, `app` or `link`
- `app`: which window type opens it
- `parent` (for example `desktop`, `start/programs`, `my-computer` or `bin`)
- `meta`: title, description and Open Graph data for the page builder
- `load`: a lazy import of the node's content

Everything else is derived from this list: desktop icons, menus, folder contents, the pages to build and the sitemap.

### Window manager (`src/os/wm.ts`)

- A plain TypeScript store: a reducer plus a subscribe function. React reads it through `useSyncExternalStore`.
- **Actions:** `open`, `focus`, `close`, `minimize`, `maximize`, `restore`, `move`, `resize`.
- The router only ever talks to the store, and the store only ever talks to the router through the "window in front" value.

### Folder layout

```
src/os/        fs.ts, wm.ts, router.ts
src/ui/        Window, TitleBar, Button, Taskbar, StartMenu, Menu, DesktopIcon, Dialog
src/apps/      Notepad, DocViewer, Explorer, GameHost
src/content/   about, cv (data, see 0008)
src/games/     one folder per game (plain TypeScript and canvas)
src/icons/     original SVG icons
src/styles/    global CSS (see 0007)
scripts/       prerender.ts and the CV generators
docs/adr/      this
```

### Desktop icon positions (added 2026-12-12)

- **Moving icons:** desktop icons can be dragged with a mouse or pen, on a grid of cells (`src/ui/iconLayout.ts`). Dropping an icon on a taken cell swaps the two icons. Dropping it on the Bin deletes it, which is a crash ([0014](0014-power-and-crashes.md)).
- **Remembering positions:** they are saved in `localStorage` (`finestre.desktop.icons.v1`, via `src/os/storage.ts`, the one helper for everything Finestre remembers) as cells, not pixels, so they survive resizes and zoom steps. Cells that no longer fit are pulled back onto the screen.
- **The pre-built page** uses the plain CSS grid. The browser then moves icons to their saved cells. With no saved positions, both layouts are identical, so nothing jumps.
- **Phones** keep the home-screen grid and have no dragging.

## Consequences

- Adding a file is one entry in `fs.ts` plus its content.
- The reducer is pure, so it can be tested without a browser.
