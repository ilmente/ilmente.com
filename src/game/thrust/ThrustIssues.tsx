// Thrust Issues: the races, and the fights in a room, in a window. Loaded only when the window
// opens.
// See docs/adr/0009-game-gravity-flyer.md
import '@fontsource/press-start-2p/latin-400.css';
import {
	type CSSProperties,
	type KeyboardEvent,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { copy } from '../../content/copy';
import type { ContentProps } from '../../os/fs';
import { useOs } from '../../os/os';
import { KEYS, load, save } from '../../os/storage';
import { isMuted, setMuted, wake } from '../chip';
import { DT, formatTime, VIEW } from '../frame';
import { useGameStage } from '../stage';
import { type Action, Gamepad, TurnSideways } from '../Touch';
import { ARENA_EDGES, ARENA_TYPES, arenaMap, newSeed } from './arenas';
import { apart, buildCave, type Cave, caveOf } from './cave';
import { ADDRESS, type Cheat, type Cheats, typeKey } from './cheats';
import { C, playerColour } from './colours';
import { FIRST_TO, ranked, type Shot, scoreOf, shotFrom, stepShots, winnerOf } from './fight';
import { MapPicture, ScoreTable, ShipIcon, StylePicture } from './Lobby';
import {
	type Connection,
	finalName,
	join,
	MAX_PLAYERS,
	NAME_MAX,
	NOBODY,
	playerOf,
	ROOM_MAX,
	type RoomState,
	roomAddress,
	roomOf,
	typedName,
	typedRoom,
} from './net';
import {
	BOX_EVERY,
	type Box,
	boxesFor,
	boxSpot,
	drawBoxes,
	drawTimers,
	LASTS,
	PACKAGES,
	type Package,
	REACH,
	streamShots,
} from './packages';
import { paintCave, paintSunset, paintVeil } from './paint';
import { advance, burstAt, type Race, RESPAWN, shotDown, startRace } from './race';
import { drawFrame, type FightShots, type Flyer, type Other } from './render';
import { type Input, step } from './ship';
import { engine, heard, play, pushing, sound } from './sounds';
import { type ThemeId, themes } from './themes';
import {
	BEHIND,
	BORN_SAFE,
	type Gift,
	type Heard,
	hear,
	type Pick,
	pickOfRound,
	REPEAT,
	readNote,
	roundOf,
	SEND_EVERY,
	shipNote,
	shotNote,
	whereAt,
} from './together';
import { isUnlocked, type Track, tracks } from './tracks';

/**
 * The title (with its menu), the cave list, a race, and its results; and for multiplayer, the
 * name screen, the lobby, and a round flown together (docs/adr/0019).
 */
type Phase = 'title' | 'caves' | 'playing' | 'finished' | 'join' | 'lobby' | 'round';

/** The title screen's menu: single player goes to the caves, Multiplayer to its own screen. */
const MODES = ['single', 'multi'] as const;
type Mode = (typeof MODES)[number];
/** The title's lines: the modes, and the sound, which Enter switches on and off. */
const TITLE_ROWS = [...MODES, 'sound'] as const;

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

type Bests = Record<string, number>;

/** Milliseconds the results stay put before Space or Enter can leave them. */
const FINISH_PAUSE = 800;
/** Milliseconds between the last ship finishing a round and everyone going back to the lobby. */
const ROUND_OVER = 3000;
/** Milliseconds the winner and the score stay on screen before everyone goes back to the lobby. */
const WINNER_SHOWN = 5000;

const isName = (value: unknown): value is string => typeof value === 'string';

const isBests = (value: unknown): value is Bests =>
	typeof value === 'object' &&
	value !== null &&
	Object.values(value).every((time) => typeof time === 'number' && time > 0);

const isIds = (value: unknown): value is string[] =>
	Array.isArray(value) && value.every((id) => typeof id === 'string');

const FIRST = tracks[0] as Track;

/** The screens that sit on the sunset rather than a cave. */
const MENUS: readonly Phase[] = ['title', 'caves', 'join', 'lobby'];

/** The rows changed with Left and Right, and what each says for a pick. */
const PICK_ROWS = ['type', 'style', 'edges'] as const;
/**
 * The lobby's choices on the right, for the captain (docs/adr/0019): the type, the style and the
 * edges, changed with Left and Right; another map; and the fight. Everyone sees them.
 */
const LOBBY_ROWS = [...PICK_ROWS, 'regenerate', 'fight'] as const;
const picked = (pick: Pick, row: (typeof PICK_ROWS)[number]): string =>
	row === 'type'
		? copy.thrustIssues.room.types[pick.type]
		: row === 'style'
			? themes[pick.theme].name
			: copy.thrustIssues.room.edges[pick.edges];
const STYLES = Object.keys(themes) as ThemeId[];
/** Before the captain's game picks a number of its own. */
const FIRST_PICK: Pick = { type: 'battlefield', theme: 'bedrock', edges: 'closed', seed: 1 };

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
 * A cheat's name in the address starts the game with it on (`ADDRESS` in cheats.ts): `?open`
 * opens every cave in the list, finished or not, and `?therapy` means nothing can hurt the ship.
 * `?room=` is a room's link: the game opens on the Multiplayer screen, the room's name filled in
 * (docs/adr/0019).
 */
export default function ThrustIssues({ node, search }: ContentProps) {
	const params = new URLSearchParams(search);
	const from: Cheats = { god: params.has(ADDRESS.god), open: params.has(ADDRESS.open) };
	return <RaceGame id={node.id} from={from} room={params.get('room')} />;
}

function RaceGame({ id, from, room }: { id: string; from: Cheats; room: string | null }) {
	const os = useOs();
	const input = useRef<Input>(idle());
	// Out of sight, nothing stays held: a phone's buttons go with the window, and never let go.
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
	/** What is being flown: a cave of the race (`track`), or a fight's map, by its name. */
	const scene = useRef<{
		name: string;
		track: Track | null;
		cave: Cave;
		picture: HTMLCanvasElement;
	} | null>(null);
	const race = useRef<Race | null>(null);
	const phaseRef = useRef<Phase>('title');
	const focusedRef = useRef(false);
	/** When the race finished: keys pressed while still flying must not skip the results. */
	const finishedAt = useRef(0);
	const [phase, setPhase] = useState<Phase>('title');
	const [mode, setMode] = useState(0);
	const [focused, setFocused] = useState(false);
	/** The sound switched off (chip.ts): the machine remembers, for every game. */
	const [quiet, setQuiet] = useState(false);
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
	/** Timers that clear a line off the screen later: stopped if the window closes first. */
	const timers = useRef(new Set<number>());
	const later = (ms: number, then: () => void) => {
		const timer = window.setTimeout(() => {
			timers.current.delete(timer);
			then();
		}, ms);
		timers.current.add(timer);
	};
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
	/** In a fight: where the other ships were heard to be. */
	const others = useRef(new Map<number, Heard[]>());
	/** In a fight: the others' shots (and their Spirals and Beams), flown here too; who downed each player (0: a crash), and so
	 * this one; this player's own pad; who shot it down last, while it is down; the winner. */
	const shots = useRef<Shot[]>([]);
	const downsRef = useRef<ReadonlyMap<number, readonly number[]>>(new Map());
	const [downs, setDowns] = useState<ReadonlyMap<number, readonly number[]>>(new Map());
	/** Which fight those lists are from: the last one's stay for the lobby until the next starts. */
	const [downsFrom, setDownsFrom] = useState(0);
	const myDowns = useRef<number[]>([]);
	const myPad = useRef(0);
	/** When this player last came out on its pad (page milliseconds): safe for BORN_SAFE after. */
	const bornAt = useRef(0);
	const [shotBy, setShotBy] = useState<number | null>(null);
	const winnerRef = useRef<number | null>(null);
	/** Packages (stage 5): the boxes on the map; the gifts already seen, by box number; what this
	 * player has, and until when (in the page's milliseconds); the streams of its Spiral or Beam;
	 * the others' Spirals and Beams, made here from where their ships are; a Reverse on this
	 * player's keys, and whose; the boxes this game has asked for. */
	const boxes = useRef<Box[]>([]);
	const seenGifts = useRef(new Set<number>());
	const having = useRef(new Map<Package, number>());
	const myStreams = useRef<Shot[]>([]);
	const theirs = useRef(new Map<number, { holds: Package; until: number }>());
	const reversed = useRef<{ by: number; until: number } | null>(null);
	const [reversedBy, setReversedBy] = useState<number | null>(null);
	const asked = useRef(new Set<number>());
	/** The captain's game: the boxes it has placed, the gifts it has made, the next box's number. */
	const placed = useRef<Box[]>([]);
	const gifts = useRef<Gift[]>([]);
	const nextBox = useRef(1);
	/** Who went back to the lobby during the fight; this player among them, to say again. */
	const [outs, setOuts] = useState<number[]>([]);
	const wentBack = useRef(false);
	/** The map for the next fight: the captain's own pick, or as the captain's game says it. */
	const [myPick, setMyPick] = useState<Pick>(FIRST_PICK);
	const [heardPick, setHeardPick] = useState<Pick | null>(null);
	const round = roomState.round;
	const inRoom = roomState.status === 'in';
	const isCaptain = inRoom && roomState.captain === roomState.you;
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
		// On the score bar: the style and the type, and Open for a map with open edges.
		const open = pick.edges === 'open' ? [picked(pick, 'edges')] : [];
		const name = [picked(pick, 'style'), picked(pick, 'type'), ...open].join(' · ');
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
		setQuiet(isMuted());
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

	/** What another game says in the room: the notes in together.ts. */
	const hearNote = (from: number, d: unknown) => {
		const note = readNote(d);
		if (note?.kind === 'ship') {
			const { x, y, a, f, c, p } = note;
			const trail = others.current.get(from) ?? [];
			others.current.set(from, hear(trail, { at: performance.now(), x, y, a, f, c, p }));
		} else if (note?.kind === 'shot') shots.current.push(shotFrom(from, note));
		else if (note?.kind === 'boxes' && from === roomRef.current.captain)
			applyBoxes(note.boxes, note.gave);
		else if (note?.kind === 'take' && captainHere()) give(note.id, from);
		else if (note?.kind === 'downs') {
			// Downed again: it bursts where it was last seen.
			const seen = others.current.get(from)?.at(-1);
			const known = downsRef.current.get(from)?.length ?? 0;
			if (recordDowns(from, note.by) && phaseRef.current === 'round') {
				if (seen && race.current) race.current = burstAt(race.current, seen.x, seen.y);
				// One of the new ones is this player's doing.
				if (note.by.slice(known).includes(roomRef.current.you)) play('downed');
			}
		} else if (note?.kind === 'out') {
			// Back in the lobby: its ship leaves the map now, not when it goes quiet.
			others.current.delete(from);
			setOuts((o) => (o.includes(from) ? o : [...o, from]));
		} else if (note?.kind === 'pick' && from === roomRef.current.captain) {
			const { type, theme, edges, seed } = note;
			setHeardPick({ type, theme, edges, seed });
		}
	};

	/** The captain's game tells everyone the boxes on the map and the last gifts, and takes them in. */
	const shareBoxes = () => {
		const gave = gifts.current.slice(-8);
		connection.current?.say({ kind: 'boxes', boxes: placed.current, gave });
		applyBoxes(placed.current, gave);
	};

	/** The captain's game: the first to ask for a box gets it; nobody else can after. */
	const give = (id: number, to: number) => {
		const box = placed.current.find((b) => b.id === id);
		if (!box) return;
		placed.current = placed.current.filter((b) => b.id !== id);
		gifts.current = [...gifts.current, { id, to, holds: box.holds }];
		shareBoxes();
	};

	/** The boxes on the map as the captain's game says them, and any gift not seen yet. */
	const applyBoxes = (list: readonly Box[], gave: readonly Gift[]) => {
		const given = new Set(gave.map((g) => g.id));
		boxes.current = list.filter((b) => !given.has(b.id));
		const now = performance.now();
		for (const gift of gave) {
			if (seenGifts.current.has(gift.id)) continue;
			seenGifts.current.add(gift.id);
			const until = now + LASTS * 1000;
			const flying = phaseRef.current === 'round';
			if (gift.to === roomRef.current.you) {
				having.current.set(gift.holds, until);
				if (flying) play('pickup', gift.holds);
			} else if (gift.holds === 'reverse') {
				if (flying) play('reversed');
				// Everyone else's Left and Right swap, and the top of the screen says whose it is.
				reversed.current = { by: gift.to, until };
				setReversedBy(gift.to);
				later(LASTS * 1000 + 50, () => {
					if (reversed.current && reversed.current.until <= performance.now()) {
						reversed.current = null;
						setReversedBy(null);
					}
				});
			} else if (gift.holds === 'spiral' || gift.holds === 'beam')
				theirs.current.set(gift.to, { holds: gift.holds, until });
		}
	};

	/** A player's list of who downed them, if it is longer than the one known: lists only grow. */
	const recordDowns = (id: number, by: readonly number[]): boolean => {
		if (by.length <= (downsRef.current.get(id)?.length ?? 0)) return false;
		const next = new Map(downsRef.current);
		next.set(id, [...by]);
		downsRef.current = next;
		setDowns(next);
		return true;
	};

	/** This ship downed: by another player's shot, or by a crash (0). Everyone is told. */
	const downed = (by: number) => {
		myDowns.current = [...myDowns.current, by];
		recordDowns(roomRef.current.you, myDowns.current);
		connection.current?.say({ kind: 'downs', by: myDowns.current });
		if (by === 0) return;
		setShotBy(by);
		later(RESPAWN * 1000, () => setShotBy(null));
	};

	/** This player is out of the fight: the others are told, and told again (see REPEAT). */
	const goneBack = () => {
		wentBack.current = true;
		connection.current?.say({ kind: 'out' });
		setOuts((o) => (o.includes(roomRef.current.you) ? o : [...o, roomRef.current.you]));
	};

	/** Is this player's game the captain's? For the game loop, which reads the room's ref. */
	const captainHere = () => roomRef.current.captain === roomRef.current.you;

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
		setOuts([]);
		connection.current = join(at, chosen, setRoom, hearNote);
		play('choose');
		go('lobby');
	};

	const leaveRoom = () => {
		connection.current?.leave();
		connection.current = null;
		// Out of the room: no round, so its timers stop.
		roundRef.current = null;
		setRoom(NOBODY);
		others.current.clear();
		go('title');
	};

	/** Out of a round, back to the lobby; the others are told, so the round doesn't wait for us. */
	const leaveRound = () => {
		if (!wentBack.current) goneBack();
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
		setOuts([]);
		wentBack.current = false;
		// A new fight: no shots, nobody downed, no winner.
		shots.current = [];
		myDowns.current = [];
		downsRef.current = new Map();
		setDowns(downsRef.current);
		setDownsFrom(round.id);
		setShotBy(null);
		winnerRef.current = null;
		// No packages yet.
		boxes.current = [];
		seenGifts.current = new Set();
		having.current = new Map();
		myStreams.current = [];
		theirs.current = new Map();
		reversed.current = null;
		setReversedBy(null);
		asked.current = new Set();
		placed.current = [];
		gifts.current = [];
		const pick = pickOfRound(round.d);
		const pad = round.players.indexOf(roomRef.current.you);
		if (pad < 0) return;
		// A map this page can't make (an older page, a newer style): out of this one, in the next.
		if (pick === null) goneBack();
		else if (phaseRef.current === 'lobby') {
			// Everyone makes the same map, for everyone who was in the room, and starts on their
			// own pad: the first to arrive on the first, and so on.
			myPad.current = pad;
			bornAt.current = performance.now();
			showFight(pick, round.players.length, pad);
			play('round');
			go('round');
		}
	}, [round]);

	// While a round lasts, a game that went back says so again now and then, and so does one that
	// has been downed: who downed it, all of it, so nobody's score misses one.
	useEffect(() => {
		if (!round) return;
		const timer = window.setInterval(() => {
			if (wentBack.current) connection.current?.say({ kind: 'out' });
			if (myDowns.current.length) connection.current?.say({ kind: 'downs', by: myDowns.current });
			if (captainHere()) shareBoxes();
		}, REPEAT);
		return () => window.clearInterval(timer);
	}, [round]);

	// The captain's game puts a box somewhere on the map every few seconds, while there is room
	// for one. A new captain carries on with the boxes already there.
	useEffect(() => {
		if (!isCaptain || !round) return;
		placed.current = [...boxes.current];
		// A number is never given twice: not one on the map, nor one already given or asked for, or
		// a box given under the old captain would be taken for a gift already seen.
		for (const taken of [...boxes.current.map((b) => b.id), ...seenGifts.current, ...asked.current])
			nextBox.current = Math.max(nextBox.current, taken + 1);
		const timer = window.setInterval(() => {
			const here = scene.current;
			if (!here || here.track || winnerRef.current !== null) return;
			if (placed.current.length >= boxesFor(round.players.length)) return;
			const spot = boxSpot(here.cave, Math.random);
			if (!spot) return;
			const holds = PACKAGES[Math.floor(Math.random() * PACKAGES.length)] ?? 'spiral';
			placed.current = [...placed.current, { id: nextBox.current++, ...spot, holds }];
			shareBoxes();
		}, BOX_EVERY * 1000);
		return () => window.clearInterval(timer);
	}, [isCaptain, round]);

	// The score, as every game works it out from the same lists; the first to FIRST_TO wins, and
	// the fight stops for everyone.
	const score = scoreOf(downs);
	const winner = round && downsFrom === round.id ? winnerOf(score) : null;
	useEffect(() => {
		winnerRef.current = winner;
		if (winner !== null && phaseRef.current === 'round') play('wins');
	}, [winner]);

	// In the lobby, someone coming into the room or leaving it is heard (not this player's own arrival).
	const inRoomNow = roomState.players.map((p) => p.id).join(',');
	const wasInRoom = useRef<number[]>([]);
	useEffect(() => {
		const now = inRoomNow ? inRoomNow.split(',').map(Number) : [];
		const was = wasInRoom.current;
		wasInRoom.current = now;
		const me = roomRef.current.you;
		if (phaseRef.current !== 'lobby' || !was.includes(me) || !now.includes(me)) return;
		if (now.some((id) => !was.includes(id))) play('lobby', true);
		else if (was.some((id) => !now.includes(id))) play('lobby', false);
	}, [inRoomNow]);
	const present = new Set(roomState.players.map((p) => p.id));
	const nobodyFlying =
		!!round && !round.players.some((id) => present.has(id) && !outs.includes(id));

	// The captain's game ends the fight once the winner has been seen, or a moment after nobody is
	// flying it any more (everyone went back to the lobby, or left the room).
	const endIn = winner !== null ? WINNER_SHOWN : nobodyFlying ? ROUND_OVER : null;
	useEffect(() => {
		if (!isCaptain || endIn === null) return;
		const timer = window.setTimeout(() => connection.current?.end(), endIn);
		return () => window.clearTimeout(timer);
	}, [isCaptain, endIn]);

	// The captain's game says which map is picked: when it changes, and when someone arrives.
	const players = roomState.players.length;
	useEffect(() => {
		if (isCaptain && phase === 'lobby' && players > 0)
			connection.current?.say({ kind: 'pick', ...myPick });
	}, [isCaptain, phase, myPick, players]);

	/** This player's own name and colour, to fly under and in. */
	const mine = (): Flyer | null => {
		const p = playerOf(roomRef.current, roomRef.current.you);
		return p ? { name: p.name, colour: playerColour(p), blink: born(performance.now()) } : null;
	};

	/** The others' shots, and this player's Spiral or Beam, each in its shooter's colour. */
	const shotsSeen = (): FightShots => {
		const players = roomRef.current.players;
		return {
			lists: [shots.current, myStreams.current],
			colourOf: (from) => {
				const p = players.find((q) => q.id === from);
				return p ? playerColour(p) : C.white;
			},
		};
	};

	/** Has this player just come out on its pad, so that nothing can down it yet? */
	const born = (now: number) => now - bornAt.current < BORN_SAFE * 1000;

	/** Does this player have that package now? */
	const has = (holds: Package, now: number) => (having.current.get(holds) ?? 0) > now;

	/** The other ships in the room, where they were a moment ago, with their names. */
	const othersAt = (now: number, cave: Cave): Other[] => {
		const room = roomRef.current;
		const seen: Other[] = [];
		for (const p of room.players) {
			const trail = p.id === room.you ? undefined : others.current.get(p.id);
			const at = trail && whereAt(trail, now - BEHIND, cave);
			if (at && !at.c)
				seen.push({
					x: at.x,
					y: at.y,
					a: at.a,
					thrusting: at.f,
					blink: at.p,
					name: p.name,
					colour: playerColour(p),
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
		/** The whole seconds each of this player's packages had left when last looked at. */
		const lasting = new Map<Package, number>();
		const motor = engine();
		const loop = (now: number) => {
			frame = requestAnimationFrame(loop);
			pending = Math.min(pending + (now - last) / 1000, 0.25);
			last = now;
			const here = scene.current;
			// The canvas moves between the window and the phone's full screen: draw on the current one.
			const ctx = canvas.current?.getContext('2d');
			if (!here || !race.current || !ctx) return;
			// No keyboard on a phone, so nothing to lose focus: it only pauses out of sight.
			const awake = isAwake(focusedRef.current);
			const together = phaseRef.current === 'round';
			// Once someone has won, the fight stands still behind the score.
			const over = together && winnerRef.current !== null;
			const running = (phaseRef.current === 'playing' || together) && awake && !over;
			while (pending >= DT) {
				pending -= DT;
				tick++;
				if (running && race.current) {
					// No cheats in a round: everyone flies the same map the same way. Therapy, the package,
					// is the same shield; Reverse, someone else's, swaps Left and Right.
					const god = together ? has('therapy', now) : cheatsRef.current.god;
					const before = race.current;
					const keys = input.current;
					const swapped =
						together && reversed.current && reversed.current.until > now
							? { ...keys, left: keys.right, right: keys.left }
							: keys;
					race.current = advance(race.current, swapped, here.cave, god, god && !together);
					sound(heard(before, race.current));
					if (together) {
						// A shot fired: the others fly it too.
						const fired = race.current.bullets.at(-1);
						if (race.current.reload > before.reload && fired)
							connection.current?.say(shotNote(fired));
						// Crashed into rock: a death, nobody's kill.
						if (before.ship.state !== 'crashed' && race.current.ship.state === 'crashed') downed(0);
						// Back on its pad after a death: born again, safe for a moment.
						if (before.ship.state === 'crashed' && race.current.ship.state !== 'crashed')
							bornAt.current = now;
						// Back on this player's own pad after a crash, whichever pad it landed on last.
						race.current = { ...race.current, home: myPad.current };
						// Flown into a box: ask for it (the captain's game gives it to the first to ask).
						const { ship } = race.current;
						if (ship.state !== 'crashed')
							for (const box of boxes.current) {
								if (asked.current.has(box.id)) continue;
								const { dx, dy } = apart(here.cave, ship, box);
								if (Math.hypot(dx, dy) > REACH) continue;
								asked.current.add(box.id);
								if (captainHere()) give(box.id, roomRef.current.you);
								else connection.current?.say({ kind: 'take', id: box.id });
							}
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
						play(isBest ? 'best' : 'finish');
						// Heard after it: the next cave opening, if this is what opens it.
						const opens = tracks[tracks.indexOf(raced) + 1] !== undefined;
						const wasOpen =
							cheatsRef.current.open || previous !== undefined || done.includes(raced.id);
						if (opens && !wasOpen) play('unlock', isBest ? 1.2 : 0.8);
						setResult({ time, best: isBest });
						setPick(0);
						finishedAt.current = performance.now();
						go('finished');
					}
				}
				// Spirals and Beams fire by themselves: this player's from its ship, the others' from
				// where their ships are seen. Then everyone's shots fly on, and one that hits this ship
				// downs it (unless it has Therapy).
				if (together && race.current && !over) {
					const me = roomRef.current.you;
					const { ship } = race.current;
					if (ship.state !== 'crashed')
						for (const holds of ['spiral', 'beam'] as const)
							if (has(holds, now)) {
								myStreams.current.push(...streamShots(holds, me, { ...ship, a: step(ship) }, tick));
								if (!awake) continue;
								if (holds === 'spiral' && tick % 4 === 0) play('spiral', tick / 4);
								if (holds === 'beam' && tick % 6 === 0) play('beam');
							}
					// A tick for each of a package's last three seconds.
					for (const [holds, until] of having.current) {
						const left = Math.ceil((until - now) / 1000);
						if (left !== lasting.get(holds) && left >= 1 && left <= 3 && awake) play('runningOut');
						lasting.set(holds, left);
					}
					for (const [id, power] of theirs.current) {
						if (power.until <= now) {
							theirs.current.delete(id);
							continue;
						}
						const trail = others.current.get(id);
						const at = trail && whereAt(trail, now - BEHIND, here.cave);
						if (at && !at.c) shots.current.push(...streamShots(power.holds, id, at, tick));
					}
				}
				if (together && race.current) {
					myStreams.current = stepShots(myStreams.current, here.cave, null).shots;
					const ship = over || has('therapy', now) || born(now) ? null : race.current.ship;
					const stepped = stepShots(shots.current, here.cave, ship);
					shots.current = stepped.shots;
					if (stepped.hitBy !== null) {
						play('shotDown');
						race.current = shotDown(race.current);
						downed(stepped.hitBy);
					}
				}
				// In a round, the others hear where this ship is, even while it sits still.
				if (together && race.current && tick % SEND_EVERY === 0)
					connection.current?.say(shipNote(race.current.ship, born(now)));
			}
			// The engine is heard while it pushes, and never in a game that is paused or over.
			motor.push(running && pushing(race.current.ship));
			// The menus sit on the sunset; finish and pause screens, and the fight's, dim the picture.
			if (MENUS.includes(phaseRef.current)) ctx.drawImage(sunset, 0, 0);
			else {
				// No cheats in a round: the shield is Therapy's.
				const shield = together ? has('therapy', now) : cheatsRef.current.god;
				drawFrame(
					ctx,
					here.picture,
					here.cave,
					race.current,
					tick,
					shield,
					together ? othersAt(now, here.cave) : [],
					together ? mine() : null,
					together ? shotsSeen() : undefined,
					together ? (map) => drawBoxes(map, boxes.current, tick) : undefined,
				);
				if (together) {
					drawTimers(
						ctx,
						PACKAGES.flatMap((holds) => {
							const until =
								holds === 'reverse' && reversed.current
									? Math.max(reversed.current.until, having.current.get(holds) ?? 0)
									: (having.current.get(holds) ?? 0);
							return until > now ? [{ holds, left: (until - now) / 1000 }] : [];
						}),
					);
				}
				// Dimmed: the race's results, a pause, the fight's winner, or this ship shot down.
				const shot = together && race.current.ship.state === 'crashed' && !!myDowns.current.at(-1);
				const done = phaseRef.current === 'finished' || over || shot;
				if (done || !awake) ctx.drawImage(veil, 0, 0);
			}
			const { track: current, cave } = here;
			const time = formatTime(race.current.time);
			const text = current
				? `${current.name} · ${copy.thrustIssues.gate(race.current.passed + 1, cave.gates.length)} · ${time}`
				: `${here.name} · ${time}`;
			// The score bar comes and goes with the screens: write into each new one too.
			if (status.current && (text !== shown || status.current !== shownIn)) {
				shown = text;
				shownIn = status.current;
				status.current.textContent = text;
			}
		};
		frame = requestAnimationFrame(loop);
		return () => {
			cancelAnimationFrame(frame);
			motor.push(false);
		};
		// `show` only touches refs and state setters: the loop starts once.
	}, []);

	const nextTrack = tracks[index + 1];
	// On to the next cave only if it is open: finishing this one opens it, in therapy too.
	const after: After[] =
		nextTrack && isUnlocked(index + 1, bests, anyOrder, healed)
			? ['next', 'again', 'caves']
			: ['again', 'caves'];
	const afterLabel = (what: After) =>
		what === 'next'
			? copy.thrustIssues.after.next(nextTrack?.name ?? '')
			: copy.thrustIssues.after[what];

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

	const moveMode = (step: number) => setMode((mode + step + TITLE_ROWS.length) % TITLE_ROWS.length);
	/** The title's last line: the sound on or off. Switched on, it says so. */
	const toggleSound = () => {
		setMuted(!quiet);
		setQuiet(!quiet);
		if (quiet) play('choose');
	};
	/** One of the title's lines, from the keyboard or a tap. */
	const pickTitle = (on: (typeof TITLE_ROWS)[number]) => {
		if (on === 'sound') return toggleSound();
		play('choose');
		enter(on);
	};
	/** From the title: single player goes to the caves, multiplayer to the name screen. */
	const enter = (m: Mode) => go(m === 'multi' ? 'join' : 'caves');

	/** A cheat code was typed: switch it on, or off again, and say so for a moment. */
	const toggle = (cheat: Cheat) => {
		const next = { ...cheatsRef.current, [cheat]: !cheatsRef.current[cheat] };
		cheatsRef.current = next;
		setCheats(next);
		setNote(copy.thrustIssues.cheats[cheat](next[cheat]));
		play('cheat', next[cheat]);
		window.clearTimeout(noteTimer.current);
		noteTimer.current = window.setTimeout(() => setNote(null), 3000);
	};

	useEffect(
		() => () => {
			window.clearTimeout(noteTimer.current);
			for (const timer of timers.current) window.clearTimeout(timer);
		},
		[],
	);

	/** The menus, from the keyboard or the phone's buttons: the title, the caves and the results. */
	const menu = (action: MenuAction) => {
		const step = action === 'down' ? 1 : action === 'up' ? -1 : 0;
		if (phase === 'title') {
			if (step) {
				play('move');
				moveMode(step);
			}
			if (action === 'fly') pickTitle(TITLE_ROWS[mode] ?? 'single');
			if (action === 'back') os.minimize(id);
		} else if (phase === 'caves') {
			// Only the pointer moves: the cave is built when it is flown (the list shows the sunset).
			if (step) {
				play('move');
				setIndex((index + step + tracks.length) % tracks.length);
			}
			if (action === 'fly') {
				const open = isUnlocked(index, bests, anyOrder, healed);
				play(open ? 'choose' : 'locked');
				if (open) fly(index);
			}
			if (action === 'back') {
				play('leave');
				go('title');
			}
		} else if (phase === 'join') {
			if (action === 'fly') enterRoom();
			if (action === 'back') {
				play('leave');
				go('title');
			}
		} else if (phase === 'lobby') {
			// Turned away, or the room went: Fly knocks again, from the Multiplayer screen.
			if (action === 'fly' && !inRoom && roomState.status !== 'connecting') {
				play('choose');
				go('join');
			}
			// The captain moves through the choices, changes the type, the style and the edges, makes
			// another map, and starts the fight; or ends one still going.
			if (isCaptain && round && action === 'fly') {
				play('choose');
				connection.current?.end();
			}
			if (isCaptain && !round) {
				if (step) setRow((row + step + LOBBY_ROWS.length) % LOBBY_ROWS.length);
				const on = LOBBY_ROWS[row];
				const turn = action === 'left' ? -1 : action === 'right' ? 1 : 0;
				// On a phone there is no Left or Right: Fly on Type, Style or Edges steps to the next one.
				const changing = PICK_ROWS.some((r) => r === on);
				const change = turn || (changing && action === 'fly' ? 1 : 0);
				const next = <T,>(list: readonly T[], now: T) =>
					list[(list.indexOf(now) + change + list.length) % list.length] as T;
				if (on === 'type' && change) setMyPick({ ...myPick, type: next(ARENA_TYPES, myPick.type) });
				if (on === 'style' && change) setMyPick({ ...myPick, theme: next(STYLES, myPick.theme) });
				if (on === 'edges' && change)
					setMyPick({ ...myPick, edges: next(ARENA_EDGES, myPick.edges) });
				if (on === 'regenerate' && action === 'fly') setMyPick({ ...myPick, seed: newSeed() });
				if (on === 'fight' && action === 'fly') connection.current?.start(roundOf(myPick));
				if (step || (changing && change)) play('move');
				else if (action === 'fly') play('choose');
			}
			if (action === 'back') {
				play('leave');
				leaveRoom();
			}
		} else if (phase === 'round') {
			if (action === 'back') {
				play('leave');
				leaveRound();
			}
		} else if (phase === 'finished') {
			// Space is also fire: a shot fired as the last gate goes by must not skip the results.
			if (performance.now() - finishedAt.current < FINISH_PAUSE) return;
			if (step) {
				play('move');
				movePick(step);
			}
			if (action === 'fly') {
				play('choose');
				act(after[pick]);
			}
			if (action === 'back') {
				play('leave');
				act('caves');
			}
		}
	};

	const onKeyDown = (event: KeyboardEvent) => {
		// A browser lets sound start only from a key or a tap.
		wake();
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
		const flying = phase === 'playing' || phase === 'round';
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
			play('leave');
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
		if (down) wake();
		if (phase === 'playing' || phase === 'round') {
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
		const open = isUnlocked(i, bests, anyOrder, healed);
		play(i !== index ? 'move' : open ? 'choose' : 'locked');
		if (i === index && open) fly(i);
		else setIndex(i);
	};

	const bestTime = best === undefined ? null : formatTime(best);

	/** The map for the next fight, as everyone in the lobby sees it, and the players' colours. */
	const lobbyPick = isCaptain ? myPick : heardPick;
	const colours = useMemo(() => roomState.players.map(playerColour), [roomState.players]);

	/** A player's name and colour, by their number in the room. */
	const nameOf = (id: number) => playerOf(roomState, id)?.name ?? '';
	const colourOf = (id: number) => {
		const p = playerOf(roomState, id);
		return p && playerColour(p);
	};
	const myColour = colourOf(roomState.you);
	/** In the lobby, kills and deaths from the fight being flown, or the last one. */
	const scored = downs.size > 0;
	const kd = (kills: number, deaths: number) =>
		`${String(kills).padStart(2)} ${String(deaths).padStart(2)}`;
	/** At the top of a fight: the leader, and you (or the one behind, if you lead). */
	const leaders = (() => {
		const order = ranked(score, round?.players ?? []);
		const top = order[0];
		if (top === undefined) return [];
		const second = top === roomState.you ? order[1] : roomState.you;
		return second === undefined ? [top] : [top, second];
	})();

	/** What the lobby's keys do, for whoever is reading it. */
	const lobbyHint = (() => {
		const room = copy.thrustIssues.room;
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
					<h3 className="game__title">{copy.thrustIssues.title}</h3>
					<p className="game__subtitle">{copy.thrustIssues.subtitle}</p>
					<ol
						className="game__tracks game__tracks--short"
						aria-label={copy.thrustIssues.modes.label}
					>
						{TITLE_ROWS.map((m, i) => (
							// biome-ignore lint/a11y/useKeyWithClickEvents: the game screen handles the keyboard
							<li
								key={m}
								className={i === mode ? 'game__track is-selected' : 'game__track'}
								aria-current={i === mode}
								onClick={() => pickTitle(m)}
							>
								<span>{i === mode ? '>' : ''}</span>
								<span>
									{m === 'sound' ? copy.thrustIssues.sound(!quiet) : copy.thrustIssues.modes[m]}
								</span>
							</li>
						))}
					</ol>
					<p className="game__hint">
						{note ?? (touch ? copy.thrustIssues.after.tapHint : copy.thrustIssues.after.hint)}
					</p>
					{!touch && (
						<p className="game__keys">
							{copy.thrustIssues.keys.map(([key, action]) => `${key} ${action}`).join('   ')}
						</p>
					)}
				</div>
			)}
			{phase === 'join' && (
				<div className="game__menu">
					<h3 className="game__title">{copy.thrustIssues.modes.multi}</h3>
					<label className="game__field">
						<span>{copy.thrustIssues.room.roomName}</span>
						<input
							ref={roomField}
							className="game__name game__name--room"
							aria-label={copy.thrustIssues.room.roomName}
							value={roomName}
							maxLength={ROOM_MAX}
							autoComplete="off"
							autoCapitalize="none"
							spellCheck={false}
							onChange={(event) => setRoomName(typedRoom(event.target.value))}
						/>
					</label>
					<label className="game__field">
						<span>{copy.thrustIssues.room.name}</span>
						<input
							ref={nameField}
							className="game__name"
							aria-label={copy.thrustIssues.room.name}
							value={name}
							maxLength={NAME_MAX}
							autoComplete="nickname"
							spellCheck={false}
							onChange={(event) => setName(typedName(event.target.value))}
						/>
					</label>
					<p className="game__hint">
						{touch ? copy.thrustIssues.room.tapJoin : copy.thrustIssues.room.joinHint}
					</p>
				</div>
			)}
			{phase === 'lobby' && (
				<div className="game__menu lobby">
					<div className="lobby__head">
						<h3 className="game__title">{copy.thrustIssues.room.lobby}</h3>
						<span>
							{inRoom
								? copy.thrustIssues.room.count(roomState.players.length, MAX_PLAYERS)
								: copy.thrustIssues.room.status[
										roomState.status === 'in' ? 'connecting' : roomState.status
									]}
						</span>
					</div>
					<ol className="lobby__players" aria-label={copy.thrustIssues.room.lobby}>
						{scored && (
							<li className="lobby__kd-head" aria-hidden="true">
								<span className="lobby__kd">{copy.thrustIssues.room.kd}</span>
							</li>
						)}
						{Array.from({ length: MAX_PLAYERS }, (_, i) => {
							const p = roomState.players[i];
							if (!p) return <li key={`free-${i}`} className="lobby__free" aria-hidden="true" />;
							const s = score.get(p.id);
							const colour = playerColour(p);
							return (
								<li key={p.id}>
									<span>{p.id === roomState.you ? '>' : ''}</span>
									<ShipIcon colour={colour} />
									<span className="truncate" style={{ color: colour }}>
										{p.name}
										{p.id === roomState.captain && ` (${copy.thrustIssues.room.captain})`}
									</span>
									<span className="lobby__kd">
										{scored ? kd(s?.kills ?? 0, s?.deaths ?? 0) : ''}
									</span>
								</li>
							);
						})}
					</ol>
					<div className="lobby__choice">
						{inRoom && round && <p className="game__subtitle">{copy.thrustIssues.room.roundOn}</p>}
						{inRoom && round && isCaptain && (
							<p className="lobby__act is-selected">{`> ${copy.thrustIssues.room.endRound}`}</p>
						)}
						{inRoom && !round && (
							<>
								{PICK_ROWS.map((choice) => (
									<p
										key={choice}
										className={`lobby__pick${isCaptain && LOBBY_ROWS[row] === choice ? ' is-selected' : ''}`}
									>
										<span>{copy.thrustIssues.room.choices[choice]}</span>
										<span>{isCaptain ? '<' : ''}</span>
										<span className="truncate">
											{lobbyPick ? picked(lobbyPick, choice) : copy.thrustIssues.room.noPick}
										</span>
										<span>{isCaptain ? '>' : ''}</span>
									</p>
								))}
								{lobbyPick && <StylePicture theme={lobbyPick.theme} colour={myColour ?? C.face} />}
								{lobbyPick && <MapPicture pick={lobbyPick} colours={colours} />}
								{isCaptain &&
									(['regenerate', 'fight'] as const).map((choice) => (
										<p
											key={choice}
											className={`lobby__act${LOBBY_ROWS[row] === choice ? ' is-selected' : ''}`}
										>
											{LOBBY_ROWS[row] === choice ? '> ' : ''}
											{copy.thrustIssues.room.choices[choice]}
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
					<ol className="game__tracks" aria-label={copy.thrustIssues.caves}>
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
									<span>{copy.thrustIssues.kinds[t.kind]}</span>
									<span className="game__time">
										{open
											? time === undefined
												? '–'
												: formatTime(time)
											: copy.thrustIssues.locked}
									</span>
								</li>
							);
						})}
					</ol>
					<p className="game__hint">
						{note ??
							(isUnlocked(index, bests, anyOrder, healed)
								? touch
									? copy.thrustIssues.tap
									: copy.thrustIssues.choose
								: copy.thrustIssues.lockedNote)}
					</p>
				</div>
			)}
			{(phase === 'playing' || phase === 'round') && !focused && !touch && (
				<div className="game__menu">
					<h3 className="game__title">{copy.thrustIssues.paused.title}</h3>
					<p className="game__subtitle">{copy.thrustIssues.paused.line}</p>
				</div>
			)}
			{phase === 'finished' && result && (
				<div className="game__menu">
					<h3 className="game__title">{copy.thrustIssues.finished(formatTime(result.time))}</h3>
					<p className="game__subtitle">
						{result.best ? copy.thrustIssues.newBest : copy.thrustIssues.best(bestTime)}
					</p>
					<ol
						className="game__tracks game__tracks--short"
						aria-label={copy.thrustIssues.after.label}
					>
						{after.map((what, i) => (
							// biome-ignore lint/a11y/useKeyWithClickEvents: the game screen handles the keyboard
							<li
								key={what}
								className={`game__track${i === pick ? ' is-selected' : ''}`}
								aria-current={i === pick}
								onClick={() => {
									play('choose');
									act(what);
								}}
							>
								<span>{i === pick ? '>' : ''}</span>
								<span>{afterLabel(what)}</span>
							</li>
						))}
					</ol>
					<p className="game__hint">
						{touch ? copy.thrustIssues.after.tapHint : copy.thrustIssues.after.hint}
					</p>
				</div>
			)}
			{phase === 'round' && winner === null && reversedBy !== null && (
				<p className="game__reversed">
					<span style={{ color: C.reverse }}>{copy.thrustIssues.room.reversed}</span>{' '}
					{copy.thrustIssues.room.by}{' '}
					<span style={{ color: colourOf(reversedBy) }}>{nameOf(reversedBy)}</span>
				</p>
			)}
			{phase === 'round' && winner === null && shotBy !== null && (
				<div className="game__menu">
					<h3 className="game__title">{copy.thrustIssues.room.shotDown}</h3>
					<p className="game__subtitle">
						{copy.thrustIssues.room.by}{' '}
						<span style={{ color: colourOf(shotBy) }}>{nameOf(shotBy)}</span>
					</p>
				</div>
			)}
			{phase === 'round' && winner !== null && (
				<div className="game__menu">
					<h3 className="game__title" style={{ color: colourOf(winner) }}>
						{copy.thrustIssues.room.wins(nameOf(winner))}
					</h3>
					<ScoreTable
						rows={ranked(score, round?.players ?? []).flatMap((id) => {
							const p = playerOf(roomState, id);
							return p
								? [
										{
											name: p.name,
											colour: playerColour(p),
											...(score.get(id) ?? { kills: 0, deaths: 0 }),
										},
									]
								: [];
						})}
						labels={copy.thrustIssues.room.scoreLabels}
					/>
				</div>
			)}
			{phase === 'round' && (
				<p className="game__hud game__hud--fight">
					<span>{copy.thrustIssues.room.firstTo(FIRST_TO)}</span>
					{leaders.map((id) => (
						<span key={id} style={{ color: colourOf(id) }}>
							{`${nameOf(id)} ${score.get(id)?.kills ?? 0}`}
						</span>
					))}
				</p>
			)}
			{(phase === 'playing' || phase === 'finished' || phase === 'round') && (
				<p className="game__hud">
					{/* Written by the game loop, not by React: it changes every tenth of a second. */}
					<span ref={status} />
					{phase === 'round' ? (
						<span style={{ color: myColour }}>
							{copy.thrustIssues.room.killsDeaths(
								score.get(roomState.you)?.kills ?? 0,
								score.get(roomState.you)?.deaths ?? 0,
							)}
						</span>
					) : (
						<span className="game__best">
							{cheats.god ? copy.thrustIssues.cheats.hud : copy.thrustIssues.best(bestTime)}
						</span>
					)}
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
			aria-label={copy.thrustIssues.title}
			onKeyDown={onKeyDown}
			onKeyUp={onKeyUp}
			onPointerDown={wake}
			onFocus={() => setFocus(true)}
			onBlur={() => setFocus(false)}
		>
			{fullScreen ? (
				<Gamepad
					flying={phase === 'playing' || phase === 'round'}
					onPress={press}
					onExit={() => os.minimize(id)}
					screen={padScreen}
					buttons={copy.thrustIssues.buttons}
				>
					{stageEl}
				</Gamepad>
			) : (
				stageEl
			)}
			{touch && portrait && <TurnSideways words={copy.thrustIssues.rotate} />}
		</div>
	);
}
