// The ten hand-made tracks, one per theme, from a warm-up to pro. Finishing one unlocks the next.
// Redesigned on 2026-12-15: bigger, with two open worlds and two square ones.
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
/** A pad hanging from a ceiling, for caves where gravity pulls up. */
const cpad = (x: number, y: number, width = 4) => ({ x, y, width, ceiling: true });

// 1 ─ First Date: the loop round a block, as before, a quarter bigger with a feature per side.
const firstDate: CaveMap = {
	theme: 'bedrock',
	tile: 16,
	tiles: new Sketch(64, 42)
		.room(3, 3, 60, 38)
		.rock(12, 11, 50, 29)
		.rock(27, 35, 31, 38)
		.rock(55, 20, 60, 21)
		.boulder(32, 4, 2)
		.rock(3, 18, 6, 19)
		.rock(12, 11, 16, 13)
		.tiles(),
	gates: [v(29, 32), h(52, 20), v(32, 9), h(9, 18)],
	pads: [pad(7, 37), pad(42, 10)],
};

// 2 ─ Taking It Slow: the speed track. A huge, empty sea with two round rocks in the middle, flown
// as a figure 8: up through the middle, round the right one clockwise, up through the middle again,
// round the left one the other way. Flat walls, nothing else: built for top speed and dogfights.
const takingItSlow: CaveMap = {
	theme: 'theDeep',
	tile: 16,
	// Sea gravity, but none of the water's drag: floaty and fast.
	physics: { gravity: 0.55, drag: 1, feel: 'rock' },
	tiles: new Sketch(192, 96).room(3, 3, 188, 92).boulder(66, 48, 20).boulder(126, 48, 20).tiles(),
	gates: [v(126, 15), h(166, 48), v(126, 81), v(66, 15), h(25, 48), v(66, 81), h(96, 48)],
	pads: [pad(96, 92), pad(66, 27), pad(126, 27)],
};

// 3 ─ Long Distance: an asteroid field, eight gates threaded between pairs of rocks.
const longDistance: CaveMap = (() => {
	const s = new Sketch(112, 72).room(3, 3, 108, 68);
	const cx = 56;
	const cy = 36;
	const gates: { x: number; y: number; vertical: boolean }[] = [];
	// Clockwise from the bottom middle.
	const around = [
		[56, 58, true],
		[86, 52, true],
		[98, 36, false],
		[86, 19, true],
		[56, 13, true],
		[26, 19, true],
		[13, 36, false],
		[26, 52, true],
	] as const;
	for (const [x, y, vertical] of around) {
		if (vertical) s.boulder(x, y - 7, 3).boulder(x, y + 7, 3);
		else s.boulder(x - 7, y, 3).boulder(x + 7, y, 3);
		gates.push({ x, y, vertical });
	}
	s.boulder(cx, cy, 10);
	s.boulder(cx - 16, cy - 4, 3).boulder(cx + 16, cy + 4, 3);
	for (const [x, y, r] of [
		[40, 48, 2],
		[72, 26, 2],
		[10, 10, 2],
		[102, 9, 2],
		[100, 62, 2],
		[70, 6, 1],
		[40, 64, 1],
	] as const)
		s.boulder(x, y, r);
	return {
		theme: 'deepSpace',
		tile: 16,
		tiles: s.tiles(),
		gates,
		pads: [pad(40, 67), pad(56, 25, 4)],
		turrets: [
			turret(48, 28, 'floor'),
			turret(64, 45, 'ceiling'),
			turret(76, 67, 'floor'),
			turret(20, 4, 'ceiling'),
		],
	};
})();

// 4 ─ Cold Feet: the open world. A continent of ice in the middle, a few wide obstacles, and the
// gates all round it: room to get up to speed and keep it.
const coldFeet: CaveMap = (() => {
	const s = new Sketch(176, 104).room(3, 3, 172, 100);
	// The continent.
	s.rock(64, 44, 112, 60)
		.boulder(88, 52, 17)
		.boulder(70, 50, 13)
		.boulder(106, 54, 13)
		.boulder(58, 56, 8)
		.boulder(118, 48, 9)
		.boulder(96, 64, 9);
	// The ways round are pinched at four points: a spire from the ceiling, a pillar from the floor,
	// a shelf from each side wall.
	s.rock(87, 3, 90, 21).rock(87, 85, 90, 100).rock(3, 50, 36, 53).rock(140, 50, 172, 53);
	// Pairs of floating bergs on the diagonals.
	const pairs = [
		[138, 80],
		[138, 24],
		[38, 24],
		[38, 80],
	] as const;
	for (const [x, y] of pairs) s.boulder(x, y - 10, 5).boulder(x, y + 10, 5);
	// Wide, low obstacles to swing round.
	s.boulder(60, 14, 4)
		.boulder(118, 90, 4)
		.rock(120, 3, 124, 9)
		.rock(54, 95, 57, 100)
		.boulder(16, 70, 3);
	return {
		theme: 'permafrost',
		tile: 16,
		tiles: s.tiles(),
		gates: [
			v(89, 77),
			v(138, 80),
			h(132, 51),
			v(138, 24),
			v(89, 28),
			v(38, 24),
			h(42, 51),
			v(38, 80),
		],
		pads: [pad(16, 99), pad(76, 36, 4), pad(160, 99)],
		turrets: [
			turret(110, 99, 'floor'),
			turret(150, 49, 'floor'),
			turret(70, 3, 'ceiling'),
			turret(24, 49, 'floor'),
		],
	};
})();

// 5 ─ Heated Argument: out along the bottom and back along the top, past standing and hanging
// pillars, with a lava step half way along each corridor.
const heatedArgument: CaveMap = (() => {
	const s = new Sketch(128, 40).room(3, 22, 124, 35).room(3, 4, 124, 15).room(116, 4, 124, 35);
	for (const x of [20, 44, 68, 92]) s.rock(x, 29, x + 2, 35);
	for (const x of [32, 56, 80, 104]) s.rock(x, 22, x + 2, 26);
	for (const x of [104, 72, 40, 12]) s.rock(x, 4, x + 2, 8);
	for (const x of [88, 56, 28]) s.rock(x, 11, x + 2, 15);
	s.rock(48, 33, 54, 35).rock(62, 4, 66, 5).rock(96, 14, 100, 15);
	return {
		theme: 'hotMess',
		tile: 16,
		tiles: s.tiles(),
		gates: [v(33, 31), v(69, 25), v(105, 31), h(120, 18), v(89, 7), v(73, 12), v(41, 12), v(29, 7)],
		pads: [pad(8, 35), pad(51, 32, 3), pad(120, 35, 3), pad(64, 15, 3)],
		turrets: [
			turret(38, 35, 'floor'),
			turret(80, 35, 'floor'),
			turret(112, 22, 'ceiling'),
			turret(80, 15, 'floor'),
			turret(50, 4, 'ceiling'),
			turret(18, 15, 'floor'),
		],
	};
})();

// 6 ─ Mixed Signals: a square zigzag between towers and hanging blocks, neon signs as ledges.
const mixedSignals: CaveMap = (() => {
	const s = new Sketch(96, 50).room(3, 3, 92, 46);
	for (const x of [10, 34, 58]) s.rock(x, 13, x + 5, 46).rock(x, 3, x + 5, 6);
	for (const x of [22, 46, 70]) s.rock(x, 3, x + 5, 36).rock(x, 42, x + 5, 46);
	for (const x of [16, 28, 40, 52, 64]) s.rock(x, 19, x + 1, 20).rock(x + 4, 28, x + 5, 29);
	s.rock(82, 3, 92, 8).rock(78, 22, 86, 24);
	return {
		theme: 'nightShift',
		tile: 16,
		tiles: s.tiles(),
		gates: [
			v(12, 9),
			h(18, 24),
			v(25, 39),
			h(31, 24),
			v(37, 9),
			h(43, 33),
			v(49, 39),
			h(55, 24),
			v(73, 39),
		],
		pads: [pad(6, 46, 3), pad(30, 46, 3), pad(60, 12, 3), pad(86, 46, 3)],
		turrets: [
			turret(35, 12, 'floor'),
			turret(47, 41, 'floor'),
			turret(23, 37, 'ceiling'),
			turret(82, 25, 'ceiling'),
		],
	};
})();

// 7 ─ Rock Bottom: down one shaft of ledges, through the geode at the bottom, up the other,
// with a refuelling geode half way down.
const rockBottom: CaveMap = (() => {
	const s = new Sketch(52, 92).room(3, 3, 16, 82).room(34, 3, 47, 82);
	s.room(3, 77, 47, 84).disc(25, 79, 7);
	for (const y of [12, 28, 44, 60]) s.rock(3, y, 11, y + 1);
	for (const y of [20, 36, 52, 68]) s.rock(8, y, 16, y + 1);
	for (const y of [66, 50, 34, 18]) s.rock(39, y, 47, y + 1);
	for (const y of [58, 42, 26, 10]) s.rock(34, y, 42, y + 1);
	s.disc(25, 46, 5).room(16, 47, 21, 49);
	s.disc(25, 22, 4).room(29, 21, 34, 23);
	s.rock(22, 72, 23, 75).rock(28, 81, 29, 84);
	return {
		theme: 'geode',
		tile: 16,
		tiles: s.tiles(),
		gates: [h(5, 20), h(14, 44), h(5, 68), v(22, 79), h(36, 66), h(45, 42), h(36, 18), h(45, 10)],
		pads: [pad(6, 11, 3), pad(25, 50, 4), pad(12, 84, 3), pad(25, 25, 3)],
		doors: [door(h(14, 28), on(13, 24, 'ceiling')), door(h(45, 58), on(37, 62, 'ceiling'))],
		turrets: [turret(32, 83, 'floor'), turret(6, 35, 'floor'), turret(44, 33, 'floor')],
	};
})();

// 8 ─ Baggage: a jungle maze with clearings, tunnels four tiles wide.
const baggage: CaveMap = (() => {
	const s = new Sketch(88, 58);
	const start = { x: 0, y: 8 };
	const goal = { x: 13, y: 0 };
	const { route, centre } = maze(
		s,
		{ cols: 14, rows: 9, room: 4, wall: 2, seed: 21, loops: 12 },
		start,
		goal,
	);
	for (const [cx, cy] of [
		[4, 5],
		[9, 2],
		[2, 1],
	] as const) {
		const a = centre(cx, cy);
		s.room(a.x - 2, a.y - 2, a.x + 7, a.y + 7);
	}
	const gates = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => {
		const i = Math.round((k * (route.length - 1)) / 9);
		const here = route[i] ?? start;
		const before = route[i - 1] ?? start;
		const c = centre(here.x, here.y);
		const b = centre(before.x, before.y);
		return { x: (c.x + b.x) / 2, y: (c.y + b.y) / 2, vertical: here.x !== before.x };
	});
	const turrets = [0.2, 0.5, 0.8, 0.95].map((f) => {
		const cell = route[Math.round(f * (route.length - 1))] ?? start;
		const c = centre(cell.x, cell.y);
		return turret(c.x - 1, c.y, 'floor');
	});
	const home = centre(start.x, start.y);
	const third = route[Math.floor(route.length / 3)] ?? start;
	const twoThirds = route[Math.floor((route.length * 2) / 3)] ?? start;
	const p1 = centre(third.x, third.y);
	const p2 = centre(twoThirds.x, twoThirds.y);
	return {
		theme: 'overgrown',
		tile: 16,
		tiles: s.tiles(),
		gates,
		pads: [pad(home.x, home.y + 1, 3), pad(p1.x, p1.y + 1, 3), pad(p2.x, p2.y + 1, 3)],
		turrets,
	};
})();

// 9 ─ Head Over Heels: a space station, every wall square, gravity plating upside down.
// Twelve modules on a grid, joined by narrow ducts, with machinery inside each.
const headOverHeels: CaveMap = (() => {
	const s = new Sketch(112, 72);
	const cols = [
		[4, 25],
		[30, 51],
		[56, 77],
		[82, 107],
	] as const;
	const rows = [
		[4, 20],
		[25, 45],
		[50, 67],
	] as const;
	for (const [x0, x1] of cols) for (const [y0, y1] of rows) s.room(x0, y0, x1, y1);
	const duct = (x0: number, y0: number, x1: number, y1: number) => s.room(x0, y0, x1, y1);
	// The way round: across the top, down, back, down, across the bottom, up, up, across, down, down.
	duct(26, 15, 29, 17); // M00 → M10
	duct(42, 21, 44, 24); // M10 → M11
	duct(26, 28, 29, 30); // M11 → M01
	duct(8, 46, 10, 49); // M01 → M02
	duct(26, 62, 29, 64); // M02 → M12
	duct(52, 54, 55, 56); // M12 → M22
	duct(70, 46, 72, 49); // M22 → M21
	duct(60, 21, 62, 24); // M21 → M20
	duct(78, 8, 81, 10); // M20 → M30
	duct(98, 21, 100, 24); // M30 → M31
	duct(86, 46, 88, 49); // M31 → M32
	// Decoys: a duct that leads to a dead end, and a short cut barred by a bulkhead door.
	duct(52, 38, 55, 40); // M11 ↔ M21, door
	duct(78, 60, 81, 62); // M22 ↔ M32, dead end beyond
	// Machinery: blocks inside every module, so each room is a little maze of its own.
	const blocks: [number, number, number, number][] = [
		[12, 4, 14, 13],
		[18, 10, 25, 12], // M00
		[36, 8, 51, 10],
		[30, 14, 44, 16], // M10
		[30, 32, 45, 34],
		[36, 38, 51, 40],
		[46, 25, 48, 30], // M11
		[10, 25, 12, 36],
		[16, 32, 25, 34],
		[4, 40, 18, 42], // M01
		[14, 50, 16, 60],
		[20, 56, 25, 58], // M02
		[38, 50, 40, 60],
		[44, 58, 46, 67], // M12
		[56, 58, 68, 60],
		[64, 50, 66, 54],
		[72, 62, 77, 64], // M22
		[56, 36, 66, 38],
		[66, 28, 77, 30],
		[60, 25, 62, 29], // M21 (keeps the duct clear)
		[64, 4, 66, 14],
		[68, 14, 77, 16], // M20
		[88, 12, 101, 14],
		[94, 4, 96, 9], // M30
		[82, 32, 96, 34],
		[100, 38, 107, 40],
		[90, 40, 92, 45], // M31
		[90, 56, 107, 58],
		[96, 62, 98, 67], // M32
	];
	for (const [x0, y0, x1, y1] of blocks) s.rock(x0, y0, x1, y1);
	// The ducts must stay open through the blocks next to them.
	duct(60, 20, 62, 25);
	return {
		theme: 'heavyMetal',
		tile: 16,
		physics: { gravity: -0.8, drag: 1 },
		tiles: s.tiles(),
		gates: [
			v(27, 16),
			h(43, 22),
			v(27, 29),
			h(9, 47),
			v(27, 63),
			v(53, 55),
			h(71, 47),
			v(79, 9),
			h(87, 47),
		],
		pads: [cpad(8, 5, 3), cpad(20, 51, 3), cpad(70, 26, 3), cpad(104, 26, 3)],
		doors: [door(v(53, 39), on(48, 44, 'floor'))],
		turrets: [
			turret(40, 20, 'floor'),
			turret(20, 25, 'ceiling'),
			turret(50, 67, 'floor'),
			turret(74, 4, 'ceiling'),
			turret(104, 45, 'floor'),
			turret(86, 50, 'ceiling'),
		],
	};
})();

// 10 ─ Closure: everything at once, and the deepest labyrinth. A low tunnel, a canyon of hoodoos,
// a warren of narrow tunnels, a zigzag climb, a spiky ceiling, and the shaft home.
const closure: CaveMap = (() => {
	const s = new Sketch(128, 92);
	// A: the start and the low tunnel east.
	s.room(3, 76, 16, 88).room(16, 82, 44, 87).rock(24, 82, 25, 83).rock(34, 86, 35, 87);
	// B: the canyon, with hoodoos standing and hanging.
	s.room(44, 40, 64, 88)
		.rock(49, 72, 52, 88)
		.rock(56, 40, 59, 60)
		.rock(44, 58, 48, 60)
		.rock(60, 76, 64, 78);
	// C: the warren: a maze of tunnels three tiles wide, east of the canyon.
	const warren = new Sketch(47, 42);
	maze(
		warren,
		{ cols: 9, rows: 8, room: 3, wall: 2, seed: 5, loops: 6 },
		{ x: 0, y: 7 },
		{ x: 8, y: 0 },
	);
	s.paste(warren, 64, 46);
	s.room(64, 83, 67, 85); // canyon → warren, bottom left
	// D: out of the warren's top right corner, a zigzag climb.
	s.tunnel(
		[
			[108, 49],
			[118, 40],
			[108, 30],
			[118, 20],
			[112, 10],
		],
		3,
	);
	// E: the long top corridor west, with a spiky ceiling and stalagmites.
	s.room(14, 4, 120, 10);
	for (const x of [26, 46, 66, 86, 104]) s.rock(x, 4, x + 1, 6);
	for (const x of [36, 56, 76, 96]) s.rock(x, 8, x + 1, 10);
	// F: the shaft home, with ledges.
	s.room(5, 4, 13, 76);
	for (const y of [20, 40, 60]) s.rock(5, y, 9, y + 1);
	for (const y of [30, 50]) s.rock(9, y, 13, y + 1);
	return {
		theme: 'drySpell',
		tile: 16,
		tiles: s.tiles(),
		gates: [
			v(30, 84),
			h(56, 77),
			v(65, 84),
			h(110, 45),
			h(115, 25),
			v(81, 7),
			v(41, 7),
			h(7, 25),
			h(11, 55),
		],
		pads: [pad(9, 88), pad(61, 88, 3), pad(98, 10, 3), pad(18, 10, 3)],
		doors: [door(v(61, 7), on(64, 4, 'ceiling'))],
		turrets: [
			turret(46, 87, 'floor'),
			turret(62, 41, 'ceiling'),
			turret(113, 36, 'floor'),
			turret(70, 4, 'ceiling'),
			turret(30, 10, 'floor'),
			turret(12, 35, 'floor'),
		],
	};
})();

/** A track: its name comes from copy.ts, by its id. */
const track = (id: keyof typeof copy.game.tracks, kind: TrackKind, map: CaveMap): Track => ({
	id,
	name: copy.game.tracks[id],
	kind,
	map,
});

export const tracks: readonly Track[] = [
	track('first-date', 'warm-up', firstDate),
	track('taking-it-slow', 'fast', takingItSlow),
	track('long-distance', 'fast', longDistance),
	track('cold-feet', 'fast', coldFeet),
	track('heated-argument', 'fast', heatedArgument),
	track('mixed-signals', 'twisty', mixedSignals),
	track('rock-bottom', 'twisty', rockBottom),
	track('baggage', 'pro', baggage),
	track('head-over-heels', 'pro', headOverHeels),
	track('closure', 'pro', closure),
];
