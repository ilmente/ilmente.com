# 0008. CV: one data source, published for people, print and AI

- **Status:** Superseded (2026-12-13): the site no longer shows a CV. See "Removed" at the end.
- **Date:** 2026-12-12

## Context

The CV is being rewritten. It must:

- read well on screen, inside its window;
- print cleanly on A4;
- be easy for machines to read: AI assistants, recruiter tools and search engines.

Right now it is hand-written HTML with emoji headings, and it stops at 2023.

## Decision

- **One source:** `src/content/cv.ts`, typed data shaped like the [JSON Resume](https://jsonresume.org/schema) format: basics, work, education, skills, languages, interests. The wording is written to stand on its own, without needing the page around it.
- **Generated from it:**
  - **`/resume`:** the HTML page shown in the word-processor window.
    - Semantic markup: `<article>`, `<section>` and headings in order, `<time>` for dates.
    - Schema.org JSON-LD (`Person`, `ProfilePage`) in the page head.
  - **Print stylesheet:** A4 with proper margins and no desktop around it. A section never starts at the bottom of a page.
  - **`/resume.json`:** JSON Resume, for tools.
  - **`/resume.md`:** plain Markdown, for AI assistants and copying.
  - **`/llms.txt`:** a short description of the site and its owner, linking to the files above.
  - **`/resume.pdf` (optional):** printed at build time with Playwright, so there is always a ready PDF.
- **Phone and email stay private.**
  - They are never in the published data.
  - `/resume?phone=…&email=…` still adds them to the page for a single shared link.
- **Tone:** the playful voice stays (hashtags, "In a strong and romantic relationship with…"). Every playful part also has a plain, factual version, so people and machines both get the facts.

## What was built (2026-12-12)

- **The data:** `src/content/cv.ts`. It includes the new role, Software Architect at Smartbroker AG (Berlin, 2024–today); hTime.io ended in 2025. The owner gave the title and dates; the description was drafted from public information about Smartbroker and is for the owner to adjust.
- **The page:** `src/content/resume.tsx` renders it in resume.doc, with all section headings in `copy.ts`.
- **Contact details:** `?phone=` and `?email=` are read in the browser only, so they never appear in the pre-built page or in any generated file. A unit test checks this.
- **Print:** prints as two A4 pages, verified as a PDF from headless Chrome.
- **For machines:** `src/content/cvFormats.ts` produces `resume.json`, `resume.md`, `llms.txt` and the JSON-LD; `scripts/prerender.ts` writes them next to the pages.

## Consequences

- The wording is changed in one place only.
- ~~**Open:** the owner needs to provide work history after 2023, the current role, and what kind of roles the CV is aimed at.~~ No longer needed: the CV left the site (2026-12-13).

## Removed (2026-12-13)

The owner took the CV off the site: "LinkedIn should suffice."

- **Gone:**
  - resume.doc, its page `/resume`, the document viewer and its Print button, and the print styles.
  - The page's JSON-LD, `resume.md`, and the CV parts of `llms.txt`. `llms.txt` now just sums up the site and points to LinkedIn and GitHub.
  - The CV's icon.
- **Kept as an archive:**
  - The CV data (`src/content/cv.ts`).
  - `/resume.json`, which the build still writes in the JSON Resume format, linked from nowhere and listed nowhere.
- **Old links:** `/resume` redirects to the LinkedIn profile (`_redirects`, 301).
- **The desktop:** LinkedIn and GitHub shortcuts stand where resume.doc was ([0006](0006-virtual-filesystem-and-window-manager.md)).
- **The error storm** that guarded resume.doc now guards LinkedIn ([0014](0014-power-and-crashes.md)).
