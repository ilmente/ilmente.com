// When the Welcome window shows (docs/adr/0015).
import { isOff, KEYS, load } from './storage';

/**
 * On the bare desktop, every visit, until the visitor unticks "Show this Welcome screen next time".
 * Someone who followed a link to a file (/hello, /c/…) goes straight to it instead.
 */
export const wantsWelcome = (landedOnFile: boolean): boolean =>
	!landedOnFile && load(KEYS.welcome, isOff) === undefined;
