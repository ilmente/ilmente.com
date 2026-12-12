import { useEffect, useRef, useState } from 'react';
import { glyphs } from './icons';
import { Pixels } from './pixels';

/** Each pixel of the 11×16 arrow is drawn as a 3×3 block, before the desktop zoom. */
const SCALE = 3;

/** Only for a real mouse or trackpad; touch screens have no pointer to draw. */
const FINE_POINTER = '(hover: hover) and (pointer: fine)';
/** Where the system cursor stays (see ui.css): selectable text and resize corners. */
const NATIVE_CURSOR = '.notepad, .paper, .window__resize';

/**
 * A pixel-art mouse pointer drawn by the page (docs/adr/0007). Browsers drop custom CSS cursors
 * bigger than 32px near the window's edge (the taskbar), so the chunky one is drawn instead.
 * It lives inside the zoomed desktop, so it grows with the screen like everything else.
 */
export function SoftCursor() {
	const ref = useRef<HTMLDivElement>(null);
	const [enabled, setEnabled] = useState(false);

	useEffect(() => {
		const media = matchMedia(FINE_POINTER);
		const update = () => setEnabled(media.matches);
		update();
		media.addEventListener('change', update);
		return () => media.removeEventListener('change', update);
	}, []);

	useEffect(() => {
		const el = ref.current;
		if (!enabled || !el) return;
		const root = document.documentElement;
		root.classList.add('has-soft-cursor');

		const move = (event: PointerEvent) => {
			if (event.pointerType === 'touch') {
				el.hidden = true;
				return;
			}
			// Read the desktop's zoom: a hidden element always reports 1.
			const zoom = el.parentElement?.currentCSSZoom || 1;
			el.style.transform = `translate(${event.clientX / zoom}px, ${event.clientY / zoom}px)`;
			el.hidden = Boolean((event.target as Element | null)?.closest?.(NATIVE_CURSOR));
		};
		const hide = () => {
			el.hidden = true;
		};

		addEventListener('pointermove', move, { passive: true });
		addEventListener('pointerdown', move, { passive: true });
		root.addEventListener('pointerleave', hide);
		addEventListener('blur', hide);
		return () => {
			root.classList.remove('has-soft-cursor');
			removeEventListener('pointermove', move);
			removeEventListener('pointerdown', move);
			root.removeEventListener('pointerleave', hide);
			removeEventListener('blur', hide);
		};
	}, [enabled]);

	if (!enabled) return null;
	return (
		<div ref={ref} className="soft-cursor" aria-hidden="true" hidden>
			<Pixels rows={glyphs.arrow} size={(glyphs.arrow[0]?.length ?? 11) * SCALE} />
		</div>
	);
}
