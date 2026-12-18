// The hero and how he moves: walk, jump, fall, bump. Pure functions, one fixed step at a time.
// See docs/adr/0018-game-super-ale.md
import { ICY, type Level, TILE, type Tile, tileAt, zoneAt } from './level';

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

/**
 * Ice, and slopes of it. On ice his push is `push` of what it is elsewhere and his brake `brake`
 * of it: slow to get going, slower to stop. A slope pulls him down it at `pull` px/s², which is
 * more than he can push against from a standstill: up a slope he needs a run at it, or to jump.
 * Down one he can reach `top` px/s, well over his walking pace, and carries it onto the flat.
 * Going down, he stays on a slope that is no more than `stick` pixels under his feet; walking
 * into ground no more than `step` above his feet, he steps up onto it (the top of a slope).
 */
export const ICE = { push: 0.45, brake: 0.18, pull: 420, top: 190, stick: 8, step: 6 } as const;

export interface Input {
	left: boolean;
	right: boolean;
	jump: boolean;
	/** Down: into a pipeline, standing on one that leads somewhere. */
	down: boolean;
}

/** No key held: a new one each time, as the game sets its keys on it as they go down. */
export const idle = (): Input => ({ left: false, right: false, jump: false, down: false });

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
	/** Jumping with the button kept down since: each time he lands, he goes up again. */
	hopping: boolean;
	/** A Senior, after a moka pot: taller, and one hit only makes him a Junior again. */
	tall: boolean;
	/**
	 * A Principal, after another moka pot as a Senior: the same size, in gold armour, and one hit
	 * only makes him a Senior again. Never without `tall`.
	 */
	principal: boolean;
	/** Which way the slope he is standing on goes down: -1 left, 1 right. 0 on anything else. */
	slope: -1 | 0 | 1;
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
	hopping: false,
	tall,
	principal: false,
	slope: 0,
});

const isSlope = (tile: Tile) => tile === 'rise' || tile === 'fall';

/**
 * `gone`: tiles that are not there just now, by index: broken blocks that have dropped. A slope
 * is not a block to him: he stands on its surface (`surfaceOf`).
 */
const solid = (level: Level, col: number, row: number, gone?: ReadonlySet<number>) => {
	const tile = tileAt(level, col, row);
	return tile !== 'air' && !isSlope(tile) && !gone?.has(row * level.cols + col);
};

/** How high a slope's surface is under `x`: corner to corner of the tile at (`col`, `row`). */
const surfaceOf = (tile: Tile, col: number, row: number, x: number) => {
	const along = Math.min(Math.max(x - col * TILE, 0), TILE);
	return tile === 'rise' ? (row + 1) * TILE - along : row * TILE + along;
};

/** Whether what he stands on is ice: the ground of an icy scenery, its treetops, or any slope. */
function onIce(hero: Hero, level: Level): boolean {
	if (!hero.grounded) return false;
	if (hero.slope !== 0) return true;
	const middle = hero.x + BOX.width / 2;
	if (!ICY.has(zoneAt(level, middle).theme)) return false;
	const under = tileAt(
		level,
		Math.floor(middle / TILE),
		Math.floor((hero.y + heightOf(hero)) / TILE),
	);
	return under === 'rack' || under === 'canopy';
}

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
	const icy = onIce(hero, level);
	let vx = want
		? approach(hero.vx, want * MOVE.speed, MOVE.push * grip * (icy ? ICE.push : 1) * DT)
		: approach(hero.vx, 0, MOVE.brake * grip * (icy ? ICE.brake : 1) * DT);
	// On a slope he is pulled down it, and may go faster than he walks.
	if (hero.grounded && hero.slope !== 0) {
		const pulled = vx + hero.slope * ICE.pull * DT;
		vx = Math.min(Math.max(pulled, -ICE.top), ICE.top);
	}
	let vy = Math.min(hero.vy + MOVE.gravity * DT, MOVE.fall);

	// The button: a new press is remembered for a moment, so jumping just before landing works.
	// Kept down after a jump, it is pressed anew all the time: he lands and goes up again.
	const pressed = input.jump && (!hero.jumpHeld || hero.hopping);
	let wish = pressed ? 0 : hero.wish === null ? null : hero.wish + DT;
	if (wish !== null && wish > MOVE.early) wish = null;
	const jumped = wish !== null && hero.airTime <= MOVE.coyote;
	if (jumped) {
		vy = -MOVE.jump;
		wish = null;
	} else if (!input.jump && hero.jumpHeld && vy < 0) vy *= MOVE.cut;

	// Sideways first, then up or down: each stops flush against the first solid tile.
	let x = hero.x + vx * DT;
	const height = heightOf(hero);
	/** Where his top is once he has stepped up onto ground a little over his feet, if he has. */
	let stepped: number | null = null;
	const [top, bottom] = span(hero.y, height);
	if (vx !== 0) {
		const col = Math.floor((vx > 0 ? x + BOX.width - 0.001 : x) / TILE);
		for (let row = top; row <= bottom; row++) {
			if (!solid(level, col, row, gone)) continue;
			// Ground only a little over his feet, with room on it, is a step and not a wall: where a
			// slope meets the ground at its top.
			const over = hero.y + height - row * TILE;
			if (
				hero.grounded &&
				row === bottom &&
				over <= ICE.step &&
				!solid(level, col, row - 1, gone)
			) {
				stepped = row * TILE - height;
				continue;
			}
			x = vx > 0 ? col * TILE - BOX.width : (col + 1) * TILE;
			vx = 0;
			break;
		}
	}

	let y = (stepped ?? hero.y) + vy * DT;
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

	// A slope under his middle: he lands on its surface, and going down it he stays on it.
	let slope: Hero['slope'] = 0;
	if (vy >= 0) {
		const centre = x + BOX.width / 2;
		const col = Math.floor(centre / TILE);
		const feet = y + height;
		const at = Math.floor((feet - 1) / TILE);
		for (const under of [at, at + 1]) {
			const tile = tileAt(level, col, under);
			if (!isSlope(tile)) continue;
			const surface = surfaceOf(tile, col, under, centre);
			const sticks = hero.grounded && !jumped && surface - feet <= ICE.stick;
			if (feet < surface && !sticks) continue;
			y = surface - height;
			vy = 0;
			grounded = true;
			slope = tile === 'rise' ? -1 : 1;
			break;
		}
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
			hopping: input.jump && (jumped || hero.hopping),
			tall: hero.tall,
			principal: hero.principal,
			slope,
		},
		bumped,
	};
}
