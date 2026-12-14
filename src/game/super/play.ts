// One go at a level: the hero, the enemies, what he has collected, and how it ends.
// See docs/adr/0018-game-super-ale.md
import { copy } from '../../content/copy';
import {
	type Actor,
	act,
	beaten,
	bodyOf,
	CHAMBER,
	calmed,
	chamberOf,
	contractOf,
	fly,
	isBoss,
	PACE,
	type Shot,
	solidNow,
	spawn,
	split,
	stomp,
	takes,
} from './actors';
import { BOX, DT, type Hero, heightOf, heroAt, type Input, move, TALL } from './hero';
import {
	indexOf,
	type Kind,
	type Level,
	type Spot,
	type TalkKey,
	TILE,
	tileAt,
	zoneAt,
} from './level';
import { platformsAt, ride } from './lifts';

/** Lives are LinkedIn connections: he starts with 3,000, and each death or 1kup is worth 1,000. */
export const CONNECTIONS = { start: 3000, step: 1000 } as const;

/** Seconds. */
export const RULES = {
	/** How long he stays down at the very least: a key held as he died must not skip the reason. */
	respawn: 0.8,
	/** Nothing can hurt him for this long after a hit, or after coming back. */
	shield: 1.5,
	/**
	 * Nothing can hurt him for this long after a conversation ends: time to look, not to walk
	 * through whoever was talking.
	 */
	grace: 0.5,
	/** How long sudo lasts: nothing hurts him, and whatever he touches is gone. */
	sudo: 5,
	/** How hard he bounces off a stomped enemy, in px/s. */
	bounce: 230,
	/** How long a 1kup that jumped out of a sticky note stays in the air. */
	pop: 0.8,
	/** How far into lava his feet can dip before it has him, in pixels. */
	lavaDip: 5,
} as const;

/** What the enemies outside a boss's arena throw: none of it flies while the boss is awake. */
const OUTSIDE: ReadonlySet<Shot['kind']> = new Set([
	'bug',
	'offer',
	'event',
	'laser',
	'ticket',
	'contract',
	'buzz',
]);

/** What a boss says as it wakes, which is the moment he steps into its chamber. */
const FIRST_WORDS: Partial<Record<Kind, TalkKey>> = { ai: 'ai', k8s: 'k8s', mgmt: 'mgmt' };

/** What a boss says when the last stomp lands, if anything. */
const LAST_WORDS: Partial<Record<Kind, TalkKey>> = {
	ai: 'aiDone',
	k8s: 'k8sDone',
	mgmt: 'mgmtDone',
};

/** The Deploy button's solid part, from its tile's left edge and floor. */
const BUTTON = { dx: -4, width: 24, height: 20 } as const;

/** Who saves his place when talked to: he comes back beside them after a death. */
const SAVES: ReadonlySet<string> = new Set(['qa', 'devops', 'prompter']);

/**
 * How high a fire burns at a time, 0 to 1: it grows for `rise`, burns for `high`, dies down for
 * `rise` again and is out for `low`. Each one keeps its own time, by where it stands, so a row of
 * them is not a wall.
 */
export const FIRE = { rise: 0.4, high: 1.2, low: 1.6 } as const;
export function burning(fire: Spot, time: number): number {
	const round = FIRE.rise * 2 + FIRE.high + FIRE.low;
	const at = (time + (fire.x / TILE) * 0.37) % round;
	if (at < FIRE.rise) return at / FIRE.rise;
	if (at < FIRE.rise + FIRE.high) return 1;
	if (at < FIRE.rise * 2 + FIRE.high) return 1 - (at - FIRE.rise - FIRE.high) / FIRE.rise;
	return 0;
}

/**
 * The Gira board: carried along from the left by Product's aeroplane, at `pace`, so that nobody
 * goes back or stands about (owner). It is there only on Product's floor (`chase` in the level):
 * as he steps out of the lift it is in the picture, `near` behind him, and holds still for `hold`
 * so that he sees it before it moves. It is never more than `far` behind, and it stops `short` of
 * Product himself, for good: nobody is rushed through a conversation.
 */
export const CHASE = { pace: 56, far: 380, short: 190, near: 56, hold: 2.5 } as const;

/** Where the board stops: short of Product, or at the end of its floor. */
export const boardStop = (level: Level): number => {
	const zone = level.chase;
	if (!zone) return Number.POSITIVE_INFINITY;
	const product = level.people.find(
		(person) => person.who === 'product' && person.x >= zone.from && person.x < zone.to,
	);
	return product ? product.x - CHASE.short : zone.to;
};

/** Things worth a line of commentary on screen (the lines are dealt in copy.ts). */
export type Remark = 'stomp' | 'hurt' | 'coffee' | 'sudo' | 'up' | 'saved' | 'fee' | 'boss';

export interface Play {
	hero: Hero;
	/**
	 * `fell`: dead, until the player says go on (`resume`). `won`: the level is over.
	 * `over`: no connections left.
	 */
	state: 'playing' | 'fell' | 'won' | 'over';
	/** Seconds played. The clock stops for a dialogue, and while he is dead. */
	time: number;
	/** Seconds since he died, while `fell`. He stays down until `resume`. */
	gone: number;
	connections: number;
	/** Story points taken off him: iOS's cut. */
	lost: number;
	/** Story points picked up, by their place in the level's list. */
	taken: ReadonlySet<number>;
	/** 1kups picked up, by their place in the level's list. */
	ups: ReadonlySet<number>;
	/** Moka pots picked up, by their place in the level's list. */
	mokas: ReadonlySet<number>;
	/** Sticky notes ticked, by tile index. */
	done: ReadonlySet<number>;
	actors: readonly Actor[];
	shots: readonly Shot[];
	/**
	 * Where he comes back after dying: the start, then wherever it was last saved. QA, the DevOps
	 * guy and the prompt engineer save it, and so does coming out of a pipeline or a lift.
	 */
	saved: Spot;
	/** People already talked to (by their place in the level's list) and bosses that have spoken. */
	met: ReadonlySet<number | Kind>;
	/**
	 * The dialogue on screen, and which of its lines. The game waits while there is one. Only the
	 * CTO at the start of a level, QA, Security and the bosses get one: a close-up stops the game,
	 * and the owner found it stopped it too often.
	 */
	talk: { key: TalkKey; line: number } | null;
	/**
	 * How far the Gira board has come, in level pixels: its right edge. Left of it, he is caught.
	 * `null` wherever there is none. `boardAge`: seconds since it came into the picture.
	 */
	board: number | null;
	boardAge: number;
	/** Seconds of protection left after a hit. */
	shield: number;
	/** Seconds of sudo left. */
	sudo: number;
	/** A 1kup that has just jumped out of a sticky note: where the note is, and for how long. */
	popped: (Spot & { age: number }) | null;
	/** The latest thing worth a remark; `count` goes up each time, so the same one can repeat. */
	remark: { what: Remark; count: number } | null;
	/** How far down the level the top of the picture is: the camera, up and down. */
	look: number;
}

/** Where the camera would settle with the hero standing where he is: his feet low in the picture. */
export const lookFor = (level: Level, hero: Hero) =>
	Math.min(Math.max(hero.y + heightOf(hero) - LOOK.feet, 0), level.height - LOOK.view);

/**
 * The camera, up and down. It settles on him when he stands on something, at `pace`; in the air
 * it only moves to keep him inside the picture, `edge` from its top and bottom.
 */
const LOOK = { view: 200, feet: 152, pace: 140, edge: 28 } as const;

function looked(look: number, hero: Hero, level: Level): number {
	const max = level.height - LOOK.view;
	const feet = hero.y + heightOf(hero);
	let next = look;
	if (hero.grounded) {
		const target = lookFor(level, hero);
		next =
			look < target
				? Math.min(look + LOOK.pace * DT, target)
				: Math.max(look - LOOK.pace * DT, target);
	}
	if (hero.y < next + LOOK.edge) next = hero.y - LOOK.edge;
	if (feet > next + LOOK.view - LOOK.edge) next = feet - LOOK.view + LOOK.edge;
	return Math.min(Math.max(next, 0), max);
}

/** A fresh go at a level. Connections carry over from the level before. */
export const startPlay = (level: Level, connections: number = CONNECTIONS.start): Play => ({
	hero: heroAt(level.start.x, level.start.y),
	state: 'playing',
	time: 0,
	gone: 0,
	connections,
	lost: 0,
	taken: new Set(),
	ups: new Set(),
	mokas: new Set(),
	done: new Set(),
	actors: level.spawns.map(spawn),
	shots: [],
	saved: level.start,
	met: new Set(),
	// The CTO hands over the assignment: a moment that is allowed to stop the game.
	talk: level.intro ? { key: level.intro, line: 0 } : null,
	board: null,
	boardAge: 0,
	shield: 0,
	sudo: 0,
	popped: null,
	remark: null,
	look: lookFor(level, heroAt(level.start.x, level.start.y)),
});

/** Story points so far: one per coin, one per note ticked, less whatever was taken off him. */
export const score = (play: Play) => Math.max(play.taken.size + play.done.size - play.lost, 0);

/** Every story point the level has to give. */
export const total = (level: Level) =>
	level.points.length + level.tiles.filter((tile) => tile === 'note').length;

const overlaps = (hero: Hero, x: number, y: number, width: number, height: number) =>
	hero.x < x + width &&
	hero.x + BOX.width > x &&
	hero.y < y + height &&
	hero.y + heightOf(hero) > y;

/** Touching the thing drawn in the tile at `spot`. */
const touches = (hero: Hero, spot: Spot) => overlaps(hero, spot.x + 3, spot.y + 2, 10, 14);

/** The ones in `spots` he is touching and has not picked up yet, added to `had`. */
const pickUp = (hero: Hero, spots: readonly Spot[], had: ReadonlySet<number>) => {
	let has = had;
	spots.forEach((spot, index) => {
		if (!has.has(index) && touches(hero, spot)) has = new Set(has).add(index);
	});
	return has;
};

const remarked = (play: Play, what: Remark): Play['remark'] => ({
	what,
	count: (play.remark?.count ?? 0) + 1,
});

/** A Junior grows eight pixels up; a Senior shrinks back down onto his feet. */
const resized = (hero: Hero, tall: boolean): Hero =>
	hero.tall === tall
		? hero
		: { ...hero, tall, y: hero.y + (tall ? BOX.height - TALL : TALL - BOX.height) };

/** Dead: a thousand connections gone, and a moment before he comes back. */
const died = (play: Play): Play => ({
	...play,
	state: 'fell',
	gone: 0,
	shots: [],
	sudo: 0,
	connections: Math.max(play.connections - CONNECTIONS.step, 0),
});

/** Hit by an enemy, a bug or a job offer: a Senior becomes a Junior, a Junior dies. */
const hurt = (play: Play): Play => {
	if (play.shield > 0 || play.sudo > 0) return play;
	if (!play.hero.tall) return died(play);
	return {
		...play,
		hero: resized(play.hero, false),
		shield: RULES.shield,
		remark: remarked(play, 'hurt'),
	};
};

/** The way down he is standing on, if any: both feet on the pipeline it is written over. */
const doorUnder = (hero: Hero, level: Level) =>
	level.doors.find(
		(door) =>
			hero.y + heightOf(hero) === door.y + TILE &&
			hero.x >= door.x - 2 &&
			hero.x + BOX.width <= door.x + TILE * 2 + 2,
	);

/** Whether a boss still stands between the hero and the pipelines of the stretch he is in. */
export const guarded = (play: Play, level: Level): boolean => {
	const here = zoneAt(level, play.hero.x);
	return play.actors.some(
		(actor) => isBoss(actor) && !beaten(actor) && zoneAt(level, actor.x) === here,
	);
};

/** Whether he has been down long enough to carry on. */
export const canResume = (play: Play) => play.state === 'fell' && play.gone >= RULES.respawn;

/**
 * Carrying on after a death, when the player says so: back at the last saved place with what he
 * had, as a Junior, safe for a moment. With no connections left, it is over.
 */
export function resume(play: Play): Play {
	if (!canResume(play)) return play;
	if (play.connections <= 0) return { ...play, state: 'over' };
	const hero = heroAt(play.saved.x, play.saved.y);
	// A boss he died fighting goes back to sleep where it started, with the stomps it has taken:
	// he comes back outside its arena, and the fight starts again when he walks in.
	const actors = play.actors.flatMap((actor): Actor[] => {
		if (actor.kind === 'whale' || actor.kind === 'agent') return [];
		if (!isBoss(actor) || beaten(actor)) return [actor];
		const size = actor.kind === 'k8s' ? actor.size : 0;
		return [{ ...spawn({ kind: actor.kind, ...actor.home }), stomps: actor.stomps, size }];
	});
	// The board starts again too: if he comes back on its floor, it is behind him as at first.
	return {
		...play,
		state: 'playing',
		hero,
		actors,
		board: null,
		boardAge: 0,
		shield: RULES.shield,
	};
}

/** The dialogue's next line, or the game again after its last one. */
export function readOn(play: Play): Play {
	if (!play.talk) return play;
	const line = play.talk.line + 1;
	const more = line < copy.superGame.talk[play.talk.key].lines.length;
	if (more) return { ...play, talk: { ...play.talk, line } };
	// Some are followed by another: Kubernetes's last word, and then Legal's.
	const said = copy.superGame.talk[play.talk.key];
	if ('next' in said) return { ...play, talk: { key: said.next, line: 0 } };
	// Closing it. The press must not also make him jump; and since the conversation took his eyes
	// off the level, he gets a moment: nothing in the air, nobody mid-attack, nothing can hurt him.
	return {
		...play,
		talk: null,
		hero: { ...play.hero, jumpHeld: true },
		shots: [],
		actors: play.actors.map(calmed),
		shield: Math.max(play.shield, RULES.grace),
	};
}

/** The line before, if there is one. */
export function readBack(play: Play): Play {
	if (!play.talk || play.talk.line === 0) return play;
	return { ...play, talk: { ...play.talk, line: play.talk.line - 1 } };
}

export function advance(before: Play, input: Input, level: Level): Play {
	if (before.state === 'won' || before.state === 'over') return before;
	const play = before;

	// A dialogue holds everything still, until it is read to its end (`readOn`).
	if (play.talk) return play;

	// Dead: nothing moves and the clock stops, until the player carries on (`resume`).
	if (play.state === 'fell') return { ...play, gone: play.gone + DT };
	const time = play.time + DT;

	const moved = move(play.hero, input, level);
	// What moves under him: he lands on it, and goes where it goes.
	let hero =
		level.lifts.length > 0
			? ride(moved.hero, play.hero, platformsAt(level, play.time), platformsAt(level, time))
			: moved.hero;
	// In a boss's chamber with the boss awake, he stays in: its sides are walls until it is beaten.
	const keeper = play.actors.find(
		(actor) =>
			isBoss(actor) &&
			actor.mode !== 'wait' &&
			!beaten(actor) &&
			Math.abs(play.hero.x + BOX.width / 2 - chamberOf(actor)) <= CHAMBER + TILE,
	);
	if (keeper) {
		const from = chamberOf(keeper) - CHAMBER;
		const to = chamberOf(keeper) + CHAMBER - BOX.width;
		if (hero.x < from || hero.x > to)
			hero = { ...hero, x: Math.min(Math.max(hero.x, from), to), vx: 0 };
	}
	// Down a pipeline: standing on one that leads somewhere, and pressing down.
	// Not past a boss, though: while it stands, the pipelines and lifts in its stretch stay shut.
	const door =
		input.down && hero.grounded && !guarded(play, level) ? doorUnder(hero, level) : undefined;
	if (door) {
		const out = heroAt(door.to.x + TILE / 2, door.to.y, hero.tall);
		return {
			...play,
			time,
			hero: out,
			look: lookFor(level, out),
			saved: { x: door.to.x + TILE / 2, y: door.to.y },
			shots: [],
			talk: null,
		};
	}
	let { done, met, saved, remark, sudo } = play;
	let talk: Play['talk'] = null;
	// The 1kup out of a note hangs in the air for a moment, then it is gone.
	let popped =
		play.popped && play.popped.age < RULES.pop
			? { ...play.popped, age: play.popped.age + DT }
			: null;
	if (moved.bumped && tileAt(level, moved.bumped.col, moved.bumped.row) === 'note') {
		const index = indexOf(level, moved.bumped.col, moved.bumped.row);
		if (!done.has(index)) {
			done = new Set(done).add(index);
			// Some notes have a 1kup hidden in them: it jumps out, and it is his.
			if (level.secrets.has(index))
				popped = { x: moved.bumped.col * TILE, y: moved.bumped.row * TILE, age: 0 };
		}
	}
	const found = popped !== null && popped.age === 0 ? 1 : 0;
	const taken = pickUp(hero, level.points, play.taken);
	const ups = pickUp(hero, level.ups, play.ups);
	const mokas = pickUp(hero, level.mokas, play.mokas);
	const gained = ups.size - play.ups.size + found;
	const connections = play.connections + gained * CONNECTIONS.step;
	if (gained > 0) remark = remarked({ ...play, remark }, 'up');
	if (mokas.size > play.mokas.size) {
		hero = resized(hero, true);
		remark = remarked({ ...play, remark }, 'coffee');
	}

	// Whoever he walks up to, once each.
	level.people.forEach((person, index) => {
		if (met.has(index) || !touches(hero, person)) return;
		met = new Set(met).add(index);
		// Everyone he walks up to has something to say, in the meeting room: they all stand where
		// no enemy is near.
		if (person.talk) talk = { key: person.talk, line: 0 };
		// QA saves his place, and so do the DevOps guy and the prompt engineer, right before what he
		// has to fight. Security hands over sudo. The rest only talk.
		if (SAVES.has(person.who)) {
			saved = person;
			remark = remarked({ ...play, remark }, 'saved');
		} else if (person.who === 'security') {
			sudo = RULES.sudo;
			remark = remarked({ ...play, remark }, 'sudo');
		}
	});

	// The enemies: each takes its step.
	const middle = {
		x: hero.x + BOX.width / 2,
		y: hero.y + heightOf(hero) / 2,
	};
	// While a boss is awake the fight is between the two of them: nobody else shoots into it, and
	// what the others had in the air is gone.
	const fight = play.actors.some(
		(actor) => isBoss(actor) && actor.mode !== 'wait' && !beaten(actor),
	);
	const shots: Shot[] = [];
	for (const shot of play.shots) {
		const next = fight && OUTSIDE.has(shot.kind) ? null : fly(shot, level, middle);
		if (next) shots.push(next);
	}
	const actors = play.actors.flatMap((actor) => {
		const acted = act(actor, middle, level);
		if (acted.shot && !(fight && !isBoss(actor))) shots.push(acted.shot);
		return acted.born ? [acted.actor, acted.born] : [acted.actor];
	});
	for (const actor of actors) {
		// Only a boss says its piece, and a boss is a moment that may stop the game. It speaks the
		// moment it wakes, which is the moment he steps into its chamber. Everyone else is met
		// without a word.
		const { kind } = actor;
		const words = FIRST_WORDS[kind];
		if (!words) continue;
		if (talk || actor.mode === 'wait' || beaten(actor) || met.has(kind)) continue;
		met = new Set(met).add(kind);
		talk = { key: words, line: 0 };
	}

	let next: Play = {
		...play,
		hero,
		time,
		taken,
		ups,
		mokas,
		done,
		connections,
		actors,
		shots,
		saved,
		met,
		talk,
		popped,
		remark,
		sudo: Math.max(sudo - DT, 0),
		shield: Math.max(play.shield - DT, 0),
		look: looked(play.look, hero, level),
	};

	// Touching an enemy: from above it is a stomp, with sudo it is gone, otherwise it hurts.
	for (const actor of next.actors) {
		// PHP flat on the floor, or a recruiter down his pipeline, hurts nobody and feels nothing.
		if (next.state !== 'playing' || !solidNow(actor)) continue;
		const body = bodyOf(actor);
		const top = actor.y + body.dy;
		if (!overlaps(next.hero, actor.x + body.dx, top, body.width, body.height)) continue;
		const becomes = (after: readonly Actor[]) =>
			next.actors.flatMap((other) => (other === actor ? after : [other]));
		// sudo gets rid of anything he touches, but not a third party, and not the boss.
		if (next.sudo > 0) {
			if (actor.kind !== 'third' && !isBoss(actor))
				next = { ...next, actors: becomes([{ ...actor, mode: 'gone' }]) };
			continue;
		}
		const from = next.hero.y + heightOf(next.hero) - next.hero.vy * DT;
		// Management's head is forgiving: touching it anywhere is a bounce, from above or from the
		// side. Everyone else has to be landed on.
		const onHead =
			actor.kind === 'mgmt' &&
			actor.mode !== 'down' &&
			next.hero.y + heightOf(next.hero) <= top + PACE.mgmtHead;
		if (onHead || (next.hero.vy > 0 && from <= top + 6)) {
			next = {
				...next,
				// iOS breaks open, and even that is a purchase: a screen repair, if he can pay.
				actors: becomes(actor.kind === 'ios' ? split(actor) : [stomp(actor)]),
				hero: { ...next.hero, vy: -RULES.bounce, y: top - heightOf(next.hero) },
				lost: next.lost + (actor.kind === 'ios' ? takes(actor, score(next)) : 0),
				remark: remarked(next, actor.kind === 'ios' ? 'fee' : 'stomp'),
			};
			// The last stomp on a boss: everything it threw is gone, and it has a last word.
			const now = next.actors.find((other) => other.kind === actor.kind && isBoss(other));
			if (isBoss(actor) && !beaten(actor) && (!now || beaten(now)))
				next = {
					...next,
					actors: next.actors.map((other) =>
						other.kind === 'whale' || other.kind === 'agent' ? { ...other, mode: 'gone' } : other,
					),
					shots: [],
					remark: remarked(next, 'boss'),
					talk: LAST_WORDS[actor.kind] ? { key: LAST_WORDS[actor.kind] as TalkKey, line: 0 } : null,
				};
			continue;
		}
		// iOS, and anything sold separately, sells him something: story points, if he has any, and
		// then it leaves him be for a moment. With none, it costs him what a hit does.
		const fee = takes(actor, score(next));
		if (fee === 0) next = hurt(next);
		else if (next.shield === 0)
			next = {
				...next,
				lost: next.lost + fee,
				shield: RULES.shield,
				remark: remarked(next, 'fee'),
			};
	}
	if (next.state !== 'playing') return next;

	const struck = next.shots.findIndex((shot) => overlaps(next.hero, shot.x, shot.y, 7, 8));
	if (struck >= 0) {
		const shot = next.shots[struck] as Shot;
		const rest = next.shots.filter((_, index) => index !== struck);
		const from = next.hero.y + heightOf(next.hero) - next.hero.vy * DT;
		// The SSO padlock follows him, but it can be jumped on like anything else.
		const follows = shot.kind === 'sso' || shot.kind === 'reorg';
		if (follows && next.hero.vy > 0 && from <= shot.y + 6)
			next = {
				...next,
				shots: rest,
				hero: { ...next.hero, vy: -RULES.bounce },
				remark: remarked(next, 'stomp'),
			};
		else next = hurt({ ...next, shots: rest });
		if (next.state !== 'playing') return next;
	}

	// A fire on the street, while it burns.
	if (next.sudo === 0)
		for (const fire of level.fires)
			if (burning(fire, time) > 0.4 && overlaps(next.hero, fire.x + 4, fire.y + 5, 8, 11)) {
				next = hurt(next);
				break;
			}
	if (next.state !== 'playing') return next;

	// Legal's contract, rolled out along the floor: it cannot be stomped, only jumped.
	for (const actor of next.actors) {
		const strip = contractOf(actor);
		if (
			strip &&
			next.sudo === 0 &&
			overlaps(next.hero, strip.x, strip.y, strip.width, strip.height)
		)
			next = hurt(next);
		if (next.state !== 'playing') return next;
	}

	// The Gira board, on Product's floor: there when he steps out of the lift, never far behind,
	// and it stops short of Product. Behind it, he is caught. Off that floor there is none.
	if (level.chase) {
		const middle = next.hero.x + BOX.width / 2;
		if (middle < level.chase.from || middle >= level.chase.to)
			next = { ...next, board: null, boardAge: 0 };
		else if (next.board === null)
			next = { ...next, board: Math.max(level.chase.from, middle - CHASE.near), boardAge: 0 };
		else {
			const pace = next.boardAge < CHASE.hold ? 0 : CHASE.pace;
			const board = Math.min(
				Math.max(next.board + pace * DT, middle - CHASE.far),
				Math.max(boardStop(level), next.board),
			);
			next = { ...next, board, boardAge: next.boardAge + DT };
			if (middle < board && next.sudo === 0) return died(next);
		}
	}

	if (next.hero.y > level.height) return died(next);
	// Lava: touching its surface is enough.
	const under = Math.floor((next.hero.x + BOX.width / 2) / TILE);
	const surface = level.height - TILE * 2 + RULES.lavaDip;
	if (level.lava.has(under) && next.hero.y + heightOf(next.hero) > surface) return died(next);
	// Not while a boss is still in the way.
	const bosses = next.actors.filter((actor) => isBoss(actor));
	const blocked = bosses.some((actor) => !beaten(actor));
	// A level with no button ends with its boss: once it is beaten and has had its last word.
	if (!level.button)
		return bosses.length > 0 && !blocked && !next.talk ? { ...next, state: 'won' } : next;
	// Pressing the button: touching it, on its stand.
	const won = overlaps(
		next.hero,
		level.button.x + BUTTON.dx,
		level.button.y + TILE - BUTTON.height,
		BUTTON.width,
		BUTTON.height,
	);
	return won && !blocked ? { ...next, state: 'won', talk: null } : next;
}
