// The Tape Deck's songs, read at build time from static/music (docs/adr/0021): what each file's own
// first bytes say about it, so nobody keeps a list by hand.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

export interface Song {
	/** Its name in an address: "02 Being Kind.mp3" is `being-kind`. */
	id: string;
	/** Its name as a file, in the Music folder. */
	file: string;
	title: string;
	/** Where the file itself is served. */
	src: string;
	seconds: number;
	kbps: number;
	khz: number;
	stereo: boolean;
}

type Sound = Pick<Song, 'seconds' | 'kbps' | 'khz' | 'stereo'>;

const sound = (bytes: number, seconds: number, hertz: number, channels: number): Sound => ({
	seconds: Math.round(seconds),
	kbps: Math.round((bytes * 8) / seconds / 1000),
	khz: Math.round(hertz / 1000),
	stereo: channels > 1,
});

/** Layer III bit rates, in kbps, by the header's four bits: MPEG 1, then MPEG 2 and 2.5. */
const RATES = [
	[0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
	[0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
] as const;
const HERTZ = [44100, 48000, 32000] as const;

interface Frame {
	mpeg1: boolean;
	kbps: number;
	hertz: number;
	channels: number;
	/** How long the frame is, in bytes: the next one starts right after it. */
	size: number;
}

/** The MP3 frame that starts at `at`, or nothing if none does. */
function frameAt(data: Buffer, at: number): Frame | undefined {
	if (at + 4 > data.length) return undefined;
	const head = data.readUInt32BE(at);
	const version = (head >>> 19) & 3; // 0: MPEG 2.5, 2: MPEG 2, 3: MPEG 1
	if (head >>> 21 !== 0x7ff || version === 1 || ((head >>> 17) & 3) !== 1) return undefined;
	const mpeg1 = version === 3;
	const kbps = RATES[mpeg1 ? 0 : 1][(head >>> 12) & 15];
	const base = HERTZ[(head >>> 10) & 3];
	if (!kbps || !base) return undefined;
	const hertz = base / (mpeg1 ? 1 : version === 2 ? 2 : 4);
	const size = Math.floor(((mpeg1 ? 144 : 72) * kbps * 1000) / hertz) + ((head >>> 9) & 1);
	return { mpeg1, kbps, hertz, channels: ((head >>> 6) & 3) === 3 ? 1 : 2, size };
}

/** An MP3: its first frame says how it sounds, and usually how many frames follow. */
export function readMp3(data: Buffer): Sound {
	// Tags (a title, a cover) come first, and say how long they are, seven bits to a byte.
	let at = 0;
	if (data.toString('latin1', 0, 3) === 'ID3')
		at = 10 + data.subarray(6, 10).reduce((size, byte) => size * 128 + (byte & 127), 0);
	// Two frames in a row, so a stray byte in the padding is not taken for one.
	let frame = frameAt(data, at);
	while (at < data.length && !(frame && frameAt(data, at + frame.size))) {
		at += 1;
		frame = frameAt(data, at);
	}
	if (!frame) throw new Error('no MP3 sound in it');

	const bytes = data.length - at;
	const { mpeg1, hertz, channels } = frame;
	const samples = mpeg1 ? 1152 : 576;
	// Songs of a varying bit rate count their frames in the first one, which holds no sound.
	const side = mpeg1 ? (channels === 1 ? 17 : 32) : channels === 1 ? 9 : 17;
	const xing = at + 4 + side;
	const mark = data.toString('latin1', xing, xing + 4);
	const counted = (mark === 'Xing' || mark === 'Info') && (data.readUInt32BE(xing + 4) & 1) === 1;
	const seconds = counted
		? (data.readUInt32BE(xing + 8) * samples) / hertz
		: (bytes * 8) / (frame.kbps * 1000);
	return sound(bytes, seconds, hertz, channels);
}

/** "01 Title.mp3" is "Title": the number is only there to put them in order. */
export const titleOf = (file: string): string =>
	file
		.normalize('NFC')
		.replace(/\.[^.]+$/, '')
		.replace(/^\d+[\s._-]+(?=\S)/, '');

const slug = (title: string): string =>
	title
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, '-')
		.replace(/^-|-$/g, '');

/** The files that are songs, in playing order. */
export const songFiles = (files: readonly string[]): string[] =>
	files
		.filter((file) => file.toLowerCase().endsWith('.mp3'))
		.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

/** Where a song's file is served. Commas, accents and the like are fine in its name; these are not. */
export function addressOf(file: string): string {
	if (/[?#%]/.test(file)) throw new Error('a web address cannot hold ?, # or %: rename the file');
	return `/music/${encodeURI(file)}`;
}

export function readSongs(folder: string): Song[] {
	if (!existsSync(folder)) return [];
	const used = new Set<string>();
	return songFiles(readdirSync(folder)).map((file, index) => {
		const data = readFileSync(join(folder, file));
		const title = titleOf(file);
		let id = slug(title) || `song-${index + 1}`;
		if (used.has(id)) id = `${id}-${index + 1}`;
		used.add(id);
		try {
			return { id, file, title, src: addressOf(file), ...readMp3(data) };
		} catch (error) {
			throw new Error(`static/music/${file}: ${(error as Error).message}`);
		}
	});
}

/** `import { songs } from 'virtual:songs'`: the list, read again whenever the folder changes. */
export function songsPlugin(folder: string): Plugin {
	const id = '\0virtual:songs';
	return {
		name: 'songs',
		resolveId: (source) => (source === 'virtual:songs' ? id : undefined),
		load: (source) =>
			source === id ? `export const songs = ${JSON.stringify(readSongs(folder))};` : undefined,
		configureServer(server) {
			server.watcher.add(folder);
			server.watcher.on('all', (_event, path) => {
				if (!path.startsWith(folder)) return;
				const module = server.moduleGraph.getModuleById(id);
				if (module) server.moduleGraph.invalidateModule(module);
				server.ws.send({ type: 'full-reload' });
			});
		},
	};
}
