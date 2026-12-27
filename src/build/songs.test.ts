import { describe, expect, it } from 'vitest';
import { addressOf, readMp3, songFiles, titleOf } from './songs';

/** MPEG 1 Layer III, 128 kbps, 44.1 kHz, stereo: 417 bytes a frame. */
const FRAME = [0xff, 0xfb, 0x90, 0x00];
const frames = (count: number) => {
	const data = Buffer.alloc(417 * count);
	for (let i = 0; i < count; i++) data.set(FRAME, i * 417);
	return data;
};

describe('songs', () => {
	it('reads how long an MP3 is from its bit rate', () => {
		// 1,000 frames of 1,152 samples
		expect(readMp3(frames(1000))).toEqual({ seconds: 26, kbps: 128, khz: 44, stereo: true });
	});

	it('trusts the count in the first frame when the bit rate varies', () => {
		const data = frames(1000);
		data.write('Xing', 36, 'latin1');
		data.writeUInt32BE(1, 40);
		data.writeUInt32BE(2000, 44);
		expect(readMp3(data)).toMatchObject({ seconds: 52, kbps: 64 });
	});

	it('steps over the tags in front, and stray bytes', () => {
		const tag = Buffer.alloc(10 + 300, 0xff);
		tag.write('ID3', 0, 'latin1');
		tag.set([4, 0, 0, 0, 0, 2, 44], 3); // 2 × 128 + 44 = 300
		expect(readMp3(Buffer.concat([tag, Buffer.from([0, 255, 0]), frames(1000)])).seconds).toBe(26);
	});

	it('says so when a file is no MP3', () => {
		expect(() => readMp3(Buffer.from('not a song'))).toThrow('no MP3 sound');
	});

	it('takes the title from the file name, without the number that orders it', () => {
		expect(titleOf('01 First Light.mp3')).toBe('First Light');
		expect(titleOf('02 - È così.mp3')).toBe('È così');
		expect(titleOf('1984.mp3')).toBe('1984');
	});

	it('serves names with commas and accents, and refuses what an address cannot hold', () => {
		expect(addressOf('01 You & Me, Perché.mp3')).toBe(
			'/music/01%20You%20&%20Me,%20Perch%C3%A9.mp3',
		);
		expect(() => addressOf('Why?.mp3')).toThrow('rename the file');
	});

	it('plays in the order of the numbers, the MP3s only', () => {
		expect(songFiles(['10 J.mp3', '2 B.mp3', '1 A.wav', '.DS_Store'])).toEqual([
			'2 B.mp3',
			'10 J.mp3',
		]);
	});
});
