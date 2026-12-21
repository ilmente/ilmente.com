// Free fonts, bundled and served with the site (docs/adr/0007).
import '@fontsource/dejavu-sans/latin-400.css';
import '@fontsource/dejavu-sans/latin-700.css';
import '@fontsource/comic-relief/latin-400.css';
import '@fontsource/comic-relief/latin-700.css';
import './styles/index.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { normalize } from './os/router';

/**
 * A new version went live while this page was open: its files have new names, and the old ones
 * are gone, so opening something that loads on demand (a file, the game) fails. Reload once to
 * pick up the new version. Never twice within a minute, in case the file is really missing.
 */
addEventListener('vite:preloadError', (event) => {
	try {
		const last = Number(sessionStorage.getItem('reloaded-for-update') ?? 0);
		if (Date.now() - last < 60_000) return;
		sessionStorage.setItem('reloaded-for-update', String(Date.now()));
	} catch {
		return; // No storage, no way to tell a second reload from a first: let the error show.
	}
	event.preventDefault();
	location.reload();
});

const root = document.getElementById('root');
if (!root) throw new Error('No #root element. The desktop has nowhere to sit.');

const app = (
	<StrictMode>
		<App url={location.pathname + location.search} />
	</StrictMode>
);

// A page built for this address is hydrated. A page built for another one (a folder's page serving
// a file on C:, in Documents, in the Bin or in a game's folder, the 404 page) or none at all (the
// dev server) is drawn afresh.
if (root.firstElementChild && normalize(root.dataset.url ?? '') === normalize(location.pathname))
	hydrateRoot(root, app);
else {
	root.replaceChildren();
	createRoot(root).render(app);
}
