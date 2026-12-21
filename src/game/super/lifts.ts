// Things that move and can be stood on: sliders, scroll bars, spinners, progress bars, swinging
// lights and Docker's whales, drawn as each scenery's own (the jungle's are logs and tortoises).
// Where each one is depends only on the clock, so the rules stay pure.
// See docs/adr/0018-game-super-ale.md
import { BOX, type Hero, heightOf } from './hero';
import { type Level, type Lift, TILE } from './level';

/** Pixels and seconds. */
export const LIFT = {
	/** A slider's thumb and a scroll bar's: two tiles wide. */
	thumb: 32,
	/** Seconds there and back. A scroll bar is the lift. Both "need to go faster" (owner, twice). */
	slider: 3,
	scroll: 3,
	/** A tortoise crosses its water and comes back in this long: nobody hurries a legacy system. */
	tortoise: 9,
	/** A spinner: this many dots, a tile wide each, this far from its middle, once round in… */
	dots: 6,
	dot: 16,
	radius: 40,
	spinner: 7,
	/** A progress bar fills, stays full, empties and stays empty, for this long each. */
	progress: { fill: 2, full: 2.5, drain: 1.5, empty: 0.5 },
	/**
	 * A light on a chain: this long a chain, swinging this far either way (in radians), there
	 * and back in `swing` seconds. He stands on the light: two tiles wide.
	 */
	chain: 80,
	sway: 0.6,
	swing: 3.2,
	/**
	 * A stream of Docker whales: each swims at `pace` px/s, `gap` behind the one before it, and
	 * what he stands on is `width` wide, `rise` over the lava. Between two of them there is lava
	 * he cannot walk over, only jump (owner: "I need to jump from one to another"); never more than
	 * that. All past the stream's left end, a whale falls, under `drop` px/s², and once it is
	 * `under` past that end it is out of the picture and back in the forge.
	 */
	stream: { pace: 46, gap: 48, width: 20, rise: 9, drop: 900, under: 2 * 16 + 20 },
} as const;

/** Something to stand on right now: its top edge. It can be landed on from above only. */
export interface Platform {
	kind: Lift['kind'];
	x: number;
	y: number;
	width: number;
	/** A whale in a stream: the forge's mouth, which it is not out of yet on the far side of. */
	mouth?: number;
}

/** How many whales a stream has, all of them, in the forge, in the water and going over. */
const whalesOf = (length: number) => Math.ceil((length + LIFT.stream.under) / LIFT.stream.gap);

/**
 * The whales of a stream at `time`: out of the forge at its right end, along it to the left, and
 * over the edge at its left end, then round again. Each keeps its place in the line.
 */
function stream(lift: Lift & { length: number }, time: number): Platform[] {
	const { pace, gap, width, rise, drop } = LIFT.stream;
	const count = whalesOf(lift.length);
	const round = count * gap;
	const mouth = lift.x + lift.length;
	return Array.from({ length: count }, (_, whale) => {
		const gone = (time * pace + whale * gap) % round;
		const x = mouth - gone;
		// All of it past the end of the stream: it falls. So the next one is already at the end.
		const over = Math.max(lift.x - (x + width), 0) / pace;
		return { kind: 'stream', x, y: lift.y - rise + (drop / 2) * over * over, width, mouth };
	});
}

/** There and back, easing at both ends: 0 at the start, 1 half-way through `period`. */
const sway = (time: number, period: number) => 0.5 - 0.5 * Math.cos((time / period) * Math.PI * 2);

/**
 * How far a swinging light is from hanging straight down at `time`, in radians. Each one keeps
 * its own time, by where it hangs, so a row of them does not move as one.
 */
export const swingOf = (lift: Lift, time: number) =>
	LIFT.sway * Math.sin((time / LIFT.swing) * Math.PI * 2 + (lift.x / 16) * 0.9);

/** How much of a progress bar is filled, 0 to 1. */
export function filled(time: number): number {
	const { fill, full, drain, empty } = LIFT.progress;
	const at = time % (fill + full + drain + empty);
	if (at < fill) return at / fill;
	if (at < fill + full) return 1;
	if (at < fill + full + drain) return 1 - (at - fill - full) / drain;
	return 0;
}

/**
 * The last few asked for. A step of the rules wants where everything was as it started and where
 * it is as it ends, and the next step starts where this one ended; the picture wants the same
 * moment again. Nobody changes what they are given.
 */
const recent: { level: Level; time: number; platforms: readonly Platform[] }[] = [];

/** Where everything that moves is at `time`, always in the same order. */
export function platformsAt(level: Level, time: number): readonly Platform[] {
	const known = recent.find((one) => one.level === level && one.time === time);
	if (known) return known.platforms;
	const platforms = placed(level, time);
	recent.unshift({ level, time, platforms });
	recent.length = Math.min(recent.length, 4);
	return platforms;
}

/** Where everything that moves is at `time`, worked out afresh. */
function placed(level: Level, time: number): Platform[] {
	return level.lifts.flatMap((lift): Platform[] => {
		const { kind, x, y } = lift;
		if (kind === 'stream') return stream(lift, time);
		if (kind === 'slider' || kind === 'tortoise') {
			const along = (lift.length - LIFT.thumb) * sway(time, LIFT[kind]);
			return [{ kind, x: x + along, y, width: LIFT.thumb }];
		}
		if (kind === 'scroll') {
			// It starts at the bottom of its track, where he gets on.
			const up = (lift.length - TILE) * sway(time, LIFT.scroll);
			return [
				{
					kind,
					x: x + TILE / 2 - LIFT.thumb / 2,
					y: y + lift.length - TILE - up,
					width: LIFT.thumb,
				},
			];
		}
		if (kind === 'progress') return [{ kind, x, y, width: lift.length * filled(time) }];
		if (kind === 'swing') {
			const angle = swingOf(lift, time);
			return [
				{
					kind,
					x: x + Math.sin(angle) * LIFT.chain - LIFT.thumb / 2,
					y: y + Math.cos(angle) * LIFT.chain,
					width: LIFT.thumb,
				},
			];
		}
		return Array.from({ length: LIFT.dots }, (_, dot) => {
			const angle = (time / LIFT.spinner + dot / LIFT.dots) * Math.PI * 2;
			return {
				kind,
				x: x + Math.cos(angle) * LIFT.radius - LIFT.dot / 2,
				y: y + Math.sin(angle) * LIFT.radius,
				width: LIFT.dot,
			};
		});
	});
}

const over = (hero: Hero, platform: Platform) =>
	platform.width > 0 && hero.x < platform.x + platform.width && hero.x + BOX.width > platform.x;

/**
 * The hero after the platforms have had their say. `was` is him a step ago, `before` and `after`
 * the platforms then and now. Coming down onto one, he lands on it; standing on one, he goes
 * where it goes. From below and from the sides they are not there.
 */
export function ride(
	hero: Hero,
	was: Hero,
	before: readonly Platform[],
	after: readonly Platform[],
): Hero {
	if (hero.grounded || hero.vy < 0) return hero;
	const height = heightOf(hero);
	const wasFeet = was.y + heightOf(was);
	const feet = hero.y + height;
	for (let index = 0; index < after.length; index++) {
		const then = before[index];
		const now = after[index];
		if (!then || !now || !over(hero, now)) continue;
		const stood = Math.abs(wasFeet - then.y) < 1.5 && over(was, then);
		const lands = wasFeet <= then.y + 2 && feet >= now.y;
		if (!stood && !lands) continue;
		return {
			...hero,
			x: hero.x + (stood ? now.x - then.x : 0),
			y: now.y - height,
			vy: 0,
			grounded: true,
			airTime: 0,
		};
	}
	return hero;
}

/**
 * The tiles a lift can put him down on, as floors: for working out what in a level can be
 * reached. A slider and a progress bar: every tile of their track. A scroll bar: its top and its
 * bottom. A spinner: the top of its ring and both sides.
 */
export function stopsOf(lift: Lift): { col: number; row: number }[] {
	const col = Math.floor(lift.x / TILE);
	const row = Math.floor(lift.y / TILE);
	if (
		lift.kind === 'slider' ||
		lift.kind === 'progress' ||
		lift.kind === 'tortoise' ||
		lift.kind === 'stream'
	)
		return Array.from({ length: lift.length / TILE }, (_, tile) => ({ col: col + tile, row }));
	if (lift.kind === 'scroll')
		return [
			{ col, row },
			{ col, row: row + lift.length / TILE - 1 },
		];
	// A swinging light: every tile under its swing, at the height it hangs at.
	if (lift.kind === 'swing') {
		const reach = Math.ceil((Math.sin(LIFT.sway) * LIFT.chain + LIFT.thumb / 2) / TILE);
		const at = Math.floor((lift.y + LIFT.chain) / TILE);
		return Array.from({ length: reach * 2 + 1 }, (_, tile) => ({
			col: col - reach + tile,
			row: at,
		}));
	}
	// Half-way up a spinner's sides he stands between two rows: count the lower one.
	const side = Math.ceil(lift.y / TILE);
	return [
		{ col, row: Math.ceil((lift.y - LIFT.radius) / TILE) },
		{ col: Math.floor((lift.x - LIFT.radius) / TILE), row: side },
		{ col: Math.floor((lift.x + LIFT.radius) / TILE), row: side },
	];
}
