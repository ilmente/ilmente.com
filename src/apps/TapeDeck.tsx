// The Tape Deck: a music player as they looked in the late 90s (docs/adr/0021-tape-deck.md).
import '@fontsource/press-start-2p/latin-400.css';
import { songs } from 'virtual:songs';
import {
	type CSSProperties,
	type InputHTMLAttributes,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from 'react';
import { copy } from '../content/copy';
import type { ContentProps } from '../os/fs';
import { usePower } from '../os/power';
import { Button } from '../ui/Button';
import { Glyph, type GlyphName } from '../ui/Icon';
import { isStill } from '../ui/media';
import { BANDS, createPlayer, GAIN, type Player } from './player';

const words = copy.tapeDeck;

const clock = (seconds: number, pad = 1) => {
	const whole = Math.floor(seconds);
	return `${String(Math.floor(whole / 60)).padStart(pad, '0')}:${String(whole % 60).padStart(2, '0')}`;
};

/** The seven strokes of a digit (x, y, width, height), and which ones each digit lights. */
const STROKES = [
	[2, 0, 8, 2],
	[10, 2, 2, 8],
	[10, 12, 2, 8],
	[2, 20, 8, 2],
	[0, 12, 2, 8],
	[0, 2, 2, 8],
	[2, 10, 8, 2],
] as const;
const DIGITS = [
	'012345',
	'12',
	'01346',
	'01236',
	'1256',
	'02356',
	'023456',
	'012',
	'0123456',
	'012356',
];
const DIGIT_WIDTH = 15;
const COLON_WIDTH = 5;

/** The time in lit strokes, the unlit ones showing faintly behind, as on a real display. */
function Digits({ text }: { text: string }) {
	let x = 0;
	const parts = [...text].map((char, place) => {
		const at = x;
		x += char === ':' ? COLON_WIDTH : DIGIT_WIDTH;
		return (
			<g key={place} transform={`translate(${at} 0)`}>
				{char === ':' ? (
					<path d="M0 6h2v3h-2zM0 13h2v3h-2z" />
				) : (
					STROKES.map(([left, top, width, height], stroke) => (
						<rect
							key={stroke}
							className={DIGITS[Number(char)]?.includes(String(stroke)) ? undefined : 'deck__unlit'}
							x={left}
							y={top}
							width={width}
							height={height}
						/>
					))
				)}
			</g>
		);
	});
	const width = x - 3;
	return (
		<svg
			className="pixels"
			viewBox={`0 0 ${width} 22`}
			width={width * 1.5}
			height={33}
			fill="currentColor"
			aria-hidden="true"
		>
			{parts}
		</svg>
	);
}

interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
	value: number;
	min: number;
	max: number;
	/** Lit up to the handle. */
	lit?: boolean;
	upright?: boolean;
	/** Where a dragged handle locks when it comes close. The keys still go one step at a time. */
	lock?: number;
	onSlide: (value: number) => void;
}

/** How close is close, as a part of the whole slider. */
const LOCK = 0.06;

function Slider({ lit = false, upright = false, lock, onSlide, ...input }: SliderProps) {
	const dragged = useRef(false);
	const { value, min, max } = input;
	const part = max > min ? ((value - min) / (max - min)) * 100 : 0;
	const classes = ['slider', upright && 'slider--upright'].filter(Boolean).join(' ');
	const slide = (to: number) => {
		const locks =
			lock !== undefined && dragged.current && Math.abs(to - lock) <= (max - min) * LOCK;
		onSlide(locks ? lock : to);
	};
	return (
		<input
			type="range"
			className={classes}
			style={{ '--part': `${lit ? part : 0}%` } as CSSProperties}
			onPointerDown={() => {
				dragged.current = true;
			}}
			onKeyDown={() => {
				dragged.current = false;
			}}
			onChange={(event) => slide(Number(event.target.value))}
			{...input}
		/>
	);
}

const BARS = 19;
const ROWS = 10;
/** One bar and the gap after it, one row and the gap under it, in pixels. */
const BAR = 8;
const ROW = 4;

/** The lit-up colours come from the tokens, like everything else's. */
const colours = (canvas: HTMLCanvasElement) => {
	const style = getComputedStyle(canvas);
	const token = (name: string) => style.getPropertyValue(name).trim();
	return {
		low: token('--c-deck-low'),
		mid: token('--c-deck-mid'),
		high: token('--c-deck-high'),
		peak: token('--c-light'),
		lit: token('--c-deck-lit'),
		unlit: token('--c-deck-unlit'),
	};
};

/** The dancing bars: low notes on the left, and a cap on each that falls slower than it does. */
function Spectrum({ player }: { player: Player }) {
	const ref = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const canvas = ref.current;
		const ctx = canvas?.getContext('2d');
		if (!canvas || !ctx || isStill()) return;
		const { low, mid, high, peak } = colours(canvas);
		const heard = new Uint8Array(1024);
		const bars = new Array<number>(BARS).fill(0);
		const caps = new Array<number>(BARS).fill(0);
		// Each bar covers the same stretch of ear, not of hertz: an octave here is an octave there.
		const edge = (bar: number) => Math.floor(2 * 400 ** (bar / BARS));
		let before = 0;
		let frame = 0;
		const draw = (now: number) => {
			frame = requestAnimationFrame(draw);
			if (now - before < 40) return;
			before = now;
			const { status } = player.getState();
			if (status === 'paused') return;
			if (status === 'playing') player.listen(heard);
			else heard.fill(0);
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			for (let bar = 0; bar < BARS; bar++) {
				const from = edge(bar);
				const loudest = Math.max(...heard.subarray(from, Math.max(from + 1, edge(bar + 1))));
				// High notes carry less: lifted a little, so the right side dances too.
				const height = (loudest / 255) * ROWS * (0.8 + bar / 60);
				bars[bar] = Math.min(ROWS, Math.max(height, (bars[bar] ?? 0) - 0.6));
				caps[bar] = Math.max(bars[bar] ?? 0, (caps[bar] ?? 0) - 0.08);
				const lit = Math.round(bars[bar] ?? 0);
				for (let row = 0; row < lit; row++) {
					ctx.fillStyle = row >= ROWS * 0.8 ? high : row >= ROWS * 0.45 ? mid : low;
					ctx.fillRect(bar * BAR, (ROWS - 1 - row) * ROW, BAR - 2, ROW - 2);
				}
				const cap = Math.min(ROWS - 1, Math.round(caps[bar] ?? 0));
				if (cap > 0) {
					ctx.fillStyle = peak;
					ctx.fillRect(bar * BAR, (ROWS - 1 - cap) * ROW, BAR - 2, ROW - 2);
				}
			}
		};
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	}, [player]);
	return <canvas ref={ref} width={BARS * BAR} height={ROWS * ROW} />;
}

/** The song's name, from its beginning each time; one too long for its display slides along and back. */
function Marquee({ text }: { text: string }) {
	const ref = useRef<HTMLSpanElement>(null);
	useEffect(() => {
		const el = ref.current;
		const box = el?.parentElement;
		if (!el || !box || isStill()) return;
		el.style.transform = '';
		const WAIT = 30;
		let step = 0;
		const timer = setInterval(() => {
			const over = Math.max(0, Math.ceil((el.offsetWidth - box.clientWidth) / 2));
			if (over === 0) {
				el.style.transform = '';
				return;
			}
			step = (step + 1) % (2 * (over + WAIT));
			const there = Math.min(over, Math.max(0, step - WAIT));
			const back = Math.max(0, step - 2 * WAIT - over);
			el.style.transform = `translateX(${-2 * (there - back)}px)`;
		}, 50);
		return () => clearInterval(timer);
	}, [text]);
	return (
		<p className="deck__title deck__display">
			<span className="deck__slot">
				<span className="deck__sliding" ref={ref}>
					{text}
				</span>
			</span>
		</p>
	);
}

/** The equaliser's setting as one line, drawn in steps. */
function Curve({ gains, on }: { gains: readonly number[]; on: boolean }) {
	const ref = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const canvas = ref.current;
		const ctx = canvas?.getContext('2d');
		if (!canvas || !ctx) return;
		const { width, height } = canvas;
		const { lit, unlit } = colours(canvas);
		ctx.clearRect(0, 0, width, height);
		ctx.fillStyle = unlit;
		ctx.fillRect(0, height / 2 - 1, width, 2);
		ctx.fillStyle = on ? lit : unlit;
		let last: number | undefined;
		for (let x = 0; x < width; x += 2) {
			const at = (x / (width - 1)) * (gains.length - 1);
			const band = Math.min(gains.length - 2, Math.floor(at));
			const mix = (1 - Math.cos((at - band) * Math.PI)) / 2;
			const gain = (gains[band] ?? 0) * (1 - mix) + (gains[band + 1] ?? 0) * mix;
			const y = Math.round((height / 2 - (gain / GAIN) * (height / 2 - 4)) / 2) * 2;
			const from = last ?? y;
			ctx.fillRect(x, Math.min(from, y) - 1, 2, Math.max(2, Math.abs(from - y)));
			last = y;
		}
	}, [gains, on]);
	return <canvas ref={ref} width={280} height={32} />;
}

/** A button with a little lamp that says whether it is on. */
function Switch({
	label,
	name,
	on,
	onSwitch,
}: {
	label: string;
	/** Its whole name, where the label is short for it. */
	name: string;
	on: boolean;
	onSwitch: (on: boolean) => void;
}) {
	return (
		<Button
			variant="flat"
			className="deck__button deck__switch"
			aria-label={name}
			aria-pressed={on}
			onClick={() => onSwitch(!on)}
		>
			{label}
		</Button>
	);
}

export default function TapeDeck({ search, asked }: ContentProps) {
	const [player] = useState(() => createPlayer(songs));
	const state = useSyncExternalStore(player.subscribe, player.getState, player.getState);
	const [showEqualiser, setShowEqualiser] = useState(true);
	const [showList, setShowList] = useState(true);
	const list = useRef<HTMLOListElement>(null);
	const power = usePower();
	const song = songs[state.index];

	useEffect(() => () => player.close(), [player]);

	// A song opened from the Music folder, or a link to one: put it in and play it. `asked` counts the
	// asking, so the same song opened twice starts twice; the browser's Back changes the address alone.
	useEffect(() => {
		const id = new URLSearchParams(search).get('song');
		const index = songs.findIndex((each) => each.id === id);
		if (index < 0) return;
		player.stop();
		player.play(index);
	}, [player, asked]);

	// A machine that is off, or has crashed, plays nothing.
	useEffect(() => {
		if (power.mode !== 'on') player.stop();
	}, [player, power.mode]);

	// The song playing stays in sight, without moving anything but the list.
	useEffect(() => {
		const row = list.current?.children[state.index] as HTMLElement | undefined;
		const box = list.current;
		if (!row || !box) return;
		if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop;
		else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight)
			box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight;
	}, [state.index]);

	const playing = state.status === 'playing';
	const buttons: [GlyphName, string, () => void, boolean?][] = [
		['previous', words.previous, player.previous],
		['play', words.play, () => player.play(), playing],
		['pause', words.pause, player.pause, state.status === 'paused'],
		['stop', words.stop, player.stop],
		['next', words.next, player.next],
	];

	return (
		<div className="deck fill">
			<section className="deck__panel" aria-label={words.controls}>
				<div className="deck__top">
					<div className="deck__clock deck__display">
						<div className="deck__time">
							<Glyph id={playing ? 'play' : state.status === 'paused' ? 'pause' : 'stop'} />
							<Digits text={clock(state.time, 2)} />
						</div>
						<Spectrum player={player} />
					</div>
					<div className="deck__side">
						<Marquee text={song ? `${state.index + 1}. ${song.title}` : words.empty} />
						<p className="deck__facts">
							<b className="deck__display">{song?.kbps ?? 0}</b> {words.kbps}
							<b className="deck__display">{song?.khz ?? 0}</b> {words.khz}
							<span className="deck__channels">{song?.stereo ? words.stereo : words.mono}</span>
						</p>
						<div className="deck__knobs">
							<div>
								{words.volume}
								<Slider
									aria-label={words.volume}
									lit
									min={0}
									max={100}
									value={state.volume}
									onSlide={(volume) => player.turn({ volume })}
								/>
							</div>
							<div>
								{words.balance}
								<Slider
									aria-label={words.balance}
									min={-100}
									max={100}
									lock={0}
									value={state.balance}
									onSlide={(balance) => player.turn({ balance })}
								/>
							</div>
						</div>
					</div>
				</div>
				<Slider
					lit
					aria-label={words.position}
					aria-valuetext={clock(state.time)}
					min={0}
					max={song?.seconds ?? 0}
					value={Math.min(Math.floor(state.time), song?.seconds ?? 0)}
					onSlide={player.seek}
				/>
				<div className="deck__buttons">
					{buttons.map(([glyph, label, press, pressed]) => (
						<Button
							key={glyph}
							variant="flat"
							className="deck__button deck__key"
							aria-label={label}
							aria-pressed={pressed}
							disabled={!song}
							onClick={press}
						>
							<Glyph id={glyph} />
						</Button>
					))}
					<span className="deck__gap" />
					<Switch
						label={words.short.equaliser}
						name={words.equaliser}
						on={showEqualiser}
						onSwitch={setShowEqualiser}
					/>
					<Switch
						label={words.short.playlist}
						name={words.playlist}
						on={showList}
						onSwitch={setShowList}
					/>
					<Switch
						label={words.short.shuffle}
						name={words.shuffle}
						on={state.shuffle}
						onSwitch={(shuffle) => player.turn({ shuffle })}
					/>
					<Switch
						label={words.short.repeat}
						name={words.repeat}
						on={state.repeat}
						onSwitch={(repeat) => player.turn({ repeat })}
					/>
				</div>
			</section>

			{showEqualiser && (
				<section className="deck__panel" aria-label={words.equaliser}>
					<div className="deck__settings">
						<Switch
							label={words.on}
							name={words.equaliserOn}
							on={state.equaliser}
							onSwitch={(equaliser) => player.turn({ equaliser })}
						/>
						<Button
							variant="flat"
							className="deck__button"
							aria-label={words.preset(words.presets[state.preset])}
							onClick={player.nextPreset}
						>
							{words.presets[state.preset]}
						</Button>
						<div className="deck__curve deck__display">
							<Curve gains={state.gains} on={state.equaliser} />
						</div>
					</div>
					<div className="deck__bands">
						<div>
							<Slider
								upright
								lit={state.equaliser}
								aria-label={words.preamp}
								min={-GAIN}
								max={GAIN}
								value={state.preamp}
								onSlide={(preamp) => player.turn({ preamp })}
							/>
							{words.short.preamp}
						</div>
						{BANDS.map((hertz, index) => (
							<div key={hertz}>
								<Slider
									upright
									lit={state.equaliser}
									aria-label={words.hertz(hertz)}
									min={-GAIN}
									max={GAIN}
									value={state.gains[index] ?? 0}
									onSlide={(gain) => player.setBand(index, gain)}
								/>
								{hertz < 1000 ? hertz : `${hertz / 1000}K`}
							</div>
						))}
					</div>
				</section>
			)}

			{showList && (
				<section className="deck__panel deck__playlist" aria-label={words.playlist}>
					<h3 className="deck__name">{words.playlist}</h3>
					<ol className="deck__list deck__display" ref={list}>
						{songs.map((each, index) => (
							<li key={each.id}>
								<button
									type="button"
									className="deck__song"
									aria-current={index === state.index}
									onClick={() => {
										player.stop();
										player.play(index);
									}}
								>
									<span className="truncate fill">
										{index + 1}. {each.title}
									</span>
									<span>{clock(each.seconds)}</span>
								</button>
							</li>
						))}
					</ol>
					<p className="deck__total">
						<span>{words.songs(songs.length)}</span>
						<span>{clock(songs.reduce((sum, each) => sum + each.seconds, 0))}</span>
					</p>
				</section>
			)}
		</div>
	);
}
