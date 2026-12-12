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
	const page = template.replace('<!--app-head-->', head).replace('<!--app-html-->', html);
	await mkdir(dirname(file), { recursive: true });
	await writeFile(file, page);
	console.log(`  ✓ ${url.padEnd(16)} → ${file.slice(root.length)}`);
}

console.log('Pre-rendering pages…');
const routes = entry.routes();
for (const url of routes) {
	// `/resume` → `resume.html`: served without a trailing-slash redirect by Netlify, Caddy and vite preview.
	await writePage(url, join(dist, url === '/' ? 'index.html' : `${url.slice(1)}.html`));
}
await writePage('/404', join(dist, '404.html'));

for (const [name, content] of Object.entries(entry.files())) {
	await writeFile(join(dist, name), content);
	console.log(`  ✓ ${name}`);
}

const sitemap = [
	'<?xml version="1.0" encoding="UTF-8"?>',
	'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
	...routes.map((url) => `\t<url><loc>${entry.SITE.url}${url}</loc></url>`),
	'</urlset>',
	'',
].join('\n');
await writeFile(join(dist, 'sitemap.xml'), sitemap);
await writeFile(
	join(dist, 'robots.txt'),
	`User-agent: *\nAllow: /\n\nSitemap: ${entry.SITE.url}/sitemap.xml\n`,
);

await rm(ssr, { recursive: true, force: true });
console.log(
	`Done: ${routes.length + 1} pages, ${Object.keys(entry.files()).join(', ')}, sitemap.xml, robots.txt.`,
);
