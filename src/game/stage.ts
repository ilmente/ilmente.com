// What every game window does, whichever game is in it: keep the keyboard, fit the picture,
// and leave the window on a phone held sideways. See docs/adr/0009 and docs/adr/0018.
import { type RefObject, useEffect, useRef } from 'react';
import { useWm } from '../os/os';
import { PORTRAIT_QUERY, TOUCH_QUERY, useMedia } from '../ui/media';

/** 83.4 seconds → "1:23.4". */
export const formatTime = (seconds: number): string => {
	const tenths = Math.floor(seconds * 10);
	const minutes = Math.floor(tenths / 600);
	const rest = (tenths % 600) / 10;
	return `${minutes}:${rest.toFixed(1).padStart(4, '0')}`;
};

export interface GameStage {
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
	/** The same as `touch`, readable from inside a game loop. */
	touchRef: RefObject<boolean>;
}

export function useGameStage(id: string, view: { width: number; height: number }): GameStage {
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

	// Phones: upright, ask to be turned; sideways, fill the screen with buttons on both sides.
	const touch = useMedia(TOUCH_QUERY);
	const portrait = useMedia(PORTRAIT_QUERY);
	const minimized = windowState.split('|')[2] === 'true';
	const fullScreen = touch && !portrait && !minimized;
	const touchRef = useRef(touch);
	touchRef.current = touch;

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

	return { screen, padScreen, stage, touch, portrait, fullScreen, touchRef };
}
