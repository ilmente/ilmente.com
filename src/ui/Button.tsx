import type { ButtonHTMLAttributes } from 'react';

type Variant = 'text' | 'icon' | 'bar' | 'flat';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant: Variant;
}

/** Every clickable button on the desktop (the `.btn` primitive, docs/adr/0013). */
export function Button({ variant, className, type = 'button', ...props }: Props) {
	const classes = ['btn', `btn--${variant}`, className].filter(Boolean).join(' ');
	return <button type={type} className={classes} {...props} />;
}
