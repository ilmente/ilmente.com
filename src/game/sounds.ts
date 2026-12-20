// Thrust Issues' sound effects: which ones a step of the game makes, and how each one goes, on
// the games' chip (chip.ts). See docs/adr/0009-game-gravity-flyer.md ("Sound effects")
import { beep, type Drone, drone, hiss, note, run, soon, whoosh } from './chip';
import type { Package } from './packages';
import { type Race, TURRET } from './race';
import { PHYSICS, type Ship, step } from './ship';

/** Notes written out, as `B5/0.06 E6/0.22`: each a name and how many seconds it lasts. */
const tune = (written: string) =>
	written.split(' ').map((one) => {
		const [name = '', time] = one.split('/');
		return [note(name), Number(time)] as const;
	});

/**
 * The engine (the owner's pick of three, 2026-12-20: "Jet"): two soft noises, a bright one over
 * a rumble, each opening up from `from` to `to` Hz as the push builds.
 */
const JET = [
	{ from: 600, to: 1500, volume: 0.35 },
	{ from: 140, to: 220, volume: 1.2 },
] as const;

/** Seconds of push before the engine sounds as open as it gets: the spool, then the surge. */
const OPEN = 1.3;

/** How far the engine has opened up, 0 to 1; `null` while it is off. */
export const pushOf = (ship: Ship): number | null =>
	ship.thrusting && ship.state !== 'crashed' ? Math.min(1, ship.pushed / OPEN) : null;

/**
 * The engine's sound, kept for as long as the game is on screen: `push` says how far it has
 * opened up at each drawing (`pushOf`), or `null` to have it quiet.
 */
export function engine() {
	let voices: Drone[] | null = null;
	return {
		push(open: number | null) {
			// The chip is only there after the first key or tap.
			if (!voices) {
				if (open === null) return;
				const made = JET.map(drone);
				if (made.some((voice) => !voice)) return;
				voices = made as Drone[];
			}
			JET.forEach(({ from, to, volume }, i) => {
				voices?.[i]?.set(open === null ? 0 : volume, from * (to / from) ** (open ?? 0));
			});
		},
		stop() {
			for (const voice of voices ?? []) voice.stop();
			voices = null;
		},
	};
}

const thud = (at: number, volume = 0.4) =>
	beep(at, { wave: 'triangle', from: 140, to: 70, time: 0.08, volume, hold: true });

/** A ship going down (the owner's pick of three, 2026-12-20: "Zap"). */
const zap = (at: number, volume = 1) => {
	beep(at, { wave: 0.25, from: 520, to: 45, time: 0.45, volume: 0.16 * volume });
	hiss(at, { from: 1, to: 0.15, time: 0.3, volume: 0.16 * volume });
};

/** The gates' notes, one higher for each gate passed; past the last, they start again an octave up. */
const SCALE = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6'];

/** One chirp per package, each on its own note. */
const CHIRPS: Record<Package, string> = { spiral: 'E5', therapy: 'G5', reverse: 'A5', beam: 'B5' };

const arpeggio = (at: number) =>
	run(at, 0.25, tune('C5/0.07 E5/0.07 G5/0.07 C6/0.07 E6/0.3'), 0.16);

/** How each one goes, starting at `at` on the chip's clock. */
export const EFFECTS = {
	// Flying.
	/** The push held, for two seconds, as it is heard on the dev page: in the game it is `engine`. */
	thrust: (at: number) => {
		for (const { from, to, volume } of JET)
			whoosh(at, { from, to, time: 2, volume, attack: 0.2, release: 0.3 });
	},
	/** One step of a turn. */
	turn: (at: number) => {
		beep(at, { wave: 0.125, from: 1200, time: 0.012, volume: 0.05, hold: true });
	},
	/** Fuel low: two tones, each time the gauge goes down past a mark (`LOW`). */
	fuelLow: (at: number) => {
		run(at, 0.5, tune('A5/0.07 E5/0.09'), 0.12);
	},
	/** Fuel out: the engine coughs and stops. */
	fuelOut: (at: number) => {
		hiss(at, { from: 0.12, to: 0.08, time: 0.09, volume: 0.16 });
		hiss(at + 0.14, { from: 0.1, to: 0.06, time: 0.08, volume: 0.14 });
		hiss(at + 0.3, { from: 0.08, to: 0.03, time: 0.25, volume: 0.14 });
		beep(at + 0.3, { wave: 'triangle', from: 110, to: 40, time: 0.3, volume: 0.3 });
	},
	/** A soft landing on a pad. */
	land: (at: number) => {
		thud(at);
		hiss(at, { from: 0.2, time: 0.04, volume: 0.08 });
	},
	/** Refuelling: a blip for each tenth of the tank, higher as it fills (`full` from 0 to 1). */
	refuel: (at: number, full = 0.5) => {
		beep(at, {
			wave: 0.25,
			from: 392 * 2 ** ((full * 10) / 12),
			time: 0.03,
			volume: 0.08,
			hold: true,
		});
	},
	/** Take-off: the clock starts. */
	takeOff: (at: number) => {
		hiss(at, { from: 0.15, to: 0.6, time: 0.25, volume: 0.14, swell: true });
	},
	/** A crash. */
	crash: (at: number) => zap(at),
	/** Back on the pad after a crash (the owner's pick of three, 2026-12-20: "Chime"). */
	back: (at: number) => {
		run(at, 'triangle', tune('E5/0.08 B5/0.22'), 0.3);
	},

	// Racing.
	/** Gate number `passed` (from 0) gone through. */
	gate: (at: number, passed = 0) => {
		const name = SCALE[passed % SCALE.length] ?? 'C5';
		const pitch = note(name) * 2 ** Math.floor(passed / SCALE.length);
		run(
			at,
			0.5,
			[
				[pitch, 0.05],
				[pitch * 2, 0.12],
			],
			0.14,
		);
	},
	/** The last gate: the cave is finished. */
	finish: (at: number) => {
		arpeggio(at);
	},
	/** Finished, with a new best time. */
	best: (at: number) => {
		run(arpeggio(at), 0.125, tune('G6/0.08 C7/0.35'), 0.16);
	},
	/** The next cave opens, `after` seconds from now: once the finish has been heard. */
	unlock: (at: number, after = 0) => {
		beep(at + after, { wave: 0.125, from: 2000, time: 0.015, volume: 0.1, hold: true });
		run(at + after + 0.06, 'triangle', tune('E6/0.05 A6/0.12'), 0.3);
	},

	// Shooting.
	/** The ship fires. */
	fire: (at: number) => {
		beep(at, { wave: 0.25, from: 980, to: 300, time: 0.07, volume: 0.1 });
	},
	/** A bullet on rock. */
	rock: (at: number) => {
		hiss(at, { from: 0.8, time: 0.02, volume: 0.05 });
	},
	/** A switch shot: its door opens. */
	door: (at: number) => {
		thud(at, 0.45);
		hiss(at, { from: 0.15, time: 0.05, volume: 0.1 });
		beep(at + 0.08, { wave: 0.125, from: 70, to: 110, time: 0.35, volume: 0.1, hold: true });
	},
	/** A turret wakes: its warning. */
	turretWakes: (at: number) => {
		for (const t of [0, 0.11])
			beep(at + t, { wave: 0.5, from: note('D#6'), time: 0.06, volume: 0.12, hold: true });
	},
	/** A turret fires. */
	turretFires: (at: number) => {
		beep(at, { wave: 0.5, from: 420, to: 140, time: 0.1, volume: 0.12 });
		hiss(at, { from: 0.3, time: 0.04, volume: 0.08 });
	},
	/** A turret knocked out. */
	turretOut: (at: number) => {
		hiss(at, { from: 0.5, to: 0.1, time: 0.12, volume: 0.2 });
		beep(at, { wave: 'triangle', from: 300, to: 80, time: 0.1, volume: 0.35 });
	},

	// Therapy and cheats.
	/** The bubble off the rock: `speed` from 0 (a crawl) to 1 (flat out). */
	bounce: (at: number, speed = 0.5) => {
		const volume = 0.15 + 0.3 * speed;
		const end = beep(at, { wave: 'triangle', from: 180, to: 420, time: 0.05, volume, hold: true });
		beep(end, { wave: 'triangle', from: 420, to: 260, time: 0.09, volume });
	},
	/** A cheat code switched on, or off again. */
	cheat: (at: number, on = true) => {
		const notes = on ? 'E5/0.06 G#5/0.06 B5/0.06 E6/0.18' : 'E6/0.06 B5/0.06 G#5/0.06 E5/0.18';
		run(at, 0.25, tune(notes), 0.14);
	},

	// Fights.
	/** A package picked up. */
	pickup: (at: number, which: Package = 'spiral') => {
		const pitch = note(CHIRPS[which]);
		run(
			at,
			0.5,
			[
				[pitch, 0.04],
				[pitch * 1.5, 0.04],
				[pitch * 2, 0.14],
			],
			0.14,
		);
	},
	/** Spiral firing: one tick of its stream, the `n`th. */
	spiral: (at: number, n = 0) => {
		beep(at, {
			wave: 0.125,
			from: 1300 + 300 * Math.sin(n * 0.8),
			time: 0.015,
			volume: 0.05,
			hold: true,
		});
	},
	/** Beam firing: a tenth of a second of its buzz, played again for as long as it fires. */
	beam: (at: number) => {
		beep(at, { wave: 0.25, from: 110, time: 0.11, volume: 0.07, hold: true });
		beep(at, { wave: 0.125, from: 113, time: 0.11, volume: 0.07, hold: true });
	},
	/** Reverse: someone has swapped this player's Left and Right. */
	reversed: (at: number) => {
		const end = beep(at, { wave: 0.5, from: 700, to: 200, time: 0.18, volume: 0.14, hold: true });
		beep(end, { wave: 0.5, from: 500, to: 140, time: 0.25, volume: 0.14 });
	},
	/** One of a package's last three seconds. */
	runningOut: (at: number) => {
		beep(at, { wave: 0.5, from: note('A5'), time: 0.04, volume: 0.1, hold: true });
	},
	/** Someone shot down by this player. */
	downed: (at: number) => {
		zap(at, 0.5);
		beep(at + 0.05, { wave: 0.125, from: note('C7'), time: 0.15, volume: 0.12 });
	},
	/** This player shot down. */
	shotDown: (at: number) => {
		hiss(at, { from: 0.4, to: 0.03, time: 0.8, volume: 0.3 });
		beep(at, { wave: 'triangle', from: 150, to: 30, time: 0.6, volume: 0.45 });
	},
	/** Someone wins the fight. */
	wins: (at: number) => {
		run(at, 0.5, tune('G4/0.09 C5/0.09 E5/0.09 G5/0.2 E5/0.09 G5/0.45'), 0.16);
		run(at, 'triangle', tune('C3/0.47 C3/0.54'), 0.35);
	},
	/** A player comes into the lobby, or leaves it. */
	lobby: (at: number, joins = true) => {
		run(at, 'triangle', tune(joins ? 'C5/0.06 G5/0.12' : 'G5/0.06 C5/0.12'), 0.35);
	},
	/** A round starts. */
	round: (at: number) => {
		for (const t of [0, 0.4, 0.8])
			beep(at + t, { wave: 0.5, from: note('A4'), time: 0.12, volume: 0.14, hold: true });
		beep(at + 1.2, { wave: 0.5, from: note('A5'), time: 0.4, volume: 0.14 });
	},

	// Menus.
	/** Up or down in a menu. */
	move: (at: number) => {
		beep(at, { wave: 0.25, from: 880, time: 0.02, volume: 0.06, hold: true });
	},
	/** An item chosen. */
	choose: (at: number) => {
		run(at, 0.5, tune('A5/0.04 E6/0.09'), 0.1);
	},
	/** Back. */
	leave: (at: number) => {
		run(at, 0.5, tune('E5/0.04 A4/0.09'), 0.1);
	},
	/** A cave that is still locked. */
	locked: (at: number) => {
		beep(at, { wave: 0.5, from: 90, time: 0.07, volume: 0.14, hold: true });
		beep(at + 0.11, { wave: 0.5, from: 90, time: 0.12, volume: 0.14, hold: true });
	},
} as const;

type Effects = typeof EFFECTS;
/** What an effect takes besides when it starts. */
type Rest<K extends keyof Effects> = Parameters<Effects[K]> extends [number, ...infer R] ? R : [];

/** A sound and what it takes: `['gate', 2]`, `['crash']`. */
export type Sound = { [K in keyof Effects]: [K, ...Rest<K>] }[keyof Effects];

/** Plays one, now. Nothing happens while the sound is off, or before the first key or tap. */
export function play<K extends keyof Effects>(what: K, ...rest: Rest<K>) {
	const at = soon();
	if (at === null) return;
	(EFFECTS[what] as (at: number, ...rest: unknown[]) => void)(at, ...rest);
}

/** Plays them all, now. */
export function sound(sounds: readonly Sound[]) {
	for (const [what, ...rest] of sounds) play(what, ...(rest as Rest<typeof what>));
}

/** Fuel low: the warning sounds each time the gauge goes down past one of these (of 100). */
export const LOW = [25, 20, 16, 12.5, 9.5, 7, 5, 3.5, 2, 1];

/** A bounce is heard only this long after the last one, in seconds: sliding along a wall is quiet. */
const APART = 0.15;

const count = (list: readonly boolean[]) => list.filter(Boolean).length;

/**
 * What one step of a race or a fight sounded like: `before` and `after` are the two sides of an
 * `advance`. The game itself knows nothing of sound; this reads it off what changed. The finish
 * is not here: the window knows whether the time is a best one.
 */
export function heard(before: Race, after: Race): Sound[] {
	if (before === after || before.finished) return [];
	const sounds: Sound[] = [];
	const was = before.ship;
	const ship = after.ship;

	if (was.state === 'crashed') {
		if (ship.state !== 'crashed') sounds.push(['back']);
	} else if (ship.state === 'crashed') sounds.push(['crash']);
	else {
		if (step(ship) !== step(was)) sounds.push(['turn']);
		if (!before.started && after.started) sounds.push(['takeOff']);
		if (was.state === 'flying' && ship.state === 'landed') sounds.push(['land']);
		// On a pad the tank fills: a blip for each tenth.
		if (ship.state === 'landed' && Math.floor(ship.fuel / 10) > Math.floor(was.fuel / 10))
			sounds.push(['refuel', ship.fuel / PHYSICS.fuel]);
		if (was.fuel > 0 && ship.fuel === 0) sounds.push(['fuelOut']);
		else if (LOW.some((mark) => was.fuel > mark && ship.fuel <= mark)) sounds.push(['fuelLow']);
		// The bubble off the rock: `bumped` starts again from 0 at each bounce.
		if (ship.bumped === 0 && was.bumped > APART)
			sounds.push(['bounce', Math.min(1, Math.hypot(was.vx, was.vy) / 225)]);
		if (after.passed > before.passed && !after.finished) sounds.push(['gate', before.passed]);
	}

	const fired = after.reload > before.reload;
	if (fired) sounds.push(['fire']);
	const doors = count(after.open) - count(before.open);
	const turrets = count(before.alive) - count(after.alive);
	if (doors > 0) sounds.push(['door']);
	if (turrets > 0) sounds.push(['turretOut']);
	// A bullet that went without fading, and not into a switch or a turret, went into rock.
	const faded = before.bullets.filter((b) => b.life - 1 / 60 <= 0).length;
	const gone = before.bullets.length + (fired ? 1 : 0) - faded - after.bullets.length;
	if (gone > doors + turrets) sounds.push(['rock']);

	// A turret asleep waits at TURRET.first; one that has just fired starts again from TURRET.every.
	after.aim.forEach((aim, i) => {
		const waited = before.aim[i] ?? TURRET.first;
		if (waited === TURRET.first && aim < TURRET.first) sounds.push(['turretWakes']);
		else if (aim === TURRET.every && waited < aim) sounds.push(['turretFires']);
	});

	// Each sound once a step, however many turrets or bullets made it.
	return sounds.filter((one, i) => sounds.findIndex((other) => other[0] === one[0]) === i);
}
