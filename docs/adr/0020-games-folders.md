# 0020. Games: a folder each, and the game straight from the menu

- **Status:** Accepted (approved by the owner, 2026-12-18)
- **Date:** 2026-12-18

## Context

Programs held the games as two icons, and their cheat codes lived apart, in Documents › Cheat codes ([0017](0017-my-computer-c-drive.md), [0018](0018-game-super-ale.md)). Thrust Issues is getting a second program, the room app for multiplayer ([0019](0019-multiplayer.md)), and the owner wants to add more per game later: its art, and a page presenting it.

The owner (2026-12-18):

- "For each and every game, we have everything in one place": the game, its cheat codes, and for Thrust Issues the multiplayer host.
- The menu stays as it was: "you just have directly the icon and you click and the game starts. As simple as 1, 2, 3."
- In the folders, files are named as files: "if the files have an extension, all the files should have an extension", so `play.exe` and `host.exe`.
- "The foldering doesn't have to be one-on-one": the game's address stays the same.

## Decision

- **A folder for each game** in My Computer › Programs: `Thrust Issues` and `Super Ale`.
- **What a game's folder holds**, every file with an extension:
  - `play.exe`: the game. The same name in every game's folder.
  - `cheat-codes.txt`: its cheat codes, each a link that opens the game with it. Moved here from Documents › Cheat codes, which is gone.
  - `host.exe`, in Thrust Issues' only: the setup box for the room app, with its Mac and Windows downloads.
  - Later, whatever else is the game's own: its art, a page about it.
- **The Start menu doesn't follow the folders.** Start › Programs lists the games themselves, by name, and one click starts one. The folders are for looking round; the menu is for playing.
- **A file's name and a program's name are two things.** In its folder the game is `play.exe`. In its window's title, on the taskbar and in the Start menu it is still "Thrust Issues" (`file` and `name` on a node in `src/os/fs.ts`).
- **Addresses: everything of a game sits under the game's own address.**
  - `/programs/thrust-issues` still starts the game, the way a web folder's address opens its index page. Links to the game, the cheat codes' links and a room's link (`?room=…`) work as before.
  - `/programs/thrust-issues/cheat-codes.txt` and `/programs/thrust-issues/host.exe` are its other files.
  - `/programs/thrust-issues/files` is the folder's own window.
  - The same for `/programs/super-ale`.
- **Pages:** each game keeps its own pre-built page. The folders and their other files share the Programs page, like the files in Documents (`/programs/*` in `static/_redirects`; a game's own page is served first).
- **Old addresses:** `/documents/cheat-codes/…` redirects to the new files.

## Options considered

- **Folders in the Start menu too** (Programs › Thrust Issues › its three files). Built first, and rejected by the owner: two clicks more to play, and the menu filled with things that aren't games.
- **The folder at the game's address, the game at `…/play.exe`.** The addresses would match the folders exactly, but every link to a game already out there, and every room link, would open a folder instead of the game.
- **A separate Games folder next to Programs.** Not needed: Programs holds nothing but the games.

## Consequences

- **Easier:** everything about a game is found in one place, and a new file for a game (art, a page) has an obvious home and address.
- **Harder:** a node now has two names, and code that shows one has to pick the right one (`fileName` for a folder's icons and for Properties, `name` everywhere else).
- **To keep in mind:** a new program inside a game's folder needs a name ending in `.exe`, and a new game needs its folder, its `play.exe` and its place in the menu (`programs()` lists every game by itself).

## Addendum: a program that is no game (2026-12-27)

- **The Tape Deck** ([0021](0021-tape-deck.md)) sits in Programs beside the games' folders, as `tape-deck.exe`, with no folder of its own: it is one file. Start › Programs lists it with the games, by name, so Programs no longer holds only games.
