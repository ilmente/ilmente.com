# 0017. My Computer: the C: drive, Documents and Programs

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

My Computer was an empty window. The owner wanted it to hold a C: drive with "the actual files from the website", which people can open and move through, and a Programs folder holding the programs (for now, the game). Asked what "the files" should be, the owner chose both options: the site's own files, and its source code.

## Decision

- **Folders inside folders.**
  - Any folder can hold files and other folders: a node's `parent` is a folder's id, `desktop`, or `hidden`.
  - A folder can also show files that live elsewhere (`links`, like shortcuts). The original still opens at its own address.
  - Folder windows list folders first, then files, by name (`folderItems`).
  - Each folder opens in its own window, as Windows 95 did by default.
- **What My Computer holds** (drives first, then folders):
  - **Doors 95 (C:)** at `/c`: the website's source code, straight on the drive, with no folder in between (owner, 2026-12-13). The drive is the project's top folder (`src`, `docs`, `scripts`, `package.json` and so on).
  - **Documents** at `/documents`. It holds:
    - a shortcut to about.txt;
    - the plain files the site serves to machines: `llms.txt`, `robots.txt` and `sitemap.xml`, readable in Notepad. The CV is no longer shown ([0008](0008-cv-single-source-ai-and-print.md)).
  - **Programs** at `/programs`, holding Thrust Issues.
- **The site files are written once** (`src/content/siteFiles.ts`). The build saves them at the site's root, and Documents shows the same text.
- **The source on C:** (`/c/…`) mirrors the project folder by folder: `src`, `docs`, `scripts` and the root configuration files.
  - The build lists them with Vite's `import.meta.glob`. Each file's text is its own small download, fetched only when its window opens, so the first load only grows by the list of names (about 6 KB compressed).
  - Lockfiles, images and dotfiles are left out. No source file holds an email address or a phone number; the CV keeps them out on purpose ([0008](0008-cv-single-source-ai-and-print.md)).
- **Plain text in Notepad** (site files, code) keeps its line breaks (`textFile`, `.notepad__plain`).
  - It uses Notepad's own Comic font and file size, like about.txt: one Notepad, one look (owner, 2026-12-13).
  - Code is coloured like an old editor: comments green, strings maroon, keywords bold navy, numbers purple (`--c-code-*`).
  - The colouring comes from a small highlighter of our own (`src/os/highlight.ts`), with a few patterns each for TypeScript and JavaScript, CSS, JSON, Markdown and XML, chosen by the file's extension. There is no library, and the text always comes back character for character.
- **Pages:**
  - Folders and pages get their own pre-built page as before (`pagePaths`, which also feeds the sitemap).
  - The hundred-odd files under `/c/` and `/documents/` do not: that would add about 9 MB of near-identical pages. Netlify serves `/c/*` from the C: drive's page and `/documents/*` from Documents' page (`_redirects`, status 200, the address unchanged).
  - Every pre-built page records the address it was built for (`data-url` on the root). When it is served for another address (a file under `/c/` or `/documents/`, or the 404 page), the browser draws the right window afresh instead of hydrating.
  - On another host (for example Caddy on the Hetzner server, [0011](0011-hosting.md)), the same rule is one rewrite line.
- **The drive** has its own 16×16 icon, `drive`.

## Consequences

- Links to any source file work, and are shareable.
- Files under `/c/` and `/documents/` are not in the sitemap.
- New folders are plain data in `src/os/fs.ts`. New source files appear on their own.

## Considered and declined: browsing in one window

Folders open in a new window each, Windows 95's default. Browsing in a single window was possible at medium effort: windows would need an identity apart from the folder they show, plus Back-button handling inside a window and an Up button. The owner decided it is not needed (2026-12-13).
