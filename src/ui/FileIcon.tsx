import { Fragment, type MouseEvent, memo, type PointerEvent, useRef } from 'react';
import { type FsNode, fileName } from '../os/fs';
import { useOs } from '../os/os';
import { Icon, type IconName } from './Icon';
import { isPhone, isTouch } from './media';

/** A file name that may wrap: after `_` or `-`, before the extension, mid-word only if nothing else fits. */
function Label({ name }: { name: string }) {
	// The parts of one name never move, so their place is their key.
	const parts = name.split(/(?<=[_-])|(?=\.[^.]+$)/);
	return (
		<>
			{parts.map((part, index) => (
				<Fragment key={index}>
					{index > 0 && <wbr />}
					{part}
				</Fragment>
			))}
		</>
	);
}

/** How far the pointer must travel before a press becomes a drag, in screen pixels. */
const DRAG_THRESHOLD = 5;

interface Props {
	node: FsNode;
	selected: boolean;
	onSelect: (id: string) => void;
	variant: 'desktop' | 'folder';
	/** When set, the icon can be dragged; called with the drop point in screen pixels. */
	onDrop?: (id: string, clientX: number, clientY: number) => void;
	/** While dragging: where the pointer is, in screen pixels; `null` when the drag ends. */
	onDragOver?: (id: string, point: { x: number; y: number } | null) => void;
	/** Shows a different picture, e.g. the Bin with its lid up. */
	icon?: IconName | undefined;
	/** A shortcut to a file that lives elsewhere (links always are): the icon gets the arrow. */
	shortcut?: boolean;
}

interface Press {
	x: number;
	y: number;
	zoom: number;
	dragging: boolean;
}

/**
 * A real link, so it works without JavaScript and can be opened in a new tab.
 * Mouse: click selects, double-click opens, drag moves. Touch and keyboard: one tap or Enter opens.
 */
export const FileIcon = memo(function FileIcon({
	node,
	selected,
	onSelect,
	variant,
	onDrop,
	onDragOver,
	icon,
	shortcut = false,
}: Props) {
	const os = useOs();
	const pointerType = useRef('mouse');
	const press = useRef<Press | null>(null);
	const justDragged = useRef(false);

	const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
		if (justDragged.current) {
			justDragged.current = false;
			event.preventDefault();
			return;
		}
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		const isKeyboard = event.detail === 0;
		const touched = pointerType.current !== 'mouse' || isTouch();
		if (isKeyboard || touched) os.open(node);
		else onSelect(node.id);
	};

	const onPointerDown = (event: PointerEvent<HTMLAnchorElement>) => {
		pointerType.current = event.pointerType;
		if (!onDrop || event.button !== 0 || isPhone()) return;
		const zoom = event.currentTarget.currentCSSZoom || 1;
		press.current = { x: event.clientX, y: event.clientY, zoom, dragging: false };
	};

	const onPointerMove = (event: PointerEvent<HTMLAnchorElement>) => {
		const current = press.current;
		if (!current) return;
		const dx = event.clientX - current.x;
		const dy = event.clientY - current.y;
		const el = event.currentTarget;
		if (!current.dragging) {
			if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
			current.dragging = true;
			el.setPointerCapture(event.pointerId);
			el.dataset.dragging = '';
			onSelect(node.id);
		}
		el.style.translate = `${dx / current.zoom}px ${dy / current.zoom}px`;
		onDragOver?.(node.id, { x: event.clientX, y: event.clientY });
	};

	const endPress = (event: PointerEvent<HTMLAnchorElement>, drop: boolean) => {
		const current = press.current;
		press.current = null;
		if (!current?.dragging) return;
		const el = event.currentTarget;
		el.style.translate = '';
		delete el.dataset.dragging;
		justDragged.current = true;
		onDragOver?.(node.id, null);
		if (drop) onDrop?.(node.id, event.clientX, event.clientY);
	};

	return (
		<a
			href={node.path}
			// Shortcuts to other websites open in a new tab, also with Ctrl-click or the middle button.
			{...(node.kind === 'link' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
			className={`file-icon file-icon--${variant}`}
			data-id={node.id}
			data-selected={selected || undefined}
			draggable={false}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={(event) => endPress(event, true)}
			onPointerCancel={(event) => endPress(event, false)}
			onClick={onClick}
			onDoubleClick={() => os.open(node)}
		>
			<Icon
				id={icon ?? node.icon}
				size="large"
				selected={selected}
				shortcut={shortcut || node.kind === 'link'}
			/>
			<span className="file-icon__label">
				<Label name={fileName(node)} />
			</span>
		</a>
	);
});
