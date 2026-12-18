# 0007. Styling: plain CSS, Win95-inspired, original assets only

- **Status:** Accepted (built, reviewed by the owner over several rounds)
- **Date:** 2026-12-12

## Context

The site should look like a Windows 95 desktop: raised and sunken grey edges, title bars, a taskbar and a Start button. Microsoft's logos, icons, fonts and sounds are protected and cannot be used. The owner wants plain code with no CSS framework.

## Decision

- **Plain modern CSS:**
  - Cascade layers (`@layer reset, tokens, base, primitives, ui, apps`)
  - Native nesting and custom properties
  - Class names in BEM style
  - No preprocessor, no CSS-in-JS and no utility framework
- **The raised and sunken edges** are a small set of `box-shadow` variables (`--bevel-out`, `--bevel-in`, `--bevel-field`) used everywhere.
- **Colours: 256 only.** Every colour comes from the old 256-colour palette: the 20 Windows system colours plus the 216 "web-safe" ones.
  - The desktop is `#009999`, the palette colour closest to the brand teal `#159192`.
  - Gradients (title bars, the Start menu band, the start-up screen) are **dithered** between palette colours, never smooth blends (owner feedback, 2026-12-12): dots of the next colour grow denser until it takes over, through a 4×4 ordered-dither pattern of 2px dots (`src/ui/dither.ts`).
  - Selected icons get a checkerboard of navy pixels instead of a colour filter.
- **Chunky, 16-bit feel** (owner feedback, 2026-12-12):
  - Edges are two 2px lines, not 1px.
  - **2px (`--edge`) is the thinnest line anywhere** (owner feedback, 2026-12-12): bevels, menu separators, the resize grip and glyphs. Icons are the exception: small ones are shown as drawn (1.5px per pixel); large ones have 3px outlines and 2px inner lines.
  - The taskbar is 44px tall, before scaling.
- **Icons: one design each, two sizes** (owner feedback, 2026-12-12: "reuse, don't duplicate"). Each icon is drawn once, at 16×16, in `src/ui/icons.ts`, centred in its square. `<Icon size="small" | "large">` is the only way to show one:
  - **small, 24px:** every menu (the Start menu's first level too), title bars, the taskbar, the Start button;
  - **large, 64px:** the desktop, folders, dialog boxes, the power button.
  - Both sizes show the same drawing, the first-generation icons, as they were (owner feedback, 2026-12-12: they read best). Shown large, an icon pixel is 4px, so every black line gives up one screen pixel to the colour beside it (`thinLines` in `src/ui/iconArt.ts`) and is 3px wide, outlines and inner lines alike, with inside corners kept square. A line with colour on both sides thins towards the middle of its shape, so a frame inside a drawing stays centred (the screen in My Computer). The single pixels of a diagonal stay whole, so they still touch. Marks drawn in black that are not outlines use the ink letter `K`, which is never thinned: the shortcut arrow, which is a layer of its own so it looks the same on every icon. An earlier version took a pixel from each coloured side: inner lines went down to 2px, one-pixel details (eyes, the shortcut arrow) to half size, and inside corners were notched. The owner tried 4px lines and then chose 3px (2026-12-13).
  - Tried and dropped on 2026-12-12: a second hand-drawn 32×32 set (too polished, and two designs of one icon drift apart), then large icons worked out from the small ones with thinned outlines, with and without black (hard to read, the computer most of all).
- **The logo** is a wooden door with four sunken panels and a brass knob, trailing squares to the left like the old waving flag's (option A, chosen by the owner on 2026-12-12 out of nine).
- **Low-res screen feel** (owner feedback, 2026-12-12): the desktop should feel like a **1024×768** screen. CSS `zoom` scales it up in steps of 1/4 as the browser grows.
  - A step is used only when the browser is at least 1024 × zoom wide and 640 × zoom tall. That also leaves room for at least 4 desktop icons per column.
  - The steps: ×1.25 from 1280×800 (most laptops), ×1.5 from 1536×960, ×1.75 from 1792×1120, ×2 from 2048×1280, ×2.5 from 2560×1600, and ×3 from 3072×1920. Phones and small windows stay at ×1.
  - It is CSS only, so the pre-built page and the live page always match. Dragging and resizing divide pointer movement by the zoom.
  - Trade-off: at quarter steps the pixel-art icons are not always on whole screen pixels, so they can look very slightly uneven.
- **Phones and touch:**
  - Windows are always full-screen, with no dragging, resizing or maximizing.
  - Desktop icons flow in rows like a phone home screen. One tap opens a file.
  - Touch targets are at least 44px, and the layout respects the notch and home-indicator safe areas.
- **Cursor: drawn by the page** (`src/ui/SoftCursor.tsx`), a chunky pixel-art arrow (11×16 pixels at 3×, owner feedback 2026-12-12) that follows the mouse and scales with the desktop zoom. A CSS `cursor` image can't do this: Chrome swaps custom cursors bigger than 32px for the small system one near the window's edge, which made it shrink and flicker over the taskbar. Only for a real mouse or trackpad; touch screens get none. Selectable text keeps the system text cursor, and window corners the system resize cursor.
- **The tray:** just the name "ilmente", in text, next to the clock. Tapping it opens a speech bubble.

## Options considered

- **98.css:** quick to start with, but an extra dependency with its own defaults. Our own edge styles are about 300 lines.

## Consequences

- We own every pixel, and must keep it consistent.
- Printing had its own layer for the CV, removed with it (2026-12-13, [0008](0008-cv-single-source-ai-and-print.md)).

## Addendum: the game's font (2026-12-13)

Thrust Issues uses Press Start 2P (and so does Super Ale, [0018](0018-game-super-ale.md)), a free pixel arcade font under the SIL Open Font License, bundled through `@fontsource/press-start-2p` like the other fonts. It is loaded only when the game opens, and used only inside the game's window ([0009](0009-game-gravity-flyer.md), [0013](0013-one-design-system.md)).

## Addendum: LinkedIn and GitHub marks (2026-12-13)

- **The one exception to "original art only":** the desktop shortcuts to the owner's own LinkedIn and GitHub profiles use those companies' marks (LinkedIn's "in" square, GitHub's cat in a circle). Both companies allow their marks in links to someone's own profile.
- **How they are drawn:** as 16×16 pixel icons in the house style (black outline, two sizes, `linkedin` and `github` in `src/ui/icons.ts`). No other third-party mark is used.
- **Shortcuts get the arrow:** every link to elsewhere carries the `shortcut` arrow in its bottom-left corner, added on top by `<Icon shortcut>` (`withBadge` in `src/ui/iconArt.ts`), as Windows 95 did. It is never drawn into each logo.

## Addendum: no Windows name for visitors (2026-12-13)

- **What visitors see never names Windows or Microsoft** (owner, 2026-12-13: "let's honour ADR 7"). Doors 95 stands on its own; the joke works without pointing at what it parodies.
  - The Welcome tip "Doors 95 is not Windows…" was replaced by one about shutting down from Start.
  - The blue screen says what happened in its own words, not in the shape of the real error text.
  - The font list asks for Comic Sans MS first, which only uses a copy already on the visitor's machine. The site ships Comic Relief, a free font, and nothing of Microsoft's.
- **The ADRs and code comments may still say "Windows 95"** where they explain what the look is based on. They are notes for whoever works on the site, not part of the desktop.
- **Exception: a real download names its platform** (owner, 2026-12-18: "add the exception"). The setup box for Thrust Issues' room app (`host.exe`, [0019](0019-multiplayer.md)) offers Mac and Windows, and says how to open an unsigned app on each ("On Windows, choose More info, then Run anyway"). That is a plain fact about a file you download, not a nod to what Doors 95 parodies. Nothing else on the desktop names Windows, and nothing ever names Microsoft.

## Addendum: marks inside Super Ale (2026-12-13)

The owner asked for two more uses of other people's marks, both inside the game's window only ([0018](0018-game-super-ale.md)).

- **LinkedIn's mark** is the connections counter and the 1kup. It is the same 16×16 drawing as the desktop shortcut (`linkedin` in `src/ui/icons.ts`), not a second one.
- **The four languages are drawn towards their logos,** so a visitor knows them at a glance: Node as a green hexagon, Python as a blue and a yellow snake, PHP as a lavender oval with its name on, Java as a blue cup that steams red. They are our own pixel drawings with faces and legs, as characters in a parody, each under a label with its name. They are not the logo files, and they are used nowhere else on the site.
- **One smooth blend:** the game dims the level behind its words with a see-through wash of its night colour, so they can be read. Everywhere else, gradients stay dithered.
- "No other third-party mark" still holds for the desktop.

## Addendum: more of the same, as Super Ale was built (2026-12-14)

Recorded in [0018](0018-game-super-ale.md) as each was drawn, and gathered here. All inside the game's window only, all our own pixel drawings, each under a label with its name.

- **Drawn towards their marks, like the four languages:** iOS as a rainbow apple with a bite out of it, Android as a green robot, Kafka as linked dots, and Kubernetes's blue ship's wheel, which is the head of a demon. Terraform is only its purple, on a bridge in hell.
- **Winks, in words or in a type, with nothing copied:**
  - "His uncles Mario and Luigi fix pipes.": two first names and a trade on the title screen. No drawing, surname, character, level, tune or line of that game.
  - The AI's body is a chrome skeleton with a red light in its chest: a type of machine everyone knows from films. No film is named, and no film's design is used.
  - "Gira" is our own word for the board, and our own drawing of one.
- **Berlin's landmarks** on Release Island are a real city's buildings, drawn from scratch. They are not marks.

## Addendum: Super Ale's marks and winks, as of 2026-12-16

Where the game moved past the addendum above ([0018](0018-game-super-ale.md)). Still inside the game's window only, all our own drawings.

- **Drawn after their marks, at the owner's choice (2026-12-15):** Chrome, Internet Explorer, Safari and Firefox. Kafka is a beetle now (after the story, not a mark), and Kubernetes's wheel is the pupil of a tower's eye, not a demon's head.
- **The Nokia 3310, drawn after the phone, at the owner's choice (2026-12-16):** a classic blue handset with its screen, navi key and keypad, a face on the screen and legs under it, under a plate with its name. Our own drawing of a product everyone knows, like iOS's apple; no logo file, and the logo strip over the screen is only light pixels, not the word.
- **The title's wink is one first name:** "His uncle Mario fixed pipes. He fixes pipelines." (owner's own words, 2026-12-16). Still no drawing, surname, character, level, tune or line of that game.
- **The dark land's lines parody the fantasy books and films,** chosen line by line by the owner (2026-12-16): "You shall not deploy.", "Fly, you fools!", "One does not simply deploy a checkbox.", "My precious… cluster…". No name from them is used, and nothing is drawn from the films. The recruiter over hell's Docker pen rides a winged beast (owner, 2026-12-16): our own dark winged beast, of an old kind every fantasy has, no design from the films and no name.
- **Internet Explorer's window** borrows the shape of an old error ("This program has performed an illegal operation"). It names a browser, not the system, and only inside the game: the desktop's rule against real error text stands.
- **Release Island is Release City** now.

## Addendum: two pointers, and why the drawn one stays (2026-12-14)

The owner saw the system pointer beside the drawn one. Three causes were found.

- **A stylesheet rule** on the games' lists set a cursor of its own, in a later layer than the rule that hides the system pointer. It is gone, and the hiding rules are `!important`, so no other rule can bring the system pointer back.
- **A window that is not the active one** cannot hide the system pointer, but the page is still told where the mouse is. The drawn pointer now shows only in the active window (`document.hasFocus()`).
- **The owner's own machine** (Brave on macOS 14) does not hide the pointer at all at the moment: a bare page that only says `cursor: none` shows it too. That is outside the site.
- **Decision (owner): keep the drawn pointer.** A real browser cursor could never be doubled, but it is limited to 32 pixels near the window's edge and would not grow with the desktop's zoom. A visitor whose browser will not hide the pointer sees two; everyone else sees one, at its full size.

## Addendum: phones, upright and sideways (2026-12-16)

- **Upright, the tray is just "ilmente"** (owner, 2026-12-16): no clock on a phone. Tapping the name still opens its speech bubble.
- **Sideways, the desktop is a small screen** (owner, 2026-12-16: "like a mini desktop… really squared"). A phone on its side is wide but very short, and windows and the Welcome window's tips ran off the bottom. There the desktop is a fixed 800 × 600 screen, the size Windows 95 started at, shrunk to fit and centred on black, instead of the layout stretching to the screen.
  - It applies to any landscape screen at most 500px tall and wider than the 640px phone breakpoint, so a short browser window gets it too.
  - The shrink is worked out by a small script in `index.html` before the page draws (`--mini-zoom`), from the area inside the notch and the home bar. It is the same CSS `zoom` as the desktop's steps, so dragging and menus already account for it.
  - On a phone everything shows at 0.6 to 0.7 of its size. That is the trade-off for seeing the whole desktop.
  - The games still leave their window and fill the screen sideways ([0009](0009-game-gravity-flyer.md)): the gamepad sits outside the desktop.
- **Window contents scroll** when they are taller than their window, on a short phone upright or a window resized small, instead of running off its edge.
