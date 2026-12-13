import { beforeEach, describe, expect, it } from 'vitest';
import { KEYS, save } from './storage';
import { wantsWelcome } from './welcome';

const memory = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
	configurable: true,
	value: {
		getItem: (key: string) => memory.get(key) ?? null,
		setItem: (key: string, value: string) => memory.set(key, value),
		removeItem: (key: string) => memory.delete(key),
	},
});

describe('welcome', () => {
	beforeEach(() => memory.clear());

	it('greets every visit to the bare desktop while the box stays ticked', () => {
		expect(wantsWelcome(false)).toBe(true);
		expect(wantsWelcome(false)).toBe(true);
	});

	it('leaves visitors who came for a file alone', () => {
		expect(wantsWelcome(true)).toBe(false);
	});

	it('is gone for good once unticked, and back if ticked again', () => {
		save(KEYS.welcome, 'off');
		expect(wantsWelcome(false)).toBe(false);
		save(KEYS.welcome, undefined);
		expect(wantsWelcome(false)).toBe(true);
	});
});
