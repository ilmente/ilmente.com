// The site's pictures outside the page, drawn at build time from the same pixel drawings as its
// icons: the favicons and the share card that link previews show (docs/adr/0016).
import { copy, OS, SITE } from '../content/copy';
import { BANDS, ditherPick } from '../ui/dither';
import { bootLogo, icons } from '../ui/icons';
import { type PixelRows, palette } from '../ui/pixels';
import { hex, ico, type Picture, picture, png, rect } from './png';

const TEAL = '#009999';

function draw(p: Picture, rows: PixelRows, x: number, y: number, scale: number) {
	rows.forEach((row, r) => {
		[...row].forEach((char, c) => {
			const colour = palette[char];
			if (colour && colour !== 'currentColor')
				rect(p, x + c * scale, y + r * scale, scale, scale, hex(colour));
		});
	});
}

/** A drawing centred on a square, as big as whole pixels allow; on teal where a background is needed. */
function square(size: number, rows: PixelRows, background?: string, fill = 1): Uint8Array {
	const p = picture(size, size, background ? hex(background) : undefined);
	const scale = Math.max(1, Math.floor((size * fill) / rows.length));
	const offset = Math.floor((size - rows.length * scale) / 2);
	draw(p, rows, offset, offset, scale);
	return png(p);
}

/** The door, everywhere a browser or phone shows the site's icon. */
export function favicons(): Record<string, Uint8Array | string> {
	const small = icons.logo;
	return {
		'favicon.ico': ico([
			{ size: 16, png: square(16, small) },
			{ size: 32, png: square(32, small) },
		]),
		'favicon-16x16.png': square(16, small),
		'favicon-32x32.png': square(32, small),
		// Phones put these on a home screen, where a see-through icon looks broken: teal behind.
		'apple-touch-icon.png': square(180, bootLogo, TEAL, 0.8),
		'android-chrome-192x192.png': square(192, bootLogo, TEAL, 0.8),
		'android-chrome-512x512.png': square(512, bootLogo, TEAL, 0.8),
		// Enough for Edge and Chrome to offer "Install this site as an app" (pinned to the taskbar and
		// Start on Windows). No service worker: nothing kept offline, nothing to go stale.
		'site.webmanifest': `${JSON.stringify(
			{
				id: '/',
				name: `${SITE.title} · ${OS.name} ${OS.version}`,
				short_name: SITE.title,
				description: copy.share.description,
				start_url: '/',
				scope: '/',
				icons: [
					{ src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
					{ src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
				],
				theme_color: TEAL,
				background_color: TEAL,
				display: 'standalone',
			},
			null,
			'\t',
		)}\n`,
	};
}

/** 5×7 capitals: just the letters the share card needs. */
const FONT: Record<string, string> = {
	A: '.###. #...# #...# ##### #...# #...# #...#',
	B: '####. #...# #...# ####. #...# #...# ####.',
	C: '.###. #...# #.... #.... #.... #...# .###.',
	D: '####. #...# #...# #...# #...# #...# ####.',
	E: '##### #.... #.... ####. #.... #.... #####',
	F: '##### #.... #.... ####. #.... #.... #....',
	G: '.###. #...# #.... #.### #...# #...# .####',
	H: '#...# #...# #...# ##### #...# #...# #...#',
	I: '.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.',
	L: '#.... #.... #.... #.... #.... #.... #####',
	M: '#...# ##.## #.#.# #.#.# #...# #...# #...#',
	N: '#...# ##..# #.#.# #..## #...# #...# #...#',
	O: '.###. #...# #...# #...# #...# #...# .###.',
	R: '####. #...# #...# ####. #.#.. #..#. #...#',
	S: '.#### #.... #.... .###. ....# ....# ####.',
	T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
	U: '#...# #...# #...# #...# #...# #...# .###.',
	W: '#...# #...# #...# #.#.# #.#.# ##.## #...#',
	X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
	'5': '##### #.... ####. ....# ....# #...# .###.',
	'9': '.###. #...# #...# .#### ....# #...# .###.',
	'.': '..... ..... ..... ..... ..... .##.. .##..',
	"'": '..#.. ..#.. .#... ..... ..... ..... .....',
	' ': '..... ..... ..... ..... ..... ..... .....',
};

/** Empty columns on the left of a line's first letter ("I" has one, "A" none). */
const leftGap = (text: string): number => {
	const glyph = (FONT[text.toUpperCase()[0] ?? ' '] ?? '').split(' ');
	const first = Math.min(...glyph.map((row) => (row.indexOf('#') < 0 ? 5 : row.indexOf('#'))));
	return first === 5 ? 0 : first;
};

const textWidth = (text: string, scale: number) => (text.length * 6 - 1 - leftGap(text)) * scale;

/** Writes a line whose first lit pixel sits exactly at x, so lines of any size share one left edge. */
function write(p: Picture, text: string, left: number, y: number, scale: number, colour: string) {
	const x = left - leftGap(text) * scale;
	[...text.toUpperCase()].forEach((char, i) => {
		const glyph = (FONT[char] ?? FONT[' '] ?? '').split(' ');
		const rows = glyph.map((line) => line.replaceAll('#', 'k'));
		const ink = hex(colour);
		rows.forEach((row, r) => {
			[...row].forEach((dot, c) => {
				if (dot === 'k') rect(p, x + (i * 6 + c) * scale, y + r * scale, scale, scale, ink);
			});
		});
	});
}

/** A raised Doors 95 edge, 4 pixels each way, like the site's windows at double size. */
function raised(p: Picture, x: number, y: number, w: number, h: number) {
	rect(p, x, y, w, h, hex('#000000'));
	rect(p, x, y, w - 4, h - 4, hex('#ffffff'));
	rect(p, x + 4, y + 4, w - 8, h - 8, hex('#808080'));
	rect(p, x + 4, y + 4, w - 12, h - 12, hex('#dfdfdf'));
	rect(p, x + 8, y + 8, w - 16, h - 16, hex('#c0c0c0'));
}

/**
 * The picture link previews show (1200×630): the desktop, a Welcome window with the door, the
 * name of the site, whose it is, and, smaller, what it runs on.
 */
export function shareCard(): Uint8Array {
	const p = picture(1200, 630, hex(TEAL));
	const [name, owner, system] = copy.share.card;
	// One gap between all three lines; the block is centred on the door beside it.
	const sizes: [string, number, string][] = [
		[name ?? SITE.title, 10, '#000000'],
		[owner ?? '', 4, '#000000'],
		[system ?? `${OS.name} ${OS.version}`, 3, '#000080'],
	];
	const doorTop = 166;
	const doorMiddle = doorTop + (bootLogo.length * 9) / 2;
	const height = sizes.reduce((sum, [, scale]) => sum + 7 * scale, 0) + GAP * (sizes.length - 1);
	let top = Math.round(doorMiddle - height / 2);
	const lines = sizes.map(([line, scale, colour]) => {
		const at = top;
		top += 7 * scale + GAP;
		return [line, scale, at, colour] as const;
	});

	// The window, and its title bar: navy into blue in dithered steps, like the real ones.
	raised(p, 50, 34, 1100, 500);
	// The same colours and dots as the desktop's title bars (src/ui/dither.ts), dots 4px wide.
	for (let y = 0; y < 13; y++)
		for (let x = 0; x < 269; x++)
			rect(
				p,
				62 + x * 4,
				46 + y * 4,
				4,
				4,
				hex(ditherPick(BANDS.title, x / 268, x, y) ?? '#000080'),
			);
	draw(p, icons.logo, 74, 56, 2);
	write(p, copy.welcome.title, 118, 58, 4, '#000000');
	write(p, copy.welcome.title, 116, 56, 4, '#ffffff');
	raised(p, 1090, 54, 40, 36);
	write(p, 'X', 1101, 60, 3, '#000000');

	// The door, big, and the words beside it.
	draw(p, bootLogo, 96, doorTop, 9);
	for (const [line, scale, y, colour] of lines) {
		// Every line has to stay inside the window (its inside ends at x = 1140).
		if (TEXT_X + textWidth(line, scale) > 1120)
			throw new Error(`"${line}" no longer fits the card`);
		write(p, line, TEXT_X, y, scale, colour);
	}

	// The taskbar along the bottom, with a Start button big enough to read.
	rect(p, 0, 562, 1200, 68, hex('#c0c0c0'));
	rect(p, 0, 562, 1200, 4, hex('#ffffff'));
	raised(p, 10, 572, 172, 52);
	draw(p, icons.logo, 24, 582, 2);
	write(p, copy.start, 66, 588, 3, '#000000');
	return png(p);
}

/** Where the words start, right of the door, and the space between lines. */
const TEXT_X = 420;
const GAP = 24;
