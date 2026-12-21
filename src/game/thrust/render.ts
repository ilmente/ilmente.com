// Drawing the race on a small canvas, one cave pixel per canvas pixel, scaled up by CSS.
// The cave itself is painted by paint.ts, in its theme (docs/adr/0009-game-gravity-flyer.md).

import { isStill } from '../../ui/media';
import { VIEW } from '../frame';
import { drawBackdrop } from './backdrops';
import {
	AIR,
	type Cave,
	cellAt,
	type Door,
	type Gate,
	inRect,
	inside,
	type Rect,
	type Turret,
} from './cave';
import { C, SHIP } from './colours';
import { drawAmbience, paintMinimap } from './paint';
import { type Race, solidOf } from './race';
import { heading, PHYSICS, sprites, step } from './ship';

const SPARKS = [C.white, C.yellow, C.orange, C.face] as const;

/**
 * The shield's aura (BUBBLE in ship.ts is the part that bounces; this is what you see): magenta
 * rings round the ship, a little bigger than it, holding still, over a shimmer of pixels drifting
 * across inside, as in a force field. A ripple rolls out each time
 * it bounces. Drawn only on air, so against rock it flattens instead of sinking in.
 */
const AURA = {
	/** Radius of the inner ring. */
	radius: 9.5,
	/** Inside: every third pixel on a diagonal, the diagonals moving on every `every` frames. */
	fill: { colour: '#ff33aa', alpha: 0.22, every: 5 },
	rings: [
		{ colour: '#ff66dd', alpha: 0.9 },
		{ colour: '#ff33aa', alpha: 0.45 },
		{ colour: '#cc2288', alpha: 0.2 },
	],
	/** The ripple: how long it lasts, how fast it grows (px/s), and how strong it starts. */
	ripple: { colour: '#ffaaee', life: 0.6, speed: 20, alpha: 0.7 },
} as const;

/** Every pixel within `r` of the middle, and the ones of those on the edge. Kept, by tenths. */
const discs = new Map<number, { all: [number, number][]; rim: [number, number][] }>();
function disc(r: number) {
	const key = Math.round(r * 10);
	const known = discs.get(key);
	if (known) return known;
	const within = (dx: number, dy: number) => Math.hypot(dx, dy) <= key / 10;
	const all: [number, number][] = [];
	const reach = Math.ceil(key / 10);
	for (let dy = -reach; dy <= reach; dy++)
		for (let dx = -reach; dx <= reach; dx++) if (within(dx, dy)) all.push([dx, dy]);
	const rim = all.filter(
		([dx, dy]) =>
			!within(dx + 1, dy) || !within(dx - 1, dy) || !within(dx, dy + 1) || !within(dx, dy - 1),
	);
	const made = { all, rim };
	discs.set(key, made);
	return made;
}

/** Draws one layer of the aura round (x, y): the shimmer under the ship, or the rings over it. */
function drawAura(
	ctx: CanvasRenderingContext2D,
	cave: Cave,
	solid: readonly Rect[],
	x: number,
	y: number,
	layer: 'fill' | 'rings',
	bumped: number,
	tick: number,
) {
	const air = (px: number, py: number) =>
		cellAt(cave, px, py) === AIR && !solid.some((r) => inRect(r, px, py));
	const dots = (cells: [number, number][], colour: string, alpha: number) => {
		ctx.globalAlpha = alpha;
		for (const [dx, dy] of cells) if (air(x + dx, y + dy)) px(ctx, x + dx, y + dy, colour);
		ctx.globalAlpha = 1;
	};
	const r = AURA.radius;
	if (layer === 'fill') {
		const shift = Math.floor(tick / AURA.fill.every);
		const shimmer = disc(r).all.filter(([dx, dy]) => (((dx + dy + shift) % 3) + 3) % 3 === 0);
		dots(shimmer, AURA.fill.colour, AURA.fill.alpha);
		return;
	}
	AURA.rings.forEach((ring, i) => {
		dots(disc(r + i).rim, ring.colour, ring.alpha);
	});
	const { ripple } = AURA;
	if (bumped < ripple.life)
		dots(
			disc(r + AURA.rings.length - 1 + bumped * ripple.speed).rim,
			ripple.colour,
			ripple.alpha * (1 - bumped / ripple.life),
		);
}

/** 3×5 digits for the gate tags. */
const DIGITS = [
	'xxx x.x x.x x.x xxx',
	'.x. xx. .x. .x. xxx',
	'xx. ..x .x. x.. xxx',
	'xx. ..x .x. ..x xx.',
	'x.x x.x xxx ..x ..x',
	'xxx x.. xx. ..x xx.',
	'.xx x.. xxx x.x xxx',
	'xxx ..x .x. .x. .x.',
	'xxx x.x xxx x.x xxx',
	'xxx x.x xxx ..x xx.',
].map((rows) => rows.split(' '));

/** 3×5 letters and signs for the name tags over the other ships (docs/adr/0019). */
const LETTERS: Record<string, string[]> = Object.fromEntries(
	Object.entries({
		A: '.x. x.x xxx x.x x.x',
		B: 'xx. x.x xx. x.x xx.',
		C: '.xx x.. x.. x.. .xx',
		D: 'xx. x.x x.x x.x xx.',
		E: 'xxx x.. xx. x.. xxx',
		F: 'xxx x.. xx. x.. x..',
		G: '.xx x.. x.x x.x .xx',
		H: 'x.x x.x xxx x.x x.x',
		I: 'xxx .x. .x. .x. xxx',
		J: '..x ..x ..x x.x .x.',
		K: 'x.x x.x xx. x.x x.x',
		L: 'x.. x.. x.. x.. xxx',
		M: 'x.x xxx xxx x.x x.x',
		N: 'xxx x.x x.x x.x x.x',
		O: '.x. x.x x.x x.x .x.',
		P: 'xx. x.x xx. x.. x..',
		Q: '.x. x.x x.x xxx .xx',
		R: 'xx. x.x xx. x.x x.x',
		S: '.xx x.. .x. ..x xx.',
		T: 'xxx .x. .x. .x. .x.',
		U: 'x.x x.x x.x x.x xxx',
		V: 'x.x x.x x.x x.x .x.',
		W: 'x.x x.x xxx xxx x.x',
		X: 'x.x x.x .x. x.x x.x',
		Y: 'x.x x.x .x. .x. .x.',
		Z: 'xxx ..x .x. x.. xxx',
		'.': '... ... ... ... .x.',
		'-': '... ... xxx ... ...',
		_: '... ... ... ... xxx',
		'!': '.x. .x. .x. ... .x.',
		'?': 'xx. ..x .x. ... .x.',
		"'": '.x. .x. ... ... ...',
		' ': '... ... ... ... ...',
	}).map(([char, rows]) => [char, rows.split(' ')]),
);
DIGITS.forEach((rows, n) => {
	LETTERS[String(n)] = rows;
});

/** A letter's or a digit's pixels, as column and row: worked out once, drawn on every frame. */
type Glyph = readonly (readonly [number, number])[];
const glyphOf = (rows: readonly string[]): Glyph =>
	rows.flatMap((line, row) =>
		[...line].flatMap((on, col) => (on === 'x' ? [[col, row] as const] : [])),
	);
const DIGIT_GLYPHS = DIGITS.map(glyphOf);
const GLYPHS = new Map(Object.entries(LETTERS).map(([char, rows]) => [char, glyphOf(rows)]));

/** Each name's letters, the ones there is a glyph for, worked out the first time it is drawn. */
const names = new Map<string, Glyph[]>();
const lettersOf = (name: string): Glyph[] => {
	let letters = names.get(name);
	if (!letters) {
		letters = [...name].flatMap((char) => {
			const glyph = GLYPHS.get(char);
			return glyph ? [glyph] : [];
		});
		names.set(name, letters);
	}
	return letters;
};

const px = (ctx: CanvasRenderingContext2D, x: number, y: number, colour: string, w = 1, h = 1) => {
	ctx.fillStyle = colour;
	ctx.fillRect(x, y, w, h);
};

function tag(ctx: CanvasRenderingContext2D, x: number, y: number, n: number, next: boolean) {
	px(ctx, x, y, next ? C.navy : C.dark, 7, 9);
	for (const [col, row] of DIGIT_GLYPHS[n % 10] ?? [])
		px(ctx, x + 2 + col, y + 2 + row, next ? C.white : C.face);
}

function drawGate(
	ctx: CanvasRenderingContext2D,
	gate: Gate,
	n: number,
	state: 'passed' | 'next' | 'later',
	tick: number,
) {
	const light = state === 'passed' ? C.green : state === 'next' ? C.yellow : C.shadow;
	for (const end of [gate.a, gate.b]) {
		if (gate.vertical) {
			px(ctx, end.x - 2, end.y - 1, C.black, 5, 3);
			px(ctx, end.x - 1, end.y, light, 3, 1);
		} else {
			px(ctx, end.x - 1, end.y - 2, C.black, 3, 5);
			px(ctx, end.x, end.y - 1, light, 1, 3);
		}
	}
	if (state === 'passed') return;
	const length = gate.vertical ? gate.b.y - gate.a.y : gate.b.x - gate.a.x;
	for (let i = 3; i < length - 2; i++) {
		// The next gate's line marches; later gates show a faint, still one.
		const on = state === 'next' ? ((i + (tick >> 2)) >> 1) % 3 === 0 : i % 6 === 0;
		if (!on) continue;
		if (gate.vertical) px(ctx, gate.a.x, gate.a.y + i, state === 'next' ? C.yellow : C.dark);
		else px(ctx, gate.a.x + i, gate.a.y, state === 'next' ? C.yellow : C.dark);
	}
	const mx = Math.round((gate.a.x + gate.b.x) / 2);
	const my = Math.round((gate.a.y + gate.b.y) / 2);
	if (gate.vertical) tag(ctx, mx + 3, my - 4, n, state === 'next');
	else tag(ctx, mx - 3, my + 3, n, state === 'next');
}

/**
 * A door: a red and black striped bar between two grey posts, flickering; only the posts once
 * open. Its switch: a black-edged square, red with a white middle until shot, then green.
 */
function drawDoor(ctx: CanvasRenderingContext2D, door: Door, open: boolean, tick: number) {
	const { bar, button } = door;
	if (!open) {
		const length = door.vertical ? bar.y1 - bar.y0 : bar.x1 - bar.x0;
		for (let i = 0; i <= length; i++) {
			const colour = ((i + (tick >> 3)) >> 2) & 1 ? C.red : C.redDim;
			if (door.vertical) px(ctx, bar.x0, bar.y0 + i, colour, 3, 1);
			else px(ctx, bar.x0 + i, bar.y0, colour, 1, 3);
		}
	}
	for (const end of [door.a, door.b]) {
		px(ctx, end.x - 2, end.y - 2, C.black, 5, 5);
		px(ctx, end.x - 1, end.y - 1, C.shadow, 3, 3);
	}
	px(ctx, button.x0, button.y0, C.black, 5, 5);
	px(ctx, button.x0 + 1, button.y0 + 1, open ? C.green : C.red, 3, 3);
	if (!open) px(ctx, button.x0 + 2, button.y0 + 2, C.white);
}

/** A turret: a grey dome with a barrel that follows the ship; dark rubble once shot. */
function drawTurret(
	ctx: CanvasRenderingContext2D,
	turret: Turret,
	alive: boolean,
	ship: { x: number; y: number },
) {
	const { body, muzzle, up } = turret;
	if (!alive) {
		px(ctx, body.x0 + 1, up ? body.y1 - 1 : body.y0, C.dark, 5, 2);
		px(ctx, body.x0 + 2, up ? body.y1 - 2 : body.y0 + 2, C.dark, 2, 1);
		return;
	}
	// Rows of the dome from its base outwards: 7, 7, 5, 3 pixels wide, black-edged.
	const rows = [7, 7, 5, 3];
	rows.forEach((width, i) => {
		const y = up ? body.y1 - i : body.y0 + i;
		const x = body.x0 + (7 - width) / 2;
		px(ctx, x, y, C.black, width, 1);
		if (i > 0 && i < 3) px(ctx, x + 1, y, C.face, width - 2, 1);
	});
	const dx = ship.x - muzzle.x;
	// The barrel never points into the rock it stands on.
	const dy = up ? Math.min(ship.y - muzzle.y, 0) : Math.max(ship.y - muzzle.y, 0);
	const length = Math.hypot(dx, dy) || 1;
	for (let k = 1; k <= 4; k++)
		px(
			ctx,
			Math.round(muzzle.x + (dx / length) * k),
			Math.round(muzzle.y + (dy / length) * k),
			k === 4 ? C.red : C.shadow,
		);
}

/**
 * A fight's shots, in lists as they are kept (the others', and this player's Spiral or Beam), and
 * each one's colour, by who fired it.
 */
export interface FightShots {
	lists: readonly (readonly { x: number; y: number; from: number }[])[];
	colourOf: (from: number) => string;
}

const NO_SHOTS: FightShots = { lists: [], colourOf: () => C.white };

/**
 * A shot in a fight: two pixels square in the shooter's colour, edged in black. Only drawn when
 * it is on screen: `view` is where the screen is on this copy of the map.
 */
function fightShot(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	colour: string,
	view: { x: number; y: number },
) {
	const rx = Math.round(x);
	const ry = Math.round(y);
	if (rx + 2 < view.x || rx - 1 >= view.x + VIEW.width) return;
	if (ry + 2 < view.y || ry - 1 >= view.y + VIEW.height) return;
	px(ctx, rx - 1, ry - 1, C.black, 4, 4);
	px(ctx, rx, ry, colour, 2, 2);
}

/** A player in a round: the name under their ship, and its body colour (colours.ts). */
export interface Flyer {
	name: string;
	colour: string;
	/** Just born, and can't be downed yet: the ship blinks (its name stays). */
	blink?: boolean;
}

/** A blinking ship is hidden every other eighth of a second or so. */
const hidden = (flyer: Flyer | null, tick: number) => !!flyer?.blink && ((tick >> 3) & 1) === 1;

/** Another player's ship, where it is drawn this frame: angle in steps. */
export interface Other extends Flyer {
	x: number;
	y: number;
	a: number;
	thrusting: boolean;
}

/**
 * A ship and its flame. The flame comes out of the notch at the back and flickers. Only the body
 * takes the player's colour: the cockpit and the edge are every ship's.
 */
function drawShip(
	ctx: CanvasRenderingContext2D,
	ship: { x: number; y: number; a: number; thrusting: boolean },
	tick: number,
	body: string = SHIP.body,
) {
	const x = Math.round(ship.x);
	const y = Math.round(ship.y);
	if (ship.thrusting) {
		const { dx, dy } = heading(ship.a);
		const length = 3 + (tick % 3);
		for (let k = 0; k < length; k++) {
			const fx = Math.round(ship.x - dx * (4 + k));
			const fy = Math.round(ship.y - dy * (4 + k));
			px(ctx, fx, fy, k === 0 ? C.white : k < length - 1 ? C.yellow : C.orange);
			if (k < 2) {
				px(ctx, Math.round(fx - dy), Math.round(fy + dx), C.orange);
				px(ctx, Math.round(fx + dy), Math.round(fy - dx), C.orange);
			}
		}
	}
	for (const pixel of sprites[ship.a] ?? [])
		px(ctx, x + pixel.dx, y + pixel.dy, pixel.part === 'body' ? body : SHIP[pixel.part]);
}

/** A player's name under their ship, in the 3×5 letters, in the ship's colour on a black tag. */
function nameTag(ctx: CanvasRenderingContext2D, x: number, y: number, flyer: Flyer) {
	const letters = lettersOf(flyer.name);
	if (letters.length === 0) return;
	const width = letters.length * 4 + 1;
	const left = Math.round(x - width / 2);
	const top = Math.round(y) + 11;
	px(ctx, left - 1, top - 1, C.black, width + 2, 9);
	letters.forEach((glyph, i) => {
		for (const [col, row] of glyph) px(ctx, left + 1 + i * 4 + col, top + 1 + row, flyer.colour);
	});
}

const minimaps = new WeakMap<Cave, ReturnType<typeof paintMinimap>>();

/**
 * The minimap, top right: the whole cave, its pads in yellow, the next gate blinking, the ship
 * as a white dot (docs/adr/0009-game-gravity-flyer.md).
 */
function drawMinimap(
	ctx: CanvasRenderingContext2D,
	cave: Cave,
	race: Race,
	tick: number,
	others: readonly Other[],
) {
	let map = minimaps.get(cave);
	if (!map) {
		map = paintMinimap(cave);
		minimaps.set(cave, map);
	}
	const { picture, scale } = map;
	const x0 = VIEW.width - picture.width - 5;
	const y0 = 5;
	// On a map whose sides join, whatever is just over a join is shown on its own side.
	const at = (x: number, y: number) => {
		const p = inside(cave, { x, y });
		return { x: x0 + Math.round(p.x * scale), y: y0 + Math.round(p.y * scale) };
	};
	px(ctx, x0 - 1, y0 - 1, C.black, picture.width + 2, picture.height + 2);
	ctx.drawImage(picture, x0, y0);
	for (const pad of cave.pads) {
		const p = at(pad.x0, pad.y);
		px(ctx, p.x, p.y, C.yellow, Math.max(2, Math.round((pad.x1 - pad.x0) * scale)), 1);
	}
	const next = cave.gates[race.passed];
	if (next && !race.finished && (tick >> 4) & 1) {
		const g = at((next.a.x + next.b.x) / 2, (next.a.y + next.b.y) / 2);
		px(ctx, g.x - 1, g.y - 1, C.yellow, 3, 3);
	}
	for (const other of others) {
		const o = at(other.x, other.y);
		px(ctx, o.x - 1, o.y - 1, other.colour, 2, 2);
	}
	if (race.ship.state !== 'crashed') {
		const s = at(race.ship.x, race.ship.y);
		px(ctx, s.x - 1, s.y - 1, C.white, 2, 2);
	}
}

/**
 * Where the camera sits for a ship at (x, y): on the ship, kept inside the cave. A map whose sides
 * join has no edge to stop at: the camera stays on the ship, and looks over the joins.
 */
export const camera = (cave: Cave, x: number, y: number): { x: number; y: number } =>
	cave.wraps
		? { x: Math.round(x - VIEW.width / 2), y: Math.round(y - VIEW.height / 2) }
		: {
				x: Math.round(Math.min(Math.max(x - VIEW.width / 2, 0), cave.width - VIEW.width)),
				y: Math.round(Math.min(Math.max(y - VIEW.height / 2, 0), cave.height - VIEW.height)),
			};

/**
 * Where the map is drawn, for a camera at `cam`: once; or, on a map whose sides join, once more
 * past each join the camera looks over (up to four times at a corner).
 */
function copiesOf(cave: Cave, cam: { x: number; y: number }): { x: number; y: number }[] {
	if (!cave.wraps) return [{ x: 0, y: 0 }];
	const near = (size: number, from: number, span: number) =>
		[-size, 0, size].filter((o) => o < from + span && o + size > from);
	return near(cave.width, cam.x, VIEW.width).flatMap((x) =>
		near(cave.height, cam.y, VIEW.height).map((y) => ({ x, y })),
	);
}

/** The joins' dots: how see-through, and how far apart. */
const JOIN = { alpha: 0.45, every: 3 } as const;

/**
 * The joins of a map whose sides join, as dotted lines, half see-through: so you see when you
 * cross to the other side, but nobody takes it for a gate (owner, 2026-12-18, "marker 1"). Each
 * copy of the map marks its own left and top edges, when they are on screen; `cam` is where the
 * camera is on that copy.
 */
function drawJoins(ctx: CanvasRenderingContext2D, cave: Cave, cam: { x: number; y: number }) {
	const seen = (at: number, from: number, span: number) => at >= from && at < from + span;
	ctx.save();
	ctx.globalAlpha = JOIN.alpha;
	ctx.fillStyle = C.white;
	if (seen(0, cam.x, VIEW.width))
		for (
			let y = Math.max(0, cam.y - (cam.y % JOIN.every));
			y < Math.min(cave.height, cam.y + VIEW.height);
			y += JOIN.every
		)
			ctx.fillRect(0, y, 1, 1);
	if (seen(0, cam.y, VIEW.height))
		for (
			let x = Math.max(0, cam.x - (cam.x % JOIN.every));
			x < Math.min(cave.width, cam.x + VIEW.width);
			x += JOIN.every
		)
			ctx.fillRect(x, 0, 1, 1);
	ctx.restore();
}

/** The visitor's system asks for less motion (ui/media.ts), read once. */
const STILL = isStill();

/**
 * Draws one frame. `tick` only animates things (blinking, marching dots, flicker). With `shield`
 * (THERAPY, cheats.ts), the ship flies in its aura. In a round (docs/adr/0019), `others` are
 * the other players' ships, drawn under yours, and `me` is your own name and colour: every ship
 * flies with its player's name under it. `shots` are a fight's shots: the others', and this
 * player's Spiral or Beam; `under` draws anything else of the map's (a fight's boxes), under the
 * ships, where the map is. On a map whose sides join, the map and all on it are drawn once more
 * past each join on screen.
 */
export function drawFrame(
	ctx: CanvasRenderingContext2D,
	cavePicture: HTMLCanvasElement,
	cave: Cave,
	race: Race,
	tick: number,
	shield = false,
	others: readonly Other[] = [],
	me: Flyer | null = null,
	shots: FightShots = NO_SHOTS,
	under?: (ctx: CanvasRenderingContext2D) => void,
) {
	const { ship } = race;
	const cam = camera(cave, ship.x, ship.y);
	const { x: camX, y: camY } = cam;
	const copies = copiesOf(cave, cam);
	// Asked for less motion, the world behind and the air hold still, as in Super Ale; what the
	// player needs to see (a gate, a pad, a ship just born) still blinks.
	const scenery = STILL ? 0 : tick;
	drawBackdrop(ctx, cave.theme.backdrop, cam, cave, VIEW, scenery);
	for (const copy of copies) ctx.drawImage(cavePicture, copy.x - camX, copy.y - camY);
	drawAmbience(ctx, cave, { x: camX, y: camY, ...VIEW }, scenery);
	for (const copy of copies) {
		ctx.save();
		ctx.translate(copy.x - camX, copy.y - camY);
		// Where the screen is on this copy of the map.
		const view = { x: camX - copy.x, y: camY - copy.y };
		if (cave.wraps) drawJoins(ctx, cave, view);
		drawWorld(ctx, cave, race, tick, shield, others, me, shots, view, under);
		ctx.restore();
	}
	drawHud(ctx, cave, race, tick, others, cam);
}

/** Everything that is somewhere on the map, for a context already moved to where the map is. */
function drawWorld(
	ctx: CanvasRenderingContext2D,
	cave: Cave,
	race: Race,
	tick: number,
	shield: boolean,
	others: readonly Other[],
	me: Flyer | null,
	shots: FightShots,
	view: { x: number; y: number },
	under?: (ctx: CanvasRenderingContext2D) => void,
) {
	const { ship } = race;

	const blink = (tick >> 4) & 1 ? C.red : C.redDim;
	for (const pad of cave.pads) {
		const light = pad.ceiling ? pad.y + 1 : pad.y - 1;
		px(ctx, pad.x0, light, blink);
		px(ctx, pad.x1, light, blink);
	}
	cave.doors.forEach((door, i) => {
		drawDoor(ctx, door, race.open[i] ?? false, tick);
	});
	cave.turrets.forEach((turret, i) => {
		drawTurret(ctx, turret, race.alive[i] ?? false, race.ship);
	});
	for (const shot of race.shots) {
		px(ctx, Math.round(shot.x), Math.round(shot.y), (tick >> 1) & 1 ? C.orange : C.yellow, 2, 2);
	}
	cave.gates.forEach((gate, i) => {
		drawGate(
			ctx,
			gate,
			i + 1,
			i < race.passed ? 'passed' : i === race.passed ? 'next' : 'later',
			tick,
		);
	});

	under?.(ctx);

	// In a fight, every shot is in its shooter's colour, on a dark pixel, to be seen at a glance.
	if (me) {
		for (const b of race.bullets) fightShot(ctx, b.x, b.y, me.colour, view);
		for (const list of shots.lists)
			for (const shot of list) fightShot(ctx, shot.x, shot.y, shots.colourOf(shot.from), view);
	} else for (const b of race.bullets) px(ctx, Math.round(b.x), Math.round(b.y), C.white);
	for (const s of race.sparks)
		px(ctx, Math.round(s.x), Math.round(s.y), SPARKS[s.colour] ?? C.white);

	for (const other of others) if (!hidden(other, tick)) drawShip(ctx, other, tick, other.colour);
	if (ship.state !== 'crashed') {
		const x = Math.round(ship.x);
		const y = Math.round(ship.y);
		const solid = shield ? solidOf(cave, race) : [];
		if (shield) drawAura(ctx, cave, solid, x, y, 'fill', ship.bumped, tick);
		if (!hidden(me, tick))
			drawShip(
				ctx,
				{ x: ship.x, y: ship.y, a: step(ship), thrusting: ship.thrusting },
				tick,
				me?.colour,
			);
		if (shield) drawAura(ctx, cave, solid, x, y, 'rings', ship.bumped, tick);
	}
	for (const other of others) nameTag(ctx, other.x, other.y, other);
	if (me && ship.state !== 'crashed') nameTag(ctx, ship.x, ship.y, me);
}

/** What sits on the screen, not on the map: the fuel gauge, the minimap, the next gate's tag. */
function drawHud(
	ctx: CanvasRenderingContext2D,
	cave: Cave,
	race: Race,
	tick: number,
	others: readonly Other[],
	{ x: camX, y: camY }: { x: number; y: number },
) {
	const { ship } = race;

	// Fuel gauge, top left.
	const fuel = Math.round((ship.fuel / PHYSICS.fuel) * 40);
	px(ctx, 5, 5, C.black, 42, 5);
	px(ctx, 6, 6, ship.fuel < PHYSICS.fuel / 4 ? C.red : C.yellow, fuel, 3);

	drawMinimap(ctx, cave, race, tick, others);

	// The next gate's tag sits on the edge of the screen while the gate is off it.
	const next = cave.gates[race.passed];
	if (next && !race.finished) {
		const gx = (next.a.x + next.b.x) / 2 - camX;
		const gy = (next.a.y + next.b.y) / 2 - camY;
		const off = gx < 0 || gy < 0 || gx > VIEW.width || gy > VIEW.height;
		if (off) {
			const cx = VIEW.width / 2;
			const cy = VIEW.height / 2;
			const k = Math.min((cx - 8) / Math.abs(gx - cx || 1), (cy - 8) / Math.abs(gy - cy || 1));
			tag(
				ctx,
				Math.round(cx + (gx - cx) * k - 3),
				Math.round(cy + (gy - cy) * k - 4),
				race.passed + 1,
				true,
			);
		}
	}
}
