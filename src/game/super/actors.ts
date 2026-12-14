// The enemies and how each one behaves. Pure functions, one fixed step at a time.
// See docs/adr/0018-game-super-ale.md
import { DT } from './hero';
import { type Kind, type Level, OFFICES, type Spot, TILE, tileAt } from './level';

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
	issue: { dx: 4, dy: 9, width: 8, height: 7 },
	// Management is 30×40: his solid part is the man, from the top of his head to his shoes.
	mgmt: { dx: 7, dy: 1, width: 16, height: 38 },
	extra: { dx: 3, dy: 5, width: 10, height: 10 },
};

/**
 * How many times bigger than its 16×16 picture the AI is drawn: it shrinks with every stomp, as
 * its prompt is cut. Large, medium, small.
 */
export const aiScale = (stomps: number) => Math.max(3 - stomps, 1);

export const bodyOf = (actor: Pick<Actor, 'kind'> & { stomps?: number }) => {
	if (actor.kind === 'ai') {
		const scale = aiScale(actor.stomps ?? 0);
		return { dx: 2 * scale, dy: scale, width: 12 * scale, height: 15 * scale };
	}
	return BODIES[actor.kind] ?? BODY;
};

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
	 * Management has weight: he falls at `gravity`, no faster than `fall`, and jumps at `leap`,
	 * the hero's own numbers.
	 */
	gravity: 900,
	fall: 360,
	leap: 312,
	/**
	 * A ticket out of Product's door is lobbed: up and over, down `lob` seconds later where the
	 * hero was standing.
	 */
	lob: 1.1,
	/**
	 * The AI, level 1's boss. It wakes when the hero is `aiNear`, and stands where it is. It talks
	 * for `aiTalk` (by how many stomps it has taken), throwing something every `aiEvery`: a wall
	 * of text along the floor at `wall`, then an apology straight at him, in turn. Then it thinks
	 * for `aiThink`, which is the only time a stomp counts. Each stomp cuts its prompt: it shrinks.
	 * `aiStomps` of them and it answers in one word.
	 */
	aiNear: 150,
	aiStomps: 3,
	aiFirst: 1.6,
	aiTalk: [5, 4.4, 3.8],
	aiThink: [3.4, 3.2, 3],
	aiEvery: [1.6, 1.3, 1.1],
	wall: 90,
	/**
	 * It delegates: each time it has done thinking, a sub-agent walks off from it, at `agent`.
	 * Half-way through its `agentLife` a sub-agent delegates once more, and then it is done.
	 */
	agent: 34,
	agentLife: 9,
	/**
	 * A department's door: what comes out of it, and how often, at a hero within `officeNear`.
	 * Never while he is closer than `officeShy`: nothing is thrown point blank.
	 */
	officeNear: 150,
	officeShy: 30,
	officeEvery: [3.4, 3.2, 2.8, 3, 0],
	/** A buzzword flies at this pace. */
	buzz: 70,
	/**
	 * Legal's door rolls a contract along the floor towards the hero and back: this long to unroll
	 * to `legalReach`, to lie there, to roll up, and to wait.
	 */
	legalReach: 64,
	legalRoll: 1.2,
	legalLie: 0.8,
	legalWait: 1,
	/** An issue out of customer care's door walks at `issue`, and closes itself after `issueLife`. */
	issue: 40,
	issueLife: 8,
	/**
	 * Management wakes when the hero is this close. All the while he is moving he throws
	 * something every `mgmtEvery` (calm, then angry: from `mgmtAngry` stomps on), in turn: a P0
	 * straight at him, an URGENT down on his head from `urgentDrop` above, money along the floor,
	 * and a change of position that drifts after him. At the end of each round he is on a call
	 * for `mgmtCall`: the only time a stomp counts. `mgmtStomps` of them and he gives in.
	 */
	mgmtNear: 150,
	mgmtStomps: 3,
	mgmtAngry: 2,
	mgmtEvery: [1.6, 1.2],
	mgmtCall: [4, 3.2],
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
	 * building up to a shot or a whale still falling, and `fire` Android just after one. `high`,
	 * `throw` and `pending` are Kubernetes's three places. For the other two bosses `throw` is the
	 * AI talking and Management on the move, `pending` the AI thinking and Management on a call
	 * (the only time a stomp counts), and `down` either of them beaten: they stay where they are.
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
	/** How fast it is falling, or rising: only Management has weight. */
	vy: number;
}

/** Something in the air that hurts. Two of them can be jumped on: `sso` and `reorg`. */
export interface Shot {
	/**
	 * Node throws bugs, the recruiter job offers, Kafka events: straight at where the hero was.
	 * Android's `laser` too, faster. From Kubernetes: `yaml` falls, `build` (a failed one) rolls along the floor, and `sso` (a
	 * padlock) drifts after him through anything. Out of level 3's doors: a `ticket` (lobbed), a
	 * `buzz`word, a `contract`. From Management: `p0`, `urgent`, `money`, and a `reorg` that
	 * follows him. From the AI: a `wall` of text along the floor, and a `sorry`.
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
		| 'p0'
		| 'urgent'
		| 'money'
		| 'reorg'
		| 'wall'
		| 'sorry';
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
	hunter: 'hidden',
	ai: 'wait',
	rest: 'wait',
	third: 'wait',
	k8s: 'wait',
	mgmt: 'wait',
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
	// So is the AI, at its largest.
	if (kind === 'ai') return aiPlace({ x, y }, 0);
	return { x, y };
}

/** Where the AI's picture starts, at the size it is: its feet on the floor, in the middle of its tile. */
function aiPlace(home: Spot, stomps: number): Spot {
	const size = aiScale(stomps) * TILE;
	return { x: home.x + TILE / 2 - size / 2, y: home.y + TILE - size };
}

export const spawn = ({ kind, x, y, size }: Spot & { kind: Kind; size?: number }): Actor => ({
	kind,
	...placed(kind, x, y),
	home: kind === 'rest' || kind === 'third' ? { x, y: y - TILE } : { x, y },
	dir: -1,
	mode: FIRST_MODE[kind] ?? 'walk',
	clock: 0,
	cool: PACE.nodeEvery,
	stomps: 0,
	size: size ?? 0,
	step: 0,
	vy: 0,
});

/** The ones a level is fought over: while one is awake, the fight is between it and the hero. */
export const isBoss = (actor: Pick<Actor, 'kind'>) =>
	actor.kind === 'k8s' || actor.kind === 'mgmt' || actor.kind === 'ai';

/**
 * Kubernetes is gone when beaten. Management gives in, and stays; so does the AI, small and
 * quiet.
 */
export const beaten = (actor: Actor) =>
	actor.mode === 'gone' ||
	((actor.kind === 'mgmt' || actor.kind === 'ai') && actor.mode === 'down');

/**
 * A boss's chamber: the middle of it, and how far either side he can go once he is in. It is as
 * wide as the picture, less a little, so its walls are the edges of what he sees.
 */
export const CHAMBER = 150;
export const chamberOf = (actor: Pick<Actor, 'kind' | 'home'>) =>
	actor.home.x + (actor.kind === 'k8s' ? TILE : TILE / 2);

/** How many stomps a boss takes. */
export const stompsOf = (actor: Pick<Actor, 'kind'>) =>
	actor.kind === 'mgmt' ? PACE.mgmtStomps : actor.kind === 'ai' ? PACE.aiStomps : PACE.k8sStomps;

/** How far out of his pipeline the recruiter is: 0 hidden, 1 all the way up. Everyone else: 1. */
export function shown(actor: Actor): number {
	if (actor.kind !== 'recruiter' && actor.kind !== 'hunter') return 1;
	const part = Math.min(actor.clock / PACE.recruiterMove, 1);
	if (actor.mode === 'rising') return part;
	if (actor.mode === 'sinking') return 1 - part;
	return actor.mode === 'up' ? 1 : 0;
}

/**
 * Whether touching it means anything: not when defeated, flat on the floor, or down a pipeline.
 * And never a department's door: only what comes out of it.
 */
export const solidNow = (actor: Actor) =>
	actor.kind !== 'office' && actor.mode !== 'gone' && actor.mode !== 'down' && shown(actor) > 0.5;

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
function onFloor(actor: Actor, level: Level): boolean {
	const { feet, left, right } = footing(actor);
	if (actor.vy < 0 || feet % TILE !== 0) return false;
	return solid(level, left, feet / TILE) || solid(level, right, feet / TILE);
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
 * The contract out of Legal's door, if it is out: a strip along the floor from the door towards
 * the hero's side. Touching it hurts; it cannot be stomped, only jumped.
 */
export function contractOf(
	actor: Actor,
): { x: number; y: number; width: number; height: number } | null {
	if (actor.kind !== 'office' || OFFICES[actor.size] !== 'legal') return null;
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
	/** Someone new: a whale out of Kubernetes, a sub-agent out of the AI, an issue out of a door. */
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
 * The recruiter's round: down the pipeline (or whatever he comes out of), up, one offer, down
 * again.
 */
function recruit(actor: Actor, dx: number, hero: Spot): Acted {
	const to = (mode: Actor['mode']): Acted => still({ ...actor, mode, clock: 0, cool: 1 });
	const y = actor.home.y + TILE * (1 - shown(actor));
	const here = { ...actor, y };
	switch (actor.mode) {
		case 'hidden': {
			const ready = actor.clock >= PACE.recruiterDown && Math.abs(dx) > PACE.recruiterShy;
			// Each time he comes up he has a new offer (`step`), and has forgotten the last stomp (`size`).
			return ready
				? still({ ...actor, mode: 'rising', clock: 0, cool: 1, step: actor.step + 1, size: 0 })
				: still(here);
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
				shot: aimed('offer', actor.x + TILE / 2, y + 6, hero),
			};
		}
		default:
			return still(actor);
	}
}

/** One step of one enemy. `hero` is where the hero's middle is. */
export function act(before: Actor, hero: Spot, level: Level): Acted {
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
		case 'hunter':
			return recruit(actor, dx, hero);
		case 'ai':
			return generate(actor, dx, hero);
		case 'agent': {
			if (actor.clock >= PACE.agentLife) return still({ ...actor, mode: 'gone' });
			const walked = walk(actor, PACE.agent, level);
			// Half-way through, it delegates: once, and what it delegates to does not.
			const half = PACE.agentLife / 2;
			if (actor.size > 0 || before.clock >= half || actor.clock < half) return still(walked);
			return {
				actor: walked,
				shot: null,
				born: { ...spawn({ kind: 'agent', x: actor.x, y: actor.y, size: 1 }), dir: walked.dir },
			};
		}
		case 'office':
			return office(actor, dx, hero);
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
		case 'issue':
			if (actor.clock >= PACE.issueLife) return still({ ...actor, mode: 'gone' });
			return still(walk(actor, PACE.issue, level));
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

/**
 * The AI: asleep until the hero comes. Then, round after round: it talks, and throws a wall of
 * text along the floor and an apology at him, in turn; then it thinks, which is the only time a
 * stomp counts. Each time it has done thinking, a sub-agent walks off from it. It never moves:
 * it only gets smaller.
 */
function generate(actor: Actor, dx: number, hero: Spot): Acted {
	const stood = { ...actor, ...aiPlace(actor.home, actor.stomps) } satisfies Actor;
	if (stood.mode === 'down') return still(stood);
	const towards = dx < 0 ? -1 : 1;
	if (stood.mode === 'wait')
		return still(
			Math.abs(dx) < PACE.aiNear
				? { ...stood, mode: 'throw', clock: 0, cool: PACE.aiFirst, dir: towards }
				: stood,
		);
	const round = Math.min(stood.stomps, PACE.aiTalk.length - 1);
	const floor = stood.home.y + TILE;
	const middle = stood.x + (aiScale(stood.stomps) * TILE) / 2;
	if (stood.mode === 'pending') {
		if (stood.clock < (PACE.aiThink[round] ?? 3)) return still({ ...stood, dir: towards });
		// Back to talking, and somebody is delegated to.
		return {
			actor: { ...stood, mode: 'throw', clock: 0, cool: 1, dir: towards },
			shot: null,
			born: { ...spawn({ kind: 'agent', x: middle - TILE / 2, y: floor - TILE }), dir: towards },
		};
	}
	if (stood.clock >= (PACE.aiTalk[round] ?? 4))
		return still({ ...stood, mode: 'pending', clock: 0 });
	const cooled = { ...stood, dir: towards, cool: stood.cool - DT } satisfies Actor;
	if (cooled.cool > 0) return still(cooled);
	const thrown = {
		...cooled,
		cool: PACE.aiEvery[round] ?? 1.2,
		step: stood.step + 1,
	} satisfies Actor;
	if (stood.step % 2 === 0)
		return {
			actor: thrown,
			shot: { kind: 'wall', x: middle - 3, y: floor - 9, vx: towards * PACE.wall, vy: 0, age: 0 },
		};
	return { actor: thrown, shot: aimed('sorry', middle - 3, stood.y + 6, hero) };
}

/**
 * A department's door (`size` says which): things come out of it at a hero who is near, but not
 * right in front of it. Customer care escalates an issue, which walks at him. Product lobs a
 * ticket. Marketing sends a buzzword, a different one each time. Sales throws a contract. Legal
 * rolls one out along the floor and back.
 */
function office(actor: Actor, dx: number, hero: Spot): Acted {
	const towards = dx < 0 ? -1 : 1;
	const which = OFFICES[actor.size];
	if (which === 'legal') {
		const round = PACE.legalRoll * 2 + PACE.legalLie + PACE.legalWait;
		if (actor.clock >= round) return still({ ...actor, clock: 0, dir: towards });
		return still(actor.clock <= DT ? { ...actor, dir: towards } : actor);
	}
	const waited = { ...actor, dir: towards, cool: actor.cool - DT } satisfies Actor;
	const far = Math.abs(dx);
	if (waited.cool > 0 || far > PACE.officeNear || far < PACE.officeShy) return still(waited);
	const sent = {
		...waited,
		cool: PACE.officeEvery[actor.size] ?? 3,
		step: actor.step + 1,
	} satisfies Actor;
	const from = { x: actor.x + TILE / 2, y: actor.y + 6 };
	if (which === 'care')
		return {
			actor: sent,
			shot: null,
			born: { ...spawn({ kind: 'issue', x: actor.x, y: actor.y }), dir: towards },
		};
	if (which === 'product') return { actor: sent, shot: lobbed(from.x, from.y - 4, hero) };
	if (which === 'marketing')
		return {
			actor: sent,
			shot: { ...aimed('buzz', from.x, from.y, hero, PACE.buzz), word: actor.step },
		};
	return { actor: sent, shot: aimed('contract', from.x, from.y, hero) };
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
	return { actor: thrown, shot: aimed('sso', middle.x - 6, middle.y - 8, hero) };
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
			actor.clock >= (PACE.mgmtCall[angry] ?? 3)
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
 * What a stomp does: Python and Node are gone, Java needs three, PHP only goes down, and the
 * recruiter ducks back into his pipeline: he will be in touch. In level 2: Web loses its banner
 * first; Android, Kafka, REST, a whale and anything sold separately are gone, and the third party
 * does not feel it. Kubernetes feels it only while pending, and then goes
 * straight back up. (iOS breaks open: `split`.) An issue out of customer care's door goes with one.
 */
export function stomp(actor: Actor): Actor {
	// Nobody can kill a third party.
	if (actor.kind === 'third') return actor;
	// Management feels it only while he is on a call. The last one, and he gives in: he stays.
	if (actor.kind === 'mgmt') {
		if (actor.mode !== 'pending') return actor;
		const stomps = actor.stomps + 1;
		return stomps >= PACE.mgmtStomps
			? { ...actor, stomps, mode: 'down', clock: 0 }
			: {
					...actor,
					stomps,
					mode: 'throw',
					clock: 0,
					cool: 1,
					size: 0,
					// Off he runs again, towards the far end: the same round as after any call.
					dir: actor.x + 15 > actor.home.x + TILE / 2 ? -1 : 1,
				};
	}
	// The AI feels it only while it is thinking. Each one cuts its prompt; the last, and it is done.
	if (actor.kind === 'ai') {
		if (actor.mode !== 'pending') return actor;
		const stomps = actor.stomps + 1;
		const cut = { ...actor, stomps, ...aiPlace(actor.home, stomps) };
		return stomps >= PACE.aiStomps
			? { ...cut, mode: 'down', clock: 0 }
			: { ...cut, mode: 'throw', clock: 0, cool: 1 };
	}
	// A department's door is a door.
	if (actor.kind === 'office') return actor;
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
	// He will circle back (`size` 1: he says so on his way down).
	if (actor.kind === 'recruiter' || actor.kind === 'hunter')
		return { ...actor, mode: 'sinking', clock: 0, size: 1 };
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
