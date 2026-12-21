import { describe, expect, it } from 'vitest';
import { copy } from '../../content/copy';
import { center } from '../../ui/iconArt';
import { icons } from '../../ui/icons';
import { DT, formatTime } from '../frame';
import { AIR, buildCave, type CaveMap, cellAt, crosses, PAD, ROCK } from './cave';
import { ADDRESS, CODES, typeKey } from './cheats';
import { advance, startRace } from './race';
import {
	BUBBLE,
	FEELS,
	fly,
	HANDLING,
	type Input,
	PHYSICS,
	parked,
	type Ship,
	STEPS,
	sprites,
	step,
	touching,
} from './ship';
import { isUnlocked, tracks } from './tracks';

const box: CaveMap = {
	theme: 'bedrock',
	tile: 16,
	tiles: [
		'##########',
		'#........#',
		'#........#',
		'#........#',
		'#........#',
		'#........#',
		'#........#',
		'##########',
	],
	gates: [
		{ x: 4, y: 3, vertical: true },
		{ x: 6, y: 3, vertical: true },
	],
	pads: [{ x: 2, y: 6, width: 2 }],
};
const cave = buildCave(box);

const none: Input = { thrust: false, left: false, right: false, fire: false };
const hold = (keys: Partial<Input>): Input => ({ ...none, ...keys });
const flying = (patch: Partial<Ship>): Ship => ({
	...parked(80, 50),
	state: 'flying',
	padY: null,
	...patch,
});
const run = (ship: Ship, input: Input, seconds: number) => {
	let s = ship;
	for (let t = 0; t < seconds / DT; t++) s = fly(s, input, cave);
	return s;
};

describe('cave', () => {
	it('is rock at the border and outside, air in the middle', () => {
		expect(cellAt(cave, 2, 2)).toBe(ROCK);
		expect(cellAt(cave, -5, 40)).toBe(ROCK);
		expect(cellAt(cave, 80, 60)).toBe(AIR);
	});

	it('levels a pad with clear air above it', () => {
		const pad = cave.pads[0];
		if (!pad) throw new Error('no pad');
		for (let x = pad.x0; x <= pad.x1; x++) {
			expect(cellAt(cave, x, pad.y)).toBe(PAD);
			expect(cellAt(cave, x, pad.y - 1)).toBe(AIR);
		}
	});

	it('stretches a gate from ceiling to floor', () => {
		const gate = cave.gates[0];
		if (!gate) throw new Error('no gate');
		expect(gate.a.x).toBe(gate.b.x);
		expect(cellAt(cave, gate.a.x, gate.a.y - 1)).toBe(ROCK);
		expect(cellAt(cave, gate.b.x, gate.b.y + 1)).toBe(ROCK);
		expect(crosses(gate, { x: gate.a.x - 2, y: 60 }, { x: gate.a.x + 2, y: 60 })).toBe(true);
		expect(crosses(gate, { x: gate.a.x - 4, y: 60 }, { x: gate.a.x - 2, y: 60 })).toBe(false);
	});

	it('builds the first cave with every gate and pad in open air', () => {
		const first = tracks[0];
		if (!first) throw new Error('no tracks');
		const race = buildCave(first.map);
		expect(race.gates).toHaveLength(4);
		for (const gate of race.gates)
			expect(Math.hypot(gate.b.x - gate.a.x, gate.b.y - gate.a.y)).toBeGreaterThan(40);
		const start = startRace(race);
		expect(touching(race, start.ship.x, start.ship.y, 0)).toEqual([]);
	});
});

describe('ship', () => {
	it('falls when left alone', () => {
		const ship = run(flying({}), none, 0.5);
		expect(ship.vy).toBeGreaterThan(20);
		expect(ship.y).toBeGreaterThan(50);
	});

	it('pushes the way its nose points', () => {
		const up = run(flying({}), hold({ thrust: true }), 0.4);
		expect(up.vy).toBeLessThan(0);
		const right = run(flying({ angle: Math.PI / 2 }), hold({ thrust: true }), 0.4);
		expect(right.vx).toBeGreaterThan(20);
		expect(up.fuel).toBeLessThan(PHYSICS.fuel);
	});

	it('spools up: a tap is a soft push, a hold reaches full power', () => {
		expect(run(flying({}), hold({ thrust: true }), DT).power).toBeLessThan(0.5);
		expect(run(flying({}), hold({ thrust: true }), HANDLING.spool + 0.05).power).toBe(1);
		expect(run(flying({}), none, DT).power).toBe(0);
	});

	it('turns one step on a tap, and on from there when held, slowly at first', () => {
		expect(step(run(flying({}), hold({ right: true }), DT))).toBe(1);
		expect(step(run(flying({}), hold({ left: true }), DT))).toBe(STEPS - 1);
		// Held for a moment, it is still on the first step: taps stay exact.
		expect(step(run(flying({}), hold({ right: true }), HANDLING.tap))).toBe(1);
		const held = run(flying({}), hold({ right: true }), 0.5);
		expect(step(held)).toBeGreaterThan(2);
		expect(held.angle).toBeLessThan(HANDLING.turn * 0.5);
	});

	it("doesn't turn until it is clear of the pad it took off from, so it can't tip into it", () => {
		const first = tracks[0];
		if (!first) throw new Error('no first cave');
		const cave = buildCave(first.map);
		const pad = startRace(cave).ship;
		let ship = pad;
		const keys = { ...hold({ thrust: true, right: true }) };
		let turnedAt: number | null = null;
		for (let i = 0; i < 120 && turnedAt === null; i++) {
			ship = fly(ship, keys, cave);
			expect(ship.state).not.toBe('crashed');
			if (step(ship) !== 0) turnedAt = Math.abs(pad.y - ship.y);
		}
		expect(turnedAt).not.toBeNull();
		expect(turnedAt).toBeGreaterThanOrEqual(HANDLING.clear);
	});

	it('lets go of a slide when slow, keeps most of it when fast', () => {
		// Nose up and pushing, while sliding right.
		const slow = run(flying({ vx: 60 }), hold({ thrust: true }), 0.4);
		expect(Math.abs(slow.vx)).toBeLessThan(30);
		const fast = run(flying({ vx: 200 }), hold({ thrust: true }), 0.1);
		expect(fast.vx).toBeGreaterThan(150);
	});

	it('never lets grip hold the ship up: pushing sideways, it still falls', () => {
		const sideways = run(flying({ angle: Math.PI / 2 }), hold({ thrust: true }), 0.4);
		expect(sideways.vy).toBeGreaterThan(10);
	});

	it('never goes past its top speed', () => {
		const top = HANDLING.top * FEELS[cave.physics.feel].top;
		const ship = run(flying({ vx: 600 }), none, DT);
		expect(Math.hypot(ship.vx, ship.vy)).toBeLessThanOrEqual(top + 0.001);
	});

	it('does nothing but refuel while parked', () => {
		const ship = { ...startRace(cave).ship, fuel: 10 };
		const after = run(ship, none, 1);
		expect(after.state).toBe('landed');
		expect(after.y).toBe(ship.y);
		expect(after.fuel).toBeGreaterThan(50);
	});

	it('lands softly on a pad, and crashes when too fast or tilted', () => {
		const pad = startRace(cave).ship;
		const above = { x: pad.x, y: pad.y - 3, state: 'flying' as const };
		expect(run(flying({ ...above, vy: 30 }), none, 0.3).state).toBe('landed');
		expect(run(flying({ ...above, vy: 200 }), none, 0.3).state).toBe('crashed');
		expect(run(flying({ ...above, vy: 30, angle: Math.PI / 4 }), none, 0.3).state).toBe('crashed');
	});

	it('crashes into rock', () => {
		expect(run(flying({ x: 40, vx: -150 }), none, 1).state).toBe('crashed');
	});
});

describe('race', () => {
	const across = (gateIndex: number): Ship => {
		const gate = cave.gates[gateIndex];
		if (!gate) throw new Error('no gate');
		return flying({ x: gate.a.x - 1, y: 60, vx: 150 });
	};

	it('counts gates only in order, and finishes after the last', () => {
		const race = startRace(cave);
		const wrong = advance({ ...race, started: true, ship: across(1) }, none, cave);
		expect(wrong.passed).toBe(0);
		const first = advance({ ...race, started: true, ship: across(0) }, none, cave);
		expect(first.passed).toBe(1);
		const done = advance({ ...first, ship: across(1) }, none, cave);
		expect(done.passed).toBe(2);
		expect(done.finished).toBe(true);
	});

	it('starts the clock at take-off, and brings a crashed ship back to its pad', () => {
		let race = startRace(cave);
		race = advance(race, none, cave);
		expect(race.time).toBe(0);
		race = advance(race, hold({ thrust: true }), cave);
		expect(race.started).toBe(true);
		race = advance({ ...race, ship: flying({ x: 40, vx: -600 }) }, none, cave);
		for (let t = 0; t < 2 / DT; t++) race = advance(race, none, cave);
		expect(race.ship.state).toBe('landed');
		expect(race.time).toBeGreaterThan(1.5);
	});

	it('fires bullets that fall and burst on rock', () => {
		let race = advance(startRace(cave), hold({ fire: true }), cave);
		expect(race.bullets).toHaveLength(1);
		for (let t = 0; t < 1 / DT; t++) race = advance(race, none, cave);
		expect(race.bullets).toHaveLength(0);
	});
});

it('formats race times', () => {
	expect(formatTime(0)).toBe('0:00.0');
	expect(formatTime(83.46)).toBe('1:23.4');
});

it('uses the same ship for the desktop icon, with a flame', () => {
	const rows = Array.from({ length: 16 }, () => Array<string>(16).fill('.'));
	const char = { body: 'g', cockpit: 'a', edge: 'k' } as const;
	for (const p of sprites[0] ?? []) {
		const row = rows[p.dy + 8];
		if (row) row[p.dx + 8] = char[p.part];
	}
	// Everything that isn't flame is the game's sprite, unchanged (the flame moves it up a little).
	const flame = /[wiyf]/;
	const trim = (block: readonly string[]) => block.filter((row) => /[^.]/.test(row));
	const icon = icons.ship.map((row) => row.replace(/[wiyf]/g, '.'));
	expect(trim(icon)).toEqual(trim(center(rows.map((row) => row.join('')))));
	expect(icons.ship.some((row) => flame.test(row))).toBe(true);
});

it('unlocks each cave once the one before it is finished', () => {
	const [first, second] = tracks;
	if (!first || !second) throw new Error('no tracks');
	expect(isUnlocked(0, {})).toBe(true);
	expect(isUnlocked(1, {})).toBe(false);
	expect(isUnlocked(1, { [first.id]: 40 })).toBe(true);
	expect(isUnlocked(2, { [first.id]: 40 })).toBe(false);
	expect(isUnlocked(2, { [second.id]: 50 })).toBe(true);
	// `?open` opens them all.
	expect(isUnlocked(tracks.length - 1, {}, true)).toBe(true);
	// Finished in therapy: no time, but the next one opens all the same.
	expect(isUnlocked(1, {}, false, [first.id])).toBe(true);
	expect(isUnlocked(2, {}, false, [first.id])).toBe(false);
});

describe('doors and turrets', () => {
	const range: CaveMap = {
		theme: 'bedrock',
		tile: 16,
		tiles: [
			'############',
			'#..........#',
			'#..........#',
			'#..........#',
			'#..........#',
			'#..........#',
			'#..........#',
			'############',
		],
		gates: [],
		pads: [{ x: 6, y: 6, width: 2 }],
		doors: [{ x: 3, y: 3, vertical: true, button: { x: 2, y: 3, side: 'ceiling' } }],
		turrets: [{ x: 9, y: 6, side: 'floor' }],
	};
	const cave = buildCave(range);
	const door = cave.doors[0];
	const gun = cave.turrets[0];
	if (!door || !gun) throw new Error('nothing built');

	it('stops the ship at a closed door, and lets it through an open one', () => {
		const towards = flying({ x: door.a.x - 14, y: 60, vx: 150 });
		const run = (open: boolean) => {
			let race = { ...startRace(cave), started: true, open: [open], ship: towards };
			for (let t = 0; t < 0.25 / DT; t++) race = advance(race, none, cave);
			return race.ship.state;
		};
		expect(run(false)).toBe('crashed');
		expect(run(true)).toBe('flying');
	});

	it('opens the door when its switch is shot', () => {
		const x = (door.button.x0 + door.button.x1) / 2;
		const shot = { x, y: door.button.y1 + 6, vx: 0, vy: -150, life: 1 };
		let race = { ...startRace(cave), bullets: [shot] };
		for (let t = 0; t < 10; t++) race = advance(race, none, cave);
		expect(race.open).toEqual([true]);
		expect(race.bullets).toHaveLength(0);
	});

	it('knocks out a turret with one shot', () => {
		const shot = { x: gun.body.x0 - 3, y: gun.body.y1 - 1, vx: 150, vy: 0, life: 1 };
		let race = { ...startRace(cave), bullets: [shot] };
		for (let t = 0; t < 10; t++) race = advance(race, none, cave);
		expect(race.alive).toEqual([false]);
	});

	it('holds fire until the race starts, then shoots a ship in sight', () => {
		let waiting = startRace(cave);
		for (let t = 0; t < 2 / DT; t++) waiting = advance(waiting, none, cave);
		expect(waiting.shots).toHaveLength(0);

		let race = { ...startRace(cave), started: true };
		let hit = false;
		for (let t = 0; t < 3 / DT && !hit; t++) {
			race = advance(race, none, cave);
			hit = race.ship.state === 'crashed';
		}
		expect(hit).toBe(true);
	});

	it('in god mode, holds its course through turret fire', () => {
		let race = { ...startRace(cave), started: true };
		let shot = false;
		for (let t = 0; t < 3 / DT; t++) {
			race = advance(race, none, cave, true);
			shot ||= race.shots.length > 0;
			expect(race.ship.state).not.toBe('crashed');
		}
		expect(shot).toBe(true);
	});

	it("can't see through a closed door", () => {
		const behind = flying({ x: door.a.x - 20, y: gun.muzzle.y - 4, vx: 0, vy: 0 });
		let race = { ...startRace(cave), started: true, ship: behind };
		for (let t = 0; t < 1.5 / DT; t++) race = advance({ ...race, ship: { ...behind } }, none, cave);
		expect(race.shots).toHaveLength(0);
	});
});

describe('upside down', () => {
	const flipped: CaveMap = {
		theme: 'bedrock',
		tile: 16,
		physics: { gravity: -1 },
		tiles: box.tiles,
		gates: [],
		pads: [{ x: 4, y: 1, width: 2, ceiling: true }],
	};
	const cave = buildCave(flipped);
	const start = startRace(cave).ship;

	it('parks the ship nose down under a ceiling pad', () => {
		expect(step(start)).toBe(STEPS / 2);
		expect(touching(cave, start.x, start.y, step(start))).toEqual([]);
		expect(touching(cave, start.x, start.y - 1, step(start)).length).toBeGreaterThan(0);
	});

	it('falls up, and pushes down when nose down', () => {
		const free: Ship = { ...start, y: start.y + 40, state: 'flying' };
		const runHere = (input: Input, seconds: number) => {
			let s = free;
			for (let t = 0; t < seconds / DT; t++) s = fly(s, input, cave);
			return s;
		};
		expect(runHere(none, 0.3).vy).toBeLessThan(0);
		expect(runHere(hold({ thrust: true }), 0.4).vy).toBeGreaterThan(0);
	});

	it('lands softly upwards on a ceiling pad, and crashes when too fast', () => {
		const below = { ...start, y: start.y + 3, state: 'flying' as const };
		const flyUp = (vy: number) => {
			let s: Ship = { ...below, vy: -vy };
			for (let t = 0; t < 0.3 / DT; t++) s = fly(s, none, cave);
			return s.state;
		};
		expect(flyUp(30)).toBe('landed');
		expect(flyUp(200)).toBe('crashed');
	});
});

describe('cheat codes', () => {
	const typeAll = (text: string) => {
		let typed = '';
		const found: string[] = [];
		for (const key of text) {
			const next = typeKey(typed, key);
			typed = next.typed;
			if (next.cheat) found.push(next.cheat);
		}
		return found;
	};

	it('spots a code typed in a row, in any case, among other keys', () => {
		expect(typeAll(CODES.god)).toEqual(['god']);
		expect(typeAll(`xx${CODES.open.toLowerCase()}`)).toEqual(['open']);
		expect(typeAll(`${CODES.god}${CODES.god}`)).toEqual(['god', 'god']);
		expect(typeAll(CODES.god.slice(0, -1))).toEqual([]);
	});

	it('gives every cheat a word to type, a name in the address, and a line in Documents', () => {
		const cheats = Object.keys(CODES).sort();
		expect(Object.keys(ADDRESS).sort()).toEqual(cheats);
		expect(Object.keys(copy.cheatCodes.thrustIssues.cheats).sort()).toEqual(cheats);
		// Each name in the address is its own, and none is a room's.
		const names = Object.values(ADDRESS);
		expect(new Set(names).size).toBe(names.length);
		expect(names).not.toContain('room');
	});

	it('lets a letter that starts no code through, for the menus', () => {
		// S moves a menu down: alone, it is not the start of a code.
		expect(typeKey('', 'S')).toEqual({ typed: '', used: false });
		expect(typeKey('THE', 'R')).toEqual({ typed: 'THER', used: true });
	});

	it('only counts letters', () => {
		expect(typeKey('TRUST', 'Enter')).toEqual({ typed: 'TRUST', used: false });
		expect(typeKey('TRUST', '1')).toEqual({ typed: 'TRUST', used: false });
	});

	it('in god mode, bounces off rock instead of blowing up', () => {
		// Flying left, fast, into the wall.
		let ship = flying({ x: 40, vx: -150 });
		let bounced = false;
		for (let t = 0; t < 1 / DT; t++) {
			ship = fly(ship, none, cave, [], true);
			expect(ship.state).not.toBe('crashed');
			expect(touching(cave, ship.x, ship.y, step(ship))).toEqual([]);
			bounced ||= ship.vx > 0;
		}
		expect(bounced).toBe(true);
	});

	const godRun = (ship: Ship, input: Input, seconds: number, check?: (s: Ship) => void) => {
		let s = ship;
		for (let t = 0; t < seconds / DT; t++) {
			s = fly(s, input, cave, [], true);
			check?.(s);
		}
		return s;
	};
	const clear = (s: Ship) => {
		expect(s.state).not.toBe('crashed');
		expect(touching(cave, s.x, s.y, step(s))).toEqual([]);
	};

	it('in god mode, the bubble holds every pixel of the ship at every angle', () => {
		for (const sprite of sprites)
			for (const p of sprite) expect(BUBBLE.some((b) => b.dx === p.dx && b.dy === p.dy)).toBe(true);
	});

	it('in god mode, can always turn, even wedged in a corner nose first', () => {
		// Pushed into the bottom-left corner, lying on its side, nose into the wall.
		let ship = godRun(
			flying({ x: 30, y: 100, angle: -Math.PI / 2 }),
			hold({ thrust: true }),
			2,
			clear,
		);
		expect(ship.x).toBeLessThan(30);
		// Round and round, through every step, without ever touching the rock.
		const steps = new Set<number>();
		ship = godRun(ship, hold({ thrust: true, right: true }), 1.5, (s) => {
			clear(s);
			steps.add(step(s));
		});
		ship = godRun(ship, hold({ right: true }), 1.5, (s) => {
			clear(s);
			steps.add(step(s));
		});
		expect(steps.size).toBe(STEPS);
		// Then up and away.
		ship = godRun({ ...ship, angle: 0, fuel: PHYSICS.fuel }, hold({ thrust: true }), 1, clear);
		expect(ship.y).toBeLessThan(80);
	});

	it('in god mode, comes off rock a little even when crawling into it', () => {
		// Up against the left wall, then crawling into it.
		let ship = flying({ x: 40, vx: -150 });
		while (ship.vx < 0) ship = fly(ship, none, cave, [], true);
		ship = { ...ship, vx: -2, vy: 0 };
		let off = 0;
		for (let t = 0; t < 2 / DT; t++) {
			ship = fly(ship, none, cave, [], true);
			off = Math.max(off, ship.vx);
		}
		expect(off).toBeGreaterThanOrEqual(10);
	});

	it('in god mode, never runs out of fuel; with Therapy, the package, it burns as ever', () => {
		const burn = (god: boolean, endless = god) => {
			let race = startRace(cave);
			for (let t = 0; t < 3 / DT; t++)
				race = advance(race, hold({ thrust: true }), cave, god, endless);
			return race.ship.fuel;
		};
		expect(burn(true)).toBe(PHYSICS.fuel);
		expect(burn(false)).toBeLessThan(PHYSICS.fuel);
		expect(burn(true, false)).toBeLessThan(PHYSICS.fuel);
	});

	it('in god mode, knows when the shield last bounced, for the ripple', () => {
		let ship = flying({ x: 40, vx: -150 });
		while (ship.vx < 0) ship = fly(ship, none, cave, [], true);
		expect(ship.bumped).toBe(0);
		ship = fly(ship, none, cave, [], true);
		expect(ship.bumped).toBeCloseTo(DT);
	});

	it('in god mode, lands softly on its bubble and takes off again', () => {
		const pad = startRace(cave).ship;
		const landed = godRun(flying({ x: pad.x, y: pad.y - 8, vy: 30 }), none, 0.5, clear);
		expect(landed.state).toBe('landed');
		// From the pad as parked without the bubble, too: it pushes out of the pad.
		const off = godRun(pad, hold({ thrust: true }), 0.5, clear);
		expect(off.state).toBe('flying');
		expect(off.y).toBeLessThan(pad.y - 10);
	});
});
