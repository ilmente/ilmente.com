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
	onFloor,
	PACE,
	spawn,
	stomp,
	takes,
} from './actors';
import {
	CARE,
	DATA_TEAM,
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
	allOn,
	flagOn,
	flagsOn,
	head,
	isFlags,
	MAP_PACE,
	PLACES,
	placeOf,
	ROADS,
	raised,
	standingAt,
	travel,
	walking,
	whereOn,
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
	SAY,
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
	it('reads the start, the flag and the story points from the text', () => {
		expect(room.start).toEqual({ x: TILE, y: 4 * TILE });
		expect(room.flag).toEqual({ x: 12 * TILE, y: 4 * TILE });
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
			// Anything said on the way is read through: a press, and a release.
			while (p.talk) p = advance(advance(p, { ...none, jump: true }, level), none, level);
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

	it('is won at the feature flag, and then stands still', () => {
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
			while (p.talk) p = advance(advance(p, { ...none, jump: true }, level), none, level);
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
	// Python stands far enough off that the hero has stopped being safe from her introduction
	// by the time they meet.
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
			while (p.talk) p = advance(advance(p, { ...none, jump: true }, level), none, level);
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
		says: { qa: ['qa1'] },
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
		expect(start.say).toBeNull();
	});

	it('waits while QA is talking, and reads on with a new press only', () => {
		const start = talking();
		expect(start.talk).toEqual({ key: 'qa1', line: 0 });
		const held = advance(
			advance(start, { ...none, jump: true }, withQa),
			{ ...none, jump: true },
			withQa,
		);
		expect(held.talk?.line).toBe(1);
		expect(held.time).toBe(start.time);
		const closed = advance(advance(held, none, withQa), { ...none, jump: true }, withQa);
		expect(closed.talk).toBeNull();
		// The press that closed it is not a jump.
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

	it('an enemy is met without a word: nothing stops, and nobody has a bubble', () => {
		const pair = levelOf({ id: 'pair', rows: ['.@...y.y.F', '##########'] });
		const first = advance(startPlay(pair), none, pair);
		expect(first.talk).toBeNull();
		expect(first.say).toBeNull();
		expect(first.time).toBeGreaterThan(0);
	});
});

/** The ground alone: nobody in the way and nothing said. Pipelines still lead where they lead. */
const emptied = (map: (typeof levels)[number]['map']): Level =>
	levelOf({
		id: map.id,
		...(map.zones ? { zones: map.zones } : {}),
		rows: map.rows.map((row) => row.replace(/[nyhjriawzktKpsMLdcBNebOQSmGf]/g, '.')),
	});

/**
 * The same, with every moving platform where it is when he needs it: a slider's track and a
 * progress bar are floor, and so is the pit under a spinner. Scroll bars lead to extras, never to
 * the way on, so they are left out. Whether each kind can be ridden has tests of its own.
 */
const bridged = (map: (typeof levels)[number]['map']): Level => {
	const empty = emptied(map);
	const rows = map.rows.map((row) => [...row.replace(/[nyhjriawzktKpsMLdcBNebOQSmGf]/g, '.')]);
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

		it('can be stood beside: QA, Security and the flag', () => {
			const stood = (spot: { x: number; y: number }) =>
				floors.some((floor) => floor.col === spot.x / TILE && floor.row === spot.y / TILE + 1);
			const lost = [...level.people, level.flag].filter((spot) => !stood(spot));
			expect(lost.map(where)).toEqual([]);
		});

		it('has lines for everyone in it', () => {
			for (const person of level.people) expect(person.talk).not.toBeNull();
			for (const door of level.doors) expect(door.talk).not.toBeNull();
			expect(level.intro).not.toBeNull();
		});
	});

describe('1kups', () => {
	it('level 1 has one in plain sight and one hidden in a sticky note', () => {
		expect(level1.ups).toHaveLength(1);
		expect(level1.secrets.size).toBe(1);
	});
});

describe('level 2 only', () => {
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
				talk: { key: 'android', line: 0 },
			};
			const after = readOn(talking);
			expect(after.talk).toBeNull();
			expect(after.shots).toEqual([]);
			expect(first(after)?.mode).toBe('walk');
			expect(after.shield).toBe(RULES.grace);
		});

		it('a boss says its piece in a close-up, once he has landed; nobody else says anything', () => {
			const hall = arena(['.........', '.........', '.@...y.F.', '#########']);
			let play: Play = startPlay(hall);
			for (let step = 0; step < 60; step++) play = advance(play, none, hall);
			expect(play.talk).toBeNull();
			expect(play.say).toBeNull();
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

	it('has lava in level 2, and only in its backend', () => {
		const level2 = levels[1]?.level;
		if (!level2) throw new Error('level 2');
		expect(level2.lava.size).toBeGreaterThan(0);
		for (const col of level2.lava)
			expect(level2.zones.find((zone) => col * TILE < zone.to)?.theme).toBe('backend');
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

	it('is all in the frontend of level 2: one of each', () => {
		const level2 = levels[1]?.level;
		if (!level2) throw new Error('level 2');
		expect(level2.lifts.map((lift) => lift.kind).sort()).toEqual([
			'progress',
			'scroll',
			'slider',
			'spinner',
		]);
		for (const lift of level2.lifts)
			expect(level2.zones.find((zone) => lift.x < zone.to)?.theme).toBe('frontend');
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

	it('remembers which flags are on, and knows when all three are', () => {
		const [code, stack, island] = PLACES;
		if (!code || !stack || !island) throw new Error('three places');
		expect(flagsOn([])).toBe(0);
		const one = raised([], code.flag);
		expect(flagOn(one, code)).toBe(true);
		expect(flagOn(one, stack)).toBe(false);
		// Switching the same one on twice is still one flag.
		expect(raised(one, code.flag)).toBe(one);
		const two = raised(one, stack.flag);
		expect(flagsOn(two)).toBe(2);
		expect(allOn(two)).toBe(false);
		expect(allOn(raised(two, island.flag))).toBe(true);
	});

	it('takes only a list of names from storage', () => {
		expect(isFlags(['works-on-my-machine'])).toBe(true);
		expect(isFlags([])).toBe(true);
		// What an earlier draft stored: how many levels were open.
		expect(isFlags(2)).toBe(false);
		expect(isFlags([1])).toBe(false);
	});

	it('has a name and a line for every place', () => {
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

describe("Level 3's drawings, before anything uses them", () => {
	it('every row of a drawing is as wide as its first, in colours the palette has', () => {
		const drawings = { PRODUCT, MARKETING, SALES, LEGAL, DATA_TEAM, CARE, MANAGEMENT };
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

describe("Level 3's first two people: Product and Sales", () => {
	// A floor with a two-tile pit, a wall, and beyond it a pit too wide for anyone.
	const street = levelOf({
		id: 'street',
		rows: [
			'@..................F......',
			'..........................',
			'..........................',
			'..............#...........',
			'######..#######.....######',
		],
	});
	const floor = 3 * TILE;
	const on = (kind: 'product' | 'sales', col: number): Actor =>
		spawn({ kind, x: col * TILE, y: floor });
	/** Runs one of them for some seconds with the hero standing still at a column. */
	const run = (start: Actor, heroCol: number, seconds: number, rising = false) => {
		let actor = start;
		const shots: string[] = [];
		const hero = { x: heroCol * TILE + 8, y: floor + 8, rising };
		for (let step = 0; step < seconds * 60; step++) {
			const acted = act(actor, hero, street);
			actor = acted.actor;
			if (acted.shot) shots.push(acted.shot.kind);
		}
		return { actor, shots };
	};

	it('both stand on the floor, and are written as p and s', () => {
		const written = levelOf({ id: 'two', rows: ['@.p.s.F', '#######'] });
		expect(written.spawns.map((born) => born.kind)).toEqual(['product', 'sales']);
		expect(onFloor(on('product', 2), street)).toBe(true);
	});

	it('Product waits behind his door, pops up, lobs one ticket over, and goes back in', () => {
		const door = on('product', 3);
		expect(door.mode).toBe('hidden');
		const { actor, shots } = run(
			door,
			9,
			PACE.recruiterDown + PACE.recruiterMove + PACE.recruiterUp - 0.2,
		);
		expect(shots).toEqual(['ticket']);
		expect(actor.x).toBe(door.x);
		expect(run(door, 9, 9).shots.length).toBeGreaterThan(1);
	});

	it('a ticket is lobbed: it goes up, comes down, and lands about where he stood', () => {
		let lobbed: NonNullable<ReturnType<typeof act>['shot']> | null = null;
		let actor = on('product', 3);
		const hero = { x: 9 * TILE + 8, y: floor + 8 };
		for (let step = 0; step < 600 && !lobbed; step++) {
			const acted = act(actor, hero, street);
			actor = acted.actor;
			lobbed = acted.shot;
		}
		expect(lobbed?.vy).toBeLessThan(0);
		let shot = lobbed;
		let highest = Number.POSITIVE_INFINITY;
		let last = shot;
		while (shot) {
			highest = Math.min(highest, shot.y);
			last = shot;
			shot = fly(shot, street, hero);
		}
		expect(highest).toBeLessThan((lobbed?.y ?? 0) - 20);
		expect(Math.abs((last?.x ?? 0) - hero.x)).toBeLessThan(TILE);
	});

	it('one stomp is the end of the Product at that door', () => {
		expect(stomp({ ...on('product', 3), mode: 'up' }).mode).toBe('gone');
	});

	it('Sales jumps the pit he can clear', () => {
		const { actor } = run({ ...on('sales', 9), dir: -1 }, 30, 1.2);
		expect(actor.mode).not.toBe('gone');
		expect(actor.x).toBeLessThan(6 * TILE);
	});

	it('Sales turns round at a wall, and at a pit too wide for him', () => {
		const atWall = run({ ...on('sales', 12), dir: 1 }, 30, 0.6);
		expect(atWall.actor.dir).toBe(-1);
		const atPit = run({ ...on('sales', 22), dir: -1 }, 30, 2);
		expect(atPit.actor.mode).not.toBe('gone');
		expect(atPit.actor.x).toBeGreaterThan(19 * TILE);
	});

	it('Sales throws contracts at a hero who is near, and one stomp is the end of him', () => {
		const { shots } = run({ ...on('sales', 9), cool: 0 }, 10, 0.2);
		expect(shots).toContain('contract');
		expect(stomp(on('sales', 9)).mode).toBe('gone');
	});

	it('both have a name and something to say', () => {
		for (const kind of ['product', 'sales'] as const) {
			expect(copy.superGame.names[kind]).toBeTruthy();
			expect(copy.superGame.talk[kind].lines.length).toBeGreaterThan(0);
		}
	});
});

describe("Level 3's other four: Marketing, Legal, the data team, customer care", () => {
	const square = levelOf({
		id: 'square',
		rows: [
			'@..................F',
			'....................',
			'....................',
			'####################',
		],
	});
	const floor = 2 * TILE;
	type Four = 'marketing' | 'legal' | 'data' | 'care';
	const on = (kind: Four, col: number): Actor => ({
		...spawn({ kind, x: col * TILE, y: floor }),
		cool: 0,
	});
	const heroAtCol = (col: number) => ({ x: col * TILE + 8, y: floor + 8 });
	/** Everything one of them does in some seconds, with the hero standing still. */
	const watch = (start: Actor, heroCol: number, seconds: number) => {
		let actor = start;
		const shots: NonNullable<ReturnType<typeof act>['shot']>[] = [];
		const born: Actor[] = [];
		for (let step = 0; step < seconds * 60; step++) {
			const acted = act(actor, heroAtCol(heroCol), square);
			actor = acted.actor;
			if (acted.shot) shots.push(acted.shot);
			if (acted.born) born.push(acted.born);
		}
		return { actor, shots, born };
	};

	it('they are written as M, L, d and c', () => {
		const written = levelOf({ id: 'four', rows: ['@.M.L.d.c.F', '###########'] });
		expect(written.spawns.map((one) => one.kind)).toEqual(['marketing', 'legal', 'data', 'care']);
	});

	it('Marketing flies in a loop and sends a different buzzword each time, never upwards', () => {
		const up = { ...on('marketing', 10), y: 0, home: { x: 10 * TILE, y: 0 } };
		const { actor, shots } = watch(up, 4, 6);
		expect(Math.abs(actor.x - 10 * TILE)).toBeLessThanOrEqual(PACE.marketingDrift);
		expect(shots.length).toBeGreaterThanOrEqual(2);
		expect(shots.every((shot) => shot.kind === 'buzz' && shot.vy >= 0 && shot.vx < 0)).toBe(true);
		// With the hero above her, she holds her fire.
		expect(watch(on('marketing', 10), 4, 6).shots.every((shot) => shot.vy >= 0)).toBe(true);
		expect(new Set(shots.map((shot) => shot.word)).size).toBe(shots.length);
		expect(copy.superGame.buzzwords.length).toBeGreaterThan(3);
	});

	it('Marketing says nothing to a hero who is far away', () => {
		expect(watch(on('marketing', 18), 1, 3).shots).toEqual([]);
	});

	it("Legal's contract rolls out towards him along the floor, lies there, and rolls back", () => {
		const legal = on('legal', 10);
		const at = (seconds: number) => contractOf(watch(legal, 4, seconds).actor);
		expect(at(0.1)?.width ?? 0).toBeLessThan(PACE.legalReach / 2);
		const out = at(PACE.legalRoll + 0.2);
		expect(out?.width).toBe(PACE.legalReach);
		expect(out?.x).toBe(10 * TILE - PACE.legalReach);
		expect((out?.y ?? 0) + (out?.height ?? 0)).toBe(floor + TILE);
		expect(at(PACE.legalRoll * 2 + PACE.legalLie + 0.3)).toBeNull();
		expect(contractOf({ ...legal, mode: 'gone' })).toBeNull();
	});

	it('the contract hurts whoever stands in it, and not whoever jumps it', () => {
		const room = levelOf({
			id: 'room',
			rows: ['@.........F', '...........', '....L......', '###########'],
		});
		const legal = {
			...spawn({ kind: 'legal', x: 4 * TILE, y: 2 * TILE }),
			clock: PACE.legalRoll,
			dir: -1 as const,
		};
		const standing = heroAt(2 * TILE, 2 * TILE + TILE - BOX.height);
		const base = {
			...startPlay(room),
			actors: [legal],
			talk: null,
			met: new Set<never>(['legal' as never]),
		};
		const caught = advance({ ...base, hero: { ...standing, grounded: true } }, none, room);
		expect(caught.state).toBe('fell');
		const above = advance({ ...base, hero: { ...standing, y: standing.y - 24 } }, none, room);
		expect(above.state).toBe('playing');
	});

	it('the data team walks as one, three wide, and throws dashboards', () => {
		const { actor, shots } = watch(on('data', 10), 8, 1);
		expect(actor.x).not.toBe(10 * TILE);
		expect(bodyOf(actor).width).toBeGreaterThan(TILE);
		expect(shots[0]?.kind).toBe('dashboard');
		expect(stomp(actor).mode).toBe('gone');
	});

	it('customer care escalates issues, which walk at him and close themselves', () => {
		const { actor, born } = watch(on('care', 10), 4, 7);
		expect(actor.x).toBe(10 * TILE);
		expect(born.length).toBeGreaterThanOrEqual(2);
		const issue = born[0] as Actor;
		expect(issue.kind).toBe('issue');
		expect(issue.dir).toBe(-1);
		let walking = issue;
		for (let step = 0; step < 60; step++) walking = act(walking, heroAtCol(4), square).actor;
		expect(walking.x).toBeLessThan(issue.x);
		for (let step = 0; step < PACE.issueLife * 60; step++)
			walking = act(walking, heroAtCol(4), square).actor;
		expect(walking.mode).toBe('gone');
		expect(stomp(issue).mode).toBe('gone');
	});

	it('stomped, customer care escalates nothing more', () => {
		expect(watch(stomp(on('care', 10)), 4, 7).born).toEqual([]);
	});

	it('all four have a name and something to say', () => {
		for (const kind of ['marketing', 'legal', 'data', 'care'] as const) {
			expect(copy.superGame.names[kind]).toBeTruthy();
			expect(copy.superGame.talk[kind].lines.length).toBeGreaterThan(0);
		}
	});
});

describe("Level 3's two bosses: Management and the Negative Architect", () => {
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
	const boss = (kind: 'mgmt' | 'nega', col = 12): Actor => spawn({ kind, x: col * TILE, y: floor });
	const heroAtX = (x: number, air = false) => ({ x, y: floor + 8, air, rising: false });
	/** Everything a boss does in some seconds, with the hero standing still at `x`. */
	const watch = (start: Actor, x: number, seconds: number, air = false) => {
		let actor = start;
		const shots: string[] = [];
		for (let step = 0; step < seconds * 60; step++) {
			const acted = act(actor, heroAtX(x, air), hall);
			actor = acted.actor;
			if (acted.shot) shots.push(acted.shot.kind);
		}
		return { actor, shots };
	};

	it('both are bosses, written as B and N, asleep until he comes', () => {
		const written = levelOf({ id: 'two', rows: ['@.....F', '..B.N..', '#######'] });
		expect(written.spawns.map((one) => one.kind)).toEqual(['mgmt', 'nega']);
		for (const kind of ['mgmt', 'nega'] as const) {
			expect(isBoss(boss(kind))).toBe(true);
			expect(watch(boss(kind), 0, 2).actor.mode).toBe('wait');
		}
	});

	it('Management does the same round every time: a run to one end, hops all the way back, a call', () => {
		const stood = boss('mgmt');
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
		const calling: Actor = { ...boss('mgmt'), mode: 'pending', clock: 0 };
		const after = watch(calling, 8 * TILE, 1).actor;
		expect(after.x).toBe(calling.x);
		expect(after.mode).toBe('pending');
		expect(stomp(after).stomps).toBe(1);
		expect(copy.superGame.outOfOffice).toBe('On a call');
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

	it('a stomp counts only while he is out of office, and the fifth makes him give in', () => {
		const awake = { ...boss('mgmt'), mode: 'throw' as const };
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

	it('the Negative Architect stands where he would be on the other side of the middle', () => {
		const middle = 12 * TILE + TILE / 2;
		const left = watch(boss('nega'), middle - 60, 3).actor;
		expect(left.x + TILE / 2).toBeCloseTo(middle + 60, 0);
		const right = watch(left, middle + 30, 3).actor;
		expect(right.x + TILE / 2).toBeCloseTo(middle - 30, 0);
	});

	it('he ducks while the hero is in the air, stays where he is, and asks nothing', () => {
		const awake = watch(boss('nega'), 9 * TILE, 2).actor;
		const ducked = watch(awake, 14 * TILE, 3, true);
		expect(ducked.actor.mode).toBe('fire');
		expect(ducked.actor.x).toBe(awake.x);
		expect(ducked.shots).toEqual([]);
	});

	it('he asks questions, and three stomps are the end of him', () => {
		expect(watch(boss('nega'), 9 * TILE, 5).shots).toContain('question');
		let hit = stomp({ ...boss('nega'), mode: 'walk' });
		expect([hit.stomps, hit.mode]).toEqual([1, 'walk']);
		hit = stomp(stomp(hit));
		expect(hit.mode).toBe('gone');
	});

	it('a change of position follows him, and can be jumped on', () => {
		const shot = { kind: 'reorg' as const, x: 100, y: 20, vx: 0, vy: 0, age: 0 };
		const next = fly(shot, hall, { x: 20, y: 40 });
		expect(next && next.x < 100 && next.y > 20).toBe(true);
	});

	it('the flag stays off while a boss is unbeaten, and a death sends the boss back to sleep', () => {
		const end = levelOf({
			id: 'end',
			rows: ['@.........', '..........', '.......F..', '##########'],
		});
		const atFlag = { ...heroAt(end.flag.x, end.flag.y + TILE - BOX.height), grounded: true };
		const angry: Actor = {
			...spawn({ kind: 'nega', x: 2 * TILE, y: 2 * TILE }),
			mode: 'walk',
			stomps: 2,
			cool: 9,
		};
		const base: Play = { ...startPlay(end), hero: atFlag, met: new Set(['nega' as const]) };
		expect(advance({ ...base, actors: [angry] }, none, end).state).toBe('playing');
		expect(advance({ ...base, actors: [{ ...angry, mode: 'gone' }] }, none, end).state).toBe('won');
		const back = resume({ ...base, actors: [angry], state: 'fell', gone: 5 });
		expect([back.actors[0]?.mode, back.actors[0]?.stomps]).toEqual(['wait', 2]);
	});

	it('the last stomp on each has a last word', () => {
		for (const [kind, last] of [
			['mgmt', 'mgmtDone'],
			['nega', 'negaDone'],
		] as const) {
			const room = levelOf({
				id: 'room',
				rows: ['@.........F', '...........', '...........', '...........', '###########'],
			});
			const almost: Actor = {
				...spawn({ kind, x: 5 * TILE, y: 3 * TILE }),
				mode: kind === 'mgmt' ? 'pending' : 'walk',
				stomps: (kind === 'mgmt' ? PACE.mgmtStomps : PACE.negaStomps) - 1,
				cool: 9,
			};
			const body = bodyOf(almost);
			const above = {
				...heroAt(almost.x + body.dx + 2, almost.y + body.dy - BOX.height - 1),
				vy: 120,
				grounded: false,
			};
			let play: Play = { ...startPlay(room), hero: above, actors: [almost], met: new Set([kind]) };
			for (let step = 0; step < 10 && !play.talk; step++) play = advance(play, none, room);
			expect(play.talk?.key).toBe(last);
			expect(copy.superGame.talk[last].lines.length).toBeGreaterThan(0);
		}
	});
});

describe('Level 3, whole: Deploy on Friday', () => {
	it('is the tallest level, and has everyone and everything the plan asked for', () => {
		expect(level3.rows).toBeGreaterThan(level1.rows + 10);
		const kinds = new Set(level3.spawns.map((one) => one.kind));
		for (const kind of ['sales', 'marketing', 'legal', 'data', 'care', 'mgmt', 'nega'] as const)
			expect(kinds.has(kind), kind).toBe(true);
		const lifts = new Set(level3.lifts.map((lift) => lift.kind));
		expect(lifts.has('slider')).toBe(true);
		expect(lifts.has('progress')).toBe(true);
		expect(level3.fires.length).toBeGreaterThan(3);
		expect(level3.people.filter((person) => person.who === 'bouncer').length).toBe(1);
		// Management, then the Negative Architect, then the button: in that order, at the top.
		const at = (kind: string) => level3.spawns.find((one) => one.kind === kind)?.x ?? 0;
		expect(at('mgmt')).toBeLessThan(at('nega'));
		expect(at('nega')).toBeLessThan(level3.flag.x);
		expect(level3.flag.y).toBeLessThan(level3.start.y - 10 * TILE);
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

	it('the bouncer says nothing and saves nothing: he is just there', () => {
		const room = levelOf({
			id: 'room',
			says: { bouncer: ['bouncer'] },
			rows: ['@.........F', '...........', '....G......', '###########'],
		});
		const bouncer = room.people[0] as { x: number; y: number };
		const beside = { ...heroAt(bouncer.x, bouncer.y + TILE - BOX.height), grounded: true };
		const met = advance({ ...startPlay(room), hero: beside }, none, room);
		expect(met.say).toBeNull();
		expect(met.talk).toBeNull();
		expect(met.saved).toEqual(room.start);
		expect(met.sudo).toBe(0);
	});

	it('the CTO hands out every assignment, and has the last two cards of the story', () => {
		for (const key of ['intro1', 'intro2', 'intro3'] as const)
			expect(copy.superGame.talk[key].face).toBe('cto');
		expect(copy.superGame.story.boss).toBe(copy.superGame.names.cto);
	});
});

describe('The frontend lead and the backend lead', () => {
	const road = levelOf({
		id: 'road',
		rows: [
			'@........................F',
			'..........................',
			'..........................',
			'######..##################',
		],
	});
	const floor = 2 * TILE;
	const lead = (kind: 'felead' | 'belead'): Actor => spawn({ kind, x: 2 * TILE, y: floor });
	const follow = (start: Actor, heroCol: number, seconds: number) => {
		let actor = start;
		for (let step = 0; step < seconds * 60; step++)
			actor = act(actor, { x: heroCol * TILE + 8, y: floor + 8 }, road).actor;
		return actor;
	};

	it('are written as e and b, and follow him across a pit, one behind the other', () => {
		const written = levelOf({ id: 'two', rows: ['@.e.b.F', '#######'] });
		expect(written.spawns.map((one) => one.kind)).toEqual(['felead', 'belead']);
		const fe = follow(lead('felead'), 14, 5);
		const be = follow(lead('belead'), 14, 5);
		expect(Math.abs(fe.x - 14 * TILE)).toBeLessThan(TILE * 2);
		expect(Math.abs(be.x - 14 * TILE)).toBeGreaterThan(Math.abs(fe.x - 14 * TILE));
	});

	it('left far behind, they turn up beside him again, and are never gone', () => {
		const back = follow(lead('felead'), 24, 0.2);
		expect(Math.abs(back.x - 24 * TILE)).toBeLessThan(TILE * 3);
		expect(follow(lead('belead'), 24, 8).mode).not.toBe('gone');
	});

	it('nothing he does lands on them, and they have things to say', () => {
		for (const kind of ['felead', 'belead'] as const) {
			expect(stomp(lead(kind))).toEqual(lead(kind));
			expect(copy.superGame.names[kind]).toBeTruthy();
			expect(copy.superGame.leads[kind].length).toBeGreaterThan(3);
			// A bubble is as wide as its words: none wider than half the screen.
			for (const line of copy.superGame.leads[kind]) expect(widthOf(line)).toBeLessThan(150);
		}
		expect(
			level3.spawns.filter((one) => one.kind === 'felead' || one.kind === 'belead').length,
		).toBe(2);
	});
});

describe('The Gira board, and who gets a close-up', () => {
	const run = (play: Play, input: Input, seconds: number) => {
		let next = play;
		for (let step = 0; step < seconds * 60 && next.state === 'playing'; step++)
			next = advance(next, input, level3);
		return next;
	};

	it('comes on behind him in level 3 only, and catches whoever stands still', () => {
		expect(startPlay(level1).board).toBeNull();
		const start = { ...startPlay(level3), talk: null };
		// It is in the picture from the first moment, and holds still while he takes it in.
		expect(start.board).toBe(level3.start.x - CHASE.near);
		expect(run({ ...start, actors: [] }, none, CHASE.hold - 0.2).board).toBe(start.board);
		const waited = run({ ...start, actors: [] }, none, CHASE.hold + CHASE.near / CHASE.pace + 1);
		expect(waited.state).toBe('fell');
	});

	it('is never far behind, comes back behind him after a death, and stops for the first boss', () => {
		const start = { ...startPlay(level3), actors: [], talk: null };
		const far = { ...start, hero: { ...start.hero, x: 60 * TILE, y: start.hero.y } };
		expect(advance(far, none, level3).board).toBeGreaterThanOrEqual(60 * TILE - CHASE.far);
		const back = resume({
			...start,
			state: 'fell',
			gone: 5,
			board: 900,
			saved: { x: 500, y: start.hero.y },
		});
		expect(Math.abs((back.board ?? 0) - (500 - CHASE.lead))).toBeLessThan(TILE);
		const stop = boardStop(level3);
		const boss = level3.spawns.find((one) => one.kind === 'mgmt');
		expect(stop).toBeLessThan(boss?.x ?? 0);
		const atTop = {
			...start,
			board: stop - 1,
			hero: { ...start.hero, x: stop + 100, y: level3.flag.y },
		};
		expect(run({ ...atTop, time: 99 }, none, 2).board).toBe(stop);
	});

	it('in every level, nobody stands within seven tiles of QA or Security', () => {
		for (const { level, map } of levels)
			for (const person of level.people) {
				if (person.who !== 'qa' && person.who !== 'security') continue;
				const near = level.spawns.filter(
					(one) =>
						one.kind !== 'felead' &&
						one.kind !== 'belead' &&
						Math.abs(one.x - person.x) < 7 * TILE &&
						Math.abs(one.y - person.y) < 2 * TILE,
				);
				expect(
					near.map((one) => one.kind),
					`${map.id}, ${person.who} at column ${person.x / TILE}`,
				).toEqual([]);
			}
	});

	it('only the CTO, QA, Security and the bosses stop the game to talk', () => {
		const start = startPlay(level3);
		expect(start.talk?.key).toBe('intro3');
		expect(start.say).toBeNull();
		expect(SAY).toBeGreaterThan(2);
	});
});

describe('Who he talks to, and how it is shown', () => {
	it('in level 3 the CTO is followed by Product, with the tickets', () => {
		let play = startPlay(level3);
		expect(play.talk?.key).toBe('intro3');
		for (let line = 0; line < copy.superGame.talk.intro3.lines.length; line++) play = readOn(play);
		expect(play.talk).toEqual({ key: 'pilot3', line: 0 });
		for (let line = 0; line < copy.superGame.talk.pilot3.lines.length; line++) play = readOn(play);
		expect(play.talk).toBeNull();
	});

	it('level 3 has four QAs: none half-way up the tower', () => {
		expect(level3.people.filter((person) => person.who === 'qa').length).toBe(4);
	});
});

describe("A boss's chamber", () => {
	const hall = levelOf({
		id: 'hall',
		rows: [
			'@...............................................F',
			'.................................................',
			'........................N........................',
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
		expect(play.talk).toEqual({ key: 'nega', line: 0 });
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
