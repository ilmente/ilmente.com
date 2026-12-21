import { memo, type PointerEvent as ReactPointerEvent, useEffect, useRef } from 'react';
import { AppHost } from '../apps/AppHost';
import { copy } from '../content/copy';
import { useOs } from '../os/os';
import type { Win } from '../os/wm';
import { Button } from './Button';
import { Glyph, Icon } from './Icon';
import { isPhone } from './media';

const MIN_WIDTH = 240;
const MIN_HEIGHT = 140;
/** How much of the title bar must stay on screen while dragging. */
const GRIP = 48;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Follows the pointer until it is released. */
function track(event: ReactPointerEvent<HTMLElement>, onMove: (dx: number, dy: number) => void) {
	const target = event.currentTarget;
	const startX = event.clientX;
	const startY = event.clientY;
	// Pointer positions are in screen pixels; the desktop is laid out in zoomed pixels.
	const zoom = target.currentCSSZoom || 1;
	target.setPointerCapture(event.pointerId);
	const move = (e: PointerEvent) =>
		onMove((e.clientX - startX) / zoom, (e.clientY - startY) / zoom);
	const stop = () => {
		target.removeEventListener('pointermove', move);
		target.removeEventListener('pointerup', stop);
		target.removeEventListener('pointercancel', stop);
	};
	target.addEventListener('pointermove', move);
	target.addEventListener('pointerup', stop);
	target.addEventListener('pointercancel', stop);
}

/** Memoised: dragging one window re-renders that window, not every open one and its app. */
export const Window = memo(function Window({ win, focused }: { win: Win; focused: boolean }) {
	const os = useOs();
	const ref = useRef<HTMLElement>(null);
	const titleId = `window-title-${win.id}`;
	const placed = win.x !== null && win.y !== null && !win.maximized;
	/** Dialog boxes: just a close button, no resizing or maximizing. */
	const isDialog = win.node.kind === 'dialog' || win.node.app === 'error';

	const onDragStart = (event: ReactPointerEvent<HTMLElement>) => {
		const el = ref.current;
		const area = el?.parentElement;
		if (!el || !area || event.button !== 0 || win.maximized || isPhone()) return;
		if ((event.target as Element).closest('button')) return;
		const originX = el.offsetLeft;
		const originY = el.offsetTop;
		track(event, (dx, dy) => {
			os.move(
				win.id,
				clamp(originX + dx, GRIP - el.offsetWidth, area.clientWidth - GRIP),
				clamp(originY + dy, 0, area.clientHeight - GRIP / 2),
			);
		});
	};

	const onResizeStart = (event: ReactPointerEvent<HTMLElement>) => {
		const el = ref.current;
		if (!el || event.button !== 0 || isPhone()) return;
		const originWidth = el.offsetWidth;
		const originHeight = el.offsetHeight;
		// Pin the window where it is, so CSS centring does not move it while resizing.
		os.move(win.id, el.offsetLeft, el.offsetTop);
		track(event, (dx, dy) => {
			os.resize(
				win.id,
				Math.max(MIN_WIDTH, originWidth + dx),
				Math.max(MIN_HEIGHT, originHeight + dy),
			);
		});
	};

	// The window in front takes the keyboard when nothing else has it (after another window closed
	// or was minimized), so focus never drops to the page; from the desktop icon that opened it,
	// so Delete typed in the window never reaches that icon; and from the taskbar (its button, the
	// Start menu). A game focuses its own screen first.
	useEffect(() => {
		const active = document.activeElement;
		if (
			focused &&
			(!active || active === document.body || active.closest('.desktop__icons, .taskbar'))
		)
			ref.current?.focus({ preventScroll: true });
	}, [focused]);

	const classes = [
		'window panel stack',
		isDialog && 'is-dialog',
		focused && 'is-focused',
		placed && 'is-placed',
		win.maximized && 'is-maximized',
	]
		.filter(Boolean)
		.join(' ');

	return (
		<section
			ref={ref}
			className={classes}
			role="dialog"
			aria-labelledby={titleId}
			tabIndex={-1}
			hidden={win.minimized}
			onKeyDown={(event) => {
				// Escape closes a dialog box, as Cancel does.
				if (isDialog && event.key === 'Escape') {
					event.preventDefault();
					os.close(win.id);
				}
			}}
			style={{
				zIndex: win.z,
				...(win.maximized ? {} : { width: win.width, height: win.height ?? 'fit-content' }),
				...(placed ? { left: win.x ?? 0, top: win.y ?? 0 } : {}),
			}}
			onPointerDownCapture={() => {
				if (!focused) os.focus(win.id);
			}}
		>
			{/* Dragging is a pointer extra; keyboard users have the maximize and close buttons. */}
			{/* biome-ignore lint/a11y/noStaticElementInteractions: pointer-only drag handle */}
			<header
				className="window__titlebar"
				onPointerDown={onDragStart}
				onDoubleClick={(event) => {
					if ((event.target as Element).closest('button')) return;
					if (!isPhone() && !isDialog) os.toggleMaximize(win.id);
				}}
			>
				<Icon id={win.node.icon} size="small" />
				<h2 id={titleId} className="window__title truncate">
					{win.node.name}
				</h2>
				<div className="window__controls">
					{!isDialog && (
						<>
							<Button
								variant="icon"
								aria-label={copy.window.minimize}
								onClick={() => os.minimize(win.id)}
							>
								<Glyph id="minimize" />
							</Button>
							<Button
								variant="icon"
								className="window__control--maximize"
								aria-label={win.maximized ? copy.window.restore : copy.window.maximize}
								onClick={() => os.toggleMaximize(win.id)}
							>
								<Glyph id={win.maximized ? 'restore' : 'maximize'} />
							</Button>
						</>
					)}
					<Button
						variant="icon"
						className="window__control--close"
						aria-label={copy.window.close}
						onClick={() => os.close(win.id)}
					>
						<Glyph id="close" />
					</Button>
				</div>
			</header>
			<div className="window__body fill stack">
				<AppHost win={win} />
			</div>
			{!win.maximized && !isDialog && (
				<div
					className="window__resize"
					role="presentation"
					title={copy.window.resize}
					onPointerDown={onResizeStart}
				>
					<Glyph id="grip" />
				</div>
			)}
		</section>
	);
});
