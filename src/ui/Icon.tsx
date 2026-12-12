import { glyphs, icons } from './icons';
import { Pixels } from './pixels';

/** Icons are 16×16 pixels; sizes that are multiples of 16 keep every pixel square. */
export type IconName = keyof typeof icons;

export function Icon({
	id,
	size = 48,
	selected = false,
}: {
	id: IconName;
	size?: number;
	selected?: boolean;
}) {
	return <Pixels rows={icons[id]} size={size} selected={selected} />;
}

export function Glyph({ id }: { id: keyof typeof glyphs }) {
	const rows = glyphs[id];
	return <Pixels rows={rows} size={(rows[0]?.length ?? 8) * 2} />;
}
