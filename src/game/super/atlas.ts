// The map's pictures: the sea, the land, and the three places, each a small scene seen from
// the front, above and a little to the left.
// See docs/adr/0018-game-super-ale.md
import {
	disc,
	ENEMY,
	BLACK as K,
	LIGHTS,
	PHONE_FACES,
	POSTGRES,
	type Rect,
	sprite,
	WHITE as W,
} from './art';
import type { Spot } from './level';
import { PLACES, type Place, ROADS } from './map';

const SAND = ['#ffcc99', '#cc9966', '#996633'] as const;
const STEEL = ['#999999', '#cccccc', '#666666'] as const;

/** A block's three faces: front, top, side. */
type Tones = readonly [front: string, top: string, side: string];
const DARK: Tones = ['#666666', '#999999', '#333333'];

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

// Code Town: a green pasture, and level 1's own things standing on the grass. Pipelines, clay
// blocks, a sticky note, trees and a hill with a circuit on it. The easy one.

const PIPE: Tones = ['#339933', '#66cc33', '#006600'];
const CLAY: Tones = ['#cc6633', '#ff9966', '#993300'];

/** A pipeline standing at (gx, gz), `h` tall under its rim, with its three stage lights. */
function pipe(s: Scene, gx: number, gz: number, h: number) {
	blk(s, gx + 1, gz + 1, 10, 5, h, PIPE);
	const rim = blk(s, gx, gz, 12, 6, 4, PIPE, h);
	s.r(rim.x + 1, rim.y, 2, 4, '#66cc33');
	[LIGHTS.ok, LIGHTS.busy, LIGHTS.down].forEach((colour, stage) => {
		s.r(rim.x + 4 + stage * 3, rim.y + 1, 2, 2, colour);
	});
}

/** A round tree standing at (gx, gz). */
function tree(s: Scene, gx: number, gz: number) {
	const { x, y } = at(s, gx, gz);
	s.r(x - 2, y - 9, 5, 10, K);
	s.r(x - 1, y - 9, 3, 9, '#996633');
	s.r(x - 1, y - 9, 1, 9, '#cc9966');
	disc(s.r, x, y - 15, 8, K);
	disc(s.r, x, y - 15, 7, '#339933');
	disc(s.r, x - 2, y - 17, 3, '#66cc33');
	s.r(x + 2, y - 12, 3, 1, '#006600');
}

/** A hill with a gold trace on it, behind everything: level 1's hills are circuit boards. */
function hill(s: Scene, gx: number, gz: number, width: number, height: number) {
	const { x, y } = at(s, gx, gz);
	for (let row = 0; row < height; row++) {
		const part = 1 - row / height;
		const half = Math.round((width / 2) * Math.sqrt(1 - part * part));
		s.r(x - half - 1, y - height + row, half * 2 + 2, 1, K);
	}
	for (let row = 0; row < height; row++) {
		const part = 1 - row / height;
		const half = Math.round((width / 2) * Math.sqrt(1 - part * part));
		s.r(x - half, y - height + row + 1, half * 2, 1, '#339933');
	}
	s.r(x - 8, y - Math.round(height / 2), 14, 1, LIGHTS.busy);
	s.r(x - 8, y - Math.round(height / 2), 1, 6, LIGHTS.busy);
	s.r(x + 5, y - Math.round(height / 2) - 5, 1, 5, LIGHTS.busy);
}

function codeTown(s: Scene) {
	const { r } = s;
	hill(s, 6, 30, 44, 22);
	hill(s, 50, 30, 30, 14);
	tree(s, 40, 24);
	pipe(s, 62, 18, 20);
	// Three clay blocks and a sticky note, in the air as they are in the level.
	for (let block = 0; block < 4; block++) {
		const note = block === 2;
		const front = blk(
			s,
			14 + block * 11,
			12,
			10,
			6,
			10,
			note ? ['#ffcc33', '#ffff99', '#cc9900'] : CLAY,
			20,
		);
		if (note) {
			r(front.x + 2, front.y + 3, 6, 1, K);
			r(front.x + 2, front.y + 6, 4, 1, K);
		} else {
			r(front.x, front.y + 5, 10, 1, '#663300');
			r(front.x + 5, front.y, 1, 5, '#663300');
		}
	}
	sprite(r, ENEMY.python, at(s, 52, 4).x, at(s, 52, 4).y - 16);
	pipe(s, 4, 4, 9);
	tree(s, 80, 8);
}

// Stack Valley: the frontend on the near bank, which is ice; the backend on the far one, which
// is a jungle; lava between them, and a bridge of ice across. Where the infrastructure lives is
// behind all that, on the map itself (`darkLand`).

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

/** A palm standing at (gx, gz), `lift` off the ground: a trunk, and five fronds. */
function palm(s: Scene, gx: number, gz: number, height: number, lift: number) {
	const { x, y } = at(s, gx, gz);
	const foot = y - lift;
	s.r(x - 1, foot - height, 3, height, K);
	s.r(x, foot - height, 1, height, '#996633');
	for (let frond = 0; frond < 5; frond++) {
		const angle = -Math.PI + (frond * Math.PI) / 4;
		for (let out = 0; out < 9; out++) {
			const px = Math.round(x + Math.cos(angle) * out);
			const py = Math.round(foot - height + Math.sin(angle) * out * 0.6 + out * out * 0.06);
			s.r(px, py, 2, 2, frond % 2 ? '#66cc33' : '#339933');
		}
	}
}

function stackValley(s: Scene) {
	const { r } = s;
	// Left of the lava, the frontend, on its snow: a browser, and a phone of each kind.
	browser(s, -14, 23, 28, 24, 0);
	phone(s, -4, 13, PHONE_FACES.android, 0);
	phone(s, -16, 4, PHONE_FACES.ios, 0);
	// Right of it, the backend, in its jungle: the monolith, palms, Kafka over them and Postgres
	// in front.
	palm(s, 68, 26, 30, 0);
	palm(s, 88, 22, 24, 0);
	const stone = blk(s, 68, 14, 13, 6, 26, ['#999999', '#cccccc', '#666666']);
	r(stone.x - 1, stone.y - 1, 15, 3, '#339933');
	r(stone.x + 3, stone.y + 7, 7, 1, '#666666');
	r(stone.x + 3, stone.y + 12, 5, 1, '#666666');
	r(stone.x + 3, stone.y + 17, 7, 1, '#666666');
	palm(s, 86, 6, 20, 0);
	sprite(r, ENEMY.kafka, at(s, 76, 20).x, at(s, 76, 20).y - 50);
	sprite(r, POSTGRES, at(s, 58, 3).x, at(s, 58, 3).y - 14);
}

// Release City: Berlin, standing on production.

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

/** What the city is for: the big red button. */
function mapButton(s: Scene, gx: number, gz: number) {
	const { r } = s;
	const plinth = blk(s, gx, gz, 16, 5, 4, ['#ffcc00', '#ffcc33', '#cc9900']);
	for (let stripe = 0; stripe < 4; stripe++) r(plinth.x + 1 + stripe * 4, plinth.y, 2, 4, K);
	r(plinth.x + 4, plinth.y - 8, 14, 6, K);
	r(plinth.x + 6, plinth.y - 10, 10, 3, K);
	r(plinth.x + 5, plinth.y - 7, 12, 4, '#cc0000');
	r(plinth.x + 7, plinth.y - 9, 8, 2, '#ff3333');
	r(plinth.x + 8, plinth.y - 8, 3, 1, W);
}

function releaseCity(s: Scene) {
	train(s, 27, 82);
	club(s, 0, 13);
	tvTower(s.r, at(s, 74, 20).x, at(s, 74, 20).y);
	gate(s, 24, 8);
	wall(s, 48, 1);
	queue(s, 26, 3, 3);
	mapButton(s, 3, 0);
}

/** Each place's scene, and where on the map its ground's front left corner is. */
const SCENES: Record<Place['id'], { paint: (s: Scene) => void; x: number; y: number }> = {
	'code-town': { paint: codeTown, x: 38, y: 170 },
	'stack-valley': { paint: stackValley, x: 208, y: 126 },
	'release-city': { paint: releaseCity, x: 410, y: 172 },
};

/** Where each place's name plate goes: its middle, and its top. */
export const NAME_SPOTS: Record<Place['id'], Spot> = {
	'code-town': { x: 95, y: 78 },
	// Under its place, on the lava: the dark land is over its head.
	'stack-valley': { x: 262, y: 158 },
	'release-city': { x: 464, y: 40 },
};

// The map itself: painted a pixel at a time, once. The land is seen like everything on it, from
// the front and above: its near edge shows as a cliff.

export const MAP_SIZE = { width: 548, height: 240 } as const;

const SEA = { fill: '#3366cc', wave: '#6699ff', shallow: '#4d80e6', deep: '#264d99' } as const;
/** The sea, for whoever paints round the map. */
export const SEA_COLOUR = SEA.fill;
const LAVA = { fill: '#cc3300', bright: '#ff6600', hot: '#ffcc00', bank: '#1a0d00' } as const;
const ROAD = '#ffffcc';
const STREET = '#9999a6';

/** What the ground is, anywhere on land. */
type Biome = 'grass' | 'snow' | 'jungle' | 'doom' | 'city' | 'park';

/** Each ground: three tones of it, the odd mark on it, its shore, and the cliff under its near edge. */
const GROUNDS: Record<
	Biome,
	{ tones: readonly [string, string, string]; mark: string; shore: string; cliff: string }
> = {
	grass: {
		tones: ['#7fd97f', '#66cc66', '#55bb55'],
		mark: '#339933',
		shore: '#ffcc99',
		cliff: '#996633',
	},
	snow: { tones: [W, '#f2f8ff', '#deecfb'], mark: '#b8d0ec', shore: '#bfe6ff', cliff: '#7cc4f5' },
	jungle: {
		tones: ['#1e6b3a', '#17573a', '#0f4530'],
		mark: '#2f8a3a',
		shore: '#cc9966',
		cliff: '#663300',
	},
	doom: {
		tones: ['#4d2a0d', '#3b1f08', '#2b1505'],
		mark: '#663300',
		shore: '#1a0d00',
		cliff: '#0d0600',
	},
	city: {
		tones: ['#e6dccc', '#d9cfc0', '#ccc0b3'],
		mark: '#b3a696',
		shore: '#999999',
		cliff: '#666666',
	},
	park: {
		tones: ['#7fd97f', '#66cc66', '#55bb55'],
		mark: '#339933',
		shore: '#999999',
		cliff: '#666666',
	},
};

/** A number between 0 and 1 that is always the same for the same spot. */
const hash = (x: number, y: number) => {
	const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
	return value - Math.floor(value);
};

/** The same, but smooth: it changes slowly, over about `scale` pixels. */
function drift(x: number, y: number, scale: number) {
	const gx = Math.floor(x / scale);
	const gy = Math.floor(y / scale);
	const fx = x / scale - gx;
	const fy = y / scale - gy;
	const top = hash(gx, gy) * (1 - fx) + hash(gx + 1, gy) * fx;
	const bottom = hash(gx, gy + 1) * (1 - fx) + hash(gx + 1, gy + 1) * fx;
	return top * (1 - fy) + bottom * fy;
}

/** An ordered dither: sixteen steps between 0 and 1, by where the pixel is. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;
const dither = (x: number, y: number) => ((BAYER[(y & 3) * 4 + (x & 3)] ?? 0) + 0.5) / 16;

/** The mainland and the island, each a few ovals run together: middle, and half its width and height. */
const MAINLAND = [
	[100, 158, 96, 72],
	[258, 118, 104, 106],
	[300, 180, 62, 46],
] as const;
const ISLAND = [
	[464, 140, 76, 86],
	[504, 192, 34, 30],
] as const;

/** Whether a spot is inside a few ovals run together, their edge a little ragged. */
function within(
	ovals: readonly (readonly [number, number, number, number])[],
	x: number,
	y: number,
) {
	const inside = Math.max(
		...ovals.map(([cx, cy, rx, ry]) => 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2),
	);
	return inside + (drift(x, y, 16) - 0.5) * 0.24 > 0;
}

/** Where the lava runs: from the mountain of fire down to the sea, behind Stack Valley's place. */
const RIVER = [
	[298, 56],
	[278, 92],
	[258, 122],
	[250, 146],
	[254, 176],
	[246, 206],
	[244, 232],
] as const;
function riverAt(y: number): number {
	const first = RIVER[0];
	const last = RIVER[RIVER.length - 1] as (typeof RIVER)[number];
	if (y <= first[1]) return first[0];
	if (y >= last[1]) return last[0];
	const next = RIVER.findIndex(([, ry]) => ry > y);
	const [ax, ay] = RIVER[next - 1] as (typeof RIVER)[number];
	const [bx, by] = RIVER[next] as (typeof RIVER)[number];
	return ax + ((bx - ax) * (y - ay)) / (by - ay) + Math.sin(y / 7) * 2;
}

/** Where the grass stops and Stack Valley starts, and how far down the dark land comes. */
const VALLEY = 178;
const DARK_LINE = 80;

/** A small park on the island: x, y, width, height. */
const PARK = [488, 182, 40, 30] as const;

/**
 * What the ground is at a spot on land. The mainland is green round Code Town; past that it is
 * Stack Valley's: the dark land at the top, and under it snow as far as the lava and jungle
 * beyond. Nothing is a straight line: every edge wanders.
 */
function biomeAt(x: number, y: number, island: boolean): Biome {
	if (island) {
		const [px, py, pw, ph] = PARK;
		return x >= px && x < px + pw && y >= py && y < py + ph ? 'park' : 'city';
	}
	const wx = x + (drift(x, y, 26) - 0.5) * 18;
	const wy = y + (drift(x + 91, y + 17, 26) - 0.5) * 18;
	// The grass stops at one line, top to bottom: past it, the dark land and the snow share it.
	if (wx < VALLEY) return 'grass';
	if (wy < DARK_LINE) return 'doom';
	return wx < riverAt(wy) + 5 ? 'snow' : 'jungle';
}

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

/** Whether a spot is on a road, or near enough that nothing should stand there. */
const onRoad = (x: number, y: number, room = 9) =>
	ROADS.some((road) =>
		road.slice(1).some((to, index) => {
			const from = road[index] as Spot;
			const inX = x >= Math.min(from.x, to.x) - room && x <= Math.max(from.x, to.x) + room;
			const inY = y >= Math.min(from.y, to.y) - room && y <= Math.max(from.y, to.y) + room;
			return inX && inY;
		}),
	);

/** A mountain: a lit face, a shaded one, ragged sides, and (`cap`) snow or fire on top. */
function mountain(
	r: Rect,
	cx: number,
	foot: number,
	width: number,
	height: number,
	tones: { lit: string; shade: string; cap: string },
) {
	for (const outline of [true, false])
		for (let row = 0; row < height; row++) {
			const ragged = Math.round((hash(cx + row, foot) - 0.5) * 3 * (row / height));
			const half = Math.max(1, Math.round(((row + 1) / height) * (width / 2)) + ragged);
			const ridge = cx + Math.round((hash(cx, foot + Math.floor(row / 4)) - 0.5) * 4);
			const y = foot - height + row;
			if (outline) {
				r(cx - half - 1, y - 1, half * 2 + 2, 3, K);
				continue;
			}
			r(cx - half, y, ridge - (cx - half), 1, tones.lit);
			r(ridge, y, cx + half - ridge, 1, tones.shade);
			if (row < height * 0.28 || (row < height * 0.4 && (cx + row) % 3 === 0))
				r(cx - half, y, half * 2, 1, tones.cap);
		}
}

/** A building in the city: a block in one of a few colours, windows lit, something on its roof. */
const PAINTS: readonly Tones[] = [
	['#cc6666', '#e69999', '#993333'],
	['#e6b366', '#ffd999', '#b3803a'],
	['#66a3cc', '#99ccee', '#3a7399'],
	['#9966cc', '#c299e6', '#663399'],
	['#66b38c', '#99d9b8', '#3a8060'],
	['#d9d9d9', W, '#999999'],
	['#4d1a66', '#804d99', '#26004d'],
];
function building(r: Rect, x: number, foot: number, seed: number) {
	const width = 9 + (seed % 4);
	const height = 10 + ((seed * 7) % 16);
	const tones = PAINTS[seed % PAINTS.length] as Tones;
	const front = blk({ r, x0: x, y0: foot }, 0, 0, width, 4, height, tones);
	for (let wy = front.y + 3; wy < foot - 4; wy += 4)
		for (let wx = front.x + 2; wx < front.x + width - 2; wx += 3)
			r(wx, wy, 1, 2, (wx * 7 + wy * 3 + seed) % 5 < 3 ? LIGHTS.busy : '#333366');
	r(front.x + Math.floor(width / 2) - 1, foot - 4, 3, 4, K);
	if (seed % 3 === 0) r(front.x + 3, front.y - 7, 1, 5, K);
}

/** Smoke: a few grey puffs, going up and to the right. */
function smoke(r: Rect, x: number, y: number, puffs: number) {
	for (let puff = 0; puff < puffs; puff++) {
		const size = 3 + puff;
		disc(r, x + puff * 7, y - puff * 6, size, '#4d4d4d');
		disc(r, x + puff * 7 - 1, y - puff * 6 - 1, size - 1, '#808080');
		disc(r, x + puff * 7 - 2, y - puff * 6 - 2, Math.max(size - 3, 1), '#b3b3b3');
	}
}

/**
 * The tower in the dark land, where the infrastructure lives: two horns, and between them a
 * great eye of flame. What looks out of the eye is Kubernetes. Our own drawing of an old kind of
 * place, a dark lord's land: nobody's in particular.
 */
function darkTower(r: Rect, x: number, foot: number) {
	const rock = { front: '#3b1f08', lit: '#663300', dark: '#1a0d00' };
	r(x - 11, foot - 9, 22, 9, K);
	r(x - 10, foot - 8, 20, 8, rock.front);
	r(x - 10, foot - 8, 20, 1, rock.lit);
	r(x - 8, foot - 32, 16, 24, K);
	r(x - 7, foot - 31, 14, 23, rock.front);
	r(x - 7, foot - 31, 3, 23, rock.lit);
	r(x + 4, foot - 31, 3, 23, rock.dark);
	for (let slit = 0; slit < 3; slit++) r(x - 1, foot - 26 + slit * 7, 2, 3, LAVA.bright);
	for (const side of [-1, 1]) {
		r(x + side * 10 - 2, foot - 54, 4, 24, K);
		r(x + side * 10 - 1, foot - 53, 2, 22, side < 0 ? rock.lit : rock.dark);
		r(x + side * 7 - 2, foot - 36, 4, 6, K);
	}
	const eye = { x, y: foot - 44 };
	for (const [colour, grow] of [
		[K, 1],
		[LAVA.fill, 0],
	] as const)
		[6, 10, 13, 15, 16, 17, 17, 16, 15, 13, 10, 6].forEach((half, row) => {
			r(eye.x - half - grow, eye.y - 6 + row - grow, (half + grow) * 2, 1 + grow * 2, colour);
		});
	[3, 7, 10, 12, 13, 13, 12, 10, 7, 3].forEach((half, row) => {
		r(eye.x - half, eye.y - 5 + row, half * 2, 1, row % 2 ? LAVA.bright : LAVA.hot);
	});
	sprite(r, ENEMY.k8s, eye.x - 8, eye.y - 8);
	for (const [dx, tall] of [
		[-9, 4],
		[-3, 6],
		[4, 5],
		[10, 3],
	] as const)
		r(eye.x + dx, eye.y - 7 - tall, 2, tall, LAVA.bright);
}

/** The wall across the way into the dark land, a tower at each end, and its gate. */
function darkGate(r: Rect, x: number, foot: number, width: number) {
	const wall = blk({ r, x0: x, y0: foot }, 0, 0, width, 4, 12, ['#3b1f08', '#663300', '#1a0d00']);
	for (let tooth = 0; tooth < width; tooth += 5) r(wall.x + tooth, wall.y - 3, 3, 3, K);
	for (const end of [-3, width - 5]) {
		const tower = blk({ r, x0: x + end, y0: foot }, 0, 0, 8, 4, 20, [
			'#2b1505',
			'#4d2a0d',
			'#0d0600',
		]);
		r(tower.x + 3, tower.y + 5, 2, 3, LAVA.bright);
	}
	const middle = wall.x + Math.round(width / 2);
	r(middle - 5, foot - 10, 10, 10, K);
	r(middle - 4, foot - 9, 8, 9, LAVA.fill);
	for (let bar = 0; bar < 4; bar++) r(middle - 4 + bar * 2, foot - 9, 1, 9, K);
}

/** A pipeline lying across the sea, to the city. */
function pipeAcross(r: Rect, x: number, y: number, length: number) {
	r(x, y, length, 9, K);
	r(x + 1, y + 1, length - 2, 7, STEEL[0]);
	r(x + 1, y + 2, length - 2, 1, STEEL[1]);
	r(x + 1, y + 6, length - 2, 2, STEEL[2]);
	const middle = x + Math.round(length / 2) - 7;
	[LIGHTS.ok, LIGHTS.ok, LIGHTS.busy].forEach((colour, stage) => {
		r(middle + stage * 5, y + 3, 4, 3, K);
		r(middle + 1 + stage * 5, y + 4, 2, 1, colour);
	});
}

/**
 * A bridge of ice, from the snow across the lava: a deck of blocks with a white top, rails on posts
 * along its back, and icicles under it. `y` is the top of the deck.
 */
function iceBridge(r: Rect, x: number, y: number, length: number) {
	const ICE = { lit: W, face: '#bfe6ff', shade: '#7cc4f5', deep: '#4d9fd9' } as const;
	// The rail along its back, on posts.
	r(x + 1, y - 6, length - 2, 3, K);
	r(x + 2, y - 5, length - 4, 1, ICE.lit);
	for (let post = x + 2; post < x + length - 2; post += 8) {
		r(post - 1, y - 6, 4, 7, K);
		r(post, y - 5, 2, 5, ICE.face);
	}
	// The deck.
	r(x, y, length, 7, K);
	r(x + 1, y + 1, length - 2, 5, ICE.face);
	r(x + 1, y + 1, length - 2, 1, ICE.lit);
	r(x + 1, y + 5, length - 2, 1, ICE.shade);
	for (let joint = x + 6; joint < x + length - 2; joint += 6) r(joint, y + 2, 1, 3, ICE.shade);
	// Icicles, longer and shorter.
	for (let drip = x + 3; drip < x + length - 2; drip += 4) {
		const long = (drip - x) % 8 === 3 ? 4 : 2;
		r(drip - 1, y + 7, 3, long, K);
		r(drip, y + 7, 1, long - 1, ICE.deep);
	}
}

/** Where on the map nothing is scattered: each place's own scene, and the dark land's landmarks. */
const KEPT_CLEAR = [
	[34, 118, 126, 60],
	[190, 86, 142, 56],
	[406, 104, 132, 74],
	[206, 6, 60, 66],
	[266, 20, 70, 56],
	[176, 54, 48, 26],
] as const;

/**
 * Everything on the map that never changes. The sea, shallow by the shore. The mainland and the
 * island, their edges ragged and their near edges cliffs. The ground: green round Code Town;
 * snow, a river of lava and jungle in Stack Valley, the dark land over them; the island built
 * over, with a park. Then the roads, and everything that stands on the land, far things first:
 * trees and pipelines, mountains, palms, the tower and its gate, a city of many colours, and
 * the three places themselves, flat on the ground like the rest.
 */
export function mapGround(r: Rect) {
	const { width, height } = MAP_SIZE;
	// What is where: 0 sea, 1 mainland, 2 the island.
	const land = new Uint8Array(width * height);
	const biomes: (Biome | null)[] = new Array(width * height).fill(null);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const here = within(MAINLAND, x, y) ? 1 : within(ISLAND, x, y) ? 2 : 0;
			land[y * width + x] = here;
			if (!here) continue;
			// Looked up a little to one side, by the dither: where two grounds meet, they mingle.
			const dx = Math.round((dither(x, y) - 0.5) * 10);
			const dy = Math.round((dither(x + 2, y + 1) - 0.5) * 10);
			biomes[y * width + x] = biomeAt(x + dx, y + dy, here === 2);
		}
	const landAt = (x: number, y: number) =>
		x < 0 || y < 0 || x >= width || y >= height ? 0 : (land[y * width + x] ?? 0);
	const biomeOf = (x: number, y: number) => biomes[y * width + x] ?? null;
	const colourAt = (x: number, y: number): string => {
		const ground = biomeOf(x, y);
		if (ground) {
			const { tones, mark, shore } = GROUNDS[ground];
			const edge = [
				[2, 0],
				[-2, 0],
				[0, 2],
				[0, -2],
			].some(([dx, dy]) => !landAt(x + (dx as number), y + (dy as number)));
			if (edge) return shore;
			// The city is laid out in streets.
			if (ground === 'city' && (y % 24 < 2 || (x + 6) % 30 < 2)) return STREET;
			if (hash(x, y) < 0.012) return mark;
			const patch = drift(x + 300, y + 300, 11);
			return patch > 0.68 ? tones[0] : patch < 0.34 ? tones[2] : tones[1];
		}
		// The sea: a cliff under the land's near edge, then a shadow, then shallows, then waves.
		for (let up = 1; up <= 6; up++) {
			const over = biomeOf(x, y - up);
			if (y - up < 0 || !over) continue;
			return up === 6 ? SEA.deep : GROUNDS[over].cliff;
		}
		const near = [
			[7, 0],
			[-7, 0],
			[0, 7],
			[0, -7],
			[5, 5],
			[-5, 5],
			[5, -5],
			[-5, -5],
		].some(([dx, dy]) => landAt(x + (dx as number), y + (dy as number)));
		if (near && dither(x, y) > 0.3) return SEA.shallow;
		return y % 11 === 6 && (x + (y % 2) * 13) % 26 < 5 ? SEA.wave : SEA.fill;
	};
	// A row at a time, each run of one colour as one rectangle.
	for (let y = 0; y < height; y++) {
		let from = 0;
		let colour = colourAt(0, y);
		for (let x = 1; x <= width; x++) {
			const next = x < width ? colourAt(x, y) : '';
			if (next === colour) continue;
			r(from, y, x - from, 1, colour);
			from = x;
			colour = next;
		}
	}
	// The lava: scorched banks, a bright middle, and it runs on into the sea a little way.
	for (let y = 50; y < height; y++) {
		const x = Math.round(riverAt(y));
		if (!landAt(x, y) && !landAt(x, y - 4)) continue;
		const wide = 9 + Math.round(Math.sin(y / 11) * 2);
		r(x - 2, y, wide + 4, 1, LAVA.bank);
		r(x, y, wide, 1, LAVA.fill);
		r(x + 2, y, wide - 4, 1, LAVA.bright);
		if (y % 5 === 0) r(x + 3 + (y % 3), y, 3, 1, LAVA.hot);
	}
	for (const [x, y, w] of [
		[184, 40, 10],
		[250, 70, 12],
		[330, 72, 9],
		[218, 76, 7],
		[346, 50, 8],
	] as const) {
		r(x - 1, y - 1, w + 2, 5, LAVA.bank);
		r(x, y, w, 3, LAVA.fill);
		r(x + 1, y + 1, w - 2, 1, LAVA.hot);
	}
	for (const road of ROADS)
		along(road, 6, (x, y) => {
			r(x - 1, y, 4, 3, '#806040');
			r(x - 1, y - 1, 3, 3, ROAD);
		});
	// A bridge of ice over the lava, under Stack Valley's place; and a pipeline over the sea, from
	// where the mainland stops to where the island starts.
	const stack = PLACES[1] as Place;
	iceBridge(r, stack.x - 18, stack.y - 2, 38);
	const city = PLACES[2] as Place;
	let shore = 330;
	while (shore < city.x && landAt(shore, city.y)) shore++;
	let quay = shore;
	while (quay < city.x && !landAt(quay, city.y)) quay++;
	pipeAcross(r, shore - 3, city.y, quay - shore + 6);

	// Everything that stands on the land, far things first, so that near ones stand in front.
	const things: { foot: number; paint: () => void }[] = [];
	const stand = (foot: number, paint: () => void) => things.push({ foot, paint });
	// Nothing stands in a scene, on a road, or in front of where he stands at a place: behind it,
	// yes.
	const clear = (x: number, y: number) =>
		!onRoad(x, y) &&
		!KEPT_CLEAR.some(
			([cx, cy, cw, ch]) => x > cx - 6 && x < cx + cw + 6 && y > cy && y < cy + ch + 8,
		) &&
		!PLACES.some((place) => Math.abs(x - place.x) < 22 && y > place.y - 6 && y < place.y + 40);
	for (let gy = 16; gy < height - 6; gy += 11)
		for (let gx = 10; gx < width - 8; gx += 12) {
			const x = gx + Math.round((hash(gx, gy) - 0.5) * 8);
			const y = gy + Math.round((hash(gy, gx) - 0.5) * 6);
			const ground = biomeOf(x, y);
			// Standing well inside the land, on its own ground, and in nobody's way.
			if (!ground || !landAt(x - 7, y) || !landAt(x + 7, y) || !landAt(x, y + 3)) continue;
			if (!clear(x, y) || Math.abs(x - riverAt(y) - 5) < 14) continue;
			const dice = hash(x + 7, y + 3);
			const seed = Math.floor(dice * 1000);
			if (ground === 'grass') {
				// More trees along the top of it than anywhere else.
				if (dice < (y < 132 ? 0.62 : 0.3)) stand(y, () => tree({ r, x0: x, y0: y }, 0, 0));
				else if (dice < 0.38) stand(y, () => pipe({ r, x0: x - 6, y0: y }, 0, 0, 7 + (seed % 5)));
				else if (dice < 0.44) stand(y, () => hill({ r, x0: x, y0: y }, 0, 0, 26, 11));
			} else if (ground === 'snow') {
				if (dice < 0.5)
					stand(y, () =>
						mountain(r, x, y, 15 + (seed % 9), 12 + (seed % 9), {
							lit: '#e6dcff',
							shade: '#b9a9ee',
							cap: W,
						}),
					);
			} else if (ground === 'jungle') {
				if (dice < 0.8) stand(y, () => palm({ r, x0: x, y0: y }, 0, 0, 12 + (seed % 9), 0));
			} else if (ground === 'doom') {
				if (dice < 0.6)
					stand(y, () =>
						mountain(r, x, y, 16 + (seed % 12), 13 + (seed % 12), {
							lit: '#5c3311',
							shade: '#1a0d00',
							cap: seed % 4 === 0 ? LAVA.fill : '#1a0d00',
						}),
					);
			} else if (ground === 'city') {
				// The city is built up behind where he stands, and open in front of it.
				if (y < city.y - 12 && dice < 0.9) stand(y, () => building(r, x - 5, y, seed));
			} else if (dice < 0.6) stand(y, () => tree({ r, x0: x, y0: y }, 0, 0));
		}
	// The dark land's own: the mountain of fire, the tower, the wall and its gate.
	stand(72, () =>
		mountain(r, 300, 72, 60, 48, { lit: '#663300', shade: '#3b1f08', cap: LAVA.bright }),
	);
	stand(73, () => {
		r(295, 25, 10, 3, LAVA.hot);
		for (let y = 28; y < 60; y++) {
			const x = 298 + Math.round(Math.sin(y / 5) * 2);
			r(x, y, 4, 1, LAVA.fill);
			r(x + 1, y, 2, 1, LAVA.bright);
		}
	});
	stand(68, () => darkTower(r, 236, 68));
	stand(80, () => darkGate(r, 184, 80, 32));
	for (const place of PLACES) {
		const scene = SCENES[place.id];
		stand(scene.y, () => scene.paint({ r, x0: scene.x, y0: scene.y }));
	}
	things.sort((a, b) => a.foot - b.foot);
	for (const thing of things) thing.paint();
	smoke(r, 304, 18, 3);
	smoke(r, 250, 16, 2);
	// Where he stands at each place, over everything: a pad with a rim, to be seen from anywhere.
	for (const place of PLACES) {
		r(place.x - 9, place.y - 3, 18, 8, K);
		r(place.x - 11, place.y - 1, 22, 4, K);
		r(place.x - 8, place.y - 2, 16, 5, '#ffcc00');
		r(place.x - 10, place.y, 20, 2, '#ffcc00');
		r(place.x - 7, place.y - 2, 14, 3, W);
		r(place.x - 8, place.y + 3, 16, 1, '#cc9900');
	}
}

/**
 * A small checkbox on a post, for the map: empty while the thing there is still to fix, ticked
 * green once it is.
 */
export function smallCheck(r: Rect, x: number, foot: number, on: boolean) {
	r(x + 4, foot - 8, 3, 8, K);
	r(x + 5, foot - 7, 1, 7, '#cccccc');
	r(x, foot - 19, 11, 11, K);
	r(x + 1, foot - 18, 9, 9, W);
	if (!on) return;
	const green = '#339933';
	r(x + 2, foot - 14, 2, 2, green);
	r(x + 3, foot - 13, 2, 2, green);
	r(x + 4, foot - 12, 2, 2, green);
	r(x + 5, foot - 13, 2, 2, green);
	r(x + 6, foot - 15, 2, 3, green);
	r(x + 7, foot - 17, 2, 3, green);
}

/** A few stars, for the night the story starts in. */
export function stars(r: Rect, width: number, height: number) {
	for (let star = 0; star < 40; star++)
		r((star * 73) % width, (star * 37) % height, 1, 1, star % 3 ? W : LIGHTS.busy);
}
