import { describe, expect, it } from 'vitest';
import { cv } from './cv';
import { toJsonLd, toJsonResume, toLlmsTxt, toMarkdown } from './cvFormats';

describe('CV formats', () => {
	it('JSON Resume has the current job without an end date', () => {
		const resume = toJsonResume();
		expect(resume.basics.name).toBe(cv.name);
		expect(resume.work[0]).toMatchObject({ name: 'Smartbroker AG', startDate: '2024' });
		expect(resume.work[0]).not.toHaveProperty('endDate');
		expect(resume.work[1]).toMatchObject({ name: 'hTime.io', endDate: '2025' });
	});

	it('Markdown lists every job with its years', () => {
		const markdown = toMarkdown();
		for (const job of cv.work) expect(markdown).toContain(job.position);
		expect(markdown).toContain('(2024–today)');
	});

	it('never publishes contact details', () => {
		const all = JSON.stringify([toJsonResume(), toJsonLd()]) + toMarkdown() + toLlmsTxt();
		expect(all).not.toMatch(/@[a-z]+\.[a-z]+|mailto:|tel:/i);
	});

	it('JSON-LD names the current employer', () => {
		expect(toJsonLd().mainEntity.worksFor?.name).toBe('Smartbroker AG');
	});
});
