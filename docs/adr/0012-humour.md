# 0012. The site is funny: in design, copy and language

- **Status:** Accepted (revised 2026-12-12 after owner feedback: general humour, not personal)
- **Date:** 2026-12-12

## Context

The new site is a fake 90s operating system, which is a joke in itself. The owner wants the whole site to be funny, in design, copy and language. A first round of copy leaned on the owner's biography (espresso jokes). Without context it wasn't funny, and it felt too personal.

## Decision

Humour is a requirement, not decoration. Every part of the site is checked for it.

### Where the jokes go

- **Design**
  - The Shut Down and Restart screens, the boot screen.
  - The blue screen of death (deleting anything on the desktop triggers it).
  - Desktop icons with odd file names, and a Bin with things in it.
  - Hover text (tooltips), and a right-click menu that does silly things.
- **Copy**
  - **System dialogs and errors:** the 404 is "This file has been moved, deleted, or never existed. Possibly all three."
  - **Confirmation prompts and status text:** "Please insert disk 2 of 47."
  - Loading messages, the "About this computer" box, and the game's game-over lines.
- **Language**
  - Fake technical terms, fake error codes, and a release-notes tone.
  - English only (owner feedback, 2026-12-12): a mix of Italian and English names was confusing. The machine is **Doors 95** (not windows: doors), the music player is the **Tape Deck**.
  - Gross or vulgar is allowed where the owner asks for it, for example game names.

### The voice

- **General humour, not personal** (owner feedback, 2026-12-12). The jokes are about the fake operating system, old computers, the 90s and the absurd. They work for any visitor without context.
- **The owner's biography stays out of the jokes.** No coffee, espresso, air-drum or backpack gags. The bio belongs in `about.txt` and the CV, in the owner's own words.
- **Deadpan beats wacky.** The machine takes itself very seriously while being ridiculous.
- **The joke is on the machine or the 90s.** Never on the visitor or anyone else.

### Limits

- **A joke never hides information.** Every button, link and error still says plainly what it does. The joke is extra, never a replacement.
- **The CV is the serious document.**
  - Its facts, dates and roles are always plain and correct.
  - The jokes stay in short asides (hashtags, the "I am a…" list).
  - The machine-readable versions (`resume.json`, `resume.md`, JSON-LD) carry only the facts ([0008](0008-cv-single-source-ai-and-print.md)).
- **Accessibility:**
  - Screen readers get useful labels, not just the joke.
  - Visual gags respect reduced motion.
  - Nothing blinks faster than three times a second.
- **Short jokes win.** If a line needs explaining, cut it.

## Consequences

- All the funny text lives in one place (`src/content/copy.ts`), so it can be reviewed, rewritten or translated without touching components.
- Code review asks two questions: is it clear, and is it funny?
