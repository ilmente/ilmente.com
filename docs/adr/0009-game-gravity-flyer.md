# 0009. Game: Thrust Issues, a gravity-flyer

- **Status:** Accepted (every record approved by the owner, 2026-12-16)
- **Date:** 2026-12-12, updated 2026-12-16

## Context

The owner wants a game on the desktop, inspired by _Gravitation_ (James Shaughnessy, 1998), a Net Yaroze game from the UK PlayStation magazine demo discs. Gravitation comes from a family of games: _Lunar Lander_ (1979), _Gravitar_ (1982), _Thrust_ (1986) and _Gravity Force_ (1989). In all of them, a ship rotates and pushes against gravity through caves.

## Decision

- **An original game in the gravity/thrust genre:**
  - The genre's mechanic, with our own name, art, maps and tuning.
  - It is not a copy of any of the games above.
- **Plain TypeScript and `<canvas>`:**
  - A fixed-step game loop with `requestAnimationFrame`.
  - No game engine. The game loads only when its window opens.
- **URL:** `/programs/thrust-issues` (was `/games/thrust-issues` until 2026-12-13; the old address was dropped with no redirect, owner's call). Best times and scores are kept in `localStorage`.

## Name

**Thrust Issues** (chosen by the owner, 2026-12-13): it sounds like "trust issues". It replaces the placeholder _Freefall_ and the first name, _Sgravitazione_ (an Italian pun), which went when the site became English only.

**Subtitle:** "I need space. Gravity disagrees." (chosen by the owner, 2026-12-13). It goes under the title on the game's title screen. The Start menu, My Computer, the window's title bar and the taskbar button show the name only. From 2026-12-14 to 2026-12-15 they had "(v0.1)" after it, for a first beta; the owner dropped it as no longer needed.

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

The owner wants many more looks than three, each with its own colours and feel: icy, deep space, deep water, and more. Themes must also be recorded as parts, so a generator can put them together later. So the styles above became one way of painting rock, and a theme (`src/game/thrust/themes.ts`) combines one of each part:

- **Walls:** round (tiles blended and roughened into rock) or square (each tile as it is, for a city or a station). Square walls came on 2026-12-15.
- **Rock fill:** solid (style A), dither (style C), strata (wavy layers), plate (metal panels, rivets, a hazard band along every edge) or city (dark concrete, rows of windows, some lit). Bevel (style D) went with the Doors 95 theme on 2026-12-15.
- **Rock colours:** the edge, the colours going inwards, and a detail colour.
- **Backdrop** (2026-12-15, replacing the sky): a painted world behind the rock, seen through the air (`src/game/thrust/backdrops.ts`).
  - Two to four layers, each scrolling slower than the camera, so it feels far away.
  - Kept dark and low in contrast, so the ship stays the brightest thing on screen.
  - A few backdrops have things moving in them: fish, rain, hover cars, beacons.
- **Decor:** things stuck to the rock, painted once.
  - spikes (icicles, stalactites), weeds, crystals, moss, vines, craters, neon (a line of light along rooftops and undersides).
  - Each comes with its own colours and density.
  - Pads are kept clear of decor.
- **Ambience:** things floating in the air, drawn every frame.
  - snow, bubbles, embers, fireflies, sparkles, dust, twinkling stars.
  - They scroll slower than the camera, so they look far away.
- **Physics:** multipliers for gravity and drag, and the feel: how the ship handles (see "Handling" below). Water is floaty and thick, space is light with no drag.

Decor and ambience are only looks: the ship flies through them. Each cave map names its theme.

Ten themes to start, all shown side by side at `/programs/thrust-issues?themes` (that page was taken out on 2026-12-18, owner: it will be made again, differently; the themes themselves stay):

| Theme       | Walls  | Fill   | Backdrop                 | Decor       | Ambience  | Physics                       |
| ----------- | ------ | ------ | ------------------------ | ----------- | --------- | ----------------------------- |
| Bedrock     | round  | solid  | moonlit ridges           | —           | —         | normal                        |
| Night Shift | square | city   | neon city in the rain    | neon        | —         | normal                        |
| Permafrost  | round  | dither | aurora over frozen peaks | icicles     | snow      | drag ×0.4, ice                |
| Deep Space  | round  | solid  | gas giant                | craters     | twinkle   | gravity ×0.45, no drag, space |
| The Deep    | round  | dither | deep sea                 | weeds       | bubbles   | gravity ×0.55, drag ×6, water |
| Hot Mess    | round  | dither | volcanoes                | stalactites | embers    | gravity ×1.15                 |
| Geode       | round  | dither | crystal hollow           | crystals    | sparkles  | normal                        |
| Overgrown   | round  | strata | jungle ruins             | moss, vines | fireflies | normal                        |
| Dry Spell   | round  | strata | mesas at sunset          | spikes      | dust      | normal                        |
| Heavy Metal | square | plate  | orbit                    | —           | —         | normal, station               |

The themes were fixed on 2026-12-13: every one stays, and each gets its own track. On 2026-12-15 the owner dropped Doors 95 and its track, Open Relationship. Night Shift became a neon city, and Heavy Metal, a space station, was added.

### Tracks (2026-12-13)

Hand-made tracks (`src/game/thrust/tracks.ts`), one per theme, ordered from warm-up to pro. There are four kinds:

- **warm-up:** wide and forgiving.
- **twisty:** tight turns, about control.
- **fast:** open spaces and long straights, about speed. These will also suit dogfights later.
- **pro:** long, tight, everything at once.

The ten tracks below are from 2026-12-15 (see "The ten caves"). The eleven before them are in this ADR's history.

| #   | Track           | Theme       | Kind    | Tiles  | Shape                                                                                          |
| --- | --------------- | ----------- | ------- | ------ | ---------------------------------------------------------------------------------------------- |
| 1   | First Date      | Bedrock     | warm-up | 64×42  | A loop round a block of rock, one feature per side                                             |
| 2   | Taking It Slow  | The Deep    | fast    | 128×66 | The speed track: an open sea with two round rocks, flown as a figure 8, buoys all round        |
| 3   | Long Distance   | Deep Space  | fast    | 112×72 | Eight gates between pairs of asteroids, round one you can land on, smaller rocks between       |
| 4   | Cold Feet       | Permafrost  | fast    | 144×56 | A ring road round a ridge of ice, walled with ice fangs, built for speed                       |
| 5   | Heated Argument | Hot Mess    | fast    | 128×40 | Out and back past standing and hanging pillars, with a lava step on each side                  |
| 6   | Mixed Signals   | Night Shift | twisty  | 96×50  | A square zigzag over towers and under sky bridges, neon signs as ledges, a rooftop pad         |
| 7   | Rock Bottom     | Geode       | twisty  | 52×92  | Down a shaft of ledges, through a geode, up the other side; a refuelling geode half way        |
| 8   | Baggage         | Overgrown   | pro     | 88×58  | A jungle maze of 14×9 cells, tunnels four tiles wide, three clearings                          |
| 9   | Head Over Heels | Heavy Metal | pro     | 112×72 | A square space station: twelve modules, narrow ducts, machinery; gravity pulls up (×−0.8)      |
| 10  | Closure         | Dry Spell   | pro     | 128×92 | A low tunnel, a canyon of hoodoos, a warren of tunnels three tiles wide, a climb, the way home |

- **How maps are written:** as shapes, in `src/game/thrust/sketch.ts`: rooms, rock, boulders, winding tunnels, a maze from a seed, and `paste` (one sketch put into another, such as Closure's warren). These are the same parts a generator will use, for example for "a new random arena" in dogfights.
- **The flyability test:** every track has to pass it. Every gate and every pad must be reachable from the start, with at least 8 pixels of air around the ship's middle the whole way.
- **The fuel test:** every track has to be finishable on its fuel: from a pad with a full tank, through the next gates the shortest way, to another pad or to the finish. It is a rough model, not a flight: a careful pilot at 80 px/s who burns half as much again as it takes to stay up. In normal gravity that makes a tank last about 2,400 pixels (about 1,600 in water, 6,500 in space).
- **The cave list:**
  - It shows every track with its kind and your best time. The first is open, and each other one opens once the one before it is finished.
  - `/programs/thrust-issues?open` opens every cave, finished or not, for trying them out (owner, 2026-12-14). It saves nothing extra: best times are kept as usual.
  - ↑ ↓ choose, and Enter flies. Esc goes back to the list from a race.
  - After a finish, a short menu: on to the next cave, race again, or back to the caves. Up and Down choose, Enter or Space confirms (2026-12-14; before, Space went on and Enter raced again).
  - The best times are kept per track in `localStorage` (`finestre.thrust-issues.v2`). Caves finished in THERAPY, which keeps no time, are kept apart (`finestre.thrust-issues.therapy.v1`): they open the next cave too.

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
- **Title screen** (2026-12-15): the first thing the game shows.
  - The name, the subtitle, and a menu: Single player and Multiplayer.
  - Multiplayer is greyed out (lavender, like a locked cave). Choosing it shows "Not yet. It needs someone you can trust." (Until 2026-12-18: it now opens the Multiplayer screen, [0019](0019-multiplayer.md).)
  - The keys and how to play are on this screen too.
  - Enter on Single player goes to the cave list.
- **Cave list:** nothing but the list, and one line of help under it. Esc goes back to the title.
  - Both screens sit on a dithered sunset with stars and a rock ridge.
  - The chosen line is yellow with a `>`. Times are cyan, locked caves lavender.
- **Finish and pause screens:** they sit over the cave, dimmed by a veil of every other pixel black.
- **Score bar:** the cave, gate, time and best time sit on the picture itself, at the bottom. The fuel gauge stays top left.

The two looks not picked were B (the cave behind, in Pixelify Sans) and C (a neon grid, in Silkscreen).

### Multiplayer: where it would run (2026-12-13)

The owner wants no open-ended bills and no extra accounts. The plan, for later:

- A small room server on the owner's Hetzner machine (`play.ilmente.com`), switched on only for game nights, and switching itself off when idle.
- The site checks it when the game opens and offers multiplayer only if it answers. Otherwise the game is single player, as now.
- Cloudflare Durable Objects (checked: free plan 100,000 requests a day, incoming WebSocket messages billed 20 to 1) and Heroku were considered and set aside.
- Moving the whole site to Hetzner stays open ([0011](0011-hosting.md)).

Later: not built yet. Replaced on 2026-12-18 by [0019](0019-multiplayer.md): rooms that anyone hosts with a small app, through a Cloudflare tunnel; the Hetzner machine stays a fallback.

### Gravity per track, and upside down (2026-12-13)

The owner liked gravity changing from cave to cave, and asked for a cave where it pulls up.

- **Per-track physics:**
  - A map can set its own physics (`physics` in `CaveMap`), instead of its theme's.
  - A negative gravity pulls up: the ship, bullets and sparks all fall upwards.
- **Upside-down landing:**
  - Pads can hang from a ceiling (`ceiling: true`). The ship parks on them nose down.
  - A soft landing is measured against the cave's own "down": close to nose down, and slow upwards.
- **The track:** Head Over Heels (11th, pro) is the first one. Bumps hanging from the ceiling are what you trip over. (Since 2026-12-15 it is the 9th of ten, on a space station: see "The ten caves".)

### Phones: layout A (2026-12-13)

The owner picked layout A, "gamepad", from three mockups (the others were the owner's own split, with buttons stacked on both sides, and buttons laid over the picture).

- **Upright:** the game window shows "Turn your phone sideways – Gravity works better this way", with a small pixel picture, in the game's look.
- **Sideways:**
  - The game leaves its window and fills the screen.
  - Turning sits under the left thumb: two big buttons side by side. Push sits under the right thumb, biggest and yellow, with Fire just above it. The picture is in the middle, as big as fits.
  - Exit, top right, sends the window to the taskbar. Tapping the taskbar brings the game back.
- **The buttons change job:**
  - On the title: up and down choose, Fly starts, Back exits.
  - In the cave list: up and down choose, Fly flies, Back returns to the title.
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

The first version, as built. Much has changed since, as the sections after it record.

- **Code:** `src/game/`. Each part is a separate file:
  - `cave.ts`: the map and the rock.
  - `sketch.ts`: drawing maps from shapes.
  - `tracks.ts`: the tracks (ten since 2026-12-15).
  - `themes.ts`: the looks.
  - `ship.ts`: the sprite and the physics.
  - `race.ts`: gates, clock, crashes and bullets.
  - `paint.ts`: a cave in its theme.
  - `render.ts`: a frame on a 320×200 canvas.
  - `ThrustIssues.tsx`: the window and the cave list.
  - `Gallery.tsx`: `?themes`, every theme side by side (taken out on 2026-12-18, see above).
  - Added later: `backdrops.ts` (the worlds behind the rock), `cheats.ts` (cheat codes), `stage.ts` (the window and the keyboard, shared with Super Ale) and `Touch.tsx` (the phone's buttons).
- **Loading and access:**
  - The game loads only when its window opens.
  - The window opens from Programs in the Start menu (the Games submenu went on 2026-12-13: one game needs no folder), from My Computer ▸ Programs ([0017](0017-my-computer-c-drive.md)), and at `/programs/thrust-issues`. It has no desktop icon on purpose: an Easter egg to find (owner, 2026-12-13).
- **The cave:**
  - Maps are written as tiles of 16 pixels (8 for Cold Feet, since 2026-12-16): `#` for rock, `.` for air.
  - Each pixel blends the nearest tiles, so the corners come out round. Noise near the edges makes the walls wobble.
  - Pads are levelled with clear air above them. Each gate reaches from wall to wall.
- **The first race:**
  - The cave is 768×576.
  - The route: from the start pad right through gate 1, up the right shaft (2), left along the top (3), and down the left shaft (4).
  - There is a second pad in the big cavern for refuelling.
- **Physics:**
  - The game runs in fixed steps of 1/60 s.
  - Gravity is 55 px/s². Pushing and turning were replaced on 2026-12-15: see "Handling" below. (Before: push 210 px/s², raised from 135; turning 4.2 rad/s, smooth.)
  - The ship is drawn and pushes in 32 fixed directions.
  - The ship collides with exactly the pixels it is drawn with.
  - A soft landing: only on a pad, at most 2 steps from upright, at most 40 px/s sideways and 75 px/s down.
  - A crash costs time: after 1.4 s the ship comes back on the last pad it landed on. The clock keeps running.
- **On screen:**
  - The next gate's tag sits on the edge of the screen while the gate is off it.
  - A fuel gauge is in the top left.
  - Gate number, time and best time are drawn on the picture (look A, above).
  - The best time is kept in `localStorage`.
  - The game pauses whenever it loses keyboard focus.

## Handling (2026-12-15)

The owner found the ship hard to steer in tight caves: after a turn it kept sliding the old way, it turned too much, and it picked up speed too fast. A design page compared five ways to fly, side by side with today's, in a test cave with sliders. The owner picked **E, "your mix"**: the drift and turns of the calmest preset, a gentle start, a push that keeps building, and a higher top speed. The numbers are `HANDLING` in `ship.ts`.

- **Grip:** while pushing, a slide across the nose dies away. When slow, it dies almost at once; when fast, it hardly dies at all. Some of the slide becomes forward speed, so the ship slides a little after a turn, then goes. Grip never holds the ship up: a slide the way gravity pulls is left mostly alone. _Thrust_ (1986) did a crude version, draining sideways speed four times faster than vertical speed.
- **Push:** 140 px/s² at full power. A fresh press starts at a third of that and reaches full in 0.3 s, so a tap is a soft nudge. Held on past full power, it surges up to 35% more over the next second. It fades a little (15%) the faster you already go that way.
- **Speed:** cruising 165 px/s, top 225. Above cruising speed the air thickens, so speed tops out smoothly.
- **Turning:** a tap turns exactly one step (11.25°). Held past 0.16 s, it keeps turning, from 40% of 3.4 rad/s up to full over 0.2 s. Before, turning was smooth under the hood, so a short tap often didn't reach the next step.
- **Fuel:** the burn went from 7 to 4.7 a second, with the push, so a tank goes as far as before.
- **Each world bends it** (`feel` in a theme's physics, `FEELS` in `ship.ts`). A map can set its own.
  - rock: as above
  - station (Heavy Metal): 30% more grip, 10% slower, for squeezing through ducts
  - ice (Permafrost): 40% of the grip, 35% more top speed
  - water (The Deep): weaker, slower, with its thick drag
  - space (Deep Space): no grip, nearly twice the speed, the extreme one

- **A clean take-off** (owner, 2026-12-18: "the turn is off… let's say 10 pixel off the pad, 5 pixel off the pad, like a safety measure"): the ship doesn't turn until it is 8 pixels off the pad it took off from (`clear` in `HANDLING`). Pressing Up with Left or Right at once used to tip it into the pad and crash it there. A turn held meanwhile starts as soon as it is clear.

Kept in reserve, not built: an airbrake on Down. _Gravitation_'s README calls its airbrake "VERY useful". It may not be needed with grip.

## Minimap (2026-12-15)

The owner picked option A of three: a corner map. The others were a radar round the ship, and a map shown only on pause.

- The whole cave, shrunk to at most 64×40 pixels, in the top right corner with a black edge.
- Rock is dark grey with a lighter edge; air sits behind a veil of every other pixel black, so the cave shows through.
- Pads are yellow lines, the next gate is a blinking yellow dot, and the ship is a white dot.
- Painted once per cave (`paintMinimap` in `paint.ts`), drawn every frame (`render.ts`). The off-screen gate tag stays.

## The ten caves (2026-12-15)

Designed on a review page and approved by the owner over three rounds, then built (tracks above).

- **Out:** Open Relationship and the Doors 95 theme. Head Over Heels moved from The Deep to the new Heavy Metal theme, so each theme has one cave.
- **Backdrops and square walls:** see "Themes" above. The two square caves are Mixed Signals (a neon city) and Head Over Heels (a space station, still upside down).
- **Sizes:**
  - First Date stays at the size the owner liked: 64×42.
  - Caves 3 and 5 to 8 grew a little; the owner found a first, bigger draft too big.
  - The two pro labyrinths, Head Over Heels and Closure, are the biggest and most intricate.
- **Built for speed:**
  - Taking It Slow is the speed track: two round rocks, flown as a figure 8, with sea gravity and no water drag (its map sets the rock feel). It is the arena for dogfights.
  - Cold Feet is a ring road of ice (see below).
- **Gate tags** still draw one digit, so no cave has more than nine gates.

### Always something to steer by (2026-12-16)

The owner flew the open caves at full speed and lost track of where he was. With nothing but air on screen, there was no telling what was coming from beyond its edge. So every cave keeps rock in sight wherever the ship can be:

- **The rule:** wherever the ship can reach, at least 2% of the screen is rock. In nine places out of ten, there is rock in two or more quarters of the screen, so there is more than one thing to steer by. The track test checks both, every 16 pixels, with the camera placed as the game places it.
- **Before:** Taking It Slow showed no rock at all in half its places, Cold Feet in a fifth, Long Distance in 4%. The other seven caves already passed.
- **Taking It Slow** is smaller: 128×66, was 192×96.
  - Its gates are pinched: a stalactite over each top gate, a stalagmite under each bottom one, a shelf at each side.
  - Two rocks flank the middle crossing; two more sit above and below it to weave past.
  - Buoys dot the open water, and two posts stand beside the start pad like a hangar.
  - It is still the fastest cave.
- **Long Distance** got eleven small asteroids in its open stretches.
- **Cold Feet** was rebuilt (see below).

### Cold Feet, a ring road of ice (2026-12-16)

The owner liked the first two open caves, but found the third, Cold Feet, too much like them: rocks dotted about open space. He also wanted a cave that is really about speed, smaller, with few obstacles. So Cold Feet became a ring road through an ice range:

- **Shape:** two long straights round a ridge of ice, joined by a hairpin at each end. It is 144×56 in 16-pixel tiles (was 176×104).
- **Ice fangs:** nothing floats in the way. The walls are fangs of ice every 96 pixels, alternately hanging down and standing up, with heights that never repeat twice in a row. So there is always ice in sight, and it flashes past.
- **Gates:** at each gate two fangs meet, 112 pixels apart.
- **Hairpins:** a shelf from the end wall pinches each end's gate, with a big icicle over it, a ledge lower down, and a mountain either side of the pad.
- **Triangles:** `Sketch` got `peak` for drawing them.
- **Finer tiles:** Cold Feet is drawn on tiles of 8 pixels, not 16. Rock is rounded off at the scale of a tile, so finer tiles keep the fangs pointed.

## Cheat codes (2026-12-16)

The owner asked for two cheats (`src/game/thrust/cheats.ts`), and named them. They are typed letter by letter on the title screen or the cave list, in any case, and the same code switches a cheat off again. The hint line says what changed for three seconds. They last until the window closes, and need a keyboard, so phones have none.

- **THERAPY, god mode:** go to therapy, and nothing can hurt you any more.
  - The ship never blows up. It flies in a bubble, and the bubble bounces off rock, doors and turrets: the speed into the rock turns round and halves, the speed along it carries on, so it slides along walls. See "The therapy bubble" below.
  - Turret shots pass through it.
  - The fuel never runs out (2026-12-16): with nothing to blow it up, a ship with an empty tank would lie where it fell, for good (owner: "you run out of fuel, you fall, and you cannot move any longer… you need to have infinite fuel as well"). It is THERAPY's, not the shield's: `advance` in `race.ts` fills the tank each step.
  - Soft landings on pads work as before, on the bubble.
  - Times don't count: the best time isn't saved, and the score bar says "In therapy" where the best time goes.
  - A cave finished in therapy still opens the next one, and the results offer it, as after any finish (2026-12-16, owner: "when I win one, open the next. The behavior should be the same"). With no time to save, the cave's id is kept in `finestre.thrust-issues.therapy.v1` in `localStorage`, and the cave list shows "–" for its time until it is flown without therapy.
- **POLYAMORY, every cave open:** no cave has to be the only one. Any cave can be flown in any order, as `?open` does.
- **In the address too** (2026-12-16): `?therapy` starts with THERAPY on and `?open` with POLYAMORY (`ADDRESS` in `cheats.ts`), and typing the word still switches either off. That is so each can be a link in Documents › Cheat codes › `thrust-issues.txt` (owner: "make them links… for both the cheat codes"; [0018](0018-game-super-ale.md)), where both are written down for anyone to find. (Since 2026-12-18 the file is `cheat-codes.txt` in Programs › Thrust Issues, [0020](0020-games-folders.md); the old address redirects there.)

### The therapy bubble (2026-12-16)

At first THERAPY bounced the ship's own pixels off the rock and undid any turn that would dig into it. The owner kept getting stuck: lying on rock with the nose against a wall, a turn dug a wing into the floor and was undone, and the push went into the wall. Reverse thrust was turned down, as a new feature that still leaves the ship stuck when the way back is blocked too. The owner's idea instead: "you have a shield… a bubble around you… that's the one that touches the rock", "you can always turn", "plus… a teeny tiny bounce back", so the shield is what pushes you back.

- **The bubble touches, never the ship** (`BUBBLE` in `ship.ts`): every pixel within 7.5 of the ship's middle. It holds the ship at every angle (the ship reaches 7.3), and it is round, so it is the same at every angle and turning never touches anything.
- **It fits wherever the ship does:** it reaches 7 pixels across and down, and the caves leave 8 pixels of room round the ship's middle everywhere it has to go (`ROOM` in `tracks.test.ts`).
- **The bounce:** away from where the bubble is in the rock. The speed into it turns round and halves, but is never less than 20 px/s (`KICK`), so even a crawl comes off a little. The speed along it carries on.
- **Already in something** (therapy switched on against a wall, or a take-off from a pad parked without the bubble): the bubble pushes the ship out a pixel a step.
- **Landing:** the bubble sits on the pad, so the ship lands 3 pixels higher, floating in it.
- **A shield, not just a cheat:** `fly` takes `shield`, and THERAPY is what switches it on for now. The owner sees it as a power-up later: "packages… that you can collect while you're exploring. One of which is Shield… and it's temporary".
- **Drawn as an aura** (2026-12-16, picked by the owner from three: soap bubble, force field, aura; `drawAura` in `render.ts`): bigger than the bubble that bounces, "a little bigger than the whole ship… nicer… glow".
  - Three magenta rings from radius 9.5 out, strong to faint, holding still: first they breathed in and out, and the owner wanted them steady ("it doesn't breathe up and down. It only do something when you hit something").
  - Inside, a shimmer as in the force field option: every third pixel on a diagonal, the diagonals drifting across.
  - Each bounce rolls a ripple out from the rings, fading over 0.6 seconds (`bumped` on the ship counts the seconds since).
  - Drawn only on air: against rock, a door or a turret it flattens instead of sinking in. The aura can't bounce at its own size: two caves (Head Over Heels, Closure) leave only 8 pixels of room, and 9 already fails `tracks.test.ts`.

## The title says nothing of the goal (2026-12-16)

The line under the keys on the title ("Fly through the numbered gates in order…") is gone (owner: "it's useless. People will find out"). The title has the name, its line, the modes and the keys; the Start menu and search results still describe the game.

## Sound effects (2026-12-20)

The owner asked for sound effects, "just sound effects": no music. He was given a list of 36 places for one, heard them all on a page of buttons, and had three redone: the engine ("make it soft… it cracks"), the crash and the ship coming back on its pad. Of three versions of each he picked the Jet, the Zap and the Chime, then: "all good, add them all". After playing with them he took two out again: see "Taken out" below.

- **Made in the browser, not played from files,** on the chip the games share (`src/game/chip.ts`, first written for Super Ale, [0018](0018-game-super-ale.md)): pulse waves, a triangle and noise. Nothing to download, and every sound is our own ([0007](0007-styling-vanilla-css-and-original-assets.md)).
- **The game's rules know nothing of sound.** `heard` (`sounds.ts`) compares a race before and after each step and says what that step sounded like; the window plays it. What the rules can't see (the menus, the room, the packages, a best time) the window plays itself.
- **What makes a sound:**

  | In the game                                | Sound                                               |
  | ------------------------------------------ | --------------------------------------------------- |
  | The push, for as long as it lasts          | A soft, deep rumble in the background               |
  | The fuel going down past a mark, from 25%  | Two tones; the marks get closer as the tank empties |
  | The fuel out                               | The engine coughs and stops                         |
  | A soft landing                             | A low thud                                          |
  | Each tenth of the tank filled on a pad     | A blip, higher each time                            |
  | The first take-off, when the clock starts  | A short whoosh                                      |
  | A crash                                    | An arcade zap going down                            |
  | Back on the pad after a crash              | Two soft notes                                      |
  | A gate                                     | A bright blip, one note higher for each gate        |
  | The last gate                              | A rising arpeggio; two more notes for a best time   |
  | The next cave opening                      | A soft click and two notes, after the arpeggio      |
  | The ship fires                             | A short falling "pew"                               |
  | A bullet on rock                           | A faint tick                                        |
  | A switch shot                              | A clunk, then a sliding buzz                        |
  | A turret fires                             | A lower, duller shot                                |
  | A turret knocked out                       | A small pop                                         |
  | The therapy bubble off the rock            | A rubbery boing, louder the faster it hit           |
  | A cheat code                               | A jingle up for on, the same down for off           |
  | A package picked up                        | A chirp, on its own note for each package           |
  | Spiral firing                              | A fast stream of thin ticks                         |
  | Beam firing                                | A steady buzz                                       |
  | Reversed by someone                        | A falling "wah"                                     |
  | A package's last three seconds             | A tick for each                                     |
  | Someone shot down by this player           | The zap, quieter, and a high ping                   |
  | This player shot down                      | A low, long crash                                   |
  | Someone wins the fight                     | A short fanfare                                     |
  | Someone comes into the lobby, or leaves it | Two notes up, or down                               |
  | A round starts                             | Three beeps and a higher one                        |
  | Up and down in a menu                      | A small tick                                        |
  | A line chosen                              | Two notes up                                        |
  | Back, and Esc                              | Two notes down                                      |
  | A locked cave                              | A dull buzz                                         |

- **Only this player's own ship is heard in a fight:** its shots, its packages, and what happens to it. The others' shots are silent.
- **Quiet marks:**
  - The fuel warning sounds only as the gauge goes down past a mark, so coasting on a low tank is quiet.
  - The bubble is heard when it hits, not while it slides along a wall.
  - The bullet-on-rock tick is worked out from what is gone: a bullet that went without fading, and not into a switch or a turret.
- **Taken out** (owner, 2026-12-20, after playing with them):
  - **The engine:** "it's just annoying… I don't want it". It was a soft jet over a rumble, on for as long as the push was held; the first try, coarse chip noise in short pieces, had crackled. The push was silent for a day, and the two soft-noise parts written for it went from `chip.ts`: see "The engine came back, quiet" below.
  - **A turret waking:** the two beeps when it first sees the ship. A turret is heard only when it fires and when it is knocked out. (The firing sound went too for a moment, by mistake: the owner had only meant the beep, "it's okay when the turret fires", and it came back the same day.)
  - **Turning** (2026-12-21): the tiny tick at each step. "When I turn, I don't need the sound."
- **The engine came back, quiet** (owner, 2026-12-21): he would still "love to find some sound for the thrust", but "very low volume and in the background… the noise of moving". Of six quiet ones on the page of buttons (Breath, Rumble, Wind, Hum, Purr, Hum and breath) he picked "rumble, but quiet": soft noise below 180 Hz, at a little over half the volume he heard it at (`RUMBLE` in `sounds.ts`). It fades in while the ship pushes and out when it stops, and is never heard in a crashed ship or a paused game. It is made by `held` in `chip.ts`: a sound that lasts until it is told to end.
- **Nothing sounds while the game is paused:** nothing happens then.
- **Switching it off:** the title's last line, "Sound: on", and Enter switches it, as in Super Ale's pause menu. The machine remembers (`finestre.sound.v1`), for every game.
- **It starts with the first key or tap,** because a browser allows nothing sooner.
- **The page of buttons stays,** for the next time a sound is changed: `/src/game/thrust/sounds.html` on the dev server, not part of the site.
- **Tests** (`sounds.test.ts`): each sound from the change that makes it, and silence where there should be.

## After the review (2026-12-21)

- **Less motion, when asked for:** with the system set to reduce motion, the backdrop and the air (snow, bubbles, sparks) hold still, as in Super Ale. What the player needs to see still blinks: the next gate, the pads, a ship just born.
- **The hints read as everywhere else:** `Up/Down: choose   Enter: fly`, `Esc: leave`, and so on, key then what it does, as on the rest of the site and in Super Ale.

## Later

Not built yet. The controls, fuel, crashing on rock, falling bullets and racing above are all built.

- **Down:** a shield that burns fuel, or the airbrake kept in reserve under "Handling".
- **Modes:**
  - Dogfight: 2–4 ships in one cave, first to N kills wins. Taking It Slow is its arena.
  - A carry mission.
- **More things to shoot:**
  - Cracked rock that opens a shortcut when shot.
  - Floating mines.
  - Fuel tanks you shoot open to refuel in the air.
- **Multiplayer** (built online by [0019](0019-multiplayer.md), 2026-12-18; these were the first plans):
  - First, two players on one device.
  - Then online, through the room server on the owner's Hetzner machine ("Multiplayer: where it would run"), with rooms joined by a 4-letter code. Netlify cannot keep a connection open.
  - Each device decides where its own ship is and sends that position about 20 times a second. The other devices smooth the movement in between.
  - Direct device-to-device connections (WebRTC) were set aside, because they fail on many mobile networks without a relay server anyway.
