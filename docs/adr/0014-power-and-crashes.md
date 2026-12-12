# 0014. Power and crashes: Shut Down, Restart, blue screen of death

- **Status:** Accepted (built)
- **Date:** 2026-12-12

## Context

A fake operating system needs a way to turn off, and a way to fall over ([0012](0012-humour.md)). The owner asked for three things:

- **Shut Down** that actually shuts down: the Finestre logo, then a black screen and a small note to reload.
- **Restart** that does the same and then reloads the page.
- A blue screen of death whenever someone tries to delete anything on the desktop.

## Decision

### Power state (`src/os/power.ts`)

A tiny store next to the window manager, read with `usePower()`. Its modes:

- `on`
- `crashed`, with an error code and what the visitor did
- `shutting-down` and `off`
- `restarting` and `booting`

The power state lives outside the window manager because it covers the whole machine, not one window.

### Blue screen of death (built)

- **Trigger:** only trying to delete **My Computer**. Every other deletion gets a funny "Cannot delete" dialog box instead, with its own text per file (owner feedback, 2026-12-12).
- **resume.doc sets off an HR error storm** (owner feedback, 2026-12-12), like the error cascades of old Windows machines:
  - the first dialog, a pause, then more and more, faster and faster;
  - they stack diagonally across the screen, wrapping around when they reach the edge;
  - 25 dialogs of HR, meetings and office sarcasm (`copy.hrStorm`), ending with "Error quota reached";
  - one storm at a time. Closing a dialog closes only that one, as tradition demands.
- **Ways to delete:** pressing Delete or Backspace on a selected or focused icon, choosing Delete in the icon's right-click menu, or dragging the icon onto the Bin. While an icon is dragged over the Bin, the Bin lights up and lifts its lid.
- **Look:**
  - full-screen palette navy (`--c-bsod`, `#000080`);
  - monospace text, and a grey "Finestre" label;
  - a blinking cursor (stepped, never smooth).
- **Wording:** ours, in `copy.ts`. The error code is `0E : DELETED_COMPUTER_FROM_INSIDE_COMPUTER`.
- **Restarting:** any key or tap restarts the machine. The key or click that caused the crash is ignored, so the screen stays up until the next one. It runs the same Restart sequence as the Start menu, with no page reload.
- **Accessibility:** it is announced as an alert dialog and takes keyboard focus.

### Shut Down and Restart (built, revised 2026-12-12)

- **Start menu:** a `Shut Down ▸` submenu with Restart and Shut down, built on the shared `Menu` component ([0013](0013-one-design-system.md)). Every menu item has an icon.
- **The screens:** dark blue, as a banded gradient (`--bands-power`), with the Finestre logo, a title, a progress bar that fills in blocks, and rotating funny lines (`copy.power`). They are a little slower than the first version.
- **Shut down:**
  1. "Finestre is shutting down…" with three lines, about 4 seconds.
  2. It fades to black in 8 steps.
  3. The off screen: black, with only a power button and a very small "Power back up". The button boots Finestre again.
- **Booting is a DOS screen** (owner feedback, 2026-12-12), after the power button and at the end of Restart. Grey text on black scrolls by fast (`src/content/dosBoot.ts`, `src/ui/DosBoot.tsx`):
  - a BIOS header and a memory test counting up to 65536K;
  - drive detection ("Floppy Drive B: … a sandwich");
  - FIN-DOS starting, with drivers and lines of random hexadecimal nonsense;
  - silly checks ("Defragmenting feelings … 12% fragmented, 88% fine");
  - "Bad command or file name", "Abort, Retry, Fail?", and then the desktop.
  - It takes about 7 seconds; any key or click skips it.
  - Normal visits never see it, so the site opens straight away.
- **Restart: no page reload.** A reload made the screen flicker, so the restart is a show:
  1. "Finestre is restarting…"
  2. "Installing updates…", counting from 1 to 3,482, slowly at first, then suspiciously fast.
  3. "Just kidding. There were no updates. We just like watching you wait."
  4. The DOS boot screen, then back to the desktop.
- **A fresh desktop:** Restart and Shut down both close every window, out of sight behind the screen, and the address bar goes back to `/`. Icon positions are kept.
- **Off survives reloads** (owner feedback, 2026-12-12):
  - Once shut down, Finestre stays off, even after a reload or a new visit, until someone presses the power button. It is saved in `localStorage` (`finestre.power.v1`) through the shared helper `src/os/storage.ts`.
  - A tiny inline script in `index.html` reads the same key before the page draws and marks it `is-off`, so the desktop never flashes before the off screen.
  - A page that loads already off keeps its window: a link to `/resume` opens the CV as soon as the power comes back.
  - Search engines and visitors without storage always see the site on.
- **Normal visits never get the boot screen**; it only follows the power button and Restart.
- **The blue screen's "press any key"** runs the same Restart.
- **The flow:** the power store only holds the mode. `PowerScreen.tsx` plays each sequence and calls `power.on()` or `power.off()` when it ends.

## Consequences

- The power modes are `on`, `crashed`, `shutting-down`, `off`, `restarting` and `booting`. Timings live in `MS` in `src/ui/PowerScreen.tsx`.
- Deleting is never possible, by design. If the site ever needs real deleting (for example in the Bin), it gets its own ADR.
- Everything covering the whole screen (the blue screen, the shutdown screen, the boot screen) is driven by the power state, never by the window manager.
