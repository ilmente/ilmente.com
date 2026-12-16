import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { Glyph, type GlyphName, Icon, type IconName } from './Icon';
import { isPhone } from './media';

export type MenuEntry =
	| 'separator'
	| {
			label: string;
			icon?: IconName;
			/** A window-button symbol instead of an icon, in the text's colour (Close: the window's ×). */
			glyph?: GlyphName;
			disabled?: boolean;
			onSelect?: () => void;
			items?: MenuEntry[];
	  };

interface Props {
	items: MenuEntry[];
	label: string;
	/** Called after an item runs, or on Escape: whoever owns the menu closes it. */
	onDone: () => void;
	/** Focus the first item on mount: a context menu, or a menu opened from the keyboard. */
	autoFocus?: boolean;
	/** Arrow Left inside a submenu: back to the parent item. */
	onBack?: () => void;
	/** On phones a submenu replaces its parent in the same panel; this row leads back. */
	backLabel?: string;
}

/**
 * A submenu panel. When it would leave the screen it flips left (or up), like the old ones did; if
 * there is no room on the left either, it slides back just enough to stay on screen.
 */
function Submenu({ children }: { children: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null);
	const [place, setPlace] = useState({ left: false, up: false, shift: 0 });
	useLayoutEffect(() => {
		const el = ref.current;
		const rect = el?.getBoundingClientRect();
		const parent = el?.parentElement?.getBoundingClientRect();
		if (!el || !rect || !parent) return;
		const zoom = el.currentCSSZoom || 1;
		const overflow = rect.right - innerWidth;
		const fitsLeft = parent.left - rect.width >= 0;
		setPlace({
			left: overflow > 0 && fitsLeft,
			up: rect.bottom > innerHeight,
			shift: overflow > 0 && !fitsLeft ? Math.ceil(overflow / zoom) : 0,
		});
	}, []);
	const classes = [
		'menu__sub',
		'panel',
		place.left && 'menu__sub--left',
		place.up && 'menu__sub--up',
	];
	return (
		<div
			ref={ref}
			className={classes.filter(Boolean).join(' ')}
			style={place.shift ? { translate: `-${place.shift}px 0` } : undefined}
		>
			{children}
		</div>
	);
}

/**
 * Every menu on the desktop: the Start menu, right-click menus, their submenus (docs/adr/0013).
 * Mouse: hover opens submenus, click runs. Keyboard: arrows move, Right/Left in and out, Enter runs.
 * Phones have no room for submenus side by side: a submenu takes its parent's place, with a row
 * on top to go back, so everything stays inside the screen.
 */
export function Menu({ items, label, onDone, autoFocus = false, onBack, backLabel }: Props) {
	const [open, setOpen] = useState<{ index: number; focus: boolean } | null>(null);
	const list = useRef<HTMLDivElement>(null);
	// Menus only exist after a click, never in the pre-built page, so this can read the screen.
	const [drill] = useState(isPhone);
	const opened = open && items[open.index];

	const buttons = () =>
		Array.from(
			list.current?.querySelectorAll<HTMLButtonElement>(':scope > div > button:not(:disabled)') ??
				[],
		);

	useEffect(() => {
		if (autoFocus) buttons()[0]?.focus();
	}, [autoFocus]);

	if (drill && opened && opened !== 'separator' && opened.items) {
		return (
			<Menu
				key={opened.label}
				items={opened.items}
				label={opened.label}
				onDone={onDone}
				autoFocus={open.focus}
				backLabel={opened.label}
				onBack={() => setOpen(null)}
			/>
		);
	}

	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		const all = buttons();
		const current = all.indexOf(document.activeElement as HTMLButtonElement);
		if (current === -1) return; // focus is in a submenu: it handles its own keys
		const move = (index: number) => all[(index + all.length) % all.length]?.focus();
		const index = Number(all[current]?.dataset.index);
		const entry = items[index];
		switch (event.key) {
			case 'ArrowDown':
				move(current + 1);
				break;
			case 'ArrowUp':
				move(current - 1);
				break;
			case 'Home':
				move(0);
				break;
			case 'End':
				move(-1);
				break;
			case 'ArrowRight':
				if (entry !== 'separator' && entry?.items) setOpen({ index, focus: true });
				break;
			case 'ArrowLeft':
				if (!onBack) return;
				onBack();
				break;
			case 'Escape':
				onDone();
				break;
			default:
				return;
		}
		event.preventDefault();
		event.stopPropagation();
	};

	return (
		<div ref={list} className="menu" role="menu" aria-label={label} onKeyDown={onKeyDown}>
			{backLabel && onBack && (
				<>
					<div className="menu__entry" role="none">
						<button
							type="button"
							role="menuitem"
							className="menu__item"
							data-index={-1}
							onClick={onBack}
						>
							<span className="menu__icon menu__icon--glyph">
								<Glyph id="back" />
							</span>
							<span className="menu__label">{backLabel}</span>
						</button>
					</div>
					<hr className="menu__separator" />
				</>
			)}
			{items.map((entry, index) => {
				if (entry === 'separator') {
					return <hr key={`separator-${index}`} className="menu__separator" />;
				}
				const isOpen = open?.index === index;
				const hasItems = Boolean(entry.items);
				return (
					<div
						key={entry.label}
						className="menu__entry"
						role="none"
						onPointerEnter={() => {
							if (!drill) setOpen(hasItems && !entry.disabled ? { index, focus: false } : null);
						}}
					>
						<button
							type="button"
							role="menuitem"
							className="menu__item"
							data-index={index}
							disabled={entry.disabled}
							aria-haspopup={hasItems ? 'menu' : undefined}
							aria-expanded={hasItems ? isOpen : undefined}
							onClick={(event) => {
								if (hasItems)
									return setOpen({ index, focus: event.detail === 0 || drill || !isOpen });
								entry.onSelect?.();
								onDone();
							}}
						>
							<span className={`menu__icon${entry.glyph ? ' menu__icon--glyph' : ''}`}>
								{entry.icon && <Icon id={entry.icon} size="small" />}
								{entry.glyph && <Glyph id={entry.glyph} />}
							</span>
							<span className="menu__label">{entry.label}</span>
							{hasItems && <Glyph id="submenu" />}
						</button>
						{isOpen && entry.items && (
							<Submenu>
								<Menu
									items={entry.items}
									label={entry.label}
									onDone={onDone}
									autoFocus={open.focus}
									onBack={() => {
										setOpen(null);
										list.current
											?.querySelector<HTMLButtonElement>(`[data-index="${index}"]`)
											?.focus();
									}}
								/>
							</Submenu>
						)}
					</div>
				);
			})}
		</div>
	);
}
