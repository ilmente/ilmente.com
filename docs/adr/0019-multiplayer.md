# 0019. Multiplayer: rooms anyone can host

- **Status:** Proposed (being built step by step: see "Built so far")
- **Date:** 2026-12-16

## Context

Thrust Issues ([0009](0009-game-gravity-flyer.md)) shows Multiplayer on its title, greyed out. On 2026-12-13 the plan was a room server on the owner's Hetzner machine, switched on for game nights.

On 2026-12-16 the owner changed it:

- **Anyone can host, not only the owner.** A small, visual app for Windows and Mac that anyone downloads from the site and runs: a switch turns it on, it goes green, and there is a link to copy. "One and done." Whoever has the repository can start the same app with npm.
- **Cloudflare tunnelling** makes the laptop reachable, and gives **a link that is the room.** Whoever has the link clicks it and is in.
- **Players say who they are** (a name) before playing, and each ship has its own colour.
- **Maps for dogfights are generated, not hand-made.** The ten tracks are made for racing, and are not good for dogfights. A dogfight map comes from a template: pick one of the ten themes and a layout (open space, fast, labyrinth). It is sized for the number of players, and their start pads are spread out evenly. Every theme and layout can be seen beforehand.
- **Six to eight players** at most.
- **Dogfight first**, everyone against everyone. A race mode comes later.
- **In order:** the room and everyone in it first, then names, then maps. Shooting and scores come after that.

This record is the plan. Each part is decided by the owner before it is built, as usual.

## How a game night goes

1. **The host starts a room.** They open the app ("Host" for now: the name is the owner's call), or run `npm run host` in the repository, which opens the same app. They flip its switch: it starts the room server on the laptop, opens a Cloudflare tunnel to it, turns green, and shows the link with a Copy button and how many are in the room.
2. **The host shares the link,** in any chat. It looks like `https://ilmente.com/programs/thrust-issues?room=cedar-ocean-violet-lamp`.
3. **A player clicks it.** The desktop opens with Thrust Issues, straight on the name screen. A name typed once is remembered.
4. **The lobby.** Everyone in the room with their name and colour. The captain (see below) picks a theme and a layout and sees the map. The others see it too.
5. **The captain starts.** Everyone is born on their own pad of the same map, and flies.
6. **The host flips the switch off** (or closes the app), and the room is gone. The link stops working.

## Decision, part 1: the room

### The tunnel, and the link

- **Cloudflare quick tunnels** (`cloudflared tunnel --url http://localhost:PORT`):
  - Free, and **no Cloudflare account** is needed. The owner's earlier rule (no new bills, no new accounts) still holds.
  - Each tunnel gets a random address, four words joined by hyphens, on `trycloudflare.com`. It changes every time the room starts.
  - WebSockets go through. Cloudflare limits a quick tunnel to 200 requests at once, but a WebSocket is one long request per player, so eight players are far from it.
  - Cloudflare says quick tunnels are for testing, with no promise of uptime. That fits game nights. If it ever stops working, the same server runs behind a named tunnel (needs an account) or on the Hetzner machine, unchanged.
- **The room's name is the tunnel's four words.** The link is the site's game address with `?room=` and those words.
  - **Why the site, and not the tunnel itself:** the game stays on ilmente.com, in its window on the desktop. The host app doesn't need to carry a copy of the game, so it doesn't go stale every time the game changes.
  - **Safety:** the game only ever connects to `wss://<words>.trycloudflare.com`, with the words checked against a strict pattern. A link can't point it at any other server. During development, `?room=localhost:8787` connects to a local server, and only when the site itself is on localhost.
- **The laptop exposes nothing.** The room server listens on `127.0.0.1` only; `cloudflared` is the one thing that reaches it. So no firewall prompt on Windows or Mac, and players never see the host's address (Cloudflare is in between).

### The server knows nothing about the game

The room server is a relay: it keeps the list of who is in the room and passes messages between them. It doesn't know about caves, ships or scores.

- **Why:** it stays tiny, and it almost never changes. The host app then only needs a new version when the room itself changes, not when the game does. All the game is in the site, which updates for everyone at once.
- **What it does:**
  - Lets people in, up to 8 (`MAX_PLAYERS`, one number to change). The ninth hears that the room is full.
  - Keeps each player's name and colour, so two players can't have the same colour (it gives the first free one) and two names get a number added.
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

- **Tauri, with the relay in Rust.** Writing the relay "once" in TypeScript wouldn't save anything: the site and the server talk across the network either way, so what they share is the shape of the messages, not code. The relay is about 200 lines. In exchange, the app is the smallest, uses each system's own web view (WebKit on Mac, WebView2 on Windows 10 and 11), and Tauri's build for Windows and Mac on GitHub Actions is well trodden. `cloudflared` goes in as a sidecar, which Tauri supports as a built-in feature.
- **One window, in the game's look** (owner, 2026-12-16, after a first plain draft: "put the shape or the colour scheme somewhere to remind it that that's the thing"): the game's dithered sunset behind, its ship, its name in Press Start 2P, "Room server" under it. 560×460.
  - **A switch,** square like the game's pixels. Off is grey. Switched on, it is striped while the tunnel comes up, and says what it is waiting for; then it turns green.
  - **The link,** whole, in a box, in plain type so it can be read, and selectable, to copy by hand. Copy beside it (through the app, since the web view's own clipboard didn't work).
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
- **Where to find it on the site (owner, 2026-12-18: "a setup file in Programs"):** My Computer ▸ Programs ▸ Thrust Issues Host, next to the game, at `/programs/thrust-issues-host`. It opens a setup box in the desktop's dialog style: what the app does, how to open an unsigned app once on each system, and Mac, Windows and Cancel. Mac and Windows download from the newest GitHub release, whose files always have the same names (`thrust-issues-host-mac.dmg`, `thrust-issues-host-windows.exe`), so the site's links never change.

### Where the code lives

- `host/`: the Tauri app, with its own `package.json`, so installing the site (and Netlify's builds) never downloads Tauri or needs Rust.
  - `src/room.rs`: the relay, with its tests.
  - `src/main.rs`: the switch's work. Starts the relay on a free port on `127.0.0.1`, starts `cloudflared`, reads the tunnel's address from its output, and shows it.
  - `ui/`: the window (`index.html`, `style.css`, `app.js`) and the game's font.
  - `cloudflared.ts`: fetches `cloudflared` for each platform and checks it.
  - `messages.json`: an example of every message, in both directions. The relay's tests and the site's tests both read it, so the two sides can't drift apart.
- `src/game/net.ts`: the game's side: the message types and their checks; connect, send, receive. A dropped connection shows "The room is closed", and Fly knocks again.
- `package.json` at the top gets one script: `npm run host`.

## Decision, part 2: who you are

### The name

- **Typed on a name screen** in the game's look, before the lobby, with a blinking cursor. Enter goes on.
- **Up to 10 characters:** letters, digits, spaces, and a few signs that Press Start 2P has. Shown in capitals, like the rest of the game.
- **Remembered** in `localStorage` (`finestre.thrust-issues.name`), so the next time the screen is already filled in.
- **On phones:** a real text field under the game's lettering, so the phone's keyboard comes up.
- **In flight:** a small tag over every other ship, in that ship's colour. Your own ship has none. A ship off the screen shows as a small arrow on the edge in its colour, like the gate tag does now.

### The colour

- **Only the body changes** (already decided in [0009](0009-game-gravity-flyer.md)): the blue cockpit and the black edge stay.
- **Eight colours,** one per player. The server gives the first free one; in the lobby, Left and Right change it to another free one.
- **Picked on a test page first:** `?ships` shows every candidate colour on every theme, at game size, so the owner can pick eight that stand out on all ten worlds (the grey of today's ship is close to Heavy Metal's rock, for instance). The grey stays as one of them.

## Decision, part 3: the maps

### Generated from a template

A dogfight map is made from four things:

- **A theme:** one of the ten, with its look and its physics (water is floaty, ice slides, space has no grip). A map's own upside-down gravity stays a racing thing; not in arenas, for now.
- **A layout:** what shape the cave is (below).
- **How many players:** the map grows with them, so there is about the same room per ship.
- **A seed:** a number, so the same four things always give the same map.

The captain's game picks the seed. Only these four things travel over the network (a few bytes), and every game builds the same map from them. So the generator must give exactly the same map on every machine: its own random numbers from the seed, never `Math.random`. A test checks it.

### Three layouts to start

The owner named them:

- **Open space:** one big hall with floating rocks and islands to fly round and hide behind. Like Long Distance, without the gates.
- **Fast:** loops round big rocks, for speed: figure eights and ring roads, like Taking It Slow and Cold Feet.
- **Labyrinth:** a maze from the seed (the `maze` that Baggage and Closure use), with corridors wide enough to turn round in and a few clearings to fight in.

Each is built from the same parts as the tracks (`Sketch` in `sketch.ts`: rooms, rock, boulders, peaks, tunnels, mazes). More layouts come later.

### Being born somewhere fair

- **One pad per player,** which is also where they come back after a crash and where they refuel.
- **Spread out evenly:** the pads are picked among the flat spots the ship can reach, each as far as possible from the others. A test checks that no two are too close, for every layout and number of players.
- **No gates, turrets or doors** in arenas, for now.

### Checked like the tracks

The tracks' tests ([0009](0009-game-gravity-flyer.md)) run on generated maps too, for every theme, every layout, 2 to 8 players and a hundred seeds:

- every pad can be reached from every other, with room round the ship;
- there is always rock in sight (2% of the screen, two quarters in nine places out of ten);
- the pads are spread out;
- the same inputs give the same map.

The helpers move out of `tracks.test.ts` into one place both tests use.

### Seeing them all

- **In the lobby:** the map, drawn big, the way the minimap is (`paintMinimap`), with each player's pad in their colour. The captain changes theme and layout with the keys and sees it change; a key rolls a new seed.
- **A gallery,** `?arenas`, like `?themes`: every theme with every layout, side by side, for the owner to review.

## Decision, part 4: flying together (no shooting yet)

**Built first in the caves** (owner, 2026-12-18: "fly together in a cave", until the maps of part 3 exist), and as rounds (owner: "the moment you say start, we all join the game… whoever joins meanwhile waits until the game is over… then we start over with whoever is there"):

- **The lobby:** the captain picks one of the ten caves with Up/Down (everyone sees which) and starts the round with Enter, or Fly on a phone. Every cave is open here, whatever single player has unlocked.
- **A round:** everyone in the room when it starts flies it, each on their own clock, which starts at their own take-off, through the gates as in single player. Turrets and doors are each player's own. No cheats in a round. Best times in single player aren't touched.
- **Waiting:** whoever arrives during a round waits in the lobby, which shows who is still flying, and flies the next one.
- **Finishing:** the time shows over the cave until the round ends. Esc goes back to the lobby at any time (the others are told, so the round doesn't wait).
- **The end:** 3 s after nobody is flying any more (everyone finished, went back, or left), or when the captain ends it from the lobby. Everyone goes back to the lobby, which shows the round's times.
- **The relay runs rounds** without knowing what is flown: only the captain can start or end one, each has a number, and it ends by itself when everyone flying it has left the room.

The plan below stays for the arenas:

As already planned in [0009](0009-game-gravity-flyer.md):

- **Each game decides where its own ship is,** with the same physics as single player, and sends it about 20 times a second: position, speed, angle, pushing or not, crashed or not.
- **Other ships are drawn a tenth of a second late,** smoothly between the last two positions heard, so they don't jump. If a message is late, they carry on in a straight line for a moment.
- **Ships pass through each other,** for now.
- **A crash** is as in single player: 1.4 s later the ship is back on its own pad.
- **No pausing,** since the others keep flying. Esc opens a small menu: back to the lobby, or leave the room.
- **Someone arriving mid-round** waits in the lobby for the next one, since the map was made for the players at the start.
- **Someone leaving** disappears from the map.
- **The traffic:** 8 players × 20 messages a second, each a few dozen bytes. Any home connection can carry it.

Phones work as in single player, with the gamepad.

## Built so far (2026-12-18)

Steps 1, 4 (in the caves) and 5 are built; steps 2 and 3 are not:

- **Rounds in the caves** (part 4), tried end to end: three players in one room (two browser tabs and a third arriving mid-round, who waited and flew the next round), a scripted player through the Cloudflare tunnel whose finishing time reached the lobby, and both ways a round ends. On a phone held sideways, the name screen, Fly and the lobby's buttons work.
- **What is drawn of the others:** their ships with a name tag (white letters, 3×5 pixels, like the gate numbers; colours come with step 2) and an orange dot each on the minimap. All start on the cave's first pad, so tags overlap until take-off. A ship not heard from for a second, or gone back to the lobby, isn't drawn. Others aren't guessed ahead when a message is late: they wait where they were.
- **The download:** `.github/workflows/host.yml` builds on GitHub when a `host-v…` tag is pushed (the tag must match the app's version), one `.dmg` for every Mac (Apple chips and Intel, `cloudflared` joined with `lipo`) and a Windows installer, and puts them on a release. A release build for Apple chips was made here (21 MB `.dmg`, ad-hoc signed); the Windows and universal builds run only on GitHub, so the first tag is their first try.
- **A second look at the code** found, and these were fixed: the lobby's keys did nothing after the name screen until a click; a dropped "round started/ended" could leave a player in the wrong round (the room's own messages are now never dropped, and rounds are numbered); a captain who arrived mid-round couldn't know who had finished (finished and gone-back players now say so again every 2 s); a player gone back to the lobby stayed in the cave as a frozen ship; anyone could change the cave the lobby showed; a connection could sit before its first message without a time limit; an unwanted `cloudflared` could be left running.

- **Works:** the app's switch opens the room, `cloudflared` comes up inside the bundle, and the game joins the app's relay (tried on this computer with `?room=localhost:PORT`): name screen, then the lobby with the player, the captain and the count. The relay's tests (`npm --prefix host test`) and the game's (`src/game/net.test.ts`) pass.
- **Cloudflare broken for two days.** On 2026-12-16 Cloudflare handed out quick tunnels whose addresses never appeared in its DNS, not even on its own name servers ([cloudflare/cloudflared#1838](https://github.com/cloudflare/cloudflared/issues/1838), opened that day). So:
  - **Tried again the same evening:** still none. A request sent straight to Cloudflare's edge, past DNS, got error 1016 ("Origin DNS error"): the tunnel was connected, but Cloudflare never made the address that points at it. Cloudflare had said nothing on the issue or its status page.
  - **The app doesn't show a link until it works:** after the tunnel connects, it asks Cloudflare's public DNS (1.1.1.1, over HTTPS) every 2 s, for up to 40 s. Never the computer's own DNS: an early "no such name" can be remembered for half an hour.
  - **If the address never appears,** it asks for a fresh tunnel, three tries in all, then switches off and says to try again in a few minutes.
- **Not the VPN:** the owner's VPN was on (traffic leaving from a VPN data centre), but with it off, on a plain mobile connection, the tunnels failed the same way.
- **Fallbacks tried, and set aside (owner: "wait for Cloudflare"):** both need no account and run over `ssh`, and both worked at once, WebSocket included.
  - **localhost.run:** a random address (`….app.lhr.life`), but slow that evening (3 to 5 s to connect), and it said its free tier was busy and deliberately slowing tunnels.
  - **Pinggy:** fast (under a second), but each tunnel ends after 60 minutes, and its address carries the host's home IP (`…-203-0-113-7.run.pinggy-free.link`, with the IP in place of these example digits), so every link would show it.
- **Through the tunnel, on 2026-12-18:** Cloudflare's quick tunnels worked again (the address was in DNS within 9 s). With the app's switch on, the link came up in about 20 s, and two browser tabs joined through it: both saw each other in the lobby, the app counted "2 in the room", and when the captain left, the other player became captain. When the app quit, the remaining player saw "The room is closed" a few seconds later. Still to try: two different machines, as the step asks.
- **Fixed on the way:** the name field jumped while typing (it now keeps what is typed and shows capitals; the name joins in capitals); Copy did nothing; Copy showed while the room was closed.

## Steps

Each step ends with something the owner can try, and is approved before the next begins.

1. **The room.** (Built.) The host app with its relay, its switch and its link, started with `npm run host`; `?room=` in the game; the name screen and a lobby listing who is in. Done when the owner flips the switch, sends the link, and two machines see each other in the lobby.
2. **The colours.** `?ships`, the owner picks eight, the lobby shows them and lets players change.
3. **The maps.** The generator with the three layouts, its tests, and `?arenas` for the owner to review.
4. **Flying together.** (Built in the caves, as rounds; the arenas wait for step 3.) Captain picks theme and layout, sees the map, starts; everyone flies on it with name tags.
5. **The download.** (Built; the first release waits for a tag.) GitHub Actions builds the app for Mac and Windows, and the site links to it.

Step 5 can come earlier, any time after step 1.

## Questions for the owner

Answered on 2026-12-16: the framework was left to this record (Tauri, above); the app is unsigned, for Windows and Mac; phones play but don't host.

1. **Players:** 8 at most?
2. **The captain:** the first to arrive picks theme and layout and starts the round. Or should it be whoever runs the room?
3. ~~**The app's name,** and where it lives on the site.~~ Thrust Issues Host, as a setup file in Programs (owner, 2026-12-18).

## Later

- **Shooting and scores:** who decides a hit (the shooter's game or the target's), first to N kills, rounds.
- **A race mode:** the tracks' gates with several ships.
- **More layouts.**
- **Linux:** Tauri and `cloudflared` both run there, if anyone asks.

## Consequences

- **Easier:** anyone can host; there is no server for the owner to keep running; the game itself updates for everyone at once with the site.
- **Harder:** a second program to build, release and look after (the app); a first-open warning on both systems, since it is unsigned; the room depends on Cloudflare keeping quick tunnels free.
- **Changes elsewhere:** once approved, this replaces 0009's "Multiplayer: where it would run" (the Hetzner room server) and the 4-letter room code in its "Later". The Hetzner machine stays a fallback.
