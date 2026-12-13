import {
	type CSSProperties,
	type MouseEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { copy, type DialogCopy, SITE } from '../content/copy';
import { byId, childrenOf, dialogNode, type FsNode, welcomeNode } from '../os/fs';
import { useOs, useWm } from '../os/os';
import { power, usePower } from '../os/power';
import { wantsWelcome } from '../os/welcome';
import { ContextMenu } from './ContextMenu';
import { gradients } from './dither';
import { FileIcon } from './FileIcon';
import {
	arrange,
	cellAt,
	cellPosition,
	GRID,
	gridSize,
	type Layout,
	loadLayout,
	moveIcon,
	occupant,
	saveLayout,
} from './iconLayout';
import type { MenuEntry } from './Menu';
import { isPhone } from './media';
import { POWER_MS, PowerScreen } from './PowerScreen';
import { SoftCursor } from './SoftCursor';
import { Taskbar } from './Taskbar';
import { Window } from './Window';

const icons = childrenOf('desktop');
const ids = icons.map((node) => node.id);

/** The grid's size comes from one place (iconLayout.ts) and reaches the CSS from here. */
const gridStyle = {
	'--cell-width': `${GRID.width}px`,
	'--cell-height': `${GRID.height}px`,
	'--cell-gap': `${GRID.gap}px`,
	'--cell-pad-x': `${GRID.padX}px`,
	'--cell-pad-y': `${GRID.padY}px`,
} as CSSProperties;

const kindOf = (node: FsNode) =>
	node.kind === 'folder' ? 'Folder' : node.kind === 'link' ? 'Internet shortcut' : 'Text document';

const byName = () => [...icons].sort((a, b) => a.name.localeCompare(b.name)).map((n) => n.id);
const byType = () =>
	[...icons]
		.sort((a, b) => kindOf(a).localeCompare(kindOf(b)) || a.name.localeCompare(b.name))
		.map((n) => n.id);

/**
 * Icons sit on a grid of cells. The pre-built page uses the plain CSS grid; once the browser
 * knows the screen size, icons move to their remembered cells and can be dragged around.
 * Phones keep the home-screen grid.
 */
function useIconLayout(surface: React.RefObject<HTMLElement | null>) {
	const [grid, setGrid] = useState<{ cols: number; rows: number } | null>(null);
	const [saved, setSaved] = useState<Layout>({});

	useEffect(() => {
		setSaved(loadLayout());
		const el = surface.current;
		if (!el) return;
		const measure = () => setGrid(isPhone() ? null : gridSize(el.clientWidth, el.clientHeight));
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(el);
		return () => observer.disconnect();
	}, [surface]);

	const layout = useMemo(
		() => (grid ? arrange(ids, saved, grid.cols, grid.rows) : null),
		[grid, saved],
	);

	const store = useCallback((next: Layout) => {
		setSaved(next);
		saveLayout(next);
	}, []);

	/** The icon under a screen point, and the cell there. */
	const hit = useCallback(
		(clientX: number, clientY: number) => {
			const el = surface.current;
			if (!el || !grid || !layout) return null;
			const rect = el.getBoundingClientRect();
			const zoom = el.currentCSSZoom || 1;
			const cell = cellAt(
				(clientX - rect.left) / zoom,
				(clientY - rect.top) / zoom,
				grid.cols,
				grid.rows,
			);
			return { cell, target: occupant(layout, cell) };
		},
		[surface, grid, layout],
	);

	/** Puts icons in this order, or back to the default when `null`. */
	const rearrange = useCallback(
		(order: string[] | null) => {
			if (!grid) return;
			store(order ? arrange(order, {}, grid.cols, grid.rows) : {});
		},
		[grid, store],
	);

	return { layout, hit, store, rearrange };
}

/** The LinkedIn storm's rhythm: a pause after the first error, then faster and faster. */
const STORM = { firstDelay: 900, startDelay: 280, minDelay: 70, speedUp: 0.8, step: 28 } as const;

/**
 * Opens the LinkedIn dialogs one after another, stacked diagonally across the screen and wrapping
 * around, like the error cascades of old. One storm at a time.
 */
function useLinkedinStorm(surface: React.RefObject<HTMLElement | null>) {
	const os = useOs();
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const running = useRef(false);
	const storms = useRef(0);

	// Shutting down, restarting or crashing ends the storm: no errors pop up on a switched-off machine.
	const mode = usePower().mode;
	useEffect(() => {
		if (mode !== 'on') {
			clearTimeout(timer.current);
			running.current = false;
		}
	}, [mode]);
	useEffect(() => () => clearTimeout(timer.current), []);

	return useCallback(() => {
		if (running.current) return;
		running.current = true;
		storms.current += 1;
		const storm = storms.current;
		const el = surface.current;
		const span = {
			x: Math.max(1, (el?.clientWidth ?? 800) - 480),
			y: Math.max(1, (el?.clientHeight ?? 600) - 240),
		};
		let index = 0;
		let delay: number = STORM.startDelay;
		const spawn = () => {
			const dialog = copy.linkedinStorm[index];
			if (!dialog) {
				running.current = false;
				return;
			}
			const offset = index * STORM.step;
			os.open(dialogNode(`linkedin-${storm}-${index}`, dialog), {
				x: 24 + (offset % span.x),
				y: 16 + (offset % span.y),
			});
			const wait = index === 0 ? STORM.firstDelay : delay;
			delay = Math.max(STORM.minDelay, delay * STORM.speedUp);
			index += 1;
			timer.current = setTimeout(spawn, wait);
		};
		spawn();
	}, [os, surface]);
}

export function Desktop() {
	const os = useOs();
	const windows = useWm((state) => state.windows);
	const focus = useWm((state) => state.focus);
	const state = usePower();
	const [selected, setSelected] = useState<string | null>(null);
	const [dropTarget, setDropTarget] = useState<string | null>(null);
	const [menu, setMenu] = useState<{ x: number; y: number; icon: FsNode | undefined } | null>(null);
	const [refreshing, setRefreshing] = useState(false);
	const surface = useRef<HTMLElement>(null);
	const { layout, hit, store, rearrange } = useIconLayout(surface);
	const storm = useLinkedinStorm(surface);

	// Still switched off from the last visit?
	useEffect(() => power.restore(), []);

	// Landing on the bare desktop: say hello (docs/adr/0015). A link to a file opens just that file.
	const landedOnFile = useRef(windows.length > 0);
	useEffect(() => {
		if (wantsWelcome(landedOnFile.current)) os.open(welcomeNode);
	}, [os]);

	// Restart and Shut Down come back to a clean desktop (the screen hides the closing).
	// A page that loads already off keeps its window, so a link to a file still opens it on power-up.
	const previousMode = useRef(state.mode);
	useEffect(() => {
		const before = previousMode.current;
		previousMode.current = state.mode;
		if (state.mode === 'off' && before === 'shutting-down') os.closeAll();
		// Like any OS, it greets you again after starting up.
		if (
			state.mode === 'on' &&
			(before === 'booting' || before === 'restarting') &&
			wantsWelcome(false)
		)
			os.open(welcomeNode);
		// Restart fades in over the desktop: close the windows once the screen is black.
		if (state.mode !== 'restarting') return;
		const timer = setTimeout(os.closeAll, POWER_MS.fade);
		return () => clearTimeout(timer);
	}, [state.mode, os]);

	const alert = useCallback(
		(id: string, dialog: DialogCopy, icon?: FsNode['icon']) =>
			os.open(dialogNode(id, dialog, icon)),
		[os],
	);

	/** Nothing can be deleted. My Computer takes the whole machine down; LinkedIn fights back. */
	const remove = useCallback(
		(node: FsNode) => {
			if (node.id === 'my-computer') {
				return power.crash('0E : DELETED_COMPUTER_FROM_INSIDE_COMPUTER', node.name);
			}
			if (node.id === 'linkedin') return storm();
			const dialogs: Record<string, DialogCopy> = copy.cannotDelete;
			alert(`delete-${node.id}`, dialogs[node.id] ?? copy.cannotDelete.other);
		},
		[alert, storm],
	);

	const onDragOver = useCallback(
		(id: string, point: { x: number; y: number } | null) => {
			const target = point ? hit(point.x, point.y)?.target : undefined;
			setDropTarget(target === 'bin' && id !== 'bin' ? 'bin' : null);
		},
		[hit],
	);

	const onDrop = useCallback(
		(id: string, clientX: number, clientY: number) => {
			setDropTarget(null);
			const found = hit(clientX, clientY);
			const node = byId(id);
			if (!found || !layout || !node) return;
			if (found.target === 'bin' && id !== 'bin') return remove(node);
			store(moveIcon(layout, id, found.cell));
		},
		[hit, layout, store, remove],
	);

	// Delete or Backspace on a selected or focused desktop icon.
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== 'Delete' && event.key !== 'Backspace') return;
			// Typing or playing inside a window never deletes the icon still selected behind it.
			if ((document.activeElement as HTMLElement | null)?.closest('.window')) return;
			const focused = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>(
				'.file-icon--desktop',
			)?.dataset.id;
			const node = byId(focused ?? selected ?? '');
			if (node?.parent !== 'desktop') return;
			event.preventDefault();
			remove(node);
		};
		addEventListener('keydown', onKeyDown);
		return () => removeEventListener('keydown', onKeyDown);
	}, [selected, remove]);

	const onContextMenu = (event: MouseEvent<HTMLElement>) => {
		const target = event.target as Element;
		if (target.closest('.window')) return; // inside windows, the browser's own menu
		event.preventDefault();
		const zoom = surface.current?.currentCSSZoom || 1;
		const id = target.closest<HTMLElement>('.file-icon--desktop')?.dataset.id;
		const icon = id ? byId(id) : undefined;
		if (icon) setSelected(icon.id);
		setMenu({ x: event.clientX / zoom, y: event.clientY / zoom, icon });
	};

	const refresh = () => {
		setRefreshing(true);
		setTimeout(() => setRefreshing(false), 200);
	};

	const menuItems = (icon?: FsNode): MenuEntry[] =>
		icon
			? [
					{ label: copy.menu.open, icon: icon.icon, onSelect: () => os.open(icon) },
					'separator',
					{ label: copy.menu.delete, icon: 'bin', onSelect: () => remove(icon) },
					{ label: copy.menu.rename, icon: 'pencil', disabled: true },
					'separator',
					{
						label: copy.menu.properties,
						icon: 'properties',
						onSelect: () =>
							alert(
								`properties-${icon.id}`,
								copy.fileProperties(icon.name, kindOf(icon)),
								icon.icon,
							),
					},
				]
			: [
					{
						label: copy.menu.arrange,
						icon: 'arrange',
						items: [
							{ label: copy.menu.byName, icon: 'text', onSelect: () => rearrange(byName()) },
							{ label: copy.menu.byType, icon: 'folder', onSelect: () => rearrange(byType()) },
							'separator',
							{ label: copy.menu.factory, icon: 'restart', onSelect: () => rearrange(null) },
						],
					},
					{ label: copy.menu.refresh, icon: 'restart', onSelect: refresh },
					'separator',
					{
						label: copy.menu.new,
						icon: 'text',
						items: [
							{ label: copy.menu.newFolder, icon: 'folder', disabled: true },
							{ label: copy.menu.newShortcut, icon: 'shortcut', disabled: true },
						],
					},
					'separator',
					{
						label: copy.menu.properties,
						icon: 'properties',
						onSelect: () => alert('display-properties', copy.displayProperties, 'computer'),
					},
				];

	return (
		<div className="desktop" style={gradients}>
			<main
				ref={surface}
				className="desktop__surface"
				aria-label={copy.desktopLabel}
				onPointerDown={(event) => {
					if (!(event.target as Element).closest('.file-icon, .window')) setSelected(null);
				}}
				onContextMenu={onContextMenu}
			>
				<h1 className="visually-hidden">{SITE.title}</h1>
				<ul
					className={`desktop__icons${layout ? ' is-free' : ''}${refreshing ? ' is-refreshing' : ''}`}
					style={gridStyle}
				>
					{icons.map((node) => {
						const cell = layout?.[node.id];
						const isTarget = dropTarget === node.id;
						return (
							<li
								key={node.id}
								className="desktop__slot"
								style={cell ? cellPosition(cell) : undefined}
							>
								<FileIcon
									node={node}
									variant="desktop"
									selected={selected === node.id || isTarget}
									icon={isTarget ? 'bin-open' : undefined}
									onSelect={setSelected}
									onDrop={onDrop}
									onDragOver={onDragOver}
								/>
							</li>
						);
					})}
				</ul>
				{windows.map((win) => (
					<Window key={win.id} win={win} focused={win.id === focus} />
				))}
			</main>
			<Taskbar />
			{menu && (
				<ContextMenu
					x={menu.x}
					y={menu.y}
					items={menuItems(menu.icon)}
					label={menu.icon ? menu.icon.name : copy.desktopMenuLabel}
					onClose={() => setMenu(null)}
				/>
			)}
			<PowerScreen state={state} />
			<SoftCursor />
		</div>
	);
}
