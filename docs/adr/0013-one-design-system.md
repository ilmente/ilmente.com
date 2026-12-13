# 0013. One design system: reuse first, no one-off styles

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

The look was settled over several rounds of feedback ([0007](0007-styling-vanilla-css-and-original-assets.md), [0012](0012-humour.md)):

- a chunky, low-res, 256-colour Win95 feel;
- DejaVu Sans for the interface, Comic Sans for `.txt` files and Times for `.doc` files;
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
   | `.field`      | Sunken, scrollable content area: text, folders, the document desk                              |
   | `.status`     | Thin sunken strip: status bar, tray                                                            |
   | `.flow`       | Vertical spacing between paragraphs                                                            |
   | `.truncate`   | One line with an ellipsis                                                                      |
   | `.empty`      | "Nothing here" message                                                                         |
   | `.fill`       | Takes the remaining space in a column                                                          |
   | `.stack`      | Column layout with the standard gap                                                            |
   | `.selectable` | Text the visitor may select (`.txt` and `.doc` content)                                        |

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
  - no drop shadows on windows, menus or the balloon: the bevels give the depth (owner feedback, 2026-12-12, after a try with dotted shadows). The one shadow is the document's, sitting on its grey desk;
  - no blur, no transparency, no smooth animations. The one exception: the power screens fade in and out through black, in hard steps ([0014](0014-power-and-crashes.md));
  - fonts as in [0007](0007-styling-vanilla-css-and-original-assets.md).
- **The one place with its own look: inside Thrust Issues' window** (owner, 2026-12-13, look A in [0009](0009-game-gravity-flyer.md)). Inside the window "everything needs to feel like a game":
  - an arcade pixel font and colours, kept as tokens like everything else (`--font-game`, `--c-game-*`);
  - hard pixel shadows under its text;
  - cave art painted in its own colours ([0009](0009-game-gravity-flyer.md) themes).

  The window around it, its title bar, the taskbar button and the icon follow the rules above.
- **One phone breakpoint: 640px.** CSS cannot share variables with media queries, so the number lives in two places only: the `@media` rules, and `PHONE_QUERY` in `src/ui/media.ts` for the code.
- **Selection:** the whole desktop is not selectable. Content areas (`.txt` and `.doc` files) opt back in. Components don't repeat `user-select` themselves.

## Options considered

- **A CSS framework or a component library** (98.css, a React UI kit): rejected in [0007](0007-styling-vanilla-css-and-original-assets.md). This ADR keeps our own small system tidy instead.
- **CSS Modules or CSS-in-JS** to scope styles per component: they solve name clashes, not duplication, and they make sharing harder.

## Consequences

- Fewer CSS lines, and every button, field and panel behaves the same way.
- Code review checks that no new raw colours or sizes appear, and that nothing re-implements an existing primitive.
- The primitives table above is kept up to date when a primitive is added.
