// Thrust Issues: the race, in a window. Loaded only when the window opens.
// See docs/adr/0009-game-gravity-flyer.md
import '@fontsource/press-start-2p/latin-400.css';
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { copy } from '../content/copy';
import type { ContentProps } from '../os/fs';
import { useOs } from '../os/os';
import { KEYS, load, save } from '../os/storage';
import { type Cave, caveOf } from './cave';
import { ADDRESS, type Cheat, type Cheats, typeKey } from './cheats';
import { ThemeGallery } from './Gallery';
import { paintCave, paintSunset, paintVeil } from './paint';
import { advance, type Race, startRace } from './race';
import { drawFrame, VIEW } from './render';
import { DT, type Input } from './ship';
import { formatTime, useGameStage } from './stage';
import { type Action, Gamepad, TurnSideways } from './Touch';
import { type Track, tracks } from './tracks';

/** The title (with its menu), the cave list, a race, and its results. */
type Phase = 'title' | 'caves' | 'playing' | 'finished';

/** The title screen's menu: only single player is open for now. */
const MODES = ['single', 'multi'] as const;
type Mode = (typeof MODES)[number];
const isOpen = (mode: Mode | undefined) => mode === 'single';

/** What the results offer, in this order. The last cave has no next one. */
type After = 'next' | 'again' | 'caves';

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

type Bests = Record<string, number>;

/** Milliseconds the results stay put before Space or Enter can leave them. */
const FINISH_PAUSE = 800;

const isBests = (value: unknown): value is Bests =>
	typeof value === 'object' &&
	value !== null &&
	Object.values(value).every((time) => typeof time === 'number' && time > 0);

const isIds = (value: unknown): value is string[] =>
	Array.isArray(value) && value.every((id) => typeof id === 'string');

/**
 * The first cave is always open; each other one opens once the cave before it is finished: with a
 * best time, or in THERAPY (`therapy`, the ids of caves finished there, which keeps no time).
 * With `all`, every cave is open.
 */
export const isUnlocked = (
	index: number,
	bests: Bests,
	all = false,
	therapy: readonly string[] = [],
): boolean => {
	const before = tracks[index - 1];
	return (
		all ||
		index === 0 ||
		(before !== undefined && (bests[before.id] !== undefined || therapy.includes(before.id)))
	);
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

/**
 * `?themes` shows every cave theme side by side, for choosing and tuning them. A cheat's name in
 * the address starts the game with it on (`ADDRESS` in cheats.ts): `?open` opens every cave in the
 * list, finished or not, and `?therapy` means nothing can hurt the ship.
 */
export default function ThrustIssues({ node, search }: ContentProps) {
	const params = new URLSearchParams(search);
	const from: Cheats = { god: params.has(ADDRESS.god), open: params.has(ADDRESS.open) };
	return params.has('themes') ? <ThemeGallery /> : <RaceGame id={node.id} from={from} />;
}

function RaceGame({ id, from }: { id: string; from: Cheats }) {
	const os = useOs();
	const { screen, padScreen, stage, touch, portrait, fullScreen, touchRef } = useGameStage(
		id,
		VIEW,
	);
	const canvas = useRef<HTMLCanvasElement>(null);
	const status = useRef<HTMLSpanElement>(null);
	const scene = useRef<{ track: Track; cave: Cave; picture: HTMLCanvasElement } | null>(null);
	const race = useRef<Race | null>(null);
	const input = useRef<Input>(idle());
	const phaseRef = useRef<Phase>('title');
	const focusedRef = useRef(false);
	/** When the race finished: keys pressed while still flying must not skip the results. */
	const finishedAt = useRef(0);
	const [phase, setPhase] = useState<Phase>('title');
	const [mode, setMode] = useState(0);
	const [focused, setFocused] = useState(false);
	const [index, setIndex] = useState(0);
	const [bests, setBests] = useState<Bests>({});
	/** The caves finished in THERAPY: no time, but the next one opens all the same. */
	const [healed, setHealed] = useState<string[]>([]);
	const [result, setResult] = useState<{ time: number; best: boolean } | null>(null);
	const [pick, setPick] = useState(0);
	/** Cheat codes (cheats.ts): what is on, what has been typed so far, and the line saying so. */
	const [cheats, setCheats] = useState<Cheats>(from);
	const cheatsRef = useRef<Cheats>(from);
	const typed = useRef('');
	const [note, setNote] = useState<string | null>(null);
	const noteTimer = useRef(0);
	/** Every cave open: from the cheat, typed or in the address. */
	const anyOrder = cheats.open;
	const track = tracks[index] ?? FIRST;
	const best = bests[track.id];

	const go = (next: Phase) => {
		typed.current = '';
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
		setHealed(load(KEYS.thrustIssuesTherapy, isIds) ?? []);
	}, []);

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
					const god = cheatsRef.current.god;
					race.current = advance(race.current, input.current, here.cave, god);
					if (race.current.finished && phaseRef.current === 'playing') {
						const time = race.current.time;
						const saved = load(KEYS.thrustIssues, isBests) ?? {};
						const previous = saved[here.track.id];
						// In god mode a time doesn't count.
						const isBest = !god && (previous === undefined || time < previous);
						const next = isBest ? { ...saved, [here.track.id]: time } : saved;
						save(KEYS.thrustIssues, next);
						setBests(next);
						// No time in therapy, but the cave is finished: the next one opens.
						const done = load(KEYS.thrustIssuesTherapy, isIds) ?? [];
						if (god && !done.includes(here.track.id)) {
							const now = [...done, here.track.id];
							save(KEYS.thrustIssuesTherapy, now);
							setHealed(now);
						}
						setResult({ time, best: isBest });
						setPick(0);
						finishedAt.current = performance.now();
						go('finished');
					}
				}
			}
			// The title and the cave list sit on the sunset; finish and pause screens dim the cave.
			if (phaseRef.current === 'title' || phaseRef.current === 'caves') ctx.drawImage(sunset, 0, 0);
			else {
				drawFrame(ctx, here.picture, here.cave, race.current, tick, cheatsRef.current.god);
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

	const nextTrack = tracks[index + 1];
	// On to the next cave only if it is open: finishing this one opens it, in therapy too.
	const after: After[] =
		nextTrack && isUnlocked(index + 1, bests, anyOrder, healed)
			? ['next', 'again', 'caves']
			: ['again', 'caves'];
	const afterLabel = (what: After) =>
		what === 'next' ? copy.game.after.next(nextTrack?.name ?? '') : copy.game.after[what];

	const movePick = (step: number) => setPick((pick + step + after.length) % after.length);

	/** One of the results' choices: the next cave, this one again, or the list. */
	const act = (what: After | undefined) => {
		if (what === 'next') fly(index + 1);
		else if (what === 'again') fly(index);
		else if (what === 'caves') {
			show(index);
			go('caves');
		}
	};

	const moveMode = (step: number) => setMode((mode + step + MODES.length) % MODES.length);
	/** From the title: single player goes to the caves; multiplayer isn't open yet. */
	const start = () => {
		if (isOpen(MODES[mode])) go('caves');
	};

	/** A cheat code was typed: switch it on, or off again, and say so for a moment. */
	const toggle = (cheat: Cheat) => {
		const next = { ...cheatsRef.current, [cheat]: !cheatsRef.current[cheat] };
		cheatsRef.current = next;
		setCheats(next);
		setNote(copy.game.cheats[cheat](next[cheat]));
		window.clearTimeout(noteTimer.current);
		noteTimer.current = window.setTimeout(() => setNote(null), 3000);
	};

	useEffect(() => () => window.clearTimeout(noteTimer.current), []);

	/** The menus, from the keyboard or the phone's buttons: the title, the caves and the results. */
	const menu = (action: 'up' | 'down' | 'fly' | 'back') => {
		const step = action === 'down' ? 1 : action === 'up' ? -1 : 0;
		if (phase === 'title') {
			if (step) moveMode(step);
			if (action === 'fly') start();
			if (action === 'back') os.minimize(id);
		} else if (phase === 'caves') {
			// Only the pointer moves: the cave is built when it is flown (the list shows the sunset).
			if (step) setIndex((index + step + tracks.length) % tracks.length);
			if (action === 'fly' && isUnlocked(index, bests, anyOrder, healed)) fly(index);
			if (action === 'back') go('title');
		} else if (phase === 'finished') {
			// Space is also fire: a shot fired as the last gate goes by must not skip the results.
			if (performance.now() - finishedAt.current < FINISH_PAUSE) return;
			if (step) movePick(step);
			if (action === 'fly') act(after[pick]);
			if (action === 'back') act('caves');
		}
	};

	/** Keys for the menus. Escape on the title does nothing: the window has its own close button. */
	const MENU_KEYS: Record<string, 'up' | 'down' | 'fly' | 'back'> = {
		ArrowUp: 'up',
		KeyW: 'up',
		ArrowDown: 'down',
		KeyS: 'down',
		Enter: 'fly',
		Space: 'fly',
		Escape: 'back',
	};

	const onKeyDown = (event: KeyboardEvent) => {
		const control = CONTROLS[event.code];
		const key = event.code;
		if (phase !== 'playing') {
			// Cheat codes are typed on the title and the cave list. A letter that belongs to a code
			// being typed doesn't also move the menu (W and S move it).
			if (phase === 'title' || phase === 'caves') {
				const typing = typeKey(typed.current, event.key);
				typed.current = typing.typed;
				if (typing.cheat) toggle(typing.cheat);
				if (typing.used) return;
			}
			const action = MENU_KEYS[key];
			if (!action || (phase === 'title' && action === 'back')) return;
			event.preventDefault();
			if (action !== 'fly' || !event.repeat) menu(action);
			return;
		}
		if (key === 'Escape') {
			event.preventDefault();
			act('caves');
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
		if (down && (action === 'up' || action === 'down' || action === 'fly' || action === 'back'))
			menu(action);
	};

	/** A tap picks a cave; a tap on the one already picked flies it. */
	const choose = (i: number) => {
		if (i === index && isUnlocked(i, bests, anyOrder, healed)) fly(i);
		else setIndex(i);
	};

	const bestTime = best === undefined ? null : formatTime(best);

	const stageEl = (
		<div ref={stage} className="game__stage" style={{ '--px': 2 } as CSSProperties}>
			<canvas ref={canvas} width={VIEW.width} height={VIEW.height} />
			{phase === 'title' && (
				<div className="game__menu">
					<h3 className="game__title">{copy.game.title}</h3>
					<p className="game__subtitle">{copy.game.subtitle}</p>
					<ol className="game__tracks game__tracks--short" aria-label={copy.game.modes.label}>
						{MODES.map((m, i) => (
							// biome-ignore lint/a11y/useKeyWithClickEvents: the game screen handles the keyboard
							<li
								key={m}
								className={['game__track', i === mode && 'is-selected', !isOpen(m) && 'is-locked']
									.filter(Boolean)
									.join(' ')}
								aria-current={i === mode}
								aria-disabled={!isOpen(m)}
								onClick={() => (isOpen(m) ? go('caves') : setMode(i))}
							>
								<span>{i === mode ? '>' : ''}</span>
								<span>{copy.game.modes[m]}</span>
							</li>
						))}
					</ol>
					<p className="game__hint">
						{note ??
							(isOpen(MODES[mode])
								? touch
									? copy.game.after.tapHint
									: copy.game.after.hint
								: copy.game.modes.notYet)}
					</p>
					{!touch && (
						<p className="game__keys">
							{copy.game.keys.map(([key, action]) => `${key} ${action}`).join('   ')}
						</p>
					)}
				</div>
			)}
			{phase === 'caves' && (
				<div className="game__menu">
					<ol className="game__tracks" aria-label={copy.game.caves}>
						{tracks.map((t, i) => {
							const open = isUnlocked(i, bests, anyOrder, healed);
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
						{note ??
							(isUnlocked(index, bests, anyOrder, healed)
								? touch
									? copy.game.tap
									: copy.game.choose
								: copy.game.lockedNote)}
					</p>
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
					<ol className="game__tracks game__tracks--short" aria-label={copy.game.after.label}>
						{after.map((what, i) => (
							// biome-ignore lint/a11y/useKeyWithClickEvents: the game screen handles the keyboard
							<li
								key={what}
								className={`game__track${i === pick ? ' is-selected' : ''}`}
								aria-current={i === pick}
								onClick={() => act(what)}
							>
								<span>{i === pick ? '>' : ''}</span>
								<span>{afterLabel(what)}</span>
							</li>
						))}
					</ol>
					<p className="game__hint">{touch ? copy.game.after.tapHint : copy.game.after.hint}</p>
				</div>
			)}
			{(phase === 'playing' || phase === 'finished') && (
				<p className="game__hud">
					{/* Written by the game loop, not by React: it changes every tenth of a second. */}
					<span ref={status} />
					<span className="game__best">
						{cheats.god ? copy.game.cheats.hud : copy.game.best(bestTime)}
					</span>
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
			{touch && portrait && <TurnSideways words={copy.game.rotate} />}
		</div>
	);
}
