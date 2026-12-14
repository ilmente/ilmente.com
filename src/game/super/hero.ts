// The hero and how he moves: walk, jump, fall, bump. Pure functions, one fixed step at a time.
// See docs/adr/0018-game-super-ale.md
import { type Level, TILE, tileAt } from './level';

/** One step of the game, in seconds. */
export const DT = 1 / 60;

/** The hero's solid part, inside his 16×16 picture: `dx`, `dy` is where it starts. */
export const BOX = { width: 10, height: 14, dx: 3, dy: 2 } as const;
/** A Senior is taller: the same box, eight pixels higher. */
export const TALL = 22;

/** Pixels and seconds. A jump clears three tiles up and a little over four across. */
export const MOVE = {
	speed: 110,
	push: 700,
	brake: 900,
	/** In the air he steers, but less. */
	air: 0.6,
	gravity: 900,
	jump: 312,
	fall: 360,
	/** Letting go of the button early cuts the jump short. */
	cut: 0.45,
	/** A jump still works this long after walking off an edge… */
	coyote: 0.08,
	/** …and this long before landing. */
	early: 0.1,
} as const;

export interface Input {
	left: boolean;
	right: boolean;
	jump: boolean;
	/** Down: into a pipeline, standing on one that leads somewhere. */
	down: boolean;
}

export interface Hero {
	/** Top left corner of the solid box, in level pixels. */
	x: number;
	y: number;
	vx: number;
	vy: number;
	facing: 1 | -1;
	grounded: boolean;
	/** Seconds since he last stood on something. */
	airTime: number;
	/** Seconds since the jump button went down, while that press is still unused. */
	wish: number | null;
	jumpHeld: boolean;
	/** A Senior, after a moka pot: taller, and one hit only makes him a Junior again. */
	tall: boolean;
}

export const heightOf = (hero: Pick<Hero, 'tall'>) => (hero.tall ? TALL : BOX.height);

/** Standing on the tile whose top left corner is (x, y). */
export const heroAt = (x: number, y: number, tall = false): Hero => ({
	x: x + BOX.dx,
	y: y + TILE - heightOf({ tall }),
	vx: 0,
	vy: 0,
	facing: 1,
	grounded: true,
	airTime: 0,
	wish: null,
	jumpHeld: false,
	tall,
});

/** `gone`: tiles that are not there just now, by index: broken blocks that have dropped. */
const solid = (level: Level, col: number, row: number, gone?: ReadonlySet<number>) =>
	tileAt(level, col, row) !== 'air' && !gone?.has(row * level.cols + col);

/** The columns or rows a stretch of pixels covers. */
const span = (from: number, size: number): [number, number] => [
	Math.floor(from / TILE),
	Math.floor((from + size - 0.001) / TILE),
];

const approach = (value: number, target: number, step: number) =>
	value < target ? Math.min(value + step, target) : Math.max(value - step, target);

export interface Moved {
	hero: Hero;
	/** The tile he hit with his head this step, as a column and row. */
	bumped: { col: number; row: number } | null;
}

export function move(hero: Hero, input: Input, level: Level, gone?: ReadonlySet<number>): Moved {
	const want = (input.right ? 1 : 0) - (input.left ? 1 : 0);
	const grip = hero.grounded ? 1 : MOVE.air;
	let vx = want
		? approach(hero.vx, want * MOVE.speed, MOVE.push * grip * DT)
		: approach(hero.vx, 0, MOVE.brake * grip * DT);
	let vy = Math.min(hero.vy + MOVE.gravity * DT, MOVE.fall);

	// The button: a new press is remembered for a moment, so jumping just before landing works.
	let wish = input.jump && !hero.jumpHeld ? 0 : hero.wish === null ? null : hero.wish + DT;
	if (wish !== null && wish > MOVE.early) wish = null;
	const jumped = wish !== null && hero.airTime <= MOVE.coyote;
	if (jumped) {
		vy = -MOVE.jump;
		wish = null;
	} else if (!input.jump && hero.jumpHeld && vy < 0) vy *= MOVE.cut;

	// Sideways first, then up or down: each stops flush against the first solid tile.
	let x = hero.x + vx * DT;
	const height = heightOf(hero);
	const [top, bottom] = span(hero.y, height);
	if (vx !== 0) {
		const col = Math.floor((vx > 0 ? x + BOX.width - 0.001 : x) / TILE);
		for (let row = top; row <= bottom; row++) {
			if (!solid(level, col, row, gone)) continue;
			x = vx > 0 ? col * TILE - BOX.width : (col + 1) * TILE;
			vx = 0;
			break;
		}
	}

	let y = hero.y + vy * DT;
	let grounded = false;
	let bumped: Moved['bumped'] = null;
	const [left, right] = span(x, BOX.width);
	const row = Math.floor((vy > 0 ? y + height - 0.001 : y) / TILE);
	// The tile over his middle first, so a bump between two tiles picks the one he is under.
	const middle = Math.floor((x + BOX.width / 2) / TILE);
	const cols = [middle, ...[left, right].filter((col) => col !== middle)];
	for (const col of cols) {
		if (!solid(level, col, row, gone)) continue;
		if (vy > 0) {
			y = row * TILE - height;
			grounded = true;
		} else {
			y = (row + 1) * TILE;
			bumped = { col, row };
		}
		vy = 0;
		break;
	}

	return {
		hero: {
			x,
			y,
			vx,
			vy,
			facing: want ? (want as 1 | -1) : hero.facing,
			grounded,
			// Once he has jumped, the grace after leaving the ground is spent: no second jump.
			airTime: grounded ? 0 : jumped ? MOVE.coyote + DT : hero.airTime + DT,
			wish,
			jumpHeld: input.jump,
			tall: hero.tall,
		},
		bumped,
	};
}
