// Every cave theme side by side, on the same stretch of the first race: for choosing and tuning
// themes (src/game/themes.ts). Opened with /programs/thrust-issues?themes
import { useEffect, useRef, useState } from 'react';
import { copy } from '../content/copy';
import { Button } from '../ui/Button';
import { ARENA_TYPES, arenaMap } from './arenas';
import { buildCave } from './cave';
import { shipColour } from './colours';
import { paintCave } from './paint';
import { startRace } from './race';
import { drawFrame, VIEW } from './render';
import { type Theme, type ThemeId, themes } from './themes';
import { tracks } from './tracks';

const list: Theme[] = Object.values(themes);

/** Gate 1's tunnel: floor, ceiling, a gate and a ship in one picture. */
const SPOT = { x: 420, y: 520 };

export function ThemeGallery() {
	const canvases = useRef<(HTMLCanvasElement | null)[]>([]);

	useEffect(() => {
		const first = tracks[0];
		if (!first) return;
		const scenes = list.map((theme) => {
			// Each theme builds its own cave, so square themes get square walls.
			const cave = buildCave({ ...first.map, theme: theme.id as ThemeId });
			const race = startRace(cave);
			return {
				cave,
				picture: paintCave(cave),
				race: {
					...race,
					ship: { ...race.ship, ...SPOT, state: 'flying' as const, thrusting: true },
				},
			};
		});
		let tick = 0;
		let frame = 0;
		const loop = () => {
			frame = requestAnimationFrame(loop);
			tick++;
			scenes.forEach((scene, i) => {
				const ctx = canvases.current[i]?.getContext('2d');
				if (ctx) drawFrame(ctx, scene.picture, scene.cave, scene.race, tick);
			});
		};
		frame = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(frame);
	}, []);

	return (
		<div className="game__gallery fill">
			{list.map((theme, i) => (
				<figure key={theme.id}>
					<canvas
						ref={(el) => {
							canvases.current[i] = el;
						}}
						width={VIEW.width}
						height={VIEW.height}
					/>
					<figcaption>
						{theme.name} · {theme.walls} {theme.rock.fill}, {copy.game.backdrops[theme.backdrop]}
						{theme.decor.map((d) => `, ${d.kind}`).join('')}
						{theme.ambience.kind === 'none' ? '' : `, ${theme.ambience.kind}`}
						{theme.physics.gravity === 1 && theme.physics.drag === 1
							? ''
							: ` · gravity ×${theme.physics.gravity}, drag ×${theme.physics.drag}`}
					</figcaption>
				</figure>
			))}
		</div>
	);
}

const ARENA_PLAYERS = [2, 4, 6, 8, 10, 12];

/**
 * `?arenas`: every style with both types of dogfight map (arenas.ts), whole, for the owner to
 * review (docs/adr/0019). Each player's pad is marked in a colour of its own. The buttons change
 * how many players the maps are made for, and the number they are made from.
 */
export function ArenaGallery() {
	const [players, setPlayers] = useState(8);
	const [seed, setSeed] = useState(1);
	const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
	const pairs = list.flatMap((theme) => ARENA_TYPES.map((type) => ({ theme, type })));

	useEffect(() => {
		// One map at a time, so the window stays responsive while the rest are made.
		let next = 0;
		let timer = 0;
		const draw = () => {
			const pair = pairs[next];
			const canvas = canvases.current[next];
			next++;
			if (!pair) return;
			const ctx = canvas?.getContext('2d');
			if (ctx) {
				const arena = { type: pair.type, theme: pair.theme.id as ThemeId, players, seed };
				const cave = buildCave(arenaMap(arena));
				const whole = paintCave(cave);
				const k = Math.min(VIEW.width / cave.width, VIEW.height / cave.height);
				const w = cave.width * k;
				const h = cave.height * k;
				const x0 = (VIEW.width - w) / 2;
				const y0 = (VIEW.height - h) / 2;
				ctx.imageSmoothingEnabled = false;
				ctx.fillStyle = '#000';
				ctx.fillRect(0, 0, VIEW.width, VIEW.height);
				ctx.drawImage(whole, x0, y0, w, h);
				cave.pads.forEach((pad, i) => {
					ctx.fillStyle = shipColour((i * 360) / cave.pads.length, i % 2);
					ctx.fillRect(x0 + ((pad.x0 + pad.x1) / 2) * k - 3, y0 + pad.y * k - 4, 6, 4);
				});
			}
			timer = window.setTimeout(draw, 0);
		};
		draw();
		return () => window.clearTimeout(timer);
		// `pairs` is the same every time: themes and types don't change.
	}, [players, seed]);

	return (
		<div className="game__gallery fill">
			<nav className="game__gallery-bar">
				{ARENA_PLAYERS.map((n) => (
					<Button key={n} variant="text" aria-pressed={n === players} onClick={() => setPlayers(n)}>
						{copy.game.arenas.players(n)}
					</Button>
				))}
				<Button variant="text" onClick={() => setSeed(seed + 1)}>
					{copy.game.arenas.another}
				</Button>
				<span>{copy.game.arenas.number(seed)}</span>
			</nav>
			{pairs.map(({ theme, type }, i) => (
				<figure key={`${theme.id}-${type}`}>
					<canvas
						ref={(el) => {
							canvases.current[i] = el;
						}}
						width={VIEW.width}
						height={VIEW.height}
					/>
					<figcaption>
						{copy.game.arenas.types[type]} · {theme.name}
					</figcaption>
				</figure>
			))}
		</div>
	);
}
