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
 * Thinner black lines for big icons (docs/adr/0007): each black pixel gives up a `part` of itself
 * (in icon pixels) once across and once down, to the colour beside it, so every line ends up the
 * same width.
 * - An outline (colour on one side only) loses it on its inside.
 * - A line with colour on both sides loses it on the side facing the middle of the black shape it
 *   belongs to, so a frame inside a drawing stays centred in it.
 * - Inside corners get the same cut, so they stay square.
 * - A pixel gives only along a line it is part of: the single pixels of a diagonal stay whole, so
 *   they still touch. A pixel on its own (an eye) gives both ways.
 * Only the outline black `k` is thinned: marks drawn in ink (`K`) are left as they are.
 */
export function thinLines(rows: PixelRows, part: number): Strip[] {
	const strips: Strip[] = [];
	const at = (x: number, y: number) => rows[y]?.[x];
	const black = (x: number, y: number) => at(x, y) === OUTLINE;
	const middles = shapeMiddles(rows);
	const alone = (x: number, y: number) =>
		[-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => (!dx && !dy) || !black(x + dx, y + dy)));
	/** +1 or -1 when a black pixel has colour on both sides of it: towards its shape's middle. */
	const between = (x: number, y: number, dx: number, dy: number) => {
		if (!black(x, y) || !isFill(at(x - dx, y - dy)) || !isFill(at(x + dx, y + dy))) return 0;
		const middle = middles.get(`${x},${y}`) ?? { x, y };
		return (dx ? middle.x < x : middle.y < y) ? -1 : 1;
	};
	/**
	 * Which way a black pixel gives along one axis: +1 right/down, -1 left/up, 0 not at all. A pixel
	 * with colour on one side follows the line it continues, if that line has colour on both sides.
	 */
	/** The side a black pixel has colour on, when the other side is empty: an outline's inside. */
	const inside = (x: number, y: number, dx: number, dy: number) => {
		const ahead = at(x + dx, y + dy);
		const behind = at(x - dx, y - dy);
		if (isFill(ahead) && !isFill(behind) && behind !== OUTLINE) return 1;
		if (isFill(behind) && !isFill(ahead) && ahead !== OUTLINE) return -1;
		return 0;
	};
	/**
	 * When most of a straight line is outline, the side its outline pixels give on: the stretch of
	 * it that has colour on both sides then follows, so the line stays straight (a monitor's bottom
	 * edge where its stand meets it). 0 when the line is not mostly outline.
	 */
	const outlineSide = (x: number, y: number, dx: number, dy: number) => {
		const sides: number[] = [];
		let both = 0;
		// The line runs across the axis: walk it both ways from this pixel.
		for (const step of [-1, 1]) {
			for (let i = step < 0 ? 1 : 0; black(x + i * step * dy, y + i * step * dx); i += 1) {
				const px = x + i * step * dy;
				const py = y + i * step * dx;
				const side = inside(px, py, dx, dy);
				if (side !== 0) sides.push(side);
				else if (between(px, py, dx, dy) !== 0) both += 1;
			}
		}
		const [first] = sides;
		return first !== undefined && sides.length > both && sides.every((side) => side === first)
			? first
			: 0;
	};
	/** Which way a pixel with colour on both sides gives: with its outline, else to the middle. */
	const lineSide = (x: number, y: number, dx: number, dy: number) => {
		const own = between(x, y, dx, dy);
		return own === 0 ? 0 : outlineSide(x, y, dx, dy) || own;
	};
	const gives = (x: number, y: number, dx: number, dy: number) => {
		if (!black(x, y)) return 0;
		// Part of a line running across this axis, or a pixel alone.
		const inLine = black(x - dy, y - dx) || black(x + dy, y + dx);
		if (!inLine && !alone(x, y)) return 0;
		const own = lineSide(x, y, dx, dy);
		if (own !== 0) return own;
		const side = isFill(at(x + dx, y + dy)) ? 1 : isFill(at(x - dx, y - dy)) ? -1 : 0;
		// The neighbours along the line run across this axis.
		const line = [lineSide(x - dy, y - dx, dx, dy), lineSide(x + dy, y + dx, dx, dy)].filter(
			Boolean,
		);
		return line.length > 0 && !line.includes(side) ? 0 : side;
	};
	const across = (x: number, y: number) => gives(x, y, 1, 0);
	const down = (x: number, y: number) => gives(x, y, 0, 1);
	rows.forEach((row, y) => {
		[...row].forEach((char, x) => {
			if (char !== OUTLINE) return;
			const dx = across(x, y);
			const dy = down(x, y);
			if (dx !== 0) {
				const fill = at(x + dx, y) ?? EMPTY;
				strips.push({ x: dx > 0 ? x + 1 - part : x, y, width: part, height: 1, char: fill });
			}
			if (dy !== 0) {
				const fill = at(x, y + dy) ?? EMPTY;
				strips.push({ x, y: dy > 0 ? y + 1 - part : y, width: 1, height: part, char: fill });
			}
			// An inside corner: both lines that meet here were cut, so cut their corner too.
			for (const cx of [-1, 1]) {
				for (const cy of [-1, 1]) {
					const fill = at(x + cx, y + cy);
					if (!isFill(fill) || down(x + cx, y) !== cy || across(x, y + cy) !== cx) continue;
					strips.push({
						x: cx > 0 ? x + 1 - part : x,
						y: cy > 0 ? y + 1 - part : y,
						width: part,
						height: part,
						char: fill,
					});
				}
			}
		});
	});
	return strips;
}

/** The middle of each black shape (black pixels that touch side to side), by pixel. */
function shapeMiddles(rows: PixelRows): Map<string, { x: number; y: number }> {
	const middles = new Map<string, { x: number; y: number }>();
	rows.forEach((row, y) => {
		[...row].forEach((char, x) => {
			if (char !== OUTLINE || middles.has(`${x},${y}`)) return;
			const shape: [number, number][] = [];
			const seen = new Set([`${x},${y}`]);
			const queue: [number, number][] = [[x, y]];
			for (let next = queue.pop(); next; next = queue.pop()) {
				const [px, py] = next;
				shape.push(next);
				for (const [nx, ny] of [
					[px - 1, py],
					[px + 1, py],
					[px, py - 1],
					[px, py + 1],
				] as const) {
					if (rows[ny]?.[nx] !== OUTLINE || seen.has(`${nx},${ny}`)) continue;
					seen.add(`${nx},${ny}`);
					queue.push([nx, ny]);
				}
			}
			const middle = {
				x: shape.reduce((sum, [px]) => sum + px, 0) / shape.length,
				y: shape.reduce((sum, [, py]) => sum + py, 0) / shape.length,
			};
			for (const [px, py] of shape) middles.set(`${px},${py}`, middle);
		});
	});
	return middles;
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
