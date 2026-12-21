// What a frame is in both games, with nothing of the page in it, so the rules can use it anywhere:
// its length, the picture's size, and how the clock reads. See docs/adr/0009 and docs/adr/0018.

/** One step of a game, in seconds: both games run 60 steps a second. */
export const DT = 1 / 60;

/** The screen: 320×200, like the old games. */
export const VIEW = { width: 320, height: 200 } as const;

/** 83.4 seconds → "1:23.4". */
export const formatTime = (seconds: number): string => {
	const tenths = Math.floor(seconds * 10);
	const minutes = Math.floor(tenths / 600);
	const rest = (tenths % 600) / 10;
	return `${minutes}:${rest.toFixed(1).padStart(4, '0')}`;
};
