import { describe, expect, it } from 'vitest';
import { DT } from '../frame';
import { arenaMap } from './arenas';
import { buildCave } from './cave';
import { FIRST_TO, scoreOf, shotFrom, stepShots, winnerOf } from './fight';
import { shotDown, startRace } from './race';
import { PHYSICS } from './ship';
import { readNote, shotNote } from './together';

const cave = buildCave(
	arenaMap({ type: 'dogfight', theme: 'bedrock', edges: 'closed', players: 2, seed: 5 }),
);
const race = startRace(cave, 0);
/** A ship in open air, well above its pad. */
const ship = { ...race.ship, y: race.ship.y - 40, state: 'flying' as const };

describe("the others' shots", () => {
	it('fly as a bullet does: on, falling, and gone when they fade', () => {
		const shot = shotFrom(2, { x: ship.x - 60, y: ship.y - 60, vx: 0, vy: -100 });
		const { shots } = stepShots([shot], cave, null);
		expect(shots[0]?.y).toBeCloseTo(shot.y - 100 * DT);
		expect(shots[0]?.vy).toBeGreaterThan(-100);
		let flying = [shot];
		for (let t = 0; t < PHYSICS.bullet.life + 0.1; t += DT)
			flying = stepShots(flying, cave, null).shots;
		expect(flying).toEqual([]);
	});

	it('hit the ship they touch, and say whose they were', () => {
		const shot = shotFrom(7, { x: ship.x - 30, y: ship.y, vx: 300, vy: 0 });
		let flying = [shot];
		let hitBy: number | null = null;
		for (let i = 0; i < 30 && hitBy === null; i++) {
			const stepped = stepShots(flying, cave, ship);
			flying = stepped.shots;
			hitBy = stepped.hitBy;
		}
		expect(hitBy).toBe(7);
		expect(flying).toEqual([]);
	});

	it("don't hit a ship that is already down", () => {
		const down = shotDown({ ...race, ship }).ship;
		const shot = shotFrom(7, { x: ship.x - 2, y: ship.y, vx: 60, vy: 0 });
		expect(stepShots([shot], cave, down).hitBy).toBeNull();
	});

	it('go out and come back as the same shot', () => {
		const sent = shotNote({ x: 10.04, y: 20.06, vx: 200.01, vy: -5 });
		expect(readNote(JSON.parse(JSON.stringify(sent)))).toEqual(sent);
		expect(readNote({ kind: 'shot', x: 1, y: 2, vx: 1e6, vy: 0 })).toBeNull();
		expect(readNote({ kind: 'downs', by: [2, 0, 3] })).toEqual({ kind: 'downs', by: [2, 0, 3] });
		expect(readNote({ kind: 'downs', by: [-1] })).toBeNull();
		expect(readNote({ kind: 'downs', by: 'everyone' })).toBeNull();
	});
});

describe('the score', () => {
	it('counts kills for the shooter and deaths for the downed, crashes too', () => {
		// 1 was downed by 2, crashed, and downed by 2 again; 2 by 1; 3 crashed into rock.
		const score = scoreOf(
			new Map([
				[1, [2, 0, 2]],
				[2, [1]],
				[3, [0]],
			]),
		);
		expect(score.get(1)).toEqual({ kills: 1, deaths: 3 });
		expect(score.get(2)).toEqual({ kills: 2, deaths: 1 });
		expect(score.get(3)).toEqual({ kills: 0, deaths: 1 });
	});

	it('has a winner once someone reaches the first to, and not before', () => {
		const kills = (n: number) => Array.from({ length: n }, () => 1);
		expect(winnerOf(scoreOf(new Map([[2, kills(FIRST_TO - 1)]])))).toBeNull();
		expect(winnerOf(scoreOf(new Map([[2, kills(FIRST_TO)]])))).toBe(1);
		// Two there at once: the one with more, then the one who came first.
		const times = (n: number, id: number) => Array.from({ length: n }, () => id);
		const tied = new Map([[4, [...times(FIRST_TO, 3), ...times(FIRST_TO, 2)]]]);
		expect(winnerOf(scoreOf(tied))).toBe(2);
		const ahead = new Map([[4, [...times(FIRST_TO + 1, 3), ...times(FIRST_TO, 2)]]]);
		expect(winnerOf(scoreOf(ahead))).toBe(3);
	});
});
