# 0018. Game: Super Ale, a platformer about software

- **Status:** Accepted (every record approved by the owner, 2026-12-16)
- **Date:** 2026-12-13, updated 2026-12-20

## Context

The owner wants a second game on the desktop: _Super Ale, the adventures of a software architect_. It is a side-scrolling platformer in the style of the 8-bit classics, with only three levels, and it is full of puns about software engineering: languages that fight, frontend against backend, the platform wars, web services, production against engineering, and marketing as an enemy to face. It can have dialogue and short scenes, not only running and jumping.

## Decision

- **An original game in the platformer genre:**
  - The genre's mechanics (run, jump, stomp, hit blocks from below, collect, reach the end), with our own name, art, levels, characters and text.
  - It is not a copy of any existing game. No character, sprite, level, tune or line from one ([0007](0007-styling-vanilla-css-and-original-assets.md)). The one wink at that game is the uncle's first name on the title screen (see "Every conversation written again"); the dark land's lines parody the fantasy books ([0007](0007-styling-vanilla-css-and-original-assets.md)).
- **Built like Thrust Issues** ([0009](0009-game-gravity-flyer.md)):
  - Plain TypeScript and `<canvas>`, 320×200, fixed steps of 1/60 s, no game engine.
  - Press Start 2P and the game's tokens. The sideways-phone gamepad.
  - Every line of text in `copy.ts`; the lines that rotate are dealt by `deck()` ([0012](0012-humour.md)).
  - Loaded only when its window opens.
- **URL:** `/programs/super-ale`. Opened from Programs in the Start menu and from My Computer ▸ Programs. No desktop icon, like Thrust Issues.
- **No sound,** like the rest of the site.

  > Superseded below ("Sound effects", 2026-12-20): the game has sound effects now. The rest of the site is still silent.

## The genre, translated

| Platformer staple | Here                                                                           |
| ----------------- | ------------------------------------------------------------------------------ |
| Coins             | Story points                                                                   |
| Question blocks   | `TODO` blocks: hit one and it becomes `DONE`, or `WONTFIX` if empty            |
| Grow power-up     | Moka pot: Junior becomes Senior (taller, takes one extra hit)                  |
| Invincibility     | Debugging: a Principal's breakpoints (was `sudo`, gone since 2026-12-19)       |
| Pipes             | CI pipelines: some lead to a hidden room, some are "stuck at 99%"              |
| Pits              | `null`                                                                         |
| Checkpoint        | Talking to QA: "Steps to reproduce: saved." (proposed; was `git commit`)       |
| Lives             | LinkedIn connections: 3,000 to start, 1,000 lost per death, a 1kup gives 1,000 |
| Timer             | The sprint                                                                     |
| Level end         | A feature flag you raise                                                       |

> Superseded by the dated sections below. As built: **Make It Better** (Code Town; ends at the AI), **One Checkbox** (Stack Valley: ice, jungle, hell; ends at Kubernetes, then Legal), **Not on a Friday** (Release City: a building's floors, then the roof; ends at the red button).

## The three levels

1. **Works on My Machine** (the language wars). A short opening scene, then the basics.
   - **Node:** the small basic walker, with a huge `node_modules` backpack. The others shove him around.
   - **Python:** the academic diva. She floats, throws papers, and will not fight anyone badly indented.
   - **PHP:** the old dude with a cane. Slow, and he gets back up after a stomp.
   - **Java:** the business pro with a briefcase. Slow to start, then he charges. Three stomps, because everything about him is verbose.
2. **The Client Is Always Right-Aligned** (frontend against backend, platforms, web services). The surface is the frontend: pastel, everything 3 pixels off, a block that cannot be centred. A pipeline leads down to the backend: grey, unstyled, holding everything up.
   - **iOS:** a walled garden that takes 30% of your story points on contact.
   - **Android:** stomp it and it fragments into three smaller ones, of different sizes.
   - **Web:** runs everywhere, slowly, behind a cookie banner you jump on to dismiss.
   - **SOAP, REST and GraphQL:** a giant armoured envelope; one lying down, RESTing; one that takes exactly the item it asked for.
3. **Deploy on Friday** (production against engineering).
   - **Product:** "Quick question" shortens the sprint, and the feature flag moves further away, once.
   - **Marketing, the boss:** announces platforms that are "coming soon" (they vanish when you land on them) and throws buzzwords. Each hit makes it pivot.
   - **Ending:** you press Deploy.

## Scenes and dialogue

- A short text scene before each level, and one after the boss.
- A one-line card the first time each enemy appears.
- Rotating one-liners on a stomp, a death or a pick-up.

## Look (2026-12-13)

The owner picked from three looks and three heroes drawn as a scene:

- **Hero A, the hoodie:** teal hoodie, glasses, brown hair. Not picked: B, shirt and lanyard; C, cap and tee.
- **Look A, blue sky,** but "less Mario only and more architecture context" (owner). So the world is built from an architect's things, not from the genre's:

  | Genre piece | Drawn as                                              |
  | ----------- | ----------------------------------------------------- |
  | Ground      | Server racks with status lights, under a raised floor |
  | Bricks      | Orange shipping containers                            |
  | `TODO`      | A yellow sticky note with an empty checkbox           |
  | Pipe        | A steel pipeline with three stage lights on its rim   |
  | Platform    | A database cylinder                                   |
  | Backdrop    | Architecture diagrams: boxes, arrows, a database      |
  | Level end   | The feature flag: a toggle switch on a pole           |

  > Superseded below: each scenery has its own ground and blocks (level 1's are clay bricks), pipelines are green, and level 1's flag is a green triangle with a tick, not its end.

- **Backdrop A1, blue sky** (owner, 2026-12-13): pale diagrams, and clouds holding a small server ("the cloud"). Not picked: A2, blueprint paper with a grid and the diagrams in white line.
- Not picked: B, arcade sunset (Thrust Issues' colours); C, Doors 95 (grey bevels on teal).
- The four languages are first drafts: one design each, to be refined when they are built.

## Lives: LinkedIn connections (2026-12-13)

The owner's idea: lives are LinkedIn connections.

- He starts with 3,000. Every death costs 1,000.
- A **1kup** gives 1,000: a blue contact card with a person on it and a yellow plus. It is our own drawing, not LinkedIn's mark ([0007](0007-styling-vanilla-css-and-original-assets.md) keeps that for the shortcut to the owner's profile).
- At 0 it is game over: "0 connections. Your network has left the chat. You are now open to work."
- The count is the first thing in the score line. Built, with the test room.
- **How many, and where** (owner, 2026-12-13, after finding lives too easy to come by): a 1kup can be hidden in a sticky note that looks like any other. Hit from below, the note is ticked and the mark jumps out, already his. Level 1 has two: the first in plain sight, over the long pit, and the second hidden in the note over Java's head near the end. In levels 2 and 3 the number and the hiding depend on how hard each turns out.

## Scenography: three places that look nothing alike (2026-12-13)

The owner expects the three levels to be very different in design, and liked the mock screens of all three.

|               | 1. Works on My Machine              | 2. The Client Is Always Right-Aligned                                                         | 3. Deploy on Friday                                           |
| ------------- | ----------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Place         | A tidy server room under a blue sky | Above: the frontend. Below: the backend                                                       | Production, Friday evening, a city at dusk                    |
| Sky           | Blue, with "the cloud"              | Pastel pink and lavender, a loading spinner                                                   | A dithered sunset going dark, towers with lit windows         |
| Ground        | Server racks, all green lights      | Above: white UI cards, each a few pixels off. Below: plain grey boxes                         | Server racks with red lights, some on fire                    |
| Backdrop      | Architecture diagrams               | Above: browser windows. Below: a black wall of green code, pipes, cables                      | Marketing's billboard with a hockey-stick chart               |
| Things to use | Containers, a database, a pipeline  | Above: a button that will not sit on its centre line. Below: database stacks, a message queue | A bar chart as stairs; "coming soon" platforms, outlines only |
| Ends with     | The feature flag                    | The feature flag, after coming back up                                                        | The red Deploy button                                         |

> Superseded by the dated sections below. As built: **Make It Better** (Code Town; ends at the AI), **One Checkbox** (Stack Valley: ice, jungle, hell; ends at Kubernetes, then Legal), **Not on a Friday** (Release City: a building's floors, then the roof; ends at the red button).

Level 2 is two sceneries, so it is about as much drawing as the other two together.

## Screenplay (2026-12-13)

First draft, liked by the owner. The exact lines live in `copy.ts` once built.

- **Level 1**
  - Opening: "Monday, 09:00. Ticket SUPER-1: Make it work. Acceptance criteria: see title."
  - Hero: "It works on my machine." Narrator: "Then we ship your machine."
  - Node: "I'm single-threaded. Bully me one at a time."
  - Python: "I don't fight. I publish. Also, your indentation offends me."
  - PHP: "I was running the web before you were a pull request."
  - Java: "AbstractGreetingFactoryBean says hello. Please wait while I warm up."
  - Flag: "Feature on. For 1% of users."
- **Level 2**
  - Opening: "The design is final. File: design_v7_final_FINAL2."
  - Frontend voice: "Can you move it three pixels left? No, my left."
  - iOS: "Welcome to the garden. That will be 30%."
  - Android: "Works on my phone. Which of the 24,000 is yours?"
  - Web: "We value your privacy. Accept all 1,204 partners?"
  - Going down: "Below this line, nobody has ever seen a font."
  - REST: "I am stateless. I do not remember you. Zzz."
  - SOAP: "Open envelope, open body, open greeting: hi. Close greeting, close body…"
  - GraphQL: "I asked only for your story points. Nothing else. Hand them over."
  - Backend voice: "It returned 200. The body says error."
  - Flag: "Centred. Nobody touch anything."
- **Level 3**
  - Opening: "Friday, 16:55. What could go wrong?"
  - Product: "Quick question. Small change. Just the whole thing." Later: "We moved the goal. It's more of a journey now."
  - Marketing: "We already announced it. It is AI-powered. What is it?"
  - Each hit, a pivot: "We are a platform now." "We are a community now." "We are a newsletter now."
  - Ending, on Deploy: "It works in production. Nobody knows why."
  - Credits: "No engineers were harmed. Several were paged."

### QA and Security (2026-12-13)

The owner asked for both in the story: QA as a defeated hero, Security as a conservative old wise man. Neither is an enemy. They are the two people who were right all along.

- **QA, the defeated hero**
  - Who: the hero of an earlier game. A faded cape, a dented shield, a medal nobody remembers giving him. He found every bug and was thanked with "won't fix".
  - What he does: he sits beside the dangers he once reported. Talking to him is the checkpoint (it replaces `git commit` in the table above): "Steps to reproduce: saved."
  - Level 1, by the first pit: "I reported that pit. They closed it: works as designed."
  - Level 1, later: "I used to jump like you. Then I read the backlog."
  - Level 2, above: "It is three pixels off. I have said so in eleven tickets."
  - Level 2, below: "Nobody tests down here. I come for the quiet."
  - Level 3, by a burning rack: "I said not on a Friday. It is in the ticket. Nobody reads the ticket."
  - Ending, after Deploy works: he stands up. "It works? …I'll write the test anyway." Then, under the credits: "Reopened."
- **Security, the conservative old wise man**
  - Who: a long white beard, a robe, a staff with a padlock on top. He speaks slowly and his first answer is always no.
  - What he does: he keeps the gates, and he is the one who hands over `sudo`, unwillingly. Every warning he gives comes true a few steps later.
  - Level 1: "The safest system is one that is switched off. Consider it."
  - Giving `sudo`: "With sudo comes a form. Fill in the form."
  - Level 2, at the pipeline down: "The password needs sixteen characters, a rune and a regret."
  - Level 2, above: "Trust nothing that comes from the client."
  - Level 3, before the Deploy button: "Have you done the threat model? …It is Friday. I will allow it. I have logged that I allowed it."
  - Ending: "I told no one I told you so. It is in the log."

## Subtitle (2026-12-13; superseded 2026-12-16)

> The title now has one line: "His uncle Mario fixed pipes. He fixes pipelines." (see "Every conversation written again").

**"Italian, again. Engineer, this time. Hipster, regrettably."** Under it on the title screen: **"His uncles Mario and Luigi fix pipes. He fixes pipelines, and calls it architecture."**

- How it got there: "The adventures of a software architect", then the owner's "Still Italian. A hipster engineer, this time." with "His cousin Mario fixes pipes. He fixes pipelines.", then the owner asked for uncles, both of them, and a funnier first line; he took these two from a list of suggestions.
- The second one is set on two lines, broken after "pipes." (owner, 2026-12-13).
- The owner wanted his nationality in it, and a wink at the genre's two famous Italians as relatives.
- The wink is two first names and a trade, in one line of text. Nothing else of that game is used, and nothing else will be: no drawing, no surname, no other character, creature, object, level, tune or line.
- This, the hero's looks and Berlin (Release Island, where the owner lives) are the only things from the owner's life in the game, at his request ([0012](0012-humour.md)). None of them is joked about.
- 2026-12-14: the second sentence was dropped in the morning and put back in the evening, on its own line.

## Humour

The game jokes about technologies, platforms and departments, as characters. The rules are in [0012](0012-humour.md)'s addendum: affectionate, never about real people, and nothing from the owner's biography even though the hero has his name.

## Code

- Thrust Issues' own files move to `src/game/thrust/`.
- The new game goes in `src/game/super/`.
- What both games use (the touch buttons, the stage) stays in `src/game/`.
- Levels are written as text, one character per 16-pixel tile, like the caves.
- A test proves every level can be finished: every jump on the way to its end is within the hero's reach.

## The engine and a test room (2026-12-13)

Step 3 of the build order: running and jumping, in one room called `localhost`. No enemies, no dialogue and no real level yet.

- **Code:** `src/game/super/`. Each part is a separate file:
  - `art.ts`: the hero's pixels and the painters for the ground, the blocks, pipelines, the flag and the backdrop.
  - `level.ts`: a level from text. `rooms.ts`: the test room.
  - Later: `actors.ts` the enemies, `map.ts` the map's rules, `atlas.ts` the map's pictures.
  - `hero.ts`: walking, jumping and bumping. `play.ts`: story points, notes, pits, the flag.
  - `render.ts`: a frame on a 320×200 canvas. `SuperAle.tsx`: the window.
- **Shared with Thrust Issues:** `src/game/stage.ts` now holds what both windows do (keeping the keyboard, fitting the picture, the phone's full screen, `formatTime`). The phone's gamepad takes each game's own button names.
- **Not moved yet:** Thrust Issues' own files are still in `src/game/`, not `src/game/thrust/`. (Moved in the code review of 2026-12-21; what both games use stays in `src/game/`: `frame.ts` for the step, the picture's size and the clock, `stage.ts` for the window, `Touch.tsx` for the buttons.)
- **Physics:** fixed steps of 1/60 s.
  - He walks at 110 px/s. Gravity is 900 px/s² and a jump starts at 312 px/s: just over three tiles up, a little over four across.
  - Letting go of jump early cuts it short. A jump still works 0.08 s after walking off an edge, and 0.1 s before landing.
  - His solid part is 10×14 pixels inside the 16×16 picture.
- **Rules so far:**
  - A sticky note hit from below is ticked: one story point. A coin is one too.
  - Falling into a pit (`null`) costs a second and 1,000 connections: he comes back at the start with what he had. The clock keeps running.
  - Touching the feature flag switches it on and ends the room.
- **On screen:** the score sits in the sky, because the racks are too busy to read on. The hero's own picture is the program's icon; a test keeps them the same. The desktop's palette gained one colour for his skin (`p`, `#ffcc99`).
- **Tests:** the physics and rules, and a walker that finishes the test room by going right and jumping at every wall and pit, without falling once.

## Enemies, items, QA, Security and dialogue (2026-12-13)

Step 4 of the build order, in a longer `localhost` room that is a first draft of level 1.

- **Code:** `actors.ts` is how each enemy behaves; `play.ts` holds the rules around them. The lines are in `copy.ts` (`superAle.talk`, `superAle.remark`).
- **Touching an enemy:**
  - Landing on it from above is a stomp, and he bounces.
  - Anything else hurts: a Senior becomes a Junior and blinks, safe, for 1.5 s. A Junior dies.
- **The four languages:**
  - **Node** walks at 24 px/s and turns at walls and edges. One stomp.
  - **Python** floats round the spot she started at and throws a paper every 2.5 s at a hero within 110 pixels. Papers fly straight at where he was. (At first they flew level, over the head of anyone walking.) One stomp.
  - **PHP** walks at 12 px/s. A stomp knocks him flat for 4 s, harmless; then he gets back up. He always does: stomps never get rid of him, only sudo. (First he went after a second stomp, but the bounce from the first one landed it by accident.)
  - **Java** waits until the hero is within 96 pixels, warms up for 1.2 s (three dots over his head), then charges at 95 px/s. Each stomp sends him back to warming up; the third is the last.
- **Rubber duck:** makes a Senior: eight pixels taller, and the next hit only makes him a Junior again.
- **QA** saves the place: after a death he comes back beside QA, not at the start.
- **Security** hands over `sudo`: 5 s (it was 8 until level 1 was laid out: 8 carried him through Java's arena untouched) in which nothing hurts him and every enemy he touches is gone. Four sparks go round him meanwhile.
- **Death** is the same from a pit or an enemy: 1,000 connections, a second's wait, back at the saved place as a Junior.
- **Dialogue:**
  - A box across the top, under the score, so nobody stands behind it. The speaker's name in yellow.
  - The game and its clock wait while it is open. Space, Enter or the phone's Jump reads on, and the press that closes it is not a jump.
  - Each level can open with one. Each enemy introduces itself once, the first time the hero is within 104 pixels. QA and Security speak when touched, once.
- **Remarks:** a line at the right of the score for two seconds after a stomp, a hit, a death, a duck, sudo, a 1kup or a save. Dealt by `deck()`, so they rotate ([0012](0012-humour.md)).
- **Tests:** each enemy's behaviour, stomps and hits, the duck, QA's save, sudo, dialogue reading and introductions. The walker now crosses the room's ground with nobody in it.

Not built yet: story points that come out of notes, breaking containers, the sprint as a timer, Node being shoved by the others, the frontend, backend and production sceneries.

## Review of the cast (2026-12-13)

The owner played the draft room and found the enemies hard to tell apart, whatever they said. What changed:

- **Labels:** a small plate over every head, in a 3×5 pixel alphabet (`tiny.ts`): red for enemies, green for friends.
- **The languages look like their logos** ([0007](0007-styling-vanilla-css-and-original-assets.md)): Node a green hexagon (still carrying `node_modules`), Python a blue and a yellow snake, PHP a lavender oval with "php" on it and a cane, Java a blue cup steaming red, with a tie.
- **The hero looks like the owner:** bald, bearded, in glasses. The teal hoodie stays. The icon follows.
- **Connections:** LinkedIn's mark and the count, top left. The 1kup is the same mark, floating in the level. (My own blue contact card went.)
- **The moka pot** makes a Senior, not the rubber duck (owner: "an espresso cup, or a moka machine"). A pot, not a cup, so it is never taken for Java. Coffee is allowed again ([0012](0012-humour.md)).
- **The feature flag is a flag:** on a pole, grey and low with OFF on it; switched on it is green, says ON and flies from the top. The toggle switch did not read as a flag.
- **Conversations are close-ups:** the level gives way to the two of them drawn four times bigger (the same sprites, no new drawings), the other one top right, the hero bottom left, each with a name plate; the hero's shows his connections. The words go in a box along the bottom.
  - Enter reads on; Delete (Backspace on a Mac) goes back a line. On a phone, Jump reads on.
  - Space and the arrows do nothing in a dialogue (owner, 2026-12-13: "the arrows can make me miss"). They are held while walking, so one that opened mid-stride lost its first line. Right and Left were tried first, then Space; Space is jump, so it went the same way (owner, 2026-12-13).
  - The score line hides meanwhile.

## Second review (2026-12-13)

- **Dying shows why.** He hops up and drops off the screen upside down, the level dims, and a line says what cost him the connections, then "-1,000 LinkedIn connections". The wait before he comes back went from 1 s to 2.5 s, to leave time to read it. It replaces the short remark beside the score.
  - The reasons rotate (`superAle.died.cause`). After a first set the owner asked for funnier ones, about LinkedIn's own behaviours and types: the humble-bragger, the thought leader, the 4 a.m. grinder, the crying founder, the recruiter. For example: "You became a Thought Leader. The thought is still pending."
- **The hero:** bald, with a fuller beard, and no glasses: they did not read at this size (owner: "glasses are hard to draw, so just bald").
- **The moka pot** is the eight-sided kind: pointed lid with a knob, a waist, a wide base, an angular black handle.
- **QA** was a knight, and bigger than anyone: 24×24 where the rest are 16×16 (until 2026-12-16). A closed helmet with a faded plume (no face), plate armour, a dented shield in front, and a sword resting point down. Standing now, not sitting. In the close-up he is shown three times bigger, not four, so he still fits.
- **Node's line** was weak. Now: "Please don't hit me. I have 1,204 dependencies to feed." and "One of them just pads strings on the left. I cannot live without it."

## Level 1 at full length (2026-12-13)

Step 5 of the build order. `level1` in `rooms.ts` replaces the draft room: 186 tiles long, about half a minute at a run, 34 story points, two 1kups.

Six stretches, left to right:

1. **Warm-up:** coins, a database as a step up to the first sticky note and the story point above it, one Node, another database.
2. **The first pit,** with QA just before it. Then a container stair with the moka pot on top, PHP, and a pipeline.
3. **The long pit,** nine tiles, crossed on two floating rows of containers, with a 1kup high above the second. Node waits on the far side, over two sticky notes, throwing bugs. Then two Pythons and PHP 4.
4. **Java's arena:** a moka pot on the wall going in, and walls on both sides so he turns and comes back. QA again on the way out.
5. **The hard part:** a pit, Security with `sudo`, a database stack, another pit, Node once more, a step up to a tall pipeline with its recruiter, and PHP 4 beyond it. Security stood in stretch 3 at first; the owner moved him here, after the second QA and in place of a lone database, because this is where help is needed (2026-12-13).
6. **The last stretch:** a pit, two Nodes, Java again with containers overhead to escape to (and a 1kup above them), and a stair up to the feature flag.

- **The won screen** says "Feature on, for 1% of users."
- **QA speaks twice,** Security once (`qa1`, `qa2`, `security1`).
- **The level test** walks the ground with nobody on it, jumping at every wall and pit, and must reach the flag without one fall. It reports the column of any fall. It found one on the first layout: a single tile of floor between a database and a pit, with no room to take off. It says nothing about the enemies: whether they are fair is for playing.
- **The reach test** (added after the owner found a story point he could not get: it sat above blocks that were themselves too high to climb). It works out every floor the hero can get to from the start, by jumps of at most three tiles up and four across, and then checks that every story point, 1kup, moka pot and sticky note is within a jump of one of them, and that QA, Security and the flag stand on one. It is rough: it does not check for walls in the way.

## Third review: reading, dying, and who throws what (2026-12-13)

- **Words can be read.** The owner found the text over the level hard to read, on the title and in play.
  - Behind any words the level is dimmed with the night colour, four parts in five. It is the game's one smooth blend: a dither that dense shimmered at sizes that are not whole multiples.
  - The score has a dark band across the top, drawn in the picture, with LinkedIn's mark at its left.
- **Death waits for Enter.** He stays down, with the reason on screen, until the player presses Enter (Jump on a phone). The clock stops meanwhile. Enter does nothing for the first 0.8 s, so a key held as he died cannot skip the reason.
- **Python and Node swapped** (owner: Python first, "simple to defeat"; Node throws):
  - **Python** is the first adversary: she walks, turns at walls and edges, and one stomp does it.
  - **Node** floats where Python used to, and throws **bugs**: small red beetles, aimed at the hero, one every 2.5 s.
- **PHP is PHP 4:** a white beard under the oval, and a brown cane.
- **The recruiter** (owner's idea) lives in a pipeline. He comes up out of it, throws one **job offer** at the hero, and goes back down: 2.2 s down, 1.6 s up, 0.4 s each way.
  - He stays down while the hero is on or beside his pipeline, so nobody is ambushed standing on it.
  - A stomp sends him back down, not away: he will be in touch. Only `sudo` gets rid of him.
  - He introduces himself the first time he is fully out. There is one in each of level 1's two pipelines.
- **Lines:** Node offers its 1,204 dependencies, "each one comes with a bug". PHP 4 is "still in production somewhere". The recruiter has a six-month PHP 4 contract, fully on site.

## Level 2 (2026-12-13)

Step 6 of the build order, first half. `level2` in `rooms.ts`: The Client Is Always Right-Aligned, 186 tiles in three stretches, 41 story points.

- **More than one level:**
  - The title lists the levels: Up and Down choose, Enter starts. A level opens once the one before it is finished, and stays open (`finestre.super-ale.v1` in `localStorage`).
  - After a win, Enter goes on to the next level, and **connections carry over**. Going back to the title and starting a level from there starts at 3,000.
  - Each level has its own line when the flag goes up. Level 2's: "Centred. Nobody touch anything."
- **Sceneries.** A level is cut into stretches, each with a scenery (`zones` in the map; `SCENERY` in `art.ts`): the sky, two far layers, and how the ground and the blocks are drawn. The camera stops at the ends of the stretch the hero is in, so two sceneries are never on screen together.
  - **Server room** (level 1): as before.
  - **Frontend:** a pastel sky, loading spinners that never finish, browser windows; the ground is white cards, each with its text a little off; the blocks are pink buttons.
  - **Backend:** black, a wall of green code, a pipe along the ceiling with cables hanging off it; the ground and the blocks are plain grey boxes. Nobody has styled anything down there.
- **Pipelines you go down.** Some lead somewhere: an arrow bobs over them. Standing on one and pressing Down (S, or the phone's Down button) puts the hero on the pipeline it comes out of, saves his place there, and somebody says something. Level 2 has two: down to the backend, and back up.
- **The six new enemies:**
  - **iOS** stands in its walled garden and does not move. A stomp bounces off. Touching it costs 30% of his story points, rounded up, and leaves him alone for a moment; with none to give, it hurts.
  - **Android** walks. Stomped, it breaks into three pieces of three sizes that run off both ways, faster the smaller they are. One stomp each.
  - **Web** walks very slowly behind its cookie banner. The first stomp takes the banner off, and it walks faster; the second is the end of it.
  - **REST** sleeps. Come within 44 pixels and it runs at the hero for 2.5 s, then forgets why (stateless) and sleeps where it is. One stomp. It is cross: he broke the contract.
  - SOAP (a giant armoured envelope) and GraphQL (which flew at him and took exactly one story point) were built first and taken out the same day: see the backend's rework below.
- **The layout:**
  1. **Frontend:** Web, iOS, QA, a pit with the 1kup over it, Android, a button stair with the moka pot, Web, a pit, iOS, Android, Security, the pipeline down.
  2. **Backend:** REST, a database stack, Kafka, a pit, the third party, a moka pot, QA, REST again, two sticky notes (one hides a 1kup), Kafka again, a pit, the DevOps guy, and Kubernetes in front of the pipeline up.
  3. **Frontend again:** Android, iOS, Web, a stair up to the feature flag.
- **1kups:** one in plain sight, over the first pit; one hidden in a sticky note in the backend.
- **Lines:** Security explains the pipeline ("Stand on it and press Down") and its password, "sixteen characters, a rune and a regret". The backend greets him with "Below this line, nobody has ever seen a font."
- **Tests:** every level is now walked end to end (the walker takes the pipelines) and checked for reach, and must have lines for everyone in it. Each new enemy and the pipelines have their own tests.
- **Not built:** the button that will not sit on its centre line (the mock had it as scenery) and a queue of messages in the backend. Nothing in level 2 has been tuned by playing.

## The backend's rework: Kafka, a third party, and a boss (2026-12-13)

The owner, after seeing level 2: iOS, Android and Web are right for the frontend. In the backend, REST stays, GraphQL goes, and it should have Kafka throwing events, a third-party provider nobody can rely on, and at the end a boss on the DevOps side: Kubernetes, gone feral, guarding the way out, with a DevOps guy who is sorry about it.

- **Out:** GraphQL and SOAP. Kubernetes is the giant now.
- **Kafka** does not move. Every 1.4 s it sends an **event** along the floor towards the hero, low enough to have to be jumped. "Delivery is guaranteed at least once. Possibly twice": it takes two stomps.
- **The third-party provider** ("3rd party") runs through its moods in a fixed order that feels like none: asleep, flat out, dawdling, hopping, asleep again, flat out, hopping. Asleep, its eyes are shut and it stays put: the time to go round it. One stomp. (Its routine is a fixed list, not dice: the rules stay pure and testable.)
- **The DevOps guy** stands just before the boss. He ran one `kubectl apply`. He explains what to do, and saves the hero's place like QA does, so a death in the fight starts again beside him.
- **Kubernetes, the boss:** a blue ship's wheel, three tiles tall, in front of the pipeline up.
  - It sleeps until the hero is within 150 pixels. Then it sways from side to side and says its piece ("CrashLoopBackOff. CrashLoopBackOff.").
  - It throws **YAML** at him every 2.2 s, and every 3.6 s drops a **pod**: a small blue container that lands, walks off towards him, and is alive. One stomp each; a pod is evicted on its own after 14 s.
  - It takes **ten stomps**, from above. A row of ten pips over its head shows how many are left. Past five it is angry: YAML every 1.4 s, a pod every 2.4 s.
  - Its top is just within a jump from the floor; two blocks beside it make that easier.
  - While it lives, the pipeline behind it stays shut and has no arrow. With the tenth stomp it goes, and its pods and the YAML in the air go with it.
- **Straight to a level, for testing:** `/programs/super-ale?level=2` opened with every level unlocked for that visit and level 2 chosen. (Removed once the map made every level open: see below.)

## Level 2's cast, second pass (2026-12-13)

The owner played level 2 and found most of its enemies did not look like, or act like, what they stand for. He agreed a rework from a sheet of drawings before anything was built. This replaces what the two sections above say about iOS, Android, REST, Kafka, the third party and Kubernetes.

- **Bigger.** REST, Kafka and the third party are drawn twice the size; Kubernetes three times (`SCALE` in `actors.ts`). The owner wanted the backend harder, and its enemies to be things, not specks.
- **iOS** is a rainbow apple with a bite out of it (owner's pick over a silver one, and over a phone) that follows the hero like a salesman.
  - Any contact is a purchase: three story points, and a receipt beside the score ("Thank you for buying the dongle."). With no points left, it costs 1,000 connections like any hit.
  - Stomped, it breaks open (and that is a purchase too: a screen repair, if he can pay). Out fall the four things sold separately: a charger, a cable, a dongle and earbuds. They run off both ways, cost a story point each on contact, and go with one stomp. The breaking apart was Android's at first; it moved here, where it means something.
- **Android** is a green robot. It walks, then stops with red eyes for 0.6 s, then fires a beam along the floor for 0.8 s: as far as 168 pixels, or the first wall. Jump it. Two stomps.
- **Web** is unchanged.
- **REST** is a pair of curly brackets with a light between them: a green dash asleep, a red block awake. Its name plate carries its status: "REST 200", then "REST 409". Same behaviour.
- **Kafka** flies, in a wide slow loop, and throws an event at the hero every 1.6 s, as Node throws bugs. Three stomps, and it is hard to land on.
- **The third party** is a big orange 3. It is tired (a spinner over it: latency), then runs flat out, at up to 190 px/s where the hero manages 110, then is tired again, never for the same time twice running. It picks its direction as it sets off and keeps it. **Nothing gets rid of it,** not a stomp and not `sudo`: jump it, or get onto one of the two ledges beside it.
- **Kubernetes** has an arena the width of the screen: a two-step stair on the left, the pipeline up on the right, and the camera holds still on it while the boss is awake. Round and round:
  1. **High:** it sweeps from side to side under the ceiling and rains YAML. Only dodging helps.
  2. **Throwing:** in mid-air it throws, in turn, a **whale** (alive: it lands and hops along the floor at him; one stomp), a **failed build** (a red disc with a cross, rolling along the floor: jump it), and **SSO** (a padlock that drifts after him through anything for 7 s; it cannot be stomped, and it is an ordinary hit: the owner said no to it freezing the controls).
  3. **Pending:** it comes down beside the stair, and the next time beside the pipeline, and its name plate says so. From the top of either he can jump onto it. That is the only time a stomp counts, and it goes straight back up.
  - **Five stomps** (ten was two minutes of fight). From the third it is angry: faster rain, quicker throws, less time pending. Five pips over its head count down.
  - `sudo` does not touch it.
- **The backend's back wall is falling code:** columns of made-up characters, a bright head and a fading trail, painted every frame behind everything (`fallingCode`; a scenery can have a `live` layer). It stands still for anyone whose system asks for less motion.
- **Found by the tests:** enemies two tiles tall could not walk: the floor under them was looked for a row too high. Fixed by asking where their feet are.
- **Still to do:** Android in three sizes firing at three heights (offered, not asked for); a shortcut to the boss for testing; and tuning all of it by playing.

## Android's laser, and conversations that cost a life (2026-12-13)

The owner, playing level 2: Android's beam went "from 0 to laser" and could not be dodged, and he was dying straight after talking to someone.

- **Android builds up, then fires a bolt that travels.**
  - Its eyes glow red and grow for a full second: that is the warning, and the player finds it out by playing (the line that explained it is gone).
  - Then one bolt, at 150 px/s, aimed at wherever the hero is, on the floor or in the air. It is a streak, white at the tip.
  - The beam along the floor is gone: something that is simply there the moment it appears cannot be avoided.
- **A conversation ends safely.** While someone talks, the level is already frozen; the deaths came just after, from what was in the air or about to be fired when it began. Now, as the last line is read: everything in the air is gone, an Android that was building up goes back to walking, and nothing can hurt the hero for half a second. Half a second is time to look, not to walk through whoever was talking.
- **Nobody interrupts a jump.** An enemy's introduction waits until the hero is on the ground.
- **Still open** (owner: the close-ups are nice, but they break the flow, and he is not sure what to do about it). Options put to him: keep close-ups only for the people he walks up to (QA, Security, DevOps, the ticket) and give enemies a one-line caption that does not stop the game; or remember who he has met across deaths and levels, so each enemy speaks once ever.

## A story, a map, and every level open (2026-12-13)

Built. The owner's reasoning: the game gets hard, the backend most of all, and the point of it is the jokes about the industry. Nobody should have to beat one level to see the next.

- **Easier flying enemies, fewer stomps** (owner's rules):
  - Anything that flies (Node, Kafka) never shoots upwards. While the hero is above the spot its shot would start from, it holds fire; below it, it aims at him as before, so what it throws goes level or down. Coming down on it from above is always safe, and always a kill.
  - Kafka and Android take one stomp. Only a few things take more: Java three, Web two (the banner first), Kubernetes five.
  - This replaces what the sections above say about Kafka (three stomps) and Android (two).
- **How the game starts now:** the title, then the story, then the map. The list of levels on the title, and the locking, are gone.
- **The story:** four cards, each a picture with a line under it (`superAle.story`). Enter reads on, Esc skips to the map.
  1. Production at night, three flags hanging grey: "Behold Production, and its three mighty feature flags. All three are off."
  2. The map: "One in Code Town. One in Stack Valley. One on Release Island. Each was "nearly done" two quarters ago."
  3. The hero and a ticket: "Your mission: switch on all three. The roadmap calls it a quick win."
  4. The hero and a moka pot: "In other words: a Tuesday."
- **The map** (`map.ts` the rules, `atlas.ts` the pictures). In the manner of 16-bit overworlds, drawn from scratch: nothing of any existing game's map ([0007](0007-styling-vanilla-css-and-original-assets.md)).
  - Three places joined by dotted roads that turn at right angles. Left and Right walk him to the next place; a tap is enough, and the other arrow turns him round on the road. Enter goes in. Esc goes back to the title.
  - It is wider than the screen (548×240) and scrolls with him.
  - Under it, a dark band names the place he is at or headed for, its level, and whether its feature flag is on. Each place also has a small flag on the map: grey and low when off, green and high when on.
  - **Nothing is locked.** Any place can be entered at any time.
- **The look of the map** (owner, after five rounds of drawings):
  - **An island map** (his pick over an architecture diagram with boxes and arrows): blue sea, sand, grass, and a pipeline as the bridge to Release Island.
  - **Each place is one small scene on a base, in perspective:** seen from the front, above and a little to the left. He turned down flat drawings side by side ("just objects one next to another") twice.
  - **Code Town** (was Code Land): a wooden desk with a screen full of code, a keyboard, a mouse and a cup of coffee. Not picked: curly braces as a monument, a terminal, the languages under a `</>` sign, a laptop; then, in perspective, a town whose houses are keys, a laptop, two screens.
  - **Stack Valley** (was the Stack; he did not like the name or any drawing of it): the frontend on a pink bank (a browser, and a phone each for iOS and Android, with the game's own characters on their screens), the backend on a grey one (a rack tower, databases, Kafka, Kubernetes overhead), a stream of data between them and a pipeline across. Not picked: an iceberg, a page over a basement, a stack of pancakes, a penthouse on a bunker, clients and servers; a circuit-board city, a feature factory, a rig, a campus, a machine; two halves, the frontend on the backend's roof, a street.
  - **Release Island:** Berlin, standing on production: a row of server racks is the foundation. On it the TV tower, the Brandenburg Gate, the yellow train on its viaduct, a club, painted pieces of the Wall, a queue, and the big red Deploy button. Not picked as a foundation: a launch pad, a ship.
  - **The island is a forest,** in honour of Germany: firs in rows behind the city and on both sides of the road in, and a lake in front of the city so that nothing stands in front of it. The sea is the same blue everywhere. (A first version, at the owner's request, was post-apocalyptic: ash, dead trees, glowing puddles and a murky sea. He took it back the same day: it made Berlin look bad.)
  - **Coming soon:** Release Island's level is not built. A striped barrier stands across its road, a red plate says so, and the band says "Coming soon. Marketing has already announced it."
- **Flags are what the machine remembers.** `finestre.super-ale.v1` in `localStorage` holds the ids of the levels whose flag has been switched on. (An earlier draft kept how many levels were open; that was never released.)
- **Connections are one count for the whole game** (owner: "you start with something and then you go up and down… it's your problem"). He starts with 3,000 and takes what he has into every level, and brings back what is left, or more: after a win, and after leaving through the pause menu. Starting a level again from the pause menu keeps the count too. Game over is the one thing that gives him 3,000 again. The map's band shows the count. It lasts for the visit: it is not stored. (I had recommended 3,000 on every way in; he chose this.)
  - Known gap: a 1kup comes back each time a level is entered, so one can be collected again and again.
- **Pause.** Esc while playing: carry on, start the level again, or back to the map. Up and Down choose, Enter selects, Esc carries on. Nothing moves meanwhile.
- **After a level:** Enter goes back to the map, standing at that place, with its flag up.
- **The ending** comes when all three flags are on: a placeholder for now, the story's first card with every flag flying and "It works in production. Nobody knows why." It cannot be reached by playing until Release Island is built.
- **Straight in, for testing:** `?ending` shows the ending, which cannot be reached by playing yet. `?level=N` is gone (owner): with nothing locked, any level is a short walk away.
- **On a phone:** the gamepad has Left and Right on the map (`steer` in `Touch.tsx`), Start goes in, Back goes to the title. While playing, the Exit button is Pause; in the pause menu Up and Down choose, Start selects, Back carries on.
- **Tests:** fliers holding fire and never shooting up; one stomp for Kafka and Android and the counts of the few that take more; the map's places, roads, walking, turning round and both ends; flags switched on, counted and read back from storage.
- **Checked by hand** in the built site: the title, the four cards, skipping them, walking to all three places, Release Island refusing, entering both levels, pausing, carrying on, back to the map, a remembered flag showing green, `?ending`, and the phone's buttons on every screen. Not done by hand: finishing a level to watch its flag go up.

## Fourth review: grass, lava, and a fairer boss (2026-12-13)

The owner played levels 1 and 2 again. Built:

- **Level 1's ground is no longer server racks,** and its sky is a stronger blue (`#3399ff`). He wants the first level to feel like the classic platformers. (Grass over earth at first; clay brickwork the same day: see the fifth review.) Everything else stays: the diagrams, databases, containers and enemies. This replaces "Ground: server racks" in the tables above for level 1; the racks are still Production's ground in the story, and Release Island's foundation on the map.
- **Lava in the backend** (`~` in a level's floor): a gap filled with it. Touching its surface is a death; there is no falling in. Level 2's two backend pits are lava now. The first is wider, crossed by a rock two tiles wide in the middle of it, under Kafka. The third party turns round at its edge.
- **The boss fight:**
  - **Bug: dying in the arena left the hero off screen.** He comes back beside the DevOps guy, outside the arena, while the camera stayed on the arena because the boss was still awake. Now a boss he died fighting goes back to sleep where it started, keeping the stomps it has taken, and its whales go; the fight starts again when he walks back in. And the camera holds on the arena only while he is in it.
  - **The SSO padlock can be jumped on** (owner: "I need to be able to kill everything"). It still drifts after him through anything; landed on from above it is gone and he bounces. Touched any other way it is still a hit.
  - **Nobody shoots into the fight.** While a boss is awake, the other enemies' shots (bugs, offers, events, lasers) are dropped and what they had in the air is gone. Kafka could reach the arena's left edge before.
- **Open question for the owner:** whether "everything" includes the third party, which he asked to be unkillable earlier.
- **Tests:** lava's surface, lava only in level 2's backend, the padlock stomped and walked into, the boss asleep again after a death with its stomps kept, Kafka silent during the fight.

## Fifth review: level 1's ground, and a frontend that moves (2026-12-13)

- **Level 1, in the manner of the 8-bit classics, in our own drawing.** The owner sent two screenshots of the genre's best-known game as the feeling he is after: warm ground, green hills and bushes behind, a fist in the air on a jump.
  - **What was taken:** the idea of each, nothing of the drawing. That game's ground tile, hills, bushes, blocks, colours and green pipes are not copied, and will not be ([0007](0007-styling-vanilla-css-and-original-assets.md), and the rule at the top of this record).
  - **Ground:** clay brickwork, two staggered courses to a tile, a pale edge along the top. (It replaces the grass of a few hours earlier.)
  - **Hills are circuit boards:** green mounds with gold traces and a chip on the slope. **Bushes are cables nobody tidied,** with a plug sticking out. He asked for an idea of what those things could be here.
  - **Pipelines stay steel,** with their three stage lights: they are CI pipelines, and a green pipe is the other game's signature.
  - **The sky and its diagrams stay** (owner: "we have a custom sky").
  - **Jumping, one fist goes up** (the Junior's jump picture; the Senior's is unchanged).
- **Level 2's frontend, rebuilt** from the three drawings he approved ("mix all three"). The backend is as it was.
  - **Things that move, each a piece of user interface** (`lifts.ts`). Where each is depends only on the level's clock, so the rules stay pure. They can be landed on from above and passed through from below.
    - **A slider** (`-`): a pink thumb, two tiles wide, there and back along its track in 4 s.
    - **A scroll bar** (`:`): a thumb that goes up and down its track in 6 s. A lift.
    - **A loading spinner** (`*`): six dots, a tile wide each, going round 40 pixels from its middle in 7 s.
    - **A progress bar** (`_`): a bridge that fills in 2 s, stays full for 2.5 s, empties in 1.5 s and is gone for half a second.
  - **Treetops to walk on** (`T`), on trunks, and **checkboxes** as blocks (`x`).
  - **Scenery:** pastel hills with dots, behind the browser windows.
  - **The level is six rows taller,** and the camera follows up and down (`look` in the rules): it settles on him when he stands on something, and in the air moves only to keep him in the picture. Level 1 is unchanged by it.
  - **The layout:**
    1. A terrace with Web on it, iOS, QA, then a pit crossed on the slider, a 1kup over it.
    2. Android, two notes and a checkbox, then the scroll bar up to two treetops with story points and the moka pot. Underneath, on the ground: Web and iOS.
    3. A pit crossed on the spinner. Security, and the pipeline down.
    4. After the backend: Android, a pit crossed on the progress bar while it is full, three checkboxes over it, iOS, Web, and two terraces up to the flag.
  - **Tests.** Each moving thing has its own: carried there and back, landed on and jumped through, taken up with the camera following, dots on their circle, a bridge that empties under him. The level's walker now crosses with every slider and progress bar counted as floor and the spinner's pit filled, since it cannot wait for a platform; the reach test counts every place a platform can put him down as a floor.
  - **Not done:** nobody has played it through by hand. The timings are first guesses.

## Sixth review: no cut, no black, and the whole map (2026-12-13)

- **The backdrop stays joined to the ground.** With the camera going up and down, the hills and windows stood still while the ground sank under them, and their flat bottoms showed. Now the two far layers go up and down with the ground; sideways they still drift at a quarter and a half of its pace. The sky itself does not move.
- **A pit is open sky,** not a black box (owner: "you're sort of on a platform"). Nothing is painted in a gap in the floor: the sky shows through, all the way down. "`null`" for pits, in the table at the top, is now only a word. Lava is unchanged.
  - **And what stands behind a pit carries on down through it** (owner: otherwise the hole "looks like it's cutting the background"). Every hill and bush in a backdrop continues straight down below the ground line, deeper than any gap, so a hill seen through a hole is still a hill.
- **The story shows the whole map** on its second card: made small enough to fit above the words, with sea round it. It is the one picture in the game that is scaled by a fraction, so it is smoothed. Walking about, the map is full size and scrolls, as before.

## Level 3: Deploy on Friday, the plan (2026-12-13)

Planned with the owner in words, with the cast drawn for his review along the way, then built the same day: first a draft street, then the whole level (see "Built so far" and "The whole level" at the end of this section). Where this differs from the tables and the screenplay above (Marketing as the boss, Product shortening the sprint, the pivots), this wins.

- **The place:** Release Island: Berlin at dusk, as first mocked: the TV tower and the skyline, a little of the Wall, the Reichstag, the Brandenburg Gate, buildings.
- **No timer.** The sprint as a countdown is dropped for this level.
- **Busy, not brutal** (owner): "a lot of stuff happening, but it doesn't have to be hard. It's a game."
- **The most acrobatic level,** where every mechanic comes together: pits, pipelines or holes that things come out of, things to fly round, lava or a plain hole under a fall, and a part that climbs a long way up.
- **The feel:** very colourful, with playful things going on in the background, in the spirit of the hand-drawn platformers of the mid-90s (he named one). The spirit only: none of its art, characters, levels or ideas ([0007](0007-styling-vanilla-css-and-original-assets.md)).

### The story

The owner's point: a release should not happen on a Friday afternoon, and the biggest escalations start because somebody in the business has a hunch and everyone follows. But if it is released, it is released properly.

1. **Friday, 16:55.** Management has a feeling: it must go out today. Every department repeats it, each with its own reason.
2. **The hero climbs to Management to say no,** and beats him. Management gives in; he is not destroyed. He is still the boss on Monday.
3. **At the Deploy button stands the Negative Architect:** the hero himself, colours reversed, saying it is not ready and never will be.
4. **Beaten too. QA and Security sign off, and he presses Deploy with the feature flag off:** the code ships on Friday and nobody sees it.
5. **A last card, "Monday, 09:00":** everyone at their desk, and the third flag goes on.

- **Why Friday dark, Monday on** (owner's pick, "fri mon"): the release is done properly, the Friday madness is stopped, and a mission of three feature flags still ends with a flag. Not picked: ending on the button itself; a first press that fails and rolls back; the Customer walking in with the last word.

### The cast

People now, not things: each a department, drawn as a person, never a real one ([0012](0012-humour.md)). The owner wants them mixed. All were drawn and shown to him in three sheets.

| Who                                        | Drawn as                                                                       | Does                                                                      | Throws                                                                   | Gripe                                   |
| ------------------------------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------- |
| **Product**                                | An Asian man in a lilac jumper, a ticket in his hand                           | Follows the hero and does what he does (he jumps, it jumps) until stomped | Tickets (blue)                                                           | "You said it was a small change."       |
| **Marketing**                              | A woman with orange hair, a pink blazer, a megaphone                           | Stands on a stage                                                         | Buzzwords, a different one each time: AI, 10X, SYNERGY, PIVOT, and more  | "You will not let me call it AI."       |
| **Sales**                                  | Very well dressed, great hair: a teal suit, a pink tie, a briefcase            | Sprints, and jumps the pits                                               | Signed contracts                                                         | "I sold it in March. Where is it?"      |
| **Legal**                                  | An old white man, white hair, glasses, a grey suit, a scroll                   | Stands still and rolls a contract along the floor and back                | Clauses                                                                  | "Who clicked I agree for all of us?"    |
| **The data team**                          | Three small people in one drawing                                              | Move as one herd                                                          | Dashboards                                                               | "You renamed a column. 40 charts died." |
| **Customer care**                          | A Black woman in a headset, a green top                                        | Sits by a hatch                                                           | Tickets (red)                                                            | "Your release is my Monday."            |
| **Management,** the boss                   | A big man on a red and gold throne, at his own full size (34×42), legs and all | Sits on top; a boss, so he throws a lot                                   | Priorities (P0), URGENT, money, a change of position (a small org chart) | "I have a feeling. Ship it today."      |
| **The Negative Architect,** the last fight | The hero with every colour reversed; the black outline stays                   | The opposite of what the hero does                                        | Questions                                                                | "Have we considered a rewrite?"         |

- **Product** was nearly a disturbance that cannot be got rid of; the owner decided against ("too complicated"). Because Product copies the hero, the Negative Architect needs another trick: he does the opposite (owner: "yes, the opposite"). The hero goes left, he goes right; the hero jumps, he ducks.
- **Sales** was first drawn blond, in a navy suit and a red tie. That read as a real person, so it was changed before he saw it.
- **Management** was first a 16-pixel drawing shown three times bigger, as Kubernetes is. The owner: no legs, and it "looks like somebody with a beard". Redrawn at full size.
- **The Negative Architect** is the owner's idea: "probably the bigger enemy to architect success is yourself". Facing a reversed self is an old idea and he named a film as his wink; nothing of that film is used ([0007](0007-styling-vanilla-css-and-original-assets.md)).
- **The DevOps guy of level 2** gets darker skin (owner).
- **Out:** a Meeting. **HR:** left out for now; the owner cannot say whether HR is friend or enemy. Offered: HR hands over a 1kup worth 100 connections, "a pizza party".
- **Turned down as the boss:** the org chart with a reorg per stomp, Friday 17:00 as a clock, a change advisory board, the customer, the monolith, the visionary, the roadmap.

### The lines

First draft, put to the owner with the story; he went on without changing any.

- Ticket SUPER-3: "Friday, 16:55. Title: Ship it. Reason: a feeling. Whose: do not ask."
- Product: "Quick question. Small change. Just the whole thing." Stomped: "Let's take this offline."
- Marketing: "We already announced it. It is AI-powered. What is it?"
- Sales: "I sold it in March. I also sold the thing after it. You are welcome."
- Legal: "By reading this sentence you have accepted it."
- The data team: "We have a dashboard that says you are late. We have another that disagrees."
- Customer care: "I have escalated it. To you."
- QA, by a burning rack: "I said not on a Friday. It is in the ticket. Nobody reads the ticket."
- Management, waking: "I have a feeling. My feelings are the roadmap." Angry: "This is now priority zero. So is everything else." Beaten: "Fine. Do it properly, then. By five."
- The Negative Architect: "Have we considered a rewrite?" Then: "It depends. It always depends. You taught me that." Beaten: "Ship it, then. I will be in the retro."
- Security, at the button: "Have you done the threat model? …It is Friday. I will allow it. I have logged that I allowed it."
- On Deploy: "Deployed. Flag off. Nobody noticed. That is the point."
- Monday: "It works in production. Nobody knows why."
- QA, standing up: "It works? …I'll write the test anyway." Credits: "No engineers were harmed. Several were paged." Then: "Reopened."

### The shape (confirmed by the owner, 2026-12-13)

1. **The street:** pieces of the Wall as blocks, racks with red lights, the first racks on fire. Product, Sales. QA by a burning rack.
2. **The viaduct:** the yellow train as a long moving platform over a long hole. Marketing's stage, platforms that are "coming soon" and vanish, a 1kup over them, customer care's hatch.
3. **The club:** a bouncer as a gate ("Not tonight."), so up onto the rooftops. Legal on the ledges, a moka pot, then a long fall into the courtyard with things to steer round and a hole under it.
4. **The TV tower,** the long climb: a bar chart as stairs with the data team, lifts, a hidden 1kup, QA at the foot, a second moka pot half-way.
5. **The top:** QA to save, Management, then the Negative Architect, Security, and the Deploy button.

### The look of Berlin (2026-12-13)

One mock screen, shown to the owner in three colourings.

- **Picked: A, pink dusk.** The sky goes from deep purple at the top through pink to orange at the horizon, in bands with a dithered row between them; the buildings are dark purple with yellow windows.
- **Not picked:** B, neon night (dark blue to pink, cyan windows: the dark buildings swallowed the Reichstag); C, golden hour (blue to orange, sandstone buildings: too close to level 1's blue sky).
- **In the scene:** the Reichstag with its glass dome, the Brandenburg Gate, the TV tower, a skyline with lit windows, the yellow train on a brick viaduct; balloons, and a moon that is a disco ball. The ground is server racks with red lights, some on fire. The blocks are painted pieces of the Wall. A "coming soon" platform is a dotted outline.
- **Known weak spots:** the Gate is small and plain, and needs a closer drawing if the level ends near it; the sun is hidden behind the buildings.

### What the engine needs

Read from `lifts.ts`, `play.ts`, `actors.ts` and `level.ts` as they are today.

- **Enemies that jump.** Nobody but the hero has gravity: enemies walk, float or follow a fixed path. Product and Sales need it, and Product needs to know what the hero is doing, where `act` is only told where he is.
- **Platforms that react to him.** Everything in `lifts.ts` depends on the clock alone; one that vanishes when landed on needs state in the rules.
- **Fire on a timer, at any height.** Lava exists only in the bottom floor (`level.lava` is a set of columns).
- **A second and a third boss.** The boss rules name Kubernetes directly: the shut pipelines, the silenced shots, coming back after a death, what `sudo` spares, the last stomp.
- **A hatch that makes walkers.** Only Kubernetes can bring a new actor into a level (`born`).
- **Something rolled along the floor and back** (Legal's contract).
- **An end that is a button,** and an ending in more than one card. Today a level ends at a flag, and the ending is one placeholder card.
- **A Berlin scenery** (`Theme` has three), and the walker and reach tests taught all of the above.
- **Already there:** a taller level and a camera that follows up and down; sceneries by stretch; a backdrop layer that moves.
- **Introductions stay close-ups** (owner: "keep close-ups"). Offered and turned down: one-line captions for level 3's enemies, so that eight new people do not each stop a busy level. This also answers the question left open under level 2.

### Built so far

- **The drawings only,** in `art.ts`: `PRODUCT`, `MARKETING`, `SALES`, `LEGAL`, `DATA_TEAM`, `CARE`, `MANAGEMENT`, and what they throw (`TICKET`, `ESCALATION`, `CONTRACT`, `CLAUSE`, `DASHBOARD`, `MONEY`, `REORG`). Nothing uses them yet. The buzzwords, P0 and URGENT are words on a plate, to be written with the game's small alphabet when built. The Negative Architect is the hero's own drawing, to be painted through a reversed palette.
- **The DevOps guy** has darker skin and black hair.
- **Berlin as a scenery** (`SCENERY.berlin`, and `'berlin'` in `Theme`): the pink dusk sky, the skyline with balloons and the disco-ball moon, the landmarks, racks with red lights as ground, painted pieces of the Wall as blocks. No level uses it yet. The yellow train is left out of the backdrop: it is to be something he rides.

- **Enemies with weight** (`weighed` in `actors.ts`): gravity, a jump, walls and floors, for level 3's people. The hero's own numbers. Until now nobody but the hero could fall or jump.
- **Product** (`p` in a level): follows him at 80 px/s until he is beside him, and jumps when he jumps and at any wall or drop in the way. **Touching him is harmless:** the first version walked into the hero and killed him within a second of the level starting, which nobody could avoid. He throws a ticket every 3 s, but only at a hero who is getting away (48 to 120 pixels off): beside him he just stands there. One stomp. Walking into a pit he cannot cross is the end of him.
- **Sales** (`s`): sprints at 100 px/s, jumps any pit up to three tiles wide, turns at a wall or a wider pit, throws a contract every 2.8 s at a hero within 130 pixels. One stomp.
- **Marketing** (`M`): stands where she is and sends a buzzword level across the screen every 2.2 s at a hero within 170 pixels, a different one each time (`superAle.buzzwords`: AI, 10X, SYNERGY, PIVOT, VIRAL, SEAMLESS, NEXT-GEN, DISRUPT). One stomp.
- **Legal** (`L`): stands still and rolls a contract 64 pixels along the floor towards the hero, lets it lie, and rolls it back. Standing in it hurts; it is jumped, not stomped. One stomp for Legal himself. He throws no clauses: a second attack from someone who never moves seemed mean, and the drawing of a clause is unused.
- **The data team** (`d`): three in one picture, walking as one at 20 px/s, throwing a dashboard every 2.6 s. One stomp for all three.
- **Customer care** (`c`): escalates an issue every 3 s to a hero within 180 pixels: a red ticket on feet that walks at him and closes itself after 8 s. One stomp each; stomp her and no more come. The hatch itself is not drawn yet.
- All six introduce themselves with a close-up, like every enemy so far.
- **The boss rules are for any boss now** (`isBoss`, `beaten`, `stompsOf` in `actors.ts`): shut pipelines, nobody else shooting into the fight, the camera held on the arena, back to sleep after a death with its stomps kept, spared by `sudo`, pips over its head, a last word when the last stomp lands. They named Kubernetes alone before. New: the level's flag stays off while any boss is unbeaten.
- **Management** (`B`, written on the floor in the middle of his arena): asleep on his throne until the hero is within 150 pixels, and he never leaves it. A volley of four, one every 1.3 s: a P0 straight at him, an URGENT down on his head, money along the floor, and a change of position that drifts after him and can be jumped on, like Kubernetes's padlock. Then he is "Out of office" for 3 s, the only time a stomp counts. Five stomps; from the third he is angry (0.9 s, and 2.4 s out). Beaten, he stays on his throne under a plate that says "Fine", and says his line. Close up he is shown from the waist up, twice the size, or he would not fit.
- **The Negative Architect** (`N`): stands where the hero would be on the other side of the arena's middle, so walking towards him brings him closer and walking away sends him off. While the hero is in the air he ducks and stays where he is, which is when he can be landed on. He asks a question (an orange "?") every 2.4 s, sooner after each stomp. Three stomps. He is the hero's own drawing through a reversed palette (`REVERSED`), black left black. His name plate says "Nega Architect": the full name did not fit over a head.
- **Seen in the browser:** both close-ups, Management seated in his arena with the camera held, the Negative Architect opposite the hero. Not seen: either fight played through. A hero who stands still in front of Management is dead in under two seconds.
- **A draft street, since replaced by the whole level** (`level3Map` in `rooms.ts`, in the Berlin scenery) puts the six one after another, with QA twice, Security, a moka pot and two 1kups, and ends at a flag. After customer care come QA and Management's arena, then QA and the Negative Architect's, then the flag (166 tiles in all). It is not the level: no rooftops, tower or Deploy button. Release Island is open on the map for it, named "Level 3: Deploy on Friday (draft)"; the barrier and the "coming soon" plate are gone while it is. Known wrinkle: finishing the draft switches the third flag on, so with the other two on it leads to the placeholder ending.

### The whole level (2026-12-13)

The owner, before leaving it to be built in one go: "build the whole level, build the whole thing… so I can actually see it", and no questions. It replaces the draft street. He has not played it; what follows is what was built, including where it is simpler than the plan.

- **The ground is paving stone** (owner: "just stone… it's less distracting… it's Berlin"). Grey on grey, two courses to a tile. The racks with red lights are gone from the ground.
- **The CTO hands out the assignments** (owner: the story and each level opened with the hero talking to a ticket, and to a coffee pot, "which is not very clear"; he asked for one person, and suggested a CTO, a Black woman with an afro). She speaks the opening of all three levels in place of "Ticket SUPER-N", and the last two cards of the story, where her name is over the words. The mission and the tickets are the same; she is the one saying them. On the story's last card the moka pot stands between the two of them. A type, like everyone else ([0012](0012-humour.md)).
- **Five stretches** (`level3Map`, 250 tiles long and 29 high, where the others are 13 and 19):
  1. **The street:** Product, QA, a pit, Sales, a moka pot, two fires, Marketing, a pit with a 1kup over it.
  2. **The viaduct:** a ten-tile drop crossed on the yellow train; customer care; a platform that is "coming soon"; Security; Legal; a fire; QA.
  3. **The club:** the bouncer ("Not tonight."), a stair of Wall pieces, and three rooftops with nothing between them, holding the data team, Marketing, a moka pot and Sales; then down into the courtyard: a pit, a fire, QA.
  4. **The tower:** five steps of three tiles each, a Wall piece before each as a foothold, with Legal, customer care, the data team, two fires and a 1kup hidden in a sticky note.
  5. **The top,** fifteen tiles above the street: QA, Management, a moka pot, QA, the Negative Architect, Security, the Deploy button.
- **What moves is level 2's, in Berlin's clothes** (`BERLIN_TRACKS`, `BERLIN_PLATFORMS`): the slider is the yellow train on a rail, the progress bar is "coming soon" (a dotted outline that fills in pink and empties), and a lift and a big wheel are drawn for the scroll bar and the spinner, which the level does not use yet. Nothing new in the rules: they all still go by the clock.
- **Fire** (`f` in a level; `burning` in `play.ts`): flames that grow, burn for 1.2 s, die down and are out for 1.6 s, each on its own time. Touching one while it burns is a hit. `sudo` walks through.
- **The bouncer** (`G`) is someone to talk to and nothing else: he saves nothing and gives nothing. The wall behind him is five tiles high, so the way on is the stair.
- **The Deploy button** stands where a flag would, on a striped stand, and goes down when touched. It works only once both bosses are beaten. The level's last line: "Deployed. Flag off. Nobody noticed. That is the point."
- **The ending is Monday:** "Monday, 09:00", the three flags flying, then QA's and Security's last words, the credits and "Reopened."
- **Simpler than the plan,** and why:
  - **The tower is a stair,** not lifts. The test that walks every level end to end cannot wait for a lift, so the way up had to be walkable. Lifts and the big wheel can be added beside it as the quicker way.
  - **"Coming soon" comes and goes by the clock;** it does not vanish because he landed on it.
  - **The fall is short:** off the last roof into a courtyard, with a pit to jump. Nothing to steer round in the air.
  - **The train is one car** going there and back; the backdrop's viaduct has no train on it.
  - **The gaps between the rooftops have no bottom:** an alley there would have been a hole with no way out.
  - **No hatch is drawn** for customer care, and Legal has no clauses.
- **Seen:** the story's cards with the CTO, the level's opening, the first screen on stone, the ending, and twelve still frames painted from the game's own code along the whole level, in a browser. **Not seen:** any of it played from start to finish. The lengths, the timings and how hard it is are first guesses.
- **Tests:** the level is walked end to end and checked for reach like the other two; fire on and off, and what it does to him; the bouncer; the CTO in all three openings; and that the level has everyone and everything listed above, in order.

### After the owner played it (2026-12-13)

He played to Management and could not get past him. What he asked for, and what was built. Where this differs from the sections above, this wins.

- **Level 3 is the engineering team against the rest** (owner: "the three of us fighting against the rest"). **The frontend lead and the backend lead** follow the hero from the first step (`e` and `b`; `felead`, `belead`). They jump when he jumps and at any wall or drop, and when left behind or down a hole they are dropped back in beside him: they are never lost and never in the way, and nothing he does lands on them. Every seven seconds one of them says something in a white bubble that stops nothing (`superAle.leads`). Their plates say "FE lead" and "BE lead": the full titles ran into each other. They do not fight yet.
- **Product is an enemy, and there are many of him.** He pops up out of doors (`p` is a door), as the recruiter does out of a pipeline, says "By the way", and **lobs a ticket** up and over, to come down where the hero was standing (owner: parabolic throws, and Product popping up everywhere). One stomp ends the Product at that door. Five doors in the level. This replaces the follower: the owner does not want Product on his side, "probably one of the biggest enemies that you have".
  - Offered and not taken: Product as a harmless shadow who chatters; one who throws story points to catch; scope creep, where blocks appear in the way; a meeting that slows him down.
- **Whatever is thrown and hurts has a flame behind it,** in all three levels (owner: it was hard to tell what could be dodged from what could not; "everything that kills me should have a flame behind"). `fireTail` in `art.ts`, drawn behind every shot except the two he can jump on, Kubernetes's padlock and Management's change of position. So a flame always means: get out of the way.
- **Marketing flies** (owner: "there's always somebody who's flying. Let it be Marketing"): on a pink stage that floats in a slow loop, like Node and Kafka, and like them she never throws upwards. Her buzzwords are aimed at him now, not level. Riding the stage once she is gone was offered and is not built.
- **Nobody in the first stretch** (owner: "otherwise I need to talk to people"): the street is coins, Wall pieces, two pits, a moka pot, two fires and a 1kup.
- **QA stands after what is hard,** not near the start: after the train, in the courtyard after the rooftops, half-way up the tower, and before each boss.
- **Management is fairer:** two seconds before his first throw, 1.6 s between throws, four seconds out of office, three stomps where there were five (angry from the second).
- **The CTO wears a skirt,** and earrings, so that she reads as a woman at a glance.
- **"Data gang",** not "data team".
- **The map's bases are the levels' own ground** (owner): Code Town stands on clay bricks where the desk's wood was, and Release Island on paving stones where the racks were. Stack Valley is as it was; he will come back to it.
- **Seen:** frames painted from the game's own code with the leads talking, a door, Marketing on her stage and a ticket in the air with its flame; the map; the CTO and the two leads drawn large. **Not seen:** any of it played.

### Second round after playing (2026-12-13)

The owner again, having played further. This is for the whole game, not only level 3.

- **Close-ups only for QA and Security** (owner: "remove the dialogue screens. They don't work… the game doesn't flow. I would only keep the dialogue when I'm talking to security and when I'm talking to QA"). Everything else that used to stop the game is now a **bubble** over the speaker's head, one line at a time for 3.4 s each, and nothing waits for it (`say` in the rules, `speech` in `art.ts`): every enemy's introduction, both bosses' first and last words, the DevOps guy, the bouncer, and what is said at a pipeline's far end. The CTO's assignment at the start of a level is a bubble at the top of the picture. An introduction no longer waits for him to land. This settles the question left open since level 2, the other way from "keep close-ups" a few hours earlier: he had since played it.
- **QA and Security stand clear of everyone,** seven tiles at least, in every level, and a test keeps it so (owner: a conversation starts as he walks up, "and if I have any enemies around, I'm gonna almost surely die"). Level 3 was laid out again for it. In level 2, the iOS beside the first QA and the REST beside the backend's QA moved along. Level 1 already had it.
- **More flame** on what is thrown: a ball of fire round the thing itself and a longer tail.
- **The Gira board** (owner's idea: something slow behind him, so "you cannot go back, you cannot slow down", which "gives back this idea of time"; Product in an aeroplane pushing a gigantic kanban board, called Gira, with a G). In level 3 it comes on from the left at 34 px/s where he walks at 110. It starts 170 pixels behind him and is never more than 380 behind, so it is always a threat; behind its edge he is caught, and that is a death. After a death it is 170 behind where he comes back. It stops for good 190 pixels short of Management. `chase: true` on a level; `CHASE` and `boardStop` in `play.ts`; `giraBoard` in `art.ts`. Time stops for it while QA or Security talk, like everything else.
  - **So Product has his place:** he is the one in the aeroplane. The five doors he popped out of are gone from the level, after about an hour. The door, the lobbed ticket and their rules are still in the code, unused, in case he wants both.
  - "Gira" is our own word and our own drawing: three columns of coloured cards, fewer in each. No product's name or look is used ([0007](0007-styling-vanilla-css-and-original-assets.md)).
- **The small alphabet learned `:`, `!`, `'`, `"`, `…`, `%` and `/`:** bubbles are written in it.
- **Found while checking:** an enemy's bubble crashed the drawing (it asked where the hero was before that had been read). The tests did not see it, because they do not draw; painting frames in a browser did.
- **Seen:** frames painted from the game's own code: the CTO's bubble, the leads talking, the board with Product at the stick, customer care's bubble, Marketing's buzzword in flames. **Not seen:** any of it played through, and whether the board's pace is right.

### The board, done properly (2026-12-13)

The owner liked the board and asked for it to be a real one.

- **Three columns, each filled from the top with no gaps** (owner: "every column is full to the top part. They cannot be just randomly filled"): to do is full, doing is half of it, done is two. The first drawing left holes in the columns.
- **It says "GIRA BOARD".**
- **The aeroplane flies above it and carries it on two ropes** (owner), where it used to push from behind. The board hangs from under the aeroplane to the bottom of the picture. The dark behind it is gone: the level shows behind.
- **A banner streams from the tail with "PRODUCT" on it,** a letter at a time, waving.
- **The pilot talks,** in a bubble over the aeroplane, every six seconds (`superAle.pilot`): "By the way.", "Quick question.", "Is it done?", and so on.
- **Slightly faster** (owner: "I can be very fast"): 42 px/s where it was 34.
- The owner also said he would put some of the old dialogue back into bubbles, "but let's keep it that way right now": not done.

### Who stops the game, settled (2026-12-14)

The owner, after playing with bubbles for everyone: taking the close-ups away went one step too far, and the bubbles were one thing too many.

- **A close-up, which stops the game, for four kinds of moment and no other:** the CTO handing over the assignment at the start of each level ("I like that. Like the CTO talking to me"); QA; Security; and a boss's first and last words, "because those are stopping moments… but not when you have enemies". A boss waits for him to land before it speaks.
- **A bubble only for the frontend lead and the backend lead.** Nobody else has one "for the moment, because they're confusing": not the enemies, not the bouncer ("it's just there… it's fine"), not the DevOps guy, not the pilot of the Gira board, not a pipeline's far end. Enemies are met without a word. The lines are all still in `copy.ts`, and so is the bubble for anyone (`say`, `speech`), unused, for when he wants some back.
  - Lost with it, in level 2: the DevOps guy no longer explains the fight with Kubernetes. He still saves the place.
- **The story has three cards, not four.** The coffee is gone (owner: "I just don't understand that coffee reference… it's forced"): no moka pot, no "a Tuesday. Have a coffee first." The CTO gives the mission on the last card, and off he goes.
- **He finds the level "quite hard".** Nothing was changed for that yet.

### Management on his feet, and conversations side by side (2026-12-14)

The owner could still not beat Management, and could not tell when a stomp counted: "sometimes I hit, sometimes I don't".

- **Management stands, walks and jumps** (owner: "I don't like the management being static in the middle… like a normal person, really big, and he moves and jumps and throws stuff"). The throne is gone. He paces his arena at 45 px/s, no further than 100 pixels from its middle, jumps every 2.4 s, and throws as before. Drawn again at 30×40: standing, a step on, and on the phone.
- **He can be hit when he takes a phone call** (owner's idea). After each volley his phone rings: he stops where he is, his arm goes up with the phone at his ear and bobs, and his plate says "On a call". That is the only time a stomp counts, and now it can be seen. Any other time a stomp bounces off, as before. Still three stomps.
- **One QA fewer in level 3** (owner: two were "too close to each other"): the one half-way up the tower is gone. Four are left: after the train, in the courtyard, and one before each boss.
- **The big hero** raises a fist when he jumps, as the small one does, and has a belly (owner: "big and fat, like I have a little bit of belly").
- **The Gira board is in the picture when level 3 starts** (owner: "otherwise you don't understand that this thing is coming"): 56 pixels behind him, and it holds still for 2.5 s before it moves. The level's start moved seven tiles in to make room for it.
- **Product has a word first:** after the CTO's assignment comes a second close-up, Product, to all three of them: "These are the tickets. They are all yours, and they are all due today. I would run." (`next` on a dialogue in `copy.ts` names the one that follows it.)
- **Conversations are on one line** (owner: the two used to stand one above and one below, "really Pokémon style", and not aligned). Both stand on the same floor, the hero on the left, the other on the right. Along the top: his name with his connections, and theirs with **two or three words about who they are** (`superAle.roles`): the CTO "Hands out the tickets", QA "Was right all along", Security "First answer: no", Product "Has a quick question", Management "Has a feeling", the Negative Architect "It depends".
- **In level 3 the two leads stand with him** in every conversation, a little behind (owner: when the CTO talks, "it should be me, the backend lead and the frontend lead as well").
- **Seen:** frames painted from the game's own code: the new conversation, the opening with the board in view, Management pacing with an URGENT falling, and on a call. **Not seen:** the fight played.

### One meeting room for every conversation (2026-12-14)

- **Every conversation in the game looks the same** (owner: "I want the same panel everywhere… Level 1, 2, or 3, everywhere"): a meeting room, the hero on the left of its table (with the two leads in level 3), whoever he is listening to on the right, and the words below. `meetingRoom` in `art.ts`, `meeting` in `render.ts`; the story's last card uses it too.
  - **No name plates and no platforms** (owner: "I'm never answering, usually I'm always listening… I would remove any label, mine or whoever I'm talking to"). The speaker's name is in the box with the words, as it always was. His connections are no longer shown during a conversation.
  - **The room:** a whiteboard with a diagram and "DO NOT ERASE", a window, a screen on the wall that is still "CONNECTING...", a carpet, and a table with the thing everyone talks into. General office humour ([0012](0012-humour.md)).
  - **Gone after an hour:** the two or three words under each name. The CTO "does not hand out tickets, she gives orders" (owner), and with no labels there is nowhere to put them.
  - Management is shown whole, at twice his size.
- **Product's word at the start of level 3 is funnier** (owner: "make this thing fun"): "Hi team! Quick sync, two minutes. I turned the roadmap into a board. It flies now." / "Everything on it is a must-have, and it is all due today. No pressure. I will be right behind you."
- **The big hero is round,** wider on both sides of his middle, where he had a bump in front (owner: the belly "doesn't look good… I want the guy to become round").

### Management, learnable (2026-12-14)

The owner still could not beat him: the jumps came "randomly", and touching his head from the side was a death.

- **The same round every time** (owner: "I need to have some sort of a pattern… at least I know what to expect"): he **runs** to one end of his arena, on the ground; turns and **hops all the way back** to the other end, a jump on every landing; and there his **phone rings**. Then again, the other way. A test checks that two rounds are the same, step for step.
- **He throws all the while he is moving,** one thing every 1.6 s, in the same order as before. There is no volley to count any more: the call comes at the end of the hops.
- **His head is forgiving** (owner: "everything that is more or less the head, I should be bouncing off of it and not dying"): touching the top 16 pixels of him, from above or from the side, is a bounce. Off a call it does nothing else; on a call it counts. His body is still a hit.
- **Not played.** Whether a run at 70 px/s and hops at 60 can be read and dodged is for him to say.

### A boss's chamber is locked, and the board is faster (2026-12-14)

- **Once he steps into a boss's chamber he cannot leave it,** by either side, until the boss is beaten (owner: "once you're in, you're in… you bounce off the border"). The chamber is 150 pixels either side of its middle, the width of the picture, so its walls are the edges of what he sees (`CHAMBER`, `chamberOf` in `actors.ts`). It holds for all three bosses: Kubernetes, Management and the Negative Architect. A death still puts him back outside, beside QA, with the boss asleep.
- **The boss speaks the moment he steps in** (owner: "the first thing is the dialogue, and then the chamber"): as it wakes, wherever he is and whether or not he has landed. It used to wait until he was close and on the ground.
- **The Gira board is faster again:** 56 px/s, a little over half his walking pace (owner: "it needs really to rush me"). It was 34, then 42.

### Next

1. The owner plays it and says what to change: in the level, the bosses, the story and the lines.
2. From the plan, still not built: lifts and the big wheel on the tower, platforms that vanish underfoot, a longer fall, the hatch, HR.

## Three separate stories (2026-12-14)

The owner found the story flimsy: three sketches inside a frame none of them followed. He turned down one plot joining the levels ("they don't have to connect to each other, and I don't want that") and asked for a loose frame and three stories of their own. He chose each plot from a list of options, and approved the lines before anything was built. Where this differs from anything above, this wins.

### The frame

- **A week in the life of a software architect.** Three places, three things to fix, in any order. No mission, and nothing carries from one level to the next.
- **The story is three cards:** the architect under the stars; the map ("Code Town. Stack Valley. Release Island."); and the CTO in the meeting room: "You have three things to fix. They are small. I was told they are small by someone who will not be doing them."
- **No day is named before he is in a place** (owner). The day is written over the CTO's first words in each level: "Monday, 09:00", "Wednesday", "Friday, 16:55" (`day` in `superAle.levels`). A test keeps the days out of the story, the title and the map.
- **The map has no flags.** Each place has a small checkbox on a post, ticked once its level is finished (`smallCheck` in `atlas.ts`); the band says "To fix" or "Fixed". What the machine remembers is unchanged: the ids of the levels finished.
- **Each level ends its own way,** and says so on its last screen, under "Fixed. More or less.": the AI cut down to one word, Kubernetes beaten and Legal heard, the Deploy button pressed.
- **The epilogue,** once all three are done: "That was the week.", then the CTO: "All three are fixed. Well done. They were the wrong three.", the credits, and "Reopened."
- **Level names:** Make It Better, One Checkbox, Not on a Friday. (Mine: the old names belonged to the old plots.) Their ids follow them, at the owner's word (2026-12-14): `make-it-better`, `one-checkbox`, `not-on-a-friday`.
- **Not picked as plots.** Code Town: a ticket that says "make it work"; four unfinished migrations; an enormous bill; the first morning's setup; a typo; four approvals. Stack Valley: three pixels; "it is slow"; one user's click followed down; a bug only production has; dark mode; a service nobody owns. Release Island: an estimate bargained down floor by floor; six signatures at five; a reorg; a day for cleanup; a roll back.

### Who talks, and how

- **Every conversation is in the meeting room and stops the game** (owner: "I like to have a conversation always in the meeting room"), and whoever speaks stands where nothing can hurt him: seven tiles from any enemy, recruiter or department door in the same stretch. A test keeps it so, for everyone, in every level.
- **Who speaks:** the CTO at the start of a level; QA; Security; the prompt engineer; the frontend lead and the backend lead; the DevOps guy (he explains the fight again); the five heads of department; and a boss as it wakes and when it is beaten. Legal walks in after Kubernetes's last word (`next` on `k8sDone`).
- **Enemies are still met without a word.**
- **QA, the DevOps guy and the prompt engineer save his place.** Security hands over sudo. Everyone else only talks.
- **The CTO is absurd on purpose** (owner: the first version was "just boring"): each brief sets a small request against what it turns into.

### Recruiters, everywhere

The owner's idea: a recruiter wherever he goes, throwing job offers.

- **Level 1:** out of the pipelines, as before.
- **Anywhere else** (`R` in a level; kind `hunter`): he comes up out of the floor he is written on, out of whatever the place has. A pop-up window in the frontend, a rack's open drawer in the backend, a crack in hell's floor, a lift on a floor of the building, a doorway on the street.
- **He says his offer in a bubble that stops nothing** (`superAle.recruiter`): a different one each time he comes up; every third time, in hell and in the building, a line about where he is. Stomped, on his way down: "I will circle back."
- **Not on Product's floor:** the board is enough to run from. Not on the top floor or the roof.

### Code Town: it rewrote everything overnight

Somebody typed "make it better" into the AI on Friday and went home. The four languages are its output; at the end is the AI itself, burning tokens. The owner's idea for the boss and for what the fight means: make it do what was asked without burning tokens.

- **The level is as it was** up to the second Java. The stair and the flag are gone.
- **The prompt engineer** (`Y`) stands before the arena: a red cap on backwards, sunglasses indoors, a spark on his shirt. "Ten years of experience. The job has existed for three." He says the AI is fine and the prompt was wrong, sends him in, and saves the place.
  - A rubber duck stood here first, my idea. The owner did not get it and asked for a person; he picked the prompt engineer from six drawn for him. Not picked: the intern who typed it, Finance with a long receipt, the last senior, an engineering manager with a chart, an office manager with the company card.
- **The AI** (`A`, kind `ai`): a wide smile on a lavender screen, on the body of a chrome skeleton with a red light in its chest (owner: it should look like the machine that ends us, "but with a nice face, with a smile"). Our own drawing of a skeleton robot: nobody's logo and no film's design ([0007](0007-styling-vanilla-css-and-original-assets.md)). He picked it from two; the other had a chrome head with a grin and one red eye. The first version was the screen alone, on two feet.
  - It never moves. It talks for about five seconds, throwing in turn a **wall of text** along the floor (jump it) and an **apology** straight at him. Then it says "Thinking…" for about three, which is the only time a stomp counts.
  - **Each stomp cuts its prompt:** it is drawn three times its size, then twice, then as it is. The third, and it says "Done." and the level is over.
  - **It delegates:** a sub-agent, the same drawing small, walks off from it as each round starts. Half-way through its nine seconds a sub-agent delegates once more.
  - **It makes platforms up:** four outlines in the air of its arena with nothing to stand on. Jump at one and it says "You are absolutely right!"
  - **Its bill runs up** at the top of the picture for as long as it is awake: "Tokens: …".
  - A container either side of it is a step up, and somewhere a wall of text does not reach.
- Every boss now has one moment when it can be hit, written over its head: "Thinking…", "Pending", "On a call".

### Stack Valley: one checkbox

A checkbox that says "Subscribe to the newsletter", followed down the whole stack. The owner asked for three floors, each below the last, and for the last to be hell.

- **The frontend:** as it was, with the frontend lead at the start (`E`). Security no longer stands up here; the lead says how the pipeline works.
- **The backend:** as it was up to the second REST, with the backend lead by the pipeline (`J`). Then lava, Security, and a second pipeline down.
- **Hell** (a new scenery, `hell`): dark red, rock hanging from the roof, spires, dirt underfoot, sparks rising. Fire, lava, a gap that **Terraform** bridges and takes away again (the progress bar, in purple), a stair with a moka pot, the DevOps guy, and the arena.
- **Kubernetes is a demon** (owner: horns, "the head of Kubernetes, but the body of a demon, super big muscular"): a red monster with horns, fists, legs, clawed feet, a tail and a pair of bat's wings, and the blue wheel, small, for a head (`demon` in `art.ts`). In the air its wings beat up and down; on its feet they hang. It is painted, not drawn from rows. It fights as before.
  - The first version had no legs and fire under it. The owner: "legs, not the thing that flies… wings that just flop… not like a rocket". He picked this from two; the other had a monster's head and the wheel on its chest.
- **The level ends with it.** The third stretch, the frontend again, and its flag are gone.

### Release Island: not on a Friday

They want to release on a Friday at five to five. He climbs the building to talk them out of it. The owner's point: "the whole job is not to fight them, it's to convince them", from the bottom up; and at the top, "I think you're making a good point, but we need it today."

- **Eight stretches, side by side, each a lift above the last:** the street, the lobby, four floors, the top floor, the roof. The camera never shows two at once.
- **A lift** is a way down with no pipeline under it (`v` and `^`, `lift` on a door): he stands in it and presses Down. Stepping out of one saves his place. Over the lift he steps out of is the floor's name (`sign` on a zone).
- **An office floor** (a new scenery, `office`): a wall with windows onto the dusk, carpet, filing cabinets as blocks, a plant, a water cooler, a desk.
- **On every floor, one department:**
  - Its **door** (`1` to `5`, kind `office`), with its name over it, which its things come out of. Customer care: issues that walk at him. Product: tickets, lobbed. Marketing: buzzwords. Sales: contracts. Legal: a contract rolled out along the floor and back. A door cannot be hurt and hurts nobody: only what comes out of it does. Nothing comes out while he stands right in front of it.
  - Its **head** at the far end, who agrees with him and sends him upstairs.
- **Floor 2** has a gap bridged by what is "coming soon".
- **The Gira board is on Product's floor only** (`chase` names the stretch). It is in the picture as he steps out of the lift, holds still for 2.5 s, comes on, and stops short of Product. After a death it starts again as at first.
- **Nobody is fought but Management,** on the top floor, with QA before him. The fight is as it was; what it means is new: he only listens while he is on a call, and each landing is a point made. Beaten: "You are making a good point… But we need it today." The lift to the roof opens.
- **The roof:** Security, and the Deploy button.
- **Out of the level:** the two leads (they are in level 2 now, as people), the Negative Architect, the data gang, the bouncer, the train, the rooftops and the tower. Sales, Marketing, Legal, Product and customer care are no longer enemies.

### Simpler than it could be

- **Floors are side by side,** as level 2's are, not stacked: the lift and the floor's name are what say "up".
- **The demon is the size Kubernetes was** (48 pixels), not bigger: its arena and its three places were built for that size.
- **The AI's made-up platforms are only drawn.** Falling through one costs nothing.
- **Pressing Down** works the lifts, as it does the pipelines.
- **Drawn without asking first:** hell and the office, which the owner then liked. The AI, the demon and who stands before the AI were redrawn from options he chose.

### A name, a version, and no leftovers (2026-12-14)

The owner, before the first push of the whole game: "consider this the final version of everything", after a full consistency check.

- **The game is called Super Ale** (owner: "a short version of my name. It's better"). It was Super Alessandro until today, and this record has been rewritten to say Super Ale throughout. The URL is `/programs/super-ale`, the window's file is `SuperAle.tsx`, and what the machine remembers is under `finestre.super-ale.v1`. Nothing was released under the old name, so nothing redirects.
- **"(v0.1)" after the name wherever the program is listed,** as Thrust Issues has ([0009](0009-game-gravity-flyer.md)): Programs in the Start menu and in My Computer, and so on its window's title bar and its taskbar button, which show the same name. Not inside the game, and not in the page's title. Dropped on 2026-12-15 (owner: "remove the v01 from the title. Don't need it"), as it was for Thrust Issues: the name only, everywhere.
- **One line under the subtitle,** not two: the owner dropped "He fixes pipelines, and calls it architecture." as not necessary. (He asked for it back the same day: see "Harder, and a race up the building".)
- **Taken out of the code, with their tests and their text:**
  - The enemies Product, Sales, Marketing, Legal, the data gang and customer care (they are people to talk to now, and doors); the Negative Architect and his reversed palette; the bouncer; the two leads as followers.
  - Bubbles for anyone but a recruiter and the AI (`say` in the rules); the pilot's lines; the close-up's old sky, plates and pads.
  - "Coming soon" on the map, and its barrier: all three places have a level.
  - `?ending` in the address: the ending can be reached by playing.
- **Called what it is:** what the machine remembers is which of the three are "fixed" (`Fixed`, `isFixedAt`, `allFixed` in `map.ts`), not which flags are on.
- **The feature flag is gone,** drawing and all: a level ends with its boss, or at the Deploy button (`F`, `button` on a level), which only Release Island has.
- **Berlin's train, lift and big wheel are gone** with the level they were drawn for. Of Berlin's moving things only "coming soon" is left.
- **Reduced motion** is asked through `isStill()` in `src/ui/media.ts`, like every other media query ([0013](0013-one-design-system.md)).

### Harder, and a race up the building (2026-12-14)

The owner played all three and asked for these. He chose every new drawing from a sheet, and sent the recruiter on the rope back four times. Where this differs from anything above, this wins.

- **Nothing follows him any more** (owner: "stuff that follows me, it's not really nice. Just throw the fireballs at me"). Kubernetes's padlock is a fireball with OOM written in it; Management's change of position is a fireball too. Both fly straight, and neither can be jumped on. Every shot has a flame.
- **A boss's head forgives,** all three of them: touching the top of one, from above or from the side, is a bounce and never a hit (`headOf`). Whether it counts as a stomp is still up to the boss.
- **No corner of an arena is safe:** Kubernetes's rain sweeps the whole width.
- **Level 1:**
  - The pipelines are green (owner: "it's so iconic"). They are still ours: the rim carries the three stage lights. This replaces "pipelines stay steel" in the fifth review.
  - The AI's arena has no containers in it: nothing to climb, nothing to hide behind.
- **Level 2:**
  - **Recruiters turn up in a card in the sky,** and only here: a phone's notification with him in it, face and suit, his offer written beside him, and two buttons. It sits low enough over the hero's head to be read (owner: the first was "too far high") (`N`, kind `pinger`; `offerCard`). It appears over the hero's head, somewhere else each time, by a fixed list. Walking into it is nothing; landing on it closes it. The pop-up window, the rack's drawer and the crack in hell's floor are gone.
  - **The lava is as wide as the screen,** twenty tiles, with a ledge at each side. Four third parties run on it, to and fro, and their backs are the only way across: a bounce off one is higher than off anyone else. They still cannot be killed.
  - **Security is in hell,** not before the backend's pipeline, and after him is a pen of ten Docker whales (`d`): sudo lasts long enough to plough through them all.
- **Level 3 is a race.** The owner: "the whole third level is just about being fast… if you fall, you die".
  - **The Gira board is on every floor that is a race,** faster on each: 68, 77, 86 and 95 px/s (`chase` on a stretch; he walks at 110). It is right behind him as he steps out of a lift, gives him one second (`hold`), and then comes. It still stops short of whoever waits at the end.
    - The head start went back and forth: 2.5 s; then until his first move; then none; then 2 s; then 1 s (owner, each time after playing it).
    - First 56 to 80. The owner: too slow, "I need the board to be right with me, at the beginning of every floor"
    - **A bug the owner found:** on the second floor and after, the board was not there. A lift took him up and left the board where it was, a floor behind, so it trailed far off the picture. Taking a lift now leaves it behind for good, and the next floor starts with its own. A test takes every lift and looks.
    - **In the lobby, Product stands by the lift first** (owner: "first thing, I find product in the lobby, we talk, and then after that, the board starts"). The board comes once he has had his word, and he is gone from the floor: he is in the aeroplane now. So Product speaks twice: here, and on the roof.
  - **On Sales the board eases off among the things that move:** 48 px/s where the floor's pace is 86, from the step before the ledge that slides to the ledge at the top, for as long as he is in there (`ease` on a stretch; `paceAt`). The owner (2026-12-14): "I like the thing to be fast, but in there I need to slow down a little bit, because it really depends on the position. It's really impossible otherwise."
  - **Broken blocks** (`%`; owner's idea, the same day: "when you jump on them, they just fall. So you need to jump right away"). One shakes for 0.4 s under him, drops, and is back 3 s later (`BROKEN`, `shaken` on a play); two side by side go as one; a death puts them all back. It is drawn as its scenery's block with a crack over it (`crack`). (The look is mine: the owner asked for "broken somehow… corrupted".)
    - **The rule for where** (owner, after the first try put them between the things that move: "if you land on the wrong one, the wrong time, there's no chance you can jump"): a broken block has something that stays before it and after it. The block he gets onto a thing that moves from, and the one he gets off at, always stay. "If there are 4, the middle 2 are falling." A test holds the level to the second part: no broken block within a jump of where a thing that moves can pick him up or put him down.
    - On Sales: the two middle steps of the four up from where the floor ends, and the double block before the ledge at the top.
    - On Legal: the first two steps up from the floor. Every other block there is one he gets onto or off a thing that moves at, so it stays.
  - **The strategy, for both climbs** (owner, 2026-12-14): "If you need to move among slides, stuff that moves left and right or up and down, you need to slow. If in front of you have just jumps with static things, whether they fall or not doesn't matter, then you can go full speed." So Legal eases too: 95 px/s over its first blocks, 48 from the block he waits for the first light on to the ledge at the top. (48 on both floors is mine: one pace among things that move.)
  - **Legal's clock by the ledge that slides hangs over the middle of its track, three tiles up.** It was over the jump onto the ledge, and the owner could hardly get on (2026-12-14: "either you put it above… or you put it in the middle of the slide"). Both, then: whoever stands on the ledge rides under it untouched, every time, because the hand and the ledge keep the same time (4 s); a jump under it is what gets burnt. (The owner's other idea, a clock low enough that he has to jump it, I tried by playing every timing through the rules: it left about 0.15 s to press the button in. Mine to have dropped.)
  - **`?floor=legal` in the address starts on that floor,** straight from the title (`startOn`; any floor's name: `lobby`, `marketing`, `sales`, `legal`, `top`, `roof`). For trying a floor while it is being built; the owner: "this is not a fix". `?premium` is the one that stays. (2026-12-16: it stays after all, as cheat codes for every level; see the last sections.)
  - **On the map it says "LinkedIn connections",** not just "connections" (owner: "otherwise it's not understandable"), and so do the 1kup's remark and game over. The score bar in a level keeps "x3,000" and "Premium": LinkedIn's mark is right beside it (owner: "I don't need in and LinkedIn connection at the same time"). With Premium a death costs "None", not "-0".
  - **Every 15 story points picked up in a level is a 1kup** (owner, 2026-12-14; `CONNECTIONS.every`). It counts what he has picked up, coins and notes: what iOS takes off him afterwards does not take a 1kup back, nor let him earn the same one twice. It starts from nothing in each level.
  - **Each floor is a course, harder than the last:** holes, lights that swing on a chain to stand on (`g`), deadline clocks with a hand of fire that turns (`c`), ledges that move, bridges that are "coming soon".
  - **Product has no floor** (owner: "the product is following me… it's not needed"). He is the one in the aeroplane. The floors are the lobby, then Marketing, Sales and Legal, then the top.
  - **Product is the last one he talks to, on the roof, before the button** (owner: "at the end, we find an agreement with product and we go live"). He has landed, he agrees, and his compromise is to release today and call it a soft launch. Security no longer stands there: his sudo was a gift with nothing left to use it on. (My pick, where the owner left it open: "if it works for the plot".)
  - **The street has three pink pipes,** apart from each other and each taller than the last (two, three and five tiles), with steps of Wall up to the taller two, and a recruiter in each: something to climb and dodge before the building. Berlin's pipes above the ground are pink.
  - **No enemies, and no department doors.** Only recruiters: out of those pipes, out of a lift, and down a rope (`H`, kind `roper`), curled up small, his face to the viewer.
  - **A recruiter's offer goes through pipelines,** his own included (owner: the pipe "should not be blocking its own recruiter's fire"). Nothing else that is thrown does.
  - **Touching a recruiter is nothing,** in any level and whichever way he turns up (owner). What he throws is what hurts. He can still be stomped.
  - **Touching a clock is nothing either:** only its hand of fire burns, and the hand starts clear of the face.
  - **Only stepping out of a lift saves his place.** QA stands on the top floor alone.
  - Out of the code with this: the department doors, issues, lobbed tickets, buzzwords, contracts.
- **The title has its second line back:** "He fixes pipelines, and calls it architecture."
- **Sudo glows and flashes** (owner: "I want this thing to really glow and blink because I'm sudo"), and lasts 8 s, not 5. He is drawn through gold, white, cyan and pink in turn, with a rim of the same colour round him and sparks flying; in the last second and a half the flashing slows, so that he sees it running out. It was four sparks going round him.
- **Two floors climb** (owner: "you only develop the level horizontally… everything feels the same, just faster"; he asked for the last floors to be "really just flying around", and saw both drawn whole before they were built).
  - Level 3 is 32 rows tall, where it was 13: the camera already followed up and down.
  - **Marketing** stays on the ground, with the most on it: two swinging lights, three clocks, a bridge that comes and goes, a stair, a ledge that slides over a hole.
  - **Sales** is on the ground for its first half. Then the floor ends, and the rest is a climb up and to the right: single blocks, a ledge that slides, a lift, a swinging light, to a ledge thirteen tiles up.
  - **Legal** has no ground between its two lifts: twenty tiles up and ninety across on blocks one to three wide, two swinging lights, a ledge that slides, a lift, a wheel, a bridge that comes and goes, and four clocks. Every kind of thing that moves is on it.
  - **They climb to the right, not straight up:** the board comes from the left, so the way has to keep going right for it to stay a race.
  - **What vouches for them:** the map of what can be reached (every foothold within three tiles up and four across of another, every lift and person on one). The walk-through test cannot climb, and is skipped for this level. Neither says a floor is fair at speed: whether a lift or a swing is where he needs it with the board behind him is for playing.
- **LinkedIn Premium, for trying the game out** (owner: "so at least I can test the game till the very end"). `/programs/super-ale?premium`: he dies as usual and comes back as usual, but a death costs no connections, so the game is never over. Connections can still go up. The counter says "Premium" where the number was, beside LinkedIn's mark, on the map too; the death screen says "-0" and "LinkedIn Premium. You can afford it." Like `?open` in Thrust Issues ([0009](0009-game-gravity-flyer.md)): nothing in the game leads to it. (2026-12-16: it is also chosen on the title.)
- **Not played.** The walk-through test crosses every floor with the gaps under the lights filled in; it says nothing about whether a floor can be crossed at speed with the board behind. The speeds, the swings and the clocks are first guesses for the owner to tune.

### Seen, and not

- **Seen** in a browser: frames painted from the game's own code for the AI talking and thinking, hell and the demon, the street, the lobby, three floors, Management's floor and the roof; the close-ups of the prompt engineer, the AI and Kubernetes, and Kubernetes with its wings up and down; the map with its checkbox; and in the real window the story's cards, the map and Code Town's opening with its day.
- **Not seen:** any level played from start to finish. The three fights' timings, the doors' pace and the lengths of the floors are first guesses.
- **Tests:** every level walked end to end and checked for reach, with a level that ends at its boss given somewhere to arrive; everyone he talks to standing clear; the AI's rounds, sizes, sub-agents and last word; each department's door; recruiters on every level; the board on one floor; level 2's three floors and level 3's eight stretches.

## The backend is a jungle, at night (2026-12-14)

The owner did not like the backend as a dark cave with lava: "it looks a lot like the famous cave level". He asked for a jungle at night, agreed its cast from two sheets of drawings and a reference picture for the look, and said to build it. This replaces what the sections above say about the backend's scenery, REST, the lava in the backend and where the third party runs.

- **The look** (`SCENERY.backend`): a dark blue sky with stars and a moon, palms in two depths, a roof of leaves along the top of the picture with vines hanging out of it, and fireflies that blink in time, as regular as a heartbeat (they hold still for anyone who asks for less motion). The ground is stone blocks with moss over the top; the blocks are clods of earth that hang from vines. The falling code is gone. A chameleon and a frog are in the backdrop and are nobody's enemy.
- **Water for lava.** `~` is still a gap with no bottom, and a scenery can say what is in it (`pool`): the jungle's is water. The rule is the same one.
- **What lives there**, all of it about applications, not code (owner):
  - **An endpoint** (`z`, kind `endpoint`) replaces REST: a flytrap, rooted where it is written. Shut until he is close; it opens, which is the warning, snaps towards where he was and back, and stays shut a moment. Its plate still reads 200, then 409. One stomp.
  - **Kafka** is a beetle, after the story. It behaves as before.
  - **Postgres** (`e`): an elephant, three times its picture. Asleep until he is close; it rears, charges the way he was, turns at walls and edges, and sleeps it off. Nothing gets rid of it, sudo included: its back is only somewhere to bounce. Our own drawing, not the project's logo ([0007](0007-styling-vanilla-css-and-original-assets.md)).
  - **Microservices** (`s`): small birds of prey, each its own colour. One hovers until he is under it and to one side, then swoops down to his height and up again. Several written together are a flock, each on its own time; only the first carries the name. The owner asked for them to look menacing: red eyes, hooked beaks.
  - **A queue** (`q`): a centipede. Each stomp takes what is at its head, first in, first out, and what is left hurries up. Three stomps.
  - **Batch jobs** (`b`): bats. They hang where they are written and all leave at once, by the clock, for one loop down to the floor and back.
  - **Piranhas** (`p`, written in the floor's row over water): they jump out and go back, each on its own time. They stand for nothing (owner: "perfect, like that").
  - **Recruiters come down vines** (`H`), two of them, and there is no card in the sky here. The frontend and hell keep theirs.
- **What he stands on:**
  - **The monolith** (`M`): one big stone, as wide and as tall as it is written, with a moka pot hanging over it.
  - **Lily pads:** what a broken block is in the jungle (`pad` on a scenery). A run of them is one pad, with a white flower on it; it holds for a moment and sinks where it is.
  - **A log:** what a slider is in the jungle. Nothing to run along: it floats.
  - **A tortoise** (a run of `u`, lift kind `tortoise`): a legacy system. A slider that takes nine seconds there and back, and looks where it is going.
- **A memory leak** (`flood` on a stretch): in the columns it names, the water rises while he is in them, over floor and all, up to a height; out of them it goes down again, and after a death it starts over. In level 2 it is under a stair of five clods up to the pipeline down, with QA just before it.
- **The third party is in hell now**, where the lava is: the same field, twenty tiles wide with four of them on it, between the fire and Terraform's bridge.
- **Not built, by the owner's choice:** deadlock, an API gateway, a load balancer, a traffic spike, a migration, a read replica.
- **Seen** in a browser: frames painted from the game's own code along the whole jungle (the way in, the monolith, both waters, the flock, the bats, Postgres asleep and charging, the stair with the water risen, the pipeline down) and the lava field in hell. **Not seen:** the jungle played by hand. Every pace and distance in it is a first guess.
- **Tests:** each new enemy's round; Postgres surviving a stomp and sudo; lily pads sinking; the tortoise's pace; the leak rising, draining and starting over; the jungle's lifts and recruiters; pads only on the jungle's water; the lava field in hell; and level 2 still walked end to end.

### After the owner played it (2026-12-14)

- **Every death looks the same:** he hops up, upside down, and drops off the picture, whatever got him. It always did, but the words about the death dimmed the picture the moment he died, so only a fall into water showed it. The words now wait until he may carry on (`RULES.respawn`), and the hop is bigger. A fall into a pit shows nothing: he is already below the picture.
- **A death is a full reset** (owner: "you die, you go back, you have full enemies on display… the same thing with the boss"). Everyone is back where the level wrote them, and a boss is asleep again with none of the stomps it took (`cast` on a go at a level). What he picked up and who he has talked to, he keeps. This replaces "the boss keeps its stomps" in the fourth review.
- **Each of a flock and of a batch carries its name:** Microservice A to D, Batch 1 to 3, left to right as written. A recruiter on a vine carries "Recruiter" under him.
- **The batch leaves more often:** every 3.4 s, not every 6.
- **An endpoint is more aggressive:** it notices him from further off, on the floor or in the air, and snaps straight at where he is by then, twice as far as before, up or down. Jumping over it is no way past.
- **The water is much longer,** and the most acrobatic part of the level. The first: three lily pads in a row, islets of stone to wait on before anything that moves, a log, a tortoise, more pads, six piranhas between them, and over the middle a way along clods on vines, two of which drop. The second: pads, piranhas, islets and a longer tortoise.
- **A run of broken blocks is cut into pieces two wide** (`pieceAt`), each going by itself, so he can walk off one that is sinking onto the next. Level 3 has no run longer than two, so nothing changes there. On the jungle's water a piece is a lily pad; in the air it is a clod with a crack, on vines, and drops.
- **Open:** what a microservice looks like. The owner does not read the birds as microservices and asked for options that are "more computer-like".

### Second round after playing (2026-12-15)

- **A piranha is a very small fish** (owner: "you design them like they're massive"): five pixels by eight. It is a **Grafana alert** (the owner's name for it, and his call to name the product): while it is out of the water it carries that name, and under it what the alert is about this time, from a short list in `copy.ts`.
- **QA is not in the frontend any more** (owner: it is short and quick). He stands in the jungle instead, on the far bank right after the long water, before a step to jump and the flock: "a stopping point… because it's kind of a hard level". His line there is about lily pads. The second QA is still before the memory leak.
- **The frontend ends in a climb** (owner: "jumping up and up and up… and recruiters around"): after the spinner over the pit, three loading spinners each higher than the last, then four in a line at the top, to a ledge with the pipeline down, and three recruiters down ropes among them. The floor is under all of it, so a fall is only a fall.
- **The walk-right test starts level 2 at its first pipeline's way out:** nobody walks a climb over things that turn. The map of what can be reached vouches for the climb, as it does for level 3.
- **Still to come, from the owner:** his pick for what a microservice looks like. (The frontend's redesign is the next section.)

## The frontend is ice (2026-12-15)

The owner found the frontend "too plain" and asked for it white and icy under a bright pastel backdrop, with ground that is slippery and slopes that he slides on. He agreed it from two sheets of drawings. A screenshot of an old platform game was the reference for the feeling only: the mechanics are the general ones of any ice level, and every drawing is our own ([0007](0007-styling-vanilla-css-and-original-assets.md)). This replaces what the sections above say about the frontend's cards, buttons, treetops and hills.

- **The look** (`SCENERY.frontend`): the ground is ice, white and glossy on top and pale blue under it; the blocks are ice cubes; what were treetops are floating shelves of ice with icicles, and have no trunks. The sky runs from lavender through pink to peach, with a loading spinner for a sun and clouds made of chat bubbles, three dots in each.
- **Mountains, not hills** (owner): two ranges with a lit face, a shaded face and snow on top. The far one is pale lilac; the near one mint, pink and lilac.
- **What a frontend is made of is stuck in the far range,** at an angle, as if buried: two phones, a browser window, a dialog and a folder, with fog in front so they stay background. They are the only things in the game drawn at an angle: each is painted upright in its own box and turned a pixel at a time (`lodged`), so it stays pixels.
- **Ice is slippery** (`ICE` in `hero.ts`): on it his push is 45% of what it is elsewhere and his brake 18%, so he is slow to get going and skids several times as far. It is the ground of an icy scenery (`ICY` in `level.ts`), its shelves, and any slope. Blocks, and anything that moves, grip as they always did: nobody skids off a spinner's dot.
- **Slopes** (`/` up to the right, `L` down to the right; tiles `rise` and `fall`): corner to corner of a tile, over ground. He stands on the surface. A slope pulls him down it harder than he can push from a standstill, so going up needs a run at it, or jumping; going down he can pass his walking pace by three quarters, and carries it onto the flat. Where a slope meets the ground at its top he steps up onto it. To everyone else a slope is a wall.
- **In level 2:** a slope up to the terrace and one down from it, and a hill of ice three tiles high that sends him down towards the spinner's pit.
- **Seen** in a browser: frames painted from the game's own code at the start, on the terrace, on the hill and at the foot of the climb. **Not seen:** any of it played by hand. The numbers in `ICE` are first guesses.
- **Tests:** getting going and stopping on ice against plain ground; blocks and the air not being ice; a slope climbed with a run and not from a standstill; sliding down one, and how fast; a slope as a wall to an enemy; slopes only in level 2's frontend.

### Four browsers for Web (2026-12-15)

- **Web is gone, and its cookie banner with it.** In its place, the four browsers (owner), by name: Chrome (`w`), Internet Explorer (`I`), Safari (`Z`) and Firefox (`G`). They only walk up and down, each at its own pace (Chrome in a hurry, Internet Explorer in none), and take one stomp.
- **Drawn after their marks, at the owner's word.** A first set drew each as what its name says (a ball of chrome, someone on safari), and he could not tell what they were: "I would actually go with the logos because they are so iconic". So Chrome is its red, green and yellow disc with the blue middle; Safari its blue compass with the red and white needle; Internet Explorer the blue e with its yellow ring; and Firefox a fox well on fire. Each is our own 16×16 drawing after the mark, on two legs, not a copy of the artwork. It is the one place the game draws somebody else's mark, where [0007](0007-styling-vanilla-css-and-original-assets.md) says not to: the owner's decision, for these four.
- **Where:** Chrome on the terrace; Internet Explorer at the foot of the slope down from it; Firefox before the hill; Safari at the foot of the hill, before the spinner's pit, where the second iOS was (owner: an apple makes no sense there, with no room to see what falls out of it). The first iOS stays.
- **Stomped, Internet Explorer hangs everything** (owner: "a pop-up that comes and blocks everything… freezing completely everything, because otherwise I can get killed"): a grey window with a navy title bar and a button nobody can press, for three seconds (`RULES.crash`), with one of four lines. Nothing moves and the clock stops, as for a dialogue; then it goes by itself, and he has a moment before anything can hurt him.
- **Tests:** each browser's pace and its one stomp; the four of them in level 2's frontend; the hang, what holds still during it, and the game going on after.

## The map, redrawn to match the levels (2026-12-15)

The owner wanted the map to show what is in each place now, in the look it already had: the sea, the land in blobs, each place a small scene seen from the front and above. A first sketch that changed that look he called "horrible"; this keeps it.

- **Code Town** is a green pasture with no desk: level 1's own things stand on the grass. Pipelines with their stage lights, clay blocks and a sticky note in the air, Python, round trees, and two hills with a gold trace on them. More trees and pipelines are dotted over its part of the mainland.
- **Stack Valley's land is in three.** Left of a river of lava, snow and small mountains: the frontend. Right of it, jungle and palms, with no mountains: the backend. The place's own scene stands across the river: phones and a browser on ice on the near bank; the monolith, palms, Kafka and Postgres on the far one; lava between them and a pipeline over it.
- **Over both, the dark land,** where the infrastructure lives (owner: "make it look like Mordor"): black mountains, a mountain of fire the lava comes down from, smoke, a wall with a gate, and a tower with a great eye of flame between two horns. What looks out of the eye is Kubernetes's wheel. It is our own drawing of an old kind of place, a dark lord's land, and copies nobody's ([0007](0007-styling-vanilla-css-and-original-assets.md)).
- **Release Island is Release City:** still an island of its own, reached by the pipeline, but paved from shore to shore, with blocks of flats at dusk all round the city where the firs and the lake were. The name changes everywhere, and the place's id with it (`release-city`); the level's id does not.
- **Stack Valley's name plate is under its place,** on the lava: the dark land is where it used to be.
- **Seen** in a browser: the whole map, painted by the game's own code. **Not seen:** the hero walking it, or the story's second card, which shows the map small.

### The map, taken further (2026-12-15)

The owner liked the idea and asked for more: the land in the same perspective as what stands on it, no hard cut between one ground and the next, the places flat and not on slabs, and detail over each whole area, not only its one scene. And a city with colour in it.

- **The map is painted a pixel at a time, once.** The land is a few ovals run together with a ragged edge, not rectangles. Its near edge shows as a cliff in the colour of the ground above it, with a shadow under that and shallows round the shore: the land is seen from the front and above, like everything on it.
- **Grounds mingle where they meet.** Which ground a spot has is looked up a little to one side, by an ordered dither, and every border wanders. The snow is white all the way to the dark land. Each ground has three tones in patches, and the odd mark.
- **Nothing stands on a slab.** The three scenes lie flat on the ground, and the lava and the sea are crossed by the same drawing of a pipeline.
- **Every area is filled,** far things first so that near ones stand in front: trees, pipelines and small hills on the grass; snowy mountains on the snow; palms through the jungle; black mountains, some with fire in them, in the dark land, with the mountain of fire, the tower and a wall with a gate in it; and on the island a city in seven colours, laid out in streets, with a park.
- **Where he stands is a pad that shows** (owner): gold with a white top and a dark rim, painted over everything, and nothing is scattered in front of one, only behind. So the city is built up at the back of its island and open at the front.
- **The grass stops at one line,** top to bottom, and the dark land and the snow share it: the snow comes as far left as the dark land does. More trees along the top of Code Town's grass.
- **Seen** in a browser: the whole map, painted by the game's own code in about 60 ms. **Not seen:** the hero walking it, or the story's second card.

## Hell is a dark lord's land, and Kubernetes is its tower (2026-12-15)

The owner wanted the DevOps world to look like the dark land on the map, in his words Mordor, and drew the parallels himself: Kubernetes as the tower with the eye, the DevOps guy as the grey wizard, the third parties as big goblins. He picked the fight from three ("Whales, then stomp"). Everything is our own drawing of old, generic kinds of thing (a dark tower with an eye, a grey wizard, goblins, two small travellers), and no name from the books or the films is in the game ([0007](0007-styling-vanilla-css-and-original-assets.md)); the lines that parody them, chosen by the owner, are recorded there. This replaces the demon, its rounds and its places, in the sections above.

- **The backdrop:** a mountain of fire with its lava and smoke, and on the path up it two small travellers in cloaks; nearer, a black wall across the land, towers with fire in their windows, and a gate.
- **The third party is a big goblin in armour,** drawn twice its size, and turns to the way it runs. It runs on the lava as before, and its back is still the way across.
- **The DevOps guy is a grey wizard:** pointed hat, grey robe, white beard, a staff with a light. Same face. He explains the fight, and says "You shall not deploy. Sorry: habit."
- **Kubernetes is a tower** at the far end of its arena, with an eye of flame between two horns and the wheel for its pupil. The eye is all of it that can be touched, 80 pixels over the floor. Its arena is narrower than the other bosses' and ends at the middle of the tower, so the tower is always in the picture. A stair of three blocks goes up towards it.
- **The fight:** it wakes when he is two tiles into the arena. Its gaze (a beam) sweeps the floor and fire falls where it looks; then it drops containers into the arena and throws OOM fireballs; then its gaze again. It never shuts by itself. **A container he stomps while the eye is open flies back into it** (`kicked`), hurts nobody on the way, and the eye shuts: "Pending", for 3.4 seconds (2.8 when angry). Then, and only then, he can climb the stair and stomp it. Five stomps. YAML and failed builds are gone.
- **No recruiter's card over a fight:** it covered the tower.
- **Seen** in a browser: frames painted from the game's own code of the goblins on the lava, the arena with the gaze, the eye shut with him on the stair, and the DevOps guy in the meeting room. **Not seen:** the fight played by hand; its numbers are first guesses.
- **Tests:** the tower's eye and arena; sleeping until he is in; its rounds, and never shutting by itself; fire under its gaze, all over the arena; containers and OOM; a stomped container shutting the eye and hurting nobody; the eye's forgiving top; stomps only while shut; five of them; starting over after a death; Kafka quiet during the fight; the pipeline shut; the goblin and the wizard drawn 16×16.

## Enemies go the way he does (2026-12-15)

- **Got rid of, an enemy tumbles:** it hops up upside down and drops off the bottom of the picture, exactly as he does when he dies, with no name plate (`fallen` on a go at a level, `RULES.tumble`). Asked to choose between that and a puff of dust, I chose the tumble: it is the game's own way of saying someone is done for, and the owner had already liked it on the hero. It is for anything gone by a stomp or by sudo; not for a container kicked back at the tower (it flies), a boss, or whoever only goes down for a moment (PHP, a recruiter).
- **"(v0.1)" is gone** from Super Ale's name in the Start menu, My Computer, its title bar and its taskbar button.

## A new cast, a talk marker, a flag, and Premium on the title (2026-12-16)

The owner asked for drawings and copy first, saw them, and said "your picks, build it", with one note on the flag. All drawings are our own ([0007](0007-styling-vanilla-css-and-original-assets.md)).

- **New looks for the people he talks to,** all 16×16 now (Security later became wider, flying; see below) (`COLOURS` adds the colours they need to the shared palette):
  - **QA** is a soldier, not a knight: a long blonde braid down her back, camouflage, a machine gun. The 24×24 knight is gone.
  - **Security** is in a yellow hazmat suit, hood, visor and gas mask: yellow, so it shows.
  - **The frontend lead** is a big bearded man dressed as a fairy: wings, tiara, pink tutu, wand.
  - **The backend lead** is at home in the jungle: long hair, bare chest, a spotted loincloth.
  - **The DevOps guy** is still the grey wizard, with a bigger head, a beard to his feet and a staff taller than he is.
  - **The CTO** is the same woman with the same afro, in black leather: sunglasses, boots, a riding crop.
- **A talk marker:** over anyone with something to say who has not said it yet, a yellow exclamation mark above the name plate, bobbing.
- **Level 1's blocks are bricks,** red-brown with dark mortar: the genre's oldest block, laid our own way. Sticky notes are still the blocks to hit from below.
- **Near the end of level 1, a stair and a flag** (`$` in a level; `poles`, `raised`): a stair five high, and some way past its top a flagpole (owner: "it does not have to be that close… it's distant"). Touching the pole anywhere sends its triangular green flag (with "LGTM" on it, a tick since) up the pole, and that is all: on he walks a long way to the prompt engineer and the AI.
- **How to play is chosen on the title screen:** "#OpenToWork: every death costs 1,000 connections" or "Premium: die as often as you like. It's billed." Up and Down choose. `?premium` in the address still chooses Premium already. The line under the title no longer says what a death costs.
- **Dying with Premium** says "Career break: Premium turned it into a learning experience. Add it to your profile." instead of "None".
- **Seen** in a browser: the title with both choices, the stair and the flag before and on its way up, the talk marker, and the meeting room with QA, Security, the frontend lead, the CTO and the DevOps guy. **Not seen:** any of it played through.

## Every conversation written again, and a title with one line (2026-12-16)

The owner turned down several rounds of words: flat, all in one voice, explaining themselves, and telling the player what comes next. He then chose the new ones line by line.

- **The rules for what anybody says** (owner): nobody hints, instructs or says what comes next, since finding out is the fun; nothing explains a joke or follows its last word; one to three lines each, four where it is worth it. Each speaks from inside their own costume: QA is back from a war, the frontend lead believes in fairies, the backend lead was raised in the jungle, Kubernetes and the DevOps guy talk like the dark land they stand in.
- **Three separate stories.** Code Town: a team replaced by AI agents, and the production database gone. Stack Valley: a checkbox for the newsletter. Release City: somebody wants to release on a Friday, and everybody he visits talks themselves out of it, Management last. He never says a word himself. The CTO opens all three, in three lines at most.
- **Nothing is released any more:** Release City's last screen says "Nothing was released on Friday. Nothing went wrong." Its new ending is in the next section.
- **The story's three cards:** "Your mother tells everyone you're an architect." "She thinks it's houses." (over the whole map), and the CTO: "Let's keep it that way."
- **The title screen** has his name, one line (now "His uncle Mario fixed pipes. He fixes pipelines.", the owner's own, 2026-12-16), and how to play: "#OpenToWork: Mistakes cost connections" or "Premium: Mistakes are a learning experience". The two uncles and the goal are gone; which key does what is in the pause menu.
- **The prompt engineer** has dreadlocks, a hat in red, yellow and green, and something lit, with smoke going up from it (`puffs`): a type, not a likeness of anyone. The smoke stays still for anyone who asked for less motion. (Replaced by a disco dancer, 2026-12-16: see below.)
- **Not yet written again:** what dying says, the remarks, the recruiters' offers, the alerts, Internet Explorer's window, the first two levels' last screens, the ending.
- **Seen** in a browser: the title, the story's cards, the CTO's first lines in Code Town, the pause menu, and the prompt engineer in the level and in the meeting room. **Not seen:** the other conversations in place, or any of it played through.

## The release is a robot, and the red button switches it off; Security flies (2026-12-16)

The owner chose both from drawings (six for Security, three for the robot), and asked for a red button where he had once said green.

- **The release is a robot** as tall as the sky, standing in the middle of Berlin behind the roof of Release City: horns, shoulders, fists, red eyes, and a screen on its chest that says "Release" and how far along it is. Our own drawing of an old kind of thing ([0007](0007-styling-vanilla-css-and-original-assets.md)). It is in front of the far houses and behind the landmarks, so the disco ball and the balloons are behind it, and low enough for its horns to clear the score's band.
- **It gets angrier as he comes** (owner: "it started acting aggressively"): from 90% where the lift lets him out to 99% at the button, its fists go up and down harder, its eyes burn faster, and the whole of it shakes as a fist lands. It goes by where he stands, not by a clock: it never gets to 100%, and there is nothing to lose there. It stands still for anyone who asked for less motion.
- **The red button** stands where the Deploy button did, and nothing on it says what it does (owner: no hints). Pressing it does not end the level at once any more: the clock stops, he stands there and nothing can hurt him for 2.8 seconds (`stopped` on a go at a level, `RULES.shutdown`), while the eyes flicker and go out, the screen goes dark, the arms drop and the head hangs. Then the last screen.
- **Security is a superhero, always in the air:** mask, purple suit with a padlock on the chest, yellow pants over the top, a green cape that never settles. He gives out sudo, so he is the superuser. He is wider than he is tall, the only one who is. The hazmat suit is gone.
- **`?floor=roof` can be finished:** starting on a floor counts every boss below it as beaten. Before, the button did nothing there, as Management was still standing.
- **Seen** in a browser: the roof played live from the lift to the last screen, the robot switching off, and Security in both levels and in the meeting room. **Not seen:** the whole of Release City played up to it.
- **Tests:** the button, the wait and the clock; nobody getting at him during it; the roof walked to the end; the robot's parts inside their picture; Security's two drawings the same size.

## Bricks for databases, a tick on the flag, and an ice bridge (2026-12-16)

- **Level 1 has no databases:** each is a step of the same ground the stair near its end is made of (owner: "the same rocks"). No level had another, so the database tile is gone, and the map's Code Town no longer shows one.
- **The flag has a white tick on it,** not "LGTM": the owner did not want a word on it that players may not know.
- **On the map, Stack Valley's place stands on a bridge of ice** over the lava, with a rail on posts and icicles under it, in place of the grey pipeline (owner: it looked like a metal pad). The pipeline over the sea to the island is as it was.

## Cheat codes for every level, and a check of the whole (2026-12-16)

- **Cheat codes** (owner: "a param… floor, and then you give it a name, and then you can basically start the game and go directly to that floor… in conjunction with premium"). `?floor=NAME` in the address, then Enter on the title: he starts at that place as if he had got there, with nothing said on the way, everyone before it already talked to and every boss before it beaten (`floors` on a level's map, `level.floors`, `startOn`). After a death he comes back there.
  - Code Town: `code-town`, `java`, `security`, `flag`, `ai`. Stack Valley: `stack-valley`, `jungle`, `memory-leak`, `hell`, `kubernetes`. Release City: `release-city`, and each floor by its sign (`lobby`, `marketing`, `sales`, `legal`, `top`, `roof`).
  - With `&premium`, or Premium chosen on the title, mistakes cost nothing.
  - All are written in `src/game/super/cheat-codes.txt`, which C: shows ([0017](0017-my-computer-c-drive.md)): there to be found, not linked from anywhere. A test keeps the file and the codes the same, and every code must stand on ground, out of harm. A code with no ground under it stops the build.
- **Fixed in a check of the whole** ([consistency check](../../.claude/skills/consistency-check/SKILL.md)):
  - Once the button is down, nothing else can be pressed: no pause, so the win cannot be thrown away; and he neither blinks nor glows while the release goes off.
  - A beaten boss stays beaten after a death. Before, Management came back asleep and the button did nothing.
  - Holding Up or Down on the title no longer flips the mode back and forth.
  - Gone: the rack, container and database painters, the database tile, the unused recruiter name for the card, and each conversation's own copy of the speaker's name (the name plates are the one list). The words drawn in the pictures (whiteboard, screen, Gira board, Product's banner) are in copy too.
  - One list of who looks how, for the level and the meeting room; one striped sky for Berlin and hell; one circle, black, white and light colours for the game and the map.
  - Each game's description in the Start menu and search results starts with its title line.
- **Two of the owner's picks from that check** (2026-12-16):
  - On a phone held upright, Super Ale asks in its own words: "Turn your phone sideways. Architects prefer landscape." Thrust Issues keeps "Gravity works better this way." (`TurnSideways` takes each game's words).
  - Jumping through one of the AI's made-up platforms, it says "I may have made that up." "You're absolutely right" is the AI's first line, and only that.

## Thirty story points a level, heads that forgive, and no choice on the title (2026-12-16)

After playing it, the owner wanted enough lives to finish the game, fewer deaths he did not deserve, and to see a 1kup when it comes. Where this differs from anything above, this wins.

- **Every level has thirty story points,** coins and sticky notes together: two 1kups, one per fifteen (`CONNECTIONS.every`, unchanged). Code Town: thirty along the way (six coins fewer). Stack Valley: fifteen in the frontend, fifteen in the jungle, none in hell. Release City: on every stretch, from the street to the roof (it had fifteen, all in the first three).
- **The score bar counts to fifteen, then starts again** (owner: "when you get to 15 out of 15, you get 1 up and you reset"), the way the genre's coin counter does at a hundred. It reads "Story points 7/15": what he has counted towards the next 1kup (`purse` on a go at a level). At fifteen it is a 1kup and back to none. What iOS and what is sold separately take comes out of that count, so with none counted (just after a 1kup) touching them is a hit; a 1kup is never taken back. The level's last screen still says how many he got of the thirty. This replaces "Every 15 story points picked up in a level is a 1kup" above, where what was taken off him did not count.
- **Every level has two 1kups of its own,** one in plain sight and one hidden in a sticky note. Code Town and Stack Valley had them already. Release City's is now hidden in one of two notes on the street, and Legal's 1kup is a coin; Sales keeps the one in plain sight.
- **Heads forgive everyone now, not only bosses** (owner: "even slightly from the side and still be okay to kill"). Coming down on anyone, a stomp lands as long as his feet were in the top two thirds of their body a moment before, from 6 to 12 pixels down (`crownOf`); it was 6 for all. Walking into someone, or jumping up into them, is still a hit.
- **A 1kup shows by the counter:** the number flashes in yellow and "1kup" fades in under it, and out again, over two seconds. For anyone who asked for less motion it is simply there, and the number stays lit. Not with Premium, which has no number.
- **No choice on the title:** his name, one line, and "Enter: start". Premium is a cheat code only, `?premium` in the address, as it was first ([cheat codes](#cheat-codes-for-every-level-and-a-check-of-the-whole-2026-12-16)). This replaces "How to play is chosen on the title screen" above.
- **The walled garden** (owner, after playing it): after Safari and the spinner over its pit, the frontend gets a stretch of its own before the climb. A ramp up out of that pit, an icy dip about two thirds of a screen wide with iOS in it and three story points over it, and a ramp up out of it. Both ramps slope down into the dip, so a bad landing on either slides him back in; iOS cannot climb a slope, so it never leaves. Then a pit with a spinner, and the climb as before. The three story points came from the climb, so the frontend still has fifteen. iOS is gone from the busy stretch by the slider; Android stays there.
- **iOS wants to be touched:** it follows him at 32 px/s, where it was 14. **Touching it is a hit,** like anyone else, and costs no story points. **Stomping it is the purchase:** three story points (a screen repair), and it still breaks open into what it sells separately. Each of those is the same: a hit to touch, one story point to stomp. Never more than he has counted towards the next 1kup; with none, a stomp costs nothing. This replaces "any contact is a purchase" above. The owner: "the best thing to do is avoid".
- **What he pays bursts out of him:** a coin for each story point, fanned out from the top of his head, spinning as they fall away for a second (`spill` on a go at a level). Only to be seen: none can be picked up again. For anyone who asked for less motion, only the remark.
- **iOS and Android are a size up** (owner's pick, A of two): iOS 20×20, Android 18×20, where everyone else is 16×16. Drawn over the middle of where they stand, feet on the same floor, the extra going up, and their name plates with it; their bodies grow to match. On the map's two phones they keep their 16×16 pictures (`PHONE_FACES`): a bigger one would not fit the screen.
- **The Nokia 3310** (owner: "it cannot die… the only thing I can do, jump"), where iOS stood before, between Android and Firefox (`3` in a level, kind `nokia`): our own drawing of the classic blue phone, picked from three after a first, navy one was too dark to see: 22×32, drawn at its size like iOS and Android, so twice his height. A rounded top with the logo strip, the grey-green screen with signal and battery down its sides and a face in it, the curved navi key and the keypad, on two legs. It walks up and down its stretch of floor at 100 px/s, nearly his pace, turning at the pit and the foot of the ice hill. Nothing gets rid of it, like the goblin and Postgres (`lasting`): a stomp is a bounce and it walks on, sudo does nothing, and touching it is a hit. It is jumped.
- **The frontend's climb has no floor under it:** from the pit after the walled garden to the ledge with the pipeline, a fall is a death (owner: "even more complicated").
- **Nobody by a pipeline** (owner: "where the pipe is, no enemy there"). The recruiter's card in the sky, which turns up over his head wherever he is, no longer turns up within seven tiles of a pipeline or lift he goes down or comes out of (`CLEAR`), as it already would not over someone he is about to talk to. The recruiters down ropes over the climb hang among its first spinners, well before the pipeline. A test keeps every enemy written in a level seven tiles clear of both ends of every pipeline and lift.
- **Tests:** the count to fifteen and back to none, and purchases out of it; iOS a hit to touch and three story points to stomp, only what he has, the coins bursting out and gone; what is sold separately a hit to touch and one to stomp; the card away from pipelines; nobody written by one; eight spinners in the frontend; thirty story points and two 1kups, one hidden, in every level; Stack Valley's fifteen, fifteen and none; story points on every stretch of Release City; a stomp coming down a little from the side.

## A recruiter on a winged beast, and the coffee by Chrome (2026-12-16)

- **The card in the sky is the frontend's alone** (owner: "that's something specifically for the front-end level only"). Hell's is gone.
- **In hell, a recruiter rides a winged beast over the Docker pen** (`D` in a level, kind `rider`), where Security has just handed over sudo (owner: "that's where it's better to have the power of the security"). The owner picked the grey wings of two drawings; it is our own dark beast, long neck, horns, a red eye, lit grey along its top so it shows on hell's sky, and no name or design from the books or films ([0007](0007-styling-vanilla-css-and-original-assets.md)).
  - While he is over the pen, it makes a pass every 1.4 s: in from one side, a dive in an arc down to just over his head and up again out of the picture, in 3.4 s, the next from the other side. It throws two offers at him on each pass, and says one in a bubble, as any recruiter does.
  - It is a recruiter like the others: touching him is nothing; a stomp sends him up and away ("I will circle back") and he comes round again; with sudo, touching him is the end of him and his beast.
  - **A second one over Terraform's bridge,** the one that comes and goes after the goblins (owner: "not on the goblins, but right after. As soon as I get there"). Each comes from when he is six tiles short of where it is written to when he is twelve past it, so this one waits until he is off the goblins' backs, and leaves him be by the DevOps guy; the pen's starts as he gets into the pen.
- **Docker's whales have a name plate,** "Docker", like everyone else (owner: "it's quite obvious, but I would add it anyway… it's a lot of Dockers, but it's fine"): the ten in the pen and the ones Kubernetes drops in its fight. Only the AI's sub-agents go unnamed.
- **Internet Explorer's window waits for OK** (owner: "being able to click OK, to press enter… and then you unlock"). It no longer goes by itself after three seconds: everything hangs until OK is pressed, with Enter, as in a dialogue, or Jump on a phone (`pressOk`). For the first 0.6 s the button is greyed out and does nothing, so a key held as IE went down cannot close it unseen; then it is the default button, black with a thick border. As after a conversation, the press does not make him jump, and he gets a moment. This replaces "for three seconds… then it goes by itself" above.
- **The frontend's moka pot is on Chrome's terrace,** at the start, beside him (owner: "I need it there, 100%"), where it was up on the shelves of ice.
- **Tests:** the passes, both ways, from out of the picture to where he is written; two offers a pass; low enough to land on; touching, stomping and sudo; the drawing; one recruiter of each kind in each stretch of level 2; the moka pot by Chrome.

## Cheat codes in Documents, as links (2026-12-16)

The owner: "rather than you need to copy, make them links… so I can click on them, and automatically it launches the game", for both games, and "put them in documents… they don't have to be so hidden".

- **Documents › Cheat codes** holds a file for each game, `super-ale.txt` and `thrust-issues.txt` (`copy.cheatCodes`; `src/content/cheatCodes.tsx`). (Since 2026-12-18 each is `cheat-codes.txt` in its game's folder in Programs, [0020](0020-games-folders.md), and the old addresses redirect there.) Like Documents' other files, they share its page (`/documents/cheat-codes/super-ale.txt`). `src/game/super/cheat-codes.txt` is gone from C:.
- **Every code is a link,** written as its address from the site's root (`/programs/super-ale?floor=roof`), since the site cannot know which root it is served from. A link opens the game in its window with that address; a game already open is started again, so that the code takes hold (`visit` in `src/os/os.tsx`). With Ctrl, Shift or the middle button it is an ordinary link.
- **Laid out for a font that is not monospaced:** the link on a line of its own, what it does under it and set in a little, by level, left to right. Each of Super Ale's places also has a "with Premium" link, and Premium has one of its own. The list comes from `level.floors`, so a new place cannot be left out; a test keeps its lines and the codes the same.
- **A link in Notepad's text gets the drawn pointer,** not the text cursor: it is something to click.
- Thrust Issues' cheats are in its file too, each with a link ([0009](0009-game-gravity-flyer.md)).

## More help, a disco prompt engineer, and no safe corner (2026-12-16)

The owner played all three and asked for the game to be "a little bit more going": more help where people give up, and a few fixes. This replaces what the sections above say where they differ.

- **The prompt engineer dances** (owner: "the Saturday Night Fever design… very easygoing", then "take inspiration from Elvis"): a big quiff that ends in a sharp point out to the left, sideburns, solid black sunglasses, a grin, a white suit with the shirt open to a V and no belt (a belt made him look like a karate kid), one hand pointing up, trousers straight and then flared out to the sides, and black shoes under them, narrower than the flares. He is 18 by 18, a little taller than everyone else and wider for the point of his hair; in the meeting room only Management, twice as tall as anyone, is drawn at half the size. Our own disco dancer, an old type, nobody's likeness ([0007](0007-styling-vanilla-css-and-original-assets.md)). The dreadlocks, the hat and the smoke are gone, and `puffs` with them: the owner thought the smoker could offend. His first line is "It's just vibes. Hee!" (owner: "it just vibe, hee"); the second stays.
- **The map:** every place's name plate is under its pad, the same way for all three (Release City's was off the top of the screen). The ice bridge under Stack Valley is now only an arch over the lava with the pad on top (owner: "that's too elaborate"), so the pad moves onto the middle of the river.
- **Stack Valley's frontend:**
  - A second moka pot on top of the ramp out of iOS's dip, before the climb (owner: "what you're about to face afterwards, it's quite intense"). The one by Chrome stays.
  - Two recruiters down ropes over the climb, not three: the middle one is gone, so the two left are apart.
  - After the slider, a stretch with nobody on it but Security, and a bump of ice to go over; then Android, the Nokia and Firefox, as before. Dying after it means facing them without sudo: that is fine (owner).
- **The jungle:** Security right after the second QA, before the microservices (owner: "you get QA and you get security… and you go"), with "Embrace your vulnerabilities". A moka pot on the step after them. The batch jobs, the bats, loop on and on, never hanging still (owner: "rolling continuously, just because it's nice"); each loop starts his way.
- **Hell:** a moka pot where Security stood, at the Docker pen (owner: "having the coffee, it's better than having security"); the one before Kubernetes stays. A 1kup over the middle of the lava field, on the third parties' way. The DevOps guy says "You shall not deploy!", with the exclamation mark (owner: "it's important").
- **Kubernetes has no safe corner** (owner: "if you stay… on the left corner… you'll never get either a fireball or a Docker"). Its gaze now sweeps from wall to wall, and the first container of each three drops where he stands, wherever that is, so he has to keep moving. A simulation of standing against the left wall had fire landing there only after the change.
- **Release City:**
  - **A wall over Product** in the lobby, from the top of the building down to his head: he cannot be jumped, and the board only comes once he has had his word (owner: "the only way to move past is to actually move through him").
  - The higher floors get more help. Security out of the lift on Sales and on Legal (sudo keeps the board off him for its eight seconds, not falls), a moka pot on Sales's ground and one half-way up Legal. The lobby and Marketing are as they were.
  - A 1kup past Marketing, before the lift to Sales.
- **Three 1kups in levels 2 and 3, against "two per level" above** (owner: "although it's a violation of our rules… so we give more aids"). Level 1 keeps two.
- **New lines for the three new Securities,** the owner's picks of three each (Sales's with "Monday" for "Friday"): the frontend's, "Two-factor? I have six. / I haven't been home since March."; Sales's, "Release today? The pen test is booked. / For next Monday."; Legal's, "Badge, please. / That's a sticky note with 'admin' on it."
- **Seen** in a browser: the prompt engineer on his spot and in the meeting room; the whole map with its three names, and the arch; frames painted from the game's own code of the frontend's new stretch, the lobby's wall and Sales's start. **Not seen:** any of it played by hand.
- **Tests:** the moka pots where the owner put them; the stretch with only Security, and its bump; Security after QA, before the flock; the pen after a moka pot and no Security in hell; the 1kups' count and places; the wall over Product; the names under the pads; the batch jobs never resting; Kubernetes's gaze reaching the wall, and a container dropping on him there.

## Rebalanced from the whole map: an offer to land on, fewer cards, a pen that goes round (2026-12-17)

The owner went through every level laid out end to end (a dev-only page, `src/game/super/overview.html` on the dev server, drawn from `rooms.ts` with the game's own art) and asked for these changes. Level 1 stays as it is ("very equilibrated"). This replaces what the sections above say where they differ.

- **A recruiter's job offer can be landed on.** It is a plate with "JOB OFFER" on it, white on his letterhead's blue, with wind behind it: the flame's shape, in white (`WIND_TAIL`), so it does not read as fire. Landing on it gets rid of it and he bounces off, as off anyone; touched any other way it is still a hit. All of the plate can be touched (`shotBox`), not the 7×8 of other shots. Touching a recruiter himself is still nothing.
- **Stack Valley's frontend:** the card in the sky turns up only while he is about where it is written, from six tiles short of it to twelve past it (`PACE.card`). Before, one card turned up all the way along, also after Security and over Safari. There are two now:
  - **Over the slider** across the first pit, from as soon as he is down the slope from Chrome (owner: "that comes off, and you need to fight it back"). None by Chrome itself, and none before Security.
  - **None by iOS** any more: there was one, and it went. Even moved into the dip it came too late, once he was past (owner: "just remove it from there… there are gonna be plenty of recruiters afterwards").
  - **iOS is bigger and fast** instead (owner: "really fast… I don't want to be able to escape"): drawn 30×30, its picture half as big again with every other pixel doubled (`IOS`), the whole apple to touch, at 90 px/s, against his 110. It no longer follows him, which had it waiting for him at the near side of its dip: it **patrols its dip, up and down like the Nokia**, from its far side (owner). Stomped, it costs story points and breaks into the four things sold separately, as before. Its ramps still keep it in its dip.
  - **On the climb,** between the two ropes, which stay: three recruiters among its spinners (owner: "the challenge is actually to move around among them"), with the moka pot before it.
- **The jungle:**
  - The recruiter down a vine after Kafka is gone. The other one is over the middle of the second tortoise, with a 1kup under him (owner: "if you want that, you need to fight for it").
  - More Grafana alerts: one at the start of the first pond, one at the end of the last pond before QA (three in it), and in the second water one wherever there is no lily pad, the tortoise's two ends included. The ones in the same water jump one after another, left to right, each as the one before is at the top.
  - Four more tiles of ground before QA, so that the new alert keeps seven tiles from him, and five more after him. Then, in turn: no Security in the jungle and a moka pot in his place; and then, **Security back** (owner: "it's nicer to actually have security once you get there"), seven tiles further on, with **a pond three tiles wide and one Grafana alert in it** between him and QA ("the simplest things ever"), seven tiles from each of them. Seven more tiles of ground before the step, the queue and the flock. The moka pot right after the flock stays.
  - **The memory leak:** the water rises at 32 px/s, not 14, and all five clods of the stair drop a moment after he lands, like any broken block.
- **Hell:**
  - **The Docker pen goes round,** and the rider over it is a tile higher: superseded the same day by the stream below.
  - **The lava field is four tiles wider,** twenty-four, so that every third party, the last included, runs over lava only, with a tile to spare at each end. The 1kup is still over its middle.
- **Seen:** the levels in the overview page. **Not seen:** any of it played by hand. The leak's pace is a first guess: at 32 px/s a jump up every three quarters of a second keeps ahead of it.
- **Tests:** the offer landed on and touched; the card only near where it is written, and over the slider, iOS and the climb but not Chrome or Safari; alerts in sequence; the lava under every third party's run; the 1kups' count; Security and the moka pots in the jungle.

- **Security is there only while there is something to get from him** (owner: "it's nice to show something when there is something to get"): once he has handed over sudo he is gone from the level, in all three levels, after a death too, as a moka pot is once drunk.

### Docker's whales: a stream out of a forge (2026-12-17)

The owner wanted the whales to fall somewhere and keep coming, "never a hole in the chain", to be ridden, and the recruiter off them. He picked **the forge** from three sketches (a pale citadel, a portal, a forge).

- **The stretch:** out of the pipeline, the moka pot, a pit two tiles wide with no bottom, then thirty tiles of lava, and the forge on the ground at the far end. Written as a run of `<` in the floor's row over lava (a lift of kind `stream`, `lifts.ts`).
- **The whales swim at him,** out of the forge's mouth, left along the lava, one every 48 px, and over the pit's edge, where they fall out of the picture; then round again, never one missing. Between two of them is 28 px of lava: wider than he is, so he cannot walk from one to the next, only jump (owner: "I need to jump from one to another, and that's the only way to cross"; at 4 px apart, as first built, he walked across). They are **platforms now, not enemies**: he stands on their backs, the containers, and they carry him back towards the pit while he goes the other way. Standing still, he goes over the edge with them. A simulated player who picks a longer or shorter jump to land on a whale gets across in about six seconds and nine jumps.
- **The forge** (`FORGE`, `forge` in `art.ts`): a furnace of dark stone in courses, a chimney with smoke, molten metal behind a window with a whale-shaped mould in it, and low on its left the mouth the whales come out of, glowing. A whale shows only as far as it has come out of the mouth. **Each whale has its plate, "Docker",** as Kubernetes's do; **the forge has none** (owner: "otherwise it seems like the factory is the enemy while it's not").
- **The Docker pen and its whales as enemies are gone** (`d` in a level, kind `docker`), and with them the high bounce off them. Kubernetes's whales are as they were.
- **The recruiter on the winged beast is over the first fire past the forge,** and comes as he lands off the whales, not while he is on them; the one over Terraform's bridge stays.
- **Seen:** frames painted from the game's own code: the pit with a whale going over, the stream, the forge with whales coming out. A simulated run across, and one hopping. **Not seen:** played by hand.
- **Tests:** lava under the whole stream, a pit before it and ground after it; a moka pot before it and nobody on it; the gaps all the same, too wide to walk and within a jump; crossed by jumping, from five different moments, and never by walking; standing still carries him into the pit; the whales clipped at the mouth; the rider over the first fire, coming only once he is off the whales; the iOS card not before the dip; the jungle's moka pots and no Security there.

### After another go (2026-12-17)

- **The moka pots come back after every death,** in all three levels (owner: "otherwise, on the first run it's easy; the other runs are complicated"). Who he has talked to he still keeps, and Security, once he has given sudo, stays gone.
- **No recruiter in the jungle any more:** the last one, over the second tortoise, is gone; the 1kup over it stays.
- **Two recruiters in hell, and two only** (owner: "2 only, not 3"): each rider makes one pass, when he gets to it, and is gone; stomped, he flies off and does not circle back, whatever he says. One over the first fire past the forge, one over Terraform's bridge. Before, each came round again for as long as he stayed near, and the first one, while he waited out the fires, looked like a third.

### Senior, Principal, a new leap, and words over his head (2026-12-17)

The owner chose each from sketches.

- **The Senior is only taller,** eight pixels, and no wider than the Junior (owner: "no reference to fat"). Three rounder ones were drawn and turned down.
- **A third size, the Principal:** a moka pot taken as a Senior. **Gold armour**, the owner's pick of ten (gold, silver, bronze, onyx, crimson, a knight, crystal, a robot, a power suit), from the spirit of the golden armours in an old anime, our own drawing ([0007](0007-styling-vanilla-css-and-original-assets.md)): a crown with a red stone over his beard, **shoulders flat on top and straight out, closing in a triangle to the arm** (owner: "not pointy… flat, triangular"), a breastplate, gauntlets, a belt, greaves. As tall as a Senior, 20 pixels wide, drawn over the middle of the same box: being bigger is no harder to play. A hit takes him out of the armour, a Senior again; another moka pot as a Principal does nothing more. No remark is said for either: the coffee's and the hit's lines are about Seniors and Juniors (`PRINCIPAL`, `principal` on the hero).
- **A new leap, for all three** (owner's pick, "B", over legs apart): the front knee up to the waist, the back leg straight behind, the front arm forward to the elbow and up, a fist beside his face. The Principal's is a gold gauntlet; the gold bar past his crown that the owner could not read is gone.
- **Words over his head** (owner: "so I can see it right away"): 1KUP, SENIOR, PRINCIPAL and SUDO float up from over his head and fade, in 1.4 s (`cheer`, `copy.superAle.cheers`). The remark in the score line stays as it was.
- **Seen:** frames painted from the game's own code of each size standing and leaping, and each word. **Not seen:** played by hand.
- **Tests:** the sizes of all three; the leap's feet; a moka pot making a Senior, a second a Principal, a hit a Senior again, a death a Junior; the words, and their going.

### Debugging: becoming a Principal pauses everything (2026-12-18)

The owner's idea ("you become principal. Boom, you unlock debugging"), from sketches he chose and corrected.

- **For three seconds after he becomes a Principal, everything hostile stops** (`RULES.debug`, `debug` on the play): every enemy at a breakpoint, whatever is in the air hanging there, the Gira board, the fires, the deadline clocks, what moves and the memory leak. The world's clock stands still, sprint and all. He moves, nothing can hurt him, and **whatever he touches is gone on the spot, as with sudo** (owner: "just destroy it on the spot"), but for a third party, a database, the Nokia and a boss. After the three seconds he is a Principal as any other. The people on his side are not enemies, and are left as they are.
- **How it looks:** an icy, "a little bit pyrotechnical" wave out from where he became one: a flash, three rings broken up so they sparkle, sparks white, pale blue and a little gold (`debugWave`), drawn under him, so it is plainly him changing, with PRINCIPAL rising over his head. As it passes, everything but him goes dim and cold; **a red breakpoint dot over every enemy's name plate** (owner: "above the label, not on the enemy") (`breakpoint`); and across the top a banner, **PAUSED IN DEBUGGER**, a dot more each second, three, and then everything goes again. No word over each enemy, and no stars round their heads: they were drawn, and left out.
- **More coffee in the jungle,** so that it can happen: a moka pot on the bank after the second water, so the one right after the flock and this one, with the water between them, make a Principal of him if he gets across alive. Level 1 already has two near each other, by the start and a third of the way in.
- **Seen:** frames painted from the game's own code of the flash, the wave and the pause. **Not seen:** played by hand. **Tests:** for three seconds nothing moves and nothing hurts him, and the clock stands still; after them, everything goes again.

### No Security; coffee instead, and debugging that adds up (2026-12-18)

The owner played the Principal and decided against a flying sudo (sketched: a cape, a badge, a suit), and against Security as he was: "we just have coffee machines".

- **No Security in any level.** Where each stood (level 1 before the hard part; level 2 after the frontend's slider and before the jungle's flock; level 3 out of the lift on Sales and on Legal) there is a moka pot. His drawing, his lines and sudo are kept in the code, for a use still to be found (owner: "I will reuse it"); the cheat code `security` in level 1 still starts him there.
- **Debugging lasts 5 seconds, and adds up:** every moka pot he drinks as a Senior or a Principal sets it off (a Senior becomes a Principal; a Principal stays one), with a new wave, and one while it lasts adds 5 more (owner: "it's cumulative").
- **Only what hurts stops** (owner: "the turtle, the log, or the bridges should keep working… the falling blocks should still be able to fall"): every enemy, whatever is thrown, the fires and the deadline clocks' hands (they keep a clock of their own, `still`, that stands while he debugs), the Gira board and the leak. Lifts, sliders, logs, tortoises, spinners, lights, Terraform's bridge and broken blocks go on, by the level's clock, as does the sprint.
- **The banner no longer counts dots:** under PAUSED IN DEBUGGER a red bar empties as the seconds go, "similar to the one that we use for notifications".
- Superseded above: three seconds, and the world's clock standing still.

### Lava as a hit, a recruiter at iOS, and how debugging looks (2026-12-18)

- **Lava and water are a hit, not death** (owner: "I should not die regardless… the only place which I die directly is if I fall into a pit"): a Principal is a Senior again, a Senior a Junior, and he is thrown back up out of it and back the way he came (`scalded`); a Junior dies. Just hit, it only throws him out. The memory leak's water is the same. A pit with nothing at the bottom still kills him outright.
- ~~Debugging, he walks on lava and water~~: taken back the same day, below.
- **Debugging, only the sky and the enemies go dim** (owner: "so I can see what's still functioning"): the ground, the blocks, the lava and whatever moves keep their colours; the enemies are drawn apart and dimmed by themselves (`enemyLayer`). **He flashes** through the colours of sudo, nearly white and back, slower as it runs out, without sudo's sparks.
- **A recruiter on a rope over iOS's dip,** ahead of him as he lands in it. Every recruiter on a rope now waits until he is within eight tiles before coming down (`PACE.roperNear`), so that he is there in front of him, not whenever.

### Harder again: lava while debugging, a moka pot less, and whales out of a portal (2026-12-18)

The owner found the jungle "way too easy".

- **Debugging is no help with lava or water** (owner: "you still need to jump and be agile… you can only defeat enemies"): they are a hit as always, a size less and thrown back out. Walking on them is gone. The leak's water, standing still while he debugs, is water all the same.
- **No moka pot right after the microservices:** the next is on the far bank of the second water.
- **Kubernetes's containers come out of a portal** (owner: "they need to appear a little bit higher so I can see them… a small portal opening"): a small blue portal opens 112 px over the floor, where the container is to drop, and stays open 0.7 s before the whale drops out of it; till then nothing of it can be touched (`opening`, `portal`). Before, the whale appeared at the eye's height and was on the floor in half a second.

### The frontend, to be faced (2026-12-18)

The owner, from a drawing he approved: "I really want the user to face every enemy… otherwise, you just fly through".

- **One moka pot in the frontend,** on Chrome's terrace: none where Security stood, none after iOS. No Principal, no debugging there.
- **No bump of ice after the slider:** flat floor, so that Android and the Nokia can come up to its edge as he crosses.
- **Three sticky notes over the slider,** to hit as he rides it; the 1kup is no longer over it.
- **A climb from the top of the scroll bar:** three steps of ice up to a 1kup at the very top of the level, and two down to the shelf and the hill before Safari, so that it brings him back where he was (owner: "going up and going down brings you always back to Safari").
- **A sticky note shows what it pays:** hit, its story point jumps out of it and fades, as a hidden 1kup does (`chime`). Notes always counted as story points; nothing showed it. With the three new ones level 2 has 33 story points; the others keep their 30.

### Jumping with the button held (2026-12-18)

With the jump button kept down he keeps jumping: up, down, and up again the moment he lands, until the button is let go. Before, a held button did nothing after the first jump. A press that closes a conversation or Internet Explorer's window still never makes him jump, even when it is kept down. (Undone on 2026-12-21: one press, one jump. See "After the review".)

### After a play-through (2026-12-18)

- **Level 1:** no moka pot before the AI.
- **Level 2's frontend:** the climb from the scroll bar is two steps, and the 1kup sits on the second, low enough to be seen from the top of the scroll bar. It was on the level's top row, under the score's band, where neither it nor he could be seen.
- **Postgres's clearing:** an endpoint at its start, Postgres in the middle, and a recruiter down a rope at its end, before the step to QA (seven tiles clear of QA, as everyone he talks to is). Superseded: Kafka took his place, below.
- **The lifts:** every scroll bar goes there and back in 4 seconds, not 6, so nobody waits long enough for the board to catch up.
- **Legal:** the first recruiter comes down his rope as he steps out of the lift, so he meets him moving and can jump him; he hangs over the gap before the first broken block, seven tiles from the lift. The last clock moves from just after the last block to just before it: he waits for its hand, gets onto the block, and from there its hand never reaches him, nor on the ledge after it.
- **The top floor:** no QA. Stepping out of the lift saves his place already.
- **Management** walks back across his arena on the floor, at the same pace as before; he never leaves it.
- **Debugging** stops as he comes into a boss's arena, awake or not: the colours come back, and the boss is fought. On the top floor the moka pot is inside Management's arena, so there it only makes him a Principal.
- **Kubernetes's containers:** the portal opens a tile lower, six tiles up. Landed, a whale goes left whichever side he is on, out of the picture, and is gone at the first wall or edge it meets. They no longer run out of time where he can see them.
- **Internet Explorer's window** is drawn over debugging's dots and wave, and the word over his head waits while it is up: nothing is written on its OK button any more.
- **The frontend's first card is gone.** Over the slider it went from before it to after it; moved by the scroll bar it was no better (owner: "remove the first recruiter entirely"). The frontend's only card is the one on the climb. Superseded: four fixed ones, below.
- **The bump after the slider is back,** right at the pit's far edge with no floor before it: a slope up, a tile of ground, a slope down, then flat floor to Android and the Nokia (owner: `\__ pit /|\__`).
- **The map:** leaving the ending puts him back where the level he has just won is, as leaving any level already did.

### Recruiters' cards, each in its place (2026-12-19)

The owner: cards "can shift position, while the rope ones seem more fixed. I'd like to use only modal in the frontend, but they need to appear in a fixed position, not moving around."

- **A card turns up where it is written, every time,** no longer to one side of him wherever he is. It still comes and goes while he is about there (`PACE.card`: from ten tiles short of it, so that the one over iOS's dip is there as he gets to the top of the ramp down into it, to twelve past it).
- **Two ways in:** `N` slides down into its place, as before; `U` fades in from a little below it (owner: "a modal does not necessarily appear from the top, it can simply fade in even from below").
- **The frontend has only cards, four, no ropes:** one over iOS's dip, high enough to react to (owner: "not too close to the ground"); one high over the start of the climb, clear of the spinners (owner: "above the carousel, with some distance"); and two under the line of four spinners at its top. The three on the climb fade in. The draft was approved before it was built.

### The jungle's recruiters, high up (2026-12-19)

- **Kafka at the end of Postgres's clearing,** where a recruiter came down a rope: he came too close to the ground (owner). It flies at the height of the other one.
- **A recruiter on a rope high over the first three stones of the memory leak,** at its left end, and **another over the last of the long water,** before QA on its far bank (owner). Both hang nine tiles over the water.
- **QA's save point between them stays safe.** Kafka flies a little nearer Postgres than the recruiter hung, and the recruiter over the leak is two tiles past its third stone: any closer, and both hit him as he stood where he comes back after a death. A test stands at both of the jungle's QAs for 30 seconds.

### The check before the branch went up (2026-12-19)

- **Colours back home:** the debugging banner, its dimming and the words over his head had theirs in `render.ts`; they are in `art.ts` with the rest ([0013](0013-one-design-system.md)).
- **Leftovers out:** Management's jump, which nothing used once he walked, and QA's lines on the top floor, where she no longer stands.

### Security and sudo are gone (2026-12-19)

The owner: "remove everything about security". He had no place in any level since the moka pots took his (2026-12-18), and no new use was found for him.

- **Out of the code:** his drawing and his cape, his letter in a level (`S`), his lines, sudo with its remark, its word over his head and its sparks. Debugging is the only superpower left. Its flashing, which was sudo's, stays (`DEBUG_FLASH`).
- **The cheat code `security` is `hard-part`:** the same place in level 1, before the hard part.
- The sections above that speak of either are history.

### Level 3 made simpler (2026-12-20)

The owner played level 3 again: "we need to simplify a little bit".

- **No more fires on the ground** (owner: "remove them everywhere"): the one on the street and the two in hell are out, and so is everything behind them: the letter `f`, `burning`, the drawing and their tests. The flame behind whatever is thrown, the deadline clocks' hands and Kubernetes's gaze stay. The sections above that speak of fires are history.
- **A moka pot out of the lift on every floor of the building,** three tiles from it, the lobby to the top floor. The lobby's is two tiles past Product (owner: "after the talk with product"): drunk before it, debugging was spent on a floor where nothing had started. On the top floor it was in Management's arena, and is now before it.
- **Sales's second moka pot is half-way,** on the block he waits on for the ledge that slides; it was ten tiles after the first. Legal's, half-way up, stays where it was.
- **Sliders and scroll bars go there and back in 3 seconds,** not 4 (owner: "definitely faster", not "significantly"). Everywhere, so in level 2 too: its slider, its scroll bar and the jungle's log.
- **Management is drawn on the floor.** He has walked on it since 2026-12-18, but his picture was drawn 24 pixels over where he was, and 7 to the left, so a jump at what could be seen missed. The drawing lifts any picture taller than a tile, and his place already allowed for it.
- **Tests:** a moka pot out of the lift on every floor, in the lobby only after Product's talk, and one half-way on both climbs; Management's picture, painted, with his shoes on the floor in everything he does.

## The title screen: him, peeking (2026-12-17)

The owner wanted the first picture of the game to be his own, not the map: "my bald head… peeking from the border", in the game's pixel style, and sent three photographs of himself peeking over a cushion. He chose from three sketches (on a warm wall over the cushion; the grin over the map; under the stars over a wall) and then went round it four times.

- **The picture** (`drawTitle` in `render.ts`, `peeking` in `art.ts`): night and stars, as on the story's first card; a wall of level 1's bricks along the bottom; a green pipeline on the right; and his head, a little left of the middle, peeking up over the wall, eyes up and to his left, at the pipeline (owner: "it gives the idea what I'm looking at"). Only his eyes and the top of his nose show over the wall.
- **His head:** completely bald, and shining (a wide glow, a bright streak, a twinkle, light along the curve); thick brows; an ear each side; and **sideburns on the edge of his face, against each ear**, from the top of the ear down, about five pixels wide, speckled brown and brownish grey a little darker than his skin, not as dark as his brows (owner: "attached to the ear… on the border of the face"). No glasses: a version with his own (big, soft-oval, reddish tortoiseshell, silver rivets) was drawn, and he chose the one without.
- **The words go over the sky at the top** (`game__menu--top`), not in the middle, and nothing dims the picture.
- Painted once, the first time it is shown.
- **Seen** in the running game, in a desktop-sized window and in a tall narrow one; Enter still goes on to the story. **Tests:** the drawing stays in its box, shines on top, and has its sideburns on both sides, on the edge of his face by the ears, none higher than the ears.

## The ending: four screens, and his only words (2026-12-20)

The owner wanted an ending when all three are fixed: "something about the architect, something funny, but nothing big". He picked the CTO's question and the hero's answer from three, and asked for a screen first that plainly says the game is done, a close-up on him as he answers, and a last line. This replaces "The epilogue" and every earlier ending above.

- **Four screens,** read with Enter like the story's cards; Esc goes to the map (`ENDING_CARDS`, `drawEnding` in `render.ts`; `superAle.ending`):
  1. The map with all three ticked, dimmed: "Game completed", "All tickets are done for this week."
  2. The meeting room, the CTO: "So. Is it fixed?"
  3. Him alone against the meeting room's wall, three times the size he is across the table, head and shoulders over the words' box: "It depends." His name over the words is "Ale" (`names.hero`). They are the only words he says in the game.
  4. Night and stars: "To be continued… next week."
- **Gone** (owner): "That was the week.", "They were the wrong three.", "No engineers were harmed. Several were paged." and "Reopened."
- **Nothing new drawn:** the map, the meeting room, his own drawing and the story's night sky.
- **Seen** in the running game, all four in order, reached by a shortcut in the address that was there for the review only and is gone. **Not seen:** the ending reached by playing.
- **When it comes** (owner): every level has its own beginning and end; the ending comes as soon as all three are fixed, after the last screen of whichever level was finished last, in any order (`endsGame` in `map.ts`). A level played again once all three are fixed does not bring it back.
- **Tests:** the five lines word for word, his name, that nobody in a conversation has his face, and the ending due on the last of the three in all six orders and on no replay.

## Sound effects (2026-12-20)

The owner asked for "8-bit sound effects… very, very simple, very, very retro", heard them all on a page of buttons first, and chose again from numbered options wherever one was not right: the jump, the stomp, the pipeline, the broken block, meeting QA, what is thrown, and both of a boss's. Music is to follow, once he has chosen it.

- **Made in the browser, not played from files** (`src/game/chip.ts`): pulse waves (thin, bright, hollow), a triangle and noise, which is what an 8-bit chip had. Nothing to download, and every sound is our own ([0007](0007-styling-vanilla-css-and-original-assets.md)). The chip is shared with Thrust Issues ([0009](0009-game-gravity-flyer.md)).
- **The game's rules know nothing of sound.** `heard` (`sounds.ts`) compares the game before and after each step and says what that step sounded like; the window plays it. So the rules stay as they were, and what makes a sound is tested like everything else.
- **What makes a sound:**

  | In the game                                               | Sound                                             |
  | --------------------------------------------------------- | ------------------------------------------------- |
  | A jump                                                    | A soft bloop going up                             |
  | A story point                                             | Two quick high notes                              |
  | A sticky note ticked                                      | A low bump, then a bright ding                    |
  | A stomp, and anything touched while debugging             | Two notes going up                                |
  | A stomp that costs story points (iOS, and what it sells)  | The story point's notes, going down               |
  | A size lost (Principal to Senior, Senior to Junior)       | A harsh buzz going down                           |
  | Dying, whatever of                                        | A long slide down                                 |
  | A moka pot                                                | Six notes climbing                                |
  | A 1kup                                                    | A five-note fanfare                               |
  | His place saved by someone                                | Two voices climbing together, over a bass         |
  | Down a pipeline                                           | Five soft steps down, then a low note             |
  | A broken block                                            | A creak while it holds, a drop, and a thud        |
  | Something thrown, within the picture                      | A laser: thin, fast and falling                   |
  | A stomp a boss feels                                      | Two clashing notes and a thud                     |
  | A boss beaten                                             | Bells climbing to a long chord                    |
  | A flag sent up its pole, and a level won without a button | A short jingle                                    |
  | The red button                                            | The longest: a rumble up, then everything at once |

- **Left out:** the table at the top promises a `WONTFIX` for an empty `TODO`; no note in the game is empty, so there is nothing for that sound to go with. The fire where Kubernetes's gaze falls makes none: it never stops. Nothing off the picture is heard.
- **Switching it off:** the pause menu's last line, "Sound: on", and Enter switches it. It stays in the menu. The machine remembers (`finestre.sound.v1`), for every game.
- **It starts with the first key or tap,** because a browser allows nothing sooner. Nothing sounds while the game is paused, in a dialogue, or in a window that has lost the keyboard: nothing happens then.
- **Tests** (`sounds.test.ts`): each sound from the change that makes it, and silence where there should be: a dialogue, a death's other news, a shot already in the air or off the picture, a remark still on screen a step later.
- **Later:** music (level 1 has its song since: see "Music" below); a volume control with the clock in the taskbar, if the rest of the site ever makes a sound.

## Sounds around the levels (2026-12-20)

The owner: "the rest of the game has other sound effects, like the menus, like the pause… working in the map… choosing the level, even talking… blah blah blah… just to mimic the talking". He heard two or three numbered options for each of fifteen places and picked one for every place.

| Where                       | Sound                                                   |
| --------------------------- | ------------------------------------------------------- |
| Off the title screen        | Four bright notes up                                    |
| The story's next card       | A page turning                                          |
| Walking on the map          | Tick-tock: two low notes in turn, six steps to a second |
| Arriving at a place         | Two notes, ta-da                                        |
| Into a level                | A short call to work: five notes over a bass            |
| Up and down a menu          | One soft note: higher going up, lower going down        |
| Choosing (Enter)            | Two notes up                                            |
| Going back (Esc)            | The same two, down                                      |
| Pausing, and carrying on    | Three notes down, and the same three back up            |
| Someone talking             | A mumble for each line as it comes up                   |
| Back after dying            | A sparkle                                               |
| Game over                   | Four slow notes down                                    |
| The ending's first screen   | A proper victory tune: melody, second voice and bass    |
| Internet Explorer's window  | Bonk, bonk: two low clashing notes, twice               |
| Debugging starts, and stops | A slide down to a long low hum; a snap and a slide up   |

- **Talking** is never the same twice: seven to ten syllables on random notes around the speaker's own, with a pause now and then. Three pitches: low for the bosses that speak (the AI, Kubernetes, Management), high for QA and Customer Care, the middle for everyone else. The first words of a level wait for the notes that brought him in. The story's cards and the ending's screens only turn their page.
- **Internet Explorer's window and debugging** are read off the game like the rest (`heard`). The others belong to the screens, so the window plays them where it handles the key or the tap.
- **Ours, by extension:** OK on Internet Explorer's window, "Again" after game over, and leaving the results sounds like any choice or going back; Esc out of the ending, like going back. Leaving the last level's results plays only the ending's tune.
- **Still silent:** pausing because the window lost focus, his head on a plain block, a boss waking, Java's charge, a recruiter coming up, the water rising.

## Music (2026-12-21)

The owner looked for music to use and found none he wanted: the public MIDI libraries are "either classic stuff that I don't want" or too little he would enjoy, he wants no licences to deal with and nothing to buy, and his own recordings could not be turned into notes (a machine's transcription of one sounded "nowhere near like it"). So the songs are written for the game, note by note, from his themes. He hears each as a sketch on a page of its own before it goes in.

- **Level 1 first.** His brief: take inspiration from the first-level song of the genre's best-known game, because level 1 is a nod to it; "it doesn't have to be the same". The feel is from there (fast, major, short notes that land off the beat, a fanfare before the loop). The theme, the key and every note are our own ([0007](0007-styling-vanilla-css-and-original-assets.md)).
- **A theme, and parts that come back** (owner, after two sketches that were "different on every step": what makes a song memorable is "a catchy theme, which is not too long, and it's repeated"; the song "never goes completely freedom style"). The theme is one bar, "da-da DEE, da, dum". He kept the third sketch's.

  | Part  | What it is                                                            |
  | ----- | --------------------------------------------------------------------- |
  | Intro | Two bars of fanfare, once                                             |
  | A     | The theme, the theme a step lower, the theme, and home                |
  | B     | Something else: long notes, one bar walking down three times, a knock |
  | C     | The theme in other clothes: it starts sad and climbs back to the top  |
  | D     | A breath: only the head of the theme, and its echo an octave down     |
  | A2    | A again, with the second voice singing the theme too, a third below   |

  The loop is A A B B A A C, D, A2 A2 B A2 C: 52 bars, about a minute at 200 beats a minute, in D major.
- **Four voices,** which is what the chip has (`chip.ts`): the melody on a pulse, a second voice on another, a triangle for the bass, noise for the drums. Only the melody is written out, and the second voice where it has a line of its own. The rest is the song's feel (`Feel` in `music.ts`): one bar each of bass, second voice and drums, played over whatever chord the bar is in, and whether a beat is two steps (straight), three (it swings) or four (busy). A part can go its own way for its bars: the frontend's middle picks up, the boss's climb has a drum roll.
- **A song is text** (`super/songs.ts`): a bar is a token to a step, a note's name, `-` to hold it, `.` for silence. `score` (`music.ts`) lays it out step by step and refuses a voice that is not as long as its chords. `jukebox` hands the chip the next quarter of a second of it each time the game's loop comes round, so it stops within that when the loop does.
- **When it plays:** in a level, while he is alive. While someone talks it goes on at about a third of its volume (owner, of a first version that stopped for every dialogue: "don't interrupt the music because it doesn't sound good… just make sure that the music is… significantly lower when we talk"). It waits, keeping its place, in the pause and in a window that has lost the keyboard. After a death, when a level is started again, and when the song changes, it begins from the intro. It is under the sound effects, and "Sound: off" switches it off with them.
- **Five more, and where each is heard** (owner, the same day: "one front end, one back end, one for DevOps, and then one for the level 3, the whole level 3… plus I want to have a song for the boss. A generic song for the boss"). He sent a piece of music for each as the feeling he is after, and said what he hears in it. The feeling only: every note is our own ([0007](0007-styling-vanilla-css-and-original-assets.md)).

  | Where                                        | His words                                                                                                                                                                                                              | Ours                                                                                                                                       |
  | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
  | Level 2, the frontend                        | "a very nice and easy song, very light breeze"; then, of a first one in A major with minor chords under it: "it sounds like sad… it should be just a happy song but slow… calm… but it's uplifting"                    | G major, slow, every chord a bright one; a theme that climbs and stays up; in the middle the band picks up and the melody goes for the top |
  | Level 2, the backend                         | "this like jungle theme"                                                                                                                                                                                               | E minor; toms, a bass that does not let go, a call on five notes, and the drums alone                                                      |
  | Level 2, DevOps                              | "dark and has to be epic because it's like Mordor style"                                                                                                                                                               | D minor, slow, low and in threes: a march; the theme leans on the note above and falls                                                     |
  | Level 3, all of it                           | "nice and funky… it's a city song"                                                                                                                                                                                     | A minor; a bass that pops, busy drums, a brass riff through the note between the notes                                                     |
  | A boss awake: Kubernetes, Management, the AI | First a fast blues, which he took back ("I gave you the wrong direction… if it's too uplifting, it's not really nice"): "more battlefield, more fighting… a lot of scale up… very nice crescendos… combative… brasses" | C minor; a bass that gallops, a brass call that jumps, runs up the scale each starting higher, the drums rolling under them                |

- **The scenery picks the song** (`songOf`): where he stands, so level 2 changes its song at the frontend's edge and at the backend's. A boss awake has the boss's song, whatever the scenery, until it is beaten; then the scenery's again, from its top.
- **Around the levels, no music but an entrance and a finale** (owner). First he had one looping theme on the title, the story, the map and the ending: "allegro", uplifting, "almost like 80s… sitcom like… a sort of like a comic tragedy", with "a real main theme… quite catchy"; he took the first of three options, a sitcom's opening that swings in F. Having played with it he wanted the map and the dialogues without music, "and then the music starts only when I'm in the level", and in its place "a very small song… 5 seconds, 6 seconds, just as an intro to the game… almost like a sketch in a sitcom when you introduce a character". He heard two and used both:
  - **The entrance,** "to the actual beginning of the game": the theme's hook said once, a jump up, a tumble down, and "ta-da". Six seconds, once, from Start (after Start's own four notes), over the story and the map for as long as it lasts. Going into a level cuts it short. It is not played again on coming back to the map.
  - **The finale,** a fanfare straight up the chord in C, once, on the ending's last screen, "To be continued… next week": "that's where the game ends, and that's it". The ending's first screen keeps its victory tune.
  - The title, the map after the entrance, the story's later cards, a level's last screen and the ending's middle screens are silent but for their effects. The looping theme is kept in `songs.ts` for the page that plays the songs, and nothing in the game plays it.
- **Debugging has a song too** (owner, having played with the music on: "when I'm in debug mode, it would be nice to have a very nice music, super fast, like almost like a gallop… for only that 5 seconds… similar to the… star effect"). A gallop in F as fast as the chip goes, two bright chords a step apart and a figure that sparkles on each; its four bars come round about once in the five seconds. It plays over the scenery's song and over a boss's; when debugging stops, that one starts again from its top.
- **Quieter, and with a switch of its own** (owner: "slightly lower, background music… it tends to drown the sound effects, and it tends to drown the speaking of people as well"; and "music on and music off… not only in the pause"). Every voice of the music is half as loud as it first was, in two steps: a third quieter was still "too high". "Music: on" is a line of the pause menu, above "Sound: on", and a line of the title, where M switches it (Up or Down on a phone): the title has that one line more than "his name, one line and how to play". The machine remembers (`finestre.music.v1`). Sound off is everything off, whatever the music's line says.
- **Every song on one page** (`super/jukebox.html`, dev only, like `overview.html`): a button each, and the part being played named as it goes. The owner hears a song there before playing to it.
- **Tests** (`songs.test.ts`): level 1's song as it was chosen (the lengths of its intro and loop, the loop coming round, the theme opening every A, its shape in more than half of the bars); every song written right, looping in half a minute to a little over one, coming back to its first part, and inside what a small speaker can play; the song changing with the scenery; the boss's own while one is awake and not before or after; the theme laid out like the rest; a song written wrong refused.

## After the review (2026-12-21)

- **One press, one jump** (owner: "When you press up, it jumps … If you want to keep jumping, you keep pressing … So you jump when I click"). A held button no longer jumps again on landing; it is let go and pressed anew. Held, it still makes the jump as high as it goes, and a press just before landing still counts. This undoes "Jumping with the button held" (2026-12-18).
- **A remark waits for whoever talks.** QA saving his place and a boss's last word come with a remark ("Steps to reproduce: saved.", "Closed: resolved.") and a conversation at the same moment; the conversation hid the score line, and the remark's two seconds ran out behind it. They now start once the conversation is over.
- **The camera comes back with him** after a death, at once, as at the start of a level, instead of climbing back from where he fell.
- **A click on the title bar** (without moving the window) no longer takes the keyboard from the game: it goes straight back to the game's screen (`src/game/stage.ts`, both games).
- The ending's last line is written with the one-character ellipsis, as the game's other lines are: "To be continued… next week."

## Planned next

1. The owner plays all three and says what to change: the levels, the fights, the drawings and the lines.
2. Still open: whether the goblin's plate should still say "3rd party".
3. The rest of the game's text in the new voice: what dying says, the remarks, the recruiters' offers, the alerts, Internet Explorer's window, the first two levels' last screens.

## Build order (done)

1. This ADR, and the humour addendum.
2. Sprite options for the owner to pick from: the hero, the four languages and the tiles.
3. The engine: tile maps, jump physics, camera, touch buttons, one test room.
4. Enemies, items and the dialogue box.
5. Level 1, for the owner to play and tune.
6. Levels 2 and 3, the boss and the ending.
7. Wiring: Start menu, My Computer ▸ Programs, pre-rendering, the icon, the level test.

## Consequences

- A second game means the shared parts of the first one have to be named and kept apart from its own.
- The game's text is a large share of the work, and of the review: is it clear, and is it funny?
