import { describe, expect, it } from 'vitest';
import {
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
/** A round style and a blocky one (Night Shift's buildings), every type, size and number. */
const STYLES = ['bedrock', 'nightShift'] as const;
const every = (): Arena[] =>
	STYLES.flatMap((theme) =>
		ARENA_TYPES.flatMap((type) =>
			PLAYERS.flatMap((players) => SEEDS.map((seed) => ({ type, theme, players, seed }))),
		),
	);

describe('a dogfight map', () => {
	it('is the same map from the same four things, and another from another number', () => {
		const arena: Arena = { type: 'battlefield', theme: 'theDeep', players: 6, seed: 42 };
		expect(arenaMap(arena)).toEqual(arenaMap(arena));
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
			for (const arena of every()) {
				const map = arenaMap(arena);
				const grid = gridOf(map.tiles);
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
			for (const arena of every()) {
				const map = arenaMap(arena);
				const grid = gridOf(map.tiles);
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
								covered[(y + dy) * grid.cols + x + dx] = 1;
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
			for (const arena of every()) {
				const map = arenaMap(arena);
				const grid = gridOf(map.tiles);
				const { clear } = SHAPES[arena.type];
				const roomy = roomyCells(grid, clear, isBlocky(arena.theme));
				const all = pieces(roomy, grid.cols);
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
			for (const arena of every()) {
				const { pads } = arenaMap(arena);
				let nearest = Number.POSITIVE_INFINITY;
				for (const a of pads)
					for (const b of pads)
						if (a !== b) nearest = Math.min(nearest, Math.hypot(a.x - b.x, a.y - b.y) * ARENA_TILE);
				// A screen is 320 × 200, with the ship in the middle.
				expect(nearest, JSON.stringify(arena)).toBeGreaterThan(320);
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
				const arena = { type, players: 8, seed };
				const city = straight(arenaMap({ ...arena, theme: 'nightShift' }).tiles);
				const rock = straight(arenaMap({ ...arena, theme: 'bedrock' }).tiles);
				expect(city, `${type} ${seed}`).toBeGreaterThan(rock * 2);
			}
	});

	it('builds into a cave the game can fly, every pad flat, each player starting on their own', () => {
		for (const type of ARENA_TYPES) {
			const map = arenaMap({ type, theme: 'permafrost', players: 8, seed: 1 });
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
