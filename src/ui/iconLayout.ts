// Where desktop icons sit: a grid of cells, remembered in localStorage.
// Cells (not pixels) are stored, so positions survive window resizes and zoom steps.
import { KEYS, load, save } from '../os/storage';

export interface Cell {
	col: number;
	row: number;
}
export type Layout = Record<string, Cell>;

/**
 * The one source of the desktop grid's size (applied to the CSS as custom properties).
 * Cells leave room for longer labels; the top margin is larger than the side one, so the first
 * icon's picture sits as far from the top as from the left (labels are centred under it).
 */
export const GRID = { width: 120, height: 116, gap: 8, padX: 12, padY: 32 } as const;

const fit = (space: number, cell: number, pad: number) =>
	Math.max(1, Math.floor((space - 2 * pad + GRID.gap) / (cell + GRID.gap)));

export const gridSize = (width: number, height: number) => ({
	cols: fit(width, GRID.width, GRID.padX),
	rows: fit(height, GRID.height, GRID.padY),
});

const key = ({ col, row }: Cell) => `${col}:${row}`;
const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max - 1);

/**
 * Places every icon: saved cells first (clamped into the visible grid), then the rest in the
 * first free cells, top to bottom, then left to right, like the default desktop.
 */
export function arrange(ids: readonly string[], saved: Layout, cols: number, rows: number): Layout {
	const layout: Layout = {};
	const taken = new Set<string>();
	const free = function* () {
		for (let col = 0; col < cols; col++) for (let row = 0; row < rows; row++) yield { col, row };
		// More icons than cells: keep stacking in the last column.
		for (let row = rows; ; row++) yield { col: cols - 1, row };
	};

	for (const id of ids) {
		const cell = saved[id];
		if (!cell) continue;
		const clamped = { col: clamp(cell.col, cols), row: clamp(cell.row, rows) };
		if (taken.has(key(clamped))) continue;
		layout[id] = clamped;
		taken.add(key(clamped));
	}
	const cells = free();
	for (const id of ids) {
		if (layout[id]) continue;
		let cell = cells.next().value as Cell;
		while (taken.has(key(cell))) cell = cells.next().value as Cell;
		layout[id] = cell;
		taken.add(key(cell));
	}
	return layout;
}

/** The cell under a point, in desktop pixels. */
export const cellAt = (x: number, y: number, cols: number, rows: number): Cell => ({
	col: clamp(Math.floor((x - GRID.padX + GRID.gap / 2) / (GRID.width + GRID.gap)), cols),
	row: clamp(Math.floor((y - GRID.padY + GRID.gap / 2) / (GRID.height + GRID.gap)), rows),
});

export const cellPosition = ({ col, row }: Cell) => ({
	left: GRID.padX + col * (GRID.width + GRID.gap),
	top: GRID.padY + row * (GRID.height + GRID.gap),
});

/** The icon at `cell`, if any. */
export const occupant = (layout: Layout, cell: Cell): string | undefined =>
	Object.keys(layout).find((id) => {
		const other = layout[id];
		return other?.col === cell.col && other.row === cell.row;
	});

/** Moves an icon; if the cell is taken, the two icons swap places. */
export function moveIcon(layout: Layout, id: string, to: Cell): Layout {
	const from = layout[id];
	if (!from) return layout;
	const other = occupant(layout, to);
	const next = { ...layout, [id]: to };
	if (other && other !== id) next[other] = from;
	return next;
}

const isCell = (value: unknown): value is Cell =>
	typeof value === 'object' &&
	value !== null &&
	Number.isInteger((value as Cell).col) &&
	Number.isInteger((value as Cell).row);

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null;

export function loadLayout(): Layout {
	const saved = load(KEYS.icons, isObject) ?? {};
	return Object.fromEntries(Object.entries(saved).filter(([, cell]) => isCell(cell))) as Layout;
}

export const saveLayout = (layout: Layout) => save(KEYS.icons, layout);
