// The ship and how it flies: push, turn, fall, land, crash. Pure functions, one fixed step at a time.
// See docs/adr/0009-game-gravity-flyer.md
import { AIR, type Cave, cellAt, inRect, PAD, type Rect, ROCK } from './cave';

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

/** Units: cave pixels and seconds. */
export const PHYSICS = {
	gravity: 55,
	/** Strong enough to stop a fall almost at once: short taps make small, exact corrections. */
	thrust: 210,
	/** Radians per second while ← or → is held. */
	turn: 4.2,
	drag: 0.15,
	maxSpeed: 260,
	fuel: 100,
	/** Fuel per second of pushing, and per second back on a pad. */
	burn: 7,
	refuel: 50,
	/** The softest a landing has to be: speeds, and how far from upright (in steps). */
	land: { across: 40, down: 75, tilt: 2 },
	bullet: { speed: 200, life: 1.6, every: 0.18 },
} as const;

export const DT = 1 / 60;

/** Each cave's theme makes the world heavier or lighter (space, water). */
export const gravity = (cave: Cave): number => PHYSICS.gravity * cave.physics.gravity;

/** Which way is down in this cave: 1 normally, -1 where gravity pulls up. */
export const down = (cave: Cave): 1 | -1 => (cave.physics.gravity < 0 ? -1 : 1);

/** The angle step a landed ship sits at: nose up, or nose down where gravity pulls up. */
export const upright = (cave: Cave): number => (down(cave) === 1 ? 0 : STEPS / 2);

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
	const hits: number[] = [];
	const cx = Math.round(x);
	const cy = Math.round(y);
	for (const pixel of sprites[angleStep] ?? []) {
		const px = cx + pixel.dx;
		const py = cy + pixel.dy;
		const cell = cellAt(cave, px, py);
		if (cell !== AIR) hits.push(cell);
		else if (solid.some((r) => inRect(r, px, py))) hits.push(ROCK);
	}
	return hits;
}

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
});

/** One fixed step of flight. Returns a new ship; a crashed ship stays where it hit. */
export function fly(ship: Ship, input: Input, cave: Cave, solid: readonly Rect[] = []): Ship {
	if (ship.state === 'crashed') return ship;
	const turn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
	const landed = ship.state === 'landed';
	// On a pad the ship can't turn: it would dig into the floor.
	const angle = landed ? ship.angle : ship.angle + turn * PHYSICS.turn * DT;
	const thrusting = input.thrust && ship.fuel > 0;
	const fuel = thrusting
		? Math.max(0, ship.fuel - PHYSICS.burn * DT)
		: landed
			? Math.min(PHYSICS.fuel, ship.fuel + PHYSICS.refuel * DT)
			: ship.fuel;
	if (landed && !thrusting) return { ...ship, fuel, thrusting: false };

	const pushAngle = (step({ ...ship, angle }) * Math.PI * 2) / STEPS;
	const ax = thrusting ? Math.sin(pushAngle) * PHYSICS.thrust : 0;
	const ay = (thrusting ? -Math.cos(pushAngle) * PHYSICS.thrust : 0) + gravity(cave);
	const damp = 1 - PHYSICS.drag * cave.physics.drag * DT;
	let vx = (ship.vx + ax * DT) * damp;
	let vy = (ship.vy + ay * DT) * damp;
	const speed = Math.hypot(vx, vy);
	if (speed > PHYSICS.maxSpeed) {
		vx = (vx / speed) * PHYSICS.maxSpeed;
		vy = (vy / speed) * PHYSICS.maxSpeed;
	}
	const next: Ship = {
		x: ship.x + vx * DT,
		y: ship.y + vy * DT,
		vx,
		vy,
		angle,
		fuel,
		state: 'flying',
		thrusting,
	};
	const hits = touching(cave, next.x, next.y, step(next), solid);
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
	if (!soft) return { ...next, state: 'crashed' };
	// Settle on the pad: back to the last clear spot, then on towards it until the feet touch.
	let y = ship.y;
	for (let k = 0; k < Math.abs(next.y - ship.y) + 2; k++) {
		if (touching(cave, ship.x, y + dir, step(next), solid).length > 0) break;
		y += dir;
	}
	return { ...next, x: ship.x, y, vx: 0, vy: 0, state: 'landed' };
}

/** Where the nose is, and which way it points: for bullets and the flame. */
export function nose(ship: Ship): { x: number; y: number; dx: number; dy: number } {
	const angle = (step(ship) * Math.PI * 2) / STEPS;
	const dx = Math.sin(angle);
	const dy = -Math.cos(angle);
	return { x: ship.x + dx * 7, y: ship.y + dy * 7, dx, dy };
}
