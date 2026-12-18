// Backdrops: the world behind the rock, seen through the air. Two to four pixel-painted layers,
// each scrolling slower than the camera, so they feel far away. So the ship stays readable: dark
// values, low contrast, nothing as light as the ship's grey, the most detail far away, and only a
// few things moving. See docs/adr/0009-game-gravity-flyer.md
import { type Rgb, rgb } from '../ui/colour';
import { around, hash, turns, valueNoise } from './cave';
import { dithered, picture } from './paint';

/** Layers wrap every W pixels sideways; H leaves room to slide a little up and down. */
const W = 640;
const H = 260;

interface Layer {
	canvas: HTMLCanvasElement;
	/** 0 = fixed to the screen, 1 = moves with the rock. */
	depth: number;
}

interface Backdrop {
	layers: Layer[];
	/** Things that move, drawn each frame over the layers: fish, rain, hover cars, beacons. */
	life?: (ctx: CanvasRenderingContext2D, tick: number, scroll: Scroll) => void;
}

/**
 * How far the world behind has slid for the camera, for something drifting at `rate`: sideways,
 * within a pattern `period` pixels wide; up and down, by `rate` of how far down the cave it is
 * (within `period`, when given). It never jumps at the join of a map whose sides join.
 */
interface Scroll {
	x(rate: number, period: number): number;
	y(rate: number, period?: number): number;
}

type Paint = (x: number, y: number) => Rgb | null;

const layer = (depth: number, paint: Paint): Layer => ({ canvas: picture(W, H, paint), depth });

const cols = (...hex: string[]) => hex.map(rgb);
const TAU = Math.PI * 2;
/** A wavy line that wraps every W pixels: a sum of sines with whole numbers of waves. */
const wave = (x: number, base: number, parts: readonly (readonly [number, number, number])[]) =>
	base + parts.reduce((sum, [k, amp, phase]) => sum + amp * Math.sin((TAU * k * x) / W + phase), 0);
/** The rock's smooth noise, made to wrap with the layers. */
const noise = (x: number, y: number, size: number, seed: number) =>
	valueNoise(x, y, size, seed, Math.round(W / size));
const star = (x: number, y: number, odds: number, seed = 0) =>
	hash(x + seed * 7919, y + seed * 104729) < odds;
/** Mountains: a jagged line made of triangles that wraps. */
const peaks = (x: number, base: number, every: number, height: number, seed: number) => {
	const i = Math.floor(x / every);
	const f = x / every - i;
	const h1 = hash(((i % (W / every)) + W) % (W / every), seed);
	const h2 = hash((((i + 1) % (W / every)) + W) % (W / every), seed);
	const tri = 1 - Math.abs(f - 0.5) * 2;
	return (
		base - (h1 * (1 - f) + h2 * f) * height * 0.5 - tri * height * (0.4 + 0.6 * hash(i, seed + 1))
	);
};

const moonlit = (): Backdrop => {
	const sky = cols('#000014', '#05052a', '#0d0d40', '#1a1a52');
	const moon = rgb('#c8c8b0');
	const crater = rgb('#a4a48c');
	const halo = rgb('#22225e');
	const far = rgb('#14143a');
	const mid = rgb('#0b0b26');
	const rim = rgb('#2c2c66');
	return {
		layers: [
			layer(0.03, (x, y) => {
				const d = Math.hypot(x - 470, y - 52);
				if (d < 17) return noise(x, y, 5, 3) > 0.62 ? crater : moon;
				if (d < 26 && ((x + y) & 1) === 0) return halo;
				if (star(x, y, 0.003)) return rgb('#8888aa');
				return dithered(sky, y / H, x, y);
			}),
			layer(0.12, (x, y) =>
				y >
				wave(x, 150, [
					[2, 14, 0],
					[5, 8, 1],
					[11, 3, 2],
				])
					? far
					: null,
			),
			layer(0.25, (x, y) => {
				const top = peaks(x, 205, 40, 50, 4);
				if (y < top) return null;
				return y - top < 1 && x % 3 !== 0 ? rim : mid;
			}),
		],
	};
};

const deepSea = (): Backdrop => {
	const water = cols('#0b4a5e', '#073a50', '#052c42', '#031d30', '#020f1c');
	const ray = rgb('#14607a');
	const kelpFar = rgb('#05283a');
	const kelpNear = rgb('#031c2a');
	return {
		layers: [
			layer(0.03, (x, y) => {
				const band = (x + y * 0.45) % 90;
				const t = y / H;
				if (band < 12 && t < 0.6 && hash(x, y) > t * 1.6 + 0.15) return ray;
				return dithered(water, t, x, y);
			}),
			layer(0.12, (x, y) => {
				const i = Math.floor(x / 23);
				const stalk = 23 * i + 11 + Math.sin(y * 0.06 + i) * 3;
				const height = 90 + hash(i % 28, 5) * 110;
				if (Math.abs(x - stalk) < 1.5 && y > H - height) return kelpFar;
				if (Math.abs(x - stalk) < 4 && y > H - height && (y + i * 7) % 14 < 4) return kelpFar;
				return y >
					wave(x, 236, [
						[3, 10, 1],
						[7, 4, 2],
					])
					? kelpFar
					: null;
			}),
			layer(0.28, (x, y) => {
				const top = wave(x, 246, [
					[2, 9, 0],
					[9, 4, 1],
				]);
				if (y > top) return kelpNear;
				const i = Math.floor(x / 41);
				const stalk = 41 * i + 20 + Math.sin(y * 0.05 + i * 2) * 4;
				const height = 60 + hash(i % 16, 9) * 90;
				if (Math.abs(x - stalk) < 2 && y > H - height) return kelpNear;
				return null;
			}),
		],
		life: (ctx, tick, scroll) => {
			// A shoal of fish: small dark arrows that drift across, a little faster than the far layer.
			const t = tick / 60;
			ctx.fillStyle = '#0e5a70';
			for (let i = 0; i < 22; i++) {
				const fx = around(i * 37 + t * 14 - scroll.x(0.18, 420), 420) - 50;
				const fy = 60 + ((i * 53) % 70) + Math.sin(t * 1.3 + i) * 4 - scroll.y(0.05);
				ctx.fillRect(Math.round(fx), Math.round(fy), 4, 1);
				ctx.fillRect(Math.round(fx) + 1, Math.round(fy) - 1, 2, 3);
				ctx.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 1, 3);
			}
		},
	};
};

const gasGiant = (): Backdrop => {
	const nebula = cols('#000000', '#0c0620', '#1c0c3a', '#2a1252');
	const bands = cols('#2e2018', '#3d2a20', '#261a14', '#4a3426', '#34241b');
	const shadow = rgb('#0c0806');
	const ring = rgb('#4a4234');
	const ringDim = rgb('#2c271f');
	return {
		layers: [
			layer(0.01, (x, y) => {
				if (star(x, y, 0.004, 1)) return rgb('#666688');
				const n = noise(x, y, 40, 2) * 0.7 + noise(x, y, 12, 3) * 0.3;
				return dithered(nebula, Math.max(0, n - 0.35) * 1.6, x, y);
			}),
			layer(0.04, (x, y) => {
				const cx = 180;
				const cy = 175;
				const r = 64;
				const dx = x - cx;
				const dy = y - cy;
				// The ring: a thin tilted ellipse, in front of the planet below its middle.
				const rx = dx * Math.cos(0.25) + dy * Math.sin(0.25);
				const ry = -dx * Math.sin(0.25) + dy * Math.cos(0.25);
				const e = Math.hypot(rx / 1.9, ry / 0.32);
				const inRing = e > r * 0.98 && e < r * 1.18 && Math.floor(e) % 5 !== 0;
				const d = Math.hypot(dx, dy);
				if (inRing && (ry > 0 || d > r)) return (x + y) & 1 ? ring : ringDim;
				if (d < r) {
					const lit = (dx * -0.6 + dy * -0.5) / r;
					if (lit < -0.35 && ((x + y) & 1 || lit < -0.55)) return shadow;
					return dithered(bands, (Math.sin(dy * 0.11 + Math.sin(dx * 0.03) * 0.8) + 1) / 2, x, y);
				}
				const mx = Math.hypot(x - 520, y - 60);
				if (mx < 9) return x - 520 + (y - 60) > 4 ? rgb('#22222a') : rgb('#4a4a58');
				return null;
			}),
			layer(0.1, (x, y) => (star(x, y, 0.0015, 4) ? rgb('#aaaacc') : null)),
			layer(0.2, (x, y) => (star(x, y, 0.0008, 5) ? rgb('#ccccee') : null)),
		],
	};
};

const aurora = (): Backdrop => {
	const sky = cols('#00040c', '#000c1a', '#001826', '#00222e');
	const green = cols('#00222e', '#0a4038', '#126450', '#1c8060');
	const pink = rgb('#5a2a6a');
	const far = rgb('#0b2636');
	const snow = rgb('#3a6276');
	const mid = rgb('#061a26');
	return {
		layers: [
			layer(0.03, (x, y) => {
				if (star(x, y, 0.002)) return rgb('#6688aa');
				const base = wave(x, 150, [
					[1, 18, 0],
					[3, 10, 2],
					[6, 4, 1],
				]);
				const curtain = (Math.sin(x * 0.21) + Math.sin(x * 0.07 + 1)) * 0.25 + 0.5;
				const below = base - y;
				if (below > 0 && below < 90) {
					const t = (1 - below / 90) * curtain;
					if (below > 72 && hash(x, y) < 0.4) return pink;
					return dithered(green, t * 1.1, x, y);
				}
				return dithered(sky, y / H, x, y);
			}),
			layer(0.12, (x, y) => {
				const top = peaks(x, 236, 64, 60, 7);
				if (y < top) return null;
				return y - top < 4 + hash(x >> 2, 3) * 4 ? snow : far;
			}),
			layer(0.26, (x, y) => (y > peaks(x, 252, 36, 28, 9) ? mid : null)),
		],
	};
};

const volcanoes = (): Backdrop => {
	const sky = cols('#0a0000', '#1a0300', '#330800', '#5a1400', '#7a2200');
	const smoke = rgb('#1c0904');
	const cone = rgb('#1f0700');
	const glow = cols('#cc3300', '#ff6600', '#ffaa33');
	const lava = rgb('#b32a00');
	const mid = rgb('#120400');
	const cones = [
		[140, 120, 60],
		[430, 95, 80],
	] as const;
	return {
		layers: [
			layer(0.03, (x, y) => {
				// Smoke plumes leaning right from each crater.
				for (const [cx, top] of cones) {
					const rise = top - y;
					if (rise > 0 && rise < 110) {
						const wx = cx + rise * 0.6 + Math.sin(rise * 0.08) * 10;
						const r = 8 + rise * 0.28;
						if (Math.abs(x - wx) < r * (0.7 + noise(x, y, 10, 4) * 0.5)) return smoke;
					}
				}
				return dithered(sky, y / H, x, y);
			}),
			layer(0.1, (x, y) => {
				for (const [cx, top, half] of cones) {
					const dx = Math.abs(x - cx);
					const coneTop = top + Math.max(0, dx - 8) * (130 / (half * 2));
					if (dx < 8 && y >= top - 2 && y < top + 2) return dithered(glow, (8 - dx) / 8, x, y);
					if (y >= coneTop) {
						// Lava runs: two wiggly lines down each slope.
						for (const side of [-1, 1]) {
							const run = cx + side * (4 + (y - top) * 0.45) + Math.sin(y * 0.3) * 2;
							if (Math.abs(x - run) < 1 && y < top + 70 && hash(x, y) > 0.25) return lava;
						}
						return cone;
					}
				}
				return y >
					wave(x, 220, [
						[2, 6, 0],
						[5, 3, 1],
					])
					? cone
					: null;
			}),
			layer(0.24, (x, y) => (y > peaks(x, 248, 30, 30, 11) ? mid : null)),
		],
	};
};

const neonCity = (): Backdrop => {
	const sky = cols('#08001a', '#14062a', '#220c3a', '#36144a', '#4a1f55');
	const far = rgb('#150c26');
	const farLit = cols('#5a4a2a', '#2a4a5a', '#5a2a4a');
	const mid = rgb('#0c0718');
	const neon = cols('#cc2a7a', '#2ab8cc', '#ccaa2a');
	return {
		layers: [
			layer(0.02, (x, y) => dithered(sky, y / H, x, y)),
			layer(0.1, (x, y) => {
				const i = Math.floor(x / 14);
				const top = 120 + hash(i % 46, 1) * 70 - (hash(i % 46, 2) > 0.85 ? 50 : 0);
				if (y < top)
					return Math.abs(x - (i * 14 + 7)) < 1 && y > top - 12 && hash(i, 3) > 0.7 ? far : null;
				if (x % 14 > 11) return null;
				if (x % 3 === 1 && y % 4 === 2 && hash(x, y) < 0.22)
					return farLit[Math.floor(hash(y, x) * 3)] ?? far;
				return far;
			}),
			layer(0.24, (x, y) => {
				const i = Math.floor(x / 36);
				const left = i * 36;
				const width = 22 + hash(i % 18, 4) * 12;
				const top = 150 + hash(i % 18, 5) * 60;
				if (x - left > width || y < top) return null;
				// A vertical neon sign down one side of some towers.
				const k = Math.floor(hash(i % 18, 6) * 3);
				if (hash(i % 18, 7) > 0.4 && x - left >= 3 && x - left <= 4 && y > top + 6 && y < top + 30)
					return (y >> 2) % 2 ? (neon[k] ?? mid) : mid;
				return mid;
			}),
		],
		life: (ctx, tick, scroll) => {
			// Rain: short slanted streaks, faster than anything else, so it reads as near.
			ctx.fillStyle = '#4a4a7a';
			for (let i = 0; i < 70; i++) {
				const x = around(hash(i, 1) * 360 - tick * 1.2 - scroll.x(0.5, 360), 360) - 20;
				const y = around(hash(i, 2) * 220 + tick * 4 - scroll.y(0.5, 220), 220) - 10;
				ctx.fillRect(Math.round(x), Math.round(y), 1, 3);
				ctx.fillRect(Math.round(x) - 1, Math.round(y) + 3, 1, 2);
			}
			// Hover cars: two lights crossing far away.
			for (let i = 0; i < 3; i++) {
				const x = around(tick * (0.6 + i * 0.3) + i * 140 - scroll.x(0.1, 400), 400) - 40;
				const y = 70 + i * 22 - scroll.y(0.04);
				ctx.fillStyle = (tick >> 3) % 2 ? '#ff5577' : '#aa3355';
				ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
				ctx.fillStyle = '#ffeeaa';
				ctx.fillRect(Math.round(x) + 3, Math.round(y), 1, 1);
			}
		},
	};
};

const crystals = (): Backdrop => {
	const bg = cols('#06000e', '#0e001e', '#160028', '#1c0233');
	const far = rgb('#1a0a33');
	const facet = rgb('#2a1450');
	const glowLine = rgb('#40246e');
	const mid = rgb('#100622');
	const prism = (
		x: number,
		y: number,
		cx: number,
		base: number,
		w: number,
		h: number,
		tilt: number,
		up: boolean,
	) => {
		const yy = up ? base - y : y - base;
		if (yy < 0 || yy > h) return 0;
		const centre = cx + tilt * yy;
		const half = yy > h - w ? w * ((h - yy) / w) : w;
		const dx = x - centre;
		if (Math.abs(dx) > half) return 0;
		if (Math.abs(dx) > half - 1) return 3;
		return dx < 0 ? 2 : 1;
	};
	const set = [
		[60, 26, 150, 0.15, true],
		[180, 18, 110, -0.2, true],
		[300, 30, 170, 0.05, true],
		[450, 22, 130, -0.1, true],
		[570, 16, 100, 0.25, true],
		[120, 14, 70, 0.1, false],
		[380, 20, 90, -0.15, false],
		[520, 12, 60, 0, false],
	] as const;
	return {
		layers: [
			layer(0.03, (x, y) => dithered(bg, y / H, x, y)),
			layer(0.12, (x, y) => {
				for (const [cx, w, h, tilt, up] of set) {
					const p = prism(x, y, cx, up ? H : 0, w, h, tilt, up);
					if (p === 3) return glowLine;
					if (p === 2) return facet;
					if (p === 1) return far;
				}
				return null;
			}),
			layer(0.26, (x, y) => {
				const p = prism(
					x,
					y,
					((x / 160) | 0) * 160 + 80,
					H,
					30,
					60 + hash((x / 160) | 0, 2) * 40,
					0.1,
					true,
				);
				return p ? mid : null;
			}),
		],
	};
};

const jungle = (): Backdrop => {
	const bg = cols('#000a04', '#00160a', '#002412', '#00301a', '#001a0c');
	const mist = rgb('#0a3a24');
	const temple = rgb('#063018');
	const trunks = rgb('#03200f');
	const canopy = rgb('#010f06');
	return {
		layers: [
			layer(0.03, (x, y) => {
				if (y > 120 && y < 170 && noise(x, y, 18, 6) > 0.58 && (x + y) & 1) return mist;
				return dithered(bg, y / H, x, y);
			}),
			layer(0.1, (x, y) => {
				// A stepped temple, five tiers, with a doorway.
				const dx = Math.abs(x - 250);
				const tier = Math.floor((y - 110) / 18);
				if (y >= 110 && tier >= 0 && dx < 30 + tier * 18) {
					if (dx < 5 && y > 230) return null;
					return (y - 110) % 18 === 0 ? mist : temple;
				}
				if (y >= 92 && y < 110 && dx < 14) return temple;
				return y >
					wave(x, 214, [
						[3, 8, 0],
						[8, 3, 1],
					])
					? temple
					: null;
			}),
			layer(0.22, (x, y) => {
				const i = Math.floor(x / 53);
				const cx = i * 53 + 26 + Math.sin(y * 0.02 + i) * 3;
				const w = 5 + hash(i % 12, 3) * 4 + Math.max(0, y - 220) * 0.3;
				if (Math.abs(x - cx) < w) return trunks;
				const vine = (x * 7) % 29 === 0 && y < 30 + hash(x, 9) * 110;
				if (vine) return trunks;
				return y <
					wave(x, 34, [
						[4, 14, 0],
						[11, 7, 2],
						[23, 3, 1],
					])
					? canopy
					: null;
			}),
		],
	};
};

const orbital = (): Backdrop => {
	const ocean = cols('#06183a', '#0a2652', '#103470');
	const cloud = rgb('#3a5478');
	const air = rgb('#2a6aa8');
	const girder = rgb('#1a1e27');
	const girderLit = rgb('#2a303c');
	return {
		layers: [
			layer(0.02, (x, y) => {
				const d = Math.hypot(x - 320, y - 520);
				if (d < 340) {
					if (noise(x, y, 16, 8) > 0.6 && (x + y) & 1) return cloud;
					return dithered(ocean, (340 - d) / 120, x, y);
				}
				if (d < 343) return air;
				if (d < 348 && (x + y) & 1) return rgb('#123a66');
				return star(x, y, 0.003, 2) ? rgb('#8888aa') : rgb('#000004');
			}),
			layer(0.2, (x, y) => {
				// A truss: two rails with diagonal bracing, and an upright every 160 px.
				const rail = (y >= 40 && y < 43) || (y >= 70 && y < 73);
				const inTruss = y >= 40 && y < 73;
				const k = (x % 30) - (y - 40) * (30 / 33);
				const brace = inTruss && (Math.abs(k) < 1.2 || Math.abs(k - 30) < 1.2);
				const upright = x % 160 > 150 && y >= 0;
				if (rail) return girderLit;
				if (brace || upright) return girder;
				return null;
			}),
		],
		life: (ctx, tick, scroll) => {
			// Beacons on the truss, blinking in turn.
			for (let i = 0; i < 6; i++) {
				if (((tick >> 4) + i) % 4 !== 0) continue;
				const x = around(i * 160 + 155 - scroll.x(0.2, 640), 640);
				const y = 56 - scroll.y(0.04);
				ctx.fillStyle = '#ff3333';
				ctx.fillRect(Math.round(x) - 1, Math.round(y), 2, 2);
			}
		},
	};
};

const mesas = (): Backdrop => {
	const sky = cols('#1a0a33', '#3a1446', '#6a1e4c', '#a6304c', '#d65a3c', '#f08a4a');
	const sun = cols('#ffd27a', '#ffb860');
	const far = rgb('#4a1e40');
	const mid = rgb('#2c1028');
	return {
		layers: [
			layer(0.02, (x, y) => {
				const d = Math.hypot(x - 400, y - 150);
				// The sun, cut by bands that grow thicker towards the horizon.
				if (d < 40 && !(y > 140 && (y - 140) % 9 < (y - 140) / 9))
					return dithered(sun, (y - 110) / 80, x, y);
				if (star(x, y, 0.002) && y < 80) return rgb('#aa88aa');
				return dithered(sky, y / (H * 0.85), x, y);
			}),
			layer(0.1, (x, y) => {
				// Flat-topped mesas.
				const i = Math.floor(x / 128);
				const f = x % 128;
				const width = 50 + hash(i % 5, 1) * 50;
				const top = 150 + hash(i % 5, 2) * 30;
				const slope = Math.max(0, f - width) * 2.2;
				return y > top + slope ? far : y > 225 ? far : null;
			}),
			layer(0.24, (x, y) => {
				const i = Math.floor(x / 46);
				const cx = i * 46 + 20;
				const top = 190 + hash(i % 14, 3) * 30;
				const neck = y < top + 14 ? 6 : 4 + (y - top) * 0.12;
				if (y > top && Math.abs(x - cx) < neck) return mid;
				return y >
					wave(x, 246, [
						[3, 5, 0],
						[7, 3, 2],
					])
					? mid
					: null;
			}),
		],
	};
};

const painters = {
	moonlit,
	deepSea,
	gasGiant,
	aurora,
	volcanoes,
	neonCity,
	crystals,
	jungle,
	orbital,
	mesas,
} as const;

export type BackdropId = keyof typeof painters;

const cache = new Map<BackdropId, Backdrop>();
/** Each backdrop is painted once, the first time it is needed. */
function painted(id: BackdropId): Backdrop {
	let backdrop = cache.get(id);
	if (!backdrop) {
		backdrop = painters[id]();
		cache.set(id, backdrop);
	}
	return backdrop;
}

/**
 * Draws a backdrop for a camera at (x, y) in a cave of the given size. In a cave whose sides join
 * (`wraps`), the world behind never jumps at a join: sideways, each layer goes round a whole number
 * of times in the cave's width; up and down, it slides down to the middle of the cave and back.
 */
export function drawBackdrop(
	ctx: CanvasRenderingContext2D,
	id: BackdropId,
	cam: { x: number; y: number },
	cave: { width: number; height: number; wraps?: boolean },
	view: { width: number; height: number },
	tick: number,
) {
	const b = painted(id);
	// Up and down, the layers slide only a little: by how far down the cave the camera is (0 at
	// the top, 1 at the bottom); in a cave whose sides join, down to the middle and back.
	const span = cave.height - view.height;
	const down = cave.wraps
		? 1 - Math.abs((2 * around(cam.y + view.height / 2, cave.height)) / cave.height - 1)
		: span > 0
			? cam.y / span
			: 0;
	const scroll: Scroll = {
		x: (rate, period) =>
			around(cam.x * (cave.wraps ? turns(rate, period, cave.width) : rate), period),
		y: (rate, period) =>
			period === undefined
				? down * span * rate
				: around(cam.y * (cave.wraps ? turns(rate, period, cave.height) : rate), period),
	};
	for (const l of b.layers) {
		const ox = Math.round(scroll.x(l.depth, W));
		const oy = Math.round((H - view.height) * (0.5 + (down - 0.5) * Math.min(1, l.depth * 3)));
		ctx.drawImage(l.canvas, -ox, -oy);
		ctx.drawImage(l.canvas, W - ox, -oy);
	}
	b.life?.(ctx, tick, scroll);
}
