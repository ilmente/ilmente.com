// All user-facing text lives here (docs/adr/0012-humour.md): general humour, never personal.

export const SITE = {
	url: 'https://ilmente.com',
	/** Elsewhere: one place for these addresses (the desktop shortcuts, the archived CV). */
	links: {
		linkedin: 'https://www.linkedin.com/in/ilmente',
		github: 'https://github.com/ilmente',
		bellini: 'https://terrazzabellini.party',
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
} as const;
