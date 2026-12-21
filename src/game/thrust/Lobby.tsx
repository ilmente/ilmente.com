// Pieces of the multiplayer lobby (docs/adr/0019): a player's ship in their colour; a picture of
// a style, to see what its world looks like; the map just made, whole, every pad marked; and the
// score table, shown when a fight is won.
import { useEffect, useMemo, useRef } from 'react';
import { VIEW } from '../frame';
import { arenaMap, gridOf } from './arenas';
import { buildCave, type Cave } from './cave';
import { C, SHIP } from './colours';
import { paintCave } from './paint';
import { startRace } from './race';
import { camera, drawFrame } from './render';
import { STEPS, sprites } from './ship';
import { type ThemeId, themes } from './themes';
import type { Pick } from './together';
import { tracks } from './tracks';

/** A ship, nose up, with its body in `colour`: one pixel per pixel, scaled up by CSS. */
export function ShipIcon({ colour }: { colour: string }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const ctx = canvas.current?.getContext('2d');
		if (!ctx) return;
		ctx.clearRect(0, 0, 13, 13);
		for (const pixel of sprites[0] ?? []) {
			ctx.fillStyle = pixel.part === 'body' ? colour : SHIP[pixel.part];
			ctx.fillRect(pixel.dx + 7, pixel.dy + 7, 1, 1);
		}
	}, [colour]);
	return <canvas ref={canvas} className="lobby__ship" width={13} height={13} />;
}

/** The pictures on the lobby's right: as wide as each other (in the game's pixels). */
const WIDTH = 112;
const STYLE_HEIGHT = 32;

/** A style's world, painted once: the first cave in that style, without its gates and guns. */
const worlds = new Map<ThemeId, { cave: Cave; picture: HTMLCanvasElement }>();
const worldOf = (theme: ThemeId) => {
	let world = worlds.get(theme);
	const first = tracks[0];
	if (!world && first) {
		const cave = buildCave({ ...first.map, theme, gates: [], doors: [], turrets: [] });
		world = { cave, picture: paintCave(cave) };
		worlds.set(theme, world);
	}
	return world;
};

/**
 * A style, as you would fly in it: a wide piece of its world at half size, with your ship in your
 * colour, so there is more of the world to see than of the ship.
 */
export function StylePicture({ theme, colour }: { theme: ThemeId; colour: string }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const ctx = canvas.current?.getContext('2d');
		const world = worldOf(theme);
		if (!ctx || !world) return;
		const frame = document.createElement('canvas');
		frame.width = VIEW.width;
		frame.height = VIEW.height;
		const fctx = frame.getContext('2d');
		if (!fctx) return;
		// Just above the first pad, taking off: ground, rock and sky in one picture.
		const race = startRace(world.cave);
		const ship = {
			...race.ship,
			y: race.ship.y - 16,
			angle: (2 * Math.PI * 2) / STEPS,
			state: 'flying' as const,
			thrusting: true,
		};
		drawFrame(fctx, world.picture, world.cave, { ...race, ship, started: true }, 6, false, [], {
			name: '',
			colour,
		});
		// Take twice the picture's size round the ship, from a little above it to well below it,
		// and halve it. The camera stops at the cave's edges, so the ship isn't always mid-frame.
		const cam = camera(world.cave, ship.x, ship.y);
		const clamp = (v: number, most: number) => Math.min(Math.max(v, 0), most);
		ctx.imageSmoothingEnabled = false;
		ctx.drawImage(
			frame,
			clamp(ship.x - cam.x - WIDTH, VIEW.width - WIDTH * 2),
			clamp(ship.y - cam.y - 24, VIEW.height - STYLE_HEIGHT * 2),
			WIDTH * 2,
			STYLE_HEIGHT * 2,
			0,
			0,
			WIDTH,
			STYLE_HEIGHT,
		);
	}, [theme, colour]);
	return <canvas ref={canvas} className="lobby__picture" width={WIDTH} height={STYLE_HEIGHT} />;
}

/**
 * The map the captain's pick makes for the players in the room, whole, a pixel per tile: rock in
 * the style's colours, each player's pad in their colour, in arrival order.
 */
export function MapPicture({ pick, colours }: { pick: Pick; colours: readonly string[] }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const players = Math.max(colours.length, 1);
	const map = useMemo(() => arenaMap({ ...pick, players }), [pick, players]);
	useEffect(() => {
		const el = canvas.current;
		const ctx = el?.getContext('2d');
		if (!el || !ctx) return;
		const rows = map.tiles.length;
		const cols = map.tiles[0]?.length ?? 0;
		el.width = cols;
		el.height = rows;
		const { rock } = themes[pick.theme];
		// With open edges, rock facing air across a join has its edge too.
		const grid = gridOf(map.tiles, map.wraps === true);
		const air = (x: number, y: number) => grid.at(x, y);
		ctx.fillStyle = C.black;
		ctx.fillRect(0, 0, cols, rows);
		for (let y = 0; y < rows; y++)
			for (let x = 0; x < cols; x++) {
				if (air(x, y)) continue;
				const edge = air(x + 1, y) || air(x - 1, y) || air(x, y + 1) || air(x, y - 1);
				ctx.fillStyle = edge ? rock.edge : (rock.colours[0] ?? rock.edge);
				ctx.fillRect(x, y, 1, 1);
			}
		map.pads.forEach((pad, i) => {
			ctx.fillStyle = colours[i] ?? C.white;
			ctx.fillRect(pad.x - 2, pad.y - 1, 4, 2);
		});
	}, [map, pick.theme, colours]);
	return <canvas ref={canvas} className="lobby__picture" />;
}

/** The fight's score, as a table: each player's ship and name in their colour, kills, deaths. */
export function ScoreTable({
	rows,
	labels,
}: {
	rows: readonly { name: string; colour: string; kills: number; deaths: number }[];
	labels: { kills: string; deaths: string };
}) {
	return (
		<table className="score">
			<thead>
				<tr>
					<th colSpan={2} />
					<th>{labels.kills}</th>
					<th>{labels.deaths}</th>
				</tr>
			</thead>
			<tbody>
				{rows.map((row) => (
					<tr key={row.name}>
						<td>
							<ShipIcon colour={row.colour} />
						</td>
						<td style={{ color: row.colour }}>{row.name}</td>
						<td>{row.kills}</td>
						<td>{row.deaths}</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}
