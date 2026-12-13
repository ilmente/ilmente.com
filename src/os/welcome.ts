// When the Welcome window shows (docs/adr/0015).
import { KEYS, load } from './storage';

const isOff = (value: unknown): value is 'off' => value === 'off';

/**
 * On the bare desktop, every visit, until the visitor unticks "Show this Welcome screen next time".
 * Someone who followed a link to a file (/resume, /about) goes straight to it instead.
 */
export const wantsWelcome = (landedOnFile: boolean): boolean =>
	!landedOnFile && load(KEYS.welcome, isOff) === undefined;
