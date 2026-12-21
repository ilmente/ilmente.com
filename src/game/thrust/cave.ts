// The cave: a coarse map of tiles turned into a pixel mask with rough, rocky edges.
// See docs/adr/0009-game-gravity-flyer.md
import { type Feel, type Theme, type ThemeId, themes } from './themes';

/** Cave pixels: what the ship can fly through, bump into or land on. */
export const AIR = 0;
export const ROCK = 1;
export const PAD = 2;

export interface Point {
	x: number;
	y: number;
}

export interface Gate {
	/** The two beacons, from ceiling to floor or from wall to wall. */
	a: Point;
	b: Point;
	vertical: boolean;
}

export interface Pad {
	/** Left and right ends, and the surface the ship lands on. */
	x0: number;
	x1: number;
	y: number;
	/** Hanging from a ceiling, for caves where gravity pulls up. */
	ceiling: boolean;
}

/** A box of pixels, both corners included. */
export interface Rect {
	x0: number;
	y0: number;
	x1: number;
	y1: number;
}

export const inRect = (r: Rect, x: number, y: number): boolean =>
	x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;

/** A barrier across a passage, open once its switch is shot. */
export interface Door {
	a: Point;
	b: Point;
	vertical: boolean;
	bar: Rect;
	/** The switch: a small target on the rock. */
	button: Rect;
}

/** A gun on the rock that shoots back. */
export interface Turret {
	/** Where its shots come from. */
	muzzle: Point;
	body: Rect;
	/** On a floor, pointing up; or hanging from a ceiling. */
	up: boolean;
}

export interface Cave {
	width: number;
	height: number;
	cells: Uint8Array;
	gates: Gate[];
	pads: Pad[];
	doors: Door[];
	turrets: Turret[];
	theme: Theme;
	/** The theme's physics, or the map's own where it has some. */
	physics: { gravity: number; drag: number; feel: Feel };
	/** No wall anywhere: every side joins the opposite one (a fight's Open map, docs/adr/0019). */
	wraps: boolean;
}

/** Which rock a switch or turret sits on, from the tile it is placed in. */
export type Side = 'floor' | 'ceiling' | 'left' | 'right';

export interface CaveMap {
	/** How it looks and feels (src/game/thrust/themes.ts). */
	theme: ThemeId;
	/** One character per tile: `#` rock, `.` air. */
	tiles: readonly string[];
	tile: number;
	/** Tile coordinates of a point inside each gate, in race order. */
	gates: readonly { x: number; y: number; vertical: boolean }[];
	/** Tile coordinates of each pad: its middle, standing on the floor below. The first is the start. */
	pads: readonly { x: number; y: number; width: number; ceiling?: boolean }[];
	/** Physics for this map only, instead of its theme's: a negative gravity pulls up. */
	physics?: { gravity?: number; drag?: number; feel?: Feel };
	/** Tile coordinates of a point inside each door, like gates, and of its switch. */
	doors?: readonly {
		x: number;
		y: number;
		vertical: boolean;
		button: { x: number; y: number; side: Side };
	}[];
	/** Tile coordinates of each turret, and whether it stands on a floor or hangs from a ceiling. */
	turrets?: readonly { x: number; y: number; side: 'floor' | 'ceiling' }[];
	/** No wall anywhere: every side joins the opposite one. */
	wraps?: boolean;
}

/** How big a map is, and whether its sides join: all that measuring across it needs. */
export type Bounds = Pick<Cave, 'width' | 'height' | 'wraps'>;

/** A whole turn, in radians. */
export const TAU = Math.PI * 2;

/** `n` brought round into 0 to `size`: on a map whose sides join. */
export const around = (n: number, size: number): number => ((n % size) + size) % size;

/** Outside a cave there is rock; outside a map whose sides join, the other side of it. */
export const cellAt = (cave: Cave, x: number, y: number): number => {
	if (cave.wraps)
		return cave.cells[around(y, cave.height) * cave.width + around(x, cave.width)] ?? ROCK;
	if (x < 0 || y < 0 || x >= cave.width || y >= cave.height) return ROCK;
	return cave.cells[y * cave.width + x] ?? ROCK;
};

/**
 * A rate of drift (pixels per pixel the camera moves), nudged so that a pattern `period` pixels
 * long goes round a whole number of times in a map `size` pixels across: crossing a join then
 * doesn't make it jump.
 */
export const turns = (rate: number, period: number, size: number): number =>
	(Math.max(1, Math.round((size * rate) / period)) * period) / size;

/** A point brought back inside a map whose sides join; anywhere else, as it is. */
export const inside = <T extends { x: number; y: number }>(cave: Cave, p: T): T =>
	cave.wraps ? { ...p, x: around(p.x, cave.width), y: around(p.y, cave.height) } : p;

/**
 * From `a` to `b`: on a map whose sides join, the short way round, across a join if that is
 * nearer. Every distance between two things in a fight is measured this way.
 */
export function apart(cave: Bounds, a: Point, b: Point): { dx: number; dy: number } {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	if (!cave.wraps) return { dx, dy };
	const short = (d: number, size: number) => around(d + size / 2, size) - size / 2;
	return { dx: short(dx, cave.width), dy: short(dy, cave.height) };
}

/** Small, repeatable noise: the same map always gets the same rocks. */
export const hash = (x: number, y: number): number => {
	let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * Smooth noise on a grid of `size` pixels: rough rock edges, and the backdrops' clouds and mist.
 * `seed` gives another pattern; `period` (in grid cells) makes it wrap sideways, and `periodY`
 * up and down.
 */
export function valueNoise(
	x: number,
	y: number,
	size: number,
	seed = 0,
	period = 0,
	periodY = 0,
): number {
	const gx = Math.floor(x / size);
	const gy = Math.floor(y / size);
	const fx = x / size - gx;
	const fy = y / size - gy;
	const sx = fx * fx * (3 - 2 * fx);
	const sy = fy * fy * (3 - 2 * fy);
	// The grid's corners round this point, brought round where the noise wraps.
	const x0 = (period ? around(gx, period) : gx) + seed * 977;
	const x1 = (period ? around(gx + 1, period) : gx + 1) + seed * 977;
	const y0 = (periodY ? around(gy, periodY) : gy) + seed * 131;
	const y1 = (periodY ? around(gy + 1, periodY) : gy + 1) + seed * 131;
	const top = hash(x0, y0) * (1 - sx) + hash(x1, y0) * sx;
	const bottom = hash(x0, y1) * (1 - sx) + hash(x1, y1) * sx;
	return top * (1 - sy) + bottom * sy;
}

/**
 * Each pixel blends the four nearest tiles, so square tiles become rounded rock; noise makes the
 * walls wobble and roughens them. A theme with square walls keeps the tiles as they are.
 */
export function buildCave(map: CaveMap): Cave {
	const rows = map.tiles.length;
	const cols = map.tiles[0]?.length ?? 0;
	const width = cols * map.tile;
	const height = rows * map.tile;
	const wraps = map.wraps === true;
	// Every tile as 1 (rock) or 0 (air), with a ring round the map: the tile past each edge is rock,
	// or on a map whose sides join, the tile on the other side. Pixels read from here only.
	const span = cols + 2;
	const solid = new Uint8Array(span * (rows + 2));
	for (let ty = -1; ty <= rows; ty++)
		for (let tx = -1; tx <= cols; tx++) {
			const rock = wraps
				? map.tiles[around(ty, rows)]?.[around(tx, cols)] !== '.'
				: tx < 0 || ty < 0 || tx >= cols || ty >= rows || map.tiles[ty]?.[tx] !== '.';
			solid[(ty + 1) * span + tx + 1] = rock ? 1 : 0;
		}
	const cells = new Uint8Array(width * height);
	// Square walls: every pixel is its tile, no blending, no wobble.
	if (themes[map.theme].walls === 'square') {
		for (let y = 0; y < height; y++) {
			const row = (Math.floor(y / map.tile) + 1) * span + 1;
			for (let x = 0; x < width; x++)
				cells[y * width + x] = solid[row + Math.floor(x / map.tile)] ? ROCK : AIR;
		}
	} else {
		// The walls' wobble: on a map whose sides join, noise that repeats across it each way, so the
		// rock meets itself at the joins.
		const wobble = (size: number) => {
			if (!wraps) return (x: number, y: number) => valueNoise(x, y, size);
			const across = Math.max(1, Math.round(width / size));
			const down = Math.max(1, Math.round(height / size));
			return (x: number, y: number) =>
				valueNoise((x * across) / width, (y * down) / height, 1, 0, across, down);
		};
		const [coarse, middle, fine] = [wobble(28), wobble(8), wobble(3)];
		for (let y = 0; y < height; y++) {
			const v = (y + 0.5) / map.tile - 0.5;
			const ty = Math.floor(v);
			const fy = v - ty;
			const above = (ty + 1) * span + 1;
			const below = above + span;
			for (let x = 0; x < width; x++) {
				const u = (x + 0.5) / map.tile - 0.5;
				const tx = Math.floor(u);
				const fx = u - tx;
				const blend =
					((solid[above + tx] as number) * (1 - fx) + (solid[above + tx + 1] as number) * fx) *
						(1 - fy) +
					((solid[below + tx] as number) * (1 - fx) + (solid[below + tx + 1] as number) * fx) * fy;
				// Only near an edge: open air and deep rock stay clean, the walls wobble.
				const rough =
					blend > 0 && blend < 1
						? (coarse(x, y) - 0.5) * 0.9 + (middle(x, y) - 0.5) * 0.35 + (fine(x, y) - 0.5) * 0.12
						: 0;
				cells[y * width + x] = blend + rough > 0.5 ? ROCK : AIR;
			}
		}
	}
	const cave: Cave = {
		width,
		height,
		cells,
		gates: [],
		pads: [],
		doors: [],
		turrets: [],
		theme: themes[map.theme],
		physics: { ...themes[map.theme].physics, ...map.physics },
		wraps,
	};
	for (const pad of map.pads) cave.pads.push(flattenPad(cave, pad, map.tile));
	for (const gate of map.gates) cave.gates.push(findGate(cave, gate, map.tile));
	for (const door of map.doors ?? []) {
		const { a, b, vertical } = findGate(cave, door, map.tile);
		const bar = vertical
			? { x0: a.x - 1, y0: a.y, x1: a.x + 1, y1: b.y }
			: { x0: a.x, y0: a.y - 1, x1: b.x, y1: a.y + 1 };
		const at = mount(cave, door.button, map.tile);
		const button = {
			floor: { x0: at.x - 2, y0: at.y - 4, x1: at.x + 2, y1: at.y },
			ceiling: { x0: at.x - 2, y0: at.y, x1: at.x + 2, y1: at.y + 4 },
			left: { x0: at.x, y0: at.y - 2, x1: at.x + 4, y1: at.y + 2 },
			right: { x0: at.x - 4, y0: at.y - 2, x1: at.x, y1: at.y + 2 },
		}[door.button.side];
		seat(cave, button, door.button.side);
		cave.doors.push({ a, b, vertical, bar, button });
	}
	for (const turret of map.turrets ?? []) {
		const at = mount(cave, turret, map.tile);
		const up = turret.side === 'floor';
		const body = up
			? { x0: at.x - 3, y0: at.y - 3, x1: at.x + 3, y1: at.y }
			: { x0: at.x - 3, y0: at.y, x1: at.x + 3, y1: at.y + 3 };
		seat(cave, body, turret.side);
		cave.turrets.push({ muzzle: { x: at.x, y: up ? at.y - 3 : at.y + 3 }, body, up });
	}
	return cave;
}

const built = new Map<CaveMap, Cave>();
/** Building a cave takes a moment, so each map is built once, the first time it is needed. */
export const caveOf = (map: CaveMap): Cave => {
	let cave = built.get(map);
	if (!cave) {
		cave = buildCave(map);
		built.set(map, cave);
	}
	return cave;
};

/**
 * Levels the rock under a pad and clears the air in front of it, so landing is fair. A floor pad
 * faces up; a ceiling pad faces down. `y` is the pad's surface: the row the ship touches.
 */
function flattenPad(cave: Cave, pad: CaveMap['pads'][number], tile: number): Pad {
	const ceiling = pad.ceiling === true;
	const dir = ceiling ? -1 : 1;
	const cx = Math.round((pad.x + 0.5) * tile);
	let y = Math.round((pad.y + 0.5) * tile);
	while (y > 0 && y < cave.height && cellAt(cave, cx, y) === AIR) y += dir;
	const half = Math.round((pad.width * tile) / 2);
	const x0 = cx - half;
	const x1 = cx + half - 1;
	for (let x = x0 - 2; x <= x1 + 2; x++) {
		for (let k = -tile; k < 3; k++) {
			const row = y + k * dir;
			if (x < 0 || x >= cave.width || row < 0 || row >= cave.height) continue;
			const onPad = x >= x0 && x <= x1;
			cave.cells[row * cave.width + x] = k < 0 ? AIR : onPad ? PAD : ROCK;
		}
	}
	return { x0, x1, y, ceiling };
}

/** From the middle of a tile, walks to the rock on one side: the last pixel of air before it. */
function mount(cave: Cave, at: { x: number; y: number; side: Side }, tile: number): Point {
	const [dx, dy] = ({ floor: [0, 1], ceiling: [0, -1], left: [-1, 0], right: [1, 0] } as const)[
		at.side
	];
	let x = Math.round((at.x + 0.5) * tile);
	let y = Math.round((at.y + 0.5) * tile);
	while (cellAt(cave, x + dx, y + dy) === AIR) {
		x += dx;
		y += dy;
	}
	return { x, y };
}

/**
 * Rock is rarely flat where a switch or turret goes: clear its box and put two pixels of rock
 * right behind it, so it sits flush.
 */
function seat(cave: Cave, box: Rect, side: Side) {
	const set = (x: number, y: number, cell: number) => {
		if (x >= 0 && y >= 0 && x < cave.width && y < cave.height)
			cave.cells[y * cave.width + x] = cell;
	};
	for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) set(x, y, AIR);
	for (let k = 1; k <= 2; k++) {
		if (side === 'floor' || side === 'ceiling') {
			const y = side === 'floor' ? box.y1 + k : box.y0 - k;
			for (let x = box.x0 - 1; x <= box.x1 + 1; x++) set(x, y, ROCK);
		} else {
			const x = side === 'right' ? box.x1 + k : box.x0 - k;
			for (let y = box.y0 - 1; y <= box.y1 + 1; y++) set(x, y, ROCK);
		}
	}
}

/** From a point in the middle of a passage, walks to the rock on both sides. */
function findGate(cave: Cave, gate: CaveMap['gates'][number], tile: number): Gate {
	const x = Math.round((gate.x + 0.5) * tile);
	const y = Math.round((gate.y + 0.5) * tile);
	const dx = gate.vertical ? 0 : 1;
	const dy = gate.vertical ? 1 : 0;
	const walk = (sign: number): Point => {
		let px = x;
		let py = y;
		while (cellAt(cave, px + dx * sign, py + dy * sign) === AIR) {
			px += dx * sign;
			py += dy * sign;
		}
		return { x: px, y: py };
	};
	return { a: walk(-1), b: walk(1), vertical: gate.vertical };
}

/** Did the line from `p` to `q` cross the gate? */
export function crosses(gate: Gate, p: Point, q: Point): boolean {
	const { a, b } = gate;
	const cross = (o: Point, s: Point, t: Point) =>
		(s.x - o.x) * (t.y - o.y) - (s.y - o.y) * (t.x - o.x);
	const d1 = cross(a, b, p);
	const d2 = cross(a, b, q);
	const d3 = cross(p, q, a);
	const d4 = cross(p, q, b);
	return d1 * d2 < 0 && d3 * d4 <= 0;
}
