// The enemies and how each one behaves. Pure functions, one fixed step at a time.
// See docs/adr/0018-game-super-ale.md
import { copy } from '../../content/copy';
import { DT } from '../frame';
import {
	BOSSES,
	type Kind,
	type Level,
	type Spawn,
	type Spot,
	TILE,
	tileAt,
	zoneAt,
} from './level';
import { TINY_HEIGHT, widthOf } from './tiny';

/** An enemy's solid part, inside its 16×16 picture. */
export const BODY = { dx: 2, dy: 4, width: 12, height: 12 } as const;

/** Some are drawn bigger than their picture: twice, or for Postgres three times. */
export const SCALE: Partial<Record<Kind, number>> = {
	endpoint: 2,
	kafka: 2,
	third: 2,
	postgres: 3,
	service: 2,
};

/** The solid part of everyone who is not 16×16, or not shaped like it. */
const BODIES: Partial<
	Record<Kind, typeof BODY | { dx: number; dy: number; width: number; height: number }>
> = {
	endpoint: { dx: 6, dy: 2, width: 20, height: 28 },
	kafka: { dx: 4, dy: 4, width: 24, height: 20 },
	// Postgres is 26×14, three times over: all of it but its trunk and its tail.
	postgres: { dx: 8, dy: 6, width: 62, height: 36 },
	service: { dx: 3, dy: 2, width: 16, height: 12 },
	batch: { dx: 2, dy: 1, width: 12, height: 6 },
	// A piranha is a very small fish, standing on its tail: 5×8.
	piranha: { dx: 0, dy: 0, width: 5, height: 8 },
	third: { dx: 2, dy: 2, width: 26, height: 26 },
	k8s: { dx: 0, dy: 0, width: 40, height: 18 },
	whale: { dx: 1, dy: 5, width: 21, height: 7 },
	// The recruiter's card in the sky: all of it can be landed on.
	pinger: { dx: -44, dy: -14, width: 104, height: 46 },
	// Management is 30×40: his solid part is the man, from the top of his head to his shoes.
	mgmt: { dx: 7, dy: 1, width: 16, height: 38 },
	extra: { dx: 3, dy: 5, width: 10, height: 10 },
	// A recruiter on a winged beast, 44×30: him and the beast's body, not its wings or tail.
	rider: { dx: 8, dy: 6, width: 28, height: 19 },
	// The Nokia 3310, drawn 22×32 over its tile: all of it inside its outline, up to its top.
	nokia: { dx: 0, dy: -14, width: 16, height: 30 },
	// A size up from everyone else, and as much taller: their pictures go four pixels higher.
	android: { dx: 2, dy: -1, width: 12, height: 16 },
	// iOS, drawn 30×30 over its tile: the apple, from the top of it to its feet, not the leaf.
	ios: { dx: -4, dy: -8, width: 24, height: 24 },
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
	// A queue is as long as what is still in it.
	if (actor.kind === 'queue')
		return { dx: 0, dy: 1, width: queueLength(actor.stomps ?? 0), height: 7 };
	return BODIES[actor.kind] ?? BODY;
};

/** How many segments a queue has left after each stomp, and how long that makes it, head included. */
export const QUEUE = [8, 5, 2] as const;
export const queueLength = (stomps: number) =>
	6 + (QUEUE[Math.min(stomps, QUEUE.length - 1)] ?? 2) * 5;

/** How tall Postgres stands: its picture, three times over. */
const POSTGRES_HEIGHT = 42;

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
	 * Level 2. iOS patrols its dip, up and down like the Nokia (owner, 2026-12-17: it used to follow
	 * him, and so waited for him), at nearly his own pace (owner: "really fast… I don't want to be
	 * able to escape"). Stomping it costs this many story points; what falls out of it runs off at
	 * these paces, and stomping each of those costs this many.
	 */
	ios: 90,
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
	/**
	 * The four browsers only walk up and down, each at its own pace: Chrome in a hurry, Internet
	 * Explorer in none. One stomp each.
	 */
	browser: { chrome: 34, explorer: 10, safari: 22, firefox: 28 },
	/**
	 * The Nokia 3310 walks up and down at nearly his pace, and nothing gets rid of it: landing on
	 * it is a bounce, and it walks on. It is jumped (owner).
	 */
	nokia: 100,
	/**
	 * An endpoint is a flytrap, rooted where it is written. It stays shut until the hero is
	 * `endpointNear`, on the floor or over it; then it opens for `endpointWarn`, which is the
	 * warning, snaps `endpointReach` straight at where he is by then, up or down, and back in
	 * `endpointBite`, and stays shut for `endpointRest`. Jumping over it is no way past.
	 */
	endpointNear: 84,
	endpointWarn: 0.35,
	endpointReach: 44,
	endpointBite: 0.6,
	endpointRest: 0.5,
	/**
	 * Postgres sleeps until the hero is `postgresNear` from its middle. It rears for
	 * `postgresWarn`, charges the way he was at `postgres` for `postgresRun`, turning at walls
	 * and edges, and then needs `postgresRest` before anything wakes it again. Nothing gets rid
	 * of it: its back is only somewhere to bounce.
	 */
	postgresNear: 120,
	postgresWarn: 0.7,
	postgres: 84,
	postgresRun: 3.5,
	postgresRest: 1.5,
	/**
	 * A microservice hovers where it is written, bobbing `serviceBob`. With the hero below it and
	 * between `serviceNear` and `serviceFar` to one side, it swoops: down to his height and up
	 * again, `serviceSpan` along, in `serviceSwoop`. It hovers where it came up for `serviceRest`,
	 * and never ends a swoop more than `serviceRange` from where it was written. A flock is
	 * several of them, each on its own time.
	 */
	serviceBob: 3,
	serviceNear: 26,
	serviceFar: 84,
	serviceSpan: 100,
	serviceSwoop: 1.3,
	serviceRest: 1.2,
	serviceDeep: 120,
	serviceRange: 150,
	/** A queue walks, faster the less there is left in it. Each stomp takes what is at its head. */
	queue: [26, 38, 52],
	/**
	 * Batch jobs loop from where they are written, all together and without a rest (owner:
	 * "rolling continuously"): each loop `batchSpan` to one side, `batchDrop` twice down, and back
	 * up, in `batchFlight`. Each loop goes his way, from where he is as it starts.
	 */
	batchFlight: 2.4,
	batchSpan: 56,
	batchDrop: 36,
	/**
	 * A piranha jumps out of the water it is written in every `piranhaEvery`, `piranhaUp` high,
	 * and is back in it `piranhaJump` later. Those in the same water go one after another, left to
	 * right, each as the one before it is at the top.
	 */
	piranhaEvery: 2.8,
	piranhaJump: 1.2,
	piranhaUp: 60,
	/** Kafka flies this far around where it started, and throws an event at the hero this often. */
	kafkaDrift: 40,
	kafkaBob: 14,
	kafkaEvery: 1.6,
	kafkaNear: 160,
	kafkaStomps: 1,
	/**
	 * Kubernetes is a tower, and its eye is all of it that can be touched: `k8sEye` over the floor,
	 * at the right end of its arena, which runs `k8sArena` either side of its middle. It wakes when
	 * he is two tiles into the arena, and goes round: its gaze (`high`), sweeping the floor and
	 * raining fire where it looks; then it drops containers into the arena and throws OOM
	 * fireballs (`throw`); then its gaze again. Only a container kicked back into its eye shuts it
	 * (`pending`), for as long as said: then it can be stomped, and only then. Five stomps. Each
	 * round lasts as long as said (calm, then angry: from `k8sAngry` stomps on).
	 */
	k8sEye: 80,
	k8sArena: 130,
	k8sStomps: 5,
	k8sAngry: 3,
	k8sHigh: [4, 3.2],
	k8sThrow: [4.5, 4.5],
	k8sPending: [3.4, 2.8],
	k8sRain: [0.42, 0.28],
	k8sEvery: [1.1, 0.85],
	/** Its fire falls at this pace, from this far over the floor; an OOM fireball flies at this one. */
	ember: 150,
	emberDrop: 130,
	oom: 100,
	/** A container he stomps flies back at the eye this fast. */
	kick: 260,
	/** How much of the top of the eye is a head: touching it there is a bounce (`headOf`). */
	k8sHead: 9,
	/**
	 * A whale falls out of it at this pace, then hops along at this one, this high, to the left
	 * and away out of the picture (owner: "just walk away on the left side of the screen"); at
	 * the first wall or edge it meets, out of sight by then, it is gone.
	 */
	whaleFall: 140,
	whale: 46,
	whaleHop: 9,
	/**
	 * Where a container Kubernetes drops comes from: a portal that opens `whaleHigh` over the floor
	 * and stays open for `whalePortal` before the whale drops out of it, so that he sees it coming
	 * and gets out of the way (owner: "a small portal opening and they're just falling down").
	 */
	whaleHigh: 96,
	whalePortal: 0.7,
	/**
	 * Management has weight: he falls at `gravity`, no faster than `fall`, the hero's own numbers.
	 */
	gravity: 900,
	fall: 360,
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
	 * A recruiter on a rope takes `roperMove` to come down from the ceiling, and to go back up. One
	 * in a card turns up where it is written, always there, never anywhere else (owner: "they need
	 * to appear in a fixed position, not moving around").
	 */
	roperMove: 1.1,
	/**
	 * A recruiter on a rope comes down only once the hero is this close, so that he is there in
	 * front of him as he gets there (owner: "it comes down in front of me"), and not whenever.
	 */
	roperNear: 8 * 16,
	/**
	 * A card turns up while the hero is between `ahead` short of it and `behind` past it: on iOS's,
	 * from the top of the ramp down into the dip (owner).
	 */
	card: { ahead: 10 * 16, behind: 12 * 16 },
	/**
	 * A recruiter on a winged beast, in hell: over the ground past Docker's forge, and over
	 * Terraform's bridge (owner). Once the hero is between `ahead` short of where it is written and
	 * `behind` past it, and `rest` seconds into the level at least, it makes its pass, once: in
	 * from one side, `span` out, a dive down to where it is written and up again out of the
	 * picture, `high` over it, in `pass` seconds; then it is gone (owner: "2 only, not 3"). It
	 * throws an offer at him at each of `throws`, parts of the way through. Stomped, it is off up
	 * and away for `away`, and gone too. A death brings it back, with everyone.
	 */
	rider: {
		ahead: 6 * 16,
		behind: 12 * 16,
		span: 13 * 16,
		high: 11 * 16,
		pass: 3.4,
		rest: 1.4,
		throws: [0.3, 0.62],
		away: 0.8,
		climb: 260,
	},
	/**
	 * The third party runs on lava: `third` either way from where it is written, `thirdReach` each
	 * side, with a rest of `thirdRest` at each end. It cannot be killed, only bounced off, and
	 * the bounce is a high one (`thirdBounce`): the bodies are the only way across.
	 */
	third: 60,
	thirdReach: 32,
	thirdRest: 0.6,
	thirdBounce: 300,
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
	 * He runs at `mgmtPace` to one end of his arena, `mgmtReach` from the middle, and walks back
	 * to the other at `mgmtBack`, on the floor all the way (owner: no flying). His head is
	 * `mgmtHead` pixels of him: landing anywhere on it is a bounce, never a hit.
	 */
	mgmtPace: 70,
	mgmtBack: 60,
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
	 * again: he always does, and only debugging gets rid of him. `wait`, `warm`, `charge`: Java.
	 * `hidden`, `rising`, `up`, `sinking`: the recruiter in his pipeline. `gone`: defeated.
	 * In the jungle, `warm` is also an endpoint open or Postgres rearing, `fire` an endpoint that
	 * has just snapped, and `down` a piranha under the water.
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
	/**
	 * How far through its routine it is: the third party's moods, the things Kubernetes has thrown.
	 * For a microservice: the column of pixels it was written in.
	 */
	step: number;
	/** How fast it is falling, or rising: only Management has weight. */
	vy: number;
	/** A card that fades in from below (`U`), not one that slides down into place (`N`). */
	rise?: boolean;
}

/** Something in the air that hurts. All of it flies straight: nothing follows him. */
export interface Shot {
	/**
	 * Node throws bugs, the recruiter job offers, Kafka events: straight at where the hero was.
	 * Android's `laser` too, faster. From Kubernetes: `yaml` falls, `build` (a failed one) rolls
	 * along the floor, and `oom` is a fireball. From Management: `p0`, `urgent`, `money`, and a
	 * `reorg`, a fireball too. From the AI: a `wall` of text along the floor, and a `sorry`.
	 */
	kind:
		| 'bug'
		| 'offer'
		| 'event'
		| 'laser'
		| 'oom'
		| 'p0'
		| 'urgent'
		| 'money'
		| 'reorg'
		| 'wall'
		| 'sorry'
		/** Fire, where Kubernetes's gaze falls. */
		| 'ember'
		/** A container he has stomped, on its way back into Kubernetes's eye: it hurts nobody. */
		| 'kicked';
	x: number;
	y: number;
	vx: number;
	vy: number;
	age: number;
}

const FIRST_MODE: Partial<Record<Kind, Actor['mode']>> = {
	java: 'wait',
	recruiter: 'hidden',
	hunter: 'hidden',
	pinger: 'hidden',
	roper: 'hidden',
	rider: 'hidden',
	third: 'charge',
	ai: 'wait',
	endpoint: 'wait',
	postgres: 'wait',
	service: 'wait',
	batch: 'wait',
	piranha: 'down',
	k8s: 'wait',
	mgmt: 'wait',
};

/** Where its picture starts, for where it is written in the level. */
function placed(kind: Kind, x: number, y: number): Spot {
	// The recruiter is written over the left half of his pipeline: he comes up through its middle.
	if (kind === 'recruiter') return { x: x + TILE / 2, y: y + TILE };
	// Kubernetes is written on the floor where its tower stands: its picture is its eye, up high.
	if (kind === 'k8s') return { x: x + TILE / 2 - 20, y: y + TILE - PACE.k8sEye - 9 };
	// An endpoint and the third party are two tiles tall, and written on the floor.
	if (kind === 'endpoint' || kind === 'third') return { x, y: y - TILE };
	// So are Postgres and a queue, each as tall as it is.
	if (kind === 'postgres') return { x, y: y + TILE - POSTGRES_HEIGHT };
	if (kind === 'queue') return { x, y: y + TILE / 2 };
	// A piranha comes up through the middle of the tile it is written in.
	if (kind === 'piranha') return { x: x + 5, y };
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

/** Whose home is where its picture starts, not the tile it is written in. */
const AT_HOME: ReadonlySet<Kind> = new Set(['endpoint', 'third', 'postgres', 'queue']);

export const spawn = ({ kind, x, y, size, rise }: Spawn): Actor => ({
	kind,
	...(rise ? { rise } : {}),
	...placed(kind, x, y),
	home: AT_HOME.has(kind) ? placed(kind, x, y) : { x, y },
	dir: -1,
	mode: FIRST_MODE[kind] ?? 'walk',
	clock: 0,
	// A flock does not swoop as one: each microservice starts on its own time.
	cool: kind === 'service' ? ((x / TILE) % 4) * 0.5 : kind === 'postgres' ? 0 : PACE.nodeEvery,
	stomps: 0,
	size: size ?? 0,
	step: 0,
	vy: 0,
});

/** The ones a level is fought over: while one is awake, the fight is between it and the hero. */
export const isBoss = (actor: Pick<Actor, 'kind'>) => BOSSES.has(actor.kind);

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
/**
 * How far either side of its middle a boss's chamber runs. Kubernetes's is narrower, and ends a
 * little past the middle of its tower, so the tower is in the picture.
 */
export const reachOf = (actor: Pick<Actor, 'kind'>) =>
	actor.kind === 'k8s' ? PACE.k8sArena : CHAMBER;
export const chamberOf = (actor: Pick<Actor, 'kind' | 'home'>) =>
	actor.kind === 'k8s' ? actor.home.x + TILE / 2 + 10 - PACE.k8sArena : centreOf(actor);
const centreOf = (actor: Pick<Actor, 'kind' | 'home'>) =>
	actor.home.x + (actor.kind === 'k8s' ? TILE : TILE / 2);

/** Whether `x`, the hero's middle, is in the arena of a boss not yet beaten, awake or not. */
export const inArenaOf = (actor: Actor, x: number) =>
	isBoss(actor) && !beaten(actor) && Math.abs(x - chamberOf(actor)) <= reachOf(actor) + TILE;

/** The boss awake with the hero's middle, `x`, in its arena: it holds him there, and the camera. */
export const keeperOf = (actors: readonly Actor[], x: number) =>
	actors.find((actor) => actor.mode !== 'wait' && inArenaOf(actor, x));

/** How many stomps a boss takes. */
export const stompsOf = (actor: Pick<Actor, 'kind'>) =>
	actor.kind === 'mgmt' ? PACE.mgmtStomps : actor.kind === 'ai' ? PACE.aiStomps : PACE.k8sStomps;

/**
 * The five ways a recruiter turns up: out of a pipeline, out of the floor, in a card, on a rope,
 * and on a winged beast.
 */
export const isRecruiter = (actor: Pick<Actor, 'kind'>) =>
	actor.kind === 'recruiter' ||
	actor.kind === 'hunter' ||
	actor.kind === 'pinger' ||
	actor.kind === 'roper' ||
	actor.kind === 'rider';

/** How far out a recruiter is: 0 hidden, 1 all the way. Everyone else: 1. */
export function shown(actor: Actor): number {
	if (!isRecruiter(actor)) return 1;
	// On its beast he is out for a whole pass, and going while he flies off.
	if (actor.kind === 'rider')
		return actor.mode === 'charge'
			? 1
			: actor.mode === 'sinking'
				? 1 - Math.min(actor.clock / PACE.rider.away, 1)
				: 0;
	const move = actor.kind === 'roper' ? PACE.roperMove : PACE.recruiterMove;
	const part = Math.min(actor.clock / move, 1);
	if (actor.mode === 'rising') return part;
	if (actor.mode === 'sinking') return 1 - part;
	return actor.mode === 'up' ? 1 : 0;
}

/** Whether touching it means anything: not when defeated, flat on the floor, or not yet out. */
export const solidNow = (actor: Actor) =>
	actor.mode !== 'gone' && actor.mode !== 'down' && shown(actor) > 0.5 && !opening(actor);

/** A whale still on its way through its portal: nothing of it there yet to touch. */
export const opening = (actor: Pick<Actor, 'kind' | 'mode' | 'clock'>) =>
	actor.kind === 'whale' && actor.mode === 'warm' && actor.clock < PACE.whalePortal;

/**
 * How much of the top of a boss is its head. Touching a head anywhere, from above or from the
 * side, is a bounce and never a hit (owner: "make the head more sensitive"); whether it counts
 * as a stomp is still up to the boss. Nobody else has one.
 */
export const headOf = (actor: Pick<Actor, 'kind' | 'stomps' | 'mode'>): number => {
	if (actor.mode === 'down') return 0;
	if (actor.kind === 'mgmt') return PACE.mgmtHead;
	if (actor.kind === 'k8s') return PACE.k8sHead;
	return actor.kind === 'ai' ? 8 * aiScale(actor.stomps) : 0;
};

/**
 * How far down anyone's body a stomp still lands, for a hero on his way down: two thirds of it,
 * from 6 to 12 pixels. So coming down on someone a little from the side is a stomp, not a hit
 * (owner: "every head should be sort of hit… even slightly from the side").
 */
export const crownOf = (actor: Pick<Actor, 'kind'> & { stomps?: number }): number =>
	Math.min(Math.max(Math.round((bodyOf(actor).height * 2) / 3), 6), 12);

/**
 * How many tiles round someone to talk to, or a pipeline, a recruiter's card in the sky keeps away.
 */
export const CLEAR = 7;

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

/**
 * Which one a piranha is, counting from 0 left to right, of those in the same water: the water
 * runs from ground to ground (an islet is ground).
 */
function pondRank(actor: Actor, level: Level): number {
	const row = Math.floor(actor.home.y / TILE);
	let col = Math.floor(actor.home.x / TILE);
	while (col > 0 && tileAt(level, col - 1, row) !== 'rack') col--;
	return level.spawns.filter(
		(one) =>
			one.kind === 'piranha' &&
			one.y === actor.home.y &&
			one.x >= col * TILE &&
			one.x < actor.home.x,
	).length;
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
 * A step for someone with weight: sideways at `vx` until a wall, then down until a floor. Off the
 * bottom of the level, it is gone.
 */
function weighed(actor: Actor, vx: number, level: Level): Actor {
	const body = bodyOf(actor);
	let vy = Math.min(actor.vy + PACE.gravity * DT, PACE.fall);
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

/** Something thrown from (x, y) straight at the hero. */
export function aimed(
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
	/** Someone new: a whale out of Kubernetes, a sub-agent out of the AI. */
	born?: Actor;
}

const still = (actor: Actor): Acted => ({ actor, shot: null });

/**
 * A recruiter on a winged beast: waits out of the picture, then makes one pass, from the right,
 * while the hero is about where it is written (`ahead`, `behind`), throwing at him on the way, and
 * is gone. `cool` counts the offers thrown.
 */
function ride(actor: Actor, hero: Spot): Acted {
	const { ahead, behind, span, high, pass, rest, throws, away, climb } = PACE.rider;
	const middle = actor.home.x + bodyOf(actor).dx + bodyOf(actor).width / 2;
	if (actor.mode === 'sinking') {
		// Stomped: up and away. He says he will circle back; he does not.
		const gone = { ...actor, y: actor.y - climb * DT, x: actor.x + actor.dir * 60 * DT };
		return actor.clock >= away ? still({ ...gone, mode: 'gone' }) : still(gone);
	}
	if (actor.mode === 'hidden') {
		const near = hero.x >= middle - ahead && hero.x <= middle + behind;
		if (actor.clock < rest || !near) return still({ ...actor, y: actor.home.y - high });
		return still({ ...actor, mode: 'charge', clock: 0, cool: 0 });
	}
	// On its pass: from right to left, down to where it is written and up again.
	const part = Math.min(actor.clock / pass, 1);
	const flying = {
		...actor,
		dir: -1 as const,
		x: actor.home.x + span * (1 - 2 * part),
		y: actor.home.y - high * (1 - Math.sin(Math.PI * part)),
	};
	// One pass, and he is gone (owner: two recruiters in hell, "2 only, not 3").
	if (part >= 1) return still({ ...flying, mode: 'gone' });
	const due = throws[flying.cool];
	if (due === undefined || part < due) return still(flying);
	return {
		actor: { ...flying, cool: flying.cool + 1 },
		shot: aimed('offer', flying.x + 24, flying.y + 16, hero),
	};
}

/**
 * The recruiter's round: down the pipeline (or whatever he comes out of), up, one offer, down
 * again.
 */
function recruit(actor: Actor, dx: number, hero: Spot, level: Level): Acted {
	const to = (mode: Actor['mode']): Acted => still({ ...actor, mode, clock: 0, cool: 1 });
	const out = shown(actor);
	// Out of a pipeline or the floor he rises a tile; down a rope he comes from above the
	// picture; a card is simply there.
	const y =
		actor.kind === 'pinger'
			? actor.y
			: actor.kind === 'roper'
				? actor.home.y - (1 - out) * (actor.home.y + TILE * 2)
				: actor.home.y + TILE * (1 - out);
	const here = { ...actor, y };
	const move = actor.kind === 'roper' ? PACE.roperMove : PACE.recruiterMove;
	switch (actor.mode) {
		case 'hidden': {
			if (actor.clock < PACE.recruiterDown) return still(here);
			if (actor.kind === 'roper' && Math.abs(dx) > PACE.roperNear) return still(here);
			// Each time he comes up he has a new offer (`step`), and has forgotten the last stomp (`size`).
			const up: Actor = {
				...actor,
				mode: 'rising',
				clock: 0,
				cool: 1,
				step: actor.step + 1,
				size: 0,
			};
			if (actor.kind !== 'pinger')
				return Math.abs(dx) > PACE.recruiterShy ? still(up) : still(here);
			// A card only turns up while he is about where it is written, in its stretch, and never
			// over someone he is about to talk to, or over a pipeline he is going down or coming out
			// of (owner: "where the pipe is, no enemy there").
			const zone = zoneAt(level, actor.home.x);
			const middle = actor.home.x + TILE / 2;
			const around = hero.x >= middle - PACE.card.ahead && hero.x <= middle + PACE.card.behind;
			const near = (x: number) => Math.abs(x - hero.x) < CLEAR * TILE;
			const busy =
				level.people.some((person) => near(person.x)) ||
				level.doors.some((door) => near(door.x) || near(door.to.x));
			if (!around || hero.x < zone.from || hero.x >= zone.to || busy) return still(here);
			// Where it is written, every time.
			return still({ ...up, x: actor.home.x, y: actor.home.y });
		}
		case 'rising':
			return actor.clock >= move ? to('up') : still(here);
		case 'sinking':
			return actor.clock >= move ? to('hidden') : still(here);
		case 'up': {
			if (actor.clock >= PACE.recruiterUp) return to('sinking');
			const near = Math.abs(hero.x - (actor.x + TILE / 2)) < PACE.recruiterNear;
			const throws = actor.cool > 0 && actor.clock >= PACE.recruiterAim && near;
			if (!throws) return still(here);
			// Out of the bottom of the card; out of his hand otherwise.
			const from = actor.kind === 'pinger' ? y + 34 : y + 6;
			return {
				actor: { ...here, cool: 0 },
				shot: aimed('offer', actor.x + TILE / 2, from, hero),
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
		case 'pinger':
		case 'roper':
			return recruit(actor, dx, hero, level);
		case 'rider':
			return ride(actor, hero);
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
		case 'ios':
			// It patrols its walled garden, up and down, like the Nokia (owner), and fast.
			return still(walk(actor, PACE.ios, level));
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
		case 'chrome':
		case 'explorer':
		case 'safari':
		case 'firefox':
			return still(walk(actor, PACE.browser[actor.kind], level));
		case 'nokia':
			// Up and down its stretch of floor, fast, for ever.
			return still(walk(actor, PACE.nokia, level));
		case 'endpoint': {
			const shut = { ...actor, ...actor.home } satisfies Actor;
			// From the middle of its head to the middle of him.
			const far = { x: hero.x - (actor.home.x + TILE), y: hero.y - (actor.home.y + 10) };
			if (actor.mode === 'wait') {
				const close = Math.hypot(far.x, far.y) < PACE.endpointNear;
				return still(close ? { ...shut, mode: 'warm', clock: 0, dir: far.x < 0 ? -1 : 1 } : shut);
			}
			if (actor.mode === 'warm') {
				if (actor.clock < PACE.endpointWarn) return still({ ...shut, dir: far.x < 0 ? -1 : 1 });
				// It snaps at where he is now: `step` and `size` are how far along and how far down.
				const length = Math.hypot(far.x, far.y) || 1;
				return still({
					...shut,
					mode: 'charge',
					clock: 0,
					step: (far.x / length) * PACE.endpointReach,
					size: (far.y / length) * PACE.endpointReach,
				});
			}
			// Stateless: it has answered, and no longer knows who asked.
			if (actor.mode === 'fire')
				return still(actor.clock >= PACE.endpointRest ? { ...shut, mode: 'wait', clock: 0 } : shut);
			const part = actor.clock / PACE.endpointBite;
			if (part >= 1) return still({ ...shut, mode: 'fire', clock: 0 });
			const out = Math.sin(part * Math.PI);
			return still({
				...actor,
				x: actor.home.x + actor.step * out,
				y: actor.home.y + actor.size * out,
			});
		}
		case 'postgres': {
			if (actor.mode === 'warm')
				return still(
					actor.clock >= PACE.postgresWarn ? { ...actor, mode: 'charge', clock: 0 } : actor,
				);
			if (actor.mode === 'charge')
				return still(
					actor.clock >= PACE.postgresRun
						? { ...actor, mode: 'wait', clock: 0, cool: PACE.postgresRest }
						: walk(actor, PACE.postgres, level),
				);
			const rested = { ...actor, cool: Math.max(actor.cool - DT, 0) } satisfies Actor;
			const close =
				Math.abs(dx) < PACE.postgresNear && Math.abs(hero.y - (actor.y + POSTGRES_HEIGHT / 2)) < 72;
			return still(
				close && rested.cool === 0 ? { ...rested, mode: 'warm', clock: 0, dir: towards } : rested,
			);
		}
		case 'service': {
			// Where it was written: it never strays far from there.
			const origin = actor.step === 0 ? actor.home.x : actor.step;
			if (actor.mode === 'charge') {
				const part = actor.clock / PACE.serviceSwoop;
				const landed = { x: actor.home.x + actor.dir * PACE.serviceSpan, y: actor.home.y };
				if (part >= 1)
					return still({
						...actor,
						...landed,
						home: landed,
						mode: 'wait',
						clock: 0,
						cool: PACE.serviceRest,
					});
				return still({
					...actor,
					x: actor.home.x + actor.dir * PACE.serviceSpan * part,
					y: actor.home.y + actor.size * Math.sin(part * Math.PI),
				});
			}
			const hover = {
				...actor,
				x: actor.home.x,
				y: actor.home.y + Math.sin(actor.clock * 3 + actor.home.x) * PACE.serviceBob,
				dir: towards,
				cool: actor.cool - DT,
				step: origin,
			} satisfies Actor;
			const deep = hero.y - (actor.home.y + TILE / 2);
			const inReach = Math.abs(dx) >= PACE.serviceNear && Math.abs(dx) <= PACE.serviceFar;
			const strays =
				Math.abs(actor.home.x + towards * PACE.serviceSpan - origin) > PACE.serviceRange;
			if (hover.cool > 0 || !inReach || deep < TILE || strays) return still(hover);
			return still({
				...hover,
				mode: 'charge',
				clock: 0,
				size: Math.min(deep, PACE.serviceDeep),
			});
		}
		case 'queue':
			return still(walk(actor, PACE.queue[actor.stomps] ?? PACE.queue[0], level));
		case 'batch': {
			// By the clock, and the clock is the same for all of them: they loop together, on and on.
			const at = actor.clock % PACE.batchFlight;
			const dir = at < DT ? towards : actor.dir;
			const turn = (at / PACE.batchFlight) * Math.PI * 2;
			return still({
				...actor,
				dir,
				mode: 'charge',
				x: actor.home.x + dir * PACE.batchSpan * Math.sin(turn),
				y: actor.home.y + PACE.batchDrop * (1 - Math.cos(turn)),
			});
		}
		case 'piranha': {
			// The ones in the same water jump one after another, left to right: each as the one
			// before it is at the top (owner: "in sequence").
			const lag = (pondRank(actor, level) * PACE.piranhaJump) / 2;
			const every = PACE.piranhaEvery;
			const at = (((actor.clock - lag) % every) + every) % every;
			// Under the water there is nothing of it to touch.
			if (at >= PACE.piranhaJump) return still({ ...actor, mode: 'down', y: actor.home.y });
			const part = at / PACE.piranhaJump;
			return still({
				...actor,
				// Up, then down again: head first both ways.
				mode: part < 0.5 ? 'walk' : 'charge',
				y: actor.home.y - PACE.piranhaUp * Math.sin(part * Math.PI),
			});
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
			return still(lavaRun(actor));
		case 'whale': {
			// Out of its portal, once it has opened; down to the floor, then off to the left.
			if (opening(actor)) return still(actor);
			if (actor.mode === 'warm') {
				const y = Math.min(actor.y + PACE.whaleFall * DT, actor.home.y);
				return still(y < actor.home.y ? { ...actor, y } : { ...actor, y, mode: 'walk', dir: -1 });
			}
			const hopped = walk({ ...actor, y: actor.home.y }, PACE.whale, level);
			if (hopped.dir !== actor.dir) return still({ ...actor, mode: 'gone' });
			const hop = Math.abs(Math.sin(actor.clock * 7)) * PACE.whaleHop;
			return still({ ...hopped, y: actor.home.y - hop });
		}
		case 'k8s':
			return orchestrate(actor, hero);
		case 'mgmt':
			return manage(actor, dx, hero, level);
	}
}

/**
 * The third party runs on lava, to and fro about where it is written, and rests at each end
 * with its spinner going (latency). Every other one sets off the other way, so that the gaps
 * between them open and close: the bodies are the stepping stones, and timing is the way across.
 */
function lavaRun(actor: Actor): Actor {
	if (actor.mode === 'wait')
		return actor.clock >= PACE.thirdRest ? { ...actor, mode: 'charge', clock: 0 } : actor;
	// Its very first run: odd ones go right, even ones left.
	const dir = actor.step === 0 ? (Math.floor(actor.home.x / (TILE * 5)) % 2 ? 1 : -1) : actor.dir;
	const x = actor.x + dir * PACE.third * DT;
	const far = x - actor.home.x;
	if (Math.abs(far) < PACE.thirdReach) return { ...actor, x, dir, step: 1 };
	return {
		...actor,
		x: actor.home.x + Math.sign(far) * PACE.thirdReach,
		dir: dir > 0 ? -1 : 1,
		mode: 'wait',
		clock: 0,
		step: 1,
	};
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
 * Where Kubernetes's gaze falls on the floor of its arena now: from wall to wall, so there is no
 * corner it does not reach (owner: "there has to be a way to reach … even in the upmost corner").
 */
export const gazeOf = (actor: Pick<Actor, 'kind' | 'home' | 'clock'>) =>
	chamberOf(actor) - 20 + Math.sin(actor.clock * 1.1) * (PACE.k8sArena - 24);

/** The middle of Kubernetes's eye: what is kicked back flies at it, and OOM fireballs out of it. */
export const eyeOf = (tower: Pick<Actor, 'x' | 'y'>): Spot => ({ x: tower.x + 20, y: tower.y + 9 });

/**
 * Kubernetes, the tower: asleep until he is in its arena. Then, round and round: its gaze sweeps
 * the floor and fire falls where it looks; then it drops containers into the arena and throws
 * OOM fireballs at him; then its gaze again. It never shuts by itself: only a container kicked
 * back into its eye does that (`kicked`, in play.ts), and while it is shut (`pending`) it can be
 * stomped.
 */
function orchestrate(actor: Actor, hero: Spot): Acted {
	const middle = chamberOf(actor);
	const floor = actor.home.y + TILE;
	const eye = eyeOf(actor);
	if (actor.mode === 'wait') {
		const inside = hero.x > middle - PACE.k8sArena + 2 * TILE && hero.x < middle + PACE.k8sArena;
		return still(inside ? { ...actor, mode: 'high', clock: 0, cool: 1 } : actor);
	}
	const angry = actor.stomps >= PACE.k8sAngry ? 1 : 0;
	if (actor.mode === 'pending')
		return still(
			actor.clock >= (PACE.k8sPending[angry] ?? 3)
				? { ...actor, mode: 'high', clock: 0, cool: 0.6 }
				: actor,
		);
	const gaze = actor.mode === 'high';
	const lasts = (gaze ? PACE.k8sHigh : PACE.k8sThrow)[angry] ?? 4;
	if (actor.clock >= lasts)
		return still({ ...actor, mode: gaze ? 'throw' : 'high', clock: 0, cool: 0.6 });
	const cooled = { ...actor, cool: actor.cool - DT } satisfies Actor;
	if (cooled.cool > 0) return still(cooled);
	// Its gaze: fire falls where it looks.
	if (gaze)
		return {
			actor: { ...cooled, cool: PACE.k8sRain[angry] ?? 0.4 },
			shot: {
				kind: 'ember',
				x: gazeOf(actor) - 3,
				y: floor - PACE.emberDrop,
				vx: 0,
				vy: PACE.ember,
				age: 0,
			},
		};
	// Otherwise, in turn: a container dropped into the arena, and an OOM fireball at him. Every
	// third container drops where he stands, wherever that is: he has to keep moving.
	const thrown = { ...cooled, cool: PACE.k8sEvery[angry] ?? 1, step: actor.step + 1 };
	if (actor.step % 2 === 0) {
		const wall = PACE.k8sArena - TILE;
		const his = Math.min(Math.max(hero.x - middle, -wall), wall);
		const along = [his, -50, -5][Math.floor(actor.step / 2) % 3] ?? 0;
		return {
			actor: thrown,
			shot: null,
			born: {
				...spawn({ kind: 'whale', x: middle + along - 12, y: floor - TILE }),
				y: floor - TILE - PACE.whaleHigh,
				mode: 'warm',
			},
		};
	}
	return { actor: thrown, shot: aimed('oom', eye.x - 3, eye.y, hero, PACE.oom) };
}

/** Off the phone, Management runs towards the end of his arena he is further from. */
const afterCall = (actor: Actor): 1 | -1 => (actor.x + 15 > actor.home.x + TILE / 2 ? -1 : 1);

/**
 * Management: asleep on his feet until the hero comes. Then, round after round: he runs to one
 * end of his arena, walks all the way back, and his phone rings. He stops to take the call, which
 * is the only time a stomp counts. He throws things all the while he is moving.
 */
function manage(actor: Actor, dx: number, hero: Spot, level: Level): Acted {
	if (actor.mode === 'down') return still(weighed(actor, 0, level));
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
		const stood = weighed(actor, 0, level);
		return still(
			actor.clock >= (PACE.mgmtCall[angry] ?? 3)
				? {
						...stood,
						mode: 'throw',
						clock: 0,
						cool: 0.6,
						size: 0,
						dir: afterCall(stood),
					}
				: stood,
		);
	}
	// Always the same round, so that it can be learned (owner): he runs to one end of his arena,
	// turns, walks all the way back to the other, and there his phone rings. `size` is which part
	// he is at: 0 running, 1 walking back.
	const middle = actor.x + 15;
	const centre = actor.home.x + TILE / 2;
	const back = actor.size === 1;
	const atEnd =
		actor.dir > 0 ? middle >= centre + PACE.mgmtReach : middle <= centre - PACE.mgmtReach;
	const grounded = onFloor(actor, level);
	if (atEnd && grounded) {
		// The end of the run: round he turns. The end of the way back: the phone.
		if (back) return still({ ...actor, mode: 'pending', clock: 0, size: 0 });
		return still({ ...actor, dir: actor.dir > 0 ? -1 : 1, size: 1 });
	}
	const moved = weighed(actor, actor.dir * (back ? PACE.mgmtBack : PACE.mgmtPace), level);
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
 * recruiter ducks back into his pipeline: he will be in touch. In level 2: a browser,
 * Android, Kafka, an endpoint, a microservice, a batch job, a piranha, a whale and anything
 * sold separately are gone; a queue loses what is at its head, three times; and the third party
 * and Postgres do not feel it. Kubernetes feels it only while pending, and then goes
 * straight back up. (iOS breaks open: `split`.)
 */
export function stomp(actor: Actor): Actor {
	// Nobody can kill a third party, a database or a Nokia 3310.
	if (lasting(actor)) return actor;
	// First in, first out: what was at its head is gone, and the rest hurries up.
	if (actor.kind === 'queue') {
		const stomps = actor.stomps + 1;
		return stomps >= QUEUE.length ? { ...actor, stomps, mode: 'gone' } : { ...actor, stomps };
	}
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
					dir: afterCall(actor),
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
	if (actor.kind === 'php') return { ...actor, mode: 'down', clock: 0 };
	// He will circle back (`size` 1: he says so on his way down).
	if (isRecruiter(actor)) return { ...actor, mode: 'sinking', clock: 0, size: 1 };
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
 * What stomping it costs in story points: iOS, and anything sold separately. Never more than he
 * has; with none, nothing. Touching either is a hit, like anyone else.
 */
export const takes = (actor: Actor, points: number): number => {
	const price = actor.kind === 'ios' ? PACE.iosPrice : actor.kind === 'extra' ? PACE.extraPrice : 0;
	return Math.min(price, points);
};

/**
 * What of a shot can be touched, from where it is: a job offer, its plate of words, all of it;
 * anything else, 7×8.
 */
export function shotBox(shot: Pick<Shot, 'kind' | 'x' | 'y'>) {
	if (shot.kind !== 'offer') return { x: shot.x, y: shot.y, width: 7, height: 8 };
	const width = widthOf(copy.superAle.thrown.offer) + 4;
	return { x: Math.round(shot.x + 3 - width / 2), y: shot.y - 1, width, height: TINY_HEIGHT + 4 };
}

/** A shot's next step, or `null` once it has hit something or gone stale. */
export function fly(shot: Shot, level: Level): Shot | null {
	const next = {
		...shot,
		x: shot.x + shot.vx * DT,
		y: shot.y + shot.vy * DT,
		age: shot.age + DT,
	};
	const tile = tileAt(level, Math.floor((next.x + 3) / TILE), Math.floor((next.y + 4) / TILE));
	// A recruiter's offer goes through pipelines: his own must not stop what he throws from it.
	// A container kicked back goes through anything on its way to the eye.
	const hit =
		shot.kind !== 'kicked' && tile !== 'air' && !(shot.kind === 'offer' && tile === 'pipeline');
	return hit || next.age > PACE.shotLife ? null : next;
}

/**
 * After a conversation, nobody picks up mid-attack: an Android that was building up to a shot
 * goes back to walking, and Postgres to sleep. (What was in the air is cleared by the rules: see
 * `readOn`.)
 */
export const calmed = (actor: Actor): Actor => {
	if (actor.kind === 'android' && (actor.mode === 'warm' || actor.mode === 'fire'))
		return { ...actor, mode: 'walk', clock: 0 };
	if (actor.kind === 'postgres' && actor.mode !== 'wait')
		return { ...actor, mode: 'wait', clock: 0, cool: PACE.postgresRest };
	return actor;
};

/** What nothing gets rid of, debugging included: a third party, a database, and a Nokia 3310. */
export const lasting = (actor: Pick<Actor, 'kind'>) =>
	actor.kind === 'third' || actor.kind === 'postgres' || actor.kind === 'nokia';
