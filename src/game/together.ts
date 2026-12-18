// Flying together (docs/adr/0019): the captain picks a map (a type, a style and a number) and
// starts a fight; everyone in the room flies it, each from their own pad, and sees the others.
// What the games say to each other goes through the room as `say` messages, shaped here.
import { ARENA_EDGES, ARENA_TYPES, type Arena, type ArenaEdges, type ArenaType } from './arenas';
import { apart, type Cave } from './cave';
import { type Box, PACKAGES, type Package } from './packages';
import { type Ship, step } from './ship';
import { type ThemeId, themes } from './themes';

/** The captain's pick: what the map is made from, besides how many are flying. */
export type Pick = Omit<Arena, 'players'>;

/** A pick, checked; anything else is null. One without edges (said by an older page) is closed. */
function readPick(value: unknown): Pick | null {
	if (typeof value !== 'object' || value === null) return null;
	const { type, theme, edges = 'closed', seed } = value as Record<string, unknown>;
	return ARENA_TYPES.includes(type as ArenaType) &&
		typeof theme === 'string' &&
		Object.hasOwn(themes, theme) &&
		ARENA_EDGES.includes(edges as ArenaEdges) &&
		Number.isInteger(seed) &&
		(seed as number) >= 0 &&
		(seed as number) < 2 ** 31
		? {
				type: type as ArenaType,
				theme: theme as ThemeId,
				edges: edges as ArenaEdges,
				seed: seed as number,
			}
		: null;
}

/** What the captain's start says: the map to fight on. */
export const roundOf = (pick: Pick): { arena: Pick } => ({ arena: pick });

/** The map a round is fought on, or null for one this game can't make. */
export const pickOfRound = (d: unknown): Pick | null =>
	typeof d === 'object' && d !== null ? readPick((d as { arena?: unknown }).arena) : null;

/**
 * What a game says to the others:
 * - `ship`: where its ship is (`a` is the angle in steps, `f` the flame, `c` crashed, `p` just
 *   born, so nothing can down it yet: it blinks);
 * - `out`: it went back to the lobby before the fight was over;
 * - `pick`: the captain's game, in the lobby: the map picked for the next fight;
 * - `shot`: it fired, from (x, y) at (vx, vy) pixels a second (fight.ts);
 * - `downs`: who has downed its ship so far in this fight, in order (0: it crashed);
 * - `boxes`: the captain's game: the packages on the map, and the last ones given, to whom;
 * - `take`: it touched the package with this number (the captain's game decides who gets it).
 */
export type Note =
	| { kind: 'ship'; x: number; y: number; a: number; f: boolean; c: boolean; p: boolean }
	| { kind: 'out' }
	| ({ kind: 'pick' } & Pick)
	| { kind: 'shot'; x: number; y: number; vx: number; vy: number }
	| { kind: 'downs'; by: number[] }
	| { kind: 'boxes'; boxes: Box[]; gave: Gift[] }
	| { kind: 'take'; id: number };

/** A package given: the box's number, to whom, and what it held. */
export interface Gift {
	id: number;
	to: number;
	holds: Package;
}

/** At most this many boxes and gifts in one note: more than a fight ever has at once. */
const MOST_BOXES = 16;

/** No shot is faster than this many pixels a second: a ship's speed and a bullet's, and some. */
const FASTEST = 2000;
/** The longest list of downs said: more than any fight to 10 can have. */
const MOST_DOWNS = 200;

const isNumber = (value: unknown): value is number =>
	typeof value === 'number' && Number.isFinite(value);

const isId = (value: unknown): value is number =>
	typeof value === 'number' && Number.isInteger(value) && value > 0;
const isPackage = (value: unknown): value is Package => PACKAGES.includes(value as Package);
const isBox = (value: unknown): value is Box => {
	if (typeof value !== 'object' || value === null) return false;
	const b = value as Record<string, unknown>;
	return isId(b.id) && isNumber(b.x) && isNumber(b.y) && isPackage(b.holds);
};
const isGift = (value: unknown): value is Gift => {
	if (typeof value !== 'object' || value === null) return false;
	const g = value as Record<string, unknown>;
	return isId(g.id) && isId(g.to) && isPackage(g.holds);
};

/** A note from another game, checked; anything else is null. */
export function readNote(d: unknown): Note | null {
	if (typeof d !== 'object' || d === null) return null;
	const n = d as Record<string, unknown>;
	switch (n.kind) {
		case 'ship':
			return isNumber(n.x) &&
				isNumber(n.y) &&
				Number.isInteger(n.a) &&
				typeof n.f === 'boolean' &&
				typeof n.c === 'boolean' &&
				(n.p === undefined || typeof n.p === 'boolean')
				? { kind: 'ship', x: n.x, y: n.y, a: n.a as number, f: n.f, c: n.c, p: n.p === true }
				: null;
		case 'out':
			return { kind: 'out' };
		case 'pick': {
			const pick = readPick(n);
			return pick ? { kind: 'pick', ...pick } : null;
		}
		case 'shot':
			return isNumber(n.x) &&
				isNumber(n.y) &&
				isNumber(n.vx) &&
				isNumber(n.vy) &&
				Math.hypot(n.vx, n.vy) <= FASTEST
				? { kind: 'shot', x: n.x, y: n.y, vx: n.vx, vy: n.vy }
				: null;
		case 'boxes':
			return Array.isArray(n.boxes) &&
				Array.isArray(n.gave) &&
				n.boxes.length <= MOST_BOXES &&
				n.gave.length <= MOST_BOXES &&
				n.boxes.every(isBox) &&
				n.gave.every(isGift)
				? { kind: 'boxes', boxes: n.boxes as Box[], gave: n.gave as Gift[] }
				: null;
		case 'take':
			return isId(n.id) ? { kind: 'take', id: n.id } : null;
		case 'downs':
			return Array.isArray(n.by) &&
				n.by.length <= MOST_DOWNS &&
				n.by.every((id) => Number.isInteger(id) && id >= 0)
				? { kind: 'downs', by: n.by as number[] }
				: null;
		default:
			return null;
	}
}

/**
 * A ship as the others are told about it; positions rounded to a tenth of a pixel. `born`: it
 * has just come out on its pad, and can't be downed yet (it blinks).
 */
export const shipNote = (ship: Ship, born = false): Note => ({
	kind: 'ship',
	x: Math.round(ship.x * 10) / 10,
	y: Math.round(ship.y * 10) / 10,
	a: step(ship),
	f: ship.thrusting,
	c: ship.state === 'crashed',
	p: born,
});

/**
 * Seconds a ship can't be downed after it comes out on its pad, at the start of a fight and
 * after each death; it blinks meanwhile (owner, 2026-12-18: "2 or 3 seconds of invincibility
 * once you're born").
 */
export const BORN_SAFE = 3;

/** A ship's position goes out every this many steps of the game: 20 times a second. */
export const SEND_EVERY = 3;
/** The others are drawn this many milliseconds late, so there are two positions to draw between. */
export const BEHIND = 100;
/** Positions kept per ship: half a second's worth, more than drawing late needs. */
const KEPT = 10;
/** A ship not heard from for this many milliseconds isn't drawn: its game has gone quiet. */
export const QUIET = 1000;
/**
 * How often a game that has gone back to the lobby, or been downed, says so again while the fight
 * lasts (and the captain's game, the boxes), for whoever wasn't listening the first time: a
 * captain who arrived later, a message lost on the way.
 */
export const REPEAT = 2000;

/** Another ship where it was heard to be, and when (in the page's milliseconds). */
export interface Heard {
	at: number;
	x: number;
	y: number;
	a: number;
	f: boolean;
	c: boolean;
	/** Just born: it can't be downed yet, and blinks. */
	p: boolean;
}

export const hear = (trail: readonly Heard[], heard: Heard): Heard[] =>
	[...trail, heard].slice(-KEPT);

/**
 * Where a ship was at `time`: between the two positions heard around it, or the nearest one
 * when `time` is before the first or after the last (it isn't guessed ahead). In a `cave` whose
 * sides join, from one to the other the short way, across a join if that is the way it flew.
 */
export function whereAt(trail: readonly Heard[], time: number, cave?: Cave): Heard | null {
	const first = trail[0];
	const last = trail[trail.length - 1];
	if (!first || !last || time + BEHIND - last.at > QUIET) return null;
	if (time <= first.at) return first;
	for (let i = trail.length - 1; i >= 0; i--) {
		const before = trail[i] as Heard;
		if (before.at > time) continue;
		const after = trail[i + 1];
		if (!after) return before;
		const k = (time - before.at) / (after.at - before.at || 1);
		const near = k < 0.5 ? before : after;
		// A crash or a ship back on its pad is a jump: never slid across.
		if (before.c || after.c) return { ...near, at: time };
		const { dx, dy } = cave
			? apart(cave, before, after)
			: { dx: after.x - before.x, dy: after.y - before.y };
		return { ...near, at: time, x: before.x + dx * k, y: before.y + dy * k };
	}
	return first;
}

/** A shot as the others are told about it: rounded to a tenth of a pixel. */
export const shotNote = (b: { x: number; y: number; vx: number; vy: number }): Note => ({
	kind: 'shot',
	x: Math.round(b.x * 10) / 10,
	y: Math.round(b.y * 10) / 10,
	vx: Math.round(b.vx * 10) / 10,
	vy: Math.round(b.vy * 10) / 10,
});
