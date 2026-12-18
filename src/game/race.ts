// A race: fly through the gates in order, as fast as you can. Crashing costs time, not the race.
// See docs/adr/0009-game-gravity-flyer.md
import {
	AIR,
	type Cave,
	cellAt,
	crosses,
	hash,
	inRect,
	inside,
	type Pad,
	type Point,
	type Rect,
} from './cave';
import {
	DT,
	fly,
	gravity,
	type Input,
	nose,
	onShip,
	PHYSICS,
	parked,
	type Ship,
	STEPS,
	touching,
} from './ship';

export interface Bullet {
	x: number;
	y: number;
	vx: number;
	vy: number;
	life: number;
}

/** Bits of ship and rock flying about after a crash or a hit. */
export interface Spark {
	x: number;
	y: number;
	vx: number;
	vy: number;
	life: number;
	colour: number;
}

export interface Race {
	ship: Ship;
	/** The pad the ship comes back to after a crash: the last one it landed on. */
	home: number;
	/** Gates already passed; the next one is `gates[passed]`. */
	passed: number;
	/** Seconds since take-off; the clock starts when the ship first leaves the pad. */
	time: number;
	started: boolean;
	finished: boolean;
	/** Seconds left before a crashed ship comes back. */
	respawn: number;
	reload: number;
	bullets: Bullet[];
	sparks: Spark[];
	/** Which doors have had their switch shot. They stay open after a crash. */
	open: boolean[];
	/** Which turrets are still shooting. Shot ones stay shot. */
	alive: boolean[];
	/** Seconds before each turret fires again. */
	aim: number[];
	/** Turret shots: they fly straight, they don't fall. */
	shots: Bullet[];
	/** Ticks so far: the seed for anything random, so a race can be replayed in tests. */
	tick: number;
}

/** Seconds before a crashed (or shot down) ship is back on its pad. */
export const RESPAWN = 1.4;

/**
 * Turrets wake up when the ship comes within range and in sight, wait a moment, then fire
 * every so often, straight at the ship.
 */
export const TURRET = { range: 170, speed: 120, first: 1, every: 1.6, life: 2.5 } as const;

/** Things the ship and shots bump into besides rock: closed doors, switches, turrets. */
export const solidOf = (cave: Cave, race: Pick<Race, 'open'>): Rect[] => [
	...cave.doors.filter((_, i) => !race.open[i]).map((door) => door.bar),
	...cave.doors.map((door) => door.button),
	...cave.turrets.map((turret) => turret.body),
];

/** Can a turret see the ship? Nothing but air on the way (closed doors block the view too). */
function inSight(cave: Cave, closed: readonly Rect[], from: Point, to: Point): boolean {
	const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2);
	for (let i = 1; i < steps; i++) {
		const x = Math.round(from.x + ((to.x - from.x) * i) / steps);
		const y = Math.round(from.y + ((to.y - from.y) * i) / steps);
		if (cellAt(cave, x, y) !== AIR || closed.some((r) => inRect(r, x, y))) return false;
	}
	return true;
}

/** Puts a fresh ship on a pad, resting on it: nose up on a floor, nose down under a ceiling. */
function parkOn(cave: Cave, pad: Pad): Ship {
	const dir = pad.ceiling ? -1 : 1;
	const angleStep = pad.ceiling ? STEPS / 2 : 0;
	const x = (pad.x0 + pad.x1) / 2;
	let y = pad.y - 12 * dir;
	for (let k = 0; k < 12 && touching(cave, x, y + dir, angleStep).length === 0; k++) y += dir;
	return parked(x, y, (angleStep * Math.PI * 2) / STEPS);
}

/**
 * A ship parked on a pad of the cave, ready to go: the first pad in a race; in a fight, the
 * player's own (docs/adr/0019), where they also come back after a crash.
 */
export function startRace(cave: Cave, from = 0): Race {
	const home = cave.pads[from] ? from : 0;
	const pad = cave.pads[home];
	if (!pad) throw new Error('A race needs a pad to start from');
	return {
		ship: parkOn(cave, pad),
		home,
		passed: 0,
		time: 0,
		started: false,
		finished: false,
		respawn: 0,
		reload: 0,
		bullets: [],
		sparks: [],
		open: cave.doors.map(() => false),
		alive: cave.turrets.map(() => true),
		aim: cave.turrets.map(() => TURRET.first),
		shots: [],
		tick: 0,
	};
}

const random = (race: Race, n: number) => hash(race.tick, n);

function burst(race: Race, x: number, y: number, count: number, speed: number): Spark[] {
	return Array.from({ length: count }, (_, i) => {
		const angle = random(race, i * 3) * Math.PI * 2;
		const v = speed * (0.3 + random(race, i * 3 + 1) * 0.7);
		return {
			x,
			y,
			vx: Math.cos(angle) * v,
			vy: Math.sin(angle) * v - speed * 0.3,
			life: 0.4 + random(race, i * 3 + 2) * 0.8,
			colour: i % 4,
		};
	});
}

/**
 * In a fight (docs/adr/0019): the ship is shot down by another player's shot. It bursts, and is
 * back on its pad after RESPAWN, as after a crash.
 */
export function shotDown(race: Race): Race {
	if (race.ship.state === 'crashed') return race;
	const down = { ...race, ship: { ...race.ship, state: 'crashed' as const }, respawn: RESPAWN };
	return burstAt(down, race.ship.x, race.ship.y);
}

/** A ship bursting where it was seen: only sparks, nothing else changes. */
export const burstAt = (race: Race, x: number, y: number): Race => ({
	...race,
	sparks: race.sparks.concat(burst(race, x, y, 24, 90)),
});

/** Gravity pulls on everything that flies, sparks and bullets too. */
function moveSparks(sparks: Spark[], cave: Cave): Spark[] {
	return sparks
		.map((s) => ({
			...s,
			x: s.x + s.vx * DT,
			y: s.y + s.vy * DT,
			vy: s.vy + gravity(cave) * DT,
			life: s.life - DT,
		}))
		.filter((s) => s.life > 0 && cellAt(cave, Math.round(s.x), Math.round(s.y)) === AIR);
}

/** One fixed step of the race. With `god` (cheats.ts), nothing can blow the ship up. */
export function advance(race: Race, input: Input, cave: Cave, god = false): Race {
	if (race.finished) return { ...race, sparks: moveSparks(race.sparks, cave), tick: race.tick + 1 };
	const next: Race = { ...race, tick: race.tick + 1 };
	let sparks = moveSparks(race.sparks, cave);

	if (race.ship.state === 'crashed') {
		next.respawn = race.respawn - DT;
		if (next.started) next.time = race.time + DT;
		if (next.respawn <= 0) {
			const pad = cave.pads[race.home] ?? cave.pads[0];
			if (pad) next.ship = parkOn(cave, pad);
		}
	} else {
		const before = race.ship;
		// On a map whose sides join, a ship that flies off one comes back in on the other.
		const flown = inside(cave, fly(before, input, cave, solidOf(cave, race), god));
		// In therapy the tank never empties: with nothing to blow up, an empty one would leave the
		// ship lying where it fell, for good.
		const ship = god ? { ...flown, fuel: PHYSICS.fuel } : flown;
		next.ship = ship;
		if (!race.started && ship.state === 'flying') next.started = true;
		if (next.started) next.time = race.time + DT;
		if (ship.state === 'landed') {
			const pad = cave.pads.findIndex(
				(p) => ship.x >= p.x0 - 8 && ship.x <= p.x1 + 8 && Math.abs(ship.y - p.y) < 16,
			);
			if (pad >= 0) next.home = pad;
		}
		if (ship.state === 'crashed') {
			next.respawn = RESPAWN;
			sparks = sparks.concat(burst(next, ship.x, ship.y, 24, 90));
		}
		const gate = cave.gates[race.passed];
		if (gate && ship.state !== 'crashed' && crosses(gate, before, ship)) {
			next.passed = race.passed + 1;
			next.finished = next.passed === cave.gates.length;
		}
	}

	// Bullets: from the nose, at the ship's speed plus their own, falling like everything else.
	let bullets = race.bullets;
	next.reload = Math.max(0, race.reload - DT);
	if (input.fire && next.reload === 0 && next.ship.state !== 'crashed') {
		const n = nose(next.ship);
		bullets = bullets.concat({
			x: n.x,
			y: n.y,
			vx: next.ship.vx + n.dx * PHYSICS.bullet.speed,
			vy: next.ship.vy + n.dy * PHYSICS.bullet.speed,
			life: PHYSICS.bullet.life,
		});
		next.reload = PHYSICS.bullet.every;
	}
	// Each bullet is checked twice per step, so it can't skip over a switch or a turret.
	const open = [...race.open];
	const alive = [...race.alive];
	const flying: Bullet[] = [];
	for (const b of bullets) {
		const moved = {
			x: b.x + b.vx * DT,
			y: b.y + b.vy * DT,
			vx: b.vx,
			vy: b.vy + gravity(cave) * DT,
			life: b.life - DT,
		};
		if (moved.life <= 0) continue;
		let hit = false;
		for (const t of [0.5, 1]) {
			const x = Math.round(b.x + (moved.x - b.x) * t);
			const y = Math.round(b.y + (moved.y - b.y) * t);
			const turret = cave.turrets.findIndex((tu, i) => alive[i] && inRect(tu.body, x, y));
			const button = cave.doors.findIndex((door) => inRect(door.button, x, y));
			const bar = cave.doors.findIndex((door, i) => !open[i] && inRect(door.bar, x, y));
			if (turret >= 0) {
				alive[turret] = false;
				sparks = sparks.concat(burst(next, x, y, 14, 70));
			} else if (button >= 0) {
				if (!open[button]) sparks = sparks.concat(burst(next, x, y, 6, 50));
				open[button] = true;
			} else if (bar >= 0 || cellAt(cave, x, y) !== AIR) {
				sparks = sparks.concat(burst(next, x, y, 3, 40));
			} else continue;
			hit = true;
			break;
		}
		if (!hit) flying.push(moved);
	}
	next.open = open;
	next.alive = alive;

	// Turrets: wake up when the ship is near and in sight, then fire straight at it.
	const closed = cave.doors.filter((_, i) => !open[i]).map((door) => door.bar);
	const target = next.ship;
	let shots = race.shots;
	next.aim = cave.turrets.map((turret, i) => {
		const reload = race.aim[i] ?? TURRET.first;
		if (!alive[i] || !next.started || target.state === 'crashed') return TURRET.first;
		const { muzzle } = turret;
		const distance = Math.hypot(target.x - muzzle.x, target.y - muzzle.y);
		if (distance > TURRET.range || !inSight(cave, closed, muzzle, target)) return TURRET.first;
		if (reload > 0) return reload - DT;
		shots = shots.concat({
			x: muzzle.x,
			y: muzzle.y,
			vx: ((target.x - muzzle.x) / distance) * TURRET.speed,
			vy: ((target.y - muzzle.y) / distance) * TURRET.speed,
			life: TURRET.life,
		});
		return TURRET.every;
	});
	const coming: Bullet[] = [];
	for (const shot of shots) {
		const moved = {
			...shot,
			x: shot.x + shot.vx * DT,
			y: shot.y + shot.vy * DT,
			life: shot.life - DT,
		};
		const x = Math.round(moved.x);
		const y = Math.round(moved.y);
		if (moved.life <= 0) continue;
		// Checked halfway too, like the ship's bullets, so a shot can't slip past a wing tip.
		const half = { x: Math.round((shot.x + moved.x) / 2), y: Math.round((shot.y + moved.y) / 2) };
		const hits = onShip(next.ship, half.x, half.y) || onShip(next.ship, x, y);
		if (next.ship.state !== 'crashed' && hits && !god) {
			next.ship = { ...next.ship, state: 'crashed' };
			next.respawn = RESPAWN;
			sparks = sparks.concat(burst(next, next.ship.x, next.ship.y, 24, 90));
			continue;
		}
		if (cellAt(cave, x, y) !== AIR || closed.some((r) => inRect(r, x, y))) {
			sparks = sparks.concat(burst(next, x, y, 2, 30));
			continue;
		}
		coming.push(moved);
	}
	next.shots = coming;
	next.bullets = flying.map((b) => inside(cave, b));
	next.sparks = sparks.map((s) => inside(cave, s));
	return next;
}
