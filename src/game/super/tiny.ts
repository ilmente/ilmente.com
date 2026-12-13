// A 3×5 pixel alphabet, for words small enough to sit over a character's head.
// See docs/adr/0018-game-super-alessandro.md
import type { Rect } from './art';

/** Each letter: five rows of three pixels, top to bottom. */
const GLYPHS: Record<string, string> = {
	A: '010101111101101',
	B: '110101110101110',
	C: '011100100100011',
	D: '110101101101110',
	E: '111100110100111',
	F: '111100110100100',
	G: '011100101101011',
	H: '101101111101101',
	I: '111010010010111',
	J: '001001001101010',
	K: '101101110101101',
	L: '100100100100111',
	M: '101111111101101',
	N: '110101101101101',
	O: '111101101101111',
	P: '110101110100100',
	Q: '111101101111001',
	R: '110101110101101',
	S: '011100010001110',
	T: '111010010010010',
	U: '101101101101111',
	V: '101101101101010',
	W: '101101111111101',
	X: '101101010101101',
	Y: '101101010010010',
	Z: '111001010100111',
	'0': '111101101101111',
	'1': '010110010010111',
	'2': '110001010100111',
	'3': '110001010001110',
	'4': '101101111001001',
	'5': '111100110001110',
	'6': '011100111101111',
	'7': '111001010010010',
	'8': '111101111101111',
	'9': '111101111001110',
	',': '000000000010100',
	'.': '000000000000010',
	'-': '000000111000000',
	'?': '110001010000010',
	':': '000010000010000',
	'!': '010010010000010',
	"'": '010010000000000',
	'"': '101101000000000',
	'…': '000000000000101',
	'%': '101001010100101',
	'/': '001001010100100',
	x: '000101010101000',
};

/** Letters are 3 wide with a pixel between them. */
export const widthOf = (text: string) => text.length * 4 - 1;
export const TINY_HEIGHT = 5;

/** Writes in capitals; anything the alphabet lacks is left as a gap. */
export function write(rect: Rect, text: string, x: number, y: number, colour: string) {
	[...text].forEach((char, index) => {
		const glyph = GLYPHS[char] ?? GLYPHS[char.toUpperCase()];
		if (!glyph) return;
		for (let pixel = 0; pixel < 15; pixel++)
			if (glyph[pixel] === '1')
				rect(x + index * 4 + (pixel % 3), y + Math.floor(pixel / 3), 1, 1, colour);
	});
}
