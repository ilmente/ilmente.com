# 0013. One design system: reuse first, no one-off styles

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

The look was settled over several rounds of feedback ([0007](0007-styling-vanilla-css-and-original-assets.md), [0012](0012-humour.md)):

- a chunky, low-res, 256-colour Win95 feel;
- DejaVu Sans for the interface and Comic Sans for `.txt` files (Times for `.doc` files left with the CV);
- a desktop scaled to feel like a 1024×768 screen.

As components were added, each one grew its own copy of the same things: the raised button, the sunken field, the panel edge, text truncation, paragraph spacing. Copies drift apart. One button gets a pressed state that another lacks, or a colour is tweaked in one place only. Then the desktop stops feeling like one machine.

## Decision

All styling comes from one small, named design system. New UI is built by combining what already exists. Anything new is added to the system first, then used.

### Three levels, in this order

1. **Tokens** (`src/styles/tokens.css`). These are the only place where raw values live: colours (256-colour palette only), bevels, fonts, font sizes, spacing, layout sizes and the zoom steps. Components never use raw colours, and use raw lengths only where a token would make no sense (a 1px tweak inside a single glyph, for example).
2. **Primitives** (`src/styles/primitives.css`). These are the shared visual building blocks, one class each:

   | Class         | What it is                                                                                     |
   | ------------- | ---------------------------------------------------------------------------------------------- |
   | `.btn`        | Raised button. Pressed look on `:active`, `[aria-pressed="true"]` and `[aria-expanded="true"]` |
   | `.panel`      | Raised window-style surface: windows, menus                                                    |
   | `.field`      | Sunken, scrollable content area: text and folders                                              |
   | `.status`     | Thin sunken strip: status bar, tray                                                            |
   | `.flow`       | Vertical spacing between paragraphs                                                            |
   | `.truncate`   | One line with an ellipsis                                                                      |
   | `.empty`      | "Nothing here" message                                                                         |
   | `.fill`       | Takes the remaining space in a column                                                          |
   | `.stack`      | Column layout with the standard gap                                                            |
   | `.selectable` | Text the visitor may select (Notepad's content)                                                |
   | `.checkbox`   | Sunken square with a tick: the Welcome window's "show next time"                               |
   | `.pixels`     | Pixel drawings (icons, glyphs) keep their size beside long text                                |

3. **Components** (`src/ui/`, `src/apps/`). These are React components built from the primitives. Each component's own CSS only does layout (position, size, gaps) and its unique look: for example the title-bar bands or the speech-bubble tail. Shared behaviour lives in shared code:
   - `Button` (`.btn`) for every clickable button
   - `Icon` and `Glyph` for all pixel art
   - `FileIcon` for every file, on the desktop or in a folder
   - `Menu` for every menu and submenu (the Start menu, right-click menus), and `ContextMenu` to place one at the pointer
   - `useDismiss` for anything that closes on a click outside or on Escape, and `usePopover` for the open/close toggle on top of it (the Start menu, the tray balloon)
   - `dialogNode` plus the `error` app for every dialog box ("Cannot delete…", Properties), with the text in `copy.ts`
   - `copy.ts` for all text ([0012](0012-humour.md))

### Rules

- **Reuse before you add.** Before writing CSS, check the tokens and primitives. If something is close, use it or extend it with a modifier (`.btn--icon`). Don't copy it.
- **No duplicates.** If two components need the same declarations, those declarations become a primitive or a token.
- **No new colours, fonts or sizes** outside `tokens.css`. A new one needs a reason in the pull request, and in an ADR if it changes the feel.
- **The vibe is fixed:**
  - chunky 2px edges, and nothing thinner: 2px (`--edge`) is the smallest line; icons are the exception, shown as drawn at their two sizes ([0007](0007-styling-vanilla-css-and-original-assets.md));
  - one icon, one design, two sizes (`small`, `large`); never a new size or a second drawing for one place;
  - only the palette colours;
  - gradients dithered between palette colours, never smooth ([0007](0007-styling-vanilla-css-and-original-assets.md));
  - square corners, always: 95 had no rounded corners (owner feedback, 2026-12-12, after a try with soft corners);
  - no drop shadows on windows, menus or the balloon: the bevels give the depth (owner feedback, 2026-12-12, after a try with dotted shadows). The one shadow was the CV's page on its grey desk, gone with the CV;
  - no blur, no transparency, no smooth animations. Two exceptions, both in [0014](0014-power-and-crashes.md): the power screens fade in and out through black, in hard steps; and switching off shrinks the picture like an old screen (`crt-off`);
  - fonts as in [0007](0007-styling-vanilla-css-and-original-assets.md).
- **The one place with its own look: inside the games' windows** (owner, 2026-12-13, look A in [0009](0009-game-gravity-flyer.md); Super Ale too, [0018](0018-game-super-ale.md)). Inside the window "everything needs to feel like a game":
  - an arcade pixel font and colours, kept as tokens like everything else (`--font-game`, `--c-game-*`);
  - hard pixel shadows under its text;
  - cave art painted in its own colours ([0009](0009-game-gravity-flyer.md) themes);
  - in a multiplayer fight, each ship in a colour made from its player's name, and the joins of an open map as dotted lines half see-through, the one transparency inside a game (owner, 2026-12-18: "half opaque"; [0019](0019-multiplayer.md)).

  The window around it, its title bar, the taskbar button and the icon follow the rules above. Since 2026-12-27 the Tape Deck has a look of its own too, on the same terms (`--c-deck-*`, [0021](0021-tape-deck.md)).

- **One phone breakpoint: 640px.** CSS cannot share variables with media queries, so the number lives in two places only: the `@media` rules, and `PHONE_QUERY` in `src/ui/media.ts` for the code.
- **Selection:** the whole desktop is not selectable. Content areas (Notepad's text) opt back in. Components don't repeat `user-select` themselves, except the game's touch buttons, which must never select text under a thumb.

## Options considered

- **A CSS framework or a component library** (98.css, a React UI kit): rejected in [0007](0007-styling-vanilla-css-and-original-assets.md). This ADR keeps our own small system tidy instead.
- **CSS Modules or CSS-in-JS** to scope styles per component: they solve name clashes, not duplication, and they make sharing harder.

## Consequences

- Fewer CSS lines, and every button, field and panel behaves the same way.
- Code review checks that no new raw colours or sizes appear, and that nothing re-implements an existing primitive.
- The primitives table above is kept up to date when a primitive is added.

## Inventory (audit, 2026-12-13)

Everything the site is built from, and where each part lives. Anything new should reuse one of these, or be added here first.

### Colours

- **System** (`tokens.css`, `--c-*`): desktop teal, face grey, light, highlight, shadow, dark, text, field white, selection navy, link blue, balloon yellow, blue screen, power-on green.
- **Gradients** (`BANDS` in `src/ui/dither.ts`): title bar (focused and not), the Start band, the power screens.
  - Always dithered, with the one Bayer pattern (`BAYER`, `ditherPick`), shared by the desktop's CSS gradients, the game's caves and the share card.
- **Code** (`--c-code-*`): comments, strings, keywords and numbers in Notepad, in the old 16-colour editor colours.
- **Icons** (`palette` in `src/ui/pixels.tsx`): one letter per colour for pixel drawings. The game's ship takes its colours from it too.
- **The game** (`--c-game-*` in `tokens.css` for its screens; `src/game/thrust/themes.ts` for cave art, `src/game/super/art.ts` and `atlas.ts` for Super Ale's levels and map): the one documented exception, inside its window only.

### Type

- **Fonts** (`--font-*`): UI (DejaVu Sans), Notepad (Comic, for every text file and the code), terminal (monospace), game (Press Start 2P, loaded with the game only). The `.doc` font (Tinos) left with the CV (2026-12-13).
- **Sizes:** `--text-ui`, `--text-file`, `--text-band`, `--text-small`, `--text-game` and `--text-game-min`.
- **Rhythm:** `--line-file`, and `--flow-tight` for lines that belong together.

### Space, sizes, layers

- **Spacing:** `--space-1` … `--space-6`.
- **Lines:** `--edge` (2px, the thinnest line), `--panel-padding`.
- **Fixed sizes:** `--taskbar-height`, `--titlebar-height`, `--icon-small` (= `ICON_SIZE.small`), `--icon-button-width` and `--icon-button-height`, and `--tap` (44px for fingers).
- **Stacking:** `--z-taskbar`, `--z-menu`, `--z-screen` (power, blue screen, full-screen game), `--z-cursor`. Windows stack below these, ordered by the window manager.
- **Zoom:** `--ui-zoom` steps scale the whole desktop on big screens.

### Primitives (`primitives.css`)

`.btn` (with the variants `text`, `icon`, `bar` and `flat`), `.panel`, `.field`, `.status`, `.flow`, `.stack`, `.fill`, `.truncate`, `.empty`, `.selectable`, `.checkbox`, `.pixels`.

### Components

- **The desktop** (`src/ui`): `Button`, `Checkbox`, `Icon` and `Glyph` (one drawing each, in `icons.ts`, two sizes), `Pixels`, `Menu`, `ContextMenu`, `Window`, `Taskbar`, `Desktop`, `FileIcon`, `PowerScreen`, `DosShutdown`, `BlueScreen`, `SoftCursor`.
- **Apps** (`src/apps`): `AppHost` (Notepad, Explorer, the game's frame, dialog boxes), and `Welcome`.
- **Shared helpers:**
  - `copy.ts` holds all text; `vary.ts` deals the text that changes every time (`deck`, `roll`, [0012](0012-humour.md)).
  - `fileMenu.ts` builds every file's right-click menu; `ContextMenu` shows any menu on the desktop (`menuPoint` places it, from the mouse or the keyboard); `os.alert()` is the one way to show a dialog box.
  - `storage.ts` holds every saved key.
  - `media.ts` holds the phone, touch, mouse and orientation tests, used by both code and CSS comments.
  - `dither.ts` holds the dots and the gradients.
  - `colour.ts` holds the palette parsing.

### What the audit fixed

- **Phone title bars:** on phones the window buttons were drawn bigger. They now look the same everywhere, with an invisible 44px tap area above and below.
- **Stacking:** z-index numbers were scattered. They are now four tokens, and the full-screen game and the power screen sit on one documented layer.
- **Repeated values now tokens:**
  - The tight spacing (`0.4em` three times).
  - The game text size (`0.625rem` twice).
  - The icon-button size, which was repeated inside the tap-area sum.
  - The 24px menu icon size.
- **Duplicated code:** the Bayer matrix was written three times, the title bar colours twice and the colour parser twice. Each now has one source.
- **The ship's colours** were copied into the game. They now come from the icon palette.
- **Touch:** "touch" meant `(hover: none)` in code but `(pointer: coarse)` in CSS. It is now one query, and the pointer test moved next to the others.
- **The game's buttons** had 3px borders against 2px elsewhere. They now use `--edge`.
- **Text:**
  - The game's name was written three times (menu, file system, copy). It now comes from `copy.thrustIssues.title`.
  - Track names repeated their ids. They are now derived from them.
  - An unused `SITE.author` was removed.
- **Exports:** internal helpers no longer exported (`parkOn`, `createInitialStore`, the sketch tile characters).
- **Checked and found clean:** no raw colours in the styles outside `tokens.css`, no stray font families, no style rule repeated word for word, no hard-coded text in components (only about.txt's own words, today hello.txt's and readme.txt's), no unused tokens or classes.

## Addendum: after the review (2026-12-21)

- **A disabled menu item's icon is embossed as its text is:** flat shadow grey, lit below and to the right. It was a grayscale filter, which made greys outside the palette.
- **Screen readers hear the screens' own words:** "Starting Doors 95", "Doors 95 is shutting down". Messages in dialogs keep the short name, as Windows' own did.
- **The Start menu and the tray balloon give the keyboard back to their button** when they close, as the context menu does; a window opened from the Start menu or the taskbar takes the keyboard.
- **Still open, for the owner:** the circular arrow stands for Restart and Refresh, and also for Restore (from the Bin) and "Put everything back"; those two want a drawing of their own.
- **DejaVu Sans is trimmed** (owner: trim only what we never use, never "the Latin letters", accents or numbers). The package's "latin" files held the whole font, about 5,900 characters and 250 KB a weight. The site now serves its own copies in `src/fonts/`, about 90 KB a weight: every Latin letter, accent and digit, punctuation, currency, arrows, maths signs, box lines and simple shapes. Other scripts (Greek, Cyrillic, Arabic, Hebrew…), dingbats and the other symbol sets are gone; a character missing from it comes from the system's own fonts, as the 👋 in hello.txt always did. The command that made them is in `src/fonts/dejavu-sans.css`.
