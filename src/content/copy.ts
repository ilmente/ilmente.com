// All user-facing text lives here (docs/adr/0012-humour.md), except the files' own names and page
// descriptions, which live with the files (src/os/fs.ts). General humour, never personal.
// Text that changes every time is a list of variants, dealt by a deck (vary.ts): `tip()`,
// `accessDenied()` and `fileProperties()` hand out the next one.
import { deck } from './vary';

const GITHUB = 'https://github.com/ilmente';

export const SITE = {
	url: 'https://ilmente.com',
	/** Elsewhere: one place for these addresses (the desktop shortcuts, the archive files). */
	links: {
		linkedin: 'https://www.linkedin.com/in/ilmente',
		github: GITHUB,
		bellini: 'https://terrazzabellini.party',
		squareduck: 'https://squareduck.ink',
	},
	/**
	 * The room app for Thrust Issues' multiplayer, from the newest GitHub release; the names never
	 * change (.github/workflows/host.yml, docs/adr/0019).
	 */
	hostApp: {
		mac: `${GITHUB}/ilmente.com/releases/latest/download/thrust-issues-host-mac.dmg`,
		windows: `${GITHUB}/ilmente.com/releases/latest/download/thrust-issues-host-windows.exe`,
	},
	title: 'ilmente.com',
	/** Whose website this is: for llms.txt and anywhere the site introduces itself. */
	owner: 'Alessandro Bellini',
} as const;

export const OS = {
	/** Not windows. Doors. Completely different thing. */
	name: 'Doors',
	version: '95',
} as const;

/** Every file but My Computer and LinkedIn says this when asked to go. */
const ACCESS_DENIED = 'Access denied';

/** The year the site first went up, for the copyright line. */
const SINCE = 2006;

/** A dialog box: a title, a few lines, and one button that admits defeat. */
export interface DialogCopy {
	title: string;
	lines: readonly string[];
	ok: string;
	/** A second button that just closes the box; `ok` then goes on to `next`, when there is one. */
	cancel?: string;
	/** The box that follows `ok`, as in "Are you sure?" and then what happened. */
	next?: DialogCopy;
	/** Buttons before `ok` that download a file, as a setup program offers. */
	downloads?: readonly { label: string; href: string }[];
}

/** What Properties says about a file, dealt fresh each time (see `copy.fileProperties`). */
const properties = {
	size: deck([
		'bigger on the inside',
		'3 KB, or 4 if you count the feelings',
		'exactly one floppy disk, if you squint',
		'0 bytes on disk, 2 MB in spirit',
		'too big to email in 1995',
		'about the size of a sandwich',
		'small enough to lose, big enough to matter',
		'unknown. It keeps moving when measured',
	]),
	created: deck([
		'before you got here',
		'on a Tuesday, probably',
		'1 January 1980, like everything whose clock battery died',
		'at 3 a.m., which explains a lot',
		'during a thunderstorm, by the light of the monitor',
		'before the internet was finished',
		'last week, says the file. Last century, says the font',
		'nobody remembers, and nobody is asking',
	]),
	attributes: deck([
		'read-only, load-bearing, slightly haunted',
		'hidden from no one',
		'archive, but emotionally',
		'system file. Please do not touch. Seriously',
		'compressed by 0%, proudly',
		'fragile, this side up',
		'contains small parts, not suitable for children under 3',
		'read-only on weekdays, read-mostly on weekends',
	]),
	ok: deck(['Huh', 'Noted', 'Fascinating', 'Very informative', 'Good to know']),
} satisfies Record<string, () => string>;

/** Super Ale's lives, and what every recruiter is called (docs/adr/0018). */
const CONNECTIONS = 'LinkedIn connections';
const RECRUITER = 'Recruiter';
/** Both games, on a phone held upright. */
const TURN_PHONE = 'Turn your phone sideways';

export const copy = {
	start: 'Start',
	startMenuLabel: 'Start menu',
	taskbarLabel: 'Taskbar',
	desktopLabel: 'Desktop',
	desktopMenuLabel: 'Desktop menu',
	menu: {
		myComputer: 'My Computer',
		programs: 'Programs',
		music: 'Music',
		shutDown: 'Shut Down',
		restart: 'Restart',
		arrange: 'Arrange Icons',
		byName: 'by Name',
		byType: 'by Type',
		factory: 'Put everything back before anyone notices',
		refresh: 'Refresh',
		new: 'New',
		newFolder: 'Folder (out of stock)',
		newShortcut: 'Shortcut (there are no shortcuts in life)',
		properties: 'Properties',
		open: 'Open',
		delete: 'Delete',
		rename: 'Rename (it was named like that on purpose)',
		emptyBin: 'Empty Bin',
		restore: 'Restore',
	},
	power: {
		/** The start-up screen: one or two lines under the progress bar, quick ones. */
		startup: [`Starting ${OS.name} ${OS.version}…`, 'Warming up the pixels…'],
		/** Read out for the screens, which show the name in full. */
		shuttingDown: `${OS.name} ${OS.version} is shutting down`,
		booting: `Starting ${OS.name} ${OS.version}`,
		turnOn: `Turn ${OS.name} ${OS.version} on`,
		powerBackUp: 'Power back up',
	},
	tray: {
		label: 'ilmente',
		close: 'Close',
		lines: [
			`© ${SINCE}–${new Date().getFullYear()} ${SITE.title}`,
			`Running on ${OS.name} ${OS.version} (made with Claude).`,
			'Uptime: since you got here. Bugs: features, actually.',
		],
	},
	/** Super Ale (docs/adr/0018). Its jokes are about software, inside the game only. */
	superAle: {
		title: 'Super Ale',
		subtitle: 'His uncle Mario fixed pipes. He fixes pipelines.',
		/** In the pause menu: the title screen has his name, one line and how to play, no more. */
		keys: [
			['Left/Right', 'walk'],
			['Space', 'jump'],
			['Down', 'pipelines, lifts'],
		],
		start: 'Enter: start',
		tapStart: 'Start: begin',
		/** Under it, on the title: how the music is, and what switches it. The other sounds stay. */
		music: (on: boolean) => `Music: ${on ? 'on' : 'off'}`,
		switchMusic: 'M: switch',
		tapSwitchMusic: 'Up/Down: switch',
		buttons: {
			up: 'Up',
			down: 'Down',
			left: 'Walk left',
			right: 'Walk right',
			push: 'Jump',
			fire: 'Down',
			fly: 'Start',
			back: 'Back',
			exit: 'Exit',
			/** What the phone's Exit button is while a level is being played. */
			pause: 'Pause',
		},
		/**
		 * Esc while playing: carry on, start the level again, or back to the map. `away` is what the
		 * window says when the keyboard has gone elsewhere.
		 */
		paused: {
			title: 'Paused',
			line: 'The sprint is not.',
			away: 'Click to carry on.',
			options: { on: 'Carry on', again: 'Start the level again', map: 'Back to the map' },
			/** The menu's last two lines: each says how it is, and Enter switches it. */
			music: (on: boolean) => `Music: ${on ? 'on' : 'off'}`,
			sound: (on: boolean) => `Sound: ${on ? 'on' : 'off'}`,
			hint: 'Up/Down: choose   Enter: select',
			tapHint: 'Start: select   Back: carry on',
		},
		/**
		 * Each level is a story of its own (owner): its name, the day it happens on (shown only once
		 * he is in it, over the CTO's first words), and what the screen says when it is over.
		 */
		levels: {
			'make-it-better': {
				name: 'Make It Better',
				day: 'Monday, 09:00',
				won: [
					'The AI now answers in one word. The word is "Done". Nobody has checked.',
					'Tokens burned: four billion. Is it better? Define better.',
				],
			},
			'one-checkbox': {
				name: 'One Checkbox',
				day: 'Wednesday',
				won: [
					'The checkbox was live for eleven minutes. The newsletter is still a separate ticket.',
				],
			},
			'not-on-a-friday': {
				name: 'Not on a Friday',
				day: 'Friday, 16:55',
				won: [
					'Nothing was released on Friday. Nothing went wrong.',
					'Management is investigating.',
				],
			},
		},
		/**
		 * The story before the map: one card each, read with Enter, skipped with Esc. A loose frame
		 * and nothing more: three places, three separate problems, no day named (owner).
		 */
		story: {
			/** Over the first two cards. The CTO speaks on the last (`names.cto`). */
			heading: 'The story so far',
			cards: [
				"Your mother tells everyone you're an architect.",
				"She thinks it's houses.",
				"Let's keep it that way.",
			],
			next: 'Esc: skip   Enter: next',
			tapNext: 'Back: skip   Start: next',
		},
		/** The map: three places, any of them open at any time. */
		map: {
			places: {
				'code-town': { name: 'Code Town' },
				'stack-valley': { name: 'Stack Valley' },
				'release-city': { name: 'Release City' },
			},
			/** Whether the thing to fix there is fixed: a tick on the map says the same. */
			fixed: (fixed: boolean) => (fixed ? 'Fixed' : 'To fix'),
			connections: (count: number) => `${CONNECTIONS}: ${count.toLocaleString('en')}`,
			premium: `${CONNECTIONS}: Premium`,
			enter: 'Left/Right: walk   Enter: go in',
			tapEnter: 'Start: go in',
		},
		/**
		 * Recruiters are on every level (owner): they pop up, throw a job offer, and say one of these
		 * in a bubble that stops nothing. `hell` and `lift` are for where he pops up; `stomped` is
		 * what he says on his way back down.
		 */
		recruiter: {
			offers: [
				'I saw your profile and did not read it.',
				'Senior COBOL Intern. Are you open?',
				'Prompt Engineer. Ten years of experience required.',
				'Competitive salary. We compete to keep it low.',
				'We are like a family. Nobody can leave.',
				'Remote role. In the office.',
				'Unlimited holiday. Nobody has found it yet.',
				'Free fruit. One fruit.',
				'Equity: 0.0001% of a feeling.',
			],
			hell: 'Hot opportunity. Hybrid: three days a week down here.',
			lift: 'Going up? So could your career.',
			stomped: 'I will circle back.',
			/** On his card in the sky, in level 2: the app's name, when it came, and its two buttons. */
			card: { app: RECRUITER, when: 'now', yes: 'Accept', no: 'Ignore' },
		},
		/**
		 * Words that are thrown: Management's priorities, the AI's apologies and a recruiter's job
		 * offer as plates, and what is written in Kubernetes's fireball.
		 */
		thrown: { p0: 'P0', urgent: 'URGENT', sorry: 'SORRY', oom: 'OOM', offer: 'JOB OFFER' },
		/** Over his head, floating up, for what he has just got (owner's words). */
		cheers: { up: '1KUP', senior: 'SENIOR', principal: 'PRINCIPAL' },
		/** Across the top while he debugs, over the bar that counts it down (owner's words). */
		debugging: 'PAUSED IN DEBUGGER',
		/** Over Management while a point can be landed, and once he has given in. */
		onCall: 'On a call',
		givenIn: 'Fine',
		/** Over Kubernetes when it comes down and can be stomped. */
		pending: 'Pending',
		/**
		 * The AI: over its head when it can be stomped; what it says when he jumps through a platform
		 * it made up; and the bill, which runs up for as long as it is awake.
		 */
		thinking: 'Thinking…',
		madeUp: 'I may have made that up.',
		tokens: (count: number) => `Tokens: ${count.toLocaleString('en')}`,
		points: (got: number, all: number) => `Story points ${got}/${all}`,
		/** Lives: every death costs a thousand LinkedIn connections, every 1kup brings a thousand. */
		connections: (count: number) => `x${count.toLocaleString('en')}`,
		/** In its place with LinkedIn Premium (`?premium`): lives that never run out. */
		premium: 'Premium',
		/** Beside the counter for a moment, as it goes up by a thousand. */
		oneUp: '1kup',
		/** Name plates: over heads and doors in the level, and across the table in the meeting room. */
		names: {
			node: 'Node',
			python: 'Python',
			php: 'PHP 4',
			java: 'Java',
			recruiter: RECRUITER,
			hunter: RECRUITER,
			roper: RECRUITER,
			rider: RECRUITER,
			ai: 'AI',
			ios: 'iOS',
			android: 'Android',
			chrome: 'Chrome',
			explorer: 'IE',
			safari: 'Safari',
			firefox: 'Firefox',
			nokia: 'Nokia 3310',
			docker: 'Docker',
			whale: 'Docker',
			endpoint: 'Endpoint',
			kafka: 'Kafka',
			postgres: 'Postgres',
			service: 'Microservice',
			queue: 'Queue',
			batch: 'Batch',
			piranha: 'Grafana alert',
			third: '3rd party',
			k8s: 'Kubernetes',
			product: 'Product',
			sales: 'Sales',
			marketing: 'Marketing',
			legal: 'Legal',
			felead: 'Frontend lead',
			belead: 'Backend lead',
			care: 'Customer care',
			mgmt: 'Management',
			devops: 'DevOps',
			qa: 'QA',
			prompter: 'Prompt engineer',
			cto: 'CTO',
			hero: 'Ale',
		},
		/**
		 * Stomped, Internet Explorer takes everything down with it: a window that will not go away
		 * until OK is pressed. One of these each time, two lines at most, 44 characters a line.
		 */
		crash: {
			ok: 'OK',
			says: [
				['IE has stopped responding.', 'It was not responding before, either.'],
				['This program has performed an illegal', 'operation. So has everything else, now.'],
				['Make IE your default browser?', 'It will ask again.'],
				['IE is looking for a solution to the problem.', 'The problem is IE.'],
			],
		},
		/** Written in the pictures: the meeting room's whiteboard and screen, and the Gira board. */
		scenery: { whiteboard: 'DO NOT ERASE', screen: 'CONNECTING...', board: 'GIRA BOARD' },
		/** On a phone held upright. */
		rotate: { title: TURN_PHONE, line: 'Architects prefer landscape.' },
		/** On the robot's chest at the end of level 3, over how far along it is. */
		release: 'Release',
		/** What a piranha's alert is about, each time it jumps out of the water. */
		alerts: ['CPU 99%', 'Disk 91%', 'p99: 4 s', '5xx rising', 'Queue lag', 'Memory 97%', 'No data'],
		/** Over the lift he steps out of, on each floor of the building on Release City. */
		floors: {
			lobby: 'Lobby',
			marketing: 'Floor 1: Marketing',
			sales: 'Floor 2: Sales',
			legal: 'Floor 3: Legal',
			top: 'Top floor',
			roof: 'Roof',
		},
		/** The dialogue box: how to read on, and back. */
		next: 'Del: back   Enter: next',
		tapNext: 'Jump: next',
		/**
		 * Every conversation. All of them happen in the meeting room and stop the game, and whoever
		 * speaks stands where no enemy is near (rooms.ts). Each level is a story of its own. A name
		 * is who speaks and the level it is in, with a letter where they speak twice there (`qa1b`);
		 * a boss's first words are under its own name, its last under `…Done`.
		 */
		talk: {
			// Code Town: the AI agents were let loose on the product.
			intro1: {
				face: 'cto',
				lines: [
					'We replaced the whole team with AI agents. No holidays. No complaints. No sick days.',
					'The production database is gone.',
				],
			},
			qa1a: {
				face: 'qa',
				lines: ['I asked for a test environment. They gave me production and a hug.'],
			},
			qa1b: {
				face: 'qa',
				lines: ['Apparently, the best defence against bugs is prayer.'],
			},
			prompter1: {
				face: 'prompter',
				lines: ["It's just vibes. Hee!", 'What production database?'],
			},
			ai: {
				face: 'ai',
				lines: ["You're absolutely right. Let me rewrite everything."],
			},
			aiDone: {
				face: 'ai',
				lines: ['Done.'],
			},
			// Stack Valley: one checkbox, all the way down the stack.
			intro2: {
				face: 'cto',
				lines: ['Marketing needs a newsletter checkbox. One checkbox.', 'How hard can it be?'],
			},
			felead2: {
				face: 'felead',
				lines: [
					'Every time somebody says "it\'s just a checkbox", a frontend developer drops dead.',
					'We were a team of nine.',
				],
			},
			qa2a: {
				face: 'qa',
				lines: ['Nobody tests down here. I come for the quiet.'],
			},
			belead2: {
				face: 'belead',
				lines: ['Checkbox take six months.', 'One day to write. Rest to find courage.'],
			},
			qa2b: {
				face: 'qa',
				lines: [
					'He looked me in the eye and said "it works on my machine".',
					'So we buried them together.',
				],
			},
			devops1: {
				face: 'devops',
				lines: ['You shall not deploy!', 'Fly, you fools!'],
			},
			k8s: {
				face: 'k8s',
				lines: ['One does not simply deploy a checkbox.'],
			},
			k8sDone: {
				face: 'k8s',
				lines: ['My precious… cluster…'],
				/** And then Legal walks in. */
				next: 'legal2',
			},
			legal2: {
				face: 'legal',
				lines: ['Lovely checkbox. Not compliant.', 'Remove it.'],
			},
			// Release City: somebody wants to release on a Friday. He climbs the building without a word,
			// and everybody talks themselves out of it, for a reason of their own.
			intro3: {
				face: 'cto',
				lines: [
					"It's Friday afternoon. Somebody wants to release today.",
					"It's just a small one. Nothing major.",
					"You'll barely feel it.",
				],
			},
			care3: {
				face: 'care',
				lines: [
					'When it breaks, they don\'t ring you. They ring me, and I say, "I completely understand your frustration."',
					"I'd like to stop understanding.",
				],
			},
			marketing3: {
				face: 'marketing',
				lines: [
					"Billboards, radio, a blimp. It's the biggest launch we've ever done.",
					'What are we launching?',
					'Oh.',
					"No, you're right. Nobody should see that.",
				],
			},
			sales3: {
				face: 'sales',
				lines: ["No, don't release it.", 'Once people can use it, it gets very hard to sell.'],
			},
			legal3: {
				face: 'legal',
				lines: [
					"You've come to see Legal before something goes wrong?",
					"I don't know what to do. Would you like a biscuit?",
				],
			},
			mgmt: {
				face: 'mgmt',
				lines: [
					'Everyone I trust says not today. Care. Marketing. Sales. Legal. QA, and she was holding a gun.',
					'So I asked myself what a great leader would do.',
					'The opposite.',
				],
			},
			mgmtDone: {
				face: 'mgmt',
				lines: [
					'All right. Not today.',
					'It takes a very special man to change his mind.',
					"I've learned so much about myself today.",
					"I'm incredible.",
				],
			},
			product3a: {
				face: 'product',
				lines: [
					"It's just a small fix. I asked the developers how long it'd take.",
					'They laughed, so I put one day.',
				],
			},
			product3b: {
				face: 'product',
				lines: [
					"All right, Monday. Nine years I've been here, and this building has never agreed on anything.",
					'What did you say to them?',
				],
			},
		},
		/**
		 * Dying: why it cost him a thousand connections. A different reason each time (vary.ts), each
		 * one a LinkedIn type everyone has scrolled past: the humble-bragger, the thought leader, the
		 * 4 a.m. grinder, the crying founder, the recruiter.
		 */
		died: {
			cause: deck([
				'You wrote "I\'m thrilled to announce", and then announced nothing.',
				'You posted a crying selfie about the bug. Three likes. One was yours.',
				'Your five-year-old said something wise about B2B SaaS. Nobody believes the child exists.',
				'You ended the post with "Agree?" They did not.',
				'You wrote one sentence. Per line. For forty lines.',
				'You got up at 4 a.m. to grind, and posted about it at 4:01.',
				'You commented "Great insights!" on a job advert.',
				'You began "I don\'t usually post personal things, but". Ninth time this week.',
				'You fired your best engineer, then shared the five lessons it taught you.',
				'You endorsed yourself for Humility.',
				'You became a Thought Leader. The thought is still pending.',
				'You sent a connection request. The sales pitch arrived before they accepted.',
				'You wrote "Let that sink in." Nothing sank.',
				'You died, and at once posted what it taught you about leadership.',
			]),
			lost: '-1,000',
			of: CONNECTIONS,
			/** With Premium, in their place: dying costs nothing. */
			premium: {
				lost: 'Career break',
				of: 'Premium turned it into a learning experience. Add it to your profile.',
			},
			on: 'Enter: carry on',
			tapOn: 'Jump: carry on',
		},
		/** One-liners for what just happened: a different one each time (vary.ts). */
		remark: {
			stomp: deck([
				'Deprecated.',
				'Closed: cannot reproduce.',
				'Garbage collected.',
				'Refactored.',
				'Moved to the backlog.',
			]),
			hurt: deck(['Demoted to Junior.', 'Breaking change.', 'That was not in the estimate.']),
			coffee: deck([
				'Promoted to Senior.',
				'Coffee in, code out. Senior now.',
				'Caffeine: compiled.',
			]),
			up: deck([`1kup: +1,000 ${CONNECTIONS}.`, '+1,000. You know none of them.']),
			saved: deck(['Steps to reproduce: saved.']),
			fee: deck([
				'Thank you for buying the dongle.',
				'Thank you for extending your warranty.',
				'Thank you for buying the charger. Sold separately.',
				'Thank you for buying more storage.',
				'Thank you for buying the polishing cloth.',
				'Thank you for booking a screen repair.',
				'Thank you for buying the other dongle.',
			]),
			boss: deck(['Closed: resolved.', 'Moved to done. For now.']),
		},
		over: {
			title: 'Game over',
			line: `0 ${CONNECTIONS}. Your network has left the chat. You are now open to work.`,
		},
		won: 'Fixed. More or less.',
		wonLine: (got: number, all: number, time: string) =>
			`${got} of ${all} story points in ${time}.`,
		again: 'Enter: again',
		tapAgain: 'Start: again',
		back: 'Esc: back to the map',
		tapBack: 'Back: the map',
		toMap: 'Enter: back to the map',
		tapToMap: 'Start: back to the map',
		/**
		 * All three fixed. Four screens: the game is done; the CTO asks; he answers, the only words
		 * he says in the whole game; and what comes next.
		 */
		ending: {
			title: 'Game completed',
			line: 'All tickets are done for this week.',
			asked: 'So. Is it fixed?',
			answer: 'It depends.',
			last: 'To be continued… next week.',
		},
	},
	thrustIssues: {
		title: 'Thrust Issues',
		subtitle: 'I need space. Gravity disagrees.',
		/** The title screen's menu. */
		modes: {
			label: 'Mode',
			single: 'Single player',
			multi: 'Multiplayer',
		},
		/** Multiplayer (docs/adr/0019): its screen (from the title, or a room's link), the lobby, the fight. */
		room: {
			/** The Multiplayer screen, under `modes.multi`: the room's name (typed, or from a link) and yours. */
			roomName: 'Room name',
			name: 'Your name',
			joinHint: 'Up/Down: field   Enter: join   Esc: back',
			tapJoin: 'Type both, then Fly',
			lobby: 'Lobby',
			captain: 'captain',
			count: (n: number, max: number) => `${n} of ${max} in the room`,
			leave: 'Esc: leave',
			tapLeave: 'Back: leave',
			/** Why the lobby is empty: still knocking, or turned away. */
			status: {
				connecting: 'Knocking…',
				gone: 'The room is closed.',
				full: 'The room is full.',
				version: 'This room needs a newer host app.',
				newer: 'This room is newer than this page. Reload it.',
				name: "That name won't do.",
			},
			retry: 'Enter: try again   Esc: leave',
			tapRetry: 'Fly: try again   Back: leave',
			/** The captain's keys: pick the map and start the fight, or end one still going. */
			start: 'Up/Down: choose   Left/Right: change   Enter: ok   Esc: leave',
			tapStart: 'Up/Down: choose   Fly: ok   Back: leave',
			end: 'Enter: end the fight   Esc: leave',
			tapEnd: 'Fly: end the fight   Back: leave',
			/**
			 * The lobby's choices, on the right: the type, the style and the edges of map (between
			 * chevrons), another map, and the start (docs/adr/0019).
			 */
			choices: {
				type: 'Type',
				style: 'Style',
				edges: 'Edges',
				regenerate: 'Regenerate map',
				fight: 'Fight!',
			},
			/** Closed: rock all round. Open: every side joins the opposite one (stage 6). */
			edges: { closed: 'Closed', open: 'Open' },
			/** The types of map (src/game/thrust/arenas.ts), in the lobby and on the score bar. */
			types: { battlefield: 'Battlefield', dogfight: 'Dogfight' },
			endRound: 'End the fight',
			/** The fight (docs/adr/0019, stage 4): the score bars, being shot down, the winner. */
			firstTo: (n: number) => `First to ${n}`,
			killsDeaths: (kills: number, deaths: number) =>
				`${kills} ${kills === 1 ? 'kill' : 'kills'} · ${deaths} ${deaths === 1 ? 'death' : 'deaths'}`,
			shotDown: 'Shot down',
			/** Someone else took Reverse: your Left and Right are swapped (stage 5). */
			reversed: 'Reversed',
			by: 'by',
			wins: (name: string) => `${name} wins`,
			scoreLabels: { kills: 'Kills', deaths: 'Deaths' },
			/** Over the lobby's kills and deaths. */
			kd: 'K  D',
			/** Before the captain's game has said which map. */
			noPick: '...',
			/** For whoever is in the lobby while a fight is flown. */
			roundOn: 'A fight is on. The next one is yours.',
		},
		/** Cheat codes (src/game/thrust/cheats.ts): what the hint line says when one is typed. */
		cheats: {
			god: (on: boolean) =>
				on ? 'Therapy. Nothing can hurt you now.' : 'Therapy over. Walls hurt again.',
			open: (on: boolean) =>
				on ? 'Polyamory. Every cave, any order.' : 'Back to one cave at a time.',
			/** On the score bar, where the best time goes: times don't count in therapy. */
			hud: 'In therapy',
		},
		/** The title's last line: it says how the sound is, and Enter switches it. */
		sound: (on: boolean) => `Sound: ${on ? 'on' : 'off'}`,
		/** Spelled out: the pixel font has no arrows, and old games said it in words anyway. */
		keys: [
			['Up', 'push'],
			['Left/Right', 'turn'],
			['Space', 'fire'],
			['Esc', 'caves'],
		],
		caves: 'Caves',
		choose: 'Up/Down: choose   Enter: fly',
		kinds: { 'warm-up': 'Warm-up', twisty: 'Twisty', fast: 'Fast', pro: 'Pro' },
		locked: 'Locked',
		lockedNote: 'Locked. Finish the cave before it first. Trust takes time.',
		/** On a phone: turn it sideways, and the buttons on both sides of the picture. */
		rotate: { title: TURN_PHONE, line: 'Gravity works better this way.' },
		buttons: {
			up: 'Up',
			down: 'Down',
			left: 'Turn left',
			right: 'Turn right',
			push: 'Push',
			fire: 'Fire',
			fly: 'Fly',
			back: 'Back',
			exit: 'Exit',
		},
		tap: 'Tap a cave twice, or use the buttons',
		paused: { title: 'Paused', line: 'Gravity is waiting. Click to carry on.' },
		finished: (time: string) => `Finished in ${time}`,
		newBest: 'New best time!',
		best: (time: string | null) => `Best: ${time ?? 'none yet'}`,
		/** The results' menu, in this order; the last cave has no next one. */
		after: {
			label: 'What next',
			next: (name: string) => `On to ${name}`,
			again: 'Race again',
			caves: 'Back to the caves',
			hint: 'Up/Down: choose   Enter: confirm',
			tapHint: 'Tap one, or use the buttons',
		},
		/** The caves' names: a relationship, from a first date to closure. */
		tracks: {
			'first-date': 'First Date',
			'taking-it-slow': 'Taking It Slow',
			'long-distance': 'Long Distance',
			'cold-feet': 'Cold Feet',
			'mixed-signals': 'Mixed Signals',
			'heated-argument': 'Heated Argument',
			'rock-bottom': 'Rock Bottom',
			baggage: 'Baggage',
			closure: 'Closure',
			'head-over-heels': 'Head Over Heels',
		},
		/** The looks (src/game/thrust/themes.ts), by name: the styles in the lobby. */
		themes: {
			bedrock: 'Bedrock',
			nightShift: 'Night Shift',
			permafrost: 'Permafrost',
			deepSpace: 'Deep Space',
			theDeep: 'The Deep',
			hotMess: 'Hot Mess',
			geode: 'Geode',
			overgrown: 'Overgrown',
			drySpell: 'Dry Spell',
			heavyMetal: 'Heavy Metal',
		},
		gate: (next: number, total: number) =>
			next > total ? 'All gates passed' : `Gate ${next} of ${total}`,
	},
	/** The music player (docs/adr/0021). */
	tapeDeck: {
		title: 'Tape Deck',
		/** The owner's band of 2005, whose songs these are (static/music/README.md). */
		band: 'Conscience Mirror',
		file: 'tape-deck.exe',
		controls: 'Controls',
		previous: 'Previous song',
		play: 'Play',
		pause: 'Pause',
		stop: 'Stop',
		next: 'Next song',
		volume: 'Volume',
		balance: 'Balance',
		position: 'Position in the song',
		kbps: 'kbps',
		khz: 'kHz',
		stereo: 'stereo',
		mono: 'mono',
		shuffle: 'Shuffle',
		repeat: 'Repeat',
		playlist: 'Playlist',
		equaliser: 'Equaliser',
		/** What fits on the buttons and under the first slider. */
		short: { equaliser: 'EQ', playlist: 'PL', shuffle: 'SHUF', repeat: 'REP', preamp: 'PRE' },
		on: 'ON',
		equaliserOn: 'Equaliser on',
		preamp: 'Preamp',
		preset: (name: string) => `Preset: ${name}`,
		presets: { flat: 'Flat', rock: 'Rock', bass: 'Bass', vocal: 'Vocal', custom: 'Custom' },
		hertz: (hertz: number) => `${hertz} hertz`,
		songs: (count: number) => `${count} song${count === 1 ? '' : 's'}`,
		empty: 'No songs',
	},
	objects: (count: number) => `${count} object${count === 1 ? '' : 's'}`,
	loading: "Loading… please wait. Or don't. It's loading either way.",
	window: {
		minimize: 'Minimize',
		maximize: 'Maximize',
		restore: 'Restore',
		close: 'Close',
		resize: 'Resize window',
	},
	/**
	 * host.exe in Programs › Thrust Issues: the setup for the room app (docs/adr/0019). Not
	 * signed, so each system asks once before opening it: the lines say how.
	 */
	hostSetup: {
		title: 'Thrust Issues Host Setup',
		lines: [
			'Setup will copy a very small server onto this computer. Switch it on, send the link, and up to twelve people fly Thrust Issues together.',
			'It is not signed. On a Mac, open it once from System Settings › Privacy & Security. On Windows, choose More info, then Run anyway.',
		],
		downloads: [
			{ label: 'Mac', href: SITE.hostApp.mac },
			{ label: 'Windows', href: SITE.hostApp.windows },
		],
		ok: 'Cancel',
	} satisfies DialogCopy,
	notFound: {
		title: 'File not found',
		lines: [
			`${OS.name} looked everywhere: under the desktop, behind the taskbar, inside the Bin. Nothing.`,
			'The file was moved, deleted, or never existed. Check the address, or close this and act natural.',
		],
		ok: 'Act natural',
	} satisfies DialogCopy,
	/** Link previews: what a chat or a social site shows when someone shares the site (docs/adr/0016). */
	share: {
		title: `${SITE.title} · ${SITE.owner}, running on ${OS.name} ${OS.version}`,
		description: `${SITE.owner}'s personal website, on a desktop that time forgot.`,
		/** The share card's three lines, in its own 5×7 pixel capitals (src/build/images.ts). */
		card: [SITE.title, `${SITE.owner}'s website`, `Running on ${OS.name} ${OS.version}`],
		alt: `A ${OS.name} ${OS.version} desktop with a Welcome window: ${SITE.title}, ${SITE.owner}'s website, running on ${OS.name} ${OS.version}.`,
	},
	/** The Welcome window on a first visit (docs/adr/0015). Tips: general jokes, never personal. */
	welcome: {
		title: 'Welcome',
		heading: 'Welcome to',
		name: 'ilmente',
		domain: '.com',
		didYouKnow: 'Did you know…',
		intro: `This is the personal website of ${SITE.owner}. Make yourself at home.`,
		hello: 'Read hello.txt',
		nextTip: 'Next Tip',
		close: 'Close',
		again: 'Show this Welcome screen next time you visit',
		/** The next tip: a different one each time, all of them before any comes back. */
		tip: deck([
			"You can drag the icons anywhere and they'll stay there. It's the closest thing to commitment this computer offers.",
			'Deleting My Computer is not recommended. The last person who tried is still waiting for the blue screen to finish.',
			'Not every program has a desktop icon. Some prefer to be found. The Start menu knows things.',
			'To shut down, click Start. It made perfect sense in 1995, and it will again if you stop thinking about it.',
			`${OS.name} ${OS.version} needs 4 MB of memory. It found several gigabytes and is now emotionally unprepared.`,
			"Ctrl+Alt+Delete won't help you here. Nothing will. Enjoy the website.",
			"There is no Undo on this desktop. Live with your choices, like it's 1995.",
			"You are reading a tip. You're welcome.",
		]),
	},
	cannotDelete: {
		bin: {
			title: 'Cannot delete Bin',
			lines: [
				"You can't throw the Bin in the Bin.",
				'The last person who tried created a tiny black hole. It ate a screensaver and two fonts.',
			],
			ok: 'Fair enough',
		},
		hello: {
			title: 'Cannot delete hello.txt',
			lines: [
				'hello.txt is being used by another program.',
				'The other program is the entire website. Without it, this is a teal rectangle with opinions.',
			],
			ok: 'Oh no',
		},
	} satisfies Record<string, DialogCopy>,
	/** Every other file that refuses to be deleted, in a different way each time. */
	accessDenied: deck<DialogCopy>([
		{
			title: ACCESS_DENIED,
			lines: ['You do not have permission to delete this.', "Nobody does. It's very freeing."],
			ok: 'OK',
		},
		{
			title: ACCESS_DENIED,
			lines: [
				'Deleting this file needs administrator rights.',
				'The administrator left in 1997 and took the password with them.',
			],
			ok: 'Classic',
		},
		{
			title: ACCESS_DENIED,
			lines: ['This file is protected.', 'Not by anything technical. It just asked nicely.'],
			ok: 'Fair',
		},
		{
			title: ACCESS_DENIED,
			lines: [
				"You need permission from the file's owner.",
				"The file's owner is the file. It said no.",
			],
			ok: 'Rude',
		},
		{
			title: ACCESS_DENIED,
			lines: ['Please insert the Delete disk (disk 3 of 2) and try again.'],
			ok: 'Searching…',
		},
		{
			title: ACCESS_DENIED,
			lines: ['Deleting is temporarily unavailable.', 'Please try again in 1995.'],
			ok: 'Will do',
		},
		{
			title: ACCESS_DENIED,
			lines: ['Access denied.', 'Politely, though. With a smile and a little wave.'],
			ok: 'Thanks?',
		},
	]),
	/**
	 * Deleting the LinkedIn shortcut sets off an error storm: these open one after another, faster and
	 * faster, stacked across the screen like the error cascades of old. Jokes about LinkedIn, not the owner.
	 */
	linkedinStorm: [
		{
			title: 'Cannot delete LinkedIn',
			lines: [
				'LinkedIn is protected by your professional network.',
				'Deleting it requires three endorsements and a heartfelt post about what it taught you about leadership.',
			],
			ok: "I'll write the post",
		},
		{
			title: 'Profile views',
			lines: ['5 people viewed your attempt to delete LinkedIn.', 'Upgrade to Premium to see who.'],
			ok: 'Upgrade',
		},
		{
			title: 'Say congrats!',
			lines: ['Congratulate yourself on 0 years at Deleting LinkedIn!'],
			ok: 'Congrats',
		},
		{
			title: 'New endorsement',
			lines: ['A former colleague endorsed you for: Deleting LinkedIn.', 'You have never met.'],
			ok: 'Thanks, stranger',
		},
		{
			title: 'New message',
			lines: [
				'Hi! Your profile is a perfect fit for an exciting opportunity in Deleting LinkedIn.',
				'Unpaid. Fully on site. In 1995.',
			],
			ok: 'Interested',
		},
		{
			title: 'Trending post',
			lines: [
				'"I tried to delete LinkedIn today. Here\'s what it taught me about B2B sales."',
				'2,314 reactions.',
			],
			ok: 'Agree',
		},
		{
			title: 'Invitation',
			lines: ['LinkedIn wants to connect with you.', "You can't ignore it. It's LinkedIn."],
			ok: 'Accept',
		},
		{
			title: '#OpenToWork',
			lines: ['Your profile picture now has a green frame.', 'It says #OpenToDelete.'],
			ok: 'Lovely',
		},
		{
			title: 'Search appearances',
			lines: [
				'You appeared in 9 searches this week.',
				'All of them were you, looking for the Delete key.',
			],
			ok: 'Oh',
		},
		{
			title: 'Skill assessment',
			lines: [
				'Take the "Deleting LinkedIn" skill assessment to stand out from other applicants.',
				'Pass rate: 0%.',
			],
			ok: 'Start',
		},
		{
			title: 'Jobs for you',
			lines: [
				'New role: Senior Principal Staff Lead Delete Engineer.',
				`Requirements: 12 years of experience with ${OS.name} ${OS.version}.`,
			],
			ok: 'Easy Apply',
		},
		{
			title: 'Premium feature',
			lines: ['Deleting LinkedIn is a Premium feature.', 'Your free trial ended in 2009.'],
			ok: 'Sigh',
		},
		{
			title: 'Quick poll',
			lines: ['Should you delete LinkedIn?', '○ Yes   ○ Also yes   ○ See results'],
			ok: 'Vote',
		},
		{
			title: 'Work anniversary',
			lines: ['Celebrate 2 minutes at Trying to Delete LinkedIn!'],
			ok: 'Celebrate',
		},
		{
			title: 'Agree?',
			lines: ['"Not deleting LinkedIn is just another way of growing your network."', 'Agree?'],
			ok: 'Agree.',
		},
		{
			title: 'Newsletter',
			lines: [
				'You have been subscribed to "Synergy Weekly".',
				'First issue: "Why top performers never delete anything."',
			],
			ok: 'Subscribe harder',
		},
		{
			title: 'Humbled',
			lines: ['Someone is humbled and honoured to announce that you cannot delete LinkedIn.'],
			ok: 'So humble',
		},
		{
			title: 'People also viewed',
			lines: ['People who tried to delete LinkedIn also viewed: LinkedIn.'],
			ok: 'Figures',
		},
		{
			title: 'Top voice',
			lines: ['A Top Voice commented "Great insight!" on this error.', 'They did not read it.'],
			ok: 'Great insight',
		},
		{
			title: 'Per my last error',
			lines: [
				'As mentioned in my previous error, LinkedIn cannot be deleted.',
				`Kind regards, ${OS.name}.`,
			],
			ok: 'Kind regards',
		},
		{
			title: 'Inbox',
			lines: [
				'You have 47 unread messages from recruiters.',
				'None of them read your profile either.',
			],
			ok: 'Fair',
		},
		{
			title: 'Pending invitations',
			lines: ['You have 312 pending invitations.', 'One of them is from your dentist.'],
			ok: 'Accept all',
		},
		{
			title: 'Profile strength',
			lines: ['Profile strength: All-Star.', 'Deletion strength: Beginner.'],
			ok: 'Practise',
		},
		{
			title: 'Thought leadership',
			lines: [
				'Your attempt has been turned into a carousel post.',
				'Slide 1 of 17: "Deletion is a mindset."',
			],
			ok: 'Swipe',
		},
		{
			title: 'Error quota reached',
			lines: [
				`${OS.name} has reached its daily error quota.`,
				'The remaining errors will be delivered tomorrow, as a newsletter.',
			],
			ok: 'Fine',
		},
	] satisfies DialogCopy[],
	displayProperties: {
		title: 'Display Properties',
		lines: [
			'Resolution: yes.',
			'Colours: 256. We counted them twice.',
			'Wallpaper: teal. It has always been teal. It will always be teal.',
		],
		ok: 'Very nice',
	} satisfies DialogCopy,
	/** The kinds of file, as Properties and "Arrange by Type" name them. */
	types: {
		folder: 'Folder',
		link: 'Internet shortcut',
		program: 'Program',
		song: 'Song',
		text: 'Text document',
	},
	/** Properties of any file: the type is true, the rest changes every time it's asked. */
	fileProperties: (name: string, kind: string): DialogCopy => ({
		title: `${name} Properties`,
		lines: [
			`Type: ${kind}.`,
			`Size: ${properties.size()}.`,
			`Created: ${properties.created()}.`,
			`Attributes: ${properties.attributes()}.`,
		],
		ok: properties.ok(),
	}),
	/** What every game's folder calls its files (docs/adr/0020): every file has an extension. */
	gameFiles: { play: 'play.exe', host: 'host.exe', cheats: 'cheat-codes.txt' },
	/** Programs: what each game's own folder is, for its description. */
	gameFolder: (game: string) =>
		`${game}: the game, its cheat codes, and everything else that is its own.`,
	/**
	 * Each game's cheat codes, a file in the game's own folder in Programs, every code in it a link
	 * that opens the game with it (owner: "make them links so I can click on them"). Where to start
	 * Super Ale, by the name of each place a level has (`level.floors`); a test keeps the two lists
	 * the same.
	 */
	cheatCodes: {
		superAle: {
			about: "Super Ale's cheat codes: start anywhere in any level, with Premium or without.",
			intro: 'You found this, so you may as well use it. Nobody else reads the docs.',
			how: "Click one, press Enter on the title, and you start right there: no story, no map, nobody's lines on the way.",
			premium: 'with Premium',
			premiumHeading: 'Premium',
			premiumLine: 'Mistakes cost nothing, wherever you start.',
			places: {
				'code-town': 'The start',
				java: "Before Java's arena",
				'hard-part': 'Before the hard part',
				flag: 'The flag',
				ai: 'Before the prompt engineer, and the AI',
				'stack-valley': 'The start, on the ice',
				jungle: 'The jungle, out of the first pipeline',
				'memory-leak': 'Before the water rises',
				hell: 'Hell, out of the second pipeline',
				kubernetes: 'Before the wizard, and the tower',
				'release-city': 'The street',
				lobby: 'The lobby',
				marketing: 'Marketing',
				sales: 'Sales',
				legal: 'Legal',
				top: 'The top floor, and Management',
				roof: 'The roof, and the release',
			},
			outro: [
				'If you die, you come back where the code put you.',
				'If you tell anyone, it was always like this.',
			],
		},
		thrustIssues: {
			about: "Thrust Issues' cheat codes: nothing can hurt you, and every cave is open.",
			intro:
				'Click one, and the game opens with it. Or type its word on the title or the cave list: the same word switches it off again.',
			cheats: {
				god: "Go to therapy, and nothing can hurt you any more. Best times don't count.",
				open: 'No cave has to be the only one: every cave is open, in any order.',
			},
			bothHeading: 'Both',
			both: 'Therapy, and every cave.',
			outro: ['They last until the window closes.'],
		},
	},
	/** What's in the Bin: files abandoned mid-rename. They open in Notepad. */
	binFiles: [
		{
			name: 'website_final.txt',
			lines: ['Final version. Nothing left to change.', 'Saved at 23:58.'],
		},
		{
			name: 'website_final_FINAL.txt',
			lines: [
				"OK, now it's final. Just one small fix to the colours.",
				'And the font. And the layout. And the colours again.',
				'Saved at 02:14.',
			],
		},
		{
			name: 'website_final_FINAL_v2_use_this_one.txt',
			lines: [
				'This one. Really. Ignore the others.',
				"If you're reading this, the others were ignored, and so, eventually, was this one.",
				'Saved at 04:40.',
			],
		},
	],
	emptyBinDialog: (count: number): DialogCopy => ({
		title: copy.menu.emptyBin,
		lines: [`Delete these ${count} files forever? Forever is a long time. They have families.`],
		ok: 'Delete forever',
		cancel: 'Keep them',
		next: {
			title: 'Bin emptied',
			lines: ["The files have been deleted forever. Forever lasted 0.3 seconds. They're back."],
			ok: 'Of course they are',
		},
	}),
	cannotRestore: (name: string): DialogCopy => ({
		title: 'Cannot restore',
		lines: [`${name} has settled in here and doesn't want to go back. It has made friends.`],
		ok: 'Fair enough',
	}),
	emptyFolder: "This folder is empty. It's not you, it's the folder.",
	/** Never shown while the Bin keeps its files, kept for the day it doesn't. */
	binIsEmpty:
		'The Bin is empty. Suspiciously empty. As if someone tidied up before the police arrived.',
	bsod: {
		title: OS.name,
		/** What deleting My Computer is called, in the error. */
		code: '0E : DELETED_COMPUTER_FROM_INSIDE_COMPUTER',
		exception: (code: string) =>
			`Error ${code} at DE1E7E00: MY_COMPUTER was holding everything else up, and has stopped. Everything else has stopped too.`,
		cause: (culprit: string) =>
			`You tried to delete ${culprit} while using ${culprit}. That's sawing off the branch you're sitting on, except the branch is also the saw, and the saw is on fire.`,
		options: [
			`Press any key to restart ${OS.name}.`,
			`Press CTRL+ALT+DEL to restart ${OS.name}, but angrily.`,
			'Unplug everything, count to ten, and think about what you did.',
		],
		prompt: 'Press any key to continue ',
	},
} as const;
