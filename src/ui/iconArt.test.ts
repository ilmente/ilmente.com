import { describe, expect, it } from 'vitest';
import { center, slimLines, withBadge } from './iconArt';

describe('icon art', () => {
	it('centres a drawing in its square', () => {
		expect(center(['kk..', 'kk..', '....', '....'])).toEqual(['....', '.kk.', '.kk.', '....']);
	});

	it('slims black lines only where they touch colour', () => {
		const strips = slimLines(['.kkk', '.kwk', '.kkk'], 1 / 4);
		// The four black pixels around the white one each give it a strip; nothing faces outside.
		expect(strips).toHaveLength(4);
		expect(strips.every((strip) => strip.char === 'w')).toBe(true);
		expect(strips).toContainEqual({ x: 1.75, y: 1, width: 0.25, height: 1, char: 'w' });
	});
});

describe('withBadge', () => {
	it("puts the badge's trimmed pixels in the bottom-left corner, over the drawing", () => {
		const drawing = ['wwww', 'wwww', 'wwww', 'wwww'];
		const badge = ['....', '.kk.', '.kk.', '....'];
		expect(withBadge(drawing, badge)).toEqual(['wwww', 'wwww', 'kkww', 'kkww']);
	});
});
