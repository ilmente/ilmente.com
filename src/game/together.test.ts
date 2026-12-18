import { describe, expect, it } from 'vitest';
import { parked } from './ship';
import {
	caveOfRound,
	type Heard,
	hear,
	QUIET,
	readNote,
	roundIn,
	shipNote,
	whereAt,
} from './together';
import { tracks } from './tracks';

describe('a round', () => {
	it('names its cave, and only caves this game has', () => {
		const third = tracks[2];
		if (!third) throw new Error('no third cave');
		expect(caveOfRound(roundIn(third))).toBe(2);
		expect(caveOfRound({ cave: 'atlantis' })).toBeNull();
		expect(caveOfRound(null)).toBeNull();
	});
});

describe('what the games say to each other', () => {
	it('reads back what it sends', () => {
		const ship = shipNote(parked(10.04, 20.06));
		expect(ship).toEqual({ kind: 'ship', x: 10, y: 20.1, a: 0, f: false, c: false });
		for (const note of [
			ship,
			{ kind: 'done', time: 42.5 },
			{ kind: 'out' },
			{ kind: 'cave', cave: 'x' },
		])
			expect(readNote(JSON.parse(JSON.stringify(note)))).toEqual(note);
	});

	it('ignores anything else', () => {
		for (const d of [
			null,
			7,
			{ kind: 'ship', x: 1, y: 2, a: 1.5, f: false, c: false },
			{ kind: 'ship', x: 'far', y: 2, a: 1, f: false, c: false },
			{ kind: 'done', time: -1 },
			{ kind: 'dance' },
		])
			expect(readNote(d)).toBeNull();
	});
});

describe('the other ships', () => {
	const at = (ms: number, x: number, c = false): Heard => ({ at: ms, x, y: 0, a: 0, f: false, c });

	it('are drawn between the two positions heard around the moment drawn', () => {
		const trail = [at(0, 0), at(50, 10), at(100, 30)];
		expect(whereAt(trail, 25)?.x).toBe(5);
		expect(whereAt(trail, 75)?.x).toBe(20);
	});

	it("aren't guessed ahead or behind what was heard", () => {
		const trail = [at(0, 0), at(50, 10)];
		expect(whereAt(trail, -10)?.x).toBe(0);
		expect(whereAt(trail, 500)?.x).toBe(10);
		// Gone quiet: not drawn at all.
		expect(whereAt(trail, 50 + QUIET)).toBeNull();
		expect(whereAt([], 0)).toBeNull();
	});

	it("aren't slid across a crash", () => {
		const trail = [at(0, 100, true), at(50, 0)];
		expect(whereAt(trail, 10)?.c).toBe(true);
		expect(whereAt(trail, 40)?.x).toBe(0);
	});

	it('keep only the last few positions', () => {
		let trail: Heard[] = [];
		for (let i = 0; i < 30; i++) trail = hear(trail, at(i, i));
		expect(trail).toHaveLength(10);
		expect(trail[0]?.x).toBe(20);
	});
});
