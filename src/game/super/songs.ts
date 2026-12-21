// Super Ale's songs: our own, written here note by note. One for each scenery, and one for a boss.
// See docs/adr/0018-game-super-ale.md ("Music")
import { type Score, type Song, score } from '../music';
import { beaten, isBoss } from './actors';
import { type Level, type Theme, zoneAt } from './level';
import type { Play } from './play';

/**
 * Level 1. Its theme is one bar, "da-da DEE, da, dum": every part is made of it, or answers it.
 * In D major, and fast.
 */
export const makeItBetter: Song = {
	bpm: 200,
	feel: {
		beat: 2,
		bass: 'R . . R R . 5 .',
		second: '. . 3 . . 5 . 3',
		drums: 'k t s t k t s t',
	},
	chords: {
		D: { root: 'D3', third: 'F#4', fifth: 'A4' },
		G: { root: 'G2', third: 'B4', fifth: 'G4' },
		A: { root: 'A2', third: 'E4', fifth: 'A4' },
		Em: { root: 'E2', third: 'G4', fifth: 'B4' },
		Bm: { root: 'B2', third: 'F#4', fifth: 'B4' },
	},
	intro: {
		chords: 'A A | A A',
		lead: ['A4 .  A4 .  A4 C#5 E5 .', 'A5 .  .  .  A5 A5 .  .'],
	},
	parts: {
		// The theme, the theme a step lower, the theme, and home.
		A: {
			chords: 'D D | Em A | D D | A D',
			lead: [
				'F#5 F#5 A5 . F#5 . D5 .',
				'E5 E5 G5 .  E5 .  C#5 .',
				'F#5 F#5 A5 . F#5 . D5 .',
				'E5 .  C#5 . D5 -  .  .',
			],
		},
		// Something else: long notes, one bar walking down three times, then a knock at the door.
		B: {
			chords: 'G G | D D | G G | A A',
			lead: [
				'B5 -  A5 G5 -  B5 -  .',
				'A5 -  G5 F#5 - A5 -  .',
				'G5 -  F#5 E5 - G5 -  .',
				'E5 .  E5 .  A5 A5 A5 .',
			],
		},
		// The theme again, in other clothes: it starts sad and climbs back to the top.
		C: {
			chords: 'Bm Bm | G G | Em A | A A',
			lead: [
				'D5 D5 F#5 . D5 .  B4 .',
				'D5 D5 G5 .  D5 .  B4 .',
				'E5 E5 G5 .  E5 .  C#5 .',
				'E5 .  A5 .  C#6 . A5 .',
			],
		},
		// A breath: only the head of the theme, and its echo an octave down.
		D: {
			chords: 'G G | A A | G G | A A',
			lead: [
				'D5 D5 G5 .  .  .  .  .',
				'E5 E5 A5 .  .  .  .  .',
				'D5 D5 G5 .  .  .  B5 .',
				'A5 .  E5 .  A5 A5 A5 .',
			],
			second: [
				'.  .  .  .  D4 D4 G4 .',
				'.  .  .  .  E4 E4 A4 .',
				'.  .  .  .  D4 D4 G4 .',
				'C#5 . C#5 . E5 E5 E5 .',
			],
		},
		// The theme with a friend: the second voice sings it too, a third below.
		A2: {
			chords: 'D D | Em A | D D | A D',
			lead: [
				'F#5 F#5 A5 . F#5 . D5 .',
				'E5 E5 G5 .  E5 .  C#5 .',
				'F#5 F#5 A5 . F#5 . D5 .',
				'E5 .  C#5 . D5 -  .  .',
			],
			second: [
				'D5 D5 F#5 . D5 .  B4 .',
				'C#5 C#5 E5 . C#5 . A4 .',
				'D5 D5 F#5 . D5 .  B4 .',
				'C#5 . A4 .  F#4 - .  .',
			],
		},
	},
	order: ['A', 'A', 'B', 'B', 'A', 'A', 'C', 'D', 'A2', 'A2', 'B', 'A2', 'C'],
};

/**
 * The frontend: calm, and glad to be here. Its theme climbs, "da, da-da-DEE", and stays up; in
 * the middle the band picks up and the melody goes for the top. In G major, every chord a
 * bright one.
 */
export const frontend: Song = {
	bpm: 120,
	feel: {
		beat: 2,
		bass: 'R - - - 5 - - -',
		second: '. 3 5 3 . 3 5 3',
		drums: 'k . t . . . t .',
	},
	waves: { lead: 0.5, second: 0.125 },
	chords: {
		G: { root: 'G2', third: 'B3', fifth: 'D4' },
		C: { root: 'C3', third: 'E4', fifth: 'G4' },
		D: { root: 'D3', third: 'F#4', fifth: 'A4' },
	},
	intro: {
		chords: 'G G | D D',
		lead: ['G5 -  -  -  B5 -  -  -', 'D6 -  -  -  -  -  .  .'],
	},
	parts: {
		// The theme, a step back down to rest, the theme going further, and a question.
		A: {
			chords: 'G G | C C | G G | D D',
			lead: [
				'D5 -  G5 A5 B5 -  -  -',
				'C6 -  B5 A5 G5 -  -  -',
				'D5 -  G5 A5 B5 -  D6 -',
				'C6 -  B5 -  A5 -  -  -',
			],
		},
		// The same, and its answer: home.
		A1: {
			chords: 'G G | C C | G G | D G',
			lead: [
				'D5 -  G5 A5 B5 -  -  -',
				'C6 -  B5 A5 G5 -  -  -',
				'D5 -  G5 A5 B5 -  D6 -',
				'C6 -  A5 -  G5 -  -  -',
			],
		},
		// The middle: the band picks up, and the melody reaches for the top twice, higher each time.
		B: {
			chords: 'C C | D D | G G | G G | C C | D D | G G | D D',
			feel: { bass: 'R . 5 . R . 5 .', drums: 'k . t t s . t t' },
			lead: [
				'E5 -  -  G5 -  -  C6 -',
				'D6 -  -  -  C6 B5 A5 -',
				'B5 -  -  D6 -  -  B5 -',
				'A5 -  G5 -  -  -  .  .',
				'E5 -  -  G5 -  -  C6 -',
				'D6 -  -  -  C6 B5 A5 -',
				'B5 -  -  D6 -  -  G5 A5',
				'B5 -  A5 -  D5 E5 F#5 .',
			],
		},
	},
	order: ['A', 'A1', 'B', 'A1'],
};

/**
 * The backend: the jungle. Drums first, a bass that does not let go, and over them a call on
 * five notes, "da, da-da DEE", that something answers. In E minor.
 */
export const backend: Song = {
	bpm: 100,
	feel: {
		beat: 4,
		bass: 'R . . R . . 7 . R . . R . 5 7 .',
		second: '. . . . 3 . . . . . . . 5 . . .',
		drums: 'k . o k . o s . k . o k . o s o',
	},
	waves: { lead: 0.5, second: 0.125 },
	chords: {
		Em: { root: 'E2', third: 'G4', fifth: 'B4' },
		C: { root: 'C3', third: 'E4', fifth: 'G4' },
		D: { root: 'D3', third: 'F#4', fifth: 'A4' },
		Am: { root: 'A2', third: 'C4', fifth: 'E4' },
		B: { root: 'B2', third: 'D#4', fifth: 'F#4' },
	},
	intro: {
		chords: 'Em Em | Em Em',
		lead: ['. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . B4 . D5 .'],
	},
	parts: {
		// The call, the call going higher, the call, and its answer.
		A: {
			chords: 'Em Em | Em Em | C C | D Em',
			lead: [
				'E5 . G5 A5 . B5 - . A5 G5 . E5 - . . .',
				'E5 . G5 A5 . B5 - . D6 B5 . A5 - . . .',
				'E5 . G5 A5 . B5 - . A5 G5 . E5 - . . .',
				'D5 . F#5 A5 . F#5 - . E5 - - - . . . .',
			],
		},
		// Something else, lower down: it creeps up a chord three times, then beats on the door.
		B: {
			chords: 'Am Am | Em Em | Am Am | B B',
			lead: [
				'A4 - - C5 - - E5 - D5 - C5 - A4 - . .',
				'G4 - - B4 - - E5 - D5 - B4 - G4 - . .',
				'A4 - - C5 - - E5 - G5 - E5 - C5 - . .',
				'B4 . B4 . D#5 . F#5 . B5 . . . B5 B5 . .',
			],
		},
		// The drums on their own.
		drums: {
			chords: 'Em Em | Em Em',
			lead: ['. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . B4 . D5 .'],
		},
	},
	order: ['A', 'A', 'B', 'A', 'drums'],
};

/**
 * DevOps: the dark land. Slow, low and in threes, like something very large marching. Its theme
 * leans on the note just above and falls: "DAAA, da-daaa, dum". In D minor.
 */
export const hell: Song = {
	bpm: 84,
	feel: {
		beat: 3,
		bass: 'R . . R . R R . . R . R',
		second: '5 - - - - - 5 - - - - -',
		drums: 'k . k s . k k . k s . .',
	},
	waves: { lead: 0.25, second: 0.5 },
	chords: {
		Dm: { root: 'D2', third: 'F3', fifth: 'A3' },
		Gm: { root: 'G2', third: 'A#3', fifth: 'D3' },
		Bb: { root: 'A#1', third: 'D3', fifth: 'F3' },
		A: { root: 'A1', third: 'C#3', fifth: 'E3' },
	},
	intro: {
		chords: 'Dm Dm | Dm Dm',
		lead: ['. . . . . . . . . . . .', 'D4 - - - - - A4 - - - - -'],
	},
	parts: {
		// The theme, a long low note, the theme higher, and a climb.
		A: {
			chords: 'Dm Dm | Dm Dm | Gm Gm | A A',
			lead: [
				'A4 - - - - A#4 A4 - - F4 - -',
				'D4 - - - - - - - - D4 E4 F4',
				'A#4 - - - - C5 A#4 - - G4 - -',
				'A4 - - - - - C#5 - - E5 - -',
			],
		},
		// The theme from the top, where it hurts most.
		A2: {
			chords: 'Dm Dm | Dm Dm | Bb Bb | A A',
			lead: [
				'D5 - - - - D#5 D5 - - A4 - -',
				'F4 - - - - - - - - F4 G4 A4',
				'A#4 - - - - C5 A#4 - - F4 - -',
				'E4 - - - - - A4 - - C#5 - -',
			],
		},
		// The march: "dum, da-dum" on one note, and up, four times, each a step higher.
		B: {
			chords: 'Dm Dm | Bb Bb | Gm Gm | A A',
			lead: [
				'D4 . D4 D4 - . F4 . F4 F4 - .',
				'F4 . F4 F4 - . A#4 . A#4 A#4 - .',
				'G4 . G4 G4 - . A#4 . A#4 A#4 - .',
				'A4 . A4 A4 - . C#5 - - E5 - -',
			],
		},
	},
	order: ['A', 'A2', 'B', 'B', 'A2'],
};

/**
 * Level 3: the city, and it is funky. A bass that pops, drums that never sit still, and a brass
 * riff that climbs through the note between the notes: "da, da, da-da-DEE, dah". In A minor.
 */
export const city: Song = {
	bpm: 108,
	feel: {
		beat: 4,
		bass: 'R . . R . . 8 . . R . 7 8 . 7 .',
		second: '. . . 3 . . 5 . . . 3 . . 5 . .',
		drums: 'k . t . s . t k . k t . s . t t',
	},
	waves: { lead: 0.25, second: 0.125 },
	chords: {
		Am: { root: 'A2', third: 'C4', fifth: 'E4' },
		D: { root: 'D3', third: 'F#4', fifth: 'A4' },
		F: { root: 'F2', third: 'A3', fifth: 'C4' },
		G: { root: 'G2', third: 'B3', fifth: 'D4' },
		E: { root: 'E2', third: 'G#3', fifth: 'B3' },
	},
	intro: {
		chords: 'E E | E E',
		lead: ['. . . . . . . . . . . . . . . .', '. . . . . . . . E5 . E5 . G5 . G#5 .'],
	},
	parts: {
		// The riff, its answer, the riff, and two shoves back to the start.
		A: {
			chords: 'Am Am | D D | Am Am | F G',
			lead: [
				'A4 . C5 . D5 D#5 E5 . . . G5 . E5 . . .',
				'F#5 . E5 . D5 . . A4 . . C5 . D5 . . .',
				'A4 . C5 . D5 D#5 E5 . . . G5 . E5 . . .',
				'F5 . . F5 . . A5 . G5 . . G5 . B5 . .',
			],
		},
		// Something else: a long high note and a tumble down, three times, then a climb.
		B: {
			chords: 'D D | Am Am | D D | E E',
			lead: [
				'A5 - - - . . F#5 . A5 . F#5 . D5 . . .',
				'G5 - - - . . E5 . G5 . E5 . C5 . . .',
				'A5 - - - . . F#5 . A5 . F#5 . D5 . . .',
				'E5 . E5 . G#5 . G#5 . B5 . B5 . D6 . . .',
			],
		},
		// The band on its own, and the brass only stabbing.
		C: {
			chords: 'Am Am | Am Am | D D | E E',
			lead: [
				'. . . . . . . . . . . . E5 . E5 .',
				'A5 . . . . . . . . . . . . . . .',
				'. . . . . . . . . . . . F#5 . F#5 .',
				'G#5 . . . B5 . . . E5 . . . . . . .',
			],
		},
	},
	order: ['A', 'A', 'B', 'A', 'C', 'B'],
};

/**
 * A boss: a fight. A bass that gallops and does not stop, and brass over it: a call on one note
 * that jumps, "da, da-da DAA", twice, the second higher. Then runs up the scale, each starting
 * higher than the last, with the drums rolling under them. In C minor.
 */
export const boss: Song = {
	bpm: 152,
	feel: {
		beat: 4,
		bass: 'R . R R R . R R R . R R R . R R',
		second: '. . 3 . . . 5 . . . 3 . . 5 . 5',
		drums: 'k . t t s . t t k . t k s . s s',
	},
	waves: { lead: 0.25, second: 0.125 },
	chords: {
		Cm: { root: 'C3', third: 'D#4', fifth: 'G4' },
		Ab: { root: 'G#2', third: 'C4', fifth: 'D#4' },
		Bb: { root: 'A#2', third: 'D4', fifth: 'F4' },
		G: { root: 'G2', third: 'B3', fifth: 'D4' },
	},
	intro: {
		chords: 'G G | G G',
		lead: [
			'G4 . G4 G4 G4 . G4 G4 G4 . G4 G4 B4 . D5 .',
			'G5 - - - - - - - G4 A4 B4 C5 D5 D#5 F5 G5',
		],
	},
	parts: {
		// The call, twice in a bar; a way down; the call again over another chord; and a fall.
		A: {
			chords: 'Cm Cm | Cm Cm | Ab Ab | G G',
			lead: [
				'C5 . C5 C5 D#5 - - . D5 . D5 D5 G5 - - .',
				'F5 - D#5 - D5 - C5 - D5 - - - . . G4 A#4',
				'C5 . C5 C5 D#5 - - . D5 . D5 D5 G#5 - - .',
				'G5 - F5 - D#5 - D5 - B4 . D5 . G5 . . .',
			],
		},
		// The climb: a run up, twice, on each of three chords, each a step higher; then the whole
		// scale in one breath. The drums roll at the end of every bar.
		B: {
			chords: 'Ab Ab | Bb Bb | Cm Cm | G G',
			feel: { drums: 'k . t t s . t t k . t t s s s s' },
			lead: [
				'G#4 A#4 C5 D#5 - - . . G#4 A#4 C5 D#5 - - . .',
				'A#4 C5 D5 F5 - - . . A#4 C5 D5 F5 - - . .',
				'C5 D5 D#5 G5 - - . . C5 D5 D#5 G5 - - . .',
				'G4 A4 B4 C5 D5 D#5 F5 G5 - - - - G5 . G5 .',
			],
		},
		// The call from the top, coming down a chord at a time, and a last jump.
		C: {
			chords: 'Cm Cm | Bb Bb | Ab Ab | G G',
			lead: [
				'G5 . G5 G5 C6 - - . A#5 . A#5 A#5 G5 - - .',
				'F5 . F5 F5 A#5 - - . G5 . G5 G5 F5 - - .',
				'D#5 . D#5 D#5 G#5 - - . G5 . G5 G5 D#5 - - .',
				'D5 . D5 D5 G5 - - . B4 . D5 . G5 . B5 .',
			],
		},
	},
	order: ['A', 'A', 'B', 'C', 'A', 'B'],
};

/**
 * Not in the game: the theme it had around the levels for an afternoon, kept for the page that
 * plays the songs. Its hook is the entrance's. A sitcom's opening: it
 * swings, over the four chords every such tune has, and the hook is "da, da-DAH, DAH, da-da":
 * the same shape on each of them. In F major.
 */
export const theme: Song = {
	bpm: 160,
	feel: {
		beat: 3,
		bass: 'R . . 5 . . 8 . . 5 . .',
		second: '. . 3 . . 5 . . 3 . . 5',
		drums: 'k . t s . t k . t s . t',
	},
	waves: { lead: 0.25, second: 0.5 },
	chords: {
		F: { root: 'F2', third: 'A3', fifth: 'C4' },
		Dm: { root: 'D3', third: 'F4', fifth: 'A4' },
		Bb: { root: 'A#2', third: 'D4', fifth: 'F4' },
		C: { root: 'C3', third: 'E4', fifth: 'G4' },
		G: { root: 'G2', third: 'B3', fifth: 'D4' },
		Gm: { root: 'G2', third: 'A#3', fifth: 'D4' },
	},
	intro: {
		chords: 'C C',
		lead: ['C5 . C5 E5 . G5 A#5 - . . . .'],
	},
	parts: {
		// The hook on each of the four chords, a little higher each time, and a wink.
		A: {
			chords: 'F F | Dm Dm | Bb Bb | C C',
			lead: [
				'C5 . C5 F5 - . A5 - . G5 . F5',
				'D5 . D5 F5 - . A5 - . G5 . F5',
				'D5 . D5 F5 - . A#5 - . A5 . G5',
				'E5 . G5 C6 - . A#5 - . G5 . E5',
			],
		},
		// The bridge: three steps up to a long note, three times, then all the way down.
		B: {
			chords: 'Bb Bb | F F | G G | C C',
			lead: [
				'D5 - . F5 - . A#5 - - - . .',
				'C5 - . F5 - . A5 - - - . .',
				'D5 - . G5 - . B5 - - - . .',
				'C6 . A#5 . G5 . E5 . . C5 D5 E5',
			],
		},
		// A pause for effect: only the head of the hook, twice, and the band left waiting; then
		// the whole of it, and the way back.
		C: {
			chords: 'Gm Gm | C C | F F | C C',
			lead: [
				'D5 . D5 G5 - . . . . . . .',
				'E5 . E5 G5 - . . . . . . .',
				'F5 . F5 A5 - . C6 - . A5 . F5',
				'G5 . E5 . C5 . . . . C5 D5 E5',
			],
		},
		// The hook with a friend: the second voice sings it too, just below.
		A2: {
			chords: 'F F | Dm Dm | Bb Bb | C C',
			lead: [
				'C5 . C5 F5 - . A5 - . G5 . F5',
				'D5 . D5 F5 - . A5 - . G5 . F5',
				'D5 . D5 F5 - . A#5 - . A5 . G5',
				'E5 . G5 C6 - . A#5 - . G5 . E5',
			],
			second: [
				'A4 . A4 C5 - . F5 - . E5 . C5',
				'A4 . A4 D5 - . F5 - . E5 . D5',
				'A#4 . A#4 D5 - . F5 - . F5 . D5',
				'C5 . E5 G5 - . G5 - . E5 . C5',
			],
		},
	},
	order: ['A', 'A', 'B', 'A', 'C', 'A2', 'B', 'A2'],
};

/**
 * Debugging: five seconds in which nothing can touch him, and this for as long as they last. A
 * gallop, as fast as the chip will go, two bright chords a step apart and a figure that
 * sparkles on each. In F, on its way somewhere.
 */
export const debugging: Song = {
	bpm: 168,
	feel: {
		beat: 4,
		bass: 'R . R R R . R R R . R R R . R R',
		second: '3 . 5 . 3 . 5 . 3 . 5 . 3 . 5 .',
		drums: 'k . t t s . t t k . t t s . t t',
	},
	waves: { lead: 0.25, second: 0.125 },
	chords: {
		F: { root: 'F2', third: 'A4', fifth: 'C5' },
		G: { root: 'G2', third: 'B4', fifth: 'D5' },
	},
	parts: {
		A: {
			chords: 'F F | G G | F F | G G',
			lead: [
				'A5 . A5 C6 A5 . F5 . A5 . A5 C6 A5 . F5 .',
				'B5 . B5 D6 B5 . G5 . B5 . B5 D6 B5 . G5 .',
				'A5 . A5 C6 A5 . F5 . A5 . A5 C6 A5 . F5 .',
				'B5 . D6 . B5 . D6 . G5 A5 B5 C6 D6 . D6 .',
			],
		},
	},
	order: ['A'],
};

/**
 * How the game begins: a few seconds, played once, as a sitcom brings a character on. A hook,
 * "da, da-DAH, DAH, da-da", a jump up, a tumble down, and "ta-da". It swings, in F.
 */
export const entrance: Song = {
	bpm: 160,
	once: true,
	feel: {
		beat: 3,
		bass: 'R . . 5 . . 8 . . 5 . .',
		second: '. . 3 . . 5 . . 3 . . 5',
		drums: 'k . t s . t k . t s . t',
	},
	waves: { lead: 0.25, second: 0.5 },
	chords: {
		F: { root: 'F2', third: 'A3', fifth: 'C4' },
		Bb: { root: 'A#2', third: 'D4', fifth: 'F4' },
		C: { root: 'C3', third: 'E4', fifth: 'G4' },
	},
	parts: {
		A: {
			chords: 'F F | Bb Bb | C C | F F',
			feel: { drums: 'k . t s . t k . t s . t' },
			lead: [
				'C5 . C5 F5 - . A5 - . G5 . F5',
				'D5 . F5 A#5 - . D6 - - . . .',
				'C6 . A#5 . G5 . E5 . G5 . A#5 .',
				'A5 - - . . C5 F5 - - - - .',
			],
		},
		// The band stops with him: one last thump, and nothing.
		end: {
			chords: 'F F',
			feel: {
				bass: 'R - - . . . . . . . . .',
				second: '3 - - . . . . . . . . .',
				drums: 'k . . . . . . . . . . .',
			},
			lead: ['F5 - - . . . . . . . . .'],
		},
	},
	order: ['A', 'end'],
};

/**
 * How the game ends, on its last screen: a fanfare, played once. Straight up the chord, round
 * the houses and home. In C.
 */
export const finale: Song = {
	bpm: 176,
	once: true,
	feel: {
		beat: 2,
		bass: 'R . 5 . R . 5 .',
		second: '. 3 . 5 . 3 . 5',
		drums: 'k t s t k t s t',
	},
	waves: { lead: 0.25, second: 0.5 },
	chords: {
		C: { root: 'C3', third: 'E4', fifth: 'G4' },
		F: { root: 'F2', third: 'A3', fifth: 'C4' },
		G: { root: 'G2', third: 'B3', fifth: 'D4' },
	},
	parts: {
		A: {
			chords: 'C C | F G | C C | G G',
			lead: [
				'G4 C5 E5 G5 - E5 G5 .',
				'A5 - F5 A5 G5 - B5 .',
				'C6 - G5 E5 C5 - E5 G5',
				'F5 . D5 . B4 . D5 .',
			],
		},
		end: {
			chords: 'C C',
			feel: { bass: 'R - . . . . . .', second: '3 - . . . . . .', drums: 'k . . . . . . .' },
			lead: ['C5 - - . . . . .'],
		},
	},
	order: ['A', 'end'],
};

/** What the page plays beside the songs. */
export const EXTRAS = {
	Debugging: debugging,
	Entrance: entrance,
	Finale: finale,
	'Theme (not in the game)': theme,
};

/** Every song, by name, for the page that plays them (`jukebox.html`). */
export const SONGS = {
	'Level 1': makeItBetter,
	Frontend: frontend,
	Backend: backend,
	DevOps: hell,
	'Level 3': city,
	Boss: boss,
};

/** The two played once: as the game begins, and on the last screen of its ending. */
export const ENTRANCE = score(entrance);
export const FINALE = score(finale);

const BOSS = score(boss);
const DEBUGGING = score(debugging);
const CITY = score(city);

/** Each scenery's song. */
const SCORES: Record<Theme, Score> = {
	'server-room': score(makeItBetter),
	frontend: score(frontend),
	backend: score(backend),
	hell: score(hell),
	berlin: CITY,
	office: CITY,
};

/**
 * The song for where he is: the scenery's, or the boss's own while one is awake. Debugging has
 * its own, over either.
 */
export function songOf(level: Level, play: Play): Score {
	if (play.debug) return DEBUGGING;
	const fight = play.actors.some(
		(actor) => isBoss(actor) && actor.mode !== 'wait' && !beaten(actor),
	);
	return fight ? BOSS : SCORES[zoneAt(level, play.hero.x).theme];
}
