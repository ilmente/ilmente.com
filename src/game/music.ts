// The games' music: a song written out as text, laid out step by step, and played on the chip a
// little ahead of the clock, round and round.
// See docs/adr/0018-game-super-ale.md ("Music")
import { isOff, KEYS, load, save } from '../os/storage';
import { beep, hiss, note, soon, type Wave } from './chip';

let off: boolean | null = null;

/** Whether the visitor has switched the music off, and kept the other sounds. The machine remembers. */
export const isMusicOff = (): boolean => {
	off ??= load(KEYS.music, isOff) === 'off';
	return off;
};

export function setMusicOff(value: boolean) {
	off = value;
	save(KEYS.music, value ? 'off' : undefined);
}

/** A chord: the bass's note, and the two the second voice plays when it is left to itself. */
export interface Chord {
	root: string;
	third: string;
	fifth: string;
}

/**
 * How a song goes under its melody: one bar of each of the three that are not written out, a
 * token to a step, played over whatever chord the step is in. `-` holds, `.` is silence.
 */
export interface Feel {
	/** Steps to a beat: 2 is straight, 3 swings, 4 is busy. A bar is four beats. */
	beat: 2 | 3 | 4;
	/** `R` the chord's root, `m3` `3` `4` `5` `6` `7` `8` that far above it. */
	bass: string;
	/** `3` and `5`: the chord's own two notes. */
	second: string;
	/** `k` a thump, `s` a snare, `t` a tick, `o` a tom. */
	drums: string;
}

/**
 * Some bars of a song. `chords` names two to a bar, bars apart by `|`. A bar of a voice is a
 * token to a step: a note's name starts it, `-` holds it, `.` is silence.
 */
export interface Part {
	chords: string;
	lead: readonly string[];
	/** The second voice written out; without it, it goes as the song's feel says. */
	second?: readonly string[];
	/** Where this part goes otherwise than the song: busier, or barer. The beat stays the song's. */
	feel?: Partial<Omit<Feel, 'beat'>>;
}

export interface Song {
	/** Beats a minute. */
	bpm: number;
	feel: Feel;
	chords: Record<string, Chord>;
	/** What the melody and the second voice are played on. Otherwise a square and a thinner pulse. */
	waves?: Partial<Record<'lead' | 'second', Wave>>;
	/** Played once, before the loop. */
	intro?: Part;
	/** A jingle: its parts are played through once, and that is all. */
	once?: boolean;
	parts: Record<string, Part>;
	/** The loop: the names of its parts, in turn. A part can come back as often as it likes. */
	order: readonly string[];
}

export type Voice = 'lead' | 'second' | 'bass';
export type Drum = 'thump' | 'snare' | 'tick' | 'tom';

export interface Note {
	voice: Voice;
	/** Hz. */
	pitch: number;
	/** How long it sounds, in steps. */
	steps: number;
}

/** What starts on one step. */
export interface Step {
	notes: readonly Note[];
	/** `undefined` where the drums are silent. */
	drum: Drum | undefined;
	/** The part this step is in, as the song names it. */
	part: string;
}

/** A song laid out: every step of its intro, and of its loop. */
export interface Score {
	/** Seconds a step. */
	step: number;
	waves: Record<Voice, Wave>;
	intro: readonly Step[];
	loop: readonly Step[];
	/** Played through once, with nothing after it. */
	once: boolean;
}

/** How much of its steps a note sounds for: short and bouncy, or sung. */
const SHORT = 0.6;
const SUNG = 0.9;

/** The bass's tokens: how many semitones above the chord's root. */
const ABOVE: Record<string, number> = {
	R: 0,
	m3: 3,
	'3': 4,
	'4': 5,
	'5': 7,
	'6': 9,
	'7': 10,
	'8': 12,
};
const DRUM: Record<string, Drum> = { k: 'thump', s: 'snare', t: 'tick', o: 'tom' };

const tokens = (text: string) => text.trim().split(/\s+/);

/** How many steps the token at `at` lasts: itself, and every `-` after it. */
const held = (line: readonly string[], at: number) => {
	let steps = 1;
	while (line[at + steps] === '-') steps++;
	return steps;
};

function lay(name: string, part: Part, song: Song): Step[] {
	const { chords } = song;
	const feel = { ...song.feel, ...part.feel };
	const bar = feel.beat * 4;
	const half = bar / 2;
	const halves = part.chords.split('|').flatMap(tokens);
	const notes: Note[][] = Array.from({ length: halves.length * half }, () => []);
	const write = (voice: Voice, bars: readonly string[]) => {
		const line = bars.flatMap(tokens);
		if (line.length !== notes.length)
			throw new Error(`${name}: ${voice} is ${line.length} steps long, its chords ${notes.length}`);
		line.forEach((token, at) => {
			if (token === '.' || token === '-') return;
			notes[at]?.push({ voice, pitch: note(token), steps: held(line, at) * SUNG });
		});
	};
	write('lead', part.lead);
	if (part.second) write('second', part.second);

	const bass = tokens(feel.bass);
	const second = tokens(feel.second);
	const drums = tokens(feel.drums);
	for (const [voice, line] of Object.entries({ bass, second, drums }))
		if (line.length !== bar)
			throw new Error(`the feel's ${voice} is ${line.length} steps, a bar ${bar}`);

	return notes.map((starting, at) => {
		const chord = chords[halves[Math.floor(at / half)] ?? ''];
		if (!chord) throw new Error(`${name}: no chord called ${halves[Math.floor(at / half)]}`);
		const spot = at % bar;
		const low = ABOVE[bass[spot] ?? ''];
		if (low !== undefined)
			starting.push({
				voice: 'bass',
				pitch: note(chord.root) * 2 ** (low / 12),
				steps: held(bass, spot) * SUNG,
			});
		const tone = second[spot] === '3' ? chord.third : second[spot] === '5' ? chord.fifth : null;
		if (tone && !part.second) {
			const steps = held(second, spot);
			starting.push({
				voice: 'second',
				pitch: note(tone),
				steps: steps * (steps > 1 ? SUNG : SHORT),
			});
		}
		return { notes: starting, drum: DRUM[drums[spot] ?? ''], part: name };
	});
}

/** A song, laid out step by step. It throws if a voice and its chords are not the same length. */
export function score(song: Song): Score {
	const loop = song.order.flatMap((name) => {
		const part = song.parts[name];
		if (!part) throw new Error(`no part called ${name}`);
		return lay(name, part, song);
	});
	return {
		step: 60 / song.bpm / song.feel.beat,
		waves: { lead: song.waves?.lead ?? 0.5, second: song.waves?.second ?? 0.25, bass: 'triangle' },
		intro: song.intro ? lay('intro', song.intro, song) : [],
		loop,
		once: song.once ?? false,
	};
}

/**
 * The `count`th step of a song from its start: the intro once, then the loop for ever. A jingle
 * has nothing after its last.
 */
export function stepAt({ intro, loop, once }: Score, count: number): Step | undefined {
	if (count < intro.length) return intro[count];
	const at = count - intro.length;
	return once ? loop[at] : loop[at % loop.length];
}

/**
 * How loud each voice is. Well under the sound effects and anyone talking (owner: "it tends to
 * drown the sound effects, and… the speaking of people as well"): it is background music.
 */
const VOLUME: Record<Voice, number> = { lead: 0.04, second: 0.02, bass: 0.09 };

const DRUMS: Record<Drum, { from: number; to?: number; time: number; volume: number }> = {
	thump: { from: 0.12, to: 0.03, time: 0.09, volume: 0.06 },
	snare: { from: 0.7, to: 0.4, time: 0.08, volume: 0.03 },
	tick: { from: 1, time: 0.025, volume: 0.013 },
	tom: { from: 0.22, to: 0.1, time: 0.1, volume: 0.05 },
};

/** How far ahead of the clock the steps are handed to the chip, in seconds. */
const AHEAD = 0.25;

/** What plays a score: one song at a time, picked up where it was left. */
export interface Jukebox {
	/**
	 * To be called again and again while the song should be heard, at least every `AHEAD` seconds:
	 * the game's loop does. Another score than the last starts from its top. `level` is how loud,
	 * of what it usually is: less while something should be heard over it.
	 */
	play(score: Score, level?: number): void;
	/** Not now: the song stops within a quarter of a second, and keeps its place. */
	rest(): void;
	/** Back to the top, for the next `play`. */
	rewind(): void;
	/** The part last handed to the chip, as the song names it. */
	part(): string | null;
}

export function jukebox(): Jukebox {
	let playing: Score | null = null;
	/** Steps played so far. */
	let count = 0;
	/** When the next step is due, on the chip's clock; `null` while resting. */
	let next: number | null = null;
	let part: string | null = null;
	return {
		play(wanted, level = 1) {
			if (wanted !== playing) {
				playing = wanted;
				count = 0;
				next = null;
			}
			// With the music or the sound off, or before the first key, it waits where it is.
			const at = isMusicOff() ? null : soon();
			if (at === null) {
				next = null;
				return;
			}
			// Starting, or so late that the gap would be heard as a stumble: from now.
			if (next === null || next < at) next = at;
			while (next < at + AHEAD) {
				const step = stepAt(wanted, count);
				for (const one of step?.notes ?? [])
					beep(next, {
						wave: wanted.waves[one.voice],
						from: one.pitch,
						time: one.steps * wanted.step,
						volume: VOLUME[one.voice] * level,
					});
				if (step?.drum) {
					const drum = DRUMS[step.drum];
					hiss(next, { ...drum, volume: drum.volume * level });
				}
				part = step?.part ?? part;
				next += wanted.step;
				count++;
			}
		},
		rest() {
			next = null;
		},
		rewind() {
			count = 0;
			next = null;
			part = null;
		},
		part: () => part,
	};
}
