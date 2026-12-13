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
		accessories: 'Accessories',
		tapeDeck: 'Tape Deck (tape stuck, find a pencil)',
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
	/** Super Alessandro (docs/adr/0018). Its jokes are about software, inside the game only. */
	superGame: {
		title: 'Super Alessandro',
		/** A nod to the genre's two famous Italians: first names and a trade, nothing more (docs/adr/0018). */
		subtitle: 'Italian, again. Engineer, this time. Hipster, regrettably.',
		/** Two lines on the title screen: the break after "pipes." is the pause before the punchline. */
		cousins: [
			'His uncles Mario and Luigi fix pipes.',
			'He fixes pipelines, and calls it architecture.',
		],
		goal: 'Three places, three feature flags: switch them all on. Every death costs 1,000 LinkedIn connections.',
		keys: [
			['Left/Right', 'walk'],
			['Space', 'jump'],
			['Down', 'pipelines'],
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
		/** Each level: its name, and what the screen says when its flag goes up. */
		levels: {
			'works-on-my-machine': {
				name: 'Level 1: Works on My Machine',
				won: 'Feature on, for 1% of users.',
			},
			'right-aligned': {
				name: 'Level 2: The Client Is Always Right-Aligned',
				won: 'Centred. Nobody touch anything.',
			},
			'deploy-on-friday': {
				name: 'Level 3: Deploy on Friday',
				won: 'Deployed. Flag off. Nobody noticed. That is the point.',
			},
		},
		/**
		 * The story before the map: one card each, read with Enter, skipped with Esc. The mission, as
		 * any roadmap would put it.
		 */
		story: {
			who: 'The story so far',
			/** Who is speaking on the last card: the one who hands out the assignments. */
			boss: 'CTO',
			cards: [
				'Behold Production, and its three mighty feature flags. All three are off.',
				'One in Code Town. One in Stack Valley. One on Release Island. Each was "nearly done" two quarters ago.',
				'Your mission: switch on all three. The roadmap calls it a quick win.',
			],
			next: 'Esc: skip   Enter: next',
			tapNext: 'Back: skip   Start: next',
		},
		/** The map: three places, any of them open at any time. */
		map: {
			places: {
				'code-town': { name: 'Code Town', about: 'Where the languages live.' },
				'stack-valley': {
					name: 'Stack Valley',
					about: 'Frontend on one bank, backend on the other.',
				},
				'release-island': { name: 'Release Island', about: 'Production. It has seen things.' },
			},
			/** On the map itself, over a place whose level is not built. */
			soonPlate: 'Coming soon',
			soon: 'Coming soon. Marketing has already announced it.',
			flag: (on: boolean) => `Feature flag: ${on ? 'on' : 'off'}`,
			connections: (count: number) => `Connections: ${count.toLocaleString('en')}`,
			enter: 'Left/Right: walk   Enter: go in',
			tapEnter: 'Start: go in',
			back: 'Esc: title',
		},
		/**
		 * What the two leads say as they follow him, in bubbles that stop nothing. Short: a bubble is
		 * as wide as its words, in the small alphabet.
		 */
		leads: {
			felead: [
				'It works in Chrome.',
				'Who moved it 3 pixels?',
				'Not on a Friday.',
				'I will centre it later.',
				'Is that in the design?',
				'Clear your cache.',
			],
			belead: [
				'It returned 200.',
				'Works with curl.',
				'Not on a Friday.',
				'Blame the migration.',
				'It is a caching issue.',
				'Who owns this service?',
			],
		},
		/** What Product says from the aeroplane that carries the Gira board, in a bubble over it. */
		pilot: [
			'By the way.',
			'Quick question.',
			'Is it done?',
			'Small change.',
			'Can it be blue?',
			'Any blockers?',
			'It is one line of code.',
			'Just the whole thing.',
		],
		/** What Marketing sends across the screen, a different one each time, in this order. */
		buzzwords: ['AI', '10X', 'SYNERGY', 'PIVOT', 'VIRAL', 'SEAMLESS', 'NEXT-GEN', 'DISRUPT'],
		/**
		 * Who somebody is, in two or three words, under their name in a conversation.
		 */
		roles: {
			hero: 'Software architect',
			cto: 'Hands out the tickets',
			qa: 'Was right all along',
			security: 'First answer: no',
			product: 'Has a quick question',
			mgmt: 'Has a feeling',
			nega: 'It depends',
			k8s: 'Desired state: chaos',
			devops: 'Ran one command',
			felead: 'It works in Chrome',
			belead: 'It returned 200',
		},
		/** Words thrown as plates: Management's priorities, and the Negative Architect's questions. */
		thrown: { p0: 'P0', urgent: 'URGENT', question: '?' },
		/** Over Management while a stomp counts, and once he has given in. */
		outOfOffice: 'On a call',
		givenIn: 'Fine',
		/** Over Kubernetes when it comes down and can be stomped. */
		pending: 'Pending',
		points: (got: number, all: number) => `Story points ${got}/${all}`,
		/** Lives: every death costs a thousand LinkedIn connections, every 1kup brings a thousand. */
		connections: (count: number) => `x${count.toLocaleString('en')}`,
		/** Name plates: over heads in the level (red for enemies, green for friends) and close up. */
		names: {
			hero: 'Alessandro',
			node: 'Node',
			python: 'Python',
			php: 'PHP 4',
			java: 'Java',
			recruiter: 'Recruiter',
			ios: 'iOS',
			android: 'Android',
			web: 'Web',
			rest: 'REST',
			kafka: 'Kafka',
			third: '3rd party',
			k8s: 'Kubernetes',
			product: 'Product',
			sales: 'Sales',
			marketing: 'Marketing',
			legal: 'Legal',
			data: 'Data gang',
			/** Short: the two of them walk close together, and their plates must not run into each other. */
			felead: 'FE lead',
			belead: 'BE lead',
			care: 'Customer care',
			mgmt: 'Management',
			nega: 'Nega Architect',
			devops: 'DevOps',
			qa: 'QA',
			security: 'Security',
			ticket: 'Ticket',
			cto: 'CTO',
			bouncer: 'Bouncer',
		},
		/** The dialogue box: how to read on, and back. */
		next: 'Del: back   Enter: next',
		tapNext: 'Jump: next',
		/**
		 * Every dialogue, by name. Enemies introduce themselves once; QA and Security speak where the
		 * level puts them (rooms.ts).
		 */
		talk: {
			intro1: {
				who: 'CTO',
				face: 'cto',
				lines: [
					'Monday, 09:00. Ticket SUPER-1 is yours: make it work. Acceptance criteria: see title.',
					'It works on your machine? Good. Then we ship your machine.',
				],
			},
			node: {
				who: 'Node',
				face: 'node',
				lines: [
					"Please don't hit me. Here, take these: 1,204 dependencies.",
					'Each one comes with a bug. I ship them fast, at least.',
				],
			},
			python: {
				who: 'Python',
				face: 'python',
				lines: ["I don't fight. I publish. One stomp and I raise an exception."],
			},
			php: {
				who: 'PHP 4',
				face: 'php',
				lines: [
					'PHP 4, sonny. I was running the web before you were a pull request.',
					'Knock me down all you like. I am still in production somewhere.',
				],
			},
			recruiter: {
				who: 'Recruiter',
				face: 'recruiter',
				lines: [
					'Hi! I came across your profile and was really impressed.',
					'Are you open to a six-month PHP 4 contract? Fully on site. No? I will be in touch.',
				],
			},
			java: {
				who: 'Java',
				face: 'java',
				lines: ['AbstractGreetingFactoryBean says hello. Please wait while I warm up.'],
			},
			product: {
				who: 'Product',
				face: 'product',
				lines: ['By the way. Quick question. Small change. Just the whole thing.'],
			},
			marketing: {
				who: 'Marketing',
				face: 'marketing',
				lines: ['We already announced it. It is AI-powered. What is it?'],
			},
			legal: {
				who: 'Legal',
				face: 'legal',
				lines: ['By reading this sentence you have accepted it.'],
			},
			data: {
				who: 'The data gang',
				face: 'data',
				lines: ['We have a dashboard that says you are late. We have another that disagrees.'],
			},
			care: {
				who: 'Customer care',
				face: 'care',
				lines: ['I have escalated it. To you.'],
			},
			sales: {
				who: 'Sales',
				face: 'sales',
				lines: ['I sold it in March. I also sold the thing after it. You are welcome.'],
			},
			intro2: {
				who: 'CTO',
				face: 'cto',
				lines: [
					'Ticket SUPER-2. The design is final. The file is called design_v7_final_FINAL2.',
					'They want everything three pixels left. No, their left.',
				],
			},
			ios: {
				who: 'iOS',
				face: 'ios',
				lines: [
					'Hello. You look like someone who needs a dongle.',
					'Everything I touch is a purchase. Even stepping on me: that is a screen repair.',
				],
			},
			android: {
				who: 'Android',
				face: 'android',
				lines: ['I am an android. Naturally I have lasers.'],
			},
			web: {
				who: 'Web',
				face: 'web',
				lines: ['We value your privacy. Accept all 1,204 partners?'],
			},
			rest: {
				who: 'REST',
				face: 'rest',
				lines: [
					'Zzz… you. You broke the contract.',
					'"id" was a number. You sent a string. I am awake now, and I am 409 Conflict.',
				],
			},
			kafka: {
				who: 'Kafka',
				face: 'kafka',
				lines: [
					'Here is an event. And another. Delivery is guaranteed at least once.',
					'Possibly twice. In no particular order.',
				],
			},
			third: {
				who: 'Third-party provider',
				face: 'third',
				lines: [
					'All systems operational. That spinner is latency. It is normal.',
					'You cannot get rid of us. It is in the contract. Stand clear when we respond.',
				],
			},
			devops1: {
				who: 'DevOps',
				face: 'devops',
				lines: [
					'I am so sorry. I ran one kubectl apply. One.',
					'The cluster has gone feral. It is scheduling things at people.',
					'Up high it rains YAML. Then it throws whales, failed builds and SSO. Dodge.',
					'When it comes down it is Pending: jump on it from a step. Five times.',
					'I saved your place. I will be here, writing the postmortem.',
				],
			},
			k8s: {
				who: 'Kubernetes',
				face: 'k8s',
				lines: [
					'CrashLoopBackOff. CrashLoopBackOff. CrashLoopBackOff.',
					'Desired state: you, scaled to zero. Reconciling.',
				],
			},
			qa3: {
				who: 'QA',
				face: 'qa',
				lines: [
					'It is three pixels off. I have said so in eleven tickets.',
					'Steps to reproduce: saved.',
				],
			},
			qa4: {
				who: 'QA',
				face: 'qa',
				lines: ['Nobody tests down here. I come for the quiet.', 'Saved. Mind the events.'],
			},
			mgmt: {
				who: 'Management',
				face: 'mgmt',
				lines: [
					'I have a feeling. My feelings are the roadmap.',
					'This is now priority zero. So is everything else.',
				],
			},
			mgmtDone: {
				who: 'Management',
				face: 'mgmt',
				lines: ['Fine. Do it properly, then. By five.'],
			},
			nega: {
				who: 'Negative Architect',
				face: 'nega',
				lines: [
					'Have we considered a rewrite?',
					'It depends. It always depends. You taught me that.',
				],
			},
			negaDone: {
				who: 'Negative Architect',
				face: 'nega',
				lines: ['Ship it, then. I will be in the retro.'],
			},
			qa7: {
				who: 'QA',
				face: 'qa',
				lines: [
					'He is in there. He only listens when he is out of office.',
					'Saved. Wait for the sign over his head.',
				],
			},
			qa8: {
				who: 'QA',
				face: 'qa',
				lines: [
					'One more, and I have no test for him. He does the opposite of you.',
					'Saved. He ducks when you jump. Think about that.',
				],
			},
			bouncer: {
				who: 'Bouncer',
				face: 'bouncer',
				lines: ['Not tonight.', 'Not in that hoodie. The roof is not my problem, though.'],
			},
			security4: {
				who: 'Security',
				face: 'security',
				lines: [
					'Have you done the threat model? …It is Friday. I will allow it.',
					'Take sudo. I have logged that I allowed it.',
				],
			},
			qa9: {
				who: 'QA',
				face: 'qa',
				lines: ['The tower. I filed it as "too tall". Closed: works as designed.', 'Saved.'],
			},
			pilot3: {
				who: 'Product',
				face: 'product',
				lines: [
					'Ha. There you are, all three of you. By the way.',
					'These are the tickets. They are all yours, and they are all due today. I would run.',
				],
			},
			intro3: {
				who: 'CTO',
				face: 'cto',
				lines: [
					'Friday, 16:55. Ticket SUPER-3: ship it today. Reason: a feeling. Whose: do not ask.',
					'I said no. I was outvoted by one person. The three of you: go up there and say it again.',
				],
				/** And then Product arrives, with the board. */
				next: 'pilot3',
			},
			qa5: {
				who: 'QA',
				face: 'qa',
				lines: [
					'I said not on a Friday. It is in the ticket. Nobody reads the ticket.',
					'Steps to reproduce: saved.',
				],
			},
			qa6: {
				who: 'QA',
				face: 'qa',
				lines: ['Every one of them has a reason. None of them has a test.', 'Saved.'],
			},
			security3: {
				who: 'Security',
				face: 'security',
				lines: ['It is Friday. Take sudo. I have logged that I gave it to you.'],
			},
			security2: {
				who: 'Security',
				face: 'security',
				lines: [
					'That pipeline goes down to the backend. Stand on it and press Down.',
					'The password needs sixteen characters, a rune and a regret.',
					'Take sudo. And trust nothing that comes from the client.',
				],
			},
			down2: {
				who: 'The backend',
				face: 'ticket',
				lines: [
					'Below this line, nobody has ever seen a font.',
					'It returned 200. The body says error.',
				],
			},
			up2: {
				who: 'The frontend',
				face: 'ticket',
				lines: ['Back in the light. Someone moved everything three pixels while you were gone.'],
			},
			qa1: {
				who: 'QA',
				face: 'qa',
				lines: [
					'I reported that pit. They closed it: works as designed.',
					'Steps to reproduce: saved. You come back here.',
				],
			},
			qa2: {
				who: 'QA',
				face: 'qa',
				lines: [
					'You got past Java. I filed him as a blocker once. They called it a feature.',
					'I used to jump like you. Then I read the backlog.',
					'Saved again. Mind the databases: nobody indexed them.',
				],
			},
			security1: {
				who: 'Security',
				face: 'security',
				lines: [
					'The safest system is one that is switched off. Consider it.',
					'No? Then take sudo. With sudo comes a form. Fill in the form.',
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
				'You added "ex-Google" to your headline. It was a visit.',
				'You sent a connection request. The sales pitch arrived before they accepted.',
				'You wrote "Let that sink in." Nothing sank.',
				'You died, and at once posted what it taught you about leadership.',
			]),
			lost: '-1,000',
			of: 'LinkedIn connections',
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
			up: deck(['1kup: +1,000 connections.', '+1,000. You know none of them.']),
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
			boss: deck([
				'Cluster drained. The pipeline is open.',
				'kubectl delete: it worked. For once.',
			]),
		},
		over: {
			title: 'Game over',
			line: '0 connections. Your network has left the chat. You are now open to work.',
		},
		won: 'Feature flag on',
		wonLine: (got: number, all: number, time: string) =>
			`${got} of ${all} story points in ${time}.`,
		again: 'Enter: again',
		tapAgain: 'Start: again',
		back: 'Esc: back to the map',
		tapBack: 'Back: the map',
		toMap: 'Enter: back to the map',
		tapToMap: 'Start: back to the map',
		/** All three flags on. A placeholder until Release Island is built and the game has its last scene. */
		ending: {
			title: 'Monday, 09:00',
			line: 'All three flags on. It works in production. Nobody knows why.',
			/** The two who were right all along have the last words. */
			after: [
				'QA: "It works? …I\'ll write the test anyway."',
				'Security: "I told no one I told you so. It is in the log."',
			],
			credits: 'No engineers were harmed. Several were paged.',
			last: 'Reopened.',
		},
	},
	game: {
		title: 'Thrust Issues',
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
		tapNext: (name: string) => `Fly: on to ${name}`,
		tapLast: 'That was the last cave. Fly: race it again',
		tapBack: 'Back: the caves',
		paused: { title: 'Paused', line: 'Gravity is waiting. Click to carry on.' },
		finished: (time: string) => `Finished in ${time}`,
		newBest: 'New best time!',
		best: (time: string | null) => `Best: ${time ?? 'none yet'}`,
		next: (name: string) => `Space: on to ${name}`,
		again: 'Enter: race again',
		back: 'Esc: back to the caves',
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
		lastCave: 'That was the last cave. Space: race it again',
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
