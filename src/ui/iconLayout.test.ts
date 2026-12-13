import { describe, expect, it } from 'vitest';
import { arrange, cellAt, cellPosition, GRID, gridSize, moveIcon } from './iconLayout';

const ids = ['a', 'b', 'c', 'd', 'e'];

describe('desktop icon layout', () => {
	it('fills columns top to bottom, like the default desktop', () => {
		const layout = arrange(ids, {}, 3, 2);
		expect(layout).toEqual({
			a: { col: 0, row: 0 },
			b: { col: 0, row: 1 },
			c: { col: 1, row: 0 },
			d: { col: 1, row: 1 },
			e: { col: 2, row: 0 },
		});
	});

	it('keeps saved cells and places the rest around them', () => {
		const layout = arrange(ids, { c: { col: 0, row: 0 } }, 3, 3);
		expect(layout.c).toEqual({ col: 0, row: 0 });
		expect(layout.a).toEqual({ col: 0, row: 1 });
	});

	it('pulls saved cells back into a smaller screen', () => {
		const layout = arrange(['a'], { a: { col: 9, row: 9 } }, 2, 3);
		expect(layout.a).toEqual({ col: 1, row: 2 });
	});

	it('ignores a saved cell that clashes with another saved one', () => {
		const layout = arrange(['a', 'b'], { a: { col: 1, row: 1 }, b: { col: 1, row: 1 } }, 3, 3);
		expect(layout.a).toEqual({ col: 1, row: 1 });
		expect(layout.b).toEqual({ col: 0, row: 0 });
	});

	it('swaps icons when dropping on a taken cell', () => {
		const layout = arrange(['a', 'b'], {}, 2, 2);
		const moved = moveIcon(layout, 'a', { col: 0, row: 1 });
		expect(moved).toEqual({ a: { col: 0, row: 1 }, b: { col: 0, row: 0 } });
	});

	it('maps points to cells and back', () => {
		const { cols, rows } = gridSize(1000, 600);
		const position = cellPosition({ col: 2, row: 1 });
		expect(cellAt(position.left + 10, position.top + 10, cols, rows)).toEqual({ col: 2, row: 1 });
		expect(gridSize(GRID.padX * 2 + GRID.width, GRID.padY * 2 + GRID.height)).toEqual({
			cols: 1,
			rows: 1,
		});
	});
});
