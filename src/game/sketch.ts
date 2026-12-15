// Drawing cave maps from shapes instead of typing tiles: rooms, round chambers, winding tunnels,
// and mazes. The same parts a generator can put together later (docs/adr/0009-game-gravity-flyer.md).
import { hash } from './cave';

const ROCK_TILE = '#';
const AIR_TILE = '.';

/** A map of tiles, all rock to begin with; carve air into it, or put rock back. */
export class Sketch {
	readonly width: number;
	readonly height: number;
	private readonly grid: string[][];

	constructor(width: number, height: number) {
		this.width = width;
		this.height = height;
		this.grid = Array.from({ length: height }, () => Array<string>(width).fill(ROCK_TILE));
	}

	private set(x: number, y: number, tile: string) {
		// The outer ring stays rock, so the cave is always closed.
		if (x < 1 || y < 1 || x >= this.width - 1 || y >= this.height - 1) return;
		const row = this.grid[y];
		if (row) row[x] = tile;
	}

	/** Air from corner to corner, both included. */
	room(x0: number, y0: number, x1: number, y1: number, tile = AIR_TILE): this {
		for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
			for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, tile);
		return this;
	}

	/** Rock from corner to corner: pillars, ledges, bumps. */
	rock(x0: number, y0: number, x1: number, y1: number): this {
		return this.room(x0, y0, x1, y1, ROCK_TILE);
	}

	disc(cx: number, cy: number, r: number, tile = AIR_TILE): this {
		for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
			for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
				if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5) this.set(x, y, tile);
		return this;
	}

	/** A round lump of rock: asteroids, islands. */
	boulder(cx: number, cy: number, r: number): this {
		return this.disc(cx, cy, r, ROCK_TILE);
	}

	/**
	 * A triangle of rock: a mountain standing on row `base`, or an icicle hanging from it when
	 * `up` is false. `width` tiles across the base, `height` tiles tall, centred on column `x`.
	 */
	peak(x: number, base: number, width: number, height: number, up = true): this {
		for (let k = 0; k < height; k++) {
			const half = (width / 2) * (1 - k / height);
			const row = up ? base - k : base + k;
			this.rock(Math.round(x - half), row, Math.round(x + half), row);
		}
		return this;
	}

	/** A tunnel through the points, `width` tiles wide. */
	tunnel(points: readonly (readonly [number, number])[], width: number): this {
		for (let i = 1; i < points.length; i++) {
			const [ax, ay] = points[i - 1] ?? [0, 0];
			const [bx, by] = points[i] ?? [0, 0];
			const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
			for (let s = 0; s <= steps; s++)
				this.disc(ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps, width / 2);
		}
		return this;
	}

	/** Copies another sketch's air into this one, moved by (dx, dy): a maze drawn on its own, put in place. */
	paste(other: Sketch, dx: number, dy: number): this {
		other.tiles().forEach((row, y) => {
			[...row].forEach((tile, x) => {
				if (tile === AIR_TILE) this.set(dx + x, dy + y, AIR_TILE);
			});
		});
		return this;
	}

	tiles(): string[] {
		return this.grid.map((row) => row.join(''));
	}
}

export interface Maze {
	/** Cell coordinates from the start cell to the goal, through the maze. */
	route: { x: number; y: number }[];
	/** The tile in the middle of a cell. */
	centre: (x: number, y: number) => { x: number; y: number };
}

/**
 * A maze of `cols`×`rows` cells, each `room` tiles of air with walls of `wall` tiles between.
 * The same seed always gives the same maze; `loops` knocks a few extra walls down, so there is
 * more than one way round.
 */
export function maze(
	sketch: Sketch,
	options: { cols: number; rows: number; room: number; wall: number; seed: number; loops: number },
	start: { x: number; y: number },
	goal: { x: number; y: number },
): Maze {
	const { cols, rows, room, wall, seed, loops } = options;
	const cell = room + wall;
	const left = (x: number) => wall + x * cell;
	const top = (y: number) => wall + y * cell;
	const open = new Set<string>();
	const key = (ax: number, ay: number, bx: number, by: number) =>
		ax < bx || (ax === bx && ay < by) ? `${ax},${ay},${bx},${by}` : `${bx},${by},${ax},${ay}`;
	const dirs = [
		[1, 0],
		[-1, 0],
		[0, 1],
		[0, -1],
	] as const;
	const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows;

	// Carve a spanning tree by walking at random from the start, backing up at dead ends.
	const seen = new Set([`${start.x},${start.y}`]);
	const stack = [start];
	let n = 0;
	while (stack.length > 0) {
		const here = stack[stack.length - 1];
		if (!here) break;
		const next = dirs
			.map(([dx, dy]) => ({ x: here.x + dx, y: here.y + dy }))
			.filter((c) => inside(c.x, c.y) && !seen.has(`${c.x},${c.y}`));
		if (next.length === 0) {
			stack.pop();
			continue;
		}
		const pick = next[Math.floor(hash(seed, n++) * next.length)] ?? next[0];
		if (!pick) break;
		open.add(key(here.x, here.y, pick.x, pick.y));
		seen.add(`${pick.x},${pick.y}`);
		stack.push(pick);
	}
	for (let i = 0; i < loops; i++) {
		const x = Math.floor(hash(seed + 1, i) * (cols - 1));
		const y = Math.floor(hash(seed + 2, i) * rows);
		open.add(key(x, y, x + 1, y));
	}

	for (let y = 0; y < rows; y++)
		for (let x = 0; x < cols; x++) {
			sketch.room(left(x), top(y), left(x) + room - 1, top(y) + room - 1);
			if (open.has(key(x, y, x + 1, y)))
				sketch.room(left(x) + room, top(y), left(x + 1) - 1, top(y) + room - 1);
			if (open.has(key(x, y, x, y + 1)))
				sketch.room(left(x), top(y) + room, left(x) + room - 1, top(y + 1) - 1);
		}

	// The way through: breadth first, so it is the shortest.
	const from = new Map<string, { x: number; y: number } | null>([[`${start.x},${start.y}`, null]]);
	const queue = [start];
	while (queue.length > 0) {
		const here = queue.shift();
		if (!here) break;
		for (const [dx, dy] of dirs) {
			const c = { x: here.x + dx, y: here.y + dy };
			const id = `${c.x},${c.y}`;
			if (!inside(c.x, c.y) || from.has(id) || !open.has(key(here.x, here.y, c.x, c.y))) continue;
			from.set(id, here);
			queue.push(c);
		}
	}
	const route: { x: number; y: number }[] = [];
	for (let c: { x: number; y: number } | null | undefined = goal; c; c = from.get(`${c.x},${c.y}`))
		route.unshift(c);

	return {
		route,
		centre: (x, y) => ({ x: left(x) + Math.floor(room / 2), y: top(y) + Math.floor(room / 2) }),
	};
}
