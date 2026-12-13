// The enemies and how each one behaves. Pure functions, one fixed step at a time.
// See docs/adr/0018-game-super-alessandro.md
import { DT } from './hero';
import { type Kind, type Level, type Spot, TILE, tileAt } from './level';

/** An enemy's solid part, inside its 16×16 picture. */
export const BODY = { dx: 2, dy: 4, width: 12, height: 12 } as const;

/** Some are drawn bigger than their 16×16 picture: twice, or for Kubernetes three times. */
export const SCALE: Partial<Record<Kind, number>> = { rest: 2, kafka: 2, third: 2, k8s: 3 };

/** The solid part of everyone who is not 16×16, or not shaped like it. */
const BODIES: Partial<
	Record<Kind, typeof BODY | { dx: number; dy: number; width: number; height: number }>
> = {
	rest: { dx: 6, dy: 2, width: 20, height: 26 },
	kafka: { dx: 4, dy: 4, width: 24, height: 20 },
	third: { dx: 2, dy: 2, width: 26, height: 26 },
	k8s: { dx: 3, dy: 3, width: 42, height: 42 },
	whale: { dx: 1, dy: 5, width: 21, height: 7 },
	data: { dx: 1, dy: 4, width: 22, height: 12 },
	issue: { dx: 4, dy: 9, width: 8, height: 7 },
	// Management is 30×40: his solid part is the man, from the top of his head to his shoes.
	mgmt: { dx: 7, dy: 1, width: 16, height: 38 },
	extra: { dx: 3, dy: 5, width: 10, height: 10 },
};

export const bodyOf = (actor: Pick<Actor, 'kind'>) => BODIES[actor.kind] ?? BODY;

/** Pixels and seconds. */
export const PACE = {
	/** Python, the first adversary: she only walks. */
	python: 24,
	php: 12,
	/** How long PHP stays down before getting back up. */
	phpDown: 4,
	java: 95,
	/** How close the hero comes before Java starts warming up, and how long that takes. */
	javaNear: 96,
	javaWarmUp: 1.2,
	/** Everything about Java is verbose: three stomps. */
	javaStomps: 3,
	/** Node floats this far from where it started, and throws a bug this often. */
	nodeDrift: 24,
	nodeBob: 8,
	nodeNear: 110,
	nodeEvery: 2.5,
	/** The recruiter: down in the pipeline, up out of it, and how long each move takes. */
	recruiterDown: 2.2,
	recruiterUp: 1.6,
	recruiterMove: 0.4,
	/** He throws his offer this long after surfacing, at a hero within this distance. */
	recruiterAim: 0.5,
	recruiterNear: 150,
	/** He stays down while the hero is this close to his pipeline: nobody is ambushed on top of it. */
	recruiterShy: 26,
	/**
	 * Level 2. iOS follows the hero at this pace. A purchase costs this many story points; what
	 * falls out of it when stomped runs off at these paces, and costs this many each.
	 */
	ios: 14,
	iosPrice: 3,
	extras: [30, 42, 52, 36],
	extraPrice: 1,
	/**
	 * Android walks, then stops while its eyes glow redder for `androidWarn`: that is the warning.
	 * Then it fires one bolt at wherever the hero is, on the floor or in the air, which travels at
	 * `laser`, and it stands there for `androidFire` before walking on. One stomp.
	 */
	android: 20,
	androidWalk: 2.4,
	androidNear: 170,
	androidWarn: 1,
	androidFire: 0.4,
	laser: 150,
	androidStomps: 1,
	/** Web, behind its cookie banner, and once the banner has been jumped on. */
	web: 10,
	webBare: 22,
	/** REST sleeps until the hero is this close, runs at him for this long, then forgets him. */
	restNear: 52,
	rest: 60,
	restAwake: 2.5,
	/** Kafka flies this far around where it started, and throws an event at the hero this often. */
	kafkaDrift: 40,
	kafkaBob: 14,
	kafkaEvery: 1.6,
	kafkaNear: 160,
	kafkaStomps: 1,
	/**
	 * Kubernetes wakes when the hero is this close, and takes this many stomps, one per visit to
	 * the floor. It glides between its three places at `k8sGlide`: high, where it sweeps `k8sSweep`
	 * either side and rains YAML; mid-air, where it throws; and `pending`, down by one of the steps,
	 * `k8sReach` from the middle. Each lasts as long as said (calm, then angry: from `k8sAngry`
	 * stomps on).
	 */
	k8sNear: 150,
	k8sStomps: 5,
	k8sAngry: 3,
	k8sGlide: 110,
	k8sSweep: 100,
	k8sReach: 88,
	k8sHigh: [5, 4],
	k8sThrow: [4.5, 4.5],
	k8sPending: [3.4, 2.8],
	k8sRain: [0.42, 0.28],
	k8sEvery: [1.3, 1],
	/** How far above the floor its top is in each place. */
	k8sUp: { high: 150, throw: 112, pending: 48 },
	/** YAML falls at this pace, a failed build rolls at this one, the SSO padlock drifts at this one. */
	yaml: 150,
	build: 125,
	sso: 38,
	ssoLife: 7,
	/** A whale falls out of it at this pace, hops along at this one, this high, for this long. */
	whaleFall: 140,
	whale: 46,
	whaleHop: 9,
	whaleLife: 12,
	/**
	 * Level 3's people have weight: they fall at `gravity`, no faster than `fall`, and jump at
	 * `leap`, the hero's own numbers. Product follows him at `product` until it is `productClose`,
	 * jumps when he jumps, and throws a ticket this often. Touching him is harmless: he is a
	 * nuisance, and only his tickets hurt.
	 */
	gravity: 900,
	fall: 360,
	leap: 312,
	/**
	 * Product pops up out of a door, like the recruiter out of his pipeline, and lobs a ticket: up
	 * and over, down `lob` seconds later where the hero was standing.
	 */
	lob: 1.1,
	/**
	 * The frontend lead and the backend lead follow the hero at `lead`, one `leadClose` behind
	 * him and one twice that. Further off than `leadFar`, or down a hole, they come back beside
	 * him, dropped in from `leadDrop` above. Each says something every `leadEvery`, for `leadSays`.
	 */
	lead: 100,
	leadClose: 30,
	leadFar: 200,
	leadDrop: 40,
	leadEvery: 7,
	leadSays: 3,
	/** Sales sprints, jumps any pit up to `salesGap` tiles wide, and throws a contract this often. */
	sales: 100,
	salesGap: 3,
	salesNear: 130,
	salesEvery: 2.8,
	/**
	 * Marketing stands where she is and, at a hero within `marketingNear`, sends a buzzword level
	 * across the screen at `buzz`, this often. A different word each time.
	 */
	marketingNear: 170,
	marketingEvery: 2.6,
	marketingDrift: 36,
	marketingBob: 8,
	buzz: 70,
	/**
	 * Legal stands still and rolls a contract along the floor towards the hero and back: this long
	 * to unroll to `legalReach`, to lie there, to roll up, and to wait.
	 */
	legalReach: 64,
	legalRoll: 1.2,
	legalLie: 0.8,
	legalWait: 1,
	/** The data team walks as one, and throws a dashboard this often at a hero within `dataNear`. */
	data: 20,
	dataNear: 120,
	dataEvery: 2.6,
	/**
	 * Customer care escalates an issue this often to a hero within `careNear`. An issue walks at
	 * `issue`, and closes itself after `issueLife`.
	 */
	careNear: 180,
	careEvery: 3,
	issue: 40,
	issueLife: 8,
	/**
	 * Management wakes when the hero is this close. He throws something every `mgmtEvery` (calm, then angry: from `mgmtAngry` stomps on), in
	 * turn: a P0 straight at him, an URGENT down on his head from `urgentDrop` above, money along
	 * the floor, and a change of position that drifts after him. Then he is out of office for
	 * `mgmtOut`: the only time a stomp counts. `mgmtStomps` of them and he gives in.
	 */
	mgmtNear: 150,
	mgmtStomps: 3,
	mgmtAngry: 2,
	mgmtEvery: [1.6, 1.2],
	mgmtOut: [4, 3.2],
	/** How long after waking before the first thing is thrown. */
	mgmtFirst: 2,
	/**
	 * He runs at `mgmtPace` to one end of his arena, `mgmtReach` from the middle, and hops back
	 * to the other at `mgmtHop`, a jump on every landing. His head is `mgmtHead` pixels of him:
	 * landing anywhere on it is a bounce, never a hit.
	 */
	mgmtPace: 70,
	mgmtHop: 60,
	mgmtReach: 100,
	mgmtHead: 16,
	urgent: 150,
	urgentDrop: 120,
	money: 110,
	/**
	 * The Negative Architect does the opposite. He stands where the hero would be on the other
	 * side of the arena's middle, no further out than `negaReach`, moving at `nega`; while the
	 * hero is in the air he ducks, and stays where he is. He asks a question this often (sooner
	 * after each stomp), and takes `negaStomps`.
	 */
	negaNear: 150,
	negaStomps: 3,
	negaReach: 120,
	nega: 220,
	negaEvery: [2.4, 1.8, 1.3],
	/** Anything thrown: how fast it flies, and for how long. */
	shot: 80,
	shotLife: 3,
} as const;

export interface Actor {
	kind: Kind;
	/** Top left corner of the picture, in level pixels. */
	x: number;
	y: number;
	home: Spot;
	dir: 1 | -1;
	/**
	 * `walk`: Python and PHP on the floor, Node in the air. `down`: PHP, stomped, until he gets up
	 * again: he always does, and only sudo gets rid of him. `wait`, `warm`, `charge`: Java.
	 * `hidden`, `rising`, `up`, `sinking`: the recruiter in his pipeline. `gone`: defeated.
	 * In level 2, `wait` is also anyone asleep, `charge` anyone coming for the hero, `warm` Android
	 * building up to a shot or a whale still falling, and `fire` Android just after one. `high`, `throw` and
	 * `pending` are Kubernetes's three places.
	 */
	mode:
		| 'walk'
		| 'down'
		| 'wait'
		| 'warm'
		| 'charge'
		| 'hidden'
		| 'rising'
		| 'up'
		| 'sinking'
		| 'fire'
		| 'high'
		| 'throw'
		| 'pending'
		| 'gone';
	/** Seconds in this mode. */
	clock: number;
	/** Seconds until Node's next bug. For the recruiter: 0 once this visit's offer is thrown. */
	cool: number;
	stomps: number;
	/** Which of the things sold separately this is. For Kubernetes: how many times it has come down. */
	size: number;
	/** How far through its routine it is: the third party's moods, the things Kubernetes has thrown. */
	step: number;
	/** How fast it is falling, or rising: only level 3's people have weight. */
	vy: number;
}

/** Something in the air that hurts and cannot be stomped. */
export interface Shot {
	/**
	 * Node throws bugs, the recruiter job offers, Kafka events: straight at where the hero was.
	 * Android's `laser` too, faster. From Kubernetes: `yaml` falls, `build` (a failed one) rolls along the floor, and `sso` (a
	 * padlock) drifts after him through anything. In level 3 Product throws tickets and Sales
	 * contracts, as Node throws bugs.
	 */
	kind:
		| 'bug'
		| 'offer'
		| 'event'
		| 'laser'
		| 'yaml'
		| 'build'
		| 'sso'
		| 'ticket'
		| 'contract'
		| 'buzz'
		| 'dashboard'
		| 'p0'
		| 'urgent'
		| 'money'
		| 'reorg'
		| 'question';
	x: number;
	y: number;
	vx: number;
	vy: number;
	age: number;
	/** A buzzword: which one, counted from Marketing's first. */
	word?: number;
}

const FIRST_MODE: Partial<Record<Kind, Actor['mode']>> = {
	java: 'wait',
	recruiter: 'hidden',
	product: 'hidden',
	rest: 'wait',
	third: 'wait',
	k8s: 'wait',
	mgmt: 'wait',
	nega: 'wait',
};

/** Where its picture starts, for where it is written in the level. */
function placed(kind: Kind, x: number, y: number): Spot {
	// The recruiter is written over the left half of his pipeline: he comes up through its middle.
	if (kind === 'recruiter') return { x: x + TILE / 2, y: y + TILE };
	// Kubernetes is written at the middle of its arena, on the floor, and sleeps in mid-air.
	if (kind === 'k8s') return { x: x + TILE - TILE * 1.5, y: y + TILE - PACE.k8sUp.throw };
	// REST and the third party are two tiles tall, and written on the floor.
	if (kind === 'rest' || kind === 'third') return { x, y: y - TILE };
	// Management is written on the floor in the middle of his arena, and stands there.
	if (kind === 'mgmt') return { x: x + TILE / 2 - 15, y: y + TILE - 39 };
	return { x, y };
}

export const spawn = ({ kind, x, y }: Spot & { kind: Kind }): Actor => ({
	kind,
	...placed(kind, x, y),
	home: kind === 'rest' || kind === 'third' ? { x, y: y - TILE } : { x, y },
	dir: -1,
	mode: FIRST_MODE[kind] ?? 'walk',
	clock: 0,
	cool: PACE.nodeEvery,
	stomps: 0,
	size: 0,
	step: 0,
	vy: 0,
});

/** The ones a level is fought over: while one is awake, the fight is between it and the hero. */
export const isBoss = (actor: Pick<Actor, 'kind'>) =>
	actor.kind === 'k8s' || actor.kind === 'mgmt' || actor.kind === 'nega';

/** Kubernetes and the Negative Architect are gone when beaten. Management gives in, and stays. */
export const beaten = (actor: Actor) =>
	actor.mode === 'gone' || (actor.kind === 'mgmt' && actor.mode === 'down');

/**
 * A boss's chamber: the middle of it, and how far either side he can go once he is in. It is as
 * wide as the picture, less a little, so its walls are the edges of what he sees.
 */
export const CHAMBER = 150;
export const chamberOf = (actor: Pick<Actor, 'kind' | 'home'>) =>
	actor.home.x + (actor.kind === 'k8s' ? TILE : TILE / 2);

/** How many stomps a boss takes. */
export const stompsOf = (actor: Pick<Actor, 'kind'>) =>
	actor.kind === 'mgmt'
		? PACE.mgmtStomps
		: actor.kind === 'nega'
			? PACE.negaStomps
			: PACE.k8sStomps;

/** How far out of his pipeline the recruiter is: 0 hidden, 1 all the way up. Everyone else: 1. */
export function shown(actor: Actor): number {
	if (actor.kind !== 'recruiter' && actor.kind !== 'product') return 1;
	const part = Math.min(actor.clock / PACE.recruiterMove, 1);
	if (actor.mode === 'rising') return part;
	if (actor.mode === 'sinking') return 1 - part;
	return actor.mode === 'up' ? 1 : 0;
}

/** Whether touching it means anything: not when defeated, flat on the floor, or down a pipeline. */
/** A friend: someone who follows the hero and is never in his way. */
export const isFriend = (actor: Pick<Actor, 'kind'>) =>
	actor.kind === 'felead' || actor.kind === 'belead';

export const solidNow = (actor: Actor) =>
	!isFriend(actor) && actor.mode !== 'gone' && actor.mode !== 'down' && shown(actor) > 0.5;

const solid = (level: Level, col: number, row: number) => tileAt(level, col, row) !== 'air';

/** A step along the floor: at a wall or an edge, turn round instead. */
function walk(actor: Actor, speed: number, level: Level): Actor {
	const x = actor.x + actor.dir * speed * DT;
	const body = bodyOf(actor);
	const front = actor.dir > 0 ? x + body.dx + body.width : x + body.dx;
	const col = Math.floor(front / TILE);
	// The row its feet are in, however tall it is.
	const row = Math.floor((actor.y + body.dy + body.height - 1) / TILE);
	const blocked = solid(level, col, row) || !solid(level, col, row + 1);
	return blocked ? { ...actor, dir: actor.dir > 0 ? -1 : 1 } : { ...actor, x };
}

/** Where its feet are, and the columns it stands over. */
function footing(actor: Actor) {
	const body = bodyOf(actor);
	const feet = actor.y + body.dy + body.height;
	const left = Math.floor((actor.x + body.dx) / TILE);
	const right = Math.floor((actor.x + body.dx + body.width - 0.001) / TILE);
	return { body, feet, left, right };
}

/** Whether it is standing on something. */
export function onFloor(actor: Actor, level: Level): boolean {
	const { feet, left, right } = footing(actor);
	if (actor.vy < 0 || feet % TILE !== 0) return false;
	return solid(level, left, feet / TILE) || solid(level, right, feet / TILE);
}

/** What is just in front of its feet: a wall, a drop, or neither. */
function ahead(actor: Actor, dir: 1 | -1, level: Level) {
	const { body, feet } = footing(actor);
	const front = actor.x + body.dx + (dir > 0 ? body.width + 1 : -2);
	const col = Math.floor(front / TILE);
	const row = Math.floor((feet - 1) / TILE);
	return { col, row, wall: solid(level, col, row), drop: !solid(level, col, row + 1) };
}

/**
 * A step for someone with weight: sideways at `vx` until a wall, then down (or up) until a floor
 * or a ceiling. With `jump`, and its feet on the floor, it leaves the ground. Off the bottom of
 * the level, it is gone.
 */
function weighed(actor: Actor, vx: number, level: Level, jump: boolean): Actor {
	const body = bodyOf(actor);
	let vy =
		jump && onFloor(actor, level) ? -PACE.leap : Math.min(actor.vy + PACE.gravity * DT, PACE.fall);
	let x = actor.x + vx * DT;
	const top = Math.floor((actor.y + body.dy) / TILE);
	const bottom = Math.floor((actor.y + body.dy + body.height - 0.001) / TILE);
	if (vx !== 0) {
		const col = Math.floor((x + body.dx + (vx > 0 ? body.width - 0.001 : 0)) / TILE);
		// Flush against the wall, so the next look ahead finds it.
		for (let row = top; row <= bottom; row++)
			if (solid(level, col, row))
				x = vx > 0 ? col * TILE - body.dx - body.width : (col + 1) * TILE - body.dx;
	}
	let y = actor.y + vy * DT;
	const left = Math.floor((x + body.dx) / TILE);
	const right = Math.floor((x + body.dx + body.width - 0.001) / TILE);
	const edge = vy > 0 ? y + body.dy + body.height - 0.001 : y + body.dy;
	const row = Math.floor(edge / TILE);
	if (solid(level, left, row) || solid(level, right, row)) {
		y = vy > 0 ? row * TILE - body.dy - body.height : (row + 1) * TILE - body.dy;
		vy = 0;
	}
	if (y > level.height) return { ...actor, mode: 'gone' };
	return { ...actor, x, y, vy };
}

/**
 * Legal's contract, if it is out: a strip along the floor from his feet towards the side he
 * faces. Touching it hurts; it cannot be stomped, only jumped.
 */
export function contractOf(
	actor: Actor,
): { x: number; y: number; width: number; height: number } | null {
	if (actor.kind !== 'legal' || actor.mode === 'gone') return null;
	const out =
		actor.clock < PACE.legalRoll
			? actor.clock / PACE.legalRoll
			: actor.clock < PACE.legalRoll + PACE.legalLie
				? 1
				: Math.max(1 - (actor.clock - PACE.legalRoll - PACE.legalLie) / PACE.legalRoll, 0);
	const width = Math.round(PACE.legalReach * out);
	if (width <= 0) return null;
	const from = actor.dir > 0 ? actor.x + TILE : actor.x - width;
	return { x: from, y: actor.y + TILE - 4, width, height: 4 };
}

/** Something thrown from (x, y) straight at the hero. */
function aimed(
	kind: Shot['kind'],
	x: number,
	y: number,
	hero: Spot,
	pace: number = PACE.shot,
): Shot {
	const dx = hero.x - x;
	const dy = hero.y - y;
	const far = Math.hypot(dx, dy) || 1;
	return { kind, x, y, vx: (dx / far) * pace, vy: (dy / far) * pace, age: 0 };
}

/**
 * Whatever flies never shoots upwards: with the hero above where its shot would start, it holds
 * fire. So what it throws goes level or down, and coming down on it from above is always safe.
 */
const below = (hero: Spot, y: number) => hero.y >= y;

export interface Acted {
	actor: Actor;
	shot: Shot | null;
	/** Someone new: a pod, out of Kubernetes. */
	born?: Actor;
}

const still = (actor: Actor): Acted => ({ actor, shot: null });

/**
 * A ticket, lobbed: thrown up and over so that it comes down where the hero is standing now.
 */
function lobbed(x: number, y: number, hero: Spot): Shot {
	const vx = (hero.x - x) / PACE.lob;
	const vy = (hero.y - y) / PACE.lob - (PACE.gravity * PACE.lob) / 2;
	return { kind: 'ticket', x, y, vx, vy, age: 0 };
}

/**
 * The recruiter's round: down the pipeline, up, one offer, down again. Product's too, out of a
 * door: up, a ticket lobbed over, down again.
 */
function recruit(actor: Actor, dx: number, hero: Spot): Acted {
	const to = (mode: Actor['mode']): Acted => still({ ...actor, mode, clock: 0, cool: 1 });
	const y = actor.home.y + TILE * (1 - shown(actor));
	const here = { ...actor, y };
	switch (actor.mode) {
		case 'hidden': {
			const ready = actor.clock >= PACE.recruiterDown && Math.abs(dx) > PACE.recruiterShy;
			return ready ? to('rising') : still(here);
		}
		case 'rising':
			return actor.clock >= PACE.recruiterMove ? to('up') : still(here);
		case 'sinking':
			return actor.clock >= PACE.recruiterMove ? to('hidden') : still(here);
		case 'up': {
			if (actor.clock >= PACE.recruiterUp) return to('sinking');
			const throws =
				actor.cool > 0 && actor.clock >= PACE.recruiterAim && Math.abs(dx) < PACE.recruiterNear;
			if (!throws) return still(here);
			return {
				actor: { ...here, cool: 0 },
				shot:
					actor.kind === 'product'
						? lobbed(actor.x + TILE / 2, y + 2, hero)
						: aimed('offer', actor.x + TILE / 2, y + 6, hero),
			};
		}
		default:
			return still(actor);
	}
}

/**
 * One step of one enemy. `hero` is where the hero's middle is, and whether he is on his way up:
 * Product jumps when he does.
 */
export function act(
	before: Actor,
	hero: Spot & { rising?: boolean; air?: boolean },
	level: Level,
): Acted {
	if (before.mode === 'gone') return still(before);
	const actor = { ...before, clock: before.clock + DT };
	// How far the hero is from its middle, whatever its size.
	const body = bodyOf(actor);
	const dx = hero.x - (actor.x + body.dx + body.width / 2);
	const towards = dx < 0 ? -1 : 1;
	switch (actor.kind) {
		case 'python':
			return still(walk(actor, PACE.python, level));
		case 'php':
			if (actor.mode !== 'down') return still(walk(actor, PACE.php, level));
			return still(actor.clock >= PACE.phpDown ? { ...actor, mode: 'walk', clock: 0 } : actor);
		case 'java':
			if (actor.mode === 'wait' && Math.abs(dx) < PACE.javaNear)
				return still({ ...actor, mode: 'warm', clock: 0, dir: towards });
			if (actor.mode === 'warm' && actor.clock >= PACE.javaWarmUp)
				return still({ ...actor, mode: 'charge', clock: 0, dir: towards });
			return still(actor.mode === 'charge' ? walk(actor, PACE.java, level) : actor);
		case 'node': {
			const floated = {
				...actor,
				x: actor.home.x + Math.sin(actor.clock * 0.8) * PACE.nodeDrift,
				y: actor.home.y + Math.sin(actor.clock * 2.2) * PACE.nodeBob,
				dir: towards,
				cool: actor.cool - DT,
			} satisfies Actor;
			const near = Math.abs(dx) < PACE.nodeNear && Math.abs(hero.y - floated.y) < 64;
			if (floated.cool > 0 || !near || !below(hero, floated.y + 6)) return still(floated);
			return {
				actor: { ...floated, cool: PACE.nodeEvery },
				shot: aimed('bug', floated.x + TILE / 2, floated.y + 6, hero),
			};
		}
		case 'recruiter':
			return recruit(actor, dx, hero);
		case 'ios':
			// It follows him about, like a salesman.
			return still(walk({ ...actor, dir: towards }, PACE.ios, level));
		case 'extra':
			return still(walk(actor, PACE.extras[actor.size] ?? PACE.ios, level));
		case 'android': {
			// Its eyes have glowed long enough: one bolt, at wherever he is now.
			if (actor.mode === 'warm') {
				if (actor.clock < PACE.androidWarn) return still({ ...actor, dir: towards });
				return {
					actor: { ...actor, mode: 'fire', clock: 0, dir: towards },
					shot: aimed('laser', actor.x + TILE / 2 - 3, actor.y + 2, hero, PACE.laser),
				};
			}
			if (actor.mode === 'fire')
				return still(
					actor.clock >= PACE.androidFire ? { ...actor, mode: 'walk', clock: 0 } : actor,
				);
			// After a walk, with the hero in range, it turns to him and its eyes start to glow.
			const ready = actor.clock >= PACE.androidWalk && Math.abs(dx) < PACE.androidNear;
			if (ready) return still({ ...actor, mode: 'warm', clock: 0, dir: towards });
			return still(walk(actor, PACE.android, level));
		}
		case 'web':
			return still(walk(actor, actor.stomps > 0 ? PACE.webBare : PACE.web, level));
		case 'rest': {
			const close = Math.abs(dx) < PACE.restNear && Math.abs(hero.y - actor.y) < 56;
			if (actor.mode === 'wait')
				return still(close ? { ...actor, mode: 'charge', clock: 0 } : actor);
			// Stateless: after a while it no longer knows what it was running at.
			if (actor.clock >= PACE.restAwake) return still({ ...actor, mode: 'wait', clock: 0 });
			return still(walk({ ...actor, dir: towards }, PACE.rest, level));
		}
		case 'kafka': {
			const flown = {
				...actor,
				x: actor.home.x + Math.sin(actor.clock * 0.7) * PACE.kafkaDrift,
				y: actor.home.y + Math.sin(actor.clock * 1.9) * PACE.kafkaBob,
				dir: towards,
				cool: actor.cool - DT,
			} satisfies Actor;
			const far = Math.abs(dx) > PACE.kafkaNear;
			if (flown.cool > 0 || far || !below(hero, flown.y + TILE)) return still(flown);
			return {
				actor: { ...flown, cool: PACE.kafkaEvery },
				shot: aimed('event', flown.x + TILE, flown.y + TILE, hero),
			};
		}
		case 'third':
			return still(unreliable(actor, towards, level));
		case 'whale': {
			if (actor.clock >= PACE.whaleLife) return still({ ...actor, mode: 'gone' });
			// Still falling out of Kubernetes: down to the floor, then off towards the hero.
			if (actor.mode === 'warm') {
				const y = Math.min(actor.y + PACE.whaleFall * DT, actor.home.y);
				return still(
					y < actor.home.y ? { ...actor, y } : { ...actor, y, mode: 'walk', dir: towards },
				);
			}
			const hopped = walk({ ...actor, y: actor.home.y }, PACE.whale, level);
			const hop = Math.abs(Math.sin(actor.clock * 7)) * PACE.whaleHop;
			return still({ ...hopped, y: actor.home.y - hop });
		}
		case 'k8s':
			return orchestrate(actor, dx, hero);
		case 'mgmt':
			return manage(actor, dx, hero, level);
		case 'nega':
			return oppose(actor, hero);
		case 'product':
			return recruit(actor, dx, hero);
		case 'felead':
		case 'belead': {
			// The two leads: wherever he goes, they go. Left behind, or down a hole, they catch up.
			const keep = actor.kind === 'felead' ? PACE.leadClose : PACE.leadClose * 2;
			const lost = Math.abs(dx) > PACE.leadFar || actor.y > level.height - TILE;
			if (lost)
				return still({
					...actor,
					x: hero.x - towards * keep - TILE / 2,
					y: hero.y - PACE.leadDrop,
					vy: 0,
					dir: towards,
				});
			const far = Math.abs(dx) > keep;
			const way = ahead(actor, towards, level);
			const jump = hero.rising === true || (far && (way.wall || way.drop));
			const moved = weighed({ ...actor, dir: towards }, far ? towards * PACE.lead : 0, level, jump);
			// Never gone: off the bottom, they come back beside him on the next step.
			return still(moved.mode === 'gone' ? { ...actor, y: level.height } : moved);
		}
		case 'marketing': {
			// On her flying stage, in a slow loop. Like everyone who flies, she never throws upwards.
			const flown = {
				...actor,
				x: actor.home.x + Math.sin(actor.clock * 0.7) * PACE.marketingDrift,
				y: actor.home.y + Math.sin(actor.clock * 1.9) * PACE.marketingBob,
				dir: towards,
				cool: actor.cool - DT,
			} satisfies Actor;
			const far = Math.abs(dx) > PACE.marketingNear;
			if (flown.cool > 0 || far || !below(hero, flown.y + 4)) return still(flown);
			return {
				actor: { ...flown, cool: PACE.marketingEvery, step: actor.step + 1 },
				shot: {
					...aimed('buzz', flown.x + TILE / 2, flown.y + 6, hero, PACE.buzz),
					word: actor.step,
				},
			};
		}
		case 'legal': {
			// He picks his side as each round starts, and keeps it while the contract is out.
			const round = PACE.legalRoll * 2 + PACE.legalLie + PACE.legalWait;
			if (actor.clock >= round) return still({ ...actor, clock: 0, dir: towards });
			return still(actor.clock <= DT ? { ...actor, dir: towards } : actor);
		}
		case 'data': {
			const walked = { ...walk(actor, PACE.data, level), cool: actor.cool - DT } satisfies Actor;
			if (walked.cool > 0 || Math.abs(dx) > PACE.dataNear) return still(walked);
			return {
				actor: { ...walked, cool: PACE.dataEvery },
				shot: aimed('dashboard', walked.x + 12, walked.y + 6, hero),
			};
		}
		case 'care': {
			const sat = { ...actor, dir: towards, cool: actor.cool - DT } satisfies Actor;
			if (sat.cool > 0 || Math.abs(dx) > PACE.careNear) return still(sat);
			return {
				actor: { ...sat, cool: PACE.careEvery },
				shot: null,
				born: { ...spawn({ kind: 'issue', x: actor.x, y: actor.y }), dir: towards },
			};
		}
		case 'issue':
			if (actor.clock >= PACE.issueLife) return still({ ...actor, mode: 'gone' });
			return still(walk(actor, PACE.issue, level));
		case 'sales': {
			// He sprints. A wall turns him round; a pit he can clear, he jumps; a wider one turns him too.
			let { dir } = actor;
			let jump = false;
			if (onFloor(actor, level)) {
				const way = ahead(actor, dir, level);
				const lands = Array.from(
					{ length: PACE.salesGap },
					(_, gap) => way.col + dir * (gap + 1),
				).some((col) => solid(level, col, way.row + 1) && !solid(level, col, way.row));
				if (way.wall || (way.drop && !lands)) dir = dir > 0 ? -1 : 1;
				else jump = way.drop;
			}
			const moved = weighed({ ...actor, dir }, dir * PACE.sales, level, jump);
			const cooled = { ...moved, cool: actor.cool - DT } satisfies Actor;
			if (cooled.mode === 'gone' || cooled.cool > 0 || Math.abs(dx) > PACE.salesNear)
				return still(cooled);
			return {
				actor: { ...cooled, cool: PACE.salesEvery },
				shot: aimed('contract', cooled.x + TILE / 2, cooled.y + 6, hero),
			};
		}
	}
}

/**
 * The third party's moods, in order, over and over: tired (latency), then flat out, faster than
 * the hero can run. Never the same length twice running, so nobody can count on it.
 */
const MOODS = [
	{ mode: 'wait', pace: 0, lasts: 2.2 },
	{ mode: 'charge', pace: 170, lasts: 1.6 },
	{ mode: 'wait', pace: 0, lasts: 1.4 },
	{ mode: 'charge', pace: 190, lasts: 1.2 },
	{ mode: 'wait', pace: 0, lasts: 2.6 },
	{ mode: 'charge', pace: 150, lasts: 2 },
] as const;

function unreliable(actor: Actor, towards: 1 | -1, level: Level): Actor {
	const mood = MOODS[actor.step % MOODS.length] ?? MOODS[0];
	if (actor.clock >= mood.lasts) {
		const step = actor.step + 1;
		const next = MOODS[step % MOODS.length] ?? MOODS[0];
		// It picks its direction as it sets off, and keeps it: it can be dodged.
		return { ...actor, step, mode: next.mode, clock: 0, dir: towards };
	}
	return mood.mode === 'wait' ? actor : walk(actor, mood.pace, level);
}

/** The middle of Kubernetes's arena: it is written in the tile just left of it, on the floor. */
const arenaOf = (actor: Actor) => ({ x: actor.home.x + TILE, floor: actor.home.y + TILE });

/** Towards a place, at a glide. */
const glide = (from: number, to: number, pace: number = PACE.k8sGlide) =>
	from < to ? Math.min(from + pace * DT, to) : Math.max(from - pace * DT, to);

/**
 * Kubernetes: asleep in mid-air until the hero comes. Then, round and round: up high, sweeping
 * and raining YAML; mid-air, throwing whales, failed builds and SSO padlocks; and down by one of
 * the two steps, pending, which is the only time it can be stomped.
 */
function orchestrate(actor: Actor, dx: number, hero: Spot): Acted {
	if (actor.mode === 'wait')
		return still(
			Math.abs(dx) < PACE.k8sNear ? { ...actor, mode: 'high', clock: 0, cool: 1 } : actor,
		);
	const arena = arenaOf(actor);
	const angry = actor.stomps >= PACE.k8sAngry ? 1 : 0;
	const place = actor.mode === 'high' || actor.mode === 'throw' ? actor.mode : 'pending';
	// The next place, once this one's time is up.
	const lasts = { high: PACE.k8sHigh, throw: PACE.k8sThrow, pending: PACE.k8sPending }[place][
		angry
	];
	if (actor.clock >= lasts) {
		const next = ({ high: 'throw', throw: 'pending', pending: 'high' } as const)[place];
		// Each time it comes down, it is by the other step.
		const size = next === 'pending' ? actor.size + 1 : actor.size;
		return still({ ...actor, mode: next, clock: 0, cool: 0.6, size });
	}
	const side = actor.size % 2 === 0 ? 1 : -1;
	const target = {
		high: arena.x + Math.sin(actor.clock * 1.6) * PACE.k8sSweep,
		throw: arena.x + Math.sin(actor.clock * 1.1) * (PACE.k8sSweep / 2),
		pending: arena.x + side * PACE.k8sReach,
	}[place];
	const moved = {
		...actor,
		x: glide(actor.x, target - TILE * 1.5),
		y: glide(actor.y, arena.floor - PACE.k8sUp[place]),
		cool: actor.cool - DT,
	} satisfies Actor;
	if (place === 'pending' || moved.cool > 0) return still(moved);
	const middle = { x: moved.x + TILE * 1.5, y: moved.y + TILE * 3 };
	// Up high it rains YAML, straight down.
	if (place === 'high')
		return {
			actor: { ...moved, cool: PACE.k8sRain[angry] },
			shot: { kind: 'yaml', x: middle.x - 3, y: middle.y - 8, vx: 0, vy: PACE.yaml, age: 0 },
		};
	// In mid-air it throws, in turn: a whale, a failed build along the floor, an SSO padlock.
	const thrown = { ...moved, cool: PACE.k8sEvery[angry], step: actor.step + 1 };
	const what = actor.step % 3;
	if (what === 0)
		return {
			actor: thrown,
			shot: null,
			born: {
				...spawn({ kind: 'whale', x: middle.x - 12, y: arena.floor - TILE }),
				y: middle.y - TILE,
				mode: 'warm',
			},
		};
	const towards = hero.x < middle.x ? -1 : 1;
	if (what === 1)
		return {
			actor: thrown,
			shot: {
				kind: 'build',
				x: middle.x - 6,
				y: arena.floor - 12,
				vx: towards * PACE.build,
				vy: 0,
				age: 0,
			},
		};
	return { actor: thrown, shot: { ...aimed('sso', middle.x - 6, middle.y - 8, hero), age: 0 } };
}

/**
 * Management: asleep on his feet until the hero comes. Then, round after round: he runs to one
 * end of his arena, hops all the way back, and his phone rings. He stops to take the call, which
 * is the only time a stomp counts. He throws things all the while he is moving.
 */
function manage(actor: Actor, dx: number, hero: Spot, level: Level): Acted {
	if (actor.mode === 'down') return still(weighed(actor, 0, level, false));
	const towards = dx < 0 ? -1 : 1;
	if (actor.mode === 'wait')
		return still(
			Math.abs(dx) < PACE.mgmtNear
				? {
						...actor,
						mode: 'throw',
						clock: 0,
						cool: PACE.mgmtFirst,
						size: 0,
						dir: towards > 0 ? -1 : 1,
					}
				: actor,
		);
	const angry = actor.stomps >= PACE.mgmtAngry ? 1 : 0;
	// On the phone: he stands where he is.
	if (actor.mode === 'pending') {
		const stood = weighed(actor, 0, level, false);
		return still(
			actor.clock >= (PACE.mgmtOut[angry] ?? 3)
				? {
						...stood,
						mode: 'throw',
						clock: 0,
						cool: 0.6,
						size: 0,
						dir: stood.x + 15 > actor.home.x + TILE / 2 ? -1 : 1,
					}
				: stood,
		);
	}
	// Always the same round, so that it can be learned (owner): he runs to one end of his arena,
	// turns, hops all the way back to the other, and there his phone rings. `size` is which part
	// he is at: 0 running, 1 hopping back.
	const middle = actor.x + 15;
	const centre = actor.home.x + TILE / 2;
	const hopping = actor.size === 1;
	const atEnd =
		actor.dir > 0 ? middle >= centre + PACE.mgmtReach : middle <= centre - PACE.mgmtReach;
	const grounded = onFloor(actor, level);
	if (atEnd && grounded) {
		// The end of the run: round he turns. The end of the hops: the phone.
		if (hopping) return still({ ...actor, mode: 'pending', clock: 0, size: 0 });
		return still({ ...actor, dir: actor.dir > 0 ? -1 : 1, size: 1 });
	}
	const moved = hopping
		? weighed(actor, actor.dir * PACE.mgmtHop, level, grounded)
		: weighed(actor, actor.dir * PACE.mgmtPace, level, false);
	const cooled = { ...moved, cool: actor.cool - DT } satisfies Actor;
	if (cooled.cool > 0) return still(cooled);
	const thrown = {
		...cooled,
		cool: PACE.mgmtEvery[angry] ?? 1,
		step: actor.step + 1,
	} satisfies Actor;
	const hand = { x: moved.x + 15, y: moved.y + 18 };
	const floor = actor.home.y + TILE;
	const what = actor.step % 4;
	if (what === 0) return { actor: thrown, shot: aimed('p0', hand.x, hand.y, hero) };
	if (what === 1)
		return {
			actor: thrown,
			shot: {
				kind: 'urgent',
				x: hero.x - 3,
				y: hero.y - PACE.urgentDrop,
				vx: 0,
				vy: PACE.urgent,
				age: 0,
			},
		};
	if (what === 2)
		return {
			actor: thrown,
			shot: { kind: 'money', x: hand.x, y: floor - 9, vx: towards * PACE.money, vy: 0, age: 0 },
		};
	return { actor: thrown, shot: aimed('reorg', hand.x, hand.y - 10, hero) };
}

/**
 * The Negative Architect: the opposite of whatever the hero does. The hero goes left, he goes
 * right; the hero jumps, he ducks, and stays where he is, which is when he can be landed on.
 */
function oppose(actor: Actor, hero: Spot & { air?: boolean }): Acted {
	const middle = actor.home.x + TILE / 2;
	if (actor.mode === 'wait')
		return still(
			Math.abs(hero.x - middle) < PACE.negaNear
				? { ...actor, mode: 'walk', clock: 0, cool: 1.5 }
				: actor,
		);
	const faces = hero.x < actor.x + TILE / 2 ? -1 : 1;
	// `fire` is him ducking: the hero is in the air.
	if (hero.air) return still({ ...actor, mode: 'fire', dir: faces });
	const mirrored = Math.min(
		Math.max(middle * 2 - hero.x, middle - PACE.negaReach),
		middle + PACE.negaReach,
	);
	const x = glide(actor.x, mirrored - TILE / 2, PACE.nega);
	const stood = { ...actor, mode: 'walk', x, dir: faces, cool: actor.cool - DT } satisfies Actor;
	if (stood.cool > 0) return still(stood);
	return {
		actor: { ...stood, cool: PACE.negaEvery[actor.stomps] ?? 1.3 },
		shot: aimed('question', x + TILE / 2, actor.y + 4, hero),
	};
}

/**
 * What a stomp does: Python and Node are gone, Java needs three, PHP only goes down, and the
 * recruiter ducks back into his pipeline: he will be in touch. In level 2: Web loses its banner
 * first; Android, Kafka, REST, a whale and anything sold separately are gone, and the third party
 * does not feel it. Kubernetes feels it only while pending, and then goes
 * straight back up. (iOS breaks open: `split`.) In level 3, Product and Sales go with one.
 */
export function stomp(actor: Actor): Actor {
	// Nobody can kill a third party.
	if (actor.kind === 'third') return actor;
	// Management feels it only while he is out of office. The last one, and he gives in: he stays.
	if (actor.kind === 'mgmt') {
		if (actor.mode !== 'pending') return actor;
		const stomps = actor.stomps + 1;
		return stomps >= PACE.mgmtStomps
			? { ...actor, stomps, mode: 'down', clock: 0 }
			: { ...actor, stomps, mode: 'throw', clock: 0, cool: 1, size: 0 };
	}
	if (actor.kind === 'nega') {
		const stomps = actor.stomps + 1;
		return stomps >= PACE.negaStomps
			? { ...actor, stomps, mode: 'gone' }
			: { ...actor, stomps, mode: 'walk', clock: 0, cool: 1 };
	}
	if (actor.kind === 'k8s') {
		if (actor.mode !== 'pending') return actor;
		const stomps = actor.stomps + 1;
		return stomps >= PACE.k8sStomps
			? { ...actor, stomps, mode: 'gone' }
			: { ...actor, stomps, mode: 'high', clock: 0, cool: 1 };
	}
	if (actor.kind === 'kafka' || actor.kind === 'android') {
		const stomps = actor.stomps + 1;
		const enough = actor.kind === 'kafka' ? PACE.kafkaStomps : PACE.androidStomps;
		return stomps >= enough
			? { ...actor, stomps, mode: 'gone' }
			: { ...actor, stomps, mode: 'walk', clock: 0 };
	}
	// The first one only takes Web's cookie banner off.
	if (actor.kind === 'web' && actor.stomps === 0) return { ...actor, stomps: 1 };
	if (actor.kind === 'php') return { ...actor, mode: 'down', clock: 0 };
	if (actor.kind === 'recruiter') return { ...actor, mode: 'sinking', clock: 0 };
	// The leads are on his side: nothing he does lands on them.
	if (isFriend(actor)) return actor;
	if (actor.kind === 'java') {
		const stomps = actor.stomps + 1;
		return stomps >= PACE.javaStomps
			? { ...actor, stomps, mode: 'gone' }
			: { ...actor, stomps, mode: 'warm', clock: 0 };
	}
	return { ...actor, mode: 'gone' };
}

/** iOS, stomped: everything sold separately falls out and runs off, both ways. */
export function split(actor: Actor): Actor[] {
	return [0, 1, 2, 3].map((size) => ({
		...actor,
		kind: 'extra',
		size,
		x: actor.x + (size - 1.5) * 6,
		dir: size % 2 === 0 ? -1 : 1,
		mode: 'walk',
		clock: 0,
	}));
}

/**
 * What touching it costs in story points, when it is a purchase and not a hit: iOS, and anything
 * sold separately. With no points to pay with, it costs connections, like a hit from anyone.
 */
export const takes = (actor: Actor, points: number): number => {
	const price = actor.kind === 'ios' ? PACE.iosPrice : actor.kind === 'extra' ? PACE.extraPrice : 0;
	return Math.min(price, points);
};

/** A shot's next step, or `null` once it has hit something or gone stale. `hero` is his middle. */
export function fly(shot: Shot, level: Level, hero: Spot): Shot | null {
	// The SSO padlock keeps turning towards him, and no wall stops it. Nor a change of position.
	if (shot.kind === 'sso' || shot.kind === 'reorg') {
		const dx = hero.x - shot.x;
		const dy = hero.y - shot.y;
		const far = Math.hypot(dx, dy) || 1;
		const x = shot.x + (dx / far) * PACE.sso * DT;
		const y = shot.y + (dy / far) * PACE.sso * DT;
		return shot.age > PACE.ssoLife ? null : { ...shot, x, y, age: shot.age + DT };
	}
	// A ticket was lobbed: it comes down again.
	const vy = shot.kind === 'ticket' ? shot.vy + PACE.gravity * DT : shot.vy;
	const next = {
		...shot,
		vy,
		x: shot.x + shot.vx * DT,
		y: shot.y + vy * DT,
		age: shot.age + DT,
	};
	const hit = solid(level, Math.floor((next.x + 3) / TILE), Math.floor((next.y + 4) / TILE));
	return hit || next.age > PACE.shotLife ? null : next;
}

/**
 * After a conversation, nobody picks up mid-attack: an Android that was building up to a shot
 * goes back to walking. (What was in the air is cleared by the rules: see `readOn`.)
 */
export const calmed = (actor: Actor): Actor =>
	actor.kind === 'android' && (actor.mode === 'warm' || actor.mode === 'fire')
		? { ...actor, mode: 'walk', clock: 0 }
		: actor;
