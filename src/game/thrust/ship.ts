// The ship and how it flies: push, turn, fall, land, crash. Pure functions, one fixed step at a time.
// See docs/adr/0009-game-gravity-flyer.md

import { DT } from '../frame';
import { AIR, type Cave, cellAt, inRect, PAD, type Rect, ROCK, TAU } from './cave';
import type { Feel } from './themes';

/** Ship B, the arrowhead: nose up, in ship units (a little bigger than its pixels). */
const BODY = [
	[0, -10],
	[7, 8],
	[0, 4],
	[-7, 8],
] as const;
const SCALE = 0.6;
/** The ship turns in 32 steps, like old games did. */
export const STEPS = 32;
const SPRITE = 16;

export interface SpritePixel {
	dx: number;
	dy: number;
	/** Body, cockpit or outline. */
	part: 'body' | 'cockpit' | 'edge';
}

function inside(x: number, y: number): boolean {
	let result = false;
	for (let i = 0, j = BODY.length - 1; i < BODY.length; j = i++) {
		const [xi, yi] = BODY[i] ?? [0, 0];
		const [xj, yj] = BODY[j] ?? [0, 0];
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) result = !result;
	}
	return result;
}

/** Turns a screen offset into ship units, for a ship turned `step` steps clockwise. */
const toShip = (px: number, py: number, step: number) => {
	const angle = (step * Math.PI * 2) / STEPS;
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	return { x: (px * cos + py * sin) / SCALE, y: (-px * sin + py * cos) / SCALE };
};

function drawSprite(step: number): SpritePixel[] {
	const grid: (SpritePixel['part'] | null)[][] = [];
	for (let y = 0; y < SPRITE; y++) {
		const row: (SpritePixel['part'] | null)[] = [];
		for (let x = 0; x < SPRITE; x++) {
			const s = toShip(x - SPRITE / 2 + 0.5, y - SPRITE / 2 + 0.5, step);
			row.push(s.x * s.x + (s.y + 2) ** 2 <= 3.3 ? 'cockpit' : inside(s.x, s.y) ? 'body' : null);
		}
		grid.push(row);
	}
	const pixels: SpritePixel[] = [];
	const filled = (x: number, y: number) => grid[y]?.[x] != null;
	for (let y = 0; y < SPRITE; y++) {
		for (let x = 0; x < SPRITE; x++) {
			const part = grid[y]?.[x];
			const edge =
				!part && (filled(x + 1, y) || filled(x - 1, y) || filled(x, y + 1) || filled(x, y - 1));
			if (part || edge)
				pixels.push({ dx: x - SPRITE / 2, dy: y - SPRITE / 2, part: part ?? 'edge' });
		}
	}
	return pixels;
}

/** The ship's pixels at every angle, drawn once: what you see is what collides. */
export const sprites: readonly SpritePixel[][] = Array.from({ length: STEPS }, (_, step) =>
	drawSprite(step),
);

/**
 * The shield: a bubble round the ship, and it is the bubble that touches things, never the ship.
 * THERAPY switches it on (cheats.ts); it is drawn bigger, as an aura (render.ts). Round, so it is the same at every angle: the ship can always turn. Every pixel of the ship
 * is inside it at every angle (the furthest is 7.3 from the middle), and it is no wider than the
 * room the caves leave for the ship (tracks.test.ts), so it fits everywhere the ship does.
 */
export const BUBBLE: readonly { dx: number; dy: number }[] = Array.from(
	{ length: 15 * 15 },
	(_, i) => ({ dx: (i % 15) - 7, dy: Math.floor(i / 15) - 7 }),
).filter((p) => Math.hypot(p.dx, p.dy) <= 7.5);

/** Units: cave pixels and seconds. */
export const PHYSICS = {
	gravity: 55,
	fuel: 100,
	/** Fuel per second of pushing, and per second back on a pad. A tank goes as far as it did
	 * when the push was 210 and the burn 7: the burn shrank with the push. */
	burn: 4.7,
	refuel: 50,
	/** The softest a landing has to be: speeds, and how far from upright (in steps). */
	land: { across: 40, down: 75, tilt: 2 },
	bullet: { speed: 200, life: 1.6, every: 0.18 },
} as const;

/**
 * How the ship flies: preset E, "your mix" (owner, 2026-12-15). A gentle start that keeps building,
 * grip that kills a sideways slide when slow, calm turns. Each world then bends it (FEELS).
 */
export const HANDLING = {
	/** px/s² of push at full power. Gravity is 55. */
	thrust: 140,
	/** Seconds from a fresh press to full power; a tap starts at a third. */
	spool: 0.3,
	/** Held on past full power, up to this much more push, built over a second. */
	surge: 0.35,
	/** Share of the push lost when already moving forward at cruising speed. */
	taper: 0.15,
	/** px/s. Above cruise the air thickens; top is the ceiling. */
	cruise: 165,
	top: 225,
	/** Radians per second once a turn is held, reached over `ramp` seconds from 40%. */
	turn: 3.4,
	ramp: 0.2,
	/** A tap turns exactly one step; held longer than this, the ship keeps turning. */
	tap: 0.16,
	/** How fast a sideways slide dies while pushing, per second when slow; half that at `fade` px/s. */
	grip: 6,
	fade: 110,
	/** Share of the slide grip removes that comes back as forward speed. */
	carry: 0.5,
	drag: 0.15,
	/**
	 * Pixels off a pad before the ship can turn: pushing up with a turn held at take-off would
	 * tip it straight back into the pad (owner, 2026-12-18).
	 */
	clear: 8,
} as const;

/** How each kind of world bends the handling: multipliers. */
export const FEELS: Record<Feel, { thrust: number; grip: number; cruise: number; top: number }> = {
	rock: { thrust: 1, grip: 1, cruise: 1, top: 1 },
	/** Tighter still, for squeezing through a station's ducts. */
	station: { thrust: 1, grip: 1.3, cruise: 0.9, top: 0.9 },
	/** Slides more, and goes faster. */
	ice: { thrust: 1, grip: 0.4, cruise: 1.4, top: 1.35 },
	/** Thick and slow (with the theme's drag). */
	water: { thrust: 0.85, grip: 0.7, cruise: 0.6, top: 0.6 },
	/** The extreme one: no grip at all, nearly twice the speed. */
	space: { thrust: 0.9, grip: 0, cruise: 2.2, top: 1.8 },
};

/** Each cave's theme makes the world heavier or lighter (space, water). */
export const gravity = (cave: Cave): number => PHYSICS.gravity * cave.physics.gravity;

/**
 * One step of anything flying free (a spark, a bullet, a shot): on at its speed, a step older,
 * and falling, unless it flies `straight`.
 */
export const drift = <T extends { x: number; y: number; vx: number; vy: number; life: number }>(
	p: T,
	cave: Cave,
	straight = false,
): T => ({
	...p,
	x: p.x + p.vx * DT,
	y: p.y + p.vy * DT,
	vy: straight ? p.vy : p.vy + gravity(cave) * DT,
	life: p.life - DT,
});

/** Which way is down in this cave: 1 normally, -1 where gravity pulls up. */
const down = (cave: Cave): 1 | -1 => (cave.physics.gravity < 0 ? -1 : 1);

/** The angle step a landed ship sits at: nose up, or nose down where gravity pulls up. */
const upright = (cave: Cave): number => (down(cave) === 1 ? 0 : STEPS / 2);

export interface Input {
	thrust: boolean;
	left: boolean;
	right: boolean;
	fire: boolean;
}

export interface Ship {
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** Radians, clockwise from up. The ship is drawn, and pushes, at the nearest step. */
	angle: number;
	fuel: number;
	state: 'landed' | 'flying' | 'crashed';
	thrusting: boolean;
	/** Seconds the turn key has been held (0 when not), and which way: -1, 0, 1. */
	turning: number;
	turnDir: number;
	/** The engine's power, 0 to 1, and seconds the push has been held. */
	power: number;
	pushed: number;
	/** Seconds since the shield last bounced off something: the aura ripples (render.ts). */
	bumped: number;
	/**
	 * Where the ship last sat on a pad, while it is still within HANDLING.clear of it; null once
	 * clear. Taking off with a turn held, it doesn't turn until then.
	 */
	padY: number | null;
}

export const step = (ship: Ship): number =>
	((Math.round((ship.angle / (Math.PI * 2)) * STEPS) % STEPS) + STEPS) % STEPS;

/**
 * The pixels under the ship, or an empty list when it is clear. `solid` adds things that are not
 * rock but still hard: closed doors, switches, turrets.
 */
export function touching(
	cave: Cave,
	x: number,
	y: number,
	angleStep: number,
	solid: readonly Rect[] = [],
): number[] {
	return under(cave, x, y, sprites[angleStep] ?? [], solid).map((hit) => hit.cell);
}

/** Which of these pixels, placed round (x, y), are in something hard, and what they are in. */
function under(
	cave: Cave,
	x: number,
	y: number,
	pixels: readonly { dx: number; dy: number }[],
	solid: readonly Rect[],
): { dx: number; dy: number; cell: number }[] {
	const hits: { dx: number; dy: number; cell: number }[] = [];
	const cx = Math.round(x);
	const cy = Math.round(y);
	for (const { dx, dy } of pixels) {
		const px = cx + dx;
		const py = cy + dy;
		const cell = cellAt(cave, px, py);
		if (cell !== AIR) hits.push({ dx, dy, cell });
		else if (solid.some((r) => inRect(r, px, py))) hits.push({ dx, dy, cell: ROCK });
	}
	return hits;
}

/** What touches things: the ship itself, or its shield. */
const body = (ship: Ship, shield: boolean) => (shield ? BUBBLE : (sprites[step(ship)] ?? []));

/** Is this pixel part of the ship? For shots that hit it. */
export function onShip(ship: Ship, x: number, y: number): boolean {
	const dx = Math.round(x) - Math.round(ship.x);
	const dy = Math.round(y) - Math.round(ship.y);
	if (Math.abs(dx) > 8 || Math.abs(dy) > 8) return false;
	return (sprites[step(ship)] ?? []).some((p) => p.dx === dx && p.dy === dy);
}

export const parked = (x: number, y: number, angle = 0): Ship => ({
	x,
	y,
	vx: 0,
	vy: 0,
	angle,
	fuel: PHYSICS.fuel,
	state: 'landed',
	thrusting: false,
	turning: 0,
	turnDir: 0,
	power: 0,
	pushed: 0,
	bumped: Number.POSITIVE_INFINITY,
	padY: y,
});

const STEP_ANGLE = TAU / STEPS;

/** How much speed the shield gives back when it bounces off something. */
const BOUNCE = 0.5;
/** px/s: the least a bounce sends the ship away, so even a crawl into rock comes off it a little. */
const KICK = 20;

/**
 * The shield: instead of blowing up, the bubble bounces. The ship stays where it was clear; the speed
 * into the rock turns round and halves (never less than KICK), and the speed along it carries on,
 * so the ship slides along a wall or a floor. Where the bubble is already in something (therapy
 * switched on against a wall, or just off a pad), it pushes the ship out a pixel a step.
 */
function bounce(ship: Ship, next: Ship, cave: Cave, solid: readonly Rect[]): Ship {
	const stuck = under(cave, ship.x, ship.y, BUBBLE, solid);
	const hits = stuck.length > 0 ? stuck : under(cave, next.x, next.y, BUBBLE, solid);
	// Away from the rock: from the bubble's pixels inside it towards its middle.
	let nx = 0;
	let ny = 0;
	for (const hit of hits) {
		nx -= hit.dx;
		ny -= hit.dy;
	}
	if (nx === 0 && ny === 0) {
		nx = -next.vx;
		ny = -next.vy;
	}
	if (nx === 0 && ny === 0) ny = -down(cave);
	const length = Math.hypot(nx, ny);
	nx /= length;
	ny /= length;
	const away = next.vx * nx + next.vy * ny;
	const out = Math.max(away, -away * BOUNCE, KICK);
	return {
		...next,
		x: stuck.length > 0 ? ship.x + nx : ship.x,
		y: stuck.length > 0 ? ship.y + ny : ship.y,
		vx: next.vx + (out - away) * nx,
		vy: next.vy + (out - away) * ny,
		state: 'flying',
		bumped: 0,
	};
}

/**
 * One fixed step of flight. Returns a new ship; a crashed ship stays where it hit. With `shield`
 * (THERAPY, cheats.ts), the ship flies in its bubble, which bounces instead of crashing.
 */
export function fly(
	ship: Ship,
	input: Input,
	cave: Cave,
	solid: readonly Rect[] = [],
	shield = false,
): Ship {
	if (ship.state === 'crashed') return ship;
	const h = HANDLING;
	const feel = FEELS[cave.physics.feel];
	const way = (input.right ? 1 : 0) - (input.left ? 1 : 0);
	const landed = ship.state === 'landed';

	// Turning: a fresh press turns exactly one step; held on, it keeps turning, slow at first.
	// On a pad, and in the first few pixels off it, the ship can't turn: it would dig into the
	// floor.
	const nearPad = landed || (ship.padY !== null && Math.abs(ship.y - ship.padY) < HANDLING.clear);
	let angle = ship.angle;
	let turning = 0;
	if (!nearPad && way !== 0) {
		if (way !== ship.turnDir || ship.turning === 0) {
			angle = (Math.round(angle / STEP_ANGLE) + way) * STEP_ANGLE;
			turning = DT;
		} else {
			turning = ship.turning + DT;
			if (turning > h.tap)
				angle += way * h.turn * Math.min(1, 0.4 + (0.6 * (turning - h.tap)) / h.ramp) * DT;
		}
	}

	// The engine spools up, then surges while held.
	const thrusting = input.thrust && ship.fuel > 0;
	const power = thrusting ? Math.min(1, Math.max(ship.power, 1 / 3) + DT / h.spool) : 0;
	const pushed = thrusting ? ship.pushed + DT : 0;
	const fuel = thrusting
		? Math.max(0, ship.fuel - PHYSICS.burn * DT)
		: landed
			? Math.min(PHYSICS.fuel, ship.fuel + PHYSICS.refuel * DT)
			: ship.fuel;
	const bumped = ship.bumped + DT;
	const padY = landed ? ship.y : nearPad ? ship.padY : null;
	const controls = { angle, fuel, thrusting, turning, turnDir: way, power, pushed, bumped, padY };
	if (landed && !thrusting) return { ...ship, ...controls };

	const pushAngle = (step({ ...ship, angle }) * TAU) / STEPS;
	const nx = Math.sin(pushAngle);
	const ny = -Math.cos(pushAngle);
	const cruise = h.cruise * feel.cruise;
	const top = h.top * feel.top;
	// The acceleration curve: a little less push the faster you already go that way.
	const forward = Math.max(0, ship.vx * nx + ship.vy * ny);
	const surge = 1 + h.surge * Math.min(1, Math.max(0, pushed - h.spool));
	const push = thrusting
		? h.thrust * feel.thrust * power * surge * (1 - h.taper * Math.min(1, forward / cruise))
		: 0;
	const g = gravity(cave);
	let vx = ship.vx + nx * push * DT;
	let vy = ship.vy + (ny * push + g) * DT;

	// Grip: while pushing, a slide across the nose dies away, fast when slow, hardly at all when
	// fast, and some of it becomes forward speed. It never fights a fall: a slide the way gravity
	// pulls is (mostly) left alone.
	const grip = h.grip * feel.grip;
	if (thrusting && grip > 0) {
		const lx = -ny;
		const ly = nx;
		const along = vx * nx + vy * ny;
		const across = vx * lx + vy * ly;
		const k = grip / (1 + (Math.hypot(vx, vy) / h.fade) ** 2);
		const falling = ly * Math.sign(g) * Math.sign(across) > 0 ? Math.abs(ly) : 0;
		const lost = across * (1 - Math.exp(-k * (1 - 0.85 * falling) * DT));
		const gain = along > 0 ? Math.abs(lost) * h.carry : 0;
		vx += -lx * lost + nx * gain;
		vy += -ly * lost + ny * gain;
	}

	// Drag: a little always, much more above cruising speed; and never past the top.
	const over = Math.max(0, Math.hypot(vx, vy) - cruise) / (top - cruise);
	const damp = 1 - (h.drag * cave.physics.drag + over * 3) * DT;
	vx *= damp;
	vy *= damp;
	const speed = Math.hypot(vx, vy);
	if (speed > top) {
		vx = (vx / speed) * top;
		vy = (vy / speed) * top;
	}
	const next: Ship = {
		...ship,
		...controls,
		x: ship.x + vx * DT,
		y: ship.y + vy * DT,
		vx,
		vy,
		state: 'flying',
	};
	const hits = under(cave, next.x, next.y, body(next, shield), solid).map((hit) => hit.cell);
	if (hits.length === 0) return next;

	// A soft landing: on a pad, close to upright for this cave, slow across and slow towards it.
	const dir = down(cave);
	const off = Math.abs(step(next) - upright(cave));
	const tilt = Math.min(off, STEPS - off);
	const falling = vy * dir;
	const soft =
		hits.every((cell) => cell === PAD) &&
		tilt <= PHYSICS.land.tilt &&
		Math.abs(vx) <= PHYSICS.land.across &&
		falling >= 0 &&
		falling <= PHYSICS.land.down;
	if (!soft) return shield ? bounce(ship, next, cave, solid) : { ...next, state: 'crashed' };
	// Settle on the pad: back to the last clear spot, then on towards it until the feet (or the
	// bubble) touch.
	let y = ship.y;
	for (let k = 0; k < Math.abs(next.y - ship.y) + 2; k++) {
		if (under(cave, ship.x, y + dir, body(next, shield), solid).length > 0) break;
		y += dir;
	}
	return { ...next, x: ship.x, y, vx: 0, vy: 0, state: 'landed', padY: y };
}

/** Which way a ship at this angle step points, as a unit vector (step 0 is straight up). */
export function heading(a: number): { dx: number; dy: number } {
	const angle = (a * Math.PI * 2) / STEPS;
	return { dx: Math.sin(angle), dy: -Math.cos(angle) };
}

/** Where the nose is, and which way it points: for bullets and the flame. */
export function nose(ship: Ship): { x: number; y: number; dx: number; dy: number } {
	const { dx, dy } = heading(step(ship));
	return { x: ship.x + dx * 7, y: ship.y + dy * 7, dx, dy };
}
