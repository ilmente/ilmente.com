// React glue: store context, URL sync and the actions components call.
// See docs/adr/0005-url-model.md and docs/adr/0006-virtual-filesystem-and-window-manager.md
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useMemo,
	useSyncExternalStore,
} from 'react';
import { type DialogCopy, SITE } from '../content/copy';
import { dialogNode, type FsNode, type IconId } from './fs';
import { resolve, splitUrl } from './router';
import { type Store, urlWindow, type WmState } from './wm';

const StoreContext = createContext<Store | null>(null);

export function OsProvider({ store, children }: { store: Store; children: ReactNode }) {
	useEffect(() => {
		const onPopState = () => {
			const node = resolve(location.pathname);
			store.dispatch(node ? { type: 'open', node, search: location.search } : { type: 'blur' });
		};
		const syncTitle = () => {
			const title = urlWindow(store.getState())?.node.title ?? SITE.title;
			if (document.title !== title) document.title = title;
		};
		syncTitle();
		addEventListener('popstate', onPopState);
		const unsubscribe = store.subscribe(syncTitle);
		return () => {
			removeEventListener('popstate', onPopState);
			unsubscribe();
		};
	}, [store]);

	return <StoreContext value={store}>{children}</StoreContext>;
}

function useStore(): Store {
	const store = useContext(StoreContext);
	if (!store) throw new Error('useStore must be used inside <OsProvider>');
	return store;
}

export function useWm<T>(select: (state: WmState) => T): T {
	const store = useStore();
	return useSyncExternalStore(
		store.subscribe,
		() => select(store.getState()),
		() => select(store.getState()),
	);
}

/** Puts the URL of the top non-dialog window into the address bar. */
function syncUrl(store: Store, mode: 'push' | 'replace') {
	const win = urlWindow(store.getState());
	const target = win ? win.node.path + win.search : '/';
	if (location.pathname + location.search === target) return;
	if (mode === 'push') history.pushState(null, '', target);
	else history.replaceState(null, '', target);
}

export function useOs() {
	const store = useStore();
	return useMemo(
		() => ({
			/** `at` places a new window instead of centring it (desktop pixels). */
			open(node: FsNode, at?: { x: number; y: number }) {
				// A shortcut to another website: a new browser tab, no window.
				if (node.kind === 'link') {
					window.open(node.path, '_blank', 'noopener,noreferrer');
					return;
				}
				// A song: the player opens, or comes forward, and plays it.
				const { pathname, search } = splitUrl(node.path);
				const player = search ? resolve(pathname) : null;
				if (player) store.dispatch({ type: 'open', node: player, search, ask: true });
				else store.dispatch(at ? { type: 'open', node, at } : { type: 'open', node });
				if (node.kind !== 'dialog') syncUrl(store, 'push');
			},
			/**
			 * Follows a link to one of the site's own addresses, as typed in the address bar: its
			 * window opens with what the address asks for (`?floor=roof`). A program already open is
			 * started again, so that it does.
			 */
			visit(url: string) {
				const { pathname, search } = splitUrl(url);
				const node = resolve(pathname);
				if (!node) return;
				if (store.getState().windows.some((win) => win.id === node.id))
					store.dispatch({ type: 'close', id: node.id });
				store.dispatch({ type: 'open', node, search });
				syncUrl(store, 'push');
			},
			/**
			 * Shows a dialog box. Pass a function for text that changes every time: when the same box
			 * is already open it just comes forward, and no new joke is used up unseen.
			 */
			alert(
				id: string,
				dialog: DialogCopy | (() => DialogCopy),
				icon?: IconId,
				at?: { x: number; y: number },
			) {
				const open = store.getState().windows.find((win) => win.id === `dialog-${id}`);
				if (open) return store.dispatch({ type: 'focus', id: open.id });
				const node = dialogNode(id, typeof dialog === 'function' ? dialog() : dialog, icon);
				store.dispatch(at ? { type: 'open', node, at } : { type: 'open', node });
			},
			focus(id: string) {
				store.dispatch({ type: 'focus', id });
				syncUrl(store, 'replace');
			},
			close(id: string) {
				store.dispatch({ type: 'close', id });
				syncUrl(store, 'replace');
			},
			/** Restart and Shut Down leave a clean desktop. */
			closeAll() {
				store.dispatch({ type: 'closeAll' });
				syncUrl(store, 'replace');
			},
			minimize(id: string) {
				store.dispatch({ type: 'minimize', id });
				syncUrl(store, 'replace');
			},
			toggleMaximize(id: string) {
				store.dispatch({ type: 'toggleMaximize', id });
			},
			move(id: string, x: number, y: number) {
				store.dispatch({ type: 'move', id, x, y });
			},
			resize(id: string, width: number, height: number) {
				store.dispatch({ type: 'resize', id, width, height });
			},
		}),
		[store],
	);
}
