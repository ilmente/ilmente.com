import { describe, expect, it } from 'vitest';
import { byId, byPath, folderItems, nodes, pagePaths } from './fs';
import { resolve } from './router';

const names = (id: string) => {
	const folder = byId(id);
	if (!folder) throw new Error(`no ${id}`);
	return folderItems(folder).map((node) => node.name);
};

describe('file system', () => {
	it('gives every node a unique id and address, and a home that exists', () => {
		expect(new Set(nodes.map((n) => n.id)).size).toBe(nodes.length);
		expect(new Set(nodes.map((n) => n.path)).size).toBe(nodes.length);
		for (const node of nodes)
			expect(
				node.parent === 'desktop' ||
					node.parent === 'hidden' ||
					byId(node.parent)?.kind === 'folder',
				`${node.id} lives in ${node.parent}`,
			).toBe(true);
	});

	it('puts the C: drive, Documents and Programs in My Computer, the drive first', () => {
		expect(names('my-computer')).toEqual(['Doors 95 (C:)', 'Documents', 'Programs']);
		expect(names('programs')).toEqual(['Super Ale', 'Thrust Issues', 'Thrust Issues Host']);
	});

	it("keeps the site's files in Documents, with hello.txt and readme.txt as shortcuts, and no CV", () => {
		expect(names('documents')).toEqual([
			'Cheat codes',
			'hello.txt',
			'llms.txt',
			'readme.txt',
			'robots.txt',
			'sitemap.xml',
		]);
		// A shortcut opens the original, at its own address.
		expect(byId('documents')?.links).toEqual(['hello', 'readme']);
		expect(byId('hello')?.path).toBe('/hello');
		expect(byId('readme')?.path).toBe('/readme');
		expect(resolve('/documents/robots.txt')?.app).toBe('notepad');
	});

	it("keeps each game's cheat codes in Documents › Cheat codes, readable, with no page of their own", () => {
		expect(names('documents:cheat-codes')).toEqual(['super-ale.txt', 'thrust-issues.txt']);
		for (const file of ['super-ale.txt', 'thrust-issues.txt']) {
			const node = resolve(`/documents/cheat-codes/${file}`);
			expect([node?.app, node?.page]).toEqual(['notepad', false]);
		}
		expect(byId('documents:cheat-codes')?.page).toBe(false);
		expect(pagePaths().some((path) => path.includes('cheat'))).toBe(false);
	});

	it('shows the source code straight on C:, folders and files at their own addresses', () => {
		expect(names('c')).toEqual(expect.arrayContaining(['src', 'docs', 'scripts', 'package.json']));
		expect(names('c')).not.toContain('Source');
		const file = resolve('/c/src/os/fs.ts');
		expect(file?.name).toBe('fs.ts');
		expect(file?.app).toBe('notepad');
		expect(byPath('/c/src/game')?.kind).toBe('folder');
	});

	it('keeps three abandoned files in the Bin, readable, with no page of their own', () => {
		const bin = byId('bin');
		if (!bin) throw new Error('no Bin');
		const files = folderItems(bin);
		expect(files.map((node) => node.name).sort()).toEqual([
			'website_final.txt',
			'website_final_FINAL.txt',
			'website_final_FINAL_v2_use_this_one.txt',
		]);
		for (const file of files) {
			expect(file.path).toBe(`/bin/${file.name}`);
			expect(file.app).toBe('notepad');
		}
		expect(pagePaths().some((path) => path.startsWith('/bin/'))).toBe(false);
	});

	it('puts LinkedIn, GitHub, Terrazza Bellini and Square Duck on the desktop as shortcuts to their sites', () => {
		for (const id of ['linkedin', 'github', 'bellini', 'squareduck']) {
			const link = byId(id);
			expect(link?.kind).toBe('link');
			expect(link?.parent).toBe('desktop');
			expect(link?.path).toMatch(/^https:\/\//);
			expect(pagePaths()).not.toContain(link?.path);
		}
	});

	it('pre-builds pages for folders and pages, not for every file on C:', () => {
		const pages = pagePaths();
		expect(pages).toEqual(
			expect.arrayContaining(['/', '/my-computer', '/c', '/programs', '/hello', '/readme']),
		);
		expect(pages.some((path) => path.startsWith('/c/'))).toBe(false);
	});
});
