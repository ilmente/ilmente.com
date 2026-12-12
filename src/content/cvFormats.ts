// The CV for machines: JSON Resume, Markdown, llms.txt and schema.org JSON-LD, all from cv.ts
// (docs/adr/0008). Facts only: no phone, no email, no jokes beyond the owner's own words.
import { SITE } from './copy';
import { cv, type Job, years } from './cv';

const endDate = (job: Job) => (job.end ? String(job.end) : undefined);

/** https://jsonresume.org/schema */
export const toJsonResume = () => ({
	$schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
	basics: {
		name: cv.name,
		label: cv.label,
		url: cv.url,
		summary: cv.summary.join(' '),
		location: { city: cv.location.city, countryCode: cv.location.countryCode },
		profiles: cv.profiles,
	},
	work: cv.work.map((job: Job) => ({
		name: job.company,
		position: job.position,
		...(job.url ? { url: job.url } : {}),
		location: job.location,
		startDate: String(job.start),
		...(job.end ? { endDate: endDate(job) } : {}),
		summary: job.summary,
		keywords: job.tags,
	})),
	education: cv.education.map((school) => ({
		institution: school.institution,
		studyType: school.studyType,
		area: school.area,
		endDate: String(school.end),
	})),
	skills: cv.skills.map((group) => ({ name: group.name, keywords: group.keywords })),
	languages: cv.languages,
	interests: [{ name: 'I am a…', keywords: cv.iAmA }],
	meta: { canonical: `${SITE.url}/resume.json` },
});

export const toMarkdown = () =>
	[
		`# ${cv.name}`,
		'',
		`${cv.label} · ${cv.location.note}`,
		'',
		[cv.url, ...cv.profiles.map((p) => p.url)].map((url) => `- ${url}`).join('\n'),
		'',
		'## About',
		'',
		...cv.summary.flatMap((paragraph) => [paragraph, '']),
		cv.summaryNote,
		'',
		'## Experience',
		'',
		...cv.work.flatMap((job: Job) => [
			`### ${job.position}, ${job.company} (${years(job)})`,
			'',
			`${job.location}${job.url ? ` · ${job.url}` : ''}`,
			'',
			job.summary,
			'',
			`Keywords: ${job.tags.join(', ')}`,
			'',
		]),
		'## Skills',
		'',
		...cv.skills.map((group) => `- **${group.name}:** ${group.keywords.join(', ')}`),
		'',
		'## Expertise',
		'',
		...cv.expertise.map((item) => `- ${item}`),
		'',
		'## Education',
		'',
		...cv.education.map(
			(school) => `- ${school.studyType} in ${school.area}, ${school.institution}, ${school.end}`,
		),
		'',
		'## Languages',
		'',
		...cv.languages.map((lang) => `- ${lang.language}: ${lang.fluency}`),
		'',
		`Source: ${SITE.url}/resume · Also as JSON Resume: ${SITE.url}/resume.json`,
		'',
	].join('\n');

/** https://llmstxt.org */
export const toLlmsTxt = () =>
	[
		`# ${SITE.title}`,
		'',
		`> Personal website of ${cv.name}, ${cv.label} in ${cv.location.city}. It looks like a 1990s desktop computer; the content is ordinary web pages.`,
		'',
		'## CV',
		'',
		`- [CV in Markdown](${SITE.url}/resume.md): experience, skills, education and languages`,
		`- [CV as JSON Resume](${SITE.url}/resume.json): the same, structured`,
		`- [CV page](${SITE.url}/resume): printable A4 version`,
		'',
		'## Pages',
		'',
		`- [About](${SITE.url}/about): a short personal introduction`,
		'',
	].join('\n');

/** schema.org ProfilePage + Person, for the head of /resume. */
export const toJsonLd = () => {
	const current = cv.work.find((job: Job) => !job.end);
	return {
		'@context': 'https://schema.org',
		'@type': 'ProfilePage',
		url: `${SITE.url}/resume`,
		mainEntity: {
			'@type': 'Person',
			name: cv.name,
			jobTitle: cv.label,
			url: cv.url,
			...(current ? { worksFor: { '@type': 'Organization', name: current.company } } : {}),
			address: {
				'@type': 'PostalAddress',
				addressLocality: cv.location.city,
				addressCountry: cv.location.countryCode,
			},
			sameAs: cv.profiles.map((p) => p.url),
			alumniOf: cv.education.map((school) => ({
				'@type': 'CollegeOrUniversity',
				name: school.institution,
			})),
			knowsLanguage: cv.languages.map((lang) => lang.language),
			knowsAbout: cv.skills.flatMap((group) => group.keywords),
		},
	};
};
