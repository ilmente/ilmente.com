// What a cave looks and feels like, built from parts that any cave, or a generator, can combine.
// See docs/adr/0009-game-gravity-flyer.md
//
// A theme picks one of each:
// - rock: how solid ground is painted (fill) and in which colours;
// - sky: what fills the air behind everything;
// - decor: things stuck to the rock (icicles, seaweed, crystals…), painted once;
// - ambience: things floating in the air (snow, bubbles, embers…), moving every frame;
// - physics: how heavy and how thick the world is, as multipliers of the normal values.
// Decor and ambience are only looks: the ship flies through them.

import { copy } from '../content/copy';

/**
 * - solid: one colour, a lit edge and a few specks (style A);
 * - dither: darker the deeper into the rock, shaded with dots (style C);
 * - bevel: raised edges like the desktop's buttons (style D);
 * - strata: wavy layers of colour, like sediment.
 */
export type RockFill = 'solid' | 'dither' | 'bevel' | 'strata';

/** flat: one colour; gradient: dithered from top to bottom; stars: one colour with stars in it. */
export type SkyFill = 'flat' | 'gradient' | 'stars';

/**
 * Things stuck to the rock:
 * - spikes: hang from ceilings (icicles, stalactites);
 * - weeds: grow up from floors, wobbling;
 * - crystals: little sharp points on floors and ceilings;
 * - moss: a coat of colour on every floor;
 * - vines: hang from ceilings, with leaves;
 * - craters: rings inside the rock.
 */
export type DecorKind = 'spikes' | 'weeds' | 'crystals' | 'moss' | 'vines' | 'craters';

/** Things floating in the air, drawn every frame, slower than the camera so they feel far away. */
export type AmbienceKind =
	'none' | 'twinkle' | 'bubbles' | 'snow' | 'embers' | 'fireflies' | 'sparkles' | 'dust';

export interface Theme {
	id: string;
	/** A name for the gallery. */
	name: string;
	rock: {
		fill: RockFill;
		/** From the surface inwards (dither, strata), or face, highlight and shadow (bevel). */
		colours: readonly string[];
		/** The outermost line of rock; the lit edge for bevel. */
		edge: string;
		/** Specks for solid, the dark edge for bevel. */
		detail: string;
	};
	sky: { fill: SkyFill; colours: readonly string[] };
	decor: readonly { kind: DecorKind; colours: readonly string[]; density: number }[];
	ambience: { kind: AmbienceKind; colours: readonly string[]; count: number };
	physics: { gravity: number; drag: number };
}

const NORMAL = { gravity: 1, drag: 1 } as const;
const STILL = { kind: 'none', colours: [], count: 0 } as const;

export const themes = {
	/** Style A: the first cave. */
	bedrock: {
		id: 'bedrock',
		name: copy.game.themes.bedrock,
		rock: { fill: 'solid', colours: ['#996633'], edge: '#cc9966', detail: '#663300' },
		sky: { fill: 'flat', colours: ['#000033'] },
		decor: [],
		ambience: STILL,
		physics: NORMAL,
	},
	/** Style C: grey stone and a night sky, shaded with dots. */
	nightShift: {
		id: 'nightShift',
		name: copy.game.themes.nightShift,
		rock: {
			fill: 'dither',
			colours: ['#808080', '#606060', '#404040', '#202020'],
			edge: '#c0c0c0',
			detail: '#404040',
		},
		sky: { fill: 'gradient', colours: ['#000033', '#000066', '#003399'] },
		decor: [{ kind: 'spikes', colours: ['#808080', '#606060'], density: 0.05 }],
		ambience: STILL,
		physics: NORMAL,
	},
	/** Style D: a cave cut out of the desktop. */
	doors: {
		id: 'doors',
		name: copy.game.themes.doors,
		rock: {
			fill: 'bevel',
			colours: ['#c0c0c0', '#dfdfdf', '#808080'],
			edge: '#ffffff',
			detail: '#000000',
		},
		sky: { fill: 'flat', colours: ['#009999'] },
		decor: [],
		ambience: STILL,
		physics: NORMAL,
	},
	permafrost: {
		id: 'permafrost',
		name: copy.game.themes.permafrost,
		rock: {
			fill: 'dither',
			colours: ['#ccffff', '#99ccff', '#6699cc', '#336699'],
			edge: '#ffffff',
			detail: '#6699cc',
		},
		sky: { fill: 'gradient', colours: ['#001a33', '#003366'] },
		decor: [{ kind: 'spikes', colours: ['#ffffff', '#ccffff'], density: 0.18 }],
		ambience: { kind: 'snow', colours: ['#ffffff', '#ccccff'], count: 70 },
		physics: { gravity: 1, drag: 0.4 },
	},
	deepSpace: {
		id: 'deepSpace',
		name: copy.game.themes.deepSpace,
		rock: { fill: 'solid', colours: ['#666666'], edge: '#999999', detail: '#555555' },
		sky: { fill: 'stars', colours: ['#000000', '#ffffff', '#ffff99', '#99ccff'] },
		decor: [{ kind: 'craters', colours: ['#4d4d4d', '#808080'], density: 0.004 }],
		ambience: { kind: 'twinkle', colours: ['#ffffff', '#99ccff'], count: 40 },
		physics: { gravity: 0.45, drag: 0 },
	},
	theDeep: {
		id: 'theDeep',
		name: copy.game.themes.theDeep,
		rock: {
			fill: 'dither',
			colours: ['#cc9966', '#996666', '#663344', '#33192a'],
			edge: '#ffcc99',
			detail: '#663344',
		},
		sky: { fill: 'gradient', colours: ['#33cccc', '#0099cc', '#006699', '#003366', '#001a33'] },
		decor: [{ kind: 'weeds', colours: ['#33cc66', '#339933', '#1f6f3f'], density: 0.12 }],
		ambience: { kind: 'bubbles', colours: ['#ccffff', '#99ccff'], count: 40 },
		physics: { gravity: 0.55, drag: 6 },
	},
	hotMess: {
		id: 'hotMess',
		name: copy.game.themes.hotMess,
		rock: {
			fill: 'dither',
			colours: ['#ff9900', '#cc3300', '#661a00', '#331100'],
			edge: '#ffff66',
			detail: '#661a00',
		},
		sky: { fill: 'gradient', colours: ['#1a0000', '#4d0000', '#801a00'] },
		decor: [{ kind: 'spikes', colours: ['#331100', '#661a00'], density: 0.08 }],
		ambience: { kind: 'embers', colours: ['#ffcc00', '#ff6600', '#ff3300'], count: 50 },
		physics: { gravity: 1.15, drag: 1 },
	},
	geode: {
		id: 'geode',
		name: copy.game.themes.geode,
		rock: {
			fill: 'dither',
			colours: ['#9966cc', '#663399', '#4d2673', '#26133a'],
			edge: '#cc99ff',
			detail: '#4d2673',
		},
		sky: { fill: 'flat', colours: ['#0d0019'] },
		decor: [{ kind: 'crystals', colours: ['#66ffff', '#ff66ff', '#ffffff'], density: 0.09 }],
		ambience: { kind: 'sparkles', colours: ['#ffffff', '#ff99ff', '#99ffff'], count: 30 },
		physics: NORMAL,
	},
	overgrown: {
		id: 'overgrown',
		name: copy.game.themes.overgrown,
		rock: {
			fill: 'strata',
			colours: ['#4d5933', '#3d4728', '#2e351f'],
			edge: '#669933',
			detail: '#2e351f',
		},
		sky: { fill: 'gradient', colours: ['#001a0d', '#00331a'] },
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
		rock: {
			fill: 'strata',
			colours: ['#e6b366', '#cc9944', '#b37a33', '#996633'],
			edge: '#ffe6b3',
			detail: '#996633',
		},
		sky: { fill: 'gradient', colours: ['#ff9966', '#cc6666', '#663366'] },
		decor: [{ kind: 'spikes', colours: ['#b37a33', '#996633'], density: 0.04 }],
		ambience: { kind: 'dust', colours: ['#ffe6b3', '#e6b366'], count: 35 },
		physics: NORMAL,
	},
} as const satisfies Record<string, Theme>;

export type ThemeId = keyof typeof themes;
