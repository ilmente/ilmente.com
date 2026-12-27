// The plain files the site serves next to its pages, for machines: written once here, used by the
// build (which saves them) and by Documents in My Computer (which shows them in Notepad).
// docs/adr/0017
import { copy, OS, SITE } from './copy';

export interface SiteFile {
	name: string;
	/** One line for the file's page, and for people wondering what it is. */
	about: string;
	/** The file's text, given every page's address. */
	text: (pages: readonly string[]) => Promise<string>;
}

const robotsTxt = (): string => `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`;

const sitemapXml = (paths: readonly string[]): string =>
	[
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...paths.map((path) => `\t<url><loc>${SITE.url}${path}</loc></url>`),
		'</urlset>',
		'',
	].join('\n');

/** https://llmstxt.org: what the site is, for AI assistants. */
const llmsTxt = (): string =>
	[
		`# ${SITE.title}`,
		'',
		`> Personal website of ${SITE.owner}. It looks like a 1990s desktop computer called ${OS.name} ${OS.version}; the content is ordinary web pages.`,
		'',
		'## Pages',
		'',
		`- [Hello](${SITE.url}/hello): a short personal introduction`,
		`- [Readme](${SITE.url}/readme): why the site looks like 1997, and how it was built`,
		`- [My Computer](${SITE.url}/my-computer): a C: drive holding this site's source code, and Documents`,
		`- [Music](${SITE.url}/music): songs by ${copy.tapeDeck.band}, ${SITE.owner}'s band in 2005`,
		'',
		'## Elsewhere',
		'',
		`- [LinkedIn](${SITE.links.linkedin}): work and experience`,
		`- [GitHub](${SITE.links.github}): code`,
		'',
	].join('\n');

/** Shown in Documents and saved at the site's root. */
export const siteFiles: readonly SiteFile[] = [
	{
		name: 'llms.txt',
		about: 'The site, summed up for AI assistants.',
		text: async () => llmsTxt(),
	},
	{
		name: 'robots.txt',
		about: 'What search engines may read: everything.',
		text: async () => robotsTxt(),
	},
	{
		name: 'sitemap.xml',
		about: 'Every page, listed for search engines.',
		text: async (pages) => sitemapXml(pages),
	},
];

/** Saved at the site's root but shown nowhere: the CV, kept as an archive (docs/adr/0008). */
export const archiveFiles: readonly SiteFile[] = [
	{
		name: 'resume.json',
		about: 'The CV as data, in the JSON Resume format. Archived.',
		text: () =>
			import('./cvFormats').then((m) => `${JSON.stringify(m.toJsonResume(), null, '\t')}\n`),
	},
];
