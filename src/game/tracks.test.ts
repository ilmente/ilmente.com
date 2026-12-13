import { describe, expect, it } from 'vitest';
import { AIR, buildCave, type Cave, cellAt, inRect, type Point, type Rect } from './cave';
import { solidOf, startRace, TURRET } from './race';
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

describe('tracks', () => {
	it('uses every theme, and gives every track its own id', () => {
		expect(new Set(tracks.map((t) => t.map.theme))).toEqual(new Set(Object.keys(themes)));
		expect(new Set(tracks.map((t) => t.id)).size).toBe(tracks.length);
	});

	for (const track of tracks) {
		it(`${track.name}: every door opens, and every gate, pad and turret can be reached`, () => {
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
				expect(TURRET.range).toBeGreaterThan(ROOM);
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
		});
	}
});
