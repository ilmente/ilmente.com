// One frame of Super Ale on a 320×200 canvas: sky, backdrop, the level, the hero.
// See docs/adr/0018-game-super-ale.md

import { copy } from '../../content/copy';
import { isStill } from '../../ui/media';
import {
	type Actor,
	aiScale,
	beaten,
	bodyOf,
	CHAMBER,
	chamberOf,
	contractOf,
	isBoss,
	PACE,
	SCALE,
	shown,
	stompsOf,
} from './actors';
import {
	AI,
	AI_THINKING,
	ANDROID_HOT,
	BE_LEAD,
	BERLIN_PLATFORMS,
	BERLIN_TRACKS,
	bug,
	build,
	buzzword,
	CARE,
	CONTRACT,
	CTO,
	canopy,
	checkbox,
	contractStrip,
	crack,
	DEVOPS,
	DIAGRAM_WIDTH,
	database,
	demon,
	deployButton,
	door,
	drawer,
	ENEMY,
	EXTRAS,
	event,
	FE_LEAD,
	fireTail,
	flames,
	flat,
	giraBoard,
	glow,
	HELL_PLATFORMS,
	HELL_TRACKS,
	HERO,
	ISSUE,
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
	MOKA,
	MONEY,
	madeUp,
	meetingRoom,
	NIGHT_COLOUR,
	NOTE,
	NOTE_DONE,
	offer,
	PLATE,
	PLATFORMS,
	POINT,
	type Pose,
	PRODUCT,
	PROMPTER,
	pipeline,
	pips,
	popUp,
	QA,
	REORG,
	REST_AWAKE,
	type Rect,
	SALES,
	SCENERY,
	SECURITY,
	SENIOR,
	SUDO_COLOUR,
	speech,
	speedLines,
	spinner,
	sprite,
	sso,
	TICKET,
	TRACKS,
	textWall,
	trunk,
	WARMING_COLOUR,
	WEB_BARE,
	WHALE,
	wayDown,
	yaml,
} from './art';
import { MAP_SIZE, mapCloud, mapGround, NAME_SPOTS, SEA_COLOUR, smallCheck, stars } from './atlas';
import { BOX, heightOf } from './hero';
import { type Level, OFFICES, type Theme, TILE, tileAt, zoneAt } from './level';
import { LIFT, platformsAt } from './lifts';
import { type Fixed, isFixedAt, PLACES, type Trip, walking, whereOn } from './map';
import { burning, guarded, type Play } from './play';

/** What moves, and what it runs along, as each scenery draws them. */
const tracksOf = (theme: Theme) =>
	theme === 'berlin' || theme === 'office'
		? BERLIN_TRACKS
		: theme === 'hell'
			? HELL_TRACKS
			: TRACKS;
const platformsOf = (theme: Theme) =>
	theme === 'berlin' || theme === 'office'
		? BERLIN_PLATFORMS
		: theme === 'hell'
			? HELL_PLATFORMS
			: PLATFORMS;

export const VIEW = { width: 320, height: 200 } as const;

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
 * stretch's scenery draws them, databases, pipelines.
 */
export function paintLevel(level: Level): HTMLCanvasElement {
	return canvasOf(level.width, level.height, (rect) => {
		// Behind everything: the trunks under the treetops, and what the moving platforms run along.
		for (let row = 0; row < level.rows; row++)
			for (let col = 0; col < level.cols; col++) {
				if (tileAt(level, col, row) !== 'canopy' || tileAt(level, col - 1, row) === 'canopy')
					continue;
				let end = col;
				while (tileAt(level, end + 1, row) === 'canopy') end++;
				let foot = row + 1;
				const middle = Math.floor((col + end) / 2);
				while (foot < level.rows && tileAt(level, middle, foot) === 'air') foot++;
				trunk(rect, ((col + end + 1) * TILE) / 2, row * TILE + 8, (foot - row) * TILE - 8);
			}
		for (const lift of level.lifts) {
			const tracks = tracksOf(zoneAt(level, lift.x).theme);
			if (lift.kind === 'spinner') tracks.spinner(rect, lift.x, lift.y, LIFT.radius);
			else tracks[lift.kind](rect, lift.x, lift.y, lift.length);
		}
		// A lift at both its ends, and over the end he steps out at, the name of the floor.
		for (const way of level.doors) {
			if (!way.lift) continue;
			liftDoor(rect, way.x, way.y + TILE, TILE * 2, true);
			liftDoor(rect, way.to.x, way.to.y + TILE, TILE * 2, false);
			const { sign } = zoneAt(level, way.to.x);
			if (sign) label(rect, copy.superGame.floors[sign], way.to.x + TILE, way.to.y - 34, 'neutral');
		}
		for (let col = 0; col < level.cols; col++) {
			const scenery = SCENERY[zoneAt(level, col * TILE).theme];
			// A column with no floor is a pit: its bottom is null.
			// A gap in the floor is left open: the sky shows through it, all the way down.
			if (level.lava.has(col)) lava(rect, col * TILE, level.height - TILE * 2, col);
			for (let row = 0; row < level.rows; row++) {
				const x = col * TILE;
				const y = row * TILE;
				const tile = tileAt(level, col, row);
				if (tile === 'rack')
					scenery.ground(rect, x, y, tileAt(level, col, row - 1) !== 'rack', col + row * 3);
				if (tile === 'container') scenery.block(rect, x, y);
				if (tile === 'database') database(rect, x, y);
				if (tile === 'check') checkbox(rect, x, y, (col + row) % 2 === 0);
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
					pipeline(rect, x, y, (below - row + 1) * TILE);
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

const names = copy.superGame.names;
/** Whether the visitor's system asks for less motion: the backend's code then stands still. */
const STILL = isStill();
const PEOPLE = {
	qa: QA,
	security: SECURITY,
	devops: DEVOPS,
	prompter: PROMPTER,
	felead: FE_LEAD,
	belead: BE_LEAD,
	care: CARE,
	product: PRODUCT,
	marketing: MARKETING,
	sales: SALES,
	legal: LEGAL,
} as const;
const SHOTS = {
	bug,
	offer,
	event,
	yaml,
	build,
	sso,
	ticket: (rect: Rect, x: number, y: number) => sprite(rect, TICKET, x, y),
	money: (rect: Rect, x: number, y: number) => sprite(rect, MONEY, x - 2, y),
	reorg: (rect: Rect, x: number, y: number) => sprite(rect, REORG, x - 2, y - 1),
	contract: (rect: Rect, x: number, y: number) => sprite(rect, CONTRACT, x, y),
	wall: textWall,
} as const;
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

/** The picture an enemy shows right now. */
function rowsOf(actor: Exclude<Actor, { kind: 'extra' }>): readonly string[] {
	if (actor.kind === 'whale') return WHALE;
	if (actor.kind === 'hunter') return ENEMY.recruiter;
	if (actor.kind === 'ai') return actor.mode === 'pending' ? AI_THINKING : AI;
	if (actor.kind === 'agent') return AI;
	if (actor.kind === 'mgmt') return MANAGEMENT;
	if (actor.kind === 'issue') return ISSUE;
	if (actor.kind === 'web' && actor.stomps > 0) return WEB_BARE;
	if (actor.kind === 'rest' && actor.mode === 'charge') return REST_AWAKE;
	if (actor.kind === 'android' && actor.mode === 'fire') return ANDROID_HOT;
	const rows = ENEMY[actor.kind as keyof typeof ENEMY];
	return actor.mode === 'down' ? flat(rows) : rows;
}

/** What its name plate says: REST's carries its status, Kubernetes's what it is doing. */
function nameOf(actor: Actor): string {
	if (actor.kind === 'rest') return `${names.rest} ${actor.mode === 'charge' ? 409 : 200}`;
	if (actor.kind === 'k8s' && actor.mode === 'pending') return copy.superGame.pending;
	if (actor.kind === 'mgmt' && actor.mode === 'pending') return copy.superGame.onCall;
	if (actor.kind === 'mgmt' && actor.mode === 'down') return copy.superGame.givenIn;
	if (actor.kind === 'ai' && actor.mode === 'pending') return copy.superGame.thinking;
	return names[actor.kind as keyof typeof names];
}

/** What a recruiter is saying, if anything: his offer while he is up, and a word when stomped. */
function offerOf(actor: Actor, theme: Theme): string | null {
	const { offers, hell, lift, stomped } = copy.superGame.recruiter;
	if (actor.mode === 'sinking' && actor.size === 1) return stomped;
	if (actor.mode !== 'up') return null;
	// Every third time, where he is has a line of its own.
	if (actor.step % 3 === 1 && theme === 'hell') return hell;
	if (actor.step % 3 === 1 && theme === 'office') return lift;
	return offers[(Math.floor(actor.home.x / TILE) + actor.step) % offers.length] ?? null;
}

function drawActor(
	rect: Rect,
	actor: Actor,
	tick: number,
	theme: Theme,
	view: { left: number; right: number },
) {
	if (actor.mode === 'gone') return;
	// A department's door, with its name over it, and whatever Legal has rolled out of it.
	if (actor.kind === 'office') {
		door(rect, actor.x, actor.y);
		label(rect, names[OFFICES[actor.size] ?? 'legal'], actor.x + TILE / 2, actor.y - 16, 'neutral');
		const strip = contractOf(actor);
		if (strip) contractStrip(rect, strip.x, strip.y, strip.width, actor.dir);
		return;
	}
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
	// The recruiter comes up out of his pipeline: only the part above its rim is drawn.
	if (actor.kind === 'recruiter' || actor.kind === 'hunter') {
		// Away from a pipeline he comes out of whatever the place has: a pop-up window, a rack's
		// drawer, a crack in hell's floor, a lift, a door.
		if (actor.kind === 'hunter') {
			if (theme === 'frontend') popUp(rect, actor.x, actor.home.y);
			else if (theme === 'backend') drawer(rect, actor.x, actor.home.y);
			else if (theme === 'hell') crack(rect, actor.x, actor.home.y, tick);
			else if (theme === 'office') liftDoor(rect, actor.x, actor.home.y + TILE, TILE, false);
			else door(rect, actor.x, actor.home.y);
		}
		const lines = Math.round(rows.length * shown(actor));
		sprite(rect, rows.slice(0, lines), actor.x, actor.home.y + TILE - lines);
		if (lines === rows.length)
			label(rect, names[actor.kind], actor.x + TILE / 2, actor.home.y - LABEL_GAP, 'enemy');
		// His offer, in a bubble that stops nothing.
		const seen = actor.x + TILE > view.left && actor.x < view.right;
		const offer = seen ? offerOf(actor, theme) : null;
		if (offer) speech(rect, offer, actor.x + TILE / 2, actor.home.y - LABEL_GAP - 3, view);
		return;
	}
	// Kubernetes is painted, not drawn from rows: a demon with the wheel for a head.
	if (actor.kind === 'k8s') {
		demon(rect, actor.x, actor.y, 1, tick, actor.mode !== 'pending' && actor.mode !== 'wait');
		label(rect, nameOf(actor), actor.x + 24, actor.y - LABEL_GAP, 'enemy');
		if (actor.mode !== 'wait' && !beaten(actor))
			pips(
				rect,
				actor.x + 24,
				actor.y - LABEL_GAP - 7,
				stompsOf(actor) - actor.stomps,
				stompsOf(actor),
			);
		return;
	}
	const scale = actor.kind === 'ai' ? aiScale(actor.stomps) : (SCALE[actor.kind] ?? 1);
	const flies = actor.kind === 'node' || actor.kind === 'kafka';
	// Walkers bob a pixel as they go. Everyone's picture faces left: turned round when going right,
	// except the big 3 and the boss, which read one way only.
	const moving = actor.mode === 'walk' || actor.mode === 'charge';
	const bob = moving && !flies && actor.kind !== 'whale' && Math.floor(tick / 10) % 2 === 0 ? 1 : 0;
	const turns = actor.kind !== 'third' && actor.kind !== 'rest';
	sprite(rect, rows, actor.x, actor.y - bob, turns && actor.dir > 0, scale);
	const body = bodyOf(actor);
	const middle = actor.x + body.dx + body.width / 2;
	// Java warming up: three dots over his head, one after the other.
	if (actor.mode === 'warm' && actor.kind === 'java')
		for (let dot = 0; dot <= Math.floor(actor.clock / 0.4) % 3; dot++)
			rect(actor.x + 4 + dot * 4, actor.y - LABEL_GAP - 5, 2, 2, WARMING_COLOUR);
	// Android building up to a shot: its eyes glow redder and bigger until it fires.
	if (actor.kind === 'android' && actor.mode === 'warm')
		glow(rect, actor.x, actor.y, Math.min(actor.clock / PACE.androidWarn, 1));
	// The third party: a spinner while it is tired, lines behind it when it runs.
	if (actor.kind === 'third') {
		if (actor.mode === 'wait') spinner(rect, middle, actor.y - LABEL_GAP - 8, tick);
		else speedLines(rect, actor.dir > 0 ? actor.x - 14 : actor.x + TILE * 2 + 2, actor.y);
	}
	// Whales, issues and sub-agents go unnamed. Flat on the floor, PHP's name comes down with him.
	if (actor.kind === 'whale' || actor.kind === 'issue' || actor.kind === 'agent') return;
	const drop = actor.mode === 'down' ? TILE / 2 : 0;
	label(rect, nameOf(actor), middle, actor.y - LABEL_GAP + drop, 'enemy');
	// Over the boss, once it is awake: how many stomps it still needs.
	if (isBoss(actor) && actor.mode !== 'wait' && !beaten(actor))
		pips(rect, middle, actor.y - LABEL_GAP - 7, stompsOf(actor) - actor.stomps, stompsOf(actor));
}

/**
 * The camera follows the hero, and stops at the ends of the stretch he is in. While a boss is
 * awake and he is in its arena, it holds still on the arena, so the whole fight is on screen.
 */
function cameraOf(level: Level, play: Play): { x: number; y: number } {
	const zone = zoneAt(level, play.hero.x + BOX.width / 2);
	// Only while he is in the arena with it: wherever he is, he is on screen.
	const boss = play.actors.find(
		(actor) =>
			isBoss(actor) &&
			!beaten(actor) &&
			actor.mode !== 'wait' &&
			Math.abs(play.hero.x + BOX.width / 2 - chamberOf(actor)) <= CHAMBER + TILE,
	);
	const middle = boss
		? chamberOf(boss) - VIEW.width / 2
		: play.hero.x + BOX.width / 2 - VIEW.width / 2;
	return {
		x: Math.round(Math.min(Math.max(middle, zone.from), zone.to - VIEW.width)),
		y: Math.round(play.look),
	};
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
		for (const [layer, pace] of [
			[backdrop.far, 0.25],
			[backdrop.near, 0.5],
		] as const) {
			const shift = Math.round(cam.x * pace) % DIAGRAM_WIDTH;
			ctx.drawImage(layer, -shift, drop);
			ctx.drawImage(layer, DIAGRAM_WIDTH - shift, drop);
		}
	}
	ctx.drawImage(picture, -cam.x, -cam.y);

	const rect = painter(ctx, cam.x, cam.y);
	level.tiles.forEach((tile, index) => {
		if (tile !== 'note') return;
		const x = (index % level.cols) * TILE;
		if (x + TILE < cam.x || x > cam.x + VIEW.width) return;
		const y = Math.floor(index / level.cols) * TILE;
		sprite(rect, play.done.has(index) ? NOTE_DONE : NOTE, x, y);
	});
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
	level.mokas.forEach((moka, index) => {
		if (!play.mokas.has(index)) sprite(rect, MOKA, moka.x, moka.y);
	});
	for (const person of level.people) {
		// Whatever their size, they stand on their tile's floor, in the middle of it.
		const rows = PEOPLE[person.who];
		const top = person.y + TILE - rows.length;
		sprite(rect, rows, person.x + (TILE - (rows[0]?.length ?? TILE)) / 2, top);
		label(rect, names[person.who], person.x + TILE / 2, top - LABEL_GAP, 'friend');
	}
	for (const platform of platformsAt(level, play.time)) {
		const platforms = platformsOf(zoneAt(level, platform.x).theme);
		platforms[platform.kind](rect, platform.x, platform.y, platform.width);
	}
	for (const fire of level.fires) flames(rect, fire.x, fire.y, burning(fire, play.time), tick);
	// Release Island ends at the red button. The other two end with their boss, and have none.
	if (level.button) deployButton(rect, level.button.x, level.button.y + TILE, play.state === 'won');
	const view = { left: cam.x, right: cam.x + VIEW.width };
	for (const actor of play.actors) {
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
			label(rect, copy.superGame.tokens(tokens), cam.x + VIEW.width / 2, cam.y + 22, 'neutral');
			if (fooled) speech(rect, copy.superGame.right, middle, actor.y - LABEL_GAP - 10, view);
		}
		drawActor(rect, actor, tick, zoneAt(level, actor.home.x).theme, view);
	}
	// The Gira board, over everything it has reached.
	if (play.board !== null) giraBoard(rect, Math.round(play.board), cam.y, VIEW.height, tick);
	for (const shot of play.shots) {
		// Whatever hurts has a flame behind it. The two things he can jump on have none.
		if (shot.kind !== 'sso' && shot.kind !== 'reorg')
			fireTail(rect, shot.x + 3, shot.y + 4, shot.vx, shot.vy, tick);
		// A laser is drawn along the way it is going; everything else looks the same from any side.
		if (shot.kind === 'laser') {
			const pace = Math.hypot(shot.vx, shot.vy) || 1;
			laser(rect, shot.x, shot.y, shot.vx / pace, shot.vy / pace);
		} else if (shot.kind === 'p0' || shot.kind === 'urgent' || shot.kind === 'sorry') {
			const colour = shot.kind === 'sorry' ? PLATE.sorry : PLATE.priority;
			buzzword(rect, copy.superGame.thrown[shot.kind], shot.x + 3, shot.y, colour);
		} else if (shot.kind === 'buzz') {
			const words = copy.superGame.buzzwords;
			buzzword(rect, words[(shot.word ?? 0) % words.length] ?? '', shot.x + 3, shot.y);
		} else SHOTS[shot.kind](rect, shot.x, shot.y, tick);
	}

	const { hero } = play;
	const left = hero.x - BOX.dx;
	const top = hero.y - BOX.dy;
	const rows = (hero.tall ? SENIOR : HERO)[poseOf(play, tick)];
	// Dead: he hops up and drops off the screen, upside down.
	if (play.state === 'fell') {
		const since = play.gone;
		sprite(rect, [...rows].reverse(), left, top - 150 * since + 400 * since * since);
		return;
	}
	// Just hit, he blinks.
	if (play.shield > 0 && Math.floor(tick / 4) % 2 === 0) return;
	sprite(rect, rows, left, top, hero.facing < 0);
	// sudo: four sparks going round him.
	if (play.sudo > 0)
		for (let spark = 0; spark < 4; spark++) {
			const angle = tick / 6 + (spark * Math.PI) / 2;
			const cy = hero.y + heightOf(hero) / 2;
			rect(hero.x + 4 + Math.cos(angle) * 11, cy + Math.sin(angle) * 11, 2, 2, SUDO_COLOUR);
		}
}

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

type Face = (typeof copy.superGame.talk)[keyof typeof copy.superGame.talk]['face'];

/**
 * Who sits on the other side of the meeting room's table. Kubernetes is painted, not drawn from
 * rows.
 */
const FACES: Record<Face, { rows: readonly string[]; painted?: true }> = {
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
	security: { rows: SECURITY },
};

/**
 * The two sides of the meeting room's table: the hero on the left, and whoever he is listening
 * to on the right. No names and no platforms: the words below say who is speaking, and it is the
 * same picture for every conversation in the game.
 */
function meeting(
	rect: Rect,
	tick: number,
	other: { rows: readonly string[]; painted?: true },
	hero: readonly string[],
) {
	meetingRoom(rect, VIEW.width, VIEW.height, tick);
	if (other.painted) demon(rect, 250 - 48, MEETING_FLOOR - 96, 2, tick, false);
	else {
		// Four times bigger; the knight, already a head taller, three; Management, two.
		const scale = other.rows.length > 24 ? 2 : other.rows.length > TILE ? 3 : 4;
		const wide = (other.rows[0]?.length ?? TILE) * scale;
		// Whoever it is looks at him: everyone is drawn facing left.
		sprite(
			rect,
			other.rows,
			250 - wide / 2,
			MEETING_FLOOR - other.rows.length * scale,
			false,
			scale,
		);
	}
	sprite(rect, hero, 44, MEETING_FLOOR - hero.length * 4, false, 4);
}

export function drawCloseUp(ctx: CanvasRenderingContext2D, play: Play, tick = 0) {
	if (!play.talk) return;
	const { face } = copy.superGame.talk[play.talk.key];
	meeting(painter(ctx), tick, FACES[face], (play.hero.tall ? SENIOR : HERO).stand);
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
		label(rect, copy.superGame.map.places[place.id].name, name.x, name.y, 'neutral');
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
	mapCloud(rect, STILL ? 120 : ((tick / 12) % (MAP_SIZE.width + 60)) - 50, 22);
	const at = whereOn(trip);
	const pose: Pose = walking(trip) && Math.floor(tick / 8) % 2 === 0 ? 'walk' : 'stand';
	sprite(rect, HERO[pose], Math.round(at.x) - 8, Math.round(at.y) - 15, at.facing < 0);
	painter(ctx)(0, VIEW.height - MAP_BAND, VIEW.width, MAP_BAND, NIGHT_COLOUR);
}

/** The ending's picture: the meeting room once more, and the CTO with the last word. */
export const drawEnding = (ctx: CanvasRenderingContext2D) =>
	meeting(painter(ctx), 0, FACES.cto, HERO.stand);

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
