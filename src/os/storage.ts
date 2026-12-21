// Everything the machine remembers between visits, in localStorage (docs/adr/0014, docs/adr/0006).
// One place for the keys, the JSON and the "storage might not work" handling.

export const KEYS = {
	/** Desktop icon cells (src/ui/iconLayout.ts). */
	icons: 'finestre.desktop.icons.v1',
	/**
	 * "off" while the machine is shut down. Also read by the inline script in index.html,
	 * so the desktop never flashes before the off screen.
	 */
	power: 'finestre.power.v1',
	/** Thrust Issues: the best time on each track, in seconds, by track id (src/game). */
	thrustIssues: 'finestre.thrust-issues.v2',
	/** Thrust Issues: the name last typed to join a room (docs/adr/0019). */
	thrustName: 'finestre.thrust-issues.name',
	/** Thrust Issues: the ids of the tracks finished in THERAPY, which keeps no time but still opens the next. */
	thrustIssuesTherapy: 'finestre.thrust-issues.therapy.v1',
	/** Super Ale: which of its three things are fixed, by the id of each level finished (src/game/super). */
	superAle: 'finestre.super-ale.v1',
	/** "off" once the visitor switches the games' sound off (src/game/chip.ts). */
	sound: 'finestre.sound.v1',
	/** "off" once the visitor switches the games' music off, and keeps their other sounds (src/game/music.ts). */
	music: 'finestre.music.v1',
	/** "off" once the visitor unticks "Show this Welcome screen next time" (docs/adr/0015). */
	welcome: 'finestre.welcome.v1',
} as const;

type Key = (typeof KEYS)[keyof typeof KEYS];

/** The one value the power and Welcome keys store. */
export const isOff = (value: unknown): value is 'off' => value === 'off';

/** The stored value, or `undefined` when missing, unreadable or invalid. */
export function load<T>(key: Key, isValid: (value: unknown) => value is T): T | undefined {
	try {
		const raw = localStorage.getItem(key);
		if (raw === null) return undefined;
		const value: unknown = JSON.parse(raw);
		return isValid(value) ? value : undefined;
	} catch {
		return undefined;
	}
}

/** Stores a value; `undefined` forgets it. */
export function save(key: Key, value: unknown) {
	try {
		if (value === undefined) localStorage.removeItem(key);
		else localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Private mode or storage full: the machine just won't remember. Not worth a blue screen.
	}
}
