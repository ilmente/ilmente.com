# 0014. Power and crashes: Shut Down, Restart, blue screen of death

- **Status:** Accepted (built)
- **Date:** 2026-12-12

## Context

A fake operating system needs a way to turn off, and a way to fall over ([0012](0012-humour.md)). The owner asked for three things:

- **Shut Down** that actually shuts down: then a black screen and a small note to reload.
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

- **Trigger:** only trying to delete **My Computer**. Every other deletion gets a funny dialog box instead (owner feedback, 2026-12-12): the Bin and hello.txt have their own "Cannot delete" text; the rest get "Access denied", a different one each time ([0012](0012-humour.md)).
- **Deleting the LinkedIn shortcut sets off an error storm**, like the error cascades of old Windows machines. It started on resume.doc as an HR storm (2026-12-12). When the CV left the site, the owner moved it to LinkedIn (2026-12-13).
  - The first dialog, a pause, then more and more, faster and faster.
  - They stack diagonally across the screen, wrapping around when they reach the edge.
  - 25 dialogs of LinkedIn culture (`copy.linkedinStorm`): endorsements from strangers, recruiters, "Agree?" posts, Premium. They end with "Error quota reached". The jokes are about LinkedIn, not the owner.
  - One storm at a time. Closing a dialog closes only that one, as tradition demands.
- **Every other file** gets one dialog, no storm.
- **Ways to delete:** pressing Delete or Backspace on a selected or focused icon, choosing Delete in the icon's right-click menu (on the desktop, or on a file inside the Bin), or dragging the icon onto the Bin. While an icon is dragged over the Bin, the Bin lights up and lifts its lid.
- **Look:**
  - full-screen palette navy (`--c-bsod`, `#000080`);
  - monospace text, and a grey "Doors" label;
  - a blinking cursor (stepped, never smooth).
- **Wording:** ours, in `copy.ts`. The error code is `0E : DELETED_COMPUTER_FROM_INSIDE_COMPUTER`.
- **Restarting:** any key or tap restarts the machine. The key or click that caused the crash is ignored, so the screen stays up until the next one. It runs the same Restart sequence as the Start menu, with no page reload.
- **Accessibility:** it is announced as an alert dialog and takes keyboard focus.

### Shut Down and Restart (built, revised twice on 2026-12-12)

- **Start menu:** Restart and Shut Down sit at the bottom, one click each, under the shortcuts and Programs (owner feedback: a "Shut Down ▸ Shut down" submenu made no sense). Built on the shared `Menu` component ([0013](0013-one-design-system.md)).
- **Every screen fades in and out through black, in hard steps** (`POWER_MS.fade`). The first screen fades in over the desktop; at the end of a start-up the black lifts and the desktop is there.
- **Shut down:** the DOS screen, then off.
  - Grey text on black scrolls by fast (`src/content/dosShutdown.ts`, `src/ui/DosShutdown.tsx`): programs closing, settings saved (there were none), lines of random hexadecimal nonsense, "Bad command or file name", "Abort, Retry, Fail?", and a last line saying it is safe to turn off.
  - Then the picture collapses to a bright line and a dot, like an old monitor switching off. About 4 seconds; any key or click skips to the end.
  - The off screen: black, with only a power button and a very small "Power back up".
- **Start-up** (after the power button, and at the end of Restart): the logo, very big; the name, small; a thin progress bar; and one or two quick lines under it (`copy.power.startup`). About 3 seconds, on the dithered night-sky gradient (`--dither-power`).
- **Restart: no page reload.** The DOS shutdown, then the start-up, then the desktop. (The earlier fake "Installing updates" joke is gone: updates belong to a later era than 95.)
- **A fresh desktop:** Restart and Shut down both close every window, out of sight behind the screen, and the address bar goes back to `/`. Icon positions are kept.
- **Off survives reloads** (owner feedback, 2026-12-12):
  - Once shut down, the machine stays off, even after a reload or a new visit, until someone presses the power button. It is saved in `localStorage` (`finestre.power.v1`, a key name kept from the machine's first name so saved state survives) through the shared helper `src/os/storage.ts`.
  - A tiny inline script in `index.html` reads the same key before the page draws and marks it `is-off`, so the desktop never flashes before the off screen.
  - A page that loads already off keeps its window: a link to `/hello` opens hello.txt as soon as the power comes back.
  - Search engines and visitors without storage always see the site on.
- **Normal visits never get these screens**; the site opens straight away.
- **The blue screen's "press any key"** runs the same Restart.
- **The flow:** the power store only holds the mode. `PowerScreen.tsx` plays each sequence and calls `power.on()` or `power.off()` when it ends.

## Consequences

- The power modes are `on`, `crashed`, `shutting-down`, `off`, `restarting` and `booting`. Timings live in `POWER_MS` in `src/ui/PowerScreen.tsx` and in the DOS script's delays.
- Deleting is never possible, by design. If the site ever needs real deleting, it gets its own ADR. The Bin's Empty Bin only pretends ([0017](0017-my-computer-c-drive.md)).
- Everything covering the whole screen (the blue screen, the DOS shutdown screen, the start-up screen) is driven by the power state, never by the window manager.
