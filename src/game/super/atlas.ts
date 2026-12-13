// The map's pictures: the sea, the land, and the three places, each a small scene seen from
// the front, above and a little to the left, standing on a base.
// See docs/adr/0018-game-super-alessandro.md
import { cloud, database, ENEMY, paving, type Rect, rack, sprite } from './art';
import type { Spot } from './level';
import { PLACES, type Place, ROADS } from './map';

const K = '#000000';
const W = '#ffffff';
const SAND = ['#ffcc99', '#cc9966', '#996633'] as const;
const STEEL = ['#999999', '#cccccc', '#666666'] as const;
const LIGHTS = { ok: '#66ff33', busy: '#ffcc00', down: '#ff3333' } as const;

/** A block's three faces: front, top, side. */
type Tones = readonly [front: string, top: string, side: string];
const CONCRETE: Tones = ['#999999', '#cccccc', '#666666'];
const DARK: Tones = ['#666666', '#999999', '#333333'];
const GREY: Tones = CONCRETE;

/**
 * Where a scene is painted: `x0`, `y0` is the front left corner of its ground. On that ground,
 * `gx` runs to the right and `gz` runs away from the viewer: every pixel back is one right and
 * one up on the picture.
 */
interface Scene {
	r: Rect;
	x0: number;
	y0: number;
}

const at = (s: Scene, gx: number, gz: number): Spot => ({ x: s.x0 + gx + gz, y: s.y0 - gz });

/** A box standing at (gx, gz), `lift` pixels off the ground. Gives back its front's top left. */
function blk(
	s: Scene,
	gx: number,
	gz: number,
	w: number,
	d: number,
	h: number,
	t: Tones,
	lift = 0,
): Spot {
	const { r } = s;
	const x = s.x0 + gx + gz;
	const y = s.y0 - gz - lift;
	r(x - 1, y - h - 1, w + 2, h + 2, K);
	for (let i = 1; i <= d; i++) {
		r(x + i - 1, y - h - i - 1, w + 2, 1, K);
		r(x + w + i, y - h - i, 1, h + 1, K);
	}
	r(x, y - h, w, h, t[0]);
	for (let i = 1; i <= d; i++) {
		r(x + i, y - h - i, w, 1, t[1]);
		r(x + w + i - 1, y - h - i + 1, 1, h - 1, t[2]);
	}
	return { x, y: y - h };
}

/** What a scene stands on: a slab whose top is its ground. */
function base(s: Scene, w: number, d: number, h: number, t: Tones) {
	const { r, x0, y0 } = s;
	r(x0 - 1, y0, w + 2, h + 2, K);
	for (let i = 0; i <= d; i++) {
		r(x0 + i - 1, y0 - i - 1, w + 2, 2, K);
		r(x0 + w + i, y0 - i, 1, h + 2, K);
	}
	for (let i = 0; i <= d; i++) {
		r(x0 + i, y0 - i, w, 1, t[1]);
		if (i > 0) r(x0 + w + i - 1, y0 - i + 1, 1, h, t[2]);
	}
	r(x0, y0 + 1, w, h, t[0]);
}

/** How wide and deep every scene's ground is. */
const GROUND = { width: 84, depth: 30 } as const;

// Code Town: a desk. A screen full of code, a keyboard, a mouse, a cup of coffee.

function codeLines(r: Rect, x: number, y: number, rows: number) {
	const lines = [
		[0, 10, '#ff6699'],
		[4, 18, '#66ffff'],
		[4, 12, '#ffcc00'],
		[8, 16, '#66ff33'],
		[8, 9, W],
		[4, 6, '#ff6699'],
		[0, 14, '#66ffff'],
	] as const;
	lines.slice(0, rows).forEach(([indent, length, colour], line) => {
		r(x, y + line * 4, 1, 2, '#666699');
		r(x + 3 + indent, y + line * 4, length, 2, colour);
	});
}

function codeTown(s: Scene) {
	const { r } = s;
	// Code Town stands on level 1's own ground: clay bricks.
	base(s, GROUND.width, GROUND.depth, 6, ['#cc6633', '#ff9966', '#993300']);
	for (let brick = 0; brick < GROUND.width; brick += 8) {
		s.r(s.x0 + brick + 3, s.y0 + 1, 1, 2, '#663300');
		s.r(s.x0 + brick + 7, s.y0 + 4, 1, 2, '#663300');
	}
	s.r(s.x0, s.y0 + 3, GROUND.width, 1, '#663300');
	// The screen, on its stand.
	blk(s, 34, 22, 14, 5, 2, GREY);
	blk(s, 39, 24, 4, 2, 8, GREY);
	const screen = blk(s, 12, 23, 58, 3, 40, ['#cccccc', W, '#999999'], 9);
	r(screen.x + 2, screen.y + 2, 54, 35, '#000033');
	r(screen.x + 2, screen.y + 2, 54, 3, '#666666');
	[LIGHTS.down, LIGHTS.busy, LIGHTS.ok].forEach((colour, dot) => {
		r(screen.x + 4 + dot * 3, screen.y + 3, 2, 1, colour);
	});
	codeLines(r, screen.x + 5, screen.y + 8, 7);
	// The keyboard.
	blk(s, 12, 3, 48, 13, 3, GREY);
	for (let row = 0; row < 4; row++)
		for (let col = 0; col < 11; col++) {
			const key = at(s, 14 + col * 4, 5 + row * 3);
			r(key.x, key.y - 4, 3, 2, (row + col) % 7 === 0 ? '#ff6699' : W);
			r(key.x, key.y - 3, 3, 1, '#999999');
		}
	// The mouse, and its cable.
	for (let back = 8; back < 20; back++)
		r(at(s, 71, 4 + back).x, at(s, 71, 4 + back).y - 1, 1, 1, K);
	const mouse = blk(s, 68, 4, 7, 8, 3, [W, W, '#cccccc']);
	r(mouse.x + 6, mouse.y - 7, 1, 4, '#999999');
	// The coffee.
	const cup = blk(s, 0, 16, 9, 6, 9, [W, '#663300', '#cccccc']);
	r(cup.x + 15, cup.y - 2, 4, 6, K);
	r(cup.x + 15, cup.y - 1, 2, 4, W);
	for (let puff = 0; puff < 3; puff++)
		r(cup.x + 5 + (puff % 2) * 2, cup.y - 11 - puff * 3, 2, 2, W);
}

// Stack Valley: the frontend on the near bank, the backend on the far one, a stream of data
// between them and a pipeline across.

function phone(s: Scene, gx: number, gz: number, who: readonly string[], lift: number) {
	const { r } = s;
	const body = blk(s, gx, gz, 18, 3, 27, ['#333333', '#666666', K], lift);
	r(body.x + 1, body.y + 2, 16, 20, '#ffccff');
	sprite(r, who, body.x + 1, body.y + 4);
	r(body.x + 7, body.y + 24, 4, 1, '#999999');
}

function browser(s: Scene, gx: number, gz: number, w: number, h: number, lift: number) {
	const { r } = s;
	const page = blk(s, gx, gz, w, 2, h, [W, '#cccccc', '#999999'], lift);
	r(page.x, page.y, w, 5, '#ff99cc');
	[LIGHTS.down, LIGHTS.busy, LIGHTS.ok].forEach((colour, dot) => {
		r(page.x + 2 + dot * 3, page.y + 2, 2, 1, colour);
	});
	r(page.x + 12, page.y + 1, w - 15, 3, W);
	r(page.x + 3, page.y + 8, w - 12, 2, '#ccccff');
	r(page.x + 3, page.y + 12, w - 8, 1, '#ccccff');
	r(page.x + 3, page.y + 15, w - 14, 1, '#ccccff');
	r(page.x + 3, page.y + h - 7, 12, 5, '#ff6699');
	r(page.x + 5, page.y + h - 5, 8, 1, W);
}

function stackValley(s: Scene) {
	const { r } = s;
	base(s, GROUND.width, GROUND.depth, 5, ['#339933', '#99cc66', '#336633']);
	const bank = 5;
	// The stream of data down the middle.
	for (let back = 0; back <= GROUND.depth; back++) {
		const water = at(s, 32, back);
		r(water.x, water.y, 20, 1, '#3366cc');
		if (back % 4 === 1) r(water.x + 3 + (back % 3) * 4, water.y, 5, 1, '#66ffff');
	}
	r(s.x0 + 32, s.y0 + 1, 20, 5, '#003399');
	// The far bank: the backend. A rack tower, databases, Kubernetes over it all, Kafka in front.
	blk(s, 52, 2, 32, 26, bank, DARK);
	const tower = blk(s, 54, 16, 16, 8, 32, ['#666666', '#cccccc', '#333333'], bank);
	rack(r, tower.x, tower.y, true, 1);
	rack(r, tower.x, tower.y + 16, false, 3);
	const drums = at(s, 70, 8);
	database(r, drums.x, drums.y - bank - 16);
	database(r, drums.x, drums.y - bank - 30);
	sprite(r, ENEMY.k8s, at(s, 52, 22).x, at(s, 52, 22).y - bank - 32 - 36, false, 2);
	sprite(r, ENEMY.kafka, at(s, 54, 3).x, at(s, 54, 3).y - bank - 16);
	// The near bank: the frontend. A browser, and a phone of each kind.
	blk(s, 0, 2, 32, 26, bank, ['#ff99cc', '#ffccff', '#cc6699']);
	browser(s, 2, 23, 28, 24, bank);
	phone(s, 12, 13, ENEMY.android, bank);
	phone(s, 0, 4, ENEMY.ios, bank);
	// The pipeline over the stream: how one talks to the other.
	const pipe = at(s, 30, 9);
	r(pipe.x, pipe.y - bank - 7, 26, 7, K);
	r(pipe.x + 1, pipe.y - bank - 6, 24, 5, STEEL[0]);
	r(pipe.x + 1, pipe.y - bank - 5, 24, 1, STEEL[1]);
	[LIGHTS.ok, LIGHTS.ok, LIGHTS.busy].forEach((colour, stage) => {
		r(pipe.x + 8 + stage * 4, pipe.y - bank - 4, 2, 2, colour);
	});
}

// Release Island: Berlin, standing on production.

function tvTower(r: Rect, x: number, foot: number) {
	r(x - 6, foot - 4, 12, 5, K);
	r(x - 5, foot - 3, 10, 3, '#999999');
	r(x - 3, foot - 46, 6, 43, K);
	r(x - 2, foot - 46, 4, 43, '#cccccc');
	r(x + 1, foot - 46, 1, 43, '#999999');
	// The ball, with its band of windows.
	const widths = [6, 10, 12, 14, 14, 14, 14, 12, 10, 6];
	widths.forEach((w, row) => {
		r(x - w / 2 - 1, foot - 56 + row, w + 2, 1, K);
	});
	widths.forEach((w, row) => {
		const tone = row === 5 ? '#333366' : row < 3 ? W : row > 6 ? '#999999' : '#cccccc';
		r(x - w / 2, foot - 56 + row, w, 1, tone);
	});
	r(x - 5, foot - 51, 2, 1, LIGHTS.busy);
	r(x + 1, foot - 51, 2, 1, LIGHTS.busy);
	r(x - 2, foot - 62, 4, 6, K);
	r(x - 1, foot - 62, 2, 6, '#cccccc');
	// The antenna, red and white.
	for (let band = 0; band < 5; band++)
		r(x - 1, foot - 77 + band * 3, 2, 3, band % 2 ? W : '#cc0000');
	r(x - 2, foot - 78, 4, 1, K);
}

function gate(s: Scene, gx: number, gz: number) {
	const { r } = s;
	const { x, y: foot } = at(s, gx, gz);
	// Its side, going back: it is a block, not a board.
	for (let back = 1; back <= 5; back++) {
		r(x + 42 + back, foot - 24 - back, 1, 24, K);
		r(x + 41 + back, foot - 23 - back, 1, 22, SAND[2]);
	}
	r(x - 1, foot - 2, 44, 3, K);
	r(x, foot - 2, 42, 2, SAND[1]);
	for (let column = 0; column < 6; column++) {
		const cx = x + 1 + Math.round(column * 7.4);
		r(cx - 1, foot - 18, 5, 16, K);
		r(cx, foot - 18, 3, 15, SAND[0]);
		r(cx + 2, foot - 18, 1, 15, SAND[1]);
	}
	r(x - 2, foot - 24, 46, 7, K);
	r(x - 1, foot - 23, 44, 5, SAND[1]);
	r(x - 1, foot - 23, 44, 1, SAND[0]);
	for (let back = 1; back <= 5; back++)
		r(x - 1 + back, foot - 24 - back, 44, 1, back === 5 ? K : SAND[0]);
	r(x + 11, foot - 33, 24, 6, K);
	r(x + 12, foot - 32, 22, 4, SAND[1]);
	// The chariot on top, gone green.
	const copper = '#339966';
	r(x + 17, foot - 37, 12, 4, K);
	r(x + 18, foot - 36, 10, 3, copper);
	for (const horse of [16, 20, 25, 28]) r(x + horse, foot - 40, 2, 4, copper);
	r(x + 22, foot - 43, 2, 6, copper);
	r(x + 24, foot - 44, 1, 3, copper);
}

function club(s: Scene, gx: number, gz: number) {
	const { r } = s;
	const front = blk(s, gx, gz, 24, 9, 24, DARK);
	for (let slit = 0; slit < 4; slit++)
		r(front.x + 3 + slit * 5, front.y + 3, 2, 11, slit === 2 ? '#cc0000' : '#333333');
	r(front.x + 9, front.y + 17, 6, 7, K);
	r(front.x + 11, front.y + 18, 2, 1, '#ff6699');
}

function queue(s: Scene, gx: number, gz: number, people: number) {
	const coats = ['#ff6699', '#66ffff', '#ffcc00', W, '#cc99ff'];
	for (let person = 0; person < people; person++) {
		const feet = at(s, gx + person * 5, gz);
		s.r(feet.x, feet.y - 7, 3, 7, K);
		s.r(feet.x + 1, feet.y - 5, 1, 4, coats[person % coats.length] ?? W);
		s.r(feet.x + 1, feet.y - 7, 1, 1, SAND[0]);
	}
}

/** The yellow train on its viaduct, along the back. */
function train(s: Scene, gz: number, w: number) {
	const { r } = s;
	const { x, y } = at(s, 0, gz);
	for (let pillar = x + 5; pillar < x + w; pillar += 15) {
		r(pillar - 1, y - 13, 5, 13, K);
		r(pillar, y - 13, 3, 12, '#666666');
	}
	r(x - 1, y - 17, w + 2, 5, K);
	r(x, y - 16, w, 3, '#999999');
	r(x + 12, y - 26, 44, 10, K);
	r(x + 13, y - 25, 42, 8, '#ffcc00');
	for (let window = x + 15; window < x + 53; window += 6) r(window, y - 24, 4, 3, '#333366');
	r(x + 13, y - 19, 42, 1, '#cc9900');
}

/** Pieces of the wall, painted, running off into the distance. */
function wall(s: Scene, gx: number, gz: number) {
	const paint = ['#ff6699', '#66ffff', '#ffcc00', '#66ff33', '#cc99ff'];
	for (let piece = 4; piece >= 0; piece--) {
		const front = blk(s, gx + piece * 7, gz + piece * 2, 7, 2, 12, ['#cccccc', W, '#999999']);
		s.r(front.x + 1, front.y + 2 + (piece % 2) * 2, 5, 5, paint[piece] ?? W);
		s.r(front.x + 2, front.y + 8, 3, 2, paint[(piece + 2) % paint.length] ?? W);
	}
}

/** What the island is for: the big red button. */
function deployButton(s: Scene, gx: number, gz: number) {
	const { r } = s;
	const plinth = blk(s, gx, gz, 16, 5, 4, ['#ffcc00', '#ffcc33', '#cc9900']);
	for (let stripe = 0; stripe < 4; stripe++) r(plinth.x + 1 + stripe * 4, plinth.y, 2, 4, K);
	r(plinth.x + 4, plinth.y - 8, 14, 6, K);
	r(plinth.x + 6, plinth.y - 10, 10, 3, K);
	r(plinth.x + 5, plinth.y - 7, 12, 4, '#cc0000');
	r(plinth.x + 7, plinth.y - 9, 8, 2, '#ff3333');
	r(plinth.x + 8, plinth.y - 8, 3, 1, W);
}

function releaseIsland(s: Scene) {
	const { r, x0, y0 } = s;
	base(s, GROUND.width, GROUND.depth - 2, 3, CONCRETE);
	r(x0 - 1, y0 + 4, 82, 13, K);
	// The foundation is the level's own ground: paving stones.
	for (let unit = 0; unit < 5; unit++) paving(r, x0 + unit * 16, y0 + 2, true, unit + 1);
	r(x0 + 80, y0 + 2, 4, 16, K);
	r(x0 + 80, y0 + 3, 3, 14, '#666666');
	for (let back = 1; back <= GROUND.depth - 2; back++) {
		r(x0 + 84 + back, y0 - back + 4, 1, 15, K);
		r(x0 + 83 + back, y0 - back + 5, 1, 13, '#666666');
	}
	train(s, 27, 82);
	club(s, 0, 13);
	tvTower(r, at(s, 74, 20).x, at(s, 74, 20).y);
	gate(s, 24, 8);
	wall(s, 48, 1);
	queue(s, 26, 3, 3);
	deployButton(s, 3, 0);
}

/** Each place's scene, and where on the map its ground's front left corner is. */
const SCENES: Record<Place['id'], { paint: (s: Scene) => void; x: number; y: number }> = {
	'code-town': { paint: codeTown, x: 38, y: 170 },
	'stack-valley': { paint: stackValley, x: 208, y: 126 },
	'release-island': { paint: releaseIsland, x: 410, y: 172 },
};

/** Where each place's name plate goes: its middle, and its top. */
export const NAME_SPOTS: Record<Place['id'], Spot> = {
	'code-town': { x: 95, y: 84 },
	'stack-valley': { x: 268, y: 14 },
	'release-island': { x: 462, y: 70 },
};

// The map itself.

export const MAP_SIZE = { width: 548, height: 240 } as const;

const SEA = { fill: '#3366cc', wave: '#6699ff' } as const;
/** The sea, for whoever paints round the map. */
export const SEA_COLOUR = SEA.fill;
const GREEN = { shore: '#ffcc99', ground: '#66cc66', mark: '#339933' } as const;
const FIR = { dark: '#006633', light: '#339933', trunk: '#663300' } as const;
const ROAD = '#ffffcc';

/** A rectangle with its corners stepped off. */
function blob(r: Rect, x: number, y: number, width: number, height: number, colour: string) {
	[4, 2, 1, 1].forEach((inset, row) => {
		r(x + inset, y + row, width - inset * 2, 1, colour);
		r(x + inset, y + height - 1 - row, width - inset * 2, 1, colour);
	});
	r(x, y + 4, width, height - 8, colour);
}

/** The mainland, in two parts, and Release Island: x, y, width, height. */
const MAINLAND = [
	[14, 76, 170, 150],
	[150, 8, 190, 206],
] as const;
const ISLAND = [384, 34, 152, 196] as const;

/** Where the pipeline that is the bridge to Release Island runs. */
const BRIDGE = { x: 341, length: 42 } as const;

/** Every few pixels along a road. */
function along(road: readonly Spot[], every: number, each: (x: number, y: number) => void) {
	for (let index = 1; index < road.length; index++) {
		const from = road[index - 1] as Spot;
		const to = road[index] as Spot;
		const span = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
		for (let gone = 0; gone < span; gone += every)
			each(from.x + Math.sign(to.x - from.x) * gone, from.y + Math.sign(to.y - from.y) * gone);
	}
}

/** A fir tree, standing on (x, foot): Release Island is a forest. */
function fir(r: Rect, x: number, foot: number) {
	r(x - 1, foot - 3, 2, 3, FIR.trunk);
	[
		[9, 3],
		[7, 6],
		[5, 9],
		[3, 12],
	].forEach(([width, up], tier) => {
		const w = width as number;
		const y = foot - (up as number) - 2;
		r(x - Math.floor(w / 2) - 1, y, w + 1, 3, FIR.dark);
		r(x - Math.floor(w / 2) - 1, y, 2, 3 - (tier % 2), FIR.light);
	});
	r(x - 1, foot - 16, 1, 2, FIR.dark);
}

/** The lake in front of the city: x, y, width, height. Nothing grows in front of Berlin. */
const LAKE = [398, 210, 126, 17] as const;

/** Where on the island no tree stands: the city, the road in, the lake. */
const CLEARINGS = [
	[400, 138, 140, 58],
	[380, 190, 100, 20],
	[LAKE[0] - 6, LAKE[1] - 4, LAKE[2] + 12, LAKE[3] + 10],
] as const;

/** Not built yet: a striped barrier across the road in. */
function barrier(r: Rect, x: number, y: number) {
	r(x, y - 9, 16, 6, K);
	for (let stripe = 0; stripe < 4; stripe++) r(x + 1 + stripe * 4, y - 8, 2, 4, LIGHTS.busy);
	r(x + 2, y - 3, 2, 3, K);
	r(x + 12, y - 3, 2, 3, K);
}

/**
 * Everything on the map that never changes: the sea, the green mainland, Release Island under
 * its forest with a lake in front of the city, dotted roads, a pipeline as the bridge, and the
 * three places.
 */
export function mapGround(r: Rect) {
	const { width, height } = MAP_SIZE;
	r(0, 0, width, height, SEA.fill);
	for (let y = 6; y < height; y += 11)
		for (let x = (y % 2) * 13 + 4; x < width; x += 26) r(x, y, 5, 1, SEA.wave);
	for (const [x, y, w, h] of MAINLAND) blob(r, x - 3, y - 3, w + 6, h + 6, GREEN.shore);
	for (const [x, y, w, h] of MAINLAND) blob(r, x, y, w, h, GREEN.ground);
	for (const [x, y, w, h] of MAINLAND)
		for (let ty = y + 9; ty < y + h - 6; ty += 13)
			for (let tx = x + 8 + (ty % 3) * 7; tx < x + w - 8; tx += 23) {
				r(tx, ty, 1, 2, GREEN.mark);
				r(tx + 2, ty + 1, 1, 1, GREEN.mark);
			}
	// The island: the same grass, a lake in front of where the city stands, and firs everywhere
	// else, row behind row.
	const [ix, iy, iw, ih] = ISLAND;
	blob(r, ix - 3, iy - 3, iw + 6, ih + 6, GREEN.shore);
	blob(r, ix, iy, iw, ih, GREEN.ground);
	const [lx, ly, lw, lh] = LAKE;
	blob(r, lx - 1, ly - 1, lw + 2, lh + 2, GREEN.mark);
	blob(r, lx, ly, lw, lh, SEA.fill);
	for (let x = lx + 10; x < lx + lw - 10; x += 22)
		r(x, ly + 5 + ((x / 22) % 2) * 5, 5, 1, SEA.wave);
	for (let row = 0, foot = iy + 20; foot < iy + ih - 4; row++, foot += 9)
		for (let x = ix + 8 + (row % 2) * 6; x < ix + iw - 5; x += 12) {
			const cleared = CLEARINGS.some(
				([cx, cy, cw, ch]) => x > cx && x < cx + cw && foot > cy && foot < cy + ch,
			);
			if (!cleared) fir(r, x, foot);
		}
	for (const road of ROADS) along(road, 6, (x, y) => r(x - 1, y - 1, 3, 3, ROAD));
	// The bridge: a pipeline, of course. He walks along the top of it.
	const y = (PLACES[2] as Place).y;
	r(BRIDGE.x, y, BRIDGE.length, 9, K);
	r(BRIDGE.x + 1, y + 1, BRIDGE.length - 2, 7, STEEL[0]);
	r(BRIDGE.x + 1, y + 2, BRIDGE.length - 2, 1, STEEL[1]);
	r(BRIDGE.x + 1, y + 6, BRIDGE.length - 2, 2, STEEL[2]);
	[LIGHTS.ok, LIGHTS.ok, LIGHTS.busy].forEach((colour, stage) => {
		r(BRIDGE.x + 14 + stage * 5, y + 3, 4, 3, K);
		r(BRIDGE.x + 15 + stage * 5, y + 4, 2, 1, colour);
	});
	for (const place of PLACES) {
		const scene = SCENES[place.id];
		scene.paint({ r, x0: scene.x, y0: scene.y });
		r(place.x - 8, place.y - 2, 16, 5, K);
		r(place.x - 7, place.y - 1, 14, 3, ROAD);
		if (!place.level) barrier(r, place.x - 34, place.y);
	}
}

const FLAG = { off: '#999999', on: '#339933' } as const;

/**
 * A small feature flag for the map: grey and low when off, green and at the top of its pole when
 * on, like the big one at the end of a level.
 */
export function smallFlag(r: Rect, x: number, foot: number, on: boolean) {
	r(x, foot - 18, 3, 18, K);
	r(x + 1, foot - 17, 1, 17, '#cccccc');
	const y = on ? foot - 18 : foot - 9;
	r(x + 3, y, 10, 7, K);
	r(x + 3, y + 1, 9, 5, on ? FLAG.on : FLAG.off);
}

/** "The cloud", crossing the map. */
export const mapCloud = cloud;

/** A few stars, for the night the story starts in. */
export function stars(r: Rect, width: number, height: number) {
	for (let star = 0; star < 40; star++)
		r((star * 73) % width, (star * 37) % height, 1, 1, star % 3 ? W : LIGHTS.busy);
}
