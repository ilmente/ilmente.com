import { describe, expect, it } from 'vitest';
import { cv } from './cv';
import { toJsonResume } from './cvFormats';

describe('CV archive', () => {
	it('JSON Resume has the current job without an end date', () => {
		const resume = toJsonResume();
		expect(resume.basics.name).toBe(cv.name);
		expect(resume.work[0]).toMatchObject({ name: 'Smartbroker AG', startDate: '2024' });
		expect(resume.work[0]).not.toHaveProperty('endDate');
		expect(resume.work[1]).toMatchObject({ name: 'hTime.io', endDate: '2025' });
	});

	it('never publishes contact details', () => {
		expect(JSON.stringify(toJsonResume())).not.toMatch(/@[a-z]+\.[a-z]+|mailto:|tel:/i);
	});
});
