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

export interface Arena {
	type: ArenaType;
	theme: ThemeId;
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

/** A grid of tiles: 1 is air. Outside it is rock. */
class Grid {
	readonly air: Uint8Array;
	readonly cols: number;
	readonly rows: number;
	constructor(cols: number, rows: number) {
		this.cols = cols;
		this.rows = rows;
		this.air = new Uint8Array(cols * rows);
	}
	at(x: number, y: number): boolean {
		return x >= 0 && y >= 0 && x < this.cols && y < this.rows && this.air[y * this.cols + x] === 1;
	}
	set(x: number, y: number, air: boolean) {
		if (x >= 0 && y >= 0 && x < this.cols && y < this.rows)
			this.air[y * this.cols + x] = air ? 1 : 0;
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

/** The pieces of `cells` that hang together (sideways and up and down), biggest first. */
export function pieces(cells: Uint8Array, cols: number): number[][] {
	const seen = new Uint8Array(cells.length);
	const found: number[][] = [];
	for (let start = 0; start < cells.length; start++) {
		if (!cells[start] || seen[start]) continue;
		const piece = [start];
		seen[start] = 1;
		for (let i = 0; i < piece.length; i++) {
			const at = piece[i] as number;
			const x = at % cols;
			for (const next of [x > 0 ? at - 1 : -1, x < cols - 1 ? at + 1 : -1, at - cols, at + cols])
				if (next >= 0 && next < cells.length && cells[next] && !seen[next]) {
					seen[next] = 1;
					piece.push(next);
				}
		}
		found.push(piece);
	}
	return found.sort((a, b) => b.length - a.length);
}

/** The tiles of a map, as `#` and `.` rows, back into a grid. */
export const gridOf = (tiles: readonly string[]): Grid => {
	const grid = new Grid(tiles[0]?.length ?? 0, tiles.length);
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
 * per block, so the rock comes in blocks.
 */
function hallOf(
	type: ArenaType,
	cols: number,
	rows: number,
	pattern: number,
	blocky: boolean,
): number[] {
	const { size, level, clear } = SHAPES[type];
	const noise = new Grid(cols, rows);
	const snap = (v: number) => (blocky ? Math.floor(v / BLOCK) * BLOCK : v);
	for (let y = 3; y < rows - 3; y++)
		for (let x = 3; x < cols - 3; x++)
			noise.set(x, y, valueNoise(snap(x), snap(y), size, pattern) < level);
	return pieces(roomyCells(noise, clear, blocky), cols)[0] ?? [];
}

/** Makes the map. The same arena always gives the same map. */
export function arenaMap({ type, theme, players, seed }: Arena): CaveMap {
	const { clear } = SHAPES[type];
	const { cols, rows } = arenaSize(players);
	const blocky = isBlocky(theme);

	// Where a ship has room all round it; only the biggest piece of that stays, and the air is
	// what those circles (squares) cover. Anything narrower, and any pocket off it, is rock again.
	const round = disc(clear, blocky);
	let hall: number[] = [];
	// The style is part of the pattern too: another style, another map.
	const style = Object.keys(themes).indexOf(theme) + 1;
	for (let attempt = 0; attempt < 12; attempt++) {
		const found = hallOf(type, cols, rows, (seed * 16 + attempt) * 11 + style, blocky);
		if (found.length > hall.length) hall = found;
		if (hall.length >= HALL_AT_LEAST[type] * cols * rows) break;
	}
	const grid = new Grid(cols, rows);
	for (const at of hall) {
		const x = at % cols;
		const y = Math.floor(at / cols);
		for (const [dx, dy] of round) grid.set(x + dx, y + dy, true);
	}

	// Where a pad can go: on a floor with room above it, or anywhere in the hall on a ledge of its
	// own, far enough from the map's edge for the air cleared round a ledge (below).
	const kept = new Uint8Array(cols * rows);
	for (const at of hall) kept[at] = 1;
	const margin = 3 * clear + 8;
	const spots: { x: number; y: number; ledge: boolean }[] = [];
	for (let y = 2; y < rows - 2; y++)
		for (let x = 3; x < cols - 3; x++) {
			const floor =
				[-2, -1, 0, 1, 2].every((dx) => grid.at(x + dx, y) && grid.at(x + dx, y - 1)) &&
				[-1, 0, 1].every((dx) => !grid.at(x + dx, y + 1)) &&
				kept[(y - clear) * cols + x] === 1;
			const inside = x >= margin && y >= margin && x < cols - margin && y < rows - margin;
			if (floor) spots.push({ x, y, ledge: false });
			else if (inside && x % 2 === 0 && y % 2 === 0 && kept[y * cols + x] === 1)
				spots.push({ x, y, ledge: true });
		}

	// The first where the number says; each next one as far as possible from those taken. Then
	// each in turn moves to wherever is farthest from all the others, twice over.
	type Spot = (typeof spots)[number];
	const farthestFrom = (taken: readonly Spot[]): Spot | undefined => {
		let far: Spot | undefined;
		let farthest = -1;
		for (const spot of spots) {
			let near = Number.POSITIVE_INFINITY;
			for (const p of taken) near = Math.min(near, (p.x - spot.x) ** 2 + (p.y - spot.y) ** 2);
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
	};
}

/** A new number for a map, as the captain's game picks one. */
export const newSeed = (): number => Math.floor(Math.random() * 2 ** 31);
