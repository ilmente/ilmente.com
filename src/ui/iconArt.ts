// One design per icon (docs/adr/0007): every icon is drawn once, at 16×16, and shown as drawn at
// both sizes.
import type { PixelRows } from './pixels';

const EMPTY = '.';

/** Moves the drawing to the middle of its square, so every icon sits centred in its row. */
export function center(rows: PixelRows): PixelRows {
	const size = rows.length;
	let top = size;
	let bottom = -1;
	let left = size;
	let right = -1;
	rows.forEach((row, y) => {
		[...row].forEach((char, x) => {
			if (char === EMPTY) return;
			top = Math.min(top, y);
			bottom = Math.max(bottom, y);
			left = Math.min(left, x);
			right = Math.max(right, x);
		});
	});
	if (bottom < 0) return rows;
	const dy = Math.floor((size - (bottom - top + 1)) / 2) - top;
	const dx = Math.floor((size - (right - left + 1)) / 2) - left;
	return rows.map((_, y) =>
		Array.from({ length: size }, (_, x) => rows[y - dy]?.[x - dx] ?? EMPTY).join(''),
	);
}

export interface Strip {
	x: number;
	y: number;
	width: number;
	height: number;
	char: string;
}

const OUTLINE = 'k';
const isFill = (char: string | undefined): char is string =>
	char !== undefined && char !== EMPTY && char !== OUTLINE;

/**
 * Slimmer black lines for big icons: every black pixel gives up a `part` of itself (in icon
 * pixels) to each coloured neighbour, drawn as a thin strip of that colour over its edge. The
 * outline loses `part` on its inside only; a line inside the shape loses it on both sides.
 */
export function slimLines(rows: PixelRows, part: number): Strip[] {
	const strips: Strip[] = [];
	const at = (x: number, y: number) => rows[y]?.[x];
	rows.forEach((row, y) => {
		[...row].forEach((char, x) => {
			if (char !== OUTLINE) return;
			const sides = [
				{ char: at(x - 1, y), x, y, width: part, height: 1 },
				{ char: at(x + 1, y), x: x + 1 - part, y, width: part, height: 1 },
				{ char: at(x, y - 1), x, y, width: 1, height: part },
				{ char: at(x, y + 1), x, y: y + 1 - part, width: 1, height: part },
			];
			for (const side of sides) if (isFill(side.char)) strips.push({ ...side, char: side.char });
		});
	});
	return strips;
}

/**
 * Puts a badge in the bottom-left corner of a drawing, as Windows 95 did with the shortcut arrow:
 * the badge's own pixels (its empty border trimmed) cover the drawing's.
 */
export function withBadge(rows: PixelRows, badge: PixelRows): PixelRows {
	const lit = badge.map((row, y) => [row, y] as const).filter(([row]) => /[^.]/.test(row));
	const left = Math.min(...lit.map(([row]) => row.search(/[^.]/)));
	const right = Math.max(
		...lit.map(([row]) => row.length - 1 - [...row].reverse().join('').search(/[^.]/)),
	);
	const trimmed = lit.map(([row]) => row.slice(left, right + 1));
	const top = rows.length - trimmed.length;
	return rows.map((row, y) => {
		const piece = trimmed[y - top];
		return piece ? piece + row.slice(piece.length) : row;
	});
}
