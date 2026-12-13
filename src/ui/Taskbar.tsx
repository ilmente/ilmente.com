import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { copy, OS } from '../content/copy';
import { byId, type FsNode, folderItems } from '../os/fs';
import { useOs, useWm } from '../os/os';
import { power } from '../os/power';
import { Button } from './Button';
import { ContextMenu, menuPoint } from './ContextMenu';
import { Glyph, Icon } from './Icon';
import { Menu, type MenuEntry } from './Menu';
import { usePopover } from './usePopover';

/**
 * Places and programs at the top, so the menu never looks empty; Restart and Shut Down at the
 * bottom, one click each. Files (about.txt) live on the desktop, not here.
 */
const startItems = (open: (node: FsNode) => void): MenuEntry[] => {
	const computer = byId('my-computer');
	const programs = byId('programs');
	return [
		...(computer
			? [{ label: copy.menu.myComputer, icon: computer.icon, onSelect: () => open(computer) }]
			: []),
		{
			label: copy.menu.programs,
			icon: 'folder',
			items: [
				...(programs ? folderItems(programs) : []).map((program) => ({
					label: program.name,
					icon: program.icon,
					onSelect: () => open(program),
				})),
				{
					label: copy.menu.accessories,
					icon: 'folder',
					items: [{ label: copy.menu.tapeDeck, icon: 'tape', disabled: true }],
				},
			],
		},
		'separator',
		{ label: copy.menu.restart, icon: 'restart', onSelect: () => power.restart() },
		{ label: copy.menu.shutDown, icon: 'power', onSelect: () => power.shutDown() },
	];
};

function StartMenu() {
	const os = useOs();
	const { open, toggle, close, ref } = usePopover();
	const [fromKeyboard, setFromKeyboard] = useState(false);
	return (
		<div className="taskbar__popover" ref={ref}>
			<Button
				variant="bar"
				className="start__button"
				aria-expanded={open}
				aria-controls="start-menu"
				onClick={(event) => {
					setFromKeyboard(event.detail === 0);
					toggle();
				}}
			>
				<Icon id="logo" size="small" />
				{copy.start}
			</Button>
			<nav
				id="start-menu"
				className="start-menu panel"
				aria-label={copy.startMenuLabel}
				hidden={!open}
			>
				<div className="start-menu__band" aria-hidden="true">
					<span>
						{OS.name} <b>{OS.version}</b>
					</span>
				</div>
				{open && (
					<Menu
						items={startItems((node) => os.open(node))}
						label={copy.startMenuLabel}
						onDone={close}
						autoFocus={fromKeyboard}
					/>
				)}
			</nav>
		</div>
	);
}

function TrayApp() {
	const { open, toggle, close, ref } = usePopover();
	return (
		<div className="taskbar__popover" ref={ref}>
			<Button
				variant="flat"
				className="tray__app"
				aria-expanded={open}
				aria-controls="tray-balloon"
				onClick={toggle}
			>
				{copy.tray.label}
			</Button>
			<div id="tray-balloon" className="balloon flow" role="status" hidden={!open}>
				<div className="balloon__head">
					{copy.tray.label}
					<Button variant="icon" aria-label={copy.tray.close} onClick={close}>
						<Glyph id="close" />
					</Button>
				</div>
				{copy.tray.lines.map((line) => (
					<p key={line}>{line}</p>
				))}
			</div>
		</div>
	);
}

function Clock() {
	// Rendered only in the browser: the pre-built HTML cannot know the visitor's time.
	const [now, setNow] = useState<Date | null>(null);
	useEffect(() => {
		setNow(new Date());
		const timer = setInterval(() => setNow(new Date()), 15_000);
		return () => clearInterval(timer);
	}, []);
	return (
		<time className="tray__clock" dateTime={now?.toISOString()}>
			{now?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
		</time>
	);
}

export function Taskbar() {
	const os = useOs();
	const windows = useWm((state) => state.windows);
	const focus = useWm((state) => state.focus);
	const bar = useRef<HTMLElement>(null);
	const [menu, setMenu] = useState<{ x: number; y: number; id: string; name: string } | null>(null);

	/** Right-click a running program: Close, the same as its window's ×. */
	const onTaskMenu = (event: MouseEvent<HTMLElement>, id: string, name: string) => {
		event.preventDefault();
		setMenu({ ...menuPoint(event), id, name });
	};

	return (
		<section ref={bar} className="taskbar" aria-label={copy.taskbarLabel}>
			<StartMenu />
			<ul className="taskbar__tasks">
				{windows.map((win) => (
					<li key={win.id}>
						<Button
							variant="bar"
							className="task"
							aria-pressed={win.id === focus}
							onClick={() => (win.id === focus ? os.minimize(win.id) : os.focus(win.id))}
							onContextMenu={(event) => onTaskMenu(event, win.id, win.node.name)}
						>
							<Icon id={win.node.icon} size="small" />
							<span className="task__label truncate">{win.node.name}</span>
						</Button>
					</li>
				))}
			</ul>
			<div className="tray status">
				<TrayApp />
				<Clock />
			</div>
			{menu && (
				<ContextMenu
					x={menu.x}
					y={menu.y}
					above
					items={[{ label: copy.window.close, glyph: 'close', onSelect: () => os.close(menu.id) }]}
					label={menu.name}
					onClose={() => setMenu(null)}
				/>
			)}
		</section>
	);
}
