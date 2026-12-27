# 0021. The Tape Deck: a music player, and the songs it plays

- **Status:** Accepted (look and storage chosen by the owner, 2026-12-27)
- **Date:** 2026-12-27

## Context

The owner wants to put music of their own on the site, and to play it in a program that looks like the players of the late 90s: "an equalizer, old style, and then the controls", and "fancy colors". The songs live in a Music folder in My Computer, and are already loaded when the program opens, as its playlist.

## Decision

### The player

- **A program in Programs**, `tape-deck.exe`, at `/programs/tape-deck`, and in Start › Programs. It is on its own there: only games have a folder each ([0020](0020-games-folders.md)).
- **The name is Tape Deck**, the one [0012](0012-humour.md) had kept for a music player since 2026-12-12.
- **Three panels in one window:** the controls, a ten-band equaliser, and the playlist. EQ and PL show and hide the last two.
- **The look is "Gunmetal"**, the owner's pick of four that were drawn: dark blue metal, black displays lit green. Its colours are tokens (`--c-deck-*`), all from the 256, and its font is the games' pixel font. This is the second place with a look of its own, after the games ([0013](0013-one-design-system.md)), and only inside its window: the title bar and everything around it stay the desktop's. The drawing is ours, and no other player is named or copied ([0007](0007-styling-vanilla-css-and-original-assets.md)).
- **The playlist is called Playlist.** It first had a name of its own, Conscience Mirror, which the owner took out the same day: "only use playlist".
- **The balance locks at the centre** when dragged close to it (owner, 2026-12-27: "a sensitive area in the bar to lock"), within about an eighth of the way to either side. The keys still move it one step at a time, so they can leave the centre.
- **It really works.** The songs go through ten filters of the browser's own Web Audio, and the bars show what comes out of them. It starts flat: a song sounds as it was recorded until someone moves something.
- **Nothing plays by itself.** Opening the program loads the list and waits. Opening a song in Music plays it, since that is a press; a link to a song plays if the browser allows it, and otherwise waits with the song in.
- **It plays on while minimized**, and stops when its window closes or the machine shuts down.

### The songs

- **MP3s in `static/music`, in plain Git** (owner, 2026-12-27: "I'll use simple git"), marked binary in `.gitattributes`. Netlify serves them, in parts, so a listener can skip ahead without downloading the rest.
- **The folder is the playlist.** The build reads each file (`src/build/songs.ts`): the name gives the order and the title (`01 Title.mp3`), the file's own first bytes give its length, bit rate and channels. Adding a song is adding a file. A name cannot hold `?`, `#` or `%`, which an address cannot carry; the build stops and says so.
- **Music**, at `/music`, shows them as files. A song has no window of its own: its address is the player's, with the song in it (`/programs/tape-deck?song=title`).
- **The songs are under CC BY-NC-ND 4.0** (owner, 2026-12-27), not the repository's MIT: anyone may share them unchanged, with credit, and not for money. `static/music/LICENSE` says so, and `LICENSE` leaves them out.
- **Whose they are.** Recordings from 2005 of the owner's band, Conscience Mirror (Istona, before its singer left). Descriptions and the licence credit the band, and the licence names its four members (owner, 2026-12-27: "credit the band").
- **readme.txt and license.txt in Music** (owner, 2026-12-27) open in Notepad: the band's story, with a joke or two as asked, and the licence. Their texts are `README.md` and `LICENSE` in `static/music`, so whoever finds the songs on GitHub reads the same. They share the Music page, like the files in Documents.
- **The first song** is "Starting to live again" (2026-12-27).

## Options considered

- **Git LFS**: the songs stay out of the history, but it needs installing, a setting on Netlify, and every build counts against a monthly download limit. Worth it for hundreds of megabytes, not for a dozen songs.
- **All rights reserved** for the songs: people could listen on the site and nothing more.
- **Three other looks**: the desktop's own grey and teal, a violet one with mirrored bars, and a walnut hi-fi.
- **Each song in a window of its own**, as files usually are here: several songs could then play over each other.

## Consequences

- A new song is a new file, and nothing else to edit.
- Songs stay in the Git history for good, also when replaced: every clone carries every version.
- Every play uses the host's monthly traffic, a few megabytes each time.
- The repository's licence (MIT) covers everything in it but the songs. The first one was in the public repository for a few hours before it had a licence of its own.
