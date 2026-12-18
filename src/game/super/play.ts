// One go at a level: the hero, the enemies, what he has collected, and how it ends.
// See docs/adr/0018-game-super-ale.md
import { copy } from '../../content/copy';
import {
	type Actor,
	act,
	beaten,
	bodyOf,
	calmed,
	chamberOf,
	crownOf,
	fly,
	headOf,
	isBoss,
	isRecruiter,
	lasting,
	PACE,
	reachOf,
	type Shot,
	shotBox,
	solidNow,
	spawn,
	split,
	stomp,
	takes,
} from './actors';
import { BOX, DT, type Hero, heightOf, heroAt, type Input, idle, move, TALL } from './hero';
import {
	indexOf,
	type Kind,
	type Level,
	paceAt,
	type Spot,
	type TalkKey,
	TILE,
	tileAt,
	type Zone,
	zoneAt,
} from './level';
import { platformsAt, ride } from './lifts';

/**
 * Lives are LinkedIn connections: he starts with 3,000, and each death or 1kup is worth 1,000.
 * `every`: story points count up to this many, and then they are a 1kup and count from none again
 * (`purse`). What is taken off him comes out of what he has counted since, never out of a 1kup.
 */
export const CONNECTIONS = { start: 3000, step: 1000, every: 15 } as const;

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
	sudo: 8,
	/** How hard he bounces off a stomped enemy, in px/s. */
	bounce: 230,
	/** How long a 1kup that jumped out of a sticky note stays in the air. */
	pop: 0.8,
	/** How long a flag takes to go all the way up its pole, once he has touched it. */
	flag: 1.2,
	/** How long the coins he pays with are to be seen, bursting out of him. */
	spill: 1,
	/** How long an enemy he got rid of takes to drop out of the picture. */
	tumble: 1.2,
	/**
	 * Internet Explorer's window stays until OK is pressed; this long first, so that a key held as
	 * it went down does not close it before it has been seen.
	 */
	crash: 0.6,
	/** How long the release takes to go off, once he has pressed the button: then the level is won. */
	shutdown: 2.8,
	/** How far into lava, or water, his feet can dip before it has him, in pixels. */
	lavaDip: 5,
	/** How long a word over his head takes to float up and fade. */
	cheer: 1.4,
	/**
	 * A moka pot as a Senior or a Principal, and he debugs (owner: "Boom, you unlock debugging"):
	 * for this long every enemy, whatever is thrown, the fires, the deadline clocks, the board and
	 * the leak stand still, nothing can hurt him, and whatever he touches is gone. What he stands
	 * on keeps moving. Another moka pot while it lasts adds as much again. The wave that says so
	 * goes out in `wave`.
	 */
	debug: 5,
	wave: 0.9,
} as const;

/** How tall a flagpole is, from the floor it stands on, in pixels. */
export const POLE = { height: 136 } as const;

/** Whoever he got rid of, a step further out of the picture; gone once they have dropped out. */
const aged = (fallen: Play['fallen']): Play['fallen'] =>
	fallen.map((one) => ({ ...one, age: one.age + DT })).filter((one) => one.age < RULES.tumble);

/** No key held. */
const STILL: Input = idle();

/** How fast a flood goes down once he is out of it, in px/s. */
const FLOOD_DRAIN = 80;

/** What the enemies outside a boss's arena throw: none of it flies while the boss is awake. */
const OUTSIDE: ReadonlySet<Shot['kind']> = new Set(['bug', 'offer', 'event', 'laser']);

/** What a boss says as it wakes, which is the moment he steps into its chamber. */
const FIRST_WORDS: Partial<Record<Kind, TalkKey>> = { ai: 'ai', k8s: 'k8s', mgmt: 'mgmt' };

/** What a boss says when the last stomp lands, if anything. */
const LAST_WORDS: Partial<Record<Kind, TalkKey>> = {
	ai: 'aiDone',
	k8s: 'k8sDone',
	mgmt: 'mgmtDone',
};

/** The red button's solid part, from its tile's left edge and floor. */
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
 * A deadline clock's hand of fire: `balls` of them in a row from its middle, the first `from`
 * out (clear of the clock's face) and `step` apart, once round in `round` seconds. Each clock
 * keeps its own time, by where it stands. Touching a ball is a hit; touching the clock is not.
 */
export const CLOCK = { balls: 5, from: 14, step: 7, round: 4, size: 6 } as const;

/** Where the balls of a clock's hand are at `time`: their middles, from the clock outwards. */
export function handOf(clock: Spot, time: number): Spot[] {
	const angle = (time / CLOCK.round) * Math.PI * 2 + (clock.x / TILE) * 0.7;
	const cx = clock.x + TILE / 2;
	const cy = clock.y + TILE / 2;
	return Array.from({ length: CLOCK.balls }, (_, ball) => {
		const out = CLOCK.from + ball * CLOCK.step;
		return { x: cx + Math.cos(angle) * out, y: cy + Math.sin(angle) * out };
	});
}

/**
 * The Gira board: carried along from the left by Product's aeroplane, so that nobody goes back or
 * stands about (owner). It is there on every floor that has a pace for it (`chase` on a stretch),
 * faster the higher he goes: as he steps out of the lift it is in the picture, `near` behind him
 * (owner: "I need the board to be right with me, at the beginning of every floor"), and after
 * `hold` seconds, a head start, it comes. It is never more than `far` behind, and it stops `short`
 * of whoever waits at the end of the floor, for good: nobody is rushed through a conversation.
 */
export const CHASE = { far: 380, short: 190, near: 56, hold: 1 } as const;

/**
 * A broken block: it shakes for `hold` seconds under him, then it is gone, and `back` seconds
 * after that it is there again. So he lands on one and jumps, and waits somewhere else. A run of
 * them is so many pieces, two wide (`pieceAt`).
 */
export const BROKEN = { hold: 0.4, back: 3 } as const;

/**
 * The columns of the piece a broken block is part of. A run of them is cut into pieces two wide,
 * from its left end: each goes by itself, so he can walk from one that is going onto the next.
 */
export function pieceAt(level: Level, col: number, row: number): number[] {
	let from = col;
	while (tileAt(level, from - 1, row) === 'broken') from--;
	const first = from + Math.floor((col - from) / 2) * 2;
	return [first, first + 1].filter((one) => tileAt(level, one, row) === 'broken');
}

/** The broken blocks that are not there at `time`, by tile index. */
export const droppedAt = (shaken: Play['shaken'], time: number): ReadonlySet<number> => {
	const gone = new Set<number>();
	for (const [index, since] of shaken) if (time - since >= BROKEN.hold) gone.add(index);
	return gone;
};

/** Where the board stops in a stretch: short of whoever he talks to there, or at its end. */
export const boardStop = (level: Level, zone: Zone): number => {
	const waiting = level.people
		.filter((person) => person.x >= zone.from && person.x < zone.to)
		.sort((a, b) => b.x - a.x)[0];
	return waiting ? waiting.x - CHASE.short : zone.to;
};

/**
 * Product, where he stands at the start of a racing floor (the lobby, where it all starts): the
 * board is his, and it does not come until he has had his word. His place in the level's list,
 * or -1 where the board simply comes.
 */
export const pilotOf = (level: Level, zone: Zone): number =>
	zone.chase === 0
		? -1
		: level.people.findIndex(
				(person) => person.who === 'product' && person.x >= zone.from && person.x < zone.to,
			);

/**
 * What is in the air once he has stomped `actor`: as it was, and if it was a container and the
 * tower is awake with its eye open, that container on its way back into the eye.
 */
function kickedBack(play: Play, actor: Actor): Play['shots'] {
	if (actor.kind !== 'whale') return play.shots;
	const tower = play.actors.find(
		(other) => other.kind === 'k8s' && (other.mode === 'high' || other.mode === 'throw'),
	);
	if (!tower) return play.shots;
	const from = { x: actor.x + 12, y: actor.y + 8 };
	const eye = { x: tower.x + 20, y: tower.y + 9 };
	const far = Math.hypot(eye.x - from.x, eye.y - from.y) || 1;
	const kick: Shot = {
		kind: 'kicked',
		x: from.x - 3,
		y: from.y - 4,
		vx: ((eye.x - from.x) / far) * PACE.kick,
		vy: ((eye.y - from.y) / far) * PACE.kick,
		age: 0,
	};
	return [...play.shots, kick];
}

/** Things worth a line of commentary on screen (the lines are dealt in copy.ts). */
export type Remark = 'stomp' | 'hurt' | 'coffee' | 'sudo' | 'up' | 'saved' | 'fee' | 'boss';

/** The words that float over his head. */
export type Cheer = 'up' | 'senior' | 'principal' | 'sudo';

export interface Play {
	hero: Hero;
	/**
	 * `fell`: dead, until the player says go on (`resume`). `won`: the level is over.
	 * `over`: no connections left.
	 */
	state: 'playing' | 'fell' | 'won' | 'over';
	/**
	 * Seconds played. The clock stops for a dialogue, while he is dead, while Internet Explorer's
	 * window is up, and once he has pressed the button.
	 */
	time: number;
	/** Seconds since he died, while `fell`. He stays down until `resume`. */
	gone: number;
	connections: number;
	/**
	 * LinkedIn Premium: connections only ever go up, so the game is never over. For playing a level
	 * to its end however often he dies. A cheat code: `?premium` in the address.
	 */
	premium: boolean;
	/** Story points taken off him: iOS's cut. */
	lost: number;
	/**
	 * Story points towards the next 1kup, as the score bar shows them: up to `CONNECTIONS.every`,
	 * which is a 1kup, and back to none. What iOS takes comes out of these.
	 */
	purse: number;
	/** The coins he has just paid with, on their way out of the picture: where, and how fast. */
	spill: readonly { x: number; y: number; vx: number; vy: number; age: number }[];
	/** Story points picked up, by their place in the level's list. */
	taken: ReadonlySet<number>;
	/** 1kups picked up, by their place in the level's list. */
	ups: ReadonlySet<number>;
	/** Moka pots picked up, by their place in the level's list. */
	mokas: ReadonlySet<number>;
	/** Sticky notes ticked, by tile index. */
	done: ReadonlySet<number>;
	/** Broken blocks he has landed on, by tile index: when (`time`). They come back (`BROKEN`). */
	shaken: ReadonlyMap<number, number>;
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
	 * The dialogue on screen, and which of its lines. The game waits while there is one: the CTO at
	 * the start of a level, anyone with something to say, and the bosses.
	 */
	talk: { key: TalkKey; line: number } | null;
	/**
	 * How far the Gira board has come, in level pixels: its right edge. Left of it, he is caught.
	 * `null` wherever there is none. `boardAge`: seconds since it turned up on this floor.
	 */
	board: number | null;
	boardAge: number;
	/** Seconds of protection left after a hit. */
	shield: number;
	/** Seconds of sudo left. */
	sudo: number;
	/** A 1kup that has just jumped out of a sticky note: where the note is, and for how long. */
	popped: (Spot & { age: number }) | null;
	/**
	 * A story point out of a sticky note he has just hit: where the note is, and for how long. It
	 * was always his; now he sees it (owner: "you get the money ping going up").
	 */
	chime: (Spot & { age: number }) | null;
	/** The latest thing worth a remark; `count` goes up each time, so the same one can repeat. */
	remark: { what: Remark; count: number } | null;
	/**
	 * A word over his head for what he has just got (owner): a 1kup, Senior, Principal, sudo. It
	 * floats up and fades for `RULES.cheer` seconds.
	 */
	cheer: { word: Cheer; age: number } | null;
	/**
	 * Debugging: where the last wave started and how long ago, the seconds `left`, and how many
	 * there were when the last moka pot was drunk (`length`), for the bar that counts them down.
	 */
	debug: (Spot & { age: number; left: number; length: number }) | null;
	/** Seconds spent debugging, in all: the fires and the deadline clocks were stopped for them. */
	still: number;
	/** How far down the level the top of the picture is: the camera, up and down. */
	look: number;
	/** How far the water has risen where there is a memory leak, in pixels. */
	flood: number;
	/** Flags he has sent up their poles, by the pole's place in the level's list: when (`time`). */
	raised: ReadonlyMap<number, number>;
	/**
	 * Enemies he has just got rid of, as they were, and for how long: they hop up upside down and
	 * drop out of the picture, as he does when he dies.
	 */
	fallen: readonly { actor: Actor; age: number }[];
	/** Everyone the level started with, as written: after a death they are all back. */
	cast: Level['spawns'];
	/**
	 * Internet Explorer's window, while it is up: how long it has been, and which of its lines it
	 * shows. Nothing moves and the clock stops, as for a dialogue, until OK is pressed (`pressOk`).
	 */
	crash: { age: number; nth: number } | null;
	/** How many times Internet Explorer has gone down so far. */
	crashes: number;
	/**
	 * Seconds since he pressed the button, or `null`. The clock has stopped and he does nothing: it
	 * is for watching the release go off behind him (`RULES.shutdown`), and then the level is won.
	 */
	stopped: number | null;
}

/** Whether he is in the arena of a boss not yet beaten, awake or not. */
const inArena = (play: Pick<Play, 'actors'>, hero: Hero) =>
	play.actors.some(
		(actor) =>
			isBoss(actor) &&
			!beaten(actor) &&
			Math.abs(hero.x + BOX.width / 2 - chamberOf(actor)) <= reachOf(actor) + TILE,
	);

/** Where the camera would settle with the hero standing where he is: his feet low in the picture. */
const lookFor = (level: Level, hero: Hero) =>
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
export const startPlay = (
	level: Level,
	connections: number = CONNECTIONS.start,
	premium = false,
): Play => ({
	premium,
	hero: heroAt(level.start.x, level.start.y),
	state: 'playing',
	time: 0,
	gone: 0,
	connections,
	lost: 0,
	purse: 0,
	spill: [],
	taken: new Set(),
	ups: new Set(),
	mokas: new Set(),
	done: new Set(),
	shaken: new Map(),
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
	chime: null,
	remark: null,
	cheer: null,
	debug: null,
	still: 0,
	look: lookFor(level, heroAt(level.start.x, level.start.y)),
	flood: 0,
	raised: new Map(),
	stopped: null,
	fallen: [],
	cast: level.spawns,
	crash: null,
	crashes: 0,
});

/**
 * A go that starts at a cheat code's place (`?floor=` in the address, `level.floors`): as if he had
 * got there, with nothing said on the way, everyone before it already talked to and every boss
 * before it already beaten. `null` if the level has no place by that name.
 */
export function startOn(
	level: Level,
	name: string,
	connections: number = CONNECTIONS.start,
	premium = false,
): Play | null {
	const spot = level.floors.get(name);
	if (!spot) return null;
	const saved = { x: spot.x + TILE / 2, y: spot.y };
	const hero = heroAt(saved.x, saved.y);
	const before = level.people.flatMap((person, index) => (person.x < spot.x ? [index] : []));
	const fresh = startPlay(level, connections, premium);
	return {
		...fresh,
		actors: fresh.actors.map((actor) =>
			isBoss(actor) && actor.home.x < spot.x ? { ...actor, mode: 'gone' } : actor,
		),
		hero,
		saved,
		talk: null,
		met: new Set(before),
		look: lookFor(level, hero),
	};
}

/**
 * A purchase: story points out of those he has counted towards the next 1kup, and as many coins
 * bursting out of him. With none counted, it costs nothing.
 */
const paid = (play: Play, fee: number) =>
	fee === 0
		? {}
		: {
				lost: play.lost + fee,
				purse: play.purse - fee,
				spill: [...play.spill, ...spilled(play.hero, fee)],
			};

/**
 * Coins he has paid with, bursting out of him in a fan and falling away: `up` and `spread` px/s,
 * `gravity` px/s². They are only to be seen: none of them can be picked up again.
 */
const SPILL = { up: 210, spread: 80, gravity: 700 } as const;

/** `count` coins out of the top of his head, fanned out from left to right. */
const spilled = (hero: Hero, count: number): Play['spill'] =>
	Array.from({ length: count }, (_, coin) => {
		const side = count === 1 ? 0 : (coin / (count - 1)) * 2 - 1;
		return {
			x: hero.x + BOX.width / 2 - TILE / 2,
			y: hero.y - TILE / 2,
			vx: side * SPILL.spread,
			vy: -SPILL.up + Math.abs(side) * 50,
			age: 0,
		};
	});

/** The coins he paid with, a step further on; gone once they have had their moment. */
const scattered = (spill: Play['spill']): Play['spill'] =>
	spill
		.map((coin) => ({
			x: coin.x + coin.vx * DT,
			y: coin.y + coin.vy * DT,
			vx: coin.vx,
			vy: coin.vy + SPILL.gravity * DT,
			age: coin.age + DT,
		}))
		.filter((coin) => coin.age < RULES.spill);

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

/** A Junior grows eight pixels up; a Senior, or a Principal, shrinks back down onto his feet. */
const resized = (hero: Hero, tall: boolean): Hero =>
	hero.tall === tall
		? hero
		: {
				...hero,
				tall,
				principal: false,
				y: hero.y + (tall ? BOX.height - TALL : TALL - BOX.height),
			};

/**
 * Dead: a thousand connections gone, and a moment before he comes back. With Premium he dies all
 * the same, and it costs him nothing.
 */
const died = (play: Play): Play => ({
	...play,
	state: 'fell',
	gone: 0,
	shots: [],
	sudo: 0,
	debug: null,
	connections: play.premium ? play.connections : Math.max(play.connections - CONNECTIONS.step, 0),
});

/**
 * Hit by an enemy, a bug or a job offer: a Principal becomes a Senior, a Senior a Junior, and a
 * Junior dies.
 */
const hurt = (play: Play): Play =>
	play.shield > 0 || play.sudo > 0 || play.debug ? play : harmed(play);

/** A hit that lands: a size less, or dead. */
const harmed = (play: Play): Play => {
	if (!play.hero.tall) return died(play);
	// Out of his armour, and no remark: "Demoted to Junior" would not be true.
	if (play.hero.principal)
		return { ...play, hero: { ...play.hero, principal: false }, shield: RULES.shield };
	return {
		...play,
		hero: resized(play.hero, false),
		shield: RULES.shield,
		remark: remarked(play, 'hurt'),
	};
};

/** How hard lava or water throws him back up out of it, and back the way he came, in px/s. */
const SCALD = { up: 330, back: 90 } as const;

/**
 * Into lava or water: a hit (a Principal is a Senior again, a Senior a Junior, a Junior is dead),
 * debugging or not (owner: "you still need to care about lava"), and he is thrown back up out of
 * it, back the way he came. Just hit, it only throws him out.
 */
function scalded(play: Play, top: number): Play {
	const hit = play.shield > 0 ? play : harmed(play);
	if (hit.state !== 'playing') return hit;
	const { hero } = hit;
	const back = hero.vx !== 0 ? -Math.sign(hero.vx) : -hero.facing;
	return {
		...hit,
		hero: {
			...hero,
			y: Math.min(hero.y, top - heightOf(hero)),
			vy: -SCALD.up,
			vx: back * SCALD.back,
			grounded: false,
			airTime: 1,
		},
	};
}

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
 * had, as a Junior, safe for a moment, and with every enemy back as the level began. With no
 * connections left, it is over.
 */
export function resume(play: Play): Play {
	if (!canResume(play)) return play;
	if (play.connections <= 0) return { ...play, state: 'over' };
	const hero = heroAt(play.saved.x, play.saved.y);
	// Everything starts over (owner: "it's a full reset"): everyone he got rid of is back where
	// they were written, and a boss is asleep again with none of the stomps it took. A boss he
	// has beaten stays beaten, though: it would stand between him and the button. Who he has
	// talked to, and what he picked up, he keeps; but the moka pots are all back (owner: "coffee
	// always comes back"), so a second go is not harder than the first.
	const done = play.actors.filter((actor) => isBoss(actor) && beaten(actor));
	const actors = play.cast.map(
		(one) => done.find((boss) => boss.kind === one.kind && boss.home.x === one.x) ?? spawn(one),
	);
	// The board starts again too: if he comes back on its floor, it is behind him as at first.
	return {
		...play,
		state: 'playing',
		hero,
		actors,
		shaken: new Map(),
		mokas: new Set(),
		cheer: null,
		debug: null,
		board: null,
		boardAge: 0,
		flood: 0,
		fallen: [],
		crash: null,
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
		hero: { ...play.hero, jumpHeld: true, hopping: false },
		shots: [],
		actors: play.actors.map(calmed),
		shield: Math.max(play.shield, RULES.grace),
	};
}

/** Whether Internet Explorer's window is up and its OK button can be pressed yet. */
export const okReady = (play: Play): boolean =>
	play.crash !== null && play.crash.age >= RULES.crash;

/**
 * OK pressed on Internet Explorer's window: it goes, and the game carries on. As after a
 * conversation, the press must not also make him jump, and he gets a moment.
 */
export function pressOk(play: Play): Play {
	if (!okReady(play)) return play;
	return {
		...play,
		crash: null,
		hero: { ...play.hero, jumpHeld: true, hopping: false },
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

	// Internet Explorer's window: everything hangs until OK is pressed (`pressOk`).
	if (play.crash) return { ...play, crash: { ...play.crash, age: play.crash.age + DT } };

	// He has pressed the button: he stands there while the release goes off, and that is the level.
	if (play.stopped !== null) {
		const stopped = play.stopped + DT;
		const { hero } = move(play.hero, STILL, level);
		return {
			...play,
			hero,
			stopped,
			look: looked(play.look, hero, level),
			fallen: aged(play.fallen),
			state: stopped < RULES.shutdown ? 'playing' : 'won',
		};
	}

	// Dead: nothing moves and the clock stops, until the player carries on (`resume`).
	if (play.state === 'fell') return { ...play, gone: play.gone + DT };
	// Debugging, what hurts stands still; what he stands on does not (owner).
	const frozen = play.debug !== null;
	const time = play.time + DT;
	const still = play.still + (frozen ? DT : 0);

	const moved = move(play.hero, input, level, droppedAt(play.shaken, play.time));
	// A broken block he has just landed on starts to go; one that has been gone long enough is
	// back, unless he is where it would be.
	let { shaken } = play;
	if (moved.hero.grounded) {
		const row = Math.round((moved.hero.y + heightOf(moved.hero)) / TILE);
		for (const x of [moved.hero.x, moved.hero.x + BOX.width - 0.001]) {
			const under = Math.floor(x / TILE);
			if (tileAt(level, under, row) !== 'broken') continue;
			// Two side by side are one piece, and go together.
			for (const col of pieceAt(level, under, row)) {
				const index = indexOf(level, col, row);
				if (!shaken.has(index)) shaken = new Map(shaken).set(index, time);
			}
		}
	}
	for (const [index, since] of shaken) {
		if (time - since < BROKEN.hold + BROKEN.back) continue;
		const x = (index % level.cols) * TILE;
		const y = Math.floor(index / level.cols) * TILE;
		if (overlaps(moved.hero, x, y, TILE, TILE)) continue;
		const left = new Map(shaken);
		left.delete(index);
		shaken = left;
	}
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
			Math.abs(play.hero.x + BOX.width / 2 - chamberOf(actor)) <= reachOf(actor) + TILE,
	);
	if (keeper) {
		const from = chamberOf(keeper) - reachOf(keeper);
		const to = chamberOf(keeper) + reachOf(keeper) - BOX.width;
		if (hero.x < from || hero.x > to)
			hero = { ...hero, x: Math.min(Math.max(hero.x, from), to), vx: 0 };
	}
	// Down a pipeline: standing on one that leads somewhere, and pressing down.
	// Not past a boss, though: while it stands, the pipelines and lifts in its stretch stay shut.
	const door =
		input.down && hero.grounded && !guarded(play, level) ? doorUnder(hero, level) : undefined;
	if (door) {
		const out = {
			...heroAt(door.to.x + TILE / 2, door.to.y, hero.tall),
			principal: hero.principal,
		};
		return {
			...play,
			time,
			hero: out,
			look: lookFor(level, out),
			saved: { x: door.to.x + TILE / 2, y: door.to.y },
			shots: [],
			talk: null,
			// Whatever was behind him stays on the floor he left: the next floor has its own.
			board: null,
			boardAge: 0,
			flood: 0,
		};
	}
	let { done, met, saved, remark, sudo } = play;
	let cheer =
		play.cheer && play.cheer.age + DT < RULES.cheer
			? { ...play.cheer, age: play.cheer.age + DT }
			: null;
	let debug: Play['debug'] =
		play.debug && play.debug.left > DT
			? { ...play.debug, age: play.debug.age + DT, left: play.debug.left - DT }
			: null;
	let talk: Play['talk'] = null;
	// The 1kup out of a note hangs in the air for a moment, then it is gone. So does a story point.
	let popped =
		play.popped && play.popped.age < RULES.pop
			? { ...play.popped, age: play.popped.age + DT }
			: null;
	let chime =
		play.chime && play.chime.age < RULES.pop ? { ...play.chime, age: play.chime.age + DT } : null;
	if (moved.bumped && tileAt(level, moved.bumped.col, moved.bumped.row) === 'note') {
		const index = indexOf(level, moved.bumped.col, moved.bumped.row);
		if (!done.has(index)) {
			done = new Set(done).add(index);
			// Some notes have a 1kup hidden in them: it jumps out, and it is his. Out of every other,
			// its story point.
			const spot = { x: moved.bumped.col * TILE, y: moved.bumped.row * TILE, age: 0 };
			if (level.secrets.has(index)) popped = spot;
			else chime = spot;
		}
	}
	const found = popped !== null && popped.age === 0 ? 1 : 0;
	const taken = pickUp(hero, level.points, play.taken);
	const ups = pickUp(hero, level.ups, play.ups);
	const mokas = pickUp(hero, level.mokas, play.mokas);
	// A flagpole he touches, anywhere up it: its flag goes up. Nothing else happens.
	let { raised } = play;
	level.poles.forEach((pole, index) => {
		if (raised.has(index)) return;
		if (overlaps(hero, pole.x + 5, pole.y + TILE - POLE.height, 6, POLE.height))
			raised = new Map(raised).set(index, time);
	});
	// Fifteen story points are a 1kup of their own, and the count starts again from none.
	const counted = play.purse + taken.size + done.size - play.taken.size - play.done.size;
	const earned = Math.floor(counted / CONNECTIONS.every);
	const purse = counted % CONNECTIONS.every;
	const gained = ups.size - play.ups.size + found + earned;
	const connections = play.connections + gained * CONNECTIONS.step;
	if (gained > 0) {
		remark = remarked({ ...play, remark }, 'up');
		cheer = { word: 'up', age: 0 };
	}
	// A moka pot: a Junior becomes a Senior, a Senior a Principal. A Principal has had enough.
	if (mokas.size > play.mokas.size && !hero.tall) {
		hero = resized(hero, true);
		remark = remarked({ ...play, remark }, 'coffee');
		cheer = { word: 'senior', age: 0 };
	} else if (mokas.size > play.mokas.size) {
		// A Senior becomes a Principal; a Principal stays one. Either way he debugs, and a moka
		// pot while he already is adds as much again (owner: "it's cumulative").
		if (!hero.principal) cheer = { word: 'principal', age: 0 };
		hero = { ...hero, principal: true };
		const left = (debug?.left ?? 0) + RULES.debug;
		debug = {
			x: hero.x + BOX.width / 2,
			y: hero.y + heightOf(hero) / 2,
			age: 0,
			left,
			length: left,
		};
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
			cheer = { word: 'sudo', age: 0 };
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
	// Debugging, whatever is in the air hangs there, and every enemy is at a breakpoint.
	const shots: Shot[] = [];
	for (const shot of play.shots) {
		const next = frozen ? shot : fight && OUTSIDE.has(shot.kind) ? null : fly(shot, level);
		if (next) shots.push(next);
	}
	const actors = play.actors.flatMap((actor) => {
		if (frozen) return [actor];
		// No recruiter's card in the sky over a fight: it would cover the boss.
		if (fight && actor.kind === 'pinger') return [{ ...actor, mode: 'hidden' as const, clock: 0 }];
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
		raised,
		fallen: aged(play.fallen),
		spill: scattered(play.spill),
		shaken,
		taken,
		ups,
		mokas,
		done,
		purse,
		connections,
		actors,
		shots,
		saved,
		met,
		talk,
		popped,
		chime,
		remark,
		cheer,
		debug,
		still,
		sudo: Math.max(sudo - DT, 0),
		shield: Math.max(play.shield - DT, 0),
		look: looked(play.look, hero, level),
	};

	// Into a boss's arena, debugging stops: everything back as it was, and the boss to be fought
	// (owner: "when you get to the chamber of the enemy, the debug mode ends").
	if (next.debug && inArena(next, hero)) next = { ...next, debug: null };

	// Touching an enemy: from above it is a stomp, with sudo it is gone, otherwise it hurts.
	for (const actor of next.actors) {
		// PHP flat on the floor, or a recruiter down his pipeline, hurts nobody and feels nothing.
		if (next.state !== 'playing' || !solidNow(actor)) continue;
		const body = bodyOf(actor);
		const top = actor.y + body.dy;
		if (!overlaps(next.hero, actor.x + body.dx, top, body.width, body.height)) continue;
		const becomes = (after: readonly Actor[]) =>
			next.actors.flatMap((other) => (other === actor ? after : [other]));
		// sudo gets rid of anything he touches, but not a third party or a database, and not the
		// boss. So does debugging, as he becomes a Principal (owner: "just destroy it on the spot").
		if (next.sudo > 0 || next.debug) {
			if (!lasting(actor) && !isBoss(actor))
				next = {
					...next,
					actors: becomes([{ ...actor, mode: 'gone' }]),
					fallen: [...next.fallen, { actor, age: 0 }],
				};
			continue;
		}
		const from = next.hero.y + heightOf(next.hero) - next.hero.vy * DT;
		// A boss's head is forgiving: touching it anywhere is a bounce, from above or from the
		// side. Everyone else has to be landed on, though coming down a little from the side will do:
		// where his feet were a moment ago, inside the top of the body (`crownOf`).
		const onHead = next.hero.y + heightOf(next.hero) <= top + headOf(actor);
		if (onHead || (next.hero.vy > 0 && from <= top + crownOf(actor))) {
			// Stomping iOS, or anything sold separately, is a purchase: a screen repair, a dongle.
			const fee = takes(actor, next.purse);
			next = {
				...next,
				// iOS breaks open into what it sells separately.
				actors: becomes(actor.kind === 'ios' ? split(actor) : [stomp(actor)]),
				// Got rid of, it goes the way he does when he dies. Not a container kicked back at the
				// tower: that one flies.
				fallen:
					stomp(actor).mode === 'gone' && actor.kind !== 'whale' && !isBoss(actor)
						? [...next.fallen, { actor, age: 0 }]
						: next.fallen,
				hero: {
					...next.hero,
					// Off a third party he bounces high: its back is the only way over the lava.
					vy: -(actor.kind === 'third' ? PACE.thirdBounce : RULES.bounce),
					y: top - heightOf(next.hero),
				},
				...paid(next, fee),
				remark: remarked(next, fee > 0 ? 'fee' : 'stomp'),
				// A container stomped while the tower is awake goes back where it came from.
				shots: kickedBack(next, actor),
				// Internet Explorer goes down, and takes everything with it for a moment.
				...(actor.kind === 'explorer'
					? { crash: { age: 0, nth: next.crashes }, crashes: next.crashes + 1 }
					: {}),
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
		// A recruiter is only in the way, whichever way he turns up: walking into him is nothing.
		// What he throws is what hurts.
		if (isRecruiter(actor)) continue;
		// Anyone else, iOS and what it sells included, is a hit: best gone round.
		next = hurt(next);
	}
	if (next.state !== 'playing') return next;

	// A container kicked back into Kubernetes's open eye shuts it: now it can be stomped.
	{
		const tower = next.actors.find(
			(actor) => actor.kind === 'k8s' && (actor.mode === 'high' || actor.mode === 'throw'),
		);
		const into = tower
			? next.shots.findIndex(
					(shot) =>
						shot.kind === 'kicked' &&
						shot.x + 3 > tower.x - 4 &&
						shot.x + 3 < tower.x + bodyOf(tower).width + 4 &&
						shot.y + 4 > tower.y - 4 &&
						shot.y + 4 < tower.y + bodyOf(tower).height + 4,
				)
			: -1;
		if (tower && into >= 0)
			next = {
				...next,
				shots: next.shots.filter((shot) => shot.kind !== 'kicked'),
				actors: next.actors.map((actor) =>
					actor === tower ? { ...actor, mode: 'pending', clock: 0 } : actor,
				),
			};
	}

	const struck = next.shots.findIndex((shot) => {
		if (shot.kind === 'kicked') return false;
		const box = shotBox(shot);
		return overlaps(next.hero, box.x, box.y, box.width, box.height);
	});
	if (struck >= 0) {
		const shot = next.shots[struck] as Shot;
		const rest = next.shots.filter((_, index) => index !== struck);
		const box = shotBox(shot);
		// A job offer can be landed on, coming down on its top a little from the side as on anyone
		// (`crownOf`): it is gone, and he bounces off it. Anything else thrown, and an offer any
		// other way, is a hit.
		const feet = next.hero.y + heightOf(next.hero) - (next.hero.vy - shot.vy) * DT;
		const landed =
			shot.kind === 'offer' &&
			next.hero.vy > shot.vy &&
			feet <= box.y + Math.round((box.height * 2) / 3);
		if (landed)
			next = {
				...next,
				shots: rest,
				hero: { ...next.hero, vy: -RULES.bounce, y: box.y - heightOf(next.hero) },
				remark: remarked(next, 'stomp'),
			};
		else next = hurt({ ...next, shots: rest });
		if (next.state !== 'playing') return next;
	}

	// A fire on the street, while it burns.
	if (next.sudo === 0)
		for (const fire of level.fires)
			if (burning(fire, time - still) > 0.4 && overlaps(next.hero, fire.x + 4, fire.y + 5, 8, 11)) {
				next = hurt(next);
				break;
			}
	if (next.state !== 'playing') return next;

	// A deadline clock's hand of fire, wherever it points.
	if (next.sudo === 0)
		for (const clock of level.clocks) {
			const half = CLOCK.size / 2;
			const burnt = handOf(clock, time - still).some((ball) =>
				overlaps(next.hero, ball.x - half, ball.y - half, CLOCK.size, CLOCK.size),
			);
			if (burnt) next = hurt(next);
			if (next.state !== 'playing') return next;
		}

	// The Gira board, on every floor that has a pace for it: there when he steps out of the
	// lift, never far behind, and it stops short of whoever waits at the end. Behind it, he is
	// caught. Anywhere else there is none. Debugging, it waits where it is.
	if (!frozen) {
		const middle = next.hero.x + BOX.width / 2;
		const zone = zoneAt(level, middle);
		const pilot = pilotOf(level, zone);
		// None where there is no race, and none yet where Product has still to say his piece.
		if (zone.chase === 0 || (pilot >= 0 && !next.met.has(pilot)))
			next = { ...next, board: null, boardAge: 0 };
		// Not there yet, or left behind on another floor: it is right behind him.
		else if (next.board === null || next.board < zone.from)
			next = { ...next, board: Math.max(zone.from, middle - CHASE.near), boardAge: 0 };
		else {
			// A head start, and then it comes.
			const pace = next.boardAge < CHASE.hold ? 0 : paceAt(zone, middle);
			const board = Math.min(
				Math.max(next.board + pace * DT, middle - CHASE.far),
				Math.max(boardStop(level, zone), next.board),
			);
			next = { ...next, board, boardAge: next.boardAge + DT };
			if (middle < board && next.sudo === 0) return died(next);
		}
	}

	if (next.hero.y > level.height) return died(next);
	// Lava, or water: a hit, debugging or not, and he is thrown back up out of it (owner: "I should
	// not die regardless… bounce back… and become regular"); a Junior dies. Only a pit with nothing
	// at the bottom kills him outright.
	const under = Math.floor((next.hero.x + BOX.width / 2) / TILE);
	const lavaTop = level.height - TILE * 2;
	const surface = lavaTop + RULES.lavaDip;
	if (level.lava.has(under) && next.hero.y + heightOf(next.hero) > surface)
		next = scalded(next, lavaTop);
	if (next.state !== 'playing') return next;
	// A memory leak: while he is in it the water rises, over floor and all, and it is the same
	// water. Once he is out, it goes down again. Debugging, it stays where it is, and is water all
	// the same.
	{
		const middle = next.hero.x + BOX.width / 2;
		const leak = zoneAt(level, middle).flood;
		const inside = leak !== null && middle >= leak.from && middle < leak.to;
		const flood = frozen
			? next.flood
			: inside
				? Math.min(next.flood + leak.rise * DT, leak.top)
				: Math.max(next.flood - FLOOD_DRAIN * DT, 0);
		next = { ...next, flood };
		if (inside && next.hero.y + heightOf(next.hero) > surface - flood)
			next = scalded(next, lavaTop - flood);
		if (next.state !== 'playing') return next;
	}
	// Not while a boss is still in the way.
	const bosses = next.actors.filter((actor) => isBoss(actor));
	const blocked = bosses.some((actor) => !beaten(actor));
	// A level with no button ends with its boss: once it is beaten and has had its last word.
	if (!level.button)
		return bosses.length > 0 && !blocked && !next.talk ? { ...next, state: 'won' } : next;
	// Pressing the button: touching it, on its stand.
	const pressed = overlaps(
		next.hero,
		level.button.x + BUTTON.dx,
		level.button.y + TILE - BUTTON.height,
		BUTTON.width,
		BUTTON.height,
	);
	// Nothing left to blink or glow while the release goes off.
	return pressed && !blocked
		? { ...next, stopped: 0, talk: null, shots: [], shield: 0, sudo: 0 }
		: next;
}
