import { describe, expect, it } from 'vitest';
import { buildCave, type CaveMap } from './cave';
import { advance, type Race, startRace, TURRET } from './race';
import { type Input, PHYSICS } from './ship';
import { EFFECTS, heard, LOW, pushOf, type Sound } from './sounds';

const box: CaveMap = {
	theme: 'bedrock',
	tile: 16,
	tiles: [
		'##########',
		'#........#',
		'#........#',
		'#........#',
		'#........#',
		'#........#',
		'#........#',
		'##########',
	],
	gates: [
		{ x: 4, y: 3, vertical: true },
		{ x: 6, y: 3, vertical: true },
	],
	pads: [{ x: 2, y: 6, width: 2 }],
};
const cave = buildCave(box);
const none: Input = { thrust: false, left: false, right: false, fire: false };

/** Every sound of a flight: `seconds` of the same keys held, from `race`. */
const fly = (race: Race, input: Partial<Input>, seconds: number) => {
	const sounds: Sound[] = [];
	let now = race;
	for (let t = 0; t < seconds * 60; t++) {
		const next = advance(now, { ...none, ...input }, cave);
		sounds.push(...heard(now, next));
		now = next;
	}
	return { race: now, names: sounds.map(([what]) => what), sounds };
};

const start = startRace(cave);
const flying: Race = {
	...start,
	started: true,
	ship: { ...start.ship, state: 'flying', y: start.ship.y - 40, padY: null },
};

describe("Thrust Issues' sounds", () => {
	it('has a way to play every sound a step can make', () => {
		expect(Object.keys(EFFECTS).length).toBe(35);
	});

	it('says nothing of a step in which nothing happened', () => {
		expect(fly(start, {}, 1).names).toEqual([]);
		expect(heard(start, start)).toEqual([]);
	});

	it('hears the take-off once, when the clock starts', () => {
		const { names } = fly(start, { thrust: true }, 0.5);
		expect(names.filter((what) => what === 'takeOff')).toHaveLength(1);
	});

	it('hears a shot, and the bullet landing on rock', () => {
		const { names } = fly(start, { fire: true }, 1.5);
		expect(names).toContain('fire');
		expect(names).toContain('rock');
	});

	it('hears a crash, and the ship back on its pad after it', () => {
		const { names } = fly(flying, { thrust: true, left: true }, 6);
		expect(names).toContain('crash');
		expect(names.indexOf('back')).toBeGreaterThan(names.indexOf('crash'));
	});

	it('hears each step of a turn', () => {
		const { names } = fly(flying, { left: true }, 0.1);
		expect(names).toContain('turn');
	});

	it('hears a gate with its number, and leaves the last one to the finish', () => {
		expect(heard(flying, { ...flying, passed: 1 })).toContainEqual(['gate', 0]);
		expect(heard({ ...flying, passed: 1 }, { ...flying, passed: 2, finished: true })).toEqual([]);
		expect(heard({ ...flying, finished: true }, { ...flying, finished: true, tick: 9 })).toEqual(
			[],
		);
	});

	it('warns as the fuel goes down past each mark, then says it is out', () => {
		const fuel = (value: number): Race => ({ ...flying, ship: { ...flying.ship, fuel: value } });
		for (const mark of LOW)
			expect(heard(fuel(mark + 0.05), fuel(mark - 0.05))).toContainEqual(['fuelLow']);
		expect(heard(fuel(60), fuel(59.9))).toEqual([]);
		expect(heard(fuel(0.05), fuel(0))).toEqual([['fuelOut']]);
		// Coasting on a low tank is quiet.
		expect(heard(fuel(10), fuel(10))).toEqual([]);
	});

	it('hears a landing, and a blip for each tenth of the tank filled', () => {
		const landed: Race = { ...start, ship: { ...start.ship, fuel: 39.9 } };
		expect(heard(flying, start)).toContainEqual(['land']);
		expect(heard(landed, { ...landed, ship: { ...landed.ship, fuel: 40.5 } })).toEqual([
			['refuel', 40.5 / PHYSICS.fuel],
		]);
	});

	it('hears the bubble bounce, but not slide along a wall', () => {
		const bumped = (seconds: number): Race => ({
			...flying,
			ship: { ...flying.ship, bumped: seconds, vx: 225 },
		});
		expect(heard(bumped(1), bumped(0))).toEqual([['bounce', 1]]);
		expect(heard(bumped(0), bumped(0))).toEqual([]);
	});

	it('hears a door open and a turret go, wake and fire', () => {
		const armed: Race = { ...flying, open: [false], alive: [true], aim: [TURRET.first] };
		expect(heard(armed, { ...armed, open: [true] })).toEqual([['door']]);
		expect(heard(armed, { ...armed, alive: [false] })).toEqual([['turretOut']]);
		expect(heard(armed, { ...armed, aim: [TURRET.first - 1 / 60] })).toEqual([['turretWakes']]);
		expect(heard({ ...armed, aim: [0] }, { ...armed, aim: [TURRET.every] })).toEqual([
			['turretFires'],
		]);
		// Still counting down: nothing.
		expect(heard({ ...armed, aim: [0.5] }, { ...armed, aim: [0.4] })).toEqual([]);
	});

	it('has the engine quiet unless it pushes, and never in a crashed ship', () => {
		const { ship } = flying;
		expect(pushOf(ship)).toBeNull();
		expect(pushOf({ ...ship, thrusting: true, pushed: 0 })).toBe(0);
		expect(pushOf({ ...ship, thrusting: true, pushed: 5 })).toBe(1);
		expect(pushOf({ ...ship, thrusting: true, state: 'crashed' })).toBeNull();
	});
});
