// Every cave theme side by side, on the same stretch of the first race: for choosing and tuning
// themes (src/game/themes.ts). Opened with /programs/thrust-issues?themes
import { useEffect, useRef } from 'react';
import { copy } from '../content/copy';
import { buildCave } from './cave';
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
