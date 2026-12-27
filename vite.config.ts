/// <reference types="vitest/config" />
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { songsPlugin } from './src/build/songs.ts';

/** The folders whose files have no page of their own, and share the folder's (docs/adr/0017, 0020). */
const SHARED_PAGES = ['c', 'documents', 'bin', 'music', 'programs'];

/**
 * `npm run preview` serves dist/ the way the real host does (static/_redirects): a file under one
 * of the folders whose files share its page gets that page, and unknown pages get 404.html with a
 * 404 status, instead of Vite's single-page fallback to index.html.
 */
function staticNotFound(): Plugin {
	return {
		name: 'static-not-found',
		configurePreviewServer(server) {
			const dist = resolve(server.config.root, server.config.build.outDir);
			const isFile = (path: string) => {
				const full = join(dist, path);
				return full.startsWith(dist) && existsSync(full) && statSync(full).isFile();
			};
			server.middlewares.use((req, res, next) => {
				const path = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
				const wantsPage = req.method === 'GET' && req.headers.accept?.includes('text/html');
				if (!wantsPage || path === '/' || isFile(path) || isFile(`${path}.html`)) return next();
				const folder = SHARED_PAGES.find((top) => path.startsWith(`/${top}/`));
				if (folder) {
					res.setHeader('Content-Type', 'text/html; charset=utf-8');
					res.end(readFileSync(join(dist, `${folder}.html`)));
					return;
				}
				res.statusCode = 404;
				res.setHeader('Content-Type', 'text/html; charset=utf-8');
				res.end(readFileSync(join(dist, '404.html')));
			});
		},
	};
}

// See docs/adr/0003-toolchain.md and docs/adr/0004-static-prerendering.md
export default defineConfig({
	plugins: [react(), staticNotFound(), songsPlugin(resolve(import.meta.dirname, 'static/music'))],
	publicDir: 'static',
	server: { port: 5173 },
	preview: { port: 4173 },
	build: {
		outDir: 'dist',
		target: 'es2024',
	},
	test: {
		include: ['src/**/*.test.ts'],
	},
});
