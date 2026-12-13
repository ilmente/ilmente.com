import { describe, expect, it } from 'vitest';
import { deck } from './vary';

describe('deck', () => {
	it('deals every variant once before any comes back', () => {
		const next = deck(['a', 'b', 'c', 'd']);
		for (let round = 0; round < 5; round++) {
			const dealt = Array.from({ length: 4 }, next);
			expect([...dealt].sort()).toEqual(['a', 'b', 'c', 'd']);
		}
	});

	it('never deals the same variant twice in a row, even across reshuffles', () => {
		const next = deck(['a', 'b', 'c']);
		let previous = next();
		for (let i = 0; i < 300; i++) {
			const current = next();
			expect(current).not.toBe(previous);
			previous = current;
		}
	});

	it('keeps dealing a single variant', () => {
		const next = deck(['only']);
		expect([next(), next()]).toEqual(['only', 'only']);
	});
});
