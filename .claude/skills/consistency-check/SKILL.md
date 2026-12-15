---

name: consistency-check
description: Thorough check of ilmente.com's code for consistency and compliance with its own decisions (ADRs, design system, copy, privacy, humour). Use when the owner asks for a "full code check", "consistency check", "audit", or before a big push.
---

# Consistency check

A full pass over the project, in four steps. Steps 1 and 2 are mechanical; steps 3 and 4 need reading
and judgement. Fix what is plainly wrong; ask the owner about anything that is a taste call.

## 1. The toolchain

```bash
npm run verify
```

Types, Biome, the tests and the build must all pass. The build lists the pages it wrote: every page in
`pagePaths()` (src/os/fs.ts) must appear, and nothing else.

## 2. The audit script

```bash
node .claude/skills/consistency-check/audit.ts
```

It checks, across `src/`, `docs/` and `package.json`:

- **Design system** ([ADR 0013](../../../docs/adr/0013-one-design-system.md)): raw colours outside their
  homes, font families and z-index outside tokens, tokens and CSS classes nobody uses, rules repeated
  word for word, the same raw length three times or more.
- **Copy:** visible text, `aria-label`, `title`, `alt` written in components instead of
  `src/content/copy.ts` (hello.tsx and readme.tsx are the owner's own words and are exempt).
- **Media queries:** only `src/ui/media.ts` calls `matchMedia` with a query.
- **Dice:** only `src/content/vary.ts` (and the game) calls `Math.random`. Copy that changes is a list
  in `copy.ts` dealt by `deck()`.
- **Icons:** every drawing is 16×16, uses palette letters from `src/ui/pixels.tsx`, and is used.
- **Privacy:** no email address or phone number anywhere in `src/` or `docs/`.
- **Records:** every ADR is listed in `docs/adr/README.md`.
- **Leftovers:** `console.log`, `debugger`, TODO, FIXME.
- **Dependencies:** runtime dependencies other than React stand out.

Errors make it exit with 1. Warnings need a look: either fix them, or, if the thing is deliberate, teach
the script (the `COLOUR_HOMES`, `DYNAMIC` and `ACCEPTED_LENGTHS` lists) with a comment saying why.
Keep the script honest: when a check fires falsely, fix the check, never the code to dodge it.

## 3. Reading for consistency

Read the code (a subagent per area is fine for a big change: `src/os`, `src/ui`, `src/apps`,
`src/game`, `src/content` with `scripts/`, `src/styles`) and look for:

- **One way to do each thing** (the owner's standing rule): one icon per concept, one button
  style, one dialog, one line width. A second way of doing something that already exists is a finding.
- **Names:** the same thing is called the same everywhere (code, copy, ADRs, file names). IDs in
  `src/os/fs.ts` match their icons and URLs.
- **Dead ends:** exports nobody imports, props nobody passes, branches that cannot run, files nothing
  reaches (`grep` the name across `src` and `scripts`).
- **Leftovers of removed features:** search for the names of things that were taken out (for example
  `resume`, `cv`, `print`, `docviewer`, `hrStorm`). Only `src/content/cv.ts`, `cvFormats.ts` and the
  `archiveFiles` in `siteFiles.ts` may still speak of the CV ([ADR 0008](../../../docs/adr/0008-cv-single-source-ai-and-print.md)).
- **URLs** ([ADR 0005](../../../docs/adr/0005-url-model.md)): every file and folder has one clean URL;
  routes, `_redirects`, the sitemap and the prerendered pages agree.
- **Accessibility:** windows, menus and dialogs keep focus, keys and labels as the existing ones do.
- **Comments** say why, and still say the truth after the latest change.

## 4. Reading for compliance with the decisions

Read `docs/adr/README.md`, then each ADR that is Accepted, and check the code still does what it says.
Where they disagree, the code usually moved on: update the ADR (an addendum with the date and the
owner's words), unless the code broke a decision by accident.

Also check the rules that are not in code:

- **Humour** ([ADR 0012](../../../docs/adr/0012-humour.md)): general OS and 90s jokes, never personal
  ones about the owner. LinkedIn jokes are about LinkedIn.
- **Original assets** ([ADR 0007](../../../docs/adr/0007-styling-vanilla-css-and-original-assets.md)):
  no Microsoft art, names or sounds; the only third-party marks are the LinkedIn and GitHub logos.
- **No CV on the site:** LinkedIn stands in for it.
- **English only.**

## Report

Group the findings as **fixed**, **needs the owner** (taste calls, anything that changes what a
visitor sees), and **noted** (fine as it is, with the reason). Lead with what changed for visitors, if
anything. Then run step 1 again and say it passes.
