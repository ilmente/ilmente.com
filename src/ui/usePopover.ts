import { useCallback, useRef, useState } from 'react';
import { useDismiss } from './useDismiss';

/**
 * Anything that opens on a click and closes on a click outside or on Escape:
 * the Start menu, the tray balloon (docs/adr/0013).
 */
export function usePopover<T extends HTMLElement = HTMLDivElement>() {
	const [open, setOpen] = useState(false);
	const ref = useRef<T>(null);
	const close = useCallback(() => setOpen(false), []);
	const toggle = useCallback(() => setOpen((value) => !value), []);
	useDismiss(ref, open, close);
	return { open, toggle, close, ref };
}
