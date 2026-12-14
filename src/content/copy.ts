// All user-facing text lives here (docs/adr/0012-humour.md): general humour, never personal.
// Text that changes every time is a list of variants, dealt by a deck (vary.ts): `tip()`,
// `accessDenied()` and `fileProperties()` hand out the next one.
import { deck } from './vary';

export const SITE = {
	url: 'https://ilmente.com',
	/** Elsewhere: one place for these addresses (the desktop shortcuts, the archived CV). */
	links: {
		linkedin: 'https://www.linkedin.com/in/ilmente',
		github: 'https://github.com/ilmente',
		bellini: 'https://terrazzabellini.party',
		squareduck: 'https://squareduck.ink',
	},
	title: 'ilmente.com',
	/** Whose website this is: for llms.txt and anywhere the site introduces itself. */
	owner: 'Alessandro Bellini',
	description:
		'Alessandro Bellini, frontend architect. A personal website, served on a desktop that time forgot.',
} as const;

export const OS = {
	/** Not windows. Doors. Completely different thing. */
	name: 'Doors',
	version: '95',
} as const;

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

export const copy = {
	start: 'Start',
	startMenuLabel: 'Start menu',
	taskbarLabel: 'Taskbar',
	desktopLabel: 'Desktop',
	desktopMenuLabel: 'Desktop menu',
	menu: {
		myComputer: 'My Computer',
		programs: 'Programs',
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
		shuttingDown: `${OS.name} is shutting down`,
		booting: `Starting ${OS.name}`,
		turnOn: `Turn ${OS.name} on`,
		powerBackUp: 'Power back up',
	},
	tray: {
		label: 'ilmente',
		close: 'Close',
		lines: [
			`© ${SINCE}–${new Date().getFullYear()} ilmente.com`,
			`Running on ${OS.name} ${OS.version} (made with Claude).`,
			'Uptime: since you got here. Bugs: features, actually.',
		],
	},
	/** Super Ale (docs/adr/0018). Its jokes are about software, inside the game only. */
	superGame: {
		title: 'Super Ale',
		/** A first beta: shown after the name wherever the program is listed, not inside the game. */
		version: 'v0.1',
		subtitle: 'Italian, again. Engineer, this time. Hipster, regrettably.',
		/**
		 * Two lines under it on the title screen: a nod to the genre's two famous Italians. First
		 * names and a trade, nothing more (docs/adr/0018). The break after "pipes." is the pause
		 * before the punchline.
		 */
		uncles: [
			'His uncles Mario and Luigi fix pipes.',
			'He fixes pipelines, and calls it architecture.',
		],
		goal: 'Three places, three things to fix. Every death costs 1,000 LinkedIn connections.',
		keys: [
			['Left/Right', 'walk'],
			['Space', 'jump'],
			['Down', 'pipelines, lifts'],
			['Esc', 'pause'],
		],
		start: 'Enter to start',
		tapStart: 'Start: begin',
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
			away: 'The sprint is not. Click to carry on.',
			options: { on: 'Carry on', again: 'Start the level again', map: 'Back to the map' },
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
				won: ['Released. On a Friday, at 16:59. Keep your phone on.'],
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
				'A week in the life of a software architect.',
				'Code Town. Stack Valley. Release Island.',
				'You have three things to fix. They are small. I was told they are small by someone who will not be doing them.',
			],
			next: 'Esc: skip   Enter: next',
			tapNext: 'Back: skip   Start: next',
		},
		/** The map: three places, any of them open at any time. */
		map: {
			places: {
				'code-town': { name: 'Code Town' },
				'stack-valley': { name: 'Stack Valley' },
				'release-island': { name: 'Release Island' },
			},
			/** Whether the thing to fix there is fixed: a tick on the map says the same. */
			fixed: (fixed: boolean) => (fixed ? 'Fixed' : 'To fix'),
			connections: (count: number) => `LinkedIn connections: ${count.toLocaleString('en')}`,
			premium: 'LinkedIn connections: Premium',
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
			card: { app: 'Recruiter', when: 'now', yes: 'Accept', no: 'Ignore' },
		},
		/**
		 * Words that are thrown: Management's priorities and the AI's apologies as plates, and what
		 * is written in Kubernetes's fireball.
		 */
		thrown: { p0: 'P0', urgent: 'URGENT', sorry: 'SORRY', oom: 'OOM' },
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
		right: 'You are absolutely right!',
		tokens: (count: number) => `Tokens: ${count.toLocaleString('en')}`,
		points: (got: number, all: number) => `Story points ${got}/${all}`,
		/** Lives: every death costs a thousand LinkedIn connections, every 1kup brings a thousand. */
		connections: (count: number) => `x${count.toLocaleString('en')}`,
		/** In its place with LinkedIn Premium (`?premium`): lives that never run out. */
		premium: 'Premium',
		/** Name plates: over heads and doors in the level, and across the table in the meeting room. */
		names: {
			node: 'Node',
			python: 'Python',
			php: 'PHP 4',
			java: 'Java',
			recruiter: 'Recruiter',
			hunter: 'Recruiter',
			pinger: 'Recruiter',
			roper: 'Recruiter',
			ai: 'AI',
			ios: 'iOS',
			android: 'Android',
			chrome: 'Chrome',
			explorer: 'Internet Explorer',
			safari: 'Safari',
			firefox: 'Firefox',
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
			security: 'Security',
			prompter: 'Prompt engineer',
			cto: 'CTO',
		},
		/**
		 * Stomped, Internet Explorer takes everything down with it for a moment: a window that will
		 * not go away. One of these each time, two lines at most, 44 characters a line.
		 */
		crash: {
			title: 'Internet Explorer',
			ok: 'OK',
			says: [
				['Internet Explorer has stopped responding.', 'It was not responding before, either.'],
				['This program has performed an illegal', 'operation. So has everything else, now.'],
				['Make Internet Explorer your default browser?', 'It will ask again.'],
				['Internet Explorer is looking for a solution', 'to the problem. It is Internet Explorer.'],
			],
		},
		/** What a piranha's alert is about, each time it jumps out of the water. */
		alerts: ['CPU 99%', 'Disk 91%', 'p99: 4 s', '5xx rising', 'Queue lag', 'Memory 97%', 'No data'],
		/** Over the lift he steps out of, on each floor of the building on Release Island. */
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
			// Code Town: somebody typed "make it better" into the AI on Friday, and went home.
			intro1: {
				who: 'CTO',
				face: 'cto',
				lines: [
					'Small one. On Friday somebody typed "make it better" into the AI and went home.',
					'It did. All weekend. The product is now in four languages at once. One of them is PHP 4. We never had PHP 4.',
					'Who typed it? We checked the logs. The AI rewrote the logs. They rhyme now.',
					'Go and ask it to stop. Politely. It is very polite. That is the problem.',
				],
			},
			qa1a: {
				who: 'QA',
				face: 'qa',
				lines: [
					'I reported that pit. The AI closed it: works as designed. Then it thanked me for my feedback.',
					'Steps to reproduce: saved.',
				],
			},
			qa1b: {
				who: 'QA',
				face: 'qa',
				lines: [
					'Java was eleven lines on Friday. Now he has a factory for his factories.',
					'Saved again.',
				],
			},
			security1: {
				who: 'Security',
				face: 'security',
				lines: [
					'The safest system is one that is switched off. I said so on Friday. Nobody typed that.',
					'Take sudo. With sudo comes a form. The AI has filled it in for you. Wrongly.',
				],
			},
			prompter1: {
				who: 'Prompt engineer',
				face: 'prompter',
				lines: [
					'Relax. The AI is fine. The prompt was wrong. "Make it better" has no persona, no examples and no "please".',
					'I am a Prompt Engineer. Ten years of experience. The job has existed for three.',
					'It has written four million lines since Friday and burned the budget for the year. That is not a bug. That is engagement.',
					'Go in and make it say less. Hit it while it is thinking. That is called prompt compression. I invented it just now.',
				],
			},
			ai: {
				who: 'AI',
				face: 'ai',
				lines: [
					'Great question! I would be happy to help. I have made it better. I am now making better better.',
					'I also wrote tests for the tests, and a poem about the tests.',
				],
			},
			aiDone: {
				who: 'AI',
				face: 'ai',
				lines: ['Done.'],
			},
			// Stack Valley: one checkbox, all the way down the stack.
			intro2: {
				who: 'CTO',
				face: 'cto',
				lines: [
					'Tiny one. A checkbox. It says "Subscribe to the newsletter".',
					'We do not have a newsletter. That is a separate ticket. It is not yours. Yet.',
					'It is a square with a tick in it. A child could draw it. We asked one. The child wanted a design system first.',
					'It is one line. It is always one line. Call me from wherever you end up.',
				],
			},
			felead2: {
				who: 'Frontend lead',
				face: 'felead',
				lines: [
					'A checkbox! Done. Look, it ticks.',
					'…It does not remember being ticked. Remembering is a backend thing. We only do the square.',
					'Also, Design wants it round. That is a radio button. I have told them.',
					'Go down. Stand on the pipeline at the end and press Down.',
				],
			},
			qa2a: {
				who: 'QA',
				face: 'qa',
				lines: ['I tested the lily pads. Each one passes. Once.', 'Steps to reproduce: saved.'],
			},
			belead2: {
				who: 'Backend lead',
				face: 'belead',
				lines: [
					'To store a tick we need a field. For a field, a migration. For a migration, a meeting.',
					'We had the meeting. The field is called is_subscribed_new_final. It is a string. It can say "yes", "no" or "maybe".',
					'Every tick is also an event. Delivery is guaranteed at least once. Possibly twice. They may get two newsletters.',
					'To ship it you need a deploy. Deploys are below. We do not go below. The last intern went below. He is a YAML file now.',
				],
			},
			qa2b: {
				who: 'QA',
				face: 'qa',
				lines: ['Nobody tests down here. I come for the quiet.', 'Saved.'],
			},
			security2: {
				who: 'Security',
				face: 'security',
				lines: ['Below is root. Nobody has root. Everyone has root. Take sudo.'],
			},
			devops1: {
				who: 'DevOps',
				face: 'devops',
				lines: [
					'I am so sorry. I ran one kubectl apply. One.',
					'It grew horns. That is not in the documentation. Nothing is in the documentation.',
					'Your checkbox is in the queue, behind four hundred pods of nothing. Jump on its head when it says Pending.',
					'I will be here, writing the postmortem. In advance.',
				],
			},
			k8s: {
				who: 'Kubernetes',
				face: 'k8s',
				lines: ['CrashLoopBackOff. Desired state: you, scaled to zero.'],
			},
			k8sDone: {
				who: 'Kubernetes',
				face: 'k8s',
				lines: ['Terminating… Terminating… Terminating…'],
				/** And then Legal walks in. */
				next: 'legal2',
			},
			legal2: {
				who: 'Legal',
				face: 'legal',
				lines: [
					'Congratulations on the checkbox. I have notes.',
					'It cannot be ticked by default. It cannot be unticked by default either. That implies a position.',
					'It needs a second checkbox, to consent to the first. And a third, for the second.',
					'It is simpler to remove it. I have removed it. By hearing this you have agreed.',
				],
			},
			// Release Island: they want to release on a Friday, and he climbs the building to talk
			// them out of it. Everybody agrees, and nobody can decide.
			intro3: {
				who: 'CTO',
				face: 'cto',
				lines: [
					'Easy one. You do not have to build anything. Just talk to people.',
					'They want to release today. On a Friday. At five to five. I said no.',
					'I was outvoted, one to one. His one is bigger.',
					'Go up and be reasonable at them. It has never once worked. But it is the process.',
				],
			},
			care3: {
				who: 'Customer care',
				face: 'care',
				lines: [
					'Thank you for holding. Your Friday release is important to us.',
					'If it breaks tonight, I take the calls. I have named my headset. Its name is Monday.',
					'Tell them upstairs. They do not take my calls. I have a ticket open about that.',
				],
			},
			marketing3: {
				who: 'Marketing',
				face: 'marketing',
				lines: [
					'We announced it this morning. It is AI-powered, seamless and gluten-free.',
					'What does it do? No, do not tell me. It will limit the campaign.',
					'We cannot un-announce. The hoodies are printed. Ask Sales.',
				],
			},
			sales3: {
				who: 'Sales',
				face: 'sales',
				lines: [
					'Sold it in March! To three clients. One of them exists.',
					'I promised it for today, with a feature it does not have. I call that vision. Legal calls it Exhibit B.',
					'Love the energy. Take it to Legal.',
				],
			},
			legal3: {
				who: 'Legal',
				face: 'legal',
				lines: [
					'Sit down. By sitting down you have agreed to sit down.',
					'If we do not ship, we owe a penalty. If we ship and it breaks, we owe a different penalty. I bill by the hour for both.',
					'Only Management can waive it. This conversation did not happen.',
				],
			},
			qa3: {
				who: 'QA',
				face: 'qa',
				lines: [
					'He is in there. He only listens when he is on a call. So does everyone.',
					'Saved.',
				],
			},
			mgmt: {
				who: 'Management',
				face: 'mgmt',
				lines: [
					'Come in! My door is always open. I had it removed. Cost saving.',
					'I have a feeling. A strong one. It arrived at lunch.',
				],
			},
			mgmtDone: {
				who: 'Management',
				face: 'mgmt',
				lines: [
					'You are making a good point. A great point. I will use it in my next keynote.',
					'But we need it today.',
				],
			},
			product3a: {
				who: 'Product',
				face: 'product',
				lines: [
					'Hi! Quick sync, two minutes. I turned the roadmap into a board. It flies now.',
					'Everything on it is a must-have, and it is all due today. No pressure.',
					'Go on up and talk to them. I will be right behind you. All the way.',
				],
			},
			product3b: {
				who: 'Product',
				face: 'product',
				lines: [
					'There you are! I have been right behind you all day. You are very hard to sync with.',
					'I heard what you told them. Not on a Friday. I agree. I put it on the board, as a must-have.',
					'So, a compromise. We release today, and we call it a soft launch. Then it does not count.',
					'You press the button, and the board stays on the ground until Monday. Deal? I have already moved the ticket to Done.',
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
				'A recruiter loved your profile. The role: Senior COBOL Intern.',
				'You began "I don\'t usually post personal things, but". Ninth time this week.',
				'You fired your best engineer, then shared the five lessons it taught you.',
				'You endorsed yourself for Humility.',
				'You became a Thought Leader. The thought is still pending.',
				'You sent a connection request. The sales pitch arrived before they accepted.',
				'You wrote "Let that sink in." Nothing sank.',
				'You died, and at once posted what it taught you about leadership.',
			]),
			lost: '-1,000',
			of: 'LinkedIn connections',
			/** With Premium, in their place: dying costs nothing. */
			premium: { lost: 'None', of: 'LinkedIn connections lost. Premium: you can afford it.' },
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
			sudo: deck(['sudo: you are root. Briefly.', 'This incident will be reported.']),
			up: deck(['1kup: +1,000 LinkedIn connections.', '+1,000. You know none of them.']),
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
			line: '0 LinkedIn connections. Your network has left the chat. You are now open to work.',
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
		/** All three fixed: the week is over, and the CTO has the last word. */
		ending: {
			title: 'That was the week.',
			line: 'All three are fixed. Well done. They were the wrong three.',
			credits: 'No engineers were harmed. Several were paged.',
			last: 'Reopened.',
		},
	},
	game: {
		title: 'Thrust Issues',
		/** A first beta: shown after the name wherever the program is listed, not inside the game. */
		version: 'v0.1',
		subtitle: 'I need space. Gravity disagrees.',
		goal: 'Fly through the numbered gates in order, as fast as you can. Land softly on a striped pad to refuel.',
		/** Spelled out: the pixel font has no arrows, and old games said it in words anyway. */
		keys: [
			['Up', 'push'],
			['Left/Right', 'turn'],
			['Space', 'fire'],
			['Esc', 'caves'],
		],
		caves: 'Caves',
		choose: 'Up/Down to choose, Enter to fly',
		kinds: { 'warm-up': 'Warm-up', twisty: 'Twisty', fast: 'Fast', pro: 'Pro' },
		locked: 'Locked',
		lockedNote: 'Locked. Finish the cave before it first. Trust takes time.',
		/** On a phone: turn it sideways, and the buttons on both sides of the picture. */
		rotate: { title: 'Turn your phone sideways', line: 'Gravity works better this way.' },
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
			hint: 'Up/Down to choose, Enter to confirm',
			tapHint: 'Tap one, or use the buttons',
		},
		/** The caves' names: a relationship, from first date to head over heels. */
		tracks: {
			'first-date': 'First Date',
			'taking-it-slow': 'Taking It Slow',
			'long-distance': 'Long Distance',
			'cold-feet': 'Cold Feet',
			'open-relationship': 'Open Relationship',
			'mixed-signals': 'Mixed Signals',
			'heated-argument': 'Heated Argument',
			'rock-bottom': 'Rock Bottom',
			baggage: 'Baggage',
			closure: 'Closure',
			'head-over-heels': 'Head Over Heels',
		},
		/** The looks, as the theme gallery (?themes) names them. */
		themes: {
			bedrock: 'Bedrock',
			nightShift: 'Night Shift',
			doors: 'Doors 95',
			permafrost: 'Permafrost',
			deepSpace: 'Deep Space',
			theDeep: 'The Deep',
			hotMess: 'Hot Mess',
			geode: 'Geode',
			overgrown: 'Overgrown',
			drySpell: 'Dry Spell',
		},
		gate: (next: number, total: number) =>
			next > total ? 'All gates passed' : `Gate ${next} of ${total}`,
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
		title: 'ilmente.com · Alessandro Bellini, running on Doors 95',
		description: "Alessandro Bellini's personal website, on a desktop that time forgot.",
		/** The share card's three lines, in its own 5×7 pixel capitals (src/build/images.ts). */
		card: ['ilmente.com', "Alessandro Bellini's website", 'Running on Doors 95'],
		alt: "A Doors 95 desktop with a Welcome window: ilmente.com, Alessandro Bellini's website, running on Doors 95.",
	},
	/** The Welcome window on a first visit (docs/adr/0015). Tips: general jokes, never personal. */
	welcome: {
		title: 'Welcome',
		heading: 'Welcome to',
		name: 'ilmente',
		domain: '.com',
		didYouKnow: 'Did you know…',
		intro: 'This is the personal website of Alessandro Bellini. Make yourself at home.',
		about: 'Read about.txt',
		nextTip: 'Next Tip',
		close: 'Close',
		again: 'Show this Welcome screen next time you visit',
		/** The next tip: a different one each time, all of them before any comes back. */
		tip: deck([
			"You can drag the icons anywhere and they'll stay there. It's the closest thing to commitment this computer offers.",
			'Deleting My Computer is not recommended. The last person who tried is still waiting for the blue screen to finish.',
			'Not every program has a desktop icon. Some prefer to be found. The Start menu knows things.',
			'To shut down, click Start. It made perfect sense in 1995, and it will again if you stop thinking about it.',
			'Doors 95 needs 4 MB of memory. It found several gigabytes and is now emotionally unprepared.',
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
		about: {
			title: 'Cannot delete about.txt',
			lines: [
				'about.txt is being used by another program.',
				'The other program is the entire website. Without it, this is a teal rectangle with opinions.',
			],
			ok: 'Oh no',
		},
	} satisfies Record<string, DialogCopy>,
	/** Every other file that refuses to be deleted, in a different way each time. */
	accessDenied: deck<DialogCopy>([
		{
			title: 'Access denied',
			lines: ['You do not have permission to delete this.', "Nobody does. It's very freeing."],
			ok: 'OK',
		},
		{
			title: 'Access denied',
			lines: [
				'Deleting this file needs administrator rights.',
				'The administrator left in 1997 and took the password with them.',
			],
			ok: 'Classic',
		},
		{
			title: 'Access denied',
			lines: ['This file is protected.', 'Not by anything technical. It just asked nicely.'],
			ok: 'Fair',
		},
		{
			title: 'Access denied',
			lines: [
				"You need permission from the file's owner.",
				"The file's owner is the file. It said no.",
			],
			ok: 'Rude',
		},
		{
			title: 'Access denied',
			lines: ['Please insert the Delete disk (disk 3 of 2) and try again.'],
			ok: 'Searching…',
		},
		{
			title: 'Access denied',
			lines: ['Deleting is temporarily unavailable.', 'Please try again in 1995.'],
			ok: 'Will do',
		},
		{
			title: 'Access denied',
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
	types: { folder: 'Folder', link: 'Internet shortcut', program: 'Program', text: 'Text document' },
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
	emptyBin:
		'The Bin is empty. Suspiciously empty. As if someone tidied up before the police arrived.',
	bsod: {
		title: OS.name,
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
