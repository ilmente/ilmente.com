// All user-facing text lives here (docs/adr/0012-humour.md): general humour, never personal.

export const SITE = {
	url: 'https://ilmente.com',
	title: 'ilmente.com',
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
}

export const copy = {
	start: 'Start',
	startMenuLabel: 'Start menu',
	taskbarLabel: 'Taskbar',
	desktopLabel: 'Desktop',
	desktopMenuLabel: 'Desktop menu',
	menu: {
		myComputer: 'My Computer',
		programs: 'Programs',
		games: 'Games',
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
	print: 'Print…',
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
		tips: [
			"You can drag the icons anywhere and they'll stay there. It's the closest thing to commitment this computer offers.",
			'Deleting My Computer is not recommended. The last person who tried is still waiting for the blue screen to finish.',
			'Not every program has a desktop icon. Some prefer to be found. The Start menu knows things.',
			'Doors 95 is not Windows. Windows go up and down. Doors go in and out. Completely different thing.',
			'Doors 95 needs 4 MB of memory. It found several gigabytes and is now emotionally unprepared.',
			"Ctrl+Alt+Delete won't help you here. Nothing will. Enjoy the website.",
			"There is no Undo on this desktop. Live with your choices, like it's 1995.",
			"You are reading a tip. You're welcome.",
		],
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
		other: {
			title: 'Access denied',
			lines: ['You do not have permission to delete this.', "Nobody does. It's very freeing."],
			ok: 'OK',
		},
	} satisfies Record<string, DialogCopy>,
	/**
	 * Deleting resume.doc sets off an error storm: these open one after another, faster and faster,
	 * stacked across the screen like the error cascades of old.
	 */
	hrStorm: [
		{
			title: 'Cannot delete resume.doc',
			lines: [
				'resume.doc is protected by Human Resources.',
				'Deleting it requires form 27B, three signatures and a meeting that could have been an email.',
			],
			ok: "I'll fill in the form",
		},
		{
			title: 'Form 27B not found',
			lines: ['To request form 27B, please fill in form 27A.', 'Form 27A is out of stock.'],
			ok: 'Of course it is',
		},
		{
			title: 'Meeting invitation',
			lines: ['Sync: deleting resume.doc', 'Tuesday, 9:00 to 17:00. Optional (mandatory).'],
			ok: 'Accept',
		},
		{
			title: 'Approval pending',
			lines: ["Your request is waiting for approval from your manager's manager's manager."],
			ok: 'Wait',
		},
		{
			title: 'Reply all',
			lines: ['A colleague replied all.', '438 people now know you tried to delete resume.doc.'],
			ok: 'Hide under desk',
		},
		{
			title: 'Synergy error',
			lines: ['Unable to align synergies.', "Let's circle back and touch base offline."],
			ok: 'Circle back',
		},
		{
			title: 'Performance review',
			lines: ['This attempt has been noted in your performance review, under "initiative".'],
			ok: 'Noted',
		},
		{
			title: 'Out of office',
			lines: [
				'HR is out of office until further notice.',
				'Your request has been forwarded to HR.',
			],
			ok: 'Wonderful',
		},
		{
			title: 'Budget exceeded',
			lines: [
				"Deleting files is not in this quarter's budget.",
				'Please try again next fiscal year.',
			],
			ok: 'Q1 it is',
		},
		{
			title: 'Mandatory fun',
			lines: ['A team-building activity has been scheduled: trust falls into the Bin.'],
			ok: 'Fall',
		},
		{
			title: 'Moved to backlog',
			lines: [
				'"Delete resume.doc" has been moved to the backlog.',
				'Estimate: 13 story points. Priority: vibes.',
			],
			ok: 'Groom it',
		},
		{
			title: 'Quick survey',
			lines: [
				'How would you rate your deletion experience from 1 to 10?',
				'Answers below 10 will be discussed in a one-to-one.',
			],
			ok: '10',
		},
		{
			title: 'Compliance violation',
			lines: ['This action violates company policy 4.2.1: "Don\'t."'],
			ok: 'Sorry',
		},
		{
			title: 'Restructuring',
			lines: ['Your department has been restructured.', 'You now report to resume.doc.'],
			ok: 'Yes, boss',
		},
		{
			title: 'Kudos!',
			lines: [
				'Thanks for your passion!',
				'Unfortunately, passion is not a supported deletion method.',
			],
			ok: 'Yay',
		},
		{
			title: 'Calendar conflict',
			lines: [
				'This error conflicts with another error.',
				'Both errors have been invited to a meeting.',
			],
			ok: 'Join',
		},
		{
			title: 'Per my last error',
			lines: [
				'As mentioned in my previous error, resume.doc cannot be deleted.',
				`Kind regards, ${OS.name}.`,
			],
			ok: 'Kind regards',
		},
		{
			title: 'Ticket created',
			lines: [
				'Ticket #48151 has been created for your request.',
				'Average response time: 6 to 8 business years.',
			],
			ok: 'Patience',
		},
		{
			title: 'Stand-up reminder',
			lines: [
				"Please give an update at tomorrow's stand-up.",
				'Yesterday: tried to delete. Today: will try to delete. Blockers: HR.',
			],
			ok: 'Stand up',
		},
		{
			title: 'Pizza Friday cancelled',
			lines: [
				'Due to recent deletion attempts, Pizza Friday has been replaced by a lunch-and-learn.',
				'Topic: not deleting things.',
			],
			ok: 'Learn',
		},
		{
			title: 'Password expired',
			lines: [
				'Your password expired while you were reading this.',
				"The new one must contain a number, a symbol, a haiku and your manager's approval.",
			],
			ok: 'Write haiku',
		},
		{
			title: 'Org chart update',
			lines: [
				'You have been moved to a new team of one. The team lead is also you.',
				'Congratulations on the promotion. There is no raise.',
			],
			ok: 'Thanks?',
		},
		{
			title: 'Wellness reminder',
			lines: ['Remember to take regular breaks!', 'Your next break is scheduled for Q3.'],
			ok: "Can't wait",
		},
		{
			title: 'Escalated',
			lines: [
				'Your request has been escalated to the CEO.',
				'The CEO has escalated it back to you.',
			],
			ok: 'Bounce',
		},
		{
			title: 'Error quota reached',
			lines: [
				`${OS.name} has reached its daily error quota.`,
				'The remaining errors will be delivered tomorrow, in a meeting.',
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
	fileProperties: (name: string, kind: string): DialogCopy => ({
		title: `${name} Properties`,
		lines: [
			`Type: ${kind}.`,
			'Size: bigger on the inside.',
			'Created: before you got here.',
			'Attributes: read-only, load-bearing, slightly haunted.',
		],
		ok: 'Spooky',
	}),
	emptyFolder: "This folder is empty. It's not you, it's the folder.",
	emptyBin:
		'The Bin is empty. Suspiciously empty. As if someone tidied up before the police arrived.',
	bsod: {
		title: OS.name,
		exception: (code: string) =>
			`A fatal exception ${code} has occurred at 0028:DE1E7E00 in VXD MY_COMPUTER(01). The current application has been terminated, and so has every other one.`,
		cause: (culprit: string) =>
			`You tried to delete ${culprit} while using ${culprit}. That's sawing off the branch you're sitting on, except the branch is also the saw, and the saw is on fire.`,
		options: [
			`Press any key to restart ${OS.name}.`,
			`Press CTRL+ALT+DEL to restart ${OS.name}, but angrily.`,
			'Unplug everything, count to ten, and think about what you did.',
		],
		prompt: 'Press any key to continue ',
	},
	cv: {
		contact: 'Contact',
		hi: 'Hi! 👋',
		experience: 'Experience 🚀',
		feelings: 'Feelings 💚',
		expertise: 'Expertise 👨‍🍳',
		education: 'Education 🎓',
		languages: 'Languages',
		iAmA: 'I am a…',
		printedFrom: 'Printed from ilmente.com/resume',
	},
} as const;
