// Cheat codes for Thrust Issues: typed, letter by letter, on the title screen or the cave list,
// or in the address. Each one switches on, or off again. See docs/adr/0009-game-gravity-flyer.md
//
// - god: the ship never blows up. It flies in a bubble (BUBBLE in ship.ts) that bounces off rock,
//   doors and turrets, and turret shots pass through it. The fuel never runs out. Best times
//   aren't saved while it is on.
// - open: every cave is open, in any order, not one after the other.

export type Cheat = 'god' | 'open';

export type Cheats = Record<Cheat, boolean>;

/** The codes, typed in a row, in any case. */
export const CODES: Record<Cheat, string> = {
	/** Go to therapy, and nothing can hurt you any more. */
	god: 'THERAPY',
	/** No cave has to be the only one, or come before another. */
	open: 'POLYAMORY',
};

/**
 * Each cheat in the address too: `/programs/thrust-issues?therapy` starts with it on. The links
 * in cheat-codes.txt (Programs › Thrust Issues) open the game with these.
 */
export const ADDRESS: Record<Cheat, string> = { god: 'therapy', open: 'open' };

const codes = Object.keys(CODES) as Cheat[];

/**
 * Adds one key to what has been typed so far. Only letters count. Keeps the longest end of what
 * was typed that could still become a code. Returns that, the cheat the key completed if any, and
 * whether the key went into a code (so it shouldn't also move a menu).
 */
export function typeKey(
	typed: string,
	key: string,
): { typed: string; cheat?: Cheat; used: boolean } {
	if (!/^[a-z]$/i.test(key)) return { typed, used: false };
	const next = typed + key.toUpperCase();
	for (let from = 0; from < next.length; from++) {
		const tail = next.slice(from);
		const cheat = codes.find((c) => CODES[c] === tail);
		if (cheat) return { typed: '', cheat, used: true };
		if (codes.some((c) => CODES[c].startsWith(tail))) return { typed: tail, used: true };
	}
	return { typed: '', used: false };
}
