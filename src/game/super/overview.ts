// Dev-only: every level drawn end to end, with everyone in it marked, for balancing.
// Open /src/game/super/overview.html on the dev server. Not part of the site.
import { copy } from '../../content/copy';
import { BOX } from './hero';
import { type Kind, type Level, TILE, type Zone } from './level';
import { startPlay } from './play';
import { drawFrame, paintBackdrops, paintLevel, VIEW } from './render';
import { levels } from './rooms';

const SCALE = 2;
const RULER = 22;
const names = copy.superGame.names;

type Tone =
	'enemy' | 'boss' | 'recruiter' | 'coffee' | 'up' | 'friend' | 'hazard' | 'way' | 'cheat';

const TONES: Record<Tone, { colour: string; legend: string }> = {
	enemy: { colour: '#ff4d4d', legend: 'Enemy' },
	recruiter: { colour: '#ff9de2', legend: 'Recruiter (shows up when he gets close)' },
	boss: { colour: '#ff2222', legend: 'Boss' },
	coffee: { colour: '#c8823c', legend: 'Moka pot' },
	up: { colour: '#3fa9ff', legend: '1kup' },
	friend: {
		colour: '#3ed07a',
		legend: 'People (QA, DevOps, prompt engineer save his place; Security gives sudo)',
	},
	hazard: { colour: '#ffa31a', legend: 'Fire, deadline clock' },
	way: {
		colour: '#bbbbbb',
		legend: 'Start, pipeline or lift (coming out of one saves his place), button, flag',
	},
	cheat: { colour: '#777799', legend: 'Cheat code (?floor=)' },
};

interface Mark {
	x: number;
	y: number;
	text: string;
	tone: Tone;
}

const RECRUITERS: Partial<Record<Kind, string>> = {
	recruiter: 'out of pipeline',
	hunter: 'out of floor',
	pinger: 'card in sky',
	roper: 'down a rope',
	rider: 'on winged beast',
};
const BOSSES: readonly Kind[] = ['ai', 'k8s', 'mgmt'];
const SAVES = new Set(['qa', 'devops', 'prompter']);

function marksOf(level: Level): Mark[] {
	const marks: Mark[] = [];
	for (const one of level.spawns) {
		const how = RECRUITERS[one.kind];
		const name = names[one.kind as keyof typeof names] ?? one.kind;
		const tone: Tone = BOSSES.includes(one.kind) ? 'boss' : how ? 'recruiter' : 'enemy';
		marks.push({ x: one.x, y: one.y, text: how ? `${name}, ${how}` : name, tone });
	}
	for (const moka of level.mokas) marks.push({ ...moka, text: 'Moka', tone: 'coffee' });
	for (const up of level.ups) marks.push({ ...up, text: '1kup', tone: 'up' });
	for (const index of level.secrets)
		marks.push({
			x: (index % level.cols) * TILE,
			y: Math.floor(index / level.cols) * TILE,
			text: '1kup, hidden in note',
			tone: 'up',
		});
	for (const person of level.people) {
		const extra = SAVES.has(person.who) ? ' (saves)' : person.who === 'security' ? ' (sudo)' : '';
		marks.push({ ...person, text: `${names[person.who]}${extra}`, tone: 'friend' });
	}
	for (const fire of level.fires) marks.push({ ...fire, text: 'Fire', tone: 'hazard' });
	for (const clock of level.clocks) marks.push({ ...clock, text: 'Clock', tone: 'hazard' });
	marks.push({ ...level.start, text: 'Start', tone: 'way' });
	if (level.button) marks.push({ ...level.button, text: 'Button', tone: 'way' });
	for (const pole of level.poles) marks.push({ ...pole, text: 'Flag', tone: 'way' });
	for (const door of level.doors)
		marks.push({
			...door,
			text: `${door.lift ? 'Lift' : 'Pipeline'} → col ${door.to.x / TILE}`,
			tone: 'way',
		});
	for (const door of level.doors)
		marks.push({
			...door.to,
			text: `Out of ${door.lift ? 'lift' : 'pipeline'} (saves)`,
			tone: 'way',
		});
	for (const [name, spot] of level.floors)
		marks.push({ ...spot, text: `?floor=${name}`, tone: 'cheat' });
	return marks.sort((a, b) => a.x - b.x || a.y - b.y);
}

/** The whole level as the game draws it at the start: views of 320×200, stitched. */
function paintWhole(level: Level): HTMLCanvasElement {
	const picture = paintLevel(level);
	const backdrops = paintBackdrops(level);
	const whole = document.createElement('canvas');
	whole.width = level.width;
	whole.height = level.height;
	const out = whole.getContext('2d') as CanvasRenderingContext2D;
	const view = document.createElement('canvas');
	view.width = VIEW.width;
	view.height = VIEW.height;
	const ctx = view.getContext('2d') as CanvasRenderingContext2D;
	for (const zone of level.zones) {
		const xs: number[] = [];
		for (let x = zone.from; x < zone.to; x += VIEW.width)
			xs.push(Math.min(x, zone.to - VIEW.width));
		const ys: number[] = [];
		for (let y = level.height - VIEW.height; y > -VIEW.height; y -= VIEW.height)
			ys.push(Math.max(y, 0));
		for (const x of xs)
			for (const y of ys) {
				const play = startPlay(level);
				// He stands where the camera puts this view, and blinks out of it: a shield, at tick 0.
				play.hero = { ...play.hero, x: x + VIEW.width / 2 - BOX.width / 2, y: y + 100 };
				play.look = y;
				play.shield = 1;
				ctx.clearRect(0, 0, VIEW.width, VIEW.height);
				drawFrame(ctx, picture, backdrops, level, play, 0);
				out.save();
				out.beginPath();
				out.rect(zone.from, 0, zone.to - zone.from, level.height);
				out.clip();
				out.drawImage(view, x, y);
				out.restore();
			}
	}
	return whole;
}

const stretchName = (zone: Zone, index: number) =>
	`${index + 1}. ${zone.sign ? copy.superGame.floors[zone.sign] : zone.theme}`;

function strip(level: Level, whole: HTMLCanvasElement, marks: Mark[], from: number, to: number) {
	const width = (to - from) * TILE;
	// Room above the level for the labels to stack into.
	const head = 64;
	const canvas = document.createElement('canvas');
	canvas.width = width * SCALE;
	canvas.height = RULER + head + level.height * SCALE;
	const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
	ctx.fillStyle = '#111';
	ctx.fillRect(0, 0, canvas.width, canvas.height);
	ctx.imageSmoothingEnabled = false;
	const top = RULER + head;
	ctx.drawImage(
		whole,
		from * TILE,
		0,
		width,
		level.height,
		0,
		top,
		width * SCALE,
		level.height * SCALE,
	);
	// The ruler: a tick per column, a number every five.
	ctx.font = '11px ui-monospace, monospace';
	ctx.textBaseline = 'top';
	for (let col = from; col < to; col++) {
		const x = (col - from) * TILE * SCALE;
		const five = col % 5 === 0;
		ctx.fillStyle = five ? '#aaa' : '#555';
		ctx.fillRect(x, RULER - (five ? 8 : 4), 1, five ? 8 : 4);
		if (five) ctx.fillText(String(col), x + 3, 3);
		if (col % 10 === 0) {
			ctx.fillStyle = 'rgba(255,255,255,0.12)';
			ctx.fillRect(x, top, 1, level.height * SCALE);
		}
	}
	// Labels: each over its tile, bumped up where it would cover one already placed.
	ctx.font = '600 11px system-ui, sans-serif';
	ctx.textBaseline = 'middle';
	const placed: { left: number; right: number; y: number }[] = [];
	for (const mark of marks) {
		const col = mark.x / TILE;
		if (col < from || col >= to) continue;
		const { colour } = TONES[mark.tone];
		const tx = (mark.x - from * TILE) * SCALE;
		const ty = top + mark.y * SCALE;
		const box = TILE * SCALE;
		ctx.strokeStyle = colour;
		ctx.lineWidth = mark.tone === 'boss' ? 3 : 2;
		ctx.strokeRect(tx + 1, ty + 1, box - 2, box - 2);
		const textWidth = ctx.measureText(mark.text).width + 8;
		const left = tx;
		const right = tx + textWidth;
		let y = ty - 10;
		while (placed.some((p) => p.left < right + 2 && p.right > left - 2 && Math.abs(p.y - y) < 15))
			y -= 15;
		y = Math.max(y, RULER + 8);
		placed.push({ left, right, y });
		ctx.fillStyle = colour;
		ctx.fillRect(tx + box / 2 - 1, y, 2, ty - y);
		ctx.fillStyle = 'rgba(0,0,0,0.78)';
		ctx.fillRect(left, y - 7, textWidth, 14);
		ctx.fillStyle = colour;
		ctx.fillRect(left, y - 7, 3, 14);
		ctx.fillStyle = '#fff';
		ctx.fillText(mark.text, left + 6, y);
	}
	return canvas;
}

function render() {
	const out = document.getElementById('out') as HTMLElement;
	const nav = document.getElementById('nav') as HTMLElement;
	const legend = document.getElementById('legend') as HTMLElement;
	out.replaceChildren();
	nav.replaceChildren();
	legend.innerHTML = Object.values(TONES)
		.map((tone) => `<span><i style="background:${tone.colour}"></i>${tone.legend}</span>`)
		.join('');
	const perStrip = Math.max(20, Math.floor((window.innerWidth - 50) / (TILE * SCALE)));
	levels.forEach(({ level }, number) => {
		const id = `level-${number + 1}`;
		nav.insertAdjacentHTML('beforeend', `<a href="#${id}">Level ${number + 1}: ${level.id}</a>`);
		const marks = marksOf(level);
		const whole = paintWhole(level);
		const section = document.createElement('section');
		section.id = id;
		const enemies = level.spawns.filter((one) => !RECRUITERS[one.kind]).length;
		const recruiters = level.spawns.length - enemies;
		section.insertAdjacentHTML(
			'beforeend',
			`<h2>Level ${number + 1}: ${level.id}</h2><p class="counts">${level.cols} columns · ${enemies} enemies · ${recruiters} recruiters · ${level.mokas.length} moka pots · ${level.ups.length + level.secrets.size} 1kups · ${level.people.filter((p) => SAVES.has(p.who)).length + level.doors.length} places that save</p>`,
		);
		level.zones.forEach((zone, index) => {
			const first = zone.from / TILE;
			const last = zone.to / TILE;
			const inZone = (mark: { x: number }) => mark.x >= zone.from && mark.x < zone.to;
			const here = level.spawns.filter(inZone);
			const tally = new Map<string, number>();
			for (const one of here) {
				const name = RECRUITERS[one.kind]
					? 'Recruiter'
					: (names[one.kind as keyof typeof names] ?? one.kind);
				tally.set(name, (tally.get(name) ?? 0) + 1);
			}
			const bits = [
				`columns ${first}–${last - 1}`,
				zone.chase
					? `Gira board ${zone.chase} px/s${zone.ease ? ` (eases to ${zone.ease.chase} from col ${zone.ease.from / TILE} to ${zone.ease.to / TILE})` : ''}`
					: '',
				zone.flood ? `memory leak cols ${zone.flood.from / TILE}–${zone.flood.to / TILE}` : '',
				[...tally].map(([name, count]) => `${count} ${name}`).join(', ') || 'no enemies',
				`${level.mokas.filter(inZone).length} moka`,
				`${level.ups.filter(inZone).length + [...level.secrets].filter((i) => inZone({ x: (i % level.cols) * TILE })).length} 1kup`,
				`saves: ${
					[
						...level.doors
							.filter((door) => inZone(door.to))
							.map((door) => ({
								col: door.to.x / TILE,
								what: `out of ${door.lift ? 'lift' : 'pipeline'}`,
							})),
						...level.people
							.filter((p) => inZone(p) && SAVES.has(p.who))
							.map((p) => ({ col: p.x / TILE, what: names[p.who] })),
					]
						.sort((a, b) => a.col - b.col)
						.map((save) => `${save.what} (col ${save.col})`)
						.join(', ') || 'none'
				}`,
			].filter(Boolean);
			section.insertAdjacentHTML(
				'beforeend',
				`<h3>Stretch ${stretchName(zone, index)}</h3><p class="counts">${bits.join(' · ')}</p>`,
			);
			for (let from = first; from < last; from += perStrip)
				section.append(strip(level, whole, marks, from, Math.min(from + perStrip, last)));
		});
		const rows = marks
			.filter((mark) => mark.tone !== 'cheat')
			.map(
				(mark) =>
					`<tr><td class="num">${mark.x / TILE}</td><td class="num">${mark.y / TILE}</td><td><i style="display:inline-block;width:9px;height:9px;background:${TONES[mark.tone].colour};margin-right:6px"></i>${mark.text}</td></tr>`,
			)
			.join('');
		section.insertAdjacentHTML(
			'beforeend',
			`<details><summary>Everything in level ${number + 1}, left to right</summary><table><tr><th>Col</th><th>Row</th><th>What</th></tr>${rows}</table></details>`,
		);
		out.append(section);
	});
}

render();
let wait = 0;
window.addEventListener('resize', () => {
	clearTimeout(wait);
	wait = window.setTimeout(render, 300);
});
