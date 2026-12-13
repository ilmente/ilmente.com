// Free fonts, bundled and served with the site (docs/adr/0007).
import '@fontsource/dejavu-sans/latin-400.css';
import '@fontsource/dejavu-sans/latin-700.css';
import '@fontsource/comic-relief/latin-400.css';
import '@fontsource/comic-relief/latin-700.css';
import '@fontsource/tinos/latin-400.css';
import '@fontsource/tinos/latin-700.css';
import '@fontsource/tinos/latin-400-italic.css';
import './styles/index.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';

const root = document.getElementById('root');
if (!root) throw new Error('No #root element. The desktop has nowhere to sit.');

const app = (
	<StrictMode>
		<App url={location.pathname + location.search} />
	</StrictMode>
);

// Pre-rendered pages are hydrated; the dev server starts from an empty root.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
