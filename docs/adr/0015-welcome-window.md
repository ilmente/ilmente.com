# 0015. The Welcome window

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

Landing on the bare desktop, a visitor sees icons but not what the site is. The owner wanted a jokey hello in the style of the welcome screen an operating system shows on its first start, one that can be dismissed for good.

## Decision

Option A of four mockups ("Welcome tips"; the others were a setup wizard, a README.TXT in Notepad, and a small message box).

- **What it shows:**
  - "Welcome to **ilmente**.com", and a "Did you know…" tip box with the logo.
  - One line saying whose website this is.
  - The buttons are Read hello.txt (Read about.txt until 2026-12-15), Next Tip and Close. Open resume.doc was there at first; the owner took it out (2026-12-13).
- **Tips:**
  - Eight jokes, all general computer and 90s humour, never personal ([0012](0012-humour.md)).
  - Each visit starts on a random one, and Next Tip deals the rest: every tip once before any repeats ([0012](0012-humour.md)).
  - One tip hints that "the Start menu knows things", towards Thrust Issues, without naming it.
- **When it shows:**
  - Every time someone lands on the bare desktop `/`, and again after Restart or turning the machine back on, like an operating system would.
  - Someone who followed a link to a file (`/hello`, `/c/…`) goes straight to it.
- **"Show this Welcome screen next time you visit":**
  - It starts ticked. Unticking it saves `finestre.welcome.v1 = "off"` at once, so a reload already shows the plain desktop, for good on that device.
  - Ticking it again forgets the setting.
- **How it is built:**
  - It is a dialog (`welcomeNode` in `src/os/fs.ts`, app `welcome`), so it never changes the URL.
  - Like every dialog it has only a close box: no maximise, no resize.
  - The buttons are the system's `Button`. The checkbox is a new shared `Checkbox`: a sunken white box with a pixel tick (glyph `check`), with the real checkbox inside, out of sight.
- **Text and logic:**
  - The text lives in `copy.ts` (`copy.welcome`).
  - The rule about when to show it is `wantsWelcome` in `src/os/welcome.ts`, which has tests.
