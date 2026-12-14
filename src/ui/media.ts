// The one phone breakpoint, shared with the CSS @media rules (docs/adr/0013-one-design-system.md).
import { useSyncExternalStore } from 'react';

export const PHONE_QUERY = '(max-width: 640px)';
/** A finger, not a mouse: the same test as the CSS `@media (pointer: coarse)` rules. */
export const TOUCH_QUERY = '(pointer: coarse)';
/** A real mouse that can hover: only then the desktop draws its own pointer (SoftCursor). */
export const MOUSE_QUERY = '(hover: hover) and (pointer: fine)';
export const PORTRAIT_QUERY = '(orientation: portrait)';
/** The visitor's system asks for less motion: the same test as the CSS rules. */
export const STILL_QUERY = '(prefers-reduced-motion: reduce)';

export const isPhone = () => matchMedia(PHONE_QUERY).matches;
export const isTouch = () => matchMedia(TOUCH_QUERY).matches;
/** Off on the server, where there is nothing to ask. */
export const isStill = () => typeof matchMedia === 'function' && matchMedia(STILL_QUERY).matches;

/** Whether a media query matches, kept up to date (a phone turned sideways). Off on the server. */
export function useMedia(query: string): boolean {
	return useSyncExternalStore(
		(onChange) => {
			const list = matchMedia(query);
			list.addEventListener('change', onChange);
			return () => list.removeEventListener('change', onChange);
		},
		() => matchMedia(query).matches,
		() => false,
	);
}
