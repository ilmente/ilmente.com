// The host's window: the switch, the room's name and link, and how many are in the room
// (docs/adr/0019-multiplayer.md).
// The work is in ../src-tauri/src/main.rs; this only shows it, in the game's look.
const { invoke } = window.__TAURI__.core;
const { listen } = window.__TAURI__.event;

const power = document.getElementById('power');
const state = document.getElementById('state');
const share = document.getElementById('share');
const shown = { room: document.getElementById('room'), link: document.getElementById('link') };
const note = document.getElementById('note');

const IDLE = "Switch on, then send the room's name or its link to whoever is playing.";

const people = (count) =>
	count === 0
		? 'Room open. Nobody in it yet.'
		: count === 1
			? '1 in the room.'
			: `${count} in the room.`;

/** One of three looks: closed (grey), starting (on, still waiting), open (green). */
function show(look, line) {
	document.body.className = look === 'closed' ? '' : `is-${look}`;
	power.checked = look !== 'closed';
	power.setAttribute('aria-checked', String(power.checked));
	power.disabled = look === 'starting';
	state.textContent = { closed: 'Room closed', starting: 'Opening...', open: 'Room open' }[look];
	share.hidden = look !== 'open';
	note.textContent = line;
}

power.addEventListener('change', async () => {
	if (!power.checked) {
		await invoke('stop');
		show('closed', IDLE);
		return;
	}
	// What it is waiting for comes from the app (its `progress` events), from the first moment.
	show('starting', '');
	try {
		const invite = await invoke('start');
		shown.room.textContent = invite.room;
		shown.link.textContent = invite.link;
		show('open', people(0));
	} catch (error) {
		show('closed', String(error));
	}
});

// Two Copy buttons: one for the room's name, one for the whole link.
for (const button of document.querySelectorAll('[data-copy]')) {
	const what = button.dataset.copy;
	button.addEventListener('click', async () => {
		try {
			await invoke('copy', { what });
			button.textContent = 'Copied';
			setTimeout(() => {
				button.textContent = 'Copy';
			}, 1500);
		} catch {
			// No clipboard: the text is selected instead, ready for the usual copy keys.
			getSelection().selectAllChildren(shown[what]);
		}
	});
}

listen('progress', (event) => {
	if (document.body.classList.contains('is-starting')) note.textContent = String(event.payload);
});

listen('count', (event) => {
	if (document.body.classList.contains('is-open')) note.textContent = people(event.payload);
});

listen('stopped', (event) => show('closed', String(event.payload)));

// The game's ship, pixel for pixel (src/ui/icons.ts), with its flame.
const SHIP = [
	'................',
	'................',
	'.......kk.......',
	'......kggk......',
	'......kggk......',
	'......kggk......',
	'.....kgaagk.....',
	'.....kgaagk.....',
	'....kggggggk....',
	'....kggggggk....',
	'....kggggggk....',
	'...kggkkkkggk...',
	'....kkwiiwkk....',
	'......yiiy......',
	'.......yy.......',
	'.......ff.......',
];
const INK = {
	k: '#000000',
	g: '#c0c0c0',
	a: '#3399ff',
	w: '#ffffff',
	i: '#ffff99',
	y: '#ffcc33',
	f: '#ff9900',
};
const ship = document.getElementById('ship').getContext('2d');
SHIP.forEach((row, y) => {
	[...row].forEach((c, x) => {
		if (!INK[c]) return;
		ship.fillStyle = INK[c];
		ship.fillRect(x, y, 1, 1);
	});
});

// The game's sunset (paintSunset in src/game/thrust/paint.ts): dithered bands, stars, a ridge.
const BANDS = ['#000033', '#1a0040', '#4d0066', '#990066', '#ff6633'];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hash = (x, y) => {
	let h = (x * 374761393 + y * 668265263) | 0;
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function paintSky() {
	const sky = document.getElementById('sky');
	const width = Math.ceil(innerWidth / 3);
	const height = Math.ceil(innerHeight / 3);
	sky.width = width;
	sky.height = height;
	const ctx = sky.getContext('2d');
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const top = height * 0.93 + 3 * Math.sin(x * 0.05) + 2 * Math.sin(x * 0.13);
			let colour;
			if (y > top) colour = y - top < 1.5 ? '#ff9966' : '#1a0033';
			else if (y < height * 0.55 && hash(x, y) < 0.004) colour = '#ffffff';
			else {
				const at = (y / height) * (BANDS.length - 1);
				const band = Math.floor(at);
				const mix = at - band > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
				colour = BANDS[Math.min(band + (mix ? 1 : 0), BANDS.length - 1)];
			}
			ctx.fillStyle = colour;
			ctx.fillRect(x, y, 1, 1);
		}
}
paintSky();

show('closed', IDLE);
