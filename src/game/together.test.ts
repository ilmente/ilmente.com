import { describe, expect, it } from 'vitest';
import { parked } from './ship';
import {
	type Heard,
	hear,
	pickOfRound,
	QUIET,
	readNote,
	roundOf,
	shipNote,
	whereAt,
} from './together';

/** Somewhere with walls, as every cave but an open map. */
const FLAT = { width: 10_000, height: 10_000, wraps: false };

describe('a round', () => {
	it('names its map, and only maps this game can make', () => {
		const pick = { type: 'dogfight', theme: 'theDeep', edges: 'open', seed: 42 } as const;
		expect(pickOfRound(roundOf(pick))).toEqual(pick);
		// From an older page, which didn't say: closed, as all maps were.
		const { edges: _, ...older } = pick;
		expect(pickOfRound({ arena: older })).toEqual({ ...pick, edges: 'closed' });
		expect(pickOfRound({ arena: { ...pick, edges: 'ajar' } })).toBeNull();
		expect(pickOfRound({ arena: { ...pick, type: 'maze' } })).toBeNull();
		expect(pickOfRound({ arena: { ...pick, theme: 'atlantis' } })).toBeNull();
		expect(pickOfRound({ arena: { ...pick, theme: 'toString' } })).toBeNull();
		expect(pickOfRound({ arena: { ...pick, seed: 1.5 } })).toBeNull();
		expect(pickOfRound({ cave: 'first-date' })).toBeNull();
		expect(pickOfRound(null)).toBeNull();
	});
});

describe('what the games say to each other', () => {
	it('reads back what it sends', () => {
		const ship = shipNote(parked(10.04, 20.06));
		expect(ship).toEqual({ kind: 'ship', x: 10, y: 20.1, a: 0, f: false, c: false, p: false });
		// Said by an older game, without `p`: not just born.
		expect(readNote({ kind: 'ship', x: 1, y: 2, a: 0, f: false, c: false })).toMatchObject({
			p: false,
		});
		for (const note of [
			ship,
			{ kind: 'out' },
			{ kind: 'pick', type: 'battlefield', theme: 'geode', edges: 'open', seed: 7 },
		])
			expect(readNote(JSON.parse(JSON.stringify(note)))).toEqual(note);
	});

	it('ignores anything else', () => {
		for (const d of [
			null,
			7,
			{ kind: 'ship', x: 1, y: 2, a: 1.5, f: false, c: false },
			{ kind: 'ship', x: 'far', y: 2, a: 1, f: false, c: false },
			{ kind: 'done', time: 42.5 },
			{ kind: 'dance' },
		])
			expect(readNote(d)).toBeNull();
	});
});

describe('the other ships', () => {
	const at = (ms: number, x: number, c = false): Heard => ({
		at: ms,
		x,
		y: 0,
		a: 0,
		f: false,
		c,
		p: false,
	});

	it('are drawn between the two positions heard around the moment drawn', () => {
		const trail = [at(0, 0), at(50, 10), at(100, 30)];
		expect(whereAt(trail, 25, FLAT)?.x).toBe(5);
		expect(whereAt(trail, 75, FLAT)?.x).toBe(20);
	});

	it("aren't guessed ahead or behind what was heard", () => {
		const trail = [at(0, 0), at(50, 10)];
		expect(whereAt(trail, -10, FLAT)?.x).toBe(0);
		expect(whereAt(trail, 500, FLAT)?.x).toBe(10);
		// Gone quiet: not drawn at all.
		expect(whereAt(trail, 50 + QUIET, FLAT)).toBeNull();
		expect(whereAt([], 0, FLAT)).toBeNull();
	});

	it("aren't slid across a crash", () => {
		const trail = [at(0, 100, true), at(50, 0)];
		expect(whereAt(trail, 10, FLAT)?.c).toBe(true);
		expect(whereAt(trail, 40, FLAT)?.x).toBe(0);
	});

	it('keep only the last few positions', () => {
		let trail: Heard[] = [];
		for (let i = 0; i < 30; i++) trail = hear(trail, at(i, i));
		expect(trail).toHaveLength(10);
		expect(trail[0]?.x).toBe(20);
	});
});
