// The ten hand-made tracks, one per theme, from a warm-up to pro. Finishing one unlocks the next.
// See docs/adr/0009-game-gravity-flyer.md
import { copy } from '../content/copy';
import type { CaveMap, Side } from './cave';
import { maze, Sketch } from './sketch';

/**
 * - warm-up: wide and forgiving, to learn pushing and landing;
 * - twisty: tight turns and narrow tunnels, about control;
 * - fast: open spaces and long straights, about speed (and good for dogfights later);
 * - pro: long, tight and everything at once.
 */
export type TrackKind = 'warm-up' | 'twisty' | 'fast' | 'pro';

export interface Track {
	id: string;
	name: string;
	kind: TrackKind;
	map: CaveMap;
}

const v = (x: number, y: number) => ({ x, y, vertical: true });
const h = (x: number, y: number) => ({ x, y, vertical: false });
const pad = (x: number, y: number, width = 4) => ({ x, y, width });
/** A door across a passage (like a gate), and the switch that opens it, on the rock to one side. */
const door = (
	gate: { x: number; y: number; vertical: boolean },
	button: { x: number; y: number; side: Side },
) => ({ ...gate, button });
const on = (x: number, y: number, side: Side) => ({ x, y, side });
const turret = (x: number, y: number, side: 'floor' | 'ceiling') => ({ x, y, side });

/** The first cave: right through gate 1, up the right shaft (2), left along the top (3), down the left (4). */
const firstDate: CaveMap = {
	theme: 'bedrock',
	tile: 16,
	tiles: [
		'################################################',
		'################################################',
		'###...........###.........##..............######',
		'###.......................##..............######',
		'###.......................................######',
		'###.......................................######',
		'###.......................................######',
		'###........##.............................######',
		'###......#########################.......#######',
		'###......#########################.......#######',
		'###......#######################.............###',
		'###......#######################.............###',
		'###......#######################.............###',
		'###......###################.................###',
		'###......###################.................###',
		'###......###################.................###',
		'###......###################.................###',
		'###......###################.................###',
		'###......###################.....######......###',
		'###..........##....#########.....######......###',
		'###..........##....#########.....######......###',
		'###..........##....#########.....######......###',
		'###................#########.....######......###',
		'###................#########.................###',
		'###................#########.................###',
		'###................#########.................###',
		'###......................##..................###',
		'###..........................................###',
		'###..........................................###',
		'###..........................................###',
		'###..........................................###',
		'###.........................##...............###',
		'###.........................##...............###',
		'###................###########...............###',
		'################################################',
		'################################################',
	],
	gates: [v(22, 29), h(37, 9), v(20, 4), h(5, 13)],
	pads: [pad(11, 32), pad(40, 32)],
};

/**
 * Floaty water around a reef: the same loop as the first cave, but slow and forgiving. Each gate
 * sits in a squeeze: over the stub, past a ledge, under the boulder, past the other ledge.
 */
const takingItSlow: CaveMap = {
	theme: 'theDeep',
	tile: 16,
	tiles: new Sketch(56, 36)
		.room(3, 3, 52, 32)
		.rock(16, 12, 40, 23)
		.boulder(16, 17, 4)
		.boulder(40, 17, 4)
		.rock(27, 29, 29, 32)
		.boulder(28, 3, 3)
		.rock(50, 17, 52, 18)
		.rock(3, 17, 6, 18)
		.tiles(),
	gates: [v(28, 26), h(47, 17), v(28, 9), h(9, 17)],
	// The second pad is on top of the reef, half way round: water is thick, so the tank needs it.
	pads: [pad(7, 31), pad(38, 11)],
	// The first door: its switch hangs above the start, a straight shot up.
	doors: [door(v(18, 28), on(13, 25, 'ceiling'))],
	// The first turret: on the floor at the end of the first straight, in plain sight.
	turrets: [turret(47, 31, 'floor')],
};

/** A big open loop round the asteroids, in low gravity: build up speed and keep it. */
const longDistance: CaveMap = {
	theme: 'deepSpace',
	tile: 16,
	tiles: new Sketch(80, 50)
		.room(3, 3, 76, 46)
		.boulder(20, 14, 5)
		.boulder(60, 14, 6)
		.boulder(40, 24, 6)
		.boulder(18, 35, 5)
		.boulder(62, 35, 5)
		.tiles(),
	gates: [h(72, 35), h(72, 14), v(40, 10), h(9, 14), h(8, 35), v(40, 38)],
	pads: [pad(54, 45), pad(26, 45)],
	turrets: [
		turret(43, 45, 'floor'),
		turret(66, 45, 'floor'),
		turret(44, 30, 'ceiling'),
		turret(60, 7, 'floor'),
		turret(20, 20, 'ceiling'),
	],
};

/**
 * Four icy corridors stacked up, joined at alternate ends, with bumps to slide round. Too long for
 * one tank: the second pad is half way, before the climb out of the second corridor.
 */
const coldFeet: CaveMap = {
	theme: 'permafrost',
	tile: 16,
	tiles: new Sketch(64, 44)
		.room(3, 5, 60, 9)
		.room(3, 15, 60, 19)
		.room(3, 25, 60, 29)
		.room(3, 35, 60, 39)
		.room(54, 25, 60, 39)
		.room(3, 15, 9, 29)
		.room(54, 5, 60, 19)
		.rock(18, 38, 19, 39)
		.rock(32, 35, 33, 36)
		.rock(46, 38, 47, 39)
		.rock(14, 25, 15, 26)
		.rock(28, 28, 29, 29)
		.rock(40, 25, 41, 26)
		.rock(20, 18, 21, 19)
		.rock(34, 15, 35, 16)
		.rock(46, 18, 47, 19)
		.rock(20, 5, 21, 6)
		.rock(32, 8, 33, 9)
		.rock(44, 5, 45, 6)
		.tiles(),
	gates: [v(26, 37), h(57, 32), v(34, 27), h(6, 22), v(40, 17), h(57, 12), v(10, 7)],
	pads: [pad(6, 38, 3), pad(6, 28, 3)],
	doors: [door(v(50, 27), on(53, 26, 'ceiling'))],
	turrets: [turret(28, 18, 'floor'), turret(26, 8, 'floor')],
};

/**
 * A desktop full of tiled windows: round them through the gaps, with a dialog box in the way at
 * every turn. Too long for one tank: the second pad is on the top right window, half way.
 */
const openRelationship: CaveMap = {
	theme: 'doors',
	tile: 16,
	tiles: new Sketch(90, 51)
		.room(3, 3, 86, 47)
		// Nine windows, three by three.
		.rock(9, 9, 28, 15)
		.rock(35, 9, 54, 15)
		.rock(61, 9, 80, 15)
		.rock(9, 22, 28, 28)
		.rock(35, 22, 54, 28)
		.rock(61, 22, 80, 28)
		.rock(9, 35, 28, 41)
		.rock(35, 35, 54, 41)
		.rock(61, 35, 80, 41)
		// Dialog boxes in the gaps, in race order.
		.rock(16, 46, 17, 47)
		.rock(29, 37, 30, 38)
		.rock(38, 29, 39, 30)
		.rock(59, 25, 60, 26)
		.rock(66, 20, 67, 21)
		.rock(81, 11, 82, 12)
		.rock(64, 3, 65, 4)
		.rock(40, 3, 41, 4)
		.rock(22, 7, 23, 8)
		.rock(3, 11, 4, 12)
		.rock(13, 16, 14, 17)
		.rock(33, 25, 34, 26)
		.tiles(),
	gates: [h(32, 38), v(44, 31), h(56, 25), h(84, 12), v(22, 5), h(6, 12), v(18, 18), h(30, 25)],
	pads: [pad(6, 46), pad(72, 8)],
	turrets: [
		turret(25, 42, 'ceiling'),
		turret(50, 34, 'floor'),
		turret(72, 16, 'ceiling'),
		turret(48, 8, 'floor'),
		turret(5, 3, 'ceiling'),
		turret(24, 20, 'floor'),
	],
};

/** Up, down, up, down: a zigzag of steep tunnels. */
const mixedSignals: CaveMap = {
	theme: 'nightShift',
	tile: 16,
	tiles: new Sketch(64, 38)
		.room(3, 27, 10, 34)
		.tunnel(
			[
				[6, 31],
				[15, 8],
				[25, 31],
				[35, 8],
				[45, 31],
				[55, 8],
				[60, 8],
			],
			4,
		)
		.room(55, 4, 61, 11)
		.tiles(),
	gates: [h(10, 19), h(20, 19), h(30, 19), h(40, 19), h(50, 19), v(58, 7)],
	pads: [pad(6, 33, 3), pad(45, 32, 3)],
	// A door on the way down the fourth slope; its switch is in the peak above it.
	doors: [door(h(38, 16), on(35, 9, 'ceiling'))],
	turrets: [turret(25, 32, 'floor')],
};

/** A long, hot tunnel out and back, weaving between pillars, a little heavier than usual. */
const heatedArgument: CaveMap = {
	theme: 'hotMess',
	tile: 16,
	tiles: new Sketch(96, 30)
		.room(3, 16, 92, 26)
		.room(3, 3, 92, 12)
		.room(86, 3, 92, 26)
		.rock(20, 22, 22, 26)
		.rock(40, 22, 42, 26)
		.rock(60, 22, 62, 26)
		.rock(80, 22, 82, 26)
		.rock(30, 16, 32, 20)
		.rock(50, 16, 52, 20)
		.rock(70, 16, 72, 20)
		.rock(25, 9, 27, 12)
		.rock(55, 9, 57, 12)
		.rock(15, 3, 17, 6)
		.rock(40, 3, 42, 6)
		.rock(70, 3, 72, 6)
		.tiles(),
	// Every gate but the shaft's is at a pillar: under the hanging ones, over the standing ones.
	gates: [v(31, 23), v(81, 18), h(89, 14), v(71, 9), v(41, 9), v(16, 9)],
	pads: [pad(8, 25), pad(89, 25, 3)],
	turrets: [
		turret(41, 20, 'floor'),
		turret(61, 20, 'floor'),
		turret(51, 22, 'ceiling'),
		turret(56, 7, 'floor'),
		turret(26, 7, 'floor'),
	],
};

/** Down a shaft of ledges to the bottom, and back up the other side. */
const rockBottom: CaveMap = {
	theme: 'geode',
	tile: 16,
	tiles: new Sketch(40, 64)
		.room(3, 2, 17, 61)
		.room(22, 2, 36, 61)
		.room(3, 55, 36, 61)
		.rock(3, 12, 11, 13)
		.rock(9, 20, 17, 21)
		.rock(3, 28, 11, 29)
		.rock(9, 36, 17, 37)
		.rock(3, 44, 11, 45)
		.rock(30, 48, 36, 49)
		.rock(22, 38, 28, 39)
		.rock(30, 28, 36, 29)
		.rock(22, 18, 28, 19)
		.tiles(),
	gates: [h(10, 16), h(10, 32), h(10, 50), v(20, 58), h(29, 44), h(29, 24), h(29, 8)],
	pads: [pad(6, 10), pad(10, 60)],
	// On the way down, the switch is on top of a ledge; on the way up, under one.
	doors: [door(h(10, 24), on(14, 19, 'floor')), door(h(29, 34), on(25, 41, 'ceiling'))],
	turrets: [turret(33, 51, 'ceiling'), turret(6, 43, 'floor')],
};

/** A maze: no single tunnel is hard, there are just a lot of them. */
const baggage: CaveMap = (() => {
	const sketch = new Sketch(62, 44);
	const start = { x: 0, y: 6 };
	const { route, centre } = maze(
		sketch,
		{ cols: 10, rows: 7, room: 4, wall: 2, seed: 7, loops: 8 },
		start,
		{ x: 9, y: 0 },
	);
	// Seven gates spread along the way through, each in the doorway into its cell, from wall to wall.
	const gates = [1, 2, 3, 4, 5, 6, 7].map((k) => {
		const i = Math.round((k * (route.length - 1)) / 7);
		const here = route[i] ?? start;
		const before = route[i - 1] ?? start;
		const c = centre(here.x, here.y);
		const b = centre(before.x, before.y);
		return { x: (c.x + b.x) / 2, y: (c.y + b.y) / 2, vertical: here.x !== before.x };
	});
	// Three turrets along the way, beside the middle of their cells so they don't sit on a gate.
	const turrets = [0.3, 0.65, 0.85].map((f) => {
		const cell = route[Math.round(f * (route.length - 1))] ?? start;
		const c = centre(cell.x, cell.y);
		return turret(c.x - 1, c.y, 'floor');
	});
	const home = centre(start.x, start.y);
	const middle = route[Math.floor(route.length / 2)] ?? start;
	const rest = centre(middle.x, middle.y);
	return {
		theme: 'overgrown',
		tile: 16,
		tiles: sketch.tiles(),
		gates,
		pads: [pad(home.x, home.y + 1, 3), pad(rest.x, rest.y + 1, 3)],
		turrets,
	};
})();

/** Everything at once: a low tunnel, a canyon, a zigzag climb, a spiky ceiling and a shaft home. */
const closure: CaveMap = {
	theme: 'drySpell',
	tile: 16,
	tiles: new Sketch(96, 48)
		.room(3, 36, 14, 45)
		.room(14, 41, 40, 45)
		.rock(22, 41, 23, 42)
		.rock(31, 44, 32, 45)
		.room(40, 12, 58, 45)
		.rock(44, 30, 48, 45)
		.rock(52, 12, 56, 26)
		.tunnel(
			[
				[56, 40],
				[72, 32],
				[65, 22],
				[74, 12],
				[86, 6],
			],
			4,
		)
		.room(20, 3, 90, 8)
		.room(14, 3, 20, 40)
		.rock(30, 3, 31, 4)
		.rock(45, 7, 46, 8)
		.rock(60, 3, 61, 4)
		.rock(75, 7, 76, 8)
		.tiles(),
	gates: [v(27, 43), h(51, 35), h(68, 27), h(69, 17), v(66, 5), v(38, 5), h(17, 20)],
	pads: [pad(8, 44), pad(55, 44, 3), pad(50, 7, 3)],
	doors: [door(v(36, 43), on(28, 42, 'ceiling'))],
	turrets: [
		turret(46, 28, 'floor'),
		turret(54, 28, 'ceiling'),
		turret(70, 7, 'floor'),
		turret(80, 4, 'ceiling'),
	],
};

/**
 * Upside down: gravity pulls up, so the ceiling is the ground. Pads hang from the ceiling and the
 * ship parks on them nose down; bumps hanging from above are what you trip over.
 */
const headOverHeels: CaveMap = {
	theme: 'theDeep',
	tile: 16,
	physics: { gravity: -0.6, drag: 3 },
	tiles: new Sketch(60, 34)
		.room(3, 3, 18, 12)
		.room(18, 3, 44, 9)
		.rock(26, 3, 27, 5)
		.rock(36, 3, 37, 5)
		.room(44, 3, 52, 30)
		.room(3, 24, 52, 30)
		.rock(20, 24, 21, 26)
		.rock(30, 28, 31, 30)
		.room(3, 12, 9, 30)
		.tiles(),
	gates: [v(22, 6), h(48, 16), v(26, 27), h(6, 18)],
	pads: [
		{ x: 10, y: 4, width: 4, ceiling: true },
		{ x: 40, y: 25, width: 4, ceiling: true },
	],
	turrets: [turret(32, 4, 'ceiling'), turret(14, 29, 'floor')],
};

/** A track: its name comes from copy.ts, by its id. */
const track = (id: keyof typeof copy.game.tracks, kind: TrackKind, map: CaveMap): Track => ({
	id,
	name: copy.game.tracks[id],
	kind,
	map,
});

export const tracks: readonly Track[] = [
	track('first-date', 'warm-up', firstDate),
	track('taking-it-slow', 'warm-up', takingItSlow),
	track('long-distance', 'fast', longDistance),
	track('cold-feet', 'twisty', coldFeet),
	track('open-relationship', 'fast', openRelationship),
	track('mixed-signals', 'twisty', mixedSignals),
	track('heated-argument', 'fast', heatedArgument),
	track('rock-bottom', 'twisty', rockBottom),
	track('baggage', 'pro', baggage),
	track('closure', 'pro', closure),
	track('head-over-heels', 'pro', headOverHeels),
];
