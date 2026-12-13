// One way to read a palette colour, for code that draws pixels itself (the game, the build images).

export type Rgb = readonly [number, number, number];

/** "#rrggbb" → [r, g, b]. */
export const rgb = (hex: string): Rgb => [
	Number.parseInt(hex.slice(1, 3), 16),
	Number.parseInt(hex.slice(3, 5), 16),
	Number.parseInt(hex.slice(5, 7), 16),
];
