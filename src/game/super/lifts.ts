// Things that move and can be stood on: the frontend's sliders, scroll bars, spinners and
// progress bars. Where each one is depends only on the clock, so the rules stay pure.
// See docs/adr/0018-game-super-alessandro.md
import { BOX, type Hero, heightOf } from './hero';
import { type Level, type Lift, TILE } from './level';

/** Pixels and seconds. */
export const LIFT = {
	/** A slider's thumb and a scroll bar's: two tiles wide. */
	thumb: 32,
	/** Seconds there and back. */
	slider: 4,
	scroll: 6,
	/** A spinner: this many dots, a tile wide each, this far from its middle, once round in… */
	dots: 6,
	dot: 16,
	radius: 40,
	spinner: 7,
	/** A progress bar fills, stays full, empties and stays empty, for this long each. */
	progress: { fill: 2, full: 2.5, drain: 1.5, empty: 0.5 },
} as const;

/** Something to stand on right now: its top edge. It can be landed on from above only. */
export interface Platform {
	kind: Lift['kind'];
	x: number;
	y: number;
	width: number;
}

/** There and back, easing at both ends: 0 at the start, 1 half-way through `period`. */
const sway = (time: number, period: number) => 0.5 - 0.5 * Math.cos((time / period) * Math.PI * 2);

/** How much of a progress bar is filled, 0 to 1. */
export function filled(time: number): number {
	const { fill, full, drain, empty } = LIFT.progress;
	const at = time % (fill + full + drain + empty);
	if (at < fill) return at / fill;
	if (at < fill + full) return 1;
	if (at < fill + full + drain) return 1 - (at - fill - full) / drain;
	return 0;
}

/** Where everything that moves is at `time`, always in the same order. */
export function platformsAt(level: Level, time: number): Platform[] {
	return level.lifts.flatMap((lift): Platform[] => {
		const { kind, x, y } = lift;
		if (kind === 'slider') {
			const along = (lift.length - LIFT.thumb) * sway(time, LIFT.slider);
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
export function ride(hero: Hero, was: Hero, before: Platform[], after: Platform[]): Hero {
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
	if (lift.kind === 'slider' || lift.kind === 'progress')
		return Array.from({ length: lift.length / TILE }, (_, tile) => ({ col: col + tile, row }));
	if (lift.kind === 'scroll')
		return [
			{ col, row },
			{ col, row: row + lift.length / TILE - 1 },
		];
	// Half-way up a spinner's sides he stands between two rows: count the lower one.
	const side = Math.ceil(lift.y / TILE);
	return [
		{ col, row: Math.ceil((lift.y - LIFT.radius) / TILE) },
		{ col: Math.floor((lift.x - LIFT.radius) / TILE), row: side },
		{ col: Math.floor((lift.x + LIFT.radius) / TILE), row: side },
	];
}
