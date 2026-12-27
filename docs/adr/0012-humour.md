# 0012. The site is funny: in design, copy and language

- **Status:** Accepted (revised 2026-12-12 after owner feedback: general humour, not personal)
- **Date:** 2026-12-12

## Context

The new site is a fake 90s operating system, which is a joke in itself. The owner wants the whole site to be funny, in design, copy and language. A first round of copy leaned on the owner's biography (espresso jokes). Without context it wasn't funny, and it felt too personal.

## Decision

Humour is a requirement, not decoration. Every part of the site is checked for it.

### Where the jokes go

- **Design**
  - The Shut Down and Restart screens, the boot screen.
  - The blue screen of death (deleting My Computer triggers it, [0014](0014-power-and-crashes.md)).
  - Desktop icons with odd file names, and a Bin with things in it (built 2026-12-13, [0017](0017-my-computer-c-drive.md)).
  - Hover text (tooltips), and a right-click menu that does silly things.
- **Copy**
  - **System dialogs and errors:** the 404 ("…looked everywhere: under the desktop, behind the taskbar, inside the Bin. Nothing."), "Cannot delete", "Access denied" ("Please insert the Delete disk (disk 3 of 2)").
  - **Status text and properties:** Properties ("Attributes: archive, but emotionally"), the Welcome tips, the start-up lines.
  - The examples live in `copy.ts`; the lines above show the tone, not the exact text.
- **Language**
  - Fake technical terms, fake error codes, and a release-notes tone.
  - English only (owner feedback, 2026-12-12): a mix of Italian and English names was confusing. The machine is **Doors 95** (not windows: doors). (A music player, the **Tape Deck**, was named here long before it was built, [0021](0021-tape-deck.md).)
  - Gross or vulgar is allowed where the owner asks for it, for example game names.

### The voice

- **General humour, not personal** (owner feedback, 2026-12-12). The jokes are about the fake operating system, old computers, the 90s and the absurd. They work for any visitor without context.
- **The owner's biography stays out of the jokes.** No air-drum or backpack gags. Coffee is allowed again (see the addendum of 2026-12-13 below): the first coffee jokes were cut for trying too hard, not for being about coffee. The bio belongs in `hello.txt`, in the owner's own words (see the addendum of 2026-12-15).
- **Deadpan beats wacky.** The machine takes itself very seriously while being ridiculous.
- **The joke is on the machine or the 90s.** Never on the visitor or anyone else.

### Limits

- **A joke never hides information.** Every button, link and error still says plainly what it does. The joke is extra, never a replacement.
- **The CV was the serious document,** with plain facts and the jokes kept to short asides. It has left the site ([0008](0008-cv-single-source-ai-and-print.md)); the archived `resume.json` carries only facts.
- **Accessibility:**
  - Screen readers get useful labels, not just the joke.
  - Visual gags respect reduced motion.
  - Nothing blinks faster than three times a second.
- **Short jokes win.** If a line needs explaining, cut it.

## Consequences

- All the funny text lives in one place (`src/content/copy.ts`), so it can be reviewed, rewritten or translated without touching components.
- Code review asks two questions: is it clear, and is it funny?

## Addendum: copy that changes every time (2026-12-13)

Some jokes rotate, so a second look gets a new one (owner, 2026-12-13: "funnier and more rotating"; "organise the code… consistent and reusable").

- **One way to do it.** The variants are a list in `copy.ts`. A deck (`deck()` in `src/content/vary.ts`) deals them: every line once before any comes back, never the same twice in a row. Callers ask copy for the next one and never pick for themselves.
- **What rotates:**
  - the Welcome tips (`copy.welcome.tip()`);
  - Properties of any file: size, created, attributes and the button (`copy.fileProperties()`). The type stays true;
  - "Access denied", for every file without a "Cannot delete" text of its own (`copy.accessDenied()`).
- **What doesn't:** the LinkedIn storm keeps its order, the build-up is the joke. The dialogs written for one file (the Bin, hello.txt) stay as they are.
- **Dice:** `roll()` and `deck()` in `vary.ts` are the only calls to `Math.random` outside the game. The consistency check enforces it.

## Addendum: the game about software (2026-12-13)

Super Ale ([0018](0018-game-super-ale.md)) jokes about the world of software: languages, platforms, web services, departments. That is a wider target than "the machine or the 90s", so it has its own rules (owner, 2026-12-13).

- **The characters are technologies and departments, never people.** Node, Python, PHP, Java, iOS, Android, Marketing: each is a type everyone in the trade knows. No real person, company employee or community is named or drawn.
- **Affectionate, and everyone gets a turn.** Every side is laughed at, the hero's own trade included. No language "wins".
- **The hero has the owner's name and nationality, and nothing else of his.** The subtitle says he is Italian, at the owner's request (2026-12-13). The rest of the biography still stays out.
- **Inside the game only.** The desktop keeps the general voice above. A visitor who has never written code still gets every joke outside the game's window.

## Addendum: coffee jokes are welcome (2026-12-13)

The owner wants coffee jokes, in general. What he cut on 2026-12-12 was the first round of them: "they were like trying too hard".

- **Coffee is fair game** anywhere on the site: espresso, the moka pot, caffeine as fuel for code.
- **The bar is the same as for every joke:** short, deadpan, and funny without knowing the owner. If a coffee line needs his biography to land, or winks at how Italian it is, it is trying too hard: cut it.
- **In Super Ale** the moka pot is what turns a Junior into a Senior ([0018](0018-game-super-ale.md)).
- The hero now also looks like the owner (bald, bearded, in glasses), at his request. Still no jokes about that.

## Addendum: Super Ale as built (2026-12-14)

What the game about software became, where it moved past the addendum above ([0018](0018-game-super-ale.md)).

- **There are people in it now, as types:** the CTO, QA, Security (gone from the game since 2026-12-19, [0018](0018-game-super-ale.md)), the DevOps guy, the prompt engineer, the recruiter, the two leads, the heads of department, Management. Each is a role everyone in the trade knows, drawn as nobody in particular. Still no real person.
- **More technologies as characters:** Web, REST, Kafka, the third party, Kubernetes, and the AI.
- **From the owner's life, at his request:** the hero's name (short: Ale) and nationality, his looks (bald, with a full beard; the glasses went, they did not read at that size; rounder as a Senior), and Berlin as Release Island. None of it is joked about.
- **No company is named:** one death line said "ex-Google". The owner cut it (2026-12-14).
- **Outside the game's window:** the page's description for search engines carries the game's subtitle. The owner keeps it (2026-12-14).

## Addendum: hello.txt and readme.txt (2026-12-15)

about.txt became two files on the desktop, one under the other (owner, 2026-12-15).

- **hello.txt** (`/hello`) is the old about.txt: who the owner is, in his own words. It now tells his trade as a list of names it went through, from frontending to orchestrating.
- **readme.txt** (`/readme`) is the more serious one: why the site looks like 1997 (an answer to an industry, and a LinkedIn, that is all polish) and how it was made (vibe coding, orchestrating agents, ADRs, to get back the fun of making something yourself). Still in his voice, still with a joke or two.
- Both are the owner's own words, so the biography may appear in them, as in about.txt before. The rule above, no jokes about it, still holds.
- `/about` is gone. Old links to it go to `/hello` (`static/_redirects`).

## Addendum: Super Ale, as of 2026-12-16

Where the game moved past the addendum above ([0018](0018-game-super-ale.md)).

- **Nationality is implied, not said:** the title line is about his uncle Mario (owner's request, 2026-12-16), and the old subtitle "Italian, again…" is gone. The search description starts with the same line.
- **The technologies now:** the four languages, iOS and Android, the four browsers, an endpoint, Kafka, Postgres, microservices, a queue, a batch job, Grafana's alerts, the third party (a goblin), Kubernetes, and the AI. Web and REST are gone.
- **Products named:** LinkedIn, the browsers, Grafana and the technologies, at the owner's choice. Still no employer.
- **The looks:** bald and bearded; the glasses went (see above).
- **Every person speaks in the voice of their costume,** and each joke was chosen by the owner line by line (2026-12-16): QA is back from a war, the frontend lead is a fairy, the backend lead was raised in the jungle, the prompt engineer is all vibes, Security is a superhero (gone from the game since 2026-12-19). Types, not people, and no nation, faith or group is the joke.
- **One line touches his life,** at his choice: "Your mother tells everyone you're an architect. / She thinks it's houses." It is about the job, which anyone in it will know, not about his family.

## Addendum: the band's readme (2026-12-27)

- **readme.txt in Music** ([0021](0021-tape-deck.md)) tells the story of the owner's band, "something funny to accompany" the songs, at the owner's request. Like hello.txt it may hold biography, and it names the four friends in the band. The jokes are on the recordings, never on them.
