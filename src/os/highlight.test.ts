import { describe, expect, it } from 'vitest';
import { highlight, languageOf } from './highlight';

const kinds = (text: string, language: Parameters<typeof highlight>[1]) =>
	highlight(text, language)
		.filter((t) => t.kind)
		.map((t) => `${t.kind}:${t.text}`);

describe('highlight', () => {
	it('picks colours from the file name', () => {
		expect(languageOf('ship.ts')).toBe('code');
		expect(languageOf('ui.css')).toBe('css');
		expect(languageOf('package.json')).toBe('json');
		expect(languageOf('README.md')).toBe('markdown');
		expect(languageOf('sitemap.xml')).toBe('xml');
		expect(languageOf('robots.txt')).toBeUndefined();
	});

	it('never loses or changes a character', () => {
		const text = "const a = 'x'; // hi\nexport function f() { return 42; }\n";
		expect(
			highlight(text, 'code')
				.map((t) => t.text)
				.join(''),
		).toBe(text);
	});

	it('colours comments, strings, keywords and numbers in code', () => {
		expect(kinds("const x = 'a' + 2; // note", 'code')).toEqual([
			'keyword:const',
			"string:'a'",
			'number:2',
			'comment:// note',
		]);
	});

	it('leaves words that only contain a keyword alone', () => {
		expect(kinds('important constant reimport', 'code')).toEqual([]);
	});

	it('knows CSS properties, custom properties and colours', () => {
		expect(kinds('.a { color: var(--c-dark); width: 2px; }', 'css')).toEqual([
			'keyword:color',
			'keyword:--c-dark',
			'keyword:width',
			'number:2px',
		]);
	});
});
