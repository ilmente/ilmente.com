import { describe, expect, it } from 'vitest';
import { byId, type FsNode, notFound } from './fs';
import { createStore, initialState, reducer, urlWindow } from './wm';

const node = (id: string): FsNode => {
	const found = byId(id);
	if (!found) throw new Error(`No node "${id}"`);
	return found;
};
const hello = node('hello');
const programs = node('programs');

describe('window manager', () => {
	it('opens a window and focuses it', () => {
		const state = reducer(initialState, { type: 'open', node: hello });
		expect(state.windows).toHaveLength(1);
		expect(state.focus).toBe('hello');
		expect(state.windows[0]).toMatchObject({ x: null, y: null, width: hello.size.width });
	});

	it('re-opening an open window raises it instead of duplicating it', () => {
		let state = reducer(initialState, { type: 'open', node: hello });
		state = reducer(state, { type: 'open', node: programs });
		state = reducer(state, { type: 'open', node: hello, search: '?x=1' });
		expect(state.windows).toHaveLength(2);
		expect(state.focus).toBe('hello');
		expect(state.windows.find((win) => win.id === state.focus)?.search).toBe('?x=1');
		const [a, r] = state.windows;
		expect(a?.z).toBeGreaterThan(r?.z ?? Number.POSITIVE_INFINITY);
	});

	it('closing the focused window focuses the next one on top', () => {
		let state = reducer(initialState, { type: 'open', node: hello });
		state = reducer(state, { type: 'open', node: programs });
		state = reducer(state, { type: 'close', id: 'programs' });
		expect(state.focus).toBe('hello');
		state = reducer(state, { type: 'close', id: 'hello' });
		expect(state.focus).toBeNull();
	});

	it('minimizing skips the window when choosing the next focus', () => {
		let state = reducer(initialState, { type: 'open', node: hello });
		state = reducer(state, { type: 'open', node: programs });
		state = reducer(state, { type: 'minimize', id: 'hello' });
		state = reducer(state, { type: 'minimize', id: 'programs' });
		expect(state.focus).toBeNull();
		state = reducer(state, { type: 'focus', id: 'hello' });
		expect(state.focus).toBe('hello');
		expect(state.windows.find((win) => win.id === state.focus)?.minimized).toBe(false);
	});

	it('closes every window at once', () => {
		let state = reducer(initialState, { type: 'open', node: hello });
		state = reducer(state, { type: 'open', node: programs });
		state = reducer(state, { type: 'closeAll' });
		expect(state.windows).toEqual([]);
		expect(state.focus).toBeNull();
	});

	it('opens a window at a given position', () => {
		const state = reducer(initialState, { type: 'open', node: hello, at: { x: 40, y: 60 } });
		expect(state.windows[0]).toMatchObject({ x: 40, y: 60 });
	});

	it('counts what an open program is asked for, even the same thing twice, but not Back', () => {
		let state = reducer(initialState, { type: 'open', node: hello, search: '?song=a', ask: true });
		expect(state.windows[0]).toMatchObject({ search: '?song=a', asked: 0 });
		state = reducer(state, { type: 'open', node: hello, search: '?song=a', ask: true });
		expect(state.windows[0]?.asked).toBe(1);
		state = reducer(state, { type: 'open', node: hello, search: '' });
		expect(state.windows[0]?.asked).toBe(1);
	});

	it('back on the bare desktop, no window owns the address, though they stay open', () => {
		let state = reducer(initialState, { type: 'open', node: hello });
		expect(urlWindow(state)?.id).toBe('hello');
		state = reducer(state, { type: 'blur' });
		expect(state.windows).toHaveLength(1);
		expect(urlWindow(state)).toBeUndefined();
		state = reducer(state, { type: 'focus', id: 'hello' });
		expect(urlWindow(state)?.id).toBe('hello');
	});

	it('re-opening "File not found" for another address shows that address', () => {
		let state = reducer(initialState, { type: 'open', node: notFound('/one') });
		state = reducer(state, { type: 'open', node: notFound('/two') });
		expect(state.windows).toHaveLength(1);
		expect(state.windows[0]?.node.path).toBe('/two');
	});

	it('the store only notifies on real changes', () => {
		const store = createStore();
		let calls = 0;
		store.subscribe(() => {
			calls += 1;
		});
		store.dispatch({ type: 'blur' });
		store.dispatch({ type: 'open', node: hello });
		store.dispatch({ type: 'focus', id: 'hello' });
		expect(calls).toBe(1);
	});
});
