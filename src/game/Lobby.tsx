// Pieces of the multiplayer lobby (docs/adr/0019): a player's ship in their colour, and the cave
// the captain has picked, whole, as the minimap draws it.
import { useEffect, useRef } from 'react';
import { caveOf } from './cave';
import { paintMinimap } from './paint';
import { sprites } from './ship';
import type { Track } from './tracks';

/** The cockpit and the edge, as every ship has them (render.ts). */
const COCKPIT = '#3399ff';
const EDGE = '#000000';

/** A ship, nose up, with its body in `colour`: one pixel per pixel, scaled up by CSS. */
export function ShipIcon({ colour }: { colour: string }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const ctx = canvas.current?.getContext('2d');
		if (!ctx) return;
		ctx.clearRect(0, 0, 13, 13);
		for (const pixel of sprites[0] ?? []) {
			ctx.fillStyle = pixel.part === 'body' ? colour : pixel.part === 'cockpit' ? COCKPIT : EDGE;
			ctx.fillRect(pixel.dx + 7, pixel.dy + 7, 1, 1);
		}
	}, [colour]);
	return <canvas ref={canvas} className="lobby__ship" width={13} height={13} />;
}

/** A cave, whole and small, as its minimap: what the round will be flown in. */
export function CavePreview({ track }: { track: Track }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const el = canvas.current;
		const ctx = el?.getContext('2d');
		if (!el || !ctx) return;
		const { picture } = paintMinimap(caveOf(track.map));
		el.width = picture.width;
		el.height = picture.height;
		ctx.fillStyle = EDGE;
		ctx.fillRect(0, 0, el.width, el.height);
		ctx.drawImage(picture, 0, 0);
	}, [track]);
	return <canvas ref={canvas} className="lobby__picture" />;
}
