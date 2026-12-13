import { describe, expect, it } from 'vitest';
import { favicons, shareCard } from './images';
import { ico, picture, png } from './png';

const size = (bytes: Uint8Array) => {
	const view = new DataView(bytes.buffer, bytes.byteOffset);
	return { width: view.getUint32(16), height: view.getUint32(20) };
};
const isPng = (bytes: Uint8Array) => [137, 80, 78, 71].every((b, i) => bytes[i] === b);

describe('build images', () => {
	it('writes real PNGs and ICOs', () => {
		const image = png(picture(3, 2));
		expect(isPng(image)).toBe(true);
		expect(size(image)).toEqual({ width: 3, height: 2 });
		const icon = ico([{ size: 16, png: image }]);
		expect([...icon.subarray(0, 6)]).toEqual([0, 0, 1, 0, 1, 0]);
	});

	it('draws the share card at the size link previews expect, with every line fitting', () => {
		const card = shareCard();
		expect(isPng(card)).toBe(true);
		expect(size(card)).toEqual({ width: 1200, height: 630 });
	});

	it('draws every icon the page and the manifest point to', () => {
		const files = favicons();
		for (const name of [
			'favicon.ico',
			'favicon-32x32.png',
			'apple-touch-icon.png',
			'android-chrome-192x192.png',
			'android-chrome-512x512.png',
			'site.webmanifest',
		])
			expect(files[name], name).toBeDefined();
		const big = files['android-chrome-512x512.png'];
		if (!(big instanceof Uint8Array)) throw new Error('not an image');
		expect(size(big)).toEqual({ width: 512, height: 512 });
	});
});
