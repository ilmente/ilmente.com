// Super Ale: the platformer, in a window. Loaded only when the window opens.
// See docs/adr/0018-game-super-ale.md
import '@fontsource/press-start-2p/latin-400.css';
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { copy } from '../../content/copy';
import type { ContentProps } from '../../os/fs';
import { useOs } from '../../os/os';
import { KEYS, load, save } from '../../os/storage';
import { isMuted, setMuted, wake } from '../chip';
import { DT, formatTime, VIEW } from '../frame';
import { isMusicOff, jukebox, setMusicOff } from '../music';
import { useGameStage } from '../stage';
import { type Action, Gamepad, TurnSideways } from '../Touch';
import { type Input, idle } from './hero';
import type { Level } from './level';
import {
	endsGame,
	type Fixed,
	head,
	isFixed,
	isFixedAt,
	PLACES,
	placeOf,
	standingAt,
	type Trip,
	travel,
	walking,
	withFixed,
} from './map';
import {
	advance,
	CONNECTIONS,
	canResume,
	type Play,
	pressOk,
	readBack,
	readOn,
	resume,
	score,
	startOn,
	startPlay,
	total,
} from './play';
import {
	dim,
	drawCloseUp,
	drawCounter,
	drawEnding,
	drawFrame,
	drawMap,
	drawStory,
	drawTitle,
	ENDING_CARDS,
	paintBackdrops,
	paintLevel,
	paintMap,
	STILL,
	STORY_CARDS,
} from './render';
import { levels } from './rooms';
import { ENTRANCE, FINALE, songOf } from './songs';
import { heard, type Sound, sound, speak } from './sounds';

/**
 * `title`: the cover. `story`: the cards before the map. `map`: choosing where to go. `playing`,
 * `won`, `over`: a level. `ending`: all three are fixed.
 */
type Phase = 'title' | 'story' | 'map' | 'playing' | 'won' | 'over' | 'ending';

const CONTROLS: Record<string, keyof Input> = {
	ArrowLeft: 'left',
	KeyA: 'left',
	ArrowRight: 'right',
	KeyD: 'right',
	ArrowDown: 'down',
	KeyS: 'down',
	Space: 'jump',
	ArrowUp: 'jump',
	KeyW: 'jump',
};

/**
 * In a dialogue only these keys do anything: Enter reads on, Delete (Backspace on a Mac) goes back
 * a line. Space and the arrows are left out on purpose: they are held while running and jumping,
 * and a dialogue that opens mid-stride would lose its first line to them.
 */
const PAGE: Record<string, (play: Play) => Play> = {
	Enter: readOn,
	Delete: readBack,
	Backspace: readBack,
};

/** Milliseconds the results stay put before a key can leave them. */
const WON_PAUSE = 800;

const text = copy.superAle;
const FIRST = levels[0]?.level as Level;

/** What plays the level's song. */
const tunes = jukebox();

/** How loud the song is while someone talks, of what it usually is: they are to be heard. */
const HUSHED = 0.35;

/** How long Start's own four notes are left alone before the entrance comes in, in ms. */
const BEGIN = 450;
const nameOf = (level: Level) => text.levels[level.id as keyof typeof text.levels];

/**
 * What the pause menu offers, top to bottom. The last two switch the music, and every sound,
 * and stay in the menu.
 */
const PAUSE = ['on', 'again', 'map', 'music', 'sound'] as const;

/** On the map, the ticks between two of his steps: six to the second. */
const STRIDE = 10;

/** A level's picture and backdrops, painted the first time it is shown. */
const scenes = new Map<
	string,
	{ picture: HTMLCanvasElement; backdrops: ReturnType<typeof paintBackdrops> }
>();
const sceneOf = (level: Level) => {
	let scene = scenes.get(level.id);
	if (!scene) {
		scene = { picture: paintLevel(level), backdrops: paintBackdrops(level) };
		scenes.set(level.id, scene);
	}
	return scene;
};

/** The map's picture, painted the first time it is shown. */
let mapPicture: HTMLCanvasElement | undefined;
const mapOf = () => {
	mapPicture ??= paintMap();
	return mapPicture;
};

/**
 * A 1kup beside the counter, in ticks: how long it is shown, how long it takes to fade in and out,
 * and how often the number flashes meanwhile. Asked for less motion (`STILL`), the 1kup is simply
 * there, and the number stays lit, not flashing.
 */
const UP = { shown: 120, fadeIn: 12, fadeOut: 30, flash: 6 } as const;

/** The level behind a place on the map, by where it comes in `levels`. */
const levelAt = (place: number) =>
	levels.findIndex((entry) => entry.level.id === PLACES[place]?.level);

/**
 * LinkedIn Premium: dying costs no connections, so a level can be played to its end however
 * often he dies. A cheat code: `?premium` in the address, and nothing in the game leads to it.
 */
const premiumAsked = (search: string) => new URLSearchParams(search).has('premium');

/**
 * A cheat code: `?floor=legal` in the address starts the level that has a place by that name, right
 * there, straight from the title (`level.floors`). With `&premium` too, mistakes cost nothing.
 * The codes are links in cheat-codes.txt, in his folder in Programs.
 */
const floorAsked = (search: string) => new URLSearchParams(search).get('floor');

export default function SuperAle({ node, search }: ContentProps) {
	const premium = premiumAsked(search);
	const id = node.id;
	const os = useOs();
	const input = useRef<Input>(idle());
	// Out of sight (minimized, or a phone held upright), nothing stays held down.
	const {
		screen,
		padScreen,
		stage,
		touch,
		portrait,
		fullScreen,
		awake: isAwake,
	} = useGameStage(id, VIEW, () => {
		input.current = idle();
	});
	const canvas = useRef<HTMLCanvasElement>(null);
	const status = useRef<HTMLSpanElement>(null);
	const livesEl = useRef<HTMLSpanElement>(null);
	const upEl = useRef<HTMLSpanElement>(null);
	/** The level being played. */
	const levelRef = useRef<Level>(FIRST);
	const [index, setIndex] = useState(0);
	const level = levels[index]?.level ?? FIRST;
	const play = useRef<Play>(startPlay(FIRST));
	const phaseRef = useRef<Phase>('title');
	const focusedRef = useRef(false);
	const wonAt = useRef(0);
	const [phase, setPhase] = useState<Phase>('title');
	const [focused, setFocused] = useState(false);
	const [result, setResult] = useState<{ points: number; time: number } | null>(null);
	const remarkEl = useRef<HTMLSpanElement>(null);
	const [talk, setTalk] = useState<Play['talk']>(null);
	/** Why he just died, while he is dead. */
	const [cause, setCause] = useState<string | null>(null);
	/** Which card of the story is up. */
	const [card, setCard] = useState(0);
	const cardRef = useRef(0);
	/** Where he is on the map, and which way he is being walked. */
	const trip = useRef<Trip>(standingAt(0));
	const walk = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
	/** The place the words under the map are about: where he is, or where he is headed. */
	const [place, setPlace] = useState(0);
	/** Which of the three are fixed. The machine remembers. */
	const [fixed, setFixed] = useState<Fixed>([]);
	const fixedRef = useRef<Fixed>([]);
	const remember = (now: Fixed) => {
		fixedRef.current = now;
		setFixed(now);
	};
	/** Paused, and which line of the pause menu is chosen. */
	const [paused, setPaused] = useState(false);
	const pausedRef = useRef(false);
	const [pick, setPick] = useState(0);
	/** The sound switched off, as the pause menu shows it. The machine remembers. */
	const [quiet, setQuiet] = useState(false);
	/** The music switched off, as the title and the pause menu show it. The machine remembers. */
	const [tuneless, setTuneless] = useState(false);
	const switchMusic = () => {
		setMusicOff(!tuneless);
		setTuneless(!tuneless);
		sound(['choose']);
	};

	const go = (next: Phase) => {
		phaseRef.current = next;
		setPhase(next);
	};

	const pause = (value: boolean) => {
		pausedRef.current = value;
		setPaused(value);
		setPick(0);
		input.current = idle();
	};

	/** Pausing and carrying on, as the player does it: heard. */
	const hold = (value: boolean) => {
		sound([value ? 'pauseOn' : 'pauseOff']);
		pause(value);
	};

	/** Up or down the pause menu. */
	const move = (step: 1 | -1) => {
		sound([step > 0 ? 'menuDown' : 'menuUp']);
		setPick((pick + step + PAUSE.length) % PAUSE.length);
	};

	/**
	 * His LinkedIn connections, between levels: one count for the whole game. He takes it into a
	 * level and brings back whatever is left of it, or more.
	 */
	const bank = useRef<number>(CONNECTIONS.start);
	const [connections, setConnections] = useState<number>(CONNECTIONS.start);
	const keep = (count: number) => {
		bank.current = count;
		setConnections(count);
	};

	/** Into a level, with the connections he has. */
	const start = (next: number) => {
		const chosen = levels[next]?.level ?? FIRST;
		levelRef.current = chosen;
		// A cheat code for a place in this level: he starts there.
		const floor = floorAsked(search);
		play.current =
			(floor && startOn(chosen, floor, bank.current, premium)) ||
			startPlay(chosen, bank.current, premium);
		input.current = idle();
		// Its song from the top, also when the same level is started again.
		tunes.rewind();
		// Into a level before the entrance is over: that was all of it.
		entering.current = null;
		setIndex(next);
		setResult(null);
		setTalk(null);
		pause(false);
		go('playing');
	};

	/**
	 * Onto the map, standing at `at`. Out of a level, won or left, or out of the ending after one,
	 * he stands where that level is (owner: "you should be staying on that level").
	 */
	const toMap = (at: number) => {
		trip.current = standingAt(at);
		walk.current = { left: false, right: false };
		setPlace(at);
		pause(false);
		go('map');
	};

	/** When Start was pressed, for the entrance: it is played once, then, and never again. */
	const entering = useRef<number | null>(null);

	const toStory = () => {
		// A cheat code: straight there, past the story and the map.
		const floor = floorAsked(search);
		const has = floor ? levels.findIndex((entry) => entry.level.floors.has(floor)) : -1;
		sound(['begin']);
		if (has >= 0) return start(has);
		entering.current = performance.now();
		cardRef.current = 0;
		setCard(0);
		go('story');
	};

	/** The story's next card; after the last, the map. */
	const nextCard = () => {
		const next = cardRef.current + 1;
		sound(['card']);
		if (next >= STORY_CARDS) return toMap(0);
		cardRef.current = next;
		setCard(next);
	};

	/** The ending, from its first screen. */
	const toEnding = () => {
		cardRef.current = 0;
		setCard(0);
		go('ending');
	};

	/** The ending's next screen; after the last, the map. */
	const nextEnding = () => {
		const next = cardRef.current + 1;
		sound(['card']);
		if (next >= ENDING_CARDS) return toMap(placeOf(levelRef.current.id));
		cardRef.current = next;
		setCard(next);
	};

	/** On the map, an arrow: a tap is enough to set him off; held, he keeps going past the next place. */
	const setOff = (way: 'left' | 'right', down: boolean) => {
		walk.current[way] = down;
		if (down) trip.current = head(trip.current, way === 'right' ? 1 : -1);
	};

	/** On the map, Enter: into the place he is standing at, if there is a level behind it. */
	const enter = () => {
		if (walking(trip.current)) return;
		const next = levelAt(trip.current.at);
		if (next < 0) return;
		sound(['enter']);
		start(next);
	};

	/** Out of a screen the way Esc goes, with the sound of going back. */
	const backTo = (to: () => void) => {
		sound(['back']);
		to();
	};

	/** Whether the level just won was the last of the three to be fixed: the ending is due, once. */
	const lastOne = useRef(false);

	/** Leaving a level's last screen: the ending if that was the last of the three, otherwise the map. */
	const leave = () => {
		// Game over is the one thing that gives him his 3,000 back.
		keep(phase === 'over' ? CONNECTIONS.start : play.current.connections);
		if (phase === 'won' && lastOne.current) {
			lastOne.current = false;
			sound(['ending']);
			toEnding();
		} else toMap(placeOf(levelRef.current.id));
	};

	/** Leaving a level's last screen, heard: `how` is the key's own sound, unless the ending drowns it. */
	const leaveWith = (how: Sound) => {
		if (!(phase === 'won' && lastOne.current)) sound([how]);
		leave();
	};

	/** Carrying on after a death: back in the level, or game over. */
	const carryOn = () => {
		const now = resume(play.current, levelRef.current);
		if (now === play.current) return;
		play.current = now;
		sound([now.state === 'over' ? 'over' : 'revive']);
	};

	/** OK on Internet Explorer's window. */
	const ok = () => {
		const now = pressOk(play.current);
		if (now === play.current) return;
		play.current = now;
		sound(['choose']);
	};

	/** After game over: the same level, with a fresh 3,000. */
	const again = () => {
		sound(['choose']);
		keep(CONNECTIONS.start);
		start(index);
	};

	const choose = (what: (typeof PAUSE)[number]) => {
		if (what === 'on') return hold(false);
		if (what === 'music') return switchMusic();
		if (what === 'sound') {
			setMuted(!quiet);
			setQuiet(!quiet);
			// Heard only when it has just been switched on.
			sound(['choose']);
			return;
		}
		sound(['choose']);
		// Whatever he lost or gained in there, he keeps.
		keep(play.current.connections);
		if (what === 'again') start(index);
		else toMap(placeOf(levelRef.current.id));
	};

	// What the machine remembers, read once the window is up.
	useEffect(() => {
		remember(load(KEYS.superAle, isFixed) ?? []);
		setQuiet(isMuted());
		setTuneless(isMusicOff());
	}, []);

	// The game loop: fixed steps of physics, one drawing per screen refresh.
	useEffect(() => {
		let last = performance.now();
		let pending = 0;
		let tick = 0;
		let frame = 0;
		// What the score bar says, as numbers: it is written again only when one of them changes.
		let shown = { premium: false, connections: -1, purse: -1, tenths: -1 };
		let shownIn: HTMLElement | null = null;
		let talking: Play['talk'] = null;
		let dead = false;
		let remarks = 0;
		let remarkText = '';
		let remarkUntil = 0;
		// Connections going up: when, and how many he had, for the 1kup beside the counter.
		let upAt = -UP.shown;
		let had = -1;
		let headed = 0;
		// On the map: the ticks he has been walking, for his steps.
		let strode = 0;
		const loop = (now: number) => {
			frame = requestAnimationFrame(loop);
			pending = Math.min(pending + (now - last) / 1000, 0.25);
			last = now;
			// The canvas moves between the window and the phone's full screen: draw on the current one.
			const ctx = canvas.current?.getContext('2d');
			if (!ctx) return;
			// No keyboard on a phone, so nothing to lose focus: it never pauses for that.
			const level = levelRef.current;
			const awake = isAwake(focusedRef.current);
			const running = phaseRef.current === 'playing' && awake && !pausedRef.current;
			while (pending >= DT) {
				pending -= DT;
				tick++;
				// On the map: a held arrow sets him off, and he walks the road to the next place.
				if (phaseRef.current === 'map' && awake) {
					const way = walk.current.right ? 1 : walk.current.left ? -1 : 0;
					const stood = !walking(trip.current);
					trip.current = travel(way ? head(trip.current, way) : trip.current);
					if (walking(trip.current)) {
						if (strode % STRIDE === 0) sound([(strode / STRIDE) % 2 ? 'tock' : 'tick']);
						strode++;
					} else {
						if (!stood) sound(['arrive']);
						strode = 0;
					}
					if (trip.current.to !== headed) {
						headed = trip.current.to;
						setPlace(headed);
					}
				}
				if (!running) continue;
				const was = play.current;
				play.current = advance(was, input.current, level);
				sound(heard(was, play.current, level));
				const { state } = play.current;
				if ((state === 'won' || state === 'over') && phaseRef.current === 'playing') {
					// A level finished is fixed, for good.
					if (state === 'won') {
						const before = fixedRef.current;
						const now = withFixed(before, level.id);
						lastOne.current = endsGame(before, level.id);
						save(KEYS.superAle, now);
						remember(now);
					}
					setResult({ points: score(play.current), time: play.current.time });
					wonAt.current = performance.now();
					go(state);
				}
			}
			// The song of where he is, while he is in a level and alive: each scenery has its own, and
			// so has a boss. A change of song starts the new one from its top. While someone talks it
			// goes on, hushed (owner: stopping it "doesn't sound good"). It waits, keeping its place,
			// in the pause and in a window without the keyboard. After a death it starts again from
			// the top.
			const where = phaseRef.current;
			if (where === 'playing') {
				if (play.current.state !== 'playing') tunes.rewind();
				else if (running) tunes.play(songOf(level, play.current), play.current.talk ? HUSHED : 1);
				else tunes.rest();
			}
			// Around the levels there is no music (owner), but for two things played once: the
			// entrance, from Start, over the story and the map for as long as it lasts; and the
			// finale, on the ending's last screen.
			else if (!awake) tunes.rest();
			else if (where === 'ending' && cardRef.current === ENDING_CARDS - 1) tunes.play(FINALE);
			else if (
				(where === 'story' || where === 'map') &&
				entering.current !== null &&
				now - entering.current > BEGIN
			)
				tunes.play(ENTRANCE);
			else tunes.rewind();
			const showing = phaseRef.current;
			// Before a level: the title's picture, the story's card, the map, or the ending's picture.
			// Words dim the ending's.
			if (showing === 'title' || showing === 'story' || showing === 'map' || showing === 'ending') {
				headed = trip.current.to;
				if (showing === 'story') drawStory(ctx, cardRef.current, mapOf());
				else if (showing === 'ending' && cardRef.current > 0) drawEnding(ctx, cardRef.current);
				else if (showing === 'title') drawTitle(ctx);
				else drawMap(ctx, mapOf(), trip.current, fixedRef.current, tick);
				if (showing === 'ending' && cardRef.current === 0) dim(ctx);
				had = -1;
				return;
			}
			const { picture, backdrops } = sceneOf(level);
			// The dialogue box is React's: tell it when the line on screen changes.
			if (play.current.talk !== talking) {
				talking = play.current.talk;
				setTalk(talking);
				// Whoever it is mumbles each line as it comes up.
				// The first words of a level wait for the notes that brought him in.
				if (talking && showing === 'playing')
					speak(
						text.talk[talking.key].face,
						talking.key === level.intro && !talking.line ? 0.9 : 0,
					);
			}
			// Dead: say why, once, for as long as he is gone. Not before he has dropped out of the
			// picture, though: the words dim it, and he is to be seen going.
			if (canResume(play.current) !== dead) {
				dead = !dead;
				setCause(dead ? text.died.cause() : null);
			}
			// A remark stays for two seconds, then the line clears. Someone talking hides the line, and
			// often starts with the remark (QA saving his place, a boss's last word): it waits for them.
			const { remark } = play.current;
			if (!remark) {
				// A new go at a level: nothing said yet, and its count starts again.
				remarks = 0;
				remarkText = '';
			} else if (remark.count !== remarks) {
				remarks = remark.count;
				remarkText = text.remark[remark.what]();
				remarkUntil = 0;
			}
			if (remarkText && !play.current.talk) {
				if (!remarkUntil) remarkUntil = tick + 120;
				// Several steps can go by in one frame: past its time, not at it.
				else if (tick >= remarkUntil) {
					remarkText = '';
					remarkUntil = 0;
				}
			}
			const remarkLine = remarkEl.current;
			if (remarkLine && remarkLine.textContent !== remarkText) remarkLine.textContent = remarkText;
			// Someone talking takes the whole screen; otherwise the level, with the counter on it.
			const closeUp = play.current.talk && showing === 'playing' && !pausedRef.current;
			if (closeUp) drawCloseUp(ctx, play.current, tick);
			else {
				drawFrame(ctx, picture, backdrops, level, play.current, tick);
				drawCounter(ctx);
			}
			// Every screen with words on it dims the level behind them.
			if (showing !== 'playing' || !awake || dead || pausedRef.current) dim(ctx);
			const { premium, connections, purse, time } = play.current;
			const tenths = Math.floor(time * 10);
			const changed =
				premium !== shown.premium ||
				connections !== shown.connections ||
				purse !== shown.purse ||
				tenths !== shown.tenths;
			// The score bar comes and goes with the screens: write into each new one too.
			if (status.current && livesEl.current && (changed || status.current !== shownIn)) {
				shown = { premium, connections, purse, tenths };
				shownIn = status.current;
				livesEl.current.textContent = premium ? text.premium : text.connections(connections);
				const points = text.points(purse, CONNECTIONS.every);
				status.current.textContent = ` · ${points} · ${formatTime(time)}`;
			}
			// A 1kup: the counter flashes, and "1kup" fades in under it and out again. With Premium
			// there is no number to go up. Only while he plays: a new go starts from a new count.
			if (had >= 0 && connections > had && !premium) upAt = tick;
			had = showing === 'playing' ? connections : -1;
			const age = tick - upAt;
			const up = age < UP.shown;
			livesEl.current?.classList.toggle(
				'is-up',
				up && (STILL || Math.floor(age / UP.flash) % 2 === 0),
			);
			if (upEl.current)
				upEl.current.style.opacity = String(
					!up ? 0 : STILL ? 1 : Math.min(age / UP.fadeIn, 1, (UP.shown - age) / UP.fadeOut),
				);
		};
		frame = requestAnimationFrame(loop);
		return () => {
			cancelAnimationFrame(frame);
			tunes.rewind();
		};
	}, [isAwake]);

	const onKeyDown = (event: KeyboardEvent) => {
		// A browser lets sound start only from a key or a tap.
		wake();
		const key = event.code;
		const yes = (key === 'Enter' || key === 'Space') && !event.repeat;
		const used = () => event.preventDefault();
		if (phase === 'title') {
			if (yes) {
				used();
				toStory();
			} else if (key === 'KeyM' && !event.repeat) {
				used();
				switchMusic();
			}
			return;
		}
		if (phase === 'story') {
			if (yes) {
				used();
				nextCard();
			} else if (key === 'Escape') {
				used();
				backTo(() => toMap(0));
			}
			return;
		}
		if (phase === 'map') {
			const control = CONTROLS[key];
			if (control === 'left' || control === 'right') {
				used();
				setOff(control, true);
			} else if (yes) {
				used();
				enter();
			} else if (key === 'Escape') {
				used();
				backTo(() => go('title'));
			}
			return;
		}
		if (phase === 'ending') {
			if (yes) {
				used();
				nextEnding();
			} else if (key === 'Escape') {
				used();
				sound(['back']);
				toMap(placeOf(levelRef.current.id));
			}
			return;
		}
		if (phase === 'won' || phase === 'over') {
			if (event.repeat || performance.now() - wonAt.current < WON_PAUSE) return;
			if (key === 'Enter') {
				used();
				if (phase === 'won') leaveWith('choose');
				else again();
			} else if (key === 'Escape') {
				used();
				leaveWith('back');
			}
			return;
		}
		// The button is down and the release is going off: that is the level, whatever is pressed.
		if (play.current.stopped !== null) {
			if (CONTROLS[key] || key === 'Escape' || key === 'Enter') used();
			return;
		}
		// Playing. Esc pauses, and carries on again.
		if (key === 'Escape') {
			used();
			hold(!paused);
			return;
		}
		const control = CONTROLS[key];
		if (paused) {
			const step = control === 'down' ? 1 : control === 'jump' && key !== 'Space' ? -1 : 0;
			if (step) {
				used();
				move(step);
			} else if (yes) {
				used();
				choose(PAUSE[pick] ?? 'on');
			}
			return;
		}
		// Dead: nothing happens until Enter, and not before the reason has had a moment on screen.
		if (play.current.state === 'fell') {
			if (control || key === 'Enter') used();
			if (key === 'Enter' && !event.repeat) carryOn();
			return;
		}
		// Internet Explorer's window: Enter presses OK, as in any dialogue box. Space is left out: it
		// is held while jumping, and would close the window before it has been read.
		if (play.current.crash) {
			if (control || key === 'Enter') used();
			if (key === 'Enter' && !event.repeat) ok();
			return;
		}
		// In a dialogue a press turns the page, there and then: even one too quick for the game loop.
		if (play.current.talk) {
			const turn = PAGE[key];
			if (turn || control) used();
			if (turn && !event.repeat) play.current = turn(play.current);
			return;
		}
		if (!control) return;
		used();
		input.current[control] = true;
	};

	const onKeyUp = (event: KeyboardEvent) => {
		const control = CONTROLS[event.code];
		if (!control) return;
		input.current[control] = false;
		if (control === 'left' || control === 'right') walk.current[control] = false;
	};

	const setFocus = (value: boolean) => {
		focusedRef.current = value;
		setFocused(value);
		if (!value) {
			input.current = idle();
			walk.current = { left: false, right: false };
		}
	};

	/** The phone's buttons: held while playing and on the map, tapped everywhere else. */
	const press = (action: Action, down: boolean) => {
		if (down) wake();
		if (phase === 'playing' && !paused) {
			// A finger lifted always lets go, whatever is on screen: or he would run on by himself.
			if (!down) {
				if (action === 'left' || action === 'right') input.current[action] = false;
				if (action === 'push') input.current.jump = false;
				if (action === 'fire') input.current.down = false;
			}
			// On a phone, Jump carries on after a death, and reads on in a dialogue.
			if (play.current.state === 'fell') {
				if (down && action === 'push') carryOn();
				return;
			}
			if (play.current.talk) {
				if (down && action === 'push') play.current = readOn(play.current);
				return;
			}
			// And presses OK on Internet Explorer's window.
			if (play.current.crash) {
				if (down && action === 'push') ok();
				return;
			}
			if (action === 'left' || action === 'right') input.current[action] = down;
			if (action === 'push') input.current.jump = down;
			if (action === 'fire') input.current.down = down;
			return;
		}
		if (phase === 'map' && (action === 'left' || action === 'right')) {
			setOff(action, down);
			return;
		}
		if (!down) return;
		if (phase === 'playing') {
			if (action === 'up') move(-1);
			if (action === 'down') move(1);
			if (action === 'fly') choose(PAUSE[pick] ?? 'on');
			if (action === 'back') hold(false);
		} else if (phase === 'title') {
			if (action === 'fly') toStory();
			if (action === 'up' || action === 'down') switchMusic();
			if (action === 'back') os.minimize(id);
		} else if (phase === 'story') {
			if (action === 'fly') nextCard();
			if (action === 'back') backTo(() => toMap(0));
		} else if (phase === 'map') {
			if (action === 'fly') enter();
			if (action === 'back') backTo(() => go('title'));
		} else if (phase === 'ending') {
			if (action === 'fly') nextEnding();
			if (action === 'back') backTo(() => toMap(placeOf(levelRef.current.id)));
		} else {
			if (performance.now() - wonAt.current < WON_PAUSE) return;
			if (action === 'fly' && phase === 'over') again();
			else if (action === 'fly' || action === 'back')
				leaveWith(action === 'fly' ? 'choose' : 'back');
		}
	};

	const here = PLACES[place] ?? PLACES[0];
	const hereLevel = levels[levelAt(place)]?.level;
	const seen = focused || touch;

	const stageEl = (
		<div ref={stage} className="game__stage" style={{ '--px': 2 } as CSSProperties}>
			<canvas ref={canvas} width={VIEW.width} height={VIEW.height} />
			{phase === 'title' && (
				<div className="game__menu game__menu--top">
					<h3 className="game__title">{text.title}</h3>
					<p className="game__subtitle">{text.subtitle}</p>
					<p className="game__hint">{touch ? text.tapStart : text.start}</p>
					<p className="game__hint">
						{text.music(!tuneless)} · {touch ? text.tapSwitchMusic : text.switchMusic}
					</p>
				</div>
			)}
			{phase === 'story' && (
				<p className="game__talk">
					<strong>{card > 1 ? text.names.cto : text.story.heading}</strong>
					{text.story.cards[card]}
					<small>{touch ? text.story.tapNext : text.story.next}</small>
				</p>
			)}
			{phase === 'map' && here && (
				<p className="game__place">
					<strong>{text.map.places[here.id].name}</strong>
					<span className="truncate">{hereLevel && nameOf(hereLevel).name}</span>
					<small>
						<span>
							{text.map.fixed(isFixedAt(fixed, here))}
							{'   '}
							{premium ? text.map.premium : text.map.connections(connections)}
						</span>
						{hereLevel && <span>{touch ? text.map.tapEnter : text.map.enter}</span>}
					</small>
				</p>
			)}
			{phase === 'ending' && card === 0 && (
				<div className="game__menu">
					<h3 className="game__title">{text.ending.title}</h3>
					<p className="game__subtitle">{text.ending.line}</p>
					<p className="game__hint">{touch ? text.story.tapNext : text.story.next}</p>
				</div>
			)}
			{phase === 'ending' && (card === 1 || card === 2) && (
				<p className="game__talk">
					<strong>{card === 1 ? text.names.cto : text.names.hero}</strong>
					{card === 1 ? text.ending.asked : text.ending.answer}
					<small>{touch ? text.story.tapNext : text.story.next}</small>
				</p>
			)}
			{phase === 'ending' && card === 3 && (
				<div className="game__menu">
					<p className="game__subtitle">{text.ending.last}</p>
					<p className="game__hint">{touch ? text.tapToMap : text.toMap}</p>
				</div>
			)}
			{phase === 'playing' && !focused && !touch && !paused && (
				<div className="game__menu">
					<h3 className="game__title">{text.paused.title}</h3>
					<p className="game__subtitle">
						{text.paused.line} {text.paused.away}
					</p>
				</div>
			)}
			{phase === 'playing' && paused && (
				<div className="game__menu">
					<h3 className="game__title">{text.paused.title}</h3>
					<p className="game__subtitle">{text.paused.line}</p>
					<ol className="game__tracks game__tracks--short" aria-label={text.paused.title}>
						{PAUSE.map((what, i) => (
							<li
								key={what}
								className={`game__track${i === pick ? ' is-selected' : ''}`}
								aria-current={i === pick}
							>
								<span>{i === pick ? '>' : ''}</span>
								<span>
									{what === 'sound'
										? text.paused.sound(!quiet)
										: what === 'music'
											? text.paused.music(!tuneless)
											: text.paused.options[what]}
								</span>
							</li>
						))}
					</ol>
					<p className="game__hint">{touch ? text.paused.tapHint : text.paused.hint}</p>
					{!touch && (
						<p className="game__keys">
							{text.keys.map(([key, action]) => `${key} ${action}`).join('   ')}
						</p>
					)}
				</div>
			)}
			{phase === 'won' && result && (
				<div className="game__menu">
					<h3 className="game__title">{text.won}</h3>
					{nameOf(level).won.map((line) => (
						<p key={line} className="game__subtitle">
							{line}
						</p>
					))}
					<p>{text.wonLine(result.points, total(level), formatTime(result.time))}</p>
					<p className="game__hint">{touch ? text.tapToMap : text.toMap}</p>
				</div>
			)}
			{phase === 'playing' && talk && seen && !paused && (
				<p className="game__talk">
					<strong>
						{/* The day is named only here: over the CTO's first words, once he is in. */}
						{talk.key === level.intro ? `${nameOf(level).day} · ` : ''}
						{text.names[text.talk[talk.key].face]}
					</strong>
					{text.talk[talk.key].lines[talk.line]}
					<small>{touch ? text.tapNext : text.next}</small>
				</p>
			)}
			{phase === 'playing' && cause && seen && !paused && (
				<div className="game__menu">
					<p>{cause}</p>
					<h3 className="game__title">{premium ? text.died.premium.lost : text.died.lost}</h3>
					<p className="game__subtitle">{premium ? text.died.premium.of : text.died.of}</p>
					<p className="game__hint">{touch ? text.died.tapOn : text.died.on}</p>
				</div>
			)}
			{phase === 'over' && (
				<div className="game__menu">
					<h3 className="game__title">{text.over.title}</h3>
					<p className="game__subtitle">{text.over.line}</p>
					<p className="game__hint">{touch ? text.tapAgain : text.again}</p>
					<p className="game__keys">{touch ? text.tapBack : text.back}</p>
				</div>
			)}
			{(phase === 'playing' || phase === 'won' || phase === 'over') &&
				!(phase === 'playing' && talk && !paused) && (
					<p className="game__hud game__hud--top">
						{/* Written by the game loop, not by React: it changes every tenth of a second. */}
						<span>
							<span className="game__lives">
								<span ref={livesEl} />
								<span ref={upEl} className="game__up" aria-hidden="true">
									{text.oneUp}
								</span>
							</span>
							<span ref={status} />
						</span>
						<span ref={remarkEl} className="game__best" />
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
			aria-label={text.title}
			onKeyDown={onKeyDown}
			onKeyUp={onKeyUp}
			onFocus={() => setFocus(true)}
			onBlur={() => setFocus(false)}
		>
			{fullScreen ? (
				<Gamepad
					flying={phase === 'playing' && !paused}
					steer={phase === 'map'}
					buttons={
						phase === 'playing' && !paused
							? { ...text.buttons, exit: text.buttons.pause }
							: text.buttons
					}
					onPress={press}
					onExit={() =>
						phase === 'playing' && !paused
							? play.current.stopped === null && hold(true)
							: os.minimize(id)
					}
					screen={padScreen}
				>
					{stageEl}
				</Gamepad>
			) : (
				stageEl
			)}
			{touch && portrait && <TurnSideways words={text.rotate} />}
		</div>
	);
}
