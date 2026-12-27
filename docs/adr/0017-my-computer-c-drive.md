# 0017. My Computer: the C: drive, Documents and Programs

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

My Computer was an empty window. The owner wanted it to hold a C: drive with "the actual files from the website", which people can open and move through, and a Programs folder holding the programs (the games). Asked what "the files" should be, the owner chose both options: the site's own files, and its source code.

## Decision

- **Folders inside folders.**
  - Any folder can hold files and other folders: a node's `parent` is a folder's id, `desktop`, or `hidden`.
  - A folder can also show files that live elsewhere (`links`, like shortcuts). The original still opens at its own address.
  - Folder windows list drives first, then folders, then files, by name (`folderItems`).
  - Each folder opens in its own window, as Windows 95 did by default.
- **What My Computer holds** (drives first, then folders):
  - **Doors 95 (C:)** at `/c`: the website's source code, straight on the drive, with no folder in between (owner, 2026-12-13). The drive is the project's top folder (`src`, `docs`, `scripts`, `package.json` and so on).
  - **Documents** at `/documents`. It holds:
    - shortcuts to hello.txt and readme.txt (about.txt until 2026-12-15, [0012](0012-humour.md));
    - the plain files the site serves to machines: `llms.txt`, `robots.txt` and `sitemap.xml`, readable in Notepad. The CV is no longer shown ([0008](0008-cv-single-source-ai-and-print.md)).
  - **Programs** at `/programs`, holding the games: Thrust Issues, and Super Ale ([0018](0018-game-super-ale.md)). Since 2026-12-18 a folder for each, with the game's `play.exe`, its `cheat-codes.txt` and, for Thrust Issues, `host.exe` ([0020](0020-games-folders.md)); Documents › Cheat codes is gone.
- **The site files are written once** (`src/content/siteFiles.ts`). The build saves them at the site's root, and Documents shows the same text.
- **The source on C:** (`/c/…`) mirrors the project folder by folder: `src`, `docs`, `scripts` and the root configuration files.
  - The build lists them with Vite's `import.meta.glob`. Each file's text is its own small download, fetched only when its window opens, so the first load only grows by the list of names (about 6 KB compressed).
  - Lockfiles, images and dotfiles are left out. No source file holds an email address or a phone number; the CV keeps them out on purpose ([0008](0008-cv-single-source-ai-and-print.md)).
- **Plain `.txt` files under `src`** are on C: too (2026-12-16): Super Ale's cheat codes were one, there to be found ([0018](0018-game-super-ale.md)). Later that day they moved to Documents › Cheat codes, as links, and the file was taken out of `src`; any plain `.txt` there still shows.
- **Plain text in Notepad** (site files, code) keeps its line breaks, and wraps at the window's edge, like Word Wrap switched on (owner, 2026-12-13; `textFile`, `.notepad__plain`).
  - It uses Notepad's own Comic font and file size, like hello.txt: one Notepad, one look (owner, 2026-12-13).
  - Code is coloured like an old editor: comments green, strings maroon, keywords bold navy, numbers purple (`--c-code-*`).
  - The colouring comes from a small highlighter of our own (`src/os/highlight.ts`), with a few patterns each for TypeScript, CSS, JSON, Markdown and XML, chosen by the file's extension. There is no library, and the text always comes back character for character.
- **Pages:**
  - Folders and pages get their own pre-built page as before (`pagePaths`, which also feeds the sitemap).
  - Since 2026-12-18 the games' folders under Programs don't either: they and their files share the Programs page (`/programs/*`); each game keeps its own page ([0020](0020-games-folders.md)).
  - The hundred-odd files under `/c/`, `/documents/` and `/bin/` do not: that would add about 9 MB of near-identical pages. Netlify serves each from its top folder's page (`/c/*` from C:, `/documents/*` from Documents, `/bin/*` from the Bin) (`_redirects`, status 200, the address unchanged).
  - Every pre-built page records the address it was built for (`data-url` on the root). When it is served for another address (a file under `/c/`, `/documents/` or `/bin/`, or the 404 page), the browser draws the right window afresh instead of hydrating.
  - On another host (for example Caddy on the Hetzner server, [0011](0011-hosting.md)), the same rule is one rewrite line.
- **The drive** has its own 16×16 icon, `drive`.

## Consequences

- Links to any source file work, and are shareable.
- Files under `/c/`, `/documents/` and `/bin/` are not in the sitemap.
- New folders are plain data in `src/os/fs.ts`. New source files appear on their own.

## Considered and declined: browsing in one window

Folders open in a new window each, Windows 95's default. Browsing in a single window was possible at medium effort: windows would need an identity apart from the folder they show, plus Back-button handling inside a window and an Up button. The owner decided it is not needed (2026-12-13).

## Addendum: things in the Bin (2026-12-13)

The owner picked files abandoned mid-rename, plus things the Bin can do (ideas A and D of a short list).

- **Three files**, readable in Notepad, at `/bin/<name>` and sharing the Bin's page like the files in Documents: `website_final.txt`, `website_final_FINAL.txt` and `website_final_FINAL_v2_use_this_one.txt`. Their text lives in `copy.binFiles`. The joke is about saving files, as anyone does, not about the owner ([0012](0012-humour.md)).
- **Empty Bin**, in the Bin's right-click menu on the desktop: "Delete these 3 files forever?", with Delete forever and Keep them. Delete forever leads to "Bin emptied… They're back." The files never go anywhere.
  - A dialog may now have a second button (`cancel`) and a box that follows its first (`next`), both in `DialogCopy`. They are plain data, so dialogs stay plain data too.
- **Restore**, in a right-click menu on files in the Bin: "Cannot restore… It has made friends." That menu is the only one inside a folder window. It is the same file menu as on the desktop (`fileMenu` in `src/ui/fileMenu.ts`: Open, Delete, Rename, Properties), with Restore added, as the desktop's Bin adds Empty Bin. Elsewhere in windows, right-click stays the browser's own.
- **The Bin keeps its one icon.** No second, "full" drawing ([0013](0013-one-design-system.md): one drawing per thing).
- **Long names wrap** after an underscore or a hyphen, and before the extension, so they never spill into the next icon.

## Addendum: all of the source, one folder size (2026-12-21)

- **C: now holds every file of the project but lockfiles, images, fonts and dotfiles,** as this record says: `index.html`, `static/_redirects` and the host app's code (`host/`, [0019](0019-multiplayer.md)) were missing.
- **Every folder window opens at 480 × 320**, C: and Documents included (they were 560 × 360), and so do the folders inside C:. One with more in it scrolls, as in Windows 95. The size is `FOLDER_SIZE` in `src/os/source.ts`.

## Addendum: Music (2026-12-27)

- **My Computer also holds Music**, at `/music`: the owner's songs, each opening in the Tape Deck ([0021](0021-tape-deck.md)), which sits in Programs beside the games' folders. C: leaves the song files out, as it does images and fonts.
