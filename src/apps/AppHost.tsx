import {
	type ComponentType,
	type LazyExoticComponent,
	lazy,
	type MouseEvent,
	Suspense,
	useMemo,
	useState,
} from 'react';
import { copy, type DialogCopy } from '../content/copy';
import { type ContentProps, type FsNode, folderItems } from '../os/fs';
import { useOs } from '../os/os';
import type { Win } from '../os/wm';
import { Button } from '../ui/Button';
import { ContextMenu, menuPoint } from '../ui/ContextMenu';
import { FileIcon } from '../ui/FileIcon';
import { fileMenu, restoreEntry } from '../ui/fileMenu';
import { Icon } from '../ui/Icon';
import { Welcome } from './Welcome';

const lazyContent = new Map<string, LazyExoticComponent<ComponentType<ContentProps>>>();

function Content({ win: { node, search, asked } }: { win: Win }) {
	if (!node.content) return null;
	let Component = lazyContent.get(node.id);
	if (!Component) {
		Component = lazy(node.content);
		lazyContent.set(node.id, Component);
	}
	return (
		<Suspense fallback={<p className="empty">{copy.loading}</p>}>
			<Component node={node} search={search} asked={asked} />
		</Suspense>
	);
}

function Notepad({ win }: { win: Win }) {
	return (
		<div className="notepad field fill flow selectable">
			<Content win={win} />
		</div>
	);
}

function Explorer({ win }: { win: Win }) {
	const os = useOs();
	const [selected, setSelected] = useState<string | null>(null);
	const [menu, setMenu] = useState<{ x: number; y: number; node: FsNode } | null>(null);
	const items = useMemo(
		() => (win.node.kind === 'folder' ? folderItems(win.node) : []),
		[win.node],
	);
	// Only the Bin's files have a menu of ours (Restore); elsewhere, the browser's own.
	const onContextMenu = (event: MouseEvent<HTMLElement>, node: FsNode) => {
		if (win.node.id !== 'bin') return;
		event.preventDefault();
		setSelected(node.id);
		setMenu({ ...menuPoint(event), node });
	};
	return (
		<div className="explorer fill stack">
			<div className="explorer__view field fill">
				{items.length > 0 ? (
					<ul className="explorer__items">
						{items.map((node) => (
							<li key={node.id} onContextMenu={(event) => onContextMenu(event, node)}>
								<FileIcon
									node={node}
									variant="folder"
									shortcut={node.parent !== win.node.id}
									selected={selected === node.id}
									onSelect={setSelected}
								/>
							</li>
						))}
					</ul>
				) : (
					<p className="empty">{win.node.id === 'bin' ? copy.binIsEmpty : copy.emptyFolder}</p>
				)}
			</div>
			<p className="status">{copy.objects(items.length)}</p>
			{menu && (
				<ContextMenu
					x={menu.x}
					y={menu.y}
					items={fileMenu(menu.node, os, { extra: [restoreEntry(menu.node, os)] })}
					label={menu.node.name}
					onClose={() => setMenu(null)}
				/>
			)}
		</div>
	);
}

function Game({ win }: { win: Win }) {
	return (
		<div className="game fill stack">
			<Content win={win} />
		</div>
	);
}

function ErrorDialog({ win }: { win: Win }) {
	const os = useOs();
	const dialog: DialogCopy = win.node.dialog ?? copy.notFound;
	return (
		<div className="dialog stack">
			<div className="dialog__message">
				<Icon id={win.node.icon} size="large" />
				<div className="flow">
					<p>
						<strong>{dialog.title}</strong>
					</p>
					{dialog.lines.map((line) => (
						<p key={line}>{line}</p>
					))}
				</div>
			</div>
			<div className="dialog__buttons">
				{dialog.downloads?.map((download) => (
					<Button
						key={download.href}
						variant="text"
						onClick={() => window.location.assign(download.href)}
					>
						{download.label}
					</Button>
				))}
				<Button
					variant="text"
					onClick={() => {
						os.close(win.id);
						const base = win.id.replace(/^dialog-/, '');
						if (dialog.next) os.alert(`${base}-next`, dialog.next, win.node.icon);
					}}
					autoFocus
				>
					{dialog.ok}
				</Button>
				{dialog.cancel && (
					<Button variant="text" onClick={() => os.close(win.id)}>
						{dialog.cancel}
					</Button>
				)}
			</div>
		</div>
	);
}

export function AppHost({ win }: { win: Win }) {
	switch (win.node.app) {
		case 'notepad':
			return <Notepad win={win} />;
		case 'explorer':
			return <Explorer win={win} />;
		case 'game':
			return <Game win={win} />;
		case 'player':
			return <Content win={win} />;
		case 'welcome':
			return <Welcome win={win} />;
		case 'error':
			return <ErrorDialog win={win} />;
		case 'link':
			return null; // links never open a window (useOs().open)
	}
}
