import { describe, expect, it } from 'vitest';
import { DT } from '../frame';
import { arenaMap } from './arenas';
import { AIR, buildCave, cellAt } from './cave';
import { stepShots } from './fight';
import { BEAM, boxesFor, boxSpot, PACKAGES, streamShots } from './packages';
import { STEPS } from './ship';
import { readNote } from './together';

const cave = buildCave(
	arenaMap({ type: 'dogfight', theme: 'bedrock', edges: 'closed', players: 4, seed: 3 }),
);

describe('the Spiral', () => {
	it('fires twelve shots at once, all round, at every step: twelve ropes', () => {
		const ship = { x: 500, y: 300, a: 0 };
		const volley = streamShots('spiral', 2, ship, 1);
		expect(streamShots('spiral', 2, ship, 2)).toHaveLength(12);
		expect(volley).toHaveLength(12);
		// Like a clock: every direction, 30 degrees apart.
		const angles = volley.map((s) => Math.atan2(s.vy, s.vx)).sort((a, b) => a - b);
		for (let i = 1; i < angles.length; i++)
			expect((angles[i] ?? 0) - (angles[i - 1] ?? 0)).toBeCloseTo(Math.PI / 6);
		expect(volley.every((s) => s.from === 2 && s.straight)).toBe(true);
	});

	it('turns as it fires, so the streams curl', () => {
		const ship = { x: 500, y: 300, a: 0 };
		const first = streamShots('spiral', 2, ship, 0)[0];
		const later = streamShots('spiral', 2, ship, 10)[0];
		expect(Math.atan2(later?.vy ?? 0, later?.vx ?? 0)).not.toBeCloseTo(
			Math.atan2(first?.vy ?? 0, first?.vx ?? 0),
		);
	});
});

describe('the Beam', () => {
	it('fires one shot straight ahead, at every step: a laser', () => {
		const right = { x: 500, y: 300, a: STEPS / 4 };
		const [shot] = streamShots('beam', 3, right, 1);
		expect(streamShots('beam', 3, right, 2)).toHaveLength(1);
		expect(shot?.vx).toBeCloseTo(BEAM.speed);
		expect(shot?.vy).toBeCloseTo(0);
		expect(streamShots('therapy', 3, right, 0)).toEqual([]);
		// So close together that the shots touch: a rope, not a spray.
		expect(BEAM.speed * DT).toBeLessThan(8);
	});

	it('flies straight: gravity does not pull its shots down', () => {
		const spot = boxSpot(cave, () => 0.5);
		if (!spot) throw new Error('no open air');
		const [shot] = streamShots('beam', 3, { ...spot, a: STEPS / 4 }, 0);
		if (!shot) throw new Error('no shot');
		const { shots } = stepShots([shot], cave, null);
		expect(shots[0]?.vy).toBeCloseTo(shot.vy);
	});
});

describe('the boxes', () => {
	it('go in open air', () => {
		let seed = 1;
		const random = () => {
			seed = (seed * 16807) % 2147483647;
			return seed / 2147483647;
		};
		for (let i = 0; i < 20; i++) {
			const spot = boxSpot(cave, random);
			if (!spot) throw new Error('no spot');
			for (const [dx, dy] of [
				[0, 0],
				[-12, -12],
				[12, 12],
			] as const)
				expect(cellAt(cave, spot.x + dx, spot.y + dy)).toBe(AIR);
		}
	});

	it('are one for every two players, two at least', () => {
		expect(boxesFor(2)).toBe(2);
		expect(boxesFor(5)).toBe(3);
		expect(boxesFor(12)).toBe(6);
	});

	it('and who got them go round as notes, checked', () => {
		const note = {
			kind: 'boxes',
			boxes: [{ id: 4, x: 100, y: 200, holds: 'spiral' }],
			gave: [{ id: 3, to: 2, holds: 'reverse' }],
		};
		expect(readNote(note)).toEqual(note);
		expect(readNote({ ...note, boxes: [{ id: 4, x: 1, y: 2, holds: 'nuke' }] })).toBeNull();
		expect(readNote({ ...note, gave: [{ id: 0, to: 2, holds: 'beam' }] })).toBeNull();
		expect(readNote({ kind: 'take', id: 4 })).toEqual({ kind: 'take', id: 4 });
		expect(readNote({ kind: 'take', id: -1 })).toBeNull();
		expect(PACKAGES).toEqual(['spiral', 'therapy', 'reverse', 'beam']);
	});
});
