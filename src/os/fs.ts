// The virtual filesystem: the single list of everything on the desktop.
// See docs/adr/0006-virtual-filesystem-and-window-manager.md
import type { ComponentType } from 'react';
import { copy, type DialogCopy, SITE } from '../content/copy';

export type IconId =
	'computer' | 'bin' | 'text' | 'document' | 'folder' | 'error' | 'ship' | 'logo';
export type AppId = 'notepad' | 'docviewer' | 'explorer' | 'game' | 'welcome' | 'error';
/**
 * 'programs' are opened from the Start menu only (a page of their own, no desktop icon);
 * 'hidden' nodes get no page of their own.
 */
export type Location = 'desktop' | 'my-computer' | 'bin' | 'programs' | 'hidden';

export interface ContentProps {
	node: FsNode;
	search: string;
}

export interface FsNode {
	id: string;
	/** Canonical URL path, no trailing slash. */
	path: string;
	/** What the user sees under the icon and in the title bar. */
	name: string;
	icon: IconId;
	/** Dialogs float over the desktop and never change the URL. */
	kind: 'file' | 'folder' | 'app' | 'dialog';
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
}

export const nodes: readonly FsNode[] = [
	{
		id: 'my-computer',
		path: '/my-computer',
		name: 'My Computer',
		icon: 'computer',
		kind: 'folder',
		app: 'explorer',
		parent: 'desktop',
		title: 'My Computer · ilmente.com',
		description: 'What is inside this machine.',
		size: { width: 480, height: 320 },
	},
	{
		id: 'bin',
		path: '/bin',
		name: 'Bin',
		icon: 'bin',
		kind: 'folder',
		app: 'explorer',
		parent: 'desktop',
		title: 'Bin · ilmente.com',
		description: 'Where old skills come to rest.',
		size: { width: 480, height: 320 },
	},
	{
		id: 'about',
		path: '/about',
		name: 'about.txt',
		icon: 'text',
		kind: 'file',
		app: 'notepad',
		parent: 'desktop',
		title: 'About · ilmente.com',
		description: 'Who is Alessandro Bellini? A short introduction, in plain text.',
		size: { width: 560, height: 420 },
		content: () => import('../content/about'),
	},
	{
		id: 'resume',
		path: '/resume',
		name: 'resume.doc',
		icon: 'document',
		kind: 'file',
		app: 'docviewer',
		parent: 'desktop',
		title: 'Resume · Alessandro Bellini',
		description:
			'The CV of Alessandro Bellini, Software Architect in Berlin: frontend and software architecture, fintech and e-commerce.',
		size: { width: 860, height: 640 },
		content: () => import('../content/resume'),
	},
	{
		id: 'thrust-issues',
		path: '/games/thrust-issues',
		name: copy.game.title,
		icon: 'ship',
		kind: 'app',
		app: 'game',
		parent: 'programs',
		title: `${copy.game.title} · ${SITE.title}`,
		description:
			'I need space. Gravity disagrees. A little cave-flying race: push, turn, fly through the numbered gates and land softly.',
		size: { width: 664, height: 500 },
		content: () => import('../game/ThrustIssues'),
	},
];

const byPathMap = new Map(nodes.map((node) => [node.path, node]));
const byIdMap = new Map(nodes.map((node) => [node.id, node]));

export const byPath = (path: string): FsNode | undefined => byPathMap.get(path);
export const byId = (id: string): FsNode | undefined => byIdMap.get(id);
export const childrenOf = (location: Location): FsNode[] =>
	nodes.filter((node) => node.parent === location);

/** The pseudo-file shown for any unknown URL. It owns that URL, so it is not a 'dialog'. */
export const notFound = (path: string): FsNode => ({
	id: 'not-found',
	path,
	name: copy.notFound.title,
	icon: 'error',
	kind: 'app',
	app: 'error',
	parent: 'hidden',
	title: `${copy.notFound.title} · ilmente.com`,
	description: copy.notFound.lines.join(' '),
	size: { width: 440, height: null },
	dialog: copy.notFound,
});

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
