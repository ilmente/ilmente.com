import { useCallback, useEffect, useRef, useState } from 'react';
import { useDismiss } from './useDismiss';

/**
 * Anything that opens on a click and closes on a click outside or on Escape:
 * the Start menu, the tray balloon (docs/adr/0013). Its button comes first in `ref`.
 */
export function usePopover<T extends HTMLElement = HTMLDivElement>() {
	const [open, setOpen] = useState(false);
	const ref = useRef<T>(null);
	const close = useCallback(() => setOpen(false), []);
	const toggle = useCallback(() => setOpen((value) => !value), []);
	useDismiss(ref, open, close);
	// Closed, it gives the keyboard back to its button, as the context menu gives it back, unless
	// what it did put focus somewhere new (a window it opened takes it from there: Window.tsx).
	useEffect(() => {
		if (!open) return;
		return () => {
			const box = ref.current;
			const button = box?.querySelector<HTMLElement>(':scope > button');
			const now = document.activeElement;
			if (!now || now === document.body || (now !== button && box?.contains(now))) button?.focus();
		};
	}, [open]);
	return { open, toggle, close, ref };
}
