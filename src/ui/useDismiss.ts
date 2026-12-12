import { type RefObject, useEffect } from 'react';

/** Calls `close` on a press outside `ref`, or on Escape, while `active` (docs/adr/0013). */
export function useDismiss(ref: RefObject<HTMLElement | null>, active: boolean, close: () => void) {
	useEffect(() => {
		if (!active) return;
		const onPointerDown = (event: PointerEvent) => {
			if (!ref.current?.contains(event.target as Node)) close();
		};
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') close();
		};
		document.addEventListener('pointerdown', onPointerDown);
		document.addEventListener('keydown', onKeyDown);
		return () => {
			document.removeEventListener('pointerdown', onPointerDown);
			document.removeEventListener('keydown', onKeyDown);
		};
	}, [ref, active, close]);
}
