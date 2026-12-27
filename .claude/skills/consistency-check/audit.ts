// The mechanical half of the consistency check (see SKILL.md next to this file).
// Run from the repository root: node .claude/skills/consistency-check/audit.ts
// Node 26 runs it as it is: no build, no dependencies. Exit code 1 when a hard rule is broken.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();

type Level = 'error' | 'warn';
interface Finding {
	level: Level;
	check: string;
	where: string;
	what: string;
}
const findings: Finding[] = [];
const report = (level: Level, check: string, where: string, what: string) =>
	findings.push({ level, check, where, what });

function walk(dir: string, out: string[] = []): string[] {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) walk(path, out);
		else out.push(path);
	}
	return out;
}

const rel = (path: string) => relative(ROOT, path);
const read = (path: string) => readFileSync(path, 'utf8');
const lineOf = (text: string, index: number) => text.slice(0, index).split('\n').length;
const stripComments = (text: string) =>
	text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

const all = walk(join(ROOT, 'src'));
const css = all.filter((f) => f.endsWith('.css'));
const code = all.filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f));
const tokensFile = join(ROOT, 'src/styles/tokens.css');
const tokens = read(tokensFile);
const codeText = code.map(read).join('\n');
const cssText = css.map(read).join('\n');

/** Files allowed to hold raw colours: palettes, gradients and game art (docs/adr/0013 inventory). */
const COLOUR_HOMES = [
	'src/styles/tokens.css',
	'src/ui/pixels.tsx',
	'src/ui/dither.ts',
	'src/game/thrust/themes.ts',
	'src/game/thrust/colours.ts', // the game's own palette (C, SHIP) and the players' colours
	'src/game/thrust/render.ts',
	'src/game/thrust/paint.ts',
	'src/game/thrust/backdrops.ts', // each backdrop is a picture with its own palette, like a theme
	'src/game/super/art.ts',
	'src/game/super/atlas.ts',
	'src/game/super/overview.ts', // dev-only, not part of the site: its markers have their own palette
	'src/build/images.ts',
];

// 1. Raw colours outside their homes (in code only hex: rgb() there is our own function).
for (const file of [...css, ...code]) {
	if (COLOUR_HOMES.includes(rel(file))) continue;
	const text = stripComments(read(file));
	const pattern = file.endsWith('.css')
		? /#[0-9a-fA-F]{3,8}\b|rgba?\(/g
		: /['"`]#[0-9a-fA-F]{3,8}\b/g;
	for (const m of text.matchAll(pattern))
		report(
			'error',
			'raw colour',
			`${rel(file)}:${lineOf(text, m.index)}`,
			`${m[0]}: use a --c-* token`,
		);
}

// 2. Font families outside tokens.css.
for (const file of css) {
	if (file === tokensFile) continue;
	// A font's own @font-face names it: that is declaring the font, not using one.
	const text = stripComments(read(file)).replace(/@font-face\s*\{[^}]*\}/g, (face) =>
		face.replace(/[^\n]/g, ' '),
	);
	for (const m of text.matchAll(/font-family:\s*([^;]+);/g))
		if (!m[1]?.trim().startsWith('var(--font'))
			report('error', 'raw font', `${rel(file)}:${lineOf(text, m.index)}`, m[1] ?? '');
}

// 3. z-index: only the --z-* layers, or 1 for local stacking inside a component.
for (const file of css) {
	const text = stripComments(read(file));
	for (const m of text.matchAll(/z-index:\s*([^;]+);/g)) {
		const value = m[1]?.trim() ?? '';
		if (!value.startsWith('var(--z-') && value !== '1')
			report(
				'error',
				'z-index',
				`${rel(file)}:${lineOf(text, m.index)}`,
				`${value}: use a --z-* layer`,
			);
	}
}

// 4. Tokens defined but never used.
for (const m of tokens.matchAll(/^\s*(--[\w-]+)\s*:/gm)) {
	const name = m[1] ?? '';
	const uses = (cssText.match(new RegExp(`${name}\\b`, 'g')) ?? []).length - 1;
	if (uses <= 0 && !codeText.includes(name)) report('warn', 'unused token', rel(tokensFile), name);
}

// 5. Classes in CSS that no code mentions (variants built as `prefix--${x}` are checked by prefix).
const DYNAMIC = ['btn--', 'file-icon--', 'code--', 'is-', 'has-', 'game-touch__key'];
const classes = new Set<string>();
// Not inside url(…): a file's extension is no class.
for (const file of css)
	for (const m of stripComments(read(file))
		.replace(/url\([^)]*\)/g, '')
		.matchAll(/\.([a-z][a-z0-9_-]*)/g))
		classes.add(m[1] ?? '');
const markup = codeText + read(join(ROOT, 'index.html'));
for (const name of classes) {
	if (/^\d/.test(name) || DYNAMIC.some((p) => name.startsWith(p))) continue;
	if (!markup.includes(name)) report('warn', 'unused class', 'src/styles', `.${name}`);
}

/** Raw lengths repeated on purpose: a token would only hide what they are. */
const ACCEPTED_LENGTHS: Record<string, string> = {
	'1px': 'one hairline: the screen-reader-only helper, a 1px tweak',
	'1em': 'spacing that follows the text size',
	'640px': 'the phone breakpoint: CSS cannot share it with @media (ADR 0013)',
	'3px': "Windows 95's own insets: title bar and progress bar",
};

// 6. Rules repeated word for word, and the same raw length three times or more (a token waiting).
const bodies = new Map<string, string[]>();
const lengths = new Map<string, string[]>();
for (const file of css) {
	const text = stripComments(read(file));
	for (const m of text.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
		const body = (m[2] ?? '')
			.split(';')
			.map((d) => d.trim())
			.filter(Boolean)
			.sort()
			.join('; ');
		if (body.split(';').length >= 3)
			bodies.set(body, [...(bodies.get(body) ?? []), `${rel(file)}: ${m[1]?.trim()}`]);
	}
	if (file === tokensFile) continue;
	for (const m of text.matchAll(/(?<![\w-])(\d*\.?\d+(?:px|rem|em))\b/g)) {
		const value = m[1] ?? '';
		if (/^0?\.?0+(px|rem|em)$/.test(value)) continue;
		lengths.set(value, [...(lengths.get(value) ?? []), `${rel(file)}:${lineOf(text, m.index)}`]);
	}
}
for (const [body, where] of bodies)
	if (where.length > 1) report('warn', 'repeated rule', where.join(' | '), body.slice(0, 120));
for (const [value, where] of lengths)
	if (where.length >= 3 && !ACCEPTED_LENGTHS[value])
		report('warn', 'repeated length', where.join(', '), `${value} ×${where.length}: a token?`);

// 7. Visible text written in components instead of copy.ts (hello.tsx and readme.tsx are the
// owner's own words).
const OWN_WORDS = ['src/content/hello.tsx', 'src/content/readme.tsx'];
for (const file of code.filter(
	(f) => f.endsWith('.tsx') && !OWN_WORDS.some((own) => f.endsWith(own)),
)) {
	const text = read(file);
	for (const m of text.matchAll(/>\s*([A-Z][A-Za-z ,.'!?…-]{3,})\s*</g))
		report('error', 'text outside copy.ts', `${rel(file)}:${lineOf(text, m.index)}`, m[1] ?? '');
	for (const m of text.matchAll(/\b(aria-label|title|alt|placeholder)="([A-Za-z][^"]{2,})"/g))
		report(
			'error',
			'text outside copy.ts',
			`${rel(file)}:${lineOf(text, m.index)}`,
			`${m[1]}="${m[2]}"`,
		);
}

// 8. Leftovers: console output, debugger, TODO and FIXME.
for (const file of code) {
	const text = read(file);
	for (const m of text.matchAll(/\bconsole\.(log|debug)\(|\bdebugger\b|\b(TODO|FIXME|XXX)\b/g))
		report('warn', 'leftover', `${rel(file)}:${lineOf(text, m.index)}`, m[0]);
}

// 9a. Dice: Math.random only in src/content/vary.ts (decks of copy) and the game's own code.
for (const file of code) {
	if (rel(file) === 'src/content/vary.ts' || rel(file).startsWith('src/game/')) continue;
	const text = read(file);
	for (const m of text.matchAll(/Math\.random\(/g))
		report(
			'error',
			'random',
			`${rel(file)}:${lineOf(text, m.index)}`,
			'use roll() or deck() from src/content/vary.ts',
		);
}

// 9. Media queries: code asks src/ui/media.ts, never matchMedia with its own query.
for (const file of code) {
	if (rel(file) === 'src/ui/media.ts') continue;
	const text = read(file);
	for (const m of text.matchAll(/matchMedia\(\s*['"`]/g))
		report(
			'error',
			'media query',
			`${rel(file)}:${lineOf(text, m.index)}`,
			'use a query from src/ui/media.ts',
		);
}

// 10. Icons: 16×16, known palette letters, each one used somewhere.
const icons = read(join(ROOT, 'src/ui/icons.ts'));
const palette = read(join(ROOT, 'src/ui/pixels.tsx'));
const letters = new Set([...palette.matchAll(/^\t([a-zA-Z]): /gm)].map((m) => m[1]));
const drawn = icons.slice(0, icons.indexOf('export const icons'));
for (const m of drawn.matchAll(/^\t'?([a-z-]+)'?: \[\n([\s\S]*?)\n\t\],/gm)) {
	const [name, body] = [m[1] ?? '', m[2] ?? ''];
	const rows = [...body.matchAll(/'([^']*)'/g)].map((r) => r[1] ?? '');
	if (rows.length !== 16 || rows.some((r) => r.length !== 16))
		report('error', 'icon size', 'src/ui/icons.ts', `${name} is not 16×16`);
	const unknown = new Set(
		rows
			.join('')
			.replace(/\./g, '')
			.split('')
			.filter((c) => !letters.has(c)),
	);
	if (unknown.size)
		report('error', 'icon palette', 'src/ui/icons.ts', `${name} uses ${[...unknown].join('')}`);
	const elsewhere = codeText.replace(icons, '');
	if (
		!new RegExp(`['"\`]${name}['"\`]|\\b${name}\\b`).test(elsewhere) &&
		!['bin-open'].includes(name)
	)
		report('warn', 'unused icon', 'src/ui/icons.ts', name);
}

// 11. Privacy: no email addresses or phone numbers anywhere in the source (docs/adr/0008).
for (const file of walk(join(ROOT, 'src')).concat(walk(join(ROOT, 'docs')))) {
	const text = read(file);
	for (const m of text.matchAll(/[\w.+-]+@[\w-]+\.[a-z]{2,}|\+\d[\d -]{8,}\d/g)) {
		if (/noreply@anthropic\.com|@fontsource|@types|@biomejs|@vitejs/.test(m[0])) continue;
		report('error', 'privacy', `${rel(file)}:${lineOf(text, m.index)}`, m[0]);
	}
}

// 12. Every ADR listed in the ADR index.
const adrDir = join(ROOT, 'docs/adr');
const index = read(join(adrDir, 'README.md'));
for (const name of readdirSync(adrDir).filter((n) => /^\d{4}-.*\.md$/.test(n)))
	if (!index.includes(name))
		report('error', 'ADR index', 'docs/adr/README.md', `${name} is not listed`);

// 13. Dependencies: the site keeps them few (docs/adr/0003); list them so a new one stands out.
const pkg = JSON.parse(read(join(ROOT, 'package.json'))) as Record<string, Record<string, string>>;
const deps = Object.keys(pkg.dependencies ?? {});
if (deps.some((d) => !['react', 'react-dom'].includes(d)))
	report('warn', 'dependencies', 'package.json', `runtime dependencies: ${deps.join(', ')}`);

// Report.
const order: Level[] = ['error', 'warn'];
for (const level of order) {
	const some = findings.filter((f) => f.level === level);
	if (!some.length) continue;
	console.log(`\n${level === 'error' ? 'ERRORS' : 'WARNINGS'} (${some.length})`);
	for (const f of some) console.log(`  [${f.check}] ${f.where}\n      ${f.what}`);
}
const errors = findings.filter((f) => f.level === 'error').length;
console.log(`\n${errors} errors, ${findings.length - errors} warnings.`);
process.exitCode = errors ? 1 : 0;
