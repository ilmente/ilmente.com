// A level, written as text: one character per 16-pixel tile.
// See docs/adr/0018-game-super-alessandro.md

import type { copy } from '../../content/copy';

export const TILE = 16;

/** What a tile is made of. Everything but air is solid. */
export type Tile =
	'air' | 'rack' | 'container' | 'note' | 'database' | 'pipeline' | 'canopy' | 'check';

const TILES: Record<string, Tile> = {
	'#': 'rack',
	'=': 'container',
	'?': 'note',
	D: 'database',
	'|': 'pipeline',
	T: 'canopy',
	x: 'check',
};

export interface Spot {
	x: number;
	y: number;
}

export interface LevelMap {
	id: string;
	/**
	 * The ground and what stands on it: `#` ground (racks, cards or boxes, by scenery), `=` a block
	 * (container, button or crate), `?` sticky note, `!` a sticky note with a 1kup hidden in it,
	 * `D` database, `|` pipeline (two side by side), `T` a treetop to walk on, `x` a checkbox.
	 * What moves (lifts.ts): a run of `-` is a slider's track, a run of `_` a progress bar, a
	 * column of `:` a scroll bar's track, and `*` the middle of a spinner. `~` in the floor is lava: a gap with no bottom
	 * to fall to, only that.
	 * Things: `o` story point, `+` 1kup, `m` moka pot, `@` where the hero starts, `F` the flag.
	 * Written just above the left half of a pipeline: `r` a recruiter, `v` a way down it, `^` where
	 * a way down comes out. The first `v` leads to the first `^`, and so on, left to right.
	 * Level 1's enemies: `y` Python (on the floor), `n` Node (in the air), `h` PHP, `j` Java.
	 * Level 2's: `i` iOS, `a` Android, `w` Web, `z` REST, `k` Kafka (in the air), `t` the third
	 * party, and `K` Kubernetes, the boss (written on the floor, in the middle of its arena).
	 * Level 3's: `p` Product, who follows, `s` Sales, who sprints, `M` Marketing, `L` Legal, `d` the
	 * data team and `c` customer care; and its two bosses, each written on the floor in the middle
	 * of its arena: `B` Management and `N` the Negative Architect.
	 * `p` is a door Product pops out of. `e` and `b` are the frontend and the backend lead, who
	 * follow the hero. `M` is written where Marketing's flying stage floats.
	 * `f` is a fire on the street, on and off by the clock, and `G` the bouncer.
	 * Friends: `Q` QA, `S` Security, `O` the DevOps guy. And `.` is air.
	 */
	rows: readonly string[];
	/**
	 * The sceneries, left to right: each runs up to (not including) its `until` column. The camera
	 * never shows two at once. None given: one server room, end to end.
	 */
	zones?: readonly { until: number; theme: Theme }[];
	/** What is said before the level starts. */
	intro?: TalkKey;
	/**
	 * Whether something comes after him from the left, so that he cannot dawdle or go back: the
	 * Gira board, in level 3. It stops for the first boss.
	 */
	chase?: boolean;
	/** What QA and Security say, in the order they stand in the level, left to right. */
	says?: {
		qa?: readonly TalkKey[];
		security?: readonly TalkKey[];
		devops?: readonly TalkKey[];
		bouncer?: readonly TalkKey[];
		/** What is said on coming out of each pipeline. */
		warp?: readonly TalkKey[];
	};
}

/** How a stretch of level looks: level 1's server room, level 2's two halves, level 3's Berlin. */
export type Theme = 'server-room' | 'frontend' | 'backend' | 'berlin';

/** A stretch of level with one scenery, in pixels. */
export interface Zone {
	from: number;
	to: number;
	theme: Theme;
}

/**
 * Something that moves and can be stood on (lifts.ts). A slider and a progress bar: the left end
 * of the track, and how long it is. A scroll bar: the top of its track, and how tall. A spinner:
 * its middle.
 */
export type Lift = Spot &
	({ kind: 'slider' | 'progress' | 'scroll'; length: number } | { kind: 'spinner' });

/** A pipeline to go down, standing on it and pressing down, and where that comes out. */
export interface Door extends Spot {
	to: Spot;
	talk: TalkKey | null;
}

/** A dialogue, by its name in `copy.superGame.talk`. */
export type TalkKey = keyof typeof copy.superGame.talk;

/**
 * `extra` falls out of iOS, `whale` out of Kubernetes, and an `issue` is what customer care
 * escalates: never written in a level.
 */
export type Kind =
	| 'node'
	| 'python'
	| 'php'
	| 'java'
	| 'recruiter'
	| 'ios'
	| 'android'
	| 'extra'
	| 'web'
	| 'rest'
	| 'kafka'
	| 'third'
	| 'k8s'
	| 'whale'
	| 'product'
	| 'sales'
	| 'marketing'
	| 'legal'
	| 'data'
	| 'care'
	| 'issue'
	| 'mgmt'
	| 'nega'
	| 'felead'
	| 'belead';

const KINDS: Record<string, Kind> = {
	n: 'node',
	y: 'python',
	h: 'php',
	j: 'java',
	r: 'recruiter',
	i: 'ios',
	a: 'android',
	w: 'web',
	z: 'rest',
	k: 'kafka',
	t: 'third',
	K: 'k8s',
	p: 'product',
	s: 'sales',
	M: 'marketing',
	L: 'legal',
	d: 'data',
	c: 'care',
	B: 'mgmt',
	N: 'nega',
	e: 'felead',
	b: 'belead',
};

/**
 * Someone to talk to: QA and the DevOps guy save your place, Security hands over sudo, and the
 * bouncer only has something to say.
 */
export interface Person extends Spot {
	who: 'qa' | 'security' | 'devops' | 'bouncer';
	talk: TalkKey | null;
}

export interface Level {
	id: string;
	cols: number;
	rows: number;
	width: number;
	height: number;
	tiles: readonly Tile[];
	/** The hero's tile at the start, top left corner, in pixels. */
	start: Spot;
	/** The feature flag's tile, top left corner. */
	flag: Spot;
	/** Story points, by the top left corner of their tile. */
	points: readonly Spot[];
	/** 1kups in plain sight: a thousand LinkedIn connections each. */
	ups: readonly Spot[];
	/** Sticky notes with a 1kup hidden inside, by tile index. They look like any other note. */
	secrets: ReadonlySet<number>;
	mokas: readonly Spot[];
	/** Where each enemy starts. */
	spawns: readonly (Spot & { kind: Kind })[];
	people: readonly Person[];
	doors: readonly Door[];
	zones: readonly Zone[];
	lifts: readonly Lift[];
	/** The columns whose floor is lava. */
	lava: ReadonlySet<number>;
	/** Fires on the street, by the tile each burns in: on and off, by the clock. */
	fires: readonly Spot[];
	intro: TalkKey | null;
	/** Whether the Gira board comes after him. */
	chase: boolean;
}

export function levelOf(map: LevelMap): Level {
	const cols = map.rows[0]?.length ?? 0;
	const tiles: Tile[] = [];
	const points: Spot[] = [];
	const ups: Spot[] = [];
	const secrets = new Set<number>();
	const mokas: Spot[] = [];
	const spawns: (Spot & { kind: Kind })[] = [];
	const people: Person[] = [];
	const lava = new Set<number>();
	const fires: Spot[] = [];
	const lifts: Lift[] = [];
	const at = (r: number, c: number) => map.rows[r]?.[c];
	const ways: Spot[] = [];
	const outs: Spot[] = [];
	let start: Spot | null = null;
	let flag: Spot | null = null;
	map.rows.forEach((row, r) => {
		if (row.length !== cols) throw new Error(`${map.id}: row ${r} is ${row.length} wide`);
		[...row].forEach((char, c) => {
			const spot = { x: c * TILE, y: r * TILE };
			if (char === 'o') points.push(spot);
			if (char === '+') ups.push(spot);
			if (char === '!') secrets.add(tiles.length);
			if (char === 'm') mokas.push(spot);
			const kind = KINDS[char];
			if (kind) spawns.push({ ...spot, kind });
			if (char === 'Q') people.push({ ...spot, who: 'qa', talk: null });
			if (char === 'S') people.push({ ...spot, who: 'security', talk: null });
			if (char === 'O') people.push({ ...spot, who: 'devops', talk: null });
			if (char === 'G') people.push({ ...spot, who: 'bouncer', talk: null });
			if (char === 'f') fires.push(spot);
			if (char === 'v') ways.push(spot);
			if (char === '^') outs.push(spot);
			if (char === '~') lava.add(c);
			if (char === '*') lifts.push({ kind: 'spinner', x: spot.x + TILE / 2, y: spot.y + TILE / 2 });
			// A track is written as a run: it starts where the same character is not before it.
			if ((char === '-' || char === '_') && at(r, c - 1) !== char) {
				let end = c;
				while (at(r, end + 1) === char) end++;
				const kind = char === '-' ? 'slider' : 'progress';
				lifts.push({ kind, ...spot, length: (end - c + 1) * TILE });
			}
			if (char === ':' && at(r - 1, c) !== char) {
				let end = r;
				while (at(end + 1, c) === char) end++;
				lifts.push({ kind: 'scroll', ...spot, length: (end - r + 1) * TILE });
			}
			if (char === '@') start = spot;
			if (char === 'F') flag = spot;
			tiles.push(char === '!' ? 'note' : (TILES[char] ?? 'air'));
		});
	});
	// Each of them gets the next line written for their kind, left to right.
	const said = { qa: 0, security: 0, devops: 0, bouncer: 0 };
	const placed = [...people]
		.sort((a, b) => a.x - b.x)
		.map((person) => ({ ...person, talk: map.says?.[person.who]?.[said[person.who]++] ?? null }));
	if (!start || !flag) throw new Error(`${map.id}: needs a start (@) and a flag (F)`);
	if (ways.length !== outs.length) throw new Error(`${map.id}: every way down needs a way out`);
	const byX = (a: Spot, b: Spot) => a.x - b.x;
	outs.sort(byX);
	const doors = ways.sort(byX).map((way, index) => ({
		...way,
		to: outs[index] as Spot,
		talk: map.says?.warp?.[index] ?? null,
	}));
	let from = 0;
	const zones = (map.zones ?? [{ until: cols, theme: 'server-room' as const }]).map((zone) => {
		const stretch = { from, to: zone.until * TILE, theme: zone.theme };
		from = stretch.to;
		return stretch;
	});
	return {
		id: map.id,
		cols,
		rows: map.rows.length,
		width: cols * TILE,
		height: map.rows.length * TILE,
		tiles,
		start,
		flag,
		points,
		ups,
		secrets,
		mokas,
		spawns,
		people: placed,
		doors,
		zones,
		lifts,
		lava,
		fires,
		intro: map.intro ?? null,
		chase: map.chase ?? false,
	};
}

/** The tile at a column and row. Past the sides it is rack, so nobody walks off the level. */
export function tileAt(level: Level, col: number, row: number): Tile {
	if (col < 0 || col >= level.cols) return 'rack';
	if (row < 0 || row >= level.rows) return 'air';
	return level.tiles[row * level.cols + col] ?? 'air';
}

export const indexOf = (level: Level, col: number, row: number) => row * level.cols + col;

/** The scenery a spot is in. */
export function zoneAt(level: Level, x: number): Zone {
	const last = level.zones[level.zones.length - 1] as Zone;
	return level.zones.find((zone) => x < zone.to) ?? last;
}
