// Packages (docs/adr/0019, stage 5): boxes here and there on a fight's map; fly into one and for
// LASTS seconds you have what it holds. Spiral: twelve turning barrels firing streams. Therapy:
// the shield. Reverse: everyone else's Left and Right swap. Beam: one stream, straight ahead.
import { AIR, type Cave, cellAt } from './cave';
import type { Shot } from './fight';
import { DT, STEPS } from './ship';

export const PACKAGES = ['spiral', 'therapy', 'reverse', 'beam'] as const;
export type Package = (typeof PACKAGES)[number];

/** How long a package lasts, in seconds (owner, 2026-12-18: "let's start everything at 10"). */
export const LASTS = 10;

/** Each package's colour: its icon, the box's blinking edge, and its timer. */
export const COLOURS: Record<Package, string> = {
	spiral: '#ffdd33',
	therapy: '#ff55cc',
	reverse: '#ff8833',
	beam: '#55eeff',
};

/**
 * The icons, 9 × 9 pixels, as the owner picked them (2026-12-18): x in the package's colour, w
 * white. Spiral a swirl, Therapy a shield, Reverse two arrows swapped, Beam a lightning bolt.
 */
const ICONS: Record<Package, readonly string[]> = {
	spiral: [
		'..xxxxx..',
		'.x.....x.',
		'x..xxx..x',
		'x.x...x.x',
		'x.x.x.x.x',
		'x.x..xx.x',
		'x..x....x',
		'.x..xxxx.',
		'..x......',
	],
	therapy: [
		'xxxxxxxxx',
		'x.......x',
		'x..www..x',
		'x..www..x',
		'x.......x',
		'.x.....x.',
		'.x.....x.',
		'..x...x..',
		'...xxx...',
	],
	reverse: [
		'.........',
		'..x......',
		'.xxxxxxx.',
		'..x......',
		'.........',
		'......x..',
		'.xxxxxxx.',
		'......x..',
		'.........',
	],
	beam: [
		'.....xx..',
		'....xx...',
		'...xx....',
		'..xxxxx..',
		'....xx...',
		'...xx....',
		'..xx.....',
		'.xx......',
		'.x.......',
	],
};

/** A box on the map: a number the captain's game gave it, where it is, and what it holds. */
export interface Box {
	id: number;
	x: number;
	y: number;
	holds: Package;
}

/** How close (in pixels) a ship has to come to a box to take it. */
export const REACH = 11;

/**
 * A package's box, 15 pixels square, at (x, y) on a canvas: black-edged, its edge in the
 * package's colour (blinking, on the map), the icon in the middle.
 */
export function drawBox(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	holds: Package,
	lit = true,
) {
	const colour = COLOURS[holds];
	const left = Math.round(x) - 7;
	const top = Math.round(y) - 7;
	ctx.fillStyle = '#000000';
	ctx.fillRect(left, top, 15, 15);
	ctx.fillStyle = lit ? colour : '#808080';
	ctx.fillRect(left + 1, top + 1, 13, 13);
	ctx.fillStyle = '#202020';
	ctx.fillRect(left + 2, top + 2, 11, 11);
	ICONS[holds].forEach((row, iy) => {
		[...row].forEach((c, ix) => {
			if (c === '.') return;
			ctx.fillStyle = c === 'w' ? '#ffffff' : colour;
			ctx.fillRect(left + 3 + ix, top + 3 + iy, 1, 1);
		});
	});
}

/** The boxes on the map, bobbing gently, their edges blinking; `cam` is the camera's corner. */
export function drawBoxes(
	ctx: CanvasRenderingContext2D,
	boxes: readonly Box[],
	cam: { x: number; y: number },
	tick: number,
) {
	for (const box of boxes) {
		const bob = Math.round(Math.sin((tick + box.id * 17) / 20) * 2);
		drawBox(
			ctx,
			box.x - cam.x,
			box.y - cam.y + bob,
			box.holds,
			((tick + box.id * 7) >> 4) % 3 !== 0,
		);
	}
}

/**
 * What this player has, under the fuel gauge, one line each: the package's box and a bar that
 * runs down as its seconds go. `left` is in seconds.
 */
export function drawTimers(
	ctx: CanvasRenderingContext2D,
	timers: readonly { holds: Package; left: number }[],
) {
	timers.forEach(({ holds, left }, i) => {
		const y = 22 + i * 17;
		drawBox(ctx, 13, y, holds);
		ctx.fillStyle = '#000000';
		ctx.fillRect(23, y - 4, 42, 5);
		ctx.fillStyle = COLOURS[holds];
		ctx.fillRect(24, y - 3, Math.max(0, Math.round((left / LASTS) * 40)), 3);
	});
}

/** A free place for a box: open air all round it, picked with `random` (0 to 1). */
export function boxSpot(cave: Cave, random: () => number): { x: number; y: number } | null {
	for (let attempt = 0; attempt < 200; attempt++) {
		const x = Math.round(24 + random() * (cave.width - 48));
		const y = Math.round(24 + random() * (cave.height - 48));
		let clear = true;
		for (let dy = -16; dy <= 16 && clear; dy += 4)
			for (let dx = -16; dx <= 16 && clear; dx += 4)
				if (cellAt(cave, x + dx, y + dy) !== AIR) clear = false;
		if (clear) return { x, y };
	}
	return null;
}

/** How many boxes a fight has on the map at once: one for every two players, two at least. */
export const boxesFor = (players: number) => Math.max(2, Math.ceil(players / 2));
/** Seconds between one box appearing and the next, while there is room for one. */
export const BOX_EVERY = 5;

/** Spiral: twelve barrels like a clock, turning this many radians a second, firing every so often. */
export const SPIRAL = { barrels: 12, turn: Math.PI * 0.9, speed: 150, life: 0.75, every: 3 };
/** Beam: one barrel, straight ahead, a shot every two steps of the game. */
export const BEAM = { speed: 320, life: 0.6, every: 2 };

/**
 * The shots a Spiral or a Beam fires at this step of the game: `ship` is where the one who has it
 * is (angle `a` in steps), `step` how many steps of the game since they took it. They fly
 * straight, not falling like ordinary shots, and are said by nobody: every game makes them from
 * where it sees that ship, so the room isn't flooded with shots.
 */
export function streamShots(
	holds: Package,
	from: number,
	ship: { x: number; y: number; a: number },
	step: number,
): Shot[] {
	if (holds === 'spiral') {
		if (step % SPIRAL.every !== 0) return [];
		const turned = SPIRAL.turn * step * DT;
		return Array.from({ length: SPIRAL.barrels }, (_, b) => {
			const angle = (b * Math.PI * 2) / SPIRAL.barrels + turned;
			const dx = Math.cos(angle);
			const dy = Math.sin(angle);
			return {
				from,
				x: ship.x + dx * 8,
				y: ship.y + dy * 8,
				vx: dx * SPIRAL.speed,
				vy: dy * SPIRAL.speed,
				life: SPIRAL.life,
				straight: true,
			};
		});
	}
	if (holds === 'beam') {
		if (step % BEAM.every !== 0) return [];
		const angle = (ship.a * Math.PI * 2) / STEPS;
		const dx = Math.sin(angle);
		const dy = -Math.cos(angle);
		return [
			{
				from,
				x: ship.x + dx * 8,
				y: ship.y + dy * 8,
				vx: dx * BEAM.speed,
				vy: dy * BEAM.speed,
				life: BEAM.life,
				straight: true,
			},
		];
	}
	return [];
}
