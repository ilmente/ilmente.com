import { describe, expect, it } from 'vitest';
import type { Song } from '../build/songs';
import { createPlayer, PRESETS } from './player';

const songs = ['a', 'b', 'c'].map(
	(id): Song => ({
		id,
		file: `${id}.mp3`,
		title: id,
		src: `/music/${id}.mp3`,
		seconds: 60,
		kbps: 192,
		khz: 44,
		stereo: true,
	}),
);

describe('the Tape Deck', () => {
	it('opens on the first song, silent, with the equaliser flat', () => {
		const { index, status, gains } = createPlayer(songs).getState();
		expect([index, status]).toEqual([0, 'stopped']);
		expect(gains.every((gain) => gain === 0)).toBe(true);
	});

	it('goes round the list both ways', () => {
		const player = createPlayer(songs);
		player.previous();
		expect(player.getState().index).toBe(2);
		player.next();
		expect(player.getState().index).toBe(0);
	});

	it('shuffles through every song before any comes back', () => {
		for (let round = 0; round < 50; round++) {
			const player = createPlayer(songs);
			player.turn({ shuffle: true });
			const heard = new Set([player.getState().index]);
			player.next();
			heard.add(player.getState().index);
			player.next();
			heard.add(player.getState().index);
			expect(heard.size).toBe(3);
		}
	});

	it('goes through its presets, and calls one changed by hand Custom', () => {
		const player = createPlayer(songs);
		player.nextPreset();
		expect(player.getState().gains).toEqual(PRESETS[1].gains);
		player.setBand(0, 5);
		expect(player.getState()).toMatchObject({ preset: 'custom' });
		expect(player.getState().gains[0]).toBe(5);
		player.nextPreset();
		expect(player.getState().preset).toBe('flat');
	});

	it('has nothing to play with no songs in it, and does not mind', () => {
		const player = createPlayer([]);
		player.play();
		player.next();
		player.previous();
		expect(player.getState()).toMatchObject({ index: 0, status: 'stopped' });
	});
});
