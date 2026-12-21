// Dev-only: every sound effect proposed for Thrust Issues, each with a button, for the owner to
// hear and pick from. Open /src/game/thrust/sounds.html on the dev server. Not part of the site.
import { held, setMuted, soon, wake } from '../chip';
import { PACKAGES } from './packages';
import { EFFECTS, RUMBLE } from './sounds';

interface Play {
	label: string;
	/** Seconds it lasts, for playing every one in a row. */
	time: number;
	play: (at: number) => void;
}

interface Row {
	where: string;
	sound: string;
	plays: Play[];
}

const one = (time: number, play: (at: number) => void, label = 'Play'): Play[] => [
	{ label, time, play },
];

/** A sound the game plays again and again, played here `times` times, `gap` seconds apart. */
const again = (times: number, gap: number, play: (at: number, n: number) => void): Play[] =>
	one(times * gap + 0.2, (at) => {
		for (let n = 0; n < times; n++) play(at + n * gap, n);
	});

/** Short pushes, as when the ship is feathered: when each starts and how long it lasts. */
const TAPS = [
	[0, 0.15],
	[0.5, 0.3],
	[1.1, 0.12],
	[1.5, 0.6],
] as const;

const SECTIONS: { title: string; rows: Row[] }[] = [
	{
		title: 'Flying',
		rows: [
			{
				where: 'Pushing',
				sound: 'Soft, deep rumble in the background',
				plays: [
					{ label: 'Held', time: 3.3, play: (at) => held(at, RUMBLE)(at + 3) },
					{
						label: 'Taps',
						time: 2.4,
						play: (at) => {
							for (const [from, time] of TAPS) held(at + from, RUMBLE)(at + from + time);
						},
					},
				],
			},
			{
				where: 'Fuel low',
				sound: 'Two-tone beep, faster as the tank empties',
				plays: one(2.6, (at) => {
					let t = at;
					for (const gap of [0.7, 0.5, 0.32, 0.2, 0]) {
						EFFECTS.fuelLow(t);
						t += 0.16 + gap;
					}
				}),
			},
			{ where: 'Fuel out', sound: 'Engine sputters and cuts', plays: one(0.7, EFFECTS.fuelOut) },
			{
				where: 'Soft landing on a pad',
				sound: 'Short low thud',
				plays: one(0.2, EFFECTS.land),
			},
			{
				where: 'Refuelling on a pad',
				sound: 'Rising blips',
				plays: again(10, 0.2, (at, n) => EFFECTS.refuel(at, (n + 1) / 10)),
			},
			{
				where: 'Take-off (the clock starts)',
				sound: 'Short whoosh',
				plays: one(0.3, EFFECTS.takeOff),
			},
			{
				where: 'Crash',
				sound: 'An arcade zap going down',
				plays: one(0.6, EFFECTS.crash),
			},
			{
				where: 'Back on the pad after a crash',
				sound: 'Two soft notes',
				plays: one(0.4, EFFECTS.back),
			},
		],
	},
	{
		title: 'Racing',
		rows: [
			{
				where: 'Gate passed',
				sound: 'One bright blip, a note higher for each gate',
				plays: [0, 1, 2, 3, 4, 5].map((n) => ({
					label: String(n + 1),
					time: 0.3,
					play: (at) => EFFECTS.gate(at, n),
				})),
			},
			{
				where: 'Last gate, cave finished',
				sound: 'Short rising arpeggio',
				plays: one(0.7, EFFECTS.finish),
			},
			{
				where: 'New best time',
				sound: 'The same arpeggio with two more notes on top',
				plays: one(1.1, EFFECTS.best),
			},
			{
				where: 'Next cave opens',
				sound: 'Soft unlock click',
				plays: one(0.3, (at) => EFFECTS.unlock(at)),
			},
		],
	},
	{
		title: 'Shooting',
		rows: [
			{
				where: 'Ship fires',
				sound: 'Short falling "pew"',
				plays: one(0.15, EFFECTS.fire),
			},
			{ where: 'Bullet hits rock', sound: 'Faint tick', plays: one(0.1, EFFECTS.rock) },
			{
				where: 'Switch shot, door opens',
				sound: 'Clunk, then a sliding buzz',
				plays: one(0.5, EFFECTS.door),
			},
			{
				where: 'Turret fires',
				sound: "Lower, duller shot than the ship's",
				plays: one(0.15, EFFECTS.turretFires),
			},
			{ where: 'Turret knocked out', sound: 'Small pop', plays: one(0.2, EFFECTS.turretOut) },
		],
	},
	{
		title: 'Therapy and cheats',
		rows: [
			{
				where: 'Bubble bounces off rock',
				sound: 'Rubbery "boing", louder with speed',
				plays: [
					{ label: 'Slow', time: 0.2, play: (at) => EFFECTS.bounce(at, 0) },
					{ label: 'Fast', time: 0.2, play: (at) => EFFECTS.bounce(at, 1) },
				],
			},
			{
				where: 'Cheat code switched on / off',
				sound: 'Rising jingle on, the same falling for off',
				plays: [
					{ label: 'On', time: 0.5, play: (at) => EFFECTS.cheat(at, true) },
					{ label: 'Off', time: 0.5, play: (at) => EFFECTS.cheat(at, false) },
				],
			},
		],
	},
	{
		title: 'Fights (multiplayer)',
		rows: [
			{
				where: 'Package picked up',
				sound: 'Bright chirp, one pitch per package',
				plays: PACKAGES.map((which) => ({
					label: which[0]?.toUpperCase() + which.slice(1),
					time: 0.35,
					play: (at) => EFFECTS.pickup(at, which),
				})),
			},
			{
				where: 'Spiral firing',
				sound: 'Fast, thin stream of ticks',
				plays: again(16, 1 / 15, EFFECTS.spiral),
			},
			{
				where: 'Beam firing',
				sound: 'Steady buzz while it lasts',
				plays: again(10, 0.1, (at) => EFFECTS.beam(at)),
			},
			{ where: 'Reverse hits you', sound: 'Falling "wah"', plays: one(0.5, EFFECTS.reversed) },
			{
				where: 'Package running out',
				sound: 'Three ticks, one for each of the last seconds',
				plays: again(3, 1, (at) => EFFECTS.runningOut(at)),
			},
			{
				where: 'You shoot someone down',
				sound: 'Crash, quieter, plus a short high ping',
				plays: one(0.7, EFFECTS.downed),
			},
			{ where: 'You are shot down', sound: 'Crash, lower', plays: one(0.9, EFFECTS.shotDown) },
			{ where: 'Someone wins the fight', sound: 'Short fanfare', plays: one(1.2, EFFECTS.wins) },
			{
				where: 'Player joins / leaves the lobby',
				sound: 'Up-blip / down-blip',
				plays: [
					{ label: 'Joins', time: 0.3, play: (at) => EFFECTS.lobby(at, true) },
					{ label: 'Leaves', time: 0.3, play: (at) => EFFECTS.lobby(at, false) },
				],
			},
			{
				where: 'Round starts',
				sound: 'Three beeps and a higher one',
				plays: one(1.7, EFFECTS.round),
			},
		],
	},
	{
		title: 'Menus',
		rows: [
			{
				where: 'Moving in the title, cave list, lobby',
				sound: 'Small tick',
				plays: one(0.1, EFFECTS.move),
			},
			{ where: 'Choosing an item', sound: 'Confirm blip', plays: one(0.2, EFFECTS.choose) },
			{ where: 'Back / Escape', sound: 'Lower blip', plays: one(0.2, EFFECTS.leave) },
			{ where: 'Locked cave chosen', sound: 'Dull "nope" buzz', plays: one(0.3, EFFECTS.locked) },
			{
				where: 'Game pauses on losing focus',
				sound: 'All sound cuts; nothing to play',
				plays: [],
			},
		],
	},
];

/** This page is for hearing them: it plays whatever the game's sound switch says. */
function start(): number | null {
	setMuted(false);
	wake();
	return soon();
}

const out = document.getElementById('out');
const timers: number[] = [];
const marks: { row: HTMLElement; play: Play }[] = [];

const stop = () => {
	for (const timer of timers.splice(0)) window.clearTimeout(timer);
	for (const { row } of marks) row.classList.remove('heard');
};

let number = 0;
for (const section of SECTIONS) {
	const title = document.createElement('h2');
	title.textContent = section.title;
	const table = document.createElement('table');
	for (const row of section.rows) {
		number += 1;
		const line = table.insertRow();
		const num = line.insertCell();
		num.className = 'num';
		num.textContent = String(number);
		line.insertCell().textContent = row.where;
		const buttons = line.insertCell();
		for (const play of row.plays) {
			const button = document.createElement('button');
			button.textContent = play.label;
			button.addEventListener('click', () => {
				stop();
				// The chip may only just have been woken: then the first press is heard a moment late.
				const at = start();
				if (at !== null) play.play(at);
				else timers.push(window.setTimeout(() => play.play(soon() ?? 0), 150));
			});
			buttons.append(button);
			marks.push({ row: line, play });
		}
		if (row.plays.length === 0) {
			buttons.className = 'none';
			buttons.textContent = '–';
		}
		line.insertCell().textContent = row.sound;
	}
	out?.append(title, table);
}

document.getElementById('stop')?.addEventListener('click', stop);
document.getElementById('all')?.addEventListener('click', () => {
	stop();
	start();
	let wait = 200;
	for (const { row, play } of marks) {
		timers.push(
			window.setTimeout(() => {
				for (const other of marks) other.row.classList.remove('heard');
				row.classList.add('heard');
				row.scrollIntoView({ block: 'nearest' });
				const at = soon();
				if (at !== null) play.play(at);
			}, wait),
		);
		wait += play.time * 1000 + 450;
	}
	timers.push(window.setTimeout(stop, wait));
});
