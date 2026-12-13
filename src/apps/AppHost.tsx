import { type ComponentType, type LazyExoticComponent, lazy, Suspense, useState } from 'react';
import { copy } from '../content/copy';
import { type ContentProps, childrenOf, type FsNode, type Location } from '../os/fs';
import { useOs } from '../os/os';
import type { Win } from '../os/wm';
import { Button } from '../ui/Button';
import { FileIcon } from '../ui/FileIcon';
import { Icon } from '../ui/Icon';
import { Welcome } from './Welcome';

const lazyContent = new Map<string, LazyExoticComponent<ComponentType<ContentProps>>>();

function Content({ node, search }: ContentProps) {
	if (!node.content) return null;
	let Component = lazyContent.get(node.id);
	if (!Component) {
		Component = lazy(node.content);
		lazyContent.set(node.id, Component);
	}
	return (
		<Suspense fallback={<p className="empty">{copy.loading}</p>}>
			<Component node={node} search={search} />
		</Suspense>
	);
}

function Notepad({ win }: { win: Win }) {
	return (
		<div className="notepad field fill flow selectable">
			<Content node={win.node} search={win.search} />
		</div>
	);
}

function DocViewer({ win }: { win: Win }) {
	return (
		<div className="docviewer fill stack">
			<div className="docviewer__toolbar" role="toolbar" aria-label={win.node.name}>
				<Button variant="text" onClick={() => window.print()}>
					{copy.print}
				</Button>
			</div>
			<div className="docviewer__desk field field--desk fill">
				<article className="paper flow selectable">
					<Content node={win.node} search={win.search} />
				</article>
			</div>
		</div>
	);
}

const folders: readonly Location[] = ['my-computer', 'bin'];
const isFolder = (id: string): id is Location => folders.some((folder) => folder === id);

function Explorer({ win }: { win: Win }) {
	const [selected, setSelected] = useState<string | null>(null);
	const items: FsNode[] = isFolder(win.node.id) ? childrenOf(win.node.id) : [];
	return (
		<div className="explorer fill stack">
			<div className="explorer__view field fill">
				{items.length > 0 ? (
					<ul className="explorer__items">
						{items.map((node) => (
							<li key={node.id}>
								<FileIcon
									node={node}
									variant="folder"
									selected={selected === node.id}
									onSelect={setSelected}
								/>
							</li>
						))}
					</ul>
				) : (
					<p className="empty">{win.node.id === 'bin' ? copy.emptyBin : copy.emptyFolder}</p>
				)}
			</div>
			<p className="explorer__status status">{copy.objects(items.length)}</p>
		</div>
	);
}

function Game({ win }: { win: Win }) {
	return (
		<div className="game fill stack">
			<Content node={win.node} search={win.search} />
		</div>
	);
}

function ErrorDialog({ win }: { win: Win }) {
	const os = useOs();
	const dialog = win.node.dialog ?? copy.notFound;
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
				<Button variant="text" onClick={() => os.close(win.id)} autoFocus>
					{dialog.ok}
				</Button>
			</div>
		</div>
	);
}

export function AppHost({ win }: { win: Win }) {
	switch (win.node.app) {
		case 'notepad':
			return <Notepad win={win} />;
		case 'docviewer':
			return <DocViewer win={win} />;
		case 'explorer':
			return <Explorer win={win} />;
		case 'game':
			return <Game win={win} />;
		case 'welcome':
			return <Welcome win={win} />;
		case 'error':
			return <ErrorDialog win={win} />;
	}
}
