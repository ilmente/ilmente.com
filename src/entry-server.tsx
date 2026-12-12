// Used only at build time by scripts/prerender.ts (docs/adr/0004-static-prerendering.md).
import { StrictMode } from 'react';
import { prerender } from 'react-dom/static';
import { App } from './App';
import { SITE } from './content/copy';
import { toJsonLd, toJsonResume, toLlmsTxt, toMarkdown } from './content/cvFormats';
import { nodes } from './os/fs';
import { resolve } from './os/router';

export { SITE };

/** Extra files next to the pages: the CV for machines (docs/adr/0008). */
export const files = (): Record<string, string> => ({
	'resume.json': `${JSON.stringify(toJsonResume(), null, '\t')}\n`,
	'resume.md': toMarkdown(),
	'llms.txt': toLlmsTxt(),
});

/** Every URL that gets its own HTML file. */
export const routes = (): string[] => [
	'/',
	...nodes.filter((node) => node.parent !== 'hidden').map((node) => node.path),
];

const entities: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;',
};
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => entities[char] ?? char);

function head(url: string): string {
	const node = resolve(url);
	const title = node?.title ?? SITE.title;
	const description = node?.description ?? SITE.description;
	const isError = node?.app === 'error';
	const canonical = SITE.url + (node?.path ?? '/');
	const tags = [
		`<title>${escapeHtml(title)}</title>`,
		`<meta name="description" content="${escapeHtml(description)}" />`,
		`<meta property="og:title" content="${escapeHtml(title)}" />`,
		`<meta property="og:description" content="${escapeHtml(description)}" />`,
		`<meta property="og:type" content="website" />`,
		`<meta name="twitter:card" content="summary" />`,
		isError
			? '<meta name="robots" content="noindex" />'
			: `<link rel="canonical" href="${canonical}" />\n<meta property="og:url" content="${canonical}" />`,
	];
	if (node?.id === 'resume') {
		// JSON in a <script> must not be able to close the tag.
		const jsonLd = JSON.stringify(toJsonLd()).replace(/</g, '\\u003c');
		tags.push(
			`<script type="application/ld+json">${jsonLd}</script>`,
			'<link rel="alternate" type="application/json" href="/resume.json" title="CV (JSON Resume)" />',
			'<link rel="alternate" type="text/markdown" href="/resume.md" title="CV (Markdown)" />',
		);
	}
	return tags.join('\n\t\t');
}

export async function render(url: string): Promise<{ html: string; head: string }> {
	const { prelude } = await prerender(
		<StrictMode>
			<App url={url} />
		</StrictMode>,
	);
	const html = await new Response(prelude).text();
	return { html, head: head(url) };
}
