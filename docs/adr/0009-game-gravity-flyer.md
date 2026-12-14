# 0009. Game: Thrust Issues, a gravity-flyer

- **Status:** Proposed (name and ship decided; the rest still being designed)
- **Date:** 2026-12-12, updated 2026-12-14

## Context

The owner wants a game on the desktop, inspired by _Gravitation_ (James Shaughnessy, 1998), a Net Yaroze game from the UK PlayStation magazine demo discs. Gravitation comes from a family of games: _Lunar Lander_ (1979), _Gravitar_ (1982), _Thrust_ (1986) and _Gravity Force_ (1989). In all of them, a ship rotates and pushes against gravity through caves.

## Decision (draft)

- **An original game in the gravity/thrust genre:**
  - The genre's mechanic, with our own name, art, maps and tuning.
  - It is not a copy of any of the games above.
- **Plain TypeScript and `<canvas>`:**
  - A fixed-step game loop with `requestAnimationFrame`.
  - No game engine. The game loads only when its window opens.
- **URL:** `/programs/thrust-issues` (was `/games/thrust-issues` until 2026-12-13; the old address was dropped with no redirect, owner's call). Best times and scores are kept in `localStorage`.

## Name

**Thrust Issues** (chosen by the owner, 2026-12-13): it sounds like "trust issues". It replaces the placeholder _Freefall_ and the first name, _Sgravitazione_ (an Italian pun), which went when the site became English only.

**Subtitle:** "I need space. Gravity disagrees." (chosen by the owner, 2026-12-13). It goes under the title on the game's title screen. The Start menu shows the name only, with "(v0.1)" after it: a first beta (2026-12-14). So do My Computer, the window's title bar and the taskbar button. The game itself and the page's title do not.

## Ship

**B, the arrowhead** (chosen by the owner, 2026-12-13):

- A notched triangle, nose forward, with a blue round cockpit.
- Grey body with a black pixel edge, like the desktop icons.
- Drawn as chunky pixels. It turns in 32 fixed steps of 11.25°, like old games did, rather than rotating smoothly.
- In multiplayer, only the body colour changes from player to player.
- Flame from the notch at the back while pushing.

Candidates that were not picked: A, a dart drawn as an outline only; C, a lander on legs; D, a delta with two engines.

## Caves

The cave can be drawn in several styles, one per map, all at the same low resolution (one cave pixel is one screen pixel before zoom). The owner liked three (2026-12-13):

- **A, solid rock (first):**
  - Brown rock with a lit edge, against a dark night sky.
  - A few darker specks as texture.
- **C, dithered (later):**
  - Rock shaded darker the deeper it is, and sky shaded too.
  - Uses the same ordered dots as the desktop's gradients.
- **D, bevelled (later):**
  - Grey rock with raised Doors 95 edges and the desktop's teal as the sky.
  - The ship's grey is close to the rock, so this one needs checking in a busy dogfight.

Every style shares the same markers:

- **Race gates:**
  - A yellow beacon on the ceiling and another on the floor, joined by a moving dotted line.
  - A numbered tag on the line.
- **Landing pads:**
  - Yellow and black stripes, with blinking red lights at both ends.

B (one bright outline on black) was not picked.

### Themes: caves built from parts (2026-12-13)

The owner wants many more looks than three, each with its own colours and feel: icy, deep space, deep water, and more. Themes must also be recorded as parts, so a generator can put them together later. So the styles above became one way of painting rock, and a theme (`src/game/themes.ts`) combines one of each part:

- **Rock fill:** solid (style A), dither (style C), bevel (style D), or strata (wavy layers).
- **Rock colours:** the edge, the colours going inwards, and a detail colour.
- **Sky:** flat, a dithered gradient from the top of the cave to the bottom, or stars.
- **Decor:** things stuck to the rock, painted once.
  - spikes (icicles, stalactites), weeds, crystals, moss, vines, craters.
  - Each comes with its own colours and density.
  - Pads are kept clear of decor.
- **Ambience:** things floating in the air, drawn every frame.
  - snow, bubbles, embers, fireflies, sparkles, dust, twinkling stars.
  - They scroll slower than the camera, so they look far away.
- **Physics:** multipliers for gravity and drag. Water is floaty and thick, space is light with no drag.

Decor and ambience are only looks: the ship flies through them. Each cave map names its theme.

Ten themes to start, all shown side by side at `/programs/thrust-issues?themes`:

| Theme       | Fill   | Sky                 | Decor       | Ambience  | Physics                |
| ----------- | ------ | ------------------- | ----------- | --------- | ---------------------- |
| Bedrock     | solid  | flat                | —           | —         | normal                 |
| Night Shift | dither | gradient            | spikes      | —         | normal                 |
| Doors 95    | bevel  | flat (desktop teal) | —           | —         | normal                 |
| Permafrost  | dither | gradient            | icicles     | snow      | drag ×0.4              |
| Deep Space  | solid  | stars               | craters     | twinkle   | gravity ×0.45, no drag |
| The Deep    | dither | gradient            | weeds       | bubbles   | gravity ×0.55, drag ×6 |
| Hot Mess    | dither | gradient            | stalactites | embers    | gravity ×1.15          |
| Geode       | dither | flat                | crystals    | sparkles  | normal                 |
| Overgrown   | strata | gradient            | moss, vines | fireflies | normal                 |
| Dry Spell   | strata | gradient            | spikes      | dust      | normal                 |

The themes are fixed (owner, 2026-12-13): every one stays, and each gets its own track.

### Tracks (2026-12-13)

Hand-made tracks (`src/game/tracks.ts`), at least one per theme, ordered from warm-up to pro. There are four kinds:

- **warm-up:** wide and forgiving.
- **twisty:** tight turns, about control.
- **fast:** open spaces and long straights, about speed. These will also suit dogfights later.
- **pro:** long, tight, everything at once.

| #   | Track             | Theme       | Kind    | Shape                                                                         |
| --- | ----------------- | ----------- | ------- | ----------------------------------------------------------------------------- |
| 1   | First Date        | Bedrock     | warm-up | The first cave: a loop round a block of rock                                  |
| 2   | Taking It Slow    | The Deep    | warm-up | The same kind of loop round a reef, floaty, each gate in a squeeze            |
| 3   | Long Distance     | Deep Space  | fast    | A big loop round asteroids, low gravity                                       |
| 4   | Cold Feet         | Permafrost  | twisty  | Four long icy corridors stacked, joined at alternate ends                     |
| 5   | Open Relationship | Doors 95    | fast    | A desktop of nine tiled windows: round them through the gaps                  |
| 6   | Mixed Signals     | Night Shift | twisty  | A zigzag of steep tunnels                                                     |
| 7   | Heated Argument   | Hot Mess    | fast    | A long tunnel out and back, weaving between pillars, a gate at each           |
| 8   | Rock Bottom       | Geode       | twisty  | Down a shaft of ledges, back up the other side                                |
| 9   | Baggage           | Overgrown   | pro     | A maze (seeded, so always the same one)                                       |
| 10  | Closure           | Dry Spell   | pro     | A low tunnel, a canyon, a zigzag climb, a spiky ceiling, a shaft              |
| 11  | Head Over Heels   | The Deep    | pro     | Upside down: gravity pulls up (×−0.6, drag ×3), so pads hang from the ceiling |

- **How maps are written:** as shapes, in `src/game/sketch.ts`: rooms, rock, boulders, winding tunnels, and a maze from a seed. These are the same parts a generator will use, for example for "a new random arena" in dogfights.
- **The flyability test:** every track has to pass it. Every gate and every pad must be reachable from the start, with at least 8 pixels of air around the ship's middle the whole way.
- **The fuel test:** every track has to be finishable on its fuel: from a pad with a full tank, through the next gates the shortest way, to another pad or to the finish. It is a rough model, not a flight: a careful pilot at 80 px/s who burns half as much again as it takes to stay up. In normal gravity that makes a tank last about 2,400 pixels (about 1,600 in water, 6,500 in space).
- **The cave list:**
  - It shows every track with its kind and your best time. The first is open, and each other one opens once the one before it is finished.
  - `/programs/thrust-issues?open` opens every cave, finished or not, for trying them out (owner, 2026-12-14). It saves nothing extra: best times are kept as usual.
  - ↑ ↓ choose, and Enter flies. Esc goes back to the list from a race.
  - After a finish, a short menu: on to the next cave, race again, or back to the caves. Up and Down choose, Enter or Space confirms (2026-12-14; before, Space went on and Enter raced again).
  - The best times are kept per track in `localStorage` (`finestre.thrust-issues.v2`).

### Pads and difficulty (2026-12-14)

The owner played the caves and set these rules:

- **Pads:**
  - A pad only goes where missing the landing would really hurt: after a long stretch, or before or after a hard gate. Apart from that, the start and one more are enough.
  - Two pads close together are pointless. A cave is rather made longer, so that the tank runs out on the way and landing is needed.
- **Gates:** from the second cave on, a gate goes in a spot that is hard to reach (a squeeze, just after a turn, past an obstacle), not at the end of a wide approach. Distance alone does not make a cave harder.
- **Turrets:** a few in the early and middle caves, in plain sight and easy to shoot from the way in. The hard ones come in the later caves.
- **Left as they were:** First Date (perfect as the first cave), Long Distance (drifting in low gravity is hard enough; it only got two more turrets) and Mixed Signals (very hard already).

What changed with these rules:

- **Taking It Slow:** the gates moved into squeezes (over the stub, past two new ledges, under the boulder). The second pad moved from the floor next to the start to the top of the reef, half way round. It got the first turret, on the floor at the end of the first straight.
- **Cold Feet:** a third longer (64 tiles wide, was 48), so one tank does not last to the end. The second pad is half way, at the end of the second corridor. A second turret in the top corridor.
- **Open Relationship:** rebuilt and bigger (90×51 tiles, was 72×44). Nine windows with dialog boxes in the gaps, so no gate can be flown straight at. Eight gates, each at a dialog box or just after a turn. Two pads instead of three: the second on the top right window, half way. Six turrets instead of three.
- **Heated Argument:** the gates moved to the pillars: under the hanging ones, over the standing ones. A fifth turret.
- **Baggage:** each gate sits in the doorway into its cell, from wall to wall. Before, some reached across several cells.

The game's icon is its own ship, pixel for pixel, with a wide flame from the notch (owner's pick, 2026-12-13). A test keeps the ship part the same as the game's sprite.

### Look A: the game's screens (2026-12-13)

Inside the window it is all game: no Doors 95 list boxes or status bars. The window's own title bar stays, since it is still a program on the desktop. The owner picked look A, "arcade sunset", from three looks:

- **Font and colours:** Press Start 2P, a pixel arcade font (`@fontsource/press-start-2p`, OFL), and the sunset colours, all as tokens (`--font-game`, `--c-game-*`). Track and theme names live in `copy.ts` with the rest of the text ([0012](0012-humour.md)).
  - It is loaded with the game only, so the desktop never downloads it.
  - The font has no arrows, so keys are spelled out: "Up", "Left/Right".
- **One stage:**
  - The stage is the size of the picture, and its text is measured in game pixels (`--px`), so everything scales together.
  - Every letter has a hard black pixel under it. The title is yellow with a red one.
- **Cave list:**
  - It sits on a dithered sunset with stars and a rock ridge.
  - The chosen cave is in yellow with a `>`. Times are in cyan. Locked caves are in lavender.
- **Finish and pause screens:** they sit over the cave, dimmed by a veil of every other pixel black.
- **Score bar:** the cave, gate, time and best time sit on the picture itself, at the bottom. The fuel gauge stays top left.

The two looks not picked were B (the cave behind, in Pixelify Sans) and C (a neon grid, in Silkscreen).

### Multiplayer: where it would run (2026-12-13)

The owner wants no open-ended bills and no extra accounts. The plan, for later:

- A small room server on the owner's Hetzner machine (`play.ilmente.com`), switched on only for game nights, and switching itself off when idle.
- The site checks it when the game opens and offers multiplayer only if it answers. Otherwise the game is single player, as now.
- Cloudflare Durable Objects (checked: free plan 100,000 requests a day, incoming WebSocket messages billed 20 to 1) and Heroku were considered and set aside.
- Moving the whole site to Hetzner stays open ([0011](0011-hosting.md)).

Not being built yet.

### Gravity per track, and upside down (2026-12-13)

The owner liked gravity changing from cave to cave, and asked for a cave where it pulls up.

- **Per-track physics:**
  - A map can set its own physics (`physics` in `CaveMap`), instead of its theme's.
  - A negative gravity pulls up: the ship, bullets and sparks all fall upwards.
- **Upside-down landing:**
  - Pads can hang from a ceiling (`ceiling: true`). The ship parks on them nose down.
  - A soft landing is measured against the cave's own "down": close to nose down, and slow upwards.
- **The track:** Head Over Heels (11th, pro) is the first one. Bumps hanging from the ceiling are what you trip over.

### Phones: layout A (2026-12-13)

The owner picked layout A, "gamepad", from three mockups (the others were the owner's own split, with buttons stacked on both sides, and buttons laid over the picture).

- **Upright:** the game window shows "Turn your phone sideways – Gravity works better this way", with a small pixel picture, in the game's look.
- **Sideways:**
  - The game leaves its window and fills the screen.
  - Turning sits under the left thumb: two big buttons side by side. Push sits under the right thumb, biggest and yellow, with Fire just above it. The picture is in the middle, as big as fits.
  - Exit, top right, sends the window to the taskbar. Tapping the taskbar brings the game back.
- **The buttons change job:**
  - In the cave list: up and down choose, Fly flies, Back exits.
  - On the results: Up and Down choose from the menu, Fly does what is chosen, Back returns to the list.
  - Flying: the buttons are held, like keys, and several can be held at once.
  - A cave in the list can also be tapped: once to pick it, again to fly.
- **Never paused on a phone:** with no keyboard, there is no focus to lose. The keyboard hints become tap hints.
- **Detected by** `(hover: none)` and `(orientation: portrait)` (`useMedia` in `src/ui/media.ts`). The code is in `src/game/Touch.tsx`, and the button colour is a token (`--c-game-key`).

### Things to shoot: doors and turrets (2026-12-13)

Placed per track in the map, like gates (`doors`, `turrets` in `CaveMap`).

- **Switch doors:**
  - A red and black striped bar across a passage, from rock to rock, between two grey posts. It is as hard as rock.
  - Its switch is a small black-edged square on the rock nearby: red with a white middle, and green once shot.
  - One bullet on the switch opens the door for the rest of the race, crashes included.
  - On loops, a door is a shortcut: the way round without it is a whole lap longer.
- **Turrets:**
  - A grey dome on a floor or hanging from a ceiling, with a barrel that follows the ship.
  - They wake up when the ship is within 170 pixels and in sight. Rock and closed doors block their view.
  - After a 1-second warning they fire every 1.6 s, straight at the ship. Their shots fly straight and don't fall, unlike the ship's.
  - One bullet knocks a turret out for the rest of the race.
  - They hold fire until the race starts, so the start pad is always safe.
- **Shared rules:**
  - Switches and turrets are seated flush on a small flat patch of rock.
  - Closed doors, switches and turrets are solid to the ship.
  - Bullets are checked twice per step, so they can't skip over a switch.
- **Which tracks have them:**
  - First Date has none.
  - Taking It Slow has one easy door, with its switch straight above the start, and one easy turret.
  - The harder tracks mix doors and turrets.
- **Test:** the track test flies each track with every door closed. It only opens a door once its switch can be shot (within 150 pixels, in clear sight) from somewhere the ship can reach. In the end every door must open and every turret must be shootable.

## First playable version (2026-12-13)

- **Code:** `src/game/`. Each part is a separate file:
  - `cave.ts`: the map and the rock.
  - `sketch.ts`: drawing maps from shapes.
  - `tracks.ts`: the eleven tracks.
  - `themes.ts`: the looks.
  - `ship.ts`: the sprite and the physics.
  - `race.ts`: gates, clock, crashes and bullets.
  - `paint.ts`: a cave in its theme.
  - `render.ts`: a frame on a 320×200 canvas.
  - `ThrustIssues.tsx`: the window and the cave list.
  - `Gallery.tsx`: `?themes`, every theme side by side.
- **Loading and access:**
  - The game loads only when its window opens.
  - The window opens from Programs in the Start menu (the Games submenu went on 2026-12-13: one game needs no folder), from My Computer ▸ Programs ([0017](0017-my-computer-c-drive.md)), and at `/programs/thrust-issues`. It has no desktop icon on purpose: an Easter egg to find (owner, 2026-12-13).
- **The cave:**
  - Maps are written as tiles of 16 pixels: `#` for rock, `.` for air.
  - Each pixel blends the nearest tiles, so the corners come out round. Noise near the edges makes the walls wobble.
  - Pads are levelled with clear air above them. Each gate reaches from wall to wall.
- **The first race:**
  - The cave is 768×576.
  - The route: from the start pad right through gate 1, up the right shaft (2), left along the top (3), and down the left shaft (4).
  - There is a second pad in the big cavern for refuelling.
- **Physics:**
  - The game runs in fixed steps of 1/60 s.
  - Gravity is 55 px/s². Pushing gives 210 px/s² (it was 135). The owner found 135 too slow to react for fine moves on the pro tracks: 210 stops a fall almost at once, so short taps make small, exact corrections.
  - The ship turns at 4.2 rad/s, but is drawn and pushes in 32 fixed directions.
  - The ship collides with exactly the pixels it is drawn with.
  - A soft landing: only on a pad, at most 2 steps from upright, at most 40 px/s sideways and 75 px/s down.
  - A crash costs time: after 1.4 s the ship comes back on the last pad it landed on. The clock keeps running.
- **On screen:**
  - The next gate's tag sits on the edge of the screen while the gate is off it.
  - A fuel gauge is in the top left.
  - Gate number, time and best time are drawn on the picture (look A, above).
  - The best time is kept in `localStorage`.
  - The game pauses whenever it loses keyboard focus.

## Proposed, not yet decided

- **Controls:**
  - ↑ pushes the ship forward, in the direction its nose points. Letting go stops the push, and gravity takes over while the ship keeps its momentum.
  - ← → turn the ship. Space fires.
  - ↓ is a shield that burns fuel, or is left unused at first.
- **Rules:**
  - Pushing burns fuel. You refill by landing softly on a pad.
  - Touching rock destroys the ship.
  - Bullets fall under gravity too.
- **Modes:**
  - Race: fly through gates numbered 1, 2, 3, 4 in order. The best time is saved.
  - Dogfight: 2–4 ships in one cave, first to N kills wins.
  - Maybe later: a carry mission.
- **More things to shoot:**
  - Cracked rock that opens a shortcut when shot.
  - Floating mines.
  - Later: fuel tanks you shoot open to refuel in the air.
- **Multiplayer:**
  - First, two players on one device.
  - Online play later through a small relay: rooms with a 4-letter code, for example on Cloudflare Workers with Durable Objects. Netlify cannot keep a connection open. This ties in with [0011](0011-hosting.md).
  - Each device decides where its own ship is and sends that position about 20 times a second. The other devices smooth the movement in between.
  - Direct device-to-device connections (WebRTC) were set aside, because they fail on many mobile networks without a relay server anyway.
