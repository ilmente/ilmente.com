// A level, written as text: one character per 16-pixel tile.
// See docs/adr/0018-game-super-ale.md

import type { copy } from '../../content/copy';

export const TILE = 16;

/** What a tile is made of. Everything but air is solid. */
export type Tile =
	| 'air'
	| 'rack'
	| 'container'
	| 'note'
	| 'pipeline'
	| 'canopy'
	| 'check'
	/** A block that gives way a moment after he lands on it, and is back a little later. */
	| 'broken'
	/** The monolith: one big stone, as wide and as tall as it is written. */
	| 'monolith'
	/**
	 * A slope, corner to corner of its tile: `rise` goes up to the right, `fall` down to the
	 * right. He stands on its surface, and slides down it (hero.ts). To everyone else it is a wall.
	 */
	| 'rise'
	| 'fall';

const TILES: Record<string, Tile> = {
	'#': 'rack',
	'=': 'container',
	'?': 'note',
	'|': 'pipeline',
	T: 'canopy',
	x: 'check',
	'%': 'broken',
	M: 'monolith',
	'/': 'rise',
	L: 'fall',
};

export interface Spot {
	x: number;
	y: number;
}

export interface LevelMap {
	id: string;
	/**
	 * The ground and what stands on it: `#` ground and `=` a block, each drawn as its scenery's
	 * own, `?` sticky note, `!` a sticky note with a 1kup hidden in it, `|` pipeline (two side by
	 * side), `T` a treetop to walk on, `x` a checkbox, `%` a broken block: it drops a moment after
	 * he lands on it (in the jungle, a lily pad), `M` the monolith. `/` a slope up to the right and
	 * `L` a slope down to the right, each over ground. What moves (lifts.ts): a run of `-` is a
	 * slider's track (in the jungle, a log's stretch of water), a run of `u` a tortoise's, a run of
	 * `_` a progress bar, a column of `:` a scroll bar's track, and `*` the middle of a spinner.
	 * `~` in the floor is lava, or in the jungle water: a gap with no bottom to fall to, only that.
	 * Things: `o` story point, `+` 1kup, `m` moka pot, `@` where the hero starts, `F` the button,
	 * `$` the foot of a flagpole (its flag goes up when he touches it, and that is all). Written
	 * just above the left half of a pipeline: `r` a recruiter, `v` a way down it, `^` where a way
	 * down comes out. The first `v` leads to the first `^`, and so on, left to right. Level 1's
	 * enemies: `y` Python (on the floor), `n` Node (in the air), `h` PHP, `j` Java. Level 2's: `i`
	 * iOS, `a` Android, the four browsers (`w` Chrome, `I` Internet Explorer, `Z` Safari, `G`
	 * Firefox), `3` the Nokia 3310 (written on the floor), and `K` Kubernetes, the boss (written on
	 * the floor, in the middle of its arena). In its jungle: `z` an endpoint (a flytrap, rooted
	 * where it is written), `k` Kafka (in the air), `e` Postgres (on the floor), `s` a microservice
	 * (in the air: several make a flock), `q` a queue (on the floor), `b` a batch job (hanging from
	 * where it is written), and `p` a piranha, written in the floor's row over water. In hell, a
	 * run of `<` in the floor's row, over lava, is a stream of Docker whales: cast in a forge at
	 * its right end, they swim left along it one after another and go over the edge at its left
	 * end, and he rides their backs. `t`, written over lava, is a third party running on it. Level
	 * 3's: `B` Management, the boss, written on the floor in the middle of his arena. `f` is a
	 * fire, on and off by the clock. `c` is a deadline clock: its middle, with a hand of fire that
	 * turns. `g` is where a ceiling light hangs from on its chain: it swings, and he stands on it.
	 * `A` is the AI, level 1's boss, written on the floor in the middle of its arena. Recruiters,
	 * five ways: `r` out of the pipeline he is written above; `R` out of the floor he is written
	 * on; `N` in a card that turns up where he is written, sliding down into place, while the hero
	 * is about there, and `U` the same, fading in from below (owner); `H` down a rope, to where he
	 * is written; `D` on a winged beast, diving down to where he is written and away. People to
	 * talk to: `Q` QA, `S` Security, `O` the DevOps guy, `Y` the prompt engineer, `E` the frontend
	 * lead, `J` the backend lead, and the heads of department: `C` customer care, `P` Product, `W`
	 * Marketing, `V` Sales, `X` Legal. And `.` is air. A `v` with no pipeline under it is a lift:
	 * he stands in it and presses down, and steps out at the next `^`.
	 */
	rows: readonly string[];
	/**
	 * The sceneries, left to right: each runs up to (not including) its `until` column. The camera
	 * never shows two at once. None given: one server room, end to end. `ease`: the columns in
	 * which the board comes on at another pace, while he is in them.
	 */
	zones?: readonly {
		until: number;
		theme: Theme;
		sign?: Sign;
		chase?: number;
		ease?: { from: number; until: number; chase: number };
		/**
		 * A memory leak: the columns where the water rises while he is in them, how fast (px/s), and
		 * how far up it comes (pixels).
		 */
		flood?: { from: number; until: number; rise: number; top: number };
	}[];
	/** What is said before the level starts. */
	intro?: TalkKey;
	/** What each kind of person says, in the order they stand in the level, left to right. */
	says?: Partial<Record<Person['who'], readonly TalkKey[]>>;
	/**
	 * Cheat codes: places he can be started at by name (`?floor=` in the address), by the column he
	 * stands in, on the ground there. A floor of the building is one already, by its sign. Every
	 * name has a line in `copy.cheatCodes`, and a link in the game's cheat-codes.txt (Programs ›
	 * Super Ale).
	 */
	floors?: Readonly<Record<string, number>>;
}

/**
 * How a stretch of level looks: level 1's server room; level 2's frontend, backend and hell;
 * level 3's Berlin, and the floors of the building.
 */
export type Theme = 'server-room' | 'frontend' | 'backend' | 'hell' | 'berlin' | 'office';

/** The sceneries whose ground is ice: he is slow to get going on it, and slower to stop. */
export const ICY: ReadonlySet<Theme> = new Set(['frontend']);

/** What is written over the lift he steps out of: a floor of the building, by its name in copy. */
export type Sign = keyof typeof copy.superGame.floors;

/** A stretch of level with one scenery, in pixels. */
export interface Zone {
	from: number;
	to: number;
	theme: Theme;
	sign: Sign | null;
	/**
	 * How fast the Gira board comes after him in this stretch, in px/s, so that he cannot dawdle
	 * or go back. 0: it is not there.
	 */
	chase: number;
	/**
	 * A part of the stretch, in pixels, where the board comes on at another pace for as long as
	 * he is in it: where the way on depends on waiting for something that moves.
	 */
	ease: { from: number; to: number; chase: number } | null;
	/**
	 * A part of the stretch, in pixels, where the water rises while he is in it: `rise` px/s, up to
	 * `top` pixels.
	 */
	flood: { from: number; to: number; rise: number; top: number } | null;
}

/** How fast the board comes on in a stretch, with him at `x`. */
export const paceAt = (zone: Zone, x: number): number =>
	zone.ease && x >= zone.ease.from && x < zone.ease.to ? zone.ease.chase : zone.chase;

/**
 * Something that moves and can be stood on (lifts.ts). A slider and a progress bar: the left end of
 * the track, and how long it is (a tortoise is a slider that takes its time). A scroll bar: the top
 * of its track, and how tall. A spinner: its middle. A swinging light: where its chain hangs from.
 */
export type Lift = Spot &
	(
		| { kind: 'slider' | 'progress' | 'scroll' | 'tortoise' | 'stream'; length: number }
		| { kind: 'spinner' }
		| { kind: 'swing' }
	);

/**
 * A pipeline to go down, standing on it and pressing down, and where that comes out. With no
 * pipeline under it, it is a `lift`: the same, standing in it.
 */
export interface Door extends Spot {
	to: Spot;
	lift: boolean;
}

/** A dialogue, by its name in `copy.superGame.talk`. */
export type TalkKey = keyof typeof copy.superGame.talk;

/**
 * `extra` falls out of iOS, `whale` out of Kubernetes, and an `agent` walks off from the AI:
 * never written in a level.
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
	| 'chrome'
	| 'explorer'
	| 'safari'
	| 'firefox'
	| 'nokia'
	| 'endpoint'
	| 'kafka'
	| 'postgres'
	| 'service'
	| 'queue'
	| 'batch'
	| 'piranha'
	| 'third'
	| 'k8s'
	| 'whale'
	| 'mgmt'
	| 'hunter'
	| 'ai'
	| 'agent'
	| 'pinger'
	| 'roper'
	| 'rider';

const KINDS: Record<string, Kind> = {
	n: 'node',
	y: 'python',
	h: 'php',
	j: 'java',
	r: 'recruiter',
	i: 'ios',
	a: 'android',
	w: 'chrome',
	I: 'explorer',
	Z: 'safari',
	G: 'firefox',
	'3': 'nokia',
	z: 'endpoint',
	k: 'kafka',
	e: 'postgres',
	s: 'service',
	q: 'queue',
	b: 'batch',
	p: 'piranha',
	t: 'third',
	K: 'k8s',
	B: 'mgmt',
	R: 'hunter',
	N: 'pinger',
	H: 'roper',
	D: 'rider',
	A: 'ai',
};

/** What moves along a run of the same character. */
const TRACKS: Record<string, 'slider' | 'tortoise' | 'stream' | 'progress'> = {
	'-': 'slider',
	u: 'tortoise',
	'<': 'stream',
	_: 'progress',
};

/** Someone to talk to, by the letter they are written as. */
const PEOPLE = {
	Q: 'qa',
	S: 'security',
	O: 'devops',
	Y: 'prompter',
	E: 'felead',
	J: 'belead',
	C: 'care',
	P: 'product',
	W: 'marketing',
	V: 'sales',
	X: 'legal',
} as const;

/**
 * Someone to talk to, in the meeting room. QA, the DevOps guy and the prompt engineer also save his
 * place, and Security hands over sudo. The rest only have something to say.
 */
export interface Person extends Spot {
	who: (typeof PEOPLE)[keyof typeof PEOPLE];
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
	/**
	 * Where the level ends when it ends at something he touches: the red button's tile, top
	 * left corner. `null` when it ends with its boss.
	 */
	button: Spot | null;
	/** Where it ends, one way or the other: the button, or the last boss. */
	goal: Spot;
	/** Story points, by the top left corner of their tile. */
	points: readonly Spot[];
	/** 1kups in plain sight: a thousand LinkedIn connections each. */
	ups: readonly Spot[];
	/** Sticky notes with a 1kup hidden inside, by tile index. They look like any other note. */
	secrets: ReadonlySet<number>;
	mokas: readonly Spot[];
	/** Where each enemy starts. */
	spawns: readonly (Spot & { kind: Kind; size?: number; rise?: boolean })[];
	people: readonly Person[];
	doors: readonly Door[];
	zones: readonly Zone[];
	lifts: readonly Lift[];
	/** The columns whose floor is lava. */
	lava: ReadonlySet<number>;
	/** Fires on the street, by the tile each burns in: on and off, by the clock. */
	fires: readonly Spot[];
	/** Deadline clocks, by the tile each one's middle is in: a hand of fire that turns. */
	clocks: readonly Spot[];
	/** Flagpoles, by the tile at their foot. */
	poles: readonly Spot[];
	intro: TalkKey | null;
	/**
	 * Where a cheat code starts him, by its name: the tile he stands in, top left corner. The
	 * building's floors, where their lift lets him out, and the level's own `floors`.
	 */
	floors: ReadonlyMap<string, Spot>;
}

export function levelOf(map: LevelMap): Level {
	const cols = map.rows[0]?.length ?? 0;
	const tiles: Tile[] = [];
	const points: Spot[] = [];
	const ups: Spot[] = [];
	const secrets = new Set<number>();
	const mokas: Spot[] = [];
	const spawns: (Spot & { kind: Kind; size?: number; rise?: boolean })[] = [];
	const people: Person[] = [];
	const lava = new Set<number>();
	const fires: Spot[] = [];
	const clocks: Spot[] = [];
	const poles: Spot[] = [];
	const lifts: Lift[] = [];
	const at = (r: number, c: number) => map.rows[r]?.[c];
	const ways: Spot[] = [];
	const outs: Spot[] = [];
	let start: Spot | null = null;
	let button: Spot | null = null;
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
			if (char === 'U') spawns.push({ ...spot, kind: 'pinger', rise: true });
			const who = PEOPLE[char as keyof typeof PEOPLE];
			if (who) people.push({ ...spot, who, talk: null });
			if (char === 'f') fires.push(spot);
			if (char === 'v') ways.push(spot);
			if (char === '^') outs.push(spot);
			if (char === '~') lava.add(c);
			if (char === '*') lifts.push({ kind: 'spinner', x: spot.x + TILE / 2, y: spot.y + TILE / 2 });
			if (char === 'g') lifts.push({ kind: 'swing', x: spot.x + TILE / 2, y: spot.y });
			if (char === 'c') clocks.push(spot);
			if (char === '$') poles.push(spot);
			// A track is written as a run: it starts where the same character is not before it.
			const track = TRACKS[char];
			if (track && at(r, c - 1) !== char) {
				let end = c;
				while (at(r, end + 1) === char) end++;
				lifts.push({ kind: track, ...spot, length: (end - c + 1) * TILE });
			}
			if (char === ':' && at(r - 1, c) !== char) {
				let end = r;
				while (at(end + 1, c) === char) end++;
				lifts.push({ kind: 'scroll', ...spot, length: (end - r + 1) * TILE });
			}
			if (char === '@') start = spot;
			if (char === 'F') button = spot;
			tiles.push(char === '!' ? 'note' : (TILES[char] ?? 'air'));
		});
	});
	// Each of them gets the next line written for their kind, left to right.
	const said: Partial<Record<Person['who'], number>> = {};
	const placed = [...people]
		.sort((a, b) => a.x - b.x)
		.map((person) => {
			const nth = said[person.who] ?? 0;
			said[person.who] = nth + 1;
			return { ...person, talk: map.says?.[person.who]?.[nth] ?? null };
		});
	// It ends at its button, or with the boss furthest along.
	const bosses: readonly Kind[] = ['ai', 'k8s', 'mgmt'];
	const last = spawns.filter((one) => bosses.includes(one.kind)).sort((a, b) => b.x - a.x)[0];
	const goal: Spot | null = button ?? last ?? null;
	if (!start || !goal) throw new Error(`${map.id}: needs a start (@), and a button (F) or a boss`);
	if (ways.length !== outs.length) throw new Error(`${map.id}: every way down needs a way out`);
	const byX = (a: Spot, b: Spot) => a.x - b.x;
	outs.sort(byX);
	const doors = ways.sort(byX).map((way, index) => ({
		...way,
		to: outs[index] as Spot,
		lift: map.rows[way.y / TILE + 1]?.[way.x / TILE] !== '|',
	}));
	let from = 0;
	const zones = (map.zones ?? [{ until: cols, theme: 'server-room' as const }]).map((zone) => {
		const stretch: Zone = {
			from,
			to: zone.until * TILE,
			theme: zone.theme,
			sign: 'sign' in zone ? (zone.sign ?? null) : null,
			chase: 'chase' in zone ? (zone.chase ?? 0) : 0,
			ease:
				'ease' in zone && zone.ease
					? {
							from: zone.ease.from * TILE,
							to: zone.ease.until * TILE,
							chase: zone.ease.chase,
						}
					: null,
			flood:
				'flood' in zone && zone.flood
					? {
							from: zone.flood.from * TILE,
							to: zone.flood.until * TILE,
							rise: zone.flood.rise,
							top: zone.flood.top,
						}
					: null,
		};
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
		button,
		goal,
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
		clocks,
		poles,
		intro: map.intro ?? null,
		floors: floorsOf(map, tiles, cols, zones, doors),
	};
}

/**
 * Every cheat code a level has, and where it puts him. A floor of the building: where its lift
 * lets him out. Any other: the lowest air over ground in its column.
 */
function floorsOf(
	map: LevelMap,
	tiles: readonly Tile[],
	cols: number,
	zones: readonly Zone[],
	doors: readonly Door[],
): Map<string, Spot> {
	const floors = new Map<string, Spot>();
	for (const zone of zones) {
		const out = doors.find((door) => door.to.x >= zone.from && door.to.x < zone.to);
		if (zone.sign && out) floors.set(zone.sign, out.to);
	}
	const air = (col: number, row: number) => (tiles[row * cols + col] ?? 'air') === 'air';
	for (const [name, col] of Object.entries(map.floors ?? {})) {
		let row = map.rows.length - 2;
		while (row >= 0 && !(air(col, row) && !air(col, row + 1))) row--;
		if (row < 0) throw new Error(`${map.id}: cheat code ${name} has no ground under it`);
		floors.set(name, { x: col * TILE, y: row * TILE });
	}
	return floors;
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
