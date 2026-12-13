// Thrust Issues: the race, in a window. Loaded only when the window opens.
// See docs/adr/0009-game-gravity-flyer.md
import '@fontsource/press-start-2p/latin-400.css';
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { copy } from '../content/copy';
import type { ContentProps } from '../os/fs';
import { useOs, useWm } from '../os/os';
import { KEYS, load, save } from '../os/storage';
import { PORTRAIT_QUERY, TOUCH_QUERY, useMedia } from '../ui/media';
import { type Cave, caveOf } from './cave';
import { ThemeGallery } from './Gallery';
import { paintCave, paintSunset, paintVeil } from './paint';
import { advance, type Race, startRace } from './race';
import { drawFrame, VIEW } from './render';
import { DT, type Input } from './ship';
import { type Action, Gamepad, TurnSideways } from './Touch';
import { type Track, tracks } from './tracks';

type Phase = 'caves' | 'playing' | 'finished';

const CONTROLS: Record<string, keyof Input> = {
	ArrowUp: 'thrust',
	KeyW: 'thrust',
	ArrowLeft: 'left',
	KeyA: 'left',
	ArrowRight: 'right',
	KeyD: 'right',
	Space: 'fire',
};

const idle = (): Input => ({ thrust: false, left: false, right: false, fire: false });

/** 83.4 seconds → "1:23.4". */
export const formatTime = (seconds: number): string => {
	const tenths = Math.floor(seconds * 10);
	const minutes = Math.floor(tenths / 600);
	const rest = (tenths % 600) / 10;
	return `${minutes}:${rest.toFixed(1).padStart(4, '0')}`;
};

type Bests = Record<string, number>;

/** Milliseconds the results stay put before Space or Enter can leave them. */
const FINISH_PAUSE = 800;

const isBests = (value: unknown): value is Bests =>
	typeof value === 'object' &&
	value !== null &&
	Object.values(value).every((time) => typeof time === 'number' && time > 0);

/** The first cave is always open; each other one opens once the cave before it is finished. */
export const isUnlocked = (index: number, bests: Bests): boolean => {
	const before = tracks[index - 1];
	return index === 0 || (before !== undefined && bests[before.id] !== undefined);
};

const FIRST = tracks[0] as Track;

/** A cave's rock painted once, the first time it is shown. */
const pictures = new Map<string, HTMLCanvasElement>();
const sceneOf = (track: Track): { cave: Cave; picture: HTMLCanvasElement } => {
	const cave = caveOf(track.map);
	let picture = pictures.get(track.id);
	if (!picture) {
		picture = paintCave(cave);
		pictures.set(track.id, picture);
	}
	return { cave, picture };
};

/** `?themes` shows every cave theme side by side, for choosing and tuning them. */
export default function ThrustIssues({ node, search }: ContentProps) {
	return new URLSearchParams(search).has('themes') ? <ThemeGallery /> : <RaceGame id={node.id} />;
}

function RaceGame({ id }: { id: string }) {
	const os = useOs();
	const screen = useRef<HTMLDivElement>(null);
	/** Where the picture sits on a phone held sideways: between the two sets of buttons. */
	const padScreen = useRef<HTMLDivElement>(null);
	const stage = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const status = useRef<HTMLSpanElement>(null);
	const scene = useRef<{ track: Track; cave: Cave; picture: HTMLCanvasElement } | null>(null);
	const race = useRef<Race | null>(null);
	const input = useRef<Input>(idle());
	const phaseRef = useRef<Phase>('caves');
	const focusedRef = useRef(false);
	/** When the race finished: keys pressed while still flying must not skip the results. */
	const finishedAt = useRef(0);
	const [phase, setPhase] = useState<Phase>('caves');
	const [focused, setFocused] = useState(false);
	const [index, setIndex] = useState(0);
	const [bests, setBests] = useState<Bests>({});
	const [result, setResult] = useState<{ time: number; best: boolean } | null>(null);
	const track = tracks[index] ?? FIRST;
	const best = bests[track.id];

	const go = (next: Phase) => {
		phaseRef.current = next;
		setPhase(next);
	};

	/** Puts a cave on screen, its ship parked on the first pad. */
	const show = (next: number) => {
		const chosen = tracks[next] ?? FIRST;
		const { cave, picture } = sceneOf(chosen);
		scene.current = { track: chosen, cave, picture };
		race.current = startRace(cave);
		input.current = idle();
		setIndex(next);
	};

	const fly = (next: number) => {
		show(next);
		setResult(null);
		go('playing');
	};

	useEffect(() => {
		setBests(load(KEYS.thrustIssues, isBests) ?? {});
	}, []);

	// Clicking the title bar (to maximise, restore or move the window) or the taskbar takes the
	// keyboard away from the game: give it back whenever this window comes on top, moves or resizes.
	const windowState = useWm((state) => {
		const win = state.windows.find((w) => w.id === id);
		return `${state.focus === id}|${win?.maximized}|${win?.minimized}|${win?.x},${win?.y}|${win?.width},${win?.height}`;
	});
	useEffect(() => {
		if (windowState.startsWith('true|')) screen.current?.focus();
	}, [windowState]);

	// Phones: upright, ask to be turned; sideways, fill the screen with buttons on both sides.
	const touch = useMedia(TOUCH_QUERY);
	const portrait = useMedia(PORTRAIT_QUERY);
	const minimized = windowState.split('|')[2] === 'true';
	const fullScreen = touch && !portrait && !minimized;
	const touchRef = useRef(touch);
	touchRef.current = touch;

	// Keep the picture as big as the window allows, in whole steps while it is at least double size.
	// `--px` is one game pixel, so the text on top scales with the picture.
	useEffect(() => {
		const box = fullScreen ? padScreen.current : screen.current;
		const el = stage.current;
		if (!box || !el) return;
		const fit = () => {
			const scale = Math.min(box.clientWidth / VIEW.width, box.clientHeight / VIEW.height);
			const whole = scale >= 2 ? Math.floor(scale) : scale;
			el.style.width = `${VIEW.width * whole}px`;
			el.style.height = `${VIEW.height * whole}px`;
			el.style.setProperty('--px', String(whole));
		};
		fit();
		const observer = new ResizeObserver(fit);
		observer.observe(box);
		return () => observer.disconnect();
	}, [fullScreen]);

	// The game loop: fixed steps of physics, one drawing per screen refresh.
	useEffect(() => {
		if (!scene.current) show(0);
		const sunset = paintSunset(VIEW.width, VIEW.height);
		const veil = paintVeil(VIEW.width, VIEW.height);
		let last = performance.now();
		let pending = 0;
		let tick = 0;
		let frame = 0;
		let shown = '';
		let shownIn: HTMLElement | null = null;
		const loop = (now: number) => {
			frame = requestAnimationFrame(loop);
			pending = Math.min(pending + (now - last) / 1000, 0.25);
			last = now;
			const here = scene.current;
			// The canvas moves between the window and the phone's full screen: draw on the current one.
			const ctx = canvas.current?.getContext('2d');
			if (!here || !race.current || !ctx) return;
			// No keyboard on a phone, so nothing to lose focus: it never pauses for that.
			const awake = focusedRef.current || touchRef.current;
			const running = phaseRef.current === 'playing' && awake;
			while (pending >= DT) {
				pending -= DT;
				tick++;
				if (running && race.current) {
					race.current = advance(race.current, input.current, here.cave);
					if (race.current.finished && phaseRef.current === 'playing') {
						const time = race.current.time;
						const saved = load(KEYS.thrustIssues, isBests) ?? {};
						const previous = saved[here.track.id];
						const isBest = previous === undefined || time < previous;
						const next = isBest ? { ...saved, [here.track.id]: time } : saved;
						save(KEYS.thrustIssues, next);
						setBests(next);
						setResult({ time, best: isBest });
						finishedAt.current = performance.now();
						go('finished');
					}
				}
			}
			// The cave list sits on its sunset; finish and pause screens dim the cave behind them.
			if (phaseRef.current === 'caves') ctx.drawImage(sunset, 0, 0);
			else {
				drawFrame(ctx, here.picture, here.cave, race.current, tick);
				if (phaseRef.current === 'finished' || !awake) ctx.drawImage(veil, 0, 0);
			}
			const { track: current, cave } = here;
			const text = `${current.name} · ${copy.game.gate(race.current.passed + 1, cave.gates.length)} · ${formatTime(race.current.time)}`;
			// The score bar comes and goes with the screens: write into each new one too.
			if (status.current && (text !== shown || status.current !== shownIn)) {
				shown = text;
				shownIn = status.current;
				status.current.textContent = text;
			}
		};
		frame = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(frame);
		// `show` only touches refs and state setters: the loop starts once.
	}, []);

	const onKeyDown = (event: KeyboardEvent) => {
		const control = CONTROLS[event.code];
		const key = event.code;
		if (phase === 'caves') {
			const step =
				key === 'ArrowDown' || key === 'KeyS' ? 1 : key === 'ArrowUp' || key === 'KeyW' ? -1 : 0;
			if (step) {
				event.preventDefault();
				show((index + step + tracks.length) % tracks.length);
			} else if ((key === 'Enter' || key === 'Space') && !event.repeat) {
				event.preventDefault();
				if (isUnlocked(index, bests)) fly(index);
			}
			return;
		}
		if (key === 'Escape') {
			event.preventDefault();
			show(index);
			go('caves');
			return;
		}
		if (phase === 'finished') {
			// Space is also fire: a shot fired as the last gate goes by must not skip the results.
			if (event.repeat || performance.now() - finishedAt.current < FINISH_PAUSE) return;
			const next = index + 1 < tracks.length ? index + 1 : index;
			if (key === 'Space') {
				event.preventDefault();
				fly(next);
			} else if (key === 'Enter') {
				event.preventDefault();
				fly(index);
			}
			return;
		}
		if (!control) return;
		event.preventDefault();
		input.current[control] = true;
	};

	const onKeyUp = (event: KeyboardEvent) => {
		const control = CONTROLS[event.code];
		if (control) input.current[control] = false;
	};

	const setFocus = (value: boolean) => {
		focusedRef.current = value;
		setFocused(value);
		if (!value) input.current = idle();
	};

	/** The phone's buttons: held while flying, tapped everywhere else. */
	const press = (action: Action, down: boolean) => {
		if (phase === 'playing') {
			const control = ({ left: 'left', right: 'right', push: 'thrust', fire: 'fire' } as const)[
				action as 'left' | 'right' | 'push' | 'fire'
			];
			if (control) input.current[control] = down;
			return;
		}
		if (!down) return;
		if (phase === 'caves') {
			if (action === 'up') show((index - 1 + tracks.length) % tracks.length);
			if (action === 'down') show((index + 1) % tracks.length);
			if (action === 'fly' && isUnlocked(index, bests)) fly(index);
			if (action === 'back') os.minimize(id);
			return;
		}
		if (performance.now() - finishedAt.current < FINISH_PAUSE) return;
		if (action === 'fly') fly(index + 1 < tracks.length ? index + 1 : index);
		if (action === 'back') {
			show(index);
			go('caves');
		}
	};

	/** A tap picks a cave; a tap on the one already picked flies it. */
	const choose = (i: number) => {
		if (i === index && isUnlocked(i, bests)) fly(i);
		else show(i);
	};

	const nextTrack = tracks[index + 1];

	const bestTime = best === undefined ? null : formatTime(best);

	const stageEl = (
		<div
			ref={stage}
			className={`game__stage${touch ? ' is-touch' : ''}`}
			style={{ '--px': 2 } as CSSProperties}
		>
			<canvas ref={canvas} width={VIEW.width} height={VIEW.height} />
			{phase === 'caves' && (
				<div className="game__menu">
					<h3 className="game__title">{copy.game.title}</h3>
					<p className="game__subtitle">{copy.game.subtitle}</p>
					<ol className="game__tracks" aria-label={copy.game.caves}>
						{tracks.map((t, i) => {
							const open = isUnlocked(i, bests);
							const time = bests[t.id];
							return (
								// biome-ignore lint/a11y/useKeyWithClickEvents: the game screen handles the keyboard
								<li
									key={t.id}
									className={['game__track', i === index && 'is-selected', !open && 'is-locked']
										.filter(Boolean)
										.join(' ')}
									aria-current={i === index}
									onClick={() => choose(i)}
									onDoubleClick={() => open && fly(i)}
								>
									<span>{i === index ? '>' : ''}</span>
									<span className="truncate">{t.name}</span>
									<span>{copy.game.kinds[t.kind]}</span>
									<span className="game__time">
										{open ? (time === undefined ? '–' : formatTime(time)) : copy.game.locked}
									</span>
								</li>
							);
						})}
					</ol>
					<p className="game__hint">
						{isUnlocked(index, bests)
							? touch
								? copy.game.tap
								: copy.game.choose
							: copy.game.lockedNote}
					</p>
					{!touch && (
						<p className="game__keys">
							{copy.game.keys.map(([key, action]) => `${key} ${action}`).join('   ')}
						</p>
					)}
					<p className="game__note">{copy.game.goal}</p>
				</div>
			)}
			{phase === 'playing' && !focused && !touch && (
				<div className="game__menu">
					<h3 className="game__title">{copy.game.paused.title}</h3>
					<p className="game__subtitle">{copy.game.paused.line}</p>
				</div>
			)}
			{phase === 'finished' && result && (
				<div className="game__menu">
					<h3 className="game__title">{copy.game.finished(formatTime(result.time))}</h3>
					<p className="game__subtitle">
						{result.best ? copy.game.newBest : copy.game.best(bestTime)}
					</p>
					{touch ? (
						<>
							<p className="game__hint">
								{nextTrack ? copy.game.tapNext(nextTrack.name) : copy.game.tapLast}
							</p>
							<p className="game__keys">{copy.game.tapBack}</p>
						</>
					) : (
						<>
							<p className="game__hint">
								{nextTrack ? copy.game.next(nextTrack.name) : copy.game.lastCave}
							</p>
							<p className="game__keys">{copy.game.again}</p>
							<p className="game__keys">{copy.game.back}</p>
						</>
					)}
				</div>
			)}
			{phase !== 'caves' && (
				<p className="game__hud">
					{/* Written by the game loop, not by React: it changes every tenth of a second. */}
					<span ref={status} />
					<span className="game__best">{copy.game.best(bestTime)}</span>
				</p>
			)}
		</div>
	);

	return (
		<div
			ref={screen}
			className="game__screen fill"
			// biome-ignore lint/a11y/noNoninteractiveTabindex: the game takes the keyboard while focused
			tabIndex={0}
			role="application"
			aria-label={copy.game.title}
			onKeyDown={onKeyDown}
			onKeyUp={onKeyUp}
			onFocus={() => setFocus(true)}
			onBlur={() => setFocus(false)}
		>
			{fullScreen ? (
				<Gamepad
					flying={phase === 'playing'}
					onPress={press}
					onExit={() => os.minimize(id)}
					screen={padScreen}
				>
					{stageEl}
				</Gamepad>
			) : (
				stageEl
			)}
			{touch && portrait && <TurnSideways />}
		</div>
	);
}
