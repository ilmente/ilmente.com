// A fight's map with open edges (docs/adr/0019, stage 6): no wall anywhere, every side joins the
// opposite one, for everything that flies and everything that is measured.
import { describe, expect, it } from 'vitest';
import { DT } from '../frame';
import { arenaMap } from './arenas';
import { AIR, apart, buildCave, cellAt, inside } from './cave';
import { stepShots } from './fight';
import { advance, startRace } from './race';
import { type Input, sprites } from './ship';
import { type Heard, whereAt } from './together';

const cave = buildCave(
	arenaMap({ type: 'dogfight', theme: 'bedrock', edges: 'open', players: 4, seed: 3 }),
);
const closed = buildCave(
	arenaMap({ type: 'dogfight', theme: 'bedrock', edges: 'closed', players: 4, seed: 3 }),
);
const none: Input = { thrust: false, left: false, right: false, fire: false };

/** A spot in open air on the first column, where the left and right sides join. */
const onTheJoin = () => {
	for (let y = 0; y < cave.height; y += 4)
		if (
			[-12, -6, 0, 6, 12].every((d) => cellAt(cave, d, y) === AIR && cellAt(cave, d, y + 8) === AIR)
		)
			return y;
	throw new Error('no air on the join');
};

describe('a map with open edges', () => {
	it('joins round: past the right edge is the left, past the bottom the top', () => {
		expect(cave.wraps).toBe(true);
		expect(closed.wraps).toBe(false);
		for (const [x, y] of [
			[5, 40],
			[cave.width - 3, 200],
			[300, 2],
		] as const) {
			expect(cellAt(cave, x + cave.width, y)).toBe(cellAt(cave, x, y));
			expect(cellAt(cave, x, y - cave.height)).toBe(cellAt(cave, x, y));
		}
		// A closed map is rock all round.
		expect(cellAt(closed, -1, 40)).not.toBe(AIR);
	});

	it('measures the short way round, across a join when that is nearer', () => {
		const a = { x: 10, y: 10 };
		const b = { x: cave.width - 10, y: cave.height - 5 };
		expect(apart(cave, a, b)).toEqual({ dx: -20, dy: -15 });
		expect(apart(closed, a, b)).toEqual({ dx: cave.width - 20, dy: cave.height - 15 });
		expect(inside(cave, { x: -4, y: cave.height + 6 })).toEqual({ x: cave.width - 4, y: 6 });
	});

	it('lets a ship fly off one side and come back in on the other', () => {
		const y = onTheJoin();
		let race = startRace(cave);
		race = {
			...race,
			started: true,
			ship: { ...race.ship, x: 1, y, vx: -120, vy: 0, state: 'flying', padY: null },
		};
		race = advance(race, none, cave);
		expect(race.ship.state).toBe('flying');
		expect(race.ship.x).toBeGreaterThan(cave.width - 3);
		expect(race.ship.x).toBeLessThan(cave.width);
	});

	it('counts a hit across a join', () => {
		const y = onTheJoin();
		const ship = { ...startRace(cave).ship, x: cave.width - 2, y, state: 'flying' as const };
		const nose = sprites[0]?.find((p) => p.part === 'cockpit') ?? { dx: 0, dy: 0 };
		// Just over the join from the ship, coming its way.
		const shot = {
			from: 2,
			x: ship.x + nose.dx + 2 - cave.width - 60 * DT,
			y: ship.y + nose.dy,
			vx: 60,
			vy: 0,
			life: 1,
			straight: true,
		};
		const { hitBy } = stepShots([shot], cave, ship);
		expect(hitBy).toBe(2);
	});

	it('draws another ship between two positions the short way, across a join', () => {
		const heard = (at: number, x: number): Heard => ({
			at,
			x,
			y: 50,
			a: 0,
			f: false,
			c: false,
			p: false,
		});
		const trail = [heard(0, cave.width - 4), heard(100, 6)];
		const halfway = whereAt(trail, 50, cave);
		expect(halfway?.x).toBeCloseTo(cave.width + 1);
		// On a map with walls, it would slide all the way back across it.
		expect(whereAt(trail, 50, { ...cave, wraps: false })?.x).toBeCloseTo(cave.width / 2 + 1);
	});
});
