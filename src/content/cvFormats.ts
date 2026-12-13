// The CV, archived as JSON Resume: the site no longer shows a CV (LinkedIn instead, docs/adr/0008),
// but the build still writes /resume.json from cv.ts, unlisted. Facts only: no phone, no email.
import { SITE } from './copy';
import { cv, type Job } from './cv';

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
