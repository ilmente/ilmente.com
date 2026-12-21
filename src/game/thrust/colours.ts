// The game's colours: its own few, the ship's, and a ship's colour in a room (docs/adr/0019): the
// room gives every player a hue, made from their name and kept apart from the others', in one of
// two shades. Here that becomes a colour. Only the hue varies freely: no ship is too dark to see,
// or too pale to tell from another.
import { palette } from '../../ui/pixels';
import type { SpritePixel } from './ship';

/** The game's own colours, for everything drawn on its canvases (the lobby's too). */
export const C = {
	black: '#000000',
	white: '#ffffff',
	yellow: '#ffff00',
	orange: '#ff9900',
	face: '#c0c0c0',
	shadow: '#808080',
	dark: '#404040',
	navy: '#000080',
	green: '#33cc33',
	red: '#ff0000',
	redDim: '#660000',
	/** Inside a package's box (packages.ts). */
	boxInside: '#202020',
	/** The packages', one each: its icon, its box's blinking edge, its timer, its banner. */
	spiral: '#ffdd33',
	therapy: '#ff55cc',
	reverse: '#ff8833',
	beam: '#55eeff',
} as const;

/** The ship in the same colours as its desktop icon (src/ui/icons.ts): one palette for both. */
export const SHIP: Record<SpritePixel['part'], string> = {
	body: palette.g ?? C.face,
	cockpit: palette.a ?? C.face,
	edge: palette.k ?? C.black,
};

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

/** Colours already worked out, for each shade by hue: every ship is drawn on every frame. */
const known = [new Map<number, string>(), new Map<number, string>()] as const;

/** A player's ship colour, as `#rrggbb`, from the hue (0 to 359) and shade (0 or 1) the room gave them. */
export function playerColour({ colour: hue, shade }: { colour: number; shade: number }): string {
	const cache = known[shade === 1 ? 1 : 0];
	let made = cache.get(hue);
	if (made === undefined) {
		made = colourOf(hue, shade);
		cache.set(hue, made);
	}
	return made;
}

function colourOf(hue: number, shade: number): string {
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
