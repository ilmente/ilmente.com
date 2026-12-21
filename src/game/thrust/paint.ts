// Painting a cave in its theme (src/game/thrust/themes.ts): rock and decor once, into a picture as big as
// the cave, with the air left see-through for the backdrop (backdrops.ts); ambience on every frame.
// See docs/adr/0009-game-gravity-flyer.md
import { type Rgb, rgb } from '../../ui/colour';
import { ditherPick } from '../../ui/dither';
import { AIR, around, type Cave, cellAt, hash, PAD, ROCK, TAU, turns } from './cave';
import { C } from './colours';

const BLACK: Rgb = [0, 0, 0];

/** Picks a colour along `t` (0 to 1) with the desktop's own ordered dots (src/ui/dither.ts). */
export const dithered = (colours: readonly Rgb[], t: number, x: number, y: number): Rgb =>
	ditherPick(colours, t, x, y) ?? BLACK;

const pick = (colours: readonly Rgb[], n: number): Rgb => colours[n % colours.length] ?? BLACK;

/** How deep each rock pixel is: 1 on the surface, more inside, 0 in the air. */
function depthMap(cave: Cave): Uint8Array {
	const { width, height } = cave;
	const depth = new Uint8Array(width * height);
	// Past the edge there is deep rock; on a map whose sides join, the other side, so rock facing
	// air across a join has its edge too (the passes go round twice to carry depth over the joins).
	const at = (x: number, y: number) =>
		cave.wraps
			? (depth[around(y, height) * width + around(x, width)] ?? 255)
			: x < 0 || y < 0 || x >= width || y >= height
				? 255
				: (depth[y * width + x] ?? 255);
	for (let i = 0; i < depth.length; i++) depth[i] = cave.cells[i] === AIR ? 0 : 255;
	for (let round = 0; round < (cave.wraps ? 2 : 1); round++) {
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
	}
	return depth;
}

/**
 * Strata: bands 7 pixels deep, waving across. On a map whose sides join, the waves and the bands
 * fit a whole number of times across and down it (the bands a whole number of colour rounds), so
 * the rock meets itself at the joins.
 */
type Strata = { wave: number; wiggle: number; band: number };
function strataOf(cave: Cave, colours: number): Strata {
	if (!cave.wraps) return { wave: 1 / 23, wiggle: 1 / 7.3, band: 7 };
	const bands = Math.max(1, Math.round(cave.height / 7 / colours)) * colours;
	return {
		wave: turns(1 / 23, TAU, cave.width),
		wiggle: turns(1 / 7.3, TAU, cave.width),
		band: cave.height / bands,
	};
}

function rockColour(
	cave: Cave,
	depth: number,
	x: number,
	y: number,
	rock: readonly Rgb[],
	edge: Rgb,
	detail: Rgb,
	strata: Strata,
): Rgb {
	switch (cave.theme.rock.fill) {
		case 'solid':
			if (depth === 1) return edge;
			return hash(x, y) < 0.09 ? detail : pick(rock, 0);
		case 'dither':
			return depth === 1 ? edge : dithered(rock, (depth - 2) / 8, x, y);
		case 'strata': {
			if (depth === 1) return edge;
			const { wave, wiggle, band } = strata;
			const k = Math.floor((y + 5 * Math.sin(x * wave) + 3 * Math.sin(x * wiggle)) / band);
			return pick(rock, around(k, rock.length));
		}
		case 'plate': {
			// Lit where it faces up or left, shaded where it faces down or right.
			if (depth === 1)
				return cellAt(cave, x, y - 1) === AIR || cellAt(cave, x - 1, y) === AIR ? edge : detail;
			// A yellow and black hazard band along every edge, inside the lit line.
			if (depth <= 3) return ((x + y) >> 2) & 1 ? pick(rock, 5) : detail;
			const lx = x & 15;
			const ly = y & 15;
			if (lx === 0 || ly === 0) return pick(rock, 2);
			if ((lx === 3 || lx === 12) && (ly === 3 || ly === 12)) return pick(rock, 3);
			const vent = hash(x >> 4, y >> 4) < 0.14 && lx > 4 && lx < 12 && ly > 4 && ly < 12;
			if (vent && ly % 2 === 0) return pick(rock, 4);
			return depth > 10 ? pick(rock, 1) : pick(rock, 0);
		}
		case 'city': {
			if (depth === 1) return edge;
			if ((x & 15) === 0) return pick(rock, 1);
			// Windows in rows, a few lit.
			const wx = x % 6;
			const wy = y % 8;
			if (depth >= 4 && wx >= 2 && wx <= 3 && wy >= 3 && wy <= 5) {
				const lit = hash(Math.floor(x / 6), Math.floor(y / 8));
				return lit < 0.3
					? pick(rock, 3 + (Math.floor(lit * 13) % (rock.length - 3)))
					: pick(rock, 2);
			}
			return pick(rock, 0);
		}
	}
}

/** The rock, pads and decor: painted once, since none of it moves. The air stays see-through. */
export function paintCave(cave: Cave): HTMLCanvasElement {
	const { width, height, theme } = cave;
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) return canvas;
	const image = ctx.createImageData(width, height);
	// Off the picture, nothing; on a map whose sides join, a vine hanging over a join carries on
	// on the other side.
	const put = (px: number, py: number, colour: Rgb) => {
		const [x, y] = cave.wraps ? [around(px, width), around(py, height)] : [px, py];
		if (x < 0 || y < 0 || x >= width || y >= height) return;
		const i = (y * width + x) * 4;
		image.data[i] = colour[0];
		image.data[i + 1] = colour[1];
		image.data[i + 2] = colour[2];
		image.data[i + 3] = 255;
	};
	const depth = depthMap(cave);
	const rock = theme.rock.colours.map(rgb);
	const edge = rgb(theme.rock.edge);
	const detail = rgb(theme.rock.detail);
	const strata = strataOf(cave, rock.length);
	const pad = { stripe: rgb(C.yellow), face: rgb(C.face), shadow: rgb(C.shadow) };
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
			} else if (cell !== AIR) {
				put(x, y, rockColour(cave, depth[y * width + x] ?? 1, x, y, rock, edge, detail, strata));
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
					case 'neon':
						// Rooftops and undersides glow, each stretch of 32 pixels in its own colour.
						if ((depth[y * width + x] ?? 0) <= 2 && (floor || ceiling || air(x, y - 2)))
							put(x, y, pick(colours, Math.floor(hash(x >> 5, 7) * colours.length)));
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
	// On a map whose sides join, the specks go round a whole number of screens in the map's width
	// and height, so they don't jump at a join.
	const [driftX, driftY] = cave.wraps
		? [turns(depth, view.width, cave.width), turns(depth, view.height, cave.height)]
		: [depth, depth];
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
		const sx = Math.round(around(bx + dx - view.x * driftX, view.width));
		const sy = Math.round(around(by + dy - view.y * driftY, view.height));
		if (cellAt(cave, sx + view.x, sy + view.y) !== AIR) continue;
		ctx.fillStyle = colours[(i + (kind === 'embers' ? tick >> 2 : 0)) % colours.length] ?? C.white;
		ctx.fillRect(sx, sy, 1, 1);
		if (kind === 'sparkles') {
			ctx.fillStyle = colours[1] ?? C.white;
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
export function picture(
	width: number,
	height: number,
	colourAt: (x: number, y: number) => Rgb | null,
) {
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
 * The title's and the cave list's backdrop: an arcade sunset, dithered from night to orange, a few stars, and a
 * ridge of rock along the bottom (look A, docs/adr/0009-game-gravity-flyer.md).
 */
export function paintSunset(width: number, height: number): HTMLCanvasElement {
	const sky = ['#000033', '#1a0040', '#4d0066', '#990066', '#ff6633'].map(rgb);
	const ridge = rgb('#1a0033');
	const rim = rgb('#ff9966');
	const star = rgb(C.white);
	return picture(width, height, (x, y) => {
		const top = height * 0.93 + 5 * Math.sin(x * 0.05) + 3 * Math.sin(x * 0.13);
		if (y > top) return y - top < 2 ? rim : ridge;
		if (y < height * 0.55 && hash(x, y) < 0.004) return star;
		return dithered(sky, y / height, x, y);
	});
}

/** The minimap's largest size, in screen pixels: the whole cave shrunk into the top right corner. */
const MINIMAP = { width: 64, height: 40 } as const;

/**
 * The whole cave, small: rock in dark grey with a lighter edge, air behind a veil of every other
 * pixel black, so the cave shows through. `scale` turns cave pixels into minimap pixels.
 */
export function paintMinimap(cave: Cave): { picture: HTMLCanvasElement; scale: number } {
	const scale = Math.min(MINIMAP.width / cave.width, MINIMAP.height / cave.height);
	const width = Math.max(1, Math.round(cave.width * scale));
	const height = Math.max(1, Math.round(cave.height * scale));
	// A minimap pixel is rock when most of the cave under it is.
	const rock: boolean[] = [];
	for (let my = 0; my < height; my++)
		for (let mx = 0; mx < width; mx++) {
			let solid = 0;
			let all = 0;
			for (let y = Math.floor(my / scale); y < Math.floor((my + 1) / scale); y += 2)
				for (let x = Math.floor(mx / scale); x < Math.floor((mx + 1) / scale); x += 2) {
					all++;
					if (cellAt(cave, x, y) !== AIR) solid++;
				}
			rock.push(solid * 2 > all);
		}
	// Past the edge there is rock; on a map whose sides join, the other side.
	const rockAt = (x: number, y: number) =>
		cave.wraps
			? (rock[around(y, height) * width + around(x, width)] ?? true)
			: x < 0 || y < 0 || x >= width || y >= height || (rock[y * width + x] ?? true);
	const fill = rgb(C.dark);
	const edge = rgb(C.shadow);
	const image = picture(width, height, (x, y) => {
		if (!rockAt(x, y)) return (x + y) & 1 ? BLACK : null;
		const open = !rockAt(x + 1, y) || !rockAt(x - 1, y) || !rockAt(x, y + 1) || !rockAt(x, y - 1);
		return open ? edge : fill;
	});
	return { picture: image, scale };
}

/** Every other pixel black: dims whatever is underneath, the way old games did it. */
export function paintVeil(width: number, height: number): HTMLCanvasElement {
	return picture(width, height, (x, y) => ((x + y) & 1 ? BLACK : null));
}
