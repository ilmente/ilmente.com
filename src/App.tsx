import { useState } from 'react';
import { OsProvider } from './os/os';
import { resolve, splitUrl } from './os/router';
import { createStore } from './os/wm';
import { Desktop } from './ui/Desktop';

/** The same initial state on the server and in the browser, so hydration matches. */
export function createInitialStore(url: string) {
	const { pathname, search } = splitUrl(url);
	const store = createStore();
	const node = resolve(pathname);
	if (node) store.dispatch({ type: 'open', node, search });
	return store;
}

export function App({ url }: { url: string }) {
	const [store] = useState(() => createInitialStore(url));
	return (
		<OsProvider store={store}>
			<Desktop />
		</OsProvider>
	);
}
