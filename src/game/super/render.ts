// One frame of Super Alessandro on a 320×200 canvas: sky, backdrop, the level, the hero.
// See docs/adr/0018-game-super-alessandro.md

import { copy } from '../../content/copy';
import { STILL_QUERY } from '../../ui/media';
import {
	type Actor,
	beaten,
	bodyOf,
	contractOf,
	isBoss,
	PACE,
	SCALE,
	shown,
	stompsOf,
} from './actors';
import {
	ANDROID_HOT,
	BE_LEAD,
	BERLIN_PLATFORMS,
	BERLIN_TRACKS,
	BOUNCER,
	bubble,
	bug,
	build,
	buzzword,
	CARE,
	CONTRACT,
	CTO,
	canopy,
	checkbox,
	closeUpSky,
	contractStrip,
	DASHBOARD,
	DATA_TEAM,
	DEVOPS,
	DIAGRAM_WIDTH,
	database,
	deployButton,
	door,
	ENEMY,
	EXTRAS,
	event,
	FE_LEAD,
	fireTail,
	flag,
	flames,
	flat,
	flyingStage,
	giraBoard,
	glow,
	HERO,
	INK,
	ISSUE,
	LEGAL,
	LINKEDIN,
	label,
	laser,
	lava,
	MANAGEMENT,
	MANAGEMENT_CALL,
	MANAGEMENT_STEP,
	MARKETING,
	MOKA,
	MONEY,
	NIGHT_COLOUR,
	NOTE,
	NOTE_DONE,
	offer,
	PLATFORMS,
	POINT,
	type Pose,
	PRODUCT,
	pad,
	pipeline,
	pips,
	plate,
	QA,
	REORG,
	REST_AWAKE,
	REVERSED,
	type Rect,
	rack,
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
	type Tone,
	TRACKS,
	trunk,
	WARMING_COLOUR,
	WEB_BARE,
	WHALE,
	wayDown,
	yaml,
} from './art';
import { MAP_SIZE, mapCloud, mapGround, NAME_SPOTS, SEA_COLOUR, smallFlag, stars } from './atlas';
import { BOX, heightOf } from './hero';
import { type Level, type Theme, TILE, tileAt, zoneAt } from './level';
import { LIFT, platformsAt } from './lifts';
import { type Flags, flagOn, PLACES, type Trip, walking, whereOn } from './map';
import { burning, guarded, type Play, SAY } from './play';
import { write } from './tiny';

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
			const tracks = zoneAt(level, lift.x).theme === 'berlin' ? BERLIN_TRACKS : TRACKS;
			if (lift.kind === 'spinner') tracks.spinner(rect, lift.x, lift.y, LIFT.radius);
			else tracks[lift.kind](rect, lift.x, lift.y, lift.length);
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
/** The level that ends at the Deploy button. */
const DEPLOY = 'deploy-on-friday';
/** Whether the visitor's system asks for less motion: the backend's code then stands still. */
const STILL = typeof matchMedia === 'function' && matchMedia(STILL_QUERY).matches;
const PEOPLE = { qa: QA, security: SECURITY, devops: DEVOPS, bouncer: BOUNCER } as const;
const SHOTS = {
	bug,
	offer,
	event,
	yaml,
	build,
	sso,
	ticket: (rect: Rect, x: number, y: number) => sprite(rect, TICKET, x, y),
	dashboard: (rect: Rect, x: number, y: number) => sprite(rect, DASHBOARD, x, y),
	money: (rect: Rect, x: number, y: number) => sprite(rect, MONEY, x - 2, y),
	reorg: (rect: Rect, x: number, y: number) => sprite(rect, REORG, x - 2, y - 1),
	contract: (rect: Rect, x: number, y: number) => sprite(rect, CONTRACT, x, y),
} as const;
/** How far above a head its name plate starts. */
const LABEL_GAP = 11;

/** The picture an enemy shows right now. */
function rowsOf(actor: Exclude<Actor, { kind: 'extra' }>): readonly string[] {
	if (actor.kind === 'whale') return WHALE;
	if (actor.kind === 'product') return PRODUCT;
	if (actor.kind === 'felead') return FE_LEAD;
	if (actor.kind === 'belead') return BE_LEAD;
	if (actor.kind === 'mgmt') return MANAGEMENT;
	// The Negative Architect is the hero's own drawing; ducking, the bottom half of it.
	if (actor.kind === 'nega') return actor.mode === 'fire' ? flat(HERO.stand) : HERO.stand;
	if (actor.kind === 'marketing') return MARKETING;
	if (actor.kind === 'legal') return LEGAL;
	if (actor.kind === 'data') return DATA_TEAM;
	if (actor.kind === 'care') return CARE;
	if (actor.kind === 'issue') return ISSUE;
	if (actor.kind === 'sales') return SALES;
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
	if (actor.kind === 'mgmt' && actor.mode === 'pending') return copy.superGame.outOfOffice;
	if (actor.kind === 'mgmt' && actor.mode === 'down') return copy.superGame.givenIn;
	return names[actor.kind as keyof typeof names];
}

function drawActor(rect: Rect, actor: Actor, tick: number) {
	if (actor.mode === 'gone') return;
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
	// The two leads: drawn like anyone, named in green, and every so often one of them says
	// something, in a bubble that stops nothing.
	if (actor.kind === 'felead' || actor.kind === 'belead') {
		const lead = actor.kind === 'felead' ? 0 : 1;
		sprite(rect, rows, actor.x, actor.y, actor.dir > 0);
		label(rect, names[actor.kind], actor.x + TILE / 2, actor.y - LABEL_GAP, 'friend');
		const lines = copy.superGame.leads[actor.kind];
		const at = actor.clock + lead * (PACE.leadEvery / 2);
		if (at % PACE.leadEvery < PACE.leadSays)
			bubble(
				rect,
				lines[Math.floor(at / PACE.leadEvery) % lines.length] ?? '',
				actor.x + TILE / 2,
				actor.y - LABEL_GAP - 13,
			);
		return;
	}
	// Product's door stands there whether he is out or not.
	if (actor.kind === 'product') door(rect, actor.x, actor.home.y);
	// Marketing's stage flies under her feet.
	if (actor.kind === 'marketing') flyingStage(rect, actor.x, actor.y + TILE, tick);
	// The recruiter comes up out of his pipeline: only the part above its rim is drawn. Product
	// comes up in his doorway the same way.
	if (actor.kind === 'recruiter' || actor.kind === 'product') {
		const lines = Math.round(rows.length * shown(actor));
		sprite(rect, rows.slice(0, lines), actor.x, actor.home.y + TILE - lines);
		if (lines === rows.length)
			label(rect, names[actor.kind], actor.x + TILE / 2, actor.home.y - LABEL_GAP, 'enemy');
		return;
	}
	const scale = SCALE[actor.kind] ?? 1;
	const flies = actor.kind === 'node' || actor.kind === 'k8s' || actor.kind === 'kafka';
	// Walkers bob a pixel as they go. Everyone's picture faces left: turned round when going right,
	// except the big 3 and the boss, which read one way only.
	const moving = actor.mode === 'walk' || actor.mode === 'charge';
	const bob = moving && !flies && actor.kind !== 'whale' && Math.floor(tick / 10) % 2 === 0 ? 1 : 0;
	const turns = actor.kind !== 'third' && actor.kind !== 'k8s' && actor.kind !== 'rest';
	// The hero's drawing faces right, so his opposite is turned the other way round.
	const flip = actor.kind === 'nega' ? actor.dir < 0 : turns && actor.dir > 0;
	const colours = actor.kind === 'nega' ? REVERSED : undefined;
	sprite(rect, rows, actor.x, actor.y - bob, flip, scale, colours);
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
	// Legal's contract, out along the floor.
	const strip = contractOf(actor);
	if (strip) contractStrip(rect, strip.x, strip.y, strip.width, actor.dir);
	// Whales and issues go unnamed. Flat on the floor, PHP's name comes down with him.
	if (actor.kind === 'whale' || actor.kind === 'issue') return;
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
export function cameraOf(level: Level, play: Play): { x: number; y: number } {
	const zone = zoneAt(level, play.hero.x + BOX.width / 2);
	// Only while he is in the arena with it: wherever he is, he is on screen.
	const boss = play.actors.find(
		(actor) =>
			isBoss(actor) &&
			!beaten(actor) &&
			actor.mode !== 'wait' &&
			Math.abs(play.hero.x + BOX.width / 2 - (actor.home.x + TILE)) < VIEW.width / 2,
	);
	const middle = boss
		? boss.home.x + TILE - VIEW.width / 2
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
		label(
			rect,
			names[person.who],
			person.x + TILE / 2,
			top - LABEL_GAP,
			person.who === 'bouncer' ? 'neutral' : 'friend',
		);
	}
	for (const platform of platformsAt(level, play.time)) {
		const platforms = zoneAt(level, platform.x).theme === 'berlin' ? BERLIN_PLATFORMS : PLATFORMS;
		platforms[platform.kind](rect, platform.x, platform.y, platform.width);
	}
	for (const fire of level.fires) flames(rect, fire.x, fire.y, burning(fire, play.time), tick);
	// Release Island ends at the red button, not at a flag: the flag goes on on Monday.
	if (level.id === DEPLOY)
		deployButton(rect, level.flag.x, level.flag.y + TILE, play.state === 'won');
	else flag(rect, level.flag.x + 1, level.flag.y + TILE, play.state === 'won');
	for (const actor of play.actors) drawActor(rect, actor, tick);
	// What somebody is saying, over their head, without stopping anything.
	if (play.say) {
		const { key, by, at, age } = play.say;
		const said = copy.superGame.talk[key];
		const line = said.lines[Math.min(Math.floor(age / SAY), said.lines.length - 1)] ?? '';
		const view = { left: cam.x, right: cam.x + VIEW.width };
		const speaker = by
			? play.actors
					.filter((actor) => actor.kind === by && actor.mode !== 'gone')
					.sort((a, b) => Math.abs(a.x - play.hero.x) - Math.abs(b.x - play.hero.x))[0]
			: undefined;
		const person = at === undefined ? undefined : level.people[at];
		if (speaker) speech(rect, said.who, line, speaker.x + TILE / 2, speaker.y - 16, view);
		else if (person) speech(rect, said.who, line, person.x + TILE / 2, person.y - 20, view);
		else speech(rect, said.who, line, cam.x + VIEW.width / 2, cam.y + 62, view);
	}
	// The Gira board, over everything it has reached.
	if (play.board !== null) {
		// The pilot says nothing for now: only the two leads have bubbles (owner).
		giraBoard(rect, Math.round(play.board), cam.y, VIEW.height, tick, null);
	}
	for (const shot of play.shots) {
		// Whatever hurts has a flame behind it. The two things he can jump on have none.
		if (shot.kind !== 'sso' && shot.kind !== 'reorg')
			fireTail(rect, shot.x + 3, shot.y + 4, shot.vx, shot.vy, tick);
		// A laser is drawn along the way it is going; everything else looks the same from any side.
		if (shot.kind === 'laser') {
			const pace = Math.hypot(shot.vx, shot.vy) || 1;
			laser(rect, shot.x, shot.y, shot.vx / pace, shot.vy / pace);
		} else if (shot.kind === 'p0' || shot.kind === 'urgent' || shot.kind === 'question') {
			const colour = shot.kind === 'question' ? '#ff9900' : '#cc0000';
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

/** Who is drawn in a close-up, and in which colour their name plate is. */
const FACES: Record<Face, { rows: readonly string[]; tone: Tone; reversed?: boolean }> = {
	ticket: { rows: NOTE, tone: 'neutral' },
	cto: { rows: CTO, tone: 'friend' },
	bouncer: { rows: BOUNCER, tone: 'neutral' },
	node: { rows: ENEMY.node, tone: 'enemy' },
	python: { rows: ENEMY.python, tone: 'enemy' },
	php: { rows: ENEMY.php, tone: 'enemy' },
	java: { rows: ENEMY.java, tone: 'enemy' },
	recruiter: { rows: ENEMY.recruiter, tone: 'enemy' },
	ios: { rows: ENEMY.ios, tone: 'enemy' },
	android: { rows: ENEMY.android, tone: 'enemy' },
	web: { rows: ENEMY.web, tone: 'enemy' },
	rest: { rows: ENEMY.rest, tone: 'enemy' },
	kafka: { rows: ENEMY.kafka, tone: 'enemy' },
	third: { rows: ENEMY.third, tone: 'enemy' },
	k8s: { rows: ENEMY.k8s, tone: 'enemy' },
	product: { rows: PRODUCT, tone: 'enemy' },
	sales: { rows: SALES, tone: 'enemy' },
	marketing: { rows: MARKETING, tone: 'enemy' },
	legal: { rows: LEGAL, tone: 'enemy' },
	data: { rows: DATA_TEAM, tone: 'enemy' },
	care: { rows: CARE, tone: 'enemy' },
	// Close up, Management is shown from the waist up, or he would not fit.
	mgmt: { rows: MANAGEMENT.slice(0, 28), tone: 'enemy' },
	nega: { rows: HERO.stand, tone: 'enemy', reversed: true },
	devops: { rows: DEVOPS, tone: 'friend' },
	qa: { rows: QA, tone: 'friend' },
	security: { rows: SECURITY, tone: 'friend' },
};

/**
 * A conversation, close up: the level gives way to the two of them drawn four times bigger, the
 * other one top right, the hero bottom left, each with a name plate. The words go in the box below.
 */
export function drawCloseUp(ctx: CanvasRenderingContext2D, play: Play) {
	if (!play.talk) return;
	const rect = painter(ctx);
	const { face } = copy.superGame.talk[play.talk.key];
	const { rows, tone, reversed } = FACES[face];
	closeUpSky(rect, VIEW.width, VIEW.height);
	// The two of them stand on one line: the hero on the left, whoever it is on the right.
	const floor = 124;
	pad(rect, 12, floor, 140);
	pad(rect, 184, floor, 124);
	// Four times bigger; the knight, already a head taller, three; Management, two.
	const scale = rows.length > 24 ? 2 : rows.length > TILE ? 3 : 4;
	const wide = (rows[0]?.length ?? TILE) * scale;
	// Whoever it is looks at him: everyone is drawn facing left but his own opposite.
	sprite(
		rect,
		rows,
		246 - wide / 2,
		floor + 2 - rows.length * scale,
		reversed === true,
		scale,
		reversed ? REVERSED : undefined,
	);
	// With him, in level 3: the two leads, a little behind.
	const leads = play.actors.filter((actor) => actor.kind === 'felead' || actor.kind === 'belead');
	leads.forEach((lead, index) => {
		const picture = lead.kind === 'felead' ? FE_LEAD : BE_LEAD;
		sprite(rect, picture, 8 + index * 40, floor + 2 - 48, true, 3);
	});
	const hero = (play.hero.tall ? SENIOR : HERO).stand;
	sprite(rect, hero, leads.length ? 84 : 50, floor + 2 - hero.length * 4, false, 4);
	// Along the top, the same two: his name and his connections; theirs, and who they are.
	plate(rect, names.hero, 12, 12, 140, 26, 'neutral');
	sprite(rect, LINKEDIN, 15, 22);
	write(rect, copy.superGame.connections(play.connections), 34, 28, INK);
	plate(rect, names[face], 168, 12, 140, 26, tone);
	const roles: Record<string, string> = copy.superGame.roles;
	write(rect, roles[face] ?? '', 172, 28, INK);
}

/** The whole map, painted once: it is bigger than the screen, and scrolls. */
export const paintMap = (): HTMLCanvasElement =>
	canvasOf(MAP_SIZE.width, MAP_SIZE.height, mapGround);

/** How tall the band of words under the map is: the place's name, its level, its flag. */
export const MAP_BAND = 40;

/** The part of the map on screen: it follows the hero, and stops at the map's edges. */
export function mapCamera(trip: Trip): { x: number; y: number } {
	const at = whereOn(trip);
	const tall = VIEW.height - MAP_BAND;
	return {
		x: Math.round(Math.min(Math.max(at.x - VIEW.width / 2, 0), MAP_SIZE.width - VIEW.width)),
		y: Math.round(Math.min(Math.max(at.y - tall + 26, 0), MAP_SIZE.height - tall)),
	};
}

/** Each place's name and flag, over the painted map. `rect` is already the camera's. */
export function drawPlaces(rect: Rect, flags: Flags) {
	for (const place of PLACES) {
		const name = NAME_SPOTS[place.id];
		smallFlag(rect, place.x + 12, place.y + 1, flagOn(flags, place));
		label(rect, copy.superGame.map.places[place.id].name, name.x, name.y, 'neutral');
		if (!place.level) label(rect, copy.superGame.map.soonPlate, name.x, name.y + 10, 'enemy');
	}
}

/**
 * The map: its ground, "the cloud" drifting over it, each place's name and flag, and the hero
 * where he stands or walks. The words about the place he is at go in the band below.
 */
export function drawMap(
	ctx: CanvasRenderingContext2D,
	picture: HTMLCanvasElement,
	trip: Trip,
	flags: Flags,
	tick: number,
) {
	const cam = mapCamera(trip);
	ctx.drawImage(picture, -cam.x, -cam.y);
	const rect = painter(ctx, cam.x, cam.y);
	drawPlaces(rect, flags);
	// One cloud crosses the top, slowly. It stays put for anyone who asked for less motion.
	mapCloud(rect, STILL ? 120 : ((tick / 12) % (MAP_SIZE.width + 60)) - 50, 22);
	const at = whereOn(trip);
	const pose: Pose = walking(trip) && Math.floor(tick / 8) % 2 === 0 ? 'walk' : 'stand';
	sprite(rect, HERO[pose], Math.round(at.x) - 8, Math.round(at.y) - 15, at.facing < 0);
	painter(ctx)(0, VIEW.height - MAP_BAND, VIEW.width, MAP_BAND, NIGHT_COLOUR);
}

/** Production at night, and its three feature flags: all off, or all on. */
function production(rect: Rect, on: boolean) {
	rect(0, 0, VIEW.width, VIEW.height, NIGHT_COLOUR);
	stars(rect, VIEW.width, 80);
	for (let col = 0; col < VIEW.width / TILE; col++) {
		rack(rect, col * TILE, 128, true, col);
		rack(rect, col * TILE, 144, false, col + 3);
	}
	for (const x of [70, 150, 230]) flag(rect, x, 128, on);
}

/** The ending's picture: the story's first card again, with every flag flying. */
export const drawEnding = (ctx: CanvasRenderingContext2D) => production(painter(ctx), true);

/** How many cards the story has: one picture each, in order. */
export const STORY_CARDS = 3;

/**
 * A card of the story. Production at night with its three flags off; the whole map, small;
 * the hero and his ticket; the hero and his coffee. The words go in the box below.
 */
export function drawStory(ctx: CanvasRenderingContext2D, card: number, map: HTMLCanvasElement) {
	const rect = painter(ctx);
	if (card === 0) {
		production(rect, false);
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
	// The last one is a close-up: the hero on the left, the CTO on the right.
	closeUpSky(rect, VIEW.width, VIEW.height);
	pad(rect, 184, 106, 112);
	pad(rect, 24, 106, 112);
	sprite(rect, HERO.stand, 48, 44, false, 4);
	// The CTO hands him the mission, and off he goes.
	sprite(rect, CTO, 208, 44, false, 4);
}
