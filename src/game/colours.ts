// A ship's colour in a room (docs/adr/0019): the room gives every player a hue, made from their
// name and kept apart from the others', in one of two shades. Here that becomes a colour. Only
// the hue varies freely: no ship is too dark to see, or too pale to tell from another.

/**
 * The two shades, as OKLCH lightness and chroma (equal steps look equal to the eye): a light
 * one and a deeper, stronger one. Hues close on the wheel are given different shades.
 */
const SHADES = [
	[0.83, 0.13],
	[0.63, 0.17],
] as const;

const toByte = (linear: number): number => {
	const c = Math.min(Math.max(linear, 0), 1);
	const srgb = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
	return Math.round(srgb * 255);
};

/** A player's ship colour, from the hue and shade the room gave them. */
export const playerColour = (player: { colour: number; shade: number }): string =>
	shipColour(player.colour, player.shade);

/** The body colour of the ship with this hue (0 to 359) and shade (0 or 1), as `#rrggbb`. */
export function shipColour(hue: number, shade = 0): string {
	const [lightness, chroma] = SHADES[shade] ?? SHADES[0];
	const angle = (hue * Math.PI) / 180;
	const a = chroma * Math.cos(angle);
	const b = chroma * Math.sin(angle);
	// OKLab to linear sRGB (Björn Ottosson's matrices).
	const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const rgb = [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	];
	return `#${rgb.map((c) => toByte(c).toString(16).padStart(2, '0')).join('')}`;
}
