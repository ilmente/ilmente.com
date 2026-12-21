// Dev-only: every song of the game, each behind a button, to be heard before it is played to.
// Open /src/game/super/jukebox.html on the dev server. Not part of the site.
import { setMuted, wake } from '../chip';
import { jukebox, type Score, score, setMusicOff } from '../music';
import { EXTRAS, SONGS } from './songs';

const tunes = jukebox();
const scores = Object.entries({ ...SONGS, ...EXTRAS }).map(([name, song]) => ({
	name,
	song,
	laid: score(song),
}));
let playing: Score | null = null;

const songs = document.getElementById('songs') as HTMLElement;
const now = document.getElementById('now') as HTMLElement;
const about = document.getElementById('about') as HTMLElement;

const buttons = scores.map(({ name, laid }) => {
	const button = document.createElement('button');
	button.textContent = name;
	button.onclick = () => choose(laid);
	songs.append(button);
	return { button, laid };
});
const stop = document.createElement('button');
stop.textContent = 'Stop';
stop.onclick = () => choose(null);
songs.append(stop);

function choose(laid: Score | null) {
	// A browser lets sound start only from a key or a tap; and here it is never switched off.
	wake();
	setMuted(false);
	setMusicOff(false);
	tunes.rewind();
	playing = laid;
	for (const one of buttons) one.button.setAttribute('aria-pressed', String(one.laid === laid));
}

about.innerHTML =
	'<tr><th>Song</th><th>Beats a minute</th><th>How long</th><th>Parts, in turn</th></tr>' +
	scores
		.map(
			({ name, song, laid }) =>
				`<tr><td>${name}</td><td>${song.bpm}</td><td>${Math.round(laid.loop.length * laid.step)} s</td><td>${song.order.join(' ')}${song.once ? ' (once)' : ''}</td></tr>`,
		)
		.join('');

const loop = () => {
	requestAnimationFrame(loop);
	if (!playing) {
		now.textContent = '';
		return;
	}
	tunes.play(playing);
	now.textContent = `part ${tunes.part() ?? ''}`;
};
requestAnimationFrame(loop);
