// URL ↔ file mapping. See docs/adr/0005-url-model.md
import { byPath, type FsNode, notFound } from './fs';

export const normalize = (pathname: string): string => {
	const trimmed = pathname.replace(/\/+$/, '');
	return trimmed === '' ? '/' : trimmed;
};

/** `null` means the bare desktop; unknown paths resolve to the "not found" pseudo-file. */
export const resolve = (pathname: string): FsNode | null => {
	const path = normalize(pathname);
	if (path === '/') return null;
	return byPath(path) ?? notFound(path);
};

/** Splits "/resume?phone=1" into its path and search parts. */
export const splitUrl = (url: string): { pathname: string; search: string } => {
	const index = url.indexOf('?');
	return index === -1
		? { pathname: url, search: '' }
		: { pathname: url.slice(0, index), search: url.slice(index) };
};
