// The ship and how it flies: push, turn, fall, land, crash. Pure functions, one fixed step at a time.
// See docs/adr/0009-game-gravity-flyer.md
import { AIR, type Cave, cellAt, inRect, PAD, type Rect, ROCK } from './cave';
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

export const DT = 1 / 60;

/** Each cave's theme makes the world heavier or lighter (space, water). */
export const gravity = (cave: Cave): number => PHYSICS.gravity * cave.physics.gravity;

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
	turning: 0,
	turnDir: 0,
	power: 0,
	pushed: 0,
});

const TAU = Math.PI * 2;
const STEP_ANGLE = TAU / STEPS;

/** How much speed a ship keeps when it bounces off rock in god mode (cheats.ts). */
const BOUNCE = 0.5;

/**
 * God mode: instead of blowing up, the ship bounces. A turn into the rock is undone. A move into it
 * is undone on the axis that hit, whose speed turns round and halves; the other axis carries on, so
 * the ship slides along a wall or a floor.
 */
function bounce(ship: Ship, next: Ship, cave: Cave, solid: readonly Rect[]): Ship {
	const hits = (x: number, y: number, at: number) => touching(cave, x, y, at, solid).length > 0;
	const turned = hits(ship.x, ship.y, step(next));
	const angle = turned ? ship.angle : next.angle;
	const at = turned ? step(ship) : step(next);
	if (!hits(next.x, next.y, at)) return { ...next, angle };
	const across = hits(next.x, ship.y, at);
	const along = hits(ship.x, next.y, at);
	// Neither on its own: it hit a corner, so both turn round.
	const corner = !across && !along;
	const x = across || corner ? ship.x : next.x;
	const y = along || corner ? ship.y : next.y;
	const clear = !hits(x, y, at);
	return {
		...next,
		angle,
		x: clear ? x : ship.x,
		y: clear ? y : ship.y,
		vx: across || corner ? -next.vx * BOUNCE : next.vx,
		vy: along || corner ? -next.vy * BOUNCE : next.vy,
		state: 'flying',
	};
}

/**
 * One fixed step of flight. Returns a new ship; a crashed ship stays where it hit. With `god`
 * (cheats.ts), it bounces instead of crashing.
 */
export function fly(
	ship: Ship,
	input: Input,
	cave: Cave,
	solid: readonly Rect[] = [],
	god = false,
): Ship {
	if (ship.state === 'crashed') return ship;
	const h = HANDLING;
	const feel = FEELS[cave.physics.feel];
	const way = (input.right ? 1 : 0) - (input.left ? 1 : 0);
	const landed = ship.state === 'landed';

	// Turning: a fresh press turns exactly one step; held on, it keeps turning, slow at first.
	// On a pad the ship can't turn: it would dig into the floor.
	let angle = ship.angle;
	let turning = 0;
	if (!landed && way !== 0) {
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
	const controls = { angle, fuel, thrusting, turning, turnDir: way, power, pushed };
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
	if (!soft) return god ? bounce(ship, next, cave, solid) : { ...next, state: 'crashed' };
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
