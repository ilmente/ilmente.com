# 0019. Multiplayer: rooms anyone can host

- **Status:** Accepted (approved whole by the owner, 2026-12-18: "approve them all and comply"); stages 1 to 6 built, hit points (stage 7) later
- **Date:** 2026-12-16

## Context

Thrust Issues ([0009](0009-game-gravity-flyer.md)) shows Multiplayer on its title, greyed out. On 2026-12-13 the plan was a room server on the owner's Hetzner machine, switched on for game nights.

On 2026-12-16 the owner changed it:

- **Anyone can host, not only the owner.** A small, visual app for Windows and Mac that anyone downloads from the site and runs: a switch turns it on, it goes green, and there is a link to copy. "One and done." Whoever has the repository can start the same app with npm.
- **Cloudflare tunnelling** makes the laptop reachable, and gives **a link that is the room.** Whoever has the link clicks it and is in.
- **Players say who they are** (a name) before playing, and each ship has its own colour.
- **Maps for dogfights are generated, not hand-made.** The ten tracks are made for racing, and are not good for dogfights. A dogfight map comes from a template: pick one of the ten themes and a layout (open space, fast, labyrinth). It is sized for the number of players, and their start pads are spread out evenly. Every theme and layout can be seen beforehand.
- **Six to eight players** at most. (Twelve since 2026-12-18; this context is kept as it was, the decisions below say what came of each point.)
- **Dogfight first**, everyone against everyone. A race mode comes later.
- **In order:** the room and everyone in it first, then names, then maps. Shooting and scores come after that.

This record is the plan. Each part is decided by the owner before it is built, as usual.

## How a game night goes

As approved by the owner on 2026-12-18, from mock-ups:

1. **The host starts a room.** They open Thrust Issues Host (or run `npm run host` in the repository, which opens the same app) and flip its switch. It starts the room server on the laptop, opens a Cloudflare tunnel to it, turns green, and shows the room's name and its link, each with a Copy button, and how many are in the room.
2. **The host shares the room's name, or the link.** The name is four words, such as `cedar-ocean-violet-lamp`, short enough to say out loud or type into any chat. The link is `https://ilmente.com/programs/thrust-issues?room=cedar-ocean-violet-lamp`.
3. **A player joins.** In the game, Multiplayer opens a screen with two fields, the room's name and their own name. From a link, the room's name is already filled in. Enter joins, once both are there.
4. **The lobby.** Everyone in the room, each with their ship in their own colour. The captain picks a type and a style, and sees the map made for them; so does everyone else.
5. **The captain starts the fight.** Everyone is born on their own pad of the same map, and flies.
6. **The host flips the switch off** (or closes the app), and the room is gone.

## Decision, part 1: the room

### The tunnel, and the link

- **Cloudflare quick tunnels** (`cloudflared tunnel --url http://localhost:PORT`):
  - Free, and **no Cloudflare account** is needed. The owner's earlier rule (no new bills, no new accounts) still holds.
  - Each tunnel gets a random address, four words joined by hyphens, on `trycloudflare.com`. It changes every time the room starts.
  - WebSockets go through. Cloudflare limits a quick tunnel to 200 requests at once, but a WebSocket is one long request per player, so twelve players are far from it.
  - Cloudflare says quick tunnels are for testing, with no promise of uptime. That fits game nights. If it ever stops working, the same server runs behind a named tunnel (needs an account) or on the Hetzner machine, unchanged.
- **The room's name is the tunnel's four words.** The link is the site's game address with `?room=` and those words.
  - **Why the site, and not the tunnel itself:** the game stays on ilmente.com, in its window on the desktop. The host app doesn't need to carry a copy of the game, so it doesn't go stale every time the game changes.
  - **The site is set when the app is built** (owner, 2026-12-18), by the `THRUST_ISSUES_SITE` variable: the release build on GitHub sets `https://ilmente.com` (a repository variable of the same name changes it); built without it, the link points at the dev server on `http://localhost:5173`.
  - **The words alone are enough** (owner, 2026-12-18: "you can even say the room name is bam bam bam; everyone writes that name in the field"). Not everyone has the chat the link was sent in on the machine they play on. Typed, the name can have spaces instead of hyphens, and capitals.
  - **Safety:** the game only ever connects to `wss://<words>.trycloudflare.com`, with the words checked against a strict pattern. A link can't point it at any other server. During development, `?room=localhost:8787` connects to a local server, and only when the site itself is on localhost.
- **The laptop exposes nothing.** The room server listens on `127.0.0.1` only; `cloudflared` is the one thing that reaches it. So no firewall prompt on Windows or Mac, and players never see the host's address (Cloudflare is in between).

### The server knows nothing about the game

The room server is a relay: it keeps the list of who is in the room and passes messages between them. It doesn't know about caves, ships or scores.

- **Why:** it stays tiny, and it almost never changes. The host app then only needs a new version when the room itself changes, not when the game does. All the game is in the site, which updates for everyone at once.
- **What it does:**
  - Lets people in, up to 12 (owner, 2026-12-18: "12, or configurable, but in general 12"; `MAX_PLAYERS`, one number to change, and a setting in the app later). The thirteenth hears that the room is full.
  - Keeps each player's name and colour. Two names the same get a number added. The colour is made from the name (part 2).
  - Picks the captain: the first to arrive. If the captain leaves, the one who has been there longest takes over.
  - Passes every other message to everyone else in the room, marked with who sent it.
  - Says who joined, who left, and who the captain is.
- **What it refuses:** messages over 1 KB, more than 60 messages a second from one player, names that break the name rules. Anything else closes that player's connection.
- **Versions:** the first message from the game carries the protocol version. If the host's room is older or newer, the game says so, and the room says the app needs updating.
- **Saved nowhere:** names exist only in memory, while the room is open. Nothing is logged.

The game's own messages (the lobby's settings, the map's seed, where each ship is) travel through it as plain relayed messages. The captain's game is the one that decides the lobby's settings and when the round starts.

### The host app (owner, 2026-12-16)

The owner wants something visual that just runs, one and done, written once and built for each platform: "as simple as possible". The framework is left to this record, after weighing them all; small matters. It doesn't have to be signed: he won't pay Apple, and opening it past the warning is fine.

**What the app has to do** is small: a window with a switch, a WebSocket relay on the laptop, and `cloudflared` started next to it. Weighed on download size, how much code is written, and how sure the build is on Windows and Mac (checked 2026-12-16):

| Framework                 | Download (with `cloudflared`, about 20 MB) | The relay written in                       | Catch                                                                                               |
| ------------------------- | ------------------------------------------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| **Tauri** (chosen)        | About 25 MB (the app itself is a few MB)   | Rust, once                                 | A Rust toolchain to build it. The site's side of the messages stays TypeScript, as it would anyway. |
| Tauri with a Node sidecar | About 85 MB                                | TypeScript, run as a second program by Bun | Two programs inside one app for no gain: the relay is too small to be worth it.                     |
| Electrobun                | About 35 MB                                | TypeScript (Bun has a WebSocket server)    | Young (version 1 came out in 2026). Officially Windows 11 only, so Windows 10 laptops are left out. |
| Electron                  | About 120 MB, or more                      | TypeScript                                 | It carries a whole Chromium for one switch and one link.                                            |
| Neutralino, Wails         | 5 to 30 MB                                 | A separate program, or Go                  | Neither does more than Tauri here, and both are less used.                                          |

- **Tauri, with the relay in Rust.** Writing the relay "once" in TypeScript wouldn't save anything: the site and the server talk across the network either way, so what they share is the shape of the messages, not code. The relay is a few hundred lines (about 460 with its rules, by 2026-12-18). In exchange, the app is the smallest, uses each system's own web view (WebKit on Mac, WebView2 on Windows 10 and 11), and Tauri's build for Windows and Mac on GitHub Actions is well trodden. `cloudflared` goes in as a sidecar, which Tauri supports as a built-in feature.
- **One window, in the game's look** (owner, 2026-12-16, after a first plain draft: "put the shape or the colour scheme somewhere to remind it that that's the thing"): the game's dithered sunset behind, its ship, its name in Press Start 2P, "Room server" under it. 560×560.
  - **A switch,** square like the game's pixels. Off is grey. Switched on, green stripes march across it while the tunnel comes up (owner, 2026-12-18: "if it's possible to have it moving"), and it says what it is waiting for; then the green fills it.
  - **The room's name, and the link** (owner, 2026-12-18: "one field to copy the whole URL, and one field to copy just the name of the room"), each whole, in a box, in plain type so it can be read, and selectable, to copy by hand. A Copy button beside each (through the app, since the web view's own clipboard didn't work).
  - **How many are in the room.**
  - Switching off, or closing the window, ends the room.
  - While it is on, the laptop doesn't go to sleep, since a sleeping laptop ends the room.
  - If the tunnel can't start (no internet), the switch goes back to off and says why in one line.
- **From the repository, the same app:** `npm run host` opens it from the source (`tauri dev`). It needs Rust installed once (`rustup`, or Homebrew's `rust`). There is no separate command-line version: one program, two ways to start it.
- **`cloudflared` comes inside the app** (Cloudflare's own program, Apache 2.0 licence, so it can be passed on), so nothing is fetched on first start. A small script downloads the right one for each platform from Cloudflare's releases on GitHub and checks it against a pinned checksum; `npm run host` and the build both use it.
- **Built by GitHub Actions** whenever a version is tagged: Mac (Apple chips and Intel) and Windows (an installer). They go on the repository's GitHub Releases, and the site links to the latest. Netlify doesn't host the downloads.
- **Unsigned.** Both systems warn on first open, once:
  - **Mac:** the app is blocked; System Settings ▸ Privacy & Security ▸ Open Anyway lets it run.
  - **Windows:** "Windows protected your PC"; More info ▸ Run anyway.
  - The download page says how, in two lines.
- **Phones play, but don't host.** The owner asked whether iOS and Android could host too. Tauri can build for phones, but hosting wouldn't work there: iOS doesn't let an app start another program such as `cloudflared`, and both iOS and Android pause an app soon after it leaves the screen, so the room would drop whenever the phone locks. Phones join by opening the link, and fly with the gamepad, as now.
- **Where to find it on the site (owner, 2026-12-18: "a setup file in Programs"):** `host.exe` in My Computer ▸ Programs ▸ Thrust Issues, next to the game's `play.exe`, at `/programs/thrust-issues/host.exe` ([0020](0020-games-folders.md)); first built as Programs ▸ Thrust Issues Host. It opens a setup box in the desktop's dialog style: what the app does, how to open an unsigned app once on each system, and Mac, Windows and Cancel. Mac and Windows download from the newest GitHub release, whose files always have the same names (`thrust-issues-host-mac.dmg`, `thrust-issues-host-windows.exe`), so the site's links never change.

### Where the code lives

- `host/`: the Tauri app, with its own `package.json`, so installing the site (and Netlify's builds) never downloads Tauri or needs Rust.
  - `src-tauri/src/room.rs`: the relay, with its tests.
  - `src-tauri/src/main.rs`: the switch's work. Starts the relay on a free port on `127.0.0.1`, has the tunnel opened, and shows the room's name and link.
  - `src-tauri/src/tunnel.rs`: starts `cloudflared`, reads the tunnel's address from its output, and waits until Cloudflare's DNS knows it.
  - `ui/`: the window (`index.html`, `style.css`, `app.js`) and the game's font.
  - `cloudflared.ts`: fetches `cloudflared` for each platform and checks it.
  - `messages.json`: an example of every message, in both directions. The relay's tests and the site's tests both read it, so the two sides can't drift apart.
- `src/game/thrust/net.ts`: the game's side: the message types and their checks; connect, send, receive. A dropped connection shows "The room is closed", and Fly knocks again.
- The rest of the game's side, as it grew: `together.ts` (what the games say to each other, and smoothing the others' ships), `colours.ts` (a colour from a name), `arenas.ts` (the maps), `Lobby.tsx` (the lobby's pictures and the score table), `fight.ts` (shots, hits and the score), `packages.ts` (the boxes and what they give).
- `package.json` at the top gets one script: `npm run host`.

## Decision, part 2: who you are

### The Multiplayer screen: the room, and your name

- **Multiplayer is always open** on the title. It leads to one screen with two fields: **Room name** and **Your name** (owner, 2026-12-18).
- **From a link,** the room's name is already filled in, and the cursor is on the name.
- **Enter joins, only when both are there.** Otherwise nothing happens. Up and Down move between the fields; Esc goes back.
- **The name:** up to 10 characters (letters, digits, spaces, and a few signs that Press Start 2P has), shown in capitals. Remembered in `localStorage` (`finestre.thrust-issues.name`).
- **Once in, that is your name** for as long as you stay. To change it, leave the room and join again.
- **On phones:** two real text fields, so the phone's keyboard comes up; Fly joins.

### The colour, made from the name

- **Nobody picks a colour** (owner, 2026-12-18: "the colour of the ship is designed by your name"). The room makes a hue from the name, so the same name starts from the same colour in any room.
- **Never too dark or too pale to see:** only the hue varies. Every colour is in one of two shades, each with a set lightness and strength, a light one and a deeper, stronger one (`src/game/thrust/colours.ts`, in OKLCH, where equal steps look equal to the eye).
- **Never the same as anyone else's:** the room moves a new hue round the wheel until it stands apart from the ones taken: 60° while there is room, then less as the room fills. Only then do the two brightnesses help: with twelve in, hues close on the wheel are given different brightnesses. (Tried with two players, a purple and a lavender came out, too alike: the brightnesses now wait for a crowded room.)
- **Only the body changes** (already decided in [0009](0009-game-gravity-flyer.md)): the blue cockpit and the black edge stay.
- **Single player keeps the grey ship.**

### Telling who is who

- **Every ship flies with its player's name under it,** yours too (owner, 2026-12-18: "I want to be able to see who's who, not just by the colour, but by reading the name"). In the ship's colour, on a black tag, in the 3×5 letters the gate numbers use.
- **On the minimap,** each ship is a dot in its colour; yours stays white.
- **In the lobby,** each name is in its colour, next to its ship.

## Decision, part 3: the maps

### Made new for every fight

The ten tracks are made for racing. A dogfight map is made on the spot (`src/game/thrust/arenas.ts`), from five things (owner, 2026-12-18: "every map, every game is different"):

- **A type:** Battlefield, or Dogfight (below; Dogfight was called Open until stage 6 took that word for maps with no wall anywhere).
- **A style:** one of the ten themes, with its look and its physics (water is floaty, ice slides, space has no grip). The style shapes the map too: another style, another map.
  - **Night Shift is buildings** (owner, 2026-12-18: "the night shift should be square… it's buildings"): its maps are blocky, every wall straight and every corner square. Its rock comes in blocks of 4 tiles, and room is measured in squares instead of circles. The other nine are rounded rock.
- **How many players:** the map grows with them past four. Four or fewer get the map for four, with fewer pads (owner, 2026-12-18: "four and below, it should be like four, just with less players").
- **Edges** (stage 6): Closed, rock all round; or Open, no wall anywhere, every side joining the opposite one.
- **A number,** picked at random by the captain's game.

The same five always give the same map, so the captain's game only sends them (the players are the round's), and every game builds the map itself, in a fraction of a second. It is never sent over the network.

### Two types

- **Battlefield:** winding halls with rock between, places to hide and go round, "about finding the others and killing the others".
- **Dogfight:** one great hall with a few rocks in it, for a fast fight in the open.

More types can be added later.

### How a map is made

1. **Rock from noise:** smooth noise over the map (a finer pattern for Battlefield, a broader one for Dogfight); where it is above a level, there is rock. A border of rock all round (on a closed map; an open one has none, stage 6).
2. **Only what is wide stays:** the air keeps only the places where a circle of the map's width fits, and only the biggest piece of those that hangs together. The air is what those circles cover; everything else, narrow passages and pockets, is rock again. If that hall takes up too little of the map (under 30% for Battlefield, 40% for Dogfight), the next pattern is tried.
3. **Pads, spread out:** a pad can stand on a floor with room above it, or anywhere in the hall on a ledge of its own. The first is placed where the number says; each next one as far as possible from those already placed; then each in turn moves to wherever is farthest from all the others, twice over.
4. **A ledge never narrows anything:** round each ledge a ring of air of the map's width is cleared, so the passages round it stay as wide as the rest.

### Big, and wide everywhere

The owner's rules (2026-12-18), which the tests check on every type, 2 to 12 players and a dozen numbers, in a rounded style and in Night Shift:

- **Big:** "the map cannot be a small map… otherwise we're going to eat each other really fast". About 20 screens for four players or fewer, about 50 for twelve.
- **Wide everywhere:** "the space to navigate has to be quite wide". Every bit of air is inside a circle 7 tiles across (112 pixels) for Battlefield, 9 (144 pixels) for Dogfight; in Night Shift, a square as wide. The ship is 13 pixels long.
- **Night Shift is square:** its walls run straight more than twice as far, on average, as a rounded style's before they step.
- **One hall:** from every pad, every other can be reached with that much room round the ship.
- **With open edges, all of that the short way round:** room, the hall and the distance between pads are measured across the joins too; the joins themselves run through the most open air the map has; no pad is within 5 tiles of one.
- **Nobody starts on anyone else's screen:** no two pads closer than 320 pixels, a screen's width. Measured over 80 numbers for every size, the closest two were 336 pixels apart (closed maps, before stage 6; open maps are measured the short way round, and the tests check both).
- **A pad for every player,** on rock, with air above it.
- **The same five things give the same map;** another number, style or edges gives another.

### Being born somewhere fair

- **One pad per player,** in arrival order, which is also where they come back after being shot or crashing, and where they refuel.
- **No gates, turrets or doors.**

### The lobby: players on the left, the map on the right

As approved from mock-ups (owner, 2026-12-18):

- **Left: who is in,** with room for twelve: each player's ship and name in their colour, the captain marked, free places shown.
- **Right, for the captain to choose** (everyone sees it):
  - **Type,** between two chevrons: Left and Right switch between Battlefield and Dogfight.
  - **Style,** between two chevrons: Left and Right go through the ten.
  - **Edges** (stage 6), between two chevrons: Closed or Open.
  - **A picture of the style:** a wide piece of that world, at half size, to show what it looks like; as wide as the map.
  - **The map,** whole, just made, each pad in its player's colour. It is made again whenever the type, the style, the edges, the number or the number of players changes.
  - **Regenerate map:** another map with the same type and style.
  - **Fight!** starts it.
- **Keys:** Up and Down move through the five; Left and Right change Type, Style and Edges; Enter regenerates or starts. On a phone: Up, Down and Fly, which also steps Type, Style and Edges on.
- **Everyone sees it** (owner, 2026-12-18: "everyone should see the style, and everyone should see the map… so we can choose… on a conversation"): the others see Type, Style, Edges, the style's picture and the map as the captain changes them, without the chevrons and the two buttons. Checked in a room with a second player on 2026-12-18.
- **As built:** the captain's game picks a random number on its own, and says its pick (type, style, edges, number) to everyone whenever it changes or someone arrives; the map in everyone's lobby is made from it, for everyone in the room, so they all see the one the fight will be on. The style's picture is taken just above the first pad of the first cave, in that style. Both pictures are 112 game pixels wide, so the lobby fits the game's normal window. Fight! sends the pick in the round's start; every game makes the same map for those in the round, and each player starts on the pad of their place in arrival order (`startRace(cave, pad)`). Until stage 4, a fight ends when everyone has gone back to the lobby or the captain ends it.
- **`?arenas`,** a gallery like `?themes` (`/programs/thrust-issues?arenas`): every style with both types, whole, each pad marked in a colour of its own, for the owner to review. Buttons made them for 2 to 12 players, and from another number. Taken out on 2026-12-18, with `?themes` (owner: "those are just pages… we will regenerate them, but differently"); the generator and its tests stay.

## Decision, part 4: flying together

Fights are played as rounds (owner, 2026-12-18: "the moment you say start, we all join the game… whoever joins meanwhile waits until the game is over… then we start over with whoever is there"):

- **A round:** everyone in the room when the captain starts it flies it, on the map picked in the lobby. No cheats in a round.
- **Waiting:** whoever arrives during a round waits in the lobby and flies the next one.
- **Going back:** Esc goes back to the lobby at any time (the others are told).
- **The end:** someone reaches 10 kills (stage 4), everyone has gone back to the lobby, or the captain ends it from the lobby.
- **One word for each thing** (the check of 2026-12-18): on the screen it is a **fight** ("End the fight", "A fight is on"), and a **map**; "round" is only the room's word for it (`Round`, `start`, `end`), and the code's for the phase.
- **The relay runs rounds** without knowing what is flown: only the captain can start or end one, each has a number, and it ends by itself when everyone flying it has left the room.
- **First flown in the caves** (owner, 2026-12-18: "fly together in a cave", until the maps of part 3 existed): the captain picked one of the ten caves and everyone raced it on their own clock, the times shown in the lobby. The dogfight lobby (stage 3) replaced it; racing together waits for a race mode ("Later"). What was left of it in the code went in the check of 2026-12-18.

As already planned in [0009](0009-game-gravity-flyer.md):

- **Each game decides where its own ship is,** with the same physics as single player, and sends it about 20 times a second: position, angle, pushing or not, crashed or not (and, since stage 4, just born or not).
- **Other ships are drawn a tenth of a second late,** smoothly between the last two positions heard, so they don't jump. If a message is late, they wait where they were last heard: they aren't guessed ahead (the first plan had them carry on in a straight line).
- **Ships pass through each other,** for now.
- **A crash** is as in single player: 1.4 s later the ship is back on its own pad.
- **Born safe** (owner, 2026-12-18: "2 or 3 seconds of invincibility once you're born… being blinking"): for 3 s after coming out on its pad, at the start of a fight and after every death, nothing can down a ship, and it blinks, on every screen. Its own game says so in its position notes (`p`), and ignores any hit meanwhile (`BORN_SAFE` in `together.ts`). It can still crash into rock, which costs a death as usual.
- **A clean take-off:** the ship can't turn until it is 8 pixels off its pad (0009, "Handling"), so Up with Left or Right held at the start doesn't tip it back into the pad.
- **No pausing,** since the others keep flying. Esc opens a small menu: back to the lobby, or leave the room.
  - **As built:** Esc goes straight back to the lobby (Esc there leaves the room), with no menu in between. And a fight still pauses the way single player does when the window loses the keyboard (another window clicked): this ship stands still and the screen dims, while the others fly on and can still shoot it. Left for the owner to decide (2026-12-18): question 5 below.
- **Someone arriving mid-round** waits in the lobby for the next one, since the map was made for the players at the start.
- **Someone leaving** disappears from the map.
- **The traffic:** 12 players × 20 messages a second, each a few dozen bytes. Any home connection can carry it.

Phones work as in single player, with the gamepad.

## Built so far (2026-12-16 to 18: the room and the host app)

A log of the first days, kept as it was; the stages below say what was built after.

Steps 1, 4 (in the caves) and 5 are built; steps 2 and 3 are not:

- **Rounds in the caves** (part 4), tried end to end: three players in one room (two browser tabs and a third arriving mid-round, who waited and flew the next round), a scripted player through the Cloudflare tunnel whose finishing time reached the lobby, and both ways a round ends. On a phone held sideways, the name screen, Fly and the lobby's buttons work.
- **What is drawn of the others:** their ships with a name tag (white letters, 3×5 pixels, like the gate numbers; colours come with step 2) and an orange dot each on the minimap. All start on the cave's first pad, so tags overlap until take-off. A ship not heard from for a second, or gone back to the lobby, isn't drawn. Others aren't guessed ahead when a message is late: they wait where they were.
- **The download:** `.github/workflows/host.yml` builds on GitHub when a `host-v…` tag is pushed (the tag must match the app's version), one `.dmg` for every Mac (Apple chips and Intel, `cloudflared` joined with `lipo`) and a Windows installer, and puts them on a release. A release build for Apple chips was made here (21 MB `.dmg`, ad-hoc signed); the Windows and universal builds run only on GitHub, so the first tag is their first try.
- **A second look at the code** found, and these were fixed: the lobby's keys did nothing after the name screen until a click; a dropped "round started/ended" could leave a player in the wrong round (the room's own messages are now never dropped, and rounds are numbered); a captain who arrived mid-round couldn't know who had finished (finished and gone-back players now say so again every 2 s); a player gone back to the lobby stayed in the cave as a frozen ship; anyone could change the cave the lobby showed; a connection could sit before its first message without a time limit; an unwanted `cloudflared` could be left running.

- **Works:** the app's switch opens the room, `cloudflared` comes up inside the bundle, and the game joins the app's relay (tried on this computer with `?room=localhost:PORT`): name screen, then the lobby with the player, the captain and the count. The relay's tests (`npm --prefix host test`) and the game's (`src/game/thrust/net.test.ts`) pass.
- **Cloudflare broken for two days.** On 2026-12-16 Cloudflare handed out quick tunnels whose addresses never appeared in its DNS, not even on its own name servers ([cloudflare/cloudflared#1838](https://github.com/cloudflare/cloudflared/issues/1838), opened that day). So:
  - **Tried again the same evening:** still none. A request sent straight to Cloudflare's edge, past DNS, got error 1016 ("Origin DNS error"): the tunnel was connected, but Cloudflare never made the address that points at it. Cloudflare had said nothing on the issue or its status page.
  - **The app doesn't show a link until it works:** after the tunnel connects, it asks Cloudflare's public DNS (1.1.1.1, over HTTPS) every 2 s, for up to 40 s. Never the computer's own DNS: an early "no such name" can be remembered for half an hour.
  - **If the address never appears,** it asks for a fresh tunnel, three tries in all, then switches off and says to try again in a few minutes.
- **Not the VPN:** the owner's VPN was on (traffic leaving from a VPN data centre), but with it off, on a plain mobile connection, the tunnels failed the same way.
- **Fallbacks tried, and set aside (owner: "wait for Cloudflare"):** both need no account and run over `ssh`, and both worked at once, WebSocket included.
  - **localhost.run:** a random address (`….app.lhr.life`), but slow that evening (3 to 5 s to connect), and it said its free tier was busy and deliberately slowing tunnels.
  - **Pinggy:** fast (under a second), but each tunnel ends after 60 minutes, and its address carries the host's home IP (`…-203-0-113-7.run.pinggy-free.link`, with the IP in place of these example digits), so every link would show it.
- **Through the tunnel, on 2026-12-18:** Cloudflare's quick tunnels worked again (the address was in DNS within 9 s). With the app's switch on, the link came up in about 20 s, and two browser tabs joined through it: both saw each other in the lobby, the app counted "2 in the room", and when the captain left, the other player became captain. When the app quit, the remaining player saw "The room is closed" a few seconds later. Still to try: two different machines, as the step asks (in "Later").
- **Fixed on the way:** the name field jumped while typing (it now keeps what is typed and shows capitals; the name joins in capitals); Copy did nothing; Copy showed while the room was closed.

## Stages

Approved by the owner on 2026-12-18. The room, the host app and its download are built (see "Built so far"). Then:

1. **Join, colours and names.** (Built, 2026-12-18. The lobby already has the approved layout, with the cave on the right where type and style will go.) The Multiplayer screen with the room's name and your name; twelve players; colours made from names; a name under every ship; the app's room name field and moving switch. Flown in the caves, as built, until stage 3.
2. **The map generator.** (Built, 2026-12-18.) Type × style × players × number, with its tests, and `?arenas` to review every combination. Nothing changes in the game yet.
3. **The dogfight lobby.** (Built, 2026-12-18.) Players on the left, type, style and map on the right; the fight starts with everyone on their own pad of the map. It replaces the cave lobby: rounds are fights now, and racing together waits for a race mode.
4. **The fight.** (Built, 2026-12-18, from the approved mock-ups.) Shots hit ships; one hit is enough, for now. A ship shot down goes back to its pad. Kills are counted, and so are deaths, by any cause (shot, or crashed into rock), shown as information, not taken off the score. The first to 10 kills wins, and the lobby shows everyone's kills and deaths.
   - **How:** each game sends its shots (where they leave the nose, and how fast) as it fires them; every game flies everyone's shots with the same physics. The game being hit decides it was hit, and says by whom. The captain's game keeps the score, says it to everyone, and ends the fight at 10. Shots in the shooter's colour.
   - **How hard:** moderate. The shooting already exists; what is new is sending shots, deciding hits and keeping one score everyone agrees on.
   - **As built** (`src/game/thrust/fight.ts`): every game keeps, for each player, the list of who downed them (0 for a crash), and each player's game says its own list whole when it is downed and every 2 s after. The score is worked out from those lists by every game the same way, so nobody's can drift, even when a message is lost; the captain's game doesn't need to say it. A down's burst shows where that ship was last seen. Shots are 2 pixels in the shooter's colour on a black edge; at the top, "First to 10", the leader and you (or the one behind, if you lead); at the bottom, your kills and deaths. Shot down, the screen dims and says by whom until you are back on your pad. At 10, the fight stops for everyone, the winner and the score stay 5 s, and the captain's game ends it; the lobby keeps the last fight's kills and deaths (K, D) until the next starts. A fight still ends, too, when everyone has gone back to the lobby.
5. **Packages.** (Built, 2026-12-18, from the approved mock-ups; icons: the swirl, the shield, the two arrows, and the lightning bolt for Beam.) Small squares with an icon, here and there on the map, at random. Fly into one, and for 10 seconds (to start with; tuned one by one later), with a timer on the screen:
   - **Spiral:** a rotating gun (owner, 2026-12-18, with a picture of a spiral): 12 barrels round the ship, like the numbers on a clock, each firing a continuous stream, machine-gun style, one shot right after the other; and all of them turning together, so the streams curl out from you like the arms of a spiral. It fires by itself (as Gravitation's did).
   - **Beam** (added by the owner, 2026-12-18): one barrel, straight ahead, firing a continuous stream. Its icon is the lightning bolt.
   - **Therapy:** a shield, as the single-player cheat: nothing can hurt you.
   - **Reverse:** everyone else's Left and Right swap; you keep yours.
   - **How:** the captain's game decides where and when packages appear and says so; the first to touch one gets it, which the captain's game confirms, so two can't take the same. Spiral's shots are shots like any other; Therapy is the shield the game already has; Reverse is said to everyone, and each game swaps its own keys.
   - **How hard:** moderate, about as much as stage 4. The icons are new pixel art, to approve first. A continuous stream is many shots: the plan was to send Spiral's 12 streams as one note per volley, not one per shot, so the room isn't flooded; as built, nothing is sent at all (below).
   - **As built** (`src/game/thrust/packages.ts`): the captain's game puts a box in open air every 5 s, while there are fewer than one for every two players (two at least), and says the boxes and the last gifts every 2 s and whenever they change. A ship that flies within 11 pixels of a box asks for it; the captain's game gives it to the first to ask. Spiral (12 barrels, a volley at every step of the game, turning under a quarter of a turn a second) and Beam (one barrel, a shot at every step) fly straight, unpulled by gravity, and stop at rock; nobody sends them: every game makes them from where it sees that ship, and the game that is hit decides, as with any shot. Therapy is the shield, and nothing hits it; Reverse swaps everyone else's Left and Right, and the top of their screen says whose it is. Each lasts 10 s, with a timer under the fuel gauge.
   - **Ropes, not sprays** (owner, 2026-12-18, after playing: "almost a rope… like a laser that curves", as Gravitation's laser, a line while you hold steady that only fans out as you turn): first built as a volley every 3 steps, which read as a spray. Now each barrel fires at every step, faster (Spiral 220 px/s, Beam 360), and the Spiral turns half as fast, so each stream is a line of shots that touch, curving as the gun turns.
6. **Map types: Dogfight or Battlefield, closed or open.** (Built, 2026-12-18, from the approved mock-ups.) The types are renamed: **Dogfight** (very open, few obstacles; it was Open) and **Battlefield** (more rock, more places to hide). And a second choice, **Edges**: **Closed**, with rock all round as now, or **Open**: fly off one side and come back in from the other.
   - **Open on all four sides** (owner, after the first mock-ups, which kept top and bottom closed: "I would like to have an open map on all sides, left, right, top, and bottom"). Fall off the bottom and you come in at the top.
   - **You see where the joins are** (owner: "a little marker that says you're crossing… it's the same mark as the goal, so… a different colour, less prominent, or half opaque"; of three options, "marker 1"): a dotted white line, half see-through, along each join. Not yellow, so nobody takes it for a gate.
   - **How:** the generator makes maps that join up at the sides (its noise can already repeat sideways). The game then has to wrap everything round: the ship, shots, other ships (smoothed the short way across the join), packages, the camera and the picture (drawn twice across the join), and the minimap.
   - **How hard:** the hardest of the three: it touches the physics and the drawing everywhere a position is used. (The first plan kept top and bottom closed; the owner wanted them open, and so they are.)
   - **As built:**
     - **The map** (`arenas.ts`): its noise repeats both ways, so the rock carries on round every side; room and the hall are measured across the joins; then the map is turned so the joins go through the column and the row with the most room, and seldom cut rock. A map that wraps says so (`wraps`), and the game builds it so that past one side is the other (`cellAt`), the rock's wobble and edges joining up too.
     - **Flying:** after every step the ship, its bullets, the sparks and everyone's shots are brought back inside the map (`inside`, `cave.ts`). Anything measured between two things (a hit, a box reached, another ship smoothed between two positions) is measured the short way round (`apart`).
     - **Drawing:** the camera never stops at an edge; the map is drawn once more past each join on screen (up to four times at a corner), with everything on it. The world behind never jumps at a join: sideways each layer goes round a whole number of times in the map's width, and up and down it slides to the middle of the map and back; snow, embers and the like drift the same way, and so do the things that move behind (fish, rain, hover cars, beacons). Rock decor hanging over a join carries on on the other side, and the strata of Overgrown and Dry Spell repeat across the map. The minimap, and the map in the lobby, show the map once, without walls.
     - **Not seamless, and left so:** Night Shift's lit windows are 6 pixels apart, which doesn't always go into the map's width, so where a join cuts a building a window can be cut short. The joins go through open air, so it is rare.
     - **The lobby** has the third choice, Edges; the bottom bar says Open for an open map ("Bedrock · Battlefield · Open"). A pick from an older page, without edges, is closed.
     - **Tried** with the tests (a ship flying off one side and in at the other, a hit across a join, another ship smoothed across one, every map checked both ways) and in a room with two scripted players: the lobby, a fight starting next to a join, and a corner with both joins on screen.
   - **Done ahead:** the rename (Open is Dogfight, on screen and in the code) went in with the check of 2026-12-18, so that "Open" never means two things.
7. **Later:** hit points, so a ship takes more than one hit.

Stages 4 to 6 were approved as a plan; each was shown as mock-ups first and built once those were approved.

## After the review (2026-12-21)

- **Heavy Metal's fight maps are square,** as its caves are drawn. Which maps are blocky came from a list of its own (only Night Shift), while the drawing went by the theme's square walls, so Heavy Metal's round rock was drawn as staircases. Both now go by the theme (`walls: 'square'`).
- **Therapy, the package, is the shield and nothing more.** It also kept the tank full, as the single-player cheat does; it no longer does. The cheat still does: there, an empty tank would leave the ship lying where it fell for good.

## Questions for the owner

Answered on 2026-12-16: the framework was left to this record (Tauri, above); the app is unsigned, for Windows and Mac; phones play but don't host.

1. ~~**Players:** 8 at most?~~ 12 (owner, 2026-12-18).
2. ~~**The captain:** the first to arrive, or whoever runs the room?~~ The first to arrive, as built (approved with the record, 2026-12-18).
3. ~~**How a fight ends** (stage 4): first to a number of kills, or a time limit?~~ First to 10 kills; deaths are counted too, as information (owner, 2026-12-18).
4. ~~**The app's name,** and where it lives on the site.~~ Thrust Issues Host, as a setup file in Programs (owner, 2026-12-18).
5. **Esc and pausing in a fight** (part 4): Esc goes straight back to the lobby, with no menu; and the fight pauses for whoever's window loses the keyboard, while the others fly on. Keep it so, or add the menu and never pause?

## Later

- **A race mode:** the tracks' gates with several ships. The rounds flown in the caves (part 4) are its start.
- **More types of map.**
- **A Players setting in the host app,** 2 to 12.
- **Linux:** Tauri and `cloudflared` both run there, if anyone asks.
- **Two machines on different connections** in one room, through the tunnel: so far tried from one computer.
- **Releases besides the host app's:** the site's download links point at GitHub's newest release (the first, `host-v0.1.0`, went out on 2026-12-18). If the repository ever has releases of its own besides the host app's, "newest" may stop being the host app's.

## Consequences

- **Easier:** anyone can host; there is no server for the owner to keep running; the game itself updates for everyone at once with the site.
- **Harder:** a second program to build, release and look after (the app); a first-open warning on both systems, since it is unsigned; the room depends on Cloudflare keeping quick tunnels free.
- **Changes elsewhere:** this replaces 0009's "Multiplayer: where it would run" (the Hetzner room server) and the 4-letter room code in its "Later". The Hetzner machine stays a fallback.
