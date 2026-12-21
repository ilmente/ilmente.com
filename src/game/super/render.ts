// One frame of Super Ale on a 320×200 canvas: sky, backdrop, the level, the hero.
// See docs/adr/0018-game-super-ale.md

import { copy } from '../../content/copy';
import { isStill } from '../../ui/media';
import { VIEW } from '../frame';
import {
	type Actor,
	aiScale,
	beaten,
	bodyOf,
	chamberOf,
	eyeOf,
	gazeOf,
	isBoss,
	isRecruiter,
	keeperOf,
	opening,
	PACE,
	QUEUE,
	queueLength,
	SCALE,
	shown,
	stompsOf,
} from './actors';
import {
	AI,
	AI_THINKING,
	ANDROID_HOT,
	BATCH,
	BATCH_HANGING,
	BE_LEAD,
	BERLIN_PLATFORMS,
	BERLIN_TRACKS,
	BLACK,
	breakpoint,
	bug,
	CARE,
	CHEER_COLOUR,
	CTO,
	canopy,
	centipede,
	chain,
	checkbox,
	clockFace,
	cloud,
	crack,
	crashWindow,
	curled,
	DEBUG_DIM,
	DEBUG_FLASH,
	DEBUG_GLOW,
	DEVOPS,
	DIAGRAM_WIDTH,
	debugBanner,
	debugWave,
	ENDPOINT,
	ENDPOINT_OPEN,
	ENEMY,
	EXTRAS,
	event,
	eyeTower,
	FE_LEAD,
	FLOCK,
	fireball,
	fireTail,
	flagPole,
	flat,
	flood,
	flytrapRoot,
	gazeBeam,
	giraBoard,
	glow,
	HELL_PLATFORMS,
	HELL_TRACKS,
	HERO,
	IOS,
	iceSlope,
	JUNGLE_PLATFORMS,
	JUNGLE_TRACKS,
	LEGAL,
	LINKEDIN,
	label,
	laser,
	lava,
	liftDoor,
	MANAGEMENT,
	MANAGEMENT_CALL,
	MANAGEMENT_STEP,
	MARKETING,
	MEETING_FLOOR,
	MEETING_WALL,
	MOKA,
	MONEY,
	madeUp,
	meetingRoom,
	monolith,
	NIGHT_COLOUR,
	NOTE,
	NOTE_DONE,
	OFFER_BLUE,
	offerCard,
	PEEK,
	PIRANHA,
	PLATE,
	PLATFORMS,
	POINT,
	POSTGRES,
	POSTGRES_ASLEEP,
	type Pose,
	PRINCIPAL,
	PRODUCT,
	PROMPTER,
	peeking,
	pipeline,
	pips,
	portal,
	QA,
	type Rect,
	RIDER,
	ROBOT_EYES,
	ROBOT_SIZE,
	redButton,
	reorgBall,
	robotArm,
	robotBody,
	robotChest,
	robotEyes,
	robotHead,
	rope,
	SALES,
	SCENERY,
	SENIOR,
	SERVICE,
	speech,
	speedLines,
	spinner,
	sprite,
	TRACKS,
	talkMark,
	textWall,
	WARMING_COLOUR,
	WHALE,
	WIND_TAIL,
	wayDown,
	wordBall,
	wordPlate,
} from './art';
import { MAP_SIZE, mapGround, NAME_SPOTS, SEA_COLOUR, smallCheck, stars } from './atlas';
import { BOX, type Hero, heightOf, MOVE } from './hero';
import { indexOf, type Kind, type Level, type Theme, TILE, tileAt, zoneAt } from './level';
import { LIFT, platformsAt, swingOf } from './lifts';
import { type Fixed, isFixedAt, PLACES, type Trip, walking, whereOn } from './map';
import {
	BROKEN,
	CLOCK,
	guarded,
	handOf,
	okReady,
	type Play,
	POLE,
	pieceAt,
	pilotOf,
	RULES,
} from './play';
import { widthOf, write } from './tiny';

/** What moves, and what it runs along, as each scenery draws them. */
const tracksOf = (theme: Theme) =>
	theme === 'berlin' || theme === 'office'
		? BERLIN_TRACKS
		: theme === 'hell'
			? HELL_TRACKS
			: theme === 'backend'
				? JUNGLE_TRACKS
				: TRACKS;
const platformsOf = (theme: Theme) =>
	theme === 'berlin' || theme === 'office'
		? BERLIN_PLATFORMS
		: theme === 'hell'
			? HELL_PLATFORMS
			: theme === 'backend'
				? JUNGLE_PLATFORMS
				: PLATFORMS;

const painter =
	(ctx: CanvasRenderingContext2D, dx = 0, dy = 0): Rect =>
	(x, y, width, height, colour) => {
		ctx.fillStyle = colour;
		ctx.fillRect(Math.round(x - dx), Math.round(y - dy), width, height);
	};

function canvasOf(width: number, height: number, paint: (rect: Rect) => void): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (ctx) paint(painter(ctx));
	return canvas;
}

/**
 * Everything in a level that never changes, painted once: the ground and the blocks as their
 * stretch's scenery draws them, pipelines.
 */
export function paintLevel(level: Level): HTMLCanvasElement {
	return canvasOf(level.width, level.height, (rect) => {
		// Behind everything: what a run of blocks hangs from, and what the moving platforms run along.
		for (let row = 0; row < level.rows; row++)
			for (let col = 0; col < level.cols; col++) {
				const scenery = SCENERY[zoneAt(level, col * TILE).theme];
				const hangs = (c: number) =>
					(tileAt(level, c, row) === 'container' ||
						(tileAt(level, c, row) === 'broken' && row < level.rows - 2)) &&
					tileAt(level, c, row - 1) === 'air';
				if (!('hang' in scenery) || !hangs(col) || hangs(col - 1)) continue;
				let end = col;
				while (hangs(end + 1)) end++;
				scenery.hang(rect, col * TILE, row * TILE, (end - col + 1) * TILE);
			}
		for (const lift of level.lifts) {
			const tracks = tracksOf(zoneAt(level, lift.x).theme);
			if (lift.kind === 'spinner') tracks.spinner(rect, lift.x, lift.y, LIFT.radius);
			else if (lift.kind === 'swing') tracks.swing(rect, lift.x, lift.y);
			else tracks[lift.kind](rect, lift.x, lift.y, lift.length);
		}
		for (const clock of level.clocks) clockFace(rect, clock.x + TILE / 2, clock.y + TILE / 2);
		// A lift at both its ends, and over the end he steps out at, the name of the floor.
		for (const way of level.doors) {
			if (!way.lift) continue;
			liftDoor(rect, way.x, way.y + TILE, TILE * 2, true);
			liftDoor(rect, way.to.x, way.to.y + TILE, TILE * 2, false);
			const { sign } = zoneAt(level, way.to.x);
			if (sign) label(rect, copy.superAle.floors[sign], way.to.x + TILE, way.to.y - 34, 'neutral');
		}
		for (let col = 0; col < level.cols; col++) {
			const scenery = SCENERY[zoneAt(level, col * TILE).theme];
			// A column with no floor is a pit: its bottom is null.
			// A gap in the floor is left open: the sky shows through it, all the way down.
			const pool = 'pool' in scenery ? scenery.pool : lava;
			if (level.lava.has(col)) pool(rect, col * TILE, level.height - TILE * 2, col);
			for (let row = 0; row < level.rows; row++) {
				const x = col * TILE;
				const y = row * TILE;
				const tile = tileAt(level, col, row);
				if (tile === 'rack')
					scenery.ground(rect, x, y, tileAt(level, col, row - 1) !== 'rack', col + row * 3);
				if (tile === 'container') scenery.block(rect, x, y);
				if (tile === 'check') checkbox(rect, x, y, (col + row) % 2 === 0);
				if (tile === 'rise' || tile === 'fall') iceSlope(rect, x, y, tile === 'rise');
				// The monolith is drawn once, from its top left tile, as wide and as tall as it is.
				const stone = (c: number, r: number) => tileAt(level, c, r) === 'monolith';
				if (stone(col, row) && !stone(col - 1, row) && !stone(col, row - 1)) {
					let right = col;
					let foot = row;
					while (stone(right + 1, row)) right++;
					while (stone(col, foot + 1)) foot++;
					monolith(rect, x, y, (right - col + 1) * TILE, (foot - row + 1) * TILE);
				}
				// A treetop is drawn once, from its left end, as wide as it runs.
				if (tile === 'canopy' && tileAt(level, col - 1, row) !== 'canopy') {
					let end = col;
					while (tileAt(level, end + 1, row) === 'canopy') end++;
					canopy(rect, x, y, (end - col + 1) * TILE, col);
				}
				// A pipeline is drawn once, from its top left tile, down to where it stops.
				const starts =
					tile === 'pipeline' &&
					tileAt(level, col - 1, row) !== 'pipeline' &&
					tileAt(level, col, row - 1) !== 'pipeline';
				if (starts) {
					let below = row;
					while (tileAt(level, col, below + 1) === 'pipeline') below++;
					pipeline(rect, x, y, (below - row + 1) * TILE, zoneAt(level, x).theme === 'berlin');
				}
			}
		}
	});
}

/**
 * Dims the picture behind any words, so they can be read: the night colour laid over it, four
 * parts in five. The one smooth blend in the game: a dither this dense shimmered at odd sizes.
 */
export function dim(ctx: CanvasRenderingContext2D) {
	ctx.globalAlpha = 0.8;
	ctx.fillStyle = NIGHT_COLOUR;
	ctx.fillRect(0, 0, VIEW.width, VIEW.height);
	ctx.globalAlpha = 1;
}

/** A scenery's sky and its two far layers, painted once. The layers repeat sideways. */
export interface Backdrop {
	sky: HTMLCanvasElement;
	far: HTMLCanvasElement;
	near: HTMLCanvasElement;
}

/** How far down the picture the ground starts: where the far layers stand. */
const HORIZON = VIEW.height - 32;

/** The backdrop of every scenery a level has. */
export function paintBackdrops(level: Level): Partial<Record<Theme, Backdrop>> {
	const backdrops: Partial<Record<Theme, Backdrop>> = {};
	for (const { theme } of level.zones) {
		const scenery = SCENERY[theme];
		backdrops[theme] ??= {
			sky: canvasOf(VIEW.width, VIEW.height, (rect) => scenery.sky(rect, VIEW.width, VIEW.height)),
			far: canvasOf(DIAGRAM_WIDTH, VIEW.height, (rect) => scenery.far(rect)),
			near: canvasOf(DIAGRAM_WIDTH, VIEW.height, (rect) => scenery.near(rect, HORIZON)),
		};
	}
	return backdrops;
}

const poseOf = (play: Play, tick: number): Pose => {
	if (!play.hero.grounded) return 'jump';
	// Two steps a second per 55 px/s: the legs keep time with the ground.
	return Math.abs(play.hero.vx) > 8 && Math.floor(tick / 8) % 2 === 0 ? 'walk' : 'stand';
};

const names = copy.superAle.names;
/** Whether the visitor's system asks for less motion: then nothing moves that does not have to. */
export const STILL = isStill();
const SHOTS = {
	bug,
	event,
	money: (rect: Rect, x: number, y: number) => sprite(rect, MONEY, x - 2, y),
	reorg: reorgBall,
	wall: textWall,
	ember: (rect: Rect, x: number, y: number) => fireball(rect, x + 3, y + 4, 3),
	kicked: (rect: Rect, x: number, y: number) => sprite(rect, WHALE, x - 9, y - 4),
} as const;
/** The glow round him while he debugs: his own shape, a pixel out each way. And when it is ending. */
const DEBUG_HALO = [
	[-1, 0],
	[1, 0],
	[0, -1],
	[0, 1],
] as const;
const DEBUG_ENDING = 1.5;
/** How far above a head its name plate starts. */
const LABEL_GAP = 11;
/** The platforms the AI makes up: how far from the middle of its arena, and how high up. */
const MADE_UP = [
	[-124, 58],
	[-70, 86],
	[40, 86],
	[92, 58],
] as const;
/** How fast the AI's bill runs up, in tokens a second. */
const TOKEN_RATE = 23_456_789;

/** Who is drawn by `drawActor` itself, each its own way, and not from one picture. */
const PAINTED: ReadonlySet<Actor['kind']> = new Set([
	'queue',
	'piranha',
	'endpoint',
	'batch',
	'service',
]);

/** The picture an enemy shows right now. */
function rowsOf(actor: Exclude<Actor, { kind: 'extra' }>): readonly string[] {
	if (PAINTED.has(actor.kind)) return [];
	if (actor.kind === 'whale') return WHALE;
	if (actor.kind === 'ai') return actor.mode === 'pending' ? AI_THINKING : AI;
	if (actor.kind === 'agent') return AI;
	if (actor.kind === 'mgmt') return MANAGEMENT;
	if (actor.kind === 'ios') return IOS;
	if (isRecruiter(actor)) return ENEMY.recruiter;
	if (actor.kind === 'postgres') return actor.mode === 'wait' ? POSTGRES_ASLEEP : POSTGRES;
	if (actor.kind === 'android' && actor.mode === 'fire') return ANDROID_HOT;
	const rows = ENEMY[actor.kind as keyof typeof ENEMY];
	return actor.mode === 'down' ? flat(rows) : rows;
}

/** How far down the rider's picture the top of the recruiter's head is. */
const RIDER_HEAD = 5;

/** What its name plate says: an endpoint's carries its status, Kubernetes's what it is doing. */
function nameOf(actor: Actor): string {
	if (actor.kind === 'endpoint') {
		const open = actor.mode === 'warm' || actor.mode === 'charge';
		return `${names.endpoint} ${open ? 409 : 200}`;
	}
	if (actor.kind === 'k8s' && actor.mode === 'pending') return copy.superAle.pending;
	if (actor.kind === 'mgmt' && actor.mode === 'pending') return copy.superAle.onCall;
	if (actor.kind === 'mgmt' && actor.mode === 'down') return copy.superAle.givenIn;
	if (actor.kind === 'ai' && actor.mode === 'pending') return copy.superAle.thinking;
	// In capitals: the alphabet's small x is a times sign, and Explorer has one in it.
	return names[actor.kind as keyof typeof names].toUpperCase();
}

/**
 * A recruiter's offer, this time up: a different one each time, and every third time, in hell
 * and in the building, a line about where he is. Stomped, a word on his way out.
 */
function offerOf(actor: Actor, theme: Theme): string {
	const { offers, hell, lift, stomped } = copy.superAle.recruiter;
	if (actor.size === 1) return stomped;
	if (actor.step % 3 === 1 && theme === 'hell') return hell;
	if (actor.step % 3 === 1 && theme === 'office') return lift;
	// Three tiles to an offer, so that neighbours a few tiles apart never say the same thing.
	return offers[(Math.floor(actor.home.x / (TILE * 3)) + actor.step) % offers.length] ?? stomped;
}

export function drawActor(
	rect: Rect,
	actor: Actor,
	tick: number,
	theme: Theme,
	view: { left: number; right: number },
	nth = 0,
	named = true,
) {
	if (actor.mode === 'gone') return;
	// Fallen, nobody has a name plate or a word to say.
	const plate: typeof label = named ? label : () => {};
	const tally: typeof pips = named ? pips : () => {};
	const say: typeof speech = named ? speech : () => {};
	// What is sold separately is painted, not drawn from rows, and goes unnamed.
	if (actor.kind === 'extra') {
		EXTRAS[actor.size]?.(rect, actor.x + 2, actor.y + 4);
		return;
	}
	let rows = rowsOf(actor);
	// Management on the phone, his arm bobbing; or pacing, a step at a time.
	if (actor.kind === 'mgmt' && actor.mode === 'pending')
		rows = MANAGEMENT_CALL[Math.floor(tick / 10) % 2] ?? MANAGEMENT;
	if (actor.kind === 'mgmt' && actor.mode === 'throw' && Math.floor(tick / 8) % 2 === 0)
		rows = MANAGEMENT_STEP;
	const seen = actor.x + TILE > view.left && actor.x < view.right;
	// A recruiter in a card: the card, with his face and his offer in it. It slides down into its
	// place, or fades in from a little below it (`rise`), and goes the same way.
	if (actor.kind === 'pinger') {
		const part = shown(actor);
		if (part <= 0 || !seen) return;
		const words = { ...copy.superAle.recruiter.card, offer: offerOf(actor, theme) };
		// How see-through it is while it fades is the picture's business (`drawFrame`).
		const off = actor.rise ? (1 - part) * 16 : (1 - part) * -24;
		offerCard(rect, actor.x, actor.y + Math.round(off), words);
		return;
	}
	// A recruiter on a rope: curled up, sliding down from the ceiling and back.
	if (actor.kind === 'roper') {
		if (shown(actor) <= 0) return;
		rope(rect, actor.x + 2, 0, actor.y + 14, theme === 'backend');
		// His arm is out for a moment after the throw.
		const thrown = actor.mode === 'up' && actor.cool === 0 && actor.clock < PACE.recruiterAim + 0.5;
		curled(rect, actor.x, actor.y, thrown);
		// His name under him, where a bubble over his head leaves room for it (owner: "I need to see
		// that they're a recruiter").
		plate(rect, names.roper, actor.x + TILE / 2, actor.y + TILE + 2, 'enemy');
		const talks = actor.mode === 'up' || (actor.mode === 'sinking' && actor.size === 1);
		if (talks && seen) say(rect, offerOf(actor, theme), actor.x + TILE / 2, actor.y - 4, view);
		return;
	}
	// A recruiter on a winged beast, flapping (still for anyone who asked for less motion), his
	// name over his head and his offer over that: under the beast it would land on the hero's.
	if (actor.kind === 'rider') {
		if (shown(actor) <= 0) return;
		const frame = STILL ? 0 : Math.floor(tick / 8) % 2;
		sprite(rect, RIDER[frame] ?? RIDER[0], actor.x, actor.y, actor.dir > 0);
		const middle = actor.x + 24;
		const head = actor.y + RIDER_HEAD;
		plate(rect, names.rider, middle, head - LABEL_GAP, 'enemy');
		const talks = actor.mode === 'charge' || (actor.mode === 'sinking' && actor.size === 1);
		if (talks && seen) say(rect, offerOf(actor, theme), middle, head - LABEL_GAP - 3, view);
		return;
	}
	// The recruiter comes up out of his pipeline: only the part above its rim is drawn.
	if (actor.kind === 'recruiter' || actor.kind === 'hunter') {
		// Away from a pipeline he comes out of a lift: the building's way of having one.
		if (actor.kind === 'hunter') liftDoor(rect, actor.x, actor.home.y + TILE, TILE, false);
		const lines = Math.round(rows.length * shown(actor));
		sprite(rect, rows.slice(0, lines), actor.x, actor.home.y + TILE - lines);
		if (lines === rows.length)
			plate(rect, names[actor.kind], actor.x + TILE / 2, actor.home.y - LABEL_GAP, 'enemy');
		// His offer, in a bubble that stops nothing.
		const talks = actor.mode === 'up' || (actor.mode === 'sinking' && actor.size === 1);
		if (talks && seen)
			say(rect, offerOf(actor, theme), actor.x + TILE / 2, actor.home.y - LABEL_GAP - 3, view);
		return;
	}
	// Kubernetes is painted, not drawn from rows: a tower, and an eye on it that is shut while
	// it is pending. Its gaze, while it looks, is a beam down to the floor.
	if (actor.kind === 'k8s') {
		const ground = actor.home.y + TILE;
		// The beam starts at the bottom of the eye.
		const eye = eyeOf(actor);
		if (actor.mode === 'high') gazeBeam(rect, eye.x, eye.y + 5, gazeOf(actor), ground);
		eyeTower(rect, actor.x, actor.y, ground, 1, actor.mode !== 'pending', tick);
		plate(rect, nameOf(actor), actor.x + 20, actor.y - 44, 'enemy');
		if (actor.mode !== 'wait' && !beaten(actor))
			tally(rect, actor.x + 20, actor.y - 51, stompsOf(actor) - actor.stomps, stompsOf(actor));
		return;
	}
	// A queue is painted: a centipede, as long as what is left in it.
	if (actor.kind === 'queue') {
		centipede(rect, actor.x, actor.y, QUEUE[actor.stomps] ?? 2, actor.dir > 0, tick);
		const middle = actor.x + queueLength(actor.stomps) / 2;
		plate(rect, names.queue, middle, actor.y - LABEL_GAP, 'enemy');
		return;
	}
	// A piranha: only what is out of the water, head first whichever way it is going. It is an
	// alert: out of nowhere, with its name over it, and what it is about this time.
	if (actor.kind === 'piranha') {
		if (actor.mode === 'down') return;
		const fish = actor.mode === 'charge' ? upsideDown(PIRANHA) : PIRANHA;
		const out = Math.min(Math.max(Math.ceil(actor.home.y + 2 - actor.y), 0), fish.length);
		sprite(rect, fish.slice(0, out), actor.x, actor.y);
		const { alerts } = copy.superAle;
		const jumps = Math.floor((actor.clock + (actor.home.x / TILE) * 0.45) / PACE.piranhaEvery);
		const about = alerts[(Math.floor(actor.home.x / TILE) + jumps) % alerts.length] ?? '';
		plate(rect, names.piranha, actor.x + 2, actor.y - LABEL_GAP - 9, 'enemy');
		plate(rect, about, actor.x + 2, actor.y - LABEL_GAP, 'neutral');
		return;
	}
	// An endpoint: its root stays where it is written, and its head goes where it snaps.
	if (actor.kind === 'endpoint') {
		const open = actor.mode === 'warm' || actor.mode === 'charge';
		flytrapRoot(rect, actor.home.x + TILE, actor.home.y + TILE * 2, actor.x + TILE, actor.y + 18);
		sprite(rect, open ? ENDPOINT_OPEN : ENDPOINT, actor.x, actor.y, false, 2);
		plate(rect, nameOf(actor), actor.home.x + TILE, actor.y - LABEL_GAP, 'enemy');
		return;
	}
	// A batch job hangs until it is time. Each of a batch has its number, and each of a flock its
	// letter (owner: "if I kill the first one, I don't know what the other ones are").
	if (actor.kind === 'batch') {
		const rows = actor.mode === 'wait' ? BATCH_HANGING : BATCH;
		sprite(rect, rows, actor.x, actor.y);
		plate(rect, `${names.batch} ${nth + 1}`, actor.x + TILE / 2, actor.y - LABEL_GAP, 'enemy');
		return;
	}
	if (actor.kind === 'service') {
		const colours = FLOCK[Math.floor((actor.step || actor.home.x) / TILE) % FLOCK.length];
		sprite(rect, SERVICE, actor.x, actor.y, actor.dir > 0, 2, colours);
		const letter = String.fromCharCode(65 + (nth % 26));
		plate(rect, `${names.service} ${letter}`, actor.x + 11, actor.y - LABEL_GAP, 'enemy');
		return;
	}
	const scale = actor.kind === 'ai' ? aiScale(actor.stomps) : (SCALE[actor.kind] ?? 1);
	const flies = actor.kind === 'node' || actor.kind === 'kafka';
	// Walkers bob a pixel as they go. Everyone's picture faces left: turned round when going right,
	// except the big 3 and the boss, which read one way only.
	const moving = actor.mode === 'walk' || actor.mode === 'charge';
	const hops = actor.kind === 'whale';
	const bob = moving && !flies && !hops && Math.floor(tick / 10) % 2 === 0 ? 1 : 0;
	// Postgres rears before it charges: that is the warning.
	const rear = actor.kind === 'postgres' && actor.mode === 'warm' ? 3 : 0;
	// A picture bigger than a tile, drawn as it is (iOS and Android): over the middle of where it
	// stands, its feet on the same floor, the extra going up.
	// Not Management: where he is, is already the top left corner of his picture (`placed`).
	const overTile = scale === 1 && actor.kind !== 'mgmt';
	const rise = overTile ? (rows.length || TILE) - TILE : 0;
	const aside = overTile ? ((rows[0]?.length ?? TILE) - TILE) / 2 : 0;
	sprite(rect, rows, actor.x - aside, actor.y - rise - bob - rear, actor.dir > 0, scale);
	const body = bodyOf(actor);
	const middle = actor.x + body.dx + body.width / 2;
	// Java warming up: three dots over his head, one after the other.
	if (actor.mode === 'warm' && actor.kind === 'java')
		for (let dot = 0; dot <= Math.floor(actor.clock / 0.4) % 3; dot++)
			rect(actor.x + 4 + dot * 4, actor.y - LABEL_GAP - 5, 2, 2, WARMING_COLOUR);
	// Android building up to a shot: its eyes glow redder and bigger until it fires.
	if (actor.kind === 'android' && actor.mode === 'warm')
		glow(rect, actor.x - aside, actor.y - rise - bob, Math.min(actor.clock / PACE.androidWarn, 1));
	// The third party: a spinner while it is tired, lines behind it when it runs.
	if (actor.kind === 'third') {
		if (actor.mode === 'wait') spinner(rect, middle, actor.y - LABEL_GAP - 8, tick);
		else speedLines(rect, actor.dir > 0 ? actor.x - 14 : actor.x + TILE * 2 + 2, actor.y);
	}
	// Sub-agents go unnamed. Kubernetes's whales are named like everyone else, as the stream's are
	// (owner: "it's quite obvious, but I would add it anyway"). Flat on the floor, PHP's name comes
	// down with him.
	if (actor.kind === 'agent') return;
	const drop = actor.mode === 'down' ? TILE / 2 : 0;
	plate(rect, nameOf(actor), middle, actor.y - rise - LABEL_GAP + drop, 'enemy');
	// Over the boss, once it is awake: how many stomps it still needs.
	if (isBoss(actor) && actor.mode !== 'wait' && !beaten(actor))
		tally(rect, middle, actor.y - LABEL_GAP - 7, stompsOf(actor) - actor.stomps, stompsOf(actor));
}

/**
 * The camera follows the hero, and stops at the ends of the stretch he is in. While a boss is
 * awake and he is in its arena, it holds still on the arena, so the whole fight is on screen.
 */
function cameraOf(level: Level, play: Play): { x: number; y: number } {
	const hero = play.hero.x + BOX.width / 2;
	const zone = zoneAt(level, hero);
	// Only while he is in the arena with it: wherever he is, he is on screen.
	const boss = keeperOf(play.actors, hero);
	const middle = (boss ? chamberOf(boss) : hero) - VIEW.width / 2;
	return {
		x: Math.round(Math.min(Math.max(middle, zone.from), zone.to - VIEW.width)),
		y: Math.round(play.look),
	};
}

/** The robot's parts, painted the first time he comes out on the roof. */
let robot: Record<'left' | 'right' | 'body' | 'head', HTMLCanvasElement> | undefined;
const robotOf = () => {
	const part = (paint: (rect: Rect) => void) =>
		canvasOf(ROBOT_SIZE.width, ROBOT_SIZE.height, paint);
	robot ??= {
		left: part((rect) => robotArm(rect, -1)),
		right: part((rect) => robotArm(rect, 1)),
		body: part(robotBody),
		head: part(robotHead),
	};
	return robot;
};

/**
 * The release, about to go out: the robot in the middle of Berlin, clear of the score's band. The
 * nearer he comes to the button the further along it is, and the angrier: its fists go up and down,
 * its eyes burn, the whole of it shakes. Never all the way, though. Once the button is down, its
 * eyes flicker and go out, its arms drop and its head hangs (`RULES.shutdown`).
 */
function drawRelease(
	ctx: CanvasRenderingContext2D,
	play: Play,
	from: number,
	button: number,
	tick: number,
) {
	const { left, right, body, head } = robotOf();
	const near = Math.min(Math.max((play.hero.x - from) / (button - from), 0), 1);
	const off = play.stopped;
	// Off for good after a flicker or two.
	const dead = off !== null && (off > 0.9 || Math.floor(off * 12) % 3 === 1);
	const slump = off === null ? 0 : Math.min(Math.max((off - 0.9) / 0.6, 0), 1);
	const alive = STILL || off !== null ? 0 : 1;
	// Each fist comes down in turn, harder the nearer he is, and the whole of it jumps as one lands.
	const beat = (tick / (34 - near * 16)) % 2;
	const lift = (turn: number) => {
		const at = (beat + turn) % 2;
		return alive * (at < 1 ? Math.sin(at * Math.PI) * (3 + near * 11) : 0);
	};
	const landing = alive * near > 0.35 && beat % 1 > 0.88 ? 1 : 0;
	const x = Math.round(VIEW.width / 2 - ROBOT_SIZE.middle + (landing ? (tick % 2) * 2 - 1 : 0));
	const y = BAND - 6 + landing;
	const down = Math.round(slump * 5);
	ctx.drawImage(left, x, y - Math.round(lift(0)) + down);
	ctx.drawImage(right, x, y - Math.round(lift(1)) + down);
	ctx.drawImage(body, x, y);
	const bow = Math.round(slump * 6);
	ctx.drawImage(head, x, y + bow);
	const lit = Math.floor(tick / (16 - near * 10)) % 4 === 0 ? ROBOT_EYES.flare : ROBOT_EYES.lit;
	robotEyes(painter(ctx, -x, -y - bow), dead ? ROBOT_EYES.off : STILL ? ROBOT_EYES.lit : lit);
	robotChest(painter(ctx, -x, -y), copy.superAle.release, dead ? null : 90 + Math.round(near * 9));
}

export function drawFrame(
	ctx: CanvasRenderingContext2D,
	picture: HTMLCanvasElement,
	backdrops: Partial<Record<Theme, Backdrop>>,
	level: Level,
	play: Play,
	tick: number,
) {
	const cam = cameraOf(level, play);
	const backdrop = backdrops[zoneAt(level, play.hero.x + BOX.width / 2).theme];
	if (backdrop) {
		ctx.drawImage(backdrop.sky, 0, 0);
		// What moves by itself goes behind everything else. Held still for anyone who asked for less
		// motion.
		const scenery = SCENERY[zoneAt(level, play.hero.x + BOX.width / 2).theme];
		if ('live' in scenery) scenery.live(painter(ctx), VIEW.width, HORIZON, STILL ? 0 : tick / 60);
		// Far things move slower than near ones: a quarter and a half of the camera's pace. Up and
		// down they go with the ground they stand on, so nothing comes apart when the camera rises.
		const drop = level.height - VIEW.height - cam.y;
		// On the roof, the release itself stands among the houses: the far ones are behind it.
		const here = zoneAt(level, play.hero.x + BOX.width / 2);
		const out = level.button && here.sign === 'roof' ? level.button : null;
		for (const [layer, pace] of [
			[backdrop.far, 0.25],
			[backdrop.near, 0.5],
		] as const) {
			const shift = Math.round(cam.x * pace) % DIAGRAM_WIDTH;
			if (out && layer === backdrop.near) drawRelease(ctx, play, here.from, out.x, tick);
			ctx.drawImage(layer, -shift, drop);
			ctx.drawImage(layer, DIAGRAM_WIDTH - shift, drop);
		}
	}
	// Debugging, the sky and what is far off go dim; the ground, and what moves, do not (owner:
	// "so I can see what's still functioning").
	if (play.debug) {
		ctx.globalAlpha = debugDim(play.debug);
		ctx.fillStyle = DEBUG_DIM;
		ctx.fillRect(0, 0, VIEW.width, VIEW.height);
		ctx.globalAlpha = 1;
	}
	ctx.drawImage(picture, -cam.x, -cam.y);

	const rect = painter(ctx, cam.x, cam.y);
	// Whether something from `x`, `width` wide, can reach into the picture.
	const near = (x: number, width = 0) =>
		x + width > cam.x - REACH && x < cam.x + VIEW.width + REACH;
	// Sticky notes and broken blocks, in the columns on screen only, row by row as they are written.
	const first = Math.max(Math.ceil(cam.x / TILE) - 1, 0);
	const last = Math.min(Math.floor((cam.x + VIEW.width) / TILE), level.cols - 1);
	for (let row = 0; row < level.rows; row++)
		for (let col = first; col <= last; col++) {
			const index = indexOf(level, col, row);
			const tile = level.tiles[index];
			if (tile !== 'note' && tile !== 'broken') continue;
			const x = col * TILE;
			const y = row * TILE;
			if (tile === 'note') {
				sprite(rect, play.done.has(index) ? NOTE_DONE : NOTE, x, y);
				continue;
			}
			const scenery = SCENERY[zoneAt(level, x).theme];
			// A broken block: its scenery's block, cracked. Landed on, it shakes, then drops out of
			// the picture; and then it is back.
			const since = play.shaken.get(index);
			const age = since === undefined ? 0 : play.time - since;
			const fall = Math.max(age - BROKEN.hold, 0);
			const drop = Math.round((MOVE.gravity / 2) * fall * fall);
			if (drop > VIEW.height) continue;
			const shake = age > 0 && fall === 0 ? (Math.floor(tick / 3) % 2) * 2 - 1 : 0;
			// On the jungle's water a piece is a lily pad, drawn from its left end: it sinks where it
			// is. Up in the air it is a clod like any other, and drops.
			if ('pad' in scenery && row === level.rows - 2) {
				const piece = pieceAt(level, col, row);
				if (piece[0] !== col) continue;
				scenery.pad(rect, x + shake, y, piece.length * TILE, fall > 0);
				continue;
			}
			scenery.block(rect, x + shake, y + drop);
			crack(rect, x + shake, y + drop);
		}
	level.points.forEach((point, index) => {
		if (play.taken.has(index)) return;
		if (point.x + TILE < cam.x || point.x > cam.x + VIEW.width) return;
		// A slow bob, one pixel up and down.
		sprite(rect, POINT, point.x, point.y + (Math.floor(tick / 20 + index) % 2));
	});
	level.ups.forEach((up, index) => {
		if (play.ups.has(index) || up.x + TILE < cam.x || up.x > cam.x + VIEW.width) return;
		sprite(rect, LINKEDIN, up.x, up.y + (Math.floor(tick / 20) % 2));
	});
	// Over every pipeline that leads somewhere, an arrow bobbing: this way down. Not while a boss
	// guards them, though.
	for (const door of guarded(play, level) ? [] : level.doors)
		wayDown(rect, door.x + TILE / 2, door.y + 4 + (Math.floor(tick / 15) % 2) * 2);
	// A 1kup out of a sticky note: it rises over the note, then is gone.
	if (play.popped)
		sprite(rect, LINKEDIN, play.popped.x, play.popped.y - TILE - play.popped.age * 24);
	// A story point out of a note: up, and fading.
	if (play.chime) {
		ctx.globalAlpha = Math.max(1 - play.chime.age / RULES.pop, 0);
		sprite(rect, POINT, play.chime.x, play.chime.y - TILE - play.chime.age * 24);
		ctx.globalAlpha = 1;
	}
	// Flagpoles: the flag at the bottom until he touches the pole, then on its way up.
	level.poles.forEach((pole, index) => {
		if (!near(pole.x)) return;
		const since = play.raised.get(index);
		const part = since === undefined ? 0 : Math.min((play.time - since) / RULES.flag, 1);
		flagPole(rect, pole.x, pole.y + TILE, POLE.height, part);
	});
	level.mokas.forEach((moka, index) => {
		if (!play.mokas.has(index) && near(moka.x)) sprite(rect, MOKA, moka.x, moka.y);
	});
	level.people.forEach((person, index) => {
		if (!near(person.x)) return;
		// Product, once he has had his word in the lobby, is up in his aeroplane with the board.
		if (play.met.has(index) && pilotOf(level, zoneAt(level, person.x)) === index) return;
		// Whatever their size, they stand on their tile's floor, in the middle of it.
		// They look as they do across the meeting room's table: the same drawing, the same ways.
		const { rows } = FACES[person.who];
		const top = person.y + TILE - rows.length;
		sprite(rect, rows, person.x + (TILE - (rows[0]?.length ?? TILE)) / 2, top);
		label(rect, names[person.who], person.x + TILE / 2, top - LABEL_GAP, 'friend');
		// Something to say, and not said yet: an exclamation mark over the name, bobbing.
		if (person.talk && !play.met.has(index))
			talkMark(rect, person.x + TILE / 2, top - LABEL_GAP - 14 - (Math.floor(tick / 20) % 2) * 2);
	});
	// A swinging light's chain, from the ceiling to wherever the light is now.
	for (const lift of level.lifts) {
		if (lift.kind !== 'swing' || !near(lift.x)) continue;
		const angle = swingOf(lift, play.time);
		chain(
			rect,
			lift.x,
			lift.y + 1,
			lift.x + Math.sin(angle) * LIFT.chain,
			lift.y + Math.cos(angle) * LIFT.chain - 2,
		);
	}
	// A deadline clock's hand of fire: bigger the further out.
	for (const clock of level.clocks)
		if (near(clock.x))
			handOf(clock, play.time - play.still).forEach((ball, index) => {
				fireball(rect, ball.x, ball.y, index < 2 ? 2 : CLOCK.size / 2);
			});
	// What moves, and whether each is on its way back: a tortoise looks where it is going.
	const justNow = platformsAt(level, play.time - 0.1);
	platformsAt(level, play.time).forEach((platform, index) => {
		if (!near(platform.x, platform.width)) return;
		const platforms = platformsOf(zoneAt(level, platform.x).theme);
		const back = platform.x < (justNow[index]?.x ?? platform.x);
		// A whale is out of the forge only as far as it has come out of its mouth.
		const { mouth } = platform;
		const out: Rect =
			mouth === undefined
				? rect
				: (x, y, width, height, colour) => {
						const right = Math.min(x + width, mouth);
						if (right > x) rect(x, y, right - x, height, colour);
					};
		platforms[platform.kind](out, platform.x, platform.y, platform.width, back);
		// Each of them is a Docker, and says so, as Kubernetes's do. The forge goes unnamed: it is
		// not the enemy (owner).
		if (platform.kind === 'stream')
			label(out, names.docker.toUpperCase(), platform.x + 9, platform.y - 4 - LABEL_GAP, 'enemy');
	});
	// Release City ends at the red button. The other two end with their boss, and have none.
	if (level.button) redButton(rect, level.button.x, level.button.y + TILE, play.stopped !== null);
	const view = { left: cam.x, right: cam.x + VIEW.width };
	// Debugging, the enemies are drawn apart, to go dim with the sky.
	const debugging = play.debug !== null;
	const enemies = debugging ? enemyLayer() : ctx;
	if (debugging) enemies.clearRect(0, 0, VIEW.width, VIEW.height);
	const actorRect = debugging ? painter(enemies, cam.x, cam.y) : rect;
	for (const actor of play.actors) {
		const rect = actorRect;
		// The AI makes platforms up: outlines in the air of its arena, with nothing to stand on.
		// Jump at one and it tells him he is right. And its bill runs up for as long as it talks.
		if (actor.kind === 'ai' && actor.mode !== 'wait') {
			const floor = actor.home.y + TILE;
			const middle = actor.home.x + TILE / 2;
			const awake = !beaten(actor);
			let fooled = false;
			for (const [dx, up] of awake ? MADE_UP : []) {
				madeUp(rect, middle + dx, floor - up, 32);
				fooled ||=
					play.hero.x + BOX.width > middle + dx &&
					play.hero.x < middle + dx + 32 &&
					play.hero.y < floor - up + TILE &&
					play.hero.y + heightOf(play.hero) > floor - up;
			}
			const tokens = awake ? Math.floor(play.time * TOKEN_RATE) : 4_000_000_000;
			label(rect, tokensOf(tokens), cam.x + VIEW.width / 2, cam.y + 22, 'neutral');
			if (fooled) speech(rect, copy.superAle.madeUp, middle, actor.y - LABEL_GAP - 10, view);
		}
		// Off the picture, nobody but a boss reaches into it: a boss's arena, its beam and its bill do.
		if (!isBoss(actor) && !near(actor.x)) continue;
		// Which of its kind it is, left to right as they are written: a flock's letters, a batch's
		// numbers.
		const origin = actor.kind === 'service' ? actor.step || actor.home.x : actor.home.x;
		const nth = nthOf(level, actor.kind, origin);
		// A container on its way: only its portal, for now.
		if (opening(actor)) {
			const body = bodyOf(actor);
			portal(
				rect,
				actor.x + body.dx + body.width / 2,
				actor.y + body.dy,
				actor.clock / PACE.whalePortal,
				tick,
			);
			continue;
		}
		// A card that fades in, half there.
		if (actor.kind === 'pinger' && actor.rise) enemies.globalAlpha = Math.min(shown(actor), 1);
		drawActor(rect, actor, tick, zoneAt(level, actor.home.x).theme, view, nth);
		enemies.globalAlpha = 1;
	}
	if (play.debug) {
		enemies.globalCompositeOperation = 'source-atop';
		enemies.globalAlpha = debugDim(play.debug) * 1.3;
		enemies.fillStyle = DEBUG_DIM;
		enemies.fillRect(0, 0, VIEW.width, VIEW.height);
		enemies.globalAlpha = 1;
		enemies.globalCompositeOperation = 'source-over';
		ctx.drawImage(enemies.canvas, 0, 0);
	}
	// Whoever he got rid of: upside down, a hop up, and off the bottom of the picture, as he goes
	// when he dies.
	for (const { actor, age } of play.fallen) {
		const middle = actor.y + bodyOf(actor).dy + bodyOf(actor).height / 2;
		const fall = -TUMBLE.hop * age + TUMBLE.drop * age * age;
		const flipped: Rect = (x, y, width, height, colour) =>
			rect(x, 2 * middle - y - height + fall, width, height, colour);
		drawActor(flipped, actor, tick, zoneAt(level, actor.home.x).theme, view, 0, false);
	}
	// What he has just paid with: coins bursting out of him, spinning as they fall away. Nothing
	// for anyone who asked for less motion: the remark says it.
	if (!STILL)
		for (const coin of play.spill) {
			const middle = coin.x + TILE / 2;
			const turn = Math.max(Math.abs(Math.cos(coin.age * 14)), 0.25);
			const spun: Rect = (x, y, width, height, colour) =>
				rect(middle + (x - middle) * turn, y, width * turn, height, colour);
			sprite(spun, POINT, coin.x, coin.y);
		}
	// The Gira board, over everything it has reached.
	if (play.board !== null) giraBoard(rect, Math.round(play.board), cam.y, VIEW.height, tick);
	for (const shot of play.shots) {
		// A job offer can be landed on: it has wind behind it, white, and his words on it.
		if (shot.kind === 'offer') {
			fireTail(rect, shot.x + 3, shot.y + 4, shot.vx, shot.vy, tick, WIND_TAIL);
			wordPlate(rect, copy.superAle.thrown.offer, shot.x + 3, shot.y, OFFER_BLUE);
			continue;
		}
		// Whatever hurts has a flame behind it. A container on its way back hurts nobody.
		if (shot.kind !== 'kicked') fireTail(rect, shot.x + 3, shot.y + 4, shot.vx, shot.vy, tick);
		// A laser is drawn along the way it is going; everything else looks the same from any side.
		if (shot.kind === 'laser') {
			const pace = Math.hypot(shot.vx, shot.vy) || 1;
			laser(rect, shot.x, shot.y, shot.vx / pace, shot.vy / pace);
		} else if (shot.kind === 'p0' || shot.kind === 'urgent' || shot.kind === 'sorry') {
			const colour = shot.kind === 'sorry' ? PLATE.sorry : PLATE.priority;
			wordPlate(rect, copy.superAle.thrown[shot.kind], shot.x + 3, shot.y, colour);
		} else if (shot.kind === 'oom') wordBall(rect, shot.x, shot.y, copy.superAle.thrown.oom);
		else SHOTS[shot.kind](rect, shot.x, shot.y, tick);
	}

	// A memory leak: the water, as high as it has come, over the stretch it is rising in.
	const leak = zoneAt(level, play.hero.x + BOX.width / 2).flood;
	if (leak && play.flood > 0)
		flood(rect, leak.from, level.height - TILE * 2 - play.flood, leak.to - leak.from, play.flood);

	// Debugging: a breakpoint over every enemy in sight, the wave going out from where he drank the
	// moka pot, and the banner, its bar emptying as the seconds run out.
	if (play.debug) {
		const { age } = play.debug;
		for (const actor of play.actors) {
			if (actor.mode === 'gone' || shown(actor) < 0.5 || actor.kind === 'extra') continue;
			const body = bodyOf(actor);
			const middle = actor.x + body.dx + body.width / 2;
			if (middle < view.left - TILE || middle > view.right + TILE) continue;
			breakpoint(rect, middle, actor.y - riseOf(actor) - LABEL_GAP - 9);
		}
		if (age < RULES.wave) debugWave(rect, play.debug.x, play.debug.y, age / RULES.wave);
		const part = play.debug.left / play.debug.length;
		debugBanner(painter(ctx), VIEW.width, copy.superAle.debugging, part);
	}

	// Internet Explorer's window, over everything but him, debugging's dots and wave
	// included (owner: nothing written on its button): nothing moves while it is up.
	if (play.crash) {
		const { ok, says } = copy.superAle.crash;
		const title = copy.superAle.names.explorer;
		const lines = says[play.crash.nth % says.length] ?? [];
		crashWindow(painter(ctx), VIEW.width, VIEW.height, { title, ok, lines, ready: okReady(play) });
	}

	const { hero } = play;
	const rows = lookOf(hero)[poseOf(play, tick)];
	// Wider than his box, as the Principal is: over the middle of it.
	const left = hero.x - BOX.dx - ((rows[0]?.length ?? TILE) - TILE) / 2;
	const top = hero.y - BOX.dy;
	// What he has just got, over his head: floating up, and fading.
	if (play.cheer && play.state === 'playing' && !play.crash) {
		const word = copy.superAle.cheers[play.cheer.word];
		const part = play.cheer.age / RULES.cheer;
		const x = Math.round(hero.x + BOX.width / 2 - widthOf(word) / 2);
		const y = Math.round(top - 10 - part * 22);
		ctx.globalAlpha = 1 - part * part;
		for (const [dx, dy] of CHEER_EDGE) write(rect, word, x + dx, y + dy, BLACK);
		write(rect, word, x, y, CHEER_COLOUR[play.cheer.word]);
		ctx.globalAlpha = 1;
	}
	// Dead, whatever it was that got him: he hops up, upside down, and drops off the screen.
	if (play.state === 'fell') {
		const since = play.gone;
		sprite(rect, upsideDown(rows), left, top - TUMBLE.hop * since + TUMBLE.drop * since * since);
		return;
	}
	// Just hit, he blinks.
	if (play.shield > 0 && Math.floor(tick / 4) % 2 === 0) return;
	if (!play.debug) {
		sprite(rect, rows, left, top, hero.facing < 0);
		return;
	}
	// Debugging, he glows and flashes, one colour after another, nearly white and back (owner: "so I
	// understand that I have superpower"). In its last moments the flashing slows, so that he sees
	// it running out.
	const remaining = play.debug.left;
	const pace = remaining < DEBUG_ENDING ? 9 : 3;
	const turn = Math.floor(tick / pace) % DEBUG_FLASH.length;
	const flip = hero.facing < 0;
	for (const [dx, dy] of DEBUG_HALO)
		sprite(rect, rows, left + dx, top + dy, flip, 1, DEBUG_GLOW[turn]);
	const dim = remaining < DEBUG_ENDING && Math.floor(tick / pace) % 2 === 1;
	sprite(rect, rows, left, top, flip, 1, dim ? undefined : DEBUG_FLASH[turn]);
}

/**
 * How far past the picture's edges something can stand and still show in it: the widest name
 * plate, a recruiter's card, Postgres, a swinging light, a clock's hand, with room to spare.
 */
const REACH = 128;

/** Where each kind is written in a level, left to right, worked out once per level. */
const written = new WeakMap<Level, Map<Kind, number[]>>();

/** How many of `kind` are written left of `x`: which of its kind one is. */
function nthOf(level: Level, kind: Kind, x: number): number {
	let byKind = written.get(level);
	if (!byKind) {
		byKind = new Map();
		for (const one of level.spawns) {
			const xs = byKind.get(one.kind) ?? [];
			xs.push(one.x);
			byKind.set(one.kind, xs);
		}
		written.set(level, byKind);
	}
	let nth = 0;
	for (const other of byKind.get(kind) ?? []) if (other < x) nth++;
	return nth;
}

/** The AI's bill, as words: written again only when the number changes. */
let bill = { tokens: -1, words: '' };
const tokensOf = (tokens: number) => {
	if (tokens !== bill.tokens) bill = { tokens, words: copy.superAle.tokens(tokens) };
	return bill.words;
};

/** A picture upside down, turned once and kept. */
const turned = new WeakMap<readonly string[], readonly string[]>();
function upsideDown(rows: readonly string[]): readonly string[] {
	let down = turned.get(rows);
	if (!down) {
		down = [...rows].reverse();
		turned.set(rows, down);
	}
	return down;
}

/** How dim: coming in with the first wave; a wave on top of it, from another moka pot, leaves it. */
const debugDim = (debug: NonNullable<Play['debug']>) =>
	0.45 * (debug.length <= RULES.debug ? Math.min(debug.age / (RULES.wave / 2), 1) : 1);

/** Where the enemies are drawn while he debugs, to go dim by themselves. */
let enemyCanvas: HTMLCanvasElement | undefined;
function enemyLayer(): CanvasRenderingContext2D {
	enemyCanvas ??= Object.assign(document.createElement('canvas'), {
		width: VIEW.width,
		height: VIEW.height,
	});
	return enemyCanvas.getContext('2d') as CanvasRenderingContext2D;
}

/** How far a picture bigger than its tile goes up from where it stands: where its name plate is. */
function riseOf(actor: Actor): number {
	if (actor.kind === 'extra' || actor.kind === 'mgmt' || (SCALE[actor.kind] ?? 1) !== 1) return 0;
	return Math.max(rowsOf(actor).length - TILE, 0);
}

/** The words over his head: an edge of black all round, so they read on any sky. */
const CHEER_EDGE = [
	[-1, 0],
	[1, 0],
	[0, -1],
	[0, 1],
] as const;

/** How he looks, as big as he is: a Junior, a Senior, or a Principal in his armour. */
const lookOf = (hero: Pick<Hero, 'tall' | 'principal'>) =>
	hero.principal ? PRINCIPAL : hero.tall ? SENIOR : HERO;

/**
 * How he goes when he dies: up at `hop` px/s, and down under `drop`. By the time he may carry
 * on (`RULES.respawn`) he is off the bottom of the picture.
 */
const TUMBLE = { hop: 240, drop: 520 } as const;

/** How tall the score's band is, across the top. */
const BAND = 18;

/**
 * The score's band across the top, dark so its white words can be read, with LinkedIn's mark at
 * its left for the connections counter. The words themselves are the score line's.
 */
export function drawCounter(ctx: CanvasRenderingContext2D) {
	const rect = painter(ctx);
	rect(0, 0, VIEW.width, BAND, NIGHT_COLOUR);
	sprite(rect, LINKEDIN, 3, 1);
}

type Face = (typeof copy.superAle.talk)[keyof typeof copy.superAle.talk]['face'];

/** `painted`: not drawn from rows. */
type Sitter = { rows: readonly string[]; painted?: true };

/**
 * Who sits on the other side of the meeting room's table. Kubernetes is painted, not drawn from
 * rows.
 */
const FACES: Record<Face, Sitter> = {
	cto: { rows: CTO },
	ai: { rows: AI },
	prompter: { rows: PROMPTER },
	felead: { rows: FE_LEAD },
	belead: { rows: BE_LEAD },
	k8s: { rows: ENEMY.k8s, painted: true },
	product: { rows: PRODUCT },
	sales: { rows: SALES },
	marketing: { rows: MARKETING },
	legal: { rows: LEGAL },
	care: { rows: CARE },
	mgmt: { rows: MANAGEMENT },
	devops: { rows: DEVOPS },
	qa: { rows: QA },
};

/**
 * The two sides of the meeting room's table: the hero on the left, and whoever he is listening
 * to on the right. No names and no platforms: the words below say who is speaking, and it is the
 * same picture for every conversation in the game.
 */
function meeting(rect: Rect, tick: number, other: Sitter, hero: readonly string[]) {
	meetingRoom(rect, VIEW.width, VIEW.height, tick);
	if (other.painted) eyeTower(rect, 250 - 40, MEETING_FLOOR - 118, MEETING_FLOOR, 2, true, tick);
	else {
		// Four times bigger; Management, twice as tall as anyone, two.
		const scale = other.rows.length > 2 * TILE ? 2 : 4;
		const wide = (other.rows[0]?.length ?? TILE) * scale;
		// Whoever it is looks at him: everyone is drawn facing left.
		const left = 250 - wide / 2;
		const top = MEETING_FLOOR - other.rows.length * scale;
		sprite(rect, other.rows, left, top, false, scale);
	}
	sprite(rect, hero, 44, MEETING_FLOOR - hero.length * 4, false, 4);
}

export function drawCloseUp(ctx: CanvasRenderingContext2D, play: Play, tick = 0) {
	if (!play.talk) return;
	const { face } = copy.superAle.talk[play.talk.key];
	meeting(painter(ctx), tick, FACES[face], lookOf(play.hero).stand);
}

/** The whole map, painted once: it is bigger than the screen, and scrolls. */
export const paintMap = (): HTMLCanvasElement =>
	canvasOf(MAP_SIZE.width, MAP_SIZE.height, mapGround);

/** How tall the band of words under the map is: the place's name, its level, whether it is fixed. */
const MAP_BAND = 40;

/** The part of the map on screen: it follows the hero, and stops at the map's edges. */
function mapCamera(trip: Trip): { x: number; y: number } {
	const at = whereOn(trip);
	const tall = VIEW.height - MAP_BAND;
	return {
		x: Math.round(Math.min(Math.max(at.x - VIEW.width / 2, 0), MAP_SIZE.width - VIEW.width)),
		y: Math.round(Math.min(Math.max(at.y - tall + 26, 0), MAP_SIZE.height - tall)),
	};
}

/** Each place's name and checkbox, over the painted map. `rect` is already the camera's. */
function drawPlaces(rect: Rect, fixed: Fixed) {
	for (const place of PLACES) {
		const name = NAME_SPOTS[place.id];
		smallCheck(rect, place.x + 12, place.y + 1, isFixedAt(fixed, place));
		label(rect, copy.superAle.map.places[place.id].name, name.x, name.y, 'neutral');
	}
}

/**
 * The map: its ground, "the cloud" drifting over it, each place's name and checkbox, and the hero
 * where he stands or walks. The words about the place he is at go in the band below.
 */
export function drawMap(
	ctx: CanvasRenderingContext2D,
	picture: HTMLCanvasElement,
	trip: Trip,
	fixed: Fixed,
	tick: number,
) {
	const cam = mapCamera(trip);
	ctx.drawImage(picture, -cam.x, -cam.y);
	const rect = painter(ctx, cam.x, cam.y);
	drawPlaces(rect, fixed);
	// One cloud crosses the top, slowly. It stays put for anyone who asked for less motion.
	cloud(rect, STILL ? 120 : ((tick / 12) % (MAP_SIZE.width + 60)) - 50, 22);
	const at = whereOn(trip);
	const pose: Pose = walking(trip) && Math.floor(tick / 8) % 2 === 0 ? 'walk' : 'stand';
	sprite(rect, HERO[pose], Math.round(at.x) - 8, Math.round(at.y) - 15, at.facing < 0);
	painter(ctx)(0, VIEW.height - MAP_BAND, VIEW.width, MAP_BAND, NIGHT_COLOUR);
}

/** How many screens the ending has: done, the CTO's question, his answer, what comes next. */
export const ENDING_CARDS = 4;

/** How big he is drawn for his answer: three times what he is across the table. */
const ZOOM = 12;

/**
 * A screen of the ending, after the first (which is the map, with all three ticked). The meeting
 * room and the CTO; him alone against its wall, close enough to fill the picture; and the night.
 */
export function drawEnding(ctx: CanvasRenderingContext2D, card: number) {
	const rect = painter(ctx);
	if (card === 1) return meeting(rect, 0, FACES.cto, HERO.stand);
	if (card === 2) {
		rect(0, 0, VIEW.width, VIEW.height, MEETING_WALL);
		const wide = (HERO.stand[0]?.length ?? TILE) * ZOOM;
		sprite(rect, HERO.stand, (VIEW.width - wide) / 2, 10, false, ZOOM);
		// Head and shoulders only: the words' box hides the rest, and nothing of him shows under it.
		rect(0, VIEW.height - 10, VIEW.width, 10, MEETING_WALL);
		return;
	}
	rect(0, 0, VIEW.width, VIEW.height, NIGHT_COLOUR);
	stars(rect, VIEW.width, VIEW.height);
}

/** The title screen's picture, painted the first time it is shown. */
let titlePicture: HTMLCanvasElement | undefined;

/**
 * The title screen (the owner's pick of sketches): him, bald and shining, peeking up over a wall
 * of level 1's bricks under the stars, at a pipeline. The words go over the sky, at the top.
 */
export function drawTitle(ctx: CanvasRenderingContext2D) {
	titlePicture ??= canvasOf(VIEW.width, VIEW.height, (rect) => {
		rect(0, 0, VIEW.width, VIEW.height, NIGHT_COLOUR);
		stars(rect, VIEW.width, 150);
		pipeline(rect, 250, 100, 68);
		peeking(rect, PEEK.cx, PEEK.top, PEEK.width);
		const wall = VIEW.height - TILE * 2;
		for (let x = 0; x < VIEW.width; x += TILE)
			for (let y = wall; y < VIEW.height; y += TILE)
				SCENERY['server-room'].ground(rect, x, y, y === wall, x / TILE + y);
	});
	ctx.drawImage(titlePicture, 0, 0);
}

/** How many cards the story has: one picture each, in order. */
export const STORY_CARDS = 3;

/**
 * A card of the story. The architect, alone under the stars; the whole map, small; and the
 * meeting room, where the CTO says what there is to do. The words go in the box below.
 */
export function drawStory(ctx: CanvasRenderingContext2D, card: number, map: HTMLCanvasElement) {
	const rect = painter(ctx);
	if (card === 0) {
		rect(0, 0, VIEW.width, VIEW.height, NIGHT_COLOUR);
		stars(rect, VIEW.width, 110);
		sprite(rect, HERO.stand, VIEW.width / 2 - 48, 30, false, 6);
		return;
	}
	if (card === 1) {
		// The whole map, made small enough to fit above the words, with sea all round it. Made
		// smaller by a fraction, it is smoothed: dropped pixels would lose the roads.
		const scale = VIEW.width / MAP_SIZE.width;
		rect(0, 0, VIEW.width, VIEW.height, SEA_COLOUR);
		ctx.imageSmoothingEnabled = true;
		ctx.drawImage(map, 0, 4, VIEW.width, Math.round(MAP_SIZE.height * scale));
		ctx.imageSmoothingEnabled = false;
		return;
	}
	// The last one is the meeting room: the CTO gives him the three things, and off he goes.
	meeting(rect, 0, FACES.cto, HERO.stand);
}
