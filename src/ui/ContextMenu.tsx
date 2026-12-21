import { type MouseEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Menu, type MenuEntry } from './Menu';
import { useDismiss } from './useDismiss';

interface Props {
	/** Where the right-click happened, in desktop pixels (see `menuPoint`). */
	x: number;
	y: number;
	items: MenuEntry[];
	label: string;
	onClose: () => void;
	/** Open upwards from the point, as from the taskbar. */
	above?: boolean;
}

/**
 * Where a right-click menu opens, in desktop pixels. From the keyboard (Shift+F10, the Menu key)
 * there is no pointer, so it opens over the element the menu belongs to.
 */
export function menuPoint(
	event: MouseEvent<HTMLElement>,
	anchor: HTMLElement | null = event.currentTarget,
): { x: number; y: number } {
	// From the desktop's own corner: the small desktop sits in the middle of the screen.
	const desktop = event.currentTarget.closest<HTMLElement>('.desktop');
	const zoom = desktop?.currentCSSZoom || 1;
	const origin = desktop?.getBoundingClientRect() ?? { left: 0, top: 0 };
	const fromKeyboard = event.clientX === 0 && event.clientY === 0;
	const box = (anchor ?? event.currentTarget).getBoundingClientRect();
	const x = fromKeyboard ? box.left : event.clientX;
	const y = fromKeyboard ? box.top : event.clientY;
	return { x: (x - origin.left) / zoom, y: (y - origin.top) / zoom };
}

/**
 * A right-click menu, kept inside the desktop's edges. It always sits on the desktop, whoever
 * opens it (a desktop icon, a file in a window, the taskbar), and gives focus back when it closes.
 */
export function ContextMenu({ x, y, items, label, onClose, above = false }: Props) {
	const ref = useRef<HTMLDivElement>(null);
	const [position, setPosition] = useState({ left: x, top: y });
	useDismiss(ref, true, onClose);

	// No browser menu on top of ours, and no desktop menu either. Stopped here, before React's
	// own listener sees it: React would pass it up through whoever opened the menu.
	useEffect(() => {
		const el = ref.current;
		const block = (event: Event) => {
			event.preventDefault();
			event.stopPropagation();
		};
		el?.addEventListener('contextmenu', block);
		return () => el?.removeEventListener('contextmenu', block);
	}, []);

	// Back to where the keyboard was, unless what the menu did put focus somewhere new. Noted at
	// the first render: by the time this component's effects run, the menu has taken focus.
	const [before] = useState(() => document.activeElement as HTMLElement | null);
	useEffect(
		() => () => {
			const now = document.activeElement;
			if (!now || now === document.body) before?.focus();
		},
		[before],
	);

	useLayoutEffect(() => {
		const el = ref.current;
		const area = el?.offsetParent as HTMLElement | null;
		if (!el || !area) return;
		const top = above ? y - el.offsetHeight : y;
		setPosition({
			left: Math.max(0, Math.min(x, area.clientWidth - el.offsetWidth)),
			top: Math.max(0, Math.min(top, area.clientHeight - el.offsetHeight)),
		});
	}, [x, y, above]);

	const host = document.querySelector<HTMLElement>('.desktop');
	if (!host) return null;
	return createPortal(
		<div ref={ref} className="context-menu panel" style={position}>
			<Menu items={items} label={label} onDone={onClose} autoFocus />
		</div>,
		host,
	);
}
