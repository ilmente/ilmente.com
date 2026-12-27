// The window manager: a pure reducer plus a tiny store.
// See docs/adr/0006-virtual-filesystem-and-window-manager.md
import type { FsNode } from './fs';

export interface Win {
	id: string;
	node: FsNode;
	/** Query string that belongs to this window, e.g. "?room=…" for the game. */
	search: string;
	/** How many times it was asked, while open, to open something else: a song, in the Tape Deck. */
	asked: number;
	z: number;
	/** `null` until the user moves it: the window is centred by CSS. */
	x: number | null;
	y: number | null;
	width: number;
	/** `null` fits the content until the user resizes it. */
	height: number | null;
	minimized: boolean;
	maximized: boolean;
}

export interface WmState {
	windows: Win[];
	focus: string | null;
	z: number;
}

type WmAction =
	| {
			type: 'open';
			node: FsNode;
			search?: string;
			at?: { x: number; y: number };
			/** The visitor asks an open program for what `search` says, not the browser's Back. */
			ask?: boolean;
	  }
	| { type: 'focus'; id: string }
	| { type: 'blur' }
	| { type: 'close'; id: string }
	| { type: 'closeAll' }
	| { type: 'minimize'; id: string }
	| { type: 'toggleMaximize'; id: string }
	| { type: 'move'; id: string; x: number; y: number }
	| { type: 'resize'; id: string; width: number; height: number };

export const initialState: WmState = { windows: [], focus: null, z: 0 };

/** The highest window that passes `keep`. */
const top = (windows: Win[], keep: (win: Win) => boolean): Win | undefined =>
	windows
		.filter(keep)
		.reduce<Win | undefined>((best, win) => (best && best.z > win.z ? best : win), undefined);

const topmost = (windows: Win[]): string | null =>
	top(windows, (win) => !win.minimized)?.id ?? null;

const update = (state: WmState, id: string, patch: Partial<Win>): Win[] =>
	state.windows.map((win) => (win.id === id ? { ...win, ...patch } : win));

const raise = (state: WmState, id: string, patch: Partial<Win> = {}): WmState => {
	const z = state.z + 1;
	return { windows: update(state, id, { ...patch, z, minimized: false }), focus: id, z };
};

export function reducer(state: WmState, action: WmAction): WmState {
	switch (action.type) {
		case 'open': {
			const { node, search } = action;
			const existing = state.windows.find((win) => win.id === node.id);
			// The node too: every unknown address shares the id 'not-found', each with its own path.
			if (existing)
				return raise(state, node.id, {
					node,
					...(search === undefined ? {} : { search }),
					asked: existing.asked + (action.ask ? 1 : 0),
				});
			const z = state.z + 1;
			const win: Win = {
				id: node.id,
				node,
				search: search ?? '',
				asked: 0,
				z,
				x: action.at?.x ?? null,
				y: action.at?.y ?? null,
				width: node.size.width,
				height: node.size.height,
				minimized: false,
				maximized: false,
			};
			return { windows: [...state.windows, win], focus: node.id, z };
		}
		case 'focus':
			if (!state.windows.some((win) => win.id === action.id)) return state;
			if (state.focus === action.id) return state;
			return raise(state, action.id);
		case 'blur':
			return state.focus === null ? state : { ...state, focus: null };
		case 'close': {
			const windows = state.windows.filter((win) => win.id !== action.id);
			const focus = state.focus === action.id ? topmost(windows) : state.focus;
			return { ...state, windows, focus };
		}
		case 'closeAll':
			return state.windows.length === 0 ? state : { ...state, windows: [], focus: null };
		case 'minimize': {
			const windows = update(state, action.id, { minimized: true });
			const focus = state.focus === action.id ? topmost(windows) : state.focus;
			return { ...state, windows, focus };
		}
		case 'toggleMaximize': {
			const win = state.windows.find((w) => w.id === action.id);
			if (!win) return state;
			return raise(state, action.id, { maximized: !win.maximized });
		}
		case 'move':
			return { ...state, windows: update(state, action.id, { x: action.x, y: action.y }) };
		case 'resize':
			return {
				...state,
				windows: update(state, action.id, { width: action.width, height: action.height }),
			};
	}
}

/**
 * The window whose URL is in the address bar: the top one that is not a dialog. None while no window
 * has focus: Back to `/` leaves the windows open but shows the bare desktop's address and title.
 */
export const urlWindow = (state: WmState): Win | undefined =>
	state.focus === null
		? undefined
		: top(state.windows, (win) => !win.minimized && win.node.kind !== 'dialog');

export interface Store {
	getState(): WmState;
	dispatch(action: WmAction): void;
	subscribe(listener: () => void): () => void;
}

export function createStore(): Store {
	let state = initialState;
	const listeners = new Set<() => void>();
	return {
		getState: () => state,
		dispatch(action) {
			const next = reducer(state, action);
			if (next === state) return;
			state = next;
			for (const listener of listeners) listener();
		},
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
	};
}
