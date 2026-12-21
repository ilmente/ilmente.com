// The game's side of a room (docs/adr/0019-multiplayer.md). The room runs in the host app, on
// someone's computer, reached through a Cloudflare tunnel; it knows nothing about the game and
// only passes messages on. Every message is shown by example in host/messages.json, which the
// room's tests read too.

/** The messages' version: the room says no to a game on another one. */
export const PROTOCOL = 1;
export const MAX_PLAYERS = 12;
export const NAME_MAX = 10;
/** Signs a name may have besides letters, digits and spaces: all in the game's pixel font. */
const NAME_SIGNS = ".-_!?'";

export interface Player {
	id: number;
	name: string;
	/** A hue, 0 to 359, which the room makes from the name: their ship's colour (colours.ts). */
	colour: number;
	/** 0 or 1: which of the colour's two brightnesses. Hues close on the wheel differ in it. */
	shade: number;
}

type Refusal = 'full' | 'version' | 'name';

/** A round being flown: its number, who was in the room when the captain started it, and what to fly. */
export interface Round {
	id: number;
	players: number[];
	d: unknown;
}

export type ToPlayer =
	| {
			t: 'welcome';
			v: number;
			you: number;
			captain: number;
			players: Player[];
			round: Round | null;
	  }
	| { t: 'joined'; player: Player }
	| { t: 'left'; id: number; captain: number }
	| { t: 'said'; from: number; d: unknown }
	| { t: 'started'; round: Round }
	| { t: 'ended' }
	| { t: 'refused'; why: Refusal; v: number };

export type FromPlayer =
	| { t: 'hello'; v: number; name: string }
	| { t: 'say'; d: unknown }
	| { t: 'start'; d: unknown }
	| { t: 'end' };

const allowed = (c: string) => /^[A-Za-z0-9 ]$/.test(c) || NAME_SIGNS.includes(c);

/**
 * A name as it is typed: without signs the font lacks, and no longer than NAME_MAX. Its case is
 * left alone, so the cursor doesn't jump while typing; the field shows it in capitals anyway.
 */
export const typedName = (raw: string): string =>
	[...raw].filter(allowed).join('').trimStart().slice(0, NAME_MAX);

/** The name as the room will take it, in capitals, or null if it has nothing in it. */
export const finalName = (raw: string): string | null =>
	typedName(raw).trim().toUpperCase() || null;

/** A room's name is never longer than this: it is part of an address. */
export const ROOM_MAX = 63;

/**
 * A room's name as it is typed: letters, digits, hyphens and spaces (and, for a room on this
 * computer, `localhost:PORT`). Its case is left alone, like a name's.
 */
export const typedRoom = (raw: string): string =>
	[...raw]
		.filter((c) => /^[A-Za-z0-9 .:-]$/.test(c))
		.join('')
		.trimStart()
		.slice(0, ROOM_MAX);

/**
 * The room a typed name means: "Cedar ocean violet lamp" is `cedar-ocean-violet-lamp`, so a name
 * can be read out loud and typed with spaces.
 */
export const roomOf = (raw: string): string =>
	typedRoom(raw).trim().toLowerCase().replace(/\s+/g, '-');

const WORDS = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;
const LOCAL = /^(?:localhost|127\.0\.0\.1):\d{2,5}$/;

/**
 * Where to connect for `?room=`: a quick tunnel's words (`cedar-ocean-violet-lamp`) are a room on
 * trycloudflare.com, and only there, so a link can't point the game at any other server. While the
 * site itself runs on this computer, `localhost:PORT` is a room on it too.
 */
export function roomAddress(room: string | null, hostname: string): string | null {
	if (!room) return null;
	if (room.length <= ROOM_MAX && WORDS.test(room)) return `wss://${room}.trycloudflare.com/`;
	const onThisComputer = hostname === 'localhost' || hostname === '127.0.0.1';
	if (onThisComputer && LOCAL.test(room)) return `ws://${room}/`;
	return null;
}

/** An object read from the wire, to look inside; anything else (an array too) is not. */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);
/** A number the room or the captain's game gave out: a player's, a round's, a box's. */
export const isId = (value: unknown): value is number =>
	typeof value === 'number' && Number.isInteger(value) && value > 0;
const isPlayer = (value: unknown): value is Player =>
	isRecord(value) &&
	isId(value.id) &&
	typeof value.name === 'string' &&
	value.name.length <= NAME_MAX &&
	typeof value.colour === 'number' &&
	Number.isInteger(value.colour) &&
	value.colour >= 0 &&
	value.colour < 360 &&
	(value.shade === 0 || value.shade === 1);

const isRound = (value: unknown): value is Round =>
	isRecord(value) &&
	isId(value.id) &&
	Array.isArray(value.players) &&
	value.players.length <= MAX_PLAYERS &&
	value.players.every(isId) &&
	'd' in value;

/** A message from the room, checked; anything else is null. */
export function readMessage(text: string): ToPlayer | null {
	let m: unknown;
	try {
		m = JSON.parse(text);
	} catch {
		return null;
	}
	if (!isRecord(m)) return null;
	switch (m.t) {
		case 'welcome':
			return typeof m.v === 'number' &&
				isId(m.you) &&
				isId(m.captain) &&
				Array.isArray(m.players) &&
				m.players.length <= MAX_PLAYERS &&
				m.players.every(isPlayer) &&
				(m.round === null || isRound(m.round))
				? {
						t: 'welcome',
						v: m.v,
						you: m.you,
						captain: m.captain,
						players: m.players,
						round:
							m.round === null ? null : { id: m.round.id, players: m.round.players, d: m.round.d },
					}
				: null;
		case 'joined':
			return isPlayer(m.player) ? { t: 'joined', player: m.player } : null;
		case 'left':
			return isId(m.id) && isId(m.captain) ? { t: 'left', id: m.id, captain: m.captain } : null;
		case 'said':
			return isId(m.from) ? { t: 'said', from: m.from, d: m.d } : null;
		case 'started':
			return isRound(m.round)
				? { t: 'started', round: { id: m.round.id, players: m.round.players, d: m.round.d } }
				: null;
		case 'ended':
			return { t: 'ended' };
		case 'refused':
			return (m.why === 'full' || m.why === 'version' || m.why === 'name') &&
				typeof m.v === 'number'
				? { t: 'refused', why: m.why, v: m.v }
				: null;
		default:
			return null;
	}
}

/**
 * Where the game stands with the room: still connecting, in it, turned away (and why), or the
 * room has gone (the host switched it off, or there never was one at that link).
 * `newer` means the room is on a newer version than this page: a reload fixes it.
 */
export type Status = 'connecting' | 'in' | 'gone' | Refusal | 'newer';

export interface RoomState {
	status: Status;
	you: number;
	captain: number;
	/** In arrival order: the captain first. */
	players: Player[];
	/** The round being flown, if there is one. Whoever isn't in it waits in the lobby. */
	round: Round | null;
}

/** A player in the room, by their number. */
export const playerOf = (room: RoomState, id: number): Player | undefined =>
	room.players.find((p) => p.id === id);

export const NOBODY: RoomState = {
	status: 'connecting',
	you: 0,
	captain: 0,
	players: [],
	round: null,
};

/** What a message from the room changes. Said messages are the game's, not the room's: unchanged. */
export function apply(state: RoomState, m: ToPlayer): RoomState {
	switch (m.t) {
		case 'welcome':
			return { status: 'in', you: m.you, captain: m.captain, players: m.players, round: m.round };
		case 'joined':
			return {
				...state,
				players: [...state.players.filter((p) => p.id !== m.player.id), m.player],
			};
		case 'left':
			return { ...state, captain: m.captain, players: state.players.filter((p) => p.id !== m.id) };
		case 'started':
			return { ...state, round: m.round };
		case 'ended':
			return { ...state, round: null };
		case 'refused':
			return { ...state, status: m.why === 'version' && m.v > PROTOCOL ? 'newer' : m.why };
		case 'said':
			return state;
	}
}

export interface Connection {
	/** Sends anything to everyone else in the room. */
	say(d: unknown): void;
	/** The captain starts a round for everyone in the room; anyone else's start does nothing. */
	start(d: unknown): void;
	/** The captain ends the round. */
	end(): void;
	leave(): void;
}

/** Joins the room at `address` as `name`, and reports every change. */
export function join(
	address: string,
	name: string,
	onChange: (state: RoomState) => void,
	onSaid: (from: number, d: unknown) => void = () => {},
): Connection {
	let state = NOBODY;
	const set = (next: RoomState) => {
		state = next;
		onChange(state);
	};
	let left = false;
	const socket = new WebSocket(address);
	const send = (m: FromPlayer) => {
		if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(m));
	};
	socket.addEventListener('open', () => send({ t: 'hello', v: PROTOCOL, name }));
	socket.addEventListener('message', (event) => {
		const m = typeof event.data === 'string' ? readMessage(event.data) : null;
		if (!m) return;
		if (m.t === 'said') onSaid(m.from, m.d);
		else set(apply(state, m));
	});
	socket.addEventListener('close', () => {
		// A refusal has already said why; otherwise the room has gone.
		if (!left && (state.status === 'in' || state.status === 'connecting'))
			set({ ...state, status: 'gone' });
	});
	return {
		say: (d) => send({ t: 'say', d }),
		start: (d) => send({ t: 'start', d }),
		end: () => send({ t: 'end' }),
		leave: () => {
			left = true;
			socket.close();
		},
	};
}
