import { describe, expect, it } from 'vitest';
import { copy } from '../../content/copy';
import { center } from '../../ui/iconArt';
import { icons } from '../../ui/icons';
import { DT } from '../frame';
import {
	type Actor,
	act,
	beaten,
	bodyOf,
	CHAMBER,
	CLEAR,
	chamberOf,
	crownOf,
	fly,
	gazeOf,
	isBoss,
	isRecruiter,
	PACE,
	QUEUE,
	reachOf,
	type Shot,
	shotBox,
	solidNow,
	spawn,
	stomp,
	takes,
} from './actors';
import {
	AI,
	ANDROID_EYES,
	ANDROID_HOT,
	BE_LEAD,
	CARE,
	COLOURS,
	CTO,
	DEVOPS,
	ENEMY,
	FE_LEAD,
	FORGE,
	HERO,
	IOS,
	LEGAL,
	LINKEDIN,
	MANAGEMENT,
	MARKETING,
	MOKA,
	NOTE,
	NOTE_DONE,
	PEEK,
	PHONE_FACES,
	POINT,
	PRINCIPAL,
	PRODUCT,
	PROMPTER,
	peeking,
	QA,
	type Rect,
	RIDER,
	ROBOT_SIZE,
	robotArm,
	robotBody,
	robotChest,
	robotEyes,
	robotHead,
	SALES,
	SCENERY,
	SENIOR,
} from './art';
import { MAP_SIZE, NAME_SPOTS } from './atlas';
import { BOX, type Hero, heroAt, ICE, type Input, MOVE, move, TALL } from './hero';
import { type Level, type Lift, levelOf, paceAt, type Spot, TILE, tileAt, zoneAt } from './level';
import { filled, LIFT, platformsAt, stopsOf } from './lifts';
import {
	allFixed,
	endsGame,
	type Fixed,
	fixedCount,
	head,
	isFixed,
	isFixedAt,
	MAP_PACE,
	PLACES,
	placeOf,
	ROADS,
	standingAt,
	travel,
	walking,
	whereOn,
	withFixed,
} from './map';
import {
	advance,
	BROKEN,
	boardStop,
	CHASE,
	CLOCK,
	CONNECTIONS,
	canResume,
	droppedAt,
	guarded,
	handOf,
	okReady,
	type Play,
	pieceAt,
	pressOk,
	RULES,
	readBack,
	readOn,
	resume,
	score,
	startOn,
	startPlay,
	total,
} from './play';
import { drawActor } from './render';
import { level1, level3, levels } from './rooms';

import { widthOf, write } from './tiny';

const none: Input = { left: false, right: false, jump: false, down: false };
const right: Input = { ...none, right: true };

/** A flat floor, a wall on the right, a note three tiles up and a pit. */
const room = levelOf({
	id: 'test',
	rows: [
		'..............',
		'....?.........',
		'..............',
		'.........=....',
		'.@...o...=..F.',
		'#######..#####',
	],
});

const run = (hero: Hero, input: Input, seconds: number, level: Level = room) => {
	let h = hero;
	for (let t = 0; t < seconds; t += DT) h = move(h, input, level).hero;
	return h;
};

const start = () => heroAt(room.start.x, room.start.y);

describe('art', () => {
	it('draws every sprite 16 pixels wide and 16 tall, but iOS, Android and the Nokia', () => {
		const sprites = [POINT, NOTE, NOTE_DONE, LINKEDIN, MOKA, ...Object.values(PHONE_FACES)];
		const { ios, android, nokia, ...enemies } = ENEMY;
		for (const rows of [...Object.values(HERO), ...Object.values(enemies), ...sprites]) {
			expect(rows).toHaveLength(16);
			for (const row of rows) expect(row).toHaveLength(16);
		}
	});

	it('draws iOS and Android a size up: 20×20 and 18×20, standing on the floor as anyone does', () => {
		const size = (rows: readonly string[]) => [rows[0]?.length, rows.length];
		expect(size(ENEMY.ios)).toEqual([20, 20]);
		expect(size(ENEMY.android)).toEqual([18, 20]);
		for (const rows of [ENEMY.ios, ENEMY.android, ANDROID_HOT])
			for (const row of rows) expect(row).toHaveLength(rows[0]?.length ?? 0);
		// Their feet are as far up from the floor as everyone else's: drawn four pixels higher, the
		// last row with anything in it is the same.
		const feet = (rows: readonly string[]) => rows.findLastIndex((row) => /[^.]/.test(row));
		expect(feet(ENEMY.ios) - 4).toBe(feet(ENEMY.python));
		expect(feet(ENEMY.android) - 4).toBe(feet(ENEMY.python));
		// The Nokia 3310 is twice his height, drawn at its size, and stands on the same floor.
		expect(size(ENEMY.nokia)).toEqual([22, 32]);
		for (const row of ENEMY.nokia) expect(row).toHaveLength(22);
		expect(feet(ENEMY.nokia) - 16).toBe(feet(ENEMY.python));
		// The bodies go as high as the pictures do.
		for (const kind of ['ios', 'android'] as const) {
			const body = bodyOf({ kind });
			expect(body.dy + body.height, kind).toBeLessThanOrEqual(TILE);
			expect(body.height, kind).toBeGreaterThan(bodyOf({ kind: 'python' }).height);
		}
		// Android's eyes are where its glow and its red eyes go.
		const eyes = ENEMY.android[ANDROID_EYES.row] ?? '';
		for (const col of ANDROID_EYES.cols) expect(eyes[col]).toBe('w');
		expect(ANDROID_HOT[ANDROID_EYES.row]).toBe(eyes.replaceAll('w', 'r'));
	});

	it('draws the people he talks to 16 pixels wide and 16 tall, like everyone else', () => {
		for (const rows of [QA, FE_LEAD, BE_LEAD, DEVOPS, CTO]) {
			expect(rows).toHaveLength(16);
			for (const row of rows) expect(row).toHaveLength(16);
		}
	});

	it('draws every part of the robot inside its own picture', () => {
		const parts = [
			robotBody,
			robotHead,
			(rect: Rect) => robotArm(rect, -1),
			(rect: Rect) => robotArm(rect, 1),
			(rect: Rect) => robotChest(rect, copy.superAle.release, 99),
			(rect: Rect) => robotEyes(rect, '#ff2a2a'),
		];
		for (const part of parts) {
			let rects = 0;
			part((x, y, width, height) => {
				rects++;
				expect(x).toBeGreaterThanOrEqual(0);
				expect(y).toBeGreaterThanOrEqual(0);
				expect(x + width).toBeLessThanOrEqual(ROBOT_SIZE.width);
				expect(y + height).toBeLessThanOrEqual(ROBOT_SIZE.height + 1);
			});
			expect(rects).toBeGreaterThan(0);
		}
	});

	it('draws the Senior eight pixels taller than the Junior, and no wider (owner)', () => {
		for (const rows of Object.values(SENIOR)) {
			expect(rows).toHaveLength(16 + TALL - BOX.height);
			for (const row of rows) expect(row).toHaveLength(16);
		}
		// Standing, nothing of him is wider than the Junior is.
		const reach = (rows: readonly string[]) =>
			Math.max(...rows.map((row) => row.replace(/\.+$/, '').length));
		expect(reach(SENIOR.stand)).toBe(reach(HERO.stand));
	});

	it('draws the Principal as tall as the Senior, 20 wide, in gold, standing, walking and leaping', () => {
		for (const rows of Object.values(PRINCIPAL)) {
			expect(rows).toHaveLength(16 + TALL - BOX.height);
			for (const row of rows) expect(row).toHaveLength(20);
			expect(rows.join('')).toContain('y');
		}
	});

	it('leaps: the front knee up, the back leg behind, the front fist up beside his face', () => {
		for (const rows of [HERO.jump, SENIOR.jump, PRINCIPAL.jump]) {
			const bottom = rows[rows.length - 1] as string;
			// Only the back foot is on the bottom row: the front one is up.
			expect(bottom.replace(/\./g, '').length).toBeLessThan(6);
			expect(bottom.indexOf('m')).toBeLessThan(rows.length > 16 ? 5 : 5);
		}
	});

	it("uses the hero's own picture as the program's icon", () => {
		expect(icons.hero).toEqual(center(HERO.stand));
	});
});

describe('level', () => {
	it('reads the start, the button and the story points from the text', () => {
		expect(room.start).toEqual({ x: TILE, y: 4 * TILE });
		expect(room.button).toEqual({ x: 12 * TILE, y: 4 * TILE });
		expect(room.points).toEqual([{ x: 5 * TILE, y: 4 * TILE }]);
	});

	it('is walled at the sides and open above and below', () => {
		expect(tileAt(room, -1, 2)).toBe('rack');
		expect(tileAt(room, room.cols, 2)).toBe('rack');
		expect(tileAt(room, 3, -1)).toBe('air');
		expect(tileAt(room, 3, room.rows)).toBe('air');
	});

	it('refuses rows of different widths', () => {
		expect(() => levelOf({ id: 'bad', rows: ['@F..', '###'] })).toThrow();
	});
});

describe('hero', () => {
	it('stands still on the floor', () => {
		const hero = run(start(), none, 0.5);
		expect(hero.grounded).toBe(true);
		expect(hero.y).toBe(5 * TILE - BOX.height);
		expect(hero.x).toBe(start().x);
	});

	it('walks up to full speed, and no faster', () => {
		expect(run(start(), right, 0.5).vx).toBe(MOVE.speed);
	});

	it('stops flush against a wall', () => {
		const hero = run(
			heroAt(7 * TILE, TILE),
			right,
			1,
			levelOf({
				id: 'wall',
				rows: ['.........=F', '.@.......=.', '###########'],
			}),
		);
		expect(hero.x).toBe(9 * TILE - BOX.width);
		expect(hero.vx).toBe(0);
	});

	it('jumps over three tiles, but not four', () => {
		let hero = move(start(), { ...none, jump: true }, room).hero;
		let top = hero.y;
		while (!hero.grounded) {
			hero = move(hero, { ...none, jump: true }, room).hero;
			top = Math.min(top, hero.y);
		}
		const rise = start().y - top;
		expect(rise).toBeGreaterThan(3 * TILE);
		expect(rise).toBeLessThan(4 * TILE);
		expect(hero.grounded).toBe(true);
	});

	it('jumps lower when the button is let go early', () => {
		let hero = move(start(), { ...none, jump: true }, room).hero;
		let top = hero.y;
		for (let t = 0; t < 1; t += DT) {
			hero = move(hero, none, room).hero;
			top = Math.min(top, hero.y);
		}
		expect(start().y - top).toBeLessThan(2 * TILE);
	});

	it('jumps once per press: kept down, he lands and stays down (owner)', () => {
		const held = { ...none, jump: true };
		let hero = start();
		let jumps = 0;
		for (let t = 0; t < 3; t += DT) {
			const next = move(hero, held, room).hero;
			if (next.vy === -MOVE.jump) jumps++;
			hero = next;
		}
		expect(jumps).toBe(1);
		expect(hero.grounded).toBe(true);
		// Let go and press again: a new jump.
		hero = move(hero, none, room).hero;
		expect(move(hero, held, room).hero.vy).toBe(-MOVE.jump);
	});

	it('does not jump on a press that was taken for something else (owner)', () => {
		const taken: Hero = { ...start(), jumpHeld: true };
		expect(run(taken, { ...none, jump: true }, 1).y).toBe(taken.y);
	});

	it('cannot jump again in the air', () => {
		let hero = move(start(), { ...none, jump: true }, room).hero;
		hero = move(hero, none, room).hero;
		const again = move(hero, { ...none, jump: true }, room).hero;
		expect(again.vy).toBeGreaterThan(hero.vy);
	});

	it('still jumps a moment after walking off an edge', () => {
		// The floor ends at column 7: walk off it, then press jump one step later.
		let hero: Hero = { ...start(), x: 7 * TILE - 1, vx: MOVE.speed };
		hero = move(hero, right, room).hero;
		hero = move(hero, right, room).hero;
		expect(hero.grounded).toBe(false);
		expect(move(hero, { ...right, jump: true }, room).hero.vy).toBeLessThan(0);
	});
});

describe('play', () => {
	const go = (play: Play, input: Input, seconds: number, level: Level = room) => {
		let p = play;
		for (let t = 0; t < seconds; t += DT) {
			// Anything said on the way is read through.
			while (p.talk) p = readOn(p);
			// Dead, he is carried on as soon as that is allowed.
			if (canResume(p)) p = resume(p, level);
			p = advance(p, input, level);
		}
		return p;
	};

	it('picks up a story point by walking through it', () => {
		const play = go(startPlay(room), right, 0.8);
		expect(play.taken.size).toBe(1);
		expect(score(play)).toBe(1);
	});

	it('ticks a sticky note hit from below, once', () => {
		const under = { ...startPlay(room), hero: heroAt(4 * TILE, 4 * TILE) };
		const play = go(go(under, { ...none, jump: true }, 0.6), none, 0.5);
		expect(play.done.size).toBe(1);
		expect(go(go(play, { ...none, jump: true }, 0.6), none, 0.5).done.size).toBe(1);
	});

	it('counts every coin and every note in the total', () => {
		expect(total(room)).toBe(2);
	});

	it('falls into a pit, then comes back at the start with what it had', () => {
		const walked = go(startPlay(room), right, 1.2);
		expect(walked.state).toBe('fell');
		expect(walked.connections).toBe(CONNECTIONS.start - CONNECTIONS.step);
		const back = go(walked, none, RULES.respawn + 0.1);
		expect(back.state).toBe('playing');
		expect(back.hero.x).toBe(start().x);
		expect(back.taken.size).toBe(1);
	});

	it('is over after the fall that takes the last thousand connections', () => {
		let play = startPlay(room);
		for (let fall = 0; fall < 3; fall++) play = go(play, right, RULES.respawn + 2);
		expect(play.connections).toBe(0);
		expect(play.state).toBe('over');
		expect(go(play, right, 1).time).toBe(play.time);
	});

	it('stays dead until told to carry on, and not before a moment has passed', () => {
		let play = startPlay(room);
		while (play.state !== 'fell') play = advance(play, right, room);
		expect(resume(play, room).state).toBe('fell');
		for (let t = 0; t < 10; t += DT) play = advance(play, right, room);
		expect(play.state).toBe('fell');
		const clock = play.time;
		expect(advance(play, right, room).time).toBe(clock);
		expect(resume(play, room).state).toBe('playing');
	});

	it('brings the camera back with him after a death, as at the start', () => {
		const start = startPlay(level1);
		const dead: Play = { ...start, look: start.look + 120, state: 'fell', gone: 5 };
		expect(resume(dead, level1).look).toBe(start.look);
	});

	it('puts every moka pot back when he comes back from a death (owner: "coffee always comes back")', () => {
		const dead: Play = {
			...startPlay(level1),
			mokas: new Set([0, 1]),
			met: new Set([0]),
			state: 'fell',
			gone: 5,
		};
		const back = resume(dead, level1);
		expect(back.mokas.size).toBe(0);
		// Who he has talked to, he keeps.
		expect(back.met.has(0)).toBe(true);
	});

	it('shows the story point out of a sticky note he hits: up, and gone in a moment', () => {
		const desk = levelOf({ id: 'desk', rows: ['.....', '..?..', '.....', '.@..F', '#####'] });
		let play: Play = startPlay(desk);
		play = { ...play, hero: { ...play.hero, x: 2 * TILE + 3 } };
		for (let step = 0; step < 60 && !play.chime; step++)
			play = advance(play, { ...none, jump: step < 10 }, desk);
		expect(play.chime).toEqual({ x: 2 * TILE, y: TILE, age: 0 });
		expect(play.done.size).toBe(1);
		for (let t = 0; t < RULES.pop + 0.1; t += DT) play = advance(play, none, desk);
		expect(play.chime).toBeNull();
	});

	it('finds the 1kup hidden in a sticky note, once, and the note still counts', () => {
		const secret = levelOf({
			id: 'secret',
			rows: ['...!....', '........', '........', '.@.....F', '########'],
		});
		expect(secret.secrets.size).toBe(1);
		expect(total(secret)).toBe(1);
		const under = { ...startPlay(secret), hero: heroAt(3 * TILE, 3 * TILE) };
		const hit = go(go(under, { ...none, jump: true }, 0.6, secret), none, 1, secret);
		expect(hit.connections).toBe(CONNECTIONS.start + CONNECTIONS.step);
		expect(score(hit)).toBe(1);
		expect(hit.popped).toBeNull();
		const again = go(go(hit, { ...none, jump: true }, 0.6, secret), none, 1, secret);
		expect(again.connections).toBe(hit.connections);
	});

	it('gains a thousand connections for every fifteen story points, and counts from none again', () => {
		expect(CONNECTIONS.every).toBe(15);
		const rich = levelOf({ id: 'rich', rows: [`.@${'o'.repeat(31)}..F`, '#'.repeat(36)] });
		let play = startPlay(rich);
		const seen: number[] = [];
		const counted: number[] = [];
		for (let step = 0; step < 60 * 6 && play.taken.size < 31; step++) {
			play = advance(play, right, rich);
			seen[play.taken.size] = play.connections;
			counted[play.taken.size] = play.purse;
		}
		expect([counted[14], counted[15], counted[16], counted[30], counted[31]]).toEqual([
			14, 0, 1, 0, 1,
		]);
		expect(score(play)).toBe(31);
		expect(play.taken.size).toBe(31);
		expect(seen[14]).toBe(CONNECTIONS.start);
		expect(seen[15]).toBe(CONNECTIONS.start + CONNECTIONS.step);
		expect(seen[29]).toBe(CONNECTIONS.start + CONNECTIONS.step);
		expect(seen[31]).toBe(CONNECTIONS.start + 2 * CONNECTIONS.step);
		// It is said, like any other 1kup.
		expect(play.remark?.what).toBe('up');
	});

	it('gains a thousand connections from a 1kup, once', () => {
		const withUp = levelOf({ id: 'up', rows: ['.@.+..F', '#######'] });
		const play = go(startPlay(withUp), right, 0.6, withUp);
		expect(play.connections).toBe(CONNECTIONS.start + CONNECTIONS.step);
		expect(go(play, { ...none, left: true }, 0.4, withUp).connections).toBe(play.connections);
	});

	it('is won at the button, once what it stops has had time to go off', () => {
		const near = { ...startPlay(room), hero: heroAt(10 * TILE, 4 * TILE) };
		const pressed = go(near, right, 1);
		expect(pressed.state).toBe('playing');
		expect(pressed.stopped).toBeGreaterThanOrEqual(0);
		// From then on he only stands there, and the clock has stopped.
		const after = go(pressed, right, RULES.shutdown);
		expect(after.state).toBe('won');
		expect(after.time).toBe(pressed.time);
		expect(after.hero.x - pressed.hero.x).toBeLessThan(TILE);
		expect(go(after, right, 1)).toEqual(after);
	});

	it('nobody can get at him once he has pressed the button', () => {
		const near = { ...startPlay(room), hero: heroAt(10 * TILE, 4 * TILE) };
		const pressed = go(near, right, 1);
		const shot = { kind: 'offer' as const, x: pressed.hero.x, y: pressed.hero.y, vx: 0, vy: 0 };
		const after = go({ ...pressed, shots: [{ ...shot, age: 0 }] }, none, 1);
		expect([after.state, after.connections]).toEqual(['playing', pressed.connections]);
	});
});

describe('enemies', () => {
	const go = (play: Play, input: Input, seconds: number, level: Level) => {
		let p = play;
		for (let t = 0; t < seconds; t += DT) {
			while (p.talk) p = readOn(p);
			// Dead, he is carried on as soon as that is allowed.
			if (canResume(p)) p = resume(p, level);
			p = advance(p, input, level);
		}
		return p;
	};
	const arena = (rows: string[]) => levelOf({ id: 'arena', rows });
	/** The hero dropped from two tiles up, straight onto the enemy in column 4. */
	const dropOn = (level: Level, play: Play = startPlay(level)): Play => {
		const enemy = play.actors[0];
		return { ...play, hero: { ...heroAt((enemy?.x ?? 0) - 1, 0), grounded: false, airTime: 1 } };
	};
	// Python stands far enough off that the hero is no longer safe from the level's opening
	// conversation by the time they meet.
	const python = arena(['.............', '.............', '.@.......y.F.', '#############']);

	it('stomps Python from above, and bounces', () => {
		let play = dropOn(python);
		for (let step = 0; step < 60 && play.actors[0]?.mode !== 'gone'; step++)
			play = go(play, none, DT, python);
		expect(play.actors[0]?.mode).toBe('gone');
		expect(play.hero.vy).toBe(-RULES.bounce);
		expect(play.state).toBe('playing');
	});

	it('stomps Python coming down a little from the side, not only from right above', () => {
		const start = startPlay(python);
		const enemy = start.actors[0] as Actor;
		const body = bodyOf(enemy);
		const top = enemy.y + body.dy;
		// Already beside her, his feet a few pixels down her side, and still on his way down.
		const beside = {
			...heroAt(enemy.x + body.dx - BOX.width + 3, top + crownOf(enemy) - 2 - BOX.height),
			vy: 120,
			grounded: false,
		};
		const play = advance({ ...start, hero: beside }, none, python);
		expect(play.state).toBe('playing');
		expect(play.actors[0]?.mode).toBe('gone');
		expect(play.hero.vy).toBe(-RULES.bounce);
	});

	it('gives every head some leeway, from 6 to 12 pixels, and a walker more than half of her', () => {
		for (const kind of ['python', 'node', 'whale', 'postgres', 'queue'] as const) {
			expect(crownOf({ kind }), kind).toBeGreaterThanOrEqual(6);
			expect(crownOf({ kind }), kind).toBeLessThanOrEqual(12);
		}
		expect(crownOf({ kind: 'python' })).toBeGreaterThan(bodyOf({ kind: 'python' }).height / 2);
		expect(crownOf({ kind: 'python' })).toBeLessThan(bodyOf({ kind: 'python' }).height);
	});

	it('kills a Junior who walks into an enemy', () => {
		const play = go(startPlay(python), right, 1.2, python);
		expect(play.state).toBe('fell');
		expect(play.connections).toBe(CONNECTIONS.start - CONNECTIONS.step);
	});

	it('only demotes a Senior, and leaves him safe for a moment', () => {
		const start = startPlay(python);
		const senior = { ...start, hero: heroAt(python.start.x, python.start.y, true) };
		const play = go(senior, right, 1.1, python);
		expect(play.state).toBe('playing');
		expect(play.hero.tall).toBe(false);
		expect(play.shield).toBeGreaterThan(0);
	});

	it('turns Python round at a wall and at an edge', () => {
		const ledge = arena(['@.......F', '.........', '..=.y....', '..#####.#']);
		const play = go(startPlay(ledge), none, 6, ledge);
		const xs = play.actors[0]?.x ?? 0;
		expect(xs).toBeGreaterThanOrEqual(3 * TILE - 2);
		expect(xs).toBeLessThanOrEqual(6 * TILE);
	});

	it('knocks PHP down, and he gets back up', () => {
		const php = arena(['.........', '.........', '.@..h..F.', '#########']);
		let play = dropOn(php);
		for (let step = 0; step < 60 && play.actors[0]?.mode !== 'down'; step++)
			play = go(play, none, DT, php);
		expect(play.actors[0]?.mode).toBe('down');
		// Flat on the floor he hurts nobody: the hero lands on him and nothing happens.
		const landed = go(play, none, 1, php);
		expect(landed.state).toBe('playing');
		expect(landed.actors[0]?.mode).toBe('down');
		// Step away and wait: he gets back up.
		const away = { ...landed, hero: heroAt(php.start.x, php.start.y) };
		const later = go(away, none, PACE.phpDown, php);
		expect(later.actors[0]?.mode).toBe('walk');
	});

	it('needs three stomps for Java, who waits, warms up, then charges', () => {
		const java = arena(
			['.........', '.........', '.@.....j.F', '##########'].map((r) => r.padEnd(10, '.')),
		);
		const waiting = go(startPlay(java), none, 1, java);
		expect(waiting.actors[0]?.mode).toBe('wait');
		const near = { ...waiting, hero: heroAt(4 * TILE, 2 * TILE) };
		expect(go(near, none, 0.5, java).actors[0]?.mode).toBe('warm');
		expect(go(near, none, PACE.javaWarmUp + 0.1, java).actors[0]?.mode).toBe('charge');
		let play: Play = waiting;
		for (let n = 1; n <= PACE.javaStomps; n++) {
			play = dropOn(java, play);
			for (let step = 0; step < 60 && play.actors[0]?.stomps !== n; step++)
				play = go(play, none, DT, java);
			expect(play.actors[0]?.stomps).toBe(n);
		}
		expect(play.actors[0]?.mode).toBe('gone');
	});

	it('has Node throw bugs at a hero who is near', () => {
		const floater = arena(['.........', '....n....', '.@.....F.', '#########']);
		let play = startPlay(floater);
		let thrown = 0;
		for (let step = 0; step < 60 * 4; step++) {
			play = go(play, none, DT, floater);
			thrown = Math.max(thrown, play.shots.length);
		}
		expect(thrown).toBeGreaterThan(0);
		expect(play.shots.every((shot) => shot.kind === 'bug')).toBe(true);
	});

	it('has a recruiter come up out of his pipeline, throw one offer, and go back down', () => {
		// He is written over the left half of the pipeline; the hero stands well away from it.
		const office = arena(['..........', '......r...', '.@....||.F', '##########']);
		let play = startPlay(office);
		const seen = new Set<string>();
		let offers = 0;
		for (let step = 0; step < 60 * 6; step++) {
			const before = play.shots.length;
			// Nothing can hurt him: a death would send the recruiter back to where he started.
			play = go({ ...play, shield: 99 }, none, DT, office);
			seen.add(play.actors[0]?.mode ?? '');
			if (play.shots.length > before) offers++;
		}
		expect([...seen].sort()).toEqual(['hidden', 'rising', 'sinking', 'up']);
		// One visit fits in six seconds, and one visit is one offer.
		expect(offers).toBe(1);
	});

	it('keeps the recruiter down while the hero stands on his pipeline', () => {
		const office = arena(['..........', '......r...', '.@....||.F', '##########']);
		const onTop = { ...startPlay(office), hero: heroAt(6.5 * TILE, TILE) };
		expect(go(onTop, none, 6, office).actors[0]?.mode).toBe('hidden');
	});

	it('sends a stomped recruiter back down, not away', () => {
		const office = arena(['..........', '......r...', '.@....||.F', '##########']);
		let play = startPlay(office);
		while (play.actors[0]?.mode !== 'up') play = go(play, none, DT, office);
		play = { ...play, hero: { ...heroAt(6.5 * TILE, -TILE), grounded: false, airTime: 1 } };
		for (let step = 0; step < 60 && play.actors[0]?.mode === 'up'; step++)
			play = go(play, none, DT, office);
		expect(play.actors[0]?.mode).toBe('sinking');
		expect(play.state).toBe('playing');
	});
});

describe('friends and items', () => {
	const go = (play: Play, input: Input, seconds: number, level: Level) => {
		let p = play;
		for (let t = 0; t < seconds; t += DT) {
			while (p.talk) p = readOn(p);
			// Dead, he is carried on as soon as that is allowed.
			if (canResume(p)) p = resume(p, level);
			p = advance(p, input, level);
		}
		return p;
	};

	it('makes a Senior of whoever drinks from the moka pot', () => {
		const pond = levelOf({ id: 'pond', rows: ['.@.m...F', '########'] });
		const play = go(startPlay(pond), right, 0.6, pond);
		expect(play.hero.tall).toBe(true);
		expect(play.hero.grounded).toBe(true);
		expect(play.cheer?.word).toBe('senior');
	});

	it('makes a Principal of a Senior who drinks from another, and a hit makes him a Senior again', () => {
		const bar = levelOf({ id: 'bar', rows: ['...........', '.@.m..m...F', '###########'] });
		let play = go(startPlay(bar), right, 1.2, bar);
		expect([play.hero.tall, play.hero.principal]).toEqual([true, true]);
		expect(play.cheer?.word).toBe('principal');
		// Hit, once his debugging is over: out of his armour, still a Senior, and safe for a moment.
		play = { ...play, debug: null };
		const bug: Shot = { kind: 'bug', x: play.hero.x, y: play.hero.y + 4, vx: 0, vy: 0, age: 0 };
		const hit = advance({ ...play, shots: [bug], shield: 0 }, none, bar);
		expect([hit.hero.tall, hit.hero.principal, hit.state]).toEqual([true, false, 'playing']);
		expect(hit.shield).toBeGreaterThan(0);
		// Dead, he comes back a Junior.
		const back = resume({ ...hit, state: 'fell', gone: 5 }, bar);
		expect([back.hero.tall, back.hero.principal]).toEqual([false, false]);
	});

	it('debugs with a moka pot as a Senior or a Principal: enemies and clocks stop, and it adds up', () => {
		const bar = levelOf({
			id: 'bar',
			rows: ['.'.repeat(40), `.@m.m.....y${'.'.repeat(13)}m${'.'.repeat(14)}F`, '#'.repeat(40)],
		});
		let play: Play = { ...go(startPlay(bar), right, 0.5, bar), shield: 0 };
		expect(play.hero.principal).toBe(true);
		expect(play.debug?.left).toBeGreaterThan(RULES.debug - 0.5);
		const python = play.actors[0]?.x;
		const hazard = play.time - play.still;
		// Until he gets to her she stays where she was; the clocks' clock stops, the
		// level's does not (what he stands on keeps moving); walking into her, she is gone.
		for (let t = 0; t < 0.2; t += DT) play = advance(play, right, bar);
		expect(play.actors[0]?.x).toBe(python);
		expect(play.time - play.still).toBeCloseTo(hazard, 5);
		for (let t = 0; t < 1.6; t += DT) play = advance(play, right, bar);
		expect([play.state, play.hero.principal]).toEqual(['playing', true]);
		expect(play.actors[0]?.mode).toBe('gone');
		// Another moka pot, as a Principal, while it lasts: as much again.
		const left = play.debug?.left ?? 0;
		while ((play.debug?.left ?? 0) <= left) play = advance(play, right, bar);
		expect(play.debug?.left).toBeGreaterThan(RULES.debug);
		play = go(play, none, RULES.debug * 2 + 0.1, bar);
		expect(play.debug).toBeNull();
		expect(copy.superAle.debugging).toBe('PAUSED IN DEBUGGER');
	});

	it("drops Kubernetes's containers out of a portal, high up, that he can see before anything falls", () => {
		const whale: Actor = {
			...spawn({ kind: 'whale', x: 5 * TILE, y: 10 * TILE }),
			y: 10 * TILE - PACE.whaleHigh,
			mode: 'warm',
		};
		const room = levelOf({
			id: 'room',
			rows: [
				'.'.repeat(12),
				...Array.from({ length: 10 }, () => '.'.repeat(12)),
				`@${'.'.repeat(10)}F`,
				'#'.repeat(12),
			],
		});
		expect(solidNow(whale)).toBe(false);
		let actor = whale;
		for (let t = 0; t < PACE.whalePortal - 0.1; t += DT)
			actor = act(actor, { x: 0, y: 0 }, room).actor;
		// Open, and nothing has come out of it yet.
		expect(actor.y).toBe(whale.y);
		expect(solidNow(actor)).toBe(false);
		for (let t = 0; t < 0.3; t += DT) actor = act(actor, { x: 0, y: 0 }, room).actor;
		expect(actor.y).toBeGreaterThan(whale.y);
		expect(solidNow(actor)).toBe(true);
	});

	it("drops Kubernetes's containers out of a portal six tiles up (owner: a tile lower)", () => {
		expect(PACE.whaleHigh).toBe(6 * TILE);
	});

	it('sends a container off to the left once it lands, whichever side he is, and it is gone at the first edge', () => {
		const room = levelOf({
			id: 'room',
			rows: ['.'.repeat(16), `@${'.'.repeat(14)}F`, '#'.repeat(16)],
		});
		const landed: Actor = {
			...spawn({ kind: 'whale', x: 10 * TILE, y: TILE }),
			mode: 'warm',
			clock: PACE.whalePortal,
		};
		let actor = landed;
		const xs: number[] = [];
		for (let t = 0; t < 10 && actor.mode !== 'gone'; t += DT) {
			// He is to its right all the while: it goes left all the same (owner: "just walk away").
			actor = act(actor, { x: 14 * TILE, y: TILE }, room).actor;
			if (actor.mode === 'walk') xs.push(actor.x);
		}
		expect(actor.mode).toBe('gone');
		expect(xs.length).toBeGreaterThan(10);
		for (let index = 1; index < xs.length; index++)
			expect(xs[index]).toBeLessThanOrEqual(xs[index - 1] ?? 0);
		expect(Math.min(...xs)).toBeLessThan(2 * TILE);
	});

	it("stops debugging as he comes into a boss's arena (owner)", () => {
		const hall = levelOf({
			id: 'hall',
			rows: ['.'.repeat(32), `.@${'.'.repeat(20)}A${'.'.repeat(8)}F`, '#'.repeat(32)],
		});
		const ai = hall.spawns.find((one) => one.kind === 'ai') as Spot;
		const arena = ai.x + TILE / 2 - CHAMBER - TILE;
		let play: Play = {
			...startPlay(hall),
			talk: null,
			debug: { x: 0, y: 0, age: 1, left: RULES.debug, length: RULES.debug },
		};
		while (play.hero.x + BOX.width / 2 < arena - TILE && play.debug)
			play = advance(play, right, hall);
		expect(play.debug).not.toBeNull();
		for (let t = 0; t < 1; t += DT) play = advance(play, right, hall);
		expect(play.debug).toBeNull();
	});

	it('lava or water is a hit that throws him back out, not death, debugging or not', () => {
		const pool = levelOf({
			id: 'pool',
			rows: ['.'.repeat(14), `.@${'.'.repeat(11)}F`, '####~~~~######', '####~~~~######'],
		});
		const walkIn = (hero: Partial<Hero>, extra: Partial<Play> = {}) => {
			let play: Play = {
				...startPlay(pool),
				...extra,
				hero: { ...heroAt(2 * TILE, TILE), ...hero },
			};
			for (let t = 0; t < 0.8; t += DT) play = advance(play, right, pool);
			return play;
		};
		// A Senior: a Junior again, alive, thrown up out of it.
		const senior = walkIn({ tall: true, y: heroAt(2 * TILE, TILE, true).y });
		expect([senior.state, senior.hero.tall]).toEqual(['playing', false]);
		// A Principal: a Senior again.
		const principal = walkIn({ tall: true, principal: true, y: heroAt(2 * TILE, TILE, true).y });
		expect([principal.state, principal.hero.tall, principal.hero.principal]).toEqual([
			'playing',
			true,
			false,
		]);
		// A Junior: that is the end of him.
		expect(walkIn({}).state).toBe('fell');
		// Debugging is no help with it (owner: "you still need to care about lava").
		const debugging = { debug: { x: 0, y: 0, age: 0, left: 5, length: 5 } };
		expect(walkIn({}, debugging).state).toBe('fell');
		const big = { tall: true, y: heroAt(2 * TILE, TILE, true).y };
		expect(walkIn(big, debugging).hero.tall).toBe(false);
	});

	it('floats a word over his head for what he gets, and it is gone in a moment', () => {
		const shop = levelOf({ id: 'shop', rows: ['.@.+....F', '#########'] });
		let play = go(startPlay(shop), right, 0.4, shop);
		expect(play.cheer?.word).toBe('up');
		play = go(play, none, RULES.cheer + 0.1, shop);
		expect(play.cheer).toBeNull();
		expect(Object.keys(copy.superAle.cheers).sort()).toEqual(['principal', 'senior', 'up']);
	});

	it('comes back where QA saved it', () => {
		const desk = levelOf({ id: 'desk', rows: ['.@.Q.....F', '######..##'] });
		// Past QA (whose words are read through) and into the pit; then on, once that is allowed.
		let play = startPlay(desk);
		for (let step = 0; step < 600 && play.state !== 'fell'; step++) {
			while (play.talk) play = readOn(play);
			play = advance(play, right, desk);
		}
		expect(play.state).toBe('fell');
		for (let t = 0; t < RULES.respawn; t += DT) play = advance(play, none, desk);
		expect(resume(play, desk).hero.x).toBe(heroAt(3 * TILE, 0).x);
	});

	/** A room with QA one step from the start: he is talking as soon as the game moves. */
	const withQa = levelOf({
		id: 'withQa',
		says: { qa: ['qa1a'] },
		rows: ['..........', '.@Q......F', '##########'],
	});
	const talking = () => {
		let play = startPlay(withQa);
		for (let step = 0; step < 60 && !play.talk; step++)
			play = advance(play, { ...none, right: true }, withQa);
		return play;
	};

	it('a level opens with the CTO handing over the assignment, and waits for it to be read', () => {
		const start = startPlay(level1);
		expect(start.talk).toEqual({ key: 'intro1', line: 0 });
		expect(copy.superAle.talk.intro1.face).toBe('cto');
		expect(advance(start, none, level1).time).toBe(0);
	});

	it('waits while QA is talking: nothing moves until it is read to the end', () => {
		const start = talking();
		expect(start.talk).toEqual({ key: 'qa1a', line: 0 });
		const held = advance(advance(start, { ...none, jump: true }, withQa), right, withQa);
		expect(held.talk).toEqual(start.talk);
		expect(held.time).toBe(start.time);
		expect(held.hero.x).toBe(start.hero.x);
		let closed = start;
		while (closed.talk) closed = readOn(closed);
		// A press held as it closed is not a jump.
		expect(advance(closed, { ...none, jump: true }, withQa).hero.vy).toBe(0);
	});

	it('pages back and forward through a dialogue', () => {
		const start = startPlay(level1);
		expect(readBack(start).talk?.line).toBe(0);
		const second = readOn(start);
		expect(second.talk?.line).toBe(1);
		expect(readBack(second).talk?.line).toBe(0);
		expect(readOn(second).talk).toBeNull();
	});

	it('an enemy is met without a word: walking right up to one stops nothing', () => {
		const pair = levelOf({ id: 'pair', rows: ['.@.....y..F', '###########'] });
		let play: Play = { ...startPlay(pair), shield: 99 };
		const times: number[] = [];
		for (let step = 0; step < 55; step++) {
			play = advance({ ...play, shield: 99 }, right, pair);
			expect(play.talk).toBeNull();
			times.push(play.time);
		}
		// He got to her, and the clock never stopped on the way.
		expect(play.hero.x).toBeGreaterThan(4 * TILE);
		expect(new Set(times).size).toBe(times.length);
	});
});

/** Everyone and everything that could be in the walker's way, as written in a level. */
const SOMEBODY = /[nyhjriawzktesqbpIZGKBRANHdcOQSYEJCPWVXmf3D]/g;

/**
 * A level's rows with nobody in them. One that ends with its boss gets a button where the boss
 * stood, so that the walker has somewhere to arrive.
 */
const cleared = (map: (typeof levels)[number]['map']): string[] => {
	const goal = levelOf(map).button ? null : levelOf(map).goal;
	return map.rows.map((row, r) =>
		[...row]
			.map((char, c) =>
				goal && goal.x === c * TILE && goal.y === r * TILE ? 'F' : char.replace(SOMEBODY, '.'),
			)
			.join(''),
	);
};

/** The ground alone: nobody in the way and nothing said. Pipelines still lead where they lead. */
const emptied = (map: (typeof levels)[number]['map']): Level =>
	levelOf({ id: map.id, ...(map.zones ? { zones: map.zones } : {}), rows: cleared(map) });

/**
 * The same, with every moving platform where it is when he needs it: a slider's track, a
 * tortoise's and a progress bar are floor, and so is the pit under a spinner. A lily pad holds
 * for as long as he needs it. Scroll bars lead to extras, never to
 * the way on, so they are left out. Whether each kind can be ridden has tests of its own.
 */
const bridged = (map: (typeof levels)[number]['map']): Level => {
	const empty = emptied(map);
	const rows = cleared(map).map((row) => [...row]);
	const floor = (col: number, row: number) => {
		const line = rows[row];
		if (line && col >= 0 && col < line.length) line[col] = '#';
	};
	for (const lift of empty.lifts) {
		if (
			lift.kind === 'slider' ||
			lift.kind === 'progress' ||
			lift.kind === 'tortoise' ||
			lift.kind === 'stream'
		)
			for (let tile = 0; tile < lift.length / TILE; tile++)
				floor(lift.x / TILE + tile, lift.y / TILE);
		if (lift.kind === 'spinner') {
			const from = Math.floor((lift.x - LIFT.radius) / TILE);
			const to = Math.floor((lift.x + LIFT.radius) / TILE);
			for (let col = from; col <= to; col++) floor(col, rows.length - 2);
		}
		// Under a swinging light: the gap it swings over.
		if (lift.kind === 'swing')
			for (const stop of stopsOf(lift))
				if (rows[stop.row]?.[stop.col] === '.') floor(stop.col, stop.row);
	}
	// Lava that a third party runs on: its back is the floor.
	for (const col of runnersLava(levelOf(map))) floor(col, rows.length - 2);
	return levelOf({
		id: map.id,
		...(map.zones ? { zones: map.zones } : {}),
		rows: rows.map((row) => row.join('').replace(/[:*]/g, '.').replace(/%/g, '=')),
	});
};

/** The columns of lava a third party runs over, as the level is written: where its back can be stood on. */
const runnersLava = (level: Level): number[] =>
	[...level.lava].filter((col) =>
		level.spawns.some((one) => one.kind === 'third' && Math.abs(one.x / TILE - col) <= 3),
	);

/** The way down he is standing on, if any. */
const doorAt = (level: Level, hero: Hero) =>
	level.doors.find(
		(door) =>
			hero.grounded &&
			hero.y + BOX.height === door.y + TILE &&
			hero.x >= door.x - 2 &&
			hero.x + BOX.width <= door.x + TILE * 2 + 2,
	);

/**
 * A rough map of where the hero can stand: every floor (a solid tile with air over it) he can get
 * to from the start, by jumps of at most three tiles up and four across, by any drop, or down a
 * pipeline.
 */
function floorsWithinReach(level: Level): { col: number; row: number }[] {
	const floors: { col: number; row: number }[] = [];
	for (let col = 0; col < level.cols; col++)
		for (let row = 1; row < level.rows; row++)
			if (tileAt(level, col, row) !== 'air' && tileAt(level, col, row - 1) === 'air')
				floors.push({ col, row });
	// Wherever a moving platform can put him down counts as a floor too.
	const rides = level.lifts.map(stopsOf);
	floors.push(...rides.flat());
	// And so does the back of a third party, running on its lava.
	floors.push(...runnersLava(level).map((col) => ({ col, row: level.rows - 2 })));
	const start = { col: level.start.x / TILE, row: level.start.y / TILE + 1 };
	const reached = floors.filter((floor) => floor.col === start.col && floor.row === start.row);
	const seen = new Set(reached.map((floor) => `${floor.col},${floor.row}`));
	const add = (to: { col: number; row: number }) => {
		const key = `${to.col},${to.row}`;
		if (seen.has(key)) return;
		seen.add(key);
		reached.push(to);
	};
	for (const from of reached) {
		for (const to of floors)
			if (Math.abs(to.col - from.col) <= 4 && from.row - to.row <= 3) add(to);
		// On a moving platform: he can be anywhere it goes.
		for (const stops of rides)
			if (stops.some((stop) => stop.col === from.col && stop.row === from.row))
				for (const stop of stops) add(stop);
		// Standing on a pipeline that leads somewhere: he can also be where it comes out.
		for (const door of level.doors)
			if (from.col === door.x / TILE && from.row === door.y / TILE + 1)
				add({ col: door.to.x / TILE, row: door.to.y / TILE + 1 });
	}
	return reached;
}

for (const { level, map } of levels)
	describe(`level ${map.id}`, () => {
		// Walking right only finishes a level that keeps to the ground. Level 3 climbs: the map of
		// what can be reached, below, is what vouches for it.
		const climbs = level.rows > 20;
		it.skipIf(climbs)(
			'can be finished by walking right, jumping at every wall and pit, and taking every pipeline',
			() => {
				const empty = bridged(map);
				let play = startPlay(empty);
				// Level 2's frontend ends in a climb over things that turn, which nobody walks: there the
				// walk starts where the first pipeline comes out. The map of what can be reached, below,
				// vouches for the climb.
				const out = map.id === 'one-checkbox' ? empty.doors[0]?.to : undefined;
				if (out) play = { ...play, hero: heroAt(out.x + TILE / 2, out.y) };
				/** The column of every fall, for whoever has to fix the level. */
				const falls: number[] = [];
				for (let step = 0; step < 60 * 120 && play.state !== 'won'; step++) {
					const { hero } = play;
					const ahead = Math.floor((hero.x + BOX.width + 6) / TILE);
					const feet = Math.floor((hero.y + BOX.height) / TILE);
					const wall = tileAt(empty, ahead, feet - 1) !== 'air';
					// A real pit: nothing to land on, all the way down.
					const rows = Array.from({ length: empty.rows - feet }, (_, i) => feet + i);
					const pit = rows.every((row) => tileAt(empty, ahead, row) === 'air');
					// Held while rising, let go on the ground when there is nothing to clear.
					const jump = hero.grounded ? wall || pit : hero.vy < 0;
					// Over a pipeline that leads somewhere, he stops walking and lets himself land on it.
					const over = empty.doors.some(
						(door) =>
							hero.y < door.y + TILE &&
							hero.x >= door.x - 2 &&
							hero.x + BOX.width <= door.x + TILE * 2 + 2,
					);
					const down = doorAt(empty, hero) !== undefined;
					const was = play.state;
					play = advance(play, { left: false, right: !over, jump: jump && !over, down }, empty);
					if (play.state === 'fell' && was !== 'fell') falls.push(Math.floor(play.hero.x / TILE));
					if (play.state === 'fell') break;
				}
				expect(falls).toEqual([]);
				// Stuck somewhere: say in which column.
				expect([play.state, Math.floor(play.hero.x / TILE)]).toEqual([
					'won',
					Math.floor(play.hero.x / TILE),
				]);
			},
		);

		const floors = floorsWithinReach(level);
		/** Standing on a floor, he is 14 pixels tall and jumps 53: his head gets this far up. */
		const headroom = BOX.height + 53;
		/** Whether something whose lowest pixel is at `bottom`, in column `col`, can be touched. */
		const touchable = (col: number, bottom: number) =>
			floors.some(
				(floor) => Math.abs(floor.col - col) <= 3 && bottom > floor.row * TILE - headroom,
			);
		const where = (spot: { x: number; y: number }) =>
			`column ${spot.x / TILE}, row ${spot.y / TILE}`;

		it('can be reached: every story point, 1kup and moka pot', () => {
			const things = [...level.points, ...level.ups, ...level.mokas];
			const lost = things.filter((thing) => !touchable(thing.x / TILE, thing.y + TILE - 2));
			expect(lost.map(where)).toEqual([]);
		});

		it('can be hit from below: every sticky note', () => {
			const lost: string[] = [];
			level.tiles.forEach((tile, index) => {
				const spot = { x: (index % level.cols) * TILE, y: Math.floor(index / level.cols) * TILE };
				if (tile === 'note' && !touchable(spot.x / TILE, spot.y + TILE)) lost.push(where(spot));
			});
			expect(lost).toEqual([]);
		});

		it('can be stood beside: everyone there is to talk to, and where it ends', () => {
			const stood = (spot: { x: number; y: number }) =>
				floors.some((floor) => floor.col === spot.x / TILE && floor.row === spot.y / TILE + 1);
			const lost = [...level.people, level.goal].filter((spot) => !stood(spot));
			expect(lost.map(where)).toEqual([]);
		});

		it('can be got into and out of: every pipeline and lift, at both its ends', () => {
			// He stands on a pipeline, a tile above where it is written, and in a lift.
			const stood = (spot: { x: number; y: number }) =>
				floors.some(
					(floor) =>
						Math.abs(floor.col - spot.x / TILE) <= 1 &&
						(floor.row === spot.y / TILE + 1 || floor.row === spot.y / TILE + 2),
				);
			const lost = level.doors.flatMap((door) => [door, door.to]).filter((spot) => !stood(spot));
			expect(lost.map(where)).toEqual([]);
		});

		it('has lines for everyone in it', () => {
			for (const person of level.people) expect(person.talk).not.toBeNull();
			expect(level.intro).not.toBeNull();
		});

		it('has everyone he talks to stand clear of anything that could hurt him: seven tiles', () => {
			const close = level.people.flatMap((person) =>
				level.spawns
					.filter((one) => Math.abs(one.x - person.x) < 7 * TILE)
					.filter(
						(one) =>
							level.zones.find((zone) => one.x < zone.to) ===
							level.zones.find((zone) => person.x < zone.to),
					)
					.map((one) => `${person.who} at ${person.x / TILE}: ${one.kind} at ${one.x / TILE}`),
			);
			expect(close).toEqual([]);
		});

		it('has nobody by a pipeline or lift, where he goes down or comes out', () => {
			const ends = level.doors.flatMap((door) => [door, door.to]);
			const close = ends.flatMap((end) =>
				level.spawns
					.filter((one) => one.kind !== 'pinger')
					.filter((one) => Math.abs(one.x - end.x) < CLEAR * TILE)
					.filter((one) => zoneAt(level, one.x) === zoneAt(level, end.x))
					.map((one) => `${one.kind} at ${one.x / TILE}, by the way at ${end.x / TILE}`),
			);
			expect(close).toEqual([]);
		});
	});

describe('what is sold separately', () => {
	it('costs a story point to stomp, coming out of him as a coin, and is a hit to touch', () => {
		const shop = levelOf({
			id: 'shop',
			rows: ['@..oo.....F', '...........', '...........', '###########'],
		});
		const extra: Actor = { ...spawn({ kind: 'extra', x: 5 * TILE, y: 2 * TILE }), dir: 1 };
		const body = bodyOf(extra);
		const rich = { ...startPlay(shop), taken: new Set([0, 1]), purse: 2, actors: [extra] };
		const above = {
			...heroAt(extra.x + body.dx, extra.y + body.dy - BOX.height - 1),
			vy: 120,
			grounded: false,
		};
		let stomped: Play = { ...rich, hero: above };
		for (let step = 0; step < 10 && stomped.actors[0]?.mode !== 'gone'; step++)
			stomped = advance(stomped, none, shop);
		expect(stomped.actors[0]?.mode).toBe('gone');
		expect([score(stomped), stomped.purse, stomped.spill.length]).toEqual([1, 1, 1]);
		// With none counted, a stomp costs nothing.
		let free: Play = { ...rich, purse: 0, hero: above };
		for (let step = 0; step < 10 && free.actors[0]?.mode !== 'gone'; step++)
			free = advance(free, none, shop);
		expect([free.actors[0]?.mode, free.purse, free.spill.length]).toEqual(['gone', 0, 0]);
		// Walked into, it is a hit, and takes nothing.
		const beside = { ...heroAt(extra.x, extra.y + TILE - BOX.height), grounded: true };
		const hit = advance({ ...rich, hero: beside }, none, shop);
		expect([hit.state, hit.purse]).toEqual(['fell', 2]);
	});
});

describe('1kups', () => {
	it('every level has one hidden in a sticky note, and more in plain sight: one, three, two', () => {
		// The owner, 2026-12-16: one more over hell's lava, and one between Marketing and Sales.
		// 2026-12-17: one more over the jungle's second tortoise, to be fought for.
		expect(levels.map(({ level }) => level.ups.length)).toEqual([1, 3, 2]);
		for (const { level } of levels) expect(level.secrets.size, level.id).toBe(1);
	});

	it("has the extra ones where the owner put them: over hell's lava, and before the lift to Sales", () => {
		const level2 = levels[1]?.level as Level;
		const hot = level2.ups.find((one) => zoneAt(level2, one.x).theme === 'hell') as Spot;
		expect(level2.lava.has(Math.floor(hot.x / TILE))).toBe(true);
		const marketing = level3.people.find((person) => person.who === 'marketing') as Spot;
		const lift = level3.doors.find((door) => door.x > marketing.x) as Spot;
		expect(level3.ups.some((one) => one.x > marketing.x && one.x < lift.x)).toBe(true);
	});

	it("has one over the middle of the jungle's second tortoise, to be fought for", () => {
		const level2 = levels[1]?.level as Level;
		const tortoises = level2.lifts
			.filter((lift) => lift.kind === 'tortoise' && zoneAt(level2, lift.x).theme === 'backend')
			.sort((a, b) => a.x - b.x);
		const second = tortoises[1] as Spot & { length: number };
		const middle = second.x + second.length / 2;
		const up = level2.ups.find((one) => Math.abs(one.x + TILE / 2 - middle) <= TILE) as Spot;
		expect(up).toBeDefined();
	});

	it('every level has thirty story points, two 1kups fifteen at a time; level 2 three more', () => {
		// The owner, 2026-12-18: three sticky notes over the frontend's slider, "a little more is okay".
		expect(levels.map(({ level }) => total(level))).toEqual([30, 33, 30]);
		expect(CONNECTIONS.every).toBe(15);
	});

	it('Stack Valley has fifteen in the frontend, fifteen in the jungle, and none in hell', () => {
		const level = levels.find((one) => one.level.zones.some((zone) => zone.theme === 'hell'))
			?.level as Level;
		const notes = level.tiles.flatMap((tile, index) =>
			tile === 'note' ? [{ x: (index % level.cols) * TILE }] : [],
		);
		const counts = level.zones.map(
			(zone) =>
				[...level.points, ...notes].filter((one) => one.x >= zone.from && one.x < zone.to).length,
		);
		expect(level.zones.map((zone) => zone.theme)).toEqual(['frontend', 'backend', 'hell']);
		expect(counts).toEqual([18, 15, 0]);
	});

	it('Release City has story points on every one of its stretches', () => {
		const level = level3;
		for (const zone of level.zones)
			expect(
				level.points.some((one) => one.x >= zone.from && one.x < zone.to),
				zone.sign ?? zone.theme,
			).toBe(true);
	});
});

describe("level 2's enemies, pipelines, lava and conversations", () => {
	const go = (play: Play, input: Input, seconds: number, level: Level) => {
		let p = play;
		for (let t = 0; t < seconds; t += DT) {
			while (p.talk) p = readOn(p);
			if (canResume(p)) p = resume(p, level);
			p = advance(p, input, level);
		}
		return p;
	};
	/** The same, with nothing able to hurt him: for watching what an enemy does. */
	const watch = (play: Play, seconds: number, level: Level, each?: (play: Play) => void) => {
		let p: Play = { ...play, shield: 99 };
		for (let t = 0; t < seconds; t += DT) {
			p = { ...go(p, none, DT, level), shield: 99 };
			each?.(p);
		}
		return p;
	};
	const arena = (rows: string[]) => levelOf({ id: 'arena', rows });
	/** A long flat room: the hero at the left, the enemy well to the right, on the floor or above. */
	const wide = (enemy: string, row = 2) => {
		const rows = ['.'.repeat(26), '.'.repeat(26), `.@${'.'.repeat(22)}F.`, '#'.repeat(26)];
		return arena(
			rows.map((line, y) => (y === row ? `${line.slice(0, 18)}${enemy}${line.slice(19)}` : line)),
		);
	};
	const first = (play: Play) => play.actors[0];
	/** The hero dropped onto the first enemy from above its middle. */
	const stompOnce = (play: Play, level: Level): Play => {
		const enemy = first(play);
		if (!enemy) return play;
		const body = bodyOf(enemy);
		const x = enemy.x + body.dx + body.width / 2 - BOX.width / 2;
		const hero: Hero = {
			...heroAt(0, 0),
			x,
			y: enemy.y + body.dy - 40,
			grounded: false,
			airTime: 1,
		};
		let p: Play = { ...play, hero, shield: 99 };
		for (let step = 0; step < 90 && p.remark?.count === play.remark?.count; step++)
			p = { ...go(p, none, DT, level), shield: 99 };
		return p;
	};
	/** Three story points in a row, then whoever is being tried. */
	const withPoints = (enemy: string) =>
		arena(['...........', '...........', `.@ooo..${enemy}..F`, '###########']);

	it('goes down a pipeline that leads somewhere, on pressing down', () => {
		const pipes = arena(['...........', '.v......^..', '.||.@...||F', '###########']);
		const onTop = { ...startPlay(pipes), hero: heroAt(1.5 * TILE, TILE) };
		expect(go(onTop, none, 0.5, pipes).hero.x).toBe(onTop.hero.x);
		const out = advance(onTop, { ...none, down: true }, pipes);
		expect(out.hero.x).toBe(heroAt(8.5 * TILE, TILE).x);
		expect(out.saved).toEqual({ x: 8.5 * TILE, y: TILE });
	});

	describe('iOS', () => {
		it('is drawn 30×30, and comes after him nearly as fast as he runs (owner)', () => {
			expect(IOS).toHaveLength(30);
			for (const row of IOS) expect(row).toHaveLength(30);
			expect(PACE.ios).toBeGreaterThan(0.75 * MOVE.speed);
			expect(PACE.ios).toBeLessThan(MOVE.speed);
			// What touches him is the apple, up to its height, standing on the floor.
			const body = bodyOf({ kind: 'ios' });
			expect(body.dy + body.height).toBe(TILE);
			expect(body.height).toBeGreaterThan(20);
		});

		it('patrols up and down, like the Nokia, and does not follow him (owner)', () => {
			const shop = arena([
				'.'.repeat(16),
				'.'.repeat(16),
				`.@.=${'.'.repeat(9)}i=F`,
				'#'.repeat(16),
			]);
			const xs: number[] = [];
			watch(startPlay(shop), 6, shop, (play) => xs.push(first(play)?.x ?? 0));
			// From one wall to the other and back, whatever he does.
			expect(Math.min(...xs)).toBeLessThan(6 * TILE);
			expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(6 * TILE);
			const turns = xs.filter(
				(x, index) =>
					index > 1 &&
					Math.sign(x - (xs[index - 1] ?? x)) !==
						Math.sign((xs[index - 1] ?? x) - (xs[index - 2] ?? x)),
			);
			expect(turns.length).toBeGreaterThan(1);
		});

		it('is a hit to walk into, story points or not, and takes none of them', () => {
			const shop = withPoints('i');
			let play = startPlay(shop);
			for (let step = 0; step < 60 * 2 && play.state === 'playing'; step++)
				play = advance(play, right, shop);
			expect(play.state).toBe('fell');
			expect([play.taken.size, play.purse, score(play)]).toEqual([3, 3, 3]);
			const poor = arena(['.........', '.........', '.@..i..F.', '#########']);
			expect(go(startPlay(poor), right, 1, poor).state).toBe('fell');
		});

		it('costs three story points to stomp, and they burst out of him as coins and fall away', () => {
			// Walled in, so that it is still under him as he comes down: it patrols, fast.
			const shop = arena(['.........', '.........', '.@.=i=.F.', '#########']);
			const rich = { ...startPlay(shop), purse: 5 };
			const play = stompOnce(rich, shop);
			expect([play.purse, play.lost, play.spill.length]).toEqual([2, 3, 3]);
			expect(play.remark?.what).toBe('fee');
			// Fanned out, on their way up, and gone a moment later: none of them can be picked up.
			const xs = play.spill.map((coin) => coin.vx);
			expect(xs[0]).toBeLessThan(0);
			expect(xs[2]).toBeGreaterThan(0);
			expect(play.spill.every((coin) => coin.vy < 0)).toBe(true);
			// (With what fell out of it out of the way: walled in with him, he would land on it again.)
			expect(watch({ ...play, actors: [] }, RULES.spill + 0.1, shop).spill).toEqual([]);
			// Only what he has: two of three, then nothing at all.
			expect(stompOnce({ ...rich, purse: 2 }, shop).purse).toBe(0);
			const broke = stompOnce(startPlay(shop), shop);
			expect([broke.purse, broke.lost, broke.spill.length]).toEqual([0, 0, 0]);
			expect(broke.remark?.what).toBe('stomp');
		});

		it('breaks open when stomped: four things sold separately, each a purchase too', () => {
			// Walled in, so that it is still under him as he comes down: it patrols, fast.
			const shop = arena(['.........', '.........', '.@.=i=.F.', '#########']);
			const play = stompOnce(startPlay(shop), shop);
			expect(play.actors.map((actor) => [actor.kind, actor.size])).toEqual([
				['extra', 0],
				['extra', 1],
				['extra', 2],
				['extra', 3],
			]);
			expect(play.state).toBe('playing');
			const extra = first(play);
			expect(extra && takes(extra, 5)).toBe(PACE.extraPrice);
		});
	});

	describe('the Nokia 3310', () => {
		const yard = wide('3');
		it('is twice his size, its feet on the floor, and walks up and down it nearly at his pace', () => {
			const actor = first(startPlay(yard)) as Actor;
			expect(actor.y + bodyOf(actor).dy + bodyOf(actor).height).toBe(3 * TILE);
			expect(bodyOf(actor).height).toBeGreaterThan(2 * BOX.height);
			expect(PACE.nokia).toBeGreaterThan(PACE.android * 4);
			expect(PACE.nokia).toBeLessThan(MOVE.speed);
			const xs: number[] = [];
			watch(startPlay(yard), 10, yard, (play) => xs.push(first(play)?.x ?? 0));
			// From wall to wall, and back.
			expect(Math.min(...xs)).toBeLessThan(3 * TILE);
			expect(Math.max(...xs)).toBeGreaterThan(20 * TILE);
			const turns = xs
				.slice(1)
				.filter(
					(x, i) =>
						i > 0 && Math.sign(x - (xs[i] ?? 0)) !== Math.sign((xs[i] ?? 0) - (xs[i - 1] ?? 0)),
				);
			expect(turns.length).toBeGreaterThan(1);
		});

		it('cannot be got rid of: a stomp is a bounce, debugging does nothing, and touching it is a hit', () => {
			const actor = first(startPlay(yard)) as Actor;
			const body = bodyOf(actor);
			// Coming down onto the top of it: it is too quick to wait for him.
			const above = {
				...heroAt(actor.x + body.dx + body.width / 2 - TILE / 2, actor.y + body.dy - TILE - 2),
				vy: 120,
				grounded: false,
			};
			const stomped = advance({ ...startPlay(yard), hero: above }, none, yard);
			expect(stomped.remark?.what).toBe('stomp');
			expect(first(stomped)?.mode).toBe('walk');
			expect(stomped.state).toBe('playing');
			expect(stomped.hero.vy).toBe(-RULES.bounce);
			const beside = heroAt(actor.x + bodyOf(actor).dx - BOX.width, 2 * TILE);
			const onIt = {
				...startPlay(yard),
				debug: { x: 0, y: 0, age: 0, left: 5, length: 5 },
				hero: beside,
			};
			expect(first(advance(onIt, right, yard))?.mode).toBe('walk');
			expect(advance({ ...startPlay(yard), hero: beside }, right, yard).state).toBe('fell');
		});

		it("has one moka pot in the frontend, on Chrome's terrace: no superpowers there (owner)", () => {
			const level2 = levels[1]?.level as Level;
			const frontend = level2.zones[0] as (typeof level2.zones)[number];
			const mokas = level2.mokas.filter((one) => one.x < frontend.to);
			const chrome = level2.spawns.find((one) => one.kind === 'chrome') as { x: number; y: number };
			expect(mokas).toHaveLength(1);
			expect(Math.abs((mokas[0]?.x ?? 0) - chrome.x)).toBeLessThanOrEqual(TILE);
			expect(mokas[0]?.y).toBe(chrome.y);
		});

		it('has a bump right at the far edge of the slider, flat floor after it, and notes over the slider', () => {
			// The owner, 2026-12-18: the bump back, with nothing between it and the pit ("\__ pit /|\__").
			const level2 = levels[1]?.level as Level;
			const slider = level2.lifts.find((lift) => lift.kind === 'slider') as Spot & {
				length: number;
			};
			const android = level2.spawns.find((one) => one.kind === 'android') as Spot;
			const floor = level2.rows - 3;
			const from = (slider.x + slider.length) / TILE;
			const cols = Array.from(
				{ length: android.x / TILE - from },
				(_, step) => level2.tiles[floor * level2.cols + from + step],
			);
			expect(cols.slice(0, 3)).toEqual(['rise', 'rack', 'fall']);
			expect(cols.slice(3).every((tile) => tile === 'air')).toBe(true);
			expect(level2.ups.some((one) => one.x >= slider.x && one.x < slider.x + slider.length)).toBe(
				false,
			);
			const notes = level2.tiles.filter(
				(tile, index) =>
					tile === 'note' && index % level2.cols >= slider.x / TILE && index % level2.cols < from,
			);
			expect(notes).toHaveLength(3);
		});

		it('has a climb from the top of the scroll bar to a 1kup, in sight from the scroll bar (owner)', () => {
			const level2 = levels[1]?.level as Level;
			const scroll = level2.lifts.find((lift) => lift.kind === 'scroll') as Spot;
			const up = level2.ups.find((one) => Math.abs(one.x - scroll.x) < 6 * TILE) as Spot;
			expect(up).toBeDefined();
			// On a step of the climb, and under the score's band across the top of the picture,
			// which is at the top of the level here: the camera goes no higher.
			expect(tileAt(level2, up.x / TILE, up.y / TILE + 1)).toBe('canopy');
			expect(up.y).toBeGreaterThanOrEqual(2 * TILE);
		});

		it("is in Stack Valley's frontend, between Android and Firefox", () => {
			const level2 = levels[1]?.level as Level;
			const xs = (kind: string) =>
				level2.spawns.filter((one) => one.kind === kind).map((one) => one.x);
			const [nokia] = xs('nokia');
			expect(xs('nokia')).toHaveLength(1);
			expect(zoneAt(level2, nokia ?? 0).theme).toBe('frontend');
			expect(nokia).toBeGreaterThan(xs('android')[0] ?? 0);
			expect(nokia).toBeLessThan(xs('firefox')[0] ?? 0);
		});
	});

	describe('Android', () => {
		const lab = wide('a');
		/** Watches it until it has fired, and gives back the bolt and how long it warned for. */
		const shotAt = (hero: Hero) => {
			let fired: Play['shots'][number] | undefined;
			let warned = 0;
			watch({ ...startPlay(lab), hero }, 6, lab, (play) => {
				if (first(play)?.mode === 'warm' && !fired) warned += DT;
				fired ??= play.shots.find((shot) => shot.kind === 'laser');
			});
			return { fired, warned };
		};

		it('walks, builds up with glowing eyes, fires, and walks again', () => {
			const seen: string[] = [];
			watch({ ...startPlay(lab), hero: heroAt(10 * TILE, 2 * TILE) }, 6, lab, (play) => {
				const mode = first(play)?.mode ?? '';
				if (seen[seen.length - 1] !== mode) seen.push(mode);
			});
			expect(seen.slice(0, 4)).toEqual(['walk', 'warm', 'fire', 'walk']);
		});

		it('warns for a full second before the shot', () => {
			const { warned } = shotAt(heroAt(10 * TILE, 2 * TILE));
			expect(warned).toBeGreaterThanOrEqual(PACE.androidWarn - 2 * DT);
		});

		it('fires a bolt that travels, at the hero on the floor', () => {
			const { fired } = shotAt(heroAt(10 * TILE, 2 * TILE));
			expect(fired).toBeDefined();
			// He is to its left: the bolt goes left, at a bolt's pace.
			expect(fired?.vx).toBeLessThan(0);
			expect(Math.hypot(fired?.vx ?? 0, fired?.vy ?? 0)).toBeCloseTo(PACE.laser);
		});

		it('fires at him in the air too', () => {
			// Held high above it, as if at the top of a jump, the whole time.
			let fired: Play['shots'][number] | undefined;
			let play: Play = startPlay(lab);
			for (let step = 0; step < 60 * 6 && !fired; step++) {
				const hero = { ...heroAt(10 * TILE, -3 * TILE), grounded: false };
				play = watch({ ...play, hero }, DT, lab);
				fired = play.shots.find((shot) => shot.kind === 'laser');
			}
			expect(fired?.vy).toBeLessThan(0);
		});

		it('takes one stomp', () => {
			expect(PACE.androidStomps).toBe(1);
			expect(first(stompOnce(startPlay(lab), lab))?.mode).toBe('gone');
		});
	});

	describe('a conversation', () => {
		const lab = wide('a');

		it('ends with a moment of safety: nothing in the air, nobody mid-attack', () => {
			let play: Play = { ...startPlay(lab), hero: heroAt(10 * TILE, 2 * TILE), shield: 99 };
			while (first(play)?.mode !== 'warm') play = { ...go(play, none, DT, lab), shield: 99 };
			const bolt = { kind: 'laser' as const, x: 0, y: 0, vx: 0, vy: 0, age: 0 };
			const talking: Play = {
				...play,
				shield: 0,
				shots: [bolt],
				talk: { key: 'qa2a', line: 0 },
			};
			const after = readOn(talking);
			expect(after.talk).toBeNull();
			expect(after.shots).toEqual([]);
			expect(first(after)?.mode).toBe('walk');
			expect(after.shield).toBe(RULES.grace);
		});
	});

	it('has four browsers, which only walk up and down, each at its own pace, and take one stomp', () => {
		const paces: number[] = [];
		for (const [letter, kind] of [
			['w', 'chrome'],
			['I', 'explorer'],
			['Z', 'safari'],
			['G', 'firefox'],
		] as const) {
			const site = wide(letter);
			const walker = first(startPlay(site));
			expect(walker?.kind).toBe(kind);
			const after = first(watch(startPlay(site), 1, site));
			paces.push(Math.abs((after?.x ?? 0) - (walker?.x ?? 0)));
			expect(paces[paces.length - 1]).toBeCloseTo(PACE.browser[kind], 0);
			expect(first(stompOnce(startPlay(site), site))?.mode).toBe('gone');
		}
		// Chrome is the one in a hurry; Internet Explorer is in none.
		expect(Math.max(...paces)).toBe(paces[0]);
		expect(Math.min(...paces)).toBe(paces[1]);
		const level2 = levels[1]?.level as Level;
		const browsers = level2.spawns.filter((one) => one.kind in PACE.browser);
		expect(browsers.map((one) => one.kind).sort()).toEqual([
			'chrome',
			'explorer',
			'firefox',
			'safari',
		]);
		for (const one of browsers) expect(zoneAt(level2, one.x).theme).toBe('frontend');
	});

	it('has whoever he gets rid of tumble off the picture, upside down, as he does', () => {
		const site = wide('w');
		const down = stompOnce(startPlay(site), site);
		expect(first(down)?.mode).toBe('gone');
		expect(down.fallen.map((one) => [one.actor.kind, one.actor.mode])).toEqual([
			['chrome', 'walk'],
		]);
		// A moment later it is gone from the picture too.
		expect(go(down, none, RULES.tumble + 0.1, site).fallen).toEqual([]);
		// Not what only goes down for a moment, and not after a death.
		const php = stompOnce(startPlay(wide('h')), wide('h'));
		expect(php.fallen).toEqual([]);
		expect(resume({ ...down, state: 'fell', gone: 5 }, site).fallen).toEqual([]);
	});

	it('hangs everything when Internet Explorer is stomped, until OK is pressed', () => {
		const site = arena(['.........', '.........', '.@..I..F.', '#########']);
		const down = stompOnce(startPlay(site), site);
		expect(down.actors.find((actor) => actor.kind === 'explorer')?.mode).toBe('gone');
		expect(down.crash).toEqual({ age: 0, nth: 0 });
		// OK does nothing until the window has been up a moment.
		expect(okReady(down)).toBe(false);
		expect(pressOk(down).crash).not.toBeNull();
		// While its window is up nothing moves, the clock stops, and nothing can get him: however
		// long it takes, it does not go by itself.
		const hung = go(down, right, RULES.crash + 5, site);
		expect(hung.crash).not.toBeNull();
		expect([hung.time, hung.hero.x, hung.hero.y]).toEqual([down.time, down.hero.x, down.hero.y]);
		expect(hung.actors).toEqual(down.actors);
		expect(okReady(hung)).toBe(true);
		// OK: it is gone, the press does not make him jump, he has a moment, and the game goes on.
		const ok = pressOk(hung);
		expect(ok.crash).toBeNull();
		expect(ok.hero.jumpHeld).toBe(true);
		expect(ok.shield).toBeGreaterThanOrEqual(RULES.grace);
		const after = go(ok, none, 0.5, site);
		expect(after.time).toBeGreaterThan(down.time);
		// The next one says something else; and a death takes the window with it.
		expect(after.crashes).toBe(1);
		expect(copy.superAle.crash.says.length).toBeGreaterThan(1);
		expect(resume({ ...down, state: 'fell', gone: 5 }, site).crash).toBeNull();
	});

	it('has an endpoint stay shut until he comes close, snap at him, and shut again', () => {
		const api = wide('z');
		const home = first(startPlay(api))?.x ?? 0;
		expect(first(watch(startPlay(api), 1, api))?.mode).toBe('wait');
		const near = { ...startPlay(api), hero: heroAt(16 * TILE, 2 * TILE) };
		// It opens first, where it is: that is the warning.
		const open = first(watch(near, PACE.endpointWarn / 2, api));
		expect([open?.mode, open?.x]).toEqual(['warm', home]);
		// Then it snaps straight at where he is by then, to its left and below its head, as far as it
		// reaches and no further, and comes back.
		const top = first(startPlay(api))?.y ?? 0;
		const reached: number[] = [];
		const xs: number[] = [];
		const ys: number[] = [];
		watch(near, PACE.endpointWarn + PACE.endpointBite, api, (play) => {
			const head = first(play);
			if (!head) return;
			xs.push(head.x);
			ys.push(head.y);
			reached.push(Math.hypot(head.x - home, head.y - top));
		});
		expect(Math.max(...reached)).toBeGreaterThan(PACE.endpointReach - 1);
		expect(Math.max(...reached)).toBeLessThanOrEqual(PACE.endpointReach + 0.001);
		expect(Math.min(...xs)).toBeLessThan(home - PACE.endpointReach / 2);
		expect(Math.max(...ys)).toBeGreaterThan(top);
		expect(Math.max(...xs)).toBe(home);
		// It goes for him in the air as well: jumping over it is no way past.
		let trap = first(startPlay(api)) as Actor;
		const over = { x: trap.x + TILE, y: trap.y - 2 * TILE };
		const up: number[] = [];
		for (let step = 0; step < 60 * (PACE.endpointWarn + PACE.endpointBite); step++) {
			trap = act(trap, over, api).actor;
			up.push(trap.y);
		}
		expect(Math.min(...up)).toBeLessThan(top - PACE.endpointReach / 2);
		// Stateless: with him gone it is shut again, and it never left its root.
		const away = { ...watch(near, 1, api), hero: heroAt(TILE, 2 * TILE) };
		const after = first(watch(away, 3, api));
		expect([after?.mode, after?.x]).toEqual(['wait', home]);
		expect(first(stompOnce(startPlay(api), api))?.mode).toBe('gone');
	});

	describe('Postgres', () => {
		const clearing = wide('e');

		it('sleeps, rears when he comes close, charges the way he was, and sleeps it off', () => {
			expect(first(watch(startPlay(clearing), 1, clearing))?.mode).toBe('wait');
			const near = { ...startPlay(clearing), hero: heroAt(14 * TILE, 2 * TILE) };
			const modes: string[] = [];
			const xs: number[] = [];
			watch(near, PACE.postgresWarn + PACE.postgresRun + 0.5, clearing, (play) => {
				const actor = first(play);
				if (!actor) return;
				xs.push(actor.x);
				if (modes[modes.length - 1] !== actor.mode) modes.push(actor.mode);
			});
			expect(modes).toEqual(['warm', 'charge', 'wait']);
			expect(Math.min(...xs)).toBeLessThan((xs[0] ?? 0) - 2 * TILE);
			// Three times its picture, and its feet are on the floor.
			const actor = first(startPlay(clearing)) as Actor;
			expect(actor.y + bodyOf(actor).dy + bodyOf(actor).height).toBe(3 * TILE);
		});

		it('cannot be got rid of, by a stomp or by debugging: its back is only somewhere to bounce', () => {
			const stomped = stompOnce(startPlay(clearing), clearing);
			expect(first(stomped)?.mode).not.toBe('gone');
			expect(stomped.state).toBe('playing');
			expect(stomped.hero.vy).toBe(-RULES.bounce);
			const actor = first(startPlay(clearing));
			const onIt = {
				...startPlay(clearing),
				debug: { x: 0, y: 0, age: 0, left: 5, length: 5 },
				hero: heroAt((actor?.x ?? 0) + TILE, (actor?.y ?? 0) + TILE),
			};
			expect(first(advance(onIt, none, clearing))?.mode).not.toBe('gone');
		});
	});

	it('has a microservice hover, swoop down to him and up again, and never stray far', () => {
		const sky = wide('s', 0);
		const origin = first(startPlay(sky))?.x ?? 0;
		expect(first(watch(startPlay(sky), 2, sky))?.mode).toBe('wait');
		// Under it and to one side: down it comes, as far as he is, and up again further along.
		const under = { ...startPlay(sky), hero: heroAt(15 * TILE, 2 * TILE) };
		const ys: number[] = [];
		const xs: number[] = [];
		const modes = new Set<string>();
		watch(under, 12, sky, (play) => {
			const bird = first(play);
			if (!bird) return;
			ys.push(bird.y);
			xs.push(bird.x);
			modes.add(bird.mode);
		});
		expect([...modes].sort()).toEqual(['charge', 'wait']);
		expect(Math.max(...ys)).toBeGreaterThan(TILE);
		expect(Math.max(...ys)).toBeLessThan(2 * TILE + PACE.serviceBob);
		expect(Math.min(...xs)).toBe(origin - PACE.serviceSpan);
		for (const x of xs) expect(Math.abs(x - origin)).toBeLessThanOrEqual(PACE.serviceRange);
		expect(first(stompOnce(startPlay(sky), sky))?.mode).toBe('gone');
	});

	it('has a queue lose what is at its head with each stomp, hurry up, and be gone at the third', () => {
		const line = wide('q');
		const whole = first(startPlay(line)) as Actor;
		expect(whole.y + bodyOf(whole).dy + bodyOf(whole).height).toBe(3 * TILE);
		const once = stompOnce(startPlay(line), line);
		const twice = stompOnce(once, line);
		expect([first(once)?.stomps, first(twice)?.stomps]).toEqual([1, 2]);
		expect(bodyOf(first(once) as Actor).width).toBeLessThan(bodyOf(whole).width);
		expect(bodyOf(first(twice) as Actor).width).toBeLessThan(bodyOf(first(once) as Actor).width);
		expect(PACE.queue[1]).toBeGreaterThan(PACE.queue[0]);
		expect(PACE.queue[2]).toBeGreaterThan(PACE.queue[1]);
		expect(first(stompOnce(twice, line))?.mode).toBe('gone');
	});

	it('has batch jobs loop together from where they are written, on and on, without a rest', () => {
		const roost = arena([
			`${'.'.repeat(16)}b.b.b${'.'.repeat(5)}`,
			'.'.repeat(26),
			`.@${'.'.repeat(22)}F.`,
			'#'.repeat(26),
		]);
		const homes = startPlay(roost).actors.map((bat) => bat.x);
		const tops = startPlay(roost).actors.map((bat) => bat.y);
		// Half-way round they are all at the bottom of the loop, under where they were written.
		const out = watch(startPlay(roost), PACE.batchFlight / 2, roost);
		expect(out.actors.map((bat) => bat.mode)).toEqual(['charge', 'charge', 'charge']);
		for (const [index, bat] of out.actors.entries())
			expect(bat.y).toBeGreaterThan((tops[index] ?? 0) + PACE.batchDrop * 2 - 2);
		// Round again, and straight on into the next loop: never hanging still.
		for (let loop = 1; loop <= 3; loop++) {
			const later = watch(startPlay(roost), loop * PACE.batchFlight + PACE.batchFlight / 4, roost);
			expect(later.actors.map((bat) => bat.mode)).toEqual(['charge', 'charge', 'charge']);
			later.actors.forEach((bat, index) => {
				expect(Math.abs(bat.x - (homes[index] ?? 0))).toBeGreaterThan(PACE.batchSpan / 2);
			});
		}
	});

	it('has a piranha jump out of its water and go back, with nothing of it to touch in between', () => {
		const pond = arena([
			'.'.repeat(12),
			'.'.repeat(12),
			'.@........F.',
			'#####p######',
			'#####~######',
		]);
		expect([...pond.lava]).toEqual([5]);
		const ys: number[] = [];
		const modes = new Set<string>();
		watch(startPlay(pond), PACE.piranhaEvery * 2, pond, (play) => {
			const fish = first(play);
			if (!fish) return;
			ys.push(fish.y);
			modes.add(fish.mode);
		});
		// The water's surface is the top of the tile it is written in.
		expect(Math.max(...ys)).toBe(3 * TILE);
		expect(Math.min(...ys)).toBeLessThan(3 * TILE - PACE.piranhaUp + 1);
		expect([...modes].sort()).toEqual(['charge', 'down', 'walk']);
		expect(PACE.piranhaJump).toBeLessThan(PACE.piranhaEvery);
	});

	it('has the piranhas in the same water jump one after another, each as the last is at the top', () => {
		const pond = arena([
			'.'.repeat(14),
			'.'.repeat(14),
			'.@..........F.',
			'####p%%p%%p###',
			'####~~~~~~~###',
		]);
		const starts: number[][] = [[], [], []];
		const was = pond.spawns.map(() => true);
		watch(startPlay(pond), PACE.piranhaEvery * 2, pond, (play) => {
			play.actors.forEach((fish, index) => {
				const under = fish.mode === 'down';
				if (was[index] && !under) starts[index]?.push(play.time);
				was[index] = under;
			});
		});
		const [a, b, c] = starts.map((times) => times[0] as number);
		expect((b as number) - (a as number)).toBeCloseTo(PACE.piranhaJump / 2, 1);
		expect((c as number) - (b as number)).toBeCloseTo(PACE.piranhaJump / 2, 1);
	});

	it('has lily pads on the water: what a broken block is in the jungle, and it sinks under him', () => {
		const pond = levelOf({
			id: 'pond',
			zones: [{ until: 12, theme: 'backend' }],
			rows: ['.'.repeat(12), '.'.repeat(12), '.@........F.', '####%%######', '####~~######'],
		});
		expect([...pond.lava]).toEqual([4, 5]);
		expect('pad' in SCENERY.backend && 'pool' in SCENERY.backend).toBe(true);
		let play: Play = { ...startPlay(pond), hero: heroAt(4.5 * TILE, 2 * TILE) };
		for (let t = 0; t < BROKEN.hold - 0.1; t += DT) play = advance(play, none, pond);
		expect([play.state, play.hero.grounded]).toEqual(['playing', true]);
		// It sinks, and the water has him.
		for (let step = 0; step < 90 && play.state === 'playing'; step++)
			play = advance(play, none, pond);
		expect(play.state).toBe('fell');
	});

	it('brings everyone back after a death: whoever he got rid of is there again', () => {
		const line = wide('q');
		const once = stompOnce(startPlay(line), line);
		const cleared = {
			...once,
			actors: once.actors.map((actor) => ({ ...actor, mode: 'gone' as const })),
		};
		const back = resume({ ...cleared, state: 'fell', gone: 5 }, line);
		expect(back.actors).toEqual(startPlay(line).actors);
	});

	it('cuts a run of lily pads into pads two wide, and each sinks by itself', () => {
		const pond = levelOf({
			id: 'pond',
			zones: [{ until: 12, theme: 'backend' }],
			rows: ['.'.repeat(12), '.'.repeat(12), '.@........F.', '###%%%%%####', '###~~~~~####'],
		});
		expect([3, 4, 5, 6, 7].map((col) => pieceAt(pond, col, 3))).toEqual([
			[3, 4],
			[3, 4],
			[5, 6],
			[5, 6],
			[7],
		]);
		// Standing on the first, only the first starts to go.
		const landed = advance({ ...startPlay(pond), hero: heroAt(3.2 * TILE, 2 * TILE) }, none, pond);
		expect([...landed.shaken.keys()].map((index) => index % pond.cols)).toEqual([3, 4]);
	});

	it('has a tortoise: a slider that takes its time', () => {
		const pond = arena(['........', '.@....F.', '##uuuu##', '##~~~~##']);
		expect(pond.lifts).toEqual([{ kind: 'tortoise', x: 2 * TILE, y: 2 * TILE, length: 4 * TILE }]);
		const at = (time: number) => platformsAt(pond, time)[0]?.x;
		expect(at(0)).toBe(2 * TILE);
		expect(at(LIFT.tortoise / 2)).toBeCloseTo(4 * TILE);
		expect(at(LIFT.tortoise)).toBeCloseTo(2 * TILE);
		expect(LIFT.tortoise).toBeGreaterThan(LIFT.slider);
	});

	describe('a memory leak', () => {
		// A block a tile over the water, in the middle of the stretch where it rises.
		const leak = levelOf({
			id: 'leak',
			zones: [{ until: 12, theme: 'backend', flood: { from: 4, until: 9, rise: 20, top: 40 } }],
			rows: ['.'.repeat(12), '.'.repeat(12), '.@.....=...F', '####~~~~~###', '####~~~~~###'],
		});
		const onBlock = (): Play => ({ ...startPlay(leak), hero: heroAt(7 * TILE, TILE) });
		const steps = (play: Play, seconds: number) => {
			let p = play;
			for (let t = 0; t < seconds; t += DT) p = advance(p, none, leak);
			return p;
		};

		it('does nothing while he is outside it', () => {
			const waited = steps(startPlay(leak), 3);
			expect([waited.state, waited.flood]).toEqual(['playing', 0]);
		});

		it('rises while he is in it, as far as it goes, and has him if he stays', () => {
			const soon = steps(onBlock(), 0.5);
			expect(soon.state).toBe('playing');
			expect(soon.flood).toBeCloseTo(10, 0);
			const late = steps(onBlock(), 2);
			expect(late.state).toBe('fell');
			expect(late.flood).toBeLessThanOrEqual(40);
		});

		it('goes down again once he is out of it, and is gone when he comes back from the dead', () => {
			const out: Play = { ...startPlay(leak), flood: 30 };
			expect(steps(out, 1).flood).toBe(0);
			const dead = steps(onBlock(), 2);
			expect(resume({ ...dead, gone: 5 }, leak).flood).toBe(0);
		});
	});

	it('has Kafka fly about, throw events at him, and take one stomp', () => {
		const stream = wide('k', 0);
		const sent: Play['shots'][number][] = [];
		const xs: number[] = [];
		let before = new Set<Play['shots'][number]>();
		const near = { ...startPlay(stream), hero: heroAt(12 * TILE, 2 * TILE) };
		watch(near, 6, stream, (play) => {
			sent.push(...play.shots.filter((shot) => !before.has(shot) && shot.age === 0));
			before = new Set(play.shots);
			xs.push(first(play)?.x ?? 0);
		});
		expect(sent.length).toBeGreaterThan(2);
		// Aimed at him: he is below and to the left of it.
		expect(sent.every((shot) => shot.kind === 'event' && shot.vy > 0 && shot.vx < 0)).toBe(true);
		expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(40);
		expect(PACE.kafkaStomps).toBe(1);
		expect(first(stompOnce(startPlay(stream), stream))?.mode).toBe('gone');
	});

	it('keeps the stomps of the few that take more than one', () => {
		expect([PACE.javaStomps, PACE.k8sStomps, QUEUE.length]).toEqual([3, 5, 3]);
	});

	// Whatever flies never shoots upwards: coming down on it from above is always safe.
	for (const [name, enemy] of [
		['Node', 'n'],
		['Kafka', 'k'],
	] as const)
		it(`has ${name} hold fire while the hero is above it, and never shoot upwards`, () => {
			const sky = wide(enemy, 1);
			const flier = first(startPlay(sky));
			// Held above it and a little to one side, as if coming down on it, the whole time.
			let play: Play = startPlay(sky);
			let thrown = 0;
			for (let step = 0; step < 60 * 6; step++) {
				const hero = { ...heroAt((flier?.x ?? 0) - 2 * TILE, -2 * TILE), grounded: false };
				play = watch({ ...play, hero }, DT, sky);
				thrown += play.shots.length;
			}
			expect(thrown).toBe(0);
			// Below it, he is shot at: level or downwards, never up.
			const ups: number[] = [];
			const under = { ...startPlay(sky), hero: heroAt((flier?.x ?? 0) - 4 * TILE, 2 * TILE) };
			watch(under, 6, sky, (seen) => ups.push(...seen.shots.map((shot) => shot.vy)));
			expect(ups.length).toBeGreaterThan(0);
			expect(Math.min(...ups)).toBeGreaterThanOrEqual(0);
		});

	it('has lava: touching its surface is enough', () => {
		const pool = arena(['........', '........', '.@....F.', '###~~###']);
		expect([...pool.lava]).toEqual([3, 4]);
		// Standing beside it is fine; dropped onto it, he is gone before he has sunk a tile.
		expect(go(startPlay(pool), none, 1, pool).state).toBe('playing');
		let play: Play = { ...startPlay(pool), hero: { ...heroAt(3.5 * TILE, TILE), grounded: false } };
		for (let step = 0; step < 60 && play.state === 'playing'; step++)
			play = advance(play, none, pool);
		expect(play.state).toBe('fell');
		expect(play.hero.y).toBeLessThan(3 * TILE + TILE / 2);
	});

	it('has lava in level 2, and only below its frontend', () => {
		const level2 = levels[1]?.level;
		if (!level2) throw new Error('level 2');
		expect(level2.lava.size).toBeGreaterThan(0);
		for (const col of level2.lava)
			expect(level2.zones.find((zone) => col * TILE < zone.to)?.theme).not.toBe('frontend');
		expect(level1.lava.size).toBe(0);
	});

	describe('the third party', () => {
		const field = arena(['..........', '..........', '.@...t..F.', '###~~~~###', '###~~~~###']);

		it('runs on lava, to and fro about where it is written, with a rest at each end', () => {
			const xs: number[] = [];
			const modes: string[] = [];
			watch(startPlay(field), 6, field, (play) => {
				const actor = first(play);
				if (!actor) return;
				xs.push(actor.x);
				if (modes[modes.length - 1] !== actor.mode) modes.push(actor.mode);
			});
			const home = 5 * TILE;
			expect(Math.min(...xs)).toBe(home - PACE.thirdReach);
			expect(Math.max(...xs)).toBe(home + PACE.thirdReach);
			expect(modes.slice(0, 4)).toEqual(['charge', 'wait', 'charge', 'wait']);
			// Its feet are on the lava's surface, give or take the gap under its drawing.
			const actor = first(startPlay(field)) as Actor;
			const feet = actor.y + bodyOf(actor).dy + bodyOf(actor).height;
			expect(field.height - 2 * TILE - feet).toBeGreaterThanOrEqual(0);
			expect(field.height - 2 * TILE - feet).toBeLessThan(6);
		});

		it('cannot be got rid of, and its back bounces him higher than anyone else but a whale', () => {
			const stomped = stompOnce(startPlay(field), field);
			expect(first(stomped)?.mode).not.toBe('gone');
			expect(stomped.state).toBe('playing');
			expect(stomped.hero.vy).toBe(-PACE.thirdBounce);
			expect(PACE.thirdBounce).toBeGreaterThan(RULES.bounce);
			const actor = first(startPlay(field));
			const onIt = {
				...startPlay(field),
				debug: { x: 0, y: 0, age: 0, left: 5, length: 5 },
				hero: heroAt(actor?.x ?? 0, (actor?.y ?? 0) + TILE),
			};
			expect(first(advance(onIt, none, field))?.mode).not.toBe('gone');
		});

		it('is the only way over the lava field in hell: wider than the screen, four of them on it', () => {
			const level2 = levels[1]?.level as Level;
			const runners = level2.spawns.filter((one) => one.kind === 'third');
			expect(runners).toHaveLength(4);
			for (const one of runners) expect(zoneAt(level2, one.x).theme).toBe('hell');
			// The run of lava they are over: twenty-four tiles, more than a screen's width, with all
			// four on it, and each running over lava only, a tile to spare (owner, 2026-12-17).
			const first = Math.min(...runners.map((one) => one.x / TILE));
			let from = first;
			let to = first;
			while (level2.lava.has(from - 1)) from--;
			while (level2.lava.has(to + 1)) to++;
			expect(to - from + 1).toBe(24);
			for (const one of runners) {
				const body = bodyOf(one);
				const left = (one.x - PACE.thirdReach + body.dx) / TILE;
				const right = (one.x + PACE.thirdReach + body.dx + body.width) / TILE;
				expect(left, `${one.x / TILE}`).toBeGreaterThanOrEqual(from + 1);
				expect(right, `${one.x / TILE}`).toBeLessThanOrEqual(to);
			}
		});
	});

	describe('Kubernetes', () => {
		// Its arena: a stair up towards the tower, the tower at the far end, a pipeline past it.
		const rows = (extra = '') => [
			'.'.repeat(34),
			`${extra.padEnd(34, '.')}`,
			'.'.repeat(34),
			'.'.repeat(34),
			`${'.'.repeat(20)}=.....v...^...`,
			`${'.'.repeat(19)}==.....||..||..`,
			'.@................===...K.||..||..',
			'#'.repeat(34),
		];
		const cluster = arena(rows());
		const boss = (play: Play) => play.actors.find((actor) => actor.kind === 'k8s');
		const awake = () =>
			watch({ ...startPlay(cluster), hero: heroAt(12 * TILE, 6 * TILE) }, 0.2, cluster);
		/** Watches until it is in a place, and has had time to get there. */
		const until = (play: Play, mode: string, settle = 0) => {
			let p = play;
			for (let step = 0; step < 60 * 30 && boss(p)?.mode !== mode; step++)
				p = watch(p, DT, cluster);
			return watch(p, settle, cluster);
		};
		const shut = (play: Play): Play => ({
			...play,
			actors: play.actors
				.filter((actor) => actor.kind === 'k8s')
				.map((actor) => ({ ...actor, mode: 'pending' as const, clock: 0 })),
		});

		it('is a tower: its eye up high over the floor, at the far end of its arena', () => {
			const tower = boss(startPlay(cluster)) as Actor;
			const floor = 7 * TILE;
			expect(tower.y + bodyOf(tower).height / 2).toBe(floor - PACE.k8sEye);
			expect(chamberOf(tower) + reachOf(tower)).toBeGreaterThan(tower.x);
			expect(chamberOf(tower) + reachOf(tower)).toBeLessThan(tower.x + bodyOf(tower).width);
		});

		it('leaves no corner of its arena safe: its fire reaches each wall, and containers drop on him', () => {
			const tower = boss(startPlay(cluster)) as Actor;
			const wall = chamberOf(tower) - reachOf(tower);
			const gazes = Array.from({ length: 600 }, (_, step) =>
				gazeOf({ ...tower, clock: step * 0.02 }),
			);
			expect(Math.min(...gazes) - wall).toBeLessThan(TILE / 2);
			// The first container of a round drops where he stands, even right against the wall.
			const hero = { x: wall + 6, y: 6 * TILE };
			const thrown = act({ ...tower, mode: 'throw', clock: 0, cool: 0, step: 0 }, hero, cluster);
			const middle =
				(thrown.born?.x ?? 0) + bodyOf({ kind: 'whale' }).dx + bodyOf({ kind: 'whale' }).width / 2;
			expect(Math.abs(middle - hero.x)).toBeLessThan(TILE);
		});

		it('sleeps until the hero is in its arena', () => {
			expect(boss(watch(startPlay(cluster), 1, cluster))?.mode).toBe('wait');
			expect(boss(awake())?.mode).toBe('high');
		});

		it('goes round, its gaze and then its throwing, and never shuts by itself', () => {
			const seen: string[] = [];
			watch(awake(), 30, cluster, (play) => {
				const mode = boss(play)?.mode ?? '';
				if (seen[seen.length - 1] !== mode) seen.push(mode);
			});
			expect(seen.slice(0, 4)).toEqual(['high', 'throw', 'high', 'throw']);
			expect(seen).not.toContain('pending');
		});

		it('rains fire where it looks, straight down, and looks all over its arena', () => {
			const fallen: Play['shots'][number][] = [];
			const tower = boss(startPlay(cluster)) as Actor;
			watch(awake(), PACE.k8sHigh[0] - 0.3, cluster, (play) =>
				fallen.push(...play.shots.filter((shot) => shot.age === 0)),
			);
			expect(fallen.length).toBeGreaterThan(5);
			expect(fallen.every((shot) => shot.kind === 'ember' && shot.vx === 0 && shot.vy > 0)).toBe(
				true,
			);
			const xs = fallen.map((shot) => shot.x);
			for (const x of xs) expect(Math.abs(x - chamberOf(tower))).toBeLessThan(reachOf(tower));
			expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(5 * TILE);
		});

		it('drops containers into its arena, and throws OOM fireballs at him', () => {
			const kinds = new Set<string>();
			let whales = 0;
			watch(until(awake(), 'throw'), 4.4, cluster, (play) => {
				for (const shot of play.shots) kinds.add(shot.kind);
				whales = Math.max(whales, play.actors.filter((actor) => actor.kind === 'whale').length);
			});
			expect(whales).toBeGreaterThan(0);
			expect(kinds.has('oom')).toBe(true);
		});

		it('shuts when a container he stomps is kicked back into its eye, which hurts nobody', () => {
			const tower = { ...(boss(awake()) as Actor), mode: 'throw' as const, cool: 9 };
			const whale = {
				...spawn({ kind: 'whale', x: 6 * TILE, y: 6 * TILE }),
				mode: 'walk' as const,
			};
			const body = bodyOf(whale);
			let play: Play = {
				...startPlay(cluster),
				talk: null,
				met: new Set(['k8s' as const]),
				actors: [tower, whale],
				hero: {
					...heroAt(0, 0),
					x: whale.x + body.dx + body.width / 2 - BOX.width / 2,
					y: whale.y + body.dy - 30,
					grounded: false,
					airTime: 1,
				},
			};
			let kicked = false;
			for (let step = 0; step < 120 && boss(play)?.mode !== 'pending'; step++) {
				play = advance(play, none, cluster);
				kicked ||= play.shots.some((shot) => shot.kind === 'kicked');
			}
			expect(kicked).toBe(true);
			expect(boss(play)?.mode).toBe('pending');
			// The container is gone, and no longer kept.
			expect(play.actors.some((actor) => actor.kind === 'whale')).toBe(false);
			expect([play.state, play.connections]).toEqual(['playing', CONNECTIONS.start]);
			// Shut, it opens again by itself.
			expect(boss(watch(play, (PACE.k8sPending[0] ?? 3) + 0.2, cluster))?.mode).toBe('high');
		});

		it('has an eye that forgives: touched at the top it is a bounce, lower down a hit', () => {
			const tower = { ...(boss(awake()) as Actor), mode: 'high' as const, cool: 9 };
			const body = bodyOf(tower);
			const at = (feet: number): Play => ({
				...startPlay(cluster),
				talk: null,
				met: new Set(['k8s' as const]),
				actors: [tower],
				hero: { ...heroAt(tower.x + body.dx - BOX.width + 2, feet - BOX.height), grounded: false },
			});
			const onHead = advance(at(tower.y + PACE.k8sHead - 3), none, cluster);
			expect(onHead.state).toBe('playing');
			expect(onHead.hero.vy).toBeLessThan(0);
			expect(onHead.connections).toBe(CONNECTIONS.start);
			expect(advance(at(tower.y + body.height - 2), none, cluster).state).toBe('fell');
		});

		it('can only be stomped while it is shut, and opens again at once', () => {
			const open = stompOnce(awake(), cluster);
			expect(boss(open)?.stomps).toBe(0);
			const hit = stompOnce(shut(awake()), cluster);
			expect(boss(hit)?.stomps).toBe(1);
			expect(boss(hit)?.mode).toBe('high');
		});

		it('starts over when he dies fighting it: asleep again, and none of the stomps it took', () => {
			const fought = until(awake(), 'throw', 1);
			const hit = fought.actors.map((actor) =>
				actor.kind === 'k8s' ? { ...actor, stomps: 2 } : actor,
			);
			const dead: Play = { ...fought, actors: hit, state: 'fell', gone: RULES.respawn };
			const back = resume(dead, cluster);
			expect(boss(back)?.mode).toBe('wait');
			expect(boss(back)?.stomps).toBe(0);
			expect(boss(back)?.x).toBe(boss(startPlay(cluster))?.x);
			expect(back.actors.some((actor) => actor.kind === 'whale')).toBe(false);
			expect(Math.abs(back.hero.x - back.saved.x)).toBeLessThan(TILE);
		});

		it('keeps everyone else out of the fight: Kafka holds fire while the boss is awake', () => {
			const crowded = arena(rows('.........k'));
			const events = (play: Play) => play.shots.filter((shot) => shot.kind === 'event').length;
			let seen = 0;
			watch({ ...startPlay(crowded), hero: heroAt(2 * TILE, 6 * TILE) }, 4, crowded, (play) => {
				seen = Math.max(seen, events(play));
			});
			expect(seen).toBeGreaterThan(0);
			let during = 0;
			let woke = false;
			watch({ ...startPlay(crowded), hero: heroAt(12 * TILE, 6 * TILE) }, 6, crowded, (play) => {
				const k8s = play.actors.find((actor) => actor.kind === 'k8s');
				if (k8s?.mode !== 'wait') woke = true;
				if (woke) during = Math.max(during, events(play));
			});
			expect(woke).toBe(true);
			expect(during).toBe(0);
		});

		it('throws nothing that follows him: an OOM fireball flies straight, and hits what is in its way', () => {
			const ball = { kind: 'oom' as const, x: 3 * TILE, y: 2 * TILE, vx: PACE.oom, vy: 0, age: 0 };
			const next = fly(ball, cluster);
			expect(next && [next.vx, next.vy, next.y]).toEqual([PACE.oom, 0, 2 * TILE]);
			expect(next?.x).toBeCloseTo(3 * TILE + PACE.oom * DT);
			const fresh = startPlay(cluster);
			const onHim = { ...ball, x: fresh.hero.x, y: fresh.hero.y, vx: 0 };
			const hit: Play = { ...fresh, talk: null, shots: [onHim] };
			expect(advance(hit, none, cluster).connections).toBeLessThan(CONNECTIONS.start);
		});

		it('keeps the pipeline shut while it lives', () => {
			const onPipe = { ...awake(), hero: heroAt(26.5 * TILE, 4 * TILE), shield: 99 };
			expect(guarded(onPipe, cluster)).toBe(true);
			expect(advance(onPipe, { ...none, down: true }, cluster).hero.x).toBe(onPipe.hero.x);
		});

		it('takes five stomps, and everything it threw goes with it', () => {
			let play = awake();
			for (let n = 1; n <= PACE.k8sStomps; n++) {
				const pending = shut(play);
				const whale = {
					...spawn({ kind: 'whale', x: 2 * TILE, y: 6 * TILE }),
					mode: 'walk' as const,
				};
				const last = n === PACE.k8sStomps;
				play = stompOnce(
					{ ...pending, actors: last ? [...pending.actors, whale] : pending.actors },
					cluster,
				);
				expect(boss(play)?.stomps).toBe(n);
			}
			expect(boss(play)?.mode).toBe('gone');
			expect(play.actors.every((actor) => actor.mode === 'gone')).toBe(true);
			expect(play.shots).toEqual([]);
			expect(guarded(play, cluster)).toBe(false);
		});
	});

	it('draws the third party as a goblin, and the DevOps guy as a wizard', () => {
		expect(ENEMY.third).toHaveLength(16);
		expect(DEVOPS).toHaveLength(16);
		for (const row of [...ENEMY.third, ...DEVOPS]) expect(row).toHaveLength(16);
	});

	it('comes back beside the DevOps guy, who saves his place like QA', () => {
		const desk = levelOf({ id: 'desk', rows: ['.@.O.....F', '######..##'] });
		let play = startPlay(desk);
		for (let step = 0; step < 600 && play.state !== 'fell'; step++) {
			while (play.talk) play = readOn(play);
			play = advance(play, right, desk);
		}
		for (let t = 0; t < RULES.respawn; t += DT) play = advance(play, none, desk);
		expect(resume(play, desk).hero.x).toBe(heroAt(3 * TILE, 0).x);
	});

	it('carries connections over into the next level', () => {
		expect(startPlay(level1, 5000).connections).toBe(5000);
		expect(startPlay(level1).connections).toBe(CONNECTIONS.start);
	});
});

describe('what moves', () => {
	const arena = (rows: string[]) => levelOf({ id: 'arena', rows });
	const still = (play: Play, seconds: number, level: Level, input: Input = none) => {
		let p: Play = { ...play, talk: null };
		for (let t = 0; t < seconds; t += DT) p = advance(p, input, level);
		return p;
	};
	/** Standing on the first platform, as it is at the start. */
	const aboard = (level: Level): Play => {
		const [first] = platformsAt(level, 0);
		if (!first) throw new Error('a platform');
		return { ...startPlay(level), talk: null, hero: heroAt(first.x + 8, first.y - TILE) };
	};

	it('has a slider carry him along its track, there and back', () => {
		const level = arena(['.........F', '.@........', '##------##', '##......##']);
		const [slider] = level.lifts;
		expect(slider).toEqual({ kind: 'slider', x: 2 * TILE, y: 2 * TILE, length: 6 * TILE });
		const start = aboard(level);
		const half = still(start, LIFT.slider / 2, level);
		// Half-way through its round it is at the far end, and so is he, still standing.
		expect(half.hero.grounded).toBe(true);
		expect(half.hero.x - start.hero.x).toBeCloseTo(6 * TILE - LIFT.thumb, 0);
		expect(half.state).toBe('playing');
		const back = still(half, LIFT.slider / 2, level);
		expect(back.hero.x).toBeCloseTo(start.hero.x, 0);
	});

	it('can be landed on from above, and jumped through from below', () => {
		const level = arena([
			'.........F',
			'..........',
			'..------..',
			'..........',
			'.@........',
			'##########',
		]);
		// From the floor under its left end he jumps up through it, and comes down onto it.
		const under = { ...startPlay(level), talk: null, hero: heroAt(2 * TILE + 8, 4 * TILE) };
		const up = still(under, 0.1, level, { ...none, jump: true });
		expect(up.hero.vy).toBeLessThan(0);
		let play = up;
		for (let step = 0; step < 90 && !(play.hero.grounded && play.hero.y < 3 * TILE); step++)
			play = advance(play, { ...none, jump: true }, level);
		expect(play.hero.grounded).toBe(true);
		expect(play.hero.y + BOX.height).toBeCloseTo(2 * TILE, 0);
	});

	it('has a scroll bar take him up, and the camera with him', () => {
		const rows = Array.from({ length: 12 }, () => '.'.repeat(10));
		const tall = arena([
			...rows.map((row, r) => (r >= 2 ? `${row.slice(0, 5)}:${row.slice(6)}` : row)),
			'.@.......F',
			'##########',
		]);
		const [scroll] = tall.lifts;
		expect(scroll).toEqual({ kind: 'scroll', x: 5 * TILE, y: 2 * TILE, length: 10 * TILE });
		const start = aboard(tall);
		const top = still(start, LIFT.scroll / 2, tall);
		expect(top.hero.grounded).toBe(true);
		expect(start.hero.y - top.hero.y).toBeCloseTo(9 * TILE, 0);
		// The picture has gone up with him: he is still on screen.
		expect(top.look).toBeLessThan(start.look);
		expect(top.hero.y).toBeGreaterThan(top.look);
		expect(top.hero.y + BOX.height).toBeLessThan(top.look + 200);
	});

	it('has a spinner whose dots go round, and carry whoever stands on one', () => {
		const rows = Array.from({ length: 8 }, () => '.'.repeat(12));
		const level = arena([
			...rows.slice(0, 4),
			'.....*......',
			...rows.slice(5),
			'.@........F.',
			'############',
		]);
		const dots = platformsAt(level, 0);
		expect(dots).toHaveLength(LIFT.dots);
		const [spinner] = level.lifts;
		for (const dot of dots)
			expect(
				Math.hypot(dot.x + LIFT.dot / 2 - (spinner?.x ?? 0), dot.y - (spinner?.y ?? 0)),
			).toBeCloseTo(LIFT.radius);
		const start = aboard(level);
		const later = still(start, 1, level);
		const [dot] = platformsAt(level, later.time);
		expect(later.hero.grounded).toBe(true);
		expect(later.hero.y + BOX.height).toBeCloseTo(dot?.y ?? 0, 0);
		expect(later.hero.x).not.toBeCloseTo(start.hero.x, 0);
	});

	it('has a progress bar that is a bridge only while it is full', () => {
		const { fill, full, drain } = LIFT.progress;
		expect(filled(0)).toBe(0);
		expect(filled(fill + full / 2)).toBe(1);
		expect(filled(fill + full + drain + 0.1)).toBe(0);
		const level = arena(['.........F', '.@........', '##______##', '##......##']);
		// Put on the far end of it while it is full, he stands; left there, it empties under him.
		const on: Play = {
			...startPlay(level),
			talk: null,
			time: fill + 0.1,
			hero: heroAt(6 * TILE, TILE),
		};
		const held = still(on, 1, level);
		expect(held.hero.grounded).toBe(true);
		expect(still(held, full + drain, level).state).toBe('fell');
	});

	it("is in level 2: the frontend's, a log and two tortoises in the jungle; in hell, Docker's whales and Terraform's bridge", () => {
		const level2 = levels[1]?.level;
		if (!level2) throw new Error('level 2');
		const where = (theme: string) =>
			level2.lifts
				.filter((lift) => level2.zones.find((zone) => lift.x < zone.to)?.theme === theme)
				.map((lift) => lift.kind)
				.sort();
		// A spinner over the pit on each side of the walled garden, and six more to climb: three up,
		// and four in a line at the top.
		expect(where('frontend')).toEqual(['scroll', 'slider', ...Array(8).fill('spinner')]);
		// In the jungle a slider is a log: both float.
		expect(where('backend')).toEqual(['slider', 'tortoise', 'tortoise']);
		expect(where('hell').sort()).toEqual(['progress', 'stream']);
		expect(level1.lifts).toHaveLength(0);
	});
});

describe('the map', () => {
	/** Walks until he is standing somewhere, and says how many steps that took. */
	const arrive = (from: ReturnType<typeof standingAt>) => {
		let trip = from;
		let steps = 0;
		while (walking(trip) && steps < 60 * 20) {
			trip = travel(trip);
			steps++;
		}
		return { trip, steps };
	};

	it("puts every place's name just under the pad he stands on (owner)", () => {
		for (const place of PLACES) {
			const name = NAME_SPOTS[place.id];
			expect(name.x).toBe(place.x);
			expect(name.y).toBeGreaterThan(place.y + 4);
			expect(name.y).toBeLessThanOrEqual(place.y + 20);
			expect(name.y + 10).toBeLessThan(MAP_SIZE.height);
		}
	});

	it('has a place for every level', () => {
		expect(PLACES.map((place) => place.level)).toEqual(levels.map((l) => l.level.id));
		expect(ROADS).toHaveLength(PLACES.length - 1);
		levels.forEach((entry, index) => {
			expect(placeOf(entry.level.id)).toBe(index);
		});
	});

	it('joins the places by roads that turn only at right angles', () => {
		ROADS.forEach((road, index) => {
			expect(road[0]).toEqual(PLACES[index]);
			expect(road[road.length - 1]).toEqual(PLACES[index + 1]);
			for (let corner = 1; corner < road.length; corner++) {
				const from = road[corner - 1];
				const to = road[corner];
				expect(from?.x === to?.x || from?.y === to?.y).toBe(true);
			}
		});
	});

	it('walks him from one place to the next, and back', () => {
		const out = head(standingAt(0), 1);
		expect(walking(out)).toBe(true);
		const there = arrive(out);
		expect(there.trip).toEqual(standingAt(1));
		// Along the road, at the map's pace: no cutting corners.
		const road = ROADS[0] ?? [];
		const length = road
			.slice(1)
			.reduce(
				(sum, to, i) =>
					sum + Math.abs(to.x - (road[i]?.x ?? 0)) + Math.abs(to.y - (road[i]?.y ?? 0)),
				0,
			);
		expect(there.steps).toBe(Math.ceil(length / (MAP_PACE * DT)));
		expect(arrive(head(there.trip, -1)).trip).toEqual(standingAt(0));
	});

	it('has nowhere to go past either end', () => {
		expect(head(standingAt(0), -1)).toEqual(standingAt(0));
		const last = standingAt(PLACES.length - 1);
		expect(head(last, 1)).toEqual(last);
	});

	it('keeps him on the road, and lets him turn round on it', () => {
		let trip = head(standingAt(0), 1);
		for (let step = 0; step < 20; step++) trip = travel(trip);
		const here = whereOn(trip);
		expect(here.y).toBe(PLACES[0]?.y);
		expect(here.x).toBeGreaterThan(PLACES[0]?.x ?? 0);
		expect(here.facing).toBe(1);
		// Pressing the way he is going changes nothing; the other way turns him round on the spot.
		expect(head(trip, 1)).toBe(trip);
		const back = head(trip, -1);
		expect(whereOn(back).x).toBeCloseTo(here.x);
		expect(whereOn(back).facing).toBe(-1);
		expect(arrive(back).trip).toEqual(standingAt(0));
		// As long back as out, give or take the step he turned on.
		expect(Math.abs(arrive(back).steps - 20)).toBeLessThanOrEqual(1);
	});

	it('remembers which places are fixed, and knows when all three are', () => {
		const [code, stack, island] = PLACES;
		if (!code || !stack || !island) throw new Error('three places');
		expect(fixedCount([])).toBe(0);
		const one = withFixed([], code.level);
		expect(isFixedAt(one, code)).toBe(true);
		expect(isFixedAt(one, stack)).toBe(false);
		// Fixing the same one twice is still one.
		expect(withFixed(one, code.level)).toBe(one);
		const two = withFixed(one, stack.level);
		expect(fixedCount(two)).toBe(2);
		expect(allFixed(two)).toBe(false);
		expect(allFixed(withFixed(two, island.level))).toBe(true);
	});

	it('takes only a list of names from storage', () => {
		expect(isFixed(['make-it-better'])).toBe(true);
		expect(isFixed([])).toBe(true);
		// Anything else that might be found there is not a list of levels.
		expect(isFixed(2)).toBe(false);
		expect(isFixed([1])).toBe(false);
	});

	it('has a name for every place', () => {
		for (const place of PLACES) expect(copy.superAle.map.places[place.id].name).toBeTruthy();
	});
});

describe('the tiny alphabet', () => {
	it('writes every letter of every name plate', () => {
		for (const name of Object.values(copy.superAle.names)) {
			let pixels = 0;
			write(() => pixels++, name, 0, 0, '');
			// No letter is missing: each one is at least five pixels.
			expect(pixels).toBeGreaterThanOrEqual(name.length * 5);
			expect(widthOf(name)).toBe(name.length * 4 - 1);
		}
	});
});

describe('the drawings of people, and the sceneries', () => {
	it('draws him peeking on the title screen: bald, shining, sideburns against each ear', () => {
		const pixels: { x: number; y: number; colour: string }[] = [];
		const rect: Rect = (x, y, width, height, colour) => {
			for (let dx = 0; dx < width; dx++)
				for (let dy = 0; dy < height; dy++) pixels.push({ x: x + dx, y: y + dy, colour });
		};
		peeking(rect, PEEK.cx, PEEK.top, PEEK.width);
		const half = PEEK.width / 2;
		for (const { x, y } of pixels) {
			expect(Math.abs(x - PEEK.cx)).toBeLessThanOrEqual(half + 12);
			expect(y).toBeGreaterThanOrEqual(PEEK.top - 1);
		}
		// Shining: white on top of his head.
		const top = pixels.filter((one) => one.y < PEEK.top + 20 && one.colour === '#ffffff');
		expect(top.length).toBeGreaterThan(10);
		// Sideburns, both sides, on the very edge of his face, and none above his ears: bald.
		const burns = pixels.filter((one) => one.colour === '#5c3f30' || one.colour === '#6e6058');
		const left = burns.filter((one) => one.x < PEEK.cx);
		const right = burns.filter((one) => one.x > PEEK.cx);
		expect([left.length > 20, right.length > 20]).toEqual([true, true]);
		// On every row, nothing further out than the sideburn but the ear and the outline.
		for (const one of burns) {
			const side = Math.sign(one.x - PEEK.cx);
			const out = pixels.filter((p) => p.y === one.y && Math.sign(p.x - PEEK.cx) === side);
			const far = Math.max(...out.map((p) => Math.abs(p.x - PEEK.cx)));
			expect(far - Math.abs(one.x - PEEK.cx)).toBeLessThan(16);
		}
		const eyes = Math.round(PEEK.top + PEEK.width * 0.66);
		expect(Math.min(...burns.map((one) => one.y))).toBeGreaterThanOrEqual(eyes - 8);
	});

	it('every row of a drawing is as wide as its first, in colours the palette has', () => {
		const drawings = { PRODUCT, MARKETING, SALES, LEGAL, CARE, MANAGEMENT, PROMPTER, AI };
		for (const [name, rows] of Object.entries(drawings))
			for (const row of rows) {
				expect(row.length, name).toBe(rows[0]?.length);
				for (const char of row) expect(char === '.' || char in COLOURS, name).toBe(true);
			}
	});

	it('Berlin paints a sky to the bottom of the picture, a backdrop, ground and blocks', () => {
		const painted = (
			paint: (rect: (x: number, y: number, w: number, h: number) => void) => void,
		) => {
			const rects: { x: number; y: number; w: number; h: number }[] = [];
			paint((x, y, w, h) => rects.push({ x, y, w, h }));
			return rects;
		};
		const { sky, far, near, ground, block } = SCENERY.berlin;
		const bands = painted((rect) => sky(rect, 320, 200));
		expect(Math.max(...bands.map((band) => band.y + band.h))).toBeGreaterThanOrEqual(200);
		for (const layer of [
			painted((rect) => far(rect)),
			painted((rect) => near(rect, 168)),
			painted((rect) => ground(rect, 0, 0, true, 3)),
			painted((rect) => block(rect, 16, 32)),
		]) {
			expect(layer.length).toBeGreaterThan(4);
			for (const { x, y, w, h } of layer) expect([x, y, w, h].every(Number.isFinite)).toBe(true);
		}
		// What stands behind a pit carries on below the ground line.
		expect(Math.max(...painted((rect) => near(rect, 168)).map((r) => r.y + r.h))).toBeGreaterThan(
			200,
		);
	});
});

describe('Management', () => {
	const hall = levelOf({
		id: 'hall',
		rows: [
			'@........................F',
			'..........................',
			'..........................',
			'##########################',
		],
	});
	const floor = 2 * TILE;
	const boss = (col = 12): Actor => spawn({ kind: 'mgmt', x: col * TILE, y: floor });
	const heroAtX = (x: number) => ({ x, y: floor + 8 });
	/** Everything a boss does in some seconds, with the hero standing still at `x`. */
	const watch = (start: Actor, x: number, seconds: number) => {
		let actor = start;
		const shots: string[] = [];
		for (let step = 0; step < seconds * 60; step++) {
			const acted = act(actor, heroAtX(x), hall);
			actor = acted.actor;
			if (acted.shot) shots.push(acted.shot.kind);
		}
		return { actor, shots };
	};

	it('is a boss, written as B, asleep until he comes', () => {
		const written = levelOf({ id: 'one', rows: ['@.....F', '..B....', '#######'] });
		expect(written.spawns.map((one) => one.kind)).toEqual(['mgmt']);
		expect(isBoss(boss())).toBe(true);
		expect(watch(boss(), 0, 2).actor.mode).toBe('wait');
	});

	it('Management does the same round every time: a run to one end, a walk all the way back, a call', () => {
		const stood = boss();
		expect(stood.y + bodyOf(stood).dy + bodyOf(stood).height).toBe(floor + TILE);
		const middle = 12 * TILE + TILE / 2;
		/** What he does, part by part, until the phone has rung twice. */
		const round = () => {
			let actor = stood;
			const parts: string[] = [];
			let highest = stood.y;
			const shots: string[] = [];
			for (
				let step = 0;
				step < 60 * 60 && parts.filter((part) => part === 'call').length < 2;
				step++
			) {
				const acted = act(actor, heroAtX(8 * TILE), hall);
				actor = acted.actor;
				if (acted.shot) shots.push(acted.shot.kind);
				expect(Math.abs(actor.x + 15 - middle)).toBeLessThan(PACE.mgmtReach + TILE);
				const part = actor.mode === 'pending' ? 'call' : actor.size === 1 ? 'back' : 'run';
				if (actor.mode !== 'wait' && parts[parts.length - 1] !== part) parts.push(part);
				// He never leaves the floor (owner: "flying rather than walking on the floor").
				expect(actor.y).toBe(stood.y);
				highest = Math.min(highest, actor.y);
			}
			return { parts, highest, shots };
		};
		const first = round();
		expect(first.parts).toEqual(['run', 'back', 'call', 'run', 'back', 'call']);
		expect(first.highest).toBe(stood.y);
		// One thing after another, always in the same order.
		expect(first.shots.slice(0, 4)).toEqual(['p0', 'urgent', 'money', 'reorg']);
		expect(round()).toEqual(first);
	});

	it('is drawn where he is, his shoes on the floor, whatever he is doing (owner: "still flying")', () => {
		for (const mode of ['wait', 'throw', 'pending', 'down'] as const)
			for (const tick of [0, 8, 10]) {
				const actor: Actor = { ...boss(), mode };
				const drawn: { left: number; right: number; top: number; bottom: number }[] = [];
				const rect: Rect = (x, y, width, height) =>
					drawn.push({ left: x, right: x + width, top: y, bottom: y + height });
				drawActor(rect, actor, tick, 'office', { left: 0, right: 999 }, 0, false);
				const body = bodyOf(actor);
				const bottom = Math.max(...drawn.map((one) => one.bottom));
				// The edge of his shoes goes a pixel into the floor.
				expect([floor + TILE, floor + TILE + 1], `${mode} at ${tick}`).toContain(bottom);
				expect(Math.abs(Math.min(...drawn.map((one) => one.top)) - actor.y - body.dy)).toBeLessThan(
					3,
				);
				const middle = actor.x + body.dx + body.width / 2;
				expect(Math.min(...drawn.map((one) => one.left))).toBeGreaterThanOrEqual(middle - 15);
				expect(Math.max(...drawn.map((one) => one.right))).toBeLessThanOrEqual(middle + 15);
			}
	});

	it('on the phone he stands still, and that is when a stomp counts', () => {
		const calling: Actor = { ...boss(), mode: 'pending', clock: 0 };
		const after = watch(calling, 8 * TILE, 1).actor;
		expect(after.x).toBe(calling.x);
		expect(after.mode).toBe('pending');
		expect(stomp(after).stomps).toBe(1);
	});

	it('his head is forgiving: touching it from the side is a bounce, his body is a hit', () => {
		const room = levelOf({
			id: 'room',
			rows: ['@.........F', '...........', '...........', '...........', '###########'],
		});
		const running: Actor = {
			...spawn({ kind: 'mgmt', x: 5 * TILE, y: 3 * TILE }),
			mode: 'throw',
			cool: 99,
			clock: 0.1,
		};
		const body = bodyOf(running);
		const top = running.y + body.dy;
		const start: Play = { ...startPlay(room), actors: [running], met: new Set(['mgmt' as const]) };
		// Beside his head, level with it, not falling: still a bounce.
		const beside = {
			...heroAt(running.x + body.dx - BOX.width + 2, top + 2 - BOX.height + 8),
			vy: 0,
			grounded: false,
		};
		const bounced = advance({ ...start, hero: beside }, none, room);
		expect(bounced.state).toBe('playing');
		expect(bounced.hero.vy).toBeLessThan(0);
		expect(bounced.connections).toBe(CONNECTIONS.start);
		// Down at his chest: that is a hit, as with anyone.
		const low = {
			...heroAt(running.x + body.dx - BOX.width + 2, top + 22),
			vy: 0,
			grounded: false,
		};
		expect(advance({ ...start, hero: low }, none, room).state).toBe('fell');
	});

	it('after a stomp he does the whole round again: the run first, then the hops', () => {
		// On a call at the right-hand end, where his hops ended.
		const there = boss().x + PACE.mgmtReach;
		const calling: Actor = { ...boss(), x: there, mode: 'pending', dir: 1, size: 1 };
		const hit = stomp(calling);
		expect([hit.mode, hit.size, hit.dir]).toEqual(['throw', 0, -1]);
		// A second later he is still running back, on the ground: not hopping yet.
		const later = watch(hit, 0, 1).actor;
		expect(later.size).toBe(0);
		expect(later.x).toBeLessThan(there - 40);
	});

	it('a stomp counts only while he is on a call, and the third makes him give in', () => {
		const awake = { ...boss(), mode: 'throw' as const };
		expect(stomp(awake).stomps).toBe(0);
		let out: Actor = { ...awake, mode: 'pending' };
		for (let count = 1; count < PACE.mgmtStomps; count++) {
			out = stomp(out);
			expect([out.stomps, out.mode]).toEqual([count, 'throw']);
			out = { ...out, mode: 'pending' };
		}
		const done = stomp(out);
		expect(done.mode).toBe('down');
		expect(beaten(done)).toBe(true);
		expect(watch(done, 8 * TILE, 5).shots).toEqual([]);
	});

	it('a change of position is a fireball like the rest: it flies straight', () => {
		const shot = { kind: 'reorg' as const, x: 100, y: 20, vx: -40, vy: 0, age: 0 };
		const next = fly(shot, hall);
		expect(next && [next.vy, next.y]).toEqual([0, 20]);
		expect(next?.x).toBeLessThan(100);
	});

	it('the button does nothing while a boss is unbeaten, and a death starts the boss over', () => {
		const end = levelOf({
			id: 'end',
			rows: ['@.........', '..........', '..B....F..', '##########'],
		});
		const button = end.button as { x: number; y: number };
		const atButton = { ...heroAt(button.x, button.y + TILE - BOX.height), grounded: true };
		const angry: Actor = {
			...spawn({ kind: 'mgmt', x: 2 * TILE, y: 2 * TILE }),
			mode: 'throw',
			stomps: 2,
			cool: 9,
		};
		const base: Play = { ...startPlay(end), hero: atButton, met: new Set(['mgmt' as const]) };
		expect(advance({ ...base, actors: [angry] }, none, end).stopped).toBeNull();
		expect(advance({ ...base, actors: [{ ...angry, mode: 'down' }] }, none, end).stopped).toBe(0);
		const back = resume({ ...base, actors: [angry], state: 'fell', gone: 5 }, end);
		expect([back.actors[0]?.mode, back.actors[0]?.stomps]).toEqual(['wait', 0]);
	});

	it('the last stomp on a boss has a last word', () => {
		for (const [kind, last] of [
			['mgmt', 'mgmtDone'],
			['ai', 'aiDone'],
			['k8s', 'k8sDone'],
		] as const) {
			const room = levelOf({
				id: 'room',
				rows: ['@.........F', '...........', '...........', '...........', '###########'],
			});
			const waiting: Actor = {
				...spawn({ kind, x: 5 * TILE, y: 3 * TILE }),
				mode: 'pending',
				stomps: PACE[`${kind}Stomps`] - 1,
				cool: 9,
			};
			// The AI stands where its size puts it: let it take its place first.
			const almost = kind === 'ai' ? act(waiting, { x: 0, y: 0 }, room).actor : waiting;
			const body = bodyOf(almost);
			const above = {
				...heroAt(almost.x + body.dx + 2, almost.y + body.dy - BOX.height - 1),
				vy: 120,
				grounded: false,
			};
			let play: Play = { ...startPlay(room), hero: above, actors: [almost], met: new Set([kind]) };
			for (let step = 0; step < 10 && !play.talk; step++) play = advance(play, none, room);
			expect(play.talk?.key, kind).toBe(last);
			expect(copy.superAle.talk[last].lines.length).toBeGreaterThan(0);
		}
	});
});

describe('Level 3, whole: not on a Friday; and the frame of the story', () => {
	const zoneOf = (x: number) => level3.zones.findIndex((zone) => x < zone.to);

	it('is a street, five floors and a roof, each floor a lift above the last', () => {
		expect(level3.zones.map((zone) => zone.theme)).toEqual([
			'berlin',
			'office',
			'office',
			'office',
			'office',
			'office',
			'berlin',
		]);
		expect(level3.zones.map((zone) => zone.sign)).toEqual([
			null,
			'lobby',
			'marketing',
			'sales',
			'legal',
			'top',
			'roof',
		]);
		// One lift out of every stretch but the last, to the stretch after it.
		expect(level3.doors).toHaveLength(level3.zones.length - 1);
		level3.doors.forEach((door, index) => {
			expect(door.lift).toBe(true);
			expect([zoneOf(door.x), zoneOf(door.to.x)]).toEqual([index, index + 1]);
		});
	});

	it('is a race on four floors: the board on each, faster the higher he goes, and none at the top', () => {
		expect(level3.zones.map((zone) => zone.chase)).toEqual([0, 68, 77, 86, 95, 0, 0]);
		const paces = level3.zones.map((zone) => zone.chase).filter((pace) => pace > 0);
		expect([...paces].sort((a, b) => a - b)).toEqual(paces);
		// Never as fast as he walks.
		expect(Math.max(...paces)).toBeLessThan(MOVE.speed);
	});

	it('has a wall over Product in the lobby, so the only way on is through him (owner)', () => {
		const product = level3.people.find((person) => person.who === 'product') as Spot;
		const col = product.x / TILE;
		const feet = product.y / TILE;
		for (let row = 0; row < feet - 1; row++)
			expect(tileAt(level3, col, row), `row ${row}`).not.toBe('air');
		// Room under it for him at his tallest, and only there.
		expect(TALL).toBeLessThan(2 * TILE);
		expect(tileAt(level3, col, feet - 1)).toBe('air');
		expect(tileAt(level3, col, feet)).toBe('air');
	});

	it('has the head of a department at the far end of every floor, then the lift; Product has no floor', () => {
		const floors = ['care', 'marketing', 'sales', 'legal'] as const;
		floors.forEach((who, index) => {
			const floor = index + 1;
			const there = level3.people.filter((person) => zoneOf(person.x) === floor);
			const head = there[there.length - 1];
			expect(head?.who).toBe(who);
			expect(head?.x ?? 0).toBeLessThan(level3.doors[floor]?.x ?? 0);
			// The lobby has Product, by the lift, before anything starts. The rest have nobody.
			expect(there.slice(0, -1).map((person) => person.who)).toEqual(
				floor === 1 ? ['product'] : [],
			);
		});
		// Product twice: in the lobby with the board, and on the roof, once he has landed.
		const product = level3.people.filter((person) => person.who === 'product');
		expect(product.map((person) => [zoneOf(person.x), person.talk])).toEqual([
			[1, 'product3a'],
			[6, 'product3b'],
		]);
	});

	it('has a moka pot out of the lift on every floor, and another half-way on the two climbs (owner)', () => {
		const each = level3.zones.map((zone) =>
			level3.mokas.filter((one) => one.x >= zone.from && one.x < zone.to).sort((a, b) => a.x - b.x),
		);
		expect(each.map((mokas) => mokas.length)).toEqual([0, 1, 1, 2, 2, 1, 0]);
		each.forEach(([first, second], index) => {
			if (!first) return;
			const out = level3.doors[index - 1]?.to as Spot;
			expect(first.y, String(index)).toBe(out.y);
			// The lobby's is past Product, tested below.
			if (index > 1) expect(first.x - out.x, String(index)).toBe(3 * TILE);
			if (!second) return;
			const { from, to } = level3.zones[index] as (typeof level3.zones)[number];
			expect(Math.abs((second.x - from) / (to - from) - 0.5), String(index)).toBeLessThan(0.1);
		});
	});

	it("has the lobby's moka pot just past Product: he is heard out first (owner)", () => {
		let play = startOn(level3, 'lobby');
		if (!play) throw new Error('a lobby');
		const product = level3.people.findIndex((person) => person.who === 'product');
		for (let step = 0; step < 60 * 5 && !play.talk; step++) play = advance(play, right, level3);
		expect([play.talk?.key, play.mokas.size, play.hero.tall]).toEqual(['product3a', 0, false]);
		while (play.talk) play = readOn(play);
		for (let step = 0; step < 60 && !play.hero.tall; step++) play = advance(play, right, level3);
		expect([play.met.has(product), play.mokas.size, play.hero.tall]).toEqual([true, 1, true]);
	});

	it('climbs on its last two racing floors: Sales loses its ground half-way, Legal has none', () => {
		const floor = level3.rows - 2;
		const grounded = (zone: (typeof level3.zones)[number]) => {
			let cols = 0;
			let all = 0;
			for (let col = zone.from / TILE + 2; col < zone.to / TILE - 2; col++) {
				all++;
				if (tileAt(level3, col, floor) !== 'air') cols++;
			}
			return cols / all;
		};
		const [, lobby, marketing, sales, legal] = level3.zones;
		if (!lobby || !marketing || !sales || !legal) throw new Error('four floors');
		expect(grounded(lobby)).toBeGreaterThan(0.8);
		expect(grounded(marketing)).toBeGreaterThan(0.6);
		expect(grounded(sales)).toBeGreaterThan(0.4);
		expect(grounded(sales)).toBeLessThan(0.65);
		expect(grounded(legal)).toBeLessThan(0.25);
		// And the way out of each is far above the way in.
		for (const zone of [sales, legal]) {
			const out = level3.doors.find((door) => door.x >= zone.from && door.x < zone.to);
			const into = level3.doors.find((door) => door.to.x >= zone.from && door.to.x < zone.to);
			expect((into?.to.y ?? 0) - (out?.y ?? 0)).toBeGreaterThanOrEqual(12 * TILE);
		}
		// Every kind of thing that moves is on the last floor.
		const kinds = new Set(
			level3.lifts
				.filter((lift) => lift.x >= legal.from && lift.x < legal.to)
				.map((lift) => lift.kind),
		);
		expect([...kinds].sort()).toEqual(['progress', 'scroll', 'slider', 'spinner', 'swing']);
	});

	it('gets harder floor by floor: more to swing on and more fire to dodge', () => {
		const count = (floor: number) =>
			level3.lifts.filter((lift) => lift.kind === 'swing' && zoneOf(lift.x) === floor).length +
			level3.clocks.filter((clock) => zoneOf(clock.x) === floor).length;
		const each = [1, 2, 3, 4].map(count);
		expect(each[0]).toBeGreaterThan(0);
		expect([...each].sort((a, b) => a - b)).toEqual(each);
		expect(each[3]).toBeGreaterThan((each[0] ?? 0) * 3);
	});

	it('starts on the street with three pink pipes, each taller than the last, a recruiter in each', () => {
		const street = level3.zones[0] as (typeof level3.zones)[number];
		expect(street.theme).toBe('berlin');
		const pipes = level3.spawns.filter((one) => one.kind === 'recruiter' && one.x < street.to);
		expect(pipes).toHaveLength(3);
		const cols = pipes.map((one) => one.x / TILE).sort((a, b) => a - b);
		// Apart, not side by side.
		for (let index = 1; index < cols.length; index++)
			expect((cols[index] ?? 0) - (cols[index - 1] ?? 0)).toBeGreaterThanOrEqual(6);
		// How many tiles of pipe stand on the floor under each recruiter.
		const floor = level3.rows - 2;
		const tall = cols.map((col) => {
			let height = 0;
			while (tileAt(level3, col, floor - 1 - height) === 'pipeline') height++;
			return height;
		});
		expect(tall).toEqual([2, 3, 5]);
		// The last is higher than he can jump from the floor: there are steps up to it.
		expect((tall[2] ?? 0) * TILE).toBeGreaterThan(53);
		expect(tileAt(level3, (cols[2] ?? 0) - 2, floor - 3)).toBe('container');
	});

	it('has no enemies but recruiters; Management is the only fight; then Product and the button', () => {
		const fought = level3.spawns.filter((one) => isBoss(one));
		expect(fought.map((one) => one.kind)).toEqual(['mgmt']);
		expect(zoneOf(fought[0]?.x ?? 0)).toBe(5);
		const kinds = new Set(level3.spawns.map((one) => one.kind));
		expect([...kinds].sort()).toEqual(['hunter', 'mgmt', 'recruiter', 'roper']);
		const button = level3.button as { x: number; y: number };
		expect(zoneOf(button.x)).toBe(6);
		const roof = level3.people.filter((person) => zoneOf(person.x) === 6);
		expect(roof.map((person) => person.who)).toEqual(['product']);
		// No QA: stepping out of each lift saves his place already (owner).
		expect(level3.people.filter((person) => person.who === 'qa')).toHaveLength(0);
	});

	it('everyone who speaks in it has a line', () => {
		for (const person of level3.people) expect(person.talk, person.who).not.toBeNull();
	});

	it('the CTO hands out every assignment, and has the last card of the story and the last word', () => {
		for (const key of ['intro1', 'intro2', 'intro3'] as const)
			expect(copy.superAle.talk[key].face).toBe('cto');
	});

	it('gets to the ending on whichever level is finished last, in any order, and only then', () => {
		const ids = PLACES.map((place) => place.level);
		const orders = ids.flatMap((a) =>
			ids.flatMap((b) => ids.filter((c) => a !== b && c !== a && c !== b).map((c) => [a, b, c])),
		);
		expect(orders).toHaveLength(6);
		for (const order of orders) {
			let fixed: Fixed = [];
			const due = order.map((id) => {
				const ends = endsGame(fixed, id);
				fixed = withFixed(fixed, id);
				return ends;
			});
			expect(due).toEqual([false, false, true]);
			// A level played again, before or after the ending, does not bring it.
			for (const id of ids) expect(endsGame(fixed, id)).toBe(false);
			expect(endsGame([order[0] as string], order[0] as string)).toBe(false);
		}
	});

	it('ends in four screens: done, the CTO asks, he says his only words, and it goes on next week', () => {
		expect(copy.superAle.ending).toEqual({
			title: 'Game completed',
			line: 'All tickets are done for this week.',
			asked: 'So. Is it fixed?',
			answer: 'It depends.',
			last: 'To be continued… next week.',
		});
		expect(copy.superAle.names.hero).toBe('Ale');
		// Nowhere else does he speak: nobody in a conversation has his face.
		const faces: string[] = Object.values(copy.superAle.talk).map((talk) => talk.face);
		expect(faces).not.toContain('hero');
	});

	it('names no day before he is in a place: each level has its own, and the story has none', () => {
		const days = Object.values(copy.superAle.levels).map((one) => one.day);
		expect(days.map((day) => day.split(',')[0])).toEqual(['Monday', 'Wednesday', 'Friday']);
		const before = [
			...copy.superAle.story.cards,
			...Object.values(copy.superAle.map.places).map((place) => place.name),
		].join(' ');
		expect(before).not.toMatch(/Monday|Tuesday|Wednesday|Thursday|Friday/);
	});
});

describe('Level 2: one checkbox, three floors down', () => {
	const level2 = levels[1]?.level as Level;
	const zoneOf = (x: number) => level2.zones.find((zone) => x < zone.to)?.theme;

	it('goes down twice: the frontend, the backend, and hell, each a pipeline below the last', () => {
		expect(level2.zones.map((zone) => zone.theme)).toEqual(['frontend', 'backend', 'hell']);
		expect(level2.doors.map((door) => [zoneOf(door.x), zoneOf(door.to.x)])).toEqual([
			['frontend', 'backend'],
			['backend', 'hell'],
		]);
		expect(level2.doors.every((door) => !door.lift)).toBe(true);
	});

	it('has each lead where his floor starts, before anyone else on it', () => {
		for (const [who, theme] of [
			['felead', 'frontend'],
			['belead', 'backend'],
		] as const) {
			const lead = level2.people.find((person) => person.who === who);
			expect(zoneOf(lead?.x ?? -1)).toBe(theme);
			const others = [...level2.people, ...level2.spawns].filter(
				(one) => one !== lead && zoneOf(one.x) === theme,
			);
			expect(Math.min(...others.map((one) => one.x))).toBeGreaterThan(lead?.x ?? 0);
		}
	});

	it('ends in hell: the DevOps guy, then Kubernetes, and no button', () => {
		expect(level2.button).toBeNull();
		const devops = level2.people.find((person) => person.who === 'devops');
		const boss = level2.spawns.find((one) => one.kind === 'k8s');
		expect([zoneOf(devops?.x ?? 0), zoneOf(boss?.x ?? 0)]).toEqual(['hell', 'hell']);
		expect(devops?.x ?? 0).toBeLessThan(boss?.x ?? 0);
		expect(level2.goal).toMatchObject({ x: boss?.x, y: boss?.y });
	});
});

describe('A level that ends with its boss', () => {
	const pit = levelOf({
		id: 'pit',
		rows: ['@..........', '...........', '...........', '.....K.....', '###########'],
	});

	it('has no button, and is not over while the boss stands', () => {
		expect(pit.button).toBeNull();
		const play: Play = { ...startPlay(pit), met: new Set(['k8s' as const]) };
		expect(advance(play, none, pit).state).toBe('playing');
	});

	it('is over once the boss is beaten and has had its last word, and Legal a word after it', () => {
		const start = startPlay(pit);
		const gone = start.actors.map((actor) => ({ ...actor, mode: 'gone' as const }));
		// Still talking: not yet.
		const talking: Play = { ...start, actors: gone, talk: { key: 'k8sDone', line: 0 } };
		expect(advance(talking, none, pit).state).toBe('playing');
		const next = readOn(talking);
		expect(next.talk).toEqual({ key: 'legal2', line: 0 });
		let after = next;
		while (after.talk) after = readOn(after);
		expect(advance(after, none, pit).state).toBe('won');
	});

	it('levels 1 and 2 end that way; level 3 ends at the red button', () => {
		expect(levels.map(({ level }) => level.button === null)).toEqual([true, true, false]);
		expect(level1.spawns.find((one) => one.kind === 'ai')).toMatchObject(level1.goal);
	});
});

describe('The AI', () => {
	const lab = levelOf({
		id: 'lab',
		rows: [
			'.........................',
			'.........................',
			'.........................',
			'.@..........A............',
			'#########################',
		],
	});
	const floor = 4 * TILE;
	const ai = (): Actor => spawn({ kind: 'ai', x: 12 * TILE, y: 3 * TILE });
	const near = { x: 9 * TILE, y: floor - 8 };
	/**
	 * What it does over `seconds`, with the hero standing near: the modes it goes through, what it
	 * throws, who it makes.
	 */
	const watch = (start: Actor, seconds: number) => {
		let actor = start;
		const modes: Actor['mode'][] = [];
		const shots: string[] = [];
		const born: Actor[] = [];
		for (let step = 0; step < seconds * 60; step++) {
			const acted = act(actor, near, lab);
			actor = acted.actor;
			if (modes[modes.length - 1] !== actor.mode) modes.push(actor.mode);
			if (acted.shot) shots.push(acted.shot.kind);
			if (acted.born) born.push(acted.born);
		}
		return { actor, modes, shots, born };
	};

	it('is a boss, asleep until he comes, and stands on the floor in the middle of its arena', () => {
		expect(isBoss(ai())).toBe(true);
		expect(ai().mode).toBe('wait');
		const body = bodyOf(ai());
		expect(ai().y + body.dy + body.height).toBe(floor);
		expect(ai().x + body.dx + body.width / 2).toBe(12 * TILE + TILE / 2);
		expect(act(ai(), { x: 0, y: 0 }, lab).actor.mode).toBe('wait');
	});

	it('talks, throwing walls of text and apologies in turn, then thinks, round after round', () => {
		const seen = watch(ai(), PACE.aiTalk[0] + PACE.aiThink[0] + 1);
		expect(seen.modes).toEqual(['throw', 'pending', 'throw']);
		expect(new Set(seen.shots)).toEqual(new Set(['wall', 'sorry']));
		expect(seen.shots[0]).toBe('wall');
		expect(seen.shots[1]).toBe('sorry');
	});

	it('delegates: a sub-agent walks off as each round starts, and delegates once more itself', () => {
		const seen = watch(ai(), PACE.aiTalk[0] + PACE.aiThink[0] + 0.5);
		expect(seen.born.map((one) => one.kind)).toEqual(['agent']);
		let agent = seen.born[0] as Actor;
		const more: Actor[] = [];
		for (let step = 0; step < PACE.agentLife * 60 + 2; step++) {
			const acted = act(agent, near, lab);
			agent = acted.actor;
			if (acted.born) more.push(acted.born);
		}
		expect(agent.mode).toBe('gone');
		expect(more.map((one) => [one.kind, one.size])).toEqual([['agent', 1]]);
		// And what it delegated to does not delegate again.
		let second = more[0] as Actor;
		let third = 0;
		for (let step = 0; step < PACE.agentLife * 60 + 2; step++) {
			const acted = act(second, near, lab);
			second = acted.actor;
			if (acted.born) third++;
		}
		expect(third).toBe(0);
	});

	it('feels a stomp only while it is thinking, and each one cuts it down a size', () => {
		const talking: Actor = { ...ai(), mode: 'throw' };
		expect(stomp(talking)).toEqual(talking);
		const thinking: Actor = { ...ai(), mode: 'pending' };
		const once = stomp(thinking);
		expect([once.stomps, once.mode]).toEqual([1, 'throw']);
		expect(bodyOf(once).height).toBeLessThan(bodyOf(thinking).height);
		// Still on the floor, still in the middle.
		expect(once.y + bodyOf(once).dy + bodyOf(once).height).toBe(floor);
		const twice = stomp({ ...once, mode: 'pending' });
		expect(bodyOf(twice).height).toBeLessThan(bodyOf(once).height);
		const done = stomp({ ...twice, mode: 'pending' });
		expect([done.stomps, done.mode]).toEqual([PACE.aiStomps, 'down']);
		expect(beaten(done)).toBe(true);
		expect(watch(done, 3).shots).toEqual([]);
	});

	it('says one word when it is done, and that ends the level', () => {
		const last: Actor = { ...act({ ...ai(), mode: 'pending', stomps: 2 }, near, lab).actor };
		const body = bodyOf(last);
		const above = {
			...heroAt(last.x + body.dx + 1, last.y + body.dy - BOX.height - 1),
			vy: 120,
			grounded: false,
		};
		let play: Play = {
			...startPlay(lab),
			hero: above,
			actors: [last],
			met: new Set(['ai' as const]),
		};
		for (let step = 0; step < 10 && !play.talk; step++) play = advance(play, none, lab);
		expect(play.talk).toEqual({ key: 'aiDone', line: 0 });
		expect(copy.superAle.talk.aiDone.lines).toEqual(['Done.']);
		play = readOn(play);
		expect(advance(play, none, lab).state).toBe('won');
	});

	it('has the prompt engineer before it in level 1, who saves his place', () => {
		const sender = level1.people.find((person) => person.who === 'prompter');
		const boss = level1.spawns.find((one) => one.kind === 'ai');
		expect(sender?.talk).toBe('prompter1');
		expect(sender?.x ?? 0).toBeLessThan((boss?.x ?? 0) - CHAMBER);
		const room = levelOf({
			id: 'room',
			says: { prompter: ['prompter1'] },
			rows: ['@.........F', '...........', '....Y......', '###########'],
		});
		const there = room.people[0] as { x: number; y: number };
		const beside = { ...heroAt(there.x, there.y + TILE - BOX.height), grounded: true };
		const met = advance({ ...startPlay(room), hero: beside }, none, room);
		expect(met.talk).toEqual({ key: 'prompter1', line: 0 });
		expect(met.saved).toEqual(there);
	});
});

describe('A light on a chain, and a deadline clock', () => {
	const hall = levelOf({
		id: 'hall',
		rows: [
			'...............',
			'...............',
			'.....g.........',
			'...............',
			'...........c...',
			'...............',
			'.@...........F.',
			'##.......######',
			'##.......######',
		],
	});
	const light = hall.lifts[0] as (typeof hall.lifts)[number];

	it('a light swings on its chain, either side of where it hangs, at the height of the floor', () => {
		expect(light.kind).toBe('swing');
		const xs: number[] = [];
		const ys: number[] = [];
		for (let time = 0; time < LIFT.swing; time += DT) {
			const [at] = platformsAt(hall, time);
			xs.push((at?.x ?? 0) + LIFT.thumb / 2);
			ys.push(at?.y ?? 0);
		}
		const reach = Math.sin(LIFT.sway) * LIFT.chain;
		expect(Math.min(...xs)).toBeCloseTo(light.x - reach, 0);
		expect(Math.max(...xs)).toBeCloseTo(light.x + reach, 0);
		// At the bottom of its swing it is level with the floor; at the ends, a little higher.
		expect(Math.max(...ys)).toBeCloseTo(7 * TILE, 0);
		expect(Math.min(...ys)).toBeLessThan(7 * TILE - 8);
	});

	it('carries whoever stands on it across the gap', () => {
		const [at] = platformsAt(hall, 0);
		let play: Play = {
			...startPlay(hall),
			hero: { ...heroAt((at?.x ?? 0) + 8, (at?.y ?? 0) - TILE), grounded: false },
		};
		const xs: number[] = [];
		for (let step = 0; step < LIFT.swing * 60; step++) {
			play = advance(play, none, hall);
			xs.push(play.hero.x);
		}
		expect(play.state).toBe('playing');
		expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(60);
	});

	it("a clock's hand of fire goes round, and burns whoever it points at", () => {
		const clock = hall.clocks[0] as { x: number; y: number };
		const tip = (time: number) => handOf(clock, time)[CLOCK.balls - 1] as { x: number; y: number };
		const far = CLOCK.from + (CLOCK.balls - 1) * CLOCK.step;
		for (const time of [0, 1, 2.5]) {
			const at = tip(time);
			expect(Math.hypot(at.x - clock.x - 8, at.y - clock.y - 8)).toBeCloseTo(far);
		}
		expect(tip(0)).not.toEqual(tip(1));
		const round = tip(CLOCK.round);
		expect([round.x, round.y].map(Math.round)).toEqual([tip(0).x, tip(0).y].map(Math.round));
		// Standing where its tip is: a hit. Debugging, nothing.
		const where = tip(1);
		const there = { ...heroAt(where.x - 8, where.y - 8), grounded: false };
		const burnt = advance({ ...startPlay(hall), hero: there, time: 1 - DT }, none, hall);
		expect(burnt.state).toBe('fell');
		const safe = advance(
			{
				...startPlay(hall),
				hero: there,
				time: 1 - DT,
				debug: { x: 0, y: 0, age: 0, left: 5, length: 5 },
			},
			none,
			hall,
		);
		expect(safe.state).toBe('playing');
	});
});

describe('Recruiters, everywhere', () => {
	const kindsIn = (level: Level) => new Set(level.spawns.map((one) => one.kind));

	it('come each level their own way: pipes, cards in the sky, lifts, ropes and a winged beast', () => {
		expect(kindsIn(level1).has('recruiter')).toBe(true);
		const level2 = levels[1]?.level as Level;
		// In the frontend only cards, each in a place of its own: one over iOS's dip and three on
		// the climb (owner, 2026-12-19), no ropes; in the jungle two, on ropes high
		// over the water (owner, 2026-12-19); in hell, two
		// on winged beasts, once each.
		const found = level2.zones.map((zone) => {
			const here = level2.spawns.filter((one) => one.x >= zone.from && one.x < zone.to);
			const count = (kind: string) => here.filter((one) => one.kind === kind).length;
			return [zone.theme, count('pinger'), count('roper'), count('rider')];
		});
		expect(found).toEqual([
			['frontend', 4, 0, 0],
			['backend', 0, 2, 0],
			['hell', 0, 0, 2],
		]);
		// One over the ground after Docker's whales, not over them (owner, 2026-12-17); one
		// over Terraform's bridge.
		const [overGround, overBridge] = level2.spawns
			.filter((one) => one.kind === 'rider')
			.sort((a, b) => a.x - b.x) as { x: number; y: number }[];
		const whales = level2.lifts.find((lift) => lift.kind === 'stream') as Lift & { length: number };
		const mouth = whales.x + whales.length;
		expect(overGround?.x).toBeGreaterThan(mouth);
		expect(level2.lava.has((overGround?.x ?? 0) / TILE)).toBe(false);
		const first = (x: number) => {
			let actor = spawn({ kind: 'rider', x: overGround?.x ?? 0, y: overGround?.y ?? 0 });
			for (let t = 0; t < PACE.rider.rest + 0.5; t += DT)
				actor = act(actor, { x, y: 16 * TILE }, level2).actor;
			return actor.mode === 'charge';
		};
		// Not while he is on the whales: as he lands past them.
		expect(first(whales.x + whales.length / 2)).toBe(false);
		expect(first(mouth + 2 * TILE)).toBe(true);
		const bridge = level2.lifts.find(
			(lift) => lift.kind === 'progress' && lift.x > (overGround?.x ?? 0),
		);
		const middle =
			(overBridge?.x ?? 0) + bodyOf({ kind: 'rider' }).dx + bodyOf({ kind: 'rider' }).width / 2;
		expect(middle).toBeGreaterThan(bridge?.x ?? 0);
		expect(middle).toBeLessThan(
			(bridge?.x ?? 0) + ('length' in (bridge ?? {}) ? (bridge as { length: number }).length : 0),
		);
		// It comes as he gets to the bridge: not while he is still on the goblins' backs, and not
		// as far on as the DevOps guy.
		const goblins = level2.spawns.filter((one) => one.kind === 'third').map((one) => one.x);
		const devops = level2.people.find((one) => one.who === 'devops') as { x: number };
		const comes = (x: number) => {
			let actor = spawn({ kind: 'rider', x: overBridge?.x ?? 0, y: overBridge?.y ?? 0 });
			for (let t = 0; t < PACE.rider.rest + 0.5; t += DT)
				actor = act(actor, { x, y: 16 * TILE }, level2).actor;
			return actor.mode === 'charge';
		};
		expect(comes(Math.max(...goblins) + PACE.thirdReach + TILE)).toBe(false);
		expect(comes(bridge?.x ?? 0)).toBe(true);
		expect(comes(devops.x)).toBe(false);
		for (const kind of ['recruiter', 'hunter'] as const)
			expect(kindsIn(level2).has(kind), kind).toBe(false);
		// Level 3: out of a lift and down a rope, on every floor with a board.
		for (const zone of level3.zones.filter((one) => one.chase > 0)) {
			const here = level3.spawns.filter((one) => one.x >= zone.from && one.x < zone.to);
			expect(
				here.some((one) => one.kind === 'hunter' || one.kind === 'roper'),
				String(zone.sign),
			).toBe(true);
		}
		expect(kindsIn(level3).has('roper')).toBe(true);
	});

	it('one written as R pops up out of the floor he is written on, throws an offer, and goes down', () => {
		const street = levelOf({ id: 'street', rows: ['@.....R...F', '###########'] });
		let actor = spawn(street.spawns[0] as { kind: 'hunter'; x: number; y: number });
		expect([actor.kind, actor.mode]).toEqual(['hunter', 'hidden']);
		const modes: Actor['mode'][] = [];
		const shots: string[] = [];
		for (let step = 0; step < 7 * 60; step++) {
			const acted = act(actor, { x: 1 * TILE, y: 8 }, street);
			actor = acted.actor;
			if (modes[modes.length - 1] !== actor.mode) modes.push(actor.mode);
			if (acted.shot) shots.push(acted.shot.kind);
		}
		expect(modes.slice(0, 4)).toEqual(['hidden', 'rising', 'up', 'sinking']);
		expect(shots[0]).toBe('offer');
		// A new offer each time he comes up.
		expect(actor.step).toBeGreaterThan(0);
	});

	it('one written as H comes down a rope from above the picture to where he is written, and goes back up', () => {
		const office = levelOf({
			id: 'office',
			rows: ['...........', '......H....', '...........', '@.........F', '###########'],
		});
		let actor = spawn(office.spawns[0] as { kind: 'roper'; x: number; y: number });
		const ys: number[] = [];
		const shots: string[] = [];
		for (let step = 0; step < 7 * 60; step++) {
			const acted = act(actor, { x: 1 * TILE, y: 3 * TILE }, office);
			actor = acted.actor;
			if (actor.mode !== 'hidden') ys.push(actor.y);
			if (acted.shot) shots.push(acted.shot.kind);
		}
		expect(Math.min(...ys)).toBeLessThan(0);
		expect(Math.max(...ys)).toBe(TILE);
		expect(shots[0]).toBe('offer');
	});

	it('one written as N turns up in a card where it is written, every time (owner: a fixed position)', () => {
		const sky = levelOf({
			id: 'sky',
			rows: [
				'........................N.......................',
				'................................................',
				'@..............................................F',
				'################################################',
			],
		});
		let actor = spawn(sky.spawns[0] as { kind: 'pinger'; x: number; y: number });
		const hero = { x: 20 * TILE, y: 2 * TILE };
		const places: string[] = [];
		const shots: string[] = [];
		let was = actor.mode;
		for (let step = 0; step < 20 * 60; step++) {
			const acted = act(actor, hero, sky);
			actor = acted.actor;
			if (actor.mode === 'rising' && was !== 'rising') places.push(`${actor.x},${actor.y}`);
			was = actor.mode;
			if (acted.shot) shots.push(acted.shot.kind);
		}
		expect(places.length).toBeGreaterThan(2);
		expect([...new Set(places)]).toEqual([`${24 * TILE},0`]);
		expect(shots).toContain('offer');
	});

	it('one written as U is a card that fades in from below, where it is written', () => {
		const sky = levelOf({
			id: 'sky',
			rows: [
				`${'.'.repeat(24)}U${'.'.repeat(23)}`,
				'.'.repeat(48),
				`@${'.'.repeat(46)}F`,
				'#'.repeat(48),
			],
		});
		const [card] = sky.spawns;
		expect(card).toEqual({ kind: 'pinger', x: 24 * TILE, y: 0, rise: true });
		let actor = spawn(card as Spot & { kind: 'pinger'; rise: boolean });
		expect(actor.rise).toBe(true);
		for (let step = 0; step < 4 * 60 && actor.mode !== 'up'; step++)
			actor = act(actor, { x: 20 * TILE, y: 2 * TILE }, sky).actor;
		expect([actor.mode, actor.x, actor.y]).toEqual(['up', 24 * TILE, 0]);
		// An N is not one.
		expect(spawn({ kind: 'pinger', x: 0, y: 0 }).rise).toBeUndefined();
	});

	describe('on a winged beast', () => {
		const pen = levelOf({
			id: 'pen',
			rows: [
				'.'.repeat(60),
				...Array.from({ length: 12 }, () => '.'.repeat(60)),
				`${'.'.repeat(30)}D${'.'.repeat(29)}`,
				'.'.repeat(60),
				`.@${'.'.repeat(56)}F.`,
				'#'.repeat(60),
			],
		});
		const rider = () => spawn(pen.spawns[0] as { kind: 'rider'; x: number; y: number });
		/** Its passes, with him standing at `x`: where it went and what it threw. */
		const fly = (x: number, seconds: number, from: Actor = rider()) => {
			let actor = from;
			const path: { x: number; y: number; mode: string; dir: number }[] = [];
			const shots: Shot[] = [];
			for (let t = 0; t < seconds; t += DT) {
				const acted = act(actor, { x, y: 16 * TILE }, pen);
				actor = acted.actor;
				path.push({ x: actor.x, y: actor.y, mode: actor.mode, dir: actor.dir });
				if (acted.shot) shots.push(acted.shot);
			}
			return { actor, path, shots };
		};

		it('stays away until he is near, then dives at him once, and is gone (owner: "2 only")', () => {
			const home = rider().home;
			expect(fly(0, 6).path.every((spot) => spot.mode === 'hidden')).toBe(true);
			const { path, shots, actor } = fly(home.x, 12);
			const passes = path.filter(
				(spot, i) => spot.mode === 'charge' && path[i - 1]?.mode !== 'charge',
			);
			expect(passes.length).toBe(1);
			expect(actor.mode).toBe('gone');
			// Down to where it is written, and never lower; from out of the picture.
			expect(Math.max(...path.map((spot) => spot.y))).toBeCloseTo(home.y, 0);
			expect(Math.min(...path.map((spot) => spot.y))).toBeLessThan(home.y - 8 * TILE);
			// Two offers on the way, at him.
			expect(shots).toHaveLength(2);
			expect(shots.every((shot) => shot.kind === 'offer' && shot.vy > 0)).toBe(true);
		});

		it('low enough to land on, at the bottom of its dive', () => {
			const home = rider().home;
			const top = home.y + bodyOf({ kind: 'rider' }).dy;
			// Standing, his feet are on the floor; jumping, they go 53 pixels up.
			expect(16 * TILE - top).toBeLessThan(53);
			expect(top + bodyOf({ kind: 'rider' }).height).toBeLessThan(16 * TILE - BOX.height);
		});

		it('is a recruiter: touching him is nothing, a stomp sends him off for good, and so does debugging', () => {
			expect(isRecruiter(rider())).toBe(true);
			const low = { ...rider(), mode: 'charge' as const, clock: PACE.rider.pass / 2 };
			const stomped = stomp(low);
			expect([stomped.mode, stomped.size]).toEqual(['sinking', 1]);
			// He says he will circle back; he does not.
			const back = fly(low.home.x, PACE.rider.away + PACE.rider.rest + 5, stomped);
			expect(back.actor.mode).toBe('gone');
			// Walked into: nothing. Debugging: gone.
			const flying = fly(low.home.x, PACE.rider.rest + PACE.rider.pass / 2).actor;
			const body = bodyOf(flying);
			const into = heroAt(flying.x + body.dx, flying.y + body.dy + 4);
			const play: Play = { ...startPlay(pen), actors: [flying], shield: 0, hero: into };
			const touched = advance(play, none, pen);
			expect([touched.state, touched.actors[0]?.mode]).toEqual(['playing', 'charge']);
			expect(
				advance({ ...play, debug: { x: 0, y: 0, age: 0, left: 5, length: 5 } }, none, pen).actors[0]
					?.mode,
			).toBe('gone');
		});

		it('is drawn 44×30, wings up and down, facing left', () => {
			for (const frame of RIDER) {
				expect(frame).toHaveLength(30);
				for (const row of frame) expect(row).toHaveLength(44);
			}
		});
	});

	it('a card never turns up by a pipeline he goes down or comes out of', () => {
		const sky = levelOf({
			id: 'sky',
			rows: [
				'........................N.......................',
				'..........v..........................^..........',
				'@.........||.........................||........F',
				'################################################',
			],
		});
		const watch = (x: number) => {
			let actor = spawn(sky.spawns[0] as { kind: 'pinger'; x: number; y: number });
			const modes = new Set<string>();
			for (let step = 0; step < 20 * 60; step++) {
				actor = act(actor, { x, y: 2 * TILE }, sky).actor;
				modes.add(actor.mode);
			}
			return [...modes];
		};
		expect(watch(11 * TILE)).toEqual(['hidden']);
		expect(watch(38 * TILE)).toEqual(['hidden']);
		expect(watch(24 * TILE)).toContain('up');
	});

	it('a card is only in the way: walking into it is nothing, landing on it closes it', () => {
		const sky = levelOf({
			id: 'sky',
			rows: ['....N......', '...........', '@.........F', '###########'],
		});
		const up: Actor = { ...spawn({ kind: 'pinger', x: 5 * TILE, y: TILE }), mode: 'up', cool: 0 };
		const body = bodyOf(up);
		const inside = { ...heroAt(up.x, up.y + body.dy + body.height - 4), grounded: false, vy: -10 };
		const walked = advance({ ...startPlay(sky), actors: [up], hero: inside }, none, sky);
		expect(walked.connections).toBe(CONNECTIONS.start);
		expect(walked.state).toBe('playing');
		expect(stomp(up)).toMatchObject({ mode: 'sinking', size: 1 });
	});

	it('in a card, turns up only while the hero is about where it is written', () => {
		const sky = levelOf({
			id: 'sky',
			rows: [
				'.'.repeat(60),
				`${'.'.repeat(30)}N${'.'.repeat(29)}`,
				`@${'.'.repeat(58)}F`,
				'#'.repeat(60),
			],
		});
		const comes = (x: number) => {
			let actor = spawn(sky.spawns[0] as { kind: 'pinger'; x: number; y: number });
			for (let step = 0; step < 6 * 60; step++) actor = act(actor, { x, y: 2 * TILE }, sky).actor;
			return actor.step > 0;
		};
		const home = 30 * TILE + TILE / 2;
		expect(comes(home)).toBe(true);
		expect(comes(home - PACE.card.ahead + TILE)).toBe(true);
		expect(comes(home + PACE.card.behind - TILE)).toBe(true);
		expect(comes(home - PACE.card.ahead - TILE)).toBe(false);
		expect(comes(home + PACE.card.behind + TILE)).toBe(false);
		// In level 2: one over iOS's dip, and the rest on the climb (owner, 2026-12-19). The one over
		// the slider went from before it to after it, and is gone (owner, 2026-12-18). None over
		// Chrome, the slider, the scroll bar or Safari.
		const level2 = levels[1]?.level as Level;
		const cards = level2.spawns.filter((one) => one.kind === 'pinger');
		const at = (kind: string) => level2.spawns.find((one) => one.kind === kind) as Spot;
		const over = (spot: Spot) =>
			cards.some(
				(card) =>
					spot.x >= card.x + TILE / 2 - PACE.card.ahead &&
					spot.x <= card.x + TILE / 2 + PACE.card.behind,
			);
		const slider = level2.lifts.find((lift) => lift.kind === 'slider') as Spot & { length: number };
		const scroll = level2.lifts.find((lift) => lift.kind === 'scroll') as Spot;
		expect([
			over(at('chrome')),
			over(slider),
			over({ x: slider.x + slider.length - TILE, y: 0 }),
			over(scroll),
			over(at('ios')),
			over(at('safari')),
		]).toEqual([false, false, false, false, true, false]);
		// The climb has three, all cards: one high over its start, two under its top line.
		const spinners = level2.lifts
			.filter((lift) => lift.kind === 'spinner' && zoneAt(level2, lift.x).theme === 'frontend')
			.filter((lift) => lift.x > at('ios').x)
			.map((lift) => lift.x);
		const climb = (x: number) => x >= Math.min(...spinners) && x <= Math.max(...spinners);
		const up = level2.spawns.filter((one) => isRecruiter(one) && climb(one.x));
		expect(up.map((one) => one.kind)).toEqual(['pinger', 'pinger', 'pinger']);
		expect(up.every((one) => level2.spawns.some((card) => card === one && 'rise' in card))).toBe(
			true,
		);
	});

	it("in a card over iOS's dip, high enough to react to, as he gets to the top of the ramp into it", () => {
		const level2 = levels[1]?.level as Level;
		const ios = level2.spawns.find((one) => one.kind === 'ios') as Spot;
		const card = level2.spawns.find(
			(one) => one.kind === 'pinger' && Math.abs(one.x - ios.x) < 8 * TILE,
		) as Spot & { kind: 'pinger' };
		expect(card).toBeDefined();
		expect('rise' in card).toBe(false);
		// Its bottom edge (the card is 46 high, from 14 over where it is written) at least five
		// tiles over the floor of the dip (owner: "not too close to the ground").
		expect(ios.y + TILE - (card.y - 14 + 46)).toBeGreaterThanOrEqual(5 * TILE);
		// The top of the ramp down into the dip: the last ground before it at the dip's floor.
		const floor = ios.y / TILE;
		let ramp = card.x / TILE;
		while (tileAt(level2, ramp, floor - 1) === 'air') ramp--;
		const comes = (x: number) => {
			let actor = spawn(card);
			for (let t = 0; t < PACE.recruiterDown + 0.5; t += DT)
				actor = act(actor, { x, y: ios.y }, level2).actor;
			return actor.mode !== 'hidden';
		};
		expect(comes(ramp * TILE)).toBe(true);
		expect(comes((ramp - 3) * TILE)).toBe(false);
	});

	it('touching a recruiter is nothing, whichever way he turned up: only what he throws hurts', () => {
		const room = levelOf({ id: 'room', rows: ['...........', '@.........F', '###########'] });
		for (const kind of ['recruiter', 'hunter', 'roper'] as const) {
			const up: Actor = { ...spawn({ kind, x: 5 * TILE, y: TILE }), mode: 'up', cool: 0, y: TILE };
			const beside = { ...heroAt(5 * TILE, TILE), grounded: true };
			const touched = advance({ ...startPlay(room), actors: [up], hero: beside }, none, room);
			expect([touched.state, touched.connections], kind).toEqual(['playing', CONNECTIONS.start]);
		}
		const offer = { kind: 'offer' as const, x: 5 * TILE, y: TILE, vx: 0, vy: 0, age: 0 };
		const hit = { ...startPlay(room), shots: [offer], hero: heroAt(5 * TILE - 3, TILE - 2) };
		expect(advance(hit, none, room).connections).toBeLessThan(CONNECTIONS.start);
	});

	it('a job offer can be landed on: it is gone and he bounces; touched any other way, it hurts', () => {
		const room = levelOf({
			id: 'room',
			rows: ['...........', '...........', '@.........F', '###########'],
		});
		const offer: Shot = { kind: 'offer', x: 5 * TILE, y: TILE, vx: -40, vy: 0, age: 0 };
		const box = shotBox(offer);
		// Its words are all of it that can be touched: wider than anything else thrown.
		expect(box.width).toBe(widthOf(copy.superAle.thrown.offer) + 4);
		const above: Hero = {
			...heroAt(0, 0),
			x: box.x + box.width / 2 - BOX.width / 2,
			y: box.y - BOX.height - 0.5,
			vy: 60,
			grounded: false,
			airTime: 1,
		};
		const landed = advance({ ...startPlay(room), shots: [offer], hero: above }, none, room);
		expect([landed.state, landed.connections]).toEqual(['playing', CONNECTIONS.start]);
		expect(landed.shots).toEqual([]);
		expect(landed.hero.vy).toBe(-RULES.bounce);
		// From the side, or from under it, it is a hit, as before.
		const side = { ...heroAt(box.x - BOX.width + 2, box.y - 2), grounded: false, airTime: 1 };
		const hit = advance({ ...startPlay(room), shots: [offer], hero: side }, none, room);
		expect(hit.connections).toBeLessThan(CONNECTIONS.start);
	});

	it('what he throws goes through a pipeline, his own included, and through nothing else', () => {
		const yard = levelOf({ id: 'yard', rows: ['...........', '@...||.=..F', '###########'] });
		const offer = { kind: 'offer' as const, x: 4 * TILE + 4, y: TILE + 4, vx: 0, vy: 0, age: 0 };
		expect(fly(offer, yard)).not.toBeNull();
		expect(fly({ ...offer, x: 7 * TILE + 4 }, yard)).toBeNull();
		// A bug thrown by Node stops at a pipeline, as it always did.
		expect(fly({ ...offer, kind: 'bug' }, yard)).toBeNull();
	});

	it('stomped, he goes back and will circle back', () => {
		for (const kind of ['recruiter', 'hunter', 'pinger', 'roper'] as const) {
			const up: Actor = { ...spawn({ kind, x: 0, y: 0 }), mode: 'up' };
			expect(stomp(up), kind).toMatchObject({ mode: 'sinking', size: 1 });
		}
		expect(copy.superAle.recruiter.stomped).toBeTruthy();
	});

	it('every offer can be written in the small alphabet, in a bubble and in three rows of a card', () => {
		const { offers, hell, lift, stomped } = copy.superAle.recruiter;
		for (const line of [...offers, hell, lift, stomped]) {
			for (const word of line.split(' ')) expect(word.length, line).toBeLessThanOrEqual(20);
			// In a card: rows of twenty letters, three of them.
			let rows = 1;
			let row = '';
			for (const word of line.split(' ')) {
				if (row.length + word.length + 1 > 20) {
					rows++;
					row = word;
				} else row = row ? `${row} ${word}` : word;
			}
			expect(rows, line).toBeLessThanOrEqual(3);
		}
		expect(widthOf('x'.repeat(26))).toBeLessThan(160);
	});
});

describe('The jungle, after the long water', () => {
	const level2 = levels[1]?.level as Level;

	it('has QA, a pond with one alert, a moka pot over it, the flock, and moka pots after it', () => {
		// The owner: a little water with one Grafana alert between QA and what comes next; a moka
		// pot (2026-12-18); and after the flock one each side of the water.
		const jungle = (x: number) => zoneAt(level2, x).theme === 'backend';
		const flock = level2.spawns.filter((one) => one.kind === 'service').map((one) => one.x);
		const qa = level2.people.filter((person) => person.who === 'qa' && jungle(person.x))[0] as Spot;
		const before = level2.mokas.find((one) => one.x > qa.x && one.x < Math.min(...flock)) as Spot;
		const between = level2.spawns.filter((one) => one.x > qa.x && one.x < before.x);
		expect(between.map((one) => one.kind)).toEqual(['piranha']);
		expect(level2.lava.has((between[0]?.x ?? 0) / TILE)).toBe(true);
		// After the flock, none until the far bank of the water (owner: "too easy" with one there).
		const after = level2.mokas.filter((one) => one.x > Math.max(...flock) && jungle(one.x));
		const water = level2.spawns
			.filter((one) => one.kind === 'piranha' && one.x > Math.max(...flock))
			.map((one) => one.x);
		expect(after.length).toBeGreaterThanOrEqual(1);
		expect(after.every((one) => one.x > Math.max(...water))).toBe(true);
	});
});

describe('Docker, in hell', () => {
	const level2 = levels[1]?.level as Level;
	const whales = level2.lifts.find((lift) => lift.kind === 'stream') as Lift & { length: number };
	const mouth = whales.x + whales.length;

	it('is a stream of whales over lava, out of a forge, after a moka pot and a pit (owner: "the forge")', () => {
		expect(zoneAt(level2, whales.x).theme).toBe('hell');
		const first = whales.x / TILE;
		const cols = Array.from({ length: whales.length / TILE }, (_, tile) => first + tile);
		expect(cols.every((col) => level2.lava.has(col))).toBe(true);
		// Before it, a pit with no bottom, and no lava in it: the whales go over its edge.
		for (const col of [first - 2, first - 1]) {
			expect(level2.lava.has(col)).toBe(false);
			expect(tileAt(level2, col, level2.rows - 1)).toBe('air');
		}
		expect(tileAt(level2, first - 3, level2.rows - 2)).not.toBe('air');
		// After it, ground for the forge to stand on.
		expect(tileAt(level2, mouth / TILE, level2.rows - 2)).not.toBe('air');
		const theme = (x: number) => zoneAt(level2, x).theme;
		const moka = level2.mokas
			.filter((one) => theme(one.x) === 'hell')
			.sort((one, other) => one.x - other.x)[0] as Spot;
		expect(moka.x).toBeLessThan(whales.x - 2 * TILE);
		expect(whales.x - moka.x).toBeLessThan(8 * TILE);
		expect(
			level2.people.filter((person) => theme(person.x) === 'hell').map((one) => one.who),
		).toEqual(['devops']);
		// Nobody to fight over it: the whales are the way across, and that is all.
		expect(level2.spawns.filter((one) => one.x >= whales.x - 2 * TILE && one.x < mouth)).toEqual(
			[],
		);
	});

	it('keeps them coming one after another, with lava between them he has to jump (owner)', () => {
		const between = LIFT.stream.gap - LIFT.stream.width;
		// Wider than he is, so he cannot walk from one to the next; well within a jump.
		expect(between).toBeGreaterThan(BOX.width + 4);
		expect(between).toBeLessThan(2 * TILE);
		for (let time = 0; time < 30; time += 0.05) {
			const swimming = platformsAt(level2, time)
				.filter((one) => one.kind === 'stream' && one.y === whales.y - LIFT.stream.rise)
				.sort((a, b) => a.x - b.x);
			for (let index = 1; index < swimming.length; index++) {
				const before = swimming[index - 1] as { x: number; width: number };
				expect((swimming[index]?.x ?? 0) - (before.x + before.width)).toBeCloseTo(between, 5);
			}
			// From the pit's edge to the forge's mouth, never a gap wider than that.
			expect(swimming[0]?.x ?? Infinity).toBeLessThanOrEqual(whales.x + between);
			expect(Math.max(...swimming.map((one) => one.x + one.width))).toBeGreaterThan(
				mouth - LIFT.stream.gap,
			);
		}
	});

	it('carries him over the edge into the pit if he stands on them, and he is gone', () => {
		const pool = levelOf({
			id: 'pool',
			rows: [
				'.'.repeat(16),
				'.'.repeat(16),
				`@${'.'.repeat(14)}F`,
				'##..<<<<<<<<<###',
				'##..~~~~~~~~~###',
			],
		});
		const whale = platformsAt(pool, 0).find((one) => one.x > 6 * TILE && one.x < 12 * TILE) as {
			x: number;
			y: number;
		};
		const hero = { ...heroAt(0, 0), x: whale.x + 5, y: whale.y - BOX.height, grounded: false };
		let play: Play = { ...startPlay(pool), hero };
		let lowest = play.hero.x;
		for (let step = 0; step < 15 * 60 && play.state === 'playing'; step++) {
			play = advance(play, none, pool);
			lowest = Math.min(lowest, play.hero.x);
		}
		expect(play.state).toBe('fell');
		// Carried towards the pit, not left where he stood.
		expect(lowest).toBeLessThan(4 * TILE);
	});

	it("draws the whales out of the forge's mouth only, each named Docker, and the forge unnamed", () => {
		expect(FORGE.width).toBeGreaterThan(2 * TILE);
		const out = platformsAt(level2, 1).filter((one) => one.kind === 'stream');
		expect(out.every((one) => one.mouth === mouth)).toBe(true);
		expect(copy.superAle.names.docker).toBe('Docker');
	});

	it('can be crossed by jumping from one to the next, and not by walking', () => {
		/** A jump right now, held for `hold` steps at most: where it lands him, if on something. */
		const leap = (play: Play, hold: number): Play | null => {
			let p = play;
			for (let step = 0; step < 120; step++) {
				const jump = step === 0 || (p.hero.vy < 0 && step <= hold);
				p = advance(p, { ...none, right: true, jump }, level2);
				if (p.state !== 'playing') return null;
				if (step > 2 && p.hero.grounded) return p.hero.x > play.hero.x + 8 ? p : null;
			}
			return null;
		};
		/** From the pit's edge: jump when a jump lands on a whale, longer or shorter; else wait. */
		const cross = (start: number, jumps: boolean) => {
			let play: Play = {
				...startPlay(level2),
				talk: null,
				time: start,
				hero: { ...heroAt(whales.x - 4 * TILE, whales.y - TILE + 2), grounded: false },
			};
			for (let step = 0; step < 40 * 60 && play.state === 'playing'; step++) {
				const { hero } = play;
				const landed =
					hero.grounded && jumps ? [30, 12, 6, 3, 0].map((hold) => leap(play, hold)) : [];
				const next = landed.find((one) => one !== null);
				if (next) play = next;
				else {
					const under = platformsAt(level2, play.time).find(
						(one) =>
							one.kind === 'stream' &&
							hero.x < one.x + one.width &&
							hero.x + BOX.width > one.x &&
							Math.abs(hero.y + BOX.height - one.y) < 2,
					);
					// On a whale he keeps to its front; on the ground he walks up to the pit's edge.
					const right = under
						? hero.x + BOX.width < under.x + under.width - 1
						: jumps
							? hero.x < whales.x - 2 * TILE - BOX.width
							: true;
					const jump = !jumps && hero.grounded && !under && hero.x > whales.x - 2.6 * TILE;
					play = advance(play, { ...none, right, jump }, level2);
				}
				if (play.hero.x > mouth + TILE) return true;
			}
			return false;
		};
		for (const start of [0, 0.5, 1.3, 2.2, 3.7]) {
			expect(cross(start, true), String(start)).toBe(true);
			expect(cross(start, false), String(start)).toBe(false);
		}
	});
});

describe('The Gira board, on every racing floor of the building', () => {
	const floors = level3.zones.filter((zone) => zone.chase > 0);
	const arrived = (zone: (typeof floors)[number]): Play => {
		const out = level3.doors.find((door) => door.to.x >= zone.from && door.to.x < zone.to);
		const hero = heroAt((out?.to.x ?? 0) + TILE / 2, out?.to.y ?? 0);
		// Product, in the lobby, has had his word: the board is free to come.
		const met = new Set(level3.people.map((_, index) => index));
		return { ...startPlay(level3), talk: null, actors: [], hero, met };
	};
	const run = (play: Play, input: Input, seconds: number) => {
		let next = play;
		for (let step = 0; step < seconds * 60 && next.state === 'playing'; step++)
			next = advance(next, input, level3);
		return next;
	};

	it('is nowhere else: not in the other levels, not on the street, the top floor or the roof', () => {
		expect(startPlay(level1).board).toBeNull();
		expect(level1.zones.every((zone) => zone.chase === 0)).toBe(true);
		expect(floors.map((zone) => zone.sign)).toEqual(['lobby', 'marketing', 'sales', 'legal']);
		expect(run({ ...startPlay(level3), talk: null }, none, 1).board).toBeNull();
	});

	it("is in the picture as he steps out of a lift, gives him two seconds, then comes at that floor's pace", () => {
		expect(CHASE.hold).toBe(1);
		for (const zone of floors) {
			const first = advance(arrived(zone), none, level3);
			const middle = first.hero.x + BOX.width / 2;
			expect(first.board).not.toBeNull();
			expect(middle - (first.board ?? 0)).toBeLessThanOrEqual(CHASE.near);
			// The head start: it is there, and still.
			const held = run(first, none, CHASE.hold - 0.2);
			expect(held.board).toBe(first.board);
			// And then it comes, whether he has moved or not.
			const going = run(held, none, 0.3);
			const later = run(going, none, 0.3);
			expect(later.state).toBe('playing');
			expect(((later.board ?? 0) - (going.board ?? 0)) / 0.3).toBeCloseTo(zone.chase, 0);
		}
	});

	it('catches whoever stands still, starts again after a death, and is gone once he has left the floor', () => {
		const zone = floors[0] as (typeof floors)[number];
		const caught = run(advance(arrived(zone), none, level3), none, 9);
		expect(caught.state).toBe('fell');
		const back = resume(
			{
				...caught,
				gone: 5,
				saved: { x: arrived(zone).hero.x, y: arrived(zone).hero.y },
			},
			level3,
		);
		expect(back.board).toBeNull();
		expect(advance(back, none, level3).board).not.toBeNull();
		const street = { ...arrived(zone), board: 5, hero: heroAt(level3.start.x, level3.start.y) };
		expect(advance(street, none, level3).board).toBeNull();
	});

	it('stops short of whoever waits at the end of a floor: nobody is rushed through a conversation', () => {
		for (const zone of floors) {
			const stop = boardStop(level3, zone);
			const there = level3.people.filter((person) => person.x >= zone.from && person.x < zone.to);
			const head = there[there.length - 1];
			expect(stop).toBe((head?.x ?? 0) - CHASE.short);
			const beside = {
				...arrived(zone),
				board: stop - 1,
				boardAge: 99,
				hero: heroAt(head?.x ?? 0, head?.y ?? 0),
			};
			const met = new Set(level3.people.map((_, index) => index));
			expect(run({ ...beside, met }, none, 2).board).toBe(stop);
		}
	});

	it('does not come in the lobby until Product has had his word, and then it is right there', () => {
		const lobby = floors[0] as (typeof floors)[number];
		const fresh: Play = { ...arrived(lobby), met: new Set() };
		expect(run(fresh, none, 3).board).toBeNull();
		// Walking up to him: he talks, and the game waits.
		let play = fresh;
		for (let step = 0; step < 240 && !play.talk; step++) play = advance(play, right, level3);
		expect(play.talk).toEqual({ key: 'product3a', line: 0 });
		while (play.talk) play = readOn(play);
		const after = advance(play, none, level3);
		const middle = after.hero.x + BOX.width / 2;
		expect(after.board).not.toBeNull();
		// Right behind him, give or take the step he took into the conversation.
		expect(middle - (after.board ?? 0)).toBeLessThanOrEqual(CHASE.near + 2);
		expect(run(after, none, CHASE.hold + 0.5).board ?? 0).toBeGreaterThan(after.board ?? 0);
	});

	it('is right behind him on the next floor, the moment he steps out of the lift', () => {
		// At the end of each racing floor, with the board far behind, he takes the lift.
		for (const [index, zone] of floors.entries()) {
			const lift = level3.doors.find((door) => door.x >= zone.from && door.x < zone.to);
			const next = floors[index + 1];
			if (!lift || !next) continue;
			const inLift: Play = {
				...arrived(zone),
				board: zone.from + 40,
				hero: { ...heroAt(lift.x + TILE / 2, lift.y), grounded: true },
			};
			const up = advance(inLift, { ...none, down: true }, level3);
			expect(up.hero.x, String(zone.sign)).toBeGreaterThanOrEqual(next.from);
			const there = advance(up, none, level3);
			const middle = there.hero.x + BOX.width / 2;
			expect(there.board, String(next.sign)).not.toBeNull();
			expect(middle - (there.board ?? 0)).toBeLessThanOrEqual(CHASE.near);
			expect(run(there, none, CHASE.hold + 0.5).board ?? 0).toBeGreaterThan(there.board ?? 0);
		}
	});

	it('saves his place only where he steps out of a lift: nobody on a racing floor saves it', () => {
		for (const zone of floors) {
			const here = level3.people.filter((person) => person.x >= zone.from && person.x < zone.to);
			expect(here.some((person) => person.who === 'qa')).toBe(false);
		}
	});

	it('eases off on Sales while he is among the things that move, and nowhere else', () => {
		const sales = floors.find((zone) => zone.sign === 'sales');
		if (!sales?.ease) throw new Error('Sales eases');
		expect(floors.filter((zone) => zone.ease).map((zone) => zone.sign)).toEqual(['sales', 'legal']);
		// Legal has no ground to stand about on: everything that moves there is in the eased part,
		// and the first blocks of the climb, which only stand there, are not.
		const legal = floors.find((zone) => zone.sign === 'legal');
		if (!legal?.ease) throw new Error('Legal eases');
		expect(legal.ease.chase).toBeLessThan(legal.chase);
		for (const lift of level3.lifts.filter((one) => one.x >= legal.from && one.x < legal.to)) {
			expect(lift.x).toBeGreaterThan(legal.ease.from + 2 * TILE);
			expect(lift.x).toBeLessThan(legal.ease.to);
		}
		expect(legal.ease.from - legal.from).toBeGreaterThan(12 * TILE);
		expect(sales.ease.chase).toBeLessThan(sales.chase);
		// From before the first thing that moves there to the ledge the climb ends on.
		const moving = level3.lifts.filter((lift) => lift.x >= sales.from && lift.x < sales.to);
		const slider = moving.find((lift) => lift.kind === 'slider');
		const first = slider?.x ?? 0;
		const last = Math.max(...moving.map((lift) => lift.x));
		expect(sales.ease.from).toBeLessThan(first);
		expect(sales.ease.from).toBeGreaterThan(first - 4 * TILE);
		expect(sales.ease.to).toBeGreaterThan(last + LIFT.chain);
		expect(paceAt(sales, sales.ease.from - 1)).toBe(sales.chase);
		expect(paceAt(sales, sales.ease.to)).toBe(sales.chase);
		// Standing on the slider's track, the board comes at the slower pace.
		const hero = heroAt(first, (slider?.y ?? 0) - TILE);
		const held = { ...arrived(sales), hero, board: hero.x - CHASE.far + 40, boardAge: 99 };
		const later = advance(held, none, level3);
		expect(((later.board ?? 0) - held.board) / DT).toBeCloseTo(sales.ease.chase, 0);
	});
});

describe('Cheat codes', () => {
	it('puts him where its lift lets him out, saved there, with the board right behind', () => {
		for (const zone of level3.zones.filter((one) => one.chase > 0 && one.sign !== 'lobby')) {
			const play = startOn(level3, zone.sign ?? '', 5000, true);
			if (!play) throw new Error(String(zone.sign));
			expect(play.hero.x).toBeGreaterThan(zone.from);
			expect(play.hero.x).toBeLessThan(zone.to);
			expect([play.connections, play.premium, play.talk]).toEqual([5000, true, null]);
			expect(play.saved.x).toBe(play.hero.x - BOX.dx);
			const next = advance(play, none, level3);
			expect(next.state).toBe('playing');
			expect(next.board).not.toBeNull();
		}
		expect(startOn(level3, 'basement')).toBeNull();
		expect(startOn(level1, 'legal')).toBeNull();
	});

	it('every cheat code has its line in cheat-codes.txt, once, and nothing else has', () => {
		const names = levels.flatMap(({ level }) => [...level.floors.keys()]);
		expect(new Set(names).size).toBe(names.length);
		const written = Object.keys(copy.cheatCodes.superAle.places);
		expect([...written].sort()).toEqual([...names].sort());
		// Each level's own start, and every floor of the building.
		for (const place of PLACES) expect(names).toContain(place.id);
		for (const zone of level3.zones) if (zone.sign) expect(names).toContain(zone.sign);
	});

	it('every cheat code puts him on the ground, out of harm, and works with Premium too', () => {
		for (const { level } of levels)
			for (const name of level.floors.keys()) {
				const play = startOn(level, name, 2000, true);
				if (!play) throw new Error(name);
				expect([play.premium, play.connections, play.talk], name).toEqual([true, 2000, null]);
				let after = play;
				for (let step = 0; step < 30; step++) after = advance(after, none, level);
				expect([after.state, after.hero.grounded], name).toEqual(['playing', true]);
				// Nobody is talked to on the way, and nothing he skipped is left in his way.
				const at = play.hero.x;
				for (const [index, person] of level.people.entries())
					expect(play.met.has(index), `${name}: ${person.who}`).toBe(person.x < at);
				for (const actor of play.actors.filter(isBoss))
					expect(actor.mode === 'gone', `${name}: ${actor.kind}`).toBe(actor.home.x < at);
			}
	});

	it('the roof can be finished from there: walk to the button, past Product, and it all goes off', () => {
		let play = startOn(level3, 'roof');
		if (!play) throw new Error('a roof');
		for (let step = 0; step < 60 * 12 && play.state === 'playing'; step++) {
			while (play.talk) play = readOn(play);
			play = advance(play, right, level3);
		}
		expect(play.state).toBe('won');
		// Management is still there for anyone who starts below him.
		const below = startOn(level3, 'top');
		expect(below?.actors.find((actor) => actor.kind === 'mgmt')?.mode).toBe('wait');
	});
});

describe("Legal's clock over the ledge that slides", () => {
	const legal = level3.zones.find((zone) => zone.sign === 'legal');
	const slider = level3.lifts.find(
		(lift) => lift.kind === 'slider' && lift.x >= (legal?.from ?? 0) && lift.x < (legal?.to ?? 0),
	);
	if (slider?.kind !== 'slider') throw new Error('a slider on Legal');
	const clock = level3.clocks.find((one) => Math.abs(one.x - slider.x) < 12 * TILE);

	it('hangs over the middle of the track, not over the jump onto it', () => {
		const middle = slider.x + slider.length / 2;
		expect(Math.abs((clock?.x ?? 0) + TILE / 2 - middle)).toBeLessThanOrEqual(TILE);
		expect((clock?.x ?? 0) - slider.x).toBeGreaterThan(3 * TILE);
	});

	it('does not touch whoever rides under it standing still, from one end to the other', () => {
		// On the ledge as it leaves its left end, and off it only when it has come to its right.
		let play: Play = {
			...startPlay(level3),
			talk: null,
			actors: [],
			met: new Set(level3.people.map((_, index) => index)),
			hero: { ...heroAt(slider.x + TILE / 2, slider.y - TILE), grounded: true },
			board: slider.x - 200,
			boardAge: 9,
		};
		for (let step = 0; step < 60 * (LIFT.slider / 2 - 0.1); step++) {
			play = advance(play, none, level3);
			expect(play.state).toBe('playing');
		}
		expect(play.hero.x).toBeGreaterThan(slider.x + slider.length - 3 * TILE);
		expect(play.hero.tall).toBe(false);
	});
});

describe('A broken block', () => {
	const room = levelOf({
		id: 'broken',
		rows: ['.......F', '........', '.@..%...', '###...##'],
	});
	const index = room.tiles.indexOf('broken');
	const on: Play = {
		...startPlay(room),
		hero: { ...heroAt(4 * TILE, TILE), grounded: true },
	};
	const run = (play: Play, seconds: number) => {
		let next = play;
		for (let step = 0; step < Math.round(seconds * 60); step++) next = advance(next, none, room);
		return next;
	};

	it('holds him for a moment, then drops from under him', () => {
		const landed = advance(on, none, room);
		expect(landed.hero.grounded).toBe(true);
		expect(landed.shaken.has(index)).toBe(true);
		const still = run(landed, BROKEN.hold - 0.1);
		expect(still.hero.grounded).toBe(true);
		expect(droppedAt(still.shaken, still.time).has(index)).toBe(false);
		const after = run(still, 0.2);
		expect(droppedAt(after.shaken, after.time).has(index)).toBe(true);
		expect(after.hero.grounded).toBe(false);
		expect(run(after, 1).state).toBe('fell');
	});

	it('is back a little later, for whoever jumped off it in time, and after a death', () => {
		const landed = advance(on, none, room);
		// He is somewhere else by then.
		const away = { ...landed, hero: heroAt(TILE, 2 * TILE) };
		const gone = run(away, BROKEN.hold + BROKEN.back - 0.1);
		expect(droppedAt(gone.shaken, gone.time).has(index)).toBe(true);
		expect(run(gone, 0.2).shaken.size).toBe(0);
		const dead = run(landed, 2);
		expect(dead.state).toBe('fell');
		expect(resume({ ...dead, gone: 5 }, room).shaken.size).toBe(0);
	});

	it('side by side they are one piece: landing on either end drops both', () => {
		const pair = levelOf({ id: 'pair', rows: ['.......F', '........', '.@..%%..', '###...##'] });
		const landed = advance(
			{ ...startPlay(pair), hero: { ...heroAt(5 * TILE, TILE), grounded: true } },
			none,
			pair,
		);
		expect(landed.shaken.size).toBe(2);
	});

	it('is on the two climbs only in level 3, and never a jump away from anything that moves', () => {
		const spots = level3.tiles.flatMap((tile, at) =>
			tile === 'broken' ? [{ col: at % level3.cols, row: Math.floor(at / level3.cols) }] : [],
		);
		const signs = spots.map((spot) => zoneAt(level3, spot.col * TILE).sign);
		expect(signs.filter((sign) => sign === 'sales').length).toBe(5);
		expect(signs.filter((sign) => sign === 'legal').length).toBe(2);
		expect(spots.length).toBe(7);
		// The block he gets onto a lift from, and the one he gets off at, stay: where a lift is when
		// he lands there is not up to him. A jump is a little over four tiles across.
		const stops = level3.lifts.flatMap(stopsOf);
		const near = spots.filter((spot) =>
			stops.some(
				(stop) => Math.abs(stop.col - spot.col) <= 4 && Math.abs(stop.row - spot.row) <= 6,
			),
		);
		expect(near).toEqual([]);
		// Anywhere else they are lily pads, on the jungle's water, and nowhere else at all.
		expect(level1.tiles.includes('broken')).toBe(false);
		const level2 = levels[1]?.level as Level;
		const pads = level2.tiles.flatMap((tile, at) => (tile === 'broken' ? [at % level2.cols] : []));
		expect(pads.length).toBeGreaterThan(0);
		for (const col of pads) {
			expect(zoneAt(level2, col * TILE).theme).toBe('backend');
			expect(level2.lava.has(col)).toBe(true);
		}
	});
});

describe('the flag near the end of level 1', () => {
	const field = levelOf({
		id: 'field',
		rows: ['.'.repeat(12), '.'.repeat(12), '.'.repeat(12), '.@...$....F.', '#'.repeat(12)],
	});

	it('is in level 1, past the top of a stair and some way off it, and before the AI', () => {
		expect(level1.poles).toHaveLength(1);
		const pole = level1.poles[0] as { x: number; y: number };
		const ai = level1.spawns.find((one) => one.kind === 'ai');
		expect(pole.x).toBeLessThan(ai?.x ?? 0);
		// The top of the stair: the highest ground in the last stretch before the pole.
		const col = pole.x / TILE;
		const tops = Array.from({ length: 12 }, (_, back) => col - back).map((c) => {
			let row = 0;
			while (row < level1.rows && tileAt(level1, c, row) === 'air') row++;
			return { c, row };
		});
		const peak = tops.reduce((high, one) => (one.row < high.row ? one : high));
		expect(peak.row).toBeLessThan(level1.rows - 6);
		expect(col - peak.c).toBeGreaterThanOrEqual(5);
		expect((ai?.x ?? 0) / TILE - col).toBeGreaterThan(15);
		for (const { level } of levels) if (level !== level1) expect(level.poles).toHaveLength(0);
	});

	it('goes up its pole once he touches it, and that is all', () => {
		let play = startPlay(field);
		for (let step = 0; step < 60 * 3 && play.raised.size === 0; step++)
			play = advance(play, right, field);
		expect([...play.raised.keys()]).toEqual([0]);
		expect(play.state).toBe('playing');
		const at = play.raised.get(0);
		play = advance(play, right, field);
		expect(play.raised.get(0)).toBe(at);
	});
});

describe('ice, and slopes of it', () => {
	const rows = ['.'.repeat(40), `.@${'.'.repeat(37)}F`, '#'.repeat(40)];
	const rink = levelOf({ id: 'rink', zones: [{ until: 40, theme: 'frontend' }], rows });
	const plain = levelOf({ id: 'plain', rows });
	const steps = (hero: Hero, input: Input, seconds: number, level: Level) => {
		let h = hero;
		for (let t = 0; t < seconds; t += DT) h = move(h, input, level).hero;
		return h;
	};
	const begin = (level: Level) => heroAt(level.start.x, level.start.y);

	it('is slow to get going on, and slower to stop', () => {
		// Half a second of walking gets him less far on ice.
		const onIce = steps(begin(rink), right, 0.3, rink);
		const onGround = steps(begin(plain), right, 0.3, plain);
		expect(onIce.vx).toBeLessThan(onGround.vx);
		// At full pace, letting go: he skids several times as far.
		const skid = (level: Level) => {
			const going = steps(begin(level), right, 2, level);
			expect(going.vx).toBe(MOVE.speed);
			return steps(going, none, 2, level).x - going.x;
		};
		expect(skid(rink)).toBeGreaterThan(skid(plain) * 3);
		expect(steps(steps(begin(rink), right, 2, rink), none, 2, rink).vx).toBe(0);
	});

	it('is the ground of an icy scenery, not its blocks, and not the air over it', () => {
		const blocks = levelOf({
			id: 'blocks',
			zones: [{ until: 40, theme: 'frontend' }],
			rows: ['.'.repeat(40), `.@${'.'.repeat(37)}F`, '='.repeat(40)],
		});
		expect(steps(begin(blocks), right, 0.3, blocks).vx).toBe(
			steps(begin(plain), right, 0.3, plain).vx,
		);
		const falling = { ...begin(rink), y: -40, grounded: false, airTime: 1 };
		expect(move(falling, right, rink).hero.vx).toBe(move(falling, right, plain).hero.vx);
	});

	// A slope two tiles high, up to the right, from the floor to a ledge.
	const hill = levelOf({
		id: 'hill',
		rows: [
			'.'.repeat(16),
			`${'.'.repeat(15)}F`,
			'......./########',
			'.@..../#########',
			'#'.repeat(16),
		],
	});
	const feet = (hero: Hero) => hero.y + BOX.height;

	it('carries him up a slope with a run at it, on its surface all the way', () => {
		let hero = begin(hill);
		const heights: number[] = [];
		for (let step = 0; step < 60 * 3; step++) {
			hero = move(hero, right, hill).hero;
			heights.push(feet(hero));
		}
		// On the ledge at the top, and he never went up by more than a step at a time.
		expect(feet(hero)).toBe(2 * TILE);
		expect(hero.x).toBeGreaterThan(9 * TILE);
		const jumps = heights.slice(1).map((height, index) => (heights[index] ?? 0) - height);
		expect(Math.max(...jumps)).toBeLessThanOrEqual(ICE.step);
	});

	it('does not let him walk up from a standstill at its foot: it pulls harder than he pushes', () => {
		expect(ICE.pull).toBeGreaterThan(MOVE.push * ICE.push);
		// Standing right at the foot of it, and pushing for three seconds.
		let hero: Hero = { ...begin(hill), x: 6 * TILE - BOX.width / 2 - 2 };
		let highest = feet(hero);
		for (let step = 0; step < 60 * 3; step++) {
			hero = move(hero, right, hill).hero;
			highest = Math.min(highest, feet(hero));
		}
		expect(highest).toBeGreaterThan(2 * TILE);
	});

	it('slides him down a slope he only stands on, and faster than he walks if he goes with it', () => {
		// Dropped onto the middle of it: down he goes, to the floor at its foot.
		const dropped: Hero = { ...begin(hill), x: 7 * TILE - BOX.width / 2, y: 0, grounded: false };
		const landed = steps(dropped, none, 0.4, hill);
		expect(landed.slope).toBe(-1);
		const slid = steps(dropped, none, 3, hill);
		expect(slid.x).toBeLessThan(6 * TILE);
		expect([slid.slope, feet(slid)]).toEqual([0, 4 * TILE]);
		// From the ledge, walking down it: over his walking pace, and never over the slope's own.
		let hero: Hero = { ...begin(hill), x: 10 * TILE, y: 2 * TILE - BOX.height };
		let fastest = 0;
		for (let step = 0; step < 60 * 2; step++) {
			hero = move(hero, { ...none, left: true }, hill).hero;
			fastest = Math.max(fastest, -hero.vx);
		}
		expect(fastest).toBeGreaterThan(MOVE.speed);
		expect(fastest).toBeLessThanOrEqual(ICE.top);
		expect(feet(hero)).toBe(4 * TILE);
	});

	it('is a wall to everyone else: nobody but him walks on a slope', () => {
		const street = levelOf({
			id: 'street',
			rows: [`${'.'.repeat(11)}F`, '.@..y../####', '#'.repeat(12)],
		});
		let snake = spawn(street.spawns[0] as { kind: 'python'; x: number; y: number });
		snake = { ...snake, dir: 1 };
		for (let step = 0; step < 60 * 6; step++) snake = act(snake, { x: 0, y: 0 }, street).actor;
		expect(snake.x).toBeLessThan(7 * TILE);
	});

	it('is in level 2, in its frontend, and nowhere else', () => {
		const level2 = levels[1]?.level as Level;
		const slopes = level2.tiles.flatMap((tile, at) =>
			tile === 'rise' || tile === 'fall' ? [at % level2.cols] : [],
		);
		expect(slopes.length).toBeGreaterThan(0);
		for (const col of slopes) expect(zoneAt(level2, col * TILE).theme).toBe('frontend');
		for (const { level } of levels)
			if (level !== level2)
				expect(level.tiles.some((tile) => tile === 'rise' || tile === 'fall')).toBe(false);
	});
});

describe('Who he talks to, and how it is shown', () => {
	it('everyone he walks up to speaks in the meeting room, and the game waits', () => {
		const room = levelOf({
			id: 'room',
			says: { felead: ['felead2'] },
			rows: ['@.........F', '...........', '....E......', '###########'],
		});
		const there = room.people[0] as { x: number; y: number };
		const beside = { ...heroAt(there.x, there.y + TILE - BOX.height), grounded: true };
		const met = advance({ ...startPlay(room), hero: beside }, none, room);
		expect(met.talk).toEqual({ key: 'felead2', line: 0 });
		// A lead only talks: he saves nothing and gives nothing.
		expect(met.saved).toEqual(room.start);
		expect(met.debug).toBeNull();
		expect(advance(met, none, room).time).toBe(met.time);
	});

	it('every conversation has a face, and every line fits the box', () => {
		for (const [key, said] of Object.entries(copy.superAle.talk)) {
			expect(said.face, key).toBeTruthy();
			for (const line of said.lines)
				expect(line.length, `${key}: ${line}`).toBeLessThanOrEqual(124);
		}
	});
});

describe("A boss's chamber", () => {
	const hall = levelOf({
		id: 'hall',
		rows: [
			'@...............................................F',
			'.................................................',
			'........................B........................',
			'#################################################',
		],
	});
	const floor = 2 * TILE;
	const walkTo = (play: Play, input: Input, seconds: number) => {
		let next = play;
		for (let step = 0; step < seconds * 60; step++) {
			next = advance(next, input, hall);
			// Read whatever is said, so that he can go on walking.
			while (next.talk) next = readOn(next);
		}
		return next;
	};

	it('the boss speaks the moment he steps in, in the air or not', () => {
		let play: Play = { ...startPlay(hall), hero: heroAt(13 * TILE, floor - 20) };
		for (let step = 0; step < 240 && !play.talk; step++)
			play = advance(play, { ...none, right: true }, hall);
		expect(play.talk).toEqual({ key: 'mgmt', line: 0 });
		const boss = play.actors[0] as Actor;
		expect(Math.abs(play.hero.x - chamberOf(boss))).toBeGreaterThan(CHAMBER - 2 * TILE);
	});

	it('once in, he cannot leave by either side until the boss is beaten', () => {
		const inside = walkTo(
			{ ...startPlay(hall), hero: heroAt(13 * TILE, floor), shield: 99 },
			{ ...none, right: true },
			3,
		);
		const boss = inside.actors[0] as Actor;
		const middle = chamberOf(boss);
		const left = walkTo({ ...inside, shield: 99 }, { ...none, left: true }, 6);
		expect(left.hero.x).toBeGreaterThanOrEqual(middle - CHAMBER);
		const right = walkTo({ ...inside, shield: 99 }, { ...none, right: true }, 8);
		if (right.state === 'playing')
			expect(right.hero.x + BOX.width).toBeLessThanOrEqual(middle + CHAMBER);
		// Beaten, the way on is open.
		const free = walkTo(
			{ ...inside, actors: inside.actors.map((actor) => ({ ...actor, mode: 'gone' as const })) },
			{ ...none, right: true },
			6,
		);
		expect(free.state === 'won' || free.hero.x > middle + CHAMBER).toBe(true);
	});

	it('outside it, with the boss asleep, he walks where he likes', () => {
		const before = walkTo(startPlay(hall), { ...none, right: true }, 0.5);
		expect(walkTo(before, { ...none, left: true }, 1).hero.x).toBeLessThan(before.hero.x);
	});
});

describe('the levels, after the owner played them through (2026-12-18)', () => {
	const level2 = levels[1]?.level as Level;

	it('has no moka pot between the prompt engineer and the AI', () => {
		const prompter = level1.people.find((person) => person.who === 'prompter') as Spot;
		const ai = level1.spawns.find((one) => one.kind === 'ai') as Spot;
		expect(level1.mokas.filter((moka) => moka.x > prompter.x && moka.x < ai.x)).toEqual([]);
	});

	it("has an endpoint, Postgres and Kafka overhead, in that order, in Postgres's clearing", () => {
		const postgres = level2.spawns.find((one) => one.kind === 'postgres') as Spot;
		const near = (kind: string) =>
			level2.spawns.filter((one) => one.kind === kind && Math.abs(one.x - postgres.x) < 12 * TILE);
		const [endpoint] = near('endpoint');
		const [kafka] = near('kafka');
		expect(near('roper')).toEqual([]);
		expect(endpoint?.x).toBeLessThan(postgres.x);
		expect(kafka?.x).toBeGreaterThan(postgres.x);
		// At its lowest, still clear of his head as he walks under it.
		const body = bodyOf({ kind: 'kafka' });
		const lowest = (kafka?.y ?? 0) + PACE.kafkaBob + body.dy + body.height;
		expect(lowest).toBeLessThan(postgres.y + TILE - TALL);
	});

	it("never hits him at the jungle's save points, however long he stands there", () => {
		// He comes back there after a death, a Junior: Kafka and the recruiters stay out of reach.
		for (const qa of level2.people.filter((person) => person.who === 'qa')) {
			let play: Play = {
				...startPlay(level2),
				talk: null,
				hero: heroAt(qa.x, qa.y),
			};
			for (let t = 0; t < 30 && play.state === 'playing'; t += DT) {
				play = advance(play, none, level2);
				if (play.talk) play = { ...play, talk: null };
			}
			expect(play.state, `QA at ${qa.x / TILE}`).toBe('playing');
		}
	});

	it('has a recruiter high over the end of the long water, and another over the first stones of the leak', () => {
		const backend = level2.zones.find(
			(zone) => zone.theme === 'backend',
		) as (typeof level2.zones)[number];
		const ropers = level2.spawns
			.filter((one) => one.kind === 'roper' && one.x >= backend.from && one.x < backend.to)
			.sort((a, b) => a.x - b.x);
		const qas = level2.people.filter((person) => person.who === 'qa').sort((a, b) => a.x - b.x);
		const [long, leak] = ropers;
		const floor = level2.rows - 2;
		expect(ropers).toHaveLength(2);
		// Over the last of the long water, before QA on its far bank.
		expect(long?.x).toBeLessThan(qas[0]?.x ?? 0);
		expect(level2.lava.has((long?.x ?? 0) / TILE)).toBe(true);
		// Over the first stones of the stair, at its left end: as near them as QA's place allows.
		const first = level2.tiles.findIndex(
			(tile, index) =>
				tile === 'broken' &&
				index % level2.cols > (qas[1]?.x ?? 0) / TILE &&
				Math.floor(index / level2.cols) === 15,
		);
		const stone = first % level2.cols;
		expect((leak?.x ?? 0) / TILE).toBeGreaterThanOrEqual(stone);
		expect((leak?.x ?? 0) / TILE).toBeLessThanOrEqual(stone + 4);
		// Far up, both of them (owner): eight tiles or more over the water.
		for (const one of ropers) expect(floor * TILE - one.y).toBeGreaterThanOrEqual(8 * TILE);
	});

	it("drops Legal's first recruiter down his rope as he steps out of the lift", () => {
		const legal = level3.zones.find((zone) => zone.sign === 'legal');
		const out = level3.doors
			.map((door) => door.to)
			.find((to) => legal && to.x >= legal.from && to.x < legal.to) as Spot;
		const [first] = level3.spawns
			.filter((one) => one.kind === 'roper' && legal && one.x >= legal.from && one.x < legal.to)
			.sort((a, b) => a.x - b.x);
		expect(Math.abs((first?.x ?? 0) - out.x)).toBeLessThan(PACE.roperNear);
	});

	it("keeps Legal's last clock before the last block: on it, and on the ledge after it, its hand never reaches him", () => {
		const legal = level3.zones.find((zone) => zone.sign === 'legal');
		const clocks = level3.clocks.filter(
			(clock) => legal && clock.x >= legal.from && clock.x < legal.to,
		);
		const last = clocks.sort((a, b) => b.x - a.x)[0] as Spot;
		// The last block: the one just before the ledge at the top.
		const block = { x: 365 * TILE, y: 11 * TILE };
		const ledge = { x: 368 * TILE, y: 10 * TILE };
		expect(tileAt(level3, block.x / TILE, block.y / TILE)).toBe('container');
		expect(tileAt(level3, ledge.x / TILE, ledge.y / TILE)).toBe('rack');
		expect(last.x).toBeLessThan(block.x);
		const half = CLOCK.size / 2;
		const touches = (x: number, y: number) =>
			Array.from({ length: Math.round(CLOCK.round / DT) }, (_, step) => step * DT).some((time) =>
				handOf(last, time).some(
					(ball) =>
						ball.x + half > x &&
						ball.x - half < x + BOX.width &&
						ball.y + half > y - TALL &&
						ball.y - half < y,
				),
			);
		for (let x = block.x - BOX.width + 1; x < block.x + TILE; x += 2)
			expect(touches(x, block.y), `on the block at ${x}`).toBe(false);
		for (let x = ledge.x; x < ledge.x + 2 * TILE; x += 2)
			expect(touches(x, ledge.y), `on the ledge at ${x}`).toBe(false);
	});
});
