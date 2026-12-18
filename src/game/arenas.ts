// Dogfight maps, made new for every fight (docs/adr/0019, part 3): a type, a style, how many
// players and a number always give the same map, so the captain's game only sends those four and
// every game builds the map itself.
import { type CaveMap, hash, valueNoise } from './cave';
import { type ThemeId, themes } from './themes';

/**
 * Dogfight: one great hall, few obstacles. Battlefield: more rock, places to hide and go round.
 * (Dogfight was called Open until 2026-12-18: Open is to be the maps with no side walls.)
 */
export const ARENA_TYPES = ['battlefield', 'dogfight'] as const;
export type ArenaType = (typeof ARENA_TYPES)[number];

/**
 * Closed: rock all round, as a cave. Open: no wall anywhere, every side joins the opposite one, so
 * a ship that flies off the right comes back in on the left, and one that falls off the bottom
 * comes back in at the top (owner, 2026-12-18: "an open map on all sides").
 */
export const ARENA_EDGES = ['closed', 'open'] as const;
export type ArenaEdges = (typeof ARENA_EDGES)[number];

export interface Arena {
	type: ArenaType;
	theme: ThemeId;
	edges: ArenaEdges;
	players: number;
	/** Any whole number: the captain's game picks one at random. */
	seed: number;
}

/** Tiles are 16 pixels: the ship, 13 pixels long, is a little under one. */
export const ARENA_TILE = 16;

/**
 * How each type is made. Rock comes from noise of `size` tiles, where it is above `level`; then
 * every passage narrower than a circle of radius `clear` tiles is closed: 7 tiles (112 pixels)
 * for Battlefield, 9 (144) for Dogfight, anywhere in the map.
 */
export const SHAPES: Record<ArenaType, { size: number; level: number; clear: number }> = {
	battlefield: { size: 7, level: 0.64, clear: 3 },
	dogfight: { size: 12, level: 0.84, clear: 4 },
};

/**
 * The map grows with the players past four: about 20 screens for four, 50 for twelve. Four or
 * fewer get the map for four, with fewer pads (owner, 2026-12-18: "four and below, it should be
 * like four, just with less players").
 */
const MAP_FOR_AT_LEAST = 4;
export const arenaSize = (players: number) => {
	const sized = Math.max(players, MAP_FOR_AT_LEAST);
	return { cols: 64 + sized * 7, rows: 40 + sized * 4 };
};

/** A floating ledge for a pad, where no rock is near enough: as wide as a pad and a half. */
const LEDGE = { left: 3, right: 2, depth: 2 };

/**
 * Styles of buildings, whose maps are blocky: every wall straight, every corner square (owner,
 * 2026-12-18: "the night shift should be square because it's buildings"). Their rock comes in
 * blocks of BLOCK tiles, and room is measured in squares instead of circles.
 */
const BLOCKY: readonly ThemeId[] = ['nightShift'];
const BLOCK = 4;
export const isBlocky = (theme: ThemeId): boolean => BLOCKY.includes(theme);

/** Offsets inside a circle of `radius` tiles, or a square as wide, for a blocky map. */
const disc = (radius: number, square = false): [number, number][] => {
	const cells: [number, number][] = [];
	for (let dy = -radius; dy <= radius; dy++)
		for (let dx = -radius; dx <= radius; dx++)
			if (square || dx * dx + dy * dy <= radius * radius) cells.push([dx, dy]);
	return cells;
};

/** A grid of tiles: 1 is air. Outside it is rock; or, when it `wraps`, the other side again. */
class Grid {
	readonly air: Uint8Array;
	readonly cols: number;
	readonly rows: number;
	readonly wraps: boolean;
	constructor(cols: number, rows: number, wraps = false) {
		this.cols = cols;
		this.rows = rows;
		this.wraps = wraps;
		this.air = new Uint8Array(cols * rows);
	}
	/** Where (x, y) is in `air`, or -1 off a grid that doesn't wrap. */
	index(x: number, y: number): number {
		if (this.wraps) return around(y, this.rows) * this.cols + around(x, this.cols);
		return x >= 0 && y >= 0 && x < this.cols && y < this.rows ? y * this.cols + x : -1;
	}
	at(x: number, y: number): boolean {
		return this.air[this.index(x, y)] === 1;
	}
	set(x: number, y: number, air: boolean) {
		const i = this.index(x, y);
		if (i >= 0) this.air[i] = air ? 1 : 0;
	}
	/** Is there air in a whole circle round (x, y)? */
	roomy(x: number, y: number, round: readonly [number, number][]): boolean {
		return round.every(([dx, dy]) => this.at(x + dx, y + dy));
	}
}

/**
 * Where a circle of `radius` tiles fits (a square, in a blocky map), all of it in air: the places
 * a ship can be with room round it. Exported for the tests, which check the map against it.
 */
export function roomyCells(grid: Grid, radius: number, square = false): Uint8Array {
	const round = disc(radius, square);
	const roomy = new Uint8Array(grid.cols * grid.rows);
	for (let y = 0; y < grid.rows; y++)
		for (let x = 0; x < grid.cols; x++) if (grid.roomy(x, y, round)) roomy[y * grid.cols + x] = 1;
	return roomy;
}

/** `n` brought round into 0 to `size`: a map open on all sides. */
const around = (n: number, size: number) => ((n % size) + size) % size;

/**
 * The pieces of `cells` that hang together (sideways and up and down), biggest first; joined round
 * the sides too, when they `wrap`.
 */
export function pieces(cells: Uint8Array, cols: number, wraps = false): number[][] {
	const rows = cells.length / cols;
	const seen = new Uint8Array(cells.length);
	const found: number[][] = [];
	for (let start = 0; start < cells.length; start++) {
		if (!cells[start] || seen[start]) continue;
		const piece = [start];
		seen[start] = 1;
		for (let i = 0; i < piece.length; i++) {
			const at = piece[i] as number;
			const x = at % cols;
			const y = (at - x) / cols;
			const next = wraps
				? [
						y * cols + around(x - 1, cols),
						y * cols + around(x + 1, cols),
						around(y - 1, rows) * cols + x,
						around(y + 1, rows) * cols + x,
					]
				: [x > 0 ? at - 1 : -1, x < cols - 1 ? at + 1 : -1, at - cols, at + cols];
			for (const n of next)
				if (n >= 0 && n < cells.length && cells[n] && !seen[n]) {
					seen[n] = 1;
					piece.push(n);
				}
		}
		found.push(piece);
	}
	return found.sort((a, b) => b.length - a.length);
}

/** The tiles of a map, as `#` and `.` rows, back into a grid. */
export const gridOf = (tiles: readonly string[], wraps = false): Grid => {
	const grid = new Grid(tiles[0]?.length ?? 0, tiles.length, wraps);
	tiles.forEach((row, y) => {
		for (let x = 0; x < row.length; x++) grid.set(x, y, row[x] === '.');
	});
	return grid;
};

/**
 * How much of the map the hall must take up, at least: the noise can leave one big hall and
 * a lot of small ones, which would make a small map. Then the next pattern is tried.
 */
const HALL_AT_LEAST = { battlefield: 0.3, dogfight: 0.4 } as const;

/**
 * The biggest piece of room, from the noise for `pattern`. In a blocky map the noise is read once
 * per block, so the rock comes in blocks. A map with open edges has no border, and its noise
 * repeats across the map both ways, so the rock carries on round every side.
 */
function hallOf(
	type: ArenaType,
	cols: number,
	rows: number,
	pattern: number,
	blocky: boolean,
	open: boolean,
): number[] {
	const { size, level, clear } = SHAPES[type];
	const noise = new Grid(cols, rows, open);
	const snap = (v: number) => (blocky ? Math.floor(v / BLOCK) * BLOCK : v);
	const border = open ? 0 : 3;
	const periods = open ? ([cols / size, rows / size] as const) : ([0, 0] as const);
	for (let y = border; y < rows - border; y++)
		for (let x = border; x < cols - border; x++)
			noise.set(x, y, valueNoise(snap(x), snap(y), size, pattern, ...periods) < level);
	return pieces(roomyCells(noise, clear, blocky), cols, open)[0] ?? [];
}

/**
 * How big a map is, in tiles. A map with open edges is a whole number of noise cells (and blocks)
 * each way, so its noise joins up at the sides.
 */
function sizeOf(type: ArenaType, players: number, blocky: boolean, open: boolean) {
	const { cols, rows } = arenaSize(players);
	if (!open) return { cols, rows };
	const { size } = SHAPES[type];
	const unit = blocky ? (size * BLOCK) / gcd(size, BLOCK) : size;
	return { cols: Math.round(cols / unit) * unit, rows: Math.round(rows / unit) * unit };
}
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/**
 * Pads stay this many tiles clear of a join: a pad is never cut in two by it, and nobody takes off
 * across it.
 */
const OFF_THE_JOIN = 5;

/** Makes the map. The same arena always gives the same map. */
export function arenaMap({ type, theme, edges, players, seed }: Arena): CaveMap {
	const { clear } = SHAPES[type];
	const blocky = isBlocky(theme);
	const open = edges === 'open';
	const { cols, rows } = sizeOf(type, players, blocky, open);

	// Where a ship has room all round it; only the biggest piece of that stays, and the air is
	// what those circles (squares) cover. Anything narrower, and any pocket off it, is rock again.
	const round = disc(clear, blocky);
	let hall: number[] = [];
	// The style is part of the pattern too: another style, another map.
	const style = Object.keys(themes).indexOf(theme) + 1;
	for (let attempt = 0; attempt < 12; attempt++) {
		const found = hallOf(type, cols, rows, (seed * 16 + attempt) * 11 + style, blocky, open);
		if (found.length > hall.length) hall = found;
		if (hall.length >= HALL_AT_LEAST[type] * cols * rows) break;
	}
	// A map with open edges has no true side: its joins go where there is most air, so they are
	// crossed in open flight, and seldom cut through rock.
	const shift = open ? airiest(hall, cols, rows) : { x: 0, y: 0 };
	hall = hall.map((at) => {
		const x = around((at % cols) - shift.x, cols);
		const y = around(Math.floor(at / cols) - shift.y, rows);
		return y * cols + x;
	});
	const grid = new Grid(cols, rows, open);
	for (const at of hall) {
		const x = at % cols;
		const y = Math.floor(at / cols);
		for (const [dx, dy] of round) grid.set(x + dx, y + dy, true);
	}

	// Where a pad can go: on a floor with room above it, or anywhere in the hall on a ledge of its
	// own, far enough from the map's edge for the air cleared round a ledge (below), or, with open
	// edges, from the joins.
	const kept = new Uint8Array(cols * rows);
	for (const at of hall) kept[at] = 1;
	const margin = open ? OFF_THE_JOIN : 3 * clear + 8;
	const edge = open ? OFF_THE_JOIN : 3;
	const spots: { x: number; y: number; ledge: boolean }[] = [];
	for (let y = Math.max(2, edge); y < rows - Math.max(2, edge); y++)
		for (let x = edge; x < cols - edge; x++) {
			const floor =
				[-2, -1, 0, 1, 2].every((dx) => grid.at(x + dx, y) && grid.at(x + dx, y - 1)) &&
				[-1, 0, 1].every((dx) => !grid.at(x + dx, y + 1)) &&
				kept[grid.index(x, y - clear)] === 1;
			const inside = x >= margin && y >= margin && x < cols - margin && y < rows - margin;
			if (floor) spots.push({ x, y, ledge: false });
			else if (inside && x % 2 === 0 && y % 2 === 0 && kept[y * cols + x] === 1)
				spots.push({ x, y, ledge: true });
		}

	// The first where the number says; each next one as far as possible from those taken. Then
	// each in turn moves to wherever is farthest from all the others, twice over. With open edges,
	// apart is measured the short way round.
	type Spot = (typeof spots)[number];
	const apart = (a: Spot, b: Spot) => {
		const dx = Math.abs(a.x - b.x);
		const dy = Math.abs(a.y - b.y);
		return open ? Math.min(dx, cols - dx) ** 2 + Math.min(dy, rows - dy) ** 2 : dx ** 2 + dy ** 2;
	};
	const farthestFrom = (taken: readonly Spot[]): Spot | undefined => {
		let far: Spot | undefined;
		let farthest = -1;
		for (const spot of spots) {
			let near = Number.POSITIVE_INFINITY;
			for (const p of taken) near = Math.min(near, apart(p, spot));
			if (near > farthest) {
				farthest = near;
				far = spot;
			}
		}
		return far;
	};
	const pads: Spot[] = [];
	const first = spots[Math.floor(hash(seed, players) * spots.length)];
	if (first) pads.push(first);
	while (pads.length < players && pads.length < spots.length) {
		const far = farthestFrom(pads);
		if (!far) break;
		pads.push(far);
	}
	for (let pass = 0; pass < 2; pass++)
		for (let i = 0; i < pads.length; i++) {
			const far = farthestFrom(pads.filter((_, j) => j !== i));
			if (far) pads[i] = far;
		}
	// A ledge, and round it a ring of circles of the map's width cleared of rock: whatever the
	// ledge stands in, every passage round it is still as wide as the map's.
	for (const pad of pads) {
		if (!pad.ledge) continue;
		const x0 = pad.x - LEDGE.left;
		const x1 = pad.x + LEDGE.right;
		const y0 = pad.y + 1;
		const y1 = pad.y + LEDGE.depth;
		const reach = 2 * clear + 2;
		for (let y = y0 - reach; y <= y1 + reach; y++)
			for (let x = x0 - reach; x <= x1 + reach; x++) {
				const dx = Math.max(x0 - x, 0, x - x1);
				const dy = Math.max(y0 - y, 0, y - y1);
				const away = blocky ? Math.max(dx, dy) : Math.hypot(dx, dy);
				if (away >= clear + 1 && away <= clear + 2)
					for (const [dx, dy] of round) grid.set(x + dx, y + dy, true);
			}
		for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid.set(x, y, false);
	}

	return {
		theme,
		tile: ARENA_TILE,
		tiles: Array.from({ length: rows }, (_, y) =>
			Array.from({ length: cols }, (_, x) => (grid.at(x, y) ? '.' : '#')).join(''),
		),
		gates: [],
		pads: pads.map(({ x, y }) => ({ x, y, width: 4 })),
		...(open && { wraps: true }),
	};
}

/**
 * The column and the row of the hall with the most room in them: where the joins go on a map
 * with open edges.
 */
function airiest(hall: readonly number[], cols: number, rows: number): { x: number; y: number } {
	const inColumn = new Array<number>(cols).fill(0);
	const inRow = new Array<number>(rows).fill(0);
	for (const at of hall) {
		const x = at % cols;
		inColumn[x] = (inColumn[x] ?? 0) + 1;
		const y = Math.floor(at / cols);
		inRow[y] = (inRow[y] ?? 0) + 1;
	}
	const most = (counts: number[]) => counts.indexOf(Math.max(...counts));
	return { x: most(inColumn), y: most(inRow) };
}

/** A new number for a map, as the captain's game picks one. */
export const newSeed = (): number => Math.floor(Math.random() * 2 ** 31);
