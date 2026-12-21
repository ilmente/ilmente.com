import { describe, expect, it } from 'vitest';
import {
	ARENA_EDGES,
	ARENA_TILE,
	ARENA_TYPES,
	type Arena,
	arenaMap,
	arenaSize,
	gridOf,
	isBlocky,
	pieces,
	roomyCells,
	SHAPES,
} from './arenas';
import { buildCave } from './cave';
import { startRace } from './race';

const PLAYERS = [2, 3, 4, 6, 8, 10, 12];
const SEEDS = Array.from({ length: 12 }, (_, i) => i * 7919 + 3);
/** Hundreds of maps are made and checked: more time than one test usually takes. */
const SLOW = 60_000;
/**
 * A round style and a blocky one (Night Shift's buildings), every type, both kinds of edges, every
 * size and number. Made once, and checked by every test.
 */
const STYLES = ['bedrock', 'nightShift'] as const;
const ALL: { arena: Arena; map: ReturnType<typeof arenaMap> }[] = STYLES.flatMap((theme) =>
	ARENA_TYPES.flatMap((type) =>
		ARENA_EDGES.flatMap((edges) =>
			PLAYERS.flatMap((players) =>
				SEEDS.map((seed) => {
					const arena = { type, theme, edges, players, seed };
					return { arena, map: arenaMap(arena) };
				}),
			),
		),
	),
);
/** A map's tiles as a grid, joined round the sides when its edges are open. */
const gridFor = ({ arena, map }: (typeof ALL)[number]) => gridOf(map.tiles, arena.edges === 'open');

describe('a dogfight map', () => {
	it('is the same map from the same five things, and another from another number', () => {
		const arena: Arena = {
			type: 'battlefield',
			theme: 'theDeep',
			edges: 'closed',
			players: 6,
			seed: 42,
		};
		expect(arenaMap(arena)).toEqual(arenaMap(arena));
		expect(arenaMap({ ...arena, edges: 'open' }).tiles).not.toEqual(arenaMap(arena).tiles);
		expect(arenaMap({ ...arena, seed: 43 }).tiles).not.toEqual(arenaMap(arena).tiles);
		expect(arenaMap({ ...arena, theme: 'geode' }).tiles).not.toEqual(arenaMap(arena).tiles);
		expect(arenaMap(arena).theme).toBe('theDeep');
	});

	it('grows with the players past four; four or fewer get the map for four', () => {
		const area = (players: number) => arenaSize(players).cols * arenaSize(players).rows;
		expect(area(12)).toBeGreaterThan(area(4) * 2);
		expect(area(2)).toBe(area(4));
		expect(area(3)).toBe(area(4));
		expect(area(5)).toBeGreaterThan(area(4));
		const four = arenaSize(4);
		// About 20 screens of 320 × 200 for four players.
		expect((four.cols * four.rows * ARENA_TILE ** 2) / (320 * 200)).toBeGreaterThan(18);
	});

	it(
		'has a pad for every player, on rock, with air above',
		() => {
			for (const one of ALL) {
				const { arena, map } = one;
				const grid = gridFor(one);
				expect(map.pads, JSON.stringify(arena)).toHaveLength(arena.players);
				for (const pad of map.pads) {
					for (const dx of [-1, 0, 1]) expect(grid.at(pad.x + dx, pad.y + 1)).toBe(false);
					for (let up = 0; up < 4; up++) expect(grid.at(pad.x, pad.y - up)).toBe(true);
				}
			}
		},
		SLOW,
	);

	it(
		'is wide everywhere: a circle of its width fits round every bit of air',
		() => {
			for (const one of ALL) {
				const { arena } = one;
				const grid = gridFor(one);
				const { clear } = SHAPES[arena.type];
				const square = isBlocky(arena.theme);
				const roomy = roomyCells(grid, clear, square);
				// Every tile of air is inside a circle that fits (a square, in a blocky map): no passage
				// is narrower than that.
				const covered = new Uint8Array(grid.cols * grid.rows);
				for (let at = 0; at < roomy.length; at++) {
					if (!roomy[at]) continue;
					const x = at % grid.cols;
					const y = Math.floor(at / grid.cols);
					for (let dy = -clear; dy <= clear; dy++)
						for (let dx = -clear; dx <= clear; dx++)
							if (square || dx * dx + dy * dy <= clear * clear)
								covered[grid.index(x + dx, y + dy)] = 1;
				}
				for (let y = 0; y < grid.rows; y++)
					for (let x = 0; x < grid.cols; x++)
						if (grid.at(x, y))
							expect(covered[y * grid.cols + x], `${JSON.stringify(arena)} at ${x},${y}`).toBe(1);
			}
		},
		SLOW,
	);

	it(
		'is one hall: from every pad, every other can be reached with room round the ship',
		() => {
			for (const one of ALL) {
				const { arena, map } = one;
				const grid = gridFor(one);
				const { clear } = SHAPES[arena.type];
				const roomy = roomyCells(grid, clear, isBlocky(arena.theme));
				const all = pieces(roomy, grid.cols, grid.wraps);
				const piece = new Map<number, number>();
				all.forEach((cells, i) => {
					for (const at of cells) piece.set(at, i);
				});
				// Just above each pad: the room a ship takes off into.
				const above = map.pads.map((p) => piece.get((p.y - clear) * grid.cols + p.x) ?? -1);
				expect(new Set(above), JSON.stringify(arena)).toEqual(new Set([0]));
			}
		},
		SLOW,
	);

	it(
		"spreads the pads out: nobody starts on anyone else's screen",
		() => {
			for (const { arena, map } of ALL) {
				const { pads, tiles } = map;
				const cols = tiles[0]?.length ?? 0;
				const rows = tiles.length;
				// With open edges, the short way round.
				const open = arena.edges === 'open';
				const gap = (d: number, size: number) => (open ? Math.min(d, size - d) : d);
				let nearest = Number.POSITIVE_INFINITY;
				for (const a of pads)
					for (const b of pads)
						if (a !== b)
							nearest = Math.min(
								nearest,
								Math.hypot(gap(Math.abs(a.x - b.x), cols), gap(Math.abs(a.y - b.y), rows)) *
									ARENA_TILE,
							);
				// A screen is 320 × 200, with the ship in the middle.
				expect(nearest, JSON.stringify(arena)).toBeGreaterThan(320);
			}
		},
		SLOW,
	);

	it(
		'with open edges, has no wall: rock and air carry on round every side, the joins through air',
		() => {
			for (const { arena, map } of ALL) {
				if (arena.edges !== 'open') continue;
				const { tiles } = map;
				const cols = tiles[0]?.length ?? 0;
				const rows = tiles.length;
				expect(map.wraps, JSON.stringify(arena)).toBe(true);
				// Air at every edge: nothing walls the map in.
				const air = (x: number, y: number) => tiles[y]?.[x] === '.';
				const column = (x: number) => tiles.filter((_, y) => air(x, y)).length;
				const row = (y: number) => [...(tiles[y] ?? '')].filter((c) => c === '.').length;
				expect(column(0) + column(cols - 1), JSON.stringify(arena)).toBeGreaterThan(0);
				expect(row(0) + row(rows - 1), JSON.stringify(arena)).toBeGreaterThan(0);
				// The joins go through the most open air there is: the first column and row have as much as
				// any other, give or take the width of a circle of room.
				const most = Math.max(...Array.from({ length: cols }, (_, x) => column(x)));
				expect(column(0), JSON.stringify(arena)).toBeGreaterThan(most * 0.6);
				// No pad is within 5 tiles of a join, either way.
				for (const pad of map.pads) {
					expect(Math.min(pad.x, cols - pad.x), JSON.stringify(arena)).toBeGreaterThanOrEqual(5);
					expect(Math.min(pad.y, rows - pad.y), JSON.stringify(arena)).toBeGreaterThanOrEqual(5);
				}
			}
		},
		SLOW,
	);

	it("is all straight walls and square corners in Night Shift's buildings", () => {
		/** How long, on average, a stretch of floor or ceiling runs before it steps. */
		const straight = (tiles: readonly string[]) => {
			let runs = 0;
			let length = 0;
			for (let y = 1; y < tiles.length; y++) {
				let run = 0;
				for (let x = 0; x <= (tiles[y]?.length ?? 0); x++) {
					const edge = tiles[y]?.[x] !== undefined && tiles[y]?.[x] !== tiles[y - 1]?.[x];
					if (edge) run++;
					else if (run) {
						runs++;
						length += run;
						run = 0;
					}
				}
			}
			return length / runs;
		};
		for (const type of ARENA_TYPES)
			for (const seed of SEEDS.slice(0, 4)) {
				const arena = { type, edges: 'closed' as const, players: 8, seed };
				const city = straight(arenaMap({ ...arena, theme: 'nightShift' }).tiles);
				const rock = straight(arenaMap({ ...arena, theme: 'bedrock' }).tiles);
				expect(city, `${type} ${seed}`).toBeGreaterThan(rock * 2);
			}
	});

	it('builds into a cave the game can fly, every pad flat, each player starting on their own', () => {
		for (const type of ARENA_TYPES) {
			const map = arenaMap({ type, theme: 'permafrost', edges: 'closed', players: 8, seed: 1 });
			const cave = buildCave(map);
			expect(cave.pads).toHaveLength(8);
			cave.pads.forEach((pad, i) => {
				expect(pad.x1 - pad.x0).toBeGreaterThan(40);
				const { ship, home } = startRace(cave, i);
				expect(home).toBe(i);
				expect(ship.x).toBeGreaterThanOrEqual(pad.x0);
				expect(ship.x).toBeLessThanOrEqual(pad.x1);
				expect(Math.abs(ship.y - pad.y)).toBeLessThan(16);
			});
		}
	});
});
