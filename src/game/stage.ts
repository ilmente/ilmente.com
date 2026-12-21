// What every game window does, whichever game is in it: keep the keyboard, fit the picture,
// and leave the window on a phone held sideways. See docs/adr/0009 and docs/adr/0018.
import { type RefObject, useCallback, useEffect, useRef } from 'react';
import { useWm } from '../os/os';
import { PORTRAIT_QUERY, TOUCH_QUERY, useMedia } from '../ui/media';

interface GameStage {
	/** The window's own area: it takes the keyboard. */
	screen: RefObject<HTMLDivElement | null>;
	/** Where the picture sits on a phone held sideways: between the two sets of buttons. */
	padScreen: RefObject<HTMLDivElement | null>;
	/** The picture and the text on it. */
	stage: RefObject<HTMLDivElement | null>;
	touch: boolean;
	portrait: boolean;
	/** A phone held sideways: the game leaves its window and fills the screen. */
	fullScreen: boolean;
	/**
	 * For a game loop: is the game to run? Only while it has the keyboard (`focused`), or on a phone,
	 * which has no keyboard to lose; and never while the window is minimized, or while a phone is
	 * held upright behind the picture asking to turn it.
	 */
	awake: (focused: boolean) => boolean;
}

/**
 * `onHide`: the game went out of sight (minimized, or a phone turned upright). A key or a button
 * held then is never let go of, so let go of everything here.
 */
export function useGameStage(
	id: string,
	view: { width: number; height: number },
	onHide?: () => void,
): GameStage {
	const screen = useRef<HTMLDivElement>(null);
	const padScreen = useRef<HTMLDivElement>(null);
	const stage = useRef<HTMLDivElement>(null);

	// Clicking the title bar (to maximise, restore or move the window) or the taskbar takes the
	// keyboard away from the game: give it back whenever this window comes on top, moves or resizes.
	const windowState = useWm((state) => {
		const win = state.windows.find((w) => w.id === id);
		return `${state.focus === id}|${win?.maximized}|${win?.minimized}|${win?.x},${win?.y}|${win?.width},${win?.height}`;
	});
	useEffect(() => {
		if (windowState.startsWith('true|')) screen.current?.focus();
	}, [windowState]);
	// A click on the title bar that changes none of that still takes it, to the window itself.
	useEffect(() => {
		const win = screen.current?.closest<HTMLElement>('.window');
		if (!win) return;
		const back = (event: FocusEvent) => {
			if (event.target === win) screen.current?.focus({ preventScroll: true });
		};
		win.addEventListener('focusin', back);
		return () => win.removeEventListener('focusin', back);
	}, []);

	// Phones: upright, ask to be turned; sideways, fill the screen with buttons on both sides.
	const touch = useMedia(TOUCH_QUERY);
	const portrait = useMedia(PORTRAIT_QUERY);
	const minimized = windowState.split('|')[2] === 'true';
	const fullScreen = touch && !portrait && !minimized;
	const touchRef = useRef(touch);
	touchRef.current = touch;

	// Out of sight: minimized (the window is only hidden, so the game would carry on), or a phone
	// held upright behind the picture asking to turn it.
	const hidden = minimized || (touch && portrait);
	const hiddenRef = useRef(hidden);
	hiddenRef.current = hidden;
	const onHideRef = useRef(onHide);
	onHideRef.current = onHide;
	useEffect(() => {
		if (hidden) onHideRef.current?.();
	}, [hidden]);
	const awake = useCallback(
		(focused: boolean) => (focused || touchRef.current) && !hiddenRef.current,
		[],
	);

	// Keep the picture as big as the window allows, in whole steps while it is at least double size.
	// `--px` is one game pixel, so the text on top scales with the picture.
	useEffect(() => {
		const box = fullScreen ? padScreen.current : screen.current;
		const el = stage.current;
		if (!box || !el) return;
		const fit = () => {
			const scale = Math.min(box.clientWidth / view.width, box.clientHeight / view.height);
			const whole = scale >= 2 ? Math.floor(scale) : scale;
			el.style.width = `${view.width * whole}px`;
			el.style.height = `${view.height * whole}px`;
			el.style.setProperty('--px', String(whole));
		};
		fit();
		const observer = new ResizeObserver(fit);
		observer.observe(box);
		return () => observer.disconnect();
	}, [fullScreen, view.width, view.height]);

	return { screen, padScreen, stage, touch, portrait, fullScreen, awake };
}
