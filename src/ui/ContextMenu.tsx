import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Menu, type MenuEntry } from './Menu';
import { useDismiss } from './useDismiss';

interface Props {
	/** Where the right-click happened, in desktop pixels. */
	x: number;
	y: number;
	items: MenuEntry[];
	label: string;
	onClose: () => void;
}

/** A right-click menu, kept inside the desktop's edges. */
export function ContextMenu({ x, y, items, label, onClose }: Props) {
	const ref = useRef<HTMLDivElement>(null);
	const [position, setPosition] = useState({ left: x, top: y });
	useDismiss(ref, true, onClose);

	// No browser menu on top of ours.
	useEffect(() => {
		const el = ref.current;
		const block = (event: Event) => event.preventDefault();
		el?.addEventListener('contextmenu', block);
		return () => el?.removeEventListener('contextmenu', block);
	}, []);

	useLayoutEffect(() => {
		const el = ref.current;
		const area = el?.offsetParent as HTMLElement | null;
		if (!el || !area) return;
		setPosition({
			left: Math.max(0, Math.min(x, area.clientWidth - el.offsetWidth)),
			top: Math.max(0, Math.min(y, area.clientHeight - el.offsetHeight)),
		});
	}, [x, y]);

	return (
		<div ref={ref} className="context-menu panel" style={position}>
			<Menu items={items} label={label} onDone={onClose} autoFocus />
		</div>
	);
}
