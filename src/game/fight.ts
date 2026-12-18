// The fight (docs/adr/0019, stage 4): everyone's shots, who was hit, and the score.
//
// Each game sends its shots as it fires them, and every game flies everyone's shots with the same
// physics. A hit is decided by the game whose ship was hit: it says who shot it down. Each game
// keeps the list of who downed it (0 for a crash into rock) and says it whole, again and again,
// so the score everyone works out from those lists is the same, even if a message goes missing.
import { AIR, apart, type Cave, cellAt, inside, type Point } from './cave';
import { DT, gravity, onShip, PHYSICS, type Ship } from './ship';

/** The first to this many kills wins the fight. */
export const FIRST_TO = 10;

/** A shot in a fight, flown by every game: whose it is, where it is and how fast it goes. */
export interface Shot {
	from: number;
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** Seconds left before it fades, as the shooter's own (PHYSICS.bullet.life). */
	life: number;
	/** A Spiral's or a Beam's shot (packages.ts): it flies straight, gravity doesn't pull it. */
	straight?: boolean;
}

export const shotFrom = (
	from: number,
	{ x, y, vx, vy }: { x: number; y: number; vx: number; vy: number },
): Shot => ({ from, x, y, vx, vy, life: PHYSICS.bullet.life });

/**
 * One step of the others' shots, as the shooter's own bullets fly: falling, fading, stopped by
 * rock. One that touches `ship` (checked half way too, so it can't slip past a wing tip) is a
 * hit: it goes, and says who fired it.
 */
export function stepShots(
	shots: readonly Shot[],
	cave: Cave,
	ship: Ship | null,
): { shots: Shot[]; hitBy: number | null } {
	let hitBy: number | null = null;
	const flying: Shot[] = [];
	for (const shot of shots) {
		const moved = {
			...shot,
			x: shot.x + shot.vx * DT,
			y: shot.y + shot.vy * DT,
			vy: shot.straight ? shot.vy : shot.vy + gravity(cave) * DT,
			life: shot.life - DT,
		};
		if (moved.life <= 0) continue;
		const half = { x: (shot.x + moved.x) / 2, y: (shot.y + moved.y) / 2 };
		// On the ship, measured from it the short way round, so a hit across a join counts.
		const hits = (p: Point) => {
			if (!ship) return false;
			const { dx, dy } = apart(cave, ship, p);
			return onShip(ship, ship.x + dx, ship.y + dy);
		};
		if (hitBy === null && ship && ship.state !== 'crashed' && (hits(half) || hits(moved))) {
			hitBy = shot.from;
			continue;
		}
		if (cellAt(cave, Math.round(moved.x), Math.round(moved.y)) !== AIR) continue;
		flying.push(inside(cave, moved));
	}
	return { shots: flying, hitBy };
}

interface Score {
	kills: number;
	deaths: number;
}

/**
 * The score, from every player's list of who downed them (0: a crash). A kill counts for whoever
 * fired the shot; a death for whoever was downed, however.
 */
export function scoreOf(downs: ReadonlyMap<number, readonly number[]>): Map<number, Score> {
	const score = new Map<number, Score>();
	const of = (id: number) => {
		let s = score.get(id);
		if (!s) {
			s = { kills: 0, deaths: 0 };
			score.set(id, s);
		}
		return s;
	};
	for (const [victim, by] of downs) {
		of(victim).deaths += by.length;
		for (const killer of by) if (killer !== 0 && killer !== victim) of(killer).kills++;
	}
	return score;
}

/**
 * Players, best first: the most kills, then whoever came to the room first (the smaller
 * number). The one order for the top of the screen, the winner and the score table.
 */
export function ranked(score: ReadonlyMap<number, Score>, ids: Iterable<number>): number[] {
	const kills = (id: number) => score.get(id)?.kills ?? 0;
	return [...ids].sort((a, b) => kills(b) - kills(a) || a - b);
}

/** Whoever is first (see `ranked`) once they have FIRST_TO kills; nobody yet is null. */
export function winnerOf(score: ReadonlyMap<number, Score>, firstTo = FIRST_TO): number | null {
	const [top] = ranked(score, score.keys());
	return top !== undefined && (score.get(top)?.kills ?? 0) >= firstTo ? top : null;
}
