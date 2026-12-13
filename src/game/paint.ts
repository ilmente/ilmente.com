// Painting a cave in its theme (src/game/themes.ts): rock, sky and decor once, into a picture as big
// as the cave; ambience on every frame. See docs/adr/0009-game-gravity-flyer.md
import { AIR, type Cave, cellAt, hash, PAD, ROCK } from './cave';
import type { Theme } from './themes';

type Rgb = readonly [number, number, number];

const rgb = (hex: string): Rgb => [
	Number.parseInt(hex.slice(1, 3), 16),
	Number.parseInt(hex.slice(3, 5), 16),
	Number.parseInt(hex.slice(5, 7), 16),
];

const BLACK: Rgb = [0, 0, 0];
const BAYER = [
	[0, 8, 2, 10],
	[12, 4, 14, 6],
	[3, 11, 1, 9],
	[15, 7, 13, 5],
] as const;

/** Picks a colour along `t` (0 to 1) with ordered dots, like the desktop's gradients. */
function dithered(colours: readonly Rgb[], t: number, x: number, y: number): Rgb {
	const s = Math.min(Math.max(t, 0), 1) * (colours.length - 1);
	const i = Math.floor(s);
	const threshold = ((BAYER[y & 3]?.[x & 3] ?? 0) + 0.5) / 16;
	return colours[Math.min(colours.length - 1, i + (s - i > threshold ? 1 : 0))] ?? BLACK;
}

const pick = (colours: readonly Rgb[], n: number): Rgb => colours[n % colours.length] ?? BLACK;

/** How deep each rock pixel is: 1 on the surface, more inside, 0 in the air. */
function depthMap(cave: Cave): Uint8Array {
	const { width, height } = cave;
	const depth = new Uint8Array(width * height);
	const at = (x: number, y: number) =>
		x < 0 || y < 0 || x >= width || y >= height ? 255 : (depth[y * width + x] ?? 255);
	for (let i = 0; i < depth.length; i++) depth[i] = cave.cells[i] === AIR ? 0 : 255;
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const i = y * width + x;
			if (depth[i]) depth[i] = Math.min(at(x, y), at(x - 1, y) + 1, at(x, y - 1) + 1);
		}
	for (let y = height - 1; y >= 0; y--)
		for (let x = width - 1; x >= 0; x--) {
			const i = y * width + x;
			if (depth[i]) depth[i] = Math.min(at(x, y), at(x + 1, y) + 1, at(x, y + 1) + 1);
		}
	return depth;
}

function skyColour(theme: Theme, sky: readonly Rgb[], x: number, y: number, height: number): Rgb {
	switch (theme.sky.fill) {
		case 'flat':
			return pick(sky, 0);
		case 'gradient':
			return dithered(sky, y / (height - 1), x, y);
		case 'stars':
			return hash(x * 7 + 3, y * 13 + 1) < 0.003
				? pick(sky, 1 + Math.floor(hash(x, y) * (sky.length - 1)))
				: pick(sky, 0);
	}
}

function rockColour(
	cave: Cave,
	depth: number,
	x: number,
	y: number,
	rock: readonly Rgb[],
	edge: Rgb,
	detail: Rgb,
): Rgb {
	switch (cave.theme.rock.fill) {
		case 'solid':
			if (depth === 1) return edge;
			return hash(x, y) < 0.09 ? detail : pick(rock, 0);
		case 'dither':
			return depth === 1 ? edge : dithered(rock, (depth - 2) / 8, x, y);
		case 'bevel': {
			const lit = (d: number) => cellAt(cave, x, y - d) === AIR || cellAt(cave, x - d, y) === AIR;
			if (depth === 1) return lit(1) ? edge : detail;
			if (depth === 2) return lit(2) ? pick(rock, 1) : pick(rock, 2);
			return pick(rock, 0);
		}
		case 'strata': {
			if (depth === 1) return edge;
			const band = Math.floor((y + 5 * Math.sin(x / 23) + 3 * Math.sin(x / 7.3)) / 7);
			return pick(rock, ((band % rock.length) + rock.length) % rock.length);
		}
	}
}

/** The rock, sky, pads and decor: painted once, since none of it moves. */
export function paintCave(cave: Cave): HTMLCanvasElement {
	const { width, height, theme } = cave;
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) return canvas;
	const image = ctx.createImageData(width, height);
	const put = (x: number, y: number, colour: Rgb) => {
		if (x < 0 || y < 0 || x >= width || y >= height) return;
		const i = (y * width + x) * 4;
		image.data[i] = colour[0];
		image.data[i + 1] = colour[1];
		image.data[i + 2] = colour[2];
		image.data[i + 3] = 255;
	};
	const depth = depthMap(cave);
	const sky = theme.sky.colours.map(rgb);
	const rock = theme.rock.colours.map(rgb);
	const edge = rgb(theme.rock.edge);
	const detail = rgb(theme.rock.detail);
	const pad = { stripe: rgb('#ffff00'), face: rgb('#c0c0c0'), shadow: rgb('#808080') };
	/** How far into a pad a pixel is: 0 on the surface the ship touches, then 1, 2. */
	const padDepth = (x: number, y: number) => {
		for (const p of cave.pads) {
			if (x < p.x0 || x > p.x1) continue;
			const k = (y - p.y) * (p.ceiling ? -1 : 1);
			if (k >= 0 && k <= 2) return k;
		}
		return 2;
	};

	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const cell = cellAt(cave, x, y);
			if (cell === PAD) {
				const k = padDepth(x, y);
				put(x, y, k === 0 ? ((x >> 1) & 1 ? pad.stripe : BLACK) : k === 1 ? pad.face : pad.shadow);
			} else if (cell === AIR) {
				put(x, y, skyColour(theme, sky, x, y, height));
			} else {
				put(x, y, rockColour(cave, depth[y * width + x] ?? 1, x, y, rock, edge, detail));
			}
		}
	}
	paintDecor(cave, depth, put);
	ctx.putImageData(image, 0, 0);
	return canvas;
}

/** Things stuck to the rock. Pads are kept clear, so landing always looks clean. */
function paintDecor(
	cave: Cave,
	depth: Uint8Array,
	put: (x: number, y: number, colour: Rgb) => void,
) {
	const { width, height } = cave;
	const air = (x: number, y: number) => cellAt(cave, x, y) === AIR;
	const nearPad = (x: number, y: number) =>
		cave.pads.some((p) => x >= p.x0 - 6 && x <= p.x1 + 6 && Math.abs(y - p.y) < 20);
	const inAir = (x: number, y: number, colour: Rgb) => {
		if (air(x, y)) put(x, y, colour);
	};
	cave.theme.decor.forEach((decor, seed) => {
		const colours = decor.colours.map(rgb);
		const roll = (x: number, y: number, n = 0) => hash(x * 3 + seed * 101 + n, y * 5 + seed * 7);
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				if (cellAt(cave, x, y) !== ROCK || nearPad(x, y)) continue;
				const floor = air(x, y - 1);
				const ceiling = air(x, y + 1);
				const sparse = x % 3 === 0 && roll(x, y) < decor.density;
				const size = roll(x, y, 1);
				switch (decor.kind) {
					case 'moss':
						if (floor) {
							put(x, y, pick(colours, 0));
							if (!air(x, y + 1)) put(x, y + 1, pick(colours, 1));
						}
						break;
					case 'spikes':
						if (ceiling && sparse) {
							const length = 2 + Math.floor(size * 7);
							for (let k = 0; k < length; k++) {
								inAir(x, y + 1 + k, pick(colours, 0));
								if (k < length / 3) inAir(x + 1, y + 1 + k, pick(colours, 1));
							}
						}
						break;
					case 'weeds':
						if (floor && sparse) {
							const length = 4 + Math.floor(size * 9);
							const colour = Math.floor(roll(x, y, 2) * colours.length);
							for (let k = 0; k < length; k++) {
								const wx = x + Math.round(Math.sin(k * 0.9 + x) * 1);
								inAir(wx, y - 1 - k, k === length - 1 ? pick(colours, 0) : pick(colours, colour));
							}
						}
						break;
					case 'crystals':
						if ((floor || ceiling) && sparse) {
							const tall = 3 + Math.floor(size * 4);
							const dir = floor ? -1 : 1;
							const colour = pick(colours, Math.floor(roll(x, y, 2) * 2));
							for (let k = 0; k < tall; k++) {
								const half = Math.floor((tall - k) / 2);
								for (let dx = -half; dx <= half; dx++)
									inAir(x + dx, y + dir * (1 + k), dx === -half ? pick(colours, 2) : colour);
							}
						}
						break;
					case 'vines':
						if (ceiling && sparse) {
							const length = 4 + Math.floor(size * 12);
							for (let k = 0; k < length; k++) {
								inAir(x, y + 1 + k, pick(colours, 0));
								if (k % 3 === 2) inAir(x + (k % 2 ? 1 : -1), y + 1 + k, pick(colours, 2));
							}
						}
						break;
					case 'craters':
						if ((depth[y * width + x] ?? 0) >= 6 && roll(x, y) < decor.density) {
							const r = 2 + Math.floor(size * 3);
							for (let dy = -r - 1; dy <= r + 1; dy++)
								for (let dx = -r - 1; dx <= r + 1; dx++) {
									const d = Math.hypot(dx, dy);
									if (d > r + 0.5 || cellAt(cave, x + dx, y + dy) !== ROCK) continue;
									const rim = d > r - 0.7;
									put(x + dx, y + dy, rim && dx + dy > 0 ? pick(colours, 1) : pick(colours, 0));
								}
						}
						break;
				}
			}
		}
	});
}

const wrap = (value: number, size: number) => ((value % size) + size) % size;

/**
 * Things floating in the air: they scroll slower than the camera, so they feel far away, and
 * are only drawn over air.
 */
export function drawAmbience(
	ctx: CanvasRenderingContext2D,
	cave: Cave,
	view: { x: number; y: number; width: number; height: number },
	tick: number,
) {
	const { kind, colours, count } = cave.theme.ambience;
	if (kind === 'none') return;
	const t = tick / 60;
	const depth = kind === 'twinkle' ? 0.3 : 0.6;
	for (let i = 0; i < count; i++) {
		const bx = hash(i, 11) * view.width;
		const by = hash(i, 23) * view.height;
		const h = hash(i, 37);
		let dx = 0;
		let dy = 0;
		let visible = true;
		switch (kind) {
			case 'snow':
				dx = (h * 8 - 4) * t + Math.sin(t * 1.5 + i) * 6;
				dy = (12 + h * 12) * t;
				break;
			case 'bubbles':
				dx = Math.sin(t * 2 + i) * 4;
				dy = -(15 + h * 20) * t;
				break;
			case 'embers':
				dx = Math.sin(t * 3 + i) * 5;
				dy = -(18 + h * 30) * t;
				visible = ((tick >> 3) + i) % 5 !== 0;
				break;
			case 'fireflies':
				dx = Math.sin(t * 0.7 + i) * 20;
				dy = Math.cos(t * 0.9 + i * 1.3) * 12;
				visible = ((tick >> 3) + i * 3) % 8 < 5;
				break;
			case 'dust':
				dx = (10 + h * 15) * t;
				dy = Math.sin(t + i) * 3;
				break;
			case 'twinkle':
				visible = ((tick >> 3) + i * 5) % 10 < 2;
				break;
			case 'sparkles':
				visible = ((tick >> 2) + i * 7) % 24 < 3;
				break;
		}
		if (!visible) continue;
		const sx = Math.round(wrap(bx + dx - view.x * depth, view.width));
		const sy = Math.round(wrap(by + dy - view.y * depth, view.height));
		if (cellAt(cave, sx + view.x, sy + view.y) !== AIR) continue;
		ctx.fillStyle =
			colours[(i + (kind === 'embers' ? tick >> 2 : 0)) % colours.length] ?? '#ffffff';
		ctx.fillRect(sx, sy, 1, 1);
		if (kind === 'sparkles') {
			ctx.fillStyle = colours[1] ?? '#ffffff';
			for (const [ax, ay] of [
				[1, 0],
				[-1, 0],
				[0, 1],
				[0, -1],
			] as const)
				if (cellAt(cave, sx + ax + view.x, sy + ay + view.y) === AIR)
					ctx.fillRect(sx + ax, sy + ay, 1, 1);
		}
	}
}

/** Paints a picture pixel by pixel. */
function picture(width: number, height: number, colourAt: (x: number, y: number) => Rgb | null) {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) return canvas;
	const image = ctx.createImageData(width, height);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const colour = colourAt(x, y);
			if (!colour) continue;
			const i = (y * width + x) * 4;
			image.data[i] = colour[0];
			image.data[i + 1] = colour[1];
			image.data[i + 2] = colour[2];
			image.data[i + 3] = 255;
		}
	ctx.putImageData(image, 0, 0);
	return canvas;
}

/**
 * The cave list's backdrop: an arcade sunset, dithered from night to orange, a few stars, and a
 * ridge of rock along the bottom (look A, docs/adr/0009-game-gravity-flyer.md).
 */
export function paintSunset(width: number, height: number): HTMLCanvasElement {
	const sky = ['#000033', '#1a0040', '#4d0066', '#990066', '#ff6633'].map(rgb);
	const ridge = rgb('#1a0033');
	const rim = rgb('#ff9966');
	const star = rgb('#ffffff');
	return picture(width, height, (x, y) => {
		const top = height * 0.93 + 5 * Math.sin(x * 0.05) + 3 * Math.sin(x * 0.13);
		if (y > top) return y - top < 2 ? rim : ridge;
		if (y < height * 0.55 && hash(x, y) < 0.004) return star;
		return dithered(sky, y / height, x, y);
	});
}

/** Every other pixel black: dims whatever is underneath, the way old games did it. */
export function paintVeil(width: number, height: number): HTMLCanvasElement {
	return picture(width, height, (x, y) => ((x + y) & 1 ? BLACK : null));
}
