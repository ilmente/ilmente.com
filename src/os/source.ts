// The website's own source code, as the folders and files of C: (docs/adr/0017). The build lists
// the files; each one's text loads only when its window opens.
import { SITE } from '../content/copy';
import type { FsNode } from './fs';
import { textFile } from './textFile';

const files = import.meta.glob(
	[
		'/src/**/*.{ts,tsx,css,txt}',
		'/docs/**/*.md',
		'/scripts/*.ts',
		'/*.{json,ts,md,toml,html}',
		'/static/_redirects',
		// The host app (docs/adr/0019): its code, not its icons, fonts or lockfiles.
		'/host/**/*.{ts,js,json,html,css,rs,toml}',
		'!/package-lock.json',
		'!/host/package-lock.json',
		// The archived CV stays off the site (docs/adr/0008), its source included.
		'!/src/content/cv.ts',
		'!/src/content/cvFormats.ts',
		'!/src/content/cvFormats.test.ts',
	],
	{ query: '?raw', import: 'default' },
) as Record<string, () => Promise<string>>;

/**
 * Every folder window opens at this size, here and everywhere else (fs.ts); one with more in it
 * scrolls, as in Windows 95. Kept here because this list is made before fs.ts runs.
 */
export const FOLDER_SIZE = { width: 480, height: 320 };

/** C: itself is the project's top folder: what sits there shows straight on the drive. */
const idOf = (path: string) => (path === '' ? 'c' : `c:${path}`);
const parentOf = (path: string) => path.slice(0, path.lastIndexOf('/'));
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);

function folder(path: string): FsNode {
	const name = nameOf(path);
	return {
		id: idOf(path),
		path: `/c${path}`,
		name,
		icon: 'folder',
		kind: 'folder',
		app: 'explorer',
		parent: idOf(parentOf(path)),
		title: `${name} · C: · ${SITE.title}`,
		description: `${path.slice(1)}, a folder of this website's source code.`,
		size: FOLDER_SIZE,
		page: false,
	};
}

function file(path: string, load: () => Promise<string>): FsNode {
	const name = nameOf(path);
	return {
		id: idOf(path),
		path: `/c${path}`,
		name,
		icon: 'text',
		kind: 'file',
		app: 'notepad',
		parent: idOf(parentOf(path)),
		title: `${name} · C: · ${SITE.title}`,
		description: `${path.slice(1)}, from the source code of this website.`,
		size: { width: 760, height: 520 },
		page: false,
		content: textFile(name, load),
	};
}

/** Every folder on the way to every file, once, then the files. */
export const sourceNodes: FsNode[] = (() => {
	const entries = Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1));
	const folders = new Set<string>();
	for (const [path] of entries)
		for (let dir = parentOf(path); dir !== ''; dir = parentOf(dir)) folders.add(dir);
	return [...[...folders].sort().map(folder), ...entries.map(([path, load]) => file(path, load))];
})();
