import type { ReactNode } from 'react';
import { Glyph } from './Icon';

/**
 * A Doors 95 checkbox: a sunken white box with a pixel tick. The real checkbox is inside, out of
 * sight, so the keyboard, the label and screen readers all work as usual.
 */
export function Checkbox({
	checked,
	onChange,
	children,
}: {
	checked: boolean;
	onChange: (checked: boolean) => void;
	children: ReactNode;
}) {
	return (
		<label className="checkbox">
			<input
				type="checkbox"
				className="visually-hidden"
				checked={checked}
				onChange={(event) => onChange(event.target.checked)}
			/>
			<span className="checkbox__box" aria-hidden="true">
				{checked && <Glyph id="check" />}
			</span>
			{children}
		</label>
	);
}
