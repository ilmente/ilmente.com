// Copy that changes every time: the one place the site rolls dice, outside the game (docs/adr/0012).
// A list of variants lives in copy.ts; a deck deals it, so every line gets its turn and no line
// comes up twice in a row.

/** A list of interchangeable lines (or dialogs, or anything): never empty. */
export type Variants<T = string> = readonly [T, ...T[]];

/** A whole number from 0 up to, not including, `max`. */
export const roll = (max: number): number => Math.floor(Math.random() * max);

/**
 * Deals the variants in a shuffled order: each one once before any comes back, and never the same
 * one twice in a row, even across reshuffles. Returns the function that deals the next one.
 */
export function deck<T>(variants: Variants<T>, random: () => number = Math.random): () => T {
	let pile: T[] = [];
	let last: T | undefined;
	return () => {
		if (pile.length === 0) {
			pile = [...variants];
			for (let i = pile.length - 1; i > 0; i--) {
				const j = Math.floor(random() * (i + 1));
				[pile[i], pile[j]] = [pile[j] as T, pile[i] as T];
			}
			// The pile is dealt from the end: keep the last one dealt away from the top.
			if (pile.length > 1 && pile[pile.length - 1] === last) pile.unshift(pile.pop() as T);
		}
		last = pile.pop() as T;
		return last;
	};
}
