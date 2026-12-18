// Thrust Issues: the race, in a window. Loaded only when the window opens.
// See docs/adr/0009-game-gravity-flyer.md
import '@fontsource/press-start-2p/latin-400.css';
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { copy } from '../content/copy';
import type { ContentProps } from '../os/fs';
import { useOs } from '../os/os';
import { KEYS, load, save } from '../os/storage';
import { ARENA_TYPES, arenaMap, newSeed } from './arenas';
import { buildCave, type Cave, caveOf } from './cave';
import { ADDRESS, type Cheat, type Cheats, typeKey } from './cheats';
import { shipColour } from './colours';
import { ArenaGallery, ThemeGallery } from './Gallery';
import { MapPicture, ShipIcon, StylePicture } from './Lobby';
import {
	type Connection,
	finalName,
	join,
	MAX_PLAYERS,
	NAME_MAX,
	NOBODY,
	ROOM_MAX,
	type RoomState,
	roomAddress,
	roomOf,
	typedName,
	typedRoom,
} from './net';
import { paintCave, paintSunset, paintVeil } from './paint';
import { advance, type Race, startRace } from './race';
import { drawFrame, type Flyer, type Other, VIEW } from './render';
import { DT, type Input } from './ship';
import { formatTime, useGameStage } from './stage';
import { type Action, Gamepad, TurnSideways } from './Touch';
import { type ThemeId, themes } from './themes';
import {
	BEHIND,
	type Heard,
	hear,
	type Note,
	type Pick,
	pickOfRound,
	REPEAT,
	readNote,
	roundOf,
	SEND_EVERY,
	shipNote,
	whereAt,
} from './together';
import { type Track, tracks } from './tracks';

/**
 * The title (with its menu), the cave list, a race, and its results; and for multiplayer, the
 * name screen, the lobby, and a round flown together (docs/adr/0019).
 */
type Phase = 'title' | 'caves' | 'playing' | 'finished' | 'join' | 'lobby' | 'round';

/** The title screen's menu. Multiplayer opens only with a room's link (`?room=`). */
const MODES = ['single', 'multi'] as const;
type Mode = (typeof MODES)[number];

/** What a key or a phone's button does on a screen that isn't flying. */
type MenuAction = 'up' | 'down' | 'left' | 'right' | 'fly' | 'back';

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
/** Milliseconds between the last ship finishing a round and everyone going back to the lobby. */
const ROUND_OVER = 3000;

const isName = (value: unknown): value is string => typeof value === 'string';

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

/** The screens that sit on the sunset rather than a cave. */
const MENUS: readonly Phase[] = ['title', 'caves', 'join', 'lobby'];

/**
 * The lobby's choices on the right, for the captain (docs/adr/0019): the type and the style,
 * changed with Left and Right; another map; and the fight.
 */
const LOBBY_ROWS = ['type', 'style', 'regenerate', 'fight'] as const;
const STYLES = Object.keys(themes) as ThemeId[];
/** Before the captain's game picks a number of its own. */
const FIRST_PICK: Pick = { type: 'battlefield', theme: 'bedrock', seed: 1 };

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
 * list, finished or not, and `?therapy` means nothing can hurt the ship. `?room=` is a room's link:
 * the game opens on the name screen, to join it (docs/adr/0019).
 */
export default function ThrustIssues({ node, search }: ContentProps) {
	const params = new URLSearchParams(search);
	const from: Cheats = { god: params.has(ADDRESS.god), open: params.has(ADDRESS.open) };
	if (params.has('arenas')) return <ArenaGallery />;
	return params.has('themes') ? (
		<ThemeGallery />
	) : (
		<RaceGame id={node.id} from={from} room={params.get('room')} />
	);
}

function RaceGame({ id, from, room }: { id: string; from: Cheats; room: string | null }) {
	const os = useOs();
	const { screen, padScreen, stage, touch, portrait, fullScreen, touchRef } = useGameStage(
		id,
		VIEW,
	);
	const canvas = useRef<HTMLCanvasElement>(null);
	const status = useRef<HTMLSpanElement>(null);
	/** What is being flown: a cave of the race (`track`), or a fight's map, by its name. */
	const scene = useRef<{
		name: string;
		track: Track | null;
		cave: Cave;
		picture: HTMLCanvasElement;
	} | null>(null);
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
	/** Multiplayer: the room's name and the player's, as typed, and who is in the room. */
	const [roomName, setRoomName] = useState('');
	const [name, setName] = useState('');
	const roomField = useRef<HTMLInputElement>(null);
	const nameField = useRef<HTMLInputElement>(null);
	/** Which of the lobby's choices the captain is on. */
	const [row, setRow] = useState(0);
	const connection = useRef<Connection | null>(null);
	const [roomState, setRoomState] = useState<RoomState>(NOBODY);
	/** The room as the game loop sees it, and the round it last saw start. */
	const roomRef = useRef<RoomState>(NOBODY);
	const roundRef = useRef<RoomState['round']>(null);
	/** In a round: where the other ships were heard to be, who has finished and in what time, who
	 * went back to the lobby early, and what this game said about itself (finished, or out). */
	const others = useRef(new Map<number, Heard[]>());
	const [times, setTimes] = useState<Record<number, number>>({});
	const [outs, setOuts] = useState<number[]>([]);
	const told = useRef<Note | null>(null);
	/** The map for the next fight: the captain's own pick, or as the captain's game says it. */
	const [myPick, setMyPick] = useState<Pick>(FIRST_PICK);
	const [heardPick, setHeardPick] = useState<Pick | null>(null);
	const round = roomState.round;
	const inRoom = roomState.status === 'in';
	const isCaptain = inRoom && roomState.captain === roomState.you;
	const isOpen = (m: Mode | undefined) => m !== undefined;
	/** The room the typed name means, and whether it is one this page can join. */
	const address = (): string | null => roomAddress(roomOf(roomName), window.location.hostname);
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
		scene.current = { name: chosen.name, track: chosen, cave, picture };
		race.current = startRace(cave);
		input.current = idle();
		setIndex(next);
	};

	const fly = (next: number) => {
		show(next);
		setResult(null);
		go('playing');
	};

	/** Makes a fight's map and puts it on screen, this player's ship on their own pad. */
	const showFight = (pick: Pick, players: number, pad: number) => {
		const cave = buildCave(arenaMap({ ...pick, players }));
		const name = `${themes[pick.theme].name} · ${copy.game.arenas.types[pick.type]}`;
		scene.current = { name, track: null, cave, picture: paintCave(cave) };
		race.current = startRace(cave, pad);
		input.current = idle();
	};

	// The captain's game starts from a number of its own, picked once (not while prerendering).
	useEffect(() => {
		setMyPick((p) => ({ ...p, seed: newSeed() }));
	}, []);

	useEffect(() => {
		setBests(load(KEYS.thrustIssues, isBests) ?? {});
		setName(typedName(load(KEYS.thrustName, isName) ?? ''));
		setHealed(load(KEYS.thrustIssuesTherapy, isIds) ?? []);
	}, []);

	// A room's link opens the Multiplayer screen with the room's name filled in. Read here, not
	// while rendering: the page is prerendered without an address bar.
	useEffect(() => {
		if (room) {
			setRoomName(typedRoom(room));
			setMode(MODES.indexOf('multi'));
			go('join');
		}
		return () => connection.current?.leave();
	}, [room]);

	// The fields take the keyboard: the room's name first, or your own when the room's is there
	// already. When they go, the keyboard comes back to the game, or the lobby's keys would reach
	// nothing until a click.
	const left = useRef<Phase>('title');
	useEffect(() => {
		if (phase === 'join') (roomName ? nameField : roomField).current?.focus();
		else if (left.current === 'join') screen.current?.focus();
		left.current = phase;
		// Only when the screen changes, not with every letter typed.
	}, [phase]);

	/** What another game says in the room: where its ship is, that it finished, or left early. */
	const hearNote = (from: number, d: unknown) => {
		const note = readNote(d);
		if (note?.kind === 'ship') {
			const { x, y, a, f, c } = note;
			const trail = others.current.get(from) ?? [];
			others.current.set(from, hear(trail, { at: performance.now(), x, y, a, f, c }));
		} else if (note?.kind === 'done')
			setTimes((t) => (t[from] === note.time ? t : { ...t, [from]: note.time }));
		else if (note?.kind === 'out') {
			// Back in the lobby: its ship leaves the cave now, not when it goes quiet.
			others.current.delete(from);
			setOuts((o) => (o.includes(from) ? o : [...o, from]));
		} else if (note?.kind === 'pick' && from === roomRef.current.captain) {
			const { type, theme, seed } = note;
			setHeardPick({ type, theme, seed });
		}
	};

	/** Says something about this game in the round, and keeps it to say again (see REPEAT). */
	const tell = (note: Note) => {
		told.current = note;
		connection.current?.say(note);
	};

	const setRoom = (next: RoomState) => {
		roomRef.current = next;
		setRoomState(next);
	};

	/** From the Multiplayer screen: into the lobby, knocking on the room's door. Both names first. */
	const enterRoom = () => {
		const chosen = finalName(name);
		const at = address();
		if (!chosen || !at) return;
		save(KEYS.thrustName, chosen);
		setRow(0);
		connection.current?.leave();
		roundRef.current = null;
		setRoom(NOBODY);
		setTimes({});
		setOuts([]);
		connection.current = join(at, chosen, setRoom, hearNote);
		go('lobby');
	};

	const leaveRoom = () => {
		connection.current?.leave();
		connection.current = null;
		others.current.clear();
		go('title');
	};

	/** Out of a round, back to the lobby; the others are told, so the round doesn't wait for us. */
	const leaveRound = () => {
		if (!told.current) {
			tell({ kind: 'out' });
			setOuts((o) => [...o, roomRef.current.you]);
		}
		input.current = idle();
		go('lobby');
	};

	// A round ends: everyone still flying it goes back to the lobby. A round starts: everyone who
	// was in the room flies it; whoever came later waits in the lobby. Rounds are told apart by their
	// number, so one ending and the next starting at once is still both.
	useEffect(() => {
		const was = roundRef.current;
		roundRef.current = round;
		if (round?.id === was?.id) return;
		if (was) {
			others.current.clear();
			if (phaseRef.current === 'round') {
				input.current = idle();
				go('lobby');
			}
		}
		if (!round) return;
		setTimes({});
		setOuts([]);
		told.current = null;
		const pick = pickOfRound(round.d);
		const pad = round.players.indexOf(roomRef.current.you);
		if (pad < 0) return;
		// A map this page can't make (an older page, a newer style): out of this one, in the next.
		if (pick === null) {
			tell({ kind: 'out' });
			setOuts([roomRef.current.you]);
		} else if (phaseRef.current === 'lobby') {
			// Everyone makes the same map, for everyone who was in the room, and starts on their
			// own pad: the first to arrive on the first, and so on.
			showFight(pick, round.players.length, pad);
			setResult(null);
			go('round');
		}
	}, [round]);

	// While a round lasts, a game that finished or went back says so again now and then.
	useEffect(() => {
		if (!round) return;
		const timer = window.setInterval(() => {
			if (told.current) connection.current?.say(told.current);
		}, REPEAT);
		return () => window.clearInterval(timer);
	}, [round]);

	// The captain's game ends the round once nobody is flying it any more: everyone finished, went
	// back to the lobby, or left the room. A moment's pause first, to see the last one finish.
	useEffect(() => {
		if (!isCaptain || !round) return;
		const here = new Set(roomState.players.map((p) => p.id));
		const flying = round.players.some(
			(id) => here.has(id) && times[id] === undefined && !outs.includes(id),
		);
		if (flying) return;
		const timer = window.setTimeout(() => connection.current?.end(), ROUND_OVER);
		return () => window.clearTimeout(timer);
	}, [isCaptain, round, roomState.players, times, outs]);

	// The captain's game says which map is picked: when it changes, and when someone arrives.
	const players = roomState.players.length;
	useEffect(() => {
		if (isCaptain && phase === 'lobby' && players > 0)
			connection.current?.say({ kind: 'pick', ...myPick });
	}, [isCaptain, phase, myPick, players]);

	/** This player's own name and colour, to fly under and in. */
	const mine = (): Flyer | null => {
		const room = roomRef.current;
		const p = room.players.find((player) => player.id === room.you);
		return p ? { name: p.name, colour: shipColour(p.colour, p.shade) } : null;
	};

	/** The other ships in the room, where they were a moment ago, with their names. */
	const othersAt = (now: number): Other[] => {
		const room = roomRef.current;
		const seen: Other[] = [];
		for (const p of room.players) {
			const trail = p.id === room.you ? undefined : others.current.get(p.id);
			const at = trail && whereAt(trail, now - BEHIND);
			if (at && !at.c)
				seen.push({
					x: at.x,
					y: at.y,
					a: at.a,
					thrusting: at.f,
					name: p.name,
					colour: shipColour(p.colour, p.shade),
				});
		}
		return seen;
	};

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
			const together = phaseRef.current === 'round';
			const running = (phaseRef.current === 'playing' || together) && awake;
			while (pending >= DT) {
				pending -= DT;
				tick++;
				if (running && race.current) {
					// No cheats in a round: everyone flies the same cave the same way.
					const god = cheatsRef.current.god && !together;
					race.current = advance(race.current, input.current, here.cave, god);
					if (together && race.current.finished && !told.current) {
						const time = race.current.time;
						tell({ kind: 'done', time });
						setTimes((t) => ({ ...t, [roomRef.current.you]: time }));
						setResult({ time, best: false });
					}
					// Only a race in a cave can be finished: a fight's map has no gates.
					const raced = here.track;
					if (race.current.finished && phaseRef.current === 'playing' && raced) {
						const time = race.current.time;
						const saved = load(KEYS.thrustIssues, isBests) ?? {};
						const previous = saved[raced.id];
						// In god mode a time doesn't count.
						const isBest = !god && (previous === undefined || time < previous);
						const next = isBest ? { ...saved, [raced.id]: time } : saved;
						save(KEYS.thrustIssues, next);
						setBests(next);
						// No time in therapy, but the cave is finished: the next one opens.
						const done = load(KEYS.thrustIssuesTherapy, isIds) ?? [];
						if (god && !done.includes(raced.id)) {
							const now = [...done, raced.id];
							save(KEYS.thrustIssuesTherapy, now);
							setHealed(now);
						}
						setResult({ time, best: isBest });
						setPick(0);
						finishedAt.current = performance.now();
						go('finished');
					}
				}
				// In a round, the others hear where this ship is, even while it sits still.
				if (together && race.current && tick % SEND_EVERY === 0)
					connection.current?.say(shipNote(race.current.ship));
			}
			// The title and the cave list sit on the sunset; finish and pause screens dim the cave.
			if (MENUS.includes(phaseRef.current)) ctx.drawImage(sunset, 0, 0);
			else {
				// No cheats in a round, so no shield either.
				const shield = cheatsRef.current.god && !together;
				drawFrame(
					ctx,
					here.picture,
					here.cave,
					race.current,
					tick,
					shield,
					together ? othersAt(now) : [],
					together ? mine() : null,
				);
				const done = phaseRef.current === 'finished' || (together && race.current.finished);
				if (done || !awake) ctx.drawImage(veil, 0, 0);
			}
			const { track: current, cave } = here;
			const time = formatTime(race.current.time);
			const text = current
				? `${current.name} · ${copy.game.gate(race.current.passed + 1, cave.gates.length)} · ${time}`
				: `${here.name} · ${time}`;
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
	/** From the title: single player goes to the caves, multiplayer to the name screen. */
	const enter = (m: Mode | undefined) => {
		if (!isOpen(m)) return;
		go(m === 'multi' ? 'join' : 'caves');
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
	const menu = (action: MenuAction) => {
		const step = action === 'down' ? 1 : action === 'up' ? -1 : 0;
		if (phase === 'title') {
			if (step) moveMode(step);
			if (action === 'fly') enter(MODES[mode]);
			if (action === 'back') os.minimize(id);
		} else if (phase === 'caves') {
			// Only the pointer moves: the cave is built when it is flown (the list shows the sunset).
			if (step) setIndex((index + step + tracks.length) % tracks.length);
			if (action === 'fly' && isUnlocked(index, bests, anyOrder, healed)) fly(index);
			if (action === 'back') go('title');
		} else if (phase === 'join') {
			if (action === 'fly') enterRoom();
			if (action === 'back') go('title');
		} else if (phase === 'lobby') {
			// Turned away, or the room went: Fly knocks again, from the Multiplayer screen.
			if (action === 'fly' && !inRoom && roomState.status !== 'connecting') go('join');
			// The captain moves through the choices, changes the type and the style, makes another
			// map, and starts the fight; or ends one nobody is flying any more.
			if (isCaptain && round && action === 'fly') connection.current?.end();
			if (isCaptain && !round) {
				if (step) setRow((row + step + LOBBY_ROWS.length) % LOBBY_ROWS.length);
				const on = LOBBY_ROWS[row];
				const turn = action === 'left' ? -1 : action === 'right' ? 1 : 0;
				// On a phone there is no Left or Right: Fly on Type or Style steps to the next one.
				const change = turn || ((on === 'type' || on === 'style') && action === 'fly' ? 1 : 0);
				const next = <T,>(list: readonly T[], now: T) =>
					list[(list.indexOf(now) + change + list.length) % list.length] as T;
				if (on === 'type' && change) setMyPick({ ...myPick, type: next(ARENA_TYPES, myPick.type) });
				if (on === 'style' && change) setMyPick({ ...myPick, theme: next(STYLES, myPick.theme) });
				if (on === 'regenerate' && action === 'fly') setMyPick({ ...myPick, seed: newSeed() });
				if (on === 'fight' && action === 'fly') connection.current?.start(roundOf(myPick));
			}
			if (action === 'back') leaveRoom();
		} else if (phase === 'round') {
			if (action === 'back') leaveRound();
		} else if (phase === 'finished') {
			// Space is also fire: a shot fired as the last gate goes by must not skip the results.
			if (performance.now() - finishedAt.current < FINISH_PAUSE) return;
			if (step) movePick(step);
			if (action === 'fly') act(after[pick]);
			if (action === 'back') act('caves');
		}
	};

	/** Keys for the menus. Escape on the title does nothing: the window has its own close button. */
	const MENU_KEYS: Record<string, MenuAction> = {
		ArrowUp: 'up',
		KeyW: 'up',
		ArrowDown: 'down',
		KeyS: 'down',
		ArrowLeft: 'left',
		KeyA: 'left',
		ArrowRight: 'right',
		KeyD: 'right',
		Enter: 'fly',
		Space: 'fly',
		Escape: 'back',
	};

	const onKeyDown = (event: KeyboardEvent) => {
		const control = CONTROLS[event.code];
		const key = event.code;
		if (phase === 'join') {
			// The fields take every other key: Space is a space here, not Fly. Up and Down go from
			// one field to the other.
			if (key === 'ArrowUp' || key === 'ArrowDown') {
				event.preventDefault();
				(key === 'ArrowUp' ? roomField : nameField).current?.focus();
				return;
			}
			if (key !== 'Enter' && key !== 'Escape') return;
			event.preventDefault();
			menu(key === 'Enter' ? 'fly' : 'back');
			return;
		}
		const flying = phase === 'playing' || (phase === 'round' && !result);
		if (!flying) {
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
			// Left and Right only change things in the lobby; elsewhere they stay the keys they were.
			if ((action === 'left' || action === 'right') && phase !== 'lobby') return;
			event.preventDefault();
			if (action !== 'fly' || !event.repeat) menu(action);
			return;
		}
		if (key === 'Escape') {
			event.preventDefault();
			if (phase === 'round') leaveRound();
			else act('caves');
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
		if (phase === 'playing' || (phase === 'round' && !result)) {
			const control = ({ left: 'left', right: 'right', push: 'thrust', fire: 'fire' } as const)[
				action as 'left' | 'right' | 'push' | 'fire'
			];
			if (control) input.current[control] = down;
			return;
		}
		if (down && action !== 'push' && action !== 'fire') menu(action);
	};

	/** A tap picks a cave; a tap on the one already picked flies it. */
	const choose = (i: number) => {
		if (i === index && isUnlocked(i, bests, anyOrder, healed)) fly(i);
		else setIndex(i);
	};

	const bestTime = best === undefined ? null : formatTime(best);

	/** The map for the next fight, as everyone in the lobby sees it, and the players' colours. */
	const lobbyPick = isCaptain ? myPick : heardPick;
	const colours = roomState.players.map((p) => shipColour(p.colour, p.shade));
	const myColour = colours[roomState.players.findIndex((p) => p.id === roomState.you)];

	/** What the lobby's keys do, for whoever is reading it. */
	const lobbyHint = (() => {
		const room = copy.game.room;
		if (!inRoom && roomState.status !== 'connecting') return touch ? room.tapRetry : room.retry;
		if (isCaptain) {
			if (round) return touch ? room.tapEnd : room.end;
			return touch ? room.tapStart : room.start;
		}
		return touch ? room.tapLeave : room.leave;
	})();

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
								onClick={() => (isOpen(m) ? enter(m) : setMode(i))}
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
			{phase === 'join' && (
				<div className="game__menu">
					<h3 className="game__title">{copy.game.room.join}</h3>
					<label className="game__field">
						<span>{copy.game.room.roomName}</span>
						<input
							ref={roomField}
							className="game__name game__name--room"
							aria-label={copy.game.room.roomName}
							value={roomName}
							maxLength={ROOM_MAX}
							autoComplete="off"
							autoCapitalize="none"
							spellCheck={false}
							onChange={(event) => setRoomName(typedRoom(event.target.value))}
						/>
					</label>
					<label className="game__field">
						<span>{copy.game.room.name}</span>
						<input
							ref={nameField}
							className="game__name"
							aria-label={copy.game.room.name}
							value={name}
							maxLength={NAME_MAX}
							autoComplete="nickname"
							spellCheck={false}
							onChange={(event) => setName(typedName(event.target.value))}
						/>
					</label>
					<p className="game__hint">{touch ? copy.game.room.tapJoin : copy.game.room.joinHint}</p>
				</div>
			)}
			{phase === 'lobby' && (
				<div className="game__menu lobby">
					<div className="lobby__head">
						<h3 className="game__title">{copy.game.room.lobby}</h3>
						<span>
							{inRoom
								? copy.game.room.count(roomState.players.length, MAX_PLAYERS)
								: copy.game.room.status[
										roomState.status === 'in' ? 'connecting' : roomState.status
									]}
						</span>
					</div>
					<ol className="lobby__players" aria-label={copy.game.room.lobby}>
						{Array.from({ length: MAX_PLAYERS }, (_, i) => {
							const p = roomState.players[i];
							if (!p) return <li key={`free-${i}`} className="lobby__free" aria-hidden="true" />;
							const time = times[p.id];
							const flying =
								round?.players.includes(p.id) && time === undefined && !outs.includes(p.id);
							const colour = shipColour(p.colour, p.shade);
							return (
								<li key={p.id}>
									<span>{p.id === roomState.you ? '>' : ''}</span>
									<ShipIcon colour={colour} />
									<span className="truncate" style={{ color: colour }}>
										{p.name}
										{p.id === roomState.captain && ` (${copy.game.room.captain})`}
									</span>
									<span>
										{time !== undefined ? formatTime(time) : flying ? copy.game.room.flying : ''}
									</span>
								</li>
							);
						})}
					</ol>
					<div className="lobby__choice">
						{inRoom && round && <p className="game__subtitle">{copy.game.room.roundOn}</p>}
						{inRoom && round && isCaptain && (
							<p className="lobby__act is-selected">{`> ${copy.game.room.endRound}`}</p>
						)}
						{inRoom && !round && (
							<>
								{(['type', 'style'] as const).map((choice) => (
									<p
										key={choice}
										className={`lobby__pick${isCaptain && LOBBY_ROWS[row] === choice ? ' is-selected' : ''}`}
									>
										<span>{copy.game.room.choices[choice]}</span>
										<span>{isCaptain ? '<' : ''}</span>
										<span className="truncate">
											{!lobbyPick
												? copy.game.room.noPick
												: choice === 'type'
													? copy.game.arenas.types[lobbyPick.type]
													: themes[lobbyPick.theme].name}
										</span>
										<span>{isCaptain ? '>' : ''}</span>
									</p>
								))}
								{lobbyPick && (
									<StylePicture theme={lobbyPick.theme} colour={myColour ?? '#c0c0c0'} />
								)}
								{lobbyPick && <MapPicture pick={lobbyPick} colours={colours} />}
								{isCaptain &&
									(['regenerate', 'fight'] as const).map((choice) => (
										<p
											key={choice}
											className={`lobby__act${LOBBY_ROWS[row] === choice ? ' is-selected' : ''}`}
										>
											{LOBBY_ROWS[row] === choice ? '> ' : ''}
											{copy.game.room.choices[choice]}
										</p>
									))}
							</>
						)}
					</div>
					<p className="game__hint lobby__foot">{lobbyHint}</p>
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
			{phase === 'round' && result && (
				<div className="game__menu">
					<h3 className="game__title">{copy.game.finished(formatTime(result.time))}</h3>
					<p className="game__subtitle">{copy.game.room.waiting}</p>
					<p className="game__hint">{touch ? copy.game.room.tapLeave : copy.game.room.toLobby}</p>
				</div>
			)}
			{(phase === 'playing' || (phase === 'round' && !result)) && !focused && !touch && (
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
			{(phase === 'playing' || phase === 'finished' || phase === 'round') && (
				<p className="game__hud">
					{/* Written by the game loop, not by React: it changes every tenth of a second. */}
					<span ref={status} />
					<span className="game__best">
						{phase === 'round' ? '' : cheats.god ? copy.game.cheats.hud : copy.game.best(bestTime)}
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
					flying={phase === 'playing' || (phase === 'round' && !result)}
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
