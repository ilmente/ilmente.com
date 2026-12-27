// Writes one HTML file per URL, plus the sitemap and robots.txt.
// Runs directly on Node 26, no build step (docs/adr/0003-toolchain.md, 0004-static-prerendering.md).
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

type ServerEntry = typeof import('../src/entry-server.tsx');

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const ssr = join(root, 'dist-ssr');

const template = await readFile(join(dist, 'index.html'), 'utf8');
const entry: ServerEntry = await import(pathToFileURL(join(ssr, 'entry-server.js')).href);

async function writePage(url: string, file: string) {
	const { html, head } = await entry.render(url);
	// The root remembers which address it was built for: a page served for another address (a
	// folder's page for a file on C:, in Documents, in the Bin, in Music or in a game's folder, the 404 page)
	// is drawn afresh instead of hydrated.
	const page = template
		.replace('<!--app-head-->', head)
		.replace('<div id="root">', `<div id="root" data-url="${url}">`)
		.replace('<!--app-html-->', html);
	await mkdir(dirname(file), { recursive: true });
	await writeFile(file, page);
	console.log(`  ✓ ${url.padEnd(16)} → ${file.slice(root.length)}`);
}

console.log('Pre-rendering pages…');
const routes = entry.pagePaths();
for (const url of routes) {
	// `/hello` → `hello.html`: served without a trailing-slash redirect by Netlify, Caddy and vite preview.
	await writePage(url, join(dist, url === '/' ? 'index.html' : `${url.slice(1)}.html`));
}
await writePage('/404', join(dist, '404.html'));

// The plain files next to the pages: robots.txt, the sitemap, llms.txt, icons, the share card, the archive.
const files = await entry.files();
for (const [name, content] of Object.entries(files)) {
	await writeFile(join(dist, name), content);
	console.log(`  ✓ ${name}`);
}

await rm(ssr, { recursive: true, force: true });
console.log(`Done: ${routes.length + 1} pages, ${Object.keys(files).join(', ')}.`);
