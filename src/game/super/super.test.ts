import { describe, expect, it } from 'vitest';
import { copy } from '../../content/copy';
import { center } from '../../ui/iconArt';
import { icons } from '../../ui/icons';
import {
	type Actor,
	act,
	beaten,
	bodyOf,
	CHAMBER,
	chamberOf,
	contractOf,
	fly,
	isBoss,
	PACE,
	spawn,
	stomp,
	takes,
} from './actors';
import {
	AI,
	CARE,
	ENEMY,
	HERO,
	LEGAL,
	LINKEDIN,
	MANAGEMENT,
	MARKETING,
	MOKA,
	NOTE,
	NOTE_DONE,
	POINT,
	PRODUCT,
	PROMPTER,
	QA,
	SALES,
	SCENERY,
	SECURITY,
	SENIOR,
} from './art';
import { BOX, DT, type Hero, heroAt, type Input, MOVE, move, TALL } from './hero';
import { type Level, levelOf, TILE, tileAt } from './level';
import { filled, LIFT, platformsAt, stopsOf } from './lifts';
import {
	allFixed,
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
	boardStop,
	burning,
	CHASE,
	CONNECTIONS,
	canResume,
	FIRE,
	guarded,
	type Play,
	RULES,
	readBack,
	readOn,
	resume,
	score,
	startPlay,
	total,
} from './play';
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
	it('draws every sprite 16 pixels wide and 16 tall', () => {
		const sprites = [POINT, NOTE, NOTE_DONE, LINKEDIN, MOKA, SECURITY];
		for (const rows of [...Object.values(HERO), ...Object.values(ENEMY), ...sprites]) {
			expect(rows).toHaveLength(16);
			for (const row of rows) expect(row).toHaveLength(16);
		}
	});

	it('draws QA, the knight, 24 pixels wide and 24 tall', () => {
		expect(QA).toHaveLength(24);
		for (const row of QA) expect(row).toHaveLength(24);
	});

	it('draws the Senior eight pixels taller than the Junior', () => {
		for (const rows of Object.values(SENIOR)) {
			expect(rows).toHaveLength(16 + TALL - BOX.height);
			for (const row of rows) expect(row).toHaveLength(16);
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
		for (let t = 0; t < 1; t += DT) {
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
			if (canResume(p)) p = resume(p);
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
		expect(resume(play).state).toBe('fell');
		for (let t = 0; t < 10; t += DT) play = advance(play, right, room);
		expect(play.state).toBe('fell');
		const clock = play.time;
		expect(advance(play, right, room).time).toBe(clock);
		expect(resume(play).state).toBe('playing');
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

	it('gains a thousand connections from a 1kup, once', () => {
		const withUp = levelOf({ id: 'up', rows: ['.@.+..F', '#######'] });
		const play = go(startPlay(withUp), right, 0.6, withUp);
		expect(play.connections).toBe(CONNECTIONS.start + CONNECTIONS.step);
		expect(go(play, { ...none, left: true }, 0.4, withUp).connections).toBe(play.connections);
	});

	it('is won at the button, and then stands still', () => {
		const near = { ...startPlay(room), hero: heroAt(10 * TILE, 4 * TILE) };
		const play = go(near, right, 1);
		expect(play.state).toBe('won');
		expect(go(play, right, 1).time).toBe(play.time);
	});
});

describe('enemies', () => {
	const go = (play: Play, input: Input, seconds: number, level: Level) => {
		let p = play;
		for (let t = 0; t < seconds; t += DT) {
			while (p.talk) p = readOn(p);
			// Dead, he is carried on as soon as that is allowed.
			if (canResume(p)) p = resume(p);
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
			play = go(play, none, DT, office);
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
			if (canResume(p)) p = resume(p);
			p = advance(p, input, level);
		}
		return p;
	};

	it('makes a Senior of whoever drinks from the moka pot', () => {
		const pond = levelOf({ id: 'pond', rows: ['.@.m...F', '########'] });
		const play = go(startPlay(pond), right, 0.6, pond);
		expect(play.hero.tall).toBe(true);
		expect(play.hero.grounded).toBe(true);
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
		expect(resume(play).hero.x).toBe(heroAt(3 * TILE, 0).x);
	});

	it('gets sudo from Security: enemies it touches are gone', () => {
		const gate = levelOf({ id: 'gate', rows: ['.@.S..y..F', '##########'] });
		const play = go(startPlay(gate), right, 0.9, gate);
		expect(play.actors[0]?.mode).toBe('gone');
		expect(play.state).toBe('playing');
		expect(go(play, none, RULES.sudo, gate).sudo).toBe(0);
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
		expect(copy.superGame.talk.intro1.face).toBe('cto');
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
		const start = talking();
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
const SOMEBODY = /[nyhjriawzktKBRA1-5OQSYEJCPWVXmf]/g;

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
 * The same, with every moving platform where it is when he needs it: a slider's track and a
 * progress bar are floor, and so is the pit under a spinner. Scroll bars lead to extras, never to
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
		if (lift.kind === 'slider' || lift.kind === 'progress')
			for (let tile = 0; tile < lift.length / TILE; tile++)
				floor(lift.x / TILE + tile, lift.y / TILE);
		if (lift.kind === 'spinner') {
			const from = Math.floor((lift.x - LIFT.radius) / TILE);
			const to = Math.floor((lift.x + LIFT.radius) / TILE);
			for (let col = from; col <= to; col++) floor(col, rows.length - 2);
		}
	}
	return levelOf({
		id: map.id,
		...(map.zones ? { zones: map.zones } : {}),
		rows: rows.map((row) => row.join('').replace(/[:*]/g, '.')),
	});
};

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
		it('can be finished by walking right, jumping at every wall and pit, and taking every pipeline', () => {
			const empty = bridged(map);
			let play = startPlay(empty);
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
		});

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
	});

describe('what is sold separately', () => {
	it('costs a story point to touch, and nothing to stomp', () => {
		const shop = levelOf({
			id: 'shop',
			rows: ['@..oo.....F', '...........', '...........', '###########'],
		});
		const extra: Actor = { ...spawn({ kind: 'extra', x: 5 * TILE, y: 2 * TILE }), dir: 1 };
		const body = bodyOf(extra);
		const rich = { ...startPlay(shop), taken: new Set([0, 1]), actors: [extra] };
		const above = {
			...heroAt(extra.x + body.dx, extra.y + body.dy - BOX.height - 1),
			vy: 120,
			grounded: false,
		};
		let stomped: Play = { ...rich, hero: above };
		for (let step = 0; step < 10 && stomped.actors[0]?.mode !== 'gone'; step++)
			stomped = advance(stomped, none, shop);
		expect(stomped.actors[0]?.mode).toBe('gone');
		expect(score(stomped)).toBe(2);
		const beside = { ...heroAt(extra.x, extra.y + TILE - BOX.height), grounded: true };
		expect(score(advance({ ...rich, hero: beside }, none, shop))).toBe(1);
	});
});

describe('1kups', () => {
	it('level 1 has one in plain sight and one hidden in a sticky note', () => {
		expect(level1.ups).toHaveLength(1);
		expect(level1.secrets.size).toBe(1);
	});
});

describe("level 2's enemies, pipelines, lava and conversations", () => {
	const go = (play: Play, input: Input, seconds: number, level: Level) => {
		let p = play;
		for (let t = 0; t < seconds; t += DT) {
			while (p.talk) p = readOn(p);
			if (canResume(p)) p = resume(p);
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
		it('follows the hero', () => {
			const shop = wide('i');
			const before = first(startPlay(shop))?.x ?? 0;
			expect(first(watch(startPlay(shop), 3, shop))?.x).toBeLessThan(before - 20);
		});

		it('sells him something on contact: three story points, and leaves him be a moment', () => {
			const shop = withPoints('i');
			const play = go(startPlay(shop), right, 1.2, shop);
			expect(play.state).toBe('playing');
			expect(play.taken.size).toBe(3);
			expect(score(play)).toBe(0);
			expect(play.connections).toBe(CONNECTIONS.start);
		});

		it('costs connections once he has no story points left', () => {
			const shop = arena(['.........', '.........', '.@..i..F.', '#########']);
			expect(go(startPlay(shop), right, 1, shop).state).toBe('fell');
		});

		it('breaks open when stomped: four things sold separately, each a purchase too', () => {
			const shop = arena(['.........', '.........', '.@..i..F.', '#########']);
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
				talk: { key: 'security2', line: 0 },
			};
			const after = readOn(talking);
			expect(after.talk).toBeNull();
			expect(after.shots).toEqual([]);
			expect(first(after)?.mode).toBe('walk');
			expect(after.shield).toBe(RULES.grace);
		});
	});

	it('takes the cookie banner off Web first, then Web', () => {
		const site = arena(['.........', '.........', '.@..w..F.', '#########']);
		const once = stompOnce(startPlay(site), site);
		expect(first(once)?.stomps).toBe(1);
		expect(first(once)?.mode).toBe('walk');
		expect(first(stompOnce(once, site))?.mode).toBe('gone');
	});

	it('wakes REST by coming close, and REST forgets', () => {
		const api = wide('z');
		expect(first(watch(startPlay(api), 1, api))?.mode).toBe('wait');
		const near = { ...startPlay(api), hero: heroAt(16 * TILE, 2 * TILE) };
		expect(first(watch(near, 0.5, api))?.mode).toBe('charge');
		// And it does run: two tiles tall, its feet are still on the floor.
		expect(first(watch(near, 0.5, api))?.x).not.toBe(first(near)?.x);
		// The hero is suddenly a long way off: REST runs on a while, then no longer knows why.
		const away = { ...watch(near, 0.5, api), hero: heroAt(TILE, 2 * TILE) };
		expect(first(watch(away, 3, api))?.mode).toBe('wait');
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
		expect([PACE.javaStomps, PACE.k8sStomps]).toEqual([3, 5]);
		// Web: the banner first, then Web itself.
		const site = wide('w');
		const once = stompOnce(startPlay(site), site);
		expect(first(once)?.mode).not.toBe('gone');
		expect(first(stompOnce(once, site))?.mode).toBe('gone');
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
		const vendor = wide('t');

		it('is tired, then runs faster than the hero can, then is tired again', () => {
			const seen: string[] = [];
			let fastest = 0;
			let last = first(startPlay(vendor))?.x ?? 0;
			watch(startPlay(vendor), 8, vendor, (play) => {
				const actor = first(play);
				if (!actor) return;
				if (seen[seen.length - 1] !== actor.mode) seen.push(actor.mode);
				fastest = Math.max(fastest, Math.abs(actor.x - last) / DT);
				last = actor.x;
			});
			expect(seen.slice(0, 4)).toEqual(['wait', 'charge', 'wait', 'charge']);
			expect(fastest).toBeGreaterThan(MOVE.speed);
		});

		it('cannot be got rid of: not by a stomp, not by sudo', () => {
			const stomped = stompOnce(startPlay(vendor), vendor);
			expect(first(stomped)?.mode).not.toBe('gone');
			expect(stomped.state).toBe('playing');
			const actor = first(startPlay(vendor));
			const onIt = {
				...startPlay(vendor),
				sudo: 5,
				hero: heroAt(actor?.x ?? 0, (actor?.y ?? 0) + TILE),
			};
			const after = advance(onIt, none, vendor);
			expect(first(after)?.mode).not.toBe('gone');
			expect(after.state).toBe('playing');
		});
	});

	describe('Kubernetes', () => {
		// Its arena: a stair on the left, the pipeline up on the right, the boss written mid-way.
		const cluster = arena([
			'.'.repeat(34),
			`${'.'.repeat(24)}v.....^...`,
			'.@......=.......K.......||....||F.'.padEnd(34, '.'),
			'#'.repeat(34),
		]);
		const boss = (play: Play) => play.actors.find((actor) => actor.kind === 'k8s');
		const awake = () =>
			watch({ ...startPlay(cluster), hero: heroAt(12 * TILE, 2 * TILE) }, 0.2, cluster);
		/** Watches until it is in a place, and has had time to get there. */
		const until = (play: Play, mode: string, settle = 0) => {
			let p = play;
			for (let step = 0; step < 60 * 30 && boss(p)?.mode !== mode; step++)
				p = watch(p, DT, cluster);
			return watch(p, settle, cluster);
		};

		it('sleeps until the hero comes close', () => {
			expect(boss(watch(startPlay(cluster), 1, cluster))?.mode).toBe('wait');
			expect(boss(awake())?.mode).toBe('high');
		});

		it('goes round: high, throwing, pending, and comes down by the other step each time', () => {
			const seen: string[] = [];
			const sides: number[] = [];
			const middle = 17 * TILE;
			watch(awake(), 30, cluster, (play) => {
				const actor = boss(play);
				if (!actor) return;
				if (seen[seen.length - 1] !== actor.mode) {
					// Where it settled, as the place it is leaving.
					if (seen[seen.length - 1] === 'pending') sides.push(Math.sign(actor.x + 24 - middle));
					seen.push(actor.mode);
				}
			});
			expect(seen.slice(0, 6)).toEqual(['high', 'throw', 'pending', 'high', 'throw', 'pending']);
			expect(sides.slice(0, 2)).toEqual([-1, 1]);
		});

		it('rains YAML from up high, straight down', () => {
			const fallen: Play['shots'][number][] = [];
			watch(awake(), 3, cluster, (play) =>
				fallen.push(...play.shots.filter((shot) => shot.age === 0)),
			);
			expect(fallen.length).toBeGreaterThan(3);
			expect(fallen.every((shot) => shot.kind === 'yaml' && shot.vx === 0 && shot.vy > 0)).toBe(
				true,
			);
		});

		it('throws, in turn, a whale that is alive, a failed build along the floor, and SSO', () => {
			const kinds = new Set<string>();
			let whales = 0;
			watch(until(awake(), 'throw'), 4.4, cluster, (play) => {
				for (const shot of play.shots) kinds.add(shot.kind);
				whales = Math.max(whales, play.actors.filter((actor) => actor.kind === 'whale').length);
			});
			expect(whales).toBeGreaterThan(0);
			expect(kinds.has('build')).toBe(true);
			expect(kinds.has('sso')).toBe(true);
		});

		it('lets him jump on the SSO padlock: it is gone, and he bounces', () => {
			const lock = { kind: 'sso' as const, x: 5 * TILE, y: 2 * TILE + 4, vx: 0, vy: 0, age: 0 };
			// Dropped onto it from above.
			let play: Play = {
				...startPlay(cluster),
				talk: null,
				shots: [lock],
				hero: { ...heroAt(5 * TILE - 2, TILE - 6), grounded: false, airTime: 1 },
			};
			for (let step = 0; step < 40 && play.shots.length > 0; step++)
				play = advance(play, none, cluster);
			expect(play.shots).toHaveLength(0);
			expect(play.state).toBe('playing');
			expect(play.hero.vy).toBeLessThan(0);
			expect(play.connections).toBe(CONNECTIONS.start);
			// Walked into, it is still a hit.
			const beside: Play = { ...startPlay(cluster), talk: null, shots: [{ ...lock, x: 2 * TILE }] };
			expect(go(beside, none, 0.5, cluster).connections).toBeLessThan(CONNECTIONS.start);
		});

		it('goes back to sleep when he dies fighting it, keeping the stomps it took', () => {
			const fought = until(awake(), 'throw', 1);
			const hit = fought.actors.map((actor) =>
				actor.kind === 'k8s' ? { ...actor, stomps: 2 } : actor,
			);
			// He dies in the arena, and carries on from the start: outside it.
			const dead: Play = { ...fought, actors: hit, state: 'fell', gone: RULES.respawn };
			const back = resume(dead);
			expect(boss(back)?.mode).toBe('wait');
			expect(boss(back)?.stomps).toBe(2);
			expect(boss(back)?.x).toBe(boss(startPlay(cluster))?.x);
			expect(back.actors.some((actor) => actor.kind === 'whale')).toBe(false);
			// And the camera is on him again, not on the arena.
			expect(Math.abs(back.hero.x - back.saved.x)).toBeLessThan(TILE);
		});

		it('keeps everyone else out of the fight: Kafka holds fire while the boss is awake', () => {
			const crowded = arena([
				'.'.repeat(34),
				`.........k${'.'.repeat(14)}v.....^...`,
				'.@......=.......K.......||....||F.'.padEnd(34, '.'),
				'#'.repeat(34),
			]);
			const events = (play: Play) => play.shots.filter((shot) => shot.kind === 'event').length;
			// Asleep, Kafka throws at him as usual.
			let seen = 0;
			watch({ ...startPlay(crowded), hero: heroAt(2 * TILE, 2 * TILE) }, 4, crowded, (play) => {
				seen = Math.max(seen, events(play));
			});
			expect(seen).toBeGreaterThan(0);
			// Awake, nothing of Kafka's is ever in the air.
			let during = 0;
			let woke = false;
			watch({ ...startPlay(crowded), hero: heroAt(12 * TILE, 2 * TILE) }, 6, crowded, (play) => {
				const k8s = play.actors.find((actor) => actor.kind === 'k8s');
				if (k8s?.mode !== 'wait') woke = true;
				if (woke) during = Math.max(during, events(play));
			});
			expect(woke).toBe(true);
			expect(during).toBe(0);
		});

		it('has the SSO padlock drift after him, through walls', () => {
			const lock = { kind: 'sso' as const, x: 0, y: 0, vx: 0, vy: 0, age: 0 };
			const next = fly(lock, cluster, { x: 100, y: 0 });
			expect(next?.x).toBeGreaterThan(0);
			expect(
				fly({ ...lock, x: 8.5 * TILE, y: 2.5 * TILE }, cluster, { x: 0, y: 0 }),
			).not.toBeNull();
		});

		it('can only be stomped while pending, and goes straight back up', () => {
			const high = stompOnce(awake(), cluster);
			expect(boss(high)?.stomps).toBe(0);
			const pending = until(awake(), 'pending', 1.5);
			const hit = stompOnce(
				{ ...pending, actors: pending.actors.filter((actor) => actor.kind === 'k8s') },
				cluster,
			);
			expect(boss(hit)?.stomps).toBe(1);
			expect(boss(hit)?.mode).toBe('high');
		});

		it('keeps the pipeline shut while it lives', () => {
			const onPipe = { ...awake(), hero: heroAt(24.5 * TILE, TILE), shield: 99 };
			expect(guarded(onPipe, cluster)).toBe(true);
			expect(advance(onPipe, { ...none, down: true }, cluster).hero.x).toBe(onPipe.hero.x);
		});

		it('takes five stomps, and everything it threw goes with it', () => {
			let play = awake();
			for (let n = 1; n <= PACE.k8sStomps; n++) {
				const pending = until(play, 'pending', 1.5);
				const alone = pending.actors.filter((actor) => actor.kind === 'k8s');
				play = stompOnce(
					{ ...pending, actors: n === PACE.k8sStomps ? pending.actors : alone },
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

	it('comes back beside the DevOps guy, who saves his place like QA', () => {
		const desk = levelOf({ id: 'desk', rows: ['.@.O.....F', '######..##'] });
		let play = startPlay(desk);
		for (let step = 0; step < 600 && play.state !== 'fell'; step++) {
			while (play.talk) play = readOn(play);
			play = advance(play, right, desk);
		}
		for (let t = 0; t < RULES.respawn; t += DT) play = advance(play, none, desk);
		expect(resume(play).hero.x).toBe(heroAt(3 * TILE, 0).x);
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

	it("is in level 2 as one of each: three in the frontend, and Terraform's bridge in hell", () => {
		const level2 = levels[1]?.level;
		if (!level2) throw new Error('level 2');
		expect(level2.lifts.map((lift) => lift.kind).sort()).toEqual([
			'progress',
			'scroll',
			'slider',
			'spinner',
		]);
		for (const lift of level2.lifts)
			expect(level2.zones.find((zone) => lift.x < zone.to)?.theme).toBe(
				lift.kind === 'progress' ? 'hell' : 'frontend',
			);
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
		expect(isFixed(['works-on-my-machine'])).toBe(true);
		expect(isFixed([])).toBe(true);
		// Anything else that might be found there is not a list of levels.
		expect(isFixed(2)).toBe(false);
		expect(isFixed([1])).toBe(false);
	});

	it('has a name for every place', () => {
		for (const place of PLACES) expect(copy.superGame.map.places[place.id].name).toBeTruthy();
	});
});

describe('the tiny alphabet', () => {
	it('writes every letter of every name plate', () => {
		for (const name of Object.values(copy.superGame.names)) {
			let pixels = 0;
			write(() => pixels++, name, 0, 0, '');
			// No letter is missing: each one is at least five pixels.
			expect(pixels).toBeGreaterThanOrEqual(name.length * 5);
			expect(widthOf(name)).toBe(name.length * 4 - 1);
		}
	});
});

describe('the drawings of people, and the sceneries', () => {
	it('every row of a drawing is as wide as its first, in colours the palette has', () => {
		const drawings = { PRODUCT, MARKETING, SALES, LEGAL, CARE, MANAGEMENT, PROMPTER, AI };
		for (const [name, rows] of Object.entries(drawings))
			for (const row of rows) {
				expect(row.length, name).toBe(rows[0]?.length);
				expect(row, name).toMatch(/^[.a-y]+$/);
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

	it('Management does the same round every time: a run to one end, hops all the way back, a call', () => {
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
				const part = actor.mode === 'pending' ? 'call' : actor.size === 1 ? 'hop' : 'run';
				if (actor.mode !== 'wait' && parts[parts.length - 1] !== part) parts.push(part);
				// He leaves the ground only while hopping.
				if (part === 'run' || part === 'call') expect(actor.y).toBeGreaterThanOrEqual(stood.y - 1);
				highest = Math.min(highest, actor.y);
			}
			return { parts, highest, shots };
		};
		const first = round();
		expect(first.parts).toEqual(['run', 'hop', 'call', 'run', 'hop', 'call']);
		expect(first.highest).toBeLessThan(stood.y - 20);
		// One thing after another, always in the same order.
		expect(first.shots.slice(0, 4)).toEqual(['p0', 'urgent', 'money', 'reorg']);
		expect(round()).toEqual(first);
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

	it('a change of position follows him, and can be jumped on', () => {
		const shot = { kind: 'reorg' as const, x: 100, y: 20, vx: 0, vy: 0, age: 0 };
		const next = fly(shot, hall, { x: 20, y: 40 });
		expect(next && next.x < 100 && next.y > 20).toBe(true);
	});

	it('the button does nothing while a boss is unbeaten, and a death sends the boss back to sleep', () => {
		const end = levelOf({
			id: 'end',
			rows: ['@.........', '..........', '.......F..', '##########'],
		});
		const flag = end.button as { x: number; y: number };
		const atFlag = { ...heroAt(flag.x, flag.y + TILE - BOX.height), grounded: true };
		const angry: Actor = {
			...spawn({ kind: 'mgmt', x: 2 * TILE, y: 2 * TILE }),
			mode: 'throw',
			stomps: 2,
			cool: 9,
		};
		const base: Play = { ...startPlay(end), hero: atFlag, met: new Set(['mgmt' as const]) };
		expect(advance({ ...base, actors: [angry] }, none, end).state).toBe('playing');
		expect(advance({ ...base, actors: [{ ...angry, mode: 'down' }] }, none, end).state).toBe('won');
		const back = resume({ ...base, actors: [angry], state: 'fell', gone: 5 });
		expect([back.actors[0]?.mode, back.actors[0]?.stomps]).toEqual(['wait', 2]);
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
			expect(copy.superGame.talk[last].lines.length).toBeGreaterThan(0);
		}
	});
});

describe('Level 3, whole: not on a Friday; fire; and the frame of the story', () => {
	const zoneOf = (x: number) => level3.zones.findIndex((zone) => x < zone.to);

	it('is a street, six floors and a roof, each floor a lift above the last', () => {
		expect(level3.zones.map((zone) => zone.theme)).toEqual([
			'berlin',
			'office',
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
			'product',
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

	it('has a department on every floor: its door, then its head, then the lift', () => {
		const floors = ['care', 'product', 'marketing', 'sales', 'legal'] as const;
		floors.forEach((who, index) => {
			const floor = index + 1;
			const doors = level3.spawns.filter((one) => one.kind === 'office' && zoneOf(one.x) === floor);
			expect(doors.length, who).toBeGreaterThan(0);
			expect(doors.every((door) => door.size === index)).toBe(true);
			const head = level3.people.find((person) => zoneOf(person.x) === floor);
			expect(head?.who).toBe(who);
			const lift = level3.doors[floor];
			expect(Math.max(...doors.map((door) => door.x))).toBeLessThan(head?.x ?? 0);
			expect(head?.x ?? 0).toBeLessThan(lift?.x ?? 0);
		});
	});

	it('nobody is fought but Management, at the top; then Security and the button, on the roof', () => {
		const fought = level3.spawns.filter((one) => isBoss(one));
		expect(fought.map((one) => one.kind)).toEqual(['mgmt']);
		expect(zoneOf(fought[0]?.x ?? 0)).toBe(6);
		const kinds = new Set(level3.spawns.map((one) => one.kind));
		expect([...kinds].sort()).toEqual(['hunter', 'mgmt', 'office']);
		const flag = level3.button as { x: number; y: number };
		expect(zoneOf(flag.x)).toBe(7);
		const roof = level3.people.filter((person) => zoneOf(person.x) === 7);
		expect(roof.map((person) => person.who)).toEqual(['security']);
		expect(level3.people.filter((person) => person.who === 'qa')).toHaveLength(1);
	});

	it('everyone who speaks in it has a line', () => {
		for (const person of level3.people) expect(person.talk, person.who).not.toBeNull();
	});

	it('a fire comes and goes, and each keeps its own time', () => {
		const fire = { x: 0, y: 0 };
		const round = FIRE.rise * 2 + FIRE.high + FIRE.low;
		expect(burning(fire, FIRE.rise + 0.1)).toBe(1);
		expect(burning(fire, round - 0.1)).toBe(0);
		expect(burning(fire, round + FIRE.rise + 0.1)).toBe(1);
		expect(burning({ x: 5 * TILE, y: 0 }, round - 0.1)).not.toBe(0);
	});

	it('a fire hurts while it burns, and not while it is out', () => {
		const room = levelOf({
			id: 'room',
			rows: ['@.........F', '...........', '....f......', '###########'],
		});
		const fire = room.fires[0] as { x: number; y: number };
		const inIt = { ...heroAt(fire.x + 3, fire.y + TILE - BOX.height), grounded: true };
		const round = FIRE.rise * 2 + FIRE.high + FIRE.low;
		const phase = (fire.x / TILE) * 0.37;
		const base: Play = { ...startPlay(room), hero: inIt };
		expect(advance({ ...base, time: FIRE.rise + 0.2 - phase + round }, none, room).state).toBe(
			'fell',
		);
		expect(advance({ ...base, time: round - 0.3 - phase + round }, none, room).state).toBe(
			'playing',
		);
	});

	it('the CTO hands out every assignment, and has the last card of the story and the last word', () => {
		for (const key of ['intro1', 'intro2', 'intro3'] as const)
			expect(copy.superGame.talk[key].face).toBe('cto');
		for (const key of ['intro1', 'intro2', 'intro3'] as const)
			expect(copy.superGame.talk[key].who).toBe(copy.superGame.names.cto);
	});

	it('names no day before he is in a place: each level has its own, and the story has none', () => {
		const days = Object.values(copy.superGame.levels).map((one) => one.day);
		expect(days.map((day) => day.split(',')[0])).toEqual(['Monday', 'Wednesday', 'Friday']);
		const before = [
			...copy.superGame.story.cards,
			copy.superGame.goal,
			...Object.values(copy.superGame.map.places).map((place) => place.name),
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
		expect(level2.fires.every((fire) => zoneOf(fire.x) === 'hell')).toBe(true);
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

	it('levels 1 and 2 end that way; level 3 ends at the Deploy button', () => {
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
	/** What it does over `seconds`, with the hero standing near: the modes it goes through, what it throws, who it makes. */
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
		expect(copy.superGame.talk.aiDone.lines).toEqual(['Done.']);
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

describe("A department's door", () => {
	const hall = levelOf({
		id: 'hall',
		rows: [
			'@...................F',
			'.....................',
			'..........3..........',
			'#####################',
		],
	});
	const door = (size: number): Actor => spawn({ kind: 'office', x: 10 * TILE, y: 2 * TILE, size });
	const hero = { x: 5 * TILE, y: 2 * TILE + 8 };
	const sends = (size: number, at = hero) => {
		let actor = door(size);
		const shots: string[] = [];
		const born: string[] = [];
		for (let step = 0; step < 8 * 60; step++) {
			const acted = act(actor, at, hall);
			actor = acted.actor;
			if (acted.shot) shots.push(acted.shot.kind);
			if (acted.born) born.push(acted.born.kind);
		}
		return { shots, born, actor };
	};

	it('is written as a digit, one for each department', () => {
		expect(hall.spawns).toEqual([{ x: 10 * TILE, y: 2 * TILE, kind: 'office', size: 2 }]);
	});

	it('sends out its own thing: issues, tickets, buzzwords, contracts', () => {
		expect(new Set(sends(0).born)).toEqual(new Set(['issue']));
		expect(new Set(sends(1).shots)).toEqual(new Set(['ticket']));
		expect(new Set(sends(2).shots)).toEqual(new Set(['buzz']));
		expect(new Set(sends(3).shots)).toEqual(new Set(['contract']));
		expect(sends(2).shots.length).toBeGreaterThan(1);
	});

	it("Legal's rolls a contract out along the floor and back, and throws nothing", () => {
		const legal = sends(4);
		expect([legal.shots, legal.born]).toEqual([[], []]);
		let actor = door(4);
		let widest = 0;
		for (let step = 0; step < 6 * 60; step++) {
			actor = act(actor, hero, hall).actor;
			widest = Math.max(widest, contractOf(actor)?.width ?? 0);
		}
		expect(widest).toBe(PACE.legalReach);
	});

	it('sends nothing at someone far away, or right in front of it', () => {
		expect(sends(2, { x: 30 * TILE, y: hero.y }).shots).toEqual([]);
		expect(sends(2, { x: 10 * TILE + 8, y: hero.y }).shots).toEqual([]);
	});

	it('is only a door: walking through it is nothing, and a stomp does nothing to it', () => {
		expect(stomp(door(2))).toEqual(door(2));
		const inIt = { ...heroAt(10 * TILE, 2 * TILE + TILE - BOX.height), grounded: true };
		const play: Play = { ...startPlay(hall), hero: inIt };
		expect(advance(play, none, hall).state).toBe('playing');
	});
});

describe('Recruiters, everywhere', () => {
	it("are on every level, and in every stretch of levels 2 and 3 but Product's floor, the top one and the roof", () => {
		for (const { level } of levels) {
			const theirs = level.spawns.filter(
				(one) => one.kind === 'recruiter' || one.kind === 'hunter',
			);
			expect(theirs.length, level.id).toBeGreaterThan(1);
		}
		const level2 = levels[1]?.level as Level;
		for (const zone of level2.zones)
			expect(
				level2.spawns.some((one) => one.kind === 'hunter' && one.x >= zone.from && one.x < zone.to),
				zone.theme,
			).toBe(true);
		const floors = level3.zones.slice(0, 6);
		for (const zone of floors) {
			// Not on Product's floor: the board is enough to run from.
			const wanted = zone.sign !== 'product';
			expect(
				level3.spawns.some((one) => one.kind === 'hunter' && one.x >= zone.from && one.x < zone.to),
				String(zone.sign),
			).toBe(wanted);
		}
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

	it('stomped, he goes back down and will circle back', () => {
		const up: Actor = { ...spawn({ kind: 'hunter', x: 0, y: 0 }), mode: 'up' };
		expect(stomp(up)).toMatchObject({ mode: 'sinking', size: 1 });
		expect(copy.superGame.recruiter.stomped).toBeTruthy();
	});

	it('every offer can be written in the small alphabet, in a bubble that fits the screen', () => {
		const { offers, hell, lift, stomped } = copy.superGame.recruiter;
		for (const line of [...offers, hell, lift, stomped]) {
			// Broken over rows of 26 letters: no word is longer than a row.
			for (const word of line.split(' ')) expect(word.length, line).toBeLessThanOrEqual(26);
			expect(line.length, line).toBeLessThan(26 * 4);
		}
		expect(widthOf('x'.repeat(26))).toBeLessThan(160);
	});
});

describe("The Gira board, on Product's floor", () => {
	const zone = level3.chase as NonNullable<typeof level3.chase>;
	const out = level3.doors.find((door) => door.to.x >= zone.from && door.to.x < zone.to);
	const arrived = (): Play => {
		const hero = heroAt((out?.to.x ?? 0) + TILE / 2, out?.to.y ?? 0);
		return { ...startPlay(level3), talk: null, actors: [], hero };
	};
	const run = (play: Play, input: Input, seconds: number) => {
		let next = play;
		for (let step = 0; step < seconds * 60 && next.state === 'playing'; step++)
			next = advance(next, input, level3);
		return next;
	};

	it('is nowhere but there', () => {
		expect(startPlay(level1).board).toBeNull();
		expect(level1.chase).toBeNull();
		expect(zone.sign).toBe('product');
		// On the street, at the start: none.
		expect(run({ ...startPlay(level3), talk: null }, none, 1).board).toBeNull();
	});

	it('is in the picture as he steps out of the lift, holds still, then catches whoever stands', () => {
		const first = advance(arrived(), none, level3);
		const middle = first.hero.x + BOX.width / 2;
		expect(first.board).not.toBeNull();
		expect(middle - (first.board ?? 0)).toBeLessThanOrEqual(CHASE.near);
		expect(run(first, none, CHASE.hold - 0.2).board).toBe(first.board);
		const waited = run(first, none, CHASE.hold + CHASE.near / CHASE.pace + 1);
		expect(waited.state).toBe('fell');
	});

	it('starts again behind him after a death, and is gone once he has left the floor', () => {
		const caught = run(advance(arrived(), none, level3), none, 9);
		expect(caught.state).toBe('fell');
		const back = resume({
			...caught,
			gone: 5,
			saved: { x: arrived().hero.x, y: arrived().hero.y },
		});
		expect(back.board).toBeNull();
		expect(advance(back, none, level3).board).not.toBeNull();
		const upstairs = { ...arrived(), board: 5, hero: heroAt(zone.to + 5 * TILE, 10 * TILE) };
		expect(advance(upstairs, none, level3).board).toBeNull();
	});

	it('stops short of Product, for good: nobody is rushed through a conversation', () => {
		const stop = boardStop(level3);
		const product = level3.people.find((person) => person.who === 'product');
		expect(stop).toBe((product?.x ?? 0) - CHASE.short);
		const beside = {
			...arrived(),
			board: stop - 1,
			boardAge: 99,
			hero: heroAt(product?.x ?? 0, 10 * TILE),
		};
		expect(run({ ...beside, met: new Set([0, 1, 2, 3, 4, 5, 6, 7]) }, none, 2).board).toBe(stop);
		// Nothing of Product's floor is written past where it stops.
		const late = level3.spawns.filter((one) => one.x > stop && one.x < zone.to);
		expect(late).toEqual([]);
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
		expect(met.sudo).toBe(0);
		expect(advance(met, none, room).time).toBe(met.time);
	});

	it('every conversation has a face, and every line fits the box', () => {
		for (const [key, said] of Object.entries(copy.superGame.talk)) {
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
