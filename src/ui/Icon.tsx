import { withBadge } from './iconArt';
import { glyphs, icons } from './icons';
import { Pixels } from './pixels';

export type IconName = keyof typeof icons;
export type GlyphName = keyof typeof glyphs;

/**
 * The two icon sizes, and the only ones (docs/adr/0007):
 * - small: menus, title bars, the taskbar, the Start button;
 * - large: the desktop, folders, dialog boxes, the power button.
 * Both show the same 16×16 drawing.
 */
const ICON_SIZE = { small: 24, large: 64 } as const;

/**
 * Large icons are 4 screen pixels per icon pixel, so their black lines would be 4px wide. Every
 * line gives up one screen pixel: 3px, outlines and inner lines alike (docs/adr/0007).
 */
const THIN = { small: 0, large: 1 / 4 } as const;

/** The shortcut arrow, a layer of its own, so its lines are thinned the same on every icon. */
const SHORTCUT = withBadge(
	icons.shortcut.map((row) => '.'.repeat(row.length)),
	icons.shortcut,
);
type IconSize = keyof typeof ICON_SIZE;

export function Icon({
	id,
	size,
	selected = false,
	shortcut = false,
}: {
	id: IconName;
	size: IconSize;
	selected?: boolean;
	/** A shortcut (a link to elsewhere): the `shortcut` arrow in the bottom-left corner. */
	shortcut?: boolean;
}) {
	const rows = icons[id];
	const over = shortcut ? SHORTCUT : undefined;
	return (
		<Pixels rows={rows} over={over} size={ICON_SIZE[size]} selected={selected} thin={THIN[size]} />
	);
}

/** Glyphs (window controls, arrows): two screen pixels per glyph pixel, like the bevels. */
export function Glyph({ id }: { id: GlyphName }) {
	const rows = glyphs[id];
	return <Pixels rows={rows} size={(rows[0]?.length ?? 8) * 2} />;
}
