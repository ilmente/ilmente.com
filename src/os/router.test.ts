import { describe, expect, it } from 'vitest';
import { icons } from '../ui/icons';
import { nodes } from './fs';
import { normalize, resolve, splitUrl } from './router';

describe('router', () => {
	it('treats / as the bare desktop', () => {
		expect(resolve('/')).toBeNull();
		expect(resolve('')).toBeNull();
	});

	it('resolves known paths, with or without a trailing slash', () => {
		expect(resolve('/resume')?.id).toBe('resume');
		expect(resolve('/resume/')?.id).toBe('resume');
		expect(normalize('/about///')).toBe('/about');
	});

	it('turns unknown paths into the not-found file', () => {
		const node = resolve('/nope');
		expect(node?.app).toBe('error');
		expect(node?.path).toBe('/nope');
	});

	it('keeps the query string with the file', () => {
		expect(splitUrl('/resume?phone=1')).toEqual({ pathname: '/resume', search: '?phone=1' });
		expect(splitUrl('/about')).toEqual({ pathname: '/about', search: '' });
	});

	it('gives every node a unique id and path', () => {
		expect(new Set(nodes.map((n) => n.id)).size).toBe(nodes.length);
		expect(new Set(nodes.map((n) => n.path)).size).toBe(nodes.length);
	});
});

describe('icons', () => {
	it.each(Object.entries(icons))('%s is a 16×16 grid', (_, rows) => {
		expect(rows).toHaveLength(16);
		for (const row of rows) expect(row).toHaveLength(16);
	});
});
