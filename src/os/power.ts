// The machine's power state (docs/adr/0014-power-and-crashes.md).
// The screens (src/ui/PowerScreen.tsx) play each sequence and call back when they are done.
import { useSyncExternalStore } from 'react';
import { KEYS, load, save } from './storage';

export type Power =
	| { mode: 'on' }
	| { mode: 'crashed'; code: string; culprit: string }
	| { mode: 'shutting-down' }
	| { mode: 'off' }
	| { mode: 'restarting' }
	| { mode: 'booting' };

let state: Power = { mode: 'on' };
const listeners = new Set<() => void>();

const set = (next: Power) => {
	state = next;
	for (const listener of listeners) listener();
};

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

export const power = {
	get: () => state,
	/** Blue screen of death. `culprit` is what the visitor tried to break. */
	crash: (code: string, culprit: string) => set({ mode: 'crashed', code, culprit }),
	shutDown: () => set({ mode: 'shutting-down' }),
	/** No page reload: the restart is a show, and the desktop comes back fresh. */
	restart: () => set({ mode: 'restarting' }),
	/** The power button on the "off" screen. The machine stays on after a reload again. */
	boot() {
		remember(false);
		set({ mode: 'booting' });
	},
	/** End of Shut Down. The machine stays off, even after a reload, until the power button. */
	off() {
		remember(true);
		set({ mode: 'off' });
	},
	on: () => set({ mode: 'on' }),
	/** On page load: still off from last time? */
	restore() {
		if (load(KEYS.power, isOff)) set({ mode: 'off' });
	},
};

const isOff = (value: unknown): value is 'off' => value === 'off';

/** Saves the off state, and marks the page so CSS hides the desktop behind it (index.html). */
function remember(off: boolean) {
	save(KEYS.power, off ? 'off' : undefined);
	document.documentElement.classList.toggle('is-off', off);
}

const on: Power = { mode: 'on' };
export const usePower = (): Power => useSyncExternalStore(subscribe, power.get, () => on);
