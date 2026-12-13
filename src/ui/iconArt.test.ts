import { describe, expect, it } from 'vitest';
import { center, thinLines, withBadge } from './iconArt';

describe('icon art', () => {
	it('centres a drawing in its square', () => {
		expect(center(['kk..', 'kk..', '....', '....'])).toEqual(['....', '.kk.', '.kk.', '....']);
	});

	it('thins an outline on its inside, and squares the inside corners', () => {
		const strips = thinLines(['kkk', 'kwk', 'kkk'], 1 / 4);
		expect(strips.every((strip) => strip.char === 'w')).toBe(true);
		// Four sides give the white pixel a strip each, and the four corners a small square each.
		expect(strips).toHaveLength(8);
		expect(strips).toContainEqual({ x: 0.75, y: 1, width: 0.25, height: 1, char: 'w' });
		expect(strips).toContainEqual({ x: 0.75, y: 0.75, width: 0.25, height: 0.25, char: 'w' });
	});

	it('thins a line inside a shape once, not on both sides', () => {
		expect(thinLines(['wkw'], 1 / 4)).toEqual([
			{ x: 1.75, y: 0, width: 0.25, height: 1, char: 'w' },
		]);
	});

	it('keeps a frame inside a drawing centred: all four sides thin towards its middle', () => {
		const frame = ['wwwww', 'wkkkw', 'wktkw', 'wkkkw', 'wwwww'];
		const strips = thinLines(frame, 1 / 4);
		// Every strip is the colour inside the frame, never the white around it.
		expect(strips.length).toBeGreaterThan(0);
		expect(strips.every((strip) => strip.char === 't')).toBe(true);
	});

	it('keeps an outline straight where colour meets it from outside', () => {
		// A box with a grey stand under its bottom edge: that edge still thins upwards, all along.
		// The stand's own sides are black, as on My Computer: the edge above them thins too.
		const strips = thinLines(['kkkkkkkk', 'kwwwwwwk', 'kkkkkkkk', '..kddk..'], 1 / 4);
		const edge = strips.filter((strip) => strip.y === 2 && strip.width === 1);
		expect(edge).toHaveLength(6);
		expect(edge.every((strip) => strip.char === 'w')).toBe(true);
	});

	it('leaves the single pixels of a diagonal whole, so they still touch', () => {
		expect(thinLines(['wwk', 'wkw', 'kww'], 1 / 4)).toEqual([]);
	});

	it('never thins ink, and keeps an outline joined to it', () => {
		expect(thinLines(['wKw'], 1 / 4)).toEqual([]);
		// The outline gives its strip to the ink beside it, in black: no gap opens between them.
		expect(
			thinLines(
				['k', 'k', 'k'].map((row) => `${row}K`),
				1 / 4,
			).every((s) => s.char === 'K'),
		).toBe(true);
	});

	it('leaves black alone where no colour touches it', () => {
		expect(thinLines(['.k.', '.k.'], 1 / 4)).toEqual([]);
	});
});

describe('withBadge', () => {
	it("puts the badge's trimmed pixels in the bottom-left corner, over the drawing", () => {
		const drawing = ['wwww', 'wwww', 'wwww', 'wwww'];
		const badge = ['....', '.kk.', '.kk.', '....'];
		expect(withBadge(drawing, badge)).toEqual(['wwww', 'wwww', 'kkww', 'kkww']);
	});
});
