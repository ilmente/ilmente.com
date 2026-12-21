import { describe, expect, it } from 'vitest';
import { note } from '../chip';
import { type Song, score, stepAt } from '../music';
import { spawn } from './actors';
import type { Level } from './level';
import { startPlay } from './play';
import { levels } from './rooms';
import { makeItBetter, SONGS, songOf } from './songs';

/** The pitches the melody starts, step by step: 0 where it starts none. */
const melody = (steps: readonly { notes: readonly { voice: string; pitch: number }[] }[]) =>
	steps.map((step) => step.notes.find((one) => one.voice === 'lead')?.pitch ?? 0);

const BAR = 8;

describe("level 1's song", () => {
	const laid = score(makeItBetter);
	const theme = melody(laid.loop.slice(0, BAR));

	it('is an intro of two bars and a loop of about a minute', () => {
		expect(laid.intro).toHaveLength(2 * BAR);
		expect(laid.loop).toHaveLength(makeItBetter.order.length * 4 * BAR);
		const seconds = laid.loop.length * laid.step;
		expect(seconds).toBeGreaterThan(55);
		expect(seconds).toBeLessThan(70);
	});

	it('plays the intro once, then the loop for ever', () => {
		expect(stepAt(laid, 0)).toBe(laid.intro[0]);
		expect(stepAt(laid, laid.intro.length)).toBe(laid.loop[0]);
		expect(stepAt(laid, laid.intro.length + laid.loop.length)).toBe(laid.loop[0]);
		expect(stepAt(laid, laid.intro.length + 3 * laid.loop.length + 5)).toBe(laid.loop[5]);
	});

	it('opens every A on its theme, and comes back to it more often than to anything else', () => {
		expect(theme.slice(0, 3)).toEqual([note('F#5'), note('F#5'), note('A5')]);
		const bars = Array.from({ length: laid.loop.length / BAR }, (_, bar) =>
			laid.loop.slice(bar * BAR, (bar + 1) * BAR),
		);
		const themes = bars.filter((bar) => melody(bar).join() === theme.join());
		// Twice in each of the seven As.
		expect(themes).toHaveLength(14);
		for (const bar of themes) expect(bar[0]?.part).toMatch(/^A/);
		// And its shape, "da-da DEE, da, dum", in more than half of all the bars.
		const shape = (bar: typeof laid.loop) =>
			melody(bar)
				.map((pitch) => (pitch ? 'x' : '.'))
				.join('');
		const shaped = bars.filter((bar) => shape(bar) === shape(laid.loop.slice(0, BAR)));
		expect(shaped.length).toBeGreaterThan(bars.length / 2);
	});

	it('keeps the bass and the drums going under every bar', () => {
		for (const [at, step] of [...laid.intro, ...laid.loop].entries()) {
			if (at % 4 === 0) {
				expect(step.notes.some((one) => one.voice === 'bass')).toBe(true);
				expect(step.drum).toBe('thump');
			}
		}
	});

	it('gives the second voice the chords off the beat, unless its line is written out', () => {
		const second = (part: string) =>
			laid.loop
				.filter((step) => step.part === part)
				.slice(0, BAR)
				.map((step) => step.notes.some((one) => one.voice === 'second'));
		expect(second('A')).toEqual([false, false, true, false, false, true, false, true]);
		// With the theme, a third below: on the theme's own steps.
		expect(second('A2')).toEqual(theme.map((pitch) => pitch > 0));
	});
});

describe('a song written wrong', () => {
	const broken = (change: Partial<Song>): Song => ({ ...makeItBetter, ...change });

	it('is refused: a voice shorter than its chords, a chord or a part with no name', () => {
		expect(() => score(broken({ intro: { chords: 'A A | A A', lead: ['A4 . . .'] } }))).toThrow(
			/intro: lead is 4 steps long, its chords 16/,
		);
		expect(() => score(broken({ intro: { chords: 'H H', lead: ['. . . . . . . .'] } }))).toThrow(
			/no chord called H/,
		);
		expect(() => score(broken({ order: ['A', 'Z'] }))).toThrow(/no part called Z/);
	});
});

describe('every song', () => {
	const laid = Object.entries(SONGS).map(([name, song]) => ({ name, song, laid: score(song) }));

	it('is written right: every voice as long as its chords, every chord and part named', () => {
		expect(laid.map((one) => one.name)).toEqual([
			'Level 1',
			'Frontend',
			'Backend',
			'DevOps',
			'Level 3',
			'Boss',
			'Theme',
		]);
		for (const one of laid) expect(one.laid.loop.length % (one.song.feel.beat * 4)).toBe(0);
	});

	it('loops in half a minute to a little over one', () => {
		for (const one of laid) {
			const seconds = one.laid.loop.length * one.laid.step;
			expect(seconds, one.name).toBeGreaterThan(30);
			expect(seconds, one.name).toBeLessThan(70);
		}
	});

	it('comes back to its first part: more of the loop is that part than any other', () => {
		for (const { name, song } of laid) {
			const first = song.order[0] ?? '';
			// A part and its variations share a letter: A, A1, A2.
			const family = (part: string) => part[0];
			const mine = song.order.filter((part) => family(part) === family(first)).length;
			expect(mine, name).toBeGreaterThanOrEqual(song.order.length / 2);
		}
	});

	it('stays where a small speaker can play it and an ear can bear it', () => {
		for (const { name, laid: one } of laid)
			for (const step of [...one.intro, ...one.loop])
				for (const played of step.notes) {
					expect(played.pitch, name).toBeGreaterThan(50);
					expect(played.pitch, name).toBeLessThan(1250);
				}
	});
});

describe('which song is heard', () => {
	const at = (level: Level, x: number) => {
		const play = startPlay(level);
		return songOf(level, { ...play, hero: { ...play.hero, x } });
	};
	const [one, two, three] = levels.map((entry) => entry.level) as [Level, Level, Level];

	it("is the scenery's: one for level 1, three along level 2, one for all of level 3", () => {
		const along = (level: Level) => new Set(level.zones.map((zone) => at(level, zone.to - 1)));
		expect(along(one).size).toBe(1);
		expect(along(two).size).toBe(3);
		expect(along(three).size).toBe(1);
		const all = new Set([...along(one), ...along(two), ...along(three)]);
		expect(all.size).toBe(5);
		// The song changes where the scenery does.
		const border = two.zones[0]?.to ?? 0;
		expect(at(two, border - 1)).not.toBe(at(two, border));
	});

	it("is the boss's own while one is awake, whatever the scenery, and not before or after", () => {
		for (const level of [two, three]) {
			const play = startPlay(level);
			const here = songOf(level, play);
			const boss = spawn({ kind: level === two ? 'k8s' : 'ai', x: 0, y: 0 });
			expect(songOf(level, { ...play, actors: [{ ...boss, mode: 'wait' }] })).toBe(here);
			const fight = songOf(level, { ...play, actors: [{ ...boss, mode: 'walk' }] });
			expect(fight).not.toBe(here);
			expect(fight).toBe(songOf(one, { ...startPlay(one), actors: [{ ...boss, mode: 'walk' }] }));
			expect(songOf(level, { ...play, actors: [{ ...boss, mode: 'gone' }] })).toBe(here);
		}
	});
});
