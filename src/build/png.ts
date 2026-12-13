// Tiny image writer for build time: an RGBA picture in, PNG (or ICO) bytes out. No dependencies.
// Used by the pre-render to draw the favicons and the share card (docs/adr/0016).
import { crc32, deflateSync } from 'node:zlib';
import { rgb } from '../ui/colour';

export type Rgba = readonly [number, number, number, number];

export interface Picture {
	width: number;
	height: number;
	data: Uint8Array;
}

export const picture = (width: number, height: number, fill: Rgba = [0, 0, 0, 0]): Picture => {
	const data = new Uint8Array(width * height * 4);
	for (let i = 0; i < data.length; i += 4) data.set(fill, i);
	return { width, height, data };
};

export const hex = (colour: string, alpha = 255): Rgba => [...rgb(colour), alpha];

export function rect(p: Picture, x: number, y: number, w: number, h: number, colour: Rgba) {
	for (let row = Math.max(0, y); row < Math.min(p.height, y + h); row++)
		for (let col = Math.max(0, x); col < Math.min(p.width, x + w); col++)
			p.data.set(colour, (row * p.width + col) * 4);
}

function chunk(type: string, body: Uint8Array): Uint8Array {
	const out = new Uint8Array(12 + body.length);
	const view = new DataView(out.buffer);
	view.setUint32(0, body.length);
	out.set(new TextEncoder().encode(type), 4);
	out.set(body, 8);
	view.setUint32(8 + body.length, crc32(out.subarray(4, 8 + body.length)));
	return out;
}

export function png(p: Picture): Uint8Array {
	const header = new Uint8Array(13);
	const view = new DataView(header.buffer);
	view.setUint32(0, p.width);
	view.setUint32(4, p.height);
	header.set([8, 6, 0, 0, 0], 8); // 8 bits, RGBA, standard compression, filter, no interlace
	const raw = new Uint8Array((p.width * 4 + 1) * p.height);
	for (let y = 0; y < p.height; y++)
		raw.set(p.data.subarray(y * p.width * 4, (y + 1) * p.width * 4), y * (p.width * 4 + 1) + 1);
	const parts = [
		new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(raw)),
		chunk('IEND', new Uint8Array()),
	];
	const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
	let at = 0;
	for (const part of parts) {
		out.set(part, at);
		at += part.length;
	}
	return out;
}

/** A .ico holding PNGs, which every browser that still asks for favicon.ico understands. */
export function ico(images: readonly { size: number; png: Uint8Array }[]): Uint8Array {
	const head = 6 + 16 * images.length;
	const out = new Uint8Array(head + images.reduce((n, image) => n + image.png.length, 0));
	const view = new DataView(out.buffer);
	view.setUint16(2, 1, true);
	view.setUint16(4, images.length, true);
	let offset = head;
	images.forEach((image, i) => {
		const at = 6 + 16 * i;
		out[at] = image.size % 256;
		out[at + 1] = image.size % 256;
		view.setUint16(at + 4, 1, true);
		view.setUint16(at + 6, 32, true);
		view.setUint32(at + 8, image.png.length, true);
		view.setUint32(at + 12, offset, true);
		out.set(image.png, offset);
		offset += image.png.length;
	});
	return out;
}
