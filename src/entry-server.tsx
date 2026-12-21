// Used only at build time by scripts/prerender.ts (docs/adr/0004-static-prerendering.md).

import { createHash } from 'node:crypto';
import { StrictMode } from 'react';
import { prerender } from 'react-dom/static';
import { App } from './App';
import { favicons, shareCard } from './build/images';
import { copy, SITE } from './content/copy';
import { archiveFiles, siteFiles } from './content/siteFiles';
import { pagePaths } from './os/fs';
import { resolve } from './os/router';

/** Drawn once per build. Its address carries a hash of the picture, so chat apps that remember
 * previews by address fetch it again whenever the card changes. */
const card = shareCard();
const cardUrl = `${SITE.url}/share.png?v=${createHash('sha256').update(card).digest('hex').slice(0, 8)}`;

/**
 * Extra files next to the pages: robots.txt, the sitemap, llms.txt, the archive files (docs/adr/0008),
 * and the door icons and the share card, drawn from the site's own pixel art (docs/adr/0016).
 */
export async function files(): Promise<Record<string, string | Uint8Array>> {
	const pages = pagePaths();
	const plain = await Promise.all(
		[...siteFiles, ...archiveFiles].map(
			async (file) => [file.name, await file.text(pages)] as const,
		),
	);
	return { ...Object.fromEntries(plain), ...favicons(), 'share.png': card };
}

/**
 * Every URL that gets its own HTML file (what is on C:, in Documents, in the Bin and in a game's
 * folder shares that place's page).
 */
export { pagePaths };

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
