import { beforeEach, describe, expect, it } from 'vitest';
import { KEYS, load, save } from './storage';

const memory = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
	configurable: true,
	value: {
		getItem: (key: string) => memory.get(key) ?? null,
		setItem: (key: string, value: string) => memory.set(key, value),
		removeItem: (key: string) => memory.delete(key),
	},
});

const isOff = (value: unknown): value is 'off' => value === 'off';

describe('storage', () => {
	beforeEach(() => memory.clear());

	it('saves, loads and forgets', () => {
		save(KEYS.power, 'off');
		expect(load(KEYS.power, isOff)).toBe('off');
		save(KEYS.power, undefined);
		expect(load(KEYS.power, isOff)).toBeUndefined();
	});

	it('ignores values that fail validation or are not JSON', () => {
		memory.set(KEYS.power, '"on"');
		expect(load(KEYS.power, isOff)).toBeUndefined();
		memory.set(KEYS.power, '{not json');
		expect(load(KEYS.power, isOff)).toBeUndefined();
	});

	it('stores what the inline script in index.html expects', () => {
		save(KEYS.power, 'off');
		expect(memory.get('finestre.power.v1')).toBe('"off"');
	});
});
