// The map: three places joined by roads, and the hero walking between them. Pure rules.
// See docs/adr/0018-game-super-ale.md
import { DT } from '../frame';
import type { Spot } from './level';

/**
 * A place on the map: where the hero stands when he is there (his feet, in map pixels) and
 * the level behind it, by id.
 */
export interface Place extends Spot {
	id: 'code-town' | 'stack-valley' | 'release-city';
	level: string;
}

export const PLACES: readonly Place[] = [
	{ id: 'code-town', level: 'make-it-better', x: 80, y: 190 },
	{ id: 'stack-valley', level: 'one-checkbox', x: 257, y: 146 },
	{ id: 'release-city', level: 'not-on-a-friday', x: 452, y: 200 },
];

/** The road from each place to the next: its corners, both ends included. */
export const ROADS: readonly (readonly Spot[])[] = [
	[PLACES[0] as Spot, { x: 176, y: 190 }, { x: 176, y: 146 }, PLACES[1] as Spot],
	[PLACES[1] as Spot, { x: 326, y: 146 }, { x: 326, y: 200 }, PLACES[2] as Spot],
];

/** How fast he walks on the map, in px/s. */
export const MAP_PACE = 100;

const lengthOf = (road: readonly Spot[]) =>
	road.slice(1).reduce((sum, corner, index) => {
		const from = road[index] as Spot;
		return sum + Math.abs(corner.x - from.x) + Math.abs(corner.y - from.y);
	}, 0);

/**
 * Where he is on the map: standing at place `at` (then `to` is the same), or `gone` pixels along
 * the road from `at` to the place next to it, `to`.
 */
export interface Trip {
	at: number;
	to: number;
	gone: number;
}

export const standingAt = (place: number): Trip => ({ at: place, to: place, gone: 0 });

export const walking = (trip: Trip) => trip.at !== trip.to;

/** The road he is on, laid out in the direction he is walking it. */
function roadOf(trip: Trip): readonly Spot[] {
	const road = ROADS[Math.min(trip.at, trip.to)] ?? [];
	return trip.to > trip.at ? road : [...road].reverse();
}

/**
 * Setting off towards the next place (`way` 1) or the one before (-1). At either end of the map
 * there is nowhere further to go. On the road, the other way turns him round where he is.
 */
export function head(trip: Trip, way: 1 | -1): Trip {
	if (walking(trip)) {
		if (Math.sign(trip.to - trip.at) === way) return trip;
		return { at: trip.to, to: trip.at, gone: lengthOf(roadOf(trip)) - trip.gone };
	}
	const to = trip.at + way;
	return to < 0 || to >= PLACES.length ? trip : { at: trip.at, to, gone: 0 };
}

/** One fixed step along the road; at its end he is standing in the next place. */
export function travel(trip: Trip): Trip {
	if (!walking(trip)) return trip;
	const gone = trip.gone + MAP_PACE * DT;
	return gone >= lengthOf(roadOf(trip)) ? standingAt(trip.to) : { ...trip, gone };
}

/** Where his feet are, and which way he faces. */
export function whereOn(trip: Trip): Spot & { facing: 1 | -1 } {
	const here = PLACES[trip.at] as Place;
	if (!walking(trip)) return { x: here.x, y: here.y, facing: 1 };
	const road = roadOf(trip);
	let left = trip.gone;
	for (let index = 1; index < road.length; index++) {
		const from = road[index - 1] as Spot;
		const to = road[index] as Spot;
		const span = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
		if (left <= span || index === road.length - 1) {
			const part = span ? Math.min(left / span, 1) : 1;
			return {
				x: from.x + (to.x - from.x) * part,
				y: from.y + (to.y - from.y) * part,
				// On a stretch that goes up or down, he keeps facing the way the road as a whole goes.
				facing: (to.x === from.x ? trip.to > trip.at : to.x > from.x) ? 1 : -1,
			};
		}
		left -= span;
	}
	return { x: here.x, y: here.y, facing: 1 };
}

/** What is fixed: the ids of the levels finished. What the machine remembers. */
export type Fixed = readonly string[];

export const isFixed = (value: unknown): value is Fixed =>
	Array.isArray(value) && value.every((level) => typeof level === 'string');

export const isFixedAt = (fixed: Fixed, place: Place) => fixed.includes(place.level);

/** The same list with one more level in it. */
export const withFixed = (fixed: Fixed, level: string): Fixed =>
	fixed.includes(level) ? fixed : [...fixed, level];

export const fixedCount = (fixed: Fixed) =>
	PLACES.filter((place) => isFixedAt(fixed, place)).length;

/** All three. */
export const allFixed = (fixed: Fixed) => fixedCount(fixed) === PLACES.length;

/**
 * Whether finishing `level` is what brings the ending: it is the last of the three still to fix,
 * whichever that is and whatever order the others were done in. Finishing one again, with all
 * three already fixed, is not.
 */
export const endsGame = (before: Fixed, level: string) =>
	!allFixed(before) && allFixed(withFixed(before, level));

/** The place a level is behind, by where it comes in the list. */
export const placeOf = (levelId: string) =>
	Math.max(
		PLACES.findIndex((place) => place.level === levelId),
		0,
	);
