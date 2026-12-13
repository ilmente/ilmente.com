import { describe, expect, it } from 'vitest';
import { center, withBadge } from './iconArt';

describe('icon art', () => {
	it('centres a drawing in its square', () => {
		expect(center(['kk..', 'kk..', '....', '....'])).toEqual(['....', '.kk.', '.kk.', '....']);
	});
});

describe('withBadge', () => {
	it("puts the badge's trimmed pixels in the bottom-left corner, over the drawing", () => {
		const drawing = ['wwww', 'wwww', 'wwww', 'wwww'];
		const badge = ['....', '.kk.', '.kk.', '....'];
		expect(withBadge(drawing, badge)).toEqual(['wwww', 'wwww', 'kkww', 'kkww']);
	});
});
