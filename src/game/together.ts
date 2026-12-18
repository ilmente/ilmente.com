// Flying together (docs/adr/0019): the captain starts a round in one of the caves, everyone in the
// room flies it, each on their own ship and their own clock, and sees the others. What the games
// say to each other during it goes through the room as `say` messages, shaped here.
import type { Ship } from './ship';
import { step } from './ship';
import { type Track, tracks } from './tracks';

/** What the captain's start says: the cave to fly. */
export const roundIn = (track: Track): { cave: string } => ({ cave: track.id });

/** The cave a round is flown in, or null for one this game doesn't have. */
export function caveOfRound(d: unknown): number | null {
	if (typeof d !== 'object' || d === null) return null;
	const cave = (d as { cave?: unknown }).cave;
	const index = tracks.findIndex((t) => t.id === cave);
	return index >= 0 ? index : null;
}

/**
 * What a game says to the others:
 * - `ship`: where its ship is (`a` is the angle in steps, `f` the flame, `c` crashed);
 * - `done`: it went through the last gate, in `time` seconds;
 * - `out`: it went back to the lobby before finishing;
 * - `cave`: the captain's game, in the lobby: the cave picked for the next round.
 */
export type Note =
	| { kind: 'ship'; x: number; y: number; a: number; f: boolean; c: boolean }
	| { kind: 'done'; time: number }
	| { kind: 'out' }
	| { kind: 'cave'; cave: string };

const isNumber = (value: unknown): value is number =>
	typeof value === 'number' && Number.isFinite(value);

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
				typeof n.c === 'boolean'
				? { kind: 'ship', x: n.x, y: n.y, a: n.a as number, f: n.f, c: n.c }
				: null;
		case 'done':
			return isNumber(n.time) && n.time > 0 ? { kind: 'done', time: n.time } : null;
		case 'out':
			return { kind: 'out' };
		case 'cave':
			return typeof n.cave === 'string' ? { kind: 'cave', cave: n.cave } : null;
		default:
			return null;
	}
}

/** A ship as the others are told about it; positions rounded to a tenth of a pixel. */
export const shipNote = (ship: Ship): Note => ({
	kind: 'ship',
	x: Math.round(ship.x * 10) / 10,
	y: Math.round(ship.y * 10) / 10,
	a: step(ship),
	f: ship.thrusting,
	c: ship.state === 'crashed',
});

/** A ship's position goes out every this many steps of the game: 20 times a second. */
export const SEND_EVERY = 3;
/** The others are drawn this many milliseconds late, so there are two positions to draw between. */
export const BEHIND = 100;
/** Positions kept per ship: half a second's worth, more than drawing late needs. */
const KEPT = 10;
/** A ship not heard from for this many milliseconds isn't drawn: its game has gone quiet. */
export const QUIET = 1000;
/**
 * How often a game that has finished, or gone back to the lobby, says so again while the round
 * lasts, for whoever wasn't listening the first time (a captain who arrived later).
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
}

export const hear = (trail: readonly Heard[], heard: Heard): Heard[] =>
	[...trail, heard].slice(-KEPT);

/**
 * Where a ship was at `time`: between the two positions heard around it, or the nearest one
 * when `time` is before the first or after the last (it isn't guessed ahead).
 */
export function whereAt(trail: readonly Heard[], time: number): Heard | null {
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
		return {
			...near,
			at: time,
			x: before.x + (after.x - before.x) * k,
			y: before.y + (after.y - before.y) * k,
		};
	}
	return first;
}
