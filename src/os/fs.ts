// The virtual filesystem: the single list of everything on the desktop.
// See docs/adr/0006-virtual-filesystem-and-window-manager.md

import { songs } from 'virtual:songs';
import type { ComponentType } from 'react';
import { copy, type DialogCopy, OS, SITE } from '../content/copy';
import { siteFiles } from '../content/siteFiles';
import { FOLDER_SIZE, sourceNodes } from './source';
import { textFile } from './textFile';

export type IconId =
	| 'computer'
	| 'bin'
	| 'text'
	| 'folder'
	| 'drive'
	| 'linkedin'
	| 'github'
	| 'bellini'
	| 'squareduck'
	| 'error'
	| 'ship'
	| 'hero'
	| 'tape'
	| 'logo';
/** `link` opens no window: the browser goes to the address in a new tab. */
type AppId = 'notepad' | 'explorer' | 'game' | 'player' | 'welcome' | 'error' | 'link';
/**
 * Where a node lives: on the desktop, inside a folder (that folder's id), or nowhere ('hidden':
 * dialogs and the "not found" page, which get no page of their own).
 */
type Location = 'desktop' | 'hidden' | (string & {});

export interface ContentProps {
	node: FsNode;
	search: string;
	/** Goes up each time the open program is asked for something else (Win.asked). */
	asked: number;
}

export interface FsNode {
	id: string;
	/**
	 * Canonical URL path, no trailing slash. A song's is the player's with `?song=…`: opening it
	 * opens the player.
	 */
	path: string;
	/** What the user sees in the title bar, on the taskbar and in the Start menu. */
	name: string;
	/**
	 * Its name as a file, under its icon in a folder, when that isn't `name`: a game is `play.exe`
	 * in its own folder, and still opens as itself (docs/adr/0020).
	 */
	file?: string;
	icon: IconId;
	/** Dialogs float over the desktop and never change the URL; links go to another website. */
	kind: 'file' | 'folder' | 'app' | 'dialog' | 'link';
	app: AppId;
	parent: Location;
	/** Page <title> and meta description for the pre-rendered page. */
	title: string;
	description: string;
	/** Default window size, in CSS pixels. A `null` height fits the content (dialogs). */
	size: { width: number; height: number | null };
	content?: () => Promise<{ default: ComponentType<ContentProps> }>;
	/** Text for nodes shown as a dialog box (app 'error'). */
	dialog?: DialogCopy;
	/** For folders: files that live elsewhere but show up here too, like shortcuts (by id). */
	links?: readonly string[];
	/**
	 * `false`: no pre-built page of its own. What is on C:, in Documents, in the Bin and in a game's
	 * folder shares that place's page, and the browser opens the right one from the address
	 * (docs/adr/0017, 0020).
	 */
	page?: false;
}

/**
 * The games, each with a folder of its own in Programs (docs/adr/0020): the folder's name in an
 * address, the game's name, its icon, what its page says, its code, and its cheat codes (their
 * copy, and their file's component).
 */
const GAMES = [
	{
		folder: 'thrust-issues',
		name: copy.thrustIssues.title,
		icon: 'ship',
		description: `${copy.thrustIssues.subtitle} A little cave-flying race: push, turn, fly through the numbered gates and land softly.`,
		content: () => import('../game/thrust/ThrustIssues'),
		cheats: 'thrustIssues',
		component: 'ThrustIssuesCheats',
	},
	{
		folder: 'super-ale',
		name: copy.superAle.title,
		icon: 'hero',
		description: `${copy.superAle.subtitle} A little platformer about software: three places, three things to fix, and a recruiter wherever you go.`,
		content: () => import('../game/super/SuperAle'),
		cheats: 'superAle',
		component: 'SuperAleCheats',
	},
] as const;

const TAPE_DECK = '/programs/tape-deck';

export const nodes: readonly FsNode[] = [
	{
		id: 'my-computer',
		path: '/my-computer',
		name: copy.menu.myComputer,
		icon: 'computer',
		kind: 'folder',
		app: 'explorer',
		parent: 'desktop',
		title: `${copy.menu.myComputer} · ${SITE.title}`,
		description: 'What is inside this machine.',
		size: FOLDER_SIZE,
	},
	{
		id: 'bin',
		path: '/bin',
		name: 'Bin',
		icon: 'bin',
		kind: 'folder',
		app: 'explorer',
		parent: 'desktop',
		title: `Bin · ${SITE.title}`,
		description: 'Deleted files. Some of them more than once.',
		size: FOLDER_SIZE,
	},
	{
		id: 'hello',
		path: '/hello',
		name: 'hello.txt',
		icon: 'text',
		kind: 'file',
		app: 'notepad',
		parent: 'desktop',
		title: `Hello · ${SITE.title}`,
		description: 'Who is Alessandro Bellini? A short introduction, in plain text.',
		size: { width: 560, height: 420 },
		content: () => import('../content/hello'),
	},
	{
		id: 'readme',
		path: '/readme',
		name: 'readme.txt',
		icon: 'text',
		kind: 'file',
		app: 'notepad',
		parent: 'desktop',
		title: `Readme · ${SITE.title}`,
		description: 'Why this website looks like 1997, and how it was built.',
		size: { width: 600, height: 480 },
		content: () => import('../content/readme'),
	},
	// Shortcuts to elsewhere: the path is the other site's address, opened in a new tab.
	...(
		[
			['linkedin', 'LinkedIn', `${SITE.owner} on LinkedIn.`],
			['github', 'GitHub', `${SITE.owner} on GitHub.`],
			['bellini', 'Terrazza Bellini', 'A rooftop summer party in Pistoia.'],
			['squareduck', 'Square Duck', 'Words and their definitions, framed for the wall.'],
		] as const
	).map(
		([id, name, description]): FsNode => ({
			id,
			path: SITE.links[id],
			name,
			icon: id,
			kind: 'link',
			app: 'link',
			parent: 'desktop',
			title: name,
			description,
			size: { width: 0, height: null },
			page: false,
		}),
	),
	// Each game has a folder of its own in Programs (docs/adr/0020): play.exe, its cheat codes, and
	// whatever else is its own (Thrust Issues' host.exe; later, its art). The game's address opens
	// play.exe, as a web folder's address opens its index, so links to the game, and a room's link,
	// still start it. The folder and its other files share the Programs page.
	...GAMES.map(
		({ folder, name }): FsNode => ({
			id: `programs:${folder}`,
			path: `/programs/${folder}/files`,
			name,
			icon: 'folder',
			kind: 'folder',
			app: 'explorer',
			parent: 'programs',
			title: `${name} · ${copy.menu.programs} · ${SITE.title}`,
			description: copy.gameFolder(name),
			size: FOLDER_SIZE,
			page: false,
		}),
	),
	...GAMES.map(
		({ folder, name, icon, description, content }): FsNode => ({
			id: folder,
			path: `/programs/${folder}`,
			name,
			file: copy.gameFiles.play,
			icon,
			kind: 'app',
			app: 'game',
			parent: `programs:${folder}`,
			title: `${name} · ${SITE.title}`,
			description,
			size: { width: 664, height: 500 },
			content,
		}),
	),
	// The room app for Thrust Issues' multiplayer, as a setup program (docs/adr/0019).
	{
		id: `programs:thrust-issues/${copy.gameFiles.host}`,
		path: `/programs/thrust-issues/${copy.gameFiles.host}`,
		name: `${copy.thrustIssues.title} Host`,
		file: copy.gameFiles.host,
		icon: 'ship',
		kind: 'app',
		app: 'error',
		parent: 'programs:thrust-issues',
		title: `${copy.hostSetup.title} · ${SITE.title}`,
		description:
			"Thrust Issues' room app, for Mac and Windows: switch it on, send the link, fly together.",
		size: { width: 440, height: null },
		dialog: copy.hostSetup,
		page: false,
	},
	{
		id: 'c',
		path: '/c',
		name: `${OS.name} ${OS.version} (C:)`,
		icon: 'drive',
		kind: 'folder',
		app: 'explorer',
		parent: 'my-computer',
		title: `${OS.name} ${OS.version} (C:) · ${SITE.title}`,
		description: 'The source code of this website, as a disk: every folder and file, readable.',
		size: FOLDER_SIZE,
	},
	{
		id: 'documents',
		path: '/documents',
		name: 'Documents',
		icon: 'folder',
		kind: 'folder',
		app: 'explorer',
		parent: 'my-computer',
		title: `Documents · ${SITE.title}`,
		description: "The site's own files: hello.txt, readme.txt, and what it tells machines.",
		size: FOLDER_SIZE,
		links: ['hello', 'readme'],
	},
	{
		id: 'programs',
		path: '/programs',
		name: copy.menu.programs,
		icon: 'folder',
		kind: 'folder',
		app: 'explorer',
		parent: 'my-computer',
		title: `${copy.menu.programs} · ${SITE.title}`,
		description: 'The programs installed on this machine.',
		size: FOLDER_SIZE,
	},
	// The music player, and the songs it plays, each a file in Music (docs/adr/0021).
	{
		id: 'tape-deck',
		path: TAPE_DECK,
		name: copy.tapeDeck.title,
		file: copy.tapeDeck.file,
		icon: 'tape',
		kind: 'app',
		app: 'player',
		parent: 'programs',
		title: `${copy.tapeDeck.title} · ${SITE.title}`,
		description: `A music player from the late 90s. Music by ${copy.tapeDeck.band}.`,
		size: { width: 492, height: null },
		content: () => import('../apps/TapeDeck'),
	},
	{
		id: 'music',
		path: '/music',
		name: copy.menu.music,
		icon: 'folder',
		kind: 'folder',
		app: 'explorer',
		parent: 'my-computer',
		title: `${copy.menu.music} · ${SITE.title}`,
		description: `Songs by ${copy.tapeDeck.band}, ${SITE.owner}'s band in 2005, to play in the ${copy.tapeDeck.title}.`,
		size: FOLDER_SIZE,
	},
	...songs.map(
		({ id, file, title }): FsNode => ({
			id: `music:${id}`,
			path: `${TAPE_DECK}?song=${id}`,
			name: file,
			icon: 'tape',
			kind: 'file',
			app: 'player',
			parent: 'music',
			title: `${title} · ${SITE.title}`,
			description: `${title}, by ${copy.tapeDeck.band}.`,
			size: FOLDER_SIZE,
			page: false,
		}),
	),
	// Where the songs come from, and what may be done with them: the texts kept next to them.
	...(
		[
			[
				'readme.txt',
				`The story of ${copy.tapeDeck.band}, and of these songs.`,
				() => import('../../static/music/README.md?raw'),
			],
			[
				'license.txt',
				'What you may do with the songs: CC BY-NC-ND 4.0.',
				() => import('../../static/music/LICENSE?raw'),
			],
		] as const
	).map(
		([name, description, load]): FsNode => ({
			id: `music:${name}`,
			path: `/music/${name}`,
			name,
			icon: 'text',
			kind: 'file',
			app: 'notepad',
			parent: 'music',
			title: `${name} · ${copy.menu.music} · ${SITE.title}`,
			description,
			size: { width: 560, height: 420 },
			page: false,
			content: textFile(name, () => load().then((module) => module.default)),
		}),
	),
	// The files the site serves to machines, readable in Notepad (the real ones are at /robots.txt…).
	// Like the files on C:, they share their folder's page (docs/adr/0017).
	...siteFiles.map(
		(file): FsNode => ({
			id: `documents:${file.name}`,
			path: `/documents/${file.name}`,
			name: file.name,
			icon: 'text',
			kind: 'file',
			app: 'notepad',
			parent: 'documents',
			title: `${file.name} · ${SITE.title}`,
			description: file.about,
			size: { width: 680, height: 480 },
			page: false,
			content: textFile(file.name, () => file.text(pagePaths())),
		}),
	),
	// Each game's cheat codes, every one a link that opens the game with it (docs/adr/0018), in the
	// game's own folder, and not hidden: anyone can use them.
	...GAMES.map(({ folder, name, cheats, component }): FsNode => {
		const { about } = copy.cheatCodes[cheats];
		const file = copy.gameFiles.cheats;
		return {
			id: `programs:${folder}/${file}`,
			path: `/programs/${folder}/${file}`,
			name: file,
			icon: 'text',
			kind: 'file',
			app: 'notepad',
			parent: `programs:${folder}`,
			title: `${file} · ${name} · ${SITE.title}`,
			description: about,
			size: { width: 560, height: 480 },
			page: false,
			content: () =>
				import('../content/cheatCodes').then((module) => ({ default: module[component] })),
		};
	}),
	// What's in the Bin: plain text, sharing the Bin's page like the files in Documents.
	...copy.binFiles.map(
		(file): FsNode => ({
			id: `bin:${file.name}`,
			path: `/bin/${file.name}`,
			name: file.name,
			icon: 'text',
			kind: 'file',
			app: 'notepad',
			parent: 'bin',
			title: `${file.name} · ${SITE.title}`,
			description: file.lines[0] ?? '',
			size: { width: 520, height: 300 },
			page: false,
			content: textFile(file.name, async () => file.lines.join('\n\n')),
		}),
	),
	...sourceNodes,
];

const byPathMap = new Map(nodes.map((node) => [node.path, node]));
const byIdMap = new Map(nodes.map((node) => [node.id, node]));

/** A node's name as a file: what a folder shows under its icon. */
export const fileName = (node: FsNode): string => node.file ?? node.name;
/** The one way names are put in order: as a dictionary does, capitals or not. */
const inOrder = (a: string, b: string): number => a.localeCompare(b, 'en', { sensitivity: 'base' });

export const byPath = (path: string): FsNode | undefined => byPathMap.get(path);
export const byId = (id: string): FsNode | undefined => byIdMap.get(id);
export const childrenOf = (location: Location): FsNode[] =>
	nodes.filter((node) => node.parent === location);

/** Files by name, wherever files are listed. */
export const byName = (a: FsNode, b: FsNode): number => inOrder(fileName(a), fileName(b));

/** The programs the Start menu lists, by title: the programs themselves, not the games' folders. */
export const programs = (): FsNode[] =>
	nodes
		.filter((node) => node.kind === 'app' && (node.app === 'game' || node.app === 'player'))
		.sort((a, b) => inOrder(a.name, b.name));

/** What a folder window lists: what lives there and its shortcuts; drives, folders, files, by name. */
export const folderItems = (folder: FsNode): FsNode[] => {
	const linked = (folder.links ?? []).flatMap((id) => byId(id) ?? []);
	// Drives first (as in My Computer), then folders, then files.
	const kind = (node: FsNode) => (node.icon === 'drive' ? 0 : node.kind === 'folder' ? 1 : 2);
	return [...childrenOf(folder.id), ...linked].sort((a, b) => kind(a) - kind(b) || byName(a, b));
};

/** Every address with a pre-built page of its own (scripts/prerender.ts, the sitemap). */
export function pagePaths(): string[] {
	return [
		'/',
		...nodes.filter((n) => n.parent !== 'hidden' && n.page !== false).map((n) => n.path),
	];
}

/** The pseudo-file shown for any unknown URL. It owns that URL, so it is not a 'dialog'. */
export const notFound = (path: string): FsNode => ({
	id: 'not-found',
	path,
	name: copy.notFound.title,
	icon: 'error',
	kind: 'app',
	app: 'error',
	parent: 'hidden',
	title: `${copy.notFound.title} · ${SITE.title}`,
	description: copy.notFound.lines.join(' '),
	size: { width: 440, height: null },
	dialog: copy.notFound,
});

/** What kind of file a node is, as Properties and "Arrange by Type" say it. */
export const kindOf = (node: FsNode): string =>
	node.kind === 'folder'
		? copy.types.folder
		: node.kind === 'link'
			? copy.types.link
			: node.kind === 'app'
				? copy.types.program
				: node.app === 'player'
					? copy.types.song
					: copy.types.text;

/** Files by kind, then by name: "Arrange by Type". */
export const byType = (a: FsNode, b: FsNode): number =>
	inOrder(kindOf(a), kindOf(b)) || byName(a, b);

/** A dialog box over the desktop, e.g. "Cannot delete". The same id refocuses the same dialog. */
export const dialogNode = (id: string, dialog: DialogCopy, icon: IconId = 'error'): FsNode => ({
	id: `dialog-${id}`,
	path: '',
	name: dialog.title,
	icon,
	kind: 'dialog',
	app: 'error',
	parent: 'hidden',
	title: dialog.title,
	description: '',
	size: { width: 440, height: null },
	dialog,
});

/** The Welcome window on a first visit (docs/adr/0015): a dialog, so it never changes the URL. */
export const welcomeNode: FsNode = {
	id: 'welcome',
	path: '',
	name: copy.welcome.title,
	icon: 'logo',
	kind: 'dialog',
	app: 'welcome',
	parent: 'hidden',
	title: copy.welcome.title,
	description: '',
	size: { width: 600, height: null },
};
