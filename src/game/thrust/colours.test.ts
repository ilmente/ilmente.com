import { describe, expect, it } from 'vitest';
import { playerColour } from './colours';

const shipColour = (hue: number, shade = 0) => playerColour({ colour: hue, shade });

/** How bright a colour looks, 0 (black) to 1 (white): WCAG's relative luminance. */
const luminance = (hex: string): number => {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	}) as [number, number, number];
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

describe("a ship's colour", () => {
	it('is the same colour every time it is asked for', () => {
		expect(shipColour(200, 1)).toBe(shipColour(200, 1));
		expect(shipColour(200, 1)).not.toBe(shipColour(200, 0));
	});

	it('is a colour for every hue, in both shades', () => {
		for (const shade of [0, 1])
			for (let hue = 0; hue < 360; hue++) expect(shipColour(hue, shade)).toMatch(/^#[0-9a-f]{6}$/);
	});

	it('is never too dark to see, nor too pale to tell from another', () => {
		for (const shade of [0, 1])
			for (let hue = 0; hue < 360; hue++) {
				const light = luminance(shipColour(hue, shade));
				expect(light, `hue ${hue}, shade ${shade}`).toBeGreaterThan(0.18);
				expect(light, `hue ${hue}, shade ${shade}`).toBeLessThan(0.75);
			}
	});

	it('is plainly lighter in one shade than in the other', () => {
		for (let hue = 0; hue < 360; hue += 10)
			expect(luminance(shipColour(hue, 0)) - luminance(shipColour(hue, 1))).toBeGreaterThan(0.15);
	});

	it('differs between hues the room keeps apart in one shade (24° at least)', () => {
		for (let hue = 0; hue < 360; hue += 24)
			expect(shipColour(hue)).not.toBe(shipColour((hue + 24) % 360));
	});
});
