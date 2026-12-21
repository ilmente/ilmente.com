import { describe, expect, it } from 'vitest';
import { VIEW } from '../frame';
import { AIR, buildCave, type Cave, cellAt, inRect, type Point, type Rect } from './cave';
import { solidOf, startRace, TURRET } from './race';
import { camera } from './render';
import { gravity, HANDLING, PHYSICS } from './ship';
import { themes } from './themes';
import { tracks } from './tracks';

/** Room the ship needs around its middle, in pixels, at any angle. */
const ROOM = 8;
/** How far away a switch or turret can be and still be worth a shot. */
const SHOT = 150;

const blocked = (cave: Cave, solid: readonly Rect[], x: number, y: number) =>
	cellAt(cave, x, y) !== AIR || solid.some((r) => inRect(r, x, y));

/** Every pixel with at least ROOM pixels of free air around it, flooded from the start. */
function flyable(cave: Cave, solid: readonly Rect[], from: Point): Uint8Array {
	// Away from the start pad: up off a floor pad, down off a ceiling pad.
	const away = cave.pads[0]?.ceiling ? 1 : -1;
	const { width, height } = cave;
	// Distance to the nearest solid pixel, roughly (chamfer, two passes).
	const far = new Uint16Array(width * height);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) far[y * width + x] = blocked(cave, solid, x, y) ? 0 : 999;
	const at = (x: number, y: number) =>
		x < 0 || y < 0 || x >= width || y >= height ? 0 : (far[y * width + x] ?? 0);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const i = y * width + x;
			far[i] = Math.min(
				far[i] ?? 0,
				at(x - 1, y) + 1,
				at(x, y - 1) + 1,
				at(x - 1, y - 1) + 1,
				at(x + 1, y - 1) + 1,
			);
		}
	for (let y = height - 1; y >= 0; y--)
		for (let x = width - 1; x >= 0; x--) {
			const i = y * width + x;
			far[i] = Math.min(
				far[i] ?? 0,
				at(x + 1, y) + 1,
				at(x, y + 1) + 1,
				at(x + 1, y + 1) + 1,
				at(x - 1, y + 1) + 1,
			);
		}
	const reached = new Uint8Array(width * height);
	// Straight off the start pad until there is room.
	let y = Math.round(from.y);
	while (y > 0 && y < height && at(Math.round(from.x), y) < ROOM) y += away;
	const queue = [y * width + Math.round(from.x)];
	while (queue.length > 0) {
		const i = queue.pop() ?? 0;
		if (reached[i]) continue;
		reached[i] = 1;
		const x = i % width;
		const row = (i - x) / width;
		for (const [dx, dy] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
		] as const) {
			const nx = x + dx;
			const ny = row + dy;
			if (at(nx, ny) >= ROOM && !reached[ny * width + nx]) queue.push(ny * width + nx);
		}
	}
	return reached;
}

/** Can something be shot from a place the ship can reach: near enough, with nothing in the way? */
function shootable(cave: Cave, solid: readonly Rect[], reached: Uint8Array, target: Rect): boolean {
	const tx = (target.x0 + target.x1) / 2;
	const ty = (target.y0 + target.y1) / 2;
	const inTheWay = solid.filter((r) => r !== target);
	for (let y = Math.round(ty - SHOT); y <= ty + SHOT; y += 4)
		for (let x = Math.round(tx - SHOT); x <= tx + SHOT; x += 4) {
			if (x < 0 || y < 0 || x >= cave.width || y >= cave.height || !reached[y * cave.width + x])
				continue;
			const steps = Math.ceil(Math.hypot(tx - x, ty - y) / 2);
			if (steps * 2 > SHOT) continue;
			let clear = true;
			for (let s = 1; s < steps && clear; s++) {
				const px = Math.round(x + ((tx - x) * s) / steps);
				const py = Math.round(y + ((ty - y) * s) / steps);
				if (inRect(target, px, py)) break;
				clear = !blocked(cave, inTheWay, px, py);
			}
			if (clear) return true;
		}
	return false;
}

/** The fuel check works on a coarser map: one node for every STEP by STEP pixels. */
const STEP = 8;
/** A careful pilot's speed, and how much more than just staying up they burn, turning and braking. */
const CRUISE = 80;
const WASTE = 1.5;

/** Fuel burnt per pixel flown, roughly: holding the ship up and pushing through the drag. */
const fuelPerPixel = (cave: Cave) =>
	((PHYSICS.burn * (Math.abs(gravity(cave)) + HANDLING.drag * cave.physics.drag * CRUISE)) /
		HANDLING.thrust /
		CRUISE) *
	WASTE;

/** The shortest way, in pixels, to every node from the `from` nodes, each with what it cost so far. */
function distances(free: Uint8Array, width: number, from: ReadonlyMap<number, number>) {
	const far = new Float64Array(free.length).fill(Infinity);
	const queue: number[] = [];
	for (const [node, soFar] of from) {
		far[node] = soFar;
		queue.push(node);
	}
	for (let q = 0; q < queue.length; q++) {
		const node = queue[q] ?? 0;
		const x = node % width;
		for (let dy = -1; dy <= 1; dy++)
			for (let dx = -1; dx <= 1; dx++) {
				const next = node + dy * width + dx;
				if (x + dx < 0 || x + dx >= width || !free[next]) continue;
				const here = (far[node] ?? Infinity) + (dx !== 0 && dy !== 0 ? STEP * Math.SQRT2 : STEP);
				if (here < (far[next] ?? 0)) {
					far[next] = here;
					queue.push(next);
				}
			}
	}
	return far;
}

/**
 * Can the race be finished on the fuel there is? From a pad with a full tank, the ship flies
 * through the next gates the shortest way; whenever a pad is within reach, it may fill up there.
 */
function finishable(cave: Cave, reached: Uint8Array): boolean {
	const width = Math.ceil(cave.width / STEP);
	const free = new Uint8Array(width * Math.ceil(cave.height / STEP));
	const node = (x: number, y: number) => Math.floor(y / STEP) * width + Math.floor(x / STEP);
	for (let y = 0; y < cave.height; y++)
		for (let x = 0; x < cave.width; x++) if (reached[y * cave.width + x]) free[node(x, y)] = 1;

	const tank = PHYSICS.fuel / fuelPerPixel(cave);
	const pads = cave.pads.map((pad) => {
		const x = Math.round((pad.x0 + pad.x1) / 2);
		const out = pad.ceiling ? 1 : -1;
		let k = ROOM;
		while (k < ROOM + 24 && !reached[(pad.y + out * k) * cave.width + x]) k++;
		return node(x, pad.y + out * k);
	});
	const gates = cave.gates.map((gate) => {
		const nodes = new Set<number>();
		const length = Math.hypot(gate.b.x - gate.a.x, gate.b.y - gate.a.y);
		for (let k = 0; k <= length; k++) {
			const x = Math.round(gate.a.x + ((gate.b.x - gate.a.x) * k) / length);
			const y = Math.round(gate.a.y + ((gate.b.y - gate.a.y) * k) / length);
			if (reached[y * cave.width + x]) nodes.add(node(x, y));
		}
		return [...nodes];
	});

	// A state is a full tank on a pad with so many gates passed.
	const seen = new Set([0]);
	const todo = [0];
	while (todo.length > 0) {
		const state = todo.pop() ?? 0;
		const pad = state % pads.length;
		let from = new Map([[pads[pad] ?? 0, 0]]);
		for (let passed = (state - pad) / pads.length; ; passed++) {
			const far = distances(free, width, from);
			pads.forEach((at, p) => {
				const next = passed * pads.length + p;
				if ((far[at] ?? Infinity) <= tank && !seen.has(next)) {
					seen.add(next);
					todo.push(next);
				}
			});
			const through = (gates[passed] ?? []).filter((at) => (far[at] ?? Infinity) <= tank);
			if (through.length === 0) break;
			if (passed === gates.length - 1) return true;
			from = new Map(through.map((at) => [at, far[at] ?? Infinity]));
		}
	}
	return false;
}

/**
 * Something to steer by: wherever the ship can be, at least this share of the screen is rock, so
 * a big open cave never leaves you flying blind (owner, 2026-12-16).
 */
const LANDMARK = 0.02;
/** And nearly everywhere, rock in two quarters of the screen or more: more than one reference. */
const AROUND = 0.9;

/**
 * What the screen shows, wherever the ship can reach (every 16 pixels): the share of it that is
 * rock, and in how many of its four quarters there is some.
 */
function views(
	cave: Cave,
	reached: Uint8Array,
): { share: number; quarters: number; x: number; y: number }[] {
	const { width, height } = cave;
	// Rock counted up to each pixel, so any box is four lookups.
	const sum = new Float64Array((width + 1) * (height + 1));
	for (let y = 0; y < height; y++) {
		let row = 0;
		for (let x = 0; x < width; x++) {
			row += cellAt(cave, x, y) === AIR ? 0 : 1;
			sum[(y + 1) * (width + 1) + x + 1] = (sum[y * (width + 1) + x + 1] ?? 0) + row;
		}
	}
	const rock = (x0: number, y0: number, x1: number, y1: number) =>
		(sum[y1 * (width + 1) + x1] ?? 0) -
		(sum[y0 * (width + 1) + x1] ?? 0) -
		(sum[y1 * (width + 1) + x0] ?? 0) +
		(sum[y0 * (width + 1) + x0] ?? 0);
	const w = VIEW.width;
	const h = VIEW.height;
	const out = [];
	for (let y = 0; y < height; y += 16)
		for (let x = 0; x < width; x += 16) {
			if (!reached[y * width + x]) continue;
			const { x: cx, y: cy } = camera(cave, x, y);
			const quarters = [
				[0, 0],
				[w / 2, 0],
				[0, h / 2],
				[w / 2, h / 2],
			].filter(
				([ox = 0, oy = 0]) => rock(cx + ox, cy + oy, cx + ox + w / 2, cy + oy + h / 2) >= 200,
			).length;
			out.push({ share: rock(cx, cy, cx + w, cy + h) / (w * h), quarters, x, y });
		}
	return out;
}

describe('tracks', () => {
	it('uses every theme, and gives every track its own id', () => {
		expect(new Set(tracks.map((t) => t.map.theme))).toEqual(new Set(Object.keys(themes)));
		expect(new Set(tracks.map((t) => t.id)).size).toBe(tracks.length);
	});

	for (const track of tracks) {
		it(`${track.name}: always has rock in sight to steer by`, () => {
			const cave = buildCave(track.map);
			const seen = views(cave, flyable(cave, [], startRace(cave).ship));
			for (const view of seen)
				expect(view.share, `nothing to steer by at ${view.x},${view.y}`).toBeGreaterThanOrEqual(
					LANDMARK,
				);
			const around = seen.filter((view) => view.quarters >= 2).length / seen.length;
			expect(around, 'rock in two quarters of the screen').toBeGreaterThanOrEqual(AROUND);
		});

		it(`${track.name}: every door opens, every gate, pad and turret can be reached, and the fuel lasts`, () => {
			const cave = buildCave(track.map);
			const race = startRace(cave);
			expect(cave.gates.length).toBeGreaterThanOrEqual(4);
			expect(cave.gates.length).toBeLessThanOrEqual(9);

			// Switches and turrets sit in the air, against the rock.
			for (const thing of [...cave.doors.map((d) => d.button), ...cave.turrets.map((t) => t.body)])
				for (let y = thing.y0; y <= thing.y1; y++)
					for (let x = thing.x0; x <= thing.x1; x++)
						expect(cellAt(cave, x, y), `${x},${y} is in rock`).toBe(AIR);

			// Fly about, shoot every switch in sight, and go again until no more doors open.
			const open = cave.doors.map(() => false);
			let reached = flyable(cave, solidOf(cave, { open }), race.ship);
			for (let changed = true; changed; ) {
				changed = false;
				cave.doors.forEach((door, i) => {
					if (!open[i] && shootable(cave, solidOf(cave, { open }), reached, door.button)) {
						open[i] = true;
						changed = true;
					}
				});
				if (changed) reached = flyable(cave, solidOf(cave, { open }), race.ship);
			}
			expect(open, 'every switch can be shot').toEqual(cave.doors.map(() => true));

			// Every door closes its passage from rock to rock. On loops it is a shortcut: the way round
			// without it is a whole lap longer.
			for (const door of cave.doors) {
				expect(Math.hypot(door.b.x - door.a.x, door.b.y - door.a.y)).toBeGreaterThan(30);
				for (const end of [door.a, door.b]) {
					const [dx, dy] = door.vertical
						? [0, end === door.a ? -1 : 1]
						: [end === door.a ? -1 : 1, 0];
					expect(cellAt(cave, end.x + dx, end.y + dy)).not.toBe(AIR);
				}
			}

			const solid = solidOf(cave, { open });
			cave.turrets.forEach((turret, n) => {
				expect(shootable(cave, solid, reached, turret.body), `turret ${n + 1} can't be shot`).toBe(
					true,
				);
				// A turret only ever shoots at a ship it can see within range: make sure it can see somewhere.
			});
			// No turret can see a pad: landing to refuel, or coming back after a crash, is safe.
			cave.pads.forEach((pad, p) => {
				const spot = { x: (pad.x0 + pad.x1) / 2, y: pad.y + (pad.ceiling ? 8 : -8) };
				cave.turrets.forEach((turret, t) => {
					const { muzzle } = turret;
					const far = Math.hypot(spot.x - muzzle.x, spot.y - muzzle.y);
					let seen = far <= TURRET.range;
					for (let k = 1; k < far / 2 && seen; k++) {
						const x = Math.round(muzzle.x + ((spot.x - muzzle.x) * 2 * k) / far);
						const y = Math.round(muzzle.y + ((spot.y - muzzle.y) * 2 * k) / far);
						if (cellAt(cave, x, y) !== AIR) seen = false;
					}
					expect(seen, `turret ${t + 1} can see pad ${p + 1}`).toBe(false);
				});
			});

			cave.gates.forEach((gate, n) => {
				const length = Math.hypot(gate.b.x - gate.a.x, gate.b.y - gate.a.y);
				expect(length, `gate ${n + 1} is too short`).toBeGreaterThan(30);
				let through = false;
				for (let k = 0; k <= length && !through; k++) {
					const x = Math.round(gate.a.x + ((gate.b.x - gate.a.x) * k) / length);
					const y = Math.round(gate.a.y + ((gate.b.y - gate.a.y) * k) / length);
					through = reached[y * cave.width + x] === 1;
				}
				expect(through, `gate ${n + 1} can't be reached`).toBe(true);
			});
			cave.pads.forEach((pad, n) => {
				const x = Math.round((pad.x0 + pad.x1) / 2);
				let open = false;
				// In front of the pad: above a floor pad, below a ceiling pad.
				const out = pad.ceiling ? 1 : -1;
				for (let k = ROOM; k < ROOM + 24 && !open; k++)
					open = reached[(pad.y + out * k) * cave.width + x] === 1;
				expect(open, `pad ${n + 1} can't be reached`).toBe(true);
			});

			// The fuel lasts: from pad to pad, and from the last stop to the finish.
			expect(finishable(cave, reached), 'runs out of fuel on the way').toBe(true);
		});
	}
});
