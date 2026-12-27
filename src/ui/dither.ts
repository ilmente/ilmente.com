// Gradients drawn the old way: ordered dithering between palette colours. The next colour arrives
// as dots that grow denser until they take over, never as a smooth blend or a hard band
// (docs/adr/0007). Each gradient is an SVG with no viewBox: bands are sized in %, dots in px, so
// the dots stay square and the same size on any element, however wide.
import type { CSSProperties } from 'react';

/**
 * 4×4 Bayer matrix: the order in which dots appear as one colour takes over from another. The
 * one dither pattern of the whole site: desktop gradients, the game's caves, the share card.
 */
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;

/** The colour for dot (x, y) at `t` (0 to 1) along a list of colours, in ordered dots. */
export function ditherPick<T>(
	colours: readonly T[],
	t: number,
	x: number,
	y: number,
): T | undefined {
	const s = Math.min(Math.max(t, 0), 1) * (colours.length - 1);
	const i = Math.floor(s);
	const threshold = ((BAYER[(y & 3) * 4 + (x & 3)] ?? 0) + 0.5) / 16;
	return colours[Math.min(colours.length - 1, i + (s - i > threshold ? 1 : 0))];
}

/** The gradients' colours: title bars (focused and not), the Start band, the power screens, the Tape Deck. */
export const BANDS = {
	title: ['#000080', '#003399', '#0066cc', '#3399cc'],
	titleInactive: ['#808080', '#999999', '#a0a0a4'],
	start: ['#000080', '#003399', '#0066cc'],
	power: ['#000033', '#000080', '#0033cc'],
	deck: ['#333366', '#333333', '#333366'],
} as const;
/** One dot, in px: the same as one bevel line (--edge). */
const DOT = 2;
/** Shades between two neighbouring colours. */
const STEPS = 8;

type Direction = 'right' | 'up' | 'down';

const round = (value: number) => Math.round(value * 1000) / 1000;

/** A mask that lets through `level` dots out of every 16. */
function mask(level: number): string {
	let dots = '';
	BAYER.forEach((rank, index) => {
		if (rank < level)
			dots += `M${(index % 4) * DOT} ${Math.floor(index / 4) * DOT}h${DOT}v${DOT}h-${DOT}z`;
	});
	const tile = 4 * DOT;
	return (
		`<pattern id='p${level}' width='${tile}' height='${tile}' patternUnits='userSpaceOnUse'>` +
		`<path fill='#fff' d='${dots}'/></pattern>` +
		`<mask id='m${level}'><rect width='100%' height='100%' fill='url(#p${level})'/></mask>`
	);
}

/** A rectangle covering the band from `start`% to `end`% along the gradient. */
function rect(direction: Direction, start: number, end: number, attributes: string): string {
	const [from, size] = [round(start), round(end - start)];
	if (direction === 'right')
		return `<rect x='${from}%' width='${size}%' height='100%' ${attributes}/>`;
	const y = direction === 'down' ? from : round(100 - end);
	return `<rect y='${y}%' width='100%' height='${size}%' ${attributes}/>`;
}

/**
 * A dithered gradient through `stops` (palette colours, evenly spaced), as a CSS background.
 * `up` starts at the bottom, like the Start menu's band.
 */
export function dither(direction: Direction, stops: readonly string[]): string {
	const segments = stops.length - 1;
	const bands = segments * STEPS + 1;
	const size = 100 / bands;
	const levels = new Set<number>();
	const shapes: string[] = [];

	for (let band = 0; band < bands; band++) {
		const from = stops[Math.floor(band / STEPS)] ?? '';
		const to = stops[Math.floor(band / STEPS) + 1];
		const level = ((band % STEPS) * 16) / STEPS;
		// The base colour runs to the far end, so neighbouring bands never leave a seam.
		shapes.push(rect(direction, band * size, 100, `fill='${from}'`));
		if (level && to) {
			levels.add(level);
			const dots = `fill='${to}' mask='url(#m${level})'`;
			shapes.push(rect(direction, band * size, (band + 1) * size, dots));
		}
	}

	const svg =
		`<svg xmlns='http://www.w3.org/2000/svg' shape-rendering='crispEdges'>` +
		`<defs>${[...levels].map(mask).join('')}</defs>${shapes.join('')}</svg>`;
	const data = svg.replace(/[%#<>]/g, encodeURIComponent);
	return `url("data:image/svg+xml,${data}") 0 0 / 100% 100% no-repeat ${stops[0]}`;
}

/** Every gradient on the desktop, as custom properties for the CSS (set on .desktop). */
export const gradients = {
	'--dither-title': dither('right', BANDS.title),
	'--dither-title-inactive': dither('right', BANDS.titleInactive),
	'--dither-start': dither('up', BANDS.start),
	'--dither-power': dither('down', BANDS.power),
	'--dither-deck': dither('down', BANDS.deck),
} as CSSProperties;
