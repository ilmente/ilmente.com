// Used only at build time by scripts/prerender.ts (docs/adr/0004-static-prerendering.md).

import { createHash } from 'node:crypto';
import { StrictMode } from 'react';
import { prerender } from 'react-dom/static';
import { App } from './App';
import { favicons, shareCard } from './build/images';
import { copy, SITE } from './content/copy';
import { toJsonLd, toJsonResume, toLlmsTxt, toMarkdown } from './content/cvFormats';
import { nodes } from './os/fs';
import { resolve } from './os/router';

export { SITE };

/**
 * Extra files next to the pages: the CV for machines (docs/adr/0008), and the door icons and the
 * share card, drawn from the site's own pixel art (docs/adr/0016).
 */
/** Drawn once per build. Its address carries a hash of the picture, so chat apps that remember
 * previews by address fetch it again whenever the card changes. */
const card = shareCard();
const cardUrl = `${SITE.url}/share.png?v=${createHash('sha256').update(card).digest('hex').slice(0, 8)}`;

export const files = (): Record<string, string | Uint8Array> => ({
	'resume.json': `${JSON.stringify(toJsonResume(), null, '\t')}\n`,
	'resume.md': toMarkdown(),
	'llms.txt': toLlmsTxt(),
	...favicons(),
	'share.png': card,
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
	const description = node?.description ?? copy.share.description;
	// Shared links show the share card; the desktop itself is shared under its fuller name.
	const shareTitle = node ? title : copy.share.title;
	const isError = node?.app === 'error';
	const canonical = SITE.url + (node?.path ?? '/');
	const tags = [
		`<title>${escapeHtml(title)}</title>`,
		`<meta name="description" content="${escapeHtml(description)}" />`,
		`<meta property="og:title" content="${escapeHtml(shareTitle)}" />`,
		`<meta property="og:description" content="${escapeHtml(description)}" />`,
		`<meta property="og:type" content="website" />`,
		`<meta property="og:site_name" content="${escapeHtml(SITE.title)}" />`,
		`<meta property="og:image" content="${cardUrl}" />`,
		`<meta property="og:image:secure_url" content="${cardUrl}" />`,
		'<meta property="og:image:type" content="image/png" />',
		'<meta property="og:image:width" content="1200" />',
		'<meta property="og:image:height" content="630" />',
		`<meta property="og:image:alt" content="${escapeHtml(copy.share.alt)}" />`,
		'<meta name="twitter:card" content="summary_large_image" />',
		`<meta name="twitter:image" content="${cardUrl}" />`,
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
