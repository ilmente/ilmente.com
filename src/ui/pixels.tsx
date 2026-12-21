// Tiny pixel-art renderer: every icon is drawn by hand as rows of palette characters.
// Original artwork only, 256-colour palette (docs/adr/0007-styling-vanilla-css-and-original-assets.md).
import { useMemo } from 'react';
import { thinLines } from './iconArt';

export const palette: Record<string, string> = {
	k: '#000000',
	/** Black ink: a mark drawn in black, not an outline, so big icons never thin it (iconArt.ts). */
	K: '#000000',
	w: '#ffffff',
	g: '#c0c0c0',
	d: '#808080',
	n: '#000080',
	b: '#0066cc',
	t: '#009999',
	y: '#ffcc33',
	o: '#cc9900',
	r: '#cc0000',
	c: '#663300',
	v: '#339933',
	h: '#cc9966',
	m: '#996633',
	s: '#cccccc',
	i: '#ffff99',
	q: '#33cccc',
	e: '#ff6666',
	a: '#3399ff',
	f: '#ff9900',
	p: '#ffcc99',
	l: '#66cc33',
	u: '#9999cc',
	x: '#cc3399',
	j: '#ffcccc',
	/** The current text colour, for glyphs that sit on selected rows. */
	z: 'currentColor',
};

export type PixelRows = readonly string[];

interface Run {
	x: number;
	y: number;
	width: number;
	color: string;
}

/** Selected icons get a checkerboard of navy pixels, like old desktops did. */
const dither = (rows: PixelRows): PixelRows =>
	rows.map((row, y) =>
		[...row].map((char, x) => (char !== '.' && (x + y) % 2 === 0 ? 'n' : char)).join(''),
	);

const runsOf = (rows: PixelRows): Run[] => {
	const runs: Run[] = [];
	rows.forEach((row, y) => {
		let x = 0;
		while (x < row.length) {
			const char = row[x] ?? '.';
			let end = x + 1;
			while (row[end] === char) end += 1;
			const color = palette[char];
			if (color) runs.push({ x, y, width: end - x, color });
			x = end;
		}
	});
	return runs;
};

export function Pixels({
	rows,
	size,
	selected = false,
	thin = 0,
	over,
}: {
	rows: PixelRows;
	size: number;
	selected?: boolean;
	/** Thins black lines by this part of a pixel (iconArt.ts). */
	thin?: number;
	/** A second drawing laid on top (the shortcut arrow), thinned on its own. */
	over?: PixelRows | undefined;
}) {
	const width = rows[0]?.length ?? 0;
	const height = rows.length;
	// The drawings are constants: their runs are worked out once per look, not on every render.
	const layers = useMemo(
		() =>
			[rows, ...(over ? [over] : [])].map((layer) => {
				const drawn = selected ? dither(layer) : layer;
				return { runs: runsOf(drawn), strips: thin > 0 ? thinLines(drawn, thin) : [] };
			}),
		[rows, over, selected, thin],
	);
	return (
		<svg
			className="pixels"
			viewBox={`0 0 ${width} ${height}`}
			width={size}
			height={(size * height) / width}
			shapeRendering="crispEdges"
			aria-hidden="true"
			focusable="false"
		>
			{layers.map(({ runs, strips }, layer) => (
				<g key={layer}>
					{runs.map((run) => (
						<rect
							key={`${run.x}-${run.y}`}
							x={run.x}
							y={run.y}
							width={run.width}
							height={1}
							fill={run.color}
						/>
					))}
					{strips.map((strip) => (
						<rect
							key={`thin-${strip.x}-${strip.y}-${strip.width}-${strip.height}`}
							x={strip.x}
							y={strip.y}
							width={strip.width}
							height={strip.height}
							fill={palette[strip.char]}
						/>
					))}
				</g>
			))}
		</svg>
	);
}
