// What a cave looks and feels like, built from parts that any cave, or a generator, can combine.
// See docs/adr/0009-game-gravity-flyer.md
//
// A theme picks one of each:
// - walls: rounded and rough (rock), or square (a city, a station);
// - rock: how solid ground is painted (fill) and in which colours;
// - backdrop: the painted world behind the rock, seen through the air (backdrops.ts);
// - decor: things stuck to the rock (icicles, seaweed, crystals…), painted once;
// - ambience: things floating in the air (snow, bubbles, embers…), moving every frame;
// - physics: how heavy and how thick the world is, as multipliers of the normal values, and how
//   the ship handles in it (feel: rock, station, ice, water or space; see FEELS in ship.ts).
// Decor and ambience are only looks: the ship flies through them.

import { copy } from '../content/copy';
import type { BackdropId } from './backdrops';

/**
 * - solid: one colour, a lit edge and a few specks (style A);
 * - dither: darker the deeper into the rock, shaded with dots (style C);
 * - strata: wavy layers of colour, like sediment;
 * - plate: metal panels with seams and rivets, a lit edge and a hazard band (square walls);
 * - city: dark concrete with rows of windows, some lit (square walls).
 */
export type RockFill = 'solid' | 'dither' | 'strata' | 'plate' | 'city';

/**
 * Things stuck to the rock:
 * - spikes: hang from ceilings (icicles, stalactites);
 * - weeds: grow up from floors, wobbling;
 * - crystals: little sharp points on floors and ceilings;
 * - moss: a coat of colour on every floor;
 * - vines: hang from ceilings, with leaves;
 * - craters: rings inside the rock;
 * - neon: a line of light along every rooftop and underside.
 */
export type DecorKind = 'spikes' | 'weeds' | 'crystals' | 'moss' | 'vines' | 'craters' | 'neon';

/** Things floating in the air, drawn every frame, slower than the camera so they feel far away. */
export type AmbienceKind =
	'none' | 'twinkle' | 'bubbles' | 'snow' | 'embers' | 'fireflies' | 'sparkles' | 'dust';

/**
 * How the ship handles in a world: grippy rock, a station that grips harder still, slippery fast
 * ice, thick slow water, or space.
 */
export type Feel = 'rock' | 'station' | 'ice' | 'water' | 'space';

export interface Theme {
	id: string;
	/** A name for the gallery. */
	name: string;
	walls: 'round' | 'square';
	rock: {
		fill: RockFill;
		/**
		 * From the surface inwards (dither, strata); face, deep face, seam, rivet, vent and hazard
		 * (plate); concrete, seam, dark window, then the lit windows (city).
		 */
		colours: readonly string[];
		/** The outermost line of rock; the lit edge for plate. */
		edge: string;
		/** Specks for solid, the shaded edge for plate. */
		detail: string;
	};
	backdrop: BackdropId;
	decor: readonly { kind: DecorKind; colours: readonly string[]; density: number }[];
	ambience: { kind: AmbienceKind; colours: readonly string[]; count: number };
	physics: { gravity: number; drag: number; feel: Feel };
}

const NORMAL = { gravity: 1, drag: 1, feel: 'rock' } as const;
const STILL = { kind: 'none', colours: [], count: 0 } as const;

export const themes = {
	/** Style A: the first cave. */
	bedrock: {
		id: 'bedrock',
		name: copy.game.themes.bedrock,
		walls: 'round',
		rock: { fill: 'solid', colours: ['#996633'], edge: '#cc9966', detail: '#663300' },
		backdrop: 'moonlit',
		decor: [],
		ambience: STILL,
		physics: NORMAL,
	},
	/** A city at night: square towers of dark concrete, lit windows, neon along the rooftops. */
	nightShift: {
		id: 'nightShift',
		name: copy.game.themes.nightShift,
		walls: 'square',
		rock: {
			fill: 'city',
			colours: ['#1e1b2e', '#16141f', '#121019', '#ffcc66', '#66ccff', '#ff99cc', '#ffe6aa'],
			edge: '#4a4466',
			detail: '#121019',
		},
		backdrop: 'neonCity',
		decor: [{ kind: 'neon', colours: ['#ff3399', '#33e6ff', '#ffcc33'], density: 1 }],
		ambience: STILL,
		physics: NORMAL,
	},
	permafrost: {
		id: 'permafrost',
		name: copy.game.themes.permafrost,
		walls: 'round',
		rock: {
			fill: 'dither',
			colours: ['#ccffff', '#99ccff', '#6699cc', '#336699'],
			edge: '#ffffff',
			detail: '#6699cc',
		},
		backdrop: 'aurora',
		decor: [{ kind: 'spikes', colours: ['#ffffff', '#ccffff'], density: 0.18 }],
		ambience: { kind: 'snow', colours: ['#ffffff', '#ccccff'], count: 70 },
		physics: { gravity: 1, drag: 0.4, feel: 'ice' },
	},
	deepSpace: {
		id: 'deepSpace',
		name: copy.game.themes.deepSpace,
		walls: 'round',
		rock: { fill: 'solid', colours: ['#666666'], edge: '#999999', detail: '#555555' },
		backdrop: 'gasGiant',
		decor: [{ kind: 'craters', colours: ['#4d4d4d', '#808080'], density: 0.004 }],
		ambience: { kind: 'twinkle', colours: ['#ffffff', '#99ccff'], count: 40 },
		physics: { gravity: 0.45, drag: 0, feel: 'space' },
	},
	theDeep: {
		id: 'theDeep',
		name: copy.game.themes.theDeep,
		walls: 'round',
		rock: {
			fill: 'dither',
			colours: ['#cc9966', '#996666', '#663344', '#33192a'],
			edge: '#ffcc99',
			detail: '#663344',
		},
		backdrop: 'deepSea',
		decor: [{ kind: 'weeds', colours: ['#33cc66', '#339933', '#1f6f3f'], density: 0.12 }],
		ambience: { kind: 'bubbles', colours: ['#ccffff', '#99ccff'], count: 40 },
		physics: { gravity: 0.55, drag: 6, feel: 'water' },
	},
	hotMess: {
		id: 'hotMess',
		name: copy.game.themes.hotMess,
		walls: 'round',
		rock: {
			fill: 'dither',
			colours: ['#ff9900', '#cc3300', '#661a00', '#331100'],
			edge: '#ffff66',
			detail: '#661a00',
		},
		backdrop: 'volcanoes',
		decor: [{ kind: 'spikes', colours: ['#331100', '#661a00'], density: 0.08 }],
		ambience: { kind: 'embers', colours: ['#ffcc00', '#ff6600', '#ff3300'], count: 50 },
		physics: { gravity: 1.15, drag: 1, feel: 'rock' },
	},
	geode: {
		id: 'geode',
		name: copy.game.themes.geode,
		walls: 'round',
		rock: {
			fill: 'dither',
			colours: ['#9966cc', '#663399', '#4d2673', '#26133a'],
			edge: '#cc99ff',
			detail: '#4d2673',
		},
		backdrop: 'crystals',
		decor: [{ kind: 'crystals', colours: ['#66ffff', '#ff66ff', '#ffffff'], density: 0.09 }],
		ambience: { kind: 'sparkles', colours: ['#ffffff', '#ff99ff', '#99ffff'], count: 30 },
		physics: NORMAL,
	},
	overgrown: {
		id: 'overgrown',
		name: copy.game.themes.overgrown,
		walls: 'round',
		rock: {
			fill: 'strata',
			colours: ['#4d5933', '#3d4728', '#2e351f'],
			edge: '#669933',
			detail: '#2e351f',
		},
		backdrop: 'jungle',
		decor: [
			{ kind: 'moss', colours: ['#66cc33', '#339933'], density: 1 },
			{ kind: 'vines', colours: ['#339933', '#1f6f1f', '#66cc33'], density: 0.1 },
		],
		ambience: { kind: 'fireflies', colours: ['#ccff66', '#ffff99'], count: 25 },
		physics: NORMAL,
	},
	drySpell: {
		id: 'drySpell',
		name: copy.game.themes.drySpell,
		walls: 'round',
		rock: {
			fill: 'strata',
			colours: ['#e6b366', '#cc9944', '#b37a33', '#996633'],
			edge: '#ffe6b3',
			detail: '#996633',
		},
		backdrop: 'mesas',
		decor: [{ kind: 'spikes', colours: ['#b37a33', '#996633'], density: 0.04 }],
		ambience: { kind: 'dust', colours: ['#ffe6b3', '#e6b366'], count: 35 },
		physics: NORMAL,
	},
	/** A space station: square metal panels, rivets, a hazard band along every edge. */
	heavyMetal: {
		id: 'heavyMetal',
		name: copy.game.themes.heavyMetal,
		walls: 'square',
		rock: {
			fill: 'plate',
			colours: ['#5a6270', '#474e5a', '#363b45', '#8a94a4', '#2e333c', '#e6b800'],
			edge: '#c8d0dc',
			detail: '#2a2e36',
		},
		backdrop: 'orbital',
		decor: [],
		ambience: STILL,
		physics: { gravity: 1, drag: 1, feel: 'station' },
	},
} as const satisfies Record<string, Theme>;

export type ThemeId = keyof typeof themes;
